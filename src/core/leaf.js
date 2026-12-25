// One paper page of the book: the bound margin with its number, and the picture. Number 0 is the cover, and the last one is the back.
import { paint, person, looks, mixColor } from "./draw.js";
import { letters } from "./font.js";
import { bounds } from "./shapes.js";
import { WIDE, HIGH } from "./recipe.js";
export const MARGIN = 22; // the part that the clip and your other hand cover, in mm
export const PAGE = [MARGIN + WIDE, HIGH]; // 94 by 50 mm
export const dark = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return r * 0.3 + g * 0.59 + b * 0.11 < 150; };
export const words = (text, x, y, w, h, color) => { const l = letters(text, w, h); return l.strokes.map(([x0, y0, x1, y1]) => ({ who: "words", path: [[x + x0, y + y0], [x + x1, y + y1]], color, wide: l.thick })); };
const slab = (x0, y0, x1, y1, fill) => ({ who: "paper", polys: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]], fill });
export const count = (film) => film.book.pages + 2;

export function leaf(film, i) {
  const { book } = film, last = count(film) - 1;
  if (i > 0 && i < last) {
    const grey = "#9a9aa2"; // where the staples go, and the page number
    return { paper: "#ffffff", ground: book.scene.color, picture: paint(film, i), margin: [...words(String(i), 11, 7, 9, 5, "#55555e"), { who: "mark", path: [[8, 15], [8, 21]], color: grey, wide: 0.35 }, { who: "mark", path: [[8, 29], [8, 35]], color: grey, wide: 0.35 }] };
  }
  const color = book.cover.color, ink = dark(color) ? "#ffffff" : "#1b1b22", spine = mixColor(color, "#000000", 0.22), out = [slab(MARGIN, 0, PAGE[0], HIGH, color)], margin = [slab(0, 0, MARGIN, HIGH, spine), ...words("thumbflick", 11, 5, 16, 3, dark(spine) ? "#ffffff" : "#1b1b22")];
  if (i === last) return { paper: spine, ground: color, margin, picture: moved([...words("The end", MARGIN + WIDE / 2, 31, 54, 11, ink), ...(book.line ? words(book.line, MARGIN + WIDE / 2, 15, 58, 9, ink) : [])], -MARGIN, 0) };
  let at = film.pages[book.cover.page - 1].actors.find((a) => a.name === book.cover.who) ?? film.pages.flatMap((p) => p.actors).find((a) => a.name === book.cover.who);
  const drawn = []; if (at) person({ ...at, speed: [0, 0] }, looks(book), drawn); const b = bounds(drawn.flatMap((d) => d.polys?.flat() ?? d.path)), box = [MARGIN + 39, 4, MARGIN + 69, 46], k = drawn.length ? Math.min((box[2] - box[0]) / Math.max(1, b[2] - b[0]), (box[3] - box[1]) / Math.max(1, b[3] - b[1])) : 1;
  out.push(...moved(drawn, (box[0] + box[2]) / 2 - ((b[0] + b[2]) / 2) * k, (box[1] + box[3]) / 2 - ((b[1] + b[3]) / 2) * k, k), ...words(book.name, MARGIN + 20.5, 29, 33, 27, ink), ...words("Flip it", MARGIN + 11, 6, 13, 3.2, ink), { who: "words", path: [[MARGIN + 20, 6], [MARGIN + 30, 6]], color: ink, wide: 0.7 }, { who: "words", path: [[MARGIN + 27.6, 8], [MARGIN + 30, 6], [MARGIN + 27.6, 4]], color: ink, wide: 0.7 });
  return { paper: spine, ground: color, margin, picture: moved(out, -MARGIN, 0) };
}
const moved = (items, x, y, k = 1) => items.map((i) => { const to = (l) => l.map((p) => [p[0] * k + x, p[1] * k + y]); return { ...i, ...(i.polys ? { polys: i.polys.map(to) } : { path: to(i.path) }), ...(i.wide && { wide: i.wide * k }) }; });
