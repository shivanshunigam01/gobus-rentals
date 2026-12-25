import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Edit, ExternalLink, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckField, ImageField, SelectField, TextField, lines, toFormData } from "@/components/dashboards/AdminFields";
import { api } from "@/lib/api";
import { GROUP_LABELS, type CategoryGroup } from "@/lib/catalog";
import { panelPage } from "@/lib/panel-page";
import { slugify } from "@/lib/slugify";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/admin/categories")({ component: AdminCategories });

type Row = { _id: string; slug: string; name: string; group: CategoryGroup; tagline: string; description: string; options: string[]; imageUrl: string; bookingMode: "instant" | "quote"; featured: boolean; sortOrder: number; status: "active" | "hidden"; metaTitle: string; metaDescription: string };

const GROUPS = Object.entries(GROUP_LABELS) as [CategoryGroup, string][];
const blank = (group: CategoryGroup) => ({ name: "", slug: "", group, tagline: "", description: "", options: "", imageUrl: "", bookingMode: "instant", featured: false, sortOrder: "100", status: "active", metaTitle: "", metaDescription: "" });

function AdminCategories() {
  const qc = useQueryClient();
  const [group, setGroup] = useState<CategoryGroup>("bus");
  const [edit, setEdit] = useState<Row | null>(null);
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const { data, isPending, error } = useQuery({ queryKey: ["admin-categories"], queryFn: () => api<{ items: Row[] }>("/api/admin/catalog/categories") });
  const rows = (data?.items ?? []).filter((r) => r.group === group);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin-categories"] });
    void qc.invalidateQueries({ queryKey: ["catalog"] });
  };
  const open = (row: Row | null) => {
    setEdit(row);
    setFile(null);
    setForm(row ? { ...blank(row.group), ...row, options: row.options.join("\n"), sortOrder: String(row.sortOrder) } : blank(group));
  };
  const save = useMutation({
    mutationFn: () => {
      const f = form!;
      const { name, slug, tagline, description, imageUrl, bookingMode, featured, status, metaTitle, metaDescription } = f;
      const body = toFormData({ name, slug: slug || slugify(name), group: f.group, tagline, description, imageUrl, bookingMode, featured, status, metaTitle, metaDescription, options: lines(f.options), sortOrder: Number(f.sortOrder) || 100 }, file);
      return api(`/api/admin/catalog/categories${edit ? `/${edit._id}` : ""}`, { method: edit ? "PATCH" : "POST", body });
    },
    onSuccess: () => {
      toast.success("Saved. It is live on the website now.");
      setForm(null);
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/admin/catalog/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Deleted");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const set = (patch: Partial<ReturnType<typeof blank>>) => setForm((f) => (f ? { ...f, ...patch } : f));

  return (
    <div className={panelPage.standard}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Categories & services</h1>
          <p className="text-sm text-muted-foreground">Each one gets its own page, and a page in every city.</p>
        </div>
        <Button onClick={() => open(null)}><Plus className="h-4 w-4" /> Add new</Button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Type">
        {GROUPS.map(([g, label]) => (
          <Button key={g} variant={g === group ? "default" : "outline"} size="sm" className="min-h-10" aria-pressed={g === group} onClick={() => setGroup(g)}>
            {label} ({(data?.items ?? []).filter((r) => r.group === g).length})
          </Button>
        ))}
      </div>
      {isPending ? <PageLoader compact /> : null}
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {rows.map((r) => (
          <li key={r._id} className="flex flex-wrap items-center gap-3 p-3">
            <img src={r.imageUrl} alt="" className="h-12 w-[4.5rem] rounded-md border border-border bg-white object-contain" />
            <div className="min-w-48 flex-1">
              <p className="font-medium">{r.name}{r.status === "hidden" ? <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs">Hidden</span> : null}</p>
              <p className="text-xs text-muted-foreground">/{r.slug} · {r.bookingMode === "instant" ? "Online fare" : "Price on request"}{r.featured ? " · On home page" : ""}</p>
            </div>
            <div className="flex gap-2">
              <Button asChild size="sm" variant="ghost" aria-label={`Open ${r.name} page`}><a href={`/${r.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /></a></Button>
              <Button size="sm" variant="outline" aria-label={`Edit ${r.name}`} onClick={() => open(r)}><Edit className="h-4 w-4" /></Button>
              <Button size="sm" variant="destructive" aria-label={`Delete ${r.name}`} onClick={() => window.confirm(`Delete "${r.name}" and its city pages from the website? To take it off for some time, set it to Hidden instead.`) && remove.mutate(r._id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </li>
        ))}
        {!isPending && !rows.length ? <li className="p-4 text-sm text-muted-foreground">Nothing here yet. Use “Add new”.</li> : null}
      </ul>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{edit ? `Edit ${edit.name}` : "Add new"}</DialogTitle></DialogHeader>
          {form ? (
            <form id="cat-form" className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Name" required value={form.name} onChange={(name) => set({ name, ...(edit ? {} : { slug: slugify(name) }) })} />
                <TextField label="Web address" value={form.slug} onChange={(slug) => set({ slug })} hint={edit ? "Changing this breaks old Google links." : `luxurybusrental.in/${form.slug || "…"}`} />
                <SelectField label="Type" value={form.group} onChange={(v) => set({ group: v as CategoryGroup })} options={GROUPS} />
                <SelectField label="Booking" value={form.bookingMode} onChange={(bookingMode) => set({ bookingMode })} options={[["instant", "Show fare and take payment online"], ["quote", "Price on request"]]} />
              </div>
              <TextField label="One line about it" value={form.tagline} onChange={(tagline) => set({ tagline })} />
              <TextField label="Page text (optional)" area={4} value={form.description} onChange={(description) => set({ description })} />
              <TextField label="Options, one per line" area={4} value={form.options} onChange={(options) => set({ options })} placeholder={"Volvo\nScania"} />
              <ImageField current={form.imageUrl} onFile={setFile} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Google title (optional)" value={form.metaTitle} onChange={(metaTitle) => set({ metaTitle })} />
                <TextField label="Google description (optional)" value={form.metaDescription} onChange={(metaDescription) => set({ metaDescription })} />
                <TextField label="Order (small number first)" type="number" value={form.sortOrder} onChange={(sortOrder) => set({ sortOrder })} />
                <SelectField label="Status" value={form.status} onChange={(status) => set({ status })} options={[["active", "Live"], ["hidden", "Hidden"]]} />
              </div>
              <CheckField label="Show on the home page" checked={form.featured} onChange={(featured) => set({ featured })} />
            </form>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button type="submit" form="cat-form" disabled={save.isPending} loading={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
