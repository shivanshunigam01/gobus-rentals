import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { downloadAuthenticatedPdf } from "@/lib/download-pdf";
import { RazorpayBookingPayButton } from "@/components/payments/RazorpayBookingPayButton";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { panelPage, panelStatePadding } from "@/lib/panel-page";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/b2b/bookings")({
  component: B2BBookings,
});

type Row = {
  id: string;
  route: string;
  vendor: string;
  amount: string;
  status: string;
  rawStatus: string;
  paymentType: "advance" | "full";
  paymentStatus: string;
  balanceDue: string;
  invoiceId: string | null;
  date: string;
};

const download = (path: string, name: string) =>
  downloadAuthenticatedPdf(path, name).catch((e: Error) => toast.error(e.message));

function B2BBookings() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["b2b-bookings"],
    queryFn: () => api<{ bookings: Row[] }>("/api/b2b/bookings"),
  });
  if (isLoading) return <PageLoader />;
  if (error) return <div className={`${panelStatePadding} text-sm text-destructive`}>{(error as Error).message}</div>;
  const rows = data?.bookings ?? [];
  return (
    <div className={panelPage.wide}>
      <h1 className="font-display text-2xl font-bold text-foreground mb-1">Corporate Bookings</h1>
      <p className="text-muted-foreground text-sm mb-6">All company bookings</p>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="px-4 py-3 text-left font-medium">ID</th>
              <th className="px-4 py-3 text-left font-medium">Route</th>
              <th className="px-4 py-3 text-left font-medium">Vendor</th>
              <th className="px-4 py-3 text-left font-medium">Amount</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Date</th>
              <th className="px-4 py-3 text-left font-medium">Payment</th>
              <th className="px-4 py-3 text-left font-medium">Documents</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                  No bookings yet
                </td>
              </tr>
            ) : (
              rows.map((b) => (
                <tr key={b.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-mono text-xs">{String(b.id).slice(-8)}</td>
                  <td className="px-4 py-3">{b.route}</td>
                  <td className="px-4 py-3">{b.vendor}</td>
                  <td className="px-4 py-3">{b.amount}</td>
                  <td className="px-4 py-3">{b.status}</td>
                  <td className="px-4 py-3">{b.date}</td>
                  <td className="px-4 py-3">
                    <div className="text-xs text-muted-foreground">{b.paymentStatus}</div>
                    {b.rawStatus !== "cancelled" && b.paymentStatus === "Unpaid" ? (
                      <RazorpayBookingPayButton bookingId={b.id} purpose={b.paymentType}>
                        {b.paymentType === "full" ? "Pay full" : "Pay advance"}
                      </RazorpayBookingPayButton>
                    ) : null}
                    {b.rawStatus !== "cancelled" && b.paymentStatus === "Partial" ? (
                      <RazorpayBookingPayButton bookingId={b.id} purpose="balance">
                        Pay balance {b.balanceDue}
                      </RazorpayBookingPayButton>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => download(`/api/enterprise/vouchers/${b.id}/pdf`, `voucher-${b.id.slice(-8)}.pdf`)}
                      >
                        Voucher
                      </Button>
                      {b.invoiceId ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => download(`/api/enterprise/invoices/${b.invoiceId}/pdf`, `invoice-${b.id.slice(-8)}.pdf`)}
                        >
                          Invoice
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
