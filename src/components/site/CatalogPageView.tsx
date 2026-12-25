import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Phone, Plane, TrainFront } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs, type Crumb } from "@/components/seo/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { TripSearch } from "@/components/site/TripSearch";
import { CategoryCard, CityCard, FaqList, LinkChips, Photo, SectionTitle, VehicleCard } from "@/components/site/cards";
import { COMPANY } from "@/lib/company";
import { GROUP_LABELS, telLink, type CatalogPage, type CategoryGroup, type CityFull } from "@/lib/catalog";

function Section({ children, tint }: Readonly<{ children: ReactNode; tint?: boolean }>) {
  return (
    <section className={tint ? "bg-secondary/60 py-12 sm:py-14" : "py-12 sm:py-14"}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}

const km = (n?: number | null) => (n == null ? "" : n < 1 ? "in the city" : `about ${n} km`);

function crumbsFor(p: CatalogPage): Crumb[] {
  const cat = p.category ? { label: p.category.name, to: `/${p.category.slug}` } : null;
  const city = p.city ? { label: p.city.name, to: `/${p.city.slug}` } : null;
  const own: Crumb[] =
    p.type === "city"
      ? [{ label: "Cities", to: "/locations" }, { label: p.city!.name }]
      : p.type === "city-industry"
        ? [{ label: "Cities", to: "/locations" }, city!, { label: p.industry!.title }]
        : p.type === "category"
          ? [{ label: p.category!.name }]
          : p.type === "category-city"
            ? [cat!, { label: p.city!.name }]
            : p.type === "category-vehicle"
              ? [cat!, { label: p.vehicle!.name }]
              : [cat!, { label: p.city!.name, to: `/${p.category!.slug}/${p.city!.slug}` }, { label: p.vehicle!.name }];
  return own;
}

function CityFacts({ city }: Readonly<{ city: CityFull }>) {
  const rows = [
    city.airport && { icon: Plane, label: "Nearest airport", value: `${city.airport.name}${city.airport.code ? ` (${city.airport.code})` : ""}`, note: km(city.airport.distanceKm) },
    city.railwayStation && { icon: TrainFront, label: "Nearest railway station", value: `${city.railwayStation.name}${city.railwayStation.code ? ` (${city.railwayStation.code})` : ""}`, note: km(city.railwayStation.distanceKm) },
    city.busStand && { icon: MapPin, label: "Main bus stand", value: city.busStand, note: "" },
    city.bestTime && { icon: CalendarDays, label: "Best time to visit", value: city.bestTime, note: "" },
  ].filter((r) => !!r);
  if (!rows.length) return null;
  return (
    <dl className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
      {rows.map((r) => (
        <div key={r.label} className="flex gap-3 bg-card p-4">
          <r.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <div>
            <dt className="text-sm text-muted-foreground">{r.label}</dt>
            <dd className="font-medium text-foreground">{r.value}</dd>
            {r.note ? <dd className="text-sm text-muted-foreground">{r.note}</dd> : null}
          </div>
        </div>
      ))}
    </dl>
  );
}

function PlacesList({ city }: Readonly<{ city: CityFull }>) {
  if (!city.places.length) return null;
  return (
    <ul className="grid gap-x-8 sm:grid-cols-2">
      {city.places.map((p) => (
        <li key={p.name} className="flex items-baseline justify-between gap-4 border-b border-border py-3">
          <span>
            <span className="font-medium text-foreground">{p.name}</span>
            {p.blurb ? <span className="block text-sm text-muted-foreground first-letter:uppercase">{p.blurb}</span> : null}
          </span>
          {p.distanceKm != null ? <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{p.distanceKm < 1 ? "City centre" : `${p.distanceKm} km`}</span> : null}
        </li>
      ))}
    </ul>
  );
}

const GROUPS: CategoryGroup[] = ["bus", "car", "car-service", "service"];

export function CatalogPageView({ page: p }: Readonly<{ page: CatalogPage }>) {
  const { city, category, vehicle } = p;
  const nearby = p.nearby ?? [];
  const cityPath = city ? `/${city.slug}` : "";
  const heroImage = vehicle?.imageUrl || city?.image?.url || category?.imageUrl || "/images/site/coach-hills.webp";
  const heroIsPlace = !vehicle && !!city?.image?.url;
  // A vehicle keeps its category in the address; on a city page we use the vehicle’s first category.
  const vehiclePath = (slug: string, cats: string[]) => {
    const cat = category?.slug ?? cats[0];
    return `/${cat}${cityPath}/${slug}`;
  };
  const others = vehicle ? p.vehicles.filter((v) => v.slug !== vehicle.slug).slice(0, 8) : p.vehicles;
  const vans = p.type === "city" ? pickForCity(p) : others;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-16">
        <div className="border-b border-border bg-secondary/60">
          <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 lg:px-8">
            <Breadcrumbs items={crumbsFor(p)} />
            <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr]">
              <div>
                <h1 className="text-balance font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{p.h1}</h1>
                <p className="mt-3 max-w-[62ch] leading-relaxed text-muted-foreground">{p.intro}</p>
                {vehicle ? (
                  <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                    {vehicle.seats ? (
                      <div>
                        <dt className="text-sm text-muted-foreground">Capacity</dt>
                        <dd className="font-display text-2xl font-bold">{vehicle.seats}</dd>
                      </div>
                    ) : null}
                  </dl>
                ) : null}
                {category?.options.length && !vehicle ? (
                  <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-foreground">
                    {category.options.map((o) => (
                      <li key={o} className="before:mr-2 before:text-primary before:content-['✓']">{o}</li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button asChild size="lg" className="h-12 px-6 text-base">
                    <Link to="/book" search={{ from: city?.name, cat: category?.slug, vehicle: vehicle?.slug }}>
                      {category?.bookingMode === "quote" || p.type === "city-industry" ? "Get a price" : "Check fare & book"}
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="h-12 px-5 text-base">
                    <a href={telLink}>
                      <Phone className="h-4 w-4" aria-hidden /> {COMPANY.contactPhoneDisplay}
                    </a>
                  </Button>
                </div>
              </div>
              <figure>
                <Photo src={heroImage} alt={vehicle?.name ?? city?.image?.caption ?? p.h1} cover={heroIsPlace} eager className={`${heroIsPlace ? "aspect-[3/2]" : "aspect-video"} w-full rounded-2xl border border-border`} />
                {heroIsPlace ? (
                  <figcaption className="mt-2 text-xs text-muted-foreground">
                    {city?.image?.caption}
                    {city?.image?.credit ? (
                      <>
                        {" · Photo: "}
                        {city.image.source ? (
                          <a href={city.image.source} target="_blank" rel="noreferrer nofollow" className="underline underline-offset-2">
                            {city.image.credit}
                          </a>
                        ) : (
                          city.image.credit
                        )}
                      </>
                    ) : null}
                  </figcaption>
                ) : null}
              </figure>
            </div>
          </div>
        </div>

        {category?.bookingMode !== "quote" && p.type !== "city-industry" ? (
          <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
            <TripSearch key={p.path} defaultFrom={city?.name ?? ""} category={category?.slug} vehicle={vehicle?.slug} fixedKind={!!category} />
          </div>
        ) : null}

        {vans.length ? (
          <Section>
            <SectionTitle
              title={vehicle ? `Other options${city ? ` in ${city.name}` : ""}` : `Vehicles you can book${city ? ` in ${city.name}` : ""}`}
              text={vehicle ? undefined : "Enter your trip to see the full fare with GST before you pay."}
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {vans.map((v) => (
                <VehicleCard key={v.slug} vehicle={v} to={vehiclePath(v.slug, v.rentalCategorySlugs)} />
              ))}
            </div>
          </Section>
        ) : null}

        {p.type === "city" && p.categories ? (
          <Section tint>
            <SectionTitle title={`Everything you can book in ${city!.name}`} text="Open any option to see vehicles and fares for it." />
            <div className="space-y-8">
              {GROUPS.map((g) => (
                <div key={g}>
                  <h3 className="mb-3 font-display text-lg font-semibold">{GROUP_LABELS[g]}</h3>
                  <LinkChips items={p.categories!.filter((c) => c.group === g).map((c) => ({ to: `/${c.slug}/${city!.slug}`, label: c.name }))} />
                </div>
              ))}
            </div>
          </Section>
        ) : null}

        {city ? (
          <Section tint={p.type !== "city"}>
            <div className="grid gap-10 lg:grid-cols-2">
              <div>
                <SectionTitle title={`Reaching ${city.name}`} text="Distances are approximate and measured from the city centre." />
                <CityFacts city={city} />
                {city.localAreas.length ? (
                  <p className="mt-4 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Pickup areas:</span> {city.localAreas.join(", ")}
                  </p>
                ) : null}
              </div>
              {city.places.length ? (
                <div>
                  <SectionTitle title={`Places to visit near ${city.name}`} text="Add any of these as a stop on your trip." />
                  <PlacesList city={city} />
                </div>
              ) : null}
            </div>
          </Section>
        ) : null}

        {p.routes?.length ? (
          <Section tint>
            <SectionTitle title={`Popular routes from ${city!.name}`} />
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {p.routes.map((r) => (
                <li key={r.slug}>
                  <Link
                    to="/book"
                    search={{ from: city!.name, to: r.name }}
                    className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 hover:border-primary"
                  >
                    <span className="font-medium text-foreground">
                      {city!.name} to {r.name}
                    </span>
                    <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{r.distanceKm} km</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {nearby.length ? (
          <Section>
            <SectionTitle title={category ? `${category.name} near ${city!.name}` : `Cities near ${city!.name}`} />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {nearby.map((c) => (
                <CityCard key={c.slug} city={c} to={category ? `/${category.slug}/${c.slug}` : p.industry ? `/${c.slug}/${p.industry.slug}` : `/${c.slug}`} />
              ))}
            </div>
          </Section>
        ) : null}

        {p.popularCities?.length ? (
          <Section tint>
            <SectionTitle title={`${vehicle?.name ?? category!.name} by city`} text="Choose your pickup city, or see the full list." />
            <LinkChips
              items={p.popularCities.map((c) => ({
                to: vehicle ? `/${category!.slug}/${c.slug}/${vehicle.slug}` : `/${category!.slug}/${c.slug}`,
                label: c.name,
              }))}
            />
            <Link to="/locations" search={{ cat: category!.slug }} className="mt-5 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline">
              See all cities
            </Link>
          </Section>
        ) : null}

        {p.related?.length && !vehicle ? (
          <Section>
            <SectionTitle title={city ? `More in ${city.name}` : "You may also need"} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {p.related.slice(0, 4).map((c) => (
                <CategoryCard key={c.slug} category={c} to={`/${c.slug}${cityPath}`} />
              ))}
            </div>
            <div className="mt-5">
              <LinkChips items={p.related.slice(4).map((c) => ({ to: `/${c.slug}${cityPath}`, label: c.name }))} />
            </div>
          </Section>
        ) : null}

        {p.industries?.length ? (
          <Section>
            <SectionTitle title={`Staff & industry transport in ${city!.name}`} />
            <LinkChips items={p.industries.map((i) => ({ to: `/${city!.slug}/${i.slug}`, label: i.title }))} />
          </Section>
        ) : null}

        {p.faqs.length ? (
          <Section tint>
            <SectionTitle title="Common questions" />
            <FaqList faqs={p.faqs} />
          </Section>
        ) : null}
      </main>
      <Footer />
    </div>
  );
}

/** One or two vehicles of each kind, so a city page shows the full range without a long list. */
function pickForCity(p: CatalogPage) {
  const wanted: [string, number][] = [
    ["luxury-bus-rental", 2],
    ["urbania-rental", 1],
    ["tempo-traveller-rental", 2],
    ["mini-bus-rental", 1],
    ["suv-taxi", 1],
    ["sedan-taxi", 1],
  ];
  const picked = wanted.flatMap(([cat, n]) => p.vehicles.filter((v) => v.rentalCategorySlugs[0] === cat).slice(0, n));
  return picked.length >= 4 ? picked : p.vehicles.slice(0, 8);
}
