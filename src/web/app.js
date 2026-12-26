import { parseRecipe, plain, RecipeError } from "../core/recipe.js";
import { animate } from "../core/motion.js";
import { judge } from "../core/report.js";
import { allSheets, steps, stepDrawings, sheetCount } from "../core/sheets.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { Scene } from "./scene.js";
import { wake, mute, isMuted, tape, flick, slap, ting, tune } from "./sound.js";
import { copyNow, send, shelfOf, chatTrip } from "./trip.js";
import { drawnBy } from "../core/doodle.js";
import { drawingRoom, tiny } from "./pad.js";
import { EXAMPLES } from "./examples.js";

const $ = (id) => document.getElementById(id), canvas = $("stage"), online = location.protocol.startsWith("http"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, RATE = 12;
let current = null, movie = null, scene = null, problems = [], failed = null, link = "", film = null;
let pos = 0, goal = 0, run = null, held = null, rush = 0, clock = 0, wait = 0, shown = "", thumb = 1, making = false, gift = false, guest = false, tip = "", was = null;

function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3200); }
const copy = async (value, done) => toast((await copyNow(value)) ? done : "Your browser didn't allow copying."), kept = shelfOf("thumbflick");
function trouble(title, list, { fixable = true } = {}) { const again = /^That isn/.test(title); if (again) list = ["This looks like ordinary chat. If your AI asked you something, answer it there first. Then copy its whole answer and paste it here. If it only chatted, send my request again."]; $("fix").textContent = again ? "Copy my request again" : "Copy a fix request for my AI"; $("fix").dataset.again = again ? "1" : "";
  problems = list; $("fix").hidden = !fixable; $("trouble").hidden = !list.length; $("trouble").querySelector("h3").textContent = title;
  // The numbers to change are for the AI. They are in the fix request.
  $("trouble").querySelector("ul").replaceChildren(...list.map((p) => Object.assign(document.createElement("li"), { textContent: p.replace(/ Use "for"[^.]*\./, "") })));
}

// Where a riffle is after t seconds: the cover opens, page 1 waits a moment, and then the pages fly.
const OPEN = 0.45, LOOK = 0.8, SPEED_UP = 0.4;
const riffle = (t, last, rate = RATE) => { if (t < OPEN) return 1 - (1 - t / OPEN) ** 2; if (t < LOOK) return 1; const u = t - LOOK; return Math.min(last, 1 + (u < SPEED_UP ? (rate * u * u) / 2 / SPEED_UP : rate * (u - SPEED_UP / 2))); };
const last = () => movie.book.pages, end = () => movie.book.pages + 1;
function flip(way = 1) {
  if (film || !movie) return; wake(); held = null; if (gift) { gift = false; document.body.classList.remove("gift"); } if (making) { maker.next(); }
  if (way > 0) run = pos > 0.5 ? { back: true, speed: 75, to: 0, then: true } : { t: 0 }; else run = { back: true, speed: RATE, to: pos < 1.5 ? 0 : 1, first: pos < 1.5 ? last() : null };
  if (run.first) { pos = goal = run.first; scene?.settle(pos); run.to = 1; }
  news();
}
const note = (n) => movie.book.script.filter((b) => b.note && b.page <= n).at(-1)?.note ?? "";
function news() {
  document.body.classList.toggle("flipping", !!run && !run.back); const n = Math.round(pos), text = making && maker.tab === "draw" ? "" : n < 1 ? (movie.book.line || "Drag to flip it slowly") : n > last() ? "Drag back to see it again" : `${n} of ${last()}${note(n) ? `: ${note(n)}` : ""}`;
  if (text !== shown) { shown = text; $("news").textContent = text; $("grab").setAttribute("aria-valuenow", String(n)); $("grab").setAttribute("aria-valuetext", text); }
  const word = gift ? "Open it" : run && !run.back ? "Again" : n >= last() ? (innerWidth > 820 ? "Flip it again" : "Again") : "Flip it"; if ($("go").textContent !== word) $("go").textContent = word;
}
$("go").onclick = () => flip(1); $("back").onclick = () => flip(-1);

