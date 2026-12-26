// Paints one page of the book on a canvas.
import { leaf, MARGIN, PAGE } from "../core/leaf.js";
export function strokes(x, items) {
  x.lineCap = x.lineJoin = "round";
  const trace = (l, shut) => { l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); if (shut) x.closePath(); };
  for (const i of items) {
    x.globalAlpha = i.a ?? 1; x.beginPath();
    if (i.polys) { for (const l of i.polys) trace(l, true); const edge = () => { x.strokeStyle = i.line; x.lineWidth = i.wide; x.stroke(); }; if (i.line && i.under) edge(); if (i.fill) { x.fillStyle = i.fill; x.fill(); } if (i.line && !i.under) edge(); }
    else { trace(i.path); const [a, b] = i.path; if (i.path.length === 2 && a[0] === b[0] && a[1] === b[1]) x.lineTo(a[0] + 0.001, a[1]); /* a canvas leaves out a line without any length, such as the dot of a "!" */ x.strokeStyle = i.color; x.lineWidth = i.wide; x.stroke(); }
  }
  x.globalAlpha = 1;
}
// k dots per millimetre, with the top left corner of the page at [left, top].
export function pagePicture(x, film, n, k, left = 0, top = 0) {
  const l = leaf(film, n), [w, h] = PAGE, part = (from, wide, color, items) => { x.save(); x.beginPath(); x.rect(left + from * k, top, wide * k, h * k); x.clip(); x.fillStyle = color; x.fillRect(left + from * k, top, wide * k, h * k); x.translate(left + from * k, top + h * k); x.scale(k, -k); strokes(x, items); x.restore(); };
  part(0, MARGIN, l.paper, l.margin); part(MARGIN, w - MARGIN, l.ground, l.picture);
}
