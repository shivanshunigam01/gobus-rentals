import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, MessageCircle, Phone, RotateCcw, Send, X } from "lucide-react";
import { api } from "@/lib/api";
import { catalogQuery, fetchPlaces, isoDay, telLink, whatsappLink, type CategoryGroup } from "@/lib/catalog";
import { COMPANY } from "@/lib/company";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Lang = "en" | "hi";
type Step = "group" | "category" | "from" | "to" | "trip" | "date" | "ret" | "pax" | "name" | "phone" | "summary" | "sent";
type Msg = { by: "bot" | "me"; text: string };
type Answers = { group?: CategoryGroup; category?: string; categoryName?: string; from?: string; to?: string; trip?: "oneway" | "round"; date?: string; ret?: string; pax?: number; name?: string; phone?: string };

const T = {
  en: {
    hello: "Hi! I can help you book a vehicle or any travel service. What do you need?",
    category: "Good. Which one do you want?",
    from: "Where should we pick you up? Type the address or city.",
    to: "Where do you want to go?",
    trip: "One way or round trip?",
    date: "Which date do you travel?",
    ret: "When do you come back?",
    pax: "How many people are travelling?",
    name: "What is your name?",
    phone: "Your 10 digit mobile number?",
    summary: "Please check your trip:",
    sent: "Done! Our team will call you soon with the price.",
    badPhone: "That number does not look right. Please type a 10 digit mobile number.",
    badPax: "Please type the number of people, like 12.",
    notFound: "I did not find that. Please choose from the buttons.",
    sending: "Sending your request…",
    loading: "Loading…",
    call: "Call us",
    failed: "I could not send it. Please try again, or message us on WhatsApp.",
    oneway: "One way",
    round: "Round trip",
    send: "Send request",
    pay: "See fares and pay online",
    restart: "Start again",
    more: "Show all",
    type: "Type your answer",
    ok: "Continue",
    wa: "Chat with a person on WhatsApp",
    groups: { bus: "Bus or van", car: "Car", "car-service": "Taxi service", service: "Travel service" },
    labels: { need: "Need", from: "From", to: "To", date: "Date", ret: "Return", pax: "People", name: "Name", phone: "Mobile" },
  },
  hi: {
    hello: "नमस्ते! मैं गाड़ी या कोई भी ट्रैवल सर्विस बुक करने में मदद कर सकता हूँ। आपको क्या चाहिए?",
    category: "ठीक है। इनमें से कौन सा चाहिए?",
    from: "आपको कहाँ से पिक करना है? पता या शहर लिखें।",
    to: "आपको कहाँ जाना है?",
    trip: "एक तरफ़ जाना है या आना-जाना?",
    date: "किस तारीख को जाना है?",
    ret: "वापसी कब है?",
    pax: "कितने लोग जाएँगे?",
    name: "आपका नाम?",
    phone: "आपका 10 अंकों का मोबाइल नंबर?",
    summary: "कृपया अपनी यात्रा देख लें:",
    sent: "हो गया! हमारी टीम जल्दी ही कीमत के साथ आपको कॉल करेगी।",
    badPhone: "नंबर सही नहीं लग रहा। कृपया 10 अंकों का मोबाइल नंबर लिखें।",
    badPax: "कृपया लोगों की संख्या लिखें, जैसे 12।",
    notFound: "यह नहीं मिला। कृपया नीचे से चुनें।",
    sending: "आपकी रिक्वेस्ट भेज रहे हैं…",
    loading: "लोड हो रहा है…",
    call: "कॉल करें",
    failed: "भेज नहीं पाए। कृपया फिर कोशिश करें या WhatsApp करें।",
    oneway: "एक तरफ़",
    round: "आना-जाना",
    send: "रिक्वेस्ट भेजें",
    pay: "किराया देखें और ऑनलाइन पेमेंट करें",
    restart: "फिर से शुरू करें",
    more: "सभी देखें",
    type: "अपना जवाब लिखें",
    ok: "आगे बढ़ें",
    wa: "WhatsApp पर हमसे बात करें",
    groups: { bus: "बस या वैन", car: "कार", "car-service": "टैक्सी सर्विस", service: "ट्रैवल सर्विस" },
    labels: { need: "ज़रूरत", from: "कहाँ से", to: "कहाँ तक", date: "तारीख", ret: "वापसी", pax: "लोग", name: "नाम", phone: "मोबाइल" },
  },
} as const;

