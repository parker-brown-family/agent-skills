// forward.js in a real Chromium, worked with a real mouse and keyboard on a brief that
// holds a film and a song made here with ffmpeg. Headless: no window opens.
//
//   node decision-brief/tests/forward.test.mjs [--shots DIR] [--broken]
//
// --broken runs the same page without forward.js, where every test must fail.
// Exit 0 passed, 1 failed, 77 skipped: no ffmpeg. A skip is never a pass.
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync, rmSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import { join, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { release, buildBrief } from '../fixtures/notes-format/brief.mjs';
import { launch } from '../fixtures/notes-format/browser.mjs';

const args = process.argv.slice(2), shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const DIR = mkdtempSync(join(tmpdir(), 'forward-test-'));
const ff = (...a) => spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { cwd: DIR });
/* A film whose frame says its own time: the white bar has grown to t/10 of the width. WebM, so any Chromium plays it. */
const made = ff('-f', 'lavfi', '-i', 'color=c=0x203040:s=640x360:r=25:d=10', '-f', 'lavfi', '-i', 'color=c=white:s=640x60:r=25:d=10', '-f', 'lavfi', '-i', 'sine=f=220:d=10',
  '-filter_complex', "[0][1]overlay=x='-640+64*t':y=150", '-map', '2:a', '-c:v', 'libvpx', '-b:v', '600k', '-g', '10', '-c:a', 'libvorbis', 'a film [1].webm');
if (made.error || made.status) { console.error('SKIPPED: ffmpeg could not make the film. Nothing was verified. ' + (made.stderr || '')); process.exit(77); }
ff('-f', 'lavfi', '-i', "aevalsrc='sin(440*2*PI*t)*gte(t,4)':d=8", '-c:a', 'libvorbis', 'song.ogg');
mkdirSync(join(DIR, 'b')); for (const to of ['b/song.ogg', 'song.ogg #2']) copyFileSync(join(DIR, 'song.ogg'), join(DIR, to));

const REL = release('current');
const extra = `<section id="m"><h2>Sound and picture</h2>
<figure id="film"><span class="lbl">The film</span><video controls preload="metadata" src="a%20film%20%5B1%5D.webm" style="width:100%"></video></figure>
<figure id="song"><span class="lbl">The song</span><audio controls src="song.ogg"></audio></figure></section>
<section id="two"><h2>Two films</h2>${'<video controls preload="auto" src="a%20film%20%5B1%5D.webm" style="width:45%"></video>'.repeat(2)}</section>
<figure id="names"><audio controls src="song.ogg"></audio><audio controls src="b/song.ogg"></audio><audio controls src="song.ogg%20%232"></audio></figure>
<figure id="corner"><video controls preload="auto" src="a%20film%20%5B1%5D.webm" style="width:300px;height:300px;padding:10px;object-fit:contain;object-position:left top"></video></figure>
<figure id="drip"><audio controls preload="none" src="drip.ogg"></audio></figure>
<figure id="flood"><audio controls preload="none" src="flood.ogg"></audio></figure>
<section id="long"><h2>A long part</h2>${'<p>Words that are read at their own size, however many there are of them on the page.</p>'.repeat(60)}</section>
<div style="overflow:hidden;transform:rotate(0deg);height:120px"><figure id="caged" style="height:110px"><span class="lbl">Caged by its parent</span></figure></div>
<table class="wide"><tr><th>Name</th><th>Cost</th></tr><tr><td>Alpha</td><td>1</td></tr><tr><td>Beta</td><td>2</td></tr></table>`;
let html = buildBrief(REL).replace('</main>', extra + '</main>');
if (!args.includes('--broken')) html = html.replace('</body>', () => '<script>' + readFileSync(new URL('../assets/forward.js', import.meta.url), 'utf8') + '</' + 'script></body>');
writeFileSync(join(DIR, 'brief.html'), html);

