import json, re, sys, tempfile, unittest, zipfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent)); import doc_translate as D
MD = """---
title: Keep me
---
# Install the tool

Run `npm install` and read [the guide](https://x.example/a_(b) "Guide"), then wait 1,500 ms.

- [x] First **bold** step
- ![A red boat](img/boat.png)

| Name | What it does |
|---|---|
| `add` | Adds 2 files |

```js
const words = "never translated";
```
> Quoted words, see https://x.example/z for more.

Plain ending with {placeholder} & <b>tags</b>.
"""


class T(unittest.TestCase):
    def setUp(self): self._t = tempfile.TemporaryDirectory(); self.t = Path(self._t.name); self.addCleanup(self._t.cleanup); (self.t / "d/sub").mkdir(parents=True); (self.t / "d/a.md").write_text(MD, encoding="utf-8"); (self.t / "d/sub/b.md").write_text("Two words.\n", encoding="utf-8"); D.build([str(self.t / "d/a.md"), str(self.t / "d/sub/b.md")], str(self.t / "job"))
    def translated(self, change=lambda x: x):
        """A stand-in for the service: capital letters, and Word's habit of cutting text into runs."""
        x = zipfile.ZipFile(self.t / "job.docx").read("word/document.xml").decode(); x = change(re.sub(r'(<w:t xml:space="preserve">)([^<]*)(</w:t>)', lambda m: m[1] + re.sub(r"&\w+;|\w+", lambda w: w[0] if w[0][0] == "&" else w[0].upper(), m[2]) + m[3], x))
        with zipfile.ZipFile(self.t / "tr.docx", "w") as z: z.writestr("word/document.xml", x)
        return D.bring(str(self.t / "job.json"), str(self.t / "tr.docx"), str(self.t / "out"), False)
    def out(self): return (self.t / "out/a.md").read_text(encoding="utf-8")

    def test_untouched_text_returns_exactly(self): D.bring(str(self.t / "job.json"), str(self.t / "job.docx"), str(self.t / "same"), False); self.assertEqual((self.t / "same/a.md").read_text(encoding="utf-8"), MD)
    def test_words_change_and_the_rest_stays(self):
        self.assertTrue(self.translated()); o = self.out()
        for s in ("title: Keep me", "# INSTALL THE TOOL", "`npm install`", '[THE GUIDE](https://x.example/a_(b) "Guide")', "1,500 MS", "- [x] FIRST **BOLD** STEP", "![A RED BOAT](img/boat.png)", "| `add` | ADDS 2 FILES |", 'const words = "never translated";', "> QUOTED WORDS, SEE https://x.example/z FOR MORE.", "{placeholder} & <b>TAGS</b>."): self.assertIn(s, o)
        self.assertEqual((self.t / "out/sub/b.md").read_text(encoding="utf-8"), "TWO WORDS.\n")
    def test_a_moved_link_keeps_its_address(self):
        def swap(x): i = re.search(r'<w:hyperlink w:anchor="k1">.*?</w:hyperlink>', x)[0]; j = re.search(r'<w:hyperlink w:anchor="k2">.*?</w:hyperlink>', x)[0]; return x.replace(i, "@@").replace(j, i).replace("@@", j)
        self.assertTrue(self.translated(swap)); self.assertIn('RUN [THE GUIDE](https://x.example/a_(b) "Guide") AND READ `npm install`', self.out())
    def test_faults_are_refused(self):
        for change in (lambda x: re.sub(r'<w:hyperlink w:anchor="k1">.*?</w:hyperlink>', "", x), lambda x: x.replace("1,500", "1,600"), lambda x: re.sub(r"<w:p>(?:(?!</w:p>).)*QUOTED.*?</w:p>", "", x)):
            self.assertFalse(self.translated(change)); self.assertFalse((self.t / "out/a.md").exists()); self.assertTrue((self.t / "out/sub/b.md").exists())
    def test_thousands_written_another_way_are_the_same(self): self.assertEqual(D.numbers("1,500 and ٣"), D.numbers("1.500 y 3"))


if __name__ == "__main__": unittest.main()
