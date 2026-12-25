import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronDown, Menu, Phone, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getStoredUser, type StoredUser } from "@/lib/auth-storage";
import { SITE_LOGO_PATH } from "@/lib/brand";
import { COMPANY } from "@/lib/company";
import { catalogQuery, citiesQuery, telLink, type Category, type CategoryGroup } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { PageLoader } from "@/components/ui/page-loader";
import { Photo } from "@/components/site/cards";

type MenuItem = { to: string; name: string; note?: string; photo?: string };
type MenuSection = { title: string; items: MenuItem[] };

const MENUS = [
  { key: "bus", label: "Buses & vans", more: { to: "/bus-types-for-hire", label: "Compare all bus types" } },
  { key: "car", label: "Cars & taxis", more: { to: "/book", label: "Check a taxi fare" } },
  { key: "service", label: "Services", more: { to: "/industries", label: "Staff and industry transport" } },
  { key: "city", label: "Cities", more: { to: "/locations", label: "See all cities" } },
] as const;
type MenuKey = (typeof MENUS)[number]["key"];

const toItem = (c: Category): MenuItem => ({ to: `/${c.slug}`, name: c.name, note: c.tagline, photo: c.imageUrl });

const PANEL: Record<StoredUser["role"], string> = { customer: "/customer/dashboard", vendor: "/vendor/dashboard", admin: "/admin/dashboard", b2b: "/b2b/dashboard" };

const linkCls = "inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-full px-3.5 text-[0.95rem] font-medium text-foreground transition-colors hover:bg-primary/10 hover:text-primary";

function MenuRow({ item, onPick }: Readonly<{ item: MenuItem; onPick: () => void }>) {
  return (
    <Link to={item.to as never} onClick={onPick} className="group flex min-h-14 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:outline-none">
      <Photo src={item.photo} alt="" cover className="h-11 w-16 shrink-0 rounded-lg" />
      <span className="min-w-0">
        <span className="block font-medium leading-snug text-foreground group-hover:text-primary">{item.name}</span>
        {item.note ? <span className="block truncate text-sm text-muted-foreground">{item.note}</span> : null}
      </span>
    </Link>
  );
}

