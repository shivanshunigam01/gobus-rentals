/** Old addresses → current pages. Keep in step with "redirects" in vercel.json. */
export const LEGACY_PAGE_REDIRECTS: Record<string, string> = {
  "volvo-bus-rental": "/luxury-bus-rental/volvo-b8r",
  "luxury-coach-rental": "/luxury-bus-rental",
  "volvo-buses-rental": "/luxury-bus-rental/volvo-b8r",
  "force-urbania-rental": "/urbania-rental",
  "cab-rental": "/local-taxi-rental",
  "muv-rental": "/premium-muv-group-taxi",
  "hatchback-rental": "/hatchback-taxi",
  "corporate-shuttle-rental": "/employee-transportation-services",
  "airport-shuttle-rental": "/airport-transfer-services",
  kavaratti: "/locations",
  "kavaratti-bus-rental": "/locations",
  "large-coach-rental": "/luxury-bus-rental",
  "bus-with-washroom-rental": "/luxury-bus-rental",
  "mercedes-coach-rental": "/luxury-bus-rental/mercedes-coach",
  "bharatbenz-bus-rental": "/luxury-bus-rental/bharatbenz-bus",
  "toyota-minibus-rental": "/mini-bus-rental",
  "isuzu-bus-rental": "/mini-bus-rental",
  "mitsubishi-bus-rental": "/mini-bus-rental",
  "motorhome-rental": "/group-tour-travel-bus-rental",
  "innova-crysta-rental": "/suv-taxi/innova-crysta",
  "employee-shuttle-rental": "/employee-transportation-services",
  "sedan-rental": "/sedan-taxi",
  "suv-rental": "/suv-taxi",
};

/** /{city}/rental/{type} → [category, vehicle?] */
const RENTAL_TYPES: Record<string, [string, string?]> = {
  "volvo-bus": ["luxury-bus-rental", "volvo-b8r"],
  "mercedes-coach": ["luxury-bus-rental", "mercedes-coach"],
  "bharatbenz-bus": ["luxury-bus-rental", "bharatbenz-bus"],
  "luxury-bus": ["luxury-bus-rental"],
  "large-coach": ["luxury-bus-rental"],
  "bus-with-washroom": ["luxury-bus-rental"],
  "mini-bus": ["mini-bus-rental"],
  "toyota-minibus": ["mini-bus-rental"],
  "isuzu-bus": ["mini-bus-rental"],
  "mitsubishi-bus": ["mini-bus-rental"],
  "tempo-traveller": ["tempo-traveller-rental"],
  motorhome: ["group-tour-travel-bus-rental"],
};

export function legacyRentalPath(city: string, type: string) {
  const hit = RENTAL_TYPES[type];
  return hit ? ["", hit[0], city, hit[1]].filter((p) => p !== undefined).join("/") : `/${city}`;
}

/** /{city}/{n}-seater → the category that covers that group size. */
export function legacySeatPath(first: string, second: string) {
  const seats = Number(/^(\d+)[-=]seater$/.exec(second)?.[1]);
  if (!seats) return null;
  const category = seats <= 26 ? "tempo-traveller-rental" : seats < 30 ? "mini-bus-rental" : "luxury-bus-rental";
  return `/${category}/${first}`;
}
