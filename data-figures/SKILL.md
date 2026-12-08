---
name: data-figures
description: "How to draw a data figure a person can read cold and then question: the experiment drawn before its result, a 'This is' sentence a stranger could be told in ten seconds, the finding as the title, a title on every axis, the field's own form, one mark key per project, story lines for anything that changes state over time, and a hover layer in which every mark answers the question it raised, on a card with an icon, a name, a verdict pill, three figures and labelled rows. Ships the hover-card engine and its CSS, a Python card builder for SVG generators, and a gate (figcheck.py) that fails a figure with no 'This is' line, direction words standing in for axis titles, or a card no mark can reach. Use when a brief, report or page carries a chart, plot, lane chart, timeline, forest plot, heat grid, stacked bars or data table; when figures need tooltips or hover cards; when a reader says a figure is 'uncanny', 'what am I looking at', 'what is the story', 'needs a good title on all axes', a tooltip is 'inhuman', or asks for figures 'richer', 'technical and succinct' or 'enterprise-level interactive'; or '/data-figures'. Builds on dataviz (marks, colour, crosshair) and briefing (the page); this skill is the writing around a figure and inside its marks."
license: MIT
---

# Data figures

A figure is where a reader slows down. They will give a picture more attention than any paragraph on the page, so the picture can carry more detail than the prose around it, as long as the detail is reachable. This skill decides what the figure says before the reader looks at it, what each mark says when they point at it, and how to check both. `dataviz` decides the marks and colours, and `briefing` makes the page; read them for those.

It came from three rounds of reworking one research brief's figures on 7 Dec 2026. The first round had eight static variants. The second added hover cards on every mark, and Parker wrote *"With tooltips this is an unbelievably powerful report now!"* The third added the lines a stranger needs before the drawing makes sense. His verdict on the result: *"it is almost certainly overbuilt, but I LIKE IT!"* Overbuilt is the right side to err on for figures, because the reader is present there.

## The order of a figure

Every figure, top to bottom:

1. **The label: its number and its finding.** Name what was compared and say what came out. "02 · The unpatched copy fails from minute 0; every patched copy starts near zero and fails later or never (eleven runs, three load patterns)". Never a description of the drawing, such as "Share of runs not yet failed, by minute, five arms". Parker read that one as *"information dense, but all of the information is just a little bit uncanny."*
2. **The "This is" line.** One sentence, in a paragraph with `class="thisis"`, saying what was run and what is drawn, in words you could say to a stranger. Parker: *"If I spoke to a stranger and had 10 seconds, I should be able to point at the title and say THIS IS....______"*. For example: "This is one service copied, one copy patched and one left alone, and both then put under the same load; each line is one copy's life during that test." The finding goes in the label; the "This is" line says what you are looking at. A figure without one fails the gate.
3. **The drawing, with a title on every axis**, written as a full phrase ("Failed requests, as a share of the requests answered that minute"; "minute of the test →"). A grid gets a title for its rows and one for its columns. Never direction words standing in for titles: *"Down: the one odd reply. Across: the other seven"* was called *"lazy slang slop … it tells us worse than nothing"*, and the gate fails it.
4. **The caption: the claim**, in bold, as a sentence the reader can argue with. Then one line on what was measured and what was estimated.
5. **A table view** in a `<details>` under any figure that plots data, so no value is reachable only by hovering.
6. **A "Try" line**: the two or three hovers that show the most, named by what they are ("hover the dashed green line, then the empty space at step 11").

## Draw the experiment before its result

When figures come from an experiment, the first figure is the experiment itself, drawn as a flow: what you started from, how it was split or copied, what each copy was given, what every copy was then exposed to, and what was measured. Name the control in the flow. Every comparison word a later figure uses (against, versus, control, baseline, lineage) must have a box in this drawing. Parker, on a comparison figure he liked and could not read: *"WHAT the visual is FOR and DOING are needed"*, and he asked what the word "against" in its title meant. One flow figure answered both.

## Use the form the field already uses, and say so

Before drawing, find how the field already draws this kind of result and what it calls it. The reader may know the form, and the field's name for the thing is often better than ours: one round found that an idea we had named ourselves already had a standard name and a literature.

| The result | The field's form |
|---|---|
| A treated subject compared with its control, as a delay or difference | A **forest plot**: one row per comparison, a line of no difference at 0, "worse ←" and "→ better" on either side, a hollow square and an arrow where a run ended before the event (censored), whiskers once there is more than one run per arm. Say on its face that a treatment which did nothing would sit on the line. |
| A rate over time with a moment it began | A **per-step line** with the onset marked as a dotted vertical, and the onset's definition on the figure. |
| How an update rule treats a group of samples | **One worked group**: the rewards, their mean and spread, each sample's result. As a hover card, one per cell. |
| What each step was made of | **Stacked bars**, one per step, with a small marker under each bar for each group in it, plus phase notes written over stretches of bars. |
| Subjects that change state over time | **Story lines** (next section). |

## Story lines: one line per subject, coloured by its state

