// Measures finished pages from their drawn outlines only, so a mistake in motion.js can't hide.
import fs from "node:fs";
import { parseRecipe } from "../src/core/recipe.js";
import { animate, apply } from "../src/core/motion.js";
export const NAMES = ["cat", "candle", "sheep", "worm", "moon", "egg"];
export const read = (n) => JSON.parse(fs.readFileSync(new URL(`../examples/${n}.json`, import.meta.url), "utf8"));
export const film = (r) => animate(parseRecipe(r));
// The outlines of a part where it is on the page: closed shapes, and lines with a thickness.
export function outline(p) {
  const at = p.frame, grow = Math.sqrt(Math.abs(at[0] * at[3] - at[1] * at[2])), out = p.part.art.flatMap((t) => [...t.polys.map((l) => ({ l: l.map((q) => apply(at, q)), r: 0, shut: true })), ...t.lines.map((l) => ({ l: l.points.map((q) => apply(at, q)), r: (l.thick / 2) * grow, shut: false }))]);
  if (p.limb) out.push({ l: p.curve, r: p.thick / 2, shut: false }); return out;
}
const toLine = (p, a, b) => { const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(p[0] - a[0] - t * ex, p[1] - a[1] - t * ey); };
const within = (p, l) => { let is = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > p[1] !== l[j][1] > p[1] && p[0] < ((l[j][0] - l[i][0]) * (p[1] - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) is = !is; return is; };
const far = (u, v) => { let d = Infinity; for (const p of u.l) { if (v.shut && within(p, v.l)) return 0; for (let i = v.shut ? 0 : 1; i < v.l.length; i++) d = Math.min(d, toLine(p, v.l[(i || v.l.length) - 1], v.l[i])); } return Math.max(0, d - u.r - v.r); };
export const gap = (a, b) => Math.min(...a.flatMap((u) => b.map((v) => Math.min(far(u, v), far(v, u)))));
export const box = (a) => { const l = [...a.parts.values()].filter((p) => p.show).flatMap((p) => outline(p).flatMap((o) => o.l)); return [Math.min(...l.map((p) => p[0])), Math.min(...l.map((p) => p[1])), Math.max(...l.map((p) => p[0])), Math.max(...l.map((p) => p[1]))]; };
