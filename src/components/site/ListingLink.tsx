import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { OPEN_LISTING_IN_NEW_TAB } from "@/lib/catalog";

/** Link to a listing page (city, category, vehicle, industry). */
export function ListingLink({ to, className, children }: Readonly<{ to: string; className?: string; children: ReactNode }>) {
  return (
    <Link to={to as never} className={className} preload={false} {...(OPEN_LISTING_IN_NEW_TAB ? { target: "_blank", rel: "noopener" } : {})}>
      {children}
    </Link>
  );
}
