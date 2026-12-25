import { useId, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function TextField({ label, value, onChange, hint, type = "text", area, required, placeholder }: Readonly<{ label: string; value: string; onChange: (v: string) => void; hint?: string; type?: string; area?: number; required?: boolean; placeholder?: string }>) {
  const id = useId();
  const common = { id, value, required, placeholder, "aria-describedby": hint ? `${id}-h` : undefined };
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {area ? <Textarea {...common} rows={area} onChange={(e) => onChange(e.target.value)} /> : <Input {...common} type={type} step="any" onChange={(e) => onChange(e.target.value)} />}
      {hint ? <p id={`${id}-h`} className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SelectField({ label, value, onChange, options }: Readonly<{ label: string; value: string; onChange: (v: string) => void; options: (readonly [string, string])[] }>) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </div>
  );
}

export function CheckField({ label, checked, onChange }: Readonly<{ label: ReactNode; checked: boolean; onChange: (v: boolean) => void }>) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="h-4 w-4 accent-primary" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function ImageField({ current, onFile }: Readonly<{ current?: string; onFile: (f: File | null) => void }>) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Photo</Label>
      <div className="flex items-center gap-3">
        {current ? <img src={current} alt="Current" className="h-16 w-24 rounded-md border border-border bg-white object-contain" /> : null}
        <Input id={id} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
      </div>
      <p className="text-xs text-muted-foreground">A wide photo works best (1200 × 800). It is shown in full, without cropping.</p>
    </div>
  );
}

/** Builds the request body; lists and objects are sent as JSON text inside the form. */
export function toFormData(values: Record<string, unknown>, file: File | null) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined) continue;
    fd.append(k, typeof v === "object" && v !== null ? JSON.stringify(v) : String(v));
  }
  if (file) fd.append("image", file);
  return fd;
}

export const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
