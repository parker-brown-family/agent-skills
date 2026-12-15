#!/usr/bin/env node
// Does the picture you press grow into the page it opens, and go home on Back? (rules M4 to M7)
// Presses --click (a card's link), reads the browser's own transition, and checks: the moving picture starts on the
// pressed picture, ends on the opened page's picture with the same proportions and inside the window, the new page is at
// its top before anything is drawn, the picture outlasts the page's fade and the whole is under --max ms, Back returns
// the picture to its card at the old scroll position, and nothing moves under prefers-reduced-motion.
// The opened page's picture is --main, or the largest picture on screen when --main is not given.
// Works for page loads (@view-transition) and for same-page routers (startViewTransition, Turbo).
//   node open-from-card.mjs URL --click 'a[data-card]' [--nth 0] [--main 'img.hero'] [--max 500] [--width 1000 --height 900]
// Needs Playwright with full Chromium. Exits 1 on any failure, 2 if it could not measure.
const args = process.argv.slice(2), url = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const click = opt("click"), nth = +opt("nth", 0), max = +opt("max", 500);
if (!url || !click) { console.error("usage: open-from-card.mjs URL --click SEL [--nth N] [--main SEL] [--max MS] [--width N --height N]"); process.exit(2); }
const { chromium } = await import(process.env.PLAYWRIGHT || "playwright");
const b = await chromium.launch({ channel: "chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-gpu"] });

