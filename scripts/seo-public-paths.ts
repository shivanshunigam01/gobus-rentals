/**
 * Pages built as ready HTML at deploy time. Everything else opens through the app shell.
 * The sitemap is served live by the API, so cities and vehicles added in the admin panel
 * reach Google without a new deploy (see "rewrites" in vercel.json).
 */
import { BLOG_SEED_SLUGS, CORPORATE_SLUGS, INDUSTRY_SLUGS, SERVICE_CITY_SLUGS, SERVICE_SLUGS } from "../src/data/platform-slugs.ts";

const STATIC_PATHS = [
  "/",
  "/book",
  "/locations",
  "/about",
  "/contact",
  "/blog",
  "/services",
  "/corporate",
  "/industries",
  "/bus-rental-guides",
  "/bus-types-for-hire",
  "/policies/refund-cancellation",
  "/sitemap",
  ...SERVICE_SLUGS.map((s) => `/services/${s}`),
  ...CORPORATE_SLUGS.map((s) => `/corporate/${s}`),
  ...INDUSTRY_SLUGS.map((s) => `/industries/${s}`),
  ...BLOG_SEED_SLUGS.map((s) => `/blog/${s}`),
  ...SERVICE_CITY_SLUGS.map((s) => `/${s}-bus-rental-guide`),
];

/** Category and popular city pages come from the API. A slow or offline API never blocks the build. */
export async function collectPrerenderPaths(apiUrl = ""): Promise<string[]> {
  let fromApi: string[] = [];
  if (apiUrl) {
    try {
      const res = await fetch(`${apiUrl.replace(/\/$/, "")}/api/public/catalog/prerender-paths`, { signal: AbortSignal.timeout(15_000) });
      if (res.ok) fromApi = ((await res.json()) as { paths?: string[] }).paths ?? [];
      else console.warn(`[prerender] API answered ${res.status}; building fixed pages only`);
    } catch (e) {
      console.warn(`[prerender] API not reachable (${e instanceof Error ? e.message : e}); building fixed pages only`);
    }
  }
  return [...new Set([...STATIC_PATHS, ...fromApi])];
}