const grab = $("grab"), stay = (v) => Math.max(0, Math.min(end(), v));
grab.addEventListener("pointerdown", (e) => { if (film || !movie) return; wake(); wait = 0; grab.setPointerCapture(e.pointerId); held = { x: e.clientX, from: Math.round(pos), moved: false, right: e.clientX > scene?.flat([5.4, 2.5, 0.8])[0] / Math.min(2, devicePixelRatio || 1) }; });
grab.addEventListener("pointermove", (e) => { if (!held) return; const dx = e.clientX - held.x; if (Math.abs(dx) > 6 && !held.moved) { held.moved = true; run = null; held.from = pos; held.x = e.clientX; } if (held.moved) goal = stay(held.from - (e.clientX - held.x) / (innerWidth > 820 ? 16 : 11)); });
const drop = (e) => { if (!held) return; const h = held; held = null; if (h.moved) goal = stay(Math.round(goal)); else if (e.type === "pointerup") { run = null; goal = stay(Math.round(pos) + (h.right ? 1 : -1)); } };
grab.addEventListener("pointerup", drop); grab.addEventListener("pointercancel", drop);
grab.addEventListener("keydown", (e) => { if (film || !movie) return; const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: 5, PageUp: -5, Home: -99, End: 99 }[e.key]; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(1); } else if (by) { e.preventDefault(); wake(); run = null; goal = stay(Math.round(goal) + by); } });

// Plays the sound for every page that has just turned.
let spoke = 0; function rustle(was, now, quick, all) { if (Math.floor(was + 0.35) !== Math.floor(now + 0.35) && clock - spoke > 0.022) { spoke = clock; flick(quick, now / all); } }
function area() { const w = canvas.clientWidth, h = canvas.clientHeight, side = innerWidth > 820, low = making ? $("controls").offsetTop - 8 : side ? h - 172 : h - 156; return side ? [(guest ? 0 : 392) + 24, Math.max(making ? 90 : 130, $("news").getBoundingClientRect().bottom + 6), w - 24, low] : [6, $("news").offsetTop + $("news").offsetHeight + $("words").offsetTop + 8, w - 6, low]; }
let before = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - before) / 1000 || 0); before = now; clock += dt;
  if (film) film.tick(dt);
  else if (movie && scene) {
    if (wait > 0 && (wait -= dt) <= 0) run = { t: 0 };
    const was = pos;
    if (run?.back) { pos = Math.max(run.to, pos - run.speed * dt); goal = pos; if (pos <= run.to) { slap(); run = run.then ? { t: -0.15 } : null; } }
    else if (run) { run.t += dt; pos = goal = run.t < 0 ? 0 : riffle(run.t, last()); if (pos >= last()) { run = null; slap(); ting(); } }
    else { const d = goal - pos, most = (held ? 60 : Math.max(5, Math.abs(d) * 8)) * dt; pos += Math.max(-most, Math.min(most, d)); }
    rustle(was, pos, !!run, end()); rush += (Math.min(1, Math.abs(pos - was) / Math.max(dt, 0.001) / 14) - rush) * Math.min(1, dt * 9); scene.move(pos, dt); if (pos !== was || !shown) news(); else if (!run) news();
    const dots = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dots), h = Math.round(canvas.clientHeight * dots); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const a = area(), g = grab.style; if (!$("pad").hidden) { const z = Math.min(a[2] - a[0] - 12, ((a[3] - a[1] - 6) * 48) / 40), q = $("pad").style, l = `${(a[0] + a[2] - z) / 2}px`; if (q.width !== `${z}px` || q.left !== l || q.top !== `${a[1]}px`) { q.left = l; q.top = `${a[1]}px`; q.width = `${z}px`; q.height = `${(z * 40) / 48}px`; maker.paint(); } } thumb += ((pos > last() + 0.5 ? 0 : 1) - thumb) * Math.min(1, dt * 6); scene.draw(pos, { area: a, dots, table: current.table, rush, thumb, time: clock }); g.left = `${a[0]}px`; g.top = `${a[1]}px`; g.width = `${a[2] - a[0]}px`; g.height = `${Math.max(40, a[3] - a[1])}px`;
  }
  requestAnimationFrame(tick);
}
const pale = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 2550 > 0.45; };

