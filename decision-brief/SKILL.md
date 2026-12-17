---
name: decision-brief
description: "Produce a single self-contained HTML brief that the reader annotates in the browser and then prompts back from — an audit, a review, a technology-intake assessment, a findings write-up, any analysis whose point is that a decision gets made. The brief is drawn: hand-built mockups and SVG diagrams carry it and the prose captions them. Reader notes are anchored to elements and export as a token-cheap map, so \"read my notes in the file\" replaces pasting the document. Use when asked for an audit, an intake assessment, a review, an analysis, a findings report, a comparison of options, a visual or illustrated write-up, or when the user says \"/decision-brief\". NOT for planning docs that end in tickets."
license: MIT
---

# Decision brief

A brief exists to get a decision made by someone with less time than the material deserves.
Everything below serves that.

**The loop this skill exists for:**

```
you write the brief  →  the reader submits a comment in Terminal Delight  →  original HTML saved
                     →  "read my notes in <file>"           →  you act on the notes
```

That loop is the reason for the notes system. Without it a report is a dead end: the reader reads it,
forms opinions, and then has to retype them into a prompt.

## Four invariants

Everything else in this skill is a default you may override. These four are not.

### 1 · Notes on every element

Copy `assets/notes.js`, `assets/notes.css` and the markup block from
`reference/notes-markup.html` into the file, and `assets/forward.js` in a script element of
its own after notes.js (`brief.py html` does all of it). Inline them — a brief must survive being
emailed as one file, so no external `src`.

> **Inlining trap.** An HTML parser ends a `<script>` element at the first literal closing
> script tag it sees — including one inside a JS comment or string. If any lands in the JS
> you inline, everything after it silently becomes page content and the notes system never
> runs, with **no console error**. This bit the first brief built from this skill: the
> smoke test loaded the JS with `src` and passed; the real brief inlined it and broke.
> After assembling, verify with `document.querySelectorAll('.notable').length` — zero
> means you hit this.

`notes.js` tags elements itself and gives each a stable anchor id. Three outputs:

| Output | What it does | Why |
|---|---|---|
| **copy map** | `[anchor] Title` + notes, in document order | ~1% of the tokens of the full document, and still tethered to the passage |
| **submit comment in Terminal Delight** | overwrites the original HTML with notes in JSON islands **and** a plain-text comment | closing and reopening keeps the submitted comments |
| localStorage | live persistence between reloads | |

Every decision in the grill also gets a **concur** space on its right, added by `notes.js`
with no markup from you. Concur is the answer most decisions get and the quickest way for
the reader to say the work was good, so it costs one click: the space shows a grey `?`, throbs
light grey on hover, and takes a green rubber stamp that peels off on a second click. A
concur rides in the map as `[<anchor>] <question>  ✓ concur` and is baked into
`#report-concurs` automatically in Terminal Delight, so "read my notes" carries agreement as well as
objection. Read a decision with a concur and no note as *approved as recommended*.

Never ship a brief without it.

#### What is being noted comes forward

`forward.js` brings the element itself to the front, as large as the window allows, and the rest
of the page goes out of focus behind it. The notes open below or beside it and never cover it. A
heading brings its whole section, and a table row brings its table with the row marked. It is the
live element and not a copy, so a video plays and an option can still be picked.

Sound and video also get a timeline. Drag a range and it plays round and round; type a time for the
hundredth of a second; on a video, keep a still and draw boxes on it. What was chosen opens the
note's own text, so no format changes and every program that carries notes carries it:

    [film.mp4 0:14.00–0:21.00; still 0:17.42 box 32%,10% to 58%,40%] The cut lands late.

**Reading one:** the times are that file's own clock, and a box is left,top to right,bottom in
percent of the frame. Look at exactly that before you answer:

```sh
ffmpeg -ss 14 -to 21 -i film.mp4 range.mp4
ffmpeg -ss 17.42 -i film.mp4 -frames:v 1 still.png
```

A player whose source is embedded in the page has no file name, so its note says `audio` or
`video 2` and the anchor says which passage it is in. The sound's shape is drawn where the page may
read the file: served by Artifactory or `brief.py open`, or embedded. A page opened straight from
the disk gets a plain track that works the same. `tests/forward.test.mjs` works it with a real
mouse; run it after any change here.

#### Persistence

