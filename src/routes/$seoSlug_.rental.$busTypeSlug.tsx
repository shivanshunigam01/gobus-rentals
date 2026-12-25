import { createFileRoute, redirect } from "@tanstack/react-router";
import { legacyRentalPath } from "@/data/legacy-listing-redirects";

/** Old address /{city}/rental/{type}; the listing now lives at /{category}/{city}. */
export const Route = createFileRoute("/$seoSlug_/rental/$busTypeSlug")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: legacyRentalPath(params.seoSlug, params.busTypeSlug) as never, statusCode: 301, replace: true });
  },
});
