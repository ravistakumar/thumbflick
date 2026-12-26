// The in-between drawings. The script says who goes where on which page. This works out where every part is on every page:
// easing, arcs, winding up, squash and stretch, loose parts that swing after the rest, and steps that don't slide.
import { trace, bounds } from "./shapes.js";
import { WIDE, HIGH } from "./recipe.js";

// A frame of measurement: [a, b, c, d, e, f] sends a point [x, y] to [a x + c y + e, b x + d y + f].
export const apply = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
export const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export const invert = (m) => { const d = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
const shift = (x, y) => [1, 0, 0, 1, x, y], spin = (deg) => { const a = (-deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; }, scale = (x, y) => [x, 0, 0, y, 0, 0];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, wave = (u) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u, 0, 1));

// How far along a move is, from 0 to 1, after the share u of its pages. Some go a little back first, or a little too far.
export function ease(how, u) {
  if (u <= 0) return 0; if (u >= 1) return 1;
  switch (how) {
    case "steady": case "walk": case "hop": case "jump": return u;
    case "start": case "fall": return u * u;
    case "stop": return 1 - (1 - u) ** 2;
    case "snap": return u < 0.3 ? -0.1 * Math.sin((Math.PI / 2) * (u / 0.3)) : u < 0.75 ? lerp(-0.1, 1.08, wave((u - 0.3) / 0.45)) : lerp(1.08, 1, wave((u - 0.75) / 0.25));
    case "spring": return 1 - Math.exp(-5 * u) * Math.cos(u * 4 * Math.PI) * (1 - u ** 6);
    case "bounce": { const hop = (a, b, h) => 1 - h * 4 * ((u - a) / (b - a)) * (1 - (u - a) / (b - a)); return u < 0.45 ? (u / 0.45) ** 2 : u < 0.78 ? hop(0.45, 0.78, 0.26) : hop(0.78, 1, 0.07); }
    case "cut": return 1;
    default: return wave(u);
  }
}
// What each mood does to the eyes and the mouth.
const FACE = { lid: 0, tilt: 0, low: 0, big: 1, pupil: 1, curve: 0.3, open: 0, wide: 1, side: 0, teeth: 0 };
export const FACES = {
  calm: {}, smile: { curve: 1.1, wide: 1.05 }, happy: { low: 0.3, curve: 1, open: 0.35, wide: 1.1 }, laugh: { lid: 0.38, low: 0.62, curve: 1, open: 0.95, wide: 1.25 }, smug: { lid: 0.48, low: 0.16, curve: 0.75, wide: 0.9, side: 0.6 },
  bored: { lid: 0.52, curve: -0.05, wide: 0.9 }, sleepy: { lid: 0.76, curve: 0.05, open: 0.12, wide: 0.5 }, asleep: { lid: 1, curve: 0.3, wide: 0.6 }, sad: { lid: 0.18, tilt: -22, curve: -0.9 }, angry: { lid: 0.32, tilt: 26, curve: -0.8, wide: 1.05 },
  shock: { big: 1.28, pupil: 0.55, curve: 0, open: 1, wide: 0.62 }, scared: { big: 1.18, pupil: 0.45, tilt: -10, curve: -0.7, open: 0.4, wide: 1.15, teeth: 1 }, strain: { lid: 0.34, low: 0.36, tilt: 18, curve: -0.35, open: 0.4, wide: 1.25, teeth: 1 },
  blow: { lid: 0.3, low: 0.1, curve: 0, open: 0.5, wide: 0.32 }, chew: { low: 0.25, curve: 0.15, open: 0.1, wide: 0.7, side: 0.5 },
};
const LOOKS = { you: [0, 0], left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };
const STEP = 1 / 6; // springs are worked out six times per page

