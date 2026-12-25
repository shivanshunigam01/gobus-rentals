import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Mail, Phone, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/ui/page-loader";
import { api } from "@/lib/api";
import { panelPage } from "@/lib/panel-page";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/leads")({
  component: AdminLeads,
});

type LeadQuote = { id: string; vendor: string; amount: string; inclusions: string; terms: string; status: string };
type Lead = {
  id: string;
  customer: string;
  phone: string;
  email: string;
  company: string;
  from: string;
  to: string;
  date: string;
  time: string;
  returnDate: string;
  passengers: number;
  bus: string;
  purpose: string;
  notes: string;
  source: string;
  receivedAt: string;
  status: string;
  bookingId: string | null;
  quotes: LeadQuote[];
};
type Res = { total: number; page: number; pages: number; leads: Lead[] };

const FILTERS = [
  ["", "All"],
  ["waiting", "Waiting for quotes"],
  ["quoted", "Quotes received"],
  ["booked", "Booked"],
] as const;

const SOURCES: Record<string, string> = { form: "Website form", chatbot: "Chat", instant: "Online booking" };
const QUOTE_STATUS: Record<string, string> = { pending: "Waiting for customer", accepted: "Chosen by customer", declined: "Not chosen", withdrawn: "Withdrawn" };

function AdminLeads() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-leads", status, q, page],
    queryFn: () => api<Res>(`/api/admin/leads?${new URLSearchParams({ status, q, page: String(page) })}`),
    placeholderData: keepPreviousData,
  });

  return (
    <div className={panelPage.standard}>
      <h1 className="font-display text-2xl font-bold text-foreground mb-1">Trip Requests</h1>
      <p className="text-muted-foreground text-sm mb-5">Every request from the website and chat, with the quotations each one received.</p>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {FILTERS.map(([value, label]) => (
          <Button key={value} type="button" size="sm" variant={status === value ? "default" : "outline"} onClick={() => { setStatus(value); setPage(1); }}>
            {label}
          </Button>
        ))}
        <form className="flex w-full gap-2 sm:ml-auto sm:w-auto" onSubmit={(e) => { e.preventDefault(); setQ(search); setPage(1); }}>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, phone or city" aria-label="Search requests" className="sm:w-56" />
          <Button type="submit" variant="outline" size="icon" aria-label="Search"><Search className="h-4 w-4" /></Button>
        </form>
      </div>

      {isLoading ? <PageLoader label="Loading requests…" /> : null}
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      {data && !data.leads.length ? (
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">No requests here yet.</p>
      ) : null}

      <div className="space-y-4">
        {data?.leads.map((lead) => (
          <article key={lead.id} className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-semibold text-foreground">{lead.from} → {lead.to}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {lead.date} {lead.time}
                  {lead.returnDate ? `, return ${lead.returnDate}` : ""} · {lead.passengers} passengers{lead.bus ? ` · ${lead.bus}` : ""}
                  {lead.purpose ? ` · ${lead.purpose}` : ""}
                </p>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{lead.status}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <span className="font-medium text-foreground">{lead.customer}{lead.company ? ` (${lead.company})` : ""}</span>
              {lead.phone ? <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-1.5 text-primary hover:underline"><Phone className="h-3.5 w-3.5" />{lead.phone}</a> : null}
              {lead.email ? <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-1.5 text-primary hover:underline"><Mail className="h-3.5 w-3.5" />{lead.email}</a> : null}
              <span className="text-muted-foreground">{SOURCES[lead.source] ?? lead.source}, {new Date(lead.receivedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            {lead.notes ? <p className="mt-2 text-sm text-muted-foreground">Note: {lead.notes}</p> : null}

            {lead.quotes.length ? (
              <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
                {lead.quotes.map((quote) => (
                  <li key={quote.id} className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm", quote.status === "accepted" && "bg-primary/5")}>
                    <span className="min-w-0">
                      <span className="font-medium text-foreground">{quote.vendor}</span>
                      {quote.inclusions ? <span className="block text-xs text-muted-foreground">Includes: {quote.inclusions}</span> : null}
                      {quote.terms ? <span className="block text-xs text-muted-foreground">Terms: {quote.terms}</span> : null}
                    </span>
                    <span className="text-right">
                      <span className="font-semibold text-foreground">{quote.amount}</span>
                      <span className="block text-xs text-muted-foreground">{QUOTE_STATUS[quote.status] ?? quote.status}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {lead.bookingId ? (
              <Button asChild variant="outline" size="sm" className="mt-4"><Link to="/admin/bookings">Open bookings</Link></Button>
            ) : null}
          </article>
        ))}
      </div>

      {data && data.pages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span className="text-muted-foreground">Page {data.page} of {data.pages}</span>
          <Button type="button" variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      ) : null}
    </div>
  );
}
