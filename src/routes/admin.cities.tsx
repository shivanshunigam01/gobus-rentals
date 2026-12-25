import { createFileRoute } from "@tanstack/react-router";
import { useDeferredValue, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Edit, ExternalLink, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { CheckField, ImageField, SelectField, TextField, lines, toFormData } from "@/components/dashboards/AdminFields";
import { api } from "@/lib/api";
import { panelPage } from "@/lib/panel-page";
import { slugify } from "@/lib/slugify";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/admin/cities")({ component: AdminCities });

type Stop = { name?: string; code?: string; distanceKm?: number | null };
type Row = {
  _id: string; slug: string; name: string; stateName: string; region?: string; featured?: boolean; status: string; lat?: number | null; lng?: number | null; description?: string; bestTime?: string; busStand?: string;
  airport?: Stop; railwayStation?: Stop; localAreas?: string[]; nearbyCitySlugs?: string[]; touristPlaces?: { name: string; blurb?: string; distanceKm?: number | null }[]; image?: { url?: string }; metaTitle?: string; metaDescription?: string;
};
type ListRes = { items: Row[]; total: number; page: number; pages: number; states: string[] };

const text = (v: unknown) => (v == null ? "" : String(v));
const toForm = (r?: Row) => ({
  name: r?.name ?? "", slug: r?.slug ?? "", stateName: r?.stateName ?? "", region: r?.region ?? "", featured: !!r?.featured, status: r?.status ?? "published",
  lat: text(r?.lat), lng: text(r?.lng), description: r?.description ?? "", bestTime: r?.bestTime ?? "", busStand: r?.busStand ?? "",
  airName: r?.airport?.name ?? "", airCode: r?.airport?.code ?? "", airKm: text(r?.airport?.distanceKm),
  railName: r?.railwayStation?.name ?? "", railCode: r?.railwayStation?.code ?? "", railKm: text(r?.railwayStation?.distanceKm),
  areas: (r?.localAreas ?? []).join("\n"), nearby: (r?.nearbyCitySlugs ?? []).join("\n"),
  places: (r?.touristPlaces ?? []).map((p) => [p.name, p.blurb ?? "", text(p.distanceKm)].join(" | ")).join("\n"),
  metaTitle: r?.metaTitle ?? "", metaDescription: r?.metaDescription ?? "",
});
type Form = ReturnType<typeof toForm>;

function AdminCities() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [state, setState] = useState("");
  const [page, setPage] = useState(1);
  const term = useDeferredValue(q);
  const [edit, setEdit] = useState<Row | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [bulk, setBulk] = useState<string | null>(null);

  const { data, isPending, error } = useQuery({
    queryKey: ["admin-cities", term, state, page],
    queryFn: () => api<ListRes>(`/api/admin/catalog/cities?${new URLSearchParams({ q: term, state, page: String(page) })}`),
    placeholderData: keepPreviousData,
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-cities"] });
    void qc.invalidateQueries({ queryKey: ["catalog-cities"] });
  };
  const open = (row: Row | null) => {
    setEdit(row);
    setFile(null);
    setForm(toForm(row ?? undefined));
  };
  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));

  const save = useMutation({
    mutationFn: () => {
      const f = form!;
      const body = toFormData(
        {
          name: f.name, slug: f.slug || slugify(f.name), stateName: f.stateName, region: f.region, featured: f.featured, status: f.status,
          lat: f.lat || undefined, lng: f.lng || undefined, description: f.description, bestTime: f.bestTime, busStand: f.busStand,
          airport: { name: f.airName, code: f.airCode, distanceKm: f.airKm }, railwayStation: { name: f.railName, code: f.railCode, distanceKm: f.railKm },
          localAreas: lines(f.areas), nearbyCitySlugs: lines(f.nearby).map(slugify),
          touristPlaces: lines(f.places).map((l) => { const [name, blurb = "", km = ""] = l.split("|").map((x) => x.trim()); return { name, blurb, distanceKm: km }; }),
          metaTitle: f.metaTitle, metaDescription: f.metaDescription,
        },
        file,
      );
      return api(`/api/admin/catalog/cities${edit ? `/${edit._id}` : ""}`, { method: edit ? "PATCH" : "POST", body });
    },
    onSuccess: () => { toast.success("Saved. The city page is live now."); setForm(null); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/admin/catalog/cities/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("City deleted"); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const importMut = useMutation({
    mutationFn: () => {
      const rows = lines(bulk ?? "").map((l) => l.split(/[,\t]/).map((x) => x.trim())).filter((r) => r[0] && r[1]).map(([name, stateName, region]) => ({ name, stateName, region: region || undefined }));
      if (!rows.length) throw new Error("Write one city per line, like: Shirdi, Maharashtra");
      return api<{ added: number; skipped: string[] }>("/api/admin/catalog/cities/import", { method: "POST", body: JSON.stringify({ rows }) });
    },
    onSuccess: (r) => { toast.success(`${r.added} added${r.skipped.length ? `, ${r.skipped.length} already there` : ""}`); setBulk(null); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className={panelPage.standard}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Cities</h1>
          <p className="text-sm text-muted-foreground">A new city gets its own page, and shows in search and booking right away.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setBulk("")}><Upload className="h-4 w-4" /> Add many</Button>
          <Button onClick={() => open(null)}><Plus className="h-4 w-4" /> Add city</Button>
        </div>
      </div>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_16rem]">
        <Input aria-label="Search city" placeholder="Search city" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select aria-label="State" value={state} onChange={(e) => { setState(e.target.value); setPage(1); }} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="">All states</option>
          {(data?.states ?? []).map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {isPending ? <PageLoader compact /> : null}
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {(data?.items ?? []).map((r) => (
          <li key={r._id} className="flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-48 flex-1">
              <p className="font-medium">
                {r.name}
                {r.featured ? <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary">Popular</span> : null}
                {r.status !== "published" ? <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs">{r.status === "noindex" ? "Not on Google" : "Hidden"}</span> : null}
                {r.lat == null ? <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900">Map point missing</span> : null}
              </p>
              <p className="text-xs text-muted-foreground">{r.stateName} · /{r.slug}</p>
            </div>
            <div className="flex gap-2">
              <Button asChild size="sm" variant="ghost" aria-label={`Open ${r.name} page`}><a href={`/${r.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /></a></Button>
              <Button size="sm" variant="outline" aria-label={`Edit ${r.name}`} onClick={() => open(r)}><Edit className="h-4 w-4" /></Button>
              <Button size="sm" variant="destructive" aria-label={`Delete ${r.name}`} onClick={() => window.confirm(`Delete ${r.name} and all its pages? To take it off for some time, set it to Hidden instead.`) && remove.mutate(r._id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </li>
        ))}
        {data && !data.items.length ? <li className="p-4 text-sm text-muted-foreground">No city found.</li> : null}
      </ul>
      {data && data.pages > 1 ? (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{data.total} cities, page {data.page} of {data.pages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      ) : null}

      <Dialog open={bulk !== null} onOpenChange={(o) => !o && setBulk(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add many cities</DialogTitle>
            <DialogDescription>One per line: city, state. You can paste two columns from Excel. Then open each city to add its map point, so fares can be worked out.</DialogDescription>
          </DialogHeader>
          <TextField label="Cities" area={8} value={bulk ?? ""} onChange={setBulk} placeholder={"Shirdi, Maharashtra\nAlibaug, Maharashtra"} />
          <DialogFooter><Button disabled={importMut.isPending} loading={importMut.isPending} onClick={() => importMut.mutate()}>Add cities</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{edit ? `Edit ${edit.name}` : "Add city"}</DialogTitle></DialogHeader>
          {form ? (
            <form id="city-form" className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="City" required value={form.name} onChange={(name) => set({ name, ...(edit ? {} : { slug: slugify(name) }) })} />
                <TextField label="State" required value={form.stateName} onChange={(stateName) => set({ stateName })} />
                <TextField label="Web address" value={form.slug} onChange={(slug) => set({ slug })} hint={edit ? "Changing this breaks old Google links." : `luxurybusrental.in/${form.slug || "…"}`} />
                <SelectField label="Status" value={form.status} onChange={(status) => set({ status })} options={[["published", "Live"], ["noindex", "Live, but not on Google"], ["draft", "Hidden"]]} />
                <TextField label="Latitude" type="number" value={form.lat} onChange={(lat) => set({ lat })} hint="Needed for fares. In Google Maps, right click the city to copy it." />
                <TextField label="Longitude" type="number" value={form.lng} onChange={(lng) => set({ lng })} />
              </div>
              <CheckField label="Popular city (shown first)" checked={form.featured} onChange={(featured) => set({ featured })} />
              <ImageField current={edit?.image?.url} onFile={setFile} />
              <fieldset className="grid gap-4 sm:grid-cols-[1fr_6rem_6rem]">
                <TextField label="Nearest airport" value={form.airName} onChange={(airName) => set({ airName })} />
                <TextField label="Code" value={form.airCode} onChange={(airCode) => set({ airCode })} />
                <TextField label="Km away" type="number" value={form.airKm} onChange={(airKm) => set({ airKm })} />
                <TextField label="Nearest railway station" value={form.railName} onChange={(railName) => set({ railName })} />
                <TextField label="Code" value={form.railCode} onChange={(railCode) => set({ railCode })} />
                <TextField label="Km away" type="number" value={form.railKm} onChange={(railKm) => set({ railKm })} />
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Main bus stand" value={form.busStand} onChange={(busStand) => set({ busStand })} />
                <TextField label="Best time to visit" value={form.bestTime} onChange={(bestTime) => set({ bestTime })} />
              </div>
              <TextField label="Places to visit, one per line" area={5} value={form.places} onChange={(places) => set({ places })} hint="Name | what it is | km away" placeholder="Hawa Mahal | palace | 1" />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Pickup areas, one per line" area={4} value={form.areas} onChange={(areas) => set({ areas })} />
                <TextField label="Nearby cities to show, one per line" area={4} value={form.nearby} onChange={(nearby) => set({ nearby })} hint="Leave empty to pick the closest ones." />
              </div>
              <TextField label="About the city (optional)" area={4} value={form.description} onChange={(description) => set({ description })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Google title (optional)" value={form.metaTitle} onChange={(metaTitle) => set({ metaTitle })} />
                <TextField label="Google description (optional)" value={form.metaDescription} onChange={(metaDescription) => set({ metaDescription })} />
              </div>
            </form>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button type="submit" form="city-form" disabled={save.isPending} loading={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
