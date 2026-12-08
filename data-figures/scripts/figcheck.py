#!/usr/bin/env python3
"""figcheck: the data-figures gate. Reads an HTML page and checks the figures in it. Standard library only.

    python3 figcheck.py PAGE.html [PAGE.html ...]

Exit 0 when every check passes, 1 when any FAIL, 2 when a page could not be read. WARN lines never fail the run.

FAIL  a <figure> that holds an <svg> has no "This is" line (an element with class "thisis")
FAIL  an <svg> in a figure has no role="img" or no aria-label
FAIL  direction words stand in for axis titles: SVG text or a caption opening "Down:", "Across:", "Up:", "Left:", "Right:"
FAIL  a mark names a card (data-tip-ref) that no <template> on the page holds
FAIL  a mark with a card cannot be reached from the keyboard (no tabindex)
WARN  a <template> card that no mark names
WARN  a figure label (class "lbl") under five words, too short to state a finding
"""
import re
import sys
from html.parser import HTMLParser

ARROW = re.compile(r"^\s*(?:Down|Across|Up|Left|Right)\s*:\s")


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.figs, self.stack, self.refs, self.templates, self.unreachable, self.svg_texts = [], [], [], set(), [], []
        self.fig = None
        self.in_text = self.in_cap = self.in_lbl = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = (a.get("class") or "").split()
        if tag == "figure":
            self.fig = dict(id=a.get("id") or "(no id)", svg=0, svg_bad=0, thisis=False, lbl="", cap="")
            self.figs.append(self.fig)
        if self.fig is not None:
            if tag == "svg":
                self.fig["svg"] += 1
                if a.get("role") != "img" or not a.get("aria-label"):
                    self.fig["svg_bad"] += 1
            if "thisis" in cls:
                self.fig["thisis"] = True
            if "lbl" in cls:
                self.in_lbl += 1
            if tag == "figcaption":
                self.in_cap += 1
        if tag == "template" and a.get("id"):
            self.templates.add(a["id"])
        if "data-tip-ref" in a:
            self.refs.append(a["data-tip-ref"])
            if "tabindex" not in a:
                self.unreachable.append(a["data-tip-ref"])
        if tag == "text":
            self.in_text += 1
            self.svg_texts.append("")
        self.stack.append((tag, "lbl" in cls))

    def handle_endtag(self, tag):
        while self.stack:
            t, was_lbl = self.stack.pop()
            if was_lbl:
                self.in_lbl -= 1
            if t == "text":
                self.in_text -= 1
            if t == "figcaption":
                self.in_cap -= 1
            if t == "figure":
                self.fig = None
            if t == tag:
                break

    def handle_data(self, d):
        if self.in_text and self.svg_texts:
            self.svg_texts[-1] += d
        if self.fig is not None and self.in_lbl:
            self.fig["lbl"] += d
        if self.fig is not None and self.in_cap:
            self.fig["cap"] += d


def check(path):
    try:
        src = open(path, encoding="utf-8").read()
    except OSError as err:
        print(f"ERROR {path}: {err}")
        return 2
    p = Page()
    p.feed(src)
    fails, warns = [], []
    for f in p.figs:
        if not f["svg"]:
            continue
        if not f["thisis"]:
            fails.append(f'{f["id"]}: no "This is" line (class="thisis") saying what was run and what is drawn')
        if f["svg_bad"]:
            fails.append(f'{f["id"]}: an svg without role="img" and an aria-label')
        if ARROW.search(f["cap"]):
            fails.append(f'{f["id"]}: the caption opens with a direction word standing in for an axis title')
        lbl = re.sub(r"^\s*\d+\s*·\s*", "", f["lbl"]).strip()
        if lbl and len(lbl.split()) < 5:
            warns.append(f'{f["id"]}: the label "{lbl}" is too short to state a finding')
    for t in p.svg_texts:
        if ARROW.search(t):
            fails.append(f'svg text "{t.strip()[:60]}": direction words standing in for axis titles; title each axis instead')
    missing = sorted(set(p.refs) - p.templates)
    if missing:
        fails.append(f"{len(missing)} marks name a card no <template> holds, e.g. {missing[:3]}")
    if p.unreachable:
        fails.append(f"{len(p.unreachable)} marks with a card have no tabindex, so the keyboard cannot open them")
    unused = sorted(p.templates - set(p.refs))
    if unused:
        warns.append(f"{len(unused)} card templates that no mark names, e.g. {unused[:3]}")
    figs = sum(1 for f in p.figs if f["svg"])
    for m in fails:
        print(f"FAIL  {path}: {m}")
    for m in warns:
        print(f"WARN  {path}: {m}")
    if not fails:
        print(f"PASS  {path} · {figs} drawn figures, {len(set(p.refs))} hover cards")
    return 1 if fails else 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(max(check(a) for a in sys.argv[1:]))
