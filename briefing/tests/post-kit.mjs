// The posting kit (assets/post-kit.js, reference/posting.md), in an isolated headless Chromium: no live desktop,
// no profile, and no drag helper ever answers, so no drag window can open. The sidecar names a closed port.
// Proves: both copy cards copy exactly the text they show; the counter weighs links as X does and flags 280;
// ⇱ with an unanswering helper, and with none, falls back to copying the path and says so; every kit figure takes a note.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { accessSync, constants, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const executable = p => { try { accessSync(p, constants.X_OK); return true; } catch { return false; } };
const browserPath = process.env.CHROMIUM && executable(process.env.CHROMIUM) ? process.env.CHROMIUM
  : ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'chrome']
    .flatMap(n => (process.env.PATH || '').split(delimiter).map(d => join(d, n))).find(executable);
if (typeof WebSocket === 'undefined' || !browserPath) { console.error('SKIPPED: needs Node 22+ and Chromium. Nothing was verified.'); process.exit(77); }

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const work = mkdtempSync(join(tmpdir(), 'briefing-post-kit-'));
const film = '/srv/films/news-curved-16x9.mp4';
const post = 'AI | Evening News\nNo data retention woes.\nAI security mundane run of the mill';
const follow = 'The stories, and where they come from\n\nA long sentence about the first story\nhttps://example.org/' + 'a'.repeat(120) + '\n\nTerms of the Art\nZero Data Retention: https://example.org/zdr';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const source = `<!doctype html>
<html lang="en"><head><title>Post kit test</title><!-- briefing: {"id": "post-kit-test", "purpose": "summary"} --><script src=".post-drag.js"></script><!--BRIEF:head--></head><body>
<!--brief-content-->
<header class="top"><div class="wrap"><div class="opening" id="top" data-brief-anchor="top"><h1>Post kit test</h1> <p class="lede">Ready to post.</p></div><nav class="sections"></nav></div></header>
<main class="wrap"><section class="pane post-kit" data-post-kit><h2 id="sec-post" data-brief-anchor="sec-post"><span class="n">01</span> Post it</h2>
<figure id="fig-film" data-brief-anchor="fig-film"><video controls preload="none"></video><div class="post-acts"><button class="gel" id="drag" data-post-drag="${film}">⇱ drag into X</button><button class="gel" id="path" data-post-path="${film}">⧉ path</button></div><figcaption><b>The film.</b></figcaption></figure>
<figure id="fig-post" data-brief-anchor="fig-post" class="post-card" data-post-card data-post-limit="280"><div class="post-text" data-post-text>${esc(post)}</div><div class="post-acts"><button class="gel" id="copy-post" data-post-copy="the post">⧉ Copy the post</button><span class="post-count"></span></div><figcaption><b>a) The post.</b></figcaption></figure>
<figure id="fig-follow" data-brief-anchor="fig-follow" class="post-card" data-post-card data-post-limit="280"><div class="post-text" data-post-text>${esc(follow)}</div><div class="post-acts"><button class="gel" id="copy-follow" data-post-copy="the follow-up">⧉ Copy the follow-up</button><span class="post-count"></span></div><figcaption><b>b) The follow-up.</b></figcaption></figure>
</section></main>
<!--/brief-content-->
<!--BRIEF:notes--></body></html>
`;
writeFileSync(join(work, 'post.src.html'), source);
// port 9 (discard) is closed on any ordinary machine: the helper never answers, so nothing can open a window
writeFileSync(join(work, '.post-drag.js'), 'window.POST_DRAG = {port: 9, token: "test", start: "start the helper"};\n');
execFileSync('python3', [join(root, 'scripts/brief.py'), 'html', join(work, 'post.src.html'), join(work, 'post.html'), '--no-wall'], { stdio: 'ignore' });

const chromium = spawn(browserPath, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run',
  '--no-default-browser-check', '--remote-debugging-port=0', '--user-data-dir=' + join(work, 'profile'), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let ws;
try {
  const endpoint = await new Promise((done, fail) => {
    let log = ''; const timer = setTimeout(() => fail(new Error('Chromium endpoint timeout')), 15000);
    chromium.stderr.on('data', d => { log += d; const m = log.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(timer); done(m[1]); } });
  });
  ws = new WebSocket(endpoint); await once(ws, 'open');
  const pending = new Map(); let serial = 0;
  ws.onmessage = ({ data }) => { const m = JSON.parse(String(data)); const p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.fail(new Error(JSON.stringify(m.error))) : p.done(m.result); } };
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => { const id = ++serial; pending.set(id, { done, fail }); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (m, p) => send(m, p, sessionId);
  await call('Page.enable');
  // capture what would reach the clipboard, by either route the kit takes
  await call('Page.addScriptToEvaluateOnNewDocument', { source: `window.BRIEF_READING_HOST={recording:false}; window.__copied=[];
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>{window.__copied.push(t);return Promise.resolve();}}});
    document.execCommand=()=>{window.__copied.push(document.activeElement&&document.activeElement.value);return true;};` });
  const evaluate = async expression => { const o = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (o.exceptionDetails) throw new Error(JSON.stringify(o.exceptionDetails)); return o.result.value; };
  await call('Page.navigate', { url: pathToFileURL(join(work, 'post.html')).href });
  for (const until = Date.now() + 10000; Date.now() < until;) { if (await evaluate("document.readyState==='complete' && !!document.querySelector('h2.notable')")) break; await new Promise(r => setTimeout(r, 50)); }
  const settle = () => new Promise(r => setTimeout(r, 400));
  const toast = () => evaluate("document.querySelector('.post-toast')?.textContent || ''");
  const results = {};

  results.notes = await evaluate(`['fig-film','fig-post','fig-follow'].map(id=>!!document.querySelector('#'+id+' > .note-btn'))`);
  assert.deepEqual(results.notes, [true, true, true], 'every kit figure takes a note');
  results.counts = await evaluate(`[...document.querySelectorAll('.post-count')].map(e=>[e.textContent,e.classList.contains('over')])`);
  assert.deepEqual(results.counts[0], [post.length + ' / 280', false], 'the post counts as X does and fits');
  const weighed = follow.replace(/https?:\/\/\S+/g, 'x'.repeat(23)).length;
  assert.deepEqual(results.counts[1], [weighed + ' / 280', weighed > 280], 'a link weighs 23, however long');

  await evaluate("document.getElementById('copy-post').click()"); await settle();
  await evaluate("document.getElementById('copy-follow').click()"); await settle();
  results.copied = await evaluate('window.__copied');
  assert.deepEqual(results.copied, [post, follow], 'each card copies exactly the text it shows');

  await evaluate("document.getElementById('drag').click()"); await new Promise(r => setTimeout(r, 1500));
  results.deadHelper = [await toast(), (await evaluate('window.__copied')).at(-1)];
  assert.match(results.deadHelper[0], /not answering/, 'an unanswering helper is said, not hidden');
  assert.equal(results.deadHelper[1], film, 'and the path is copied instead');

  await evaluate("delete window.POST_DRAG; document.getElementById('drag').click()"); await settle();
  results.noHelper = [await toast(), (await evaluate('window.__copied')).at(-1)];
  assert.match(results.noHelper[0], /No drag helper/, 'a page with no helper says so');
  assert.equal(results.noHelper[1], film);

  await evaluate("document.getElementById('path').click()"); await settle();
  assert.match(await toast(), /Path copied/);
  console.log(JSON.stringify({ passed: true, ...results }, null, 1));
} finally {
  try { ws?.close(); } catch {}
  chromium.kill('SIGKILL');
  rmSync(work, { recursive: true, force: true });
}
