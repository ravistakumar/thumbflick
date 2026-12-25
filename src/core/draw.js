// Turns one page of the cartoon into a list of things to paint, from back to front, in millimetres with y going up.
// { polys, fill, line, wide, a }: a filled shape with an outline. { path, color, wide, a }: a line with round ends.
import { apply } from "./motion.js";
import { trace, oval, within, clip } from "./shapes.js";
import { letters } from "./font.js";
import { WIDE, HIGH } from "./recipe.js";

export const STYLE = { ink: { wide: 0.62, boil: 0 }, flat: { wide: 0, boil: 0 }, pencil: { wide: 0.42, boil: 0.42 }, chalk: { wide: 0.5, boil: 0.36 } };
const rand = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const dense = (l, closed) => { const out = []; const step = Math.max(4, l.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0) / 60); for (let i = 0; i < l.length; i++) { out.push(l[i]); const b = l[i + 1] ?? (closed ? l[0] : null); if (!b) break; const n = Math.min(12, Math.floor(Math.hypot(b[0] - l[i][0], b[1] - l[i][1]) / step)); for (let k = 1; k <= n; k++) out.push([l[i][0] + ((b[0] - l[i][0]) * k) / (n + 1), l[i][1] + ((b[1] - l[i][1]) * k) / (n + 1)]); } return out; };
export const mixColor = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;