function open(input, { key = null, shared = false, own: agent = false } = {}) {
  let book, next, report;
  try { book = parseRecipe(input); next = animate(book); report = judge(next); } catch (e) {
    if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input;
    trouble(typeof input === "string" && !/\{\s*["\u201c\u201d]/.test(input) ? "That isn't a cartoon yet" : "Your AI slipped up. Send it this:", e instanceof RecipeError ? e.problems : ["thumbflick couldn't draw this. Ask your AI for a simpler cartoon."], { fixable: !shared }); return false;
  }
  $("toast").classList.remove("on"); current = plain(book); movie = next; scene?.show(movie); failed = null; link = ""; trouble("", []); if (!report.works) trouble("Almost. A few pages need a fix", report.problems);
  for (const b of $("shelf").querySelectorAll("button")) b.setAttribute("aria-current", String(b.dataset.key === key)); document.documentElement.style.setProperty("--on", pale(current.table) ? "#1b1b22" : "#ffffff"); document.documentElement.style.setProperty("--table", current.table);
  $("title").textContent = current.name; document.title = `${current.name}, a thumbflick cartoon`; canvas.setAttribute("aria-label", `A flipbook: ${current.name}. ${current.line} ${book.script.map((b) => b.note).filter(Boolean).join(". ")}`); grab.setAttribute("aria-valuemax", String(end()));
  $("facts").textContent = `${current.pages} pages, a cover and a back on ${sheetCount(movie)} sheets, for A4 or Letter. The first page shows how.`;
  pos = goal = 0; run = null; rush = 0; gift = shared && report.works && !agent; visit(gift); document.body.classList.toggle("gift", gift); { const by = drawnBy(current.line); $("gifted").textContent = by ? `${by} drew this for you` : by === "" ? "Someone drew this for you" : "Someone sent you a flipbook"; } $("send").hidden = true; wait = calm || gift ? 0 : 0.5; news(); makeLink(); return true;
}

const mode = () => document.querySelector("[name=mode]:checked").value, hints = { new: "My dog Biscuit chases his tail and catches it. It is not his tail.", change: "Make the cat a penguin, and let the cup win" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[mode()]; })); $("wish").placeholder = hints.new;
const travel = chatTrip({ shelf: kept, say: toast, request: () => mode() === "change" && current ? changePrompt($("wish").value, current) : chatPrompt($("wish").value), answer: async (t) => { $("answer").value = t; await readAnswer(); if (!$("trouble").hidden) $("trouble").scrollIntoView({ block: "center" }); } });
$("fix").onclick = () => travel.leave($("fix").dataset.again ? chatPrompt($("wish").value) : fixPrompt(problems, failed ?? current));
let typing;
function readAnswer() {
  if (film) return; if (!$("answer").value.trim()) { failed = null; trouble("", []); return; }
  if (travel.own($("answer").value)) return;
  if (open($("answer").value)) { travel.home(!problems.length); if (!problems.length) { kept.keep({ name: String(current?.name ?? current?.recipe?.name ?? document.title), text: $("answer").value }); showMine("mine0"); } history.replaceState(null, "", location.pathname + location.search); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); toast(problems.length ? "It plays, but some pages need a fix. See step 2." : "Every page is drawn. Here it goes."); }
}
$("answer").addEventListener("paste", () => setTimeout(readAnswer));
$("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = SVG("M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"), OFF = SVG("m17 9 5 6m0-6-5 6");
$("sound").innerHTML = ON;
$("sound").onclick = () => { const m = !isMuted(); mute(m); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); };

// The printed pages: how to make it, then the sheets in real size.
function sheets() {
  const pages = allSheets(movie), art = stepDrawings(movie);
  $("paper").innerHTML = `<div><h2></h2><p>How to make it. This page, and then ${pages.length} sheets to cut.</p><div class="steps">${steps(movie).map(([h, t], i) => `<div class="step"><h3>${i + 1}. ${h}</h3>${art[i]}<p>${t}</p></div>`).join("")}</div><p class="safe">Paper cutters, scissors and strong clips can hurt small fingers. Children need a grown-up for steps 2 and 5.</p></div>${pages.map((p) => `<div>${p}</div>`).join("")}`;
  $("paper").querySelector("h2").textContent = current.name; return pages;
}
$("print").onclick = () => { if (film || !movie) return; if (failed) { toast("This cartoon needs a fix first. See step 2."); return; } sheets(); print(); };

