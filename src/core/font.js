// Block letters made of straight strokes, on a grid four wide and six high.
const G = {
  A: "0,0 2,6 4,0|0.7,2 3.3,2", B: "0,0 0,6|0,6 2,6|2,6 3.7,6 3.7,4.6 3.7,3.2 2,3.2|0,3.2 2,3.2|2,3.2 4,3.2 4,1.6 4,0 2,0|2,0 0,0", C: "4,1.2 3.6,0 2,0 0,0 0,3 0,6 2,6 3.6,6 4,4.8", D: "0,0 0,6|0,6 1.6,6|1.6,6 4,6 4,3 4,0 1.6,0|1.6,0 0,0", E: "4,0 0,0 0,6 4,6|0,3 3,3", F: "0,0 0,6 4,6|0,3 3,3", G: "3.9,4.9 3.5,6 2,6 0,6 0,3 0,0 2,0 4,0 4,2.7|4,2.7 2.4,2.7", H: "0,0 0,6|4,0 4,6|0,3 4,3", I: "2,0 2,6", J: "0,1.8 0,0 4,0 4,6", K: "0,0 0,6|4,6 0,2.5|1.3,3.6 4,0", L: "0,6 0,0 4,0", M: "0,0 0,6 2,3 4,6 4,0", N: "0,0 0,6 4,0 4,6", O: "2,0 0,0 0,3 0,6 2,6 4,6 4,3 4,0 2,0", P: "0,0 0,6|0,6 2,6|2,6 4,6 4,4.2 4,2.4 2,2.4|2,2.4 0,2.4", Q: "2,0 0,0 0,3 0,6 2,6 4,6 4,3 4,0 2,0|2.5,1.5 4.2,-0.2", R: "0,0 0,6|0,6 2,6|2,6 4,6 4,4.4 4,2.8 2,2.8|2,2.8 0,2.8|2.1,2.8 4,0", S: "0,1.1 0.4,0 2,0 4,0 4,1.6 4,2.9 2,3.1 0.2,3.3 0.2,4.5 0.2,6 2,6 3.4,6 3.8,5", T: "2,0 2,6|0,6 4,6", U: "0,6 0,0 4,0 4,6", V: "0,6 2,0 4,6", W: "0,6 0.9,0 2,4 3.1,0 4,6", X: "0,0 4,6|0,6 4,0", Y: "0,6 2,3 4,6|2,3 2,0", Z: "0,6 4,6 0,0 4,0",
  0: "2,0 0.2,0 0.2,3 0.2,6 2,6 3.8,6 3.8,3 3.8,0 2,0", 1: "0.8,4.8 2,6 2,0|0.8,0 3.2,0", 2: "0,5 1,6 3,6 4,5 4,4 0,0 4,0", 3: "0,5 1,6 3,6 4,5 4,4 3,3 1.5,3|3,3 4,2 4,1 3,0 1,0 0,1", 4: "3,0 3,6 0,2 4,2", 5: "3.7,6 0.4,6|0.4,6 0.2,3.2|0.2,3.2 1,3.9 2,3.9 4,3.9 4,2 4,0 2,0 0.4,0 0,1.1", 6: "4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2.5 3,3.5 0,3.5", 7: "0,6 4,6 1.5,0", 8: "1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3 1,3 0,2 0,1 1,0 3,0 4,1 4,2 3,3", 9: "0,1 1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,3.5 1,2.5 4,2.5",
  "!": "2,6 2,2|2,0 2,0", "?": "0,5 1,6 3,6 4,5 4,4 2,2.8 2,2|2,0 2,0", "-": "0.8,3 3.2,3", ".": "2,0 2,0", ",": "2.2,0.2 1.7,-1", ":": "2,1 2,1|2,4 2,4", "'": "2,6 2,4.8", '"': "1.2,6 1.2,4.8|2.8,6 2.8,4.8", "&": "4,0 1,4 1,5.3 2,6 3,5.3 3,4.3 0,2 0,1 1,0 2.5,0 4,2", "+": "2,1.2 2,4.8|0.2,3 3.8,3", "/": "0.6,0 3.4,6", "(": "2.8,6 1.6,4.5 1.6,1.5 2.8,0", ")": "1.2,6 2.4,4.5 2.4,1.5 1.2,0", "#": "1.2,0.6 1.6,5.4|2.6,0.6 3,5.4|0.2,2 3.8,2|0.4,4 4,4", "%": "0.4,0 3.6,6|0.8,5 0.8,5|3.2,1 3.2,1", "=": "0.4,2 3.6,2|0.4,4 3.6,4", "♥": "2,0 0,3.5 0,5 1,6 2,5 3,6 4,5 4,3.5 2,0",
};
// These are drawn with round corners.
const ROUND = new Set("BCDGJOPQRSU0235689&?()♥");
function round(p) { // cuts the corners off, three times
  for (let k = 0; k < 3; k++) { const out = [p[0]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; if (i > 1) out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); if (i < p.length - 1) out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } out.push(p.at(-1)); p = out; }
  return p;
}
const NARROW = { I: 0.2, "!": 0.4, ".": 0.4, ",": 0.8, ":": 0.4, "'": 0.4, "(": 1.4, ")": 1.4, 1: 2.4, "-": 2.4, '"': 1.7 };
// Accents sit above the letter, and the cedilla hangs below it.
const MARKS = { "\u0300": "1.2,8.4 2.4,7.4", "\u0301": "2.8,8.4 1.6,7.4", "\u0302": "0.9,7.3 2,8.4 3.1,7.3", "\u0303": "0.7,7.5 1.5,8.2 2.5,7.5 3.3,8.2", "\u0304": "0.9,7.7 3.1,7.7", "\u0306": "0.9,8.3 2,7.4 3.1,8.3", "\u0307": "2,7.8 2,7.8", "\u0308": "1,7.8 1,7.8|3,7.8 3,7.8", "\u030a": "2,7.2 1.4,7.8 2,8.4 2.6,7.8 2,7.2", "\u030b": "1.6,8.4 0.8,7.4|3.2,8.4 2.4,7.4", "\u030c": "0.9,8.4 2,7.3 3.1,8.4", "\u0327": "2,0 2.3,-1 1.5,-1.4", "\u0328": "3,0 2.7,-1 3.5,-1.3" };
const SPECIAL = { ß: "SS", Æ: "AE", Œ: "OE", Ø: "O", Đ: "D", Ł: "L", Þ: "TH", "’": "'", "‘": "'", "“": '"', "”": '"', "–": "-", "—": "-", "…": "...", "❤": "♥", "\ufe0f": "", "¡": "!", "¿": "?", _: "-", "*": "", "~": "-", ";": "," };
export const clean = (s) => [...String(s).replace(/\\n/g, "\n").toUpperCase()].map((c) => SPECIAL[c] ?? c).join("").normalize("NFD");
// The characters in a text that can't be drawn.
export const unknown = (s) => [...new Set([...clean(s)].filter((c) => !G[c] && !MARKS[c] && !/\s/.test(c)))];
const width = (c) => (c === " " ? 1.8 : NARROW[c] ?? 4), GAP = 2;
const measure = (line) => [...line].reduce((a, c) => (MARKS[c] ? a : a + width(c) + GAP), -GAP);

