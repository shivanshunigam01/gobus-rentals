import { useEffect, useState } from "react";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";

/** Thin moving bar at the top of the window while a page opens or the server is working. */
export function ActivityBar() {
  const opening = useRouterState({ select: (s) => s.status === "pending" });
  // Only first loads count: quiet refreshes of data already on screen should not distract.
  const loading = useIsFetching({ predicate: (q) => q.state.data === undefined }) > 0;
  const saving = useIsMutating() > 0;
  const active = opening || loading || saving;
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Very quick requests finish before the bar would be noticed.
    const t = setTimeout(() => setShow(active), active ? 150 : 250);
    return () => clearTimeout(t);
  }, [active]);

  if (!show) return null;
  return (
    <div role="progressbar" aria-label="Loading" className="fixed inset-x-0 top-0 z-[80] h-[3px] overflow-hidden bg-primary/15">
      <div className="activity-bar h-full w-1/3 bg-primary" />
    </div>
  );
}
