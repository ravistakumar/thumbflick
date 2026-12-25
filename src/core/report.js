// Looks at the finished drawings and says whether the eye can follow them, and what to change if it can't.
import { apply, local0 } from "./motion.js";
import { trace, bounds, away } from "./shapes.js";
import { WIDE, HIGH } from "./recipe.js";
export const FAR = 15; // a small thing may move this many millimetres between two pages, a big one more
export const STILL = 9; // this many pages in a row may look the same

const mm = (v) => `${Math.round(v)} mm`;
const spots = (a) => [...a.parts.values()].filter((p) => p.show).map((p) => ({ name: p.part.name, at: p.limb ? p.curve[7] : apply(p.frame, p.part.outer) }));
const reach = (a) => bounds([[a.actor.box[0], a.actor.box[1]], [a.actor.box[2], a.actor.box[1]], [a.actor.box[2], a.actor.box[3]], [a.actor.box[0], a.actor.box[3]]].map((p) => apply(a.root, p)));
const outside = (b) => b[2] < 0 || b[0] > WIDE || b[3] < 0 || b[1] > HIGH;
// How far the drawing moves between every page and the next.
export function steps(film) {
  return film.pages.slice(1).map((page, i) => {
    const was = film.pages[i]; let most = 0, who = null, over = 0, fast = null, life = 0;
    for (const a of page.actors) {
      const b = was.actors.find((x) => x.name === a.name), box = reach(a); if (!b) { if (!outside(box)) life = Math.max(life, 2); continue; } if (outside(box) && outside(reach(b))) continue;
      const cut = (a.actor.tracks.at ?? []).some((s) => (s.long === 0 || s.how === "cut") && s.from === page.number), old = spots(b), now = spots(a), wide = Math.min(box[2] - box[0], box[3] - box[1]), limit = Math.max(FAR, Math.min(30, FAR * 0.6 + wide * 0.5));
      let d = 0; for (const p of now) { const q = old.find((o) => o.name === p.name); if (q) d = Math.max(d, Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1])); else life = Math.max(life, 2); }
      if (d > most) { most = d; who = a.name; } if (!cut && d - limit > over) { over = d - limit; fast = { who: a.name, d, limit }; }
      life = Math.max(life, d, ...["lid", "low", "open", "curve"].map((k) => Math.abs(a.mood[k] - b.mood[k]) * 3), Math.hypot(a.gaze[0] - b.gaze[0], a.gaze[1] - b.gaze[1]) * 2);
    }
    if (page.fx.length || was.fx.length) life = Math.max(life, 1); life = Math.max(life, Math.abs(page.view[0] - was.view[0]) * 20, Math.hypot(page.view[4] - was.view[4], page.view[5] - was.view[5]));
    return { from: was.number, to: page.number, most, who, fast, life };
  });
}
export function judge(film) {
  const { book, cast, pages } = film, problems = [], notes = [], all = steps(film);
  for (const a of cast) {
    if ([...a.box].some((v) => Math.abs(v) > 400)) problems.push(`"${a.name}" is far bigger than the page. The picture is ${WIDE} mm wide and ${HIGH} mm high.`);
    // Every part has to touch the part it hangs on.
    for (const p of a.parts.values()) if (p.on !== null) {
      const q = a.parts.get(p.on); if (q.limb && !q.art.length) continue;
      const gap = (part, x, y) => Math.min(Infinity, ...part.art.flatMap((t) => [...t.polys.map((l) => away(l, x, y)), ...t.lines.map((l) => away(l.points, x, y, true) - l.thick / 2)])), d = Math.max(gap(q, ...p.at), p.limb ? 0 : near(p, q, p.at)); const joined = q.limb ? Math.min(d, Math.hypot(...p.at) - q.limb.thick / 2) : d;
      if (joined > 1.5) problems.push(`"${a.name}": "${p.name}" hangs in the air, ${mm(Math.max(2, joined))} away from "${p.on}". Change its "at", which is measured from the middle [0, 0] of "${p.on}".`);
    }
  }
  const far = new Set(); for (const p of pages) for (const a of p.actors) for (const q of a.parts.values()) if (q.far && !q.part.limb.leg && !far.has(`${a.name} ${q.part.name}`)) { far.add(`${a.name} ${q.part.name}`); problems.push(`Page ${p.number}: the "${q.part.name}" of "${a.name}" can't reach that far, by ${mm(Math.max(1, q.short))}. Move "${a.name}" closer first.`); }
  for (const p of pages) for (const a of p.actors) { const b = reach(a); if (b[2] - b[0] > 500 || b[3] - b[1] > 500) { problems.push(`Page ${p.number}: "${a.name}" is far bigger than the page. Use a smaller "size".`); break; } }
  // Too fast to follow. One message for each move.
  let last = -9; for (const s of all) if (s.fast) { if (s.from > last + 1) { const { who, d, limit } = s.fast, seg = cast.find((a) => a.name === who).tracks.at?.filter((t) => t.from <= s.from).at(-1), long = seg && s.from < seg.from + seg.long ? seg : null; problems.push(`Page ${s.from} to ${s.to}: "${who}" moves ${mm(d)} in one page, and the eye loses it. ${long ? `Use "for": ${Math.ceil((long.long * d) / limit) + 1} on page ${long.from} instead of ${long.long}, or a shorter way.` : "Give that move more pages."}`); } last = s.from; }
  // Nothing happens for too long.
  let run = 0; const ends = (to) => { if (run > STILL) problems.push(`Nothing moves from page ${to - run} to ${to}. Shorten that wait to ${STILL} pages or less, or let somebody look around, blink or breathe.`); run = 0; }; for (const s of all) if (s.life < 0.4) run++; else ends(s.from); ends(book.pages);
  for (const a of cast) {
    const there = pages.map((p) => p.actors.find((x) => x.name === a.name)).filter(Boolean), seen = there.filter((x) => { const b = reach(x), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; return c[0] > 0 && c[0] < WIDE && c[1] > -2 && c[1] < HIGH + 2; });
    if (!seen.length) problems.push(`"${a.name}" is never inside the picture. x goes from 0 to ${WIDE} and y from 0 to ${HIGH}.`);
    // Words have to be inside the picture when they are at their biggest.
    const words = [...a.parts.values()].filter((p) => p.shapes.some((s) => s.shape === "text")); if (words.length && seen.length) { const best = seen.reduce((m, x) => { const b = reach(x), cut = Math.max(0, -b[0]) + Math.max(0, b[2] - WIDE) + Math.max(0, -b[1]) + Math.max(0, b[3] - HIGH); return !m || cut < m.cut ? { cut, b } : m; }, null); if (best.cut > 1) problems.push(`The words on "${a.name}" never fit inside the picture. Make them smaller or move them to the middle.`); }
  }
  const moves = all.map((s) => s.most);
  return { name: book.name, works: !problems.length, pages: book.pages, sheets: (book.pages + 2) / 10, seconds: Math.round((book.pages / 12) * 10) / 10, biggest: Math.round(Math.max(...moves) * 10) / 10, problems: [...new Set(problems)].slice(0, 10), notes };
}
// How far a part is from its owner, when the joint itself is not on a drawing.
function near(p, q, at) { let d = Infinity; for (const t of p.art) for (const l of [...t.polys, ...t.lines.map((x) => x.points)]) for (const v of l) for (const u of q.art) for (const m of u.polys) d = Math.min(d, away(m, v[0] + at[0], v[1] + at[1])); return d === Infinity ? 0 : d; }
