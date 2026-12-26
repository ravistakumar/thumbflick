import test from "node:test"; import assert from "node:assert/strict";
import { bookOf, check, drawnBy, standing, shapesOf, thin, STORIES, PLACES, PAD, MOST } from "../src/core/doodle.js"; import { parseRecipe, plain, LIMIT } from "../src/core/recipe.js";
const ring = (x, y, w, h, n = 90) => Array.from({ length: n }, (_, i) => [x + (Math.cos((i / n) * 6.283) * w) / 2, y + (Math.sin((i / n) * 6.283) * h) / 2]);
const blob = [{ kind: "shape", color: "#4fbf55", points: ring(24, 18, 22, 20) }, { kind: "line", color: "#1b1b22", thick: 1.4, points: [[18, 9], [17, 3]] }, { kind: "line", color: "#1b1b22", thick: 1.4, points: [[30, 9], [31, 3]] }, { kind: "eye", at: [20, 22], size: 6 }, { kind: "eye", at: [28, 22], size: 6 }, { kind: "mouth", at: [24, 15], size: 8 }];
const drawings = { blob, tall: [{ kind: "line", color: "#ff4b3e", thick: 1.4, points: [[24, 2], [24, 38]] }, { kind: "eye", at: [24, 34], size: 6 }], wide: [{ kind: "shape", color: "#ff7eb6", points: ring(24, 10, 46, 8) }], dot: [{ kind: "line", color: "#1b1b22", thick: 1.4, points: [[10, 10]] }], messy: Array.from({ length: MOST.marks }, (_, i) => ({ kind: "line", color: "#3b8cff", thick: 0.8, points: Array.from({ length: 7 }, (_, k) => [6 + ((i * 7 + k * 5) % 36), 4 + ((i * 3 + k * 11) % 32)]) })) };
test("every story works in every place for every kind of drawing", () => {
  for (const [n, marks] of Object.entries(drawings)) for (const story of Object.keys(STORIES)) for (const place of n === "blob" ? Object.keys(PLACES) : ["meadow"]) for (const words of ["", "HAPPY BIRTHDAY MAYA!"]) { const r = bookOf({ marks, story, place, words }), j = check(r); if (process.env.ALL && !j.works) { console.log(n, story, place, words, j.problems.join(" | ").slice(0, 260)); continue; } assert.ok(j.works, `${n} ${story} ${place} "${words}": ${j.problems.join(" | ")}`); assert.deepEqual(parseRecipe(plain(parseRecipe(r))), parseRecipe(r)); }
});
test("a drawing stands on its feet, in the middle, at a good size", () => { for (const [n, m] of Object.entries(drawings)) { const d = standing(m); assert.ok(d.high <= 28 && d.wide <= 31, `${n}: ${d.wide} by ${d.high}`); } assert.equal(standing([]), null); });
test("a long wobbly line keeps its shape with few points", () => { const l = Array.from({ length: 900 }, (_, i) => [i / 20, 20 + Math.sin(i / 40) * 8]), s = thin(l); assert.ok(s.length < 140); assert.deepEqual(s[0], l[0]); assert.deepEqual(s.at(-1), l.at(-1)); assert.ok(shapesOf([{ kind: "line", color: "#1b1b22", points: l }])[0].points.length <= 36); });
test("nothing drawn says so", () => assert.throws(() => bookOf({ marks: [] }), /Draw somebody/));

test("the book remembers who drew it", () => {
  const by = (from) => { return drawnBy(parseRecipe(bookOf({ marks: blob, from, name: "Gloop", words: "SORRY!" })).line); };
  assert.equal(by("Dad"), "Dad"); assert.equal(by(""), ""); assert.equal(by("  "), ""); assert.equal(by("Zoë & <b>Lé</b> with a very long name").length, 20); assert.equal(drawnBy("A cat and a cup."), null);
});
