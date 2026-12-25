import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { AUTH_CLEARED_EVENT, getStoredUser, getToken, type StoredUser } from "@/lib/auth-storage";

/**
 * Sends visitors to the login page when they are signed out or signed in with another role.
 * This is only for a clean experience: the API checks every request itself.
 */
export function usePanelAccess(role: StoredUser["role"], isPublicPage = false): boolean {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (isPublicPage) return;
    const check = () => {
      const ok = Boolean(getToken()) && getStoredUser()?.role === role;
      setAllowed(ok);
      if (!ok) navigate({ to: "/login", search: { role }, replace: true });
    };
    check();
    window.addEventListener(AUTH_CLEARED_EVENT, check);
    window.addEventListener("storage", check);
    return () => {
      window.removeEventListener(AUTH_CLEARED_EVENT, check);
      window.removeEventListener("storage", check);
    };
  }, [role, isPublicPage, pathname, navigate]);

  return isPublicPage || allowed;
}
