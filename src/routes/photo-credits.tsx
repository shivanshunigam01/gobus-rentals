import { createFileRoute } from "@tanstack/react-router";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import credits from "@/data/photo-credits.json";
import { buildPageMeta } from "@/lib/seo/buildMeta";

export const Route = createFileRoute("/photo-credits")({
  head: () => {
    const { meta, links } = buildPageMeta({ title: "Photo credits", description: "Photographers and licences for vehicle photos used on this website.", path: "/photo-credits" });
    return { meta: [...meta.filter((m) => !("name" in m && m.name === "robots")), { name: "robots", content: "noindex, follow" }], links };
  },
  component: () => (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-28 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Photo credits</h1>
        <p className="mt-2 text-muted-foreground">These vehicle photos come from Wikimedia Commons. We cropped and resized them; they stay under the licence shown. They show the model, not the exact vehicle you will get.</p>
        <p className="mt-2 text-muted-foreground">PIN code locations: <a href="https://www.geonames.org/" target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">GeoNames</a>, CC BY 4.0.</p>
        <ul className="mt-6 divide-y divide-border text-sm">
          {credits.map((c) => (
            <li key={c.photo} className="py-3">
              <a href={c.url} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">{c.title}</a>
              <span className="block text-muted-foreground">{c.by || "Unknown author"}, {c.license}</span>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  ),
});
