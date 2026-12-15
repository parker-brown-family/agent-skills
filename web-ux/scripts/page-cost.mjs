#!/usr/bin/env node
// What does an effect that draws a picture of the page cost, and does it show a hole while it is still drawing?
// Counts every 2D canvas and every upload to the graphics card as the page makes them, so it needs no particular card.
// The moment the effect is live it jumps to the foot of the page and stops the page's clock after two frames. Wherever
// the live page has something to see and the effect shows nothing near it, that is a hole (rule F3). It looks again once
// the drawing has stopped, at the foot and the head, so a picture that never finishes is caught too. To see the live page
// it hides the WebGL canvases. Then it counts what is drawn while idle.
//   node page-cost.mjs URL --live 'html[data-effect=live]' [--screens 2] [--gaps 0.5] [--gpu] [--width 1280 --height 900 --scale 2] [--out DIR]
// --screens: the most 2D canvas, and the most in one upload, allowed, in screenfuls of pixels (rule F2).
// --gaps: the most of what the live page shows, in percent, that may be missing from the effect.
// Exits 1 if a limit is broken or the effect never went live, 2 if it could not measure.
// Needs Playwright with full Chromium. --gpu uses the real card, headless; without it, software drawing.
import fs from "fs";
const args = process.argv.slice(2), url = args.find((a, i) => !a.startsWith("--") && !(args[i - 1]?.startsWith("--") && args[i - 1] !== "--gpu"));
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const live = opt("live"), W = +opt("width", 1280), H = +opt("height", 900), S = +opt("scale", 2), out = opt("out");
if (!url || !live) { console.error("usage: page-cost.mjs URL --live SEL [--screens N] [--gaps PERCENT] [--gpu] [--width N --height N --scale N] [--out DIR]"); process.exit(2); }
const limit = +opt("screens", 2), gaps = +opt("gaps", 0.5);
const { chromium } = await import(process.env.PLAYWRIGHT || "playwright");
const env = { ...process.env }; delete env.WAYLAND_DISPLAY; delete env.DISPLAY;   // never a window on someone's desktop
const b = await chromium.launch({ channel: "chromium", env, args: args.includes("--gpu")
  ? ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=gl-egl", "--ozone-platform=headless"]
  : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-gpu"] });
const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: S }), errs = [];
p.on("pageerror", (e) => errs.unshift(e.message)); p.on("console", (m) => { if (m.type() === "warning" || m.type() === "error") errs.unshift(m.text()); });
await p.addInitScript((live) => {
  const c = window.__cost = { peak: 0, upload: 0, uploads: 0, gl: new Set(), draws: 0, longest: 0, liveAt: null, frozen: false };
  // A canvas counts from its first 2D context until its size is set to nothing: waiting to be collected is still held.
  const held = new Set(), raf = window.requestAnimationFrame.bind(window); let waiting = [];
  const count = () => { let n = 0; for (const x of held) n += x.width * x.height * 4; c.now = n; c.peak = Math.max(c.peak, n); };
  for (const K of [window.HTMLCanvasElement, window.OffscreenCanvas].filter(Boolean)) {
    const get = K.prototype.getContext;
    K.prototype.getContext = function (kind, ...a) { const g = get.call(this, kind, ...a); if (g && kind === "2d") { held.add(this); count(); } else if (g && /webgl/.test(kind) && this.style) c.gl.add(this); return g; };
    for (const side of ["width", "height"]) {
      const d = Object.getOwnPropertyDescriptor(K.prototype, side);
      Object.defineProperty(K.prototype, side, { ...d, set(v) { d.set.call(this, v); if (held.has(this)) count(); } });
    }
  }
  for (const K of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean)) {
    for (const name of ["texImage2D", "texSubImage2D"]) {
      const f = K.prototype[name];
      K.prototype[name] = function (...a) {
        // Six or seven arguments: a picture, whole. Nine or more: a size, then data, an offset, or null for an empty texture.
        const src = a.at(-1), at = name === "texImage2D" ? 3 : 4;
        const [w, h] = a.length < 9 ? [src?.naturalWidth || src?.videoWidth || src?.width, src?.naturalHeight || src?.videoHeight || src?.height] : a[8] === null ? [0, 0] : [a[at], a[at + 1]];
        if (w && h) { c.upload = Math.max(c.upload, w * h * 4); c.uploads++; }
        return f.apply(this, a);
      };
    }
    for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) { const f = K.prototype[name]; if (f) K.prototype[name] = function (...a) { c.draws++; return f.apply(this, a); }; }
  }
  window.requestAnimationFrame = (f) => c.frozen ? (waiting.push(f), 0) : raf((t) => c.frozen ? waiting.push(f) : f(t));
  c.go = () => { c.frozen = false; for (const f of waiting.splice(0)) raf(f); };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) c.longest = Math.max(c.longest, e.duration); }).observe({ type: "longtask", buffered: true }); } catch {}
  const look = () => {
    if (!document.querySelector(live)) return raf(look);
    c.liveAt = performance.now();
    document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, document.documentElement.scrollHeight);
    raf(() => raf(() => { c.frozen = true; }));                    // two frames to catch up, then the page's clock stops
  };
  raf(look);
}, live);
const done = async (code) => { await b.close(); process.exit(code); };
try { await p.goto(url, { waitUntil: "load" }); } catch (e) { console.error("could not load " + url + ": " + e.message.split("\n")[0]); await done(2); }
const isLive = await p.waitForFunction(() => window.__cost.frozen, null, { timeout: 15000, polling: 50 }).then(() => true, () => false);
if (!isLive) { console.log(`FAIL  the effect never went live (${live})${errs.length ? ": " + errs[0] : ""}`); await done(1); }
const early = await p.screenshot(); await p.evaluate(() => window.__cost.go());
// Finished: no upload for half a second, or ten seconds, for an effect that uploads for ever (a video).
for (let i = 0, n = -1; i < 20; i++) { const u = await p.evaluate(() => window.__cost.uploads); if (u === n) break; n = u; await p.waitForTimeout(500); }
const late = await p.screenshot();
const before = await p.evaluate(() => window.__cost.draws); await p.waitForTimeout(1000);
const c = await p.evaluate(() => ({ ...window.__cost, gl: 0 })), idle = c.draws - before, still = await p.evaluate((s) => !!document.querySelector(s), live);
const bare = async () => {
  await p.evaluate(() => { for (const x of window.__cost.gl) { x.__was = x.style.cssText; x.style.setProperty("visibility", "hidden", "important"); } }); await p.waitForTimeout(150);
  const s = await p.screenshot(); await p.evaluate(() => { for (const x of window.__cost.gl) x.style.cssText = x.__was; }); return s;
};
const foot = await bare(); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
const top = await p.screenshot(), head = await bare();
if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(out + "/after-jump.png", early); fs.writeFileSync(out + "/finished.png", late); fs.writeFileSync(out + "/live-page.png", foot); }
const q = await b.newPage();
// Of the 24 px squares where the live page has light against dark, the percentage with nothing like it in the effect, there
// or in the squares around it (a bend moves things a little). null when the live page shows nothing to compare with.
const missing = (fx, page) => q.evaluate(async ([a, z, B]) => {
  const px = async (s) => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const k = new OffscreenCanvas(i.width, i.height), g = k.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
  const range = ({ data, width, height }) => {
    const cols = Math.ceil(width / B), lo = [], hi = [];
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i += 4) { const k = Math.floor(y / B) * cols + Math.floor(x / B), v = .3 * data[i] + .59 * data[i + 1] + .11 * data[i + 2]; if (!(lo[k] <= v)) lo[k] = v; if (!(hi[k] >= v)) hi[k] = v; }
    return { cols, of: hi.map((v, k) => v - lo[k]) };
  };
  const x = range(await px(a)), y = range(await px(z)); let seen = 0, gone = 0;
  y.of.forEach((v, k) => {
    if (v < 80) return; seen++; let near = 0; const col = k % y.cols;
    for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) if (col + dx >= 0 && col + dx < y.cols) near = Math.max(near, x.of[k + dy * y.cols + dx] ?? 0);
    if (near < v / 3) gone++;
  });
  return seen ? 100 * gone / seen : null;
}, [fx.toString("base64"), page.toString("base64"), Math.round(24 * S)]);
const holes = [["two frames after a jump to the foot", await missing(early, foot)], ["at the foot, finished", await missing(late, foot)], ["at the head, finished", await missing(top, head)]];
const screen = W * H * S * S * 4, mb = (n) => (n / 1048576).toFixed(1) + " MB", of = (n) => `${mb(n)}, ${(n / screen).toFixed(2)} screens`;
let bad = 0, unknown = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? "ok    " : "FAIL  ") + t); };
say(still, `the effect is live, ${Math.round(c.liveAt)} ms after the page began${still ? "" : ", and then stood down: " + (errs[0] || "no reason given")}`);
say(c.peak <= limit * screen, `most held in 2D canvases at once: ${of(c.peak)} (limit ${limit})`);
say(c.upload <= limit * screen, `largest single upload: ${of(c.upload)} (limit ${limit})`);
for (const [when, n] of holes) if (n === null) { console.log(`?     missing ${when}: could not tell, the live page shows nothing under the effect`); unknown++; } else say(n <= gaps, `missing ${when}: ${n.toFixed(1)}% of what the page shows (limit ${gaps}%)`);
console.log(`      still held in 2D canvases when finished: ${mb(c.now || 0)}`);
console.log(`      longest the page was stopped: ${c.longest ? Math.round(c.longest) + " ms" : "under 50 ms"}`);
console.log(`      frames drawn in one idle second: ${idle}${idle > 5 ? " (nothing moved: can these be skipped? rule F7)" : ""}`);
await done(bad ? 1 : unknown ? 2 : 0);
