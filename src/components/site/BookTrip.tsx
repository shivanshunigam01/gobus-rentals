import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Pencil, Phone, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlaceInput } from "@/components/site/PlaceInput";
import { Photo } from "@/components/site/cards";
import { api } from "@/lib/api";
import { WorkingOverlay } from "@/components/site/WorkingOverlay";
import { getToken } from "@/lib/auth-storage";
import { COMPANY } from "@/lib/company";
import { catalogQuery, fetchTripQuote, inr, isoDay, telLink, whatsappLink, type BookSearch, type QuotedVehicle, type TripInput } from "@/lib/catalog";
import { payForBooking, type BookingStage, type InstantBooking } from "@/lib/instant-pay";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const field = "h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
const labelCls = "mb-1.5 block text-sm font-medium text-foreground";

type Trip = { from: string; to: string; tripType: "oneway" | "round"; date: string; time: string; ret: string; pax: string };
type Done = { kind: "paid" | "request"; ref?: string; amount?: number };

const STAGE_TEXT: Record<BookingStage, { title: string; text: string }> = {
  sending: { title: "Sending your request…", text: "This takes a few seconds." },
  saving: { title: "Saving your booking…", text: "Please keep this page open." },
  opening: { title: "Opening secure payment…", text: "The Razorpay window will open in a moment." },
  paying: { title: "Waiting for your payment…", text: "Finish the payment in the Razorpay window." },
  confirming: { title: "Confirming your payment…", text: "Please do not close or refresh this page." },
};

