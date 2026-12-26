# thumbflick

**Draw somebody, and it comes alive in a tiny flipbook. Or ask any AI for a cartoon. Send it, or print it and flip it with your thumb.**

**[Open thumbflick](https://ravistakumar.github.io/thumbflick/)** on your phone or computer. Nothing to install, no account.

[![Someone presses Draw your own, draws a pink bunny in one line, taps in two eyes and adds a smile and legs. They press Make it move, and the bunny comes alive in a flipbook. They pick a story where it has babies, put it in space and write Happy birthday Maya on the last page. They press Send it, and a friend opens the link, sees a closed book and flips it. Then someone asks an AI for a cartoon about a sheep and a fence, copies its answer and pastes it back, and the new flipbook plays. They press Print it, and the printed sheets slide in.](docs/film.gif)](docs/film.mp4)

<sub>56 seconds, no sound. [Sharper video](docs/film.mp4). The page is real. The chats are mock-ups, and the AI's answer is [one of the examples](examples/sheep.json).</sub>

A cat, a cup, and the cup's friends. A candle that blows back. Sheep number three, who has had a long day.

## Draw one with your finger

1. [Open thumbflick](https://ravistakumar.github.io/thumbflick/) and press **Draw your own**. Draw a body, tap where the eyes go, and add a mouth and legs.
2. Press **Make it move** and pick what happens: it hops about, blasts off, falls in love, gets a fright, grows huge or has babies.
3. Choose a place, write a few words for the last page and put your name on it. Press **Done**.
4. Press **Send it**. On a phone, pick who gets it. On a computer the link is copied, so paste it into a message. Your friend gets a closed book to open.

No AI needed, and you can print it like any other.

## Ask an AI for one

1. [Open thumbflick](https://ravistakumar.github.io/thumbflick/).
2. Say what should happen and tap **ChatGPT**, **Claude** or **Gemini**. Your request is copied and the chat opens: paste it there and send it. Any other chatbot works too. The answer looks like code. That is right: copy all of it.
3. Come back, press **Paste the answer** and it starts to flip. Press **Flip it again** (**Again** on a phone) to see it once more. Drag to go slowly, forwards and backwards.
4. Press **Print it**. The first page shows how to cut and clip it.

The whole app is one file, so you can also keep it: open [`thumbflick.html`](thumbflick.html) here on GitHub, press the download button, and open the saved file on your computer. It works offline. thumbflick itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into.

![A paper flipbook flicks past a thumb. A cat pushes a cup off a table and laughs. The cup comes back with three friends, and they push the cat off the table](docs/demo.gif)

## How it works

Your AI is good at jokes and bad at animation. Ask it for a flipbook and you get twelve stiff pictures that don't match. So thumbflick splits the job. The AI draws a few characters from simple shapes and writes a short script: who goes where on which page, and what goes wrong. thumbflick draws every page in between, with winding up, curves, squash and stretch, and ears that swing after the head. Then it checks that your eye can follow it, and prints it.

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[thumbflick<br/>draws every page in between]
    C -->|good| D[Print it, clip it, flip it]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## Making it for real

You need thick paper, a paper cutter or scissors, and one big binder clip, 32 mm or wider.

1. Print at **100%** on paper of 160 g/m² or a little more. A4 and Letter both work. Every sheet has a line of 5 cm to check.
2. A book is 4 to 6 sheets with ten cards on each. Put the sheets on a stack with sheet 1 on top. Put two small clips on the bottom edge, and cut the whole stack at once: the three long cuts first, then across from the top. Check that your cutter takes that many.

   Only scissors? Cut one sheet at a time, the last sheet first, and drop every card on the pile with its letter.
3. Now you have ten piles, A to J. Put A on top of B, that on top of C, and so on. **The pages are in order. There is nothing to sort.**
4. Tap the picture side against something that leans a little, so that every page sticks out a tiny bit more than the one above it. That is why your thumb catches them one by one.
5. Push the clip over the white edge. It does the job of staples or glue, which have a hard time with 50 cards.

Paper cutters and scissors are sharp, and strong clips pinch. Children need a grown-up for both.

## Let your AI agent do all of it

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "thumbflick": { "command": "node", "args": ["/path/to/thumbflick/bin/thumbflick.mjs", "mcp"] }
  }
}
```

Then say "make a flipbook of our dog, who finally catches the ball and doesn't know what to do now". The AI gets a picture of the pages in order, so it can look at its own cartoon and improve it. The page lands in a `thumbflick` folder in your home folder.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/thumbflick/SKILL.md`](skills/thumbflick/SKILL.md).

**Scripts:**

```bash
node bin/thumbflick.mjs make examples/candle.json --picture
```

It writes the page and a picture, and exits with 0 when the book is ready to print and 1 when the recipe needs changes, and says which. `--json` prints the same as data.

## What a recipe looks like

<details>
<summary>See a complete example</summary>

The AI never writes the pages in between. This is a complete book of 38 pages:

```json
{
  "name": "Good catch",
  "line": "It was not a ball.",
  "pages": 38,
  "scene": { "color": "#bfe9ff", "back": [{ "shape": "box", "size": [76, 12], "at": [36, 5], "color": "#7ccf5a" }] },
  "cast": [
    { "name": "blob", "soft": 1, "parts": [
      { "name": "body", "at": [0, 9], "shapes": [
        { "shape": "oval", "size": [20, 18], "at": [0, 0], "color": "#ff7ab8" },
        { "shape": "eye", "size": [6, 7], "at": [-3.6, 3] },
        { "shape": "eye", "size": [6, 7], "at": [3.6, 3] },
        { "shape": "mouth", "size": [8, 5], "at": [0, -4], "color": "#7a1f4b" } ] } ] },
    { "name": "bee", "parts": [
      { "name": "body", "at": [0, 0], "shapes": [
        { "shape": "oval", "size": [8, 7], "at": [0, 0], "color": "#ffd23c" },
        { "shape": "eye", "size": [4, 4], "at": [0, 0.6] } ] } ] }
  ],
  "script": [
    { "page": 1, "do": { "blob": { "at": [18, 9], "mood": "happy", "eyes": "bee" }, "bee": { "at": [66, 40], "eyes": "left" } } },
    { "page": 2, "do": { "bee": { "at": [42, 34], "for": 9 } } },
    { "page": 11, "do": { "blob": { "at": [42, 9], "how": "jump", "arc": 17, "for": 10 } } },
    { "page": 16, "do": { "bee": { "show": false }, "blob": { "mood": "chew" } } },
    { "page": 26, "do": { "blob": { "mood": "shock", "eyes": "you", "size": [1.4, 1.3], "how": "spring", "for": 8 } } },
    { "page": 32, "do": { "blob": { "mood": "bored" } } }
  ]
}
```

The full format is in the [guide the AI reads](skills/thumbflick/SKILL.md), and there are six cartoons to start from in [`examples`](examples).

</details>

## Good to know

- **What does it check?** That no part comes off its character, that nothing jumps too far between two pages, that something always happens, and that nobody plays outside the picture. If something is wrong, the page says on which page and writes a fix request for your AI.
- **Is the order of the pages really right?** An automatic test reads the print, cuts it along the lines on screen, piles up the cards as the steps say, and checks that the pages run from 1 to the end.
- **Why is the left edge empty?** The clip and your hand need it. Nothing in the cartoon ever goes there.
- **How sure is it?** The print is checked by software. Nobody has clipped and flipped a real one yet. If yours goes wrong, please [open an issue](https://github.com/ravistakumar/thumbflick/issues) with a photo.

## Licence

[MIT](LICENSE). The cartoons you make are yours.