// The shapes of one part, sent through a frame. Their outline goes around all of them together.
function shapesOf(shapes, art, m, look, who, out, mood = null, gaze = [0, 0]) {
  const to = (l) => l.map((p) => apply(m, p)), k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), edge = look.wide;
  const solid = art.map((t) => t.polys.map(to));
  if (edge) { const together = solid.filter((_, i) => !["eye", "mouth"].includes(shapes[i].shape) && !shapes[i].edge).flat(); if (together.length) out.push({ who, under: true, polys: together, fill: look.ink, line: look.ink, wide: edge * 2 }); }
  const eyes = shapes.filter((s) => s.shape === "eye"), mid = eyes.reduce((s, e) => s + e.at[0], 0) / (eyes.length || 1);
  shapes.forEach((s, i) => {
    if (s.shape === "eye") return eye(s, m, k, look, who, out, mood, gaze, eyes.length > 1 ? Math.sign(mid - s.at[0]) || 1 : 1); if (s.shape === "mouth") return mouth(s, m, k, look, who, out, mood);
    if (solid[i].length) out.push({ who, kind: s.shape, polys: solid[i], fill: s.color, ...(s.edge && edge && { line: look.ink, wide: edge }) });
    for (const l of art[i].lines) out.push({ who, kind: s.shape, path: to(l.points), color: s.color, wide: Math.max(0.12, l.thick * k) });
  });
}
function eye(s, m, k, look, who, out, f, gaze, inner) {
  const [w, h] = [s.size[0] * f.big, s.size[1] * f.big], [x, y] = s.at, place = (l) => l.map((p) => apply(m, p)), d = m[0] * m[3] - m[1] * m[2] || 1, g = [(m[3] * gaze[0] - m[2] * gaze[1]) / d * k, (m[0] * gaze[1] - m[1] * gaze[0]) / d * k], thin = Math.max(0.35, look.wide || 0.4) / k;
  if (f.lid > 0.88 || f.lid + f.low > 0.97) { const up = f.low > f.lid ? 1 : f.lid > 0.88 ? -1 : 1, l = Array.from({ length: 7 }, (_, i) => { const t = i / 3 - 1; return [x + (t * w) / 2, y - h * 0.08 + up * (1 - t * t) * h * 0.22]; }); out.push({ who, kind: "eye", path: place(l), color: look.ink, wide: thin * 1.25 * k }); return; }
  const slant = Math.tan((f.tilt * Math.PI) / 180), top = y + h * (0.5 - f.lid), low = y - h * (0.5 - f.low), cut = (l) => clip(clip(l, (p) => (f.lid || f.tilt ? top - (p[0] - x) * slant * inner - p[1] + (f.lid ? 0 : h * 0.06) : 1)), (p) => (f.low ? p[1] - low + (1 - ((p[0] - x) / w) ** 2 * 4) * -h * 0.06 : 1));
  if (s.dot) { const b = cut(oval(x + g[0] * w * 0.22, y + g[1] * h * 0.18, w, h, 20)); if (b.length > 2) out.push({ who, kind: "eye", polys: [place(b)], fill: s.color === "#ffffff" ? look.ink : s.color }); return; }
  const white = oval(x, y, w, h), seen = cut(white); if (seen.length < 3) return; const p = s.pupil * f.pupil, pw = w * p, ph = Math.min(h, Math.max(w, h * 0.8)) * p, px = x + g[0] * (w - pw) * 0.42, py = y + g[1] * (h - ph) * 0.42 - (f.lid - f.low) * h * 0.2, dark = look.dark, ball = cut(within(oval(px, py, pw, ph, 20), white));
  out.push({ who, kind: "eye", polys: [place(seen)], fill: s.color, line: dark, wide: Math.max(0.3, look.wide * 0.8) }); if (ball.length > 2) out.push({ who, kind: "eye", polys: [place(ball)], fill: dark });
  const gx = px + pw * 0.17, gy = py + ph * 0.2, glint = cut(within(oval(gx, gy, pw * 0.3, ph * 0.3, 10), white)); if (pw * k > 0.9 && glint.length > 2) out.push({ who, kind: "eye", polys: [place(glint)], fill: "#ffffff" });
}
function mouth(s, m, k, look, who, out, f) {
  const w = s.size[0] * f.wide, h = s.size[1], [x, y] = s.at, place = (l) => l.map((p) => apply(m, p)), n = 13, line = (drop, bend) => Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * 2 - 1; return [x + (t * w) / 2, y + bend * h * 0.42 * (t * t - 0.4) + (f.side * t * h) / 3 - drop * Math.sqrt(Math.max(0, 1 - t * t))]; });
  if (f.open < 0.07) { out.push({ who, kind: "mouth", path: place(line(0, f.curve)), color: s.color, wide: Math.max(0.35, look.wide || 0.45) * Math.max(0.8, Math.min(1.6, k)) }); return; }
  const a = line(-h * 0.28 * f.open * (1 - Math.min(1, Math.abs(f.curve))), f.curve * 0.55), b = line(h * f.open * (0.5 + 0.35 * Math.max(0, f.curve)), f.curve), hole = [...b, ...a.slice().reverse()];
  out.push({ who, kind: "mouth", polys: [place(hole)], fill: s.color, line: s.color, wide: 0.35 });
  if (f.teeth > 0.5) { const t = [...b.map((p, i) => [p[0], p[1] + (a[i][1] - p[1]) * 0.14]), ...a.map((p, i) => [p[0], p[1] - (p[1] - b[i][1]) * 0.14]).reverse()]; out.push({ who, kind: "mouth", polys: [place(t)], fill: "#ffffff" }); for (let i = 3; i < n - 1; i += 3) out.push({ who, kind: "mouth", path: place([a[i], b[i]]), color: s.color, wide: 0.25 }); }
  else if (f.open > 0.3 && f.wide > 0.5) { const low = Math.min(...b.map((p) => p[1])), t = oval(x, low, w * 0.62, h * f.open * 0.8, 16).filter((p) => p[1] > low + 0.02 * h); const c = clip(t, (p) => p[1] - (y + f.curve * h * 0.42 * (((p[0] - x) / (w / 2)) ** 2 - 0.4) - h * f.open * (0.5 + 0.35 * Math.max(0, f.curve)) * Math.sqrt(Math.max(0, 1 - ((p[0] - x) / (w / 2)) ** 2)) - h * 0.02)); if (c.length > 2) out.push({ who, kind: "mouth", polys: [place(c)], fill: "#ff6b7d" }); }
}
// Small effects. They always play the same way in the same book.
function effect(e, look, out) {
  const { u, point: [x, y], size: z, seed } = e, who = "fx", ink = look.ink, pick = (c) => e.color ?? c, fade = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1, r = (i) => rand(seed * 31 + i), ring = (n) => Array.from({ length: n }, (_, i) => i), fly = 1 - (1 - u) ** 2;
  const blob = (polys, fill, a = 1) => out.push({ who, kind: e.kind, polys, fill, ...(look.wide && { line: ink, wide: look.wide * 0.8 }), ...(a < 1 && { a }) });
  if (e.kind === "dust") for (const i of ring(6)) { const s = i % 2 ? 1 : -1, d = (3 + r(i) * 6) * z * fly, q = (1.2 + r(i + 9) * 1.4) * z * (0.5 + fly * 0.8) * fade; if (q > 0.25) blob([oval(x + s * d, y + q * 0.7 + r(i + 5) * 2.4 * z * fly, q * 2, q * 1.7, 14)], pick(look.light)); }
  if (e.kind === "stars") for (const i of ring(7)) { const a = (i / 7) * 2 * Math.PI + r(i) * 0.5, d = (4 + 7 * fly) * z * (0.8 + r(i + 4) * 0.4), q = (1.1 + r(i + 8)) * z * fade, c = [x + Math.cos(a) * d, y + Math.sin(a) * d]; if (q > 0.25) blob([trace({ shape: "star", size: [q * 2.2, q * 2.2], at: c, turn: u * 160 + i * 40 }).polys[0]], pick("#ffd23c")); }
  if (e.kind === "drops") for (const i of ring(7)) { const a = Math.PI * (0.12 + 0.76 * (i / 6)), v = (9 + r(i) * 7) * z, c = [x + Math.cos(a) * v * u, y + Math.sin(a) * v * 1.4 * u - 13 * z * u * u], q = (0.8 + r(i + 3) * 0.7) * z, dir = Math.atan2(Math.cos(a) * v, Math.sin(a) * v * 1.4 - 26 * z * u) * (180 / Math.PI); blob([trace({ shape: "drop", size: [q * 1.5, q * 2.3], at: c, turn: dir + 180 * (Math.sin(a) * v * 1.4 - 26 * z * u > 0 ? 1 : 1) }).polys[0]], pick("#5cc3f2")); }
  if (e.kind === "hearts") for (const i of ring(4)) { const t = Math.min(1, Math.max(0, u * 1.5 - i * 0.14)); if (t > 0 && t < 1) { const q = (1.6 + r(i)) * z * Math.min(1, t * 4) * (t > 0.7 ? (1 - t) / 0.3 : 1); if (q > 0.2) blob([trace({ shape: "heart", size: [q * 2, q * 1.9], at: [x + (r(i + 2) - 0.5) * 12 * z + Math.sin(t * 6 + i) * 1.4, y + t * 14 * z], turn: Math.sin(t * 6 + i) * 14 }).polys[0]], pick("#f2415f")); } }
  if (e.kind === "bits") for (const i of ring(9)) { const a = Math.PI * (0.05 + 0.9 * r(i)), v = (8 + r(i + 11) * 10) * z, c = [x + Math.cos(a) * v * u * 1.2, y + Math.sin(a) * v * 1.5 * u - 15 * z * u * u], q = (0.9 + r(i + 21) * 1.2) * z; blob([trace({ shape: "triangle", size: [q * 1.6, q * 1.8], at: c, turn: u * 500 * (r(i + 3) - 0.5) + i * 70 }).polys[0]], pick("#ffffff")); }
  if (e.kind === "zzz") for (const i of ring(3)) { const t = u * 1.35 - i * 0.18; if (t > 0 && t < 1) { const q = (1.6 + i * 0.7) * z * Math.min(1, t * 3), c = [x + (3 + t * 7 + Math.sin(t * 5) * 1.2) * z, y + (4 + t * 12) * z]; for (const l of letters("Z", q * 2, q * 2.2).strokes) out.push({ who, kind: "zzz", path: [[l[0] + c[0], l[1] + c[1]], [l[2] + c[0], l[3] + c[1]]], color: pick(ink), wide: 0.5 * z * (0.7 + i * 0.15), ...(t > 0.75 && { a: (1 - t) * 4 }) }); } }
  if (e.kind === "smoke") for (const i of ring(5)) { const t = u * 1.5 - i * 0.12; if (t > 0 && t < 1) { const q = (1 + t * 2.2) * z * (t > 0.6 ? (1 - t) / 0.4 : 1); if (q > 0.2) blob([oval((e.trail?.[i][0] ?? x) + Math.sin(t * 4 + i * 2) * 2 * z, (e.trail?.[i][1] ?? y) + t * (e.trail ? 7 : 15) * z, q * 2, q * 1.9, 16)], pick(look.light)); } }
  const [gx, gy] = e.goal ?? [x + 24 * z, y];
  if (e.kind === "rain") for (const i of ring(12)) { const t = (u * 1.7 + r(i)) % 1, c = [x + (((i * 5) % 12) / 11 - 0.5) * 16 * z, y - t * (e.goal ? Math.max(4, y - gy) : 26 * z)], q = 0.8 * z * Math.min(1, u * 9, (1 - u) * 5); if (q > 0.2) blob([trace({ shape: "drop", size: [q * 1.4, q * 2.8], at: c, turn: 0 }).polys[0]], pick("#5cc3f2")); }
  if (e.kind === "wind") for (const i of ring(4)) { const t0 = Math.max(0, u * 1.5 - 0.45 - i * 0.07), t1 = Math.min(1, u * 1.5 - i * 0.07), d = Math.hypot(gx - x, gy - y) || 1, nx = -(gy - y) / d, ny = (gx - x) / d; if (t1 - t0 > 0.05) out.push({ who, kind: "wind", path: Array.from({ length: 9 }, (_, k) => { const t = t0 + ((t1 - t0) * k) / 8, off = (i - 1.5) * (1.1 + t * 1.3) * z + Math.sin(t * 7 + i) * 0.5 * z; return [x + (gx - x) * t + nx * off, y + (gy - y) * t + ny * off]; }), color: pick("#ffffff"), wide: 0.9 * z }); }
  if (e.kind === "fire") for (const i of ring(9)) { const t = u * 1.7 - i * 0.085; if (t > 0 && t < 1) { const q = (1.6 + t * 4.2) * z * (t > 0.75 ? (1 - t) * 4 : 1), side = (i % 3) - 1, dir = Math.atan2(gx - x, gy - y) * (180 / Math.PI); if (q > 0.3) blob([trace({ shape: "drop", size: [q * 1.5, q * 2], at: [x + (gx - x) * t, y + (gy - y) * t + side * t * 3.4 * z], turn: dir + 180 }).polys[0]], pick(["#ff5a1f", "#ff9a1f", "#ffd23c"][i % 3])); } }
  if (e.kind === "lines") for (const i of ring(10)) { const a = (i / 10) * 2 * Math.PI + 0.2, d0 = (5 + 6 * fly) * z, d1 = d0 + 4 * z * (1 - u) * (i % 2 ? 1 : 0.6); out.push({ who, kind: "lines", path: [[x + Math.cos(a) * d0, y + Math.sin(a) * d0], [x + Math.cos(a) * d1, y + Math.sin(a) * d1]], color: pick(ink), wide: 0.8 }); }
}

