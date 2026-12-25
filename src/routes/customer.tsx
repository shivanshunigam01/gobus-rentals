import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { ResponsivePanelLayout } from "@/components/dashboards/ResponsivePanelLayout";
import { PanelGate } from "@/components/dashboards/PanelGate";
import { usePanelAccess } from "@/hooks/use-panel-access";
import { customerPanelLinks } from "@/components/dashboards/panel-links";

export const Route = createFileRoute("/customer")({
  component: CustomerLayout,
});

function CustomerLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isPublic = pathname === "/customer/login" || pathname === "/customer/b2b-register";
  const allowed = usePanelAccess("customer", isPublic);

  if (isPublic) return <Outlet />;
  if (!allowed) return <PanelGate />;

  return (
    <ResponsivePanelLayout links={customerPanelLinks} panelLabel="My account" logoutTo="/login">
      <Outlet />
    </ResponsivePanelLayout>
  );
}
