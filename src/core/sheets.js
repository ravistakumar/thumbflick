// The printed sheets in real size. Ten pages fit on one sheet, two next to each other and five below each other, on A4 and on Letter.
// The order is worked out so that you can cut a whole stack of sheets at once and put the piles on top of each other, without sorting.
import { leaf, count, MARGIN, PAGE } from "./leaf.js";
import { WIDE, HIGH } from "./recipe.js";
export const ACROSS = 2;
export const DOWN = 5;
export const SHEET = [190, 262]; // the printed area, in mm
export const ORIGIN = [1, 4]; // the top left corner of the first page
export const sheetCount = (film) => count(film) / (ACROSS * DOWN);
export const pileName = (c) => "ABCDEFGHIJ"[c];
// The page at place c (in reading order) of sheet s. Both count from 0.
export const leafAt = (film, s, c) => c * sheetCount(film) + s;

const f = (v) => String(Math.round(v * 100) / 100), line = (l) => l.map((p, i) => `${i ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join("");
export const svgItems = (items) => items.map((i) => (i.polys ? `<path d="${i.polys.map((l) => `${line(l)}Z`).join("")}" fill="${i.fill ?? "none"}"${i.line ? ` stroke="${i.line}" stroke-width="${f(i.wide)}"` : ""}${i.a < 1 ? ` opacity="${f(i.a)}"` : ""}/>` : `<path d="${line(i.path)}" fill="none" stroke="${i.color}" stroke-width="${f(i.wide)}"${i.a < 1 ? ` opacity="${f(i.a)}"` : ""}/>`)).join("");
// One page as a drawing, with its top left corner at [x, y].
export function leafSvg(film, i, x = 0, y = 0, k = 1) {
  const l = leaf(film, i), part = (dx, w, color, items) => `<svg x="${f(x + dx * k)}" y="${f(y)}" width="${f(w * k)}" height="${f(HIGH * k)}" viewBox="0 0 ${w} ${HIGH}"><rect width="${w}" height="${HIGH}" fill="${color}"/><g transform="matrix(1 0 0 -1 0 ${HIGH})" stroke-linecap="round" stroke-linejoin="round">${svgItems(items)}</g></svg>`;
  return part(0, MARGIN, l.paper, l.margin) + part(MARGIN, WIDE, l.ground, l.picture);
}
// The lines to cut along. They run from edge to edge of the printed area.
export const cuts = () => ({ x: Array.from({ length: ACROSS + 1 }, (_, i) => ORIGIN[0] + i * PAGE[0]), y: Array.from({ length: DOWN + 1 }, (_, i) => ORIGIN[1] + i * PAGE[1]) });
export function sheetSvg(film, s) {
  const total = sheetCount(film), { x, y } = cuts(), cells = Array.from({ length: ACROSS * DOWN }, (_, c) => { const px = x[c % ACROSS], py = y[Math.floor(c / ACROSS)], n = leafAt(film, s, c); return `<g data-leaf="${n}" data-x="${px}" data-y="${py}">${leafSvg(film, n, px, py)}<text x="${px + 3}" y="${py + 6}" font-size="3.4" font-weight="700" fill="${n === 0 || n === count(film) - 1 ? "#fff" : "#85858e"}">${pileName(c)}</text></g>`; }).join("");
  const mark = (d) => `<path d="${d}" stroke="#fff" stroke-width=".5" stroke-opacity=".7"/><path d="${d}" stroke="#1b1b22" stroke-width=".18" stroke-dasharray="1.6 1.2"/>`, low = y.at(-1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SHEET[0]} ${SHEET[1]}" width="${SHEET[0]}mm" height="${SHEET[1]}mm" font-family="'Avenir Next', 'Segoe UI', system-ui, sans-serif">${cells}<g fill="none">${x.map((v) => mark(`M${v} 0V${low + 3.4}`)).join("")}${y.map((v) => mark(`M0 ${v}H${SHEET[0]}`)).join("")}</g><text x="3" y="${low + 7}" font-size="3.4" font-weight="700" fill="#1b1b22">Sheet ${s + 1} of ${total}. Cut along the dashes.</text><path d="M137 ${low + 4.4}v2.6h50v-2.6" fill="none" stroke="#1b1b22" stroke-width=".35"/><text x="134" y="${low + 7}" font-size="3.2" text-anchor="end" fill="#1b1b22">This must be 5 cm long:</text></svg>`;
}
export const allSheets = (film) => Array.from({ length: sheetCount(film) }, (_, s) => sheetSvg(film, s));

