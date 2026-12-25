import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { handle } from "../src/mcp.js";
import { fileName } from "../src/node.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), bin = path.join(root, "bin/thumbflick.mjs");
const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "thumbflick-")));
test.after(() => fs.rmSync(dir, { recursive: true }));
const run = (args, input) => spawnSync(process.execPath, [bin, ...args], { input, encoding: "utf8", cwd: dir });
const tiny = path.join(root, "examples/egg.json");
const ball = { name: "ball", parts: [{ name: "body", at: [0, 5], shapes: [{ shape: "oval", size: [10, 10], at: [0, 0], color: "#ff5d3a" }, { shape: "eye", size: [4, 4], at: [0, 1] }] }] };
const good = { name: "Short", pages: 38, cast: [ball], script: [{ page: 1, do: { ball: { at: [20, 5] } } }, { page: 5, do: { ball: { at: [50, 5], how: "jump", for: 9 } } }, { page: 20, do: { ball: { mood: "shock", size: 1.3, for: 6 } } }, { page: 30, do: { ball: { at: [30, 5], for: 8 } } }] }, stuck = { ...good, script: [good.script[0], { page: 5, do: { ball: { at: [70, 5], how: "steady", for: 2 } } }] };

test("the built page and skill match the sources", () => {
  const r = spawnSync(process.execPath, [path.join(root, "scripts/build.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});
test("the script in the page can run", () => {
  const page = fs.readFileSync(path.join(root, "thumbflick.html"), "utf8"), at = page.lastIndexOf('<script type="module">') + 22, file = path.join(dir, "page.mjs"); fs.writeFileSync(file, page.slice(at, page.indexOf("</script>", at)));
  const r = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr);
});
test("the page loads nothing from the network", () => {
  const page = fs.readFileSync(path.join(root, "thumbflick.html"), "utf8");
  assert.doesNotMatch(page, /<(script|link|img|iframe)[^>]+(src|href)="?(https?:)?\/\//);
  assert.doesNotMatch(page, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
});
const slug = fileName(JSON.parse(fs.readFileSync(tiny, "utf8")).name), isPng = (b) => b.subarray(1, 4).toString() === "PNG" && b.length > 5000;
test("make writes a page and a preview picture, and never replaces one", () => {
  const a = run(["make", tiny]), b = run(["make", tiny, "--json", "--picture"]);
  assert.equal(a.status, 0, a.stderr); assert.match(a.stdout, /38 pages and a cover, about 3\.2 seconds, on 4 sheets/);
  const r = JSON.parse(b.stdout); assert.equal(r.html, path.join(dir, `${slug}-2.html`)); assert.ok(isPng(fs.readFileSync(r.picture)));
  assert.match(fs.readFileSync(path.join(dir, `${slug}.html`), "utf8"), /id="book-recipe">\{"name":/);
});
test("a name can't break out of the page or the folder", () => {
  const r = JSON.parse(run(["make", "-", "--json"], JSON.stringify({ ...good, name: "../../x </script><script>alert(1)" })).stdout);
  assert.equal(path.dirname(r.html), dir);
  assert.doesNotMatch(fs.readFileSync(r.html, "utf8"), /<script>alert/);
});
test("clear exit codes: 1 for a recipe to fix, 2 for a wrong command", () => {
  const bad = run(["make", "-"], JSON.stringify(stuck));
  assert.equal(bad.status, 1); assert.match(bad.stdout, /doesn.t play well yet[^]*ball/);
  assert.equal(run(["make", "-"], "hello").status, 1);
  for (const args of [["make"], ["make", "nope.json"], ["fly"], ["make", tiny, "--out"], ["make", tiny, "--shiny"]]) { const r = run(args); assert.equal(r.status, 2, args.join(" ")); assert.ok(r.stderr); assert.doesNotMatch(r.stderr, /at .*\.js/); }
});

const meta = (v = "2026-07-28") => ({ _meta: { "io.modelcontextprotocol/protocolVersion": v, "io.modelcontextprotocol/clientCapabilities": {} } });
const ask = (method, params) => handle({ jsonrpc: "2.0", id: 1, method, params });
const make = (args) => ask("tools/call", { name: "make_flipbook", arguments: args }).result;
test("MCP: apps on the 2026-07-28 revision", () => {
  const d = ask("server/discover", meta()).result;
  assert.deepEqual([d.resultType, d.supportedVersions[0], d.cacheScope], ["complete", "2026-07-28", "public"]);
  const list = ask("tools/list", meta()).result;
  assert.ok(list.ttlMs > 0); assert.deepEqual(list.tools.map((t) => t.name), ["flipbook_guide", "make_flipbook"]);
  assert.equal(ask("server/discover", meta("1900-01-01")).error.code, -32022);
  assert.equal(ask("server/discover", {}).error.code, -32602);
});
test("MCP: older apps that start with initialize", () => {
  assert.equal(ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: {} }).result.protocolVersion, "2025-06-18");
  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  assert.equal(ask("tools/list").result.resultType, undefined);
  assert.equal(ask("nope").error.code, -32601);
});
test("MCP: makes a flipbook, shows a picture of it, and explains what to fix", () => {
  const r = make({ recipe: good, folder: dir });
  assert.equal(r.isError, false); assert.ok(fs.existsSync(r.content[0].text.match(/flip and print: (.*)/)[1]));
  assert.ok(isPng(Buffer.from(r.content[1].data, "base64")));
  assert.match(make({ recipe: stuck, folder: dir }).content[0].text, /doesn.t play well yet[^]*ball/);
  for (const args of [undefined, null, {}, { recipe: "x" }, { recipe: good, folder: "here" }, { recipe: good, folder: "//server/share" }, { recipe: good, folder: "\\\\server\\share" }]) assert.equal(make(args).isError, true);
  assert.equal(ask("tools/call", { name: "x" }).error.code, -32602);
});
test("MCP: answers over standard input and output, one line each", () => {
  const r = run(["mcp"], `{"jsonrpc":"2.0","id":1,"method":"ping"}\nnot json\n`);
  assert.deepEqual(r.stdout.trim().split("\n").map((l) => JSON.parse(l).error?.code ?? "ok"), ["ok", -32700]);
});
