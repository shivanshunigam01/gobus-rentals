import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Instagram, Mail, MessageCircle, Phone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { COMPANY } from "@/lib/company";
import { catalogQuery, telLink, whatsappLink } from "@/lib/catalog";

const link = "inline-flex min-h-9 items-center text-[0.95rem] text-slate-300 hover:text-white hover:underline";
const heading = "mb-3 font-display font-semibold text-white";
const CITIES = ["Delhi", "Mumbai", "Bengaluru", "Jaipur", "Chandigarh", "Amritsar", "Hyderabad", "Pune"];

export function Footer() {
  const [dialog, setDialog] = useState<"privacy" | "terms" | null>(null);
  const { data } = useQuery(catalogQuery);
  const top = (data?.categories ?? []).filter((c) => c.featured && (c.group === "bus" || c.group === "car")).slice(0, 8);

  return (
    <footer className="bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6 md:pb-10 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <p className="font-display text-xl font-bold text-white">Luxury Bus Rental</p>
            <p className="mt-1 text-sm">by {COMPANY.legalName}</p>
            <ul className="mt-5 space-y-1">
              <li><a href={telLink} className={`${link} gap-2.5 text-lg font-semibold text-white`}><Phone className="h-4 w-4" aria-hidden /> {COMPANY.contactPhoneDisplay}</a></li>
              <li><a href={whatsappLink("Hi, I want to ask about a booking.")} target="_blank" rel="noreferrer" className={`${link} gap-2.5`}><MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp us</a></li>
              <li><a href={`mailto:${COMPANY.contactEmail}`} className={`${link} gap-2.5 break-all`}><Mail className="h-4 w-4 shrink-0" aria-hidden /> {COMPANY.contactEmail}</a></li>
              <li><a href={COMPANY.instagramUrl} target="_blank" rel="noreferrer" className={`${link} gap-2.5`}><Instagram className="h-4 w-4" aria-hidden /> Follow us on Instagram</a></li>
            </ul>
          </div>
          <div>
            <h2 className={heading}>Vehicles</h2>
            <ul>
              {top.map((c) => (
                <li key={c.slug}><Link to={`/${c.slug}` as never} className={link}>{c.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className={heading}>Cities</h2>
            <ul>
              {CITIES.map((c) => (
                <li key={c}><Link to={`/${c.toLowerCase()}` as never} className={link}>{c}</Link></li>
              ))}
              <li><Link to="/locations" className={`${link} font-semibold text-white`}>All cities</Link></li>
            </ul>
          </div>
          <div>
            <h2 className={heading}>Company</h2>
            <ul>
              <li><Link to="/about" className={link}>About us</Link></li>
              <li><Link to="/contact" className={link}>Contact</Link></li>
              <li><Link to="/blog" className={link}>Blog</Link></li>
              <li><Link to="/industries" className={link}>Industries</Link></li>
              <li><Link to="/b2b/register" className={link}>Business account</Link></li>
              <li><Link to="/vendor/register" className={link}>Join as an operator</Link></li>
              <li><Link to="/sitemap" className={link}>Sitemap</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {COMPANY.legalName}</p>
          <div className="flex flex-wrap gap-x-5">
            <Link to="/policies/refund-cancellation" className={link}>Refund & cancellation</Link>
            <button type="button" className={link} onClick={() => setDialog("privacy")}>Privacy</button>
            <button type="button" className={link} onClick={() => setDialog("terms")}>Terms</button>
            <Link to="/photo-credits" className={link}>Photo credits</Link>
            <Link to="/vendor/login" className={link}>Operator login</Link>
            <Link to="/admin/login" className={link}>Admin login</Link>
          </div>
        </div>
      </div>

      <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{dialog === "privacy" ? "Privacy policy" : "Terms of service"}</DialogTitle>
            <DialogDescription className="pt-2 text-base leading-relaxed">
              {dialog === "privacy"
                ? `${COMPANY.legalName} collects your trip and contact details to arrange your vehicle. We share them only with the operator who runs your trip, and we do not sell your personal data.`
                : "Trips are run by partner operators and arranged by us. Your confirmed booking and our refund and cancellation policy apply to changes, cancellations and disputes."}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </footer>
  );
}
