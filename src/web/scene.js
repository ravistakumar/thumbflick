// Draws the paper book in 3D with plain WebGL: a stack of cards under a binder clip, a thumb, and pages that bend and flick over.
// Measures are in centimetres: x to the right from the bound edge, y up along the page, z up from the table.
import { pagePicture } from "./ink.js";
import { PAGE } from "../core/leaf.js";

const VS = `#version 300 es
in vec3 at; in vec2 uv; in vec3 normal; uniform mat4 see, sun; out vec2 vuv; out vec3 vn, vs, vp;
void main() { gl_Position = see * vec4(at, 1.); vuv = uv; vn = normal; vp = at; vec4 s = sun * vec4(at, 1.); vs = s.xyz * .5 + .5; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec2 vuv; in vec3 vn, vs, vp; uniform sampler2D art; uniform sampler2DShadow shade; uniform vec3 color, eye, light; uniform float kind, ghost; out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 n = normalize(vn), c = color; bool back = dot(n, eye - vp) < 0.; if (back) n = -n; float a = 1.;
  if (kind > .5 && kind < 1.5) { c = back ? mix(vec3(.985, .98, .97), texture(art, vuv, 3.).rgb, .07) : texture(art, vuv).rgb; }
  if (kind > 1.5 && kind < 2.5) { vec4 t = texture(art, vuv); a = t.a; if (a < .5) discard; c = t.rgb / a; }
  if (kind > 2.5 && kind < 3.5) { float line = abs(fract(vuv.y) - .5) * 2.; c = mix(vec3(.74, .73, .72), vec3(.98, .975, .96), smoothstep(.05, .7, line)); }
  float lit = max(0., dot(n, light)), free = 0., turn = hash(gl_FragCoord.xy) * 6.283; vec3 p = vs; p.z -= .0014 + .004 * (1. - lit);
  for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + .5) / 12.) * .007, q = float(i) * 2.4 + turn; free += texture(shade, vec3(p.xy + r * vec2(cos(q), sin(q)), p.z)); } free /= 12.;
  if (kind > 3.5) { o = vec4(c * mix(.70, 1., free) * (1. - .10 * smoothstep(10., 34., length(vp.xy - vec2(5., 2.5)))), 1.); return; }
  float shine = kind < .5 ? pow(max(0., dot(reflect(-light, n), normalize(eye - vp))), 24.) * .5 * free : 0.;
  o = vec4(min(vec3(1.), c * (mix(.66, .74, free) + .32 * lit * free) + shine), ghost);
}`;
const DS = `#version 300 es
precision highp float; in vec2 vuv; uniform sampler2D art; uniform float kind, ghost; void main() { if (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > ghost * ghost) discard; if (kind > 1.5 && kind < 2.5 && texture(art, vuv).a < .5) discard; }`;
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const mix = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const look = (eye, to, up) => { const z = unit(sub(eye, to)), x = unit(cross(up, z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]; };
const LIGHT = unit([0.34, 0.3, 0.9]), MAP = 2048, LONG = PAGE[0] / 10, TALL = PAGE[1] / 10, HOLD = 1.35, PARTS = 18, THICK = 0.022, BASE = 0.04;
const step = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); }, rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

// The side view of one page: points [x, z] and the way each point faces. f is how far it has turned, from 0 to 1.
export function bend(f, over, lift, z) {
  const out = [[0, z, 0]], turned = over * (1 - (1 - f) ** 1.7); let x = 0, y = z;
  for (let i = 1; i <= PARTS; i++) {
    const s = ((i - 0.5) / PARTS) * LONG, u = Math.max(0, (s - HOLD) / (LONG - HOLD)), a = f > 0 ? turned * step(u * 4.6 + 0.12) + Math.cos(Math.PI * f) * Math.sin(Math.PI * Math.min(1, f * 1.15)) * (u - 0.35) * 1.5 + f * 0.28 * u : lift * step((u - 0.45) / 0.55);
    x += (Math.cos(a) * LONG) / PARTS; y += (Math.sin(a) * LONG) / PARTS; out.push([x, y, a]);
  }
  return out;
}

