import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { ResponsivePanelLayout } from "@/components/dashboards/ResponsivePanelLayout";
import { PanelGate } from "@/components/dashboards/PanelGate";
import { usePanelAccess } from "@/hooks/use-panel-access";
import { b2bPanelLinks } from "@/components/dashboards/panel-links";

export const Route = createFileRoute("/b2b")({
  component: B2BLayout,
});

function B2BLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isPublic = pathname === "/b2b/register";
  const allowed = usePanelAccess("b2b", isPublic);

  if (isPublic) {
    return <Outlet />;
  }
  if (!allowed) return <PanelGate />;

  return (
    <ResponsivePanelLayout links={b2bPanelLinks} panelLabel="B2B Portal" logoutTo="/login">
      <Outlet />
    </ResponsivePanelLayout>
  );
}
