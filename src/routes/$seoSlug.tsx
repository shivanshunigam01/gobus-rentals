import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { CatalogPageView } from "@/components/site/CatalogPageView";
import { ProgrammaticSeoPageView, ServiceCityGuidePage } from "@/components/landing/GuidePages";
import { LEGACY_PAGE_REDIRECTS } from "@/data/legacy-listing-redirects";
import { getServiceCityPage, serviceCityImageUrl } from "@/data/service-city-pages";
import { loadCatalogPage } from "@/lib/catalog-loader";
import type { CatalogPage } from "@/lib/catalog";
import { fetchProgrammaticSeo } from "@/lib/api/seo";
import { buildPageMeta } from "@/lib/seo/buildMeta";
import { catalogHead } from "@/lib/seo/catalogHead";
import { headForProgrammaticSlug } from "@/lib/seo/programmaticHead";
import { absoluteUrl } from "@/lib/site";

const GUIDE_SUFFIX = "-bus-rental-guide";
const guideCity = (slug: string) => (slug.endsWith(GUIDE_SUFFIX) ? slug.slice(0, -GUIDE_SUFFIX.length) : null);

type Data = { kind: "catalog"; page: CatalogPage } | { kind: "guide"; city: string } | { kind: "programmatic" };

/** /{city}, /{category}, city guides and landing pages written in the SEO manager. */
export const Route = createFileRoute("/$seoSlug")({
  loader: async ({ params: { seoSlug } }): Promise<Data> => {
    const city = guideCity(seoSlug);
    if (city) {
      if (getServiceCityPage(city)) return { kind: "guide", city };
      throw notFound();
    }
    const moved = LEGACY_PAGE_REDIRECTS[seoSlug];
    if (moved) throw redirect({ to: moved as never, statusCode: 301, replace: true });
    const page = await loadCatalogPage(`/${seoSlug}`);
    if (page) return { kind: "catalog", page };
    await fetchProgrammaticSeo(seoSlug).catch(() => {
      throw notFound();
    });
    return { kind: "programmatic" };
  },
  staleTime: 5 * 60_000,
  head: ({ params, loaderData }) => {
    if (!loaderData) return {};
    if (loaderData.kind === "catalog") return catalogHead(loaderData.page);
    if (loaderData.kind === "programmatic") return headForProgrammaticSlug(params.seoSlug);
    const page = getServiceCityPage(loaderData.city);
    if (!page) return {};
    const image = serviceCityImageUrl(page.slug);
    return buildPageMeta({
      title: page.pageTitle,
      description: page.metaDescription,
      path: `/${params.seoSlug}`,
      keywords: page.keywords,
      ogImage: image.startsWith("http") ? image : absoluteUrl(image),
      ogType: "article",
    });
  },
  component: SeoSlugPage,
});

function SeoSlugPage() {
  const data = Route.useLoaderData();
  const { seoSlug } = Route.useParams();
  if (data.kind === "catalog") return <CatalogPageView page={data.page} />;
  if (data.kind === "guide") return <ServiceCityGuidePage citySlug={data.city} />;
  return <ProgrammaticSeoPageView slug={seoSlug} />;
}