export function animate(book) {
  const cast = book.cast.map((a, index) => {
    const parts = new Map(a.parts.map((p) => [p.name, { ...p, art: p.shapes.map(trace) }])), has = (kind) => a.parts.some((p) => p.shapes.some((s) => s.shape === kind));
    for (const p of parts.values()) if (p.limb) { const rest = bow([0, 0], sub(p.limb.to, local0(a, p)), p.limb.bend); p.root = local0(a, p); p.long = length(rest); p.end = heading(rest); p.outer = sub(p.limb.to, p.root); } else { const b = bounds(points(p.art)); p.outer = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
    for (const p of parts.values()) p.size = p.art.length ? bounds(points(p.art)) : null; // measured once, because everybody asks for it all the time
    const all = a.parts.flatMap((p) => { const o = local0(a, p), q = parts.get(p.name), at = q.limb ? p.limb.to : o; return [...points(q.art).map((v) => [v[0] + at[0], v[1] + at[1]]), ...(q.limb ? [o, at] : [])]; }), box = bounds(all);
    return { ...a, index, parts, box, legs: a.parts.filter((p) => p.limb?.leg).map((p) => p.name), alive: has("eye"), tracks: {}, first: Infinity };
  });
  const by = new Map(cast.map((a) => [a.name, a])), camera = { tracks: {} };
  const add = (o, key, step) => (o.tracks[key] ??= []).push(step), when = (m, p, page) => ({ from: page, long: (m.for ?? p.for ?? 6), how: m.how ?? p.how ?? "soft" });
  for (const b of book.script) {
    for (const a of cast) {
      const p = Object.hasOwn(b.do, a.name) ? b.do[a.name] : null; if (!p) continue; const t = when(p, p, b.page), quick = { ...t, long: Math.min(t.long, 3), how: t.how === "cut" ? "cut" : "soft" }, plainly = ["fall", "bounce", "jump", "hop", "walk"].includes(t.how) ? { ...t, how: "soft" } : t;
      const seen = a.first < Infinity;
      if (p.at || p.with) { if (!seen) a.first = b.page; add(a, "at", { ...t, ...(!seen && { long: 0 }), to: p.with ? { with: p.with, by: p.at ?? [0, 0] } : { point: p.at }, arc: p.arc, hops: p.hops }); }
      if (p.turn !== undefined) add(a, "turn", { ...plainly, how: ["jump", "hop", "fall", "bounce"].includes(t.how) ? "steady" : plainly.how, to: p.turn }); if (p.size) add(a, "size", { ...plainly, to: p.size }); if (p.flip !== undefined) add(a, "flip", { ...quick, to: p.flip ? -1 : 1 });
      if (p.show !== undefined) { add(a, "show", { from: b.page, long: 0, how: "cut", to: p.show ? 1 : 0 }); } if (p.layer !== undefined) add(a, "layer", { from: b.page, long: 0, how: "cut", to: p.layer });
      if (p.eyes) add(a, "eyes", { ...quick, long: Math.min(2, t.long), to: p.eyes }); if (p.mood) add(a, "mood", { ...quick, to: p.mood }); if (p.shake !== undefined) add(a, "shake", { from: b.page, long: t.long || 6, amount: p.shake });
      for (const [n, m] of Object.entries(p.parts ?? {})) { const w = when(m, p, b.page), soft = ["fall", "jump", "hop", "walk"].includes(w.how) ? { ...w, how: "soft" } : w; for (const k of ["turn", "move", "size", "reach", "bend"]) if (m[k] !== undefined) add(a, `${n}.${k}`, { ...soft, to: m[k] }); if (m.show !== undefined) add(a, `${n}.show`, { from: b.page, long: 0, how: "cut", to: m.show ? 1 : 0 }); }
    }
    if (b.camera) { const c = b.camera, t = when(c, c, b.page); if (c.at) add(camera, "at", { ...t, to: c.at }); if (c.zoom) add(camera, "zoom", { ...t, to: c.zoom }); if (c.shake !== undefined) add(camera, "shake", { from: b.page, long: t.long || 6, amount: c.shake }); }
  }

  // The value of one track at time t. A new move starts from wherever the old one is, so nothing ever jumps by accident.
  const track = (o, key, t, base, read, mix) => {
    const l = o.tracks[key] ?? []; let n = 0, i = 0; while (n < l.length && !(t < l[n].from || (t === l[n].from && l[n].long > 0))) { if (t >= l[n].from + l[n].long) i = n; n++; }
    let v = base; for (; i < n; i++) { const s = l[i], e = s.long ? ease(s.how, (t - s.from) / s.long) : 1; v = e === 1 ? read(s.to) : mix(v, read(s.to), e); } return v;
  };
  const number = (o, key, t, base) => track(o, key, t, base, (v) => v, lerp), two = (o, key, t, base) => track(o, key, t, base, (v) => v, (a, b, e) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]);
  const shaking = (o, t) => { let d = 0; for (const s of o.tracks.shake ?? []) { const u = (t - s.from) / s.long; if (u >= 0 && u < 1) d += s.amount * (Math.floor(t) % 2 ? 1 : -1) * (1 - u * 0.7); } return d; };

  const busy = new Set(), known = new Map(); let now = -1; // who is being worked out, and what is known already at this moment
  // Where somebody stands: { x, y, turn, crouch, lift }. "with" follows a part of somebody else.
  function place(a, t, springs) {
    let v = { x: WIDE / 2, y: 8, turn: 0 }, crouch = 0, step = null, fly = false;
    for (const s of a.tracks.at ?? []) {
      if (t < s.from || (t === s.from && s.long > 0)) break; step = null; fly = false;
      let to; if (s.to.with) { const [n, p] = s.to.with.split("."); if (busy.has(n)) continue; const m = grip(by.get(n), p, t, springs), q = apply(m, s.to.by); to = { x: q[0], y: q[1], turn: (-Math.atan2(m[1] * Math.sign(m[0] * m[3] - m[1] * m[2] || 1), m[0] * Math.sign(m[0] * m[3] - m[1] * m[2] || 1)) * 180) / Math.PI }; } else to = { x: s.to.point[0], y: s.to.point[1], turn: 0 };
      const u = s.long ? clamp((t - s.from) / s.long, 0, 1) : 1; if (u >= 1) { v = to; if (s.how === "walk" && s.long && a.legs.length && t < s.from + s.long + 2) step = { s, u: 1 }; continue; }
      const e = ease(s.how, u), was = v; let ex = e, ey = e;
      if (s.how === "bounce") ex = 1 - (1 - u) ** 1.6; if (s.how === "fall") ex = u;
      if (s.how === "jump") { const low = clamp(2.5 / s.long, 0.12, 0.34), w = clamp((u - low) / (1 - low), 0, 1), top = Math.max(was.y, to.y) + (s.arc ?? 10); fly = w > 0; crouch = u < low ? Math.sin((Math.PI * u) / low / 1.35) : 0; const h0 = top - was.y, h1 = top - to.y, k = Math.sqrt(h0) / (Math.sqrt(h0) + Math.sqrt(h1) || 1); v = { x: lerp(was.x, to.x, w), y: w < k ? top - h0 * (1 - w / k) ** 2 : top - h1 * ((w - k) / (1 - k || 1)) ** 2, turn: lerp(was.turn, to.turn, w) }; continue; }
      v = { x: lerp(was.x, to.x, ex), y: lerp(was.y, to.y, ey), turn: lerp(was.turn, to.turn, clamp(e, 0, 1)) };
      if (s.how === "hop") { const n = s.hops ?? Math.max(1, Math.round(Math.hypot(to.x - was.x, to.y - was.y) / 12)), w = (u * n) % 1; v.y += (s.arc ?? 5) * 4 * w * (1 - w); }
      else if (s.how === "walk") { step = { s, u, x0: was.x, x1: to.x }; } else if (s.arc) v.y += s.arc * 4 * clamp(e, 0, 1) * (1 - clamp(e, 0, 1));
    }
    return { ...v, crouch, step, fly };
  }
  // The steps of a walk: each foot stands still on the ground while the other one swings past it.
  function pace(a, s) { if (s.pace) return s.pace; const w = place(a, s.from, null), x1 = s.to.point ? s.to.point[0] : w.x, d = x1 - w.x, reach = Math.max(4, ...a.legs.map((n) => a.parts.get(n).long)), n = clamp(Math.round(Math.abs(d) / (reach * 0.8)), 2, Math.max(2, Math.floor(s.long / 2.2))); return (s.pace = { x0: w.x, d, n, reach }); }
  function foot(a, leg, s, t) { // how far this foot is from where it would be in the standing pose: [along the ground, up]
    const { x0, d, n, reach } = pace(a, s), phase = ((t - s.from) / s.long) * n, body = clamp(phase, 0, n) / n * d, side = a.legs.indexOf(leg) % 2, plant = (i) => (i < 0 ? 0 : i >= n - 1 ? d : (clamp(i + 1.5, 0, n) / n) * d);
    let last = -1, now = null; for (let i = side; i <= n + 1; i += 2) { const k = i >= n ? (t - s.from - s.long) / 2 : phase - i; if (k >= 1) last = i; else if (k > 0) { now = [i, k]; break; } else break; }
    const at = now ? lerp(plant(last), plant(now[0]), wave(now[1])) : plant(last), up = now && Math.abs(plant(last) - plant(now[0])) > 0.01 ? Math.sin(Math.PI * now[1]) * reach * 0.22 : 0; return [at - body, up];
  }
  const jelly = (a, t, springs) => springs?.get(a.name)?.[Math.round((t - 1) / STEP)] ?? null;
  function root(a, t, springs) {
    const v = place(a, t, springs), s = two(a, "size", t, [1, 1]), f = number(a, "flip", t, 1), j = jelly(a, t, springs), up = v.step && v.step.u < 1 ? Math.abs(Math.sin(((t - v.step.s.from) / v.step.s.long) * pace(a, v.step.s).n * Math.PI)) * pace(a, v.step.s).reach * 0.07 : 0;
    let tall = 1 - v.crouch * 0.3 * (0.35 + a.soft * 0.65); if (j) tall *= j.tall; if (a.alive) tall *= 1 + 0.014 * Math.sin((t / 14 + a.index * 0.37) * 2 * Math.PI);
    const wide = tall ** -0.7, fx = Math.abs(f) < 0.5 ? 0.5 * (f < 0 ? -1 : 1) : f, lean = j ? j.lean : 0, rock = v.step && v.step.u < 1 ? Math.sin(((t - v.step.s.from) / v.step.s.long) * pace(a, v.step.s).n * Math.PI) * 3 : 0;
    const m = mul(mul(mul(shift(v.x + shaking(a, t), v.y + up), shift(...a.pivot)), spin(number(a, "turn", t, 0) + v.turn + rock)), shift(-a.pivot[0], -a.pivot[1]));
    return { fly: v.fly, m: mul(mul(m, [1, 0, lean, 1, 0, 0]), scale(s[0] * fx * wide, s[1] * tall)), step: v.step, facing: fx, up: up / (s[1] * tall || 1) };
  }
  // All parts of somebody at time t. Every part hangs on a point of the part it belongs to, so nothing can come apart.
  function figure(a, t, springs) {
    if (t !== now) { known.clear(); now = t; } const key = `${a.name}|${springs ? 1 : 0}|${[...busy].sort().join("|")}`; if (known.has(key)) return known.get(key);
    busy.add(a.name); const r = root(a, t, springs), back = invert(r.m), done = new Map(), sway = jelly(a, t, springs)?.sway;
    const make = (name) => {
      if (done.has(name)) return done.get(name); const p = a.parts.get(name), parent = p.on === null ? { frame: r.m, tip: null } : make(p.on), move = two(a, `${name}.move`, t, [0, 0]), size = two(a, `${name}.size`, t, [1, 1]), turn = number(a, `${name}.turn`, t, 0) + (sway?.[name] ?? 0);
      const joint = parent.limb ? [p.at[0] + move[0], p.at[1] + move[1]] : [p.at[0] + move[0], p.at[1] + move[1]], at = apply(parent.frame, joint); let out;
      if (!p.limb) out = { part: p, frame: mul(mul(mul(parent.frame, shift(...joint)), spin(turn)), scale(...size)), joint: at, parent: p.on, show: !p.hidden };
      else {
        const s = apply(back, at), rest = p.outer, bend = number(a, `${name}.bend`, t, p.limb.bend); let end = track(a, `${name}.reach`, t, polar(rest), (v) => polar(sub(goal(a, v, s, r, t, springs, p), s)), swing);
        end = [end[0] * Math.cos(end[1]), end[0] * Math.sin(end[1])]; if (turn) { const q = apply(spin(turn), end); end = q; }
        if (p.limb.leg && r.step) { const [dx, dy] = foot(a, name, r.step.s, t); end = [end[0] + dx / (r.m[0] || 1), end[1] + dy - r.up]; }
        const far = Math.hypot(...end), most = p.long * 2.4 * Math.max(...size); if (far > most) end = [(end[0] * most) / far, (end[1] * most) / far];
        const line = bow([0, 0], end, bend, p.long * size[1]), curve = line.map((q) => [q[0] + s[0], q[1] + s[1]]), tilt = p.limb.leg ? 0 : ((p.end - heading(line)) * 180) / Math.PI, tip = [s[0] + end[0], s[1] + end[1]];
        out = { part: p, limb: true, frame: mul(mul(mul(r.m, shift(...tip)), spin(tilt)), scale(...size)), curve: curve.map((q) => apply(r.m, q)), thick: p.limb.thick * size[0] * Math.sqrt(Math.abs(r.m[0] * r.m[3] - r.m[1] * r.m[2])) * clamp(p.long / (Math.hypot(...end) || 1), 0.6, 1) ** 0.5, joint: at, parent: p.on, show: !p.hidden, far: far > most * 1.02, short: far - most };
      }
      const show = track(a, `${name}.show`, t, out.show ? 1 : 0, (v) => v, lerp) > 0.5; out.show = show && (parent.show ?? true); done.set(name, out); return out;
    };
    for (const p of a.parts.keys()) make(p); busy.delete(a.name); const out = { root: r.m, fly: r.fly, facing: r.facing, parts: done }; known.set(key, out); return out;
  }
  // Where a limb ends, in the measures of its owner: a point, or the near side of somebody else.
  function goal(a, v, s, r, t, springs, p) {
    if (v === "rest") return [s[0] + p.outer[0], s[1] + p.outer[1]]; if (Array.isArray(v)) return v;
    const [n, part] = v.split("."), o = by.get(n), c = middle(o, part, t, springs), from = apply(r.m, s), d = Math.hypot(c.at[0] - from[0], c.at[1] - from[1]) || 1, u = [(from[0] - c.at[0]) / d, (from[1] - c.at[1]) / d], edge = Math.min(d * 0.9, 1 / Math.hypot(u[0] / (c.w || 1), u[1] / (c.h || 1))); return apply(invert(r.m), [c.at[0] + u[0] * edge, c.at[1] + u[1] * edge]);
  }
  function middle(o, part, t, springs) {
    if (part && !busy.has(o.name) && busy.size < 3) { const f = figure(o, t, springs).parts.get(part), p = f.part, b = p.size; if (!b) return { at: [f.frame[4], f.frame[5]], w: p.limb.thick / 2, h: p.limb.thick / 2 }; return { at: apply(f.frame, [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]), w: ((b[2] - b[0]) / 2) * Math.hypot(f.frame[0], f.frame[1]), h: ((b[3] - b[1]) / 2) * Math.hypot(f.frame[2], f.frame[3]) }; }
    if (busy.has(o.name)) return { at: [WIDE / 2, HIGH / 2], w: 1, h: 1 };
    const m = root(o, t, springs).m, b = o.box; return { at: apply(m, [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]), w: ((b[2] - b[0]) / 2) * Math.hypot(m[0], m[1]), h: ((b[3] - b[1]) / 2) * Math.hypot(m[2], m[3]) };
  }
  function grip(o, part, t, springs) { if (!part || busy.size >= 3) { busy.add(o.name); const m = root(o, t, springs).m; busy.delete(o.name); return m; } return figure(o, t, springs).parts.get(part).frame; }

  // Springs. A soft body lags behind when it speeds up and squashes when it is stopped, and loose parts swing on.
  const springs = new Map(), count = Math.round((book.pages - 1) / STEP) + 1;
  for (const a of cast) {
    const loose = [...a.parts.values()].filter((p) => p.loose > 0), rows = [], tall = Math.max(4, a.box[3] - a.box[1]), pos = [], flying = [], joints = loose.map(() => []); let q = [0, 0], w = [0, 0]; const st = loose.map(() => ({ o: 0, v: 0 }));
    for (let i = -2; i < count; i++) { const t = Math.max(1, 1 + i * STEP), f = loose.length ? figure(a, t, null) : root(a, t, null), m = f.root ?? f.m; pos.push([m[4], m[5]]); flying.push(f.fly); loose.forEach((p, k) => { const x = f.parts.get(p.name), par = p.on === null ? m : f.parts.get(p.on).frame, tip = p.limb ? x.curve.at(-1) : apply(x.frame, p.outer), d = [tip[0] - x.joint[0], tip[1] - x.joint[1]]; joints[k].push({ at: x.joint, d, flip: Math.sign(m[0] * m[3] - m[1] * m[2]) || 1, angle: Math.atan2(par[1], par[0]) }); }); }
    const start = Math.max(0, Math.round((a.first - 1) / STEP));
    for (let i = 0; i < count; i++) {
      const pull = (l) => (i <= start + 1 ? [0, 0] : [0, 1].map((k) => (l(i + 2)[k] - 2 * l(i + 1)[k] + l(i)[k]) / STEP)); // change of speed, in mm per page
      const p = pull((n) => pos[n]), big = Math.hypot(...p) > 30 ? 30 / Math.hypot(...p) : 1; if (p[1] > 0 && flying[i + 2] && !flying[i]) p[1] *= -0.5; // pushing off stretches the body, landing squashes it
      for (const k of [0, 1]) { w[k] += -p[k] * big - (1.15 * 1.15 * q[k] + 2 * 0.3 * 1.15 * w[k]) * STEP; q[k] += w[k] * STEP; }
      const sway = {}; loose.forEach((o, k) => { const j = joints[k], g = pull((n) => j[n].at), cap = Math.min(1, 25 / (Math.hypot(...g) || 1)), d = j[i + 2].d, r = Math.max(3, Math.hypot(...d)), s = st[k], spun = i > start + 1 ? ((x) => Math.atan2(Math.sin(x), Math.cos(x)))(j[i + 2].angle - j[i + 1].angle) - ((x) => Math.atan2(Math.sin(x), Math.cos(x)))(j[i + 1].angle - j[i].angle) : 0; // pushes on the loose part
        s.v += -((d[0] * g[1] - d[1] * g[0]) * cap) / (r * r) - clamp(spun / STEP, -0.8, 0.8) * 0.8 - (0.95 * 0.95 * s.o + 2 * 0.22 * 0.95 * s.v) * STEP; s.o += s.v * STEP; s.o = clamp(s.o, -1.4, 1.4); sway[o.name] = (-s.o * 180) / Math.PI * o.loose * j[i + 2].flip; });
      rows.push({ tall: clamp(1 + (a.soft * 0.75 * q[1]) / tall, 0.6, 1.4), lean: clamp((a.soft * 0.6 * q[0]) / tall, -0.45, 0.45), sway });
    }
    springs.set(a.name, rows);
  }

  // One page: everybody who can be seen, from back to front.
  const blend = (a, b, e) => Object.fromEntries(Object.keys(FACE).map((k) => [k, lerp(a[k], b[k], e)]));
  const spotOf = (v, n) => { if (Array.isArray(v)) return v; const [who, part] = v.split("."); return middle(by.get(who), part, n, springs).at; };
  function page(n) {
    const actors = cast.filter((a) => n >= a.first && number(a, "show", n, 1) > 0.5).map((a) => {
      const f = figure(a, n, springs), mood = track(a, "mood", n, { ...FACE }, (v) => ({ ...FACE, ...FACES[v] }), blend);
      if (a.alive && mood.lid < 0.6) { const k = (n + a.index * 9 + 7) % 23; if (k < 2 && n > 3 && !(a.tracks.mood ?? []).some((s) => Math.abs(n - s.from) < 5) && !(a.tracks.eyes ?? []).some((s) => Math.abs(n - s.from) < 4)) mood.lid = 1; }
      const eye = [...f.parts.values()].flatMap((p) => p.part.shapes.filter((s) => s.shape === "eye").map((s) => apply(p.frame, s.at))), mid = eye.length ? [0, 1].map((k) => eye.reduce((s, e) => s + e[k], 0) / eye.length) : [f.root[4], f.root[5]];
      const gaze = track(a, "eyes", n, [0, 0], (v) => { if (LOOKS[v]) return LOOKS[v]; const [who, part] = v.split("."), c = middle(by.get(who), part, n, springs).at, d = [c[0] - mid[0], c[1] - mid[1]], far = Math.hypot(...d) || 1, k = Math.min(1, far / 9) / far; return [d[0] * k, d[1] * k]; }, (x, y, e) => [lerp(x[0], y[0], e), lerp(x[1], y[1], e)]);
      const was = n > a.first ? place(a, n - 1, springs) : null, now = place(a, n, springs), cut = (a.tracks.at ?? []).some((s) => (s.long === 0 || s.how === "cut") && s.from > n - 1 && s.from <= n + 1);
      return { name: a.name, actor: a, layer: number(a, "layer", n, 0), ...f, mood, gaze, speed: was && !cut ? [now.x - was.x, now.y - was.y] : [0, 0] };
    }).sort((a, b) => a.layer - b.layer || a.actor.index - b.actor.index);
    const zoom = clamp(number(camera, "zoom", n, 1), 1, 4), at = two(camera, "at", n, [WIDE / 2, HIGH / 2]), sh = shaking(camera, n), cx = clamp(at[0], WIDE / 2 / zoom, WIDE - WIDE / 2 / zoom), cy = clamp(at[1], HIGH / 2 / zoom, HIGH - HIGH / 2 / zoom);
    const fx = book.script.flatMap((b, i) => (b.fx ?? []).map((e, k) => ({ ...e, seed: i * 7 + k, u: (n - b.page) / e.for, from: b.page })).filter((e) => e.u >= 0 && e.u < 1)).map((e) => ({ ...e, point: spotOf(e.at, ["zzz", "smoke", "hearts"].includes(e.kind) ? n : e.from), ...(e.to && { goal: spotOf(e.to, n) }), ...(e.kind === "smoke" && !Array.isArray(e.at) && { trail: [0, 1, 2, 3, 4].map((i) => spotOf(e.at, Math.min(n, e.from + (i * 0.08) * e.for))) }) }));
    return { number: n, actors, fx, view: [zoom, 0, 0, zoom, WIDE / 2 - cx * zoom + sh, HIGH / 2 - cy * zoom + sh * 0.6] };
  }
  const pages = Array.from({ length: book.pages }, (_, i) => page(i + 1));
  return { book, cast, pages };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], points = (art) => art.flatMap((t) => [...t.polys.flat(), ...t.lines.flatMap((l) => l.points)]);
