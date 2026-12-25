/** Covers the page while a request or booking is being saved, so nobody presses the button twice. */
export function WorkingOverlay({ title, text }: Readonly<{ title: string; text: string }>) {
  return (
    <div role="alert" aria-busy="true" className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xs rounded-2xl bg-card p-7 text-center shadow-2xl">
        <span className="mx-auto block h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" aria-hidden />
        <p className="mt-5 font-display text-lg font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}