For any subject whose state changes over time (a model in training, a patient, a service), draw one horizontal line per subject across time. The line's colour is its state: grey before the first event, amber once something has happened, red once the outcome is established. A small bar at the start of each row keeps the subject's identity colour. Mark each transition (▽ the first event, ● established). Group the lines by what was copied from what, put the control first in each group, and draw a dashed vertical line through the group at the control's transition. Above each treated line, a bracket from that dashed line to its own transition is the delay, labelled in words ("+9 steps", "more than +38 steps"). A subject still unchanged when the run ended gets an arrow at the end, never a dot. Parker asked for these himself (*"Seems like STORY LINES"*) after a lane chart in which a bar starting at the control's step looked like the run starting late.

## One mark key per project, inside the figures

The same mark means the same thing on every figure in a project. Write the key into each figure's own legend. A separate key section gets skipped: one measured reading spent 5 seconds on a 44-second key. Colour shows what kind of subject it is, except in story lines, where it shows state; say which in the legend.

## The hover layer: a card answers the question its mark raised

A reader hovers a mark because it raised a question. The card answers that question first, in words, and only then gives the numbers.

| Hovered | The reader is asking | The card leads with |
|---|---|---|
| A legend entry | What is this thing? | Where it came from and why it is on the page (its lineage) |
| A line or a lane | What happened to it? | Its turning points in order, then the verdict |
| A bar | What is this made of? | Its parts counted and named, then what they caused |
| A cell in a grid | Why this value? | The rule applied to this case, worked through |
| Empty space at one position | How do they compare here? | Every series at that point, the one that stands out first |

The card: an icon (two letters or a step number), the name, and a **verdict pill**; then **at most three boxed figures**, uppercase labels, the ones the figure's title rests on; then **labelled rows**. Six rules:

1. **The pill answers the question in two or three words:** "nothing learned", "established at 11", "held all 40".
2. **Name things as a stranger would.** Run names and file names go last, small.
3. **Count repeats and say what each kind scored**: "8 failures, each scored −1", never "−1 −1 −1 −1 −1 −1 −1 −1". Parker called the list version *"pretty inhuman … all the +1, −1 data"*. A row of small chips, one per item in the marks' own colours and sorted by kind, shows the composition at a glance.
4. **Say what makes this mark different from its neighbours**, because that is usually why it was hovered.
5. **End with what it means** for the figure's claim, then where it was read from (the reader, the run, the file).
6. **An unknown value is shown as unknown**: "unread" in a figure box, a hollow chip, "no decided reply" rather than 0%. A censored run is "not within 40", never 40.

## Mechanics

- `assets/hovercard.js` and `assets/hovercard.css`: one `#tip` element for the page, filled from the `<template>` a mark names in `data-tip-ref`. It opens after a 300 ms rest, after 40 ms when moving between marks, and at once on keyboard focus. It closes on leave, blur, scroll and Esc, and never takes the pointer. It adopts `title` attributes, so the browser's grey tooltip never appears. This is web-ux §13's card, fitted to figures. Paste the CSS into the page's style and the JS into a script at the end.
- `scripts/cards.py`: `card()`, `hit()`, `chips()` and `text()` for a Python SVG generator. `card()` refuses a fourth figure and draws `None` as "unread".
- **Hit targets bigger than marks**: a transparent 14 px stroke over each line (`pointer-events="stroke"`), a transparent rectangle over each row, bar or cell, and a transparent column per step for the cross-section card. Put the column rectangles under the lines, so hovering a line wins.
- **Placement**: a line's card opens at the pointer, a tall thin column's card beside the column, anything else above its mark, flipping below when there is no room. A card taller than the space above or below its row will cover the row. If a figure's rows are short, give it a shorter card that answers only that figure's question (a forest plot asks "how much longer?", not for the whole story).
- **Card colours are hex, matched to the marks.** Theme variables differ by wallpaper and drew the chips pink and cream beside red and grey bars.
- **Never lowercase a name programmatically.** It turned a proper noun in a card title into lowercase.

## Checks, before handing over

1. `python3 scripts/figcheck.py PAGE.html` checks for a "This is" line on every drawn figure, `role="img"` and an `aria-label` on every drawing, no direction words standing in for axis titles, a template for every card a mark names, and a `tabindex` on every mark with a card. Exit 1 means the page is not done.
2. `briefing`'s `check` and `tests/browser.mjs` (text inside each `viewBox`, no overflow at pane and phone widths), and the glass gate if the host has one. Rotated SVG text is measured unrotated, so write axis titles horizontally.
3. web-ux's `scripts/tooltips.mjs PAGE --hover '<selector>' … --tip '#tip'`, with one `--hover` per kind of mark. It needs Playwright; if Node cannot find it, copy the script into a directory whose `node_modules` has it and run it there.
4. **Read the cards as a person would.** Screenshot several with a card open: scroll the mark into view instantly, wait, move the pointer away, then onto the mark (cards close on scroll by design). The checkers cannot see a wrong word, and every round of this skill's making found one: a term used for a subject it did not fit, two groups merged into one, a delay bracket drawn on a subject that was never treated.

## What this is not

Not the marks, colours, crosshair or palette validation (`dataviz`). Not the page, notes, rail or evidence links (`briefing`). Not the general tooltip behaviour on a site (`web-ux` §13). A project may keep an overlay with its own mark key, vocabulary and worked examples; read the overlay after this skill, and the overlay wins where they differ.
