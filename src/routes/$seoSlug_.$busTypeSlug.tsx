import { createFileRoute, redirect } from "@tanstack/react-router";
import { CatalogPageView } from "@/components/site/CatalogPageView";
import { legacySeatPath } from "@/data/legacy-listing-redirects";
import { requireCatalogPage } from "@/lib/catalog-loader";
import { catalogHead } from "@/lib/seo/catalogHead";

/** /{category}/{city}, /{category}/{vehicle} and /{city}/{industry} */
export const Route = createFileRoute("/$seoSlug_/$busTypeSlug")({
  loader: ({ params }) => {
    const moved = legacySeatPath(params.seoSlug, params.busTypeSlug);
    if (moved) throw redirect({ to: moved as never, statusCode: 301, replace: true });
    return requireCatalogPage(`/${params.seoSlug}/${params.busTypeSlug}`);
  },
  staleTime: 5 * 60_000,
  head: ({ loaderData }) => (loaderData ? catalogHead(loaderData) : {}),
  component: function ListingPage() {
    return <CatalogPageView page={Route.useLoaderData()} />;
  },
});
