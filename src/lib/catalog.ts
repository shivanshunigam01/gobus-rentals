import { queryOptions } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { COMPANY } from "@/lib/company";

/** City, category and vehicle cards open their own page in a new browser tab. Set to false for the same tab. */
export const OPEN_LISTING_IN_NEW_TAB = true;

export type CategoryGroup = "bus" | "service" | "car" | "car-service";

export const GROUP_LABELS: Record<CategoryGroup, string> = {
  bus: "Buses & vans",
  service: "Travel services",
  car: "Cars",
  "car-service": "Taxi services",
};

export type Category = {
  id: string;
  slug: string;
  name: string;
  group: CategoryGroup;
  tagline: string;
  options: string[];
  imageUrl: string;
  bookingMode: "instant" | "quote";
  featured: boolean;
};

export type Vehicle = {
  id: string;
  slug: string;
  name: string;
  category: string;
  seatsMin: number;
  seatsMax: number;
  seats: string;
  description: string;
  imageUrl: string;
  /** True when the website can show a full trip fare for this vehicle. */
  onlineFare: boolean;
  rentalCategorySlugs: string[];
};

export type CityLite = {
  slug: string;
  name: string;
  stateName: string;
  region?: string;
  featured?: boolean;
  imageUrl?: string;
  distanceKm?: number;
};

type Stop = { name: string; code: string; distanceKm: number | null };

export type CityFull = CityLite & {
  lat?: number | null;
  lng?: number | null;
  airport: Stop | null;
  railwayStation: Stop | null;
  busStand: string;
  bestTime: string;
  localAreas: string[];
  image: { url: string; caption?: string; credit?: string; source?: string } | null;
  places: { name: string; blurb: string; distanceKm?: number | null }[];
};

export type Industry = { slug: string; title: string; shortDescription?: string };

export type CatalogPage = {
  type: "category" | "category-vehicle" | "category-city" | "category-city-vehicle" | "city" | "city-industry";
  path: string;
  seo: { title: string; description: string; keywords: string[] };
  h1: string;
  intro: string;
  faqs: { question: string; answer: string }[];
  noindex?: boolean;
  category?: Category;
  vehicle?: Vehicle;
  vehicles: Vehicle[];
  related?: Category[];
  popularCities?: CityLite[];
  city?: CityFull;
  nearby?: CityLite[];
  categories?: Category[];
  industries?: Industry[];
  industry?: Industry;
  routes?: { slug: string; name: string; stateName: string; distanceKm: number }[];
};

export type CatalogRedirect = { type: "redirect"; to: string };

export type Catalog = { categories: Category[]; vehicles: Vehicle[]; industries: Industry[] };

export type TripType = "oneway" | "round";

export type Fare = {
  kind: "local" | "outstation";
  chargedKm: number;
  base: number;
  driver: number;
  subtotal: number;
  gstRate: number;
  gstAmount: number;
  total: number;
  advance: number;
};

export type TripInput = {
  pickup: string;
  drop: string;
  tripType: TripType;
  journeyDate: string;
  returnDate?: string;
  categorySlug?: string;
};

export type QuotedVehicle = {
  slug: string;
  name: string;
  category: string;
  rentalCategorySlugs: string[];
  seats: string;
  seatsMax: number;
  imageUrl: string;
  fare: Fare | null;
};

export type TripQuote = {
  route: { from: string; to: string; distanceKm: number } | null;
  days: number;
  onlinePay: boolean;
  advancePercent: number;
  vehicles: QuotedVehicle[];
};

export type Place = { label: string; type: "city" | "airport" | "station" | "area" | "pin"; slug: string };

export const fetchCatalogPage = (path: string) =>
  api<CatalogPage | CatalogRedirect>(`/api/public/catalog/page?path=${encodeURIComponent(path)}`);

export const fetchPlaces = (q: string) => api<{ places: Place[] }>(`/api/public/places?q=${encodeURIComponent(q)}`);

export const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  queryFn: () => api<Catalog>("/api/public/catalog"),
  staleTime: 5 * 60_000,
});

export const citiesQuery = queryOptions({
  queryKey: ["catalog-cities"],
  queryFn: () => api<{ cities: CityLite[] }>("/api/public/catalog/cities").then((r) => r.cities),
  staleTime: 5 * 60_000,
});

export const fetchTripQuote = (trip: TripInput) =>
  api<TripQuote>("/api/public/instant/quote", { method: "POST", body: JSON.stringify(trip) });

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export const whatsappLink = (text: string) => `https://wa.me/${COMPANY.whatsappE164}?text=${encodeURIComponent(text)}`;

export const telLink = `tel:+91${COMPANY.contactPhone}`;

/** Local calendar date as YYYY-MM-DD, `days` from today. */
export function isoDay(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export type BookSearch = {
  from?: string;
  to?: string;
  date?: string;
  ret?: string;
  trip?: TripType;
  pax?: number;
  cat?: string;
  vehicle?: string;
};