const KIND = { '.html': 'text/html', '.webm': 'video/webm', '.ogg': 'audio/ogg' };
const asked = {};   // what became of a fetch for a file with no end, which is how a live stream looks
const server = createServer((q, a) => {
  const endless = /(drip|flood)\.ogg/.exec(q.url)?.[1];
  if (endless) {
    a.writeHead(200, { 'Content-Type': 'audio/ogg' });
    const log = q.headers.range ? {} : asked[endless] = { sent: 0, open: true }, some = Buffer.alloc(endless === 'drip' ? 100 : 1e6);
    const more = () => { if (a.destroyed) return; log.sent += some.length; const room = a.write(some); endless === 'drip' ? setTimeout(more, 50) : room ? setImmediate(more) : a.once('drain', more); };
    a.on('close', () => { log.open = false; }).on('error', () => {}); return more();
  }
  const path = join(DIR, decodeURIComponent(q.url.split('?')[0]));
  let size; try { size = statSync(path).size; } catch { a.writeHead(404); return a.end(); }
  const r = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), from = r ? +r[1] : 0, to = r && r[2] ? +r[2] : size - 1;
  a.writeHead(r ? 206 : 200, { 'Content-Type': KIND[extname(path)] || 'audio/ogg', 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes', ...(r ? { 'Content-Range': `bytes ${from}-${to}/${size}` } : {}) });
  createReadStream(path, { start: from, end: to }).pipe(a).on('error', () => {});
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const HTTP = `http://127.0.0.1:${server.address().port}/brief.html`, FILE = 'file://' + join(DIR, 'brief.html');

const browser = await launch();
const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const rect = (p, sel) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; }, sel);
async function note(p, sel) {
  await p.locator(sel).first().scrollIntoViewIfNeeded();
  await p.locator(sel).first().hover();
  await p.locator(sel + ' > .note-btn').first().click();
  await p.waitForSelector('.fwd-stage', { timeout: 2500, state: 'attached' });
  await p.waitForFunction(() => !document.querySelector('[data-fwd-el]').getAnimations().length && !document.querySelector('#d-note').getAnimations().length);
}
const gone = (p) => p.waitForFunction(() => !document.querySelector('.fwd-stage'));
const notes = (p) => p.evaluate(() => BriefNotes.snapshot().notes);
const first = async (p) => Object.values(await notes(p))[0][0].text;
const at = (p, sel = '#film video') => p.evaluate((s) => document.querySelector(s).currentTime, sel);
const ready = (p, sel) => p.waitForFunction((s) => document.querySelector(s).duration > 0, sel);
async function dragTrack(p, a, b) {
  const t = await rect(p, '.fwd-track');
  await p.mouse.move(t.x + t.w * a, t.y + 20); await p.mouse.down();
  await p.mouse.move(t.x + t.w * (a + b) / 2, t.y + 20, { steps: 3 }); await p.mouse.move(t.x + t.w * b, t.y + 20, { steps: 3 }); await p.mouse.up();
}

test('the thing being noted is in front, larger, in focus, and the notes do not cover it', async (p, ok) => {
  const was = await rect(p, '#film');
  await note(p, '#film');
  const el = await rect(p, '#film'), box = await rect(p, '#d-note');
  ok(el.w > was.w || el.h > was.h, 'it grew', [was, el]);
  ok(el.b <= box.y || el.r <= box.x, 'the notes sit beside or below it', [el, box]);
  ok(el.x >= 0 && el.y >= 0 && box.b <= 900 && box.r <= 1100, 'both are inside the window', [el, box]);
  ok(await p.evaluate(() => { const r = document.querySelector('#film').getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('#film'); }), 'it is on top, and takes the mouse');
  ok(await p.evaluate(() => /blur/.test(getComputedStyle(document.querySelector('.fwd-shade')).backdropFilter)), 'the page behind is blurred');
  ok(await p.evaluate(() => document.activeElement.id) === 'note-text', 'the words have the keyboard');
});
test('closing puts the page back exactly as it was', async (p, ok) => {
  /* notes.js itself leaves the last title in its box and a style on its empty line; everything else must match to the letter. */
  const same = () => p.evaluate(() => document.documentElement.outerHTML.replace(/(id="note-(title|anchor)">)[^<]*/g, '$1').replace(/ style="display: block;">No notes/, '>No notes'));
  await p.evaluate(() => document.querySelector('#film').scrollIntoView({ block: 'center' }));
  const was = await same(), y = await p.evaluate(() => scrollY);
  for (const how of ['Escape', 'button', 'outside']) {
    await note(p, '#film');
    if (how === 'Escape') await p.keyboard.press('Escape');
    if (how === 'button') await p.click('#d-note .x');
    if (how === 'outside') await p.mouse.click(2, 450);
    await gone(p);
    const is = await same(), i = is.split('').findIndex((c, k) => c !== was[k]);
    ok(is === was, how + ' leaves no trace', [was.slice(Math.max(0, i - 60), i + 90), is.slice(Math.max(0, i - 60), i + 90)]);
    ok(Math.abs(await p.evaluate(() => scrollY) - y) < 2, how + ' leaves the page where it was');
  }
});
test('a range dragged on the timeline plays round and round, and is saved in the note', async (p, ok) => {
  await ready(p, '#film video'); await note(p, '#film');
  await dragTrack(p, .2, .4);
  const [a, b] = await p.evaluate(() => [...document.querySelectorAll('.fwd-tool input')].map((i) => i.value));
  ok(/^0:0[12]\.\d\d$/.test(a) && /^0:0[34]\.\d\d$/.test(b), 'the range is shown to the hundredth', [a, b]);
  ok(await p.evaluate(() => document.activeElement.id) === 'note-text', 'the mouse on the timeline leaves the keyboard with the words');
  await p.fill('.fwd-tool input >> nth=0', '2'); await p.keyboard.press('Enter');
  await p.fill('.fwd-tool input >> nth=1', '0:02.60'); await p.keyboard.press('Enter');
  await p.keyboard.press('Alt+p');
  const seen = []; for (let i = 0; i < 16; i++) { await p.waitForTimeout(110); seen.push(await at(p)); }
  ok(seen.every((t) => t >= 1.9 && t <= 2.85), 'it stays in the range', seen);
  ok(seen.some((t, i) => i && t < seen[i - 1]), 'it comes round again', seen);
  await p.fill('#note-text', 'Too slow.'); await p.keyboard.press('Control+Enter');
  ok(await first(p) === '[a film _1_.webm 0:02.00–0:02.60] Too slow.', 'the note names the file and the range', await first(p));
  ok(await p.evaluate(() => document.querySelector('#note-list .fwd-chip').textContent) === '▶ 0:02.00–0:02.60', 'and shows it as a button');
});
test('start and end are marked by ear while it plays', async (p, ok) => {
  await ready(p, '#song audio'); await note(p, '#song');
  await p.keyboard.press('Alt+p'); await p.waitForTimeout(500);
  await p.keyboard.press('Alt+i'); const a = await at(p, '#song audio'); await p.waitForFunction((a) => document.querySelector('#song audio').currentTime > a + .5, a);   // the song's own clock: a busy machine plays late
  await p.keyboard.press('Alt+o'); await p.waitForTimeout(300); await p.keyboard.press('Alt+p'); await p.waitForTimeout(60);
  const r = await p.evaluate(() => [...document.querySelectorAll('.fwd-tool input')].map((i) => +i.value.split(':')[1]));
  ok(Math.abs(r[0] - a) < .12 && r[1] - r[0] > .4 && r[1] - r[0] < 1, 'the range is what was heard between the two presses', [a, r]);
  ok(await p.evaluate(() => [...document.querySelectorAll('.fwd-row > button')].find((b) => /still/.test(b.textContent)).hidden), 'a song offers no stills');
});
test('the timeline draws the sound, and draws nothing where it may not read the file', async (p, ok) => {
  await ready(p, '#song audio'); await note(p, '#song');
  await p.waitForSelector('.fwd-track canvas[data-drawn]', { timeout: 4000, state: 'attached' });
  const ink = await p.evaluate(() => { const c = document.querySelector('.fwd-track canvas'), g = c.getContext('2d'); return [.25, .75].map((x) => { const d = g.getImageData(x * c.width, 0, 1, 100).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n; }); });
  ok(ink[0] <= 2 && ink[1] > 60, 'the quiet half is thin and the loud half is tall', ink);
  await dragTrack(p, .5, .6); await p.fill('#note-text', 'Here.'); await p.keyboard.press('Control+Enter');
  ok(await p.evaluate(() => document.querySelector('.fwd-track canvas').hasAttribute('data-drawn')), 'submitting does not make it blink');
  await p.goto(FILE); await ready(p, '#song audio'); await note(p, '#song'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => !document.querySelector('.fwd-track canvas').hasAttribute('data-drawn')), 'from the disk the track is plain, not flat');
  await dragTrack(p, .5, .75); await p.fill('#note-text', 'Still works.'); await p.keyboard.press('Control+Enter');
  ok(/^\[song\.ogg 0:0[34]\.\d\d–0:0[56]\.\d\d\] Still works\.$/.test(await first(p)), 'and a range is still taken', await first(p));
});
test('a still holds the frame it names, with a box drawn on it, and comes back after a reload', async (p, ok) => {
  await ready(p, '#film video'); await note(p, '#film');
  const t = await rect(p, '.fwd-track'); await p.mouse.click(t.x + t.w * .5, t.y + 20); await p.waitForTimeout(400);
  await p.keyboard.press('Alt+s'); await p.waitForSelector('.fwd-ink');
  await p.waitForTimeout(150);
  const i = await rect(p, '.fwd-ink'), v = await rect(p, '#film video');
  ok(Math.abs(i.x - v.x) < 2 && Math.abs(i.w - v.w) < 2 && Math.abs(i.h - v.h) < 2, 'the drawing area is the picture itself', [i, v]);
  await p.mouse.move(i.x + i.w * .25, i.y + i.h * .4); await p.mouse.down(); await p.mouse.move(i.x + i.w * .5, i.y + i.h * .6, { steps: 4 }); await p.mouse.up();
  await p.fill('#note-text', 'This edge.'); await p.keyboard.press('Control+Enter');
  ok(/^\[a film _1_\.webm; still 0:0(4\.9\d|5\.0\d) box 25%,40% to 50%,60%\] This edge\.$/.test(await first(p)), 'the note says the time and the box', await first(p));
  await p.reload(); await ready(p, '#film video'); await note(p, '#film');
  await p.waitForFunction(() => document.querySelector('#note-list .fwd-chip canvas')?.width === 240, null, { timeout: 6000 });
  const px = await p.evaluate(() => { const c = document.querySelector('#note-list .fwd-chip canvas'), g = c.getContext('2d'); return [.1, .9].map((x) => g.getImageData(c.width * x, c.height * .5, 1, 1).data[0]); });
  ok(px[0] > 200 && px[1] < 90, 'its picture is taken again, at five seconds of ten', px);
  await p.click('#note-list .fwd-chip'); await p.waitForTimeout(500);
  ok(Math.abs(await at(p) - 5) < .1 && await p.locator('.fwd-ink.seen .fwd-box').count() === 1, 'pressing it shows the frame and the box');
});
test('a range not yet submitted survives closing the box', async (p, ok) => {
  await ready(p, '#film video'); await note(p, '#film'); await dragTrack(p, .2, .4); await p.waitForTimeout(60);
  const a = await p.inputValue('.fwd-tool input >> nth=0');
  await p.keyboard.press('Escape'); await gone(p); await note(p, '#film'); await p.waitForTimeout(100);
  ok(a && await p.inputValue('.fwd-tool input >> nth=0') === a, 'it is still there', a);
});
test('a heading brings its whole part, at reading size, and the wheel scrolls it and not the page', async (p, ok) => {
  await note(p, '#long h2');
  const el = await rect(p, '#long'), y = await p.evaluate(() => scrollY);
  ok(el.h <= 900 && await p.evaluate(() => { const e = document.querySelector('#long'); return e.getBoundingClientRect().width / e.offsetWidth >= .99; }), 'words are not shrunk to fit', el);
  await p.mouse.move(el.x + 80, el.y + 80); await p.mouse.wheel(0, 300); await p.waitForTimeout(250);
  ok(await p.evaluate(() => document.querySelector('#long').scrollTop) > 100, 'it scrolls');
  await p.mouse.move(3, 400); await p.mouse.wheel(0, 300); await p.waitForTimeout(250);
  ok(await p.evaluate(() => scrollY) === y, 'the page behind does not');
});
test('a parent that clips and turns does not hold it back', async (p, ok) => {
  await note(p, '#caged');
  const el = await rect(p, '#caged');
  ok(el.h > 130 && await p.evaluate(() => { const r = document.querySelector('#caged').getBoundingClientRect(); return !!document.elementFromPoint(r.x + 20, r.bottom - 8).closest('#caged'); }), 'it is whole', el);
});
test('a row brings its table, with the row marked', async (p, ok) => {
  const row = p.locator('table.wide tr.notable').last();
  await row.scrollIntoViewIfNeeded(); await row.locator('.note-btn').click(); await p.waitForSelector('.fwd-stage', { timeout: 2500, state: 'attached' });
  ok(await p.evaluate(() => document.querySelector('[data-fwd-el]').tagName + document.querySelector('[data-fwd-row]').textContent.slice(0, 4)) === 'TABLEBeta', 'the table is forward and Beta is marked');
});
test('nothing behind can be reached, and a copy taken while it is open is the page at rest', async (p, ok) => {
  await note(p, '#film');
  for (let i = 0; i < 25; i++) await p.keyboard.press('Tab');
  ok(await p.evaluate(() => { const a = document.activeElement; return a === document.body || !!a.closest('[data-fwd-el],.fwd-stage'); }), 'Tab stays inside');
  const copy = await p.evaluate(() => { const d = {}; document.dispatchEvent(new CustomEvent('decision-brief:snapshot', { detail: d })); return d.html.replace(/<script[\s\S]*?<\/script>/g, ''); });
  ok(!/fwd|popover|inert/.test(copy) && copy.indexOf('id="d-note"') > copy.indexOf('id="notebar"'), 'no trace in the copy', (copy.match(/.{40}(fwd|popover|inert).{40}/) || [])[0]);
});
test('words alone are saved as words alone', async (p, ok) => {
  await note(p, '#film'); await p.fill('#note-text', 'Plain. [sic] Yes.'); await p.click('#d-note [data-note-action="add"]');
  ok(await first(p) === 'Plain. [sic] Yes.', 'nothing is added', await notes(p));
});
const go = (p, sel, t) => p.evaluate(([s, t]) => new Promise((ok) => { const v = document.querySelector(s); v.addEventListener('seeked', ok, { once: true }); v.currentTime = t; }), [sel, t]);
const V1 = '#two video:nth-of-type(1)', V2 = '#two video:nth-of-type(2)';
test('a range begun on one player and left for another ends where it was left', async (p, ok) => {
  await ready(p, V1); await ready(p, V2); await note(p, '#two h2');
  await go(p, V1, 2); await p.keyboard.press('Alt+i'); await go(p, V1, 4);
  await p.click('.fwd-tabs button >> nth=1'); await p.fill('#note-text', 'Here.'); await p.keyboard.press('Control+Enter');
  ok(await first(p) === '[a film _1_.webm 0:02.00–0:04.00] Here.', 'it runs from two to four', await first(p));
});
test('three files whose names would clash are told apart', async (p, ok) => {
  await ready(p, '#names audio:nth-of-type(3)'); await note(p, '#names');
  const names = await p.evaluate(() => [...document.querySelectorAll('.fwd-tabs button')].map((b) => b.textContent));
  ok(names.length === 3 && new Set(names).size === 3, 'each has a name of its own', names);
  await p.click('.fwd-tabs button >> nth=2'); await dragTrack(p, .5, .7); await p.fill('#note-text', 'Third.'); await p.keyboard.press('Control+Enter');
  await p.click('.fwd-tabs button >> nth=0'); await p.click('#note-list .fwd-chip');
  ok(await p.evaluate(() => [...document.querySelectorAll('.fwd-tabs button')].map((b) => b.getAttribute('aria-pressed')).join()) === 'false,false,true', 'and its range plays the third');
});
test('a still shows its own film when the reader has already moved to the next one', async (p, ok) => {
  await ready(p, V1); await ready(p, V2); await note(p, '#two h2'); await go(p, V1, 5);
  await p.evaluate(() => { [...document.querySelectorAll('.fwd-row > button')].find((b) => /still/.test(b.textContent)).click(); document.querySelectorAll('.fwd-tabs button')[1].click(); });
  await p.waitForTimeout(500); await p.click('.fwd-tabs button >> nth=0'); await p.waitForTimeout(100);
  const px = await p.evaluate(() => { const c = document.querySelector('.fwd-stills canvas'); return c.getContext('2d').getImageData(c.width * .1, c.height * .5, 1, 1).data[0]; });
  ok(px > 200, 'the bar has reached the left edge, as it has at five seconds', px);
});
test('boxes are measured on the frame, wherever the player puts it', async (p, ok) => {
  await ready(p, '#corner video'); await note(p, '#corner'); await go(p, '#corner video', 5); await p.keyboard.press('Alt+s'); await p.waitForSelector('.fwd-ink'); await p.waitForTimeout(100);
  const i = await rect(p, '.fwd-ink'), v = await rect(p, '#corner video'), k = await p.evaluate(() => { const v = document.querySelector('#corner video'); return v.getBoundingClientRect().width / v.offsetWidth; });
  ok(Math.abs(i.y - v.y - 10 * k) < 2 && Math.abs(i.x - v.x - 10 * k) < 2 && Math.abs(i.w / i.h - 16 / 9) < .02, 'the drawing area is at the top, where the picture is', [i, v, k]);
});
test("the page's own attributes come back", async (p, ok) => {
  const own = () => p.evaluate(() => [...document.querySelectorAll('#song,#d-note,#drip audio')].map((e) => [...e.attributes].map((a) => a.name + '=' + a.value).sort()));
  await p.evaluate(() => { const e = document.querySelector('#song'); e.setAttribute('popover', 'auto'); e.setAttribute('style', 'display:block;position:static'); document.querySelector('#d-note').setAttribute('style', '--mine: 1'); });
  const was = JSON.stringify(await own());
  for (const sel of ['#song', '#drip']) { await note(p, sel); await p.keyboard.press('Escape'); await gone(p); ok(JSON.stringify(await own()) === was, sel + ' is as it was', [was, await own()]); }
  const copy = await p.evaluate(() => { const d = {}; document.dispatchEvent(new CustomEvent('decision-brief:snapshot', { detail: d })); return new DOMParser().parseFromString(d.html, 'text/html').getElementById('d-note').getAttribute('style'); });
  ok(copy === '--mine: 1', 'and a copy keeps them', copy);
});
test('what was playing plays on, and what the note started stops', async (p, ok) => {
  const paused = () => p.evaluate(() => document.querySelector('#song audio').paused);
  await ready(p, '#song audio'); await p.evaluate(() => { const a = document.querySelector('#song audio'); a.muted = true; return a.play(); });
  await note(p, '#song'); await p.keyboard.press('Escape'); await gone(p); ok(!await paused(), 'it plays on');
  await p.evaluate(() => document.querySelector('#song audio').pause());
  await note(p, '#song'); await p.keyboard.press('Alt+p'); await p.waitForTimeout(150); ok(!await paused(), 'the note plays it'); await p.keyboard.press('Escape'); await gone(p); ok(await paused(), 'and closing stops it');
});
test('a file with no end is not read for ever', async (p, ok) => {
  await note(p, '#drip'); await p.waitForTimeout(300); ok(asked.drip?.open, 'it is being read'); await p.keyboard.press('Escape'); await gone(p); await p.waitForTimeout(400);
  ok(asked.drip && !asked.drip.open, 'closing the note stops it');
  await note(p, '#flood'); for (let i = 0; i < 80 && asked.flood?.open !== false; i++) await p.waitForTimeout(100);
  ok(asked.flood && !asked.flood.open && asked.flood.sent < 400e6, 'and a flood is cut off', asked.flood);
});
test('with motion allowed, the film flies up and the notes zip open', async (p, ok) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' }); await p.reload();
  await p.locator('#film').scrollIntoViewIfNeeded(); await p.locator('#film').hover(); await p.locator('#film > .note-btn').click();
  ok(await p.evaluate(() => ['#film', '#d-note'].every((s) => document.querySelector(s).getAnimations().length === 1)), 'both are moving');
});
test('the note box shows again after memory was cleared while the last one closed', async (p, ok) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' }); await p.reload();
  const c = await p.context().newCDPSession(p);
  for (let i = 0; i < 3; i++) {
    await p.locator('#film').hover(); await p.locator('#film > .note-btn').click(); await p.waitForTimeout(700);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('#d-note')).clipPath) === 'none', 'the box is there to be seen, opening ' + (i + 1));
    /* The film takes longer home than its box, so there is time to clear memory between the two. */
    await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('#film').getAnimations().forEach((a) => { a.playbackRate = .3; }));
    await p.waitForTimeout(400); await c.send('HeapProfiler.collectGarbage'); await gone(p);
  }
});

let bad = 0;
for (const t of tests) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 }, reducedMotion: 'reduce' }), p = await ctx.newPage(), wrong = [];
  p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => wrong.push('page error: ' + e.message));
  const ok = (yes, what, got) => { if (!yes) wrong.push(what + (got === undefined ? '' : ', got ' + JSON.stringify(got))); };
  try { await p.goto(HTTP); await t.fn(p, ok); } catch (e) { wrong.push(String(e.message).split('\n')[0]); }
  if (shots) await p.screenshot({ path: join(shots, t.name.slice(0, 40).replace(/\W+/g, '-') + '.png') });
  await ctx.close();
  if (wrong.length) bad++;
  console.log((wrong.length ? 'FAIL ' : 'ok   ') + t.name + wrong.map((w) => '\n       ' + w).join(''));
}
await browser.close(); server.close(); rmSync(DIR, { recursive: true, force: true });
console.log(`${tests.length - bad} of ${tests.length} passed`);
process.exit(bad ? 1 : 0);
