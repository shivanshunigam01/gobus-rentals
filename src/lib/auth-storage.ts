const TOKEN = "lbr_token";
const USER = "lbr_user";
/** Fired in this tab when the session ends, so open dashboards can send the user to login. */
export const AUTH_CLEARED_EVENT = "lbr-auth-cleared";

export type StoredUser = {
  id: string;
  email: string;
  name: string;
  role: "customer" | "vendor" | "admin" | "b2b";
  vendorId?: string;
  companyId?: string;
};

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN);
}

export function setAuth(token: string, user: StoredUser) {
  localStorage.setItem(TOKEN, token);
  localStorage.setItem(USER, JSON.stringify(user));
}

export function clearAuth() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN);
  localStorage.removeItem(USER);
  window.dispatchEvent(new Event(AUTH_CLEARED_EVENT));
}

export function getStoredUser(): StoredUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredUser;
  } catch {
    return null;
  }
}
