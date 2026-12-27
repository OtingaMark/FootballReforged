import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { RotateCw, Pause, Volume2, VolumeX } from "lucide-react";
import {
  title,
  lesson,
  start,
  play,
  preview,
  rotate,
  rules,
  fits,
  discard,
  type Piece,
} from "./engine";
import { daily } from "./engine";
import { read, write } from "./storage";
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
const fresh = () => start(crypto.getRandomValues(new Uint32Array(1))[0]);
export function Pattern() {
  const [prefs, setPrefs] = useState(() => read());
  const [day, date] = useState("");
  const [dailyBest, record] = useState(0);
  const best = day ? dailyBest : prefs.best;
  const [guide, teach] = useState(!prefs.taught);
  const [game, set] = useState(() => (guide ? lesson() : fresh()));
  const [pick, select] = useState<Piece>();
  const [turns, spin] = useState(0);
  const [hover, aim] = useState(-1);
  const [paused, pause] = useState(false);
  const [notice, say] = useState("");
  const [warning, warn] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const dragging = useRef(false);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  function store(next: typeof prefs) {
    setPrefs(next);
    warn(!write(next));
  }
  function sound() {
    if (!prefs.sound) return;
    try {
      const a = (audio.current ??= new AudioContext());
      const tone = a.createOscillator(),
        gain = a.createGain();
      tone.frequency.value = 720;
      tone.frequency.exponentialRampToValueAtTime(1120, a.currentTime + 0.09);
      gain.gain.value = 0.055;
      gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.12);
      tone.connect(gain).connect(a.destination);
      tone.start();
      tone.stop(a.currentTime + 0.13);
    } catch {
      /* Gameplay does not require audio support. */
    }
  }
  const step = game.turn;
  const target = step === 0 ? 39 : 13;
  const done = guide && step >= 2;
  const look =
    pick && hover >= 0 ? preview(game.board, pick, hover) : undefined;
  const reset = () => {
    select(undefined);
    spin(0);
    aim(-1);
    say("");
  };
  function begin(training = false, stamp = "") {
    date(stamp);
    if (stamp) record(read(stamp).best);
    if (guide && !training) store({ ...prefs, taught: true });
    teach(training);
    set(training ? lesson() : stamp ? daily(stamp) : fresh());
    pause(false);
    reset();
  }
  function choose(p: Piece) {
    if ((guide && p.id !== step) || paused || game.over) return;
    if (p.id !== pick?.id) {
      select(p);
      spin(0);
    }
    say("");
    aim(-1);
  }
  function place(at: number) {
    if (paused || done || game.over) return;
    if (!pick) {
      say("Select a shirt from the tray first.");
      return;
    }
    aim(at);
    if (guide && at !== target) {
      say("Use the marked square for this drill.");
      return;
    }
    const { reason } = preview(game.board, pick, at);
    if (reason) {
      say(reason);
      return;
    }
    const next = play(game, pick.id, at, turns);
    if (next === game) return;
    reset();
    set(next);
    if (next.last.length) sound();
    if (!guide && next.score > best) {
      if (day) {
        record(next.score);
        warn(!write({ ...prefs, best: next.score }, day));
      } else store({ ...prefs, best: next.score });
    }
  }
  const points = game.last.reduce((s, h) => s + h.points, 0) * game.last.length;
  const hint = guide
    ? done
      ? "Three patterns at once! Shared shirts clear once. Ready?"
      : !pick
        ? step
          ? "Triangle cleared! Select ST for a combo."
          : "Choose CM below to start a triangle."
        : step
          ? "Place ST on the star to finish three shapes."
          : "Tap the star. The three connected shirts will clear."
    : pick
      ? "Place the top-left shirt. Red crosses block play."
      : "Choose a piece. Complete shapes to clear their shirts.";
  const dragCell = (x: number, y: number) =>
    Number(
      document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-square]")
        ?.dataset.square ?? -1,
    );
  return (
    <section className="xi">
      <div className="xi-head">
        <h1>{title}</h1>
        <div>
          <small>
            {guide ? "Training" : day ? "Daily" : "Endless"} · Best {best}
          </small>
          <strong>{game.score}</strong>
        </div>
        <button
          aria-label="Sound"
          aria-pressed={prefs.sound}
          onClick={() => store({ ...prefs, sound: !prefs.sound })}
        >
          {prefs.sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button
          aria-label="Pause"
          disabled={game.over}
          onClick={() => pause(true)}
        >
          <Pause />
        </button>
      </div>
      <div className="xi-layout">
        <div className="xi-field">
          <div
            className="xi-pitch"
            aria-label="Attack upwards"
            onPointerLeave={() => aim(-1)}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 60 80"
              fill="none"
              stroke="currentColor"
              strokeWidth=".35"
            >
              <path d="M0 40H60 M13 0V12H47V0 M13 80V68H47V80 M22 0V5H38V0 M22 80V75H38V80 M28 4L30 2L32 4" />
              <circle cx="30" cy="40" r="9" />
            </svg>
            {game.board.map((c, i) => {
              const star = guide && !done && target === i;
              const ghost = look?.positions.includes(i);
              const hit = game.last.some((h) => h.cells.includes(i));
              const role = c === "block" ? "Defender" : c?.role || "Empty";
              return (
                <button
                  key={i}
                  data-square={i}
                  disabled={paused || game.over || done}
                  aria-label={
                    "Row " +
                    (1 + Math.floor(i / 6)) +
                    " column " +
                    (i % 6) +
                    " " +
                    role +
                    (star ? " target" : "")
                  }
                  className={
                    (star ? "star " : "") +
                    (ghost ? (look?.reason ? "bad" : "good") : "")
                  }
                  onFocus={() => aim(i)}
                  onPointerEnter={() => aim(i)}
                  onClick={() => place(i)}
                >
                  {c ? (
                    <b className={c === "block" ? "def" : ""}>
                      {c === "block" ? "×" : c.role}
                    </b>
                  ) : star ? (
                    "★"
                  ) : ghost ? (
                    pick?.parts[look!.positions.indexOf(i)][2]
                  ) : null}
                  {hit && <i key={game.turn} />}
                </button>
              );
            })}
          </div>
          {(paused || game.over) && (
            <div className="xi-cover">
              <h2>{paused ? "Paused" : "Full time"}</h2>
              {paused ? (
                <button onClick={() => pause(false)}>Resume</button>
              ) : (
                <>
                  <p>No remaining piece fits in any rotation.</p>
                  <strong>{game.score} pts</strong>
                  <p>
                    Best {best} · {game.count} patterns · Peak ×{game.peak}
                  </p>
                </>
              )}
              <button onClick={() => begin(false, day)}>Restart</button>
            </div>
          )}
        </div>
        <div className="xi-side">
          <div role="status" className="xi-call">
            {points > 0 && (
              <div key={game.turn}>
                <strong>
                  +{points} {game.last.length > 1 && "· ×" + game.last.length}
                </strong>
                <p>
                  {game.last.map((h) => h.name + " +" + h.points).join(" / ")}
                </p>
              </div>
            )}
            <p>{notice || look?.reason || hint}</p>
          </div>
          {!guide && (
            <small>
              Defenders {game.board.filter((c) => c === "block").length}/13 · +1
              per 1,000 pts
            </small>
          )}
          <div className="xi-tray">
            {game.tray.map((p) => {
              const active = p.id === pick?.id;
              const tile = active ? pick : p;
              const blocked = !fits(game.board, p);
              return (
                <button
                  data-piece={p.id}
                  key={p.id}
                  disabled={
                    paused || game.over || done || (guide && p.id !== step)
                  }
                  aria-pressed={active}
                  aria-label={
                    blocked
                      ? "Cannot fit. Discard for up to 50 points"
                      : "Select " + tile.parts.map((t) => t[2]).join(" ")
                  }
                  onPointerDown={(e) => {
                    if (blocked) return;
                    dragging.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    choose(p);
                  }}
                  onPointerMove={(e) => {
                    if (dragging.current) aim(dragCell(e.clientX, e.clientY));
                  }}
                  onPointerCancel={() => {
                    dragging.current = false;
                    aim(-1);
                  }}
                  onPointerUp={(e) => {
                    if (!dragging.current) return;
                    dragging.current = false;
                    const i = dragCell(e.clientX, e.clientY);
                    if (i >= 0) place(i);
                  }}
                  onClick={() => {
                    if (blocked) {
                      set(discard(game, p.id));
                      reset();
                      say("Discarded. No refill until the tray is empty.");
                    } else choose(p);
                  }}
                >
                  {blocked ? (
                    "No fit · Skip −50"
                  ) : (
                    <span
                      style={{
                        gridTemplateColumns:
                          "repeat(" +
                          (1 + Math.max(...tile.parts.map((t) => t[0]))) +
                          ",1fr)",
                      }}
                    >
                      {tile.parts.map(([x, y, r], j) => (
                        <b
                          key={j}
                          style={{ gridColumn: x + 1, gridRow: y + 1 }}
                        >
                          {r}
                        </b>
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="xi-actions">
            <button
              disabled={!pick || paused || pick.parts.length === 1}
              onClick={() => {
                if (pick) {
                  select(rotate(pick));
                  spin((turns + 1) % 4);
                  say("");
                }
              }}
            >
              <RotateCw size={18} /> Rotate
            </button>
            {guide ? (
              <button onClick={() => begin()}>
                {done ? "Play Endless" : "Skip lesson"}
              </button>
            ) : (
              <button disabled={paused} onClick={() => begin(true)}>
                Replay lesson
              </button>
            )}
          </div>
          {warning && (
            <p role="alert">
              Storage unavailable. Records last for this visit.
            </p>
          )}
          {!guide && (
            <>
              <button
                disabled={paused}
                onClick={() =>
                  begin(false, day ? "" : new Date().toISOString().slice(0, 10))
                }
              >
                {day ? "Play Endless" : "Daily Pattern"} ↗
              </button>
              <p>
                {day && day + " UTC · Local, unverified · Unlimited retries. "}
                Switching modes starts a new round.
              </p>
            </>
          )}
          <details>
            <summary>Shapes & scoring</summary>
            {rules.map(([name, value, why]) => (
              <p key={name}>
                <b>
                  {name} +{value}
                </b>{" "}
                · {why}
              </p>
            ))}
            <p>
              Distinct shapes multiply their combined points by the number of
              shapes. Identical shirts score only the highest award. All
              participating shirts clear. Defenders stay.
            </p>
            <p>
              A new defender takes an unused space every 1,000 points, up to 13.
              Use all three pieces to refill. A piece that cannot fit can wait
              or be discarded for up to 50 points while another fits. No fits
              ends the round.
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}
