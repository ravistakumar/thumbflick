import test from "node:test";
import assert from "node:assert/strict";
import { parseRecipe, plain, RecipeError, LIMIT } from "../src/core/recipe.js";
import { animate } from "../src/core/motion.js";
import { judge } from "../src/core/report.js";
import { paint } from "../src/core/draw.js";
import { allSheets } from "../src/core/sheets.js";
import { EXAMPLE, GUIDE, chatPrompt, changePrompt, fixPrompt } from "../src/core/prompt.js";
import { SHAPES } from "../src/core/shapes.js";
import { NAMES, read } from "./measure.mjs";
import fs from "node:fs";

const dot = (o = {}) => ({ shape: "oval", size: [10, 10], at: [0, 0], color: "#ff5d3a", ...o }), thing = (name = "ball", o = {}) => ({ name, parts: [{ name: "body", at: [0, 5], shapes: [dot()] }], ...o });
const tiny = (o = {}) => ({ name: "t", cast: [thing()], script: [{ page: 1, do: { ball: { at: [30, 5] } } }], ...o });
const problems = (r) => { try { parseRecipe(r); return ""; } catch (e) { assert.ok(e instanceof RecipeError, e.stack); return e.problems.join("\n"); } };

test("the guide's own example and the README recipe work", () => {
  assert.equal(judge(animate(parseRecipe(EXAMPLE))).works, true); const readme = fs.readFileSync(new URL("../README.md", import.meta.url), "utf8"), r = [...readme.matchAll(/```json\n([^]*?)```/g)].map((m) => m[1]).find((t) => t.includes('"cast"')); assert.deepEqual(judge(animate(parseRecipe(r))).problems, []);
});
test("reads what chatbots really send", () => {
  const t = JSON.stringify(tiny()); for (const s of [t, `Sure! Here it is:\n\`\`\`json\n${t}\n\`\`\`\nHave fun!`, `Here: ${t} Enjoy`, t.replace(/"/g, "\u201c"), t.replace(/}$/, ",}"), t.replace("#ff5d3a", "#f53")]) assert.equal(parseRecipe(s).cast[0].name, "ball");
});
test("explains mistakes in plain words", () => {
  assert.match(problems("hello"), /\{/); assert.match(problems("{}"), /cast/); assert.match(problems(tiny({ colour: "red" })), /no "colour"/);
  assert.match(problems(tiny({ script: [{ page: 1, do: { bal: { at: [1, 1] } } }] })), /nobody in the cast/i); assert.match(problems(tiny({ script: [{ page: 3, do: { ball: { mood: "happy" } } }] })), /first time/); assert.match(problems(tiny({ script: [{ page: 1, do: { ball: { at: [1, 1], how: "zoom" } } }] })), /one of: soft/);
  assert.match(problems(tiny({ cast: [thing("ball", { parts: [{ name: "a", on: "b", at: [0, 0], shapes: [dot()] }, { name: "b", on: "a", at: [0, 0], shapes: [dot()] }] })] })), /circle/); assert.match(problems(tiny({ cast: [thing(), thing("extra")] })), /never appears/); assert.match(problems(tiny({ pages: 500 })), /at most 58/);
});
test("a recipe survives being saved and shared", () => { for (const n of NAMES) { const a = parseRecipe(read(n)); assert.deepEqual(parseRecipe(JSON.parse(JSON.stringify(plain(a)))), a); } });
test("the prompts explain every shape and carry the wish", () => { for (const s of SHAPES) assert.ok(GUIDE.includes(s), s); assert.match(chatPrompt("a goose"), /a goose/); assert.match(changePrompt("more hats", read("cat")), /more hats[^]*Cat pushes cup/); assert.match(fixPrompt(["too fast"], read("cat")), /too fast[^]*Cat pushes cup/); assert.ok(chatPrompt("x").length < 20000); assert.doesNotMatch(chatPrompt("x"), /\u2014/); });

// Whatever the numbers are, it has to answer quickly and never draw nonsense.
const quick = (r, what, most = 4000) => { const t = performance.now(); let film; try { film = animate(parseRecipe(r)); } catch (e) { assert.ok(e instanceof RecipeError, `${what}: ${e.stack}`); return null; } judge(film); for (const p of [1, 20, 38]) for (const i of paint(film, p)) for (const v of (i.polys ? i.polys.flat(2) : i.path.flat())) assert.ok(Number.isFinite(v) && Math.abs(v) < 1e5, `${what}: ${v}`); const s = allSheets(film).join("").length, ms = performance.now() - t; assert.ok(ms < most, `${what} took ${ms.toFixed(0)} ms`); assert.ok(s < 5e7, `${what}: ${s} letters to print`); return film; };
test("wild numbers", () => {
  for (const v of [1e9, -1e9, 0, 1e-9, "7", null, NaN, "x", [], {}, true]) quick(tiny({ pages: v, cast: [thing("ball", { soft: v, pivot: [v, v], parts: [{ name: "body", at: [v, 5], loose: v, shapes: [dot({ size: [v, 1] }), dot({ size: [1, v], turn: v }), { shape: "eye", size: [v, v], pupil: v }] }] })], script: [{ page: v, do: { ball: { at: [v, v], turn: v, size: v, arc: v, hops: v, for: v, how: "hop", shake: v } }, camera: { zoom: v, at: [v, v], shake: v }, fx: [{ kind: "rain", at: [v, v], size: v, for: v }] }] }), String(v));
});
test("very low and wide, or very thin and high", () => { for (const size of [[200, 0.05], [0.05, 200]]) for (const grow of [6, 0.05, [6, 0.05]]) quick(tiny({ cast: [thing("ball", { soft: 1, parts: [{ name: "body", at: [0, 0], shapes: [dot({ size }), dot({ shape: "text", text: "WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW", size }), dot({ shape: "star", size })] }] })], script: [{ page: 1, do: { ball: { at: [30, 5], size: grow } } }, { page: 3, do: { ball: { at: [36, 40], how: "jump", for: 9 } } }] }), `${size} ${JSON.stringify(grow)}`); });
test("as much of everything as is allowed, and more", () => {
  const styles = ["pencil", "ink"]; for (const style of styles) { const n = Math.floor(LIMIT.all / LIMIT.cast), cast = Array.from({ length: LIMIT.cast }, (_, i) => ({ name: `a${i}`, soft: 1, parts: Array.from({ length: 6 }, (_, j) => ({ name: `p${j}`, on: j ? `p${Math.max(0, j - 1)}` : null, at: [1, 1], loose: 1, ...(j === 5 && { limb: { to: [20, 20], thick: 3, leg: true } }), shapes: Array.from({ length: Math.floor(n / 6) }, () => dot({ shape: "blob", points: Array.from({ length: 5 }, (_, k) => [Math.cos(k) * 9, Math.sin(k) * 9]) })) })) })), who = (f) => Object.fromEntries(cast.map((a, i) => [a.name, f(i)]));
    quick({ name: "big", pages: 58, style, cast, script: Array.from({ length: LIMIT.script }, (_, s) => ({ page: 1 + (s % 57), do: who((i) => ({ at: [(s * 7 + i * 5) % 72, (s * 3) % 50], eyes: `a${(i + 1) % cast.length}`, how: ["walk", "hop", "jump", "spring"][s % 4], for: 8, parts: { p5: { reach: `a${(i + 1) % cast.length}.p5` } } })), fx: Array.from({ length: s < 10 ? 6 : 0 }, () => ({ kind: "rain", at: "a1", for: 40, size: 5 })) })) }, `the biggest book, ${style}`, 30000); }
  assert.match(problems({ name: "x", cast: Array.from({ length: 500 }, (_, i) => thing(`b${i}`)), script: Array.from({ length: 5000 }, () => ({ page: 1, do: {} })) }), /at most/);
  assert.match(problems(tiny({ cast: [thing("ball", { parts: Array.from({ length: 4 }, (_, j) => ({ name: `p${j}`, at: [0, 0], shapes: Array.from({ length: 30 }, () => dot({ shape: "blob", points: Array.from({ length: 40 }, (_, k) => [k % 7, k]) })) })) })] })), /"points" together/); assert.match(problems(tiny({ script: Array.from({ length: 20 }, () => ({ page: 1, do: { ball: { at: [30, 5] } }, fx: Array.from({ length: 6 }, () => ({ kind: "rain" })) })) })), /120 effects/);
});
test("everybody follows everybody, in a circle", () => { quick({ name: "ring", cast: [thing("a"), thing("b"), thing("c")], script: [{ page: 1, do: { a: { with: "b.body", eyes: "c" }, b: { with: "c", eyes: "a" }, c: { with: "a", eyes: "b" } } }] }, "a ring"); });
test("names that JavaScript uses itself", () => { for (const n of ["__proto__", "constructor", "toString", "hasOwnProperty"]) quick(JSON.stringify(tiny()).replaceAll("ball", n), n); });
