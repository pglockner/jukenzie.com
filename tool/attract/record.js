// Records the loop in the game's card on the home page (let-slip/attract.mp4) from the
// game itself: a Chromium without a window or a sound plays the scenes in scenes.js.
//   CHROME=/path/to/chromium bun tool/attract/record.js [folder for the pictures]
// Needs ffmpeg with libx264, and about a minute.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { extname, join, normalize } from "path";

const ROOT = join(import.meta.dir, "../.."), pictures = process.argv[2] || mkdtempSync(join(tmpdir(), "attract-"));
// The run comes first and last: the loop begins and ends in the middle of its leap,
// 39 pictures in, at the moment of the still picture.
// Each scene, and the stage of the game (?play=) it is played on.
const LEAP = 39, SCENES = { run: "run", sleep: "flight", bark: "wave", lawn: "lawn", land: "landing" };

const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".json": "application/json" };
const site = Bun.serve({ port: 0, hostname: "127.0.0.1", async fetch(ask) {
  let path = normalize(decodeURIComponent(new URL(ask.url).pathname));
  if (path.endsWith("/")) path += "index.html";
  const file = Bun.file(join(ROOT, path));
  return await file.exists() ? new Response(file, { headers: { "content-type": TYPES[extname(path)] || file.type } }) : new Response("", { status: 404 });
} });

// The browser, by its debugging protocol.
async function browser() {
  const home = mkdtempSync(join(tmpdir(), "attract-browser-"));
  const chrome = Bun.spawn([process.env.CHROME || "chromium", "--headless=new", "--mute-audio", "--no-first-run", "--use-mock-keychain", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--remote-debugging-port=0", `--user-data-dir=${home}`, "about:blank"], { stdout: "ignore", stderr: "ignore" });
  let port;
  for (let i = 0; i < 100 && !port; i++) { await Bun.sleep(100); try { port = (await Bun.file(join(home, "DevToolsActivePort")).text()).split("\n"); } catch { /* not yet */ } }
  const socket = new WebSocket(`ws://127.0.0.1:${port[0]}${port[1]}`), waiting = new Map();
  await new Promise((ok) => { socket.onopen = ok; });
  let id = 0, session;
  socket.onmessage = ({ data }) => { const { id, error, result } = JSON.parse(data), [ok, no] = waiting.get(id) || []; waiting.delete(id); if (error) no?.(new Error(error.message)); else ok?.(result); };
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, [ok, no]); socket.send(JSON.stringify({ id, method, params, ...(session && { sessionId: session }) })); });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  ({ sessionId: session } = await send("Target.attachToTarget", { targetId, flatten: true }));
  const run = async (expression) => {
    const { result, exceptionDetails: wrong } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (wrong) throw new Error(wrong.exception?.description || wrong.text);
    return result.value;
  };
  return {
    run,
    async open(url) { await send("Page.navigate", { url }); do await Bun.sleep(50); while (!await run(`location.href === ${JSON.stringify(url)} && document.readyState === "complete"`)); },
    async close() { session = undefined; send("Browser.close").catch(() => {}); await Promise.race([chrome.exited, Bun.sleep(5000)]); chrome.kill(); await chrome.exited; rmSync(home, { recursive: true, force: true }); },
  };
}

const page = await browser(), shots = {};
try {
  for (const [name, stage] of Object.entries(SCENES)) {
    await page.open(`http://127.0.0.1:${site.port}/let-slip/?tune&play=${stage}`);
    const all = await page.run(`import("/tool/attract/scenes.js").then((s) => s.begin("${name}"))`);
    shots[name] = [];
    for (let i = 0; i < all; i++) { const png = await page.run("shot()"); if (png) shots[name].push(Buffer.from(png, "base64")); }
    console.log(name, shots[name].length);
  }
} finally { await page.close(); site.stop(true); }

const { run, ...others } = shots;
mkdirSync(pictures, { recursive: true });
[...run.slice(LEAP), ...Object.values(others).flat(), ...run.slice(0, LEAP)].forEach((png, i) => writeFileSync(join(pictures, `${String(i).padStart(4, "0")}.png`), png));
const bt709 = ["-colorspace", "-color_primaries", "-color_trc"].flatMap((what) => [what, "bt709"]);
await Bun.$`ffmpeg -v error -y -framerate 30 -i ${pictures}/%04d.png -an -c:v libx264 -preset veryslow -crf 28 -pix_fmt yuv420p -vf scale=720:-2:flags=area:out_color_matrix=bt709:out_range=tv ${bt709} -color_range tv -movflags +faststart ${ROOT}/let-slip/attract.mp4`;
if (!process.argv[2]) rmSync(pictures, { recursive: true });
console.log("let-slip/attract.mp4:", Bun.file(`${ROOT}/let-slip/attract.mp4`).size, "bytes");
