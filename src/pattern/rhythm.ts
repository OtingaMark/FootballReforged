// A run's rhythm depends only on its seed and the previous phase.
// No score, personal record or player data enters the draw.
export const bands = {
  normal: ["1112112", "111212", "111211"],
  hard: ["22121", "21221", "21212", "22112"],
  intense: ["3312", "2331", "32133", "1332"],
  recovery: ["1121", "121", "112"],
};
type Band = keyof typeof bands;
export type Rhythm = { seed: number; band: Band; left: string; phase: number };
function mix(seed: number) {
  seed = (seed + 0x9e3779b9) >>> 0;
  let x = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return (x ^ (x >>> 15)) >>> 0;
}
function phase(seed: number, band: Band, n: number): Rhythm {
  const options = bands[band];
  return { seed, band, phase: n, left: options[seed % options.length] };
}
export const opening = (seed: number) => phase(mix(seed), "normal", 0);
export function advance(r: Rhythm): Rhythm {
  if (r.left.length > 1) return { ...r, left: r.left.slice(1) };
  const seed = mix(r.seed);
  const draw = seed % 10;
  const next =
    r.phase === 0
      ? "hard"
      : r.band === "intense"
        ? draw < 6
          ? "recovery"
          : draw < 9
            ? "normal"
            : "hard"
        : r.band === "hard"
          ? draw < 7
            ? "intense"
            : draw < 9
              ? "normal"
              : "recovery"
          : r.band === "normal"
            ? draw < 5
              ? "hard"
              : "intense"
            : draw < 6
              ? "hard"
              : "intense";
  return phase(mix(seed), next, r.phase + 1);
}
export function queue(r: Rhythm) {
  const second = advance(r);
  return [
    Number(r.left[0]),
    Number(second.left[0]),
    Number(advance(second).left[0]),
  ];
}
