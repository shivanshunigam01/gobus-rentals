import { createFileRoute } from "@tanstack/react-router";
import { CatalogPageView } from "@/components/site/CatalogPageView";
import { requireCatalogPage } from "@/lib/catalog-loader";
import { catalogHead } from "@/lib/seo/catalogHead";

/** /{category}/{city}/{vehicle}, e.g. /luxury-bus-rental/chandigarh/volvo-b8r */
export const Route = createFileRoute("/$seoSlug_/$busTypeSlug_/$vehicleSlug")({
  loader: ({ params }) => requireCatalogPage(`/${params.seoSlug}/${params.busTypeSlug}/${params.vehicleSlug}`),
  staleTime: 5 * 60_000,
  head: ({ loaderData }) => (loaderData ? catalogHead(loaderData) : {}),
  component: function VehiclePage() {
    return <CatalogPageView page={Route.useLoaderData()} />;
  },
});
