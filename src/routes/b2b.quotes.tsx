import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { panelPage, panelStatePadding } from "@/lib/panel-page";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/b2b/quotes")({
  component: B2BQuotes,
});

type Trip = { id: string; route: string; date: string; bus: string; passengers: number };
type Quote = Trip & {
  vendor: string;
  rating: number;
  inclusions: string;
  terms: string;
  quoted: string;
  discount: string;
  gst: string;
  total: string;
};

function B2BQuotes() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Quote | null>(null);
  const [paymentType, setPaymentType] = useState<"advance" | "full">("advance");
  const [policyAccepted, setPolicyAccepted] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["b2b-quotes"],
    queryFn: () => api<{ quotes: Quote[]; waiting: Trip[] }>("/api/b2b/quotes"),
  });

  const acceptMut = useMutation({
    mutationFn: (id: string) =>
      api(`/api/b2b/quotes/${id}/accept`, {
        method: "POST",
        body: JSON.stringify({ paymentType, policyAccepted }),
      }),
    onSuccess: () => {
      toast.success("Booking created. Pay now to confirm it.");
      setSelected(null);
      qc.invalidateQueries({ queryKey: ["b2b-quotes"] });
      qc.invalidateQueries({ queryKey: ["b2b-bookings"] });
      navigate({ to: "/b2b/bookings" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const declineMut = useMutation({
    mutationFn: (id: string) => api(`/api/b2b/quotes/${id}/decline`, { method: "POST" }),
    onSuccess: () => {
      toast.message("Quote declined");
      qc.invalidateQueries({ queryKey: ["b2b-quotes"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <PageLoader />;
  if (error) return <div className={`${panelStatePadding} text-sm text-destructive`}>{(error as Error).message}</div>;

  const quotes = data?.quotes ?? [];
  const waiting = data?.waiting ?? [];

  return (
    <div className={panelPage.standard}>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground mb-1">Quotes</h1>
          <p className="text-muted-foreground text-sm">Prices include your corporate discount and GST</p>
        </div>
        <Button asChild>
          <Link to="/book">Request a trip</Link>
        </Button>
      </div>

      {quotes.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No quotes yet. Request a trip while signed in and operator quotes will appear here.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {quotes.map((q) => (
            <article key={q.id} className="rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold text-foreground">{q.route}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {q.date} · {q.bus} · {q.passengers} passengers
              </p>
              <p className="mt-2 text-sm text-foreground">
                {q.vendor}
                {q.rating > 0 ? ` · ★ ${q.rating}` : ""}
              </p>
              {q.inclusions ? <p className="mt-1 text-xs text-muted-foreground">Includes: {q.inclusions}</p> : null}
              {q.terms ? <p className="mt-1 text-xs text-muted-foreground">Terms: {q.terms}</p> : null}
              <dl className="mt-3 grid grid-cols-2 gap-y-1 border-t border-border pt-3 text-sm">
                <dt className="text-muted-foreground">Quoted</dt>
                <dd className="text-right">{q.quoted}</dd>
                <dt className="text-muted-foreground">Corporate discount</dt>
                <dd className="text-right">−{q.discount}</dd>
                <dt className="text-muted-foreground">GST</dt>
                <dd className="text-right">{q.gst}</dd>
                <dt className="font-semibold text-foreground">Total</dt>
                <dd className="text-right font-semibold text-foreground">{q.total}</dd>
              </dl>
              <div className="mt-4 flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSelected(q);
                    setPaymentType("advance");
                    setPolicyAccepted(false);
                  }}
                >
                  Accept
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={declineMut.isPending} loading={declineMut.isPending}
                  onClick={() => declineMut.mutate(q.id)}
                >
                  Decline
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {waiting.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-3 font-semibold text-foreground">Waiting for operators</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card text-sm">
            {waiting.map((t) => (
              <li key={t.id} className="flex flex-wrap justify-between gap-2 px-5 py-3">
                <span className="text-foreground">{t.route}</span>
                <span className="text-muted-foreground">
                  {t.date} · {t.bus}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accept quote of {selected?.total}</DialogTitle>
          </DialogHeader>
          <fieldset className="space-y-2 text-sm">
            <legend className="mb-2 font-medium">How do you want to pay?</legend>
            <label className="flex items-center gap-2">
              <input type="radio" name="pay" checked={paymentType === "advance"} onChange={() => setPaymentType("advance")} />
              30% advance now, balance before the trip
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="pay" checked={paymentType === "full"} onChange={() => setPaymentType("full")} />
              Full amount now
            </label>
          </fieldset>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={policyAccepted}
              onChange={(e) => setPolicyAccepted(e.target.checked)}
            />
            <span>
              I accept the{" "}
              <Link to="/policies/refund-cancellation" className="text-primary hover:underline">
                refund &amp; cancellation policy
              </Link>
            </span>
          </label>
          <DialogFooter>
            <Button
              type="button"
              disabled={!policyAccepted || acceptMut.isPending} loading={acceptMut.isPending}
              onClick={() => selected && acceptMut.mutate(selected.id)}
            >
              {acceptMut.isPending ? "Creating booking…" : "Accept and continue"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
