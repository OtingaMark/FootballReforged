import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

type Placement =
  "games-hub-banner" | "game-footer-banner" | "predictor-footer-banner";
export function placement(path: string): Placement | undefined {
  if (path === "/games") return "games-hub-banner";
  if (path.startsWith("/games/break-the-press")) return "game-footer-banner";
  if (
    [
      "/predictor",
      "/fixtures",
      "/results",
      "/dashboard",
      "/leaderboard",
    ].includes(path)
  )
    return "predictor-footer-banner";
}

// An approved adapter may supply a sandboxed creative URL after consent.
// Never forward the current URL, user identity, selections or scores.
type Provider = (slot: Placement) => Promise<URL>;
export function Banner({
  provider,
  consent = false,
}: {
  provider?: Provider;
  consent?: boolean;
}) {
  const { pathname } = useLocation();
  const slot = placement(pathname.replace(/\/$/, ""));
  const ref = useRef<HTMLDivElement>(null);
  const enabled = !!provider && consent;
  const preview =
    import.meta.env.DEV && import.meta.env.VITE_AD_PREVIEW === "true";
  useEffect(() => {
    const host = ref.current;
    if (!host || !slot || !enabled || !provider || !window.IntersectionObserver)
      return;
    let active = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void Promise.resolve()
        .then(() => provider(slot))
        .then((url) => {
          if (!active || url.protocol !== "https:") return;
          const frame = document.createElement("iframe");
          frame.sandbox.add("allow-scripts");
          frame.referrerPolicy = "no-referrer";
          frame.title = "Advertisement";
          frame.src = url.href;
          host.replaceChildren(frame);
        })
        .catch(() => {
          /* A failed placement leaves the reserved area empty. */
        });
    });
    observer.observe(host);
    return () => {
      active = false;
      observer.disconnect();
      host.replaceChildren();
    };
  }, [slot, provider, enabled]);
  if (!slot || (!preview && !enabled)) return null;
  return (
    <aside className="banner" aria-label="Advertisement" data-placement={slot}>
      <small>
        {enabled ? "Advertisement" : "Reserved ad space · Development preview"}
      </small>
      <div ref={ref} />
    </aside>
  );
}
