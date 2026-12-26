// Your own drawing comes alive. A few pen strokes, eyes and a mouth become somebody in a cartoon, and a ready-made story moves them.
import { parseRecipe, RecipeError, WIDE } from "./recipe.js";
import { animate } from "./motion.js";
import { judge } from "./report.js";
import { unknown } from "./font.js";
export const PAD = [48, 40]; // the drawing paper, in millimetres, with y going up
export const MOST = { marks: 90, points: 640 };
export const COLORS = { black: "#1b1b22", white: "#ffffff", red: "#ff4b3e", orange: "#ff9a2e", yellow: "#ffd83d", green: "#4fbf55", blue: "#3b8cff", purple: "#9a5cf0", pink: "#ff7eb6", brown: "#96592f" };
export const BY_HAND = "Drawn by hand.";
// Who drew a book, "" when they didn't say, and null when nobody drew it.
export const drawnBy = (line) => { const m = /^Drawn by (.+)\.$/.exec(line ?? ""); return m ? (line === BY_HAND ? "" : m[1]) : null; };
const G = 7, round = (v) => Math.round(v * 100) / 100;

// Fewer points, the same line: a point stays only when leaving it out would show.
export function thin(points, near = 0.22) {
  if (points.length < 3) return points; const [ax, ay] = points[0], [bx, by] = points.at(-1), ex = bx - ax, ey = by - ay, l = Math.hypot(ex, ey); let far = 0, at = 0;
  points.forEach(([x, y], i) => { const d = l ? Math.abs((x - ax) * ey - (y - ay) * ex) / l : Math.hypot(x - ax, y - ay); if (d > far) { far = d; at = i; } });
  return far > near ? [...thin(points.slice(0, at + 1), near).slice(0, -1), ...thin(points.slice(at), near)] : [points[0], points.at(-1)];
}
const most = (points, n) => { let near = 0.22, l = thin(points, near); while (l.length > n) l = thin(points, (near *= 1.35)); return l; };
// marks: { kind: "shape" | "line", color, points, thick }, { kind: "eye" | "mouth", at, size }. Out come the shapes of a recipe, or null when there is nothing to see.
export function shapesOf(marks) {
  const out = [];
  for (const m of marks) {
    if (m.kind === "eye") out.push({ shape: "eye", size: [m.size, m.size], at: m.at.map(round), edge: true });
    else if (m.kind === "mouth") out.push({ shape: "mouth", size: [m.size, m.size * 0.55], at: m.at.map(round), color: "#7a1f35" });
    else if (m.points.length < 2 || Math.max(...[0, 1].map((k) => Math.max(...m.points.map((p) => p[k])) - Math.min(...m.points.map((p) => p[k])))) < 0.5) { const d = Math.max(m.thick ?? 1.4, 1.2); out.push({ shape: "oval", size: [d, d], at: m.points[0].map(round), color: m.color }); }
    else if (m.kind === "shape") { const l = most([...m.points, m.points[0]], 38).slice(0, -1); if (l.length > 2) out.push({ shape: "blob", points: l.map((p) => p.map(round)), color: m.color, edge: true }); }
    else out.push({ shape: "line", points: most(m.points, 36).map((p) => p.map(round)), thick: m.thick ?? 1.4, color: m.color });
  }
  return out;
}
const spots = (s) => (s.points ? s.points.map(([x, y]) => [[x - (s.thick ?? 0) / 2, y - (s.thick ?? 0) / 2], [x + (s.thick ?? 0) / 2, y + (s.thick ?? 0) / 2]]).flat() : [[s.at[0] - s.size[0] / 2, s.at[1] - s.size[1] / 2], [s.at[0] + s.size[0] / 2, s.at[1] + s.size[1] / 2]]);
// Puts the drawing on its feet, in the middle, at a good size.
export function standing(marks) {
  const list = shapesOf(marks); if (!list.length) return null; const p = list.flatMap(spots), [x0, x1] = [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0]))], [y0, y1] = [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))], k = Math.min(3, 27 / Math.max(1, y1 - y0), 30 / Math.max(1, x1 - x0)), cx = (x0 + x1) / 2, go = ([x, y]) => [round((x - cx) * k), round((y - y0) * k)];
  return { wide: (x1 - x0) * k, high: (y1 - y0) * k, shapes: list.map((s) => ({ ...s, ...(s.points ? { points: s.points.map(go) } : { at: go(s.at), size: s.size.map((v) => round(v * k)) }), ...(s.thick && { thick: round(s.thick * k) }) })) };
}
const grown = (shapes, k) => shapes.map((s) => ({ ...s, ...(s.points ? { points: s.points.map((p) => p.map((v) => round(v * k))) } : { at: s.at.map((v) => round(v * k)), size: s.size.map((v) => round(v * k)) }), ...(s.thick && { thick: round(s.thick * k) }) }));
// A part holds forty shapes at most, so a busy drawing gets a few parts on top of each other.
const one = (name, shapes, soft = 0.55) => ({ name, soft, parts: Array.from({ length: Math.ceil(shapes.length / 40) }, (_, i) => ({ name: i ? `more ${i}` : "body", at: [0, 0], shapes: shapes.slice(i * 40, i * 40 + 40) })) });

