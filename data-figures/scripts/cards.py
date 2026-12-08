#!/usr/bin/env python3
"""Helpers for an SVG figure generator whose marks carry hover cards (data-figures skill). Standard library only.

    from cards import card, hit, text
    tpl.append(card("tc-run7", "R7", "Run 7: treated copy", "HELD ALL 40", "good",
                    [(None, "first slip"), ("never", "established"), ("> +28", "vs control")],
                    [("This copy", "..."), ("What happened", "..."), ("Read", "parser v2 on run7, 584 replies")]))
    svg.append(f'<path{hit("tc-run7")} d="..." stroke="transparent" stroke-width="14" pointer-events="stroke"/>')

A figure value of None is drawn as "unread", never as 0: unknown is not zero. Every string is escaped; a row value that
must carry markup (a row of chips) goes through `raw(...)`.
"""
import html

TONES = {"good", "warn", "bad", "info", "none"}


class raw(str):
    """A row value that is already HTML (chips, a small inline drawing). Everything else is escaped."""


def _e(s):
    return s if isinstance(s, raw) else html.escape(str(s), quote=True)


def card(tid, ico, name, pill, tone, figs, rows):
    """One hover card as a <template>: icon, name and verdict pill; at most three boxed figures; labelled rows.
    The pill answers the question the mark raised in two or three words. Rows end with what it means and where it was
    read from."""
    assert tone in TONES, tone
    assert len(figs) <= 3, "at most three figures: the ones the figure's title rests on"
    f = "".join(f'<div class="tp-unk"><b>unread</b><span>{_e(label)}</span></div>' if v is None
                else f'<div><b>{_e(v)}</b><span>{_e(label)}</span></div>' for v, label in figs)
    r = "".join(f"<dt>{_e(k)}</dt><dd>{_e(v)}</dd>" for k, v in rows)
    return (f'<template id="{_e(tid)}"><div class="tp-h"><span class="tp-ico">{_e(ico)}</span><b>{_e(name)}</b>'
            f'<span class="tp-pill {tone}">{_e(pill)}</span></div><div class="tp-figs">{f}</div>'
            f'<dl class="tp-rows">{r}</dl></template>')


def hit(tid):
    """Attributes that make an SVG element a hover target reachable from the keyboard too."""
    return f' data-tip-ref="{_e(tid)}" tabindex="0" class="hit"'


def chips(items):
    """A row of small squares, one per item: [(colour, hidden)]. Use the marks' own hex colours, never theme
    variables, so a chip matches the bar beside it. A hidden or unknown value is a hollow chip."""
    return raw('<span class="tp-chips">' + "".join(
        f'<i style="background:{"transparent" if hidden else c};border-color:{c}"></i>' for c, hidden in items) + "</span>")


def text(x, y, s, size=12, anchor="start", weight=None, op=None, fill=None):
    """SVG text in the page's text ink (class "ink"); colour belongs to marks, not words."""
    a = (f' font-weight="{weight}"' if weight else "") + (f' opacity="{op}"' if op else "") + (f' fill="{fill}"' if fill else "")
    return f'<text class="ink" x="{x:.1f}" y="{y:.1f}" font-size="{size}" text-anchor="{anchor}"{a}>{_e(s)}</text>'
