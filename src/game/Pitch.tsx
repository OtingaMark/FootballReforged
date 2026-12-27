import { useState, type CSSProperties } from "react";
import { phase } from "./engine.ts";
import {
  distance,
  pressureRadius,
  line,
  range,
  type Action,
  type Point,
  type State,
} from "./engine";

const position = (p: Point): CSSProperties => ({
  left: (p.x / 68) * 100 + "%",
  top: (p.y / 88) * 100 + "%",
});

export function Pitch({
  s,
  move,
  selected,
  select,
  act,
  disabled,
  lanes,
  guide,
  lesson = false,
}: {
  s: State;
  move: boolean;
  selected: number;
  select: (i: number) => void;
  act: (a: Action) => void;
  disabled: boolean;
  lanes: boolean;
  guide?: Action;
  lesson?: boolean;
}) {
  const carrier = s.blue[s.ball],
    runner = s.blue[selected];
  const [focus, setFocus] = useState(-1);
  const goal = line(s.level);
  const check =
    s.offside ??
    (!move && s.status === "playing" && s.blue[focus] && focus !== s.ball
      ? phase(carrier, s.blue[focus], s.red)
      : undefined);
  return (
    <div
      className={"pitch " + s.status}
      onClick={(e) => {
        if (!move || disabled) return;
        const box = e.currentTarget.getBoundingClientRect();
        act({
          to: selected,
          point: {
            x: ((e.clientX - box.left) * 68) / box.width,
            y: ((e.clientY - box.top) * 88) / box.height,
          },
        });
      }}
    >
      <svg viewBox="0 0 68 88" aria-hidden="true">
        <defs>
          <pattern
            id="stripes"
            patternUnits="userSpaceOnUse"
            width="68"
            height="16"
          >
            <path fill="#ffffff08" d="M0 0h68v8H0z" />
          </pattern>
        </defs>
        <rect width="68" height="88" fill="url(#stripes)" />
        {!lesson && (
          <rect x="2" width="64" y="2" height={goal - 2} fill="#ffc74433" />
        )}
        {s.level === 5 && (
          <circle
            cx={carrier.x}
            cy={carrier.y}
            r={pressureRadius}
            stroke="#ffe295"
            strokeWidth=".3"
            strokeDasharray=".6 1"
            fill="none"
          />
        )}
        {(s.level === 3 || s.level === 5) &&
          [22, 46].map((x) => (
            <path
              key={x}
              d={"M" + x + " 2v84"}
              stroke="#fff9"
              strokeWidth=".25"
              strokeDasharray="2 2"
            />
          ))}
        <g fill="none" stroke="#dcffe977" strokeWidth=".27">
          <rect x="2" y="2" width="64" height="84" />
          <path d="M2 44H66" />
          <circle cx="34" cy="44" r="9" />
          {[0, 180].map((n) => (
            <g key={n} transform={"rotate(" + n + " 34 44)"}>
              <path d="M14 2v16h40V2M25 2v6h18V2M30 2V.3h8V2M27 18q7 7 14 0" />
              <circle cx="34" cy="13" r=".35" />
            </g>
          ))}
        </g>
        <path
          visibility={lesson ? "hidden" : "visible"}
          d={"M2 " + goal + "h64"}
          stroke="#ffda74"
          strokeWidth=".45"
          strokeDasharray="1.6 1"
        />
        <text
          x="34"
          y="5.8"
          fill="#ffe096"
          textAnchor="middle"
          fontSize="2"
          fontWeight="900"
          letterSpacing=".5"
        >
          {lesson ? "↑ ATTACK ↑" : "↑ TARGET ↑"}
        </text>
        {lanes &&
          s.red.map((d) => (
            <circle
              key={d.number}
              cx={d.x}
              cy={d.y}
              r="6"
              fill="#ff30351c"
              stroke="#ffbcb844"
              strokeWidth=".2"
            />
          ))}
        {move ? (
          <circle
            cx={runner.x}
            cy={runner.y}
            r={range(runner)}
            fill="#9ce1ff26"
            stroke="white"
            strokeDasharray="1 1"
            strokeWidth=".3"
          />
        ) : (
          !disabled &&
          s.blue.map(
            (p, i) =>
              (lanes || focus === i) && (
                <line
                  key={i}
                  x1={carrier.x}
                  y1={carrier.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={focus === i ? "#ffec95" : "#ffffff66"}
                  strokeWidth={focus === i ? 0.55 : 0.23}
                  strokeDasharray="1.1 .9"
                />
              ),
          )
        )}
        {guide && (
          <g stroke="#ffe077" fill="none" strokeWidth=".62">
            <line
              x1={guide.point ? s.blue[guide.to].x : carrier.x}
              y1={guide.point ? s.blue[guide.to].y : carrier.y}
              x2={guide.point?.x ?? s.blue[guide.to].x}
              y2={guide.point?.y ?? s.blue[guide.to].y}
              strokeDasharray="1.4 1"
            />
            <circle cx={s.blue[guide.to].x} cy={s.blue[guide.to].y} r="4.8" />
            {guide.point && (
              <circle
                cx={guide.point.x}
                cy={guide.point.y}
                r="2.8"
                fill="#ffe07755"
              />
            )}
          </g>
        )}
        {s.cut && (
          <line
            x1={carrier.x}
            y1={carrier.y}
            x2={s.cut.x}
            y2={s.cut.y}
            stroke="#ff9586"
            strokeWidth=".65"
            strokeDasharray="2 1"
          />
        )}
        {!s.cut && s.origin && (
          <line
            key={s.actions.length}
            className="trail"
            x1={s.origin.x}
            y1={s.origin.y}
            x2={carrier.x}
            y2={carrier.y}
            stroke={s.combo ? "#ffdc76" : "#bcecff"}
            strokeWidth=".52"
          />
        )}
        {check?.position && (
          <g stroke="#ffdf76" fill="none" strokeWidth=".6">
            <path d={"M0 " + check.opponent.y + "h68"} strokeDasharray="2 1" />
            <circle cx={check.receiver.x} cy={check.receiver.y} r="4.9" />
          </g>
        )}
      </svg>
      {s.red.map((p) => (
        <span
          key={p.number}
          className={
            "opponent " + (s.interceptor === p.number ? "culprit" : "")
          }
          style={position(p)}
        >
          {p.number}
        </span>
      ))}
      {s.blue.map((p, i) => (
        <button
          type="button"
          key={p.number}
          aria-label={p.role + " #" + p.number}
          aria-pressed={(move ? selected : s.ball) === i}
          data-guide={guide?.to === i ? "true" : undefined}
          aria-description={
            check?.position && check.receiver.number === p.number
              ? "Offside position at pass time"
              : undefined
          }
          title={
            check?.position && check.receiver.number === p.number
              ? "Offside position at pass time"
              : p.role
          }
          disabled={disabled}
          className={
            "shirt " +
            ((move ? selected : s.ball) === i ? "selected " : "") +
            (distance(p, carrier) === 0 ? "carrier" : "")
          }
          style={position(p)}
          onFocus={() => setFocus(i)}
          onBlur={() => setFocus(-1)}
          onPointerEnter={() => setFocus(i)}
          onPointerLeave={() => setFocus(-1)}
          onClick={(e) => {
            e.stopPropagation();
            if (move) select(i);
            else if (i !== s.ball) act({ to: i });
          }}
          onKeyDown={(e) => {
            if (!move || selected !== i) return;
            const dir: Record<string, number[]> = {
              ArrowLeft: [-7, 0],
              ArrowRight: [7, 0],
              ArrowUp: [0, -7],
              ArrowDown: [0, 7],
            };
            const step = dir[e.key];
            if (step) {
              e.preventDefault();
              act({ to: i, point: { x: p.x + step[0], y: p.y + step[1] } });
            }
          }}
        >
          <span>{p.number}</span>
        </button>
      ))}
      <span
        aria-hidden
        className="football"
        style={position(s.cut ?? carrier)}
      />
      {s.cut && (
        <span className="cut" style={position(s.cut)}>
          ×
        </span>
      )}
      {s.status === "won" && (
        <div className="celebrate">
          {lesson ? "Well played!" : "Press broken!"}
        </div>
      )}
    </div>
  );
}
