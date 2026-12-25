import { notFound, redirect } from "@tanstack/react-router";
import { ApiError } from "@/lib/api";
import { fetchCatalogPage, type CatalogPage } from "@/lib/catalog";

/** Loads a catalog page. Returns null when the address is not a catalog page. */
export async function loadCatalogPage(path: string): Promise<CatalogPage | null> {
  try {
    const page = await fetchCatalogPage(path);
    if (page.type === "redirect") throw redirect({ to: page.to as never, statusCode: 301, replace: true });
    return page;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export async function requireCatalogPage(path: string) {
  const page = await loadCatalogPage(path);
  if (!page) throw notFound();
  return page;
}
