import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CarFront, IndianRupee, MapPinned, Phone, ReceiptText, ShieldCheck, UserRound } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { OffersSection } from "@/components/home/OffersSection";
import { CustomerReviewsSection, LatestBlogsSection } from "@/components/home/SolutionsSections";
import { CardSkeletons, CategoryCard, CityCard, FaqList, LinkChips, SectionTitle } from "@/components/site/cards";
import { HeroVideo } from "@/components/site/HeroVideo";
import { TripSearch } from "@/components/site/TripSearch";
import { catalogQuery, citiesQuery, telLink } from "@/lib/catalog";
import { COMPANY } from "@/lib/company";
import { queryClient } from "@/lib/query-client";
import { buildPageMeta } from "@/lib/seo/buildMeta";
import { faqPageSchema } from "@/lib/seo/schemas";

const faqs = [
  { question: "How do I book a bus or car?", answer: "Type your pickup and drop address, choose the date and pick a vehicle. You see the full fare with GST, then confirm by paying a part of it online." },
  { question: "Can I talk to someone before paying?", answer: `Yes. Send your trip as a request and we call you with a price, or call ${COMPANY.contactPhoneDisplay} any time.` },
  { question: "Which vehicles can I book?", answer: "Hatchbacks, sedans, SUVs, premium and electric cars, tempo travellers, Force Urbania, mini buses, and Volvo, Scania and sleeper coaches. All come with a driver." },
  { question: "What is included in the fare?", answer: "The vehicle, driver, driver allowance and fuel for the planned distance. Toll, parking, state entry tax and extra distance are paid as used." },
  { question: "Do you arrange transport for companies?", answer: "Yes. We handle employee pickup and drop, events and monthly contracts with GST invoices. Open a business account to manage trips for your team." },
];

export const Route = createFileRoute("/")({
  loader: async () => {
    // The page still opens if the API is slow or down; the sections load again in the browser.
    const [catalog, cities] = await Promise.all([
      queryClient.ensureQueryData(catalogQuery).catch(() => undefined),
      queryClient.ensureQueryData(citiesQuery).catch(() => undefined),
    ]);
    return { catalog, cities: cities?.filter((c) => c.featured) };
  },
  head: () => {
    const { meta, links } = buildPageMeta({
      title: "Bus, Tempo Traveller & Taxi Rental in India",
      description: "Book luxury buses, tempo travellers, Urbania and taxis with driver across India. Enter pickup and drop, see the fare with GST and pay online.",
      path: "/",
      keywords: "luxury bus rental, bus rental in India, tempo traveller on rent, Urbania rental, taxi booking, corporate bus rental",
    });
    return { meta: [...meta, { "script:ld+json": faqPageSchema(faqs) }], links };
  },
  component: Home,
});

const wrap = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";

