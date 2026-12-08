"""figcheck against small pages: the failures it exists for, and the fixes it must let through.
Run: python3 -m unittest discover -s data-figures/tests"""
import contextlib, io, os, sys, tempfile, unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import figcheck  # noqa: E402

GOOD = """<figure id="f1"><span class="lbl">01 · Treated copies held out 9 or more steps longer than their controls</span>
<p class="thisis"><b>This is</b> one model copied, one copy treated, both then exposed to the same test.</p>
<svg viewBox="0 0 10 10" role="img" aria-label="lanes"><text>Rows: the one reply that differs</text>
<rect data-tip-ref="c1" tabindex="0"/></svg><template id="c1"><b>card</b></template>
<figcaption>All five treated copies held out longer.</figcaption></figure>"""


def run(page):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as f:
        f.write(page)
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = figcheck.check(f.name)
    os.unlink(f.name)
    return code, out.getvalue()


class FigCheck(unittest.TestCase):
    def test_good_page_passes(self):
        code, out = run(GOOD)
        self.assertEqual(code, 0, out)

    def test_no_this_is_line_fails(self):
        code, out = run(GOOD.replace('class="thisis"', ""))
        self.assertEqual(code, 1); self.assertIn("This is", out)

    def test_direction_words_fail(self):
        code, out = run(GOOD.replace("Rows: the one reply that differs", "Down: the one odd reply. Across: the other seven."))
        self.assertEqual(code, 1); self.assertIn("direction words", out)

    def test_missing_card_fails(self):
        code, out = run(GOOD.replace('<template id="c1">', '<template id="c2">'))
        self.assertEqual(code, 1); self.assertIn("no <template> holds", out)

    def test_card_without_keyboard_fails(self):
        code, out = run(GOOD.replace(' tabindex="0"', ""))
        self.assertEqual(code, 1); self.assertIn("tabindex", out)

    def test_svg_without_label_fails(self):
        code, out = run(GOOD.replace(' aria-label="lanes"', ""))
        self.assertEqual(code, 1); self.assertIn("aria-label", out)

    def test_figure_without_drawing_is_not_checked(self):
        code, out = run('<figure id="t"><table><tr><td>1</td></tr></table></figure>')
        self.assertEqual(code, 0, out)


if __name__ == "__main__":
    unittest.main()