const cache = new WeakMap(), arts = (o, shapes) => { if (!cache.has(o)) cache.set(o, shapes.map(trace)); return cache.get(o); };
export function looks(book) { const s = STYLE[book.style]; return { ...s, ink: book.ink, dark: book.style === "chalk" ? "#141a2b" : book.ink, light: mixColor(book.scene.color, "#ffffff", 0.75) }; }
// Everything on one page. "still" leaves the background out.
export function paint(film, n, { still = false } = {}) {
  const { book } = film, page = film.pages[n - 1], look = looks(book), out = [], flat = [1, 0, 0, 1, 0, 0];
  if (!still) shapesOf(book.scene.back, arts(book.scene.back, book.scene.back), flat, look, "back", out, page.actors[0]?.mood);
  const behind = (e) => e.kind === "lines" || e.kind === "stars" || e.trail; // bursts and trails of smoke go behind everybody
  for (const e of page.fx) if (behind(e)) effect(e, look, out);
  for (const a of page.actors) person(a, look, out);
  for (const e of page.fx) if (!behind(e)) effect(e, look, out);
  if (!still) shapesOf(book.scene.front, arts(book.scene.front, book.scene.front), flat, look, "front", out, page.actors[0]?.mood);
  const boil = look.boil, k = Math.floor((n - 1) / 2), wob = (p) => (boil ? [p[0] + boil * (Math.sin(p[0] * 0.31 + p[1] * 0.17 + k * 2.1) * 0.6 + Math.sin(p[1] * 0.7 - p[0] * 0.23 + k * 4.7) * 0.5), p[1] + boil * (Math.sin(p[1] * 0.29 - p[0] * 0.13 + k * 3.3) * 0.6 + Math.sin(p[0] * 0.66 + p[1] * 0.21 + k * 1.3) * 0.5)] : p), z = page.view[0], see = (l) => l.map((p) => apply(page.view, wob(p)));
  for (const i of out) { if (i.polys) i.polys = i.polys.map((l) => see(boil ? dense(l, true) : l)); else i.path = see(boil ? dense(i.path, false) : i.path); if (i.wide) i.wide *= z; }
  return out;
}
export function person(a, look, out) {
  const fast = Math.hypot(...a.speed); // lines behind somebody who is very fast
  const c0 = apply(a.root, [(a.actor.box[0] + a.actor.box[2]) / 2, (a.actor.box[1] + a.actor.box[3]) / 2]); if (fast > 7 && c0[0] > -4 && c0[0] < WIDE + 4 && c0[1] > -4 && c0[1] < HIGH + 4) { const b = a.actor.box, u = a.speed.map((v) => v / fast), nrm = [-u[1], u[0]], m = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map((p) => apply(a.root, p)), s = (p, d) => p[0] * d[0] + p[1] * d[1], lo = Math.min(...m.map((p) => s(p, nrm))), hi = Math.max(...m.map((p) => s(p, nrm))), back = Math.min(...m.map((p) => s(p, u))); for (const [t, l] of [[0.2, 0.45], [0.5, 0.75], [0.8, 0.5]]) { const q = lo + (hi - lo) * t, d0 = back + (hi - lo) * 0.06, d1 = d0 - fast * l; out.push({ who: a.name, kind: "speed", path: [[u[0] * d0 + nrm[0] * q, u[1] * d0 + nrm[1] * q], [u[0] * d1 + nrm[0] * q, u[1] * d1 + nrm[1] * q]], color: look.ink, wide: 0.55, a: 0.5 }); } }
  for (const p of a.actor.parts.values()) {
    const f = a.parts.get(p.name); if (!f.show) continue; const who = `${a.name}.${p.name}`;
    if (f.limb) { const c = f.curve, w = f.thick; if (look.wide) { let skip = w * 0.5 + look.wide, i = 0; while (i < c.length - 3 && skip > 0) { skip -= Math.hypot(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]); i++; } out.push({ who, under: true, path: c.slice(i), color: look.ink, wide: w + look.wide * 2 }); } out.push({ who, kind: "limb", path: c, color: p.limb.color, wide: w }); }
    if (p.shapes.length) shapesOf(p.shapes, p.art, f.frame, look, who, out, a.mood, a.gaze);
  }
}