/** The list scrolls inside its own box, so the page behind stays in view however long the list is. */
function MenuSections({ sections, onPick, className, columns }: Readonly<{ sections: MenuSection[]; onPick: () => void; className?: string; columns?: boolean }>) {
  if (!sections.some((s) => s.items.length)) return <PageLoader compact />;
  return (
    <div className={cn("menu-scroll overflow-y-auto overscroll-contain", className)}>
      {sections.filter((s) => s.items.length).map((s) => (
        <section key={s.title} className="pb-3">
          <h3 className="sticky top-0 z-10 bg-card px-2 py-2 text-sm font-semibold text-muted-foreground">{s.title}</h3>
          <ul className={cn("grid gap-x-2", columns && "grid-cols-2")}>
            {s.items.map((i) => (
              <li key={i.to} className="min-w-0"><MenuRow item={i} onPick={onPick} /></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function Navbar() {
  const { data } = useQuery(catalogQuery);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState<MenuKey | null>(null);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [mobile, setMobile] = useState(false);
  const [user, setUser] = useState<StoredUser | null>(null);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => setUser(getStoredUser()), []);
  useEffect(() => {
    setOpen(null);
    setMobile(false);
  }, [pathname]);
  useEffect(() => {
    if (!open && !mobile) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !bar.current?.contains(e.target as Node)) {
        setOpen(null);
        setMobile(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open, mobile]);

  useEffect(() => {
    if (!mobile) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobile]);
  useEffect(() => () => clearTimeout(closing.current), []);
  // The city list is large, so it is fetched only when a menu is used.
  const { data: cities } = useQuery({ ...citiesQuery, enabled: !!open || mobile });

  const show = (key: MenuKey) => {
    clearTimeout(closing.current);
    setOpen(key);
  };
  // A short wait lets the pointer cross the gap between the button and the panel.
  const hideSoon = () => {
    clearTimeout(closing.current);
    closing.current = setTimeout(() => setOpen(null), 220);
  };
  const closeAll = () => {
    setOpen(null);
    setMobile(false);
  };

  const byGroup = (g: CategoryGroup) => (data?.categories ?? []).filter((c) => c.group === g);
  const account = user ? { to: PANEL[user.role] ?? "/login", label: "My account" } : { to: "/login", label: "Log in" };
  const split = (g: CategoryGroup, popular: string, rest: string): MenuSection[] => [
    { title: popular, items: byGroup(g).filter((c) => c.featured).map(toItem) },
    { title: rest, items: byGroup(g).filter((c) => !c.featured).map(toItem) },
  ];
  const sectionsOf = (key: MenuKey): MenuSection[] => {
    if (key === "bus") return split("bus", "Popular", "For every occasion");
    if (key === "service") return split("service", "Popular", "More services");
    if (key === "car") return [{ title: "Choose a car", items: byGroup("car").map(toItem) }, { title: "Taxi services", items: byGroup("car-service").map(toItem) }];
    const list = (cities ?? []).filter((c) => c.featured).map((c) => ({ to: `/${c.slug}`, name: c.name, note: c.stateName, photo: c.imageUrl }));
    return [{ title: "Popular cities", items: list }];
  };

  return (
    <header ref={bar} className={cn("fixed inset-x-0 top-0 border-b border-border bg-card", mobile ? "z-[70]" : "z-50")}>
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="mr-auto flex shrink-0 items-center lg:mr-4">
          <img src={SITE_LOGO_PATH} alt="Luxury Bus Rental, home" width={694} height={359} className="h-12 w-auto object-contain" />
        </Link>

        <div className="mr-auto hidden items-center lg:flex">
          {MENUS.map((m) => (
            <div key={m.key} className="relative" onPointerEnter={(e) => e.pointerType === "mouse" && show(m.key)} onPointerLeave={(e) => e.pointerType === "mouse" && hideSoon()}>
              <button
                type="button"
                aria-expanded={open === m.key}
                // A mouse has already opened it by pointing, so its click must not close it again.
                onClick={(e) => ((e.nativeEvent as PointerEvent).pointerType === "mouse" || open !== m.key ? show(m.key) : setOpen(null))}
                className={cn(linkCls, open === m.key && "bg-primary/10 text-primary")}
              >
                {m.label}
                <ChevronDown className={cn("h-4 w-4 transition-transform", open === m.key && "rotate-180")} aria-hidden />
              </button>
              {open === m.key ? (
                <div className={cn("absolute top-full z-50 w-[40rem] pt-5 xl:left-0", { bus: "left-0", car: "left-0", service: "-left-32", city: "-left-64" }[m.key])}>
                  <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl animate-in fade-in-0 slide-in-from-top-1 duration-150">
                    <MenuSections sections={sectionsOf(m.key)} onPick={closeAll} columns className="max-h-[min(26rem,60vh)] px-3" />
                    <Link to={m.more.to as never} onClick={closeAll} className="flex min-h-12 items-center justify-between border-t border-border bg-secondary/60 px-5 font-semibold text-primary hover:bg-primary/10">
                      {m.more.label}
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
          <Link to="/contact" className={cn(linkCls, "hidden xl:inline-flex")} activeProps={{ className: "text-primary" }}>Contact</Link>
        </div>

        <a href={telLink} className="hidden h-11 items-center gap-2 px-2 font-semibold tabular-nums whitespace-nowrap text-foreground hover:text-primary md:inline-flex lg:hidden xl:inline-flex">
          <Phone className="h-4 w-4 text-primary" aria-hidden /> {COMPANY.contactPhoneDisplay}
        </a>
        <Button asChild variant="ghost" className="hidden h-11 sm:inline-flex">
          <Link to={account.to as never}><UserRound className="h-4 w-4" aria-hidden /> {account.label}</Link>
        </Button>
        <Button asChild className="h-11 px-4 font-semibold sm:px-5">
          <Link to="/book">Book now</Link>
        </Button>
        <button type="button" onClick={() => setMobile(!mobile)} aria-expanded={mobile} aria-label={mobile ? "Close menu" : "Open menu"} className="-mr-2 grid h-11 w-11 place-items-center lg:hidden">
          {mobile ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {mobile ? (
        <div className="h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-border bg-card px-4 pb-6 pt-2 lg:hidden">
          {MENUS.map((m) => (
            <details key={m.key} name="main-menu" className="group/menu border-b border-border">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
                {m.label}
                <ChevronDown className="h-4 w-4 transition-transform group-open/menu:rotate-180" aria-hidden />
              </summary>
              <MenuSections sections={sectionsOf(m.key)} onPick={closeAll} className="max-h-[52dvh]" />
              <Link to={m.more.to as never} onClick={closeAll} className="mb-2 flex min-h-12 items-center justify-between px-2 font-semibold text-primary">
                {m.more.label}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </details>
          ))}
          {([["/about", "About us"], ["/contact", "Contact"], [account.to, account.label]] as const).map(([to, label]) => (
            <Link key={label} to={to as never} className="flex min-h-12 items-center border-b border-border font-semibold">{label}</Link>
          ))}
          <a href={telLink} className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-lg bg-secondary font-semibold">
            <Phone className="h-4 w-4 text-primary" aria-hidden /> {COMPANY.contactPhoneDisplay}
          </a>
        </div>
      ) : null}
    </header>
  );
}
