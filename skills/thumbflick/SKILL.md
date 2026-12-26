---
name: thumbflick
description: Write a tiny cartoon and turn it into a printed flipbook, with every page in between drawn, checked and laid out in the right order. Use when someone asks for a flipbook, a flip book, a tiny animation or cartoon to print, a thumb cinema, or a moving birthday or thank you present made of paper.
license: MIT
---

# thumbflick

You draw simple characters and write a short script, in a JSON recipe. The thumbflick program draws every page in between, checks that the eye can follow it, and makes a page to flip through and print. Don't write the pages in between yourself.

## Steps

1. Write the recipe to a file such as `cartoon.json`, following the guide below.
2. Run `node <thumbflick folder>/bin/thumbflick.mjs make cartoon.json --picture`. The thumbflick folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With `--picture` it also saves a PNG with all pages in order. Look at it if you can: is the joke clear without words, are the faces visible, does anything hide something important? Fix what looks weak.
5. Give the user the HTML page. Tell them to print it on thick paper at 100%, and that the first page explains how to cut and clip it. Children need a grown-up for the cutting.

## Recipe guide

thumbflick turns a short script into a printed flipbook: a tiny cartoon that you flip with your thumb. You draw the characters from simple shapes and say who goes where on which page. thumbflick draws every page in between, with smooth moves, winding up, squash and stretch and swinging parts, checks that the eye can follow it, and prints it. Never write the pages in between yourself.

THE RECIPE is one JSON object:
- "name": a title of up to 40 characters. "line": one short funny sentence for the back.
- "pages": 38, 48, 58. About 12 pages go by in a second, so 48 pages are 4 seconds.
- "style": "ink" (dark outlines), "flat" (no outlines), "pencil" (thin wobbly lines) or "chalk" (white outlines on a dark background). "ink": the color of the outlines. "table": the color behind the book.
- "cover": { "color", "who": the name of the one on the cover, "page": the page with the best pose }.
- "scene": { "color": the background, "back": [shapes behind everybody], "front": [shapes in front of everybody] }.
- "cast": the characters and the things that move. "script": what happens.

MEASURES are in millimetres. The picture is 72 wide and 50 high. [0, 0] is the bottom left corner, x goes right and y goes up. Keep the story between x = 6 and x = 66. Don't leave room for the binding, that is extra. A main character is 18 to 30 high.

EACH ONE IN THE CAST: { "name", "soft", "pivot", "parts" }
- [0, 0] is the point between its feet, or under it. "at" in the script puts that point somewhere in the picture. Draw it facing right.
- "soft": 0 is stone, 0.4 a cat, 1 jelly. Soft ones squash, stretch and lean by themselves.
- "pivot": the point it turns and squashes around, usually [0, 0]. For things that spin, take the middle.
- "parts": up to 24, drawn in order, so later ones cover earlier ones. { "name", "on", "at", "loose", "hidden", "limb", "shapes" }
  - "on": the part it is joined to. "at": the joint, measured from the joint of the part it is on. Shapes are measured from this joint too. The joint has to lie on both parts, so the neck is on the body.
  - "loose": 0 to 1 for ears, tails and hair that swing after the rest.
  - "hidden": true for a part that comes later, with "show": true.
  - "limb": { "to": [x, y], "thick": 2, "bend": 4, "color": "#f28c3a", "leg": true } makes a bendy arm, leg, tail or tongue. "to" is where it ends at rest, measured from [0, 0] of the character. Its shapes, such as a hand or a shoe, are drawn at its end. Only legs that should walk get "leg": true. A limb can reach about as far as it is long.

SHAPES are drawn in order. Each has "shape", "color" like "#e01f6b", "size": [width, height], "at": [x, y] of its middle, and "turn" in degrees clockwise. "edge": true gives a single shape its own outline inside a figure. At most 420 shapes in the whole book.
- oval, box, triangle, star, heart, drop, moon, half, polygon, blob, line, text, eye, mouth.
- half: the top half of an oval. drop: with its point up. moon: a crescent. polygon: "points" instead of "size", with straight sides. blob: the same with a smooth outline, best for bodies and hair. line: "points" and "thick". text: "text" and "size", short and big.
- eye: a white eye with a pupil that looks where "eyes" says, and blinks. mouth: changes with the "mood". Always use these for faces, and make eyes big: 5 to 7 wide.

THE SCRIPT is a list of steps: { "page": 12, "note": "what happens", "do": { "cat": {...} }, "camera": {...}, "fx": [...] }. Each step says what starts on that page.
- "at": [x, y]: go there. Everyone needs an "at" (or "with") in their first step.
- "for": how many pages it takes, usually 4 to 10. "how": soft, steady, start, stop, snap, spring, fall, bounce, jump, hop, walk, cut.
  - soft starts and ends gently. steady keeps one speed. start speeds up, stop slows down. snap winds up first and then goes: best for pushing, grabbing and hitting. spring wobbles into place: best for popping up and growing. fall and bounce are for things that drop. jump crouches and flies in a curve ("arc" is the height). hop makes little jumps ("hops" says how many). walk moves the legs. cut is at once.
- "turn": degrees clockwise. "size": 1.2 or [width, height]. "flip": true looks left. "show": true or false. "layer": 1 in front of the others, -1 behind them. "shake": 1 trembles.
- "with": "cat.paw" makes a thing go along with a part of someone else, and "at" is then the distance from it.
- "eyes": "you", "left", "right", "up", "down" or a name such as "cup". "mood": calm, smile, happy, laugh, smug, bored, sleepy, asleep, sad, angry, shock, scared, strain, blow, chew.
- "parts": { "head": { "turn": -10 }, "arm": { "reach": "cup" } }. A part can "turn", "move": [x, y], change its "size", "show", and take its own "how" and "for". A limb can "reach" a name such as "cup", a point measured from its own [0, 0], or "rest".
- "camera": { "at": [x, y], "zoom": 1 to 4, "shake": 1 }. "fx": { "kind", "at": [x, y] or a name, "for", "size", "color" }, and wind, fire and rain also take "to". Kinds: dust, stars, drops, hearts, bits, zzz, smoke, lines, rain, wind, fire.
- Someone who comes in later starts outside the picture, for example at x = -15 or x = 87.

