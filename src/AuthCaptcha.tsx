import { useEffect, useRef, useState } from "react";

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window { turnstile?: TurnstileApi }
}
export const captchaSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || "").trim();

export function AuthCaptcha({ onToken }: { onToken: (token: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!captchaSiteKey) return;
    let cancelled = false;
    let widget: string | undefined;
    const render = () => {
      if (cancelled || !container.current || !window.turnstile || widget) return;
      try {
        widget = window.turnstile.render(container.current, {
          sitekey: captchaSiteKey,
          theme: "dark",
          callback: (token: string) => { if (!cancelled) onToken(token); },
          "expired-callback": () => { if (!cancelled) onToken(""); },
          "error-callback": () => { if (!cancelled) { onToken(""); setFailed(true); } }
        });
      } catch { if (!cancelled) setFailed(true); }
    };
    const failedLoad = () => { if (!cancelled) setFailed(true); };
    if (window.turnstile) render();
    else {
      let script = document.querySelector<HTMLScriptElement>('script[data-noir-turnstile]');
      if (!script) {
        script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.noirTurnstile = "true";
        document.head.appendChild(script);
      }
      script.addEventListener("load", render);
      script.addEventListener("error", failedLoad);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", render);
        script?.removeEventListener("error", failedLoad);
        if (widget) window.turnstile?.remove(widget);
      };
    }
    return () => { cancelled = true; if (widget) window.turnstile?.remove(widget); };
  }, [onToken]);

  if (!captchaSiteKey) return null;
  return <div aria-label="Security verification">
    <div ref={container} />
    {failed && <p className="form-error" role="alert">Security verification could not load. Please refresh and try again.</p>}
  </div>;
}