// Films the book in a square, with sound, right here in the browser.
const kind = typeof MediaRecorder === "undefined" ? null : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
if (!kind || !canvas.captureStream) $("film").hidden = true;
const slug = (n) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "flipbook";
function save(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
const FONT = '"Avenir Next Condensed", "Bahnschrift", "Roboto Condensed", "Arial Narrow", "Helvetica Neue", system-ui, sans-serif';
function caption(x, text, y, size, color) { x.textAlign = "center"; const set = () => { x.font = `800 ${size}px ${FONT}`; return x.measureText(text).width > 1000; }; for (const least = size * 0.72; set() && size > least;) size -= 2; const l = [""]; for (const w of text.split(" ")) { const t = `${l.at(-1)} ${w}`.trim(); if (x.measureText(t).width > 980 && l.at(-1)) l.push(w); else l[l.length - 1] = t; } x.fillStyle = color; l.forEach((t, i) => x.fillText(t, 540, y + (i - (l.length - 1) / 2) * size)); }
const picture = (svg) => new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
$("film").onclick = async () => {
  if (film) { film.cancel(); return; } if (!movie || !scene) return; wake(); run = null; const recipe = current, story = movie, c = document.createElement("canvas"), g = document.createElement("canvas"); c.width = c.height = g.width = g.height = 1080; const x = c.getContext("2d"), set = new Scene(g); set.show(story);
  const pages = allSheets(story), prints = (await Promise.all(pages.slice(0, 3).map(picture))).filter(Boolean); if (film) return;
  const sound = tape(), chunks = [], rec = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: kind, videoBitsPerSecond: 8e6 }), ink = pale(recipe.table) ? "#1b1b22" : "#ffffff", N = story.book.pages; let dropped = false, t = 0, begun = false, at = 0, fast = 0;
  const reel = document.createElement("canvas"); reel.id = "reel"; reel.width = reel.height = 540; document.body.append(reel);
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => { film = null; tune(false); sound.stop(); reel.remove(); set.gl.getExtension("WEBGL_lose_context")?.loseContext(); $("film").textContent = "Save a video"; document.body.classList.remove("filming"); if (dropped) return; save(URL.createObjectURL(new Blob(chunks, { type: kind.split(";")[0] })), `${slug(recipe.name)}.${kind.includes("mp4") ? "mp4" : "webm"}`); toast("Your video is saved."); };
  // Once at full speed, back again, the printed sheets, and once more with the name.
  const quick = N / 3.4, A = -0.55, DONE = A + LOOK + SPEED_UP / 2 + (N - 1) / quick, BACK = DONE + 0.9, SHEETS = BACK + 1, AGAIN = SHEETS + 1.8, rate = N / 3.7, FIN = AGAIN + 0.1 + LOOK + SPEED_UP / 2 + (N - 1) / rate, END = FIN + 1.4; let hit = 0;
  film = {
    cancel() { dropped = true; rec.stop(); toast("Filming stopped."); },
    tick(dt) {
      if (!begun) { rec.start(500); begun = true; at = riffle(-A, N, quick); set.settle(at); } t += dt; const was = at;
      at = t < BACK ? riffle(t - A, N, quick) : t < SHEETS ? N * (1 - (t - BACK) / (SHEETS - BACK)) : t < AGAIN + 0.1 ? 0 : riffle(t - AGAIN - 0.1, N, rate);
      rustle(was, at, true, N); if ((hit === 0 && t > DONE) || (hit === 1 && t > SHEETS) || (hit === 2 && t > FIN)) { hit++; slap(); if (hit !== 2) ting(); } tune(t < END - 0.4, 0.8);
      fast += (Math.min(1, Math.abs(at - was) / Math.max(dt, 0.001) / 14) - fast) * Math.min(1, dt * 9); set.move(at, dt);
      const late = t > AGAIN; set.draw(at, { area: [20, late ? 190 : 210, 1060, late ? 925 : 1010], table: recipe.table, rush: fast, time: t, close: true, sway: Math.sin(t * 0.5) * 0.05 }); x.drawImage(g, 0, 0);
      if (t > SHEETS && t < AGAIN) { const k = Math.min(1, (t - SHEETS) * 5, (AGAIN - t) * 5); x.globalAlpha = k; x.fillStyle = recipe.table; x.fillRect(0, 0, 1080, 1080); prints.forEach((p, i) => { x.save(); x.translate(540 + (i - (prints.length - 1) / 2) * 250, 620 + (1 - k) * 60); x.rotate((i - 1) * 0.07); const h = 720, w = (h * 190) / 262; x.fillStyle = "#1b1b22"; x.fillRect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24); x.fillStyle = "#fff"; x.fillRect(-w / 2 - 9, -h / 2 - 9, w + 18, h + 18); x.drawImage(p, -w / 2, -h / 2, w, h); x.restore(); }); x.globalAlpha = 1; }
      if (t < BACK) caption(x, drawnBy(recipe.line) !== null ? "I drew this, and it came alive" : "An AI wrote this flipbook", 130, 88, ink); else if (t < SHEETS) caption(x, `It prints as ${N + 2} little pages`, 130, 88, ink); else if (t < AGAIN) caption(x, "Print it. Cut it. Clip it.", 130, 88, ink); else caption(x, recipe.name, 130, 100, ink);
      if (t > AGAIN) { x.fillStyle = "#1b1b22"; x.fillRect(0, 944, 1080, 136); caption(x, drawnBy(recipe.line) !== null ? "Draw yours, then print it: thumbflick" : "Ask any AI for yours, then print it: thumbflick", 1030, 54, "#c5f04a"); }
      reel.getContext("2d").drawImage(c, 0, 0, 540, 540); const side = innerWidth > 820 ? 392 : 0, z = Math.min(innerWidth - side, canvas.clientHeight) * 0.86; Object.assign(reel.style, { width: `${z}px`, height: `${z}px`, left: `${side + (innerWidth - side - z) / 2}px`, top: `${(canvas.clientHeight - z) / 2}px` });
      $("film").textContent = `Stop filming (${Math.ceil(Math.max(0, END - t))} s)`; if (t > END && rec.state === "recording") rec.stop();
    },
  };
  document.body.classList.add("filming"); if (innerWidth <= 820) scrollTo({ top: 0 }); toast("Filming. Keep this page open.");
};