// The picture for the back of a page that has turned: its own if it is still kept, or else any page of this book. Never one left over from the last book.
export const kept = (pool, n) => pool.find((p) => p.n === n) ?? pool.find((p) => p.n >= 0);
export class Scene {
  constructor(canvas) {
    this.canvas = canvas; const gl = (this.gl = canvas.getContext("webgl2", { antialias: true, alpha: false, preserveDrawingBuffer: true })); if (!gl) throw new Error("no webgl");
    const make = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } ["at", "uv", "normal"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    this.main = make(FS); this.dark = make(DS); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); [[3, 0], [2, 12], [3, 20]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });
    this.map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, MAP, MAP); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.map, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.sharp = gl.getExtension("EXT_texture_filter_anisotropic"); this.pool = []; this.pad = document.createElement("canvas"); this.pen = this.pad.getContext("2d"); this.hand = this.picture(glove()); this.turns = [];
  }
  picture(c, id = this.gl.createTexture()) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, id); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); if (this.sharp) gl.texParameterf(gl.TEXTURE_2D, this.sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); return id; }
  show(film) { this.film = film; this.last = film.book.pages + 1; this.turns = Array(this.last + 1).fill(0); this.pool.forEach((p) => (p.n = -1)); }
  // Only a few pages are kept as pictures. The one that was not used for the longest time makes room.
  page(n) {
    const wide = Math.max(480, Math.min(1504, Math.round((this.dots ?? 900) / 94) * 94)); let p = this.pool.find((q) => q.n === n && q.wide === wide); this.clock = (this.clock ?? 0) + 1;
    if (!p) { if (this.pool.length < 10) { p = {}; this.pool.push(p); } else p = this.pool.reduce((a, b) => (a.used < b.used ? a : b)); this.pad.width = wide; this.pad.height = Math.round((wide * PAGE[1]) / PAGE[0]); pagePicture(this.pen, this.film, n, wide / PAGE[0]); p.id = this.picture(this.pad, p.id); p.n = n; p.wide = wide; }
    p.used = this.clock; return p.id;
  }
  // pos is the page on top: 0 is the cover. Every page follows it with its own small delay, so a quick riffle shows several in the air.
  move(pos, dt) { this.turns.forEach((f, i) => { const goal = Math.min(1, Math.max(0, pos - i)); this.turns[i] = f + Math.max(-dt * 10, Math.min(dt * 10, goal - f)); }); }
  settle(pos) { this.turns = this.turns.map((_, i) => Math.min(1, Math.max(0, pos - i))); }
  camera(area, w, h, sway, close, dots) {
    const narrow = close || area[2] - area[0] < 640 * dots, x0 = narrow ? 1.5 - 3.6 * (1 - (this.turns[0] ?? 0)) : -3.2, x1 = narrow ? 9.75 : 10.9, box = [[x0, 0, 0], [x1, 0, 0], [x0, 5, 1], [x1, 5, 1], [1.4, 5, 7.2]], to = [narrow ? 5.4 : 4, 2.6, 0.6], tilt = narrow ? 0.34 : 0.42, near = 1, far = 200, fov = 0.42;
    const see = (dist, dx, dy) => { const eye = [to[0] + Math.sin(sway) * dist * 0.5, to[1] - Math.sin(tilt) * dist, to[2] + Math.cos(tilt) * Math.cos(sway) * dist], t = 1 / Math.tan(fov / 2); return { eye, m: mix([t * (h / w), 0, 0, 0, 0, t, 0, 0, dx, dy, -(far + near) / (far - near), -1, 0, 0, (-2 * far * near) / (far - near), 0], look(eye, to, [0, 1, 0.3])) }; };
    const flat = (m, p) => { const q = [0, 1, 2, 3].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]); return [((q[0] / q[3] + 1) / 2) * w, ((1 - q[1] / q[3]) / 2) * h]; };
    const size = (d) => { const l = box.map((p) => flat(see(d, 0, 0).m, p)), x = l.map((p) => p[0]), y = l.map((p) => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
    let lo = 14, hi = 170; for (let i = 0; i < 18; i++) { const d = (lo + hi) / 2, b = size(d); if (b[2] - b[0] > area[2] - area[0] || b[3] - b[1] > area[3] - area[1]) lo = d; else hi = d; }
    const b = size(hi), dx = (area[0] + area[2] - b[0] - b[2]) / w, dy = (b[1] + b[3] - area[1] - area[3]) / h, v = see(hi, -dx, -dy); this.view = v; this.flat = (p) => flat(v.m, p); const l = this.flat([0, 0, 0]), r = this.flat([LONG, 0, 0]); this.dots = Math.hypot(r[0] - l[0], r[1] - l[1]) * 1.1; return v;
  }
  draw(pos, { area, dots = 1, table = "#b7e24a", sway = 0, rush = 0, thumb = 1, time = 0, close = false }) {
    const gl = this.gl, { width: w, height: h } = this.canvas, data = [], jobs = [], N = this.last + 1; this.camera(area.map((v) => v * dots), w, h, sway, close, dots);
    const add = (kind, color, art, f, ghost = 1) => { const from = data.length / 8; f(); jobs.push({ kind, color, art, ghost, from, n: data.length / 8 - from }); }, v = (x, y, z, s, t, n) => data.push(x, y, z, s, t, n[0], n[1], n[2]), quad = (a, b, c, d, uv, n = unit(cross(sub(b, a), sub(c, a)))) => { v(...a, ...uv[0], n); v(...b, ...uv[1], n); v(...c, ...uv[2], n); v(...a, ...uv[0], n); v(...c, ...uv[2], n); v(...d, ...uv[3], n); }, U = [[0, 1], [1, 1], [1, 0], [0, 0]];
    const cube = (x0, y0, z0, x1, y1, z1, k = 0) => { const r = [[0, 0], [0, 0], [0, k], [0, k]]; quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], r); quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], r); quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], r); quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], r); };
    const high = (i) => BASE + (N - i) * THICK, top = Math.max(0, this.turns.findIndex((f) => f < 0.999) + 0 || 0), first = this.turns.every((f) => f >= 0.999) ? this.last : top, low = Math.min(this.last, first + 9);
    add(4, rgb(table), null, () => quad([-70, -50, 0], [80, -50, 0], [80, 70, 0], [-70, 70, 0], U, [0, 0, 1]));
    add(3, [1, 1, 1], null, () => { cube(0, 0, BASE, LONG, TALL, high(low), N - low); });
    let tip = [LONG, high(first)];
    for (let i = 0; i <= low; i++) {
      const f = i === this.last ? 0 : this.turns[i], ahead = Math.max(0, i - Math.max(pos, first)), lift = (0.1 + 0.55 * rush) * Math.exp(-ahead / 2.6) * (i === this.last ? 0.3 : 1), over = 2.1 + Math.min(0.68, Math.max(0, pos - i) * 0.03), side = (l, ghost) => add(1, [1, 1, 1], f < 0.6 && i < first + 4 ? this.page(i) : (kept(this.pool, i)?.id ?? this.page(i)), () => { for (let k = 0; k < PARTS; k++) { const a = l[k], b = l[k + 1], na = [-Math.sin((a[2] + b[2]) / 2), 0, Math.cos((a[2] + b[2]) / 2)], nb = [-Math.sin((b[2] + (l[k + 2] ?? b)[2]) / 2), 0, Math.cos((b[2] + (l[k + 2] ?? b)[2]) / 2)], s = k / PARTS, t = (k + 1) / PARTS; v(a[0], 0, a[1], s, 1, na); v(b[0], 0, b[1], t, 1, nb); v(b[0], TALL, b[1], t, 0, nb); v(a[0], 0, a[1], s, 1, na); v(b[0], TALL, b[1], t, 0, nb); v(a[0], TALL, a[1], s, 0, na); } }, ghost), l = bend(f, over, lift, high(i)); if (f === 0 && i === Math.min(this.last, Math.max(first, Math.ceil(pos)))) tip = l[PARTS];
      // A page that flies past quickly is a blur, as it is for your eye. It is drawn a few times, each one see-through.
      if (f <= 0 || f >= 1 || rush < 0.05) side(l, 1); else for (let k = 0, n = 14, ghost = 1 - (1 - (0.995 - 0.5 * rush)) ** (1 / n); k < n; k++) side(bend(Math.min(0.995, Math.max(0.005, f + rush * 0.42 * (k / (n - 1) - 0.5))), over, lift, high(i)), ghost);
    }
    // The clip: a folded piece of black steel, and two wire handles.
    const z = BASE + N * THICK, y0 = 0.7, y1 = 4.3, jaw = 1.3, back = -1.05, up = z + 0.62;
    add(0, [0.1, 0.1, 0.12], null, () => { quad([jaw, y0, z + 0.05], [jaw, y1, z + 0.05], [back, y1, up], [back, y0, up], U); quad([back, y1, 0], [back, y0, 0], [back, y0, up], [back, y1, up], U); quad([back, y0, 0], [jaw, y0, z], [jaw, y0, z + 0.05], [back, y0, up], U); quad([jaw, y1, z], [back, y1, 0], [back, y1, up], [jaw, y1, z + 0.05], U); });
    add(0, [0.72, 0.73, 0.76], null, () => { const wire = (l, r = 0.06) => { for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = unit(sub(b, a)), s = unit(cross(d, [0, 0, 1])), t = cross(s, d), ring = (p, k) => { const q = (k / 6) * 2 * Math.PI; return p.map((c, j) => c + (s[j] * Math.cos(q) + t[j] * Math.sin(q)) * r); }; for (let k = 0; k < 6; k++) quad(ring(a, k), ring(b, k), ring(b, k + 1), ring(a, k + 1), U); } }, loop = (s) => [[0.9, 1.6 , 0.1], [-1.1, 1.75, 0.68], [-2.9, 1.95, 0.72], [-3.25, 2.2, 0.72], [-3.25, 2.8, 0.72], [-2.9, 3.05, 0.72], [-1.1, 3.25, 0.68], [0.9, 3.4, 0.1]].map((p) => [p[0], p[1], z + 0.02 + p[2] * s]); wire(loop(1)); });
    if (thumb > 0.01) { const j = Math.sin(time * 38) * 0.1 * rush, x = tip[0] - 0.62 + j - rush * 0.12 + (1 - thumb) * 9, y = 0.35 + j * 0.5, t = tip[1] + 0.07; add(2, [1, 1, 1], this.hand, () => quad([x, y - 3.5, t], [x + 8.4, y - 3.5, t - 0.02], [x + 8.4, y + 4.2, t - 0.02], [x, y + 4.2, t], U, [0, 0, 1])); }
    const sunEye = LIGHT.map((c, i) => c * 40 + [3, 2.5, 0][i]), S = 15, sun = mix([1 / S, 0, 0, 0, 0, 1 / S, 0, 0, 0, 0, -1 / 40, 0, 0, 0, -1, 1], look(sunEye, [3, 2.5, 0], [0, 1, 0]));
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const pass = (g, see) => { gl.useProgram(g.p); const u = g.u; gl.uniformMatrix4fv(u.see, false, see); if (u.sun) gl.uniformMatrix4fv(u.sun, false, sun); if (u.art) gl.uniform1i(u.art, 0); if (u.shade) gl.uniform1i(u.shade, 1); if (u.eye) gl.uniform3fv(u.eye, this.view.eye); if (u.light) gl.uniform3fv(u.light, LIGHT); for (const q of [...jobs.filter((j) => j.ghost === 1), ...jobs.filter((j) => j.ghost < 1)]) { if (g === this.dark && q.kind === 4) continue; if (g === this.main) { if (q.ghost < 1) gl.enable(gl.BLEND); else gl.disable(gl.BLEND); gl.depthMask(q.ghost === 1); } gl.uniform1f(u.ghost, q.ghost); gl.uniform1f(u.kind, q.kind); if (u.color) gl.uniform3fv(u.color, q.color); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.art ?? this.hand); gl.drawArrays(gl.TRIANGLES, q.from, q.n); } gl.disable(gl.BLEND); gl.depthMask(true); };
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame); gl.viewport(0, 0, MAP, MAP); gl.clear(gl.DEPTH_BUFFER_BIT); pass(this.dark, sun);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(...rgb(table), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.map); pass(this.main, this.view.m);
  }
}
// A cartoon glove with its thumb pointing left.
function glove() {
  const c = document.createElement("canvas"); c.width = 840; c.height = 770; const x = c.getContext("2d"); x.lineJoin = x.lineCap = "round"; x.strokeStyle = "#1b1b22"; x.fillStyle = "#ffffff"; x.lineWidth = 15;
  const shape = (d, fill = "#ffffff") => { const p = new Path2D(d); x.fillStyle = fill; x.fill(p); x.stroke(p); };
  shape("M560 330L835 300V690L560 640Z", "#1b1b22");
  shape("M300 330C300 250 380 215 470 235C560 245 610 270 625 320C650 420 650 560 610 640C540 690 400 690 330 640C270 600 280 420 300 330Z");
  shape("M300 440C235 440 215 520 285 535C225 550 230 625 300 628C270 660 300 700 360 690C420 690 440 640 420 600"); shape("M285 535C320 540 360 536 390 528M300 628C330 630 370 622 398 610", "#ffffff00");
  shape("M470 235C380 190 200 250 70 292C5 316 5 396 78 400C190 402 300 392 372 420C420 440 480 430 500 390");
  shape("M36 330C44 312 74 300 92 302C86 330 74 352 50 362C36 358 32 344 36 330Z", "#ffd9e6");
  shape("M600 262C650 262 668 300 668 460C668 620 655 672 606 676C590 600 590 340 600 262Z"); return c;
}