function wrap(words, count) { // the most even way to break words into this many lines
  const n = words.length, cost = Array.from({ length: count + 1 }, () => new Array(n + 1).fill(Infinity)), from = cost.map((r) => r.map(() => 0)); cost[0][0] = 0;
  for (let k = 1; k <= count; k++) for (let j = k; j <= n; j++) for (let i = k - 1; i < j; i++) { const c = Math.max(cost[k - 1][i], measure(words.slice(i, j).join(" "))); if (c < cost[k][j]) { cost[k][j] = c; from[k][j] = i; } }
  const lines = []; for (let k = count, j = n; k > 0; k--) { lines.unshift(words.slice(from[k][j], j).join(" ")); j = from[k][j]; } return lines;
}
// Fits a text in a box without stretching it. Without line breaks of its own, it breaks where the letters come out biggest.
export function letters(text, w, h) {
  const t = clean(text).replace(/[^\S\n]+/g, " ").trim(), up = /[\u0300-\u030c]/.test(t) ? 2.6 : 0, row = 8.6 + up;
  const scale = (l) => Math.min(w / (Math.max(...l.map(measure)) + 1.1), h / (l.length * row - 1.4)), words = t.split(" ");
  let lines = t.split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { strokes: [], thick: 0, tall: 0 };
  if (lines.length === 1) for (let k = 2; k <= Math.min(7, words.length); k++) { const l = wrap(words, k); if (scale(l) > scale(lines) * 1.05) lines = l; }
  const s = scale(lines), high = lines.length * row - 1.4, strokes = [];
  lines.forEach((l, i) => {
    let x = -measure(l) / 2, last = 0; const y = high / 2 - i * row - 6.55 - up, put = (d, dx, soft) => { for (const run of d.split("|")) { const raw = run.split(" ").map((v) => v.split(",").map(Number)), p = soft && raw.length > 2 ? round(raw) : raw; for (let k = 1; k < p.length; k++) strokes.push([(p[k - 1][0] + dx) * s, (p[k - 1][1] + y) * s, (p[k][0] + dx) * s, (p[k][1] + y) * s]); } };
    for (const c of l) { if (MARKS[c]) { put(MARKS[c], last); continue; } last = x - (4 - width(c)) / 2; if (G[c]) put(G[c], last, ROUND.has(c)); x += width(c) + GAP; }
  });
  return { strokes, thick: s * 1.15, tall: s * 6 };
}
