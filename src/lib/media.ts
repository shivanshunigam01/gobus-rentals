/**
 * Marketing imagery — local files under `public/images/`.
 * Hero clips live under `public/videos/`.
 */
export const fleetImages = {
  coachFrontMountain: "/images/site/coach-hills.webp",
  coachGoldenHour: "/images/site/coach-taj.webp",
  coachMountainRoad: "/images/site/coach-night.webp",
  coachDepotLine: "/images/fleet-40-seater-luxury-bus.webp",
  coachSeatsReclining: "/images/site/coach-seats.webp",
  coachInteriorSemiSleeper: "/images/site/coach-interior.webp",
  busInteriorOverheadRacks: "/images/fleet/bus-interior-overhead-racks.webp",
  vanUrbaniaFront: "/images/fleet/van-urbania-front.webp",
  vanTravellerSide: "/images/fleet/van-traveller-side.webp",
  vanInteriorAisle: "/images/fleet/van-interior-aisle.webp",
  cityNightBus: "/images/fleet-26-seater-ac-bus.webp",
  executiveSedan: "/images/fleet/van-traveller-side.webp",
  executiveSuv: "/images/fleet/van-urbania-front.webp",
  mountainScenic: "/images/site/coach-night.webp",
} as const;

/** Rotating fleet card images for seat-class sections. */
export const fleetCardImages = [
  fleetImages.vanUrbaniaFront,
  fleetImages.vanTravellerSide,
  fleetImages.vanInteriorAisle,
  fleetImages.coachDepotLine,
  fleetImages.coachFrontMountain,
  fleetImages.coachGoldenHour,
  fleetImages.coachInteriorSemiSleeper,
  fleetImages.cityNightBus,
] as const;

/** Home gallery mosaic — coach / van / route atmosphere. */
export const galleryImages = {
  charterHero: "/images/gallery-charter-hero.webp",
  recliningSeats: "/images/gallery-reclining-seats.webp",
  scenicMountainRoad: "/images/gallery-scenic-mountain-road.webp",
  luxurySunset: "/images/gallery-luxury-sunset.webp",
  spaciousCabin: "/images/gallery-spacious-minibus-cabin.webp",
  miniBusAirport: "/images/gallery-mini-bus-airport-city.webp",
  volvoHillRoutes: "/images/gallery-volvo-hill-routes.webp",
} as const;

/** Hero background clips under `public/videos/` — played in order, then repeat from the first. */
export const heroBackgroundVideos: readonly string[] = [
  "/videos/hero-bus.mp4",
  "/videos/Himachal_Mountain_Bus_A_white_bus_navigates_a_winding_mountain_road_Gc1huKcH.mp4",
  "/videos/Himachal_Mountain_Bus_A_white_bus_with_black_and_red_accents_travels_cDm4sMD-.mp4",
  "/videos/Himachal_Mountain_Bus_A_white_bus_with_red_and_black_accents_drives_RMrQjzSz.mp4",
  "/videos/Himachal_Mountain_Bus_A_white_bus_with_red_and_gold_accents_drives_QXwff6fD.mp4",
  "/videos/Himachal_Mountain_Bus_In_a_cinematic_style_a_white_and_black_tour_bus_YngFtq2N.mp4",
];