export const PLACES = {
  meadow: { name: "Meadow", icon: "🌼", table: "#ff9ec4", cover: "#2f6fde", scene: { color: "#c9f0ff", back: [{ shape: "oval", size: [10, 10], at: [64, 30], color: "#ffd84d" }, { shape: "oval", size: [70, 22], at: [14, 4], color: "#8fd46a" }, { shape: "box", size: [80, 14], at: [36, 2], color: "#6fbf4b" }] } },
  beach: { name: "Beach", icon: "🏖️", table: "#2bc4c4", cover: "#ff6b4a", scene: { color: "#ffe9b8", back: [{ shape: "oval", size: [13, 13], at: [13, 25], color: "#ff8f4d" }, { shape: "box", size: [80, 14], at: [36, 15], color: "#3fa9e0" }, { shape: "box", size: [80, 14], at: [36, 3], color: "#f3d08a" }] } },
  space: { name: "Space", icon: "🪐", table: "#ffcf3f", cover: "#6a3fd1", scene: { color: "#2a2d63", back: [{ shape: "oval", size: [12, 12], at: [61, 28], color: "#ff9f6b" }, { shape: "oval", size: [20, 3], at: [61, 28], turn: -14, color: "#ffe0a8" }, ...[[8, 42], [22, 34], [36, 44], [46, 30], [14, 24], [67, 24]].map((at) => ({ shape: "star", size: [2.6, 2.6], at, color: "#fff3b0" })), { shape: "oval", size: [100, 26], at: [36, -3], color: "#b9bdd6" }] } },
  room: { name: "Home", icon: "🛋️", table: "#8fd46a", cover: "#e0457b", scene: { color: "#ffd9c2", back: [{ shape: "box", size: [16, 14], at: [13, 25], color: "#ffffff" }, { shape: "box", size: [13, 11], at: [13, 25], color: "#8fd3ff" }, { shape: "box", size: [80, 14], at: [36, 2], color: "#b06a43" }, { shape: "oval", size: [46, 5], at: [36, 6], color: "#e8485f" }] } },
  party: { name: "Party", icon: "🎈", table: "#3b8cff", cover: "#ffb52e", scene: { color: "#ffe45c", back: [{ shape: "line", points: [[-2, 46], [18, 40], [36, 38], [54, 40], [74, 46]], thick: 0.6, color: "#1b1b22" }, ...[[8, 41, "#ff4b3e"], [22, 37, "#3b8cff"], [36, 35.6, "#4fbf55"], [50, 37, "#ff7eb6"], [64, 41, "#9a5cf0"]].map(([x, y, color]) => ({ shape: "triangle", size: [7, 6], at: [x, y], turn: 180, color })), ...[[8, 25, "#ff4b3e"], [64, 27, "#3b8cff"]].flatMap(([x, y, color]) => [{ shape: "line", points: [[x, y], [x + 1, 9]], thick: 0.5, color: "#1b1b22" }, { shape: "oval", size: [9, 11], at: [x, y], color }]), { shape: "box", size: [80, 14], at: [36, 2], color: "#ff8f4d" }] } },
};
const mid = WIDE / 2, step = (page, note, d, fx) => ({ page, ...(note && { note }), do: d, ...(fx && { fx }) });
// Every story gets the drawing "d" with its size, and says who else is there and what happens.
export const STORIES = {
  hop: { name: "Hops about", icon: "🐸", pages: 38, title: "Off we go", tell: () => ({ script: [
    step(1, "Hello", { me: { at: [17, G], mood: "happy", eyes: "you" } }), step(5, "Hop, hop, hop", { me: { at: [55, G], mood: "laugh", eyes: "right", how: "hop", hops: 4, arc: 8, for: 13 } }),
    step(19, "And back", { me: { flip: true, eyes: "left", for: 2 } }), step(21, "", { me: { at: [mid, G], how: "jump", arc: 14, for: 7 } }), step(29, "Ta-da", { me: { flip: false, size: 1.25, mood: "laugh", eyes: "you", how: "spring", for: 5 } }, [{ kind: "stars", at: [mid, 30], for: 7 }])] }) },
  rocket: { name: "Blasts off", icon: "🚀", pages: 48, title: "To the moon", tell: (d) => ({ script: [
    step(1, "Ready", { me: { at: [mid, G], mood: "happy", eyes: "up" } }), step(5, "Three, two, one", { me: { mood: "strain", shake: 1, size: [1.15, 0.82], for: 6 } }, [{ kind: "smoke", at: [mid, G], for: 9 }]),
    step(13, "Up", { me: { at: [mid, 68], shake: 0, size: [0.85, 1.2], how: "start", for: 8 } }, [{ kind: "fire", at: [mid, G + 3], to: [mid, G - 6], for: 6 }, { kind: "smoke", at: [mid, G], for: 10 }]),
    step(22, "", { me: { at: [mid, 80], turn: 180, mood: "scared", size: 1, eyes: "down", how: "cut" } }), step(23, "Oh no", { me: { at: [mid, G + d.high], how: "start", for: 10 } }), step(33, "Bump", { me: { mood: "shock", shake: 1, for: 1 } }, [{ kind: "dust", at: [mid, G], for: 5 }, { kind: "stars", at: [mid, 34], for: 12 }]), step(36, "Again!", { me: { at: [mid, G], turn: 360, shake: 0, mood: "laugh", eyes: "you", how: "jump", arc: 8, for: 10 } })] }) },
  love: { name: "Falls in love", icon: "❤️", pages: 48, title: "Love at first page", tell: (d) => ({ cast: [one("heart", [{ shape: "heart", size: [11, 10], at: [0, 5], color: "#ff3d6e", edge: true }], 0.8)], script: [
    step(1, "All alone", { me: { at: [20, G], mood: "sad", eyes: "down" }, heart: { at: [60, 62], eyes: "you" } }), step(3, "What is that?", { heart: { at: [54, G], how: "bounce", for: 16 }, me: { eyes: "up", mood: "shock", for: 2 } }), step(19, "Oh my", { me: { eyes: "heart", mood: "smug", size: [1.06, 0.94], for: 3 } }),
    step(22, "Closer", { me: { at: [Math.max(24, 48 - d.wide / 2 - 6), G], mood: "happy", size: 1, how: "hop", hops: 2, arc: 5, for: 7 } }), step(29, "Mine", { heart: { at: [Math.max(24, 48 - d.wide / 2 - 6), G + d.high + 1], how: "soft", arc: 5, for: 11 } }), step(40, "For ever", { me: { mood: "laugh", eyes: "you", size: 1.08, how: "spring", for: 5 } }, [{ kind: "hearts", at: [mid, 26], for: 10 }])] }) },
  boo: { name: "Gets a fright", icon: "👻", pages: 48, title: "Boo", tell: () => ({ cast: [one("ghost", [{ shape: "blob", points: [[-6, 0], [-7, 8], [-5, 15], [0, 18], [5, 15], [7, 8], [6, 0], [3, 2.4], [0, 0], [-3, 2.4]], color: "#ffffff" }, { shape: "eye", size: [4.4, 5], at: [-2.6, 11] }, { shape: "eye", size: [4.4, 5], at: [2.6, 11] }, { shape: "mouth", size: [5, 3.4], at: [0, 5.6], color: "#7a1f35" }], 0.8)], script: [
    step(1, "A quiet day", { me: { at: [44, G], mood: "calm", eyes: "right" }, ghost: { at: [-14, G + 3], eyes: "me", mood: "smug" } }), step(5, "Psst", { ghost: { at: [15, G + 3], how: "soft", for: 9 } }), step(15, "", { me: { eyes: "you", mood: "bored", for: 2 }, ghost: { size: [0.85, 1.12], for: 3 } }),
    step(20, "Boo", { ghost: { size: 1.3, mood: "laugh", how: "snap", for: 4 } }, [{ kind: "lines", at: [15, 22], for: 5 }]), step(23, "Aaah", { me: { at: [48, G], arc: 14, mood: "shock", shake: 1, eyes: "ghost", how: "jump", for: 5 } }), step(29, "Bye", { me: { at: [96, G], shake: 0, mood: "scared", eyes: "right", how: "start", for: 7 } }, [{ kind: "dust", at: [48, G], for: 6 }]), step(38, "Oops", { ghost: { size: 1, mood: "sad", eyes: "you", for: 4 } })] }) },
  huge: { name: "Grows huge", icon: "🎈", pages: 48, title: "Too much lunch", tell: (d) => { const k = Math.min(1.7, 38 / d.high, 58 / d.wide); return { script: [
    step(1, "Still small", { me: { at: [mid, G], size: 0.6, mood: "smug", eyes: "you" } }), step(5, "Pff", { me: { size: 0.6 + (k - 0.6) * 0.3, mood: "blow", how: "spring", for: 5 } }), step(12, "Pfff", { me: { size: 0.6 + (k - 0.6) * 0.65, how: "spring", for: 5 } }), step(19, "Pffffff", { me: { size: k, mood: "strain", how: "spring", for: 6 } }), step(26, "Uh-oh", { me: { mood: "scared", shake: 1.4, eyes: "you", for: 2 } }),
    step(33, "Pop", { me: { size: 0.3, shake: 0, show: false, mood: "sad", how: "cut" } }, [{ kind: "bits", at: [mid, 24], for: 9 }, { kind: "lines", at: [mid, 24], for: 5 }]), step(37, "Never again", { me: { show: true, size: 0.36, how: "spring", for: 5 } })] }; } },
  babies: { name: "Has babies", icon: "🐣", pages: 48, title: "Follow me", tell: (d) => ({ cast: [one("little one", grown(d.shapes, 0.4), 0.7), one("tiny one", grown(d.shapes, 0.3), 0.8)], script: [
    step(1, "Ready, everybody?", { me: { at: [22, G], mood: "happy", eyes: "you", layer: -1 }, "little one": { at: [-10, G], mood: "happy", eyes: "right" }, "tiny one": { at: [-10, G], mood: "happy", eyes: "right" } }), step(5, "One", { me: { at: [54, G], eyes: "right", how: "hop", hops: 3, arc: 6, for: 11 } }), step(12, "Two", { "little one": { at: [32, G], how: "hop", hops: 4, arc: 5, for: 12 } }), step(20, "Three", { "tiny one": { at: [17, G], how: "hop", hops: 4, arc: 4, for: 12 } }),
    step(33, "All here", { me: { mood: "laugh", eyes: "left", for: 2 } }), step(37, "Jump", { me: { at: [54, G], how: "jump", arc: 9, for: 6 }, "little one": { at: [32, G], mood: "laugh", eyes: "you", how: "jump", arc: 12, for: 6 }, "tiny one": { at: [17, G], mood: "laugh", eyes: "you", how: "jump", arc: 15, for: 6 } }, [{ kind: "hearts", at: [30, 24], for: 9 }])] }) },
};
export const writable = (text) => !unknown(text).length;