Submitting a comment (button or Ctrl+Enter), deleting a comment, and stamping or peeling
CONCUR save the original HTML immediately in Terminal Delight. Never add a Save button
or download a renamed copy. **Send to Agent only sends the map**; it does not save.
A failed write must remain visible and must not claim that the comment is on disk.

The standalone browser script keeps edits in localStorage. A browser cannot silently
overwrite its source HTML; open the file in Terminal Delight for the in-place guarantee.
Its toolbar says that rather than claiming the file was saved.

#### The notes format

Terminal Delight saves each submitted annotation into the original HTML. The writer follows a
format another program follows byte for byte. Format 1:

- **Two islands.** `#report-notes` holds `{ anchor: [{text, title, ts}] }`,
  `#report-concurs` holds `{ anchor: ts }`, `ts` in UTC to the minute. The first of each
  is the one read and written. Leave them in the markup, with their `data-format="1"`.
- **Escaping.** Island JSON is `JSON.stringify(map, null, 1)` with `</` written `<\/` and
  `<!` written `\u003c!`, so no note can end the script element. The `READER NOTES`
  comment turns `--!>` into `--! >` and `-->` into `-- >`, and a save replaces the last
  such comment instead of adding another. Its first line and `[anchor] title` lines are
  what agents grep; they do not change.
- **A revision.** Every save stamps `data-rev`, the time of the write, on both islands.
  notes.js remembers the revision it last took in. When a file arrives carrying another
  one, or none, the page shows its stored notes **plus** every note and concur in the file
  it has not seen: a browser never drops a note it holds, and a note the reader deleted
  stays deleted. The price is that a deletion made by another writer does not reach a
  browser that still holds the note.
- **The version.** `data-format` names the format, and a writer refuses one it does not
  know. Bump it when a change alters what a correct writer must put in the file: the
  island shapes or fields, the escaping, where the islands or the mirror go, the mirror's
  lines, or what the revision means. New targets, styling and UI do not bump it.

