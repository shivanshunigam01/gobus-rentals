import { Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { COMPANY } from "@/lib/company";
import { InternalLinkBlocks } from "@/components/seo/InternalLinkBlocks";
import { getServiceCityPage, listServiceCitySlugs, serviceCityImageUrl } from "@/data/service-city-pages";
import { fleetImages } from "@/lib/media";
import { fetchProgrammaticSeo } from "@/lib/api/seo";

export function ProgrammaticSeoPageView({ slug }: { slug: string }) {
  const [data, setData] = useState<{
    page: Record<string, unknown>;
    internalLinks: Record<string, unknown>;
  } | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchProgrammaticSeo(slug)
      .then((res) => {
        if (alive) setData({ page: res.page, internalLinks: res.internalLinks });
      })
      .catch(() => {
        if (alive) setMissing(true);
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  if (missing) throw notFound();
  if (!data) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-28 max-w-3xl mx-auto px-4 text-muted-foreground">Loading…</main>
        <Footer />
      </div>
    );
  }

  const page = data.page;
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: String(page.h1 || page.title || slug) }]} />
          <h1 className="font-display text-3xl sm:text-4xl font-bold mb-4">{String(page.h1 || page.title)}</h1>
          <p className="text-muted-foreground whitespace-pre-line mb-8">{String(page.body || page.metaDescription || "")}</p>
          <Button asChild size="lg" className="mb-10">
            <a href="/book">Get a Free Quote</a>
          </Button>
          {Array.isArray(page.faqs) && (page.faqs as { question: string; answer: string }[]).length > 0 && (
            <section className="mb-10">
              <h2 className="font-display text-2xl font-semibold mb-3">FAQs</h2>
              {(page.faqs as { question: string; answer: string }[]).map((f) => (
                <details key={f.question} className="border rounded-lg p-4 mb-2">
                  <summary className="font-medium cursor-pointer">{f.question}</summary>
                  <p className="mt-2 text-sm text-muted-foreground">{f.answer}</p>
                </details>
              ))}
            </section>
          )}
          <InternalLinkBlocks links={data.internalLinks as never} />
        </div>
      </main>
      <Footer />
    </div>
  );
}

function HeroImage({ src, alt }: Readonly<{ src: string; alt: string }>) {
  const [useFallback, setUseFallback] = useState(false);
  return (
    <div className="relative aspect-[21/9] w-full overflow-hidden rounded-xl border border-border bg-muted md:aspect-[24/9]">
      <img
        src={useFallback ? fleetImages.coachFrontMountain : src}
        alt={alt}
        width={1200}
        height={514}
        className="h-full w-full object-cover object-center"
        loading="eager"
        decoding="async"
        onError={() => setUseFallback(true)}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
    </div>
  );
}

export function ServiceCityGuidePage({ citySlug }: Readonly<{ citySlug: string }>) {
  const page = getServiceCityPage(citySlug)!;
  const imgUrl = serviceCityImageUrl(page.slug);
  const standardCityUrl = `/${page.slug}` as const;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pb-24 pt-20 md:pb-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Bus rental", to: "/locations" },
              { label: "City guides" },
              { label: page.cityName },
            ]}
          />
          <article className="mt-6">
            <p className="text-xs font-medium uppercase tracking-wide text-primary">
              {COMPANY.legalName} · {page.state}
            </p>
            <h1 className="font-display mb-4 text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">{page.h1}</h1>
            <p className="mb-6 text-lg text-muted-foreground">
              In-depth guide and booking context for{" "}
              <strong className="text-foreground">luxury bus hire in {page.cityName}</strong> — same fleet standards as{" "}
              {COMPANY.legalName}.
            </p>

            <HeroImage src={imgUrl} alt={page.imageAlt} />

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/book">
                <Button size="lg" className="font-semibold">Get quotes — {page.cityName}</Button>
              </Link>
              <Link to="/$seoSlug" params={{ seoSlug: page.slug }}>
                <Button size="lg" variant="outline">City overview page</Button>
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Standard city page:{" "}
              <Link
                to="/$seoSlug"
                params={{ seoSlug: page.slug }}
                className="text-primary underline-offset-4 hover:underline"
              >
                {standardCityUrl}
              </Link>{" "}
              — this guide adds long-form content and a branded title.
            </p>

            <div className="prose prose-neutral mt-12 max-w-none prose-headings:font-display prose-a:text-primary">
              {page.sections.map((sec) => (
                <section key={sec.id} className="mb-10">
                  <h2 className="text-2xl font-semibold text-foreground">{sec.heading}</h2>
                  {sec.paragraphs.map((p, i) => (
                    <p key={`${sec.id}-${i}`} className="text-muted-foreground leading-relaxed">{p}</p>
                  ))}
                </section>
              ))}
            </div>

            <section className="mt-14 rounded-xl border border-border bg-card p-6">
              <h2 className="font-display mb-2 text-xl font-semibold text-foreground">Other city bus rental guides</h2>
              <ul className="list-inside list-disc text-sm text-primary">
                {listServiceCitySlugs()
                  .filter((s) => s !== citySlug)
                  .map((slug) => (
                    <li key={slug}>
                      <Link
                        to="/$seoSlug"
                        params={{ seoSlug: `${slug}-bus-rental-guide` }}
                        className="hover:underline"
                      >
                        {slug}-bus-rental-guide
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