function Home() {
  const initial = Route.useLoaderData();
  const { data: catalog, isLoading: catalogLoading } = useQuery({ ...catalogQuery, initialData: initial.catalog });
  const { data: allCities, isLoading: citiesLoading } = useQuery({ ...citiesQuery, enabled: !initial.cities });
  const cities = initial.cities ?? allCities?.filter((c) => c.featured) ?? [];
  const by = (group: string) => (catalog?.categories ?? []).filter((c) => c.group === group);
  const buses = by("bus").filter((c) => c.featured);
  const photoCities = ["delhi", "jaipur", "chandigarh", "manali", "amritsar", "mumbai", "bengaluru", "udaipur"].map((s) => cities.find((c) => c.slug === s)).filter((c) => !!c);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-16">
        <section className="relative">
          <HeroVideo />
          <div className={`${wrap} relative pb-8 pt-14 sm:pt-28 lg:pb-12 lg:pt-36`}>
            <h1 className="max-w-[17ch] text-balance font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Buses, vans and cars with a driver, anywhere in India
            </h1>
            <p className="mt-4 max-w-[46ch] text-lg text-white/90">Tell us where you are going. See the full fare, then book online.</p>
            <TripSearch className="mt-8 border-0" />
          </div>
        </section>

        <section aria-label="What you get" className="border-b border-border bg-card">
          <ul className={`${wrap} grid grid-cols-2 gap-x-6 gap-y-5 py-6 lg:grid-cols-4`}>
            {(
              [
                [ReceiptText, "Full fare before you pay", "GST included"],
                [UserRound, "Driver included", "With every vehicle"],
                [ShieldCheck, "Secure payment", "Through Razorpay"],
                [Phone, "Talk to a person", COMPANY.contactPhoneDisplay],
              ] as const
            ).map(([Icon, title, text]) => (
              <li key={title} className="flex items-start gap-3">
                <Icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">{title}</p>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${wrap} py-14 sm:py-16`}>
          <SectionTitle title="Buses and vans" text="From a 9 seater tempo traveller to a full-size Volvo coach." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {catalogLoading ? <CardSkeletons count={8} /> : null}
            {buses.slice(0, 8).map((c) => (
              <CategoryCard key={c.slug} category={c} to={`/${c.slug}`} />
            ))}
          </div>
          <details className="mt-6">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-primary">See all bus services</summary>
            <div className="pt-3">
              <LinkChips items={by("bus").filter((c) => !buses.slice(0, 8).includes(c)).map((c) => ({ to: `/${c.slug}`, label: c.name }))} />
            </div>
          </details>
        </section>

        <section className="bg-secondary/60 py-14 sm:py-16">
          <div className={wrap}>
            <SectionTitle title="Cars and taxis" text="Hatchback to Mercedes-Benz, for the city, the airport or another state." />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {catalogLoading ? <CardSkeletons count={6} /> : null}
              {by("car").map((c) => (
                <CategoryCard key={c.slug} category={c} to={`/${c.slug}`} />
              ))}
            </div>
            <div className="mt-6">
              <LinkChips items={by("car-service").map((c) => ({ to: `/${c.slug}`, label: c.name }))} />
            </div>
          </div>
        </section>

        <section className={`${wrap} py-14 sm:py-16`}>
          <SectionTitle title="Start from your city" text="Each city page has vehicles, fares, the nearest airport and station, and places to see." />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {citiesLoading ? <CardSkeletons count={8} /> : null}
            {photoCities.map((c) => (
              <CityCard key={c.slug} city={c} to={`/${c.slug}`} />
            ))}
          </div>
          <Button asChild variant="outline" size="lg" className="mt-6 h-12">
            <Link to="/locations">See all cities</Link>
          </Button>
        </section>

        <section className="border-y border-border bg-card py-14 sm:py-16">
          <div className={wrap}>
            <SectionTitle title="How booking works" />
            <ol className="grid gap-4 md:grid-cols-3">
              {(
                [
                  [MapPinned, "Enter your trip", "Pickup address, drop address, date and number of people."],
                  [CarFront, "Choose a vehicle", "Compare vehicles for your route. Each one shows the full fare with GST."],
                  [IndianRupee, "Pay a part and travel", "Confirm online with Razorpay. We share driver details before your trip."],
                ] as const
              ).map(([Icon, title, text], i) => (
                <li key={title} className="rounded-2xl border border-border bg-background p-6">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary text-primary-foreground">
                    <Icon className="h-6 w-6" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold">{i + 1}. {title}</h3>
                  <p className="mt-1 text-muted-foreground">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`${wrap} py-14 sm:py-16`}>
          <SectionTitle title="Yatra, tours and special services" />
          <LinkChips items={by("service").map((c) => ({ to: `/${c.slug}`, label: c.name }))} />
        </section>

        <section className={`${wrap} pb-14 sm:pb-16`}>
          <div className="grid overflow-hidden rounded-2xl bg-slate-950 text-white lg:grid-cols-2">
            <div className="p-6 sm:p-10">
              <h2 className="text-balance font-display text-2xl font-bold sm:text-3xl">Transport for your company</h2>
              <p className="mt-3 max-w-prose leading-relaxed text-slate-300">Employee pickup and drop, events and monthly contracts. One account for your team, with GST invoices.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-12 bg-white text-slate-950 hover:bg-slate-200"><Link to="/b2b/register">Open a business account</Link></Button>
                <Button asChild size="lg" variant="outline" className="h-12 border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"><Link to="/industries">See industries</Link></Button>
              </div>
            </div>
            <img src="/images/site/coach-interior.webp" alt="Reclining seats inside a luxury coach" width={1024} height={682} loading="lazy" decoding="async" className="h-56 w-full object-cover lg:h-full" />
          </div>
        </section>

        <OffersSection />
        <CustomerReviewsSection />
        <LatestBlogsSection />

        <section className={`${wrap} py-14 sm:py-16`}>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <SectionTitle title="Common questions" text="Still not sure? Call us, we are happy to help." />
              <Button asChild size="lg" variant="outline" className="h-12"><a href={telLink}><Phone className="h-4 w-4" aria-hidden /> {COMPANY.contactPhoneDisplay}</a></Button>
            </div>
            <FaqList faqs={faqs} />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
