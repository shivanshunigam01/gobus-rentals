import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Edit, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { CheckField, ImageField, SelectField, TextField, toFormData } from "@/components/dashboards/AdminFields";
import { api } from "@/lib/api";
import { GROUP_LABELS, inr, type CategoryGroup } from "@/lib/catalog";
import { panelPage } from "@/lib/panel-page";
import { slugify } from "@/lib/slugify";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/admin/vehicle-types")({ component: AdminVehicles });

type Row = {
  _id: string; slug: string; name: string; category: string; seatsMin?: number; seatsMax?: number; description?: string; imageUrl?: string; featured?: boolean; sortOrder?: number; status?: string;
  rentalCategorySlugs?: string[]; perKm?: number; minKmPerDay?: number; driverPerDay?: number; localDayFare?: number;
};
type Cat = { slug: string; name: string; group: CategoryGroup };

const KINDS = [["cab", "Car"], ["bus", "Van / mini bus"], ["coach", "Coach"], ["shuttle", "Shuttle"], ["specialty", "Special vehicle"]] as const;
const toForm = (r?: Row) => ({
  name: r?.name ?? "", slug: r?.slug ?? "", category: r?.category ?? "bus", seatsMin: String(r?.seatsMin ?? ""), seatsMax: String(r?.seatsMax ?? ""), description: r?.description ?? "", featured: !!r?.featured,
  sortOrder: String(r?.sortOrder ?? 100), status: r?.status ?? "active", cats: r?.rentalCategorySlugs ?? [], perKm: String(r?.perKm ?? ""), minKmPerDay: String(r?.minKmPerDay ?? 250), driverPerDay: String(r?.driverPerDay ?? ""), localDayFare: String(r?.localDayFare ?? ""),
});
type Form = ReturnType<typeof toForm>;

