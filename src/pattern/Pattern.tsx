import { useRecords } from "./useRecords";
import { useSession } from "../session";
import { Rankings } from "./Rankings";
import { limit, version } from "./arena";
import {
  levels,
  levelHint,
  loadProgress,
  saveProgress,
  unlocked,
  advance,
  replay,
  type Level,
  type Progress,
} from "./levels";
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
  endless,
  current,
  legal,
  partners,
  hint,
  explain,
  pieces,
  type Game,
} from "./engine";
import { read, write } from "./storage";

const newRun = () => endless(crypto.getRandomValues(new Uint32Array(1))[0]);
const labels = ["", "Single", "Pair →", "Trio ↓"];
export function Pattern() {
  const { user, ready } = useSession();
  const scope = "fr.pattern.journey.v1." + (user?.id || "guest");
  return ready || user ? (
    <Desk key={scope} scope={scope} owner={user?.id} />
  ) : (
    <p>Opening pitch…</p>
  );
}
function Desk({ scope, owner }: { scope: string; owner?: string }) {
  const [progress, save] = useState(() => loadProgress(scope));
  const [level, choose] = useState<Level>();
  const [arena, compete] = useState(false);
  const [moves, log] = useState<number[]>([]);
  const [personal, beat] = useState(false);
  const snapshot = useRef({
    selected: false,
    marked: -1,
    notice: "",
    personal: false,
  });
  function persist(p: Progress) {
    save(p);
    if (!saveProgress(scope, p)) warn(true);
  }

  const [prefs, setPrefs] = useState(() => read("", owner));
  const [day, date] = useState("");
  const [best, record] = useState(prefs.best);
  const [game, set] = useState(newRun);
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
  const support = partners(game, target >= 0 ? target : selected ? hover : -1);
  const shape = current(game),
    pair = shape === 2,
    trio = shape === 3;
  const places = legal(game).length;
  const [openingBest, baseline] = useState(prefs.best);
  const score = game.count * 100;
  const syncDay = day || new Date().toISOString().slice(0, 10);
  const sync = useRecords(
    owner,
    scope,
    syncDay,
    JSON.stringify([progress.records, best, arena]),
    save,
  );
  useEffect(() => {
    if (!owner || sync.status !== "Records synced") return;
    const local = read("", owner);
    setPrefs((existing) => ({
      ...existing,
      best: Math.max(local.best, existing.best),
    }));
    const restored = level
      ? progress.records[level.id] || 0
      : read(arena ? version : day, owner).best;
    record((prev) => Math.max(prev, restored));
    baseline((prev) => Math.max(prev, restored > best ? restored : prev));
  }, [sync.status, owner, progress.records, level, day, arena, best]);

  const won = !!level && game.count >= level.target;
  const ended =
    game.over ||
    won ||
    game.turn >= (arena ? limit : (level?.budget ?? Infinity));
  const last = game.last.length;
  const highlight = target >= 0 ? preview(game, target).cells : [];
  const ghost = selected && hover >= 0 ? preview(game, hover) : null;
  function store(next: typeof prefs) {
    setPrefs(next);
    warn(!write(next, "", owner));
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
  function restart(
    stamp = "",
    lesson = false,
    l?: Level,
    ranked = false,
    history: number[] = [],
  ) {
    if (l && !unlocked(progress, l.number)) return;
    choose(l);
    compete(ranked);
    log(history);
    beat(false);
    if (l) persist(advance(progress, l, history));
    reset();
    set(
      l
        ? replay(l, progress.seed, history)!
        : ranked || stamp
          ? start(stamp)
          : newRun(),
    );
    date(stamp);
    remember(
      l && history.length
        ? replay(l, progress.seed, history.slice(0, -1))
        : undefined,
    );
    snapshot.current = {
      selected: false,
      marked: -1,
      notice: "",
      personal: false,
    };
    teach(lesson);
    const prior = l
      ? progress.records[l.id] || 0
      : ranked
        ? read(version, owner).best
        : stamp
          ? read(stamp, owner).best
          : prefs.best;
    record(prior);
    baseline(prior);
    if (!lesson && !prefs.taught) store({ ...prefs, taught: true });
  }
  function again() {
    restart(day, training, level, arena);
  }
  function undo() {
    if (!previous || arena) return;
    const before = moves.slice(0, -1);
    set(previous);
    remember(undefined);
    reset();
    log(before);
    if (level) persist(advance(progress, level, before));
    const snap = snapshot.current;
    select(snap.selected);
    mark(snap.marked);
    say(snap.notice);
    beat(snap.personal);
  }
  function place(i: number) {
    if (ended) return;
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
    snapshot.current = { selected, marked, notice, personal };
    remember(training || arena ? undefined : game);
    const history = level || arena ? [...moves, i] : [];
    log(history);
    if (level) persist(advance(progress, level, history));
    set(next);
    if (next.last.length) sound();
    const finished = training && next.turn === 3;
    if (finished) teach(false);
    if (
      (level && next.count < level.target) ||
      (arena && !next.over && next.turn < limit)
    )
      return;
    const high = Math.max(best, next.count * 100);
    if (high > best) {
      record(high);
      beat(true);
    }
    if (level) return;
    if (arena) {
      if (high > best) warn(!write({ ...prefs, best: high }, version, owner));
      return;
    }
    if (day && high > best) warn(!write({ ...prefs, best: high }, day, owner));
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
        ? trio
          ? "Tap the top square of three empty spaces."
          : pair
            ? "Tap the left square of an empty pair."
            : "Tap a dotted square."
        : trio
          ? "Select the trio. Leave three spaces in a column."
          : pair
            ? "Tap the pair. It needs two empty squares side by side."
            : "Tap a player.");
  return (
    <section className={"xi" + (level ? " xi-level" : "")}>
      <div className="xi-head">
        <h1>
          {title}
          {level ? (
            <small> · {level.number}</small>
          ) : arena ? (
            <small> Arena</small>
          ) : (
            day && <small> Daily</small>
          )}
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
        {level
          ? level.theme +
            " · " +
            game.count +
            "/" +
            level.target +
            " triangles · " +
            (level.budget - game.turn) +
            " moves left"
          : arena
            ? "Arena · " +
              (limit - game.turn) +
              " moves left · No hints or undo"
            : training
              ? "Make a triangle with 3 players. Complete it to score and clear the pitch."
              : game.rhythm
                ? "Only the shirt you tap can finish a triangle. One clear per move."
                : "Keep scoring until no piece fits. Beat your best score."}
      </p>
      <div className="xi-pitch">
        {game.board.map((c, i) => {
          const ok = !preview(game, i).reason && (!training || target === i);
          const star = highlight.includes(i);
          const cleared = !selected && game.last.some((m) => m.includes(i));
          const shadow =
            ghost?.cells.includes(i) &&
            (trio || Math.floor(i / width) === Math.floor(hover / width));
          return (
            <button
              key={i}
              data-square={i}
              disabled={ended}
              aria-label={
                "Row " +
                (1 + Math.floor(i / width)) +
                " column " +
                (1 + (i % width)) +
                " " +
                (c || "empty") +
                (support.includes(i) ? " part of suggested triangle" : "") +
                (star ? " target" : "") +
                (selected && ok ? " legal" : "")
              }
              className={[
                support.includes(i) ? "partner" : "",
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
              {shadow && !ghost?.reason && hover === i && game.rhythm && (
                <small className="xi-lead">1</small>
              )}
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
        {last > 0 && !selected ? (
          <>
            <strong>
              {last === 1
                ? "Triangle complete! +100"
                : "+" + last * 100 + " · " + last + " triangles"}
            </strong>{" "}
            {last === 1
              ? "The three players clear."
              : new Set(game.last.flat()).size +
                " players cleared. Shared players count once."}
          </>
        ) : null}
        {personal && (
          <small>New personal best · +{best - openingBest} this run</small>
        )}
        {!ended && <p>{message}</p>}
      </div>
      {ended ? (
        <div className="xi-end">
          <h2>
            {won
              ? "Level complete"
              : game.over
                ? "No more moves"
                : arena
                  ? "Arena complete"
                  : "Out of moves"}
          </h2>
          <p>
            {game.over
              ? trio
                ? "No column has three consecutive empty spaces."
                : pair
                  ? "No two empty squares sit side by side."
                  : "No open square remains."
              : won
                ? "Target reached!"
                : arena
                  ? "All 24 moves played."
                  : "Try a different opening."}
          </p>
          <p>
            {score} points · Best {best} · {game.count} triangles
          </p>
          {arena && (
            <button onClick={() => open("Rankings")}>Rankings & submit</button>
          )}
          {level && won && levels[level.number] && (
            <button onClick={() => open("Levels")}>Next level</button>
          )}
          {previous && !won && <button onClick={undo}>Undo</button>}
          <button onClick={again}>Play Again</button>
        </div>
      ) : (
        <>
          <div className="xi-queue" aria-label="Piece order">
            {pieces(game)
              .slice(
                0,
                (level?.budget ?? (arena ? limit : Infinity)) - game.turn,
              )
              .map((n, i) => (
                <span key={i}>
                  {["Now", "Next", "Then"][i]} <b>{labels[n]}</b>
                </span>
              ))}
          </div>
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
            {trio ? "Select trio ↓" : pair ? "Select pair" : "Tap a player"}
            {!trio && <Shirt />}
            {pair && <Shirt />}
            {trio && (
              <span className="xi-column" aria-hidden="true">
                <Shirt />
                <Shirt />
                <Shirt />
              </span>
            )}
            {!training && (
              <small className="xi-options">
                {places} {places === 1 ? "fit" : "fits"}
              </small>
            )}
          </button>
          {!arena && (
            <div className="xi-tools">
              <button
                onClick={() => {
                  select(true);
                  const i = training
                    ? guide[game.turn]
                    : level
                      ? levelHint(game, level)
                      : hint(game);
                  if (i < 0) {
                    say("Target out of reach. Undo or restart this level.");
                    mark(-1);
                    return;
                  }
                  mark(i);
                  say(
                    training
                      ? "Tap the star to build your first triangle."
                      : explain(game, i),
                  );
                  aim(-1);
                }}
              >
                <Lightbulb size={17} />
                Show me a move
              </button>
              {training ? (
                <button onClick={() => restart("")}>Skip lesson</button>
              ) : (
                <button disabled={!previous} onClick={undo}>
                  <Undo2 size={17} />
                  Undo
                </button>
              )}
            </div>
          )}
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
      {!training && (
        <div className="xi-tools">
          <button onClick={() => open("Levels")}>Levels</button>
          <button onClick={() => open("Rankings")}>Rankings</button>
        </div>
      )}
      <p className="xi-sub" role="status">
        {sync.status}
      </p>
      {sync.status.startsWith("Sync failed") && (
        <button onClick={sync.retry}>Retry sync</button>
      )}
      {warning && (
        <p role="alert">Storage unavailable. Records last for this visit.</p>
      )}
      {day && <p>{day} UTC · Local, unverified · Unlimited retries</p>}
      <dialog ref={dialog} onCancel={() => open("")}>
        <h2>{panel}</h2>
        {panel === "Rankings" && (
          <Rankings
            best={arena ? best : read(version, owner).best}
            run={arena && ended ? moves : undefined}
            start={() => restart("", false, undefined, true)}
          />
        )}
        {panel === "Levels" && (
          <>
            <p>
              Pick a target. Your active level is saved on this device. Starting
              another level replaces that attempt.
            </p>
            {progress.active && (
              <button
                onClick={() =>
                  restart(
                    "",
                    false,
                    levels.find((l) => l.id === progress.active!.id),
                    false,
                    progress.active!.moves,
                  )
                }
              >
                Resume level{" "}
                {levels.find((l) => l.id === progress.active!.id)?.number}
              </button>
            )}
            <div className="xi-map">
              {levels.map((l) => (
                <button
                  key={l.id}
                  disabled={!unlocked(progress, l.number)}
                  onClick={() =>
                    restart(
                      "",
                      false,
                      l,
                      false,
                      progress.active?.id === l.id ? progress.active.moves : [],
                    )
                  }
                >
                  <span>
                    {l.number} · {l.theme}
                    <br />
                    {l.target} {l.target === 1 ? "triangle" : "triangles"} in{" "}
                    {l.budget} {l.budget === 1 ? "move" : "moves"}
                  </span>
                  <b>
                    {progress.records[l.id]
                      ? "✓ " + progress.records[l.id]
                      : unlocked(progress, l.number)
                        ? "Play"
                        : "Locked"}
                  </b>
                </button>
              ))}
            </div>
          </>
        )}

        {panel === "How to play" && (
          <>
            <p>
              Tap a shirt, then a dotted square. Put two shirts one space apart
              and the third directly above or below the gap for 100 points.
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
              {game.rhythm
                ? "Tap the lead square. Only its shirt can score. Clear one triangle for 100 points, checking from top to bottom, then left to right. Supporting shirts stay unless part of that clear. There are no chain reactions."
                : "Only the shirts in triangles clear. Each triangle scores once, even if they share a shirt."}
            </p>
            <p>
              {game.rhythm
                ? "Endless alternates open play with tighter stretches and occasional recovery. Your score never changes the draw. Pair → fills two across. Trio ↓ fills three down."
                : "Every fourth move is a horizontal pair."}{" "}
              Check Next and Then. Tap the left or top square. No fit ends the
              round. An × blocks a square.
            </p>
          </>
        )}
        {game.rhythm &&
          panel === "How to play" &&
          read("classic", owner).best > 0 && (
            <p>Previous rules · Best {read("classic", owner).best}</p>
          )}
        <button onClick={() => open("")}>Resume</button>
        {(panel === "Paused" || panel === "How to play") && (
          <>
            <button onClick={again}>Restart</button>
            {(arena || level) && (
              <button onClick={() => restart()}>Start Endless</button>
            )}
            <button onClick={() => restart("", true)}>Replay lesson</button>
            <button
              onClick={() =>
                restart(day ? "" : new Date().toISOString().slice(0, 10))
              }
            >
              {day ? "Start Endless" : "Start Daily Pattern"}
            </button>
          </>
        )}
      </dialog>
    </section>
  );
}
