import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Pencil, Phone, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlaceInput } from "@/components/site/PlaceInput";
import { Photo } from "@/components/site/cards";
import { api } from "@/lib/api";
import { WorkingOverlay } from "@/components/site/WorkingOverlay";
import { getToken } from "@/lib/auth-storage";
import { COMPANY } from "@/lib/company";
import { catalogQuery, fetchTripQuote, isoDay, telLink, whatsappLink, type BookSearch, type QuotedVehicle, type TripInput } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const field = "h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
const labelCls = "mb-1.5 block text-sm font-medium text-foreground";

type Trip = { from: string; to: string; tripType: "oneway" | "round"; date: string; time: string; ret: string; pax: string };
type Done = { kind: "request" };

/** Placeholder rows in the shape of the vehicle list, shown while options load. */
function VehicleSkeleton() {
  return (
    <div role="status">
      <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden /> Finding vehicles for your trip…</p>
      <div className="divide-y divide-border rounded-xl border border-border" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="grid animate-pulse grid-cols-[6.5rem_1fr] items-center gap-4 p-3 motion-reduce:animate-none sm:grid-cols-[8rem_1fr_6rem]">
            <div className="aspect-video rounded-md bg-secondary" />
            <div className="space-y-2"><div className="h-4 w-1/2 rounded bg-secondary" /><div className="h-3 w-1/3 rounded bg-secondary" /></div>
            <div className="hidden h-10 rounded-lg bg-secondary sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

const niceDate = (d: string) => (d ? new Date(`${d}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");

function StepBox({ n, title, state, summary, onEdit, children }: Readonly<{ n: number; title: string; state: "open" | "done" | "wait"; summary?: ReactNode; onEdit?: () => void; children?: ReactNode }>) {
  return (
    <section className={cn("rounded-2xl border bg-card p-4 sm:p-6", state === "open" ? "border-primary/40 shadow-sm" : "border-border")} aria-current={state === "open" ? "step" : undefined}>
      <div className="flex items-start gap-3">
        <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold", state === "wait" ? "bg-secondary text-muted-foreground" : "bg-primary text-primary-foreground")}>
          {state === "done" ? "✓" : n}
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className={cn("font-display text-lg font-semibold", state === "wait" && "text-muted-foreground")}>{title}</h2>
          {state === "done" && summary ? <div className="mt-1 text-sm text-muted-foreground">{summary}</div> : null}
        </div>
        {state === "done" && onEdit ? (
          <Button type="button" variant="ghost" size="sm" className="min-h-10 gap-1.5" onClick={onEdit}>
            <Pencil className="h-3.5 w-3.5" aria-hidden /> Change
          </Button>
        ) : null}
      </div>
      {state === "open" ? <div className="mt-5">{children}</div> : null}
    </section>
  );
}

/** Bus / tempo booking never lists cars. Car booking only lists cars. */
const BUS_TABS = [
  { key: "all", label: "All" },
  { key: "van", label: "Tempo & Urbania" },
  { key: "bus", label: "Buses" },
] as const;
type Kind = "all" | "car" | "van" | "bus";

const kindOf = (v: QuotedVehicle): Exclude<Kind, "all"> =>
  v.category === "cab" && v.seatsMax < 9 ? "car" : v.seatsMax <= 26 && v.category !== "coach" ? "van" : "bus";

const isCarGroup = (group?: string) => group === "car" || group === "car-service";

export function BookTrip({ search }: Readonly<{ search: BookSearch }>) {
  const id = useId();
  const { data: catalog } = useQuery(catalogQuery);
  const { data: me } = useQuery({
    queryKey: ["auth-me"],
    queryFn: () => api<{ user: { name: string; email: string; phone?: string; role?: string } }>("/api/auth/me"),
    enabled: typeof window !== "undefined" && !!getToken(),
    staleTime: 60_000,
    retry: false,
  });

  const [trip, setTrip] = useState<Trip>({
    from: search.from ?? "",
    to: search.to ?? "",
    tripType: search.trip ?? "oneway",
    date: search.date ?? "",
    time: "09:00",
    ret: search.ret ?? "",
    pax: search.pax ? String(search.pax) : "",
  });
  const [step, setStep] = useState<1 | 2 | 3>(search.from && search.to && search.date ? 2 : 1);
  const [vehicleSlug, setVehicleSlug] = useState(search.vehicle ?? "");
  const [kind, setKind] = useState<Kind>(search.cat === "car" ? "car" : search.cat === "bus" ? "all" : "all");
  const [person, setPerson] = useState({ name: "", phone: "", email: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (me?.user) setPerson((p) => ({ ...p, name: p.name || me.user.name, email: p.email || me.user.email, phone: p.phone || me.user.phone || "" }));
  }, [me]);

  // The confirmation is much shorter than the form, so bring it back into view.
  useEffect(() => {
    if (done) top.current?.scrollIntoView({ block: "start" });
  }, [done]);

  // TripSearch sends cat=bus|car as a kind shortcut — those are not catalog category slugs.
  const kindShortcut = search.cat === "bus" || search.cat === "car" ? search.cat : undefined;
  const category = kindShortcut ? undefined : catalog?.categories.find((c) => c.slug === search.cat);
  const carTrip = kindShortcut === "car" || isCarGroup(category?.group);
  const quoteOnly = category?.bookingMode === "quote";
  const pax = Number(trip.pax) || 0;

  const input: TripInput = useMemo(
    () => ({
      pickup: trip.from.trim(),
      drop: trip.to.trim(),
      tripType: trip.tripType,
      journeyDate: trip.date,
      returnDate: trip.tripType === "round" ? trip.ret : undefined,
      categorySlug: category?.slug,
    }),
    [trip, category?.slug],
  );
  const quote = useQuery({
    queryKey: ["trip-quote", input],
    queryFn: () => fetchTripQuote(input),
    enabled: step > 1 && !quoteOnly,
    staleTime: 60_000,
    retry: false,
  });

  const vehicles = useMemo(() => quote.data?.vehicles ?? [], [quote.data]);
  const chosen = vehicles.find((v) => v.slug === vehicleSlug);
  const list = useMemo(() => {
    const rows = vehicles.filter((v) => {
      // Never offer a vehicle that cannot seat the group.
      if (pax > 0 && v.seatsMax < pax) return false;
      const k = kindOf(v);
      if (carTrip) return k === "car";
      // Bus / tempo booking: cars stay out of the list.
      if (k === "car") return false;
      if (kind === "all") return true;
      return k === kind;
    });
    return [...rows].sort((a, b) => a.seatsMax - b.seatsMax);
  }, [vehicles, kind, pax, carTrip]);
  const biggest = Math.max(0, ...vehicles.filter((v) => (carTrip ? kindOf(v) === "car" : kindOf(v) !== "car")).map((v) => v.seatsMax));
  const showKindTabs = !category && !carTrip;

  const go = (n: 1 | 2 | 3) => {
    setError("");
    setStep(n);
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const set = (patch: Partial<Trip>) => setTrip((t) => ({ ...t, ...patch }));

  const requestLabel = chosen?.name ?? category?.name ?? (carTrip ? "Car" : "Bus");

  /** The toast is seen at once; the text by the button stays until the next try. */
  const fail = (message: string) => {
    toast.error(message);
    setError(message);
  };

  const submit = async () => {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const contact = { name: person.name.trim(), phone: person.phone.trim(), email: person.email.trim() };
      await api("/api/leads", {
        method: "POST",
        body: JSON.stringify({
          pickup: input.pickup,
          drop: input.drop,
          journeyDate: trip.date,
          journeyTime: trip.time,
          returnDate: input.returnDate || undefined,
          passengers: pax || 1,
          busType: requestLabel,
          purpose: category?.name,
          notes: person.notes,
          guestName: contact.name,
          guestPhone: contact.phone,
          guestEmail: contact.email || undefined,
        }),
      });
      toast.success("Request sent. Our team will call you soon.");
      setDone({ kind: "request" });
    } catch (e) {
      fail(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div ref={top} className="scroll-mt-24 rounded-2xl border border-border bg-card p-6 sm:p-8" role="status">
        <CheckCircle2 className="h-12 w-12 text-emerald-600" aria-hidden />
        <h2 className="mt-4 font-display text-2xl font-bold">We have your request</h2>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Our team may call {person.phone} to confirm your trip and share options. {me?.user ? "You can also track requests in your account." : "Sign up with the same email or mobile number to track this request online."}
        </p>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Trip</dt><dd className="font-medium">{trip.from} to {trip.to}</dd></div>
          <div><dt className="text-muted-foreground">When</dt><dd className="font-medium">{niceDate(trip.date)}, {trip.time}</dd></div>
          <div><dt className="text-muted-foreground">Vehicle</dt><dd className="font-medium">{requestLabel}</dd></div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            {me?.user ? (
              <Link to={me.user.role === "b2b" ? "/b2b/quotes" : "/customer/quotes"}>See my requests</Link>
            ) : (
              <Link to="/signup">Create an account</Link>
            )}
          </Button>
          <Button asChild size="lg" variant="outline"><a href={telLink}><Phone className="h-4 w-4" aria-hidden /> {COMPANY.contactPhoneDisplay}</a></Button>
        </div>
      </div>
    );
  }

  return (
    <div ref={top} className="scroll-mt-24 space-y-4">
      {busy ? <WorkingOverlay title="Sending your request…" text="This takes a few seconds." /> : null}
      <StepBox
        n={1}
        title="Your trip"
        state={step === 1 ? "open" : "done"}
        onEdit={() => go(1)}
        summary={
          <>
            <span className="font-medium text-foreground">{trip.from} to {trip.to}</span>
            <br />
            {niceDate(trip.date)}, {trip.time}
            {trip.tripType === "round" ? `, back ${niceDate(trip.ret)}` : ", one way"}
            {pax ? `, ${pax} people` : ""}
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (quoteOnly) go(3);
            else go(2);
          }}
          className="grid gap-4 sm:grid-cols-2"
        >
          <PlaceInput label="Pickup address" value={trip.from} onChange={(from) => set({ from })} placeholder="House no, area, city or PIN code" required className="sm:col-span-2" />
          <PlaceInput label="Drop address" value={trip.to} onChange={(to) => set({ to })} placeholder="Place, area, city or PIN code" required className="sm:col-span-2" />
          <fieldset className="sm:col-span-2">
            <legend className={labelCls}>Trip type</legend>
            <div className="flex flex-wrap gap-3">
              {([["oneway", "One way"], ["round", "Round trip"]] as const).map(([v, l]) => (
                <label key={v} className={cn("flex min-h-12 flex-1 cursor-pointer items-center gap-2 rounded-lg border px-4 font-medium", trip.tripType === v ? "border-primary bg-primary/5" : "border-input")}>
                  <input type="radio" name={`${id}-type`} className="h-4 w-4 accent-primary" checked={trip.tripType === v} onChange={() => set({ tripType: v })} />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor={`${id}-date`} className={labelCls}>Travel date</label>
            <input id={`${id}-date`} type="date" required min={isoDay()} value={trip.date} onChange={(e) => set({ date: e.target.value })} className={field} />
          </div>
          <div>
            <label htmlFor={`${id}-time`} className={labelCls}>Pickup time</label>
            <input id={`${id}-time`} type="time" required value={trip.time} onChange={(e) => set({ time: e.target.value })} className={field} />
          </div>
          {trip.tripType === "round" ? (
            <div>
              <label htmlFor={`${id}-ret`} className={labelCls}>Return date</label>
              <input id={`${id}-ret`} type="date" required min={trip.date || isoDay()} value={trip.ret} onChange={(e) => set({ ret: e.target.value })} className={field} />
            </div>
          ) : null}
          <div>
            <label htmlFor={`${id}-pax`} className={labelCls}>Number of people</label>
            <input id={`${id}-pax`} type="number" inputMode="numeric" required min={1} max={5000} placeholder="e.g. 12" value={trip.pax} onChange={(e) => set({ pax: e.target.value })} className={field} />
          </div>
          <Button type="submit" size="lg" className="h-12 text-base sm:col-span-2">{quoteOnly ? "Continue" : "See vehicles"}</Button>
        </form>
      </StepBox>

      {quoteOnly ? null : (
        <StepBox
          n={2}
          title="Choose your vehicle"
          state={step === 2 ? "open" : step > 2 ? "done" : "wait"}
          onEdit={() => go(2)}
          summary={chosen ? <span className="font-medium text-foreground">{chosen.name}</span> : "Tell us what you need"}
        >
          {quote.isFetching && !quote.data ? <VehicleSkeleton /> : null}
          {quote.isError ? (
            <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
              {(quote.error as Error).message}{" "}
              <button type="button" className="font-semibold underline" onClick={() => void quote.refetch()}>Try again</button>
            </div>
          ) : null}
          {quote.data ? (
            <>
              <p className="mb-4 text-sm text-muted-foreground">
                {quote.data.route
                  ? `${quote.data.route.from} to ${quote.data.route.to} is about ${quote.data.route.distanceKm} km by road. Pick a vehicle and we will confirm availability with you.`
                  : "Add the city name to both addresses if you can. Then choose a vehicle and we will call you to confirm the trip."}
              </p>
              {pax > biggest && biggest > 0 ? (
                <p className="mb-4 rounded-lg bg-secondary p-4 text-sm">
                  For {pax} people you may need more than one vehicle.{" "}
                  <button type="button" className="font-semibold text-primary underline underline-offset-4" onClick={() => { setVehicleSlug(""); go(3); }}>
                    Send a group request
                  </button>
                </p>
              ) : null}
              {showKindTabs ? (
                <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter vehicles">
                  {BUS_TABS.map((t) => (
                    <button key={t.key} type="button" aria-pressed={kind === t.key} onClick={() => setKind(t.key)} className={cn("min-h-10 rounded-lg border px-4 text-sm font-semibold", kind === t.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary")}>
                      {t.label}
                    </button>
                  ))}
                </div>
              ) : null}
              <ul className="divide-y divide-border rounded-xl border border-border">
                {list.map((v) => (
                  <li key={v.slug} className={cn("grid grid-cols-[6.5rem_1fr] items-center gap-3 p-3 sm:grid-cols-[8rem_1fr_auto] sm:gap-4", v.slug === vehicleSlug && "bg-primary/5")}>
                    <Photo src={v.imageUrl} alt="" className="aspect-video w-full rounded-md" />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-foreground">{v.name}</h3>
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="h-3.5 w-3.5" aria-hidden /> {v.seats}</p>
                    </div>
                    <div className="col-span-2 flex justify-end sm:col-span-1">
                      <Button type="button" className="min-h-11" variant={v.slug === vehicleSlug ? "default" : "outline"} onClick={() => { setVehicleSlug(v.slug); go(3); }}>
                        Select
                      </Button>
                    </div>
                  </li>
                ))}
                {!list.length ? (
                  <li className="p-4 text-muted-foreground">
                    {pax > biggest && biggest > 0
                      ? `No single vehicle seats ${pax} people. Send a group request and we will arrange multiple vehicles.`
                      : carTrip
                        ? "No cars match this trip right now. Send a request and we will help."
                        : "No bus or tempo matches this filter. Try “All”, or send a request and we will help."}
                  </li>
                ) : null}
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">
                Not sure which vehicle?{" "}
                <button type="button" className="min-h-10 font-semibold text-primary underline underline-offset-4" onClick={() => { setVehicleSlug(""); go(3); }}>
                  Send a request and we will help
                </button>
              </p>
            </>
          ) : null}
        </StepBox>
      )}

      <StepBox n={quoteOnly ? 2 : 3} title="Your details" state={step === 3 ? "open" : "wait"}>

        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-name`} className={labelCls}>Full name</label>
            <input id={`${id}-name`} required minLength={2} autoComplete="name" value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} className={field} />
          </div>
          <div>
            <label htmlFor={`${id}-phone`} className={labelCls}>Mobile number</label>
            <input id={`${id}-phone`} required type="tel" inputMode="tel" autoComplete="tel" pattern="(\+?91[ \-]?)?[6-9][0-9]{4}[ \-]?[0-9]{5}" title="10 digit Indian mobile number" placeholder="98765 43210" value={person.phone} onChange={(e) => setPerson({ ...person, phone: e.target.value })} className={field} />
          </div>
          <div>
            <label htmlFor={`${id}-email`} className={labelCls}>Email (optional)</label>
            <input id={`${id}-email`} type="email" autoComplete="email" value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} className={field} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-notes`} className={labelCls}>Anything we should know? (optional)</label>
            <textarea id={`${id}-notes`} rows={2} maxLength={1000} placeholder="Stops on the way, luggage, flight or train number" value={person.notes} onChange={(e) => setPerson({ ...person, notes: e.target.value })} className={cn(field, "h-auto py-2.5")} />
          </div>

          {error ? <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive sm:col-span-2">{error}</p> : null}

          <Button type="submit" size="lg" disabled={busy} className="h-13 min-h-12 text-base font-semibold sm:col-span-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            {busy ? "Sending your request…" : "Send request"}
          </Button>
          <p className="text-sm text-muted-foreground sm:col-span-2">Sending a request is free. We will call you to confirm details before any payment.</p>
        </form>
      </StepBox>

      <p className="px-1 text-sm text-muted-foreground">
        Need help? Call <a href={telLink} className="font-semibold text-foreground underline underline-offset-4">{COMPANY.contactPhoneDisplay}</a> or{" "}
        <a href={whatsappLink("Hi, I need help with a booking.")} target="_blank" rel="noreferrer" className="font-semibold text-foreground underline underline-offset-4">message us on WhatsApp</a>.
      </p>
    </div>
  );
}