// The whole book. words: what stands in the picture at the end.
export function bookOf({ marks, story = "hop", place = "meadow", name = "", words = "", from = "" }) {
  const d = standing(marks); if (!d) throw new RecipeError(["Draw somebody first."]); const s = STORIES[story], p = PLACES[place], t = s.tell(d), cast = [...(t.cast ?? []), one("me", d.shapes)], script = structuredClone(t.script), say = words.trim().slice(0, 24);
  // The cover and the first page show the drawing just as it was drawn. After that it gets its feelings.
  const first = script[0].do.me, { mood, eyes } = first; first.mood = "smile"; first.eyes = "you"; if (script[1].page > 3) script.splice(1, 0, { page: 3, do: { me: { mood, eyes, for: 2 } } });
  let scene = p.scene;
  if (say) {
    // The words get the top of the page for themselves: nobody grows into them, no hearts fly over them, and the flags come down.
    const late = script.filter((q) => q.page >= s.pages - 20); for (const q of late) { if (q.do.me?.size > 1) q.do.me.size = 1; if (q.fx) q.fx = q.fx.filter((f) => !["hearts", "stars"].includes(f.kind)); }
    if (place === "party") scene = { ...scene, back: scene.back.slice(6) }; if (story === "love") { late.at(-1).do = { me: { ...late.at(-1).do.me, size: 0.62 }, heart: { at: [Math.max(24, 48 - d.wide / 2 - 6), G + d.high * 0.62], size: 0.8, for: 4 } }; }
    cast.push(one("words", [{ shape: "box", size: [66, 14], at: [0, 0], color: "#ffffff", edge: true }, { shape: "text", text: say, size: [60, 10.5], at: [0, 0], color: "#1b1b22" }], 0.2)); script[0].do.words = { at: [mid, 42], show: false, layer: 5, eyes: "you" };
    script.push({ page: s.pages - 11, note: say, do: { words: { show: true, size: 0.2, how: "cut" } } }, { page: s.pages - 10, do: { words: { size: 1, how: "spring", for: 5 } } });
  }
  return { name: name.trim().slice(0, 40) || s.title, line: from.trim() ? `Drawn by ${from.trim().slice(0, 20)}.` : BY_HAND, pages: s.pages, style: "ink", ink: "#1b1b22", table: p.table, cover: { color: p.cover, who: "me", page: 1 }, scene, cast, script };
}
export const check = (recipe) => judge(animate(parseRecipe(recipe)));
