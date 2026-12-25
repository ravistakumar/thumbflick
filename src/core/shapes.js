// Every drawing is made of simple shapes. Here each one becomes a list of points, in millimetres, with y going up.
import { letters } from "./font.js";
export const SHAPES = ["oval", "box", "triangle", "star", "heart", "drop", "moon", "half", "polygon", "blob", "line", "text", "eye", "mouth"];
const TAU = Math.PI * 2, around = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
// Shapes that fit in a box from -1 to 1. They are stretched to the size of the shape.
const UNIT = {
  oval: () => around(36, (t) => [Math.cos(t), Math.sin(t)]),
  triangle: () => [[0, 1], [-1, -1], [1, -1]],
  star: () => around(10, (t, i) => { const r = i % 2 ? 0.45 : 1; return [(r * Math.sin(t)) / 0.951, (r * Math.cos(t) - 0.0955) / 0.9045]; }),
  heart: () => around(40, (t) => [Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 14.5]),
  drop: () => around(32, (t) => [Math.sin(t) * Math.sin(t / 2) * 1.299, Math.cos(t)]),
  moon: () => [...Array.from({ length: 21 }, (_, i) => { const t = Math.PI / 2 + (i / 20) * Math.PI; return [Math.cos(t) * 2 + 1, Math.sin(t)]; }), ...Array.from({ length: 19 }, (_, i) => { const t = -Math.PI / 2 - ((i + 1) / 20) * Math.PI; return [Math.cos(t) * 1.1 + 1, Math.sin(t)]; })],
  half: () => Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * Math.PI; return [Math.cos(t), Math.sin(t) * 2 - 1]; }),
};
function box(w, h) { const r = Math.min(w, h) * 0.12; return [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({ length: 4 }, (_, i) => { const t = (q + i / 3) * (Math.PI / 2); return [sx * (w / 2 - r) + r * Math.cos(t), sy * (h / 2 - r) + r * Math.sin(t)]; })); }
// A smooth line through all points.
export function smooth(p, closed) {
  const n = p.length, at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]), out = [], steps = 6;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < steps; k++) { const t = k / steps; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } }
  if (!closed) out.push(p.at(-1)); return out;
}
// What a shape looks like: outlines to fill ("polys") and lines to draw ("lines", each with a "thick").
export function trace(p) {
  const [w, h] = p.size, a = (-p.turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), place = (l) => l.map(([x, y]) => [p.at[0] + x * c - y * s, p.at[1] + x * s + y * c]);
  if (p.shape === "polygon") return { polys: [place(p.points)], lines: [] };
  if (p.shape === "blob") return { polys: [place(smooth(p.points, true))], lines: [] };
  if (p.shape === "line") return { polys: [], lines: [{ points: place(p.points.length > 2 ? smooth(p.points, false) : p.points), thick: p.thick }] };
  if (p.shape === "text") { const l = letters(p.text, w, h); return { polys: [], lines: l.strokes.map(([x0, y0, x1, y1]) => ({ points: place([[x0, y0], [x1, y1]]), thick: l.thick })) }; }
  if (p.shape === "box") return { polys: [place(box(w, h))], lines: [] };
  return { polys: [place((UNIT[p.shape] ?? UNIT.oval)().map(([x, y]) => [(x * w) / 2, (y * h) / 2]))], lines: [] };
}
export const oval = (x, y, w, h, n = 24) => around(n, (t) => [x + (Math.cos(t) * w) / 2, y + (Math.sin(t) * h) / 2]);
export function inside(poly, x, y) { let is = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[j], [bx, by] = poly[i]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is; } return is; }
// How far a point is from an outline: negative inside.
export function away(poly, x, y, open = false) {
  let d = Infinity;
  for (let i = open ? 1 : 0, j = open ? 0 : poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
    d = Math.min(d, (x - ax - t * ex) ** 2 + (y - ay - t * ey) ** 2);
  }
  return !open && inside(poly, x, y) ? -Math.sqrt(d) : Math.sqrt(d);
}
export const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] * p[i][1] - p[i][0] * p[j][1]) / 2; return a; };
export function bounds(points) { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of points) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } return b; }
// The part of a shape on one side of a straight edge: test(p) is 0 or more there.
export function clip(poly, test) {
  const out = []; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], b = poly[i], u = test(a), v = test(b); if (u >= 0 !== v >= 0) { const t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } if (v >= 0) out.push(b); } return out;
}
// The part of a shape inside a round one (listed anticlockwise, bulging outwards everywhere).
export function within(poly, round) { let out = poly; for (let i = 0; i < round.length && out.length; i++) { const a = round[i], b = round[(i + 1) % round.length]; out = clip(out, (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])); } return out; }