`fixtures/notes-format/` is the source of truth: fifteen cases, each a brief, its edits
and the exact bytes a correct write leaves, with `writer.mjs` as the reference writer.
Terminal Delight vendors it. Change `notes.js`, `notes.css` or the markup block and the
same commit runs `fixtures/notes-format/build.mjs`, `check.mjs` and
`tests/notes-js.test.mjs` (see the fixtures' README).

### 2 · The reading budget drives the structure

Ask, or infer: *how long does the reader have?* One hour to decide means roughly twenty minutes to
read. Then build to that number.

The consequence is **progressive disclosure**: the main page is the brief; depth lives in
modals. A reader who stops at the bottom of the page must already have enough to decide.
A reader with more time opens the sub-reports.

The **Read-first block** is where the budget bites. Ranked items, **hard cap of five**, each
one three lines: *what it is · why it matters · what it would take.* The cap is load-bearing —
at seven it becomes a list nobody finishes and the ranking stops meaning anything. If
something is sixth, it goes in the body and waits its turn.

### 3 · Every claim carries its confidence

`measured` · `inferred` · `hunch` · `contradicted`. The `.tag` classes in `base.css` render them.
A claim you have not tested is not a finding, and saying so costs nothing.

Anything you assert as a defect also carries an **invalidation criterion**: the check that
would prove it wrong, which the picker-upper runs *first*. See `reference/evidence.md`.

### 4 · The brief is drawn

Pictures are the medium of this format, and the prose ends up as captions on them. A brief
that could have been an email was not worth the format, and how much of it the reader can *see*
decides whether they read it or react to it.

The standard is a plan brief that carried eleven figures where two earlier prose briefs had
covered the same plan, and it was the one of the three that its reader responded to. Mockups of the
surface at the size the reader would read it, SVG diagrams of the mechanism, an anatomy picture with
numbered pins, a fence, a timeline — all hand-built HTML, CSS and inline SVG, no library, no
image files. **Read `reference/pictures.md` before writing the body**, because the pictures
decide the body.

A brief with a surface in it draws that surface, and a brief with a mechanism in it draws
that mechanism. Where a section's argument really is a list of sentences, leave it as
sentences — a picture of nothing is worse than a paragraph. Everywhere else, when you are
unsure whether to draw one more, draw it.

**When the change touches more than one system, draw the architecture and build it up** —
the same diagram three or four times, each adding a piece, the earlier boxes never moving.
It is the picture this skill's author asks for by name, and `reference/pictures.md` has the grammar.

## Structure is yours

There are **no section schemas here, deliberately.** The shape comes from the material.

tps-report ships five prescribed schemas and a template you populate; the result is that the
agent picks a schema instead of designing a document. Do not do that here.

Decide the shape by answering these, and let the answers build the page:

- What is the single sentence the reader needs if they read nothing else? → that is the headline, and
  it goes first.
- What must the reader **see** to judge this — a surface, a flow, an order, a boundary? → a figure
  each, and the caption carries the claim. Answer this before you answer the rest; a section
  built around a picture is shaped differently from one built around paragraphs.
- What are the top five things they must look at closely? → Read-first.
- Are there **things being compared**? → some card or tile per thing. Not otherwise.
- Is there **one number** that carries an argument? → a chart, or a stat row. One good chart
  beats four. If nothing is worth plotting, plot nothing.
- What would they ask *"why?"* about? → a modal per answer.
- What decisions are actually theirs? → a section that asks them, with your recommendation
  attached to each.

Skip any of these that the material does not support. A brief with three sections that
earn their place beats one with eight that fill a template.

## The look

Every brief is built over an Omarchy wallpaper, in the colours of that wallpaper's
theme, with the glass of the Terminal Delight docs redesign. **Read `reference/glass.md`
before drawing anything**: it says what the look is for, what makes it work, and carries
two examples worth copying (chopped bars, and a readout that shows two numbers at
once). It describes rather than prescribes; the shape of each brief is still yours.

Four blocks go in `<head>`, in this order:

1. `assets/base.css`, inline.
2. The `<style id="brief-wall">` block, straight after it. One run per brief takes
   the next unused wallpaper on the list, marks it used, and bakes it in with its theme:
   ```bash
   python3 ~/.claude/skills/decision-brief/scripts/brief-wall --out /tmp/brief-wall.html
   ```
   Run it through `python3` rather than by its bare name, because some shell sandboxes refuse a bare script. It adds
   4–335 KB. Take the one it gives you, and never choose a theme to match the subject; the
   variety is the point. `--image` exists so a rebuild keeps the wallpaper it
   already has: the block's opening comment names the theme, the wallpaper and the
   contrast it measured.
3. The brief's own `<style>`.
4. `assets/notes.css`.

**Use what `base.css` styles instead of restyling it.** The masthead (`header.top`,
`.eyebrow`, `h1`, `.lede`, `.stamps`), `h2` with a `.n` number, `h2.sec`, `.esc-list`,
`.tiles`, `.cards` with one `.card.rec`, `.finding`, `.grill .ask` with `.rec`, `figure`,
`.pair` with `.facts`, `pre`, `table`, `.callout`, `.tag`, `.linkbtn`, `dialog`, the gel buttons
(`.gel`, `.gels`, and the `nav.sections` rail), `section.pane` and `video` are all done. `base.css` sits in `@layer brief`, so the brief's own CSS always wins, and a component
restyled from an older brief (`background: var(--surface-1)`) replaces its glass with a flat
box. Build what the material needs beyond that list.

The same look dresses every other HTML page an agent makes, through `fancy-pants-brief`,
whose `fancy-pants check` is the gate a brief should pass too.

**`.glass` is the milky, lit card**: bright glass with dark ink, the element the reader must
not miss. Put the headline verdict in it, and use one or two per page at most.

Colours: the theme owns the ground, the ink and the accent (`--bg`, `--fg`, `--dim`, `--acc`
and the rest of the kiosk role names). The status and categorical colours are fixed in every
theme, so red always means a decision is waiting. Figures colour themselves with classes;
see `reference/pictures.md`.

## Verify before you deliver

Screenshots lie — they crop, and they return blank frames at deep scroll positions. **Check the
DOM**, then look at it:

```js
// horizontal overflow — the most common silent break
document.documentElement.scrollWidth > document.documentElement.clientWidth
// every modal trigger resolves
[...document.querySelectorAll('[data-dlg]')].filter(b => !document.getElementById(b.dataset.dlg))
// every dialog actually has content
[...document.querySelectorAll('dialog')].map(d => [d.id, d.querySelector('.dlg-body')?.innerText.length])
// every svg scales and is described — [hasViewBox, noFixedWidth, hasLabel]
// (an aria-hidden svg is decoration, like a readout's plate, and needs no label)
[...document.querySelectorAll('svg:not([aria-hidden="true"])')].map(s =>
  [!!s.getAttribute('viewBox'), !s.getAttribute('width'), !!s.getAttribute('aria-label')])
// notes COVERAGE — never a bare count. [selector, present, tagged]; present > tagged is a defect
// (tbody, not tr: notes.js skips header rows on purpose, and a check that cries wolf gets ignored)
['.grill .ask, .grill .q, .grill-q', 'h2', 'figure', '.card', '.finding', '.tile',
 '.esc-list li', 'table.wide tbody tr', '.callout'].map(s => [s,
  document.querySelectorAll(s).length,
  [...document.querySelectorAll(s)].filter(e => e.classList.contains('notable')).length])
// the wallpaper is baked in — empty means the brief-wall block is missing, and the page is
// quietly wearing the fallback glow
getComputedStyle(document.documentElement).getPropertyValue('--wall-label')
```

Section headings (`h2`) are always commentable: `notes.js` adds them even when a brief
overrides `NOTES_TARGETS`. Rows inside a closed `<details>` are tagged too, but Terminal
Delight's document square draws no button for them until the drawer is open, so never put
the only copy of something the reader must comment on inside a closed drawer.

**A count is not coverage.** `document.querySelectorAll('.notable').length` returning 52 says
nothing about *which* 52, and two briefs shipped with grills nobody could comment on while that
check passed. The grill row is the one to read first: a section asking for a decision that cannot
carry a note has failed at the only job the document has.

Then submit a comment **on a grill item** in Terminal Delight, close and reopen the original
file, and confirm the comment survives without sending. Export the map and confirm its anchors are readable. A map
full of `finding-one-standing-rule-is-wrong-but-the-stack-aro` is a broken map.

Serve it over `http://127.0.0.1:<port>` rather than `file://` — browser automation refuses
`file://`, and the served URL is a second clickable row in the Links table.

## Traps

Named from the tps-report post-mortem, because these are the ways this goes wrong:

- **No theme toggle.** One design, and the palette is never the reader's choice: brief-wall
  picks it when the brief is built. tps-report had four themes, 165 theme rules and a
  switcher nobody used.
- **No template to populate.** Ship components and constraints. The moment there is a
  `body.html` with slots, the agent stops designing.
- **No prescribed sections.** See above.
- **Do not explain a title with a subtitle.** "Tokens", not "Tokens — what they are and why
  one of our rules is wrong". The gloss breaks the heading.
- **Do not announce honesty.** "stated honestly", "the honest position". Serious material
  already reads as serious; use a confidence label instead.
- **No superlatives about things you have not exhaustively tested.** "the single best thing in
  this repo" tells the reader to stop looking, which is worse than saying nothing.
- **Long prose sections belong in a modal.** If a section runs past a screen or two on the
  main page, it is competing with the brief. Move it and leave a one-line entry point.
- If the user keeps writing rules of their own, such as a style guide or a list of phrases
  they have objected to, follow them; they outrank this list.

## Deliver

Write to a `reports/` directory in the relevant project, named
`<YYYY-MM-DD>-<topic-slug>.html` — never date-only, since several agents may tie off the same
project on the same day.

Hand the file back as a clickable `file://` link, then the served URL.

A page assembled by hand from this skill has notes but no reading rail and no clock. To get the rail
that follows the reader and the time it saves, build through `briefing` (`brief.py html`), or turn a
finished page into one with `brief.py adopt`. Its `attention` command then names the passages the
reader scrolled past.

## Reference

- `reference/pictures.md` — **read this first**: the figure contract, the repertoire of
  eleven, what colour means, and how to say which parts of a drawing were guessed
- `reference/glass.md` — the look: what it is for, what makes it work, and two examples
- `reference/layout.md` — the disclosure ladder, and which components earn their place
- `reference/evidence.md` — confidence labels, invalidation criteria, recording confounds
- `reference/notes-markup.html` — the markup block the notes system needs
- `scripts/brief-wall` — picks the wallpaper and the palette, measures the contrast, and
  prints the block that follows `base.css`; its docstring says how
- `theme-rolodex.txt` — the wallpapers in the order they are used, one per line; a `#` takes
  one out. `brief-wall --list` shows which have been used and which is next
- `fixtures/notes-format/README.md` — the notes format in bytes, the cases that pin it,
  and how to run them
