#!/usr/bin/env python3
"""Translates many Markdown files through one Word document, and refuses what came back wrong.

  python3 doc_translate.py build docs/*.md --out job1          job1.docx to translate, job1.json to keep
      ... translate job1.docx with Word (Review, Translate) or any service that takes a .docx, and save it ...
  python3 doc_translate.py import job1.json translated.docx --to docs-es [--partial]

Code, link addresses, HTML and front matter never enter the document as text to translate: they stay here and return to
their places. A file is written only if every link, code span, number and paragraph came back; otherwise it is listed with
the reason. It checks the shape, not the meaning: someone who reads the language should still read it.
Needs Python 3.9 only. From the practice behind https://islam.museum, written afresh for any Markdown. MIT.
"""
import argparse, html, io, json, os, re, sys, unicodedata, zipfile
from pathlib import Path

W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
KEEP = re.compile(r"(?P<code>`+)(?P<in>.+?)(?P=code)|(?P<bang>!?)\[(?P<label>[^\[\]]*)\]\((?P<url>[^()\s]*(?:\([^()]*\)[^()\s]*)*(?:\s+\"[^\"]*\")?)\)|<(?:https?://|/?[a-zA-Z])[^>]*>|\{[^{}\n]*\}|https?://[^\s)>\]]+")
LEAD = re.compile(r"^(\s*(?:(?:#{1,6}|[-*+]|\d+[.)]|>)\s+)*(?:\[[ xX]\]\s+)?)(.*)$")


def take(text):
    """A line as pieces: text to translate, and what must come back as it was. A link's label is text; its address stays here."""
    out, pos = [], 0
    for m in KEEP.finditer(text):
        if m.start() > pos: out.append(["t", text[pos:m.start()]])
        out.append(["l", m["label"], f"{m['bang']}[", f"]({m['url']})"] if m["url"] is not None and re.search(r"\w", m["label"]) else ["k", m.group(0)]); pos = m.end()
    if text[pos:]: out.append(["t", text[pos:]])
    return out


def read(path):
    lines, code, front = [], None, False
    for n, line in enumerate(Path(path).read_text(encoding="utf-8").split("\n")):
        if n == 0 and line == "---": front = True; lines.append(line); continue
        if front: front = line != "---"; lines.append(line); continue
        f = re.match(r"^\s*(`{3,}|~{3,})", line)
        if f and (code is None or line.strip().startswith(code)): code = None if code else f[1]; lines.append(line); continue
        if code or not re.search(r"[^\W\d_]{2}", KEEP.sub(lambda m: m["label"] or "", line)) or re.fullmatch(r"[\s|:-]+", line) or line.startswith("    "): lines.append(line); continue
        cells = re.split(r"(?<!\\)\|", line) if re.match(r"^\s*\|.*\|\s*$", line) else None
        lines.append({"cells": [cell(c) for c in cells]} if cells else cell(line))
    return lines


def cell(s):
    lead, rest = LEAD.match(s).groups(); tail = rest[len(rest.rstrip()):]
    return {"lead": lead, "bits": take(rest.rstrip()), "tail": tail} if re.search(r"[^\W\d_]{2}", KEEP.sub(lambda m: m["label"] or "", rest)) else s


def run(t): return f'<w:r><w:t xml:space="preserve">{html.escape(t, quote=False)}</w:t></w:r>' if t else ""