function AdminVehicles() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [edit, setEdit] = useState<Row | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const { data, isPending, error } = useQuery({ queryKey: ["admin-vehicle-types"], queryFn: () => api<{ items: Row[] }>("/api/admin/vehicle-types") });
  const { data: cats } = useQuery({ queryKey: ["admin-categories"], queryFn: () => api<{ items: Cat[] }>("/api/admin/catalog/categories") });
  const items = (data?.items ?? []).filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()) && (!cat || (cat === "-" ? !r.rentalCategorySlugs?.length : r.rentalCategorySlugs?.includes(cat))));

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-vehicle-types"] });
    void qc.invalidateQueries({ queryKey: ["catalog"] });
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
      const n = (v: string) => Number(v) || 0;
      const body = toFormData(
        { name: f.name, slug: f.slug || slugify(f.name), category: f.category, seatsMin: n(f.seatsMin) || n(f.seatsMax), seatsMax: n(f.seatsMax), description: f.description, featured: f.featured, sortOrder: n(f.sortOrder) || 100, status: f.status, rentalCategorySlugs: f.cats, perKm: n(f.perKm), minKmPerDay: n(f.minKmPerDay), driverPerDay: n(f.driverPerDay), localDayFare: n(f.localDayFare) },
        file,
      );
      return api(`/api/admin/vehicle-types${edit ? `/${edit._id}` : ""}`, { method: edit ? "PATCH" : "POST", body });
    },
    onSuccess: () => { toast.success("Saved. It is live on the website now."); setForm(null); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/admin/vehicle-types/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Deleted"); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className={panelPage.standard}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Vehicles & prices</h1>
          <p className="text-sm text-muted-foreground">These prices make the online fare. GST is added on top.</p>
        </div>
        <Button onClick={() => open(null)}><Plus className="h-4 w-4" /> Add vehicle</Button>
      </div>
      <div className="mb-4 grid gap-2 sm:grid-cols-2">
        <Input aria-label="Search vehicle" placeholder="Search vehicle" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="">All categories</option>
          {(cats?.items ?? []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          <option value="-">Not on the website (no category)</option>
        </select>
      </div>
      {isPending ? <PageLoader compact /> : null}
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {items.map((r) => (
          <li key={r._id} className="flex flex-wrap items-center gap-3 p-3">
            {r.imageUrl ? <img src={r.imageUrl} alt="" loading="lazy" className="h-12 w-[4.5rem] rounded-md border border-border bg-white object-contain" /> : <span className="h-12 w-[4.5rem] rounded-md bg-muted" />}
            <div className="min-w-48 flex-1">
              <p className="font-medium">{r.name}{r.status === "hidden" ? <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs">Hidden</span> : null}</p>
              <p className="text-xs text-muted-foreground">
                {r.rentalCategorySlugs?.length ? r.rentalCategorySlugs.map((s) => cats?.items.find((c) => c.slug === s)?.name ?? s).join(", ") : "No category, not on the website"}
              </p>
            </div>
            <p className="text-sm tabular-nums">{r.perKm ? `${inr(r.perKm)}/km` : <span className="text-muted-foreground">On request</span>}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" aria-label={`Edit ${r.name}`} onClick={() => open(r)}><Edit className="h-4 w-4" /></Button>
              <Button size="sm" variant="destructive" aria-label={`Delete ${r.name}`} onClick={() => window.confirm(`Delete ${r.name} from the website?`) && remove.mutate(r._id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </li>
        ))}
        {data && !items.length ? <li className="p-4 text-sm text-muted-foreground">No vehicle found.</li> : null}
      </ul>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{edit ? `Edit ${edit.name}` : "Add vehicle"}</DialogTitle></DialogHeader>
          {form ? (
            <form id="veh-form" className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Name" required value={form.name} onChange={(name) => set({ name, ...(edit ? {} : { slug: slugify(name) }) })} />
                <TextField label="Web address" value={form.slug} onChange={(slug) => set({ slug })} />
                <SelectField label="Kind" value={form.category} onChange={(category) => set({ category })} options={[...KINDS]} />
                <SelectField label="Status" value={form.status} onChange={(status) => set({ status })} options={[["active", "Live"], ["hidden", "Hidden"]]} />
                <TextField label="Seats from" type="number" value={form.seatsMin} onChange={(seatsMin) => set({ seatsMin })} />
                <TextField label="Seats up to" type="number" required value={form.seatsMax} onChange={(seatsMax) => set({ seatsMax })} />
              </div>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Price in ₹, before GST</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Per km" type="number" value={form.perKm} onChange={(perKm) => set({ perKm })} hint="Leave empty for “price on request”." />
                  <TextField label="Minimum km per day" type="number" value={form.minKmPerDay} onChange={(minKmPerDay) => set({ minKmPerDay })} />
                  <TextField label="Driver allowance per day" type="number" value={form.driverPerDay} onChange={(driverPerDay) => set({ driverPerDay })} />
                  <TextField label="Full day in the city (80 km)" type="number" value={form.localDayFare} onChange={(localDayFare) => set({ localDayFare })} />
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Show it in these categories</legend>
                <div className="max-h-56 space-y-3 overflow-y-auto rounded-lg border border-border p-3">
                  {(Object.keys(GROUP_LABELS) as CategoryGroup[]).map((g) => (
                    <div key={g}>
                      <p className="text-xs font-medium text-muted-foreground">{GROUP_LABELS[g]}</p>
                      <div className="grid sm:grid-cols-2">
                        {(cats?.items ?? []).filter((c) => c.group === g).map((c) => (
                          <CheckField key={c.slug} label={c.name} checked={form.cats.includes(c.slug)} onChange={(on) => set({ cats: on ? [...form.cats, c.slug] : form.cats.filter((s) => s !== c.slug) })} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </fieldset>
              <ImageField current={edit?.imageUrl} onFile={setFile} />
              <TextField label="Description" area={3} value={form.description} onChange={(description) => set({ description })} />
              <TextField label="Order (small number first)" type="number" value={form.sortOrder} onChange={(sortOrder) => set({ sortOrder })} />
            </form>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button type="submit" form="veh-form" disabled={save.isPending} loading={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