const GROUPS: CategoryGroup[] = ["bus", "car", "car-service", "service"];
const chip = "min-h-10 rounded-full border border-primary/40 bg-card px-3.5 shadow-sm transition-colors text-left text-sm font-medium text-primary hover:bg-primary hover:text-primary-foreground";

/** Three moving dots while the chat waits for the server. */
function Typing({ label }: Readonly<{ label: string }>) {
  return (
    <div role="status" className="flex w-fit items-center gap-2.5 rounded-2xl rounded-bl-md bg-card px-3.5 py-2.5 text-sm text-muted-foreground shadow-sm">
      <span className="flex gap-1" aria-hidden>
        {[0, 150, 300].map((d) => (
          <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none" style={{ animationDelay: `${d}ms` }} />
        ))}
      </span>
      {label}
    </div>
  );
}

export default function ChatBot({ onClose }: Readonly<{ onClose: () => void }>) {
  const navigate = useNavigate();
  const { data: catalog, isPending: catalogLoading } = useQuery(catalogQuery);
  const [lang, setLang] = useState<Lang>("en");
  const t = T[lang];
  const [step, setStep] = useState<Step>("group");
  const [a, setA] = useState<Answers>({});
  const [msgs, setMsgs] = useState<Msg[]>([{ by: "bot", text: T.en.hello }]);
  const [text, setText] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
    inputRef.current?.focus({ preventScroll: true });
  }, [msgs, step, showAll, busy]);

  const isPlace = step === "from" || step === "to";
  const { data: found, isFetching: searching } = useQuery({
    queryKey: ["places", text.trim().toLowerCase()],
    queryFn: () => fetchPlaces(text.trim()),
    enabled: isPlace,
    staleTime: 5 * 60_000,
  });

  const options = useMemo(() => {
    const rows = (catalog?.categories ?? []).filter((c) => c.group === a.group);
    return showAll || rows.length <= 9 ? rows : rows.filter((c) => c.featured).slice(0, 8);
  }, [catalog, a.group, showAll]);
  const hiddenCount = (catalog?.categories ?? []).filter((c) => c.group === a.group).length - options.length;

  const say = (...m: Msg[]) => setMsgs((prev) => [...prev, ...m]);
  const next = (answer: string, patch: Answers, to: Step, prompt?: string) => {
    setA((prev) => ({ ...prev, ...patch }));
    say({ by: "me", text: answer }, { by: "bot", text: prompt ?? t[to === "group" ? "hello" : to] });
    setStep(to);
    setText("");
    setShowAll(false);
  };
  const restart = () => {
    setA({});
    setStep("group");
    setText("");
    setMsgs([{ by: "bot", text: t.hello }]);
  };
  const switchLang = () => {
    const l: Lang = lang === "en" ? "hi" : "en";
    setLang(l);
    say({ by: "bot", text: T[l][step === "group" ? "hello" : step] });
  };

  const pickCategory = (slug: string, name: string, group: CategoryGroup) => next(name, { category: slug, categoryName: name, group }, "from");

  const submitText = (e: FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    if (step === "group" || step === "category") {
      const words = v.toLowerCase().split(/\s+/).filter((w) => w.length > 2 && !["rental", "need", "want", "book", "for", "the"].includes(w));
      const pool = (catalog?.categories ?? []).filter((c) => step === "group" || c.group === a.group);
      const best = pool
        .map((c) => ({ c, score: words.filter((w) => `${c.name} ${c.tagline} ${c.options.join(" ")}`.toLowerCase().includes(w)).length + words.filter((w) => c.name.toLowerCase().includes(w)).length }))
        .sort((x, y) => y.score - x.score)[0];
      if (best?.score) pickCategory(best.c.slug, best.c.name, best.c.group);
      else {
        say({ by: "me", text: v }, { by: "bot", text: t.notFound });
        setText("");
      }
    } else if (step === "from") next(v, { from: v }, "to");
    else if (step === "to") next(v, { to: v }, "trip");
    else if (step === "pax") {
      const n = Number(v.match(/\d+/)?.[0]);
      if (n > 0) next(String(n), { pax: n }, "name");
      else say({ by: "me", text: v }, { by: "bot", text: t.badPax });
      setText("");
    } else if (step === "name") {
      if (v.length > 1) next(v, { name: v }, "phone");
    } else if (step === "phone") {
      const digits = v.replace(/\D/g, "").replace(/^(91|0)(?=[6-9]\d{9}$)/, "");
      if (/^[6-9]\d{9}$/.test(digits)) next(digits, { phone: digits }, "summary");
      else {
        say({ by: "me", text: v }, { by: "bot", text: t.badPhone });
        setText("");
      }
    }
  };

  const sendRequest = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await api("/api/leads", {
        method: "POST",
        body: JSON.stringify({
          pickup: a.from,
          drop: a.to,
          journeyDate: a.date,
          journeyTime: "09:00",
          returnDate: a.ret,
          passengers: a.pax,
          busType: a.categoryName,
          purpose: a.categoryName,
          notes: "Sent from the website chat. Pickup time to be confirmed.",
          guestName: a.name,
          guestPhone: a.phone,
          source: "chatbot",
        }),
      });
      toast.success(t.sent);
      next(t.send, {}, "sent");
    } catch {
      toast.error(t.failed);
      say({ by: "bot", text: t.failed });
    } finally {
      setBusy(false);
    }
  };

  const payOnline = () => {
    onClose();
    void navigate({ to: "/book", search: { from: a.from, to: a.to, date: a.date, ret: a.ret, trip: a.trip, pax: a.pax, cat: a.category } });
  };

  const canPay = catalog?.categories.find((c) => c.slug === a.category)?.bookingMode === "instant";
  const typed = !["trip", "date", "ret", "summary", "sent"].includes(step);
  const rows: [string, string | number | undefined][] = [
    [t.labels.need, a.categoryName],
    [t.labels.from, a.from],
    [t.labels.to, a.to],
    [t.labels.date, a.date],
    [t.labels.ret, a.ret],
    [t.labels.pax, a.pax],
    [t.labels.name, a.name],
    [t.labels.phone, a.phone],
  ];

  const tripCard = (
    <div className="overflow-hidden rounded-xl bg-card text-sm shadow-sm">
      {step === "sent" ? (
        <p className="flex items-center gap-2 bg-emerald-50 px-3.5 py-2.5 font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden /> {a.categoryName}
        </p>
      ) : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 p-3.5">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="break-words font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-label="Booking assistant"
      lang={lang}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="fixed inset-x-2 bottom-2 top-16 z-[60] flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(620px,calc(100dvh-6rem))] sm:w-[380px]"
    >
      <div className="flex items-center gap-2 bg-primary px-4 py-3 text-primary-foreground">
        <div className="min-w-0 flex-1">
          <p className="font-display font-semibold">Booking assistant</p>
          <button type="button" onClick={switchLang} disabled={busy} className="min-h-7 text-sm underline underline-offset-4">
            {lang === "en" ? "हिंदी में बात करें" : "Switch to English"}
          </button>
        </div>
        <button type="button" onClick={restart} disabled={busy} aria-label={t.restart} title={t.restart} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-white/15 disabled:opacity-40">
          <RotateCcw className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" onClick={onClose} aria-label="Close chat" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-white/15">
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto bg-secondary/60 p-3" aria-live="polite">
        {msgs.map((m, i) => (
          <p key={i} className={cn("w-fit max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2 text-sm", m.by === "me" ? "ml-auto rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-card text-foreground shadow-sm")}>
            {m.text}
          </p>
        ))}

        {step === "group" ? (
          <div className="flex flex-wrap gap-2">
            {GROUPS.map((g) => (
              <button key={g} type="button" className={chip} onClick={() => next(t.groups[g], { group: g }, "category")}>
                {t.groups[g]}
              </button>
            ))}
          </div>
        ) : null}
        {step === "category" && !catalog && catalogLoading ? <Typing label={t.loading} /> : null}
        {step === "category" ? (
          <div className="flex flex-wrap gap-2">
            {options.map((c) => (
              <button key={c.slug} type="button" className={chip} onClick={() => pickCategory(c.slug, c.name, c.group)}>
                {c.name}
              </button>
            ))}
            {hiddenCount > 0 ? (
              <button type="button" className={cn(chip, "border-dashed")} onClick={() => setShowAll(true)}>
                {t.more} ({hiddenCount + options.length})
              </button>
            ) : null}
          </div>
        ) : null}
        {isPlace && searching && !found ? <Typing label={t.loading} /> : null}
        {isPlace ? (
          <div className="flex flex-wrap gap-2">
            {(found?.places ?? []).slice(0, 5).map((p) => (
              <button key={p.label} type="button" className={chip} onClick={() => (step === "from" ? next(p.label, { from: p.label }, "to") : next(p.label, { to: p.label }, "trip"))}>
                {p.label}
              </button>
            ))}
          </div>
        ) : null}
        {step === "trip" ? (
          <div className="flex gap-2">
            <button type="button" className={chip} onClick={() => next(t.oneway, { trip: "oneway", ret: undefined }, "date")}>{t.oneway}</button>
            <button type="button" className={chip} onClick={() => next(t.round, { trip: "round" }, "date")}>{t.round}</button>
          </div>
        ) : null}
        {step === "summary" || step === "sent" ? tripCard : null}
        {step === "summary" ? (
          <div className="space-y-3">
            <div className="flex flex-col gap-2">
              {canPay ? (
                <button type="button" onClick={payOnline} disabled={busy} className="disabled:opacity-50 min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                  {t.pay}
                </button>
              ) : null}
              <button type="button" disabled={busy} aria-busy={busy} onClick={() => void sendRequest()} className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:cursor-wait disabled:opacity-80", canPay ? "border border-primary bg-card text-primary" : "bg-primary text-primary-foreground")}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                {busy ? t.sending : t.send}
              </button>
              <button type="button" disabled={busy} onClick={restart} className="disabled:opacity-40 min-h-10 text-sm text-muted-foreground underline underline-offset-4">{t.restart}</button>
            </div>
            {busy ? <Typing label={t.sending} /> : null}
          </div>
        ) : null}
        {step === "sent" ? (
          <div className="flex flex-wrap gap-2">
            <a href={telLink} className={cn(chip, "inline-flex items-center gap-1.5")}><Phone className="h-3.5 w-3.5" aria-hidden /> {t.call}</a>
            <button type="button" className={chip} onClick={restart}>{t.restart}</button>
          </div>
        ) : null}
        <div ref={end} />
      </div>

      {step === "date" || step === "ret" ? (
        <form
          key={step}
          className="flex gap-2 border-t border-border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            const v = String(new FormData(e.currentTarget).get("day") || "");
            if (!v) return;
            if (step === "date") next(v, { date: v }, a.trip === "round" ? "ret" : "pax");
            else next(v, { ret: v }, "pax");
          }}
        >
          <input name="day" type="date" required aria-label={t[step]} min={step === "ret" ? a.date : isoDay()} className="h-11 flex-1 rounded-lg border border-input bg-background px-3 text-base" />
          <button type="submit" className="h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">{t.ok}</button>
        </form>
      ) : null}
      {typed ? (
        <form onSubmit={submitText} className="flex gap-2 border-t border-border p-3">
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label={t.type}
            placeholder={t.type}
            inputMode={step === "pax" ? "numeric" : step === "phone" ? "tel" : "text"}
            autoComplete={step === "name" ? "name" : step === "phone" ? "tel" : "off"}
            className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-base outline-none focus:border-primary"
          />
          <button type="submit" aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Send className="h-4 w-4" aria-hidden />
          </button>
        </form>
      ) : null}
      <a href={whatsappLink("Hi, I want to book a vehicle.")} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center gap-2 bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800">
        <MessageCircle className="h-4 w-4" aria-hidden /> {t.wa}
        <span className="sr-only">{COMPANY.contactPhoneDisplay}</span>
      </a>
    </div>
  );
}
