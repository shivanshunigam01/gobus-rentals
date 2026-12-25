import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Spinner shown while a page or a list is loading. */
export function PageLoader({ label = "Loading…", compact }: Readonly<{ label?: string; compact?: boolean }>) {
  return (
    <div role="status" className={cn("flex items-center justify-center gap-3 text-muted-foreground", compact ? "py-6 text-sm" : "min-h-[50vh] flex-col")}>
      <Loader2 className={cn("animate-spin text-primary", compact ? "h-5 w-5" : "h-9 w-9")} aria-hidden />
      <span>{label}</span>
    </div>
  );
}