/** Placeholder rows in the shape of the vehicle list, shown while fares are being worked out. */
function FareSkeleton() {
  return (
    <div role="status">
      <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden /> Working out fares for your route…</p>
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

const KIND_TABS = [
  { key: "all", label: "All" },
  { key: "car", label: "Cars" },
  { key: "van", label: "Tempo & Urbania" },
  { key: "bus", label: "Buses" },
] as const;
type Kind = (typeof KIND_TABS)[number]["key"];

const kindOf = (v: QuotedVehicle): Kind => (v.category === "cab" && v.seatsMax < 9 ? "car" : v.seatsMax <= 26 && v.category !== "coach" ? "van" : "bus");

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
  const [askPrice, setAskPrice] = useState(false);
  const [kind, setKind] = useState<Kind>(search.cat === "car" ? "car" : search.cat === "bus" ? "bus" : "all");
  const [person, setPerson] = useState({ name: "", phone: "", email: "", notes: "" });
  const [payType, setPayType] = useState<"advance" | "full">("advance");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<BookingStage>("saving");
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<{ key: string; data: InstantBooking } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (me?.user) setPerson((p) => ({ ...p, name: p.name || me.user.name, email: p.email || me.user.email, phone: p.phone || me.user.phone || "" }));
  }, [me]);

  // The confirmation is much shorter than the form, so bring it back into view.
  useEffect(() => {
    if (done) top.current?.scrollIntoView({ block: "start" });
  }, [done]);

  const category = catalog?.categories.find((c) => c.slug === search.cat);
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
  const payable = !askPrice && !quoteOnly && !!chosen?.fare;
  const list = useMemo(() => {
    const rows = vehicles.filter((v) => category || kind === "all" || kindOf(v) === kind);
    // Vehicles that seat the group come first, smallest first.
    return [...rows].sort((a, b) => Number(a.seatsMax < pax) - Number(b.seatsMax < pax) || (a.fare?.total ?? 1e12) - (b.fare?.total ?? 1e12));
  }, [vehicles, kind, pax, category]);
  const biggest = Math.max(0, ...vehicles.map((v) => v.seatsMax));

  const go = (n: 1 | 2 | 3) => {
    setError("");
    setStep(n);
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const set = (patch: Partial<Trip>) => setTrip((t) => ({ ...t, ...patch }));

  const requestLabel = chosen?.name ?? category?.name ?? (kind === "car" ? "Car" : "Bus");

  /** The toast is seen at once; the text by the button stays until the next try. */
  const fail = (message: string) => {
    toast.error(message);
    setError(message);
  };

  const submit = async () => {
    if (busy) return;
    setError("");
    setStage(payable ? "saving" : "sending");
    setBusy(true);
    try {
      const contact = { name: person.name.trim(), phone: person.phone.trim(), email: person.email.trim() };
      if (!payable) {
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
        toast.success("Request sent. Quotes are on the way.");
        setDone({ kind: "request" });
        return;
      }
      const body = { ...input, categorySlug: undefined, journeyTime: trip.time, passengers: pax, vehicleSlug, ...contact, paymentType: payType, policyAccepted: agree, expectedTotal: chosen!.fare!.total, notes: person.notes, purpose: category?.name };
      const key = JSON.stringify(body);
      // Paying again after closing the payment window must not create a second booking.
      const current = booking?.key === key ? booking.data : await api<InstantBooking>("/api/public/instant/book", { method: "POST", body: key });
      setBooking({ key, data: current });
      const paid = await payForBooking(current, contact, setStage);
      if (paid) {
        toast.success("Payment received. Your booking is confirmed.");
        setDone({ kind: "paid", ref: current.bookingRef, amount: current.amountDue });
      } else fail("Payment was not completed. Your details are saved, so you can press Pay again.");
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
        <h2 className="mt-4 font-display text-2xl font-bold">{done.kind === "paid" ? "Your booking is confirmed" : "We have your request"}</h2>
        <p className="mt-2 max-w-prose text-muted-foreground">
          {done.kind === "paid"
            ? `Booking ${done.ref}. We received ${inr(done.amount ?? 0)}. Your driver and vehicle details will be shared before the trip.`
            : `Operators near your pickup can now send you their prices, and our team may call ${person.phone}. ${me?.user ? "Compare the quotes and choose one in your account." : "To compare the quotes online, sign up with the same email or mobile number."}`}
        </p>
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Trip</dt><dd className="font-medium">{trip.from} to {trip.to}</dd></div>
          <div><dt className="text-muted-foreground">When</dt><dd className="font-medium">{niceDate(trip.date)}, {trip.time}</dd></div>
          <div><dt className="text-muted-foreground">Vehicle</dt><dd className="font-medium">{requestLabel}</dd></div>
        </dl>
        {done.kind === "paid" && !me?.user ? (
          <p className="mt-5 max-w-prose rounded-lg bg-secondary p-4 text-sm">
            We made an account for {person.email}. To see this booking online,{" "}
            <Link to="/forgot-password" className="font-semibold text-primary underline underline-offset-4">set a password</Link> with the same email.
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            {done.kind === "paid" ? (
              me?.user ? <Link to={me.user.role === "b2b" ? "/b2b/bookings" : "/customer/bookings"}>See my bookings</Link> : <Link to="/">Back to home</Link>
            ) : me?.user ? (
              <Link to={me.user.role === "b2b" ? "/b2b/quotes" : "/customer/quotes"}>See my quotes</Link>
            ) : (
              <Link to="/signup">Sign up to compare quotes</Link>
            )}
          </Button>
          <Button asChild size="lg" variant="outline"><a href={telLink}><Phone className="h-4 w-4" aria-hidden /> {COMPANY.contactPhoneDisplay}</a></Button>
        </div>
      </div>
    );
  }

  return (
    <div ref={top} className="scroll-mt-24 space-y-4">
      {busy && stage !== "paying" ? <WorkingOverlay {...STAGE_TEXT[stage]} /> : null}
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
            if (quoteOnly) {
              setAskPrice(true);
              go(3);
            } else go(2);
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
          <Button type="submit" size="lg" className="h-12 text-base sm:col-span-2">{quoteOnly ? "Continue" : "See vehicles and fares"}</Button>
        </form>
      </StepBox>

      {quoteOnly ? null : (
        <StepBox
          n={2}
          title="Choose your vehicle"
          state={step === 2 ? "open" : step > 2 ? "done" : "wait"}
          onEdit={() => go(2)}
          summary={chosen ? <><span className="font-medium text-foreground">{chosen.name}</span>{payable ? `, ${inr(chosen.fare!.total)} including GST` : ", price on request"}</> : "Price on request"}
        >
          {quote.isFetching && !quote.data ? <FareSkeleton /> : null}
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
                  ? `${quote.data.route.from} to ${quote.data.route.to} is about ${quote.data.route.distanceKm} km by road. Fares include driver and fuel for the planned distance.`
                  : "We could not find this route on our map. Add the city name to both addresses to see fares, or choose a vehicle and we will call you with the price."}
              </p>
              {pax > biggest && biggest > 0 ? (
                <p className="mb-4 rounded-lg bg-secondary p-4 text-sm">
                  For {pax} people you need more than one vehicle.{" "}
                  <button type="button" className="font-semibold text-primary underline underline-offset-4" onClick={() => { setVehicleSlug(""); setAskPrice(true); go(3); }}>
                    Ask us for a group price
                  </button>
                </p>
              ) : null}
              {!category ? (
                <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter vehicles">
                  {KIND_TABS.map((t) => (
                    <button key={t.key} type="button" aria-pressed={kind === t.key} onClick={() => setKind(t.key)} className={cn("min-h-10 rounded-lg border px-4 text-sm font-semibold", kind === t.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary")}>
                      {t.label}
                    </button>
                  ))}
                </div>
              ) : null}
              <ul className="divide-y divide-border rounded-xl border border-border">
                {list.map((v) => {
                  const small = pax > 0 && v.seatsMax < pax;
                  return (
                    <li key={v.slug} className={cn("grid grid-cols-[6.5rem_1fr] items-center gap-3 p-3 sm:grid-cols-[8rem_1fr_auto] sm:gap-4", small && "opacity-60", v.slug === vehicleSlug && "bg-primary/5")}>
                      <Photo src={v.imageUrl} alt="" className="aspect-video w-full rounded-md" />
                      <div className="min-w-0">
                        <h3 className="font-semibold text-foreground">{v.name}</h3>
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="h-3.5 w-3.5" aria-hidden /> {v.seats}{small ? " (too small for your group)" : ""}</p>
                        {v.fare ? <p className="text-sm text-muted-foreground">{v.fare.kind === "local" ? `Up to ${v.fare.chargedKm} km in the city` : `${v.fare.chargedKm} km, driver and fuel included`}</p> : null}
                      </div>
                      <div className="col-span-2 flex items-center justify-between gap-4 sm:col-span-1 sm:block sm:text-right">
                        <p>
                          <span className="block font-display text-xl font-bold tabular-nums">{v.fare ? inr(v.fare.total) : "On request"}</span>
                          {v.fare ? <span className="text-xs text-muted-foreground">including GST</span> : null}
                        </p>
                        <Button type="button" className="min-h-11 sm:mt-2" disabled={small} variant={v.slug === vehicleSlug ? "default" : "outline"} onClick={() => { setVehicleSlug(v.slug); setAskPrice(!v.fare); go(3); }}>
                          {v.fare ? "Select" : "Get price"}
                        </Button>
                      </div>
                    </li>
                  );
                })}
                {!list.length ? <li className="p-4 text-muted-foreground">No vehicle in this list. Choose “All” to see everything.</li> : null}
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">
                Want to compare prices first?{" "}
                <button type="button" className="min-h-10 font-semibold text-primary underline underline-offset-4" onClick={() => { setVehicleSlug(""); setAskPrice(true); go(3); }}>
                  Get quotes from operators
                </button>
              </p>
            </>
          ) : null}
        </StepBox>
      )}

      <StepBox n={quoteOnly ? 2 : 3} title={payable ? "Your details and payment" : "Your details"} state={step === 3 ? "open" : "wait"}>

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
            <label htmlFor={`${id}-email`} className={labelCls}>Email{payable ? "" : " (optional)"}</label>
            <input id={`${id}-email`} required={payable} type="email" autoComplete="email" value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} className={field} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-notes`} className={labelCls}>Anything we should know? (optional)</label>
            <textarea id={`${id}-notes`} rows={2} maxLength={1000} placeholder="Stops on the way, luggage, flight or train number" value={person.notes} onChange={(e) => setPerson({ ...person, notes: e.target.value })} className={cn(field, "h-auto py-2.5")} />
          </div>

          {payable && chosen?.fare ? (
            <>
              <dl className="space-y-2 rounded-xl bg-secondary p-4 text-sm sm:col-span-2">
                <div className="flex justify-between gap-4"><dt>{chosen.name}, {chosen.fare.kind === "local" ? `up to ${chosen.fare.chargedKm} km` : `${chosen.fare.chargedKm} km`}</dt><dd className="tabular-nums">{inr(chosen.fare.base)}</dd></div>
                {chosen.fare.driver ? <div className="flex justify-between gap-4"><dt>Driver allowance</dt><dd className="tabular-nums">{inr(chosen.fare.driver)}</dd></div> : null}
                <div className="flex justify-between gap-4"><dt>GST ({chosen.fare.gstRate}%)</dt><dd className="tabular-nums">{inr(chosen.fare.gstAmount)}</dd></div>
                <div className="flex justify-between gap-4 border-t border-border pt-2 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{inr(chosen.fare.total)}</dd></div>
                <p className="text-muted-foreground">Toll, parking, state tax and extra km are paid as used.</p>
              </dl>
              <fieldset className="sm:col-span-2">
                <legend className={labelCls}>How much do you want to pay now?</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {([["advance", `Pay ${quote.data?.advancePercent ?? 30}% now`, chosen.fare.advance], ["full", "Pay full amount", chosen.fare.total]] as const).map(([v, l, amount]) => (
                    <label key={v} className={cn("flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-4", payType === v ? "border-primary bg-primary/5" : "border-input")}>
                      <input type="radio" name={`${id}-pay`} className="h-4 w-4 accent-primary" checked={payType === v} onChange={() => setPayType(v)} />
                      <span className="flex-1 font-medium">{l}</span>
                      <span className="font-bold tabular-nums">{inr(amount)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="flex cursor-pointer items-start gap-3 text-sm sm:col-span-2">
                <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-primary" />
                <span>
                  I accept the{" "}
                  <Link to="/policies/refund-cancellation" target="_blank" className="font-medium text-primary underline underline-offset-4">refund and cancellation policy</Link>.
                </span>
              </label>
            </>
          ) : null}

          {error ? <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive sm:col-span-2">{error}</p> : null}

          <Button type="submit" size="lg" disabled={busy} className="h-13 min-h-12 text-base font-semibold sm:col-span-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            {busy ? STAGE_TEXT[stage].title : payable && chosen?.fare ? `Pay ${inr(payType === "full" ? chosen.fare.total : chosen.fare.advance)} and confirm` : "Send request"}
          </Button>
          {payable ? (
            <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground sm:col-span-2">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" aria-hidden /> Paid securely through Razorpay</span>
              <button type="button" className="min-h-10 font-medium text-primary underline underline-offset-4" onClick={() => setAskPrice(true)}>Get quotes from operators instead</button>
            </p>
          ) : chosen?.fare && !quoteOnly ? (
            <p className="text-sm text-muted-foreground sm:col-span-2">
              We will call you before any payment.{" "}
              <button type="button" className="min-h-10 font-medium text-primary underline underline-offset-4" onClick={() => setAskPrice(false)}>Book and pay online now</button>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground sm:col-span-2">Asking for a price is free. We will call you before any payment.</p>
          )}
        </form>
      </StepBox>

      <p className="px-1 text-sm text-muted-foreground">
        Need help? Call <a href={telLink} className="font-semibold text-foreground underline underline-offset-4">{COMPANY.contactPhoneDisplay}</a> or{" "}
        <a href={whatsappLink("Hi, I need help with a booking.")} target="_blank" rel="noreferrer" className="font-semibold text-foreground underline underline-offset-4">message us on WhatsApp</a>.
      </p>
    </div>
  );
}
