import test from "node:test";
import assert from "node:assert/strict";
import { judge, steps } from "../src/core/report.js";
import { paint } from "../src/core/draw.js";
import { EXAMPLE } from "../src/core/prompt.js";
import { NAMES, read, film, outline, gap, box } from "./measure.mjs";

const all = [...NAMES.map((n) => [n, film(read(n))]), ["the guide's frog", film(EXAMPLE)]];
const ball = (o = {}) => ({ name: "ball", parts: [{ name: "body", at: [0, 5], shapes: [{ shape: "oval", size: [10, 10], at: [0, 0], color: "#ff5d3a" }, { shape: "eye", size: [4, 4], at: [0, 1] }] }], ...o });
const book = (script, cast = [ball()], more = {}) => film({ name: "t", pages: 38, cast, script, ...more });
const mid = (f, n, who = "ball") => { const b = box(f.pages[n - 1].actors.find((a) => a.name === who)); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };

for (const [name, f] of all) test(`${name}: ready to print, and joined on every page`, () => {
  assert.deepEqual(judge(f).problems, []);
  let worst = 0, what = ""; for (const p of f.pages) for (const a of p.actors) for (const q of a.parts.values()) if (q.part.on !== null && q.show && a.parts.get(q.part.on).show) { const d = gap(outline(q), outline(a.parts.get(q.part.on))); if (d > worst) { worst = d; what = `page ${p.number}, ${a.name} ${q.part.name}`; } }
  assert.ok(worst < 1.2, `${what}: ${worst.toFixed(2)} mm apart`);
});
for (const [name, f] of all) test(`${name}: the eye can follow it, and something always happens`, () => {
  let still = 0, longest = 0, biggest = 0, small = Infinity;
  for (let i = 1; i < f.pages.length; i++) {
    let most = 0; for (const a of f.pages[i].actors) { const b = f.pages[i - 1].actors.find((x) => x.name === a.name); if (!b) { most = Math.max(most, 1); continue; } const p = box(a), q = box(b); if ([p, q].every((v) => v[2] < 0 || v[0] > 72 || v[3] < 0 || v[1] > 50)) continue; const d = Math.hypot((p[0] + p[2] - q[0] - q[2]) / 2, (p[1] + p[3] - q[1] - q[3]) / 2), cut = f.book.script.some((s) => s.page === f.pages[i].number && s.do[a.name]?.at && (s.do[a.name].for === 0 || s.do[a.name].how === "cut")); if (!cut) biggest = Math.max(biggest, d / Math.max(1, Math.min(p[2] - p[0], p[3] - p[1]) / 14)); most = Math.max(most, d); }
    small = Math.min(small, most); still = JSON.stringify(paint(f, i)) === JSON.stringify(paint(f, i + 1)) ? still + 1 : 0; longest = Math.max(longest, still);
  }
  assert.ok(biggest < 18, `something jumps ${biggest.toFixed(1)} mm`); assert.ok(longest <= 9, `${longest} pages are the same`);
});
test("the same recipe always gives the same book", () => { for (const n of NAMES) { const a = film(read(n)), b = film(read(n)); for (const p of [1, 17, 38]) assert.equal(JSON.stringify(paint(a, p)), JSON.stringify(paint(b, p))); } });
test("a jump follows a curve, and lands where it should", () => {
  const f = book([{ page: 1, do: { ball: { at: [15, 5] } } }, { page: 5, do: { ball: { at: [55, 5], how: "jump", arc: 20, for: 12 } } }]), y = Array.from({ length: 13 }, (_, i) => mid(f, 5 + i)[1]), top = y.indexOf(Math.max(...y));
  assert.ok(Math.max(...y) > 24 && top > 3 && top < 11, y.map((v) => v.toFixed(1)).join(" ")); assert.ok(Math.abs(mid(f, 30)[0] - 55) < 0.5);
});
test("a snap goes back a little before it goes", () => { const f = book([{ page: 1, do: { ball: { at: [20, 5] } } }, { page: 5, do: { ball: { at: [50, 5], how: "snap", for: 10 } } }]), x = f.pages.map((_, i) => mid(f, i + 1)[0]); assert.ok(Math.min(...x) < 19 && Math.max(...x) > 50.8); });
test("a soft one squashes when it lands, a hard one doesn't", () => {
  const flat = (soft) => { const f = book([{ page: 1, do: { ball: { at: [36, 38] } } }, { page: 3, do: { ball: { at: [36, 2], how: "fall", for: 7 } } }], [ball({ soft })]); return Math.min(...f.pages.map((p) => { const b = box(p.actors[0]); return (b[3] - b[1]) / (b[2] - b[0]); })); };
  assert.ok(flat(1) < 0.85, String(flat(1))); assert.ok(flat(0) > 0.97, String(flat(0)));
});
test("a thing held in a hand stays in the hand", () => {
  const f = film(EXAMPLE); for (const p of f.pages.slice(17, 32)) { const frog = p.actors.find((a) => a.name === "frog").parts.get("tongue"), fly = p.actors.find((a) => a.name === "fly"); assert.ok(gap([{ l: [frog.curve.at(-1)], r: 0, shut: false }], outline(fly.parts.get("body"))) < 1, `page ${p.number}`); }
});
test("too fast, too still, out of reach and out of the picture are explained", () => {
  const say = (f) => judge(f).problems.join("\n"), start = { page: 1, do: { ball: { at: [5, 5] } } };
  assert.match(say(book([start, { page: 4, do: { ball: { at: [68, 5], how: "steady", for: 2 } } }])), /Page 3 to 4|Page 4 to 5[^]*Use "for": \d/);
  const stone = { name: "stone", soft: 0, parts: [{ name: "a", at: [0, 3], shapes: [{ shape: "box", size: [6, 6], at: [0, 0], color: "#888888" }] }] };
  assert.match(say(book([{ page: 1, do: { stone: { at: [30, 5] } } }], [stone])), /Nothing moves from page 1 to 38/);
  assert.match(say(book([{ page: 1, do: { ball: { at: [130, 5] } } }])), /never inside the picture/);
  const loose = ball(); loose.parts.push({ name: "hat", on: "body", at: [0, 14], shapes: [{ shape: "box", size: [4, 3], at: [0, 2], color: "#000000" }] }); assert.match(say(book([start], [loose])), /"hat" hangs in the air/);
  const arm = ball(); arm.parts.push({ name: "arm", on: "body", at: [3, 0], limb: { to: [8, 5], thick: 2 } }); assert.match(say(book([start, { page: 5, do: { ball: { parts: { arm: { reach: [60, 5] } } } } }], [arm])), /can't reach that far, by \d+ mm/);
});
test("the biggest move in every example is reported", () => { for (const [, f] of all) { const s = steps(f); assert.equal(s.length, f.pages.length - 1); assert.ok(judge(f).biggest === Math.round(Math.max(...s.map((x) => x.most)) * 10) / 10); } });
