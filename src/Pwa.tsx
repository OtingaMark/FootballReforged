import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, WifiOff, Smartphone } from "lucide-react";

declare const __BUILD_ID__: string;
export const buildId = __BUILD_ID__;

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
const standalone = window.matchMedia("(display-mode: standalone)");
const apple = navigator as Navigator & { standalone?: boolean };
const ios =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = () => standalone.matches || apple.standalone === true;
type State = {
  prompt?: InstallEvent;
  done: boolean;
  notice: string;
  waiting?: ServiceWorker;
  failed?: boolean;
};
let state: State = { done: installed(), notice: "" };
const listeners = new Set<() => void>();
function patch(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function usePwa() {
  return useSyncExternalStore(subscribe, () => state);
}

// Capture the single-use event before the visitor navigates to Profile.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  patch({ prompt: event as InstallEvent, done: installed(), notice: "" });
});
window.addEventListener("appinstalled", () =>
  patch({ done: true, prompt: undefined, notice: "" }),
);
standalone.addEventListener("change", () => patch({ done: installed() }));

async function install() {
  const event = state.prompt;
  if (!event) return;
  patch({ prompt: undefined, notice: "Waiting for your choice…" });
  try {
    await event.prompt();
    const { outcome } = await event.userChoice;
    patch({
      notice:
        outcome === "accepted"
          ? "Installation requested. Check your home screen."
          : "Installation dismissed. You can install later from your browser menu.",
    });
  } catch {
    patch({ notice: "The install prompt expired. Try your browser menu." });
  }
}

// A cached document can launch with navigator.onLine true even when the
// origin is unreachable. This small file is deliberately outside precache.
let reachable = navigator.onLine;
let probe = 0;
async function checkConnection() {
  const current = ++probe;
  let ok = false;
  if (navigator.onLine) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 4500);
    try {
      const response = await fetch("/connection.txt", {
        cache: "no-store",
        credentials: "omit",
        signal: abort.signal,
      });
      ok = response.ok && (await response.text()).trim() === "reforged-online";
    } catch {
      /* Probe failure is offline, never a successful write. */
    } finally {
      clearTimeout(timer);
    }
  }
  if (current !== probe || reachable === ok) return;
  reachable = ok;
  listeners.forEach((fn) => fn());
}
window.addEventListener("online", checkConnection);
window.addEventListener("offline", checkConnection);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) void checkConnection();
});
setInterval(() => {
  if (!document.hidden) void checkConnection();
}, 30000);
void checkConnection();
export function useOnline() {
  return useSyncExternalStore(subscribe, () => reachable);
}

export function InstallPanel() {
  const { done, prompt, notice } = usePwa();
  const online = useOnline();
  return (
    <aside className="install-panel">
      <Smartphone aria-hidden size={23} />
      <div>
        <h3>Football Reforged</h3>
        <small>{online ? "Online" : "Offline"}</small>
        {done ? (
          <p role="status">Installed · Ready for matchday</p>
        ) : !online ? (
          <p>Reconnect to install Football Reforged.</p>
        ) : !isSecureContext ? (
          <p>Open the HTTPS site to install the app.</p>
        ) : ios ? (
          <p>
            In Safari, tap Share, then Add to Home Screen. Turn on Open as Web
            App if shown and tap Add. Launch from the icon to open
            independently.
          </p>
        ) : prompt ? (
          <button className="primary" onClick={install}>
            <Download size={18} />
            Install Football Reforged
          </button>
        ) : (
          <p role="status">
            {notice ||
              "Look for Install app or Add to Home screen in your browser menu. If already installed, open the app from its icon."}
          </p>
        )}
      </div>
    </aside>
  );
}

// Only the initiating tab reloads. Other tabs keep their current forms.
if (import.meta.env.PROD && isSecureContext && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .then((reg) => {
      function checkWaiting() {
        if (reg.waiting && navigator.serviceWorker.controller) {
          patch({ waiting: reg.waiting });
          // Never interrupt a score entry or an active game. A safe page is
          // updated immediately; active work keeps the explicit Update action.
          if (
            document.visibilityState === "visible" &&
            !document.querySelector(".draft, .press.play")
          )
            activate(reg.waiting);
        }
      }
      function watch() {
        reg.installing?.addEventListener("statechange", checkWaiting);
      }
      reg.addEventListener("updatefound", watch);
      watch();
      checkWaiting();
      const refresh = () => {
        if (navigator.onLine) void reg.update().catch(() => {});
      };
      window.addEventListener("online", refresh);
      window.addEventListener("focus", refresh);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") refresh();
      });
      refresh();
      window.setInterval(refresh, 15 * 60 * 1000);
    })
    .catch(() => patch({ failed: true }));
}

function activate(worker: ServiceWorker) {
  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => location.reload(),
    { once: true },
  );
  worker.postMessage({ type: "SKIP_WAITING" });
}

export function AppStatus() {
  const online = useOnline();
  const { waiting, failed } = usePwa();
  const [recovered, setRecovered] = useState(false);
  const [wasOffline, setWasOffline] = useState(!online);
  useEffect(() => {
    if (!online) setWasOffline(true);
    else if (wasOffline) {
      setRecovered(true);
      setWasOffline(false);
    }
  }, [online, wasOffline]);
  useEffect(() => {
    if (!recovered) return;
    const timer = setTimeout(() => setRecovered(false), 4000);
    return () => clearTimeout(timer);
  }, [recovered]);
  function update() {
    if (!waiting) return;
    if (waiting.state === "activated" || waiting.state === "redundant") {
      location.reload();
      return;
    }
    activate(waiting);
  }
  return (
    <div role="status">
      {!online ? (
        <div className="connection">
          <WifiOff size={18} />
          Offline · Schedule updates and submissions are
          paused.
        </div>
      ) : recovered ? (
        <div className="connection">
          Back online · No drafts were submitted.
        </div>
      ) : null}
      {failed && (
        <div className="connection">
          Offline access unavailable. Reload when connected.
        </div>
      )}
      {waiting && online && (
        <div className="connection">
          New version ready. Press Update when you’re ready. If the new version
          does not appear, refresh/reload the page.{" "}
          <button className="underline" onClick={update}>
            Update now
          </button>
        </div>
      )}
      <small className="build-id" aria-label={"Build " + buildId}>
        Build {buildId.slice(0, 12)}
      </small>
    </div>
  );
}
