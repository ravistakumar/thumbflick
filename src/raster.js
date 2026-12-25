// Paints drawings into a PNG file without a browser. This is how an AI can look at its own cartoon.
import zlib from "node:zlib";
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function capsule([x0, y0], [x1, y1], r) { const a = Math.atan2(y1 - y0, x1 - x0), n = Math.max(3, Math.min(10, Math.ceil(r))), out = []; for (let i = 0; i <= n; i++) { const t = a - Math.PI / 2 + (i / n) * Math.PI; out.push([x1 + r * Math.cos(t), y1 + r * Math.sin(t)]); } for (let i = 0; i <= n; i++) { const t = a + Math.PI / 2 + (i / n) * Math.PI; out.push([x0 + r * Math.cos(t), y0 + r * Math.sin(t)]); } return out; }
const area = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a; }, same = (l) => (area(l) < 0 ? l.slice().reverse() : l);
export class Canvas {
  constructor(w, h, color) { this.w = w; this.h = h; this.W = w * 2; this.H = h * 2; this.px = Buffer.alloc(this.W * this.H * 3); const c = hex(color); for (let i = 0; i < this.px.length; i++) this.px[i] = c[i % 3]; }
  fill(polys, color, a = 1, box = [0, 0, this.w, this.h]) {
    const c = hex(color), [bx0, by0, bx1, by1] = box.map((v) => Math.round(v * 2)); let top = Infinity, low = -Infinity; for (const l of polys) for (const p of l) { if (p[1] < top) top = p[1]; if (p[1] > low) low = p[1]; }
    for (let j = Math.max(by0, Math.floor(top * 2)); j <= Math.min(by1 - 1, low * 2); j++) {
      const y = (j + 0.5) / 2, hits = []; for (const l of polys) for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; if (p[1] <= y !== q[1] <= y) hits.push([p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]), q[1] > p[1] ? 1 : -1]); }
      hits.sort((u, v) => u[0] - v[0]); let turns = 0; for (let i = 0; i < hits.length - 1; i++) { turns += hits[i][1]; if (turns) for (let x = Math.max(bx0, Math.round(hits[i][0] * 2)), end = Math.min(bx1, Math.round(hits[i + 1][0] * 2)); x < end; x++) { const at = (j * this.W + x) * 3; for (let k = 0; k < 3; k++) this.px[at + k] = a < 1 ? this.px[at + k] * (1 - a) + c[k] * a : c[k]; } }
    }
  }
  // Paints the things from draw.js: k dots per millimetre, with the bottom left corner of the picture at [x, y].
  paint(items, k, x, y, box) {
    const to = (l) => l.map((p) => [x + p[0] * k, y - p[1] * k]), line = (l, w, color, a, closed) => { const r = (w * k) / 2, caps = []; for (let i = closed ? 0 : 1; i < l.length; i++) caps.push(same(capsule(l[(i || l.length) - 1], l[i], r))); this.fill(caps, color, a, box); };
    for (const i of items) if (i.polys) { const p = i.polys.map(to).map(same); if (i.line && i.under) for (const l of p) line(l, i.wide, i.line, i.a, true); if (i.fill) this.fill(p, i.fill, i.a, box); if (i.line && !i.under) for (const l of p) line(l, i.wide, i.line, i.a, true); } else { const l = to(i.path); line(l.length > 1 ? l : [l[0], l[0]], i.wide, i.color, i.a, false); }
  }
  png() {
    const { w, h, W, px } = this, rows = Buffer.alloc((w * 3 + 1) * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let c = 0; c < 3; c++) { const at = (j * 2 * W + i * 2) * 3 + c; rows[j * (w * 3 + 1) + 1 + i * 3 + c] = (px[at] + px[at + 3] + px[at + W * 3] + px[at + W * 3 + 3]) >> 2; }
    const chunk = (type, body) => { const b = Buffer.concat([Buffer.from(type), body]), out = Buffer.alloc(b.length + 8); out.writeUInt32BE(body.length); b.copy(out, 4); let crc = 0xffffffff; for (const v of b) { crc ^= v; for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1; } out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, b.length + 4); return out; };
    const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
  }
}
