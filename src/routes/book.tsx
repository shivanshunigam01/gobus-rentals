import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BookTrip } from "@/components/site/BookTrip";
import type { BookSearch } from "@/lib/catalog";
import { buildPageMeta } from "@/lib/seo/buildMeta";

const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).slice(0, 300) : undefined);
const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

export const Route = createFileRoute("/book")({
  validateSearch: (s: Record<string, unknown>): BookSearch => {
    const out: BookSearch = {
      from: text(s.from),
      to: text(s.to),
      date: day(s.date),
      ret: day(s.ret),
      trip: s.trip === "round" ? "round" : s.trip === "oneway" ? "oneway" : undefined,
      pax: Number(s.pax) > 0 ? Math.floor(Number(s.pax)) : undefined,
      cat: text(s.cat),
      vehicle: text(s.vehicle),
    };
    return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined));
  },
  head: () =>
    buildPageMeta({
      title: "Book a Bus, Tempo Traveller or Taxi Online",
      description: "Enter pickup and drop address, choose a vehicle, and send a free booking request. Our team will call you to confirm your trip.",
      path: "/book",
      keywords: "book bus online, tempo traveller booking, bus rental quote, taxi booking India",
    }),
  component: BookPage,
});

function BookPage() {
  const search = Route.useSearch();
  return (
    <div className="min-h-screen bg-secondary/60">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-24 sm:px-6">
        <h1 className="font-display text-3xl font-bold tracking-tight">Book your trip</h1>
        <p className="mb-6 mt-2 text-muted-foreground">Tell us your trip details. We will call you to confirm before any payment.</p>
        <BookTrip key={JSON.stringify(search)} search={search} />
      </main>
      <Footer />
    </div>
  );
}