// Runs in the page before its own scripts. Keeps one record per transition in sessionStorage, which survives a page load.
const watch = () => {
  const KEY = "__open_from_card", all = () => JSON.parse(sessionStorage.getItem(KEY) || "[]");
  const rect = (r) => ({ x: r.x, y: r.y, w: r.width, h: r.height });
  const follow = (vt) => {
    const rec = { ready: false };
    const save = () => { const l = all().filter((r) => r.id !== rec.id); l.push(rec); sessionStorage.setItem(KEY, JSON.stringify(l)); };
    rec.id = Date.now() + Math.random();
    vt.ready.then(() => {
      rec.ready = true; rec.y = scrollY;
      const an = document.getAnimations().filter((a) => a.effect?.pseudoElement?.startsWith("::view-transition"));
      const ms = (a) => a.effect.getComputedTiming().endTime;
      rec.total = Math.max(0, ...an.map(ms));
      rec.page = Math.max(0, ...an.filter((a) => /(old|new)\(root\)/.test(a.effect.pseudoElement)).map(ms));
      rec.groups = an.filter((a) => /group\((?!root\))/.test(a.effect.pseudoElement)).map((a) => {
        const name = a.effect.pseudoElement.match(/\((.*)\)/)[1], k = a.effect.getKeyframes()[0], m = new DOMMatrix(k.transform === "none" ? "" : k.transform);
        const has = (w) => an.some((x) => x.effect.pseudoElement === `::view-transition-${w}(${name})`);
        const el = [...document.querySelectorAll("*")].find((e) => getComputedStyle(e).viewTransitionName === name);
        return { name, ms: ms(a), paired: has("old") && has("new"), from: { x: m.e, y: m.f, w: parseFloat(k.width), h: parseFloat(k.height) }, to: el && rect(el.getBoundingClientRect()) };
      });
      save();
    }, (e) => { rec.error = String(e); save(); });
    vt.finished.then(() => { rec.done = true; rec.yEnd = scrollY; save(); }, () => {});
  };
  const start = document.startViewTransition;
  if (start) document.startViewTransition = function (...a) { const vt = start.apply(document, a); follow(vt); return vt; };
  addEventListener("pagereveal", (e) => { if (e.viewTransition) follow(e.viewTransition); });
};
const size = { width: +opt("width", 1000), height: +opt("height", 900) };
const open = async (reducedMotion) => {
  const ctx = await b.newContext({ viewport: size, reducedMotion }), p = await ctx.newPage();
  await p.addInitScript(watch);
  try { await p.goto(url, { waitUntil: "networkidle" }); await p.locator(click).nth(nth).scrollIntoViewIfNeeded({ timeout: 8000 }); }
  catch (e) { console.error("could not measure: " + e.message.split("\n")[0]); await b.close(); process.exit(2); }
  await p.evaluate(([s, n]) => { const r = document.querySelectorAll(s)[n].getBoundingClientRect(); scrollBy({ top: r.top - innerHeight * 0.45, behavior: "instant" }); }, [click, nth]);
  await p.waitForTimeout(800);
  const before = await p.evaluate(([s, n]) => {
    let el = document.querySelectorAll(s)[n]; while (el && !el.querySelector("img")) el = el.parentElement;
    const r = el?.querySelector("img").getBoundingClientRect(); return { y: scrollY, href: location.href, pic: r && { x: r.x, y: r.y, w: r.width, h: r.height } };
  }, [click, nth]);
  await p.evaluate(() => sessionStorage.removeItem("__open_from_card"));
  const last = async () => { await p.waitForTimeout(max + 1800); return p.evaluate(() => ({ t: JSON.parse(sessionStorage.getItem("__open_from_card") || "[]").at(-1) ?? null, y: scrollY, href: location.href })); };
  await p.locator(click).nth(nth).click();
  return { p, ctx, before, last };
};
let bad = 0;
const say = (ok, what, detail = "") => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${what}${detail ? `  (${detail})` : ""}`); };
const near = (a, c, px = 2) => !!a && !!c && ["x", "y", "w", "h"].every((k) => Math.abs(a[k] - c[k]) <= px);
const show = (r) => r ? `${Math.round(r.w)}×${Math.round(r.h)} at ${Math.round(r.x)},${Math.round(r.y)}` : "nothing";

const { p, ctx, before, last } = await open("no-preference");
const there = await last();
const mainPic = await p.evaluate((sel) => {
  const seen = (e) => { const r = e.getBoundingClientRect(); return Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); };
  const el = sel ? document.querySelector(sel) : [...document.querySelectorAll("img")].sort((a, c) => seen(c) - seen(a))[0];
  const r = el?.getBoundingClientRect(); return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
}, opt("main", ""));
if (there.href === before.href) { console.error("could not measure: the click opened nothing"); await b.close(); process.exit(2); }
if (!before.pic) { console.error("could not measure: no picture in or around " + click); await b.close(); process.exit(2); }
const g = there.t?.groups?.find((x) => x.paired && near(x.from, before.pic)) ?? there.t?.groups?.find((x) => x.paired);
say(!!there.t?.ready, "the page opens in a view transition", there.t?.error ?? "");
say(!!g && near(g.from, before.pic), "the moving picture starts on the one that was pressed", `pressed ${show(before.pic)}, starts ${show(g?.from)}`);
if (g) {
  say(near(g.to, mainPic) && g.to.y >= 0 && g.to.y < size.height, "it lands on the opened page's main picture, inside the window", `lands ${show(g.to)}, main picture ${show(mainPic)}`);
  say(!!g.to && Math.abs(g.from.w / g.from.h - g.to.w / g.to.h) < 0.03, "both ends have the same proportions", g.to ? `${(g.from.w / g.from.h).toFixed(2)} and ${(g.to.w / g.to.h).toFixed(2)}` : "");
  say(g.ms >= there.t.page && there.t.total <= max, "the picture outlasts the page's fade, and it is all quick", `picture ${g.ms} ms, page ${there.t.page} ms, limit ${max}`);
}
say(there.t ? there.t.y === 0 && there.y === 0 : there.y === 0, "the new page is at its top from the first frame", `scroll was ${Math.round(before.y)}, first frame ${there.t?.y ?? "unread"}, after ${there.y}`);
await p.goBack(); const home = await last(), h = home.t?.groups?.find((x) => x.paired && near(x.to, before.pic, 4));
say(home.href === before.href && Math.abs(home.y - before.y) <= 2, "Back returns to the same place", `scroll ${Math.round(home.y)}, was ${Math.round(before.y)}`);
say(!!h, "Back shrinks the picture into the card it came from", h ? `${show(h.from)} to ${show(h.to)}` : "");
await ctx.close();
const calm = await (await open("reduce")).last();
say(!(calm.t?.total > 1), "nothing moves under prefers-reduced-motion", `${calm.t?.total ?? 0} ms of animation`);
await b.close(); process.exit(bad ? 1 : 0);
