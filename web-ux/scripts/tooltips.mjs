#!/usr/bin/env node
// Do the tooltips behave (section 13)? Opens each page and checks that no element is left with a native title (the
// browser's grey line), then hovers each --hover target and checks that one tooltip opens within --wait ms, that it is
// fully inside the window, that it does not cover the thing it describes, that Esc closes it, and that moving the pointer
// off the target closes it too. Prints each failure with the page and the selector.
// Exits 1 if any check fails, 2 if it could not measure (a --hover selector matched nothing).
//   node tooltips.mjs URL [URL]... [--hover SEL]... [--tip '[role=tooltip]'] [--wait 700] [--look '{"k":"v"}']
// --hover  an element to hover on every page where it exists; repeat for each kind of tooltip.
// --tip    the tooltip element; it counts as open while its computed visibility is visible and opacity above 0.5.
// --look   localStorage to set before each page loads, as a JSON object of key to string value.
// SVG <title> children are not counted: they are an accessible name, and a page may keep them on purpose.
// Needs Playwright. Set PLAYWRIGHT to its index.mjs if `import('playwright')` does not resolve from here.
const args = process.argv.slice(2), flags = new Set(['--hover', '--tip', '--wait', '--look']);
const urls = args.filter((a, i) => !a.startsWith('--') && !flags.has(args[i - 1]));
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const all = k => args.flatMap((a, i) => (a === '--' + k ? [args[i + 1]] : []));
if (!urls.length) { console.error('usage: tooltips.mjs URL [URL]... [--hover SEL]... [--tip SEL] [--wait MS] [--look JSON]'); process.exit(2); }
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const TIP = opt('tip', '[role=tooltip]'), WAIT = +opt('wait', 700), look = JSON.parse(opt('look', '{}')), hovers = all('hover');
const b = await chromium.launch(), fails = []; let measured = 0;
const ok = (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'}  ${what}`); if (!cond) fails.push(what); return cond; };
const shown = p => p.evaluate(sel => [...document.querySelectorAll(sel)].filter(t => { const c = getComputedStyle(t); return c.visibility === 'visible' && +c.opacity > 0.5 && t.getBoundingClientRect().width > 0; }).map(t => { const r = t.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, text: t.textContent.trim().slice(0, 60) }; }), TIP);
for (const url of urls) {
  const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
  await p.addInitScript(l => { for (const [k, v] of Object.entries(l)) localStorage.setItem(k, v); }, look);
  await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
  const native = await p.evaluate(() => [...document.querySelectorAll('[title]')].filter(n => !(n instanceof SVGElement)).map(n => n.tagName.toLowerCase() + (n.className && typeof n.className === 'string' ? '.' + n.className.split(' ')[0] : '') + ': ' + n.getAttribute('title').slice(0, 40)));
  ok(!native.length, `${url}: no native title left (${native.length}${native.length ? ', e.g. ' + native.slice(0, 3).join(' | ') : ''})`);
  for (const sel of hovers) {
    const n = await p.$(sel); if (!n) continue; measured++;
    await n.scrollIntoViewIfNeeded(); await p.mouse.move(2, 500); await p.waitForTimeout(250);
    const box = await n.boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(WAIT);
    const t = await shown(p), at = await n.boundingBox();
    if (!ok(t.length === 1, `${url} ${sel}: one tooltip open (${t.length})`)) continue;
    const r = t[0], inside = r.x >= 0 && r.y >= 0 && r.r <= 1440 && r.b <= 1000;
    const covers = !(r.r <= at.x || r.x >= at.x + at.width || r.b <= at.y || r.y >= at.y + at.height);
    ok(inside, `${url} ${sel}: inside the window`); ok(!covers, `${url} ${sel}: does not cover its target ("${r.text}")`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(250); ok(!(await shown(p)).length, `${url} ${sel}: Esc closes it`);
    await p.mouse.move(2, 500); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(WAIT);
    await p.mouse.move(2, 500); await p.waitForTimeout(400); ok(!(await shown(p)).length, `${url} ${sel}: leaving closes it`);
  }
  await p.close();
}
await b.close();
if (hovers.length && !measured) { console.log('no --hover selector matched on any page'); process.exit(2); }
process.exit(fails.length ? 1 : 0);
