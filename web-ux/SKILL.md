---
name: web-ux
description: "How a web page should behave, as rules you can test: nothing moves under the reader while they type or read, search finds what a person would actually type, every jump lands lit on the one thing it went to, a tooltip is a small organised card in the site's look rather than the browser's grey line, dense results arrive organised, the keyboard works without the mouse from the moment anything opens, a page turn lands on the page it names, a page switch changes the page but never the ground behind it, a picture pressed in a list grows into the top of the page it opens and Back shrinks it home, every site ships light and dark, an embedded demo of somebody else's site is framed as theirs with its own settings and its own colours, a page someone plays with clears in one tap with Undo and never turns a drag into a click, and a document shown inside a themed site wears the theme with the original one click away, an effect that draws a picture of the page (a CRT bend, a lens) puts every pixel where the live page is, at every browser zoom, and costs little memory and no visible wait because it is drawn in strips, and a queue of tasks or messages to work through is a triage screen: one page that never scrolls, a belt of cards over the one open item, with the way out on the right, a heading or a name breaks between words and shrinks when one word is too long, never in the middle of a word, and a glossary is a web: every term says where it sits in the process, names what could take its place, and links each related term to an entry of its own, both ways. Each rule names the failure that earned it and the check that catches it, including scripts that measure whether an overlay holds still, whether its keys work the moment it opens, and what a page switch looks like frame by frame. Use when building or reviewing any interactive web surface — a search box or command palette, a dialog, a results list, a reader, a dashboard, a private project site — and when someone says it \"jumps around\", \"is too snappy\", \"snaps\" or \"throbs\" between pages, the wallpaper or background \"keeps changing\", view transitions, a card that opens its own page, a \"similar\" or \"more by\" row, a gallery or marketplace, a picture that \"grows into place\", a shared-element or hero transition, \"can't find X\", \"is too dense\", \"needs keyboard nav\", \"the arrow keys do nothing\", a PDF or document reader, a PDF that \"looks too white\" in a dark theme, a WebGL or canvas layer over the page, a CRT effect, text that is \"hard to read\", \"low contrast\" or \"can't read the selected one\", checking colours across themes, clicks that \"land beside\" what is drawn, a \"pixel target offset\", something wrong \"only at 90% zoom\", a page that is \"slow\" or \"heavy\", \"uses too much memory\", \"make it faster\", web performance, keyboard shortcuts, a queue of things to send, call, answer or review one at a time, a \"triage\" layout, a \"conveyor belt\" of cards, a campaign or outreach manager, a page that \"never scrolls\", a \"work surface\" for getting through a list, a glossary, terms of art or \"Wikipedia style\" related terms, tooltips, a \"title\" attribute, hover text that looks \"machine-like\", \"web UX\", or \"/web-ux\". For how it looks (colour, type, spacing, depth, motion timings), use design-language; this skill is how it acts."
license: MIT
---

# Web UX: how a page behaves

`design-language` decides how a surface looks. This skill decides what it does when someone uses it. Every rule here is a
sentence a script or a reviewer can check, and each one comes from a failure that actually shipped. Read the rules
before building an interactive surface. Before handing it over, run the checks at the bottom.

## 1. Hold still

**H1. An overlay opens where it will sit when it is full.** A dialog, palette or popover that grows with its content is
anchored at the top (`margin: 9vh auto auto`), never centred. Its results grow downward and scroll inside it. A centred
modal re-centres on every keystroke that changes the result count, so the input jumps under the cursor. *Specimen:* a
search dialog whose results went from 0 to 5 to 30 as the reader typed was called "a bit TOO snappy … it jumps around".
Measured, its input sat at 421 px with the box empty and jumped to 115 px on the first letter. Pinned at the top, the input stayed at 104 px through every query.

**H2. Fast is good; moving is not.** Respond on every keystroke, but keep everything already on screen where it was. Space
that will be filled (an image, a count, a results area) is reserved before it fills.

**H3. Background layers never depend on foreground code by accident.** A page that runs as one script shares one scope. Two
`function pick` declarations in the same IIFE hoist, and the later one wins silently: a search feature's `pick` replaced the
wallpaper's, and the wallpaper vanished from every page. Give every function in a shared scope a unique name, and keep a
test that fails on a duplicate declaration (`scripts/dup-functions.sh`).

