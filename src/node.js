// Shared by the command line and the MCP server: check a cartoon and save it as a page and a preview picture.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseRecipe, WIDE, HIGH } from "./core/recipe.js";
import { animate } from "./core/motion.js";
import { paint } from "./core/draw.js";
import { words } from "./core/leaf.js";
import { judge } from "./core/report.js";
import { Canvas } from "./raster.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
export const fileName = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "flipbook";

export function bookPage(book) {
  const page = fs.readFileSync(path.join(root, "thumbflick.html"), "utf8");
  const data = `<script type="application/json" id="book-recipe">${JSON.stringify(book).replace(/</g, "\\u003c")}</script>\n`;
  const at = page.lastIndexOf('<script type="module">');
  return page.slice(0, at) + data + page.slice(at);
}
// Every second page in one PNG file, with its number above it. This is how an AI can look at its own cartoon.
export function snapshot(film, { every = 2, across = 6, k = 3 } = {}) {
  const pages = film.pages.filter((p) => p.number === 1 || p.number % every === 0), gap = 6, top = 15, w = WIDE * k, h = HIGH * k, c = new Canvas(across * (w + gap) + gap, Math.ceil(pages.length / across) * (h + top + gap) + gap, "#d9d9dd");
  pages.forEach((p, i) => { const x = gap + (i % across) * (w + gap), y = gap + Math.floor(i / across) * (h + top + gap) + top, box = [x, y, x + w, y + h]; c.paint(words(String(p.number), 4, 2.4, 8, 3.4, "#1b1b22"), k, x, y, [x, y - top, x + w, y]); c.fill([[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]], film.book.scene.color); c.paint(paint(film, p.number), k, x, y + h, box); });
  return c.png();
}
// Writes <name>.html, and <name>.png if a picture is wanted, once the cartoon works. Existing files are
// never replaced: the next cartoon with the same name gets a number.
export function saveBook(input, folder, { withPicture = false } = {}) {
  const book = parseRecipe(input), film = animate(book), report = judge(film);
  if (!report.works) return { ...report, film };
  fs.mkdirSync(folder, { recursive: true });
  let base = path.join(folder, fileName(book.name));
  for (let i = 2, first = base; fs.existsSync(`${base}.html`) || fs.existsSync(`${base}.png`); i++) base = `${first}-${i}`;
  fs.writeFileSync(`${base}.html`, bookPage(book), { flag: "wx" });
  if (withPicture) fs.writeFileSync(`${base}.png`, snapshot(film), { flag: "wx" });
  return { ...report, film, html: `${base}.html`, ...(withPicture && { picture: `${base}.png` }) };
}
