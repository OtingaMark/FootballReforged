import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { title } from "./brand";
import "./pattern.css";

export function PatternLink() {
  return (
    <Link to="/games/pattern-xi" data-game="pattern-xi" className="xi-link">
      <span>
        <small>06 / Spatial puzzle</small>
        <h3>{title}</h3>Place players, connect shapes and clear space.
      </span>
      <b>Play ↗</b>
    </Link>
  );
}

const Puzzle = lazy(() =>
  import("./Pattern")
    .then((module) => ({ default: module.Pattern }))
    .catch(() => ({
      default: () => (
        <section className="xi" role="alert">
          <h1>{title}</h1>
          <p>Could not load the pitch. Reconnect and try again.</p>
          <button onClick={() => location.reload()}>Reload</button>
        </section>
      ),
    })),
);
export function Pattern() {
  return (
    <Suspense
      fallback={
        <div className="xi" role="status">
          Preparing pitch…
        </div>
      }
    >
      <Puzzle />
    </Suspense>
  );
}