**H4. A layer drawn over the page never takes the page's input.** An effect laid over the content (a CRT bend, a
canvas, a glass sheen) passes every click through to what is under it, mapped through any distortion it draws, and the
page under it stays see-through while the layer waits for its first frame, so the page never flashes flat in between.
Where the effect cannot run (no WebGL2, a page taller than the GPU's largest texture, a narrow screen), a flat stand-in
takes its place and the page still works. When the layer draws a *picture* of the page, the picture and the page must
agree to the pixel: section 7.

**H5. An overlay about a thing shows the thing.** A comment box opened over the middle of the page and blurred everything
behind it, the passage being commented on included. Parker, 2026-12-17: *"we need to see the element that we're
annotating. It's fine to have the background blurred ... brings forward the element that we are annotating so that it
fills the entire screen."* Bring the subject to the front at the size the window allows, put the rest out of focus and
out of reach, and open the box out of the edge it shares with the subject, never over it. Lift the live element and not a
copy: set `popover="manual"` on it and call `showPopover()`, and it enters the browser's top layer without moving in the
document, so a video keeps its place, its styles still apply, and no ancestor's `overflow` or `transform` clips it. Leave
a blank of the same size in its room. Pictures may shrink to fit; words never do, they scroll. Give the box its full size
at once (H1). About 400 ms up and 330 ms home, to the place it came from, and none of it under reduced motion. If the
subject plays, it must still play in front, with a way to say which seconds are meant. Working example:
[`decision-brief/assets/forward.js`](../decision-brief/assets/forward.js); its check,
`decision-brief/tests/forward.test.mjs`, asserts that the box does not cover the subject and that closing leaves the
page's HTML the same to the letter.

## 2. Find what a person types

**F1. Index what the reader will search for, not what we wrote about it.** A reading shelf indexed only our one-line note
on each paper, so a search for the university that wrote a paper ("peking") found nothing. Index the title, every
author, the affiliations (from the document's first page when the metadata lacks them) and the abstract. Then test it with
the search a person actually made.

**F2. Never truncate silently.** A per-section cap on indexed text (1,500 characters) cut off most of a long list. Raise
the cap until almost nothing is cut, and measure it: count the entries that hit the cap. When the results are capped, say
so: "185 results, the best 30 shown".

**F3. "Nothing matches" must be true.** It means nothing on the site contains the words, never that the index missed it.
When a search a person reports fails, the fix is in the index, not in how they searched.

**F4. Every jump lands lit, not only a search.** Whatever a click scrolls to, glow it at full strength for about 3 s,
then fade it over about 3 s to a faint mark that stays until the next landing: a search hit, a contents link, a related
term inside a card, a `#link` arriving from another page, Back and Forward. *Specimen:* a glossary map's link scrolled to
the right card, but in a grid of look-alike cards nothing said which one. Parker, 2026-12-03: *"especially if that element
is one amongst many, it really needs to be highlighted which exact one is selected."* Handle `hashchange` and load, and
catch a click on the `#id` already in the address, which fires no `hashchange`. Light one target at a time, and a
hash that names no element (`#read=…`) lights nothing. Test each route: the target is lit, alone, on screen, and settled
after 3 s.

## 3. Dense results arrive organised

**O1. One card per result, grouped by where it lives.** Under a page or source label with a count, each card shows its
title, a meta line (author, id, date, size), and at most two excerpts.

**O2. Excerpts are cut around the match**, not from the start of the text: windows around each matched word, merged when
they overlap, snapped to word boundaries, with an ellipsis where they were cut. Strip noise a reader cannot use (URLs,
emails, stamps) before excerpting.

**O3. Mark every searched word** in titles and excerpts, in the accent colour at about 30%, with readable ink on top.

**O4. Build results as text, never as HTML.** Use text nodes and `<mark>` elements. A title or excerpt is data, and
`innerHTML` makes it code.

**O5. Clean what the source encodes.** LaTeX in a title (`$\{\pm1, \pm i\}$`) reads `{±1, ±i}` on the card.

**O6. What the reader reaches for is open; the rest is folded, with a count.** A list that mixes the reader's own items
with other people's leads with theirs and puts the rest in a closed `<details>` that says how many it holds. *Specimen:* a
repositories flyout listed eight other people's repositories open beneath ours, and the flyout grew long when the ones
reached for are ours. Opening the fold must not close the flyout that holds it.

## 4. The keyboard does everything

**K1. Focus stays in the input.** Arrow keys move a highlight through the results while the reader keeps typing. Page
Up/Down moves five. Enter opens the highlighted result. The first result is highlighted from the start.

**K2. Number what can be jumped to.** Show the shortcut on each card (`Alt 1` to `Alt 9`), and make it work from the
input. A bare digit there is typing, so the shortcut needs a modifier.

**K3. Show the keys once, in one line**, beside the result count: `↑ ↓ move · Enter opens · Alt+1–9 opens that card`.

**K4. Opening a result closes the overlay.** A same-page anchor link otherwise leaves the dialog sitting over the place it
just scrolled to. Esc closes, and the shortcut that opened it opens it again, empty.

**K5. Pointer and keyboard agree.** Hovering a card moves the same highlight without scrolling it.

**K6. Whatever opens takes the focus, and gives it back.** An overlay with no input of its own (a reader, a viewer, a
lightbox) makes its scroller focusable (`tabindex="-1"`, no outline) and focuses it on open; Esc returns focus to the
control that opened it. *Specimen:* with a paper open in a PDF reader, "the arrow key navigation is shut down". Focus had
stayed on the shelf button hidden behind the reader, and the body's `overflow: hidden` left Up and Down nothing to scroll.
Handle the overlay's keys wherever focus sits inside it, except in its own text fields and under Ctrl, Alt or Meta.

**K7. A page turn lands on the page it names.** When a key turns the page with a smooth scroll, record where the scroll is
headed, and keep the scroll watcher from recomputing the current page until the scroll ends there (`scrollend`, with a
fallback of about 1.5 s). Otherwise a second press mid-scroll leaves the page number and the position disagreeing. Jump
instantly when the distance is more than a few screens. When the scroller is at the bottom, the current page is the
last, because a short last page never reaches the middle of the view.

**K8. Single keys for a site you read; they rest while anything else wants the keys.** A reading site earns one-key
shortcuts (`/` search, `[` `]` turn, `j` `k` sections, `?` the sheet of every key) and lists them all on the `?` sheet.
They do nothing while focus is in a text field, under a modifier, or while an overlay with keys of its own is open. A
site built on another site's shell brings that shell's keys with it, or the reader's habits from the first site fail on
the second.

## 5. Pages change; the ground does not

**M0. Every switch between pages of one site is a short fade, never a flash.** This is the default for any site with more
than one page, not a flourish for galleries. Parker, 2026-12-15: *"it feels like how web pages SHOULD BEHAVE IN GENERAL ..
the screen flash navigation is jarring pretty much across the board."* For ordinary pages it is two lines of CSS in the
shared stylesheet: `@view-transition { navigation: auto; }`, and an `animation-duration` of 150–250 ms on
`::view-transition-old(root)` and `::view-transition-new(root)`, switched off under `prefers-reduced-motion`. Add the
moving picture (M4) only where a list opens into a page that shows the same picture.

**M1. A page switch never puts the page behind anything.** In a cross-document view transition (`@view-transition {
navigation: auto }`), every element with a `view-transition-name` becomes its own group, drawn *above* the root
snapshot. Name a full-screen background and it covers the page for the whole of its animation; when that ends, the live
page is drawn again at full strength and the text snaps forward. *Specimen:* a wallpaper named with a 1.1 s fade, over a
0.55 s page fade, read as "a slow fade in and a snap… the snap needs to be much smoother". Leave background layers
unnamed so they fade inside the root snapshot. Do not push a named background under the page with `z-index: -1`
instead: the root snapshot carries the canvas's opaque ground, so the background vanishes for the whole switch and pops in
at the end, a snap of its own.

**M2. An ambient layer is a setting, not content.** A wallpaper, a tint or a drifting backdrop does not change because
the reader moved to another page or scrolled past a section heading. It changes only when the reader acts on it: a picker,
or a deliberate reload. *Specimen:* a "Flow" mode that swapped the painting by section and by page was judged against
"a big refresh, not switching between sections, headings or otherwise navigating should change the wallpaper". Keep what
is on screen in `localStorage`. Read `performance.getEntriesByType('navigation')[0].type`: on `reload` choose anew, and on
`navigate` or `back_forward` put the same layer straight back with its transition switched off for that one frame. Run
its slow animation on the clock (`animation-delay: -(Date.now() / 1000 % period)s`) so it carries on across pages
instead of restarting.

**M3. What changes slowly does so on purpose.** A background that fades up from black on every page load reads as a throb
behind the text. Fade only when something new was chosen, and then slowly: about 4 s for a full-screen painting, eased in
and out.

**M3b. A page that draws itself late holds the switch until it is ready.** A fade shows whatever the new page looks like
at its first frame. If a script hides the content, or replaces it with a canvas a moment later, the fade lands on a flat
or empty page and the real one snaps in after it. *Specimen:* a site with a CRT glass over each page already faded between
pages, and every click still showed four pictures: the old page in glass, the new one flat, a blank, then the new one in
glass. Mark the page as arriving on `pagereveal`, pause the transition while it is marked
(`:root[data-arriving]::view-transition-old(*) { animation-play-state: paused }`, and the same for `group` and `new`), and
clear the mark when the first real frame is drawn. Cap the hold at 1.5 s and then show the page plain, never blank. To
check it, record the switch as frames and look at each one: the CSS was right and the screen was wrong.

### Choosing the next thing from inside a page

Many pages end in a row of more things like the one being read: similar themes, more by this artist, the next film.
Pressing one changes the page, and the reader should see which thing they chose become that page. The specimen is a theme
page in Omarchy's marketplace (themes.omarchy.org). Parker, 2026-12-15: *"When we click a different theme in the similar
themes or more by this author section, it pulls it, naturally fills, and then updates the bottom sections in a really
pleasing way."* The numbers below were measured there, in a window 1,000 px wide.

**M4. The picture pressed becomes the picture at the top of the page it opens.** Give the pressed card's picture and the
opened page's main picture the same `view-transition-name`, and the browser carries one into the other: 466 × 262 px in
the row grew to 950 × 534 px at the top. This is the opposite case to M1. A named element is drawn above the page, which
ruins a background and is exactly right for the one thing the reader is following. Name it at the moment of the press,
and take the name off everything else first, the old page's own main picture included: two elements with one name and the
browser drops the whole transition. Crop both ends to the same proportions (16:9 there). Otherwise
the two pictures stop lining up partway, and the eye sees one swapped for another instead of one that grew. Name only the picture. The title, the facts and the rows below belong to the page and fade with it.

**M5. The page fades quickly and the picture lands last.** The old page crossfades into the new one in 150 ms while the
picture travels for 260 ms. The new facts are already in place when the picture settles above them, so the eye
follows one moving thing. Keep the whole switch under half a second, because someone browsing presses through ten of
these in a row.

**M6. The new page is at its top before its first frame is drawn.** The reader pressed a card 1,530 px down and arrived
at 0 without seeing a scroll, because the jump happened inside the transition, between the picture of the old page and
the picture of the new one. The rows at the bottom, now listing things like the new choice, wait below the window to be
scrolled to. Never animate that scroll, and never leave the reader at the old depth. An ordinary page load does this
by itself; a router that swaps the page in place calls `scrollTo(0, 0)` inside the `startViewTransition` callback.

**M7. Back is the same move in reverse.** The picture shrinks into the card it came from, at the scroll position the
reader left, so they can press the card beside it. The card has to carry the name again when the old page returns. If that card
is off screen, name nothing and let the page fade, or a picture flies in from outside the window. The browser's own Back
button, the swipe and the keyboard shortcut all take this path.

Under `prefers-reduced-motion` all of it is switched off, and a browser without view transitions follows the link as it
always did. [`examples/open-from-card.js`](examples/open-from-card.js) and
[its stylesheet](examples/open-from-card.css) do all four rules for a site of ordinary pages, about 45 lines with no
framework: mark the cards `data-card` and the main picture `data-opened`.
[`examples/open-from-card.html`](examples/open-from-card.html) is a working page to try it on. In a same-page router the
core is:

```js
function openFrom(cardPicture, render) {            // render() puts the new page in place
  if (!document.startViewTransition) { render(); scrollTo(0, 0); return; }
  document.querySelectorAll('[style*="view-transition-name"]').forEach((el) => { el.style.viewTransitionName = 'none'; });
  cardPicture.style.viewTransitionName = 'opened-picture';
  document.startViewTransition(() => {
    cardPicture.style.viewTransitionName = 'none';
    render();                                       // the new main picture carries view-transition-name: opened-picture
    scrollTo(0, 0);
  });
}
```

## 6. A document shown inside the site wears the site

**D1. A PDF opened in a themed site takes the theme, and the original is one click away.** A dark, glassy site that
opens every paper as a white page drops a white slab in front of the reader ("the PDF colors are too white"). Eight
treatments were rendered from real pages and compared; the one chosen flips each colour's lightness into the theme's
ground-to-ink range and keeps its hue, so a diagram's colour coding survives, and puts photographs back as printed. The
built-in alternatives fail on colour: PDF.js `pageColors` and every "night mode" that maps to one ink and one ground turn
each figure and photo grey, and inverting turns photos into negatives. A Paper button prints the pages white again and
is remembered per device; Download is always the original file. In a light look, multiply the page by the theme's paper
colour instead.

**D2. Recolour on the graphics card, never per pixel per page.** A JavaScript pass over the pixels costs 50–115 ms a page,
and a reader that draws every page on open pays it for every page. An SVG filter on the page canvas does the same work
for nothing: `feColorMatrix` invert, `hueRotate 180`, alpha from the inverted lightness (paper 0.65, ink 1.0, for glass),
then `feComponentTransfer` stretched onto the theme's ground and ink. Rebuild the filter whenever the theme repaints. For
photos, render with PDF.js `recordImages: true`: `page.imageCoordinates` then holds six numbers per image, three corners
as fractions of the canvas, recorded once on the first render and unrotated. Copy those rectangles from the unfiltered
canvas onto a layer above it, rotated to match.

**D3. Marks drawn on a recoloured page change how they blend.** A highlighter that multiplies shows on white and vanishes
on a dark page; there it screens. Ink chosen for paper (near-black) draws in the theme's ink. Decide at draw time, so the
stored marks never change and switching back to Paper shows them as they were made.

**D4. Measure contrast on the live surface, for every theme and every background.** A mock-up of a see-through page
measured 4.2 : 1 over a bright painting; the built reader, where its own dimming layer sits under the glass, measured
8.7 : 1 at worst across five themes and seven wallpapers. Only the live number decides. Sample the ground beside the text
in a headless screenshot and compute it against the theme's ink.

**D5. Sweep every look, with a real contrast engine, on the rendered page.** A site with themes and modes has as many
colour schemes as their product, and a palette check at build time only sees the pairs someone thought to list. On a
site with eleven themes in two modes, the build held small labels to the large-text line (3:1), and two light themes'
labels shipped at 4.16 and 4.45. A sweep of the built pages found all twelve failures in three minutes. Run
`scripts/contrast.mjs` over every page in every look (axe-core's colour-contrast rule, which composites see-through
layers), open each tab or panel so hidden text is checked too, and then put each failure's colour pair into the
build-time check so it cannot come back. Every role that carries text, small labels included, clears 4.5:1, and so does
a *selected* state: text set on the accent (a filled pill, an active tab) is a pair of its own.

## 7. A picture of the page lands where the page is

An effect that bends or tints the page (a CRT tube, a lens, a page curl) usually draws a *snapshot*: the page cloned into
an SVG `foreignObject`, rasterised, uploaded as a texture. Clicks still go to the live page, mapped back through the
distortion. So every pixel the reader aims at in the picture must be the same element in the live page. When they
disagree, the click lands beside what the reader sees, and nothing errors. *Specimen:* a reading shelf under a CRT bend
at 90% browser zoom put buttons up to 58 px from where they were live. The report was a "pixel target offset", and it
took six rounds to fix, because each fix was measured in a setup that could not show the fault.

**P1. Lay the snapshot out at the device pixel ratio, not at 1.** Chrome on Linux shapes text in whole device pixels,
so where a line wraps depends on device pixels per CSS pixel: the screen's scale times the browser's zoom. A snapshot
laid out at 1 wrapped differently, so it drifted 58 px down the page at 90% zoom, and 16 px at 100% on a 1.6 screen.
Put `zoom: devicePixelRatio` on the snapshot's wrapper, size the SVG to the zoomed layout, and draw it back with source
`(0, 0, W*Z, H*Z)`. `devicePixelRatio` already carries the zoom, so there is nothing to detect. Take a new snapshot when
`matchMedia('(resolution: Xdppx)')` changes: moving the window to another screen fires no resize.

**P2. Copy the live line breaks; do not let the snapshot work them out.** Even at the same zoom, Chrome under page zoom
broke a title a word early ("…Hypernetwork-Generated | Adapters", where by its own measure "Adapters" ended at 252 px in a
258 px box), and the snapshot did not, so that card and everything below it sat 19 px off. Only some zoom levels
trip it, which is why the report read "90% is the only offender". No CSS reproduces it (`text-rendering:
geometricPrecision` changed nothing). So walk the live page and the clone together; for each text node, binary-search
the character boxes for where each line starts. In the clone, put a `<br>` at each start and hold each line in a
`white-space: nowrap` span. Two ways to get this wrong:
- Do not set nowrap on the whole clone. One line the walk missed then can never break, widens its grid column, and
  moved every card 90 px.
- "On a new line" means the character's top is below the *middle* of the line before. A fixed 6 px step read the
  smaller count text in "Our papers 10" as a new line, and added 100 px.

**P3. Nothing in the snapshot may read its own size.** Once the snapshot is wider than the window (P1), its `@media`
rules and `vw`/`vh` lengths answer for the wrong width. Settle each `@media` with the live `matchMedia(query).matches`
(`@media all` or `@media not all`), and rewrite each `vw`/`vh` as its live pixel value. A title at
`clamp(36px, 5vw, 56px)` grew in the wider picture and pushed the page down 15 px. Rewrite before embedding fonts as
base64, which can contain "3vw" by chance.

**P4. Feedback comes from the live box every frame, never from a new snapshot.** Retaking the snapshot to show a hover
cost about 0.7 s on a 12,000 px page, so the lit button trailed the pointer onto the one it had just left. Pass the hovered
element's live `getBoundingClientRect()` to the shader each frame and draw the ring there. That also makes it a
diagnostic: a ring that sits beside the drawn button is the disagreement, made visible.

**P5. Forward the click to an element that can take it.** The element under the mapped point is often an icon's SVG
path, and `SVGElement` has no `click()`. The forwarded click threw after the original was cancelled, so the button did
nothing. Climb to the nearest `HTMLElement` first.

**P7. Hold the snapshot's lines in a tag no stylesheet names.** The page's own CSS styles the clone, so a wrapper the
snapshot adds is styled too. Lines held in `<span>`s took a pill rule written as `.parts span`: each line got a second
border and the dim text colour, so the picture showed the selected pill with pale text on bright green while the live
page was fine. Contrast tools read the live page and pass it. Use an element name nothing targets (`<snap-line>`), and
write component rules with `>` where they mean a direct child.

**P8. Copy images into the snapshot.** An SVG drawn as an image loads nothing from outside itself, so every `<img>` in the
clone comes out blank (logos and figures vanished under the glass). Fetch each same-origin image once, cache it as a
`data:` URL, and set it on the clone before serialising. Strip `srcset` and `loading`.

**P9. Pin every block's height to its live height.** Frozen line breaks (P2) keep lines where they are, but a line box
can still come out a fraction of a pixel off, and down a long page the fractions add up: 4.7 px at the foot of a 5,000 px
page at 90% zoom. Copy each block-level element's computed `height` onto its clone, and the error stays inside the
block it happened in (0.7 px on the same page).

**P6. A snapshot that is never retaken never heals.** With hover no longer retaking it (P4), one bad snapshot stays
until the page changes. Take a second one about 1.5 s after a start, a resize or a zoom change.

## 8. Light and dark both ship

Parker, 2026-11-27, reviewing a client site mock: *"Light mode, dark mode, I think is just a given for building any
websites ever at all."* A site built in one scheme was being shown to a client with no way to see the other, so the
first time she opened it on a phone set to dark she would have seen something nobody had looked at.

**L1. Every site has both schemes, and the reader can choose.** Follow `prefers-color-scheme` on first load, offer a
visible switch, and remember the choice (`localStorage`). Set the scheme before first paint (a class on `<html>` from an
inline script in `<head>`), so a dark-mode reader never sees a white flash.

**L2. Colours are tokens with a value for each scheme.** Write every colour once as a custom property and give it a
light and a dark value. A literal colour in a rule is a colour that does not switch. Drawings and illustrations switch
too: stroke and fill from the same tokens, or a dark variant of the picture; a light picture dropped onto a dark page
reads as a hole.

**L3. Check both, every time.** Render each page in both schemes and look at both, and run the contrast check in each
(`page.emulateMedia({ colorScheme: 'dark' })` in Playwright). A scheme nobody rendered is a scheme that is broken.

## 9. An embedded demo is somebody else's site, and looks it

A pitch page shows a prospect their own site, running inside ours. Over one evening on 2026-11-27 Parker took a
version where the two blended into one where nobody could mistake where we stop and they begin. His notes, in order:
*"switching between light and dark will not affect outer Brown Family Sports panel"*, *"the NOTES should be themed
DIFFERENT than the display site … right now it is a bit too integrated"*, and *"the border over the DEMO … a bit more
depth to the border + a DISTINCT colour to create separation"*.

**E1. Three layers, three colours, never shared.** The host frame wears the host's theme, always. The embedded demo
wears the client's palette. Any tool laid over the demo (notes, highlights, hover tags) wears a third, fixed palette.
Give each layer its own custom properties (for example `--bg` on `:root`, the same names redefined on `.site`, and
`--rv-*` for the tool, defined once and never redefined inside the demo). A tool that reads `var(--accent)` inside the
demo picks up the client's accent and looks like part of their site; that is how the first version failed.

**E2. The demo's settings change only the demo.** Light/dark, language and device switches act on the demo alone, and
say so where they sit ("preview settings, which change only the preview"). Keep the demo's scheme apart from the
host's (an attribute such as `data-preview-scheme`) and set it before first paint, to the client's own default on every
visit. Do not remember a visitor's last choice: *"be sure to default her site to light mode every time"*. A
host control that is not about the demo (a notes list, a contact button) lives in the host's own bar, never among the
demo's switches.

**E3. Frame the demo as a device.** Put it in a bezel with depth (a dark gradient, an inner highlight, a layered drop
shadow) and a ring in a colour neither the host nor the client uses, so the edge reads at a glance. On a laptop view,
add browser chrome with the client's own address; on a phone view, a phone body. The same bezel goes on any recording
of the demo.

**E4. Check the separation, not just the look.** In a headless browser, switch the demo to dark and assert the host
frame's computed colours did not change and the demo's did; assert the tool's outline is the same colour over both of
the demo's schemes; assert the bezel's ring colour is present. Screenshots for a person, assertions for the next agent.

## 10. A page someone plays with

A pitch page that lets a prospect plan their week or pick what they would do is a toy before it is a form. Playing
one on 2026-11-30, Parker hit four things in an hour: *"Every time I click and let go to add hours, it tries to add a
note"*; *"for giving someone a tool to play with their schedule, they need to be able to instantly wipe the slate
clean"*; a required item drawn as a switch, *"must give no indication this is optional!"*; and, caught by the test
before he saw it, a grid that slid under the finger mid-drag.

**P1. Clear is one tap, with Undo after it, never a confirm before it.** "Clear" wipes everything at once; for a few
seconds the same button reads Undo and puts it all back exactly. Offer a smaller clear too (tap a row's name to clear
that row). A confirm dialog makes clearing feel dangerous, and the point of a toy is that trying things costs nothing.

**P2. A drag never ends as a click on something else.** A pointer pressed on one element and released over another
fires `click` on their nearest common ancestor. If that ancestor (a section, a card) opens anything on click, every
sloppy drag opens it. Do not hang click actions on containers of draggable things, and where a page-wide click handler
exists, exclude the whole interactive region, not only its buttons.

**P3. Small pieces get big targets.** When the visible thing is small (a pot, a dot, a square), its tap target is the
whole column or row it stands in, label included. The centre of a group's bounding box can fall in the gap between its
pieces, which is where a finger, and a headless `click()`, lands.

**P4. Anything that changes size while someone paints has a fixed box.** A total that turns from words into a large
numeral grows a line and pushes everything below it down under the finger, and the drag carries on into the next row.
Give it a fixed height, and measure that the grid moved 0 px after the first paint (H1, H2).

**P5. What is given looks given.** A required item is never drawn as a switch, not even a disabled one: it sits apart,
above the choices, in words that do not hedge. Only optional things get controls.

**P6. Check it by playing it, headless.** Press on a cell and release over the region's background, then assert no
dialog opened. Clear, then assert empty and that the button now reads Undo; Undo, then assert the state came back
exactly. Click the centre of each small target's group and assert its action ran. Read the grid's top before and after
the first paint and assert it did not move.

## 11. A queue you work through: the triage screen

Some work is a queue of small jobs that each end somewhere else: a message to send, a call to make, a form to fill on
another site, a reply to write. Every item needs the same four things in the same order. Take it in quickly, decide,
do the act elsewhere, record that it went. A long page of full cards makes a person read everything to decide anything.
This screen has been built twice, first for an outreach queue where each card was a person to contact, then for a week
of forty-two things to send. The second time took two rounds of drawings to arrive back where the first had ended, so
start here. Parker, 2026-11-30, choosing it: *"I really like the Never Scrolls, I really like the lateral conveyor belt
feel"*, and of the long list it replaced: *"I want the triage to be bubbled up to the top."*

```text
┌ bar ─ which pile (to do · done · dropped) ──────────── what is playing ┐
├ belt ─ [card][card][card][card][card] →  one card per item, sideways   ┤
├ open item ───────────────────────────────────────────┬─ the way out ───┤
│ main workspace: what to know, what to hand over,      │  ↗ the act     │
│ a note of your own. The only part that scrolls.       │  quiet links   │
├ foot ─ counts · whether it is saving ─────────────────┴────────────────┘
```

**T1. One screen, and the page never scrolls.** Four rows fill the window: bar, belt, the open item, foot. The belt
moves sideways and the open item's main workspace scrolls when it is long, *"but that's all"*. Set the height on the
page (`100dvh`, `overflow: hidden`) and give the growing row `minmax(0, 1fr)`, or the first long item makes the page
scroll again. A hidden overflow still scrolls when a script asks it to, so bring a card into view by setting the
belt's own `scrollLeft`, never with `scrollIntoView`.

**T2. Measure the window the person works in, not the monitor.** Ask which screen and how it is tiled, then draw at
that size. *Specimen:* the list this replaced was judged "squashed" in a three-column drawing. Measured, a card had
744 px of a 1,056 px window, because a panel docked on the right held 280. The triage screen takes the whole window
and docks nothing.

**T3. The belt is one card per item, every card the same size, with a gap between them.** *"I don't want them rolling
together. I want a little bit of distinction in space between entries, even if they are collapsed."* A card carries
only what decides whether to open it: whose it is, what it is, the number that ranks it, and its state. Long text is
cut with an ellipsis so no card grows. The wheel over the belt moves the belt.

**T4. A card's buttons do their own job and do not open the card.** A card has two: take it in (play a spoken summary,
or peek) and go (open the act in a new tab). *"Clicking on either one of these will not open the triage card in the
main workspace ... clicking on the card itself will open"* it. So a person can listen down the belt, or go straight
out, without losing the item open below. In the belt's click handler, return early when the press landed on a
card's own control.

**T5. The open item is two panels, and the name is said once.** The main workspace is on the left: what to know before
acting, what to hand over, a note box. The way out is on the right: everything that leaves the page, with the act
itself as one large target and the lesser links under it. *"It's nice to see some big white space kind of area where
we're going to navigate ... moving out the door should be a free-flowing feeling."* Links that leave the page never go
along the bottom as plain text, where each item ends in a hunt. The belt card already names the item, so the open
item states it once, in its head.

**T6. Fill says what a control is for.** Three treatments, so the roles hold even in a theme whose accents are all
one hue. **Solid** is the one thing to do or hand over. **Inverted** (light on a dark page) is the thing pressed on
every item that is never the act: *"we're not going to act on the voice, but we are always going to be clicking the
voice."* **Open**, an outline with room around it, is whatever leaves the page. *Specimen:* a first drawing told the
roles apart by hue, on a wallpaper theme that set every accent to the same blue, and came back as "could use some
variation in color".

**T7. A decision marks the card where it stands.** Done, no and keep each dim or badge the card in place, and the
counts change at once. The belt is laid out again only on load and when the pile is switched: kept items first, done
ones on their own pile. Nothing moves under the pointer (H2). Give "keep" a mark of its own, because the person
listens to many and comes back to the few.

**T8. Every mark is saved off the page, and the page says whether it is saving.** Ticks kept only in the browser are
lost with the browser. *Specimen:* a queue page was read in a viewer whose profile is thrown away at restart, and its
ticks went with it: *"I feel like we might have lost progress."* A page opened from disk cannot write a file, so it
posts each change to a small local helper that writes one beside it, with the time each value changed so the newer
one wins. The foot says "saved" or, in plain words, "NOT saved". A test runs against a scratch helper and can never
touch the real file.

**T9. Missing is drawn as missing.** An item with no summary shows its play button dashed and says so. A date nobody
recorded reads "not recorded". An item nobody scored reads "not scored", never a zero. *Specimen:* a card read "open
Nov 30" for an item last checked that day, and was taken to mean it had opened that day, after the work on it was
done: *"that seems impossible."* Name each date for what it is, and end the line of dates in the act itself, hollow until it is
done: *"really the progress bar is a binary of did we send it or not."*

**T10. One key for each step, and they rest while anything is typed.** Left and Right move along the belt; one key
each plays, goes out, keeps, marks done and marks no (K8). A key that records something says what it did and undoes
with the same key, because a stray press on "done" is a false record.

**T12. Three kinds of surface, and a theme that can show them.** Built as four glass boxes of one treatment, the first
version read as *"very monochrome"*: *"the triage belt is not distinct"*, the open item *"too samey with the rest of the
page"*, and the header *"the same exact duplicated format as the other elements"*. The cure was structure before
colour. The top is one **band** across the window, edge to edge, with the bar as its first row and the belt as its
second: *"more like the header menu belt... more structural"*. The open item is one raised **pane** hanging under the
band. The open card is a folio tab: it takes the pane's fill and a top edge in the mark colour, and the pane wears the
same mark down its side, so the eye joins them without a line. The cards that are not open sit darker, in the band.
Then give colour four jobs and no more: a ground with a hue of its own, panes in a lighter tint of that ground, one
warm colour that only ever means "you are here", and one that fills the thing to do. Choose the theme for it; a
theme whose accents are all one family cannot show any of this (T6).

**T13. The open item says why it matters, in the reader's words, and says nothing twice.** The first open item
showed the notes its builders had kept: a command to run, a file name, a record id. The reader's verdict: *"business
nonsense slop with file names"*, and what it should be: *"basically the match rationale in plain language"*. Rewritten
as four short fields (what it is, why it fits, the gap, what to do before acting), it was *"100x better"*. So: write
the open item's summary for the person, addressed as "you", and keep the builder's notes somewhere the page does not
show. Give it a check that fails on a file name, a command or an id in that text, because the notes creep back. The
card already names the item, so the pane does not: *"repeat info is bad bad bad ... white space is desirable"*. Let the
pane's label name it only while its card is scrolled out of sight, so a mark never lands on something with no name on
screen. A sentence that explains a control becomes two or three words beside it, with the reasoning on hover: *"too
many words"*. Material for a later step (preparing for the reply, say) is a view of its own beside the overview, never
a fold at the bottom of the first.

**T14. What goes with every item belongs to the page, top right.** A document or tool that any item might need (a
supporting file to attach, a template, a reference sheet) sits in the top band, at the right, on every pile, with the same
controls an item's own files have. It was first offered as a row under only those items whose form had a slot for it,
and marked "maybe" where the form was unread. The answer was no: it *"must be on the parent page... just in case it gets
missed - top right!"* A control that is sometimes there teaches the reader not to look for it. An item may still say
"this one has a slot for it", pointing up at the control. Whatever is added to the band, measure the band afterwards
at the working window's width: this one made it 58 px too wide, hidden by the page's own no-scroll rule until the check
compared content width with window width (T1, T2).

**T11. Check it by working it, headless** (`scripts/triage-screen.mjs`): at each window size the page cannot scroll,
even when asked to, and the way out is on screen; the wheel moves the belt and not the page; a press on a card's own
button leaves the open item alone; a press on the card opens it.

## 12. A glossary is a web, not a list

A private project site had a Terms of art page of twelve cards, each a definition and a source, none touching another.
Parker, 2026-12-03, reading the GRPO card: say what competes with it and *"what part of the process does this slot
into"*, *"link on the page internally to each of the other relevant terms"*, *"we should also have entry for each of the
relevant terms"*, *"a little bit Wikipedia style"*, and *"a little bit creative with what relevant or related terms
are"*. The rebuilt page, 36 terms each with its rivals, its parts and its place, came back *"exactly right - love it"*.

**G1. Every term says where it sits.** Draw the stages of the whole process as a strip on each card, with the term's
own stages lit. When a stage has steps inside it (a training loop, a checkout, a build pipeline), a second strip lights
the step. A term nobody has placed draws no strip, never an empty one: unplaced is not nowhere.

**G2. Every term names what could take its place.** First *Alternatives*, each with one line on how it differs, then
what it *Builds on*, then *See also*. Cast alternatives a little wide: something from the neighbouring stage that does the
same job counts (supervised fine-tuning beside a reinforcement-learning method), because that is the comparison the
reader is actually making.

**G3. Every related term has an entry of its own, on the same page.** A related name that links nowhere, or off-site, is
a dead end. Fail the build on it, and give every card at least one relation.

**G4. Write a relation once, draw it both ways.** Alternatives and see-also are mutual, and *builds on* draws *Used by*
on the other card. Keep the relations in the data and let the page fill in the reverse links. Reverse links written by
hand drift out of step as soon as someone adds a term.

**G5. Link the prose too, first mention only, never to itself.** Match a term's name and its acronyms and multi-word
aliases. Match a single common word only when the term opts in, or every *seed* and *policy* on the page becomes a link.
Link the definition before the commentary, so the first mention a reader meets is the linked one.

**G6. Open with a map.** One navbox at the top: a row per stage, its terms as links, and any stage with steps opened
into them. A row with no terms says *No term yet* rather than vanishing. That row is the next thing to write.

## 13. A tooltip is a small card, not the browser's grey line

A burn bar's `title` held every fact about a partner's credit as one run-on sentence: *"spent $21.72, read by hand, 2 Dec
16:46, modal billing summary: $21.72 metered this month (amp-1, steering-ab, run1-c0), all paid by credits, against the
$30 Starter month; the $200 claim still not applied; in hand as of 1 Dec 14:06…"*, drawn by the browser in a grey box.
Parker, 2026-12-03: *"These very machine-like tooltips, I think, are not good web design in the current AI day and age
… the information density is there. It's a matter of informationally, hierarchically organized."*

**T1. One tooltip for the whole site, in the site's own look.** A small glass card in the theme's colours, with a
pointer to what it describes, drawn by the page and never by the browser. Take every `title` over once at load: move it
to `data-tip`, keep it for screen readers as `aria-description` where there is no other name, and remove the attribute so
the browser's line never appears beside yours. A `title` added later is taken over on the first hover.

**T2. Organise it, top down.** A tooltip with more than one fact reads: who or what it is, with its verdict as a pill;
then the two or three numbers that matter as figures; then labelled rows for where each came from. A key hint is a key
cap (`Keys ?`), never "(?)" in the text. An unknown figure says so (*unread*), never a zero. If it does not fit in about
400 px wide, it is not a tooltip: it is a dialog or a card.

**T3. It behaves like a tooltip.** It opens after a short rest (about 300 ms), and straight away while moving from one
tooltip to the next. It opens on keyboard focus at once. It closes when the pointer leaves, on blur, on scroll and on Esc,
and it vanishes at once rather than fading out. It never takes the pointer, never covers what it describes, flips below
when there is no room above, stays inside the window, and lives inside an open dialog when its target does, or the
dialog's top layer hides it.

**T4. Mind the effects that watch the page.** An effect that re-photographs the page on every attribute change (section
7) must not be fed one per hover: take the titles over before it starts watching, and put the tooltip outside what it
photographs.

**T5. On a data figure, the card answers the question its mark raised.** A legend entry asks what the thing is, a
line what happened to it, a bar what it is made of, a cell why it has that value, and empty space how the series compare
there. Lead with that answer in words, then the figures. Count repeats rather than listing raw values. The
[`data-figures`](../data-figures/SKILL.md) skill has the full rule, a card builder, and the engine fitted to SVG marks.

## 14. Speed and memory: what a page costs

Most pages need none of this: plain HTML and CSS is already cheap. It is for a page that draws itself, such as an effect
over a picture of the page (section 7), a canvas reader or a lens, and for a site whose switches feel heavy. *Specimen:* a
personal site with a CRT glass over every page. Opening one long page took the tab's graphics memory to 3.9 to 4.6 GB for a
moment, and a click took about three quarters of a second to finish. Drawn as below, with nothing about the look changed,
the peak was 0.5 to 0.6 GB and the four pages tested finished 27 to 37% sooner (Chrome, one RTX 3080 laptop, eleven
switches a page, old and new in turn).
[`examples/page-in-strips.js`](examples/page-in-strips.js) is the whole technique in one file.

**F1. Before you believe a saving, prove the effect is on.** One attempt cut graphics memory to almost nothing. The glass
had failed, fallen back to the plain page without a word, and there was nothing left to pay for. Mark the live effect on
the root element, have every measurement wait for the mark, and print the reason whenever the effect stands down. Measure
old and new in turn, not one after the other: a laptop's load changes more in ten minutes than most fixes do.

**F2. Draw a big picture in strips, through one small canvas.** A page 5,355 px tall drawn whole needs a canvas as big as
its texture, and the browser holds further copies while it hands one to the other. Allocate the texture empty. Then draw the
picture 256 rows at a time into one reused canvas, copy each strip in with `texSubImage2D`, and set the canvas's size to
zero at the end, because a dropped canvas keeps its memory until it is collected. Draw each strip as the *whole* picture
shifted behind a small window, not as a cropped piece, so there are no seams.

**F3. What is on screen goes first, and is looked at again every frame.** Draw the strips in view in one step and go live on
those; add the rest one a frame, nearest the reader first. The fault this hides: press End in the first second and the
foot of the page is blank, because its strips were last in the queue. So each frame begins by drawing any strip now on
screen, before it draws anything else.

**F4. Carry only what the page uses, and prepare it once a visit.** The picture has to hold its own fonts. The stylesheet
named eleven font files and this page used three, and all eleven rode in every picture. Embed only the faces whose `status` is
`loaded` in `document.fonts`, and leave the others declared with an empty source: taken out altogether, one of them can
change which face the browser picks for a heading. Keep the prepared sheet in `sessionStorage` under the sheets' addresses plus those faces. Two
conditions: the addresses must change when the contents do (F8), and a preparation with a failed download is never kept, or
one dropped request spoils the rest of the visit.

**F5. Draw it right once, rather than early and then again.** Wait for `document.fonts.ready` before the first picture. A
picture taken in the fallback font and corrected a moment later costs two pictures, and the reader watches the change.

**F6. Do not ask the graphics card a question until you need the answer.** Asking makes the page stop until everything
queued there is done. Asking whether a shader had compiled stopped one page for 200 ms: start it first, prepare the
picture, and ask when there is something to draw (`KHR_parallel_shader_compile` lets it build meanwhile). Reading a
single pixel back with `getImageData` waited 50 ms: make such a canvas 1 × 1 with `willReadFrequently: true`, which keeps
it off the card.

**F7. A frame that would look like the last one is not drawn.** Build a short key from what the frame depends on (position,
size, which picture, what is hovered) and return when it has not changed. A still page should draw nothing.

**F8. An address with the contents' hash in it, for scripts as well as styles.** The site above shipped a faster script and
returning visitors went on running the old one, because a file served with no `Cache-Control` is kept for as long as the
browser guesses. `effect.js?v=<hash>` settles it, and makes the copy kept in F4 safe.

**F9. Fetch the next page when its link is pointed at.** `<script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>`
asks for it in the moment between pointing and pressing. Leave out addresses that do something when fetched, such as a
sign-out link. Use `prefetch`, not `prerender`, when the page times itself or plays something: a prerendered page runs
while hidden.

**F10. Glass is cheap on a graphics card and dear without one.** `backdrop-filter: blur()` is worked out by the processor
wherever the browser has no card: screenshot services, build servers, headless previews, some remote desktops. Seven
glass pages photographed headless took a median of 611 ms, and 303 ms with the blur removed (five loads each way, in
turn). With the card on, removing it made no clear difference. Over a wallpaper that is already blurred it also buys
little: with the pages at rest, no pixel on any of the seven changed by more than 8%. So blur the picture behind once, ahead of
time, and for a page that will be photographed or run remotely leave `backdrop-filter` off. Time it in the real
program before promising a wait will shrink: in one that read each page's layout while it was drawn, the same change cut the
browser's processor time by 29 to 58% and the wait by only 60 ms in 756.

Tried, and not worth trying again:
- `createImageBitmap` on the SVG picture. Chrome treats one with a `foreignObject` as cross-origin, and WebGL refuses it.
- Keeping the drawing canvas off the card (`willReadFrequently`). It used the least memory, and arrived up to 360 ms later.
- A first picture of only the visible part. It saved 70 ms on one page of four, for a second code path.
- Preloading the fonts. It held the scripts back by as much as it saved.

## 15. A card looks like what it is

A physio's chart app put everything in the same box: what was in the record, what the app was asking, what a person had
corrected and what had been thrown away. Questions and corrections were flat blocks of yellow and green. Parker,
2026-12-17: *"we should have a visual valence for each one of the entry types"*, *"it needs to look like it's a negative
valence. So taken away"*, and of the flat blocks, *"The cards are too plain and obvious. They don't quite look nice
enough."* He chose the rules below from a live page of options, each over two others.

**V1. Name the kinds before styling any.** Most working screens have four: the **thing itself** (the record, the document),
a **question** waiting on the person, a **change a person made**, and **what was taken out**. Write the list down. A card
that fits none of them is a missing kind, never a fifth colour for decoration.

**V2. The thing itself is the only solid object.** One sheet standing off the page, with a real edge and a drop shadow, its
section names down the side like a paper form and above the lines on a phone. Nothing else on the screen is as solid.
*"This is the actual document ... so we want that to look like concrete artifact."* He took one sheet over a raised card
for each section.

**V3. The rest are one quiet card with a light cast on it.** Keep the surface the same and put the meaning in a light from
the top right corner: a radial gradient that reaches a little over half the width, a one-pixel edge lit on that side, and a
faint spill outside. Amber asks, green is done by a person, red is taken out. *"A green light is being... cast onto that
specific card."* The words start on the left, where there is no colour. He took it over a right-to-left wash and a glassy
shine; the shine gets busy as soon as two cards are open.

**V4. What was taken out is sunk, and struck through.** An inner shadow sets the card into the page, so depth tells it from
the document as well as colour does. Each line has a minus and a line through the words, and a button that puts it back.
The whole card carries the red, never every line: five red lines shout.

**V5. One meaning for red.** If red light means taken out, then headings lose their red, and an error keeps a different
shape altogether (a solid block with an icon). Say so where you make the change, because it reaches other screens.

**V6. A change says who made it.** "Fixed by you", "added by you", "put back by you", with a dot, on the line itself.
"Changed" leaves the reader wondering whether the machine did it.

**V7. Colour is never the only sign.** Each kind also differs in depth, a mark or words, so it survives a grey screenshot
and a colour-blind reader.

**V8. Measure the words under the light, in both schemes.** A contrast check against the card's base colour passes text
that is hard to read in the lit corner. Blend the light at the brightest point text can reach, and test the body text
there and the coloured heading where the light has fallen to a third. In light mode the same light needs about two thirds
of the strength.

## 16. A line breaks between words, never inside one

A card about King Nebuchadnezzar opened on a phone with its heading set as NEBUCHADNEZZA / R OF BABYLON. The heading had
`overflow-wrap: anywhere`, put there so that a long name could not run out of the card. Its owner, 2026-12-29: *"we live in
the future and we deserve to fix everything ... Whether a word has to be shrunk down if it's a single word or whatever ...
Line breaks being awkward is a big thing."* Every screen had passed a broken-word check, because no screen in that check
happened to show a long name.

**W1. A heading, a name or a button label breaks between words, and shrinks when one word is too long.** Three properties:

```css
h1, h2, h3, .name, .button-label {
  overflow-wrap: normal;    /* never inside a word */
  text-wrap: balance;       /* lines of about the same length */
  text-fit: shrink;         /* its longest word is too wide: all of it comes down together */
  min-width: 0;             /* a flex or grid child: or the row grows and nothing shrinks */
}
@supports not (text-fit: shrink) { h1, h2, h3, .name, .button-label { overflow-wrap: break-word; } }
```

`text-fit` is CSS Text Level 5, in Chrome, Edge and Android WebView from version 150; Firefox and Safari do not have it, so
they take the last line. It does nothing to words that already fit. With `overflow-wrap: anywhere` or `break-word` on the
same element the word breaks and nothing shrinks, so take those off first.

**W2. Prose is `text-wrap: pretty`.** It keeps one word from standing alone on the last line. `balance` is for short text:
Chrome gives up on it after a few lines, and a balanced paragraph wastes the width.

**W3. `overflow-wrap: anywhere` is for web addresses and codes**, which have no spaces and mean nothing when read aloud.
Never put it on a name to stop an overflow. `hyphens: auto` is no answer for names either: Chrome leaves most capitalised
words alone.

**W4. Give the words the room before shrinking them.** That heading kept 38 px clear on both sides, all the way down, for a
close button that is one line tall. Two small floats beside the first line gave the name the whole card below it, and the
longest name went from 4.7 px to 14.2 px on the smallest phone at the largest reading size.

**W5. What is read as one thing stays on one line.** A no-break space joins a day to its month (7 January), an ordinal to
its century, "St." to the name after it, and in a heading a little word to its name (of Babylon). Do it where the text is
written to the page, not in the data, or searches and word matching stop finding it.

**W6. Test with the longest words you have, in every place that shows one.** Put each long word of the real data into each
heading, row and button, at 320, 360 and 412 px, at the normal and the largest text size. Fail on a word whose
`Range.getClientRects()` have different tops, on one that runs past its card, and on one drawn too small to read. Work out
the drawn size from the height of the rectangle: `text-fit` does not change the computed `font-size`. The person may have
enlarged the text on purpose (WCAG 1.4.4), so set the smallest size you accept and check it.

Sources: [MDN, text-fit](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-fit),
[CSS Text Level 5](https://drafts.csswg.org/css-text-5/),
[Chrome, text layout and legibility](https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/improve-text-layout-and-legibility),
[WCAG 1.4.10, Reflow](https://www.w3.org/WAI/WCAG22/understanding/reflow.html).

## Check before handing over

Run checks headless (Playwright against a local preview), never on someone's live desktop: focus changes and key
presses there interrupt whoever is typing, and a window that opens mid-dictation receives the dictated text.

```bash
node scripts/hold-still.mjs http://localhost:8799/ --open Control+k --input '#q' --box '#find' --type 'p,pe,peking,the'
```

It prints the input's and the box's top edge for each query and exits 1 if either moved by more than one pixel. Run it at
desktop and phone width (`--width 390 --height 800`).

```bash
node scripts/contrast.mjs http://localhost:8799/ http://localhost:8799/writing/ --looks looks.json --root '#main' --open 'label.tab'
```

It runs axe-core's colour-contrast rule over each page in each look (rule D5) and prints every distinct failure with its
colour pair, worst first; exit 1 on any. `looks.json` lists each look as the localStorage that selects it. Checked
against a build whose light-theme labels sat at 4.16:1: it exits 1 there and 0 on the fixed build.

```bash
scripts/dup-functions.sh src/app.js
```

It exits 1 and names any function declared twice in a file.

```bash
node scripts/page-switch.mjs http://localhost:8799/ideas/ --click 'nav a[href="/hypotheses/"]' --layer '.wall i' --out /tmp/switch
```

It clicks through to another page, scrolls, then reloads, and prints which background layer is showing after each. It
exits 1 if the background changed on the switch or the scroll. It also records the screen as frames, with every
`animation-duration` slowed tenfold (`--slow`), so you can look for the snap yourself. Lay the frames out in a contact sheet
and read them in order: through the switch the text should never sit behind the background.

```bash
node scripts/open-from-card.mjs http://localhost:8799/open-from-card.html --click 'a[data-card]' --nth 1
```

It presses a card and reads the browser's own transition (rules M4 to M7): the moving picture starts on the one pressed
and lands on the opened page's main picture (the largest on screen, or `--main SEL`) in the same proportions, the new page is at its top on the first frame, the
timings hold, Back returns the picture to its card at the old scroll position, and nothing moves under reduced motion. It
works for page loads and for same-page routers, Turbo included. It exits 1 on any failure. Checked against the
marketplace itself and the example (both exit 0), and five broken copies of the example: no names, two elements with one
name, the name on the wrong picture, a main picture cropped differently, and a slow switch that ignores reduced motion
(each exits 1 on its own fault).

```bash
node scripts/overlay-keys.mjs http://localhost:8799/library/ --click '.book button.gel' --box '#rd-box' --scroller '#rd-scroll' --next ArrowRight --target '.rd-wrap:nth-of-type(2)' --offset 18
```

It clicks the opener and checks that focus is inside the overlay, that ↓ scrolls it, that → comes to rest on the next
page, and that Esc puts focus back on the opener (rules K6 and K7). It exits 1 on any failure. Checked against a
reader before and after the K6 fix: the old build exits 1 (focus on the button behind it, ↓ scrolls 0 px), the new one 0.

```bash
node scripts/triage-screen.mjs http://localhost:8799/queue/ --belt '#belt' --card '.tc' --sheet '.sheet' --scroller '.sh-main' --action 'button[data-voice]' --action 'a.go' --out 'a[data-apply]' --sizes 1056x928,1056x1880,700x900
```

It opens a triage screen (section 11) at each window size and checks that the page cannot scroll, that one item is open
with the way out on screen, that the wheel over the belt moves only the belt, that a press on a card's own button leaves
the open item alone, and that a press on the card opens it. No link is followed. It exits 1 on any failure. Checked
against a page built this way (exit 0) and two broken copies of it: one whose card buttons also opened the card
(exit 1, three failures) and one that let the page scroll (exit 1, five).

```bash
node scripts/glossary-web.mjs http://localhost:8799/terms/ --card '.card[id^="t-"]' --mutual 'ul[data-rel=rivals]' --mutual 'ul[data-rel=see]'
```

It opens a terms page (section 12) and checks that every in-page link inside a card lands on something on the page, that
every card links to at least one other card, and that every mutual relation is drawn on both cards. It exits 1 on any
failure, naming the card. Checked against the page built this way (exit 0) and a copy broken three ways: a rival with no
entry, a card stripped of its links, and a rival not returned (exit 1, all three named).

```bash
node scripts/tooltips.mjs http://localhost:8799/status/ http://localhost:8799/terms/ --hover '#st-burn a.bb-row' --hover '#keysb' --wait 700
```

It checks each page for elements still carrying a native `title` (section 13), then hovers each target and checks that one
tooltip opens, sits inside the window, does not cover its target, and closes on Esc and when the pointer leaves. It exits
1 on any failure. Checked against a site built this way (45 checks over five pages, exit 0) and a page with native titles
(exit 1, both named). On a page that animates heavily in headless software rendering, raise `--wait`: there the fade-in
took 1.5 s to finish.

```bash
node scripts/page-cost.mjs http://localhost:8799/page-in-strips.html --live 'html[data-effect=live]' --gpu
```

It opens a page that draws itself (section 14) and counts every 2D canvas and every upload to the card as the page makes
them. The moment the effect is live it jumps to the foot of the page, stops the page's clock two frames later, and
looks for places where the live page has something to see and the effect shows nothing. It looks again when the drawing
has stopped, at the foot and the head. It exits 1 if more than two screenfuls of canvas were ever held, if one upload was
bigger than that, if anything was missing, or if the effect never went live, and 2 if it could not tell. It also prints the longest
stop and the frames drawn while nothing moved. Checked against the example (exit 0) and four broken copies: the
page drawn whole, the strips on screen not looked at again, the queue never finished, and an effect that fell back to the plain page (each exits 1 on its own
fault). Use `--gpu` for the canvas limit: software drawing stops at 8,192 px, so a long page comes out small and drawing it whole
passes. It counts what the page asks for, which is the part you control. For what the card really held on an NVIDIA
machine, read the browser's GPU process through NVML every few milliseconds. `nvidia-smi` at eight readings a second
missed half of a peak.

For a picture-of-the-page effect (section 7), **measure under real browser zoom, or you have measured nothing.**
Headless Chromium shows neither the zoom drift nor the early line break, and `deviceScaleFactor` emulation and CSS `zoom`
on the root are not page zoom. All three said "within 1 px" while the reader's screen was 19 px off. The recipe:
- Write the zoom into a fresh profile, the way Chrome stores it: `Default/Preferences` →
  `{"partition":{"per_host_zoom_levels":{"x":{"localhost":{"zoom_level":-0.5778829311823857}}}}}`. That is 90%; the level
  is log base 1.2 of the factor, and 80% is `-1.2239010857415447`.
- Launch it headed with `chromium.launchPersistentContext(dir, { headless: false, viewport: { width, height } })`, under
  `env -u WAYLAND_DISPLAY xvfb-run -a -s "-screen 0 1920x1200x24"`, with software GL, `--ozone-platform=x11` in its args
  and `WAYLAND_DISPLAY` empty in its `env`. `xvfb-run` alone is not enough: Chromium picks Wayland whenever
  `WAYLAND_DISPLAY` is set and opens on the live desktop, taking focus, whatever `DISPLAY` says. Make the test refuse
  to start when `DISPLAY` is the session's own (`:0`), and before a long loop check `hyprctl clients` (or your
  compositor's list) gains nothing during one run.
- Confirm `devicePixelRatio` reads 0.9 before trusting anything.
- Paint the targets solid magenta in both the page and the snapshot. Read the effect's own snapshot canvas back, and
  compare each target's top with its live top.
- Cover the whole page in slices that fit an 8,192 px software texture, because a mismatch lives on one card, not all.
- Make the test fail on the old build before you believe it passes on the new.

Then do by hand what no script proves: search for the thing a person last failed to find, read the first card aloud, and
reach the third result with the keyboard alone. Open every overlay with a click and press ↓ without touching the mouse
again: if nothing scrolls, focus was left behind it. In a paged reader, press → twice quickly and check that the page
number and the page on screen agree.

## Traps

- `pgrep -f`/`pkill -f` with a pattern that also appears in your own command line matches your own shell. Bracket one
  letter (`"[w]rangler"`).
- Playwright's default headless shell draws nothing during a view transition: every frame and screenshot is the blank
  ground, so a snap is invisible to it. Launch full Chromium with software GL (`channel: 'chromium'`,
  `--use-angle=swiftshader --enable-unsafe-swiftshader --enable-gpu`) and record with the CDP screencast;
  `page.screenshot` also stalls mid-transition.
- Cross-page view transitions need one origin, and every `file://` page is its own. Opened from disk, M4 to M7 look
  broken when they are not; serve the folder over http.
- Chromium writes `el.style` changes back to the `style` attribute late. Remove the attribute before anything has read it
  and an empty `style=""` stays behind, at random. Read it (`el.getAttribute('style')`), then remove it.
- A video with a poster takes the poster's shape until its first frame is drawn, so a box measured early is wrong. Watch
  it with a `ResizeObserver`.
- Headless Chromium composites in software, so its frame rates say nothing about a real screen: one opening measured 13
  frames a second there and 55 on the card. Run headed Chromium inside `sway` with `WLR_BACKENDS=headless`, a private
  `XDG_RUNTIME_DIR` and `WAYLAND_DISPLAY` unset: the real card, and no window on anybody's desktop.
- Two `wrangler dev` servers on one machine collide on an internal socket as well as on `--port` ("Address already in use
  (socket direct:1:default)"). Give the second its own `--inspector-port`.
- Two agents in one working tree share one git index. Staging your own hunks with `git update-index` while another agent
  commits puts your change into their commit. Say before you stage, or work in a separate worktree.
- Killing `workerd` by name stops every local Cloudflare preview on the machine, other agents' included. Stop your own
  `wrangler dev` by its port (`pkill -f "[w]rangler@4 dev --port 8799"`).
- Smooth scrolling over a reader's large canvases can take well over a second in headless Chromium. Wait for `scrollend`
  or a generous timeout before reading the position, or a correct page turn reads as a failure.
- Drawing a canvas that has transparent pixels (made with `willReadFrequently`) onto another canvas wiped what was beneath
  instead of blending over it, in headless Chromium. `drawImage(await createImageBitmap(src, x, y, w, h), …)` blends.
- A dialog's default `max-width`/`max-height` and an inherited `li { max-width: 68ch }` make cards stop short of the
  dialog's edge. Reset both inside the results list.
- `xvfb-run` with no `-s` gives a 640×480 screen. A headed window there comes out a few hundred pixels wide whatever
  `--window-size` says, and a layout effect that needs 600 px quietly switches itself off. `Browser.setWindowBounds` does
  not help without a window manager. Pass a full-size screen and set `viewport`.
- Under real page zoom, Playwright's mouse coordinates are CSS pixels (measure it: move to two points and read back
  `clientX`), but `page.screenshot` crops of a window taller than the virtual screen land in the wrong place. Trust the
  in-page trace (mapped point, `elementFromPoint`, whether the click worked) over a cropped photo.
- On a machine at a load average near 60, snapshot measurements drifted a few pixels per line in runs the same code
  passed at 18. Note the load beside any pixel result, and rerun a surprising one before chasing it.