// A link holds the whole recipe after the #, which browsers never send to a server.
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function shorten(data) { const z = await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))); return btoa(Array.from(z, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function unpack(s) {
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = "";
  for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 200000) { reader.cancel(); throw new Error("too long"); } }
  return out + decoder.decode();
}
// The link is made as soon as a book opens, because Safari only allows copying right at the click.
function makeLink() { const r = current; if (online) shorten(r).then((z) => { if (r === current) link = `${location.origin}${location.pathname}#book=${z}`; }, () => {}); }
if (!online) $("share").textContent = "Copy to share";
$("share").onclick = () => { if (link) send({ title: document.title, url: link, copied: "Link copied. Your friend gets to flip it.", say: toast }); else if (current) send({ title: document.title, text: JSON.stringify(current, null, 2), copied: "Copied. Your friend can paste it into step 2.", say: toast }); };
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new cartoon."], { fixable: false });
async function fromLink() {
  if (!location.hash.startsWith("#book=")) return false; const m = location.hash.match(/^#book=([\w-]+)$/) ?? [];
  try { if (!m[1] || m[1].length > 60000) throw new Error("too long"); return open(JSON.parse(await unpack(m[1])), { shared: true }); } catch { brokenLink(); return false; }
}
addEventListener("hashchange", fromLink);

const FACES = { cat: "🐈", candle: "🎂", sheep: "🐑", worm: "🪱", moon: "🌝", egg: "🐣" };
// Your own come first. They are kept in this browser only.
function showMine(now = "") {
  $("shelf").querySelectorAll("[data-mine]").forEach((b) => b.remove()); $("forget").hidden = !kept.list().length && !kept.wish;
  const at = $("shelf").querySelector("button:not(#begin)"); if (now) for (const b of $("shelf").querySelectorAll("button")) b.setAttribute("aria-current", "false");
  kept.list().filter((o) => typeof o.text === "string" && typeof o.name === "string").forEach((o, i) => {
    const b = document.createElement("button"); b.dataset.key = b.dataset.mine = `mine${i}`; b.title = o.name; b.setAttribute("aria-label", o.name); if (o.drawing?.marks?.length) { b.classList.add("mini"); b.append(tiny(o.drawing.marks)); } else b.append(Object.assign(document.createElement("span"), { textContent: "⭐" }), Object.assign(document.createElement("small"), { textContent: o.name }));
    b.setAttribute("aria-current", String(b.dataset.key === now)); b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(o.text, { key: b.dataset.key }); scrollTo({ top: 0 }); }; $("shelf").insertBefore(b, at);
  });
}
$("forget").onclick = () => { const mid = making; if (mid) { maker.done(); make(false); } kept.clear(); $("wish").value = ""; travel.home(); showMine(); travel.clean(mid); toast("Forgotten. Nothing of yours is kept here now."); };
for (const [key, r] of Object.entries(EXAMPLES)) {
  const b = document.createElement("button"); b.dataset.key = key; b.setAttribute("aria-label", r.name); b.title = r.name; b.textContent = FACES[key];
  b.onclick = () => { if (film) return; wake(); history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(r, { key }); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); }; $("shelf").append(b);
}
// Your own drawing. A friend's visit shows the closed book and one button.
function visit(on) { guest = on; document.body.classList.toggle("guest", on); $("mine").textContent = on || !drawn() ? "Draw your own" : "Edit"; }
const drawn = () => { const n = $("shelf").querySelector("[aria-current=true]")?.dataset.mine?.slice(4); return n === undefined ? null : kept.list()[n]?.drawing ?? null; };
function make(on) { making = on; document.body.classList.toggle("making", on); if (on) { $("send").hidden = true; } else $("what").textContent = WHAT; shown = null; $("done").textContent = "Done"; }
const WHAT = $("what").textContent, maker = drawingRoom({ box: $("bench"), pad: $("pad"), say: toast, hint: (t) => { $("what").textContent = t; shown = null; $("done").textContent = maker.tab === "draw" ? "Make it move" : "Done"; }, show(r, at) {
  open(r); wait = at ? 0 : 0.15; if (at === "end") run = { t: LOOK + SPEED_UP / 2 + (last() - 15) / RATE }; // the words come at the end
  if (run) { pos = goal = riffle(run.t, last()); scene?.settle(pos); } // the book is already open there, so no pages fly up at once
} });
$("mine").onclick = $("mine2").onclick = () => { if (film || making) return; wake(); if (innerWidth <= 820) scrollTo({ top: 0 }); const old = guest ? null : drawn(); was = { recipe: current, key: $("shelf").querySelector("[aria-current=true]")?.dataset.key ?? null }; gift = false; document.body.classList.remove("gift"); visit(false); run = null; wait = 0; pos = goal = 0; scene?.settle(0); make(true); maker.start(old); };
$("done").onclick = () => { if (maker.tab === "draw") { maker.next(); return; } finish(); };
function finish() {
  const r = maker.done(); make(false); if (!r) { open(was.recipe, { key: was.key }); return; }
  open(r.recipe); kept.keep({ name: current.name, text: JSON.stringify(plain(parseRecipe(current))), drawing: r.drawing }); history.replaceState(null, "", location.pathname + location.search); showMine("mine0"); $("mine").textContent = "Edit"; $("send").hidden = false;
}
$("send").onclick = () => $("share").onclick();
try { scene = new Scene(canvas); } catch (e) { console.error(e); $("film").hidden = true; toast("This browser can't show the book in 3D. You can still print it."); }
canvas.addEventListener("webglcontextlost", (e) => e.preventDefault()); canvas.addEventListener("webglcontextrestored", () => { scene = new Scene(canvas); if (movie) { scene.show(movie); scene.settle(pos); } });
showMine();
const given = $("book-recipe"); // set when an AI agent saved this page with a book inside
if (!(await fromLink())) { const [key, r] = Object.entries(EXAMPLES)[0]; if (!(given && open(given.textContent, { shared: true, own: true }))) open(r, { key }); if (location.hash.startsWith("#book=")) brokenLink(); }

addEventListener("click", () => $("toast").classList.remove("on"), true); // a message never covers what comes next
requestAnimationFrame(tick);
window.thumbflick = { get movie() { return movie; }, get pos() { return pos; }, get recipe() { return current; }, get scene() { return scene; }, go(p) { run = null; wait = 0; pos = goal = p; scene.settle(p); }, flip, sheets };
