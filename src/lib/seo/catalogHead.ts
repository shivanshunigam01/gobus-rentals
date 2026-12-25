import type { CatalogPage } from "@/lib/catalog";
import { COMPANY } from "@/lib/company";
import { buildPageMeta } from "@/lib/seo/buildMeta";
import { breadcrumbSchema, faqPageSchema } from "@/lib/seo/schemas";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/site";

const toAbsolute = (url?: string) => (!url ? undefined : url.startsWith("http") ? url : absoluteUrl(url));

/** Titles, canonical link and structured data for catalog pages. */
export function catalogHead(page: CatalogPage) {
  const { city, category, vehicle, industry } = page;
  const image = toAbsolute(vehicle?.imageUrl || city?.image?.url || category?.imageUrl);
  const { meta, links } = buildPageMeta({
    title: page.seo.title,
    description: page.seo.description,
    path: page.path,
    keywords: page.seo.keywords.join(", "),
    ogImage: image,
    ogImageAlt: page.h1,
    noindex: page.noindex,
  });
  const crumbs = [
    { name: "Home", path: "/" },
    ...(category ? [{ name: category.name, path: `/${category.slug}` }] : [{ name: "Cities", path: "/locations" }]),
    ...(city ? [{ name: city.name, path: category ? `/${category.slug}/${city.slug}` : `/${city.slug}` }] : []),
    ...(industry && city ? [{ name: industry.title, path: page.path }] : []),
    ...(vehicle ? [{ name: vehicle.name, path: page.path }] : []),
  ];
  const service = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: page.h1,
    description: page.seo.description,
    serviceType: vehicle ? `${vehicle.name} rental` : (category?.name ?? industry?.title ?? "Bus and taxi rental"),
    url: absoluteUrl(page.path),
    ...(image ? { image } : {}),
    provider: {
      "@type": "LocalBusiness",
      "@id": `${SITE_URL}/#business`,
      name: SITE_NAME,
      legalName: COMPANY.legalName,
      telephone: `+91-${COMPANY.contactPhone}`,
      email: COMPANY.contactEmail,
      url: SITE_URL,
      sameAs: ["https://www.instagram.com/luxurybusrental"],
    },
    areaServed: city
      ? {
          "@type": "City",
          name: city.name,
          containedInPlace: { "@type": "State", name: city.stateName },
          ...(city.lat != null && city.lng != null ? { geo: { "@type": "GeoCoordinates", latitude: city.lat, longitude: city.lng } } : {}),
        }
      : { "@type": "Country", name: "India" },
  };
  return {
    meta: [
      ...meta,
      { "script:ld+json": service },
      { "script:ld+json": breadcrumbSchema(crumbs) },
      ...(page.faqs.length ? [{ "script:ld+json": faqPageSchema(page.faqs) }] : []),
    ],
    links,
  };
}
