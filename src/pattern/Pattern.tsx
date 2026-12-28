import { useEffect, useRef, useState } from "react";
import { Pause, Volume2, VolumeX, Shirt, Undo2, Lightbulb } from "lucide-react";
import { title } from "./brand";
import {
  guide,
  diagrams,
  width,
  start,
  play,
  preview,
  size,
  hint,
  type Game,
} from "./engine";
import { read, write } from "./storage";

export function Pattern() {
  const [prefs, setPrefs] = useState(() => read());
  const [day, date] = useState("");
  const [best, record] = useState(prefs.best);
  const [game, set] = useState(() => start());
  const [previous, remember] = useState<Game>();
  const [training, teach] = useState(!prefs.taught);
  const [selected, select] = useState(false);
  const [marked, mark] = useState(-1);
  const [hover, aim] = useState(-1);
  const [notice, say] = useState("");
  const [warning, warn] = useState(false);
  const [panel, open] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const audio = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  const target = training ? guide[game.turn] : marked;
  const pair = size(game.turn) === 2;
  const score = game.count * 100;
  const last = game.last.length;
  const highlight = target >= 0 ? preview(game, target).cells : [];
  const ghost = selected && hover >= 0 ? preview(game, hover) : null;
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

  function reset() {
    select(false);
    mark(-1);
    aim(-1);
    say("");
    open("");
  }
  function restart(stamp = day, lesson = false) {
    reset();
    set(start(stamp));
    date(stamp);
    remember(undefined);
    teach(lesson);
    record(stamp ? read(stamp).best : prefs.best);
    if (!lesson && !prefs.taught) store({ ...prefs, taught: true });
  }
  function place(i: number) {
    if (!selected) {
      say("Tap the player below first.");
      return;
    }
    if (training && i !== target) {
      say("Tap the star to build your first triangle.");
      return;
    }
    const reason = preview(game, i).reason;
    if (reason) {
      say(reason);
      return;
    }
    const next = play(game, i);
    if (next === game) return;
    reset();
    remember(training ? undefined : game);
    set(next);
    if (next.last.length) sound();
    const finished = training && next.turn === 3;
    if (finished) teach(false);
    const high = Math.max(best, next.count * 100);
    if (high > best) record(high);
    if (day && high > best) warn(!write({ ...prefs, best: high }, day));
    if (!day && (finished || high > best))
      store({ ...prefs, best: high, taught: finished || prefs.taught });
  }
  const message =
    notice ||
    (training
      ? selected
        ? "Place players to make a triangle. Tap ★."
        : "Tap a player."
      : selected
        ? pair
          ? "Tap the left square of an empty pair."
          : "Tap a dotted square."
        : pair
          ? "Tap the pair. It needs two empty squares side by side."
          : "Tap a player.");
  return (
    <section className="xi">
      <div className="xi-head">
        <h1>
          {title}
          {day && <small> Daily</small>}
        </h1>
        <span>
          Score<strong>{score}</strong>
        </span>
        <span>
          Best<strong>{best}</strong>
        </span>
      </div>
      <h3>Make triangles. Clear players. Score points.</h3>
      <p className="xi-sub">
        {training
          ? "Make a triangle with 3 players. Complete it to score and clear the pitch."
          : "Keep scoring until no piece fits. Beat your best score."}
      </p>
      <div className="xi-pitch">
        {game.board.map((c, i) => {
          const ok = !preview(game, i).reason && (!training || target === i);
          const star = highlight.includes(i);
          const cleared = game.last.some((m) => m.includes(i));
          const shadow =
            ghost?.cells.includes(i) &&
            Math.floor(i / width) === Math.floor(hover / width);
          return (
            <button
              key={i}
              data-square={i}
              disabled={game.over}
              aria-label={
                "Row " +
                (1 + Math.floor(i / width)) +
                " column " +
                (1 + (i % width)) +
                " " +
                (c || "empty") +
                (star ? " target" : "") +
                (selected && ok ? " legal" : "")
              }
              className={[
                star ? "star" : "",
                selected && ok ? "legal" : "",
                shadow ? (ok || !ghost?.reason ? "good" : "bad") : "",
                cleared ? "cleared" : "",
              ].join(" ")}
              onPointerEnter={() => aim(i)}
              onPointerLeave={() => aim(-1)}
              onFocus={() => aim(i)}
              onBlur={() => aim(-1)}
              onClick={() => place(i)}
            >
              {c === "player" ? (
                <Shirt />
              ) : c === "block" ? (
                <b>×</b>
              ) : star ? (
                "★"
              ) : selected && ok ? (
                "·"
              ) : null}
              {cleared && (
                <i key={game.turn}>
                  <Shirt />
                </i>
              )}
            </button>
          );
        })}
        {last > 0 && !selected && (
          <svg className="xi-lines" viewBox="0 0 100 100" aria-hidden="true">
            {game.last.map((m) => (
              <polygon
                key={m.join()}
                points={m
                  .map((j) =>
                    [10 + 20 * (j % 5), 10 + 20 * Math.floor(j / 5)].join(","),
                  )
                  .join(" ")}
              />
            ))}
          </svg>
        )}
      </div>
      <div className="xi-status" role="status">
        {last > 0 && !selected && !game.over ? (
          <>
            <strong>
              {last === 1
                ? "Triangle complete! +100"
                : "+" + last * 100 + " · " + last + " triangles"}
            </strong>{" "}
            {last === 1
              ? "The three players clear."
              : "All connected players clear."}
          </>
        ) : null}
        {!game.over && <p>{message}</p>}
      </div>
      {game.over ? (
        <div className="xi-end">
          <h2>No more moves</h2>
          <p>None of your available pieces can fit on the pitch.</p>
          <p>
            Your score: {score} · Best score: {best}
          </p>
          <p>You completed {game.count} triangles</p>
          <button onClick={() => restart()}>Play Again</button>
        </div>
      ) : (
        <>
          <button
            className="xi-tray"
            aria-pressed={selected}
            onClick={() => {
              select(true);
              say("");
              aim(-1);
            }}
          >
            {!selected && "↓ "}
            {pair ? "Select pair" : "Tap a player"}
            <Shirt />
            {pair && <Shirt />}
          </button>
          <div className="xi-tools">
            <button
              onClick={() => {
                select(true);
                mark(hint(game));
                say("");
                aim(-1);
              }}
            >
              <Lightbulb size={17} />
              Show me a move
            </button>
            {training ? (
              <button onClick={() => restart("")}>Skip lesson</button>
            ) : (
              <button
                disabled={!previous}
                onClick={() => {
                  if (previous) {
                    set(previous);
                    remember(undefined);
                    reset();
                  }
                }}
              >
                <Undo2 size={17} />
                Undo
              </button>
            )}
          </div>
        </>
      )}
      <div className="xi-tools">
        <button onClick={() => open("How to play")}>How to play</button>
        <button onClick={() => open("Paused")}>
          <Pause size={16} />
          Pause
        </button>
        <button
          aria-label="Sound"
          aria-pressed={prefs.sound}
          onClick={() => store({ ...prefs, sound: !prefs.sound })}
        >
          {prefs.sound ? <Volume2 /> : <VolumeX />}
        </button>
      </div>
      {warning && (
        <p role="alert">Storage unavailable. Records last for this visit.</p>
      )}
      {day && <p>{day} UTC · Local, unverified · Unlimited retries</p>}
      <dialog ref={dialog} onCancel={() => open("")}>
        <h2>{panel}</h2>
        {panel === "How to play" && (
          <>
            <p>
              Tap a shirt, then a dotted square. Make either shape for 100
              points.
            </p>
            <div className="xi-examples">
              {diagrams.map((m) => (
                <div key={m.join()}>
                  {Array.from({ length: 6 }, (_, i) => (
                    <span key={i}>{m.includes(i) && <Shirt />}</span>
                  ))}
                </div>
              ))}
            </div>
            <p>
              Only the shirts in triangles clear. Each triangle scores once,
              even if they share a shirt.
            </p>
            <p>
              Every fourth move is a pair. Tap its left square. No room for the
              next piece ends the round. A red × blocks a square.
            </p>
          </>
        )}
        <button onClick={() => open("")}>Resume</button>
        <button onClick={() => restart()}>Restart</button>
        <button onClick={() => restart("", true)}>Replay lesson</button>
        <button
          onClick={() =>
            restart(day ? "" : new Date().toISOString().slice(0, 10))
          }
        >
          {day ? "Start Endless" : "Start Daily Pattern"}
        </button>
      </dialog>
    </section>
  );
}
