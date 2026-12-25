import { useState } from "react";
import { ArrowRight, Bus, Users } from "lucide-react";
import { ListingLink } from "@/components/site/ListingLink";
import { type Category, type CityLite, type Vehicle } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** Shows the whole photo without cropping, and a plain icon if the photo is missing. */
export function Photo({ src, alt, className, cover, eager }: Readonly<{ src?: string; alt: string; className?: string; cover?: boolean; eager?: boolean }>) {
  const [failed, setFailed] = useState("");
  if (!src || failed === src) {
    return (
      <div className={cn("grid place-items-center bg-secondary text-muted-foreground", className)} aria-hidden>
        <Bus className="h-10 w-10 opacity-40" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(src)}
      className={cn(cover ? "bg-muted object-cover" : "bg-white object-contain", className)}
    />
  );
}

export function SectionTitle({ title, text, id }: Readonly<{ title: string; text?: string; id?: string }>) {
  return (
    <div className="mb-6 max-w-2xl">
      <h2 id={id} className="text-balance font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {title}
      </h2>
      {text ? <p className="mt-2 text-muted-foreground">{text}</p> : null}
    </div>
  );
}

const card = "group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-primary/50 hover:shadow-lg";
const zoom = "transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none";

export function VehicleCard({ vehicle, to }: Readonly<{ vehicle: Vehicle; to: string }>) {
  return (
    <ListingLink to={to} className={card}>
      <div className="overflow-hidden border-b border-border">
        <Photo src={vehicle.imageUrl} alt={vehicle.name} className={cn("aspect-video w-full", zoom)} />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="font-display text-base font-semibold text-foreground group-hover:text-primary">{vehicle.name}</h3>
        {vehicle.seats ? (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Users className="h-4 w-4" aria-hidden /> {vehicle.seats}
          </p>
        ) : null}
        <p className="mt-auto flex items-center gap-1 pt-2 text-sm font-semibold text-primary">
          {vehicle.onlineFare ? "Check trip fare" : "Get a price"}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </p>
      </div>
    </ListingLink>
  );
}

export function CategoryCard({ category, to }: Readonly<{ category: Category; to: string }>) {
  return (
    <ListingLink to={to} className={card}>
      <div className="overflow-hidden border-b border-border">
        <Photo src={category.imageUrl} alt="" className={cn("aspect-video w-full", zoom)} />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="flex items-start justify-between gap-2 font-display text-base font-semibold text-foreground group-hover:text-primary">
          {category.name}
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{category.tagline}</p>
      </div>
    </ListingLink>
  );
}

/** Compact text links: used where a page points to many others. */
export function LinkChips({ items }: Readonly<{ items: { to: string; label: string; note?: string }[] }>) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((i) => (
        <li key={i.to}>
          <ListingLink to={i.to} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground hover:border-primary hover:text-primary">
            {i.label}
            {i.note ? <span className="font-normal tabular-nums text-muted-foreground">{i.note}</span> : null}
          </ListingLink>
        </li>
      ))}
    </ul>
  );
}

/** Grey cards that hold the place of a grid while it loads. */
export function CardSkeletons({ count }: Readonly<{ count: number }>) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} aria-hidden className="animate-pulse overflow-hidden rounded-2xl border border-border bg-card">
      <div className="aspect-video bg-muted" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-2/3 rounded bg-muted" />
        <div className="h-3 w-1/2 rounded bg-muted" />
      </div>
    </div>
  ));
}

export function CityCard({ city, to }: Readonly<{ city: CityLite; to: string }>) {
  const note = city.distanceKm ? `about ${city.distanceKm} km by road` : city.stateName;
  if (!city.imageUrl) {
    return (
      <ListingLink to={to} className={cn(card, "justify-end p-4")}>
        <h3 className="font-display text-lg font-semibold text-foreground group-hover:text-primary">{city.name}</h3>
        <p className="text-sm text-muted-foreground">{note}</p>
      </ListingLink>
    );
  }
  return (
    <ListingLink to={to} className="group relative block overflow-hidden rounded-2xl bg-slate-900 shadow-sm transition-shadow hover:shadow-lg">
      <Photo src={city.imageUrl} alt="" cover className={cn("aspect-[4/3] w-full", zoom)} />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-4 pt-12 text-white">
        <h3 className="truncate font-display text-lg font-semibold leading-tight">{city.name}</h3>
        <p className="truncate text-sm text-white/85">{note}</p>
      </div>
    </ListingLink>
  );
}

export function FaqList({ faqs }: Readonly<{ faqs: { question: string; answer: string }[] }>) {
  return (
    <div className="max-w-3xl divide-y divide-border rounded-xl border border-border bg-card">
      {faqs.map((f, i) => (
        <details key={f.question} open={i === 0} className="group px-4 sm:px-5">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium text-foreground [&::-webkit-details-marker]:hidden">
            {f.question}
            <span className="text-xl leading-none text-primary transition-transform group-open:rotate-45" aria-hidden>
              +
            </span>
          </summary>
          <p className="pb-4 leading-relaxed text-muted-foreground">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
