// "Draw your own": a sheet of paper for your finger, and then a story, a place and a few words for whoever you drew.
import { PAD, MOST, COLORS, STORIES, PLACES, shapesOf, standing, bookOf, check, writable } from "../core/doodle.js";
const HINT = { draw: "Draw somebody, add eyes.", story: "What happens to it?", place: "Where is it?", words: "Write something in it." }, TABS = { draw: ["✏️", "Draw"], story: ["🎬", "Story"], place: ["🌼", "Place"], words: ["💬", "Words"] }, TOOLS = { shape: ["⬤", "Body"], line: ["〰", "Line"], eye: ["👀", "Eyes"], mouth: ["👄", "Mouth"] };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, press = (b, label, on) => { b.setAttribute("aria-label", label); b.title = label; b.setAttribute("aria-pressed", String(on)); return b; }, FAT = 1.7;

// Paints marks on a canvas that is turned so that up is up.
function sketch(x, marks) {
  x.lineCap = x.lineJoin = "round"; const run = (l, shut) => { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); if (shut) x.closePath(); }, oval = (a, b, c, d, fill) => { x.beginPath(); x.ellipse(a, b, c / 2, d / 2, 0, 0, 7); x.fillStyle = fill; x.fill(); };
  for (const m of marks) {
    if (m.kind === "eye") { const [a, b] = m.at, s = m.size; oval(a, b, s + 0.9, s + 0.9, "#1b1b22"); oval(a, b, s, s, "#ffffff"); oval(a, b, s * 0.5, s * 0.5, "#1b1b22"); oval(a + s * 0.09, b + s * 0.1, s * 0.15, s * 0.15, "#ffffff"); }
    else if (m.kind === "mouth") { const [a, b] = m.at, s = m.size; x.beginPath(); x.moveTo(a - s / 2, b + s * 0.1); x.quadraticCurveTo(a, b - s * 0.36, a + s / 2, b + s * 0.1); x.strokeStyle = "#7a1f35"; x.lineWidth = 0.9; x.stroke(); }
    else if (m.points.length < 2) oval(...m.points[0], FAT, FAT, m.color);
    else if (m.kind === "shape") { run(m.points, true); x.fillStyle = m.color; x.strokeStyle = "#1b1b22"; x.lineWidth = 0.9; x.fill(); x.stroke(); }
    else { run(m.points); x.strokeStyle = m.color; x.lineWidth = m.thick; x.stroke(); }
  }
}
// A tiny picture of a drawing, for its button.
export function tiny(marks, side = 96) {
  const c = document.createElement("canvas"), x = c.getContext("2d"), p = marks.flatMap((m) => m.points ?? [[m.at[0] - m.size / 2, m.at[1] - m.size / 2], [m.at[0] + m.size / 2, m.at[1] + m.size / 2]]), [x0, x1, y0, y1] = [[0, Math.min], [0, Math.max], [1, Math.min], [1, Math.max]].map(([i, f]) => f(...p.map((q) => q[i]))), k = (side - 14) / Math.max(4, x1 - x0, y1 - y0);
  c.width = c.height = side; x.setTransform(k, 0, 0, -k, side / 2 - ((x0 + x1) / 2) * k, side / 2 + ((y0 + y1) / 2) * k); sketch(x, marks); return c;
}

