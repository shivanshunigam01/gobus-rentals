import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { ResponsivePanelLayout } from "@/components/dashboards/ResponsivePanelLayout";
import { PanelGate } from "@/components/dashboards/PanelGate";
import { usePanelAccess } from "@/hooks/use-panel-access";
import { adminPanelLinks } from "@/components/dashboards/panel-links";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isPublic = pathname === "/admin/login";
  const allowed = usePanelAccess("admin", isPublic);

  if (isPublic) return <Outlet />;
  if (!allowed) return <PanelGate />;

  return (
    <ResponsivePanelLayout
      links={adminPanelLinks}
      panelLabel="Admin Panel"
      panelLabelClassName="text-destructive font-semibold"
      logoutTo="/admin/login"
      showAdminTools
    >
      <Outlet />
    </ResponsivePanelLayout>
  );
}
