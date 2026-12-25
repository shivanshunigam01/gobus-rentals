import { useEffect, useId, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Loader2, MapPin, Plane, TrainFront } from "lucide-react";
import { fetchPlaces, type Place } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const icons = { city: Building2, airport: Plane, station: TrainFront, area: MapPin, pin: MapPin } as const;

/** A PIN code at the end of what was typed, whole or still being typed: "House 5, 160017". */
const PIN_AT_END = /(?:^|[\s,-])([1-9]\d{2} ?\d{0,3})\s*$/;

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
  className?: string;
};

/** Free-text address with suggestions. Whatever the customer types is accepted. */
export function PlaceInput({ label, value, onChange, placeholder, required, className }: Readonly<Props>) {
  const id = useId();
  const qc = useQueryClient();
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Suggest for the part being typed, so "12 MG Road, Jai" still finds Jaipur.
  const [term, setTerm] = useState("");

  useEffect(() => {
    const pin = PIN_AT_END.exec(value)?.[1].replace(/\s/g, "");
    const t = setTimeout(() => setTerm(pin || (value.split(",").at(-1) ?? "").trim() || value.trim()), 180);
    return () => clearTimeout(t);
  }, [value]);

  const { data, isFetching } = useQuery({
    queryKey: ["places", term.toLowerCase()],
    queryFn: () => fetchPlaces(term),
    enabled: open,
    staleTime: 5 * 60_000,
  });
  const places = data?.places ?? [];

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pick = (p: Place) => {
    const typed = (p.type === "pin" ? value.replace(PIN_AT_END, "") : value.split(",").slice(0, -1).join(",")).replace(/[\s,-]+$/, "").trim();
    onChange(typed ? `${typed}, ${p.label}` : p.label);
    setOpen(false);
    setActive(-1);
  };

  const fullPin = /^[1-9]\d{5}$/.test(term);
  const unknownPin = fullPin && !!data && !places.length && !isFetching;

  /** A PIN code typed without choosing a suggestion still becomes a full address. */
  const settle = async () => {
    setOpen(false);
    const pin = PIN_AT_END.exec(value)?.[1].replace(/\s/g, "");
    if (pin?.length !== 6) return;
    const found = await qc.fetchQuery({ queryKey: ["places", pin], queryFn: () => fetchPlaces(pin), staleTime: 5 * 60_000 }).catch(() => null);
    const place = found?.places.find((p) => p.type === "pin");
    // Leave it alone if more was typed while we were looking.
    if (place && input.current?.value === value) pick(place);
  };

  const showList = open && places.length > 0;

  return (
    <div ref={wrap} className={cn("relative", className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" aria-hidden />
        <input
          ref={input}
          id={id}
          value={value}
          required={required}
          autoComplete="off"
          placeholder={placeholder}
          role="combobox"
          aria-expanded={showList}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          onFocus={() => setOpen(true)}
          onBlur={() => void settle()}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" || e.key === "Tab") setOpen(false);
            if (!showList) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const step = e.key === "ArrowDown" ? 1 : -1;
              setActive((i) => (i + step + places.length) % places.length);
            } else if (e.key === "Enter" && active >= 0) {
              e.preventDefault();
              pick(places[active]);
            }
          }}
          className="h-12 w-full rounded-lg border border-input bg-background pl-9 pr-9 text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
        {open && isFetching ? <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-primary" aria-hidden /> : null}
      </div>
      {showList ? (
        <ul id={`${id}-list`} role="listbox" className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 min-w-64 overflow-y-auto rounded-lg border border-border bg-popover py-1 shadow-xl">
          {places.map((p, i) => {
            const Icon = icons[p.type] ?? MapPin;
            return (
              <li
                key={p.label}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(p);
                }}
                className={cn("flex cursor-pointer items-center gap-2.5 px-3 py-2.5 text-sm text-foreground hover:bg-secondary", i === active && "bg-secondary")}
              >
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                {p.label}
              </li>
            );
          })}
        </ul>
      ) : null}
      {unknownPin ? <p role="status" className="mt-1.5 text-sm text-destructive">We could not find PIN code {term}. Please check it, or type the area and city.</p> : null}
    </div>
  );
}
