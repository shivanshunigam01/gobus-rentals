import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

/** Old city list; it moved to /locations. */
export const Route = createFileRoute("/bus-rental")({
  beforeLoad: ({ location }) => {
    if (/^\/bus-rental\/?$/.test(location.pathname)) throw redirect({ to: "/locations", statusCode: 301, replace: true });
  },
  component: Outlet,
});
