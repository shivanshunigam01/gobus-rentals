import { useEffect, useRef, useState } from "react";

const SCRIPT_URL = "https://accounts.google.com/gsi/client";
const CLIENT_ID = String(import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();
const MAX_BUTTON_WIDTH = 400;

type Credential = { credential?: string; state?: string };
type GoogleId = {
  initialize: (options: { client_id: string; callback: (response: Credential) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
};

const googleId = () => (window as unknown as { google?: { accounts?: { id?: GoogleId } } }).google?.accounts?.id;

/** Google allows one callback per page, so each button registers itself here under its own name. */
const handlers = new Map<string, (idToken: string) => void>();
let ready: Promise<GoogleId> | null = null;

function loadGoogle(): Promise<GoogleId> {
  ready ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      const id = googleId();
      if (!id) return reject(new Error("Google sign-in is unavailable"));
      id.initialize({
        client_id: CLIENT_ID,
        callback: ({ credential, state }) => {
          if (credential && state) handlers.get(state)?.(credential);
        },
      });
      resolve(id);
    };
    script.onerror = () => reject(new Error("Google sign-in could not load"));
    document.head.appendChild(script);
  }).catch((error) => {
    ready = null; // let the next visit to the page try again
    throw error;
  });
  return ready;
}

type Props = {
  /** Unique on the page. */
  name: string;
  text: "signin_with" | "signup_with";
  onToken: (idToken: string) => void;
};

/** Google's own button. Unlike the One Tap prompt, it keeps working after someone closes it. */
export function GoogleButton({ name, text, onToken }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef(onToken);
  const [error, setError] = useState(CLIENT_ID ? "" : "Google sign-in is not set up yet");

  useEffect(() => {
    latest.current = onToken;
  });

  useEffect(() => {
    if (!CLIENT_ID) return;
    let active = true;
    handlers.set(name, (idToken) => latest.current(idToken));
    loadGoogle()
      .then((id) => {
        if (!active || !box.current) return;
        box.current.replaceChildren();
        id.renderButton(box.current, {
          type: "standard",
          size: "large",
          text,
          state: name,
          width: Math.min(box.current.clientWidth, MAX_BUTTON_WIDTH),
        });
      })
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
      handlers.delete(name);
    };
  }, [name, text]);

  if (error) return <p className="mt-4 text-center text-sm text-muted-foreground">{error}</p>;
  return <div ref={box} className="mt-4 flex min-h-11 w-full justify-center" />;
}
