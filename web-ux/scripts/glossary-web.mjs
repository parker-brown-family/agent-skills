#!/usr/bin/env node
// Is a glossary a web (section 12)? Opens a terms page and checks that every in-page link inside a term card lands on
// something on the page, that every card links to at least one other card, and that every relation drawn as mutual
// (alternatives, see also) is drawn on both cards. Prints each failure with the card it is on.
// Exits 1 if any check fails, 2 if it could not measure (no cards found).
//   node glossary-web.mjs URL --card SEL [--mutual SEL]... [--wait 500]
// --card    one term's card; it must carry the id its links point at (#t-grpo on <div class="card" id="t-grpo">).
// --mutual  a list inside a card whose links must be returned: the target card's list of the same selector links back.
//           Repeat for each mutual kind, e.g. --mutual 'ul[data-rel=rivals]' --mutual 'ul[data-rel=see]'.
// Needs Playwright. Set PLAYWRIGHT to its index.mjs if `import('playwright')` does not resolve from here.
const args = process.argv.slice(2), flags = new Set(['--card', '--mutual', '--wait']);
const url = args.find((a, i) => !a.startsWith('--') && !flags.has(args[i - 1]));
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const all = k => args.flatMap((a, i) => (a === '--' + k ? [args[i + 1]] : []));
if (!url || !opt('card')) { console.error('usage: glossary-web.mjs URL --card SEL [--mutual SEL]... [--wait MS]'); process.exit(2); }
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(+opt('wait', 500));
const r = await p.evaluate(([card, mutual]) => {
  const cards = [...document.querySelectorAll(card)].filter(c => c.id), ids = new Set(cards.map(c => c.id)), out = { cards: cards.length, dead: [], orphan: [], oneway: [] };
  const to = a => decodeURIComponent(a.getAttribute('href').slice(1));
  for (const c of cards) {
    const links = [...c.querySelectorAll('a[href^="#"]')].filter(a => a.getAttribute('href').length > 1);
    for (const a of links) if (!document.getElementById(to(a))) out.dead.push(`${c.id} → #${to(a)} (${a.textContent.trim()})`);
    if (!links.some(a => ids.has(to(a)) && to(a) !== c.id)) out.orphan.push(c.id);
    for (const sel of mutual) for (const a of c.querySelectorAll(`${sel} a[href^="#"]`)) {
      const t = document.getElementById(to(a)); if (!t || !ids.has(t.id)) continue;
      if (![...t.querySelectorAll(`${sel} a[href^="#"]`)].some(x => to(x) === c.id)) out.oneway.push(`${sel}: ${c.id} → ${t.id}, not back`);
    }
  }
  return out;
}, [opt('card'), all('mutual')]);
await b.close();
if (!r.cards) { console.log('no cards matched', opt('card')); process.exit(2); }
const ok = (list, what) => { console.log(`${list.length ? 'FAIL' : 'ok  '}  ${what}${list.length ? ': ' + list.length : ''}`); for (const x of list.slice(0, 12)) console.log('      ' + x); return !list.length; };
console.log(`${r.cards} term cards`);
const pass = [ok(r.dead, 'every in-page link lands on the page'), ok(r.orphan, 'every card links to another card'), ok(r.oneway, 'mutual relations are drawn both ways')].every(Boolean);
process.exit(pass ? 0 : 1);
