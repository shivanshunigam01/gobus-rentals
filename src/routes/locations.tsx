import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { ListingLink } from "@/components/site/ListingLink";
import { CityCard, SectionTitle } from "@/components/site/cards";
import { catalogQuery, citiesQuery, whatsappLink, type CityLite } from "@/lib/catalog";
import { queryClient } from "@/lib/query-client";
import { buildPageMeta } from "@/lib/seo/buildMeta";
import { breadcrumbSchema } from "@/lib/seo/schemas";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/locations")({
  validateSearch: (s: Record<string, unknown>): { cat?: string } => (typeof s.cat === "string" ? { cat: s.cat } : {}),
  loader: () => queryClient.ensureQueryData(citiesQuery).catch(() => [] as CityLite[]),
  head: () => {
    const { meta, links } = buildPageMeta({
      title: "Cities We Serve | Bus & Taxi Rental Across India",
      description: "Find bus, tempo traveller, Urbania and taxi rental in your city. Browse every city by state and see vehicles, fares and local travel details.",
      path: "/locations",
      keywords: "bus rental cities India, taxi service by city, bus hire near me",
    });
    return { meta: [...meta, { "script:ld+json": breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Cities", path: "/locations" }]) }], links };
  },
  component: LocationsPage,
});

function LocationsPage() {
  const initial = Route.useLoaderData();
  const { cat } = Route.useSearch();
  const { data: cities = initial, isPending, isError } = useQuery({ ...citiesQuery, initialData: initial.length ? initial : undefined });
  const { data: catalog } = useQuery({ ...catalogQuery, enabled: !!cat });
  const category = catalog?.categories.find((c) => c.slug === cat);
  const [q, setQ] = useState("");

  const states = useMemo(() => {
    const term = q.trim().toLowerCase();
    const map = new Map<string, CityLite[]>();
    for (const c of cities) {
      if (term && !c.name.toLowerCase().includes(term) && !c.stateName.toLowerCase().includes(term)) continue;
      map.set(c.stateName, [...(map.get(c.stateName) ?? []), c]);
    }
    return [...map].sort(([a], [b]) => a.localeCompare(b));
  }, [cities, q]);

  const pathFor = (c: CityLite) => (category ? `/${category.slug}/${c.slug}` : `/${c.slug}`);
  const popular = cities.filter((c) => c.featured && c.imageUrl).slice(0, 8);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-16">
        <div className="border-b border-border bg-secondary/60">
          <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 lg:px-8">
            <Breadcrumbs items={category ? [{ label: category.name, to: `/${category.slug}` }, { label: "Cities" }] : [{ label: "Cities" }]} />
            <h1 className="text-balance font-display text-3xl font-bold tracking-tight sm:text-4xl">{category ? `${category.name}: choose your city` : "Find your city"}</h1>
            <p className="mt-2 text-muted-foreground">Open a city to see its vehicles, fares, nearest airport and station.</p>
            <label className="relative mt-5 block max-w-xl">
              <span className="sr-only">Search city or state</span>
              <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search city or state"
                className="h-12 w-full rounded-lg border border-input bg-background pl-11 pr-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          {!q && popular.length ? (
            <section className="mb-14">
              <SectionTitle title="Popular cities" />
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {popular.map((c) => (
                  <CityCard key={c.slug} city={c} to={pathFor(c)} />
                ))}
              </div>
            </section>
          ) : null}

          {isPending ? <PageLoader compact label="Loading cities…" /> : null}
          {isError && !cities.length ? <p className="text-destructive">Cities could not be loaded. Please refresh the page.</p> : null}
          {!isPending && !states.length && cities.length ? (
            <div className="max-w-xl rounded-xl border border-border bg-card p-5">
              <p className="font-medium">We have no page for “{q}” yet, but we can still arrange a vehicle.</p>
              <p className="mt-2 text-muted-foreground">
                <Link to="/book" search={{ from: q }} className="font-semibold text-primary underline underline-offset-4">
                  Book from {q}
                </Link>{" "}
                or{" "}
                <a href={whatsappLink(`Hi, I need a vehicle in ${q}.`)} target="_blank" rel="noreferrer" className="font-semibold text-primary underline underline-offset-4">
                  ask on WhatsApp
                </a>
                .
              </p>
            </div>
          ) : null}

          <div className="space-y-10">
            {states.map(([state, list]) => (
              <section key={state} aria-labelledby={`st-${state}`}>
                <h2 id={`st-${state}`} className="mb-3 border-b border-border pb-2 font-display text-xl font-bold">
                  {state} <span className="text-sm font-normal tabular-nums text-muted-foreground">{list.length}</span>
                </h2>
                <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-5">
                  {list.map((c) => (
                    <li key={c.slug}>
                      <ListingLink to={pathFor(c)} className="inline-flex min-h-11 items-center text-foreground hover:text-primary hover:underline">
                        {c.name}
                      </ListingLink>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