MAKE IT FUNNY
- One idea that a stranger understands without words: somebody wants something, it goes wrong, and the end is a surprise. Two or three characters are enough.
- Timing: up to page 8 show who is there. Then the plan. A pause of 4 to 6 pages with a look at "you" just before the surprise. The surprise at about two thirds. The last 6 to 8 pages show the result, almost still, with a clear face.
- One thing moves at a time, and it moves far enough to see. When one acts, the others look at it. Change the mood whenever something happens.
- Something small can move about 15 between two pages, so crossing the whole picture takes at least 6 pages. Never let everything stand still for more than 9 pages.
- Strong colors that stand out from the background. Few words, or none.

## Example

```json
{
  "name": "Fast food",
  "line": "It was faster than he thought.",
  "pages": 38,
  "style": "ink",
  "table": "#ff9ec4",
  "cover": { "color": "#2f6fde", "who": "frog", "page": 8 },
  "scene": {
    "color": "#c9f0ff",
    "back": [
      { "shape": "oval", "size": [10, 10], "at": [62, 41], "color": "#ffd84d" },
      { "shape": "box", "size": [76, 12], "at": [36, 5], "color": "#4a90d9" },
      { "shape": "oval", "size": [30, 6], "at": [18, 10], "color": "#3f9b58" }
    ]
  },
  "cast": [
    { "name": "frog", "soft": 0.6, "parts": [
      { "name": "body", "at": [0, 7], "shapes": [
        { "shape": "oval", "size": [6, 3], "at": [-6, -6], "color": "#5cb84a" },
        { "shape": "oval", "size": [6, 3], "at": [6, -6], "color": "#5cb84a" },
        { "shape": "blob", "points": [[-7, -7], [-8, -1], [-6, 5], [0, 7], [6, 5], [8, -1], [7, -7]], "color": "#6fce58" },
        { "shape": "oval", "size": [9, 7], "at": [0, -3], "color": "#d9f5a6" },
        { "shape": "eye", "size": [6, 6], "at": [-4, 7], "edge": true },
        { "shape": "eye", "size": [6, 6], "at": [4, 7], "edge": true },
        { "shape": "mouth", "size": [8, 3.4], "at": [0, 1.6], "color": "#8a2340" } ] },
      { "name": "tongue", "on": "body", "at": [1, 1.4], "hidden": true, "limb": { "to": [24, 26], "thick": 1.8, "color": "#ff5d7d" } }
    ] },
    { "name": "fly", "soft": 0.2, "parts": [
      { "name": "wings", "on": "body", "at": [0, 2], "shapes": [
        { "shape": "oval", "size": [3, 6], "at": [-2, 2], "turn": -30, "color": "#ffffff", "edge": true },
        { "shape": "oval", "size": [3, 6], "at": [2, 2], "turn": 30, "color": "#ffffff", "edge": true } ] },
      { "name": "body", "at": [0, 0], "shapes": [
        { "shape": "oval", "size": [8, 7], "at": [0, 0], "color": "#5b4b8a" },
        { "shape": "eye", "size": [3.4, 3.6], "at": [-1.6, 1] },
        { "shape": "eye", "size": [3.4, 3.6], "at": [1.8, 1] },
        { "shape": "mouth", "size": [3, 1.6], "at": [0.2, -1.8], "color": "#2b1b33" } ] }
    ] }
  ],
  "script": [
    { "page": 1, "note": "A frog and a fly", "do": {
      "frog": { "at": [18, 9], "mood": "bored", "eyes": "fly" },
      "fly": { "at": [66, 26], "mood": "happy", "eyes": "left" } } },
    { "page": 2, "do": { "fly": { "at": [40, 34], "how": "soft", "arc": 6, "for": 9 } } },
    { "page": 8, "note": "Lunch", "do": { "frog": { "mood": "smug", "for": 3 } } },
    { "page": 12, "note": "Snap", "do": { "frog": { "mood": "shock", "for": 2, "parts": { "tongue": { "show": true, "reach": "fly", "how": "stop", "for": 3 } } } }, "fx": [{ "kind": "lines", "at": [40, 34], "for": 5 }] },
    { "page": 16, "note": "The fly looks at the tongue, then at you", "do": { "fly": { "mood": "bored", "eyes": "frog", "for": 2 }, "frog": { "mood": "happy" } } },
    { "page": 20, "do": { "fly": { "mood": "smug", "eyes": "you", "for": 2 } } },
    { "page": 23, "note": "Off they go", "do": { "fly": { "at": [44, 38], "mood": "strain", "how": "snap", "for": 5 }, "frog": { "mood": "scared", "eyes": "you" } } },
    { "page": 27, "do": {
      "frog": { "at": [36, 20], "turn": 24, "how": "start", "for": 7 },
      "fly": { "at": [58, 42], "how": "start", "for": 7 } }, "fx": [{ "kind": "drops", "at": [18, 10], "for": 8 }] },
    { "page": 34, "note": "He likes it", "do": { "frog": { "at": [38, 22], "turn": 14, "mood": "laugh", "how": "spring", "for": 5 }, "fly": { "mood": "bored", "for": 2 } } }
  ]
}
```