const polar = (v) => [Math.hypot(...v), Math.atan2(v[1], v[0])];
const swing = (a, b, e) => { let d = b[1] - a[1]; d = Math.atan2(Math.sin(d), Math.cos(d)); return [Math.max(0, lerp(a[0], b[0], e)), a[1] + d * e]; };
// Where a part is joined, before anything moves, measured from its owner's feet.
export function local0(a, p) { let at = [...p.at], q = p, k = 0; while (q.on !== null && k++ < 9) { q = a.parts.find((x) => x.name === q.on); const o = q.limb ? q.limb.to : q.at; at = [at[0] + o[0], at[1] + o[1]]; if (q.limb) break; } return at; }
const length = (l) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0), heading = (l) => Math.atan2(l.at(-1)[1] - l.at(-3)[1], l.at(-1)[0] - l.at(-3)[0]);
// A limb is a hose from a to b. It bows out by "bend", and by more when the ends come closer than it is long.
function bow(a, b, bend, long = 0) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, slack = long > d ? Math.sqrt(0.19 * (long * long - d * d)) : 0, side = bend < 0 ? -1 : 1, h = long ? slack * side : bend, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, c = [(a[0] + b[0]) / 2 + nx * h * 2, (a[1] + b[1]) / 2 + ny * h * 2];
  return Array.from({ length: 15 }, (_, i) => { const t = i / 14, u = 1 - t; return [0, 1].map((k) => u * u * a[k] + 2 * u * t * c[k] + t * t * b[k]); });
}
