import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { ResponsivePanelLayout } from "@/components/dashboards/ResponsivePanelLayout";
import { PanelGate } from "@/components/dashboards/PanelGate";
import { usePanelAccess } from "@/hooks/use-panel-access";
import { vendorPanelLinks } from "@/components/dashboards/panel-links";

export const Route = createFileRoute("/vendor")({
  component: VendorLayout,
});

function VendorLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isVendorPublicPage = pathname === "/vendor/register" || pathname === "/vendor/login";
  const allowed = usePanelAccess("vendor", isVendorPublicPage);

  if (isVendorPublicPage) {
    return <Outlet />;
  }
  if (!allowed) return <PanelGate />;

  return (
    <ResponsivePanelLayout
      links={vendorPanelLinks}
      panelLabel="Vendor Panel"
      logoutTo="/vendor/login"
    >
      <Outlet />
    </ResponsivePanelLayout>
  );
}
