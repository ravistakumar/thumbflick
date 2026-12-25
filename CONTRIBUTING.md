# Contributing

New example cartoons are the most welcome contributions. So are videos of real flipbooks, with a note on the paper and the clip.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/recipe.js` reads what an AI wrote and explains mistakes. `src/core/motion.js` works out where every part is on every page. `src/core/draw.js` turns that into outlines and colors.
- `src/core/report.js` checks that the eye can follow it. `src/core/leaf.js` lays out one page, and `src/core/sheets.js` puts ten of them on a sheet, in the order that makes the piles come out right.
- `src/core/prompt.js` is what every AI reads. If you add a shape, a mood or a way to move, explain it there.
- `src/web` is the page, and `src/web/scene.js` draws the book in 3D. `npm run build` joins everything into `thumbflick.html` and refreshes `skills/thumbflick/SKILL.md`. Commit both.
- `npm test` runs all the checks. `test/measure.mjs` measures finished pages from their outlines only, so a mistake in `motion.js` can't hide.

A good example is funny without words, has its surprise at about two thirds, and holds still at the end.
