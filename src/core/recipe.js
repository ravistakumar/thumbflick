// Reads what a chatbot wrote and turns it into a clean cartoon script, or a list of things to fix.
import { unknown, clean } from "./font.js";
import { SHAPES } from "./shapes.js";
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }
export const WIDE = 72; // the picture on each page, in millimetres
export const HIGH = 50;
export const LENGTHS = [38, 48, 58]; // these fill 4, 5 or 6 sheets, together with the cover and the back
export const STYLES = ["ink", "flat", "pencil", "chalk"];
export const WAYS = ["soft", "steady", "start", "stop", "snap", "spring", "fall", "bounce", "jump", "hop", "walk", "cut"];
export const MOODS = ["calm", "happy", "laugh", "smug", "bored", "sleepy", "asleep", "sad", "angry", "shock", "scared", "strain", "blow", "chew"];
export const EFFECTS = ["dust", "stars", "drops", "hearts", "bits", "zzz", "smoke", "lines", "rain", "wind", "fire"];
export const LIMIT = { cast: 12, parts: 24, shapes: 40, all: 420, points: 2200, script: 80, deep: 6, fx: 60 };

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? "");
  if (text.length > 300000) throw new RecipeError(["That is far too long to be a flipbook."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  for (const t of tries) for (const fix of [(x) => x, (x) => x.replace(/,(\s*[}\]])/g, "$1"), (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([text.includes("{") ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no flipbook in this text. Copy your AI's whole answer, with the part between { and }."]);
}
const strip = (s) => s.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ");
const text = (v, max) => (typeof v === "string" || typeof v === "number" ? strip(String(v)).replace(/\s+/g, " ").trim().slice(0, max) : "");
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
const KEYS = {
  book: ["name", "line", "pages", "style", "ink", "table", "cover", "scene", "cast", "script"],
  actor: ["name", "soft", "pivot", "parts"],
  part: ["name", "on", "at", "loose", "hidden", "limb", "shapes"],
  limb: ["to", "thick", "bend", "color", "leg"],
  beat: ["page", "note", "do", "camera", "fx"],
  pose: ["at", "with", "turn", "size", "flip", "show", "layer", "eyes", "mood", "shake", "how", "for", "arc", "hops", "parts"],
  move: ["turn", "move", "size", "show", "reach", "bend", "how", "for"],
  camera: ["at", "zoom", "shake", "how", "for"],
};

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], say = (t) => { if (problems.length < 40) problems.push(t); };
  const num = (v, what, min, max, usual) => { if (v === undefined || v === null) return usual; const n = Number(v); if (!Number.isFinite(n) || typeof v === "object" || typeof v === "boolean") { say(`${what} should be a number.`); return usual; } return Math.round(Math.min(max, Math.max(min, n)) * 1000) / 1000; };
  const pair = (v, what, min, max, usual) => { if (v === undefined || v === null) return usual && [...usual]; if (!Array.isArray(v) || v.length !== 2) { say(`${what} should be a list of 2 numbers.`); return usual ? [...usual] : [0, 0]; } return v.map((x, i) => num(x, what, min, max, usual?.[i] ?? 0)); };
  const color = (v, what, usual) => { if (v === undefined || v === null) return usual; if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase(); if (typeof v === "string" && /^#[0-9a-f]{3}$/i.test(v)) return v.toLowerCase().replace(/[0-9a-f]/g, "$&$&"); say(`${what} should look like "#e09f3e".`); return usual; };
  const one = (v, what, list, usual) => { if (v === undefined || v === null) return usual; const t = text(v, 20).toLowerCase(); if (list.includes(t)) return t; say(`${what} should be one of: ${list.join(", ")}.`); return usual; };
  const known = (o, kind, where) => { for (const k of Object.keys(o)) if (!KEYS[kind].includes(k)) say(`${where}: there is no "${text(k, 20)}". Use: ${KEYS[kind].join(", ")}.`); };
  let total = 0, dots = 0, effects = 0;
  const shapes = (v, w, max = LIMIT.shapes) => {
    const list = Array.isArray(v) ? v : []; if (v !== undefined && v !== null && !Array.isArray(v)) say(`${w} should be a list of shapes.`); if (list.length > max) say(`${w} can have at most ${max} shapes.`);
    total += Math.min(max, list.length);
    return list.slice(0, max).map((q, j) => {
      const p = obj(q) ?? {}, at = `${w}, shape ${j + 1}`, shape = text(p.shape, 20).toLowerCase(); if (!SHAPES.includes(shape)) say(`${at}: "shape" should be one of: ${SHAPES.join(", ")}.`);
      const s = { shape, size: pair(p.size, `${at}: "size"`, 0.05, 200, [4, 4]), at: pair(p.at, `${at}: "at"`, -200, 200, [0, 0]), turn: num(p.turn, `${at}: "turn"`, -360, 360, 0), color: color(p.color, `${at}: "color"`, shape === "eye" ? "#ffffff" : "#26222e") };
      if (p.edge === true) s.edge = true;
      if (["polygon", "blob", "line"].includes(shape)) { const least = shape === "line" ? 2 : 3; if (!Array.isArray(p.points) || p.points.length < least || p.points.length > 40) { say(`${at}: "points" should be a list of ${least} to 40 points, like [[0, 0], [2, 3], [4, 0]].`); s.points = [[0, 0], [1, 1], [2, 0]]; } else { dots += p.points.length; s.points = p.points.map((z) => pair(z, `${at}: every point`, -200, 200, [0, 0])); } }
      if (shape === "line") s.thick = num(p.thick, `${at}: "thick"`, 0.1, 40, 0.8);
      if (shape === "eye") { s.pupil = num(p.pupil, `${at}: "pupil"`, 0.1, 1, 0.5); if (p.dot === true) s.dot = true; }
      if (shape === "text") {
        s.text = strip(typeof p.text === "string" || typeof p.text === "number" ? String(p.text) : "").trim().slice(0, 60); const odd = unknown(s.text);
        if (odd.length) say(`${at}: these can't be written: ${odd.slice(0, 6).join(" ")}. Use the letters A to Z (accents are fine), numbers and simple punctuation, no emoji.`); else if (!clean(s.text).trim()) say(`${at}: "text" is empty.`);
      }
      return s;
    });
  };

  known(raw, "book", "The recipe");
  const style = one(raw.style, '"style"', STYLES, "ink"), wish = num(raw.pages, '"pages"', 1, 1000, 48); if (wish > 58) say('A flipbook has at most 58 pages. Use "pages": 38, 48 or 58.');
  const pages = LENGTHS.find((n) => n >= wish) ?? 58;
  const scene = obj(raw.scene); if (raw.scene !== undefined && !scene) say('"scene" should look like { "color": "#ffe3b0", "back": [...], "front": [...] }.');
  const book = {
    name: text(raw.name, 40) || "A flipbook", line: text(raw.line, 100), pages, style, ink: color(raw.ink, '"ink"', style === "chalk" ? "#ffffff" : "#26222e"), table: color(raw.table, '"table"', "#b7e24a"), cover: {},
    scene: { color: color(scene?.color, '"scene": "color"', style === "chalk" ? "#1f2a44" : "#fff6e0"), back: shapes(scene?.back, '"scene": "back"', 60), front: shapes(scene?.front, '"scene": "front"', 60) }, cast: [], script: [],
  };

  const list = Array.isArray(raw.cast) ? raw.cast : [], names = new Set();
  if (!list.length) say('The recipe needs a "cast", for example "cast": [{ "name": "ball", "parts": [{ "name": "body", "at": [0, 5], "shapes": [{ "shape": "oval", "size": [10, 10], "at": [0, 0], "color": "#ff5d3a" }] }] }].');
  if (list.length > LIMIT.cast) say(`The "cast" can have at most ${LIMIT.cast} characters and things.`);
  list.slice(0, LIMIT.cast).forEach((l, i) => {
    const o = obj(l); if (!o) { say(`Number ${i + 1} in "cast" should look like { "name": "cat", "parts": [...] }.`); return; }
    const name = text(o.name, 24) || `actor ${i + 1}`, w = `"${name}"`; known(o, "actor", w); if (names.has(name)) say(`Two in the cast are called ${w}. Give each its own name.`); if (name in {} || /\.|^(camera|you|left|right|up|down|rest)$/.test(name)) say(`${w} can't be used as a name. Choose another one, without a dot.`); names.add(name);
    const actor = { name, soft: num(o.soft, `${w}: "soft"`, 0, 1, 0.4), pivot: pair(o.pivot, `${w}: "pivot"`, -100, 100, [0, 0]), parts: [] }, seen = new Set(), parts = Array.isArray(o.parts) ? o.parts : [];
    if (!parts.length) say(`${w} needs "parts".`); if (parts.length > LIMIT.parts) say(`${w} can have at most ${LIMIT.parts} parts.`);
    parts.slice(0, LIMIT.parts).forEach((q, j) => {
      const p = obj(q); if (!p) { say(`${w}: part ${j + 1} should look like { "name": "head", "on": "body", "at": [0, 8], "shapes": [...] }.`); return; }
      const part = text(p.name, 24) || `part ${j + 1}`, v = `${w}, "${part}"`; known(p, "part", v); if (seen.has(part)) say(`${w} has two parts called "${part}".`); if (part.includes(".") || part in {}) say(`${v}: choose another name, without a dot.`); seen.add(part);
      const out = { name: part, on: p.on === undefined || p.on === null ? null : text(p.on, 24), at: pair(p.at, `${v}: "at"`, -200, 200, [0, 0]), loose: num(p.loose === true ? 0.6 : p.loose || undefined, `${v}: "loose"`, 0, 1, 0), hidden: p.hidden === true, shapes: shapes(p.shapes, v) };
      if (p.limb !== undefined && p.limb !== null) { const m = obj(p.limb) ?? {}; known(m, "limb", `${v}, "limb"`); if (!Array.isArray(m.to)) say(`${v}: a "limb" needs "to": [x, y], the place where it ends.`); out.limb = { to: pair(m.to, `${v}: "to"`, -200, 200, [0, 0]), thick: num(m.thick, `${v}: "thick"`, 0.3, 40, 2), bend: num(m.bend, `${v}: "bend"`, -60, 60, 0), color: color(m.color, `${v}: "color"`, "#26222e"), leg: m.leg === true }; }
      else if (!out.shapes.length) say(`${v} needs "shapes" or a "limb".`);
      actor.parts.push(out);
    });
    const find = (n) => actor.parts.find((p) => p.name === n);
    for (const p of actor.parts) { if (p.on !== null && !find(p.on)) { say(`${w}: "${p.name}" is on "${p.on}", but there is no part with that name.`); p.on = null; } let q = p, k = 0; while (q && q.on !== null && k <= LIMIT.deep) { q = find(q.on); k++; } if (k > LIMIT.deep) { say(`${w}: "${p.name}" hangs on a chain of parts that is too long or goes round in a circle.`); p.on = null; } }
    book.cast.push(actor);
  });
  if (dots > LIMIT.points) say(`All "points" together are ${dots}. Use at most ${LIMIT.points}, and fewer for each shape.`);
  if (total > LIMIT.all) say(`This is ${total} shapes. Use at most ${LIMIT.all} in the whole book.`);

  const actor = (n) => book.cast.find((a) => a.name === n), spot = (v, where, own) => { const [a, b, ...rest] = text(v, 60).split("."); const t = actor(a); if (!t || rest.length || (b !== undefined && !t.parts.some((p) => p.name === b)) || (own && a === own)) { say(`${where}: "${text(v, 40)}" should be the name of ${own ? "someone else" : "someone"} in the cast, or a name and a part such as "${book.cast[0]?.name ?? "cat"}.${book.cast[0]?.parts[0]?.name ?? "paw"}".`); return null; } return b === undefined ? a : `${a}.${b}`; };
  const sizes = (v, where) => (v === undefined || v === null ? undefined : Array.isArray(v) ? pair(v, where, 0.05, 6, [1, 1]) : ((n) => [n, n])(num(v, where, 0.05, 6, 1)));
  const put = (o, k, v) => { if (v !== undefined && v !== null) o[k] = v; };
  const time = (o, p, where, page) => { put(o, "how", one(p.how, `${where}: "how"`, WAYS)); const n = num(p.for, `${where}: "for"`, 0, 58); if (n !== undefined) o.for = Math.round(n); else if (page <= 1) o.for = 0; };
  const beats = Array.isArray(raw.script) ? raw.script : []; if (!beats.length) say('The recipe needs a "script", for example "script": [{ "page": 1, "do": { "ball": { "at": [36, 40] } } }, { "page": 5, "do": { "ball": { "at": [36, 8], "how": "fall", "for": 6 } } }].');
  if (beats.length > LIMIT.script) say(`The "script" can have at most ${LIMIT.script} steps.`);
  beats.slice(0, LIMIT.script).forEach((q, i) => {
    const b = obj(q); if (!b) { say(`Step ${i + 1} of the "script" should look like { "page": 5, "do": { ... } }.`); return; }
    const page = Math.round(num(b.page, `Step ${i + 1}: "page"`, 1, 1000, 1)), w = `Page ${page}`; known(b, "beat", w); if (page > pages) say(`${w}: the book has only ${pages} pages.`);
    const beat = { page: Math.min(page, pages), note: text(b.note, 100), do: {} };
    if (b.do !== undefined && !obj(b.do)) say(`${w}: "do" should look like { "cat": { "at": [20, 8] } }.`);
    for (const [who, value] of Object.entries(obj(b.do) ?? {})) {
      const a = actor(who), p = obj(value), v = `${w}, "${text(who, 24)}"`; if (!a) { say(`${v}: nobody in the cast has that name.`); continue; } if (!p) { say(`${v} should look like { "at": [20, 8] }.`); continue; }
      known(p, "pose", v); const o = {}; put(o, "at", pair(p.at, `${v}: "at"`, -150, 250));
      if (p.with !== undefined && p.with !== null) put(o, "with", spot(p.with, `${v}, "with"`, who));
      put(o, "turn", num(p.turn, `${v}: "turn"`, -3600, 3600)); put(o, "size", sizes(p.size, `${v}: "size"`)); for (const k of ["flip", "show"]) if (typeof p[k] === "boolean") o[k] = p[k]; else if (p[k] !== undefined && p[k] !== null) say(`${v}: "${k}" should be true or false.`);
      put(o, "layer", num(p.layer, `${v}: "layer"`, -20, 20)); put(o, "mood", one(p.mood, `${v}: "mood"`, MOODS)); put(o, "shake", num(p.shake, `${v}: "shake"`, 0, 6)); put(o, "arc", num(p.arc, `${v}: "arc"`, 0, 60)); put(o, "hops", p.hops === undefined ? undefined : Math.round(num(p.hops, `${v}: "hops"`, 1, 12, 1)));
      if (p.eyes !== undefined && p.eyes !== null) o.eyes = ["you", "left", "right", "up", "down"].includes(p.eyes) ? p.eyes : spot(p.eyes, `${v}, "eyes" (or left, right, up, down, you)`, who) ?? "you";
      time(o, p, v, page);
      if (p.parts !== undefined && !obj(p.parts)) say(`${v}: "parts" should look like { "head": { "turn": 10 } }.`);
      const moves = {};
      for (const [n, m] of Object.entries(obj(p.parts) ?? {})) {
        const part = a.parts.find((x) => x.name === n), z = `${v}, "${text(n, 24)}"`, r = obj(m); if (!part) { say(`${z}: there is no part with that name. ${text(who, 24)} has: ${a.parts.map((x) => x.name).join(", ")}.`); continue; } if (!r) { say(`${z} should look like { "turn": 10 }.`); continue; }
        known(r, "move", z); const u = {}; put(u, "turn", num(r.turn, `${z}: "turn"`, -3600, 3600)); put(u, "move", pair(r.move, `${z}: "move"`, -100, 100)); put(u, "size", sizes(r.size, `${z}: "size"`)); if (typeof r.show === "boolean") u.show = r.show; put(u, "bend", num(r.bend, `${z}: "bend"`, -60, 60));
        if (r.reach !== undefined && r.reach !== null) { if (!part.limb) say(`${z}: only a limb can "reach". Use "turn" or "move".`); else u.reach = r.reach === "rest" ? "rest" : Array.isArray(r.reach) ? pair(r.reach, `${z}: "reach"`, -200, 200, [0, 0]) : spot(r.reach, `${z}, "reach"`, who) ?? "rest"; }
        time(u, r, z, page); if (page <= 1 && r.for === undefined && p.for !== undefined) delete u.for; moves[part.name] = u;
      }
      if (Object.keys(moves).length) o.parts = moves; beat.do[a.name] = o;
    }
    if (b.camera !== undefined && b.camera !== null) { const c = obj(b.camera), v = `${w}, "camera"`, o = {}; if (!c) say(`${v} should look like { "at": [36, 25], "zoom": 2 }.`); else { known(c, "camera", v); put(o, "at", pair(c.at, `${v}: "at"`, 0, 72)); put(o, "zoom", num(c.zoom, `${v}: "zoom"`, 1, 4)); put(o, "shake", num(c.shake, `${v}: "shake"`, 0, 6)); time(o, c, v, page); beat.camera = o; } }
    if (b.fx !== undefined && b.fx !== null) { const f = Array.isArray(b.fx) ? b.fx : [b.fx]; if (f.length > 6) say(`${w} can have at most 6 effects.`); effects += f.length; beat.fx = f.slice(0, 6).map((e) => { const o = obj(e) ?? {}, v = `${w}, "fx"`, at = o.at; return { kind: one(o.kind ?? "", `${v}: "kind"`, EFFECTS, "dust"), at: at === undefined || at === null ? [36, 25] : Array.isArray(at) ? pair(at, `${v}: "at"`, -50, 150, [36, 25]) : spot(at, `${v}: "at"`) ?? [36, 25], ...(o.to !== undefined && o.to !== null && { to: Array.isArray(o.to) ? pair(o.to, `${v}: "to"`, -50, 150, [36, 25]) : spot(o.to, `${v}: "to"`) ?? [36, 25] }), for: Math.round(num(o.for, `${v}: "for"`, 2, 40, 7)), size: num(o.size, `${v}: "size"`, 0.2, 5, 1), ...(o.color !== undefined && { color: color(o.color, `${v}: "color"`, "#ffffff") }) }; }); }
    book.script.push(beat);
  });
  if (effects > LIMIT.fx) say(`This is ${effects} effects. Use at most ${LIMIT.fx} in the whole book.`);
  book.script.sort((a, b) => a.page - b.page);
  const cover = obj(raw.cover) ?? {}; if (cover.who !== undefined && !actor(cover.who)) say(`"cover": nobody in the cast is called "${text(cover.who, 24)}".`);
  book.cover = { color: color(cover.color, '"cover": "color"', "#ff6a3d"), who: actor(cover.who)?.name ?? (book.cast.find((a) => a.parts.some((p) => p.shapes.some((s) => s.shape === "eye"))) ?? book.cast[0])?.name ?? "", page: Math.round(num(cover.page, '"cover": "page"', 1, pages, 1)) };
  if (!problems.length) for (const a of book.cast) { const b = book.script.find((x) => x.do[a.name]); if (b && !b.do[a.name].at && !b.do[a.name].with) say(`Page ${b.page}: "${a.name}" appears here for the first time, so it needs "at": [x, y], the place where it stands.`); }
  if (!problems.length) for (const a of book.cast) if (!book.script.some((b) => b.do[a.name])) say(`"${a.name}" never appears in the "script". Give a page and a place, for example { "page": 1, "do": { "${a.name}": { "at": [36, 8] } } }.`);
  if (problems.length) throw new RecipeError([...new Set(problems)].slice(0, 12));
  return book;
}
// The recipe an AI writes, without the values that are always the same.
export function plain(book) {
  const tidy = (s) => { const { turn, size, at, points, ...rest } = s; return { ...rest, ...(points ? { points } : { size }), ...((!points || at[0] || at[1]) && { at }), ...(turn && { turn }) }; };
  return { ...book, scene: { color: book.scene.color, back: book.scene.back.map(tidy), front: book.scene.front.map(tidy) },
    cast: book.cast.map((a) => ({ name: a.name, soft: a.soft, ...((a.pivot[0] || a.pivot[1]) && { pivot: a.pivot }), parts: a.parts.map((p) => ({ name: p.name, ...(p.on !== null && { on: p.on }), at: p.at, ...(p.loose && { loose: p.loose }), ...(p.hidden && { hidden: true }), ...(p.limb && { limb: { to: p.limb.to, thick: p.limb.thick, ...(p.limb.bend && { bend: p.limb.bend }), color: p.limb.color, ...(p.limb.leg && { leg: true }) } }), ...(p.shapes.length && { shapes: p.shapes.map(tidy) }) })) })),
    script: book.script.map((b) => ({ page: b.page, ...(b.note && { note: b.note }), ...(Object.keys(b.do).length && { do: b.do }), ...(b.camera && { camera: b.camera }), ...(b.fx && { fx: b.fx }) })) };
}