export function drawingRoom({ box, pad, show, say, hint }) {
  const x = pad.getContext("2d"), blank = () => ({ marks: [], story: "hop", place: "meadow", name: "", words: "", from: "" }); let now = blank(), tab = "draw", tool = "shape", color = "green", going = null, open = false, later;
  // Draws what is on the paper: the same shapes that end up in the book.
  function paint() {
    if (!open || pad.hidden) return; const w = pad.clientWidth, h = pad.clientHeight, dots = Math.min(2, devicePixelRatio || 1); if (!w) return; pad.width = Math.round(w * dots); pad.height = Math.round(h * dots); const k = pad.width / PAD[0];
    x.setTransform(k, 0, 0, -k, 0, pad.height);
    sketch(x, [...now.marks, ...(going ? [going] : [])]);
    if (!now.marks.length && !going) { x.setLineDash([1.2, 1.6]); x.strokeStyle = "#9a9aa2"; x.lineWidth = 0.35; x.beginPath(); x.ellipse(24, 19, 10, 11, 0, 0, 7); x.stroke(); x.setLineDash([]); }
  }
  const spot = (e) => { const r = pad.getBoundingClientRect(); return [Math.max(0.5, Math.min(PAD[0] - 0.5, ((e.clientX - r.left) / r.width) * PAD[0])), Math.max(0.5, Math.min(PAD[1] - 0.5, (1 - (e.clientY - r.top) / r.height) * PAD[1]))]; };
  const room = () => now.marks.length < MOST.marks && shapesOf(now.marks).reduce((n, s) => n + (s.points?.length ?? 0), 0) < MOST.points;
  pad.addEventListener("pointerdown", (e) => {
    if (going || (e.pointerType === "mouse" && e.button)) return; e.preventDefault(); if (!room()) { say("The paper is full. Undo something first."); return; } const at = spot(e);
    if (tool === "eye" || tool === "mouth") { now.marks.push({ kind: tool, at, size: tool === "eye" ? 6.4 : 8.5 }); paint(); bar(); return; }
    pad.setPointerCapture(e.pointerId); going = { kind: tool, color: COLORS[color], thick: FAT, points: [at], id: e.pointerId }; paint();
  });
  pad.addEventListener("pointermove", (e) => { if (going?.id !== e.pointerId) return; for (const q of e.getCoalescedEvents?.() ?? [e]) { const p = spot(q), l = going.points.at(-1); if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.18) going.points.push(p); } paint(); });
  const lift = (e) => { if (going?.id !== e.pointerId) return; const { id, ...m } = going; going = null; now.marks.push(m); if (now.marks.length === 1 && m.kind === "shape") tool = "eye"; paint(); draw(); };
  pad.addEventListener("pointerup", lift); pad.addEventListener("pointercancel", lift); addEventListener("resize", () => paint());

  const undo = () => { now.marks.pop(); if (!now.marks.length) tool = "shape"; paint(); draw(); }, bar = () => { const u = box.querySelector(".undo"); if (u) u.disabled = !now.marks.length; };
  function play(at) { const r = bookOf(now), j = check(r); if (!j.works) { say("This one moves too fast to follow. Try another story."); return false; } show(r, at); return true; }
  const pick = (list, key) => el("div", { className: "row pics" }, ...Object.entries(list).map(([k, s]) => { const b = press(el("button", { className: "pick" }, el("span", { textContent: s.icon }), el("small", { textContent: s.name })), s.name, now[key] === k); if (s.scene) b.style.setProperty("--light", s.scene.color); b.onclick = () => { const was = now[key]; now[key] = k; if (!play()) now[key] = was; draw(); }; return b; }));
  const field = (key, what, most) => { const i = el("input", { type: "text", maxLength: most, value: now[key], placeholder: what, autocomplete: "off", enterKeyHint: "done" }); i.setAttribute("aria-label", what); i.onkeydown = (e) => { if (e.key === "Enter") i.blur(); }; i.oninput = () => { clearTimeout(later); later = setTimeout(() => settle(i, key), 700); }; i.onchange = () => { clearTimeout(later); settle(i, key); }; return i; };
  function settle(i, key) { const v = i.value.trim(); if (v === now[key]) return; if (key === "words" && !writable(v)) { say("Letters, numbers and simple signs only, no emoji."); return; } now[key] = v; if (open) play(key === "words" ? "end" : "cover"); }
  const rows = {
    draw: () => { const tools = el("div", { className: "row tools" }, ...Object.entries(TOOLS).map(([k, [icon, name]]) => { const b = press(el("button", { className: "tool" }, el("span", { textContent: icon }), el("small", { textContent: name })), name, tool === k); if (k === "shape" || k === "line") b.firstChild.style.color = COLORS[color]; b.onclick = () => { tool = k; draw(); }; return b; })), u = el("button", { className: "tool undo", disabled: !now.marks.length, onclick: undo }, el("span", { textContent: "↶" }), el("small", { textContent: "Undo" })); u.setAttribute("aria-label", "Undo"); tools.append(u);
      return [tools, el("div", { className: "row colors" }, ...Object.entries(COLORS).map(([k, c]) => { const b = press(el("button", { className: "color" }), k, color === k); b.style.background = c; b.onclick = () => { color = k; if (tool !== "shape" && tool !== "line") tool = "line"; draw(); }; return b; }))]; },
    story: () => [pick(STORIES, "story")], place: () => [pick(PLACES, "place")], words: () => [el("div", { className: "row names" }, el("label", {}, "At the end", field("words", "HAPPY BIRTHDAY", 24)), el("label", {}, "On the cover", field("name", "Its name", 40), "by", field("from", "you", 20)))],
  };
  function draw() {
    hint(HINT[tab]); pad.hidden = tab !== "draw"; document.body.classList.toggle("drawing", tab === "draw"); const keep = box.querySelector(".pics")?.scrollLeft ?? 0, tabs = el("div", { className: "tabs" }); tabs.setAttribute("role", "tablist");
    for (const [k, [icon, name]] of Object.entries(TABS)) { const b = el("button", {}, el("span", { textContent: icon }), name); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(tab === k)); b.onclick = () => go(k); tabs.append(b); }
    box.replaceChildren(tabs, el("div", { className: `tray ${tab}` }, ...rows[tab]())); const l = box.querySelector(".pics"); if (l) l.scrollLeft = keep; paint();
  }
  function go(k) { const i = box.querySelector("input:focus"); i?.blur(); if (k !== "draw" && !standing(now.marks)) { say("Draw somebody first."); return; } const from = tab; tab = k; draw(); if (k !== "draw" && from === "draw") play(); }
  return {
    start(old) { now = old ? structuredClone(old) : blank(); tab = "draw"; tool = now.marks.length ? "line" : "shape"; open = true; box.hidden = false; draw(); },
    get tab() { return tab; }, next() { go(tab === "draw" ? "story" : tab); }, paint,
    // Gives the finished book and the drawing behind it, or null when the paper is empty.
    done() { box.querySelector("input:focus")?.blur(); clearTimeout(later); open = false; box.hidden = pad.hidden = true; document.body.classList.remove("drawing"); going = null; return standing(now.marks) ? { recipe: bookOf(now), drawing: structuredClone(now) } : null; },
  };
}
