#!/usr/bin/env node
// Does a triage screen behave (section 11)? A belt of cards over one open item, on a page that never scrolls.
// Opens the page at each window size and checks that the page itself cannot scroll and the way out is on screen; then, at
// the first size, that the belt is wider than the window and its cards are one width, that the wheel over the belt moves
// the belt and nothing else, that a press on a card's own buttons leaves the open item where it was, that a press on the
// card opens it, and that exactly one item is open with a workspace that may scroll.
// Exits 1 if any check fails, 2 if it could not measure (no belt, fewer than two cards, no open item).
//   node triage-screen.mjs URL --belt SEL --card SEL --sheet SEL --scroller SEL [--action SEL]... [--out SEL]
//     [--sizes 1056x928,1056x1880,700x900] [--wait 700]
// --card      one card on the belt; hidden ones are ignored. The open one is the card with aria-selected="true".
// --sheet     the open item's surface; hidden ones are ignored, and exactly one must be showing.
// --scroller  the one part allowed to scroll, inside the open sheet.
// --action    a control inside a card that does its own job (play, open elsewhere). Repeat for each kind.
// --out       the main control that leaves the page, inside the open sheet; it must be on screen at every size.
// Links are never followed: a click's navigation is cancelled, and requests to other hosts are refused.
// Needs Playwright. Set PLAYWRIGHT to its index.mjs if `import('playwright')` does not resolve from here.
const args = process.argv.slice(2), flags = new Set(['--belt', '--card', '--sheet', '--scroller', '--action', '--out', '--sizes', '--wait']);
const url = args.find((a, i) => !a.startsWith('--') && !flags.has(args[i - 1]));
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const all = k => args.flatMap((a, i) => (a === '--' + k ? [args[i + 1]] : []));
if (!url || !opt('belt') || !opt('card') || !opt('sheet') || !opt('scroller')) {
  console.error('usage: triage-screen.mjs URL --belt SEL --card SEL --sheet SEL --scroller SEL [--action SEL]... [--out SEL] [--sizes WxH,WxH] [--wait MS]'); process.exit(2); }
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const S = { belt: opt('belt'), card: opt('card'), sheet: opt('sheet'), scroller: opt('scroller'), out: opt('out') }, actions = all('action'), wait = +opt('wait', 700);
const sizes = opt('sizes', '1280x900,700x900').split(',').map(s => s.split('x').map(Number));
const b = await chromium.launch(), fails = [], errs = [];
const ok = (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'}  ${what}`); if (!cond) fails.push(what); };
const done = async code => { await b.close(); if (errs.length) console.log('page errors:', errs.join(' | ')); process.exit(code); };
const open = async (w, h) => { const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  const home = (() => { try { return new URL(url).host; } catch (_) { return ''; } })();
  await p.route('**/*', r => { const u = new URL(r.request().url()); return /^https?:$/.test(u.protocol) && u.host !== home && !/^(127\.0\.0\.1|localhost)(:|$)/.test(u.host) ? r.abort() : r.continue(); });
  try { await p.goto(url); } catch (e) { console.error('could not load ' + url + ': ' + e.message.split('\n')[0]); await done(2); }
  await p.waitForTimeout(wait); return p; };
const look = p => p.evaluate(s => { const vis = q => [...document.querySelectorAll(q)].filter(e => !e.hidden && e.getClientRects().length);
  const cards = vis(s.card), sheets = vis(s.sheet), belt = document.querySelector(s.belt), sel = cards.findIndex(c => c.getAttribute('aria-selected') === 'true');
  const sc = sheets[0] && sheets[0].querySelector(s.scroller), out = s.out && sheets[0] ? sheets[0].querySelector(s.out) : null, r = out && out.getBoundingClientRect();
  return { cards: cards.length, widths: [...new Set(cards.map(c => Math.round(c.getBoundingClientRect().width)))], sheets: sheets.length, sel,
    belt: belt ? { wide: belt.scrollWidth > belt.clientWidth + 1, left: Math.round(belt.scrollLeft) } : null,
    page: { h: document.documentElement.scrollHeight, vh: innerHeight, w: document.documentElement.scrollWidth, vw: innerWidth, y: Math.round(scrollY), x: Math.round(scrollX) },
    scroller: sc ? getComputedStyle(sc).overflowY : null, out: r ? r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 : null,
    openId: sheets[0] ? [...document.querySelectorAll(s.sheet)].indexOf(sheets[0]) : -1 }; }, S);

for (const [w, h] of sizes) {
  const p = await open(w, h), m = await look(p);
  if (!m.belt || m.cards < 2 || m.sheets < 1) { console.error(`${w}x${h}: could not measure (belt ${!!m.belt}, ${m.cards} cards showing, ${m.sheets} open)`); await done(2); }
  ok(m.page.h <= m.page.vh && m.page.w <= m.page.vw, `${w}x${h}: the page cannot scroll (content ${m.page.w}x${m.page.h} in a ${m.page.vw}x${m.page.vh} window)`);
  // overflow: hidden still scrolls when a script asks it to (scrollIntoView, focus): ask, then look
  await p.evaluate(() => { scrollTo(0, 99999); document.documentElement.scrollTop = 99999; document.body.scrollTop = 99999; });
  const after = await p.evaluate(() => [Math.round(scrollY), Math.round(document.documentElement.scrollTop), Math.round(document.body.scrollTop)]);
  ok(after.every(v => v === 0), `${w}x${h}: asked to scroll, the page stays at the top (${after.join(', ')})`);
  ok(m.sheets === 1, `${w}x${h}: exactly one item is open (${m.sheets})`);
  if (S.out) ok(m.out === true, `${w}x${h}: the way out is on screen`);
  await p.context().close();
}
const p = await open(...sizes[0]), m0 = await look(p);
ok(m0.belt.wide, 'the belt is wider than the window, so it moves sideways');
ok(m0.widths.length === 1, `every card is one width (${m0.widths.join(', ')} px)`);
ok(['auto', 'scroll'].includes(m0.scroller), `the open item's workspace may scroll (overflow-y: ${m0.scroller})`);
ok(m0.sel >= 0, 'one card is marked as the open one (aria-selected="true")');
await p.locator(S.belt).hover(); await p.mouse.wheel(0, 300); await p.waitForTimeout(150);
const m1 = await look(p);
ok(m1.belt.left > m0.belt.left && m1.page.y === 0 && m1.page.x === 0, `the wheel over the belt moves the belt (${m0.belt.left} to ${m1.belt.left} px) and not the page`);
await p.evaluate(s => { document.querySelector(s).scrollLeft = 0; }, S.belt);
// a card's own buttons do their job and leave the open item alone
const other = `${S.card}:not([hidden]):not([aria-selected="true"])`;
for (const a of actions) {
  const el = p.locator(`${other} ${a}`).first();
  if (!(await el.count())) { console.log(`skip  no card that is not open has ${a}`); continue; }
  await el.evaluate(x => x.addEventListener('click', e => { if (x.closest('a')) e.preventDefault(); }, { once: true }));
  await el.scrollIntoViewIfNeeded(); await el.click(); await p.waitForTimeout(200);
  const m = await look(p);
  ok(m.openId === m0.openId && m.sheets === 1, `pressing ${a} on another card leaves the open item where it was`);
  await el.evaluate(x => { if (x.tagName === 'BUTTON') x.click(); }); await p.waitForTimeout(100);  // a toggle (play) is put back
}
// the card itself opens: press it where it has no control of its own
const card = p.locator(other).first(); await card.scrollIntoViewIfNeeded();
const spot = await card.evaluate((c, acts) => { const taken = acts.flatMap(a => [...c.querySelectorAll(a)]).map(e => e.getBoundingClientRect()), r = c.getBoundingClientRect();
  for (let y = r.top + 6; y < r.bottom - 4; y += 6) for (let x = r.left + 6; x < r.right - 4; x += 12) {
    if (!taken.some(t => x >= t.left - 2 && x <= t.right + 2 && y >= t.top - 2 && y <= t.bottom + 2) && c.contains(document.elementFromPoint(x, y))) return { x: x - r.left, y: y - r.top }; }
  return null; }, actions);
if (!spot) { console.error('could not find a spot on a card that is not one of its own controls'); await done(2); }
await card.click({ position: spot }); await p.waitForTimeout(200);
const m2 = await look(p);
ok(m2.openId !== m0.openId && m2.sheets === 1 && m2.page.y === 0, 'pressing a card opens that item, alone, and the page does not move');
console.log(fails.length ? `\nFAILED ${fails.length}` : '\nPASSED');
await done(fails.length ? 1 : 0);
