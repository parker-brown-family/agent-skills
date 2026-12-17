# Status: what you are noting comes forward

Grade: 5/10. One surface, on a note format that already carries what it needs, and cheap to undo. One plan, decided by the agent on 2026-12-17.
Turned out to be: 5.

- [x] 1 grade
- [x] 2 tracer round: the module injected into copies of two real pages, a film and three songs, in headless Chromium. It found that a section must not shrink to fit, and that a video changes shape once its first frame is drawn
- [x] 3 to 6 one plan, below
- [x] 8 build: `decision-brief/assets/forward.js`, the brief builder, then Artifactory, which gives it to pages built before it
- [x] 9 review: one round from another provider (Codex, gpt-6.1-sol). Seven defects, all real, all fixed, each with a test that fails on the code it read. The worst: a range begun on one player and left for another was saved running to the end of the file
- [x] 10 completion brief

## The plan, as decided

| Question | Decided | Passed over |
|---|---|---|
| What comes forward | The live element, lifted into the browser's top layer with `popover` | A copy (a video restarts, styles are lost); scaling it in place (a parent that clips holds it back) |
| Where a range is kept | At the front of the note's own text, as a pick on a choice is | New fields in the notes format: three other programs write that format |
| What a still is | A time and boxes in percent of the frame. Whoever reads it takes the frame from the file | A picture inside the page: heavier, and lower quality than the file it came from |
| How older pages get it | Artifactory adds it as it opens them, and changes nothing in the file | Rebuilding every page |

Left out: a box drawn on a still picture, a range inside an embedded frame, and Artifactory's own note box on plain and Markdown pages, which already opens beside the passage.

Checks: `node decision-brief/tests/forward.test.mjs`, and in Artifactory `tests/test_window.py`.