def docx(paras):
    b = io.BytesIO()
    with zipfile.ZipFile(b, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
        z.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        z.writestr("word/document.xml", f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document {W}><w:body>{"".join(f"<w:p>{p}</w:p>" for p in paras)}</w:body></w:document>')
    return b.getvalue()


def slots(doc):
    for line in doc["lines"]:
        if isinstance(line, dict): yield from ([c for c in line["cells"] if isinstance(c, dict)] if "cells" in line else [line])


def build(files, out):
    base, docs, paras, k = os.path.commonpath([os.path.dirname(os.path.abspath(f)) for f in files]), [], [], 0
    for f in files:
        d = {"path": Path(os.path.relpath(os.path.abspath(f), base)).as_posix(), "lines": read(f)}; docs.append(d); paras.append(run(f"#### {len(docs)} ####"))
        for s in slots(d):
            p = ""
            for b in s["bits"]:                    # a link inside the document carries each piece that must return
                if b[0] == "t": p += run(b[1])
                else: k += 1; b.append(k); p += f'<w:hyperlink w:anchor="k{k}">{run(b[1] if b[0] == "l" else f"[{k}]")}</w:hyperlink>'
            paras.append(p)
    data = docx(paras); Path(out + ".docx").write_bytes(data); Path(out + ".json").write_text(json.dumps({"format": "doc-translate", "docs": docs}, ensure_ascii=False), encoding="utf-8")
    chars = sum(len(re.sub(r"<[^>]+>", "", p)) for p in paras); print(f"{out}.docx: {len(docs)} files, {chars:,} characters. Keep {out}.json: the import needs it."); return chars


def paragraphs(path):
    x = zipfile.ZipFile(path).read("word/document.xml").decode("utf-8"); out = []
    for p in re.findall(r"<w:p[ >].*?</w:p>|<w:p/>", re.sub(r"<w:hyperlink\b[^>]*/>|<w:del\b.*?</w:del>", "", x, flags=re.S), re.S):
        bits, text = [], lambda s: "".join("\t" if t.startswith("<w:tab") else html.unescape(re.sub(r"<[^>]+>", "", t)) for t in re.findall(r"<w:t(?: [^>]*)?>.*?</w:t>|<w:tab/>", s, re.S))
        for part in re.split(r"(<w:hyperlink\b.*?</w:hyperlink>)", p, flags=re.S):
            t, a = text(part), re.match(r'<w:hyperlink\b[^>]*w:anchor="([^"]*)"', part)
            if a: bits.append((a[1], t))
            elif t: bits.append((None, t))
        if "".join(t for _, t in bits).strip(): out.append(bits)
    return out


def numbers(s): return sorted(re.sub(r"\D", "", n) for n in re.findall(r"\d[\d.,\u00a0\u202f']*\d|\d", "".join(str(unicodedata.digit(c)) if c.isdigit() and not c.isascii() else c for c in s)))


def put_back(slot, got):
    """One translated line, with every kept piece in its new place. Raises ValueError with the reason."""
    want = {f"k{b[-1]}": b for b in slot["bits"] if b[0] != "t"}; names = [a for a, _ in got if a]
    alias = {a: a for a in names if a in want}
    if set(names) != set(want):                    # some services rename the anchors: with one piece there is no doubt which it is
        if len(want) == 1 and len(set(names)) == 1: alias = {names[0]: next(iter(want))}
        else: raise ValueError("a link or a code span was lost or cannot be told from another")
    if len(names) != len(set(names)): raise ValueError("a link came back twice")
    out = ""
    for a, t in got:
        if not a: out += t; continue
        b = want[alias[a]]; lead, core, tail = re.match(r"^(\s*)(.*?)(\s*)$", t, re.S).groups()
        if b[0] == "l" and not core: raise ValueError("a link lost its words")
        out += lead + (b[2] + core.replace("[", "(").replace("]", ")") + b[3] if b[0] == "l" else b[1]) + tail
    src, dst = "".join(b[1] for b in slot["bits"] if b[0] != "k"), "".join(t for a, t in got if not a or want[alias[a]][0] == "l")
    if numbers(src) != numbers(dst): raise ValueError(f"numbers differ: {numbers(src)} became {numbers(dst)}")
    if len(src) > 40 and not 0.3 < len(dst) / len(src) < 3: raise ValueError("far shorter or longer than the original")
    return slot["lead"] + re.sub(r"\s*\n\s*", " ", out).strip() + slot["tail"]


def bring(job, path, to, partial):
    docs, got, cur = json.loads(Path(job).read_text(encoding="utf-8"))["docs"], {}, None
    for p in paragraphs(path):
        m = re.match(r"^\s*#+\s*(\d+)\s*#+\s*$", "".join(t for _, t in p))
        if m: cur = got.setdefault(int(m[1]), [])
        elif cur is not None: cur.append(p)
    good, bad = 0, []
    for n, d in enumerate(docs, 1):
        ss, ps, errs = list(slots(d)), got.get(n, []), []
        if len(ss) != len(ps): bad.append(f"{d['path']}: {len(ss)} paragraphs were sent and {len(ps)} came back"); continue
        done = {}
        for s, p in zip(ss, ps):
            try: done[id(s)] = put_back(s, p)
            except ValueError as e:
                errs.append(f"{d['path']}: {e}: \"{''.join(b[1] for b in s['bits'])[:60]}\""); done[id(s)] = s["lead"] + "".join(b[1] if b[0] != "l" else b[2] + b[1] + b[3] for b in s["bits"]) + s["tail"]
        bad += errs
        if errs and not partial: continue
        f = Path(to) / d["path"]; f.parent.mkdir(parents=True, exist_ok=True); good += 1
        f.write_text("\n".join(l if isinstance(l, str) else "|".join(c if isinstance(c, str) else done[id(c)] for c in l["cells"]) if "cells" in l else done[id(l)] for l in d["lines"]), encoding="utf-8")
    for b in bad: print(b)
    print(f"{good} of {len(docs)} files written to {to}" + (f"; {len(bad)} problem(s)" + (", those lines were left untranslated" if partial else ", those files were not written") if bad else "")); return not bad


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); s = p.add_subparsers(dest="cmd", required=True)
    b = s.add_parser("build"); b.add_argument("files", nargs="+"); b.add_argument("--out", required=True)
    i = s.add_parser("import"); i.add_argument("job"); i.add_argument("docx"); i.add_argument("--to", required=True); i.add_argument("--partial", action="store_true", help="write a file with its faulty lines left untranslated")
    a = p.parse_args(); build(a.files, a.out) if a.cmd == "build" else sys.exit(0 if bring(a.job, a.docx, a.to, a.partial) else 2)
