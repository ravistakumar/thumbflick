import test from "node:test";
import assert from "node:assert/strict";
import { Scene, kept } from "../src/web/scene.js";
import { allSheets, steps, stepDrawings, SHEET } from "../src/core/sheets.js";
import { leafSvg } from "../src/core/sheets.js";
import { NAMES, read, film } from "./measure.mjs";

// Reads the printed sheets like a person with a paper cutter: only the dashed lines and what lies between them.
function cut(svg) {
  const nums = (re) => [...new Set([...svg.matchAll(re)].map((m) => Number(m[1])))].sort((a, b) => a - b), x = nums(/d="M([\d.]+) 0V[\d.]+"/g), y = nums(/d="M0 ([\d.]+)H190"/g), cards = [];
  const found = [...svg.matchAll(/<g data-leaf="(\d+)" data-x="([\d.]+)" data-y="([\d.]+)">([^]*?)<text /g)].map((m) => ({ n: Number(m[1]), body: m[4], parts: [...m[4].matchAll(/<svg x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((q) => q.slice(1).map(Number)) }));
  for (let r = 0; r < y.length - 1; r++) for (let c = 0; c < x.length - 1; c++) {
    const inside = found.filter((f) => f.parts.every(([a, b, w, h]) => a >= x[c] - 1e-6 && b >= y[r] - 1e-6 && a + w <= x[c + 1] + 1e-6 && b + h <= y[r + 1] + 1e-6)); assert.equal(inside.length, 1, "one whole page between the lines"); cards.push(inside[0]);
  }
  assert.equal(found.length, cards.length, "no page is left over"); return { x, y, cards };
}
for (const pages of [38, 48, 58]) test(`a book of ${pages}: cut the stack once, pile it up, and it is in order`, () => {
  const f = film({ ...read("egg"), pages }), sheets = allSheets(f).map(cut); assert.equal(sheets.length * 10, pages + 2);
  for (const s of sheets) { assert.deepEqual(s.x, sheets[0].x); assert.deepEqual(s.y, sheets[0].y); } // the same lines on every sheet, so the whole stack can be cut
  const [w, h] = [sheets[0].x[1] - sheets[0].x[0], sheets[0].y[1] - sheets[0].y[0]]; assert.deepEqual([w, h], [94, 50]); assert.ok(sheets[0].x.at(-1) <= SHEET[0] && sheets[0].y.at(-1) + 8 <= SHEET[1] && SHEET[1] <= 267);
  const piles = Array.from({ length: 10 }, (_, c) => sheets.map((s) => s.cards[c])), stack = piles.flat(); // sheet 1 on top in every pile, pile A on top of B, and so on
  assert.deepEqual(stack.map((c) => c.n), Array.from({ length: pages + 2 }, (_, i) => i));
  const byHand = Array.from({ length: 10 }, () => []); for (const s of sheets.slice().reverse()) s.cards.forEach((c, i) => byHand[i].unshift(c)); assert.deepEqual(byHand.flat().map((c) => c.n), stack.map((c) => c.n), "with scissors: the last sheet first, each card on top of its pile");
  stack.forEach((c, i) => { const own = leafSvg(f, i, c.parts[0][0], c.parts[0][1]); assert.ok(c.body.startsWith(own), `card ${i} shows page ${i}`); });
});
test("the picture stays out of the bound margin", () => {
  for (const n of NAMES) { const s = allSheets(film(read(n)))[1]; for (const c of cut(s).cards) { const [margin, picture] = c.parts; assert.equal(margin[2], 22); assert.ok(Math.abs(picture[0] - margin[0] - 22) < 1e-6); assert.equal(picture[2], 72); const own = c.body.slice(0, c.body.indexOf("</svg>")); if (c.n > 0 && c.n < 49) assert.ok(!own.includes("Z"), "only a number and the clip marks"); } }
});
test("faces that matter are well inside the picture at the end", () => { for (const n of NAMES) { const f = film(read(n)), p = f.pages.at(-1), inside = p.actors.filter((a) => a.alive !== false && [...a.parts.values()].some((q) => { const x = q.limb ? q.curve[7][0] : q.frame[4]; return q.show && x > 5 && x < 67; })); assert.ok(inside.length > 0, n); } });
test("the 5 cm line is 5 cm, and nothing odd is in the drawings", () => { for (const s of allSheets(film(read("cat")))) { assert.match(s, /viewBox="0 0 190 262" width="190mm" height="262mm"/); assert.match(s, /M137 [\d.]+v2\.6h50v-2\.6/); assert.doesNotMatch(s, /NaN|undefined|Infinity/); } });
test("a step for every drawing, and a warning where it's sharp", () => { const f = film(read("cat")), s = steps(f); assert.equal(s.length, stepDrawings(f).length); assert.match(s.map((x) => x[1]).join(" "), /grown-up/); assert.match(s.map((x) => x[1]).join(" "), /binder clip[^]*staples/); });

test("a turned page never shows a picture from the last book", () => {
  const pool = [{ n: 0, id: "cat cover" }, { n: 1, id: "cat page" }];
  Scene.prototype.show.call({ pool }, { book: { pages: 38 } });
  assert.equal(kept(pool, 0), undefined);
  pool.push({ n: 3, id: "page 3" });
  assert.equal(kept(pool, 0).id, "page 3");
  pool[1] = { n: 0, id: "new cover" };
  assert.equal(kept(pool, 0).id, "new cover");
});