// Small drawings for the page with the steps.
const INK = "#1b1b22", GO = "#c5f04a", box = (x, y, w, h, fill = "#fff", more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${INK}" stroke-width=".7" stroke-linejoin="round" ${more}/>`, path = (d, fill = "none", w = 0.7, more = "") => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`, say = (x, y, t, size = 5, a = "middle") => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="${a}" fill="${INK}">${t}</text>`;
const arrow = (d, tip, turn) => path(d, "none", 1.1) + `<path d="M0 0L-3.6 -2.2V2.2Z" fill="${INK}" transform="translate(${tip}) rotate(${turn})"/>`, frame = (body) => `<svg viewBox="0 0 60 40" width="54mm" height="36mm" font-family="'Avenir Next', 'Segoe UI', system-ui, sans-serif">${body}</svg>`;
const clip = (x, y) => path(`M${x} ${y}l11 2.4v9.2l-11 2.4z`, "#3a3a44") + path(`M${x + 1} ${y + 3}h-7a1.6 1.6 0 0 0 -1.6 1.6v4.8a1.6 1.6 0 0 0 1.6 1.6h7`, "none", 0.9);
export function stepDrawings(film) {
  const total = sheetCount(film);
  const stack = [4, 3, 2, 1, 0].slice(-Math.min(5, total)).map((i) => box(14 + i * 4, 3 + i * 1.6, 22, 30)).join("") + [1, 2, 3, 4].map((i) => path(`M14 ${3 + i * 6}h22`, "none", 0.3)).join("") + path("M25 3v30", "none", 0.3) + `<circle cx="25" cy="18" r="5.6" fill="${GO}" stroke="${INK}" stroke-width=".7"/>` + say(25, 20, "1", 6);
  const cut = [2, 1, 0].map((i) => box(6 + i * 1.2, 4 + i * 1.2, 27, 32)).join("") + [1, 2, 3, 4].map((i) => path(`M2 ${4 + i * 6.4}h36`, "none", 0.45, 'stroke-dasharray="1.6 1.2"')).join("") + path("M19.5 1v38", "none", 0.45, 'stroke-dasharray="1.6 1.2"') + [11, 26].map((x) => `<path d="M${x} 34.4h6v4.4h-6z" fill="${INK}"/>`).join("") + path("M41 37V9", "none", 2.6) + path("M41 37L54 8", "none", 1.6) + path("M52.4 11.6L55.6 4.4", "none", 3.4) + `<circle cx="41" cy="37" r="1.9" fill="${GO}" stroke="${INK}" stroke-width=".7"/>`;
  const piles = ["A", "B", "C"].map((t, i) => `${[2, 1, 0].map((k) => box(18 + k * 0.6, 3 + i * 12.4 + k * 1.1, 24, 7.4)).join("")}<path d="M18 ${3 + i * 12.4}h6v7.4h-6z" fill="${GO}"/>${say(21, 8.4 + i * 12.4, t, 5)}`).join("") + arrow("M49 6C54 14 54 24 49 32", "48.6 33", 125) + say(12, 20, "1", 0.01);
  const tap = `<g transform="translate(6 8)">${Array.from({ length: 9 }, (_, i) => path(`M${2} ${i * 2}H${36 + i * 1.3}`, "none", 1)).join("")}</g>` + path("M42.6 4L55.4 27L60 24.4L47.2 1.4Z", GO, 1.1) + arrow("M30 33h12", "44 33", 0) + say(18, 35, "tap", 5);
  const bind = [3, 2, 1, 0].map((i) => box(16 + i * 0.9, 9 + i * 0.9, 38, 21)).join("") + `<path d="M26.4 9.4h27.2v20.2h-27.2z" fill="${GO}"/>` + clip(13, 12.4) + path("M26.2 9v21", "none", 0.4);
  const flip = `<g transform="translate(4 0)">${path("M6 12h34v20H6z", "#fff")}<path d="M15 12.4h24.6v19.2H15z" fill="${GO}"/>${path("M14 12C15 4 20 1.6 24 2V21C20 21 15 24 14 32Z", "#fff")}${clip(2, 15)}${path("M52 38C48 32 45 28 38 26.4C34.6 25.6 34.4 21.4 38 21.2C46 21 52 25 56 31", "#ffd9b8")}${path("M37.6 23.6C36 23.4 36 25.4 37.8 25.6", "none", 0.5)}</g>`;
  return [stack, cut, piles, tap, bind, flip].map(frame);
}
export function steps(film) {
  const s = sheetCount(film), thick = Math.round(count(film) * 0.2);
  return [
    ["Print and stack", `Print the ${s} sheets at 100% on thick paper, 160 g/m² or a little more. Check the 5 cm line on sheet 1. Put the sheets on a stack in order, with sheet 1 on top.`],
    ["Cut the whole stack", "Put two small clips on the bottom edge, one under each column. With a paper cutter, make the 3 long cuts down first. Then cut across, from the top. Only scissors? Cut one sheet at a time, the last sheet first, and drop every card on the pile with its letter. Sharp blades are a job for a grown-up."],
    ["Pile up, no sorting", "Every card has a small letter in its corner. Now you have ten piles, A to J. Put A on top of B, that on top of C, and so on. The numbers run from 1 to the end, with the cover on top."],
    ["Make a slope", "Hold the cards loosely, and tap the picture side against a book that leans over them a little. Now the cover is the shortest and the last page sticks out most, and your thumb catches them one by one."],
    ["Clamp it", `Push a big binder clip, 32 mm or wider, over the white edge. It does the job of staples or glue, because ${count(film)} cards are about ${thick} mm thick, and that's too much for a normal stapler. A strong rubber band works for a start.`],
    ["Flip it", "Hold the clip in your left hand. Bend the pages back with your right thumb, and let them slip off, about 12 a second. Too fast? Press harder."],
  ];
}
