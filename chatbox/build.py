#!/usr/bin/env python3
"""Build the offline helper from the rendered help book.

    python3 build.py [path to the book's _book folder]

Reads the HTML pages that Quarto made, cuts them into short sections, and
writes a complete, self-contained site into dist/. Needs Python 3.8+ only.
"""
import hashlib, html, json, os, re, shutil, struct, sys
from html.parser import HTMLParser
from pathlib import Path

HERE = Path(__file__).resolve().parent
# Quarto runs this file after each render of the book (post-render in _quarto.yml) and says where the book is.
QUARTO = os.environ.get("QUARTO_PROJECT_OUTPUT_DIR")
BOOK = Path(sys.argv[1] if len(sys.argv) > 1 else QUARTO or HERE.parent / "mathegrammingapp" / "_book").resolve()
SRC, DIST = HERE / "src", BOOK / "chatbox" if QUARTO else HERE / "dist"
SITE = "https://stemland-auroville.github.io/mathegrammingapp/"
# The history of old library versions gives wrong answers to "how do I" questions.
SKIP = {"version-history.html", "references.html"}

VOID = {"img", "br", "col", "hr", "meta", "link", "input"}
KEEP = {"p", "table", "thead", "tbody", "tr", "th", "td", "ul", "ol", "li", "code", "pre",
        "strong", "em", "br", "figure", "figcaption", "img", "a", "span", "div", "sup", "sub"}
DROP = {"script", "style", "nav", "colgroup", "header", "button"}
CLASSES = {"block-name", "quarto-layout-row", "quarto-layout-cell", "callout", "callout-title-container"}


class Node:
    def __init__(self, tag, attrs=(), parent=None):
        self.tag, self.a, self.parent, self.kids = tag, dict(attrs), parent, []

    def walk(self):
        yield self
        for k in self.kids:
            if isinstance(k, Node):
                yield from k.walk()

    def find(self, tag):
        return [n for n in self.walk() if n.tag == tag]

    @property
    def classes(self):
        return set((self.a.get("class") or "").split())


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = self.cur = Node("root")

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.kids.append(n)
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.kids.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n and n.tag != tag:
            n = n.parent
        if n and n.parent:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.kids.append(data)


def hidden(n):
    return n.tag in DROP or bool(n.classes & {"header-section-number", "chapter-number", "screen-reader-only"})


def text(n, alts=True):
    if isinstance(n, str):
        return n
    if hidden(n):
        return ""
    if n.tag == "img":
        return " " + (n.a.get("alt") or "") + " " if alts else ""
    out = "".join(text(k, alts) for k in n.kids)
    return out + " " if n.tag in {"p", "td", "th", "li", "tr", "br", "figcaption", "div"} else out


def tidy(s):
    return re.sub(r"\s+", " ", s).strip()


def render(n, page, images):
    """Write a node again with only known tags and attributes."""
    if isinstance(n, str):
        return html.escape(n, quote=False)
    if hidden(n):
        return ""
    inner = "".join(render(k, page, images) for k in n.kids)
    if n.tag not in KEEP:
        return inner
    at = {}
    keep = sorted(n.classes & CLASSES)
    if keep:
        at["class"] = " ".join(keep)
    colour = re.fullmatch(r"\s*color:\s*(#[0-9a-fA-F]{3,6});?\s*", n.a.get("style") or "")
    if colour:
        at["style"] = "color:" + colour.group(1)
    if n.tag == "img":
        src = n.a.get("src", "")
        if not re.fullmatch(r"(\./)?images/[\w./-]+", src) or ".." in src:
            raise SystemExit(f"{page}: unexpected picture {src!r}")
        src = src[2:] if src.startswith("./") else src
        images.add(src)
        at.update(src=src, alt=n.a.get("alt") or "", loading="lazy")
        if (n.a.get("width") or "").isdigit():
            at["width"] = n.a["width"]
            head = (BOOK / src).read_bytes()[:24]
            if head[:8] == b"\x89PNG\r\n\x1a\n":  # the height lets the page be laid out before pictures load
                w, h = struct.unpack(">II", head[16:24])
                at["height"] = str(max(1, round(int(at["width"]) * h / w)))
    elif n.tag == "a":
        href = n.a.get("href", "")
        if re.match(r"https?://", href):
            at.update(href=href, target="_blank", rel="noopener")
        else:
            href = re.sub(r"^\./", "", href)
            target = page + href if href.startswith("#") else href
            at.update({"href": "#", "data-ref": target})
    elif n.tag in {"div", "span"} and not at:
        return inner
    attrs = "".join(f' {k}="{html.escape(v)}"' for k, v in at.items())
    return f"<{n.tag}{attrs}>" + ("" if n.tag in VOID else f"{inner}</{n.tag}>")


def chapters_in_order():
    index = json.loads((BOOK / "search.json").read_text("utf8"))
    return list(dict.fromkeys(e["href"].split("#")[0] for e in index))


def main():
    if QUARTO and not (BOOK / "search.json").exists():
        return print("Chatbox: skipped, this render made no web pages")
    if not (BOOK / "search.json").exists():
        raise SystemExit(f"No built book in {BOOK}. Run: quarto render --to html")
    units, chapters, alias, images = [], [], {}, set()

    for page in chapters_in_order():
        if page in SKIP:
            continue
        t = Tree()
        t.feed((BOOK / page).read_text("utf8"))
        body = t.root.find("main")[0]
        h1 = [n for n in body.find("h1")]
        chapter = tidy("".join(text(k) for k in h1[0].kids)) if h1 else "Mathegramming App"
        first = len(units)
        pending = [n.a["id"] for h in h1 for n in h.walk() if n.a.get("id")]

        def add(anchor, title, parent, nodes, as_row=False):
            markup = "".join(render(k, page, images) for k in nodes).strip()
            words = tidy(" ".join(text(k) for k in nodes))
            if not words and "<img" not in markup:
                pending.append(anchor)
                return
            units.append(dict(id=page + ("#" + anchor if anchor else ""), page=page, chapter=chapter,
                              title=title or chapter, parent=parent, html=markup, text=words,
                              **({"row": True} if as_row else {})))
            for a in [anchor, *pending]:
                if a:
                    alias[f"{page}#{a}"] = len(units) - 1
            pending.clear()

        def section(node, anchor, title, parent):
            own, subs = [], []
            for k in node.kids:
                if isinstance(k, Node) and k.tag == "section":
                    subs.append(k)
                elif not (isinstance(k, Node) and k.tag in {"h1", "h2", "h3", "h4"}):
                    own.append(k)
            if page == "trouble.html" and not title:
                for i, tr in enumerate(r for n in own if isinstance(n, Node) for b in n.find("tbody") for r in b.find("tr")):
                    see, do = tr.find("td")[:2]
                    add(f"row-{i + 1}", tidy(text(see)), "", do.kids, as_row=True)
            else:
                add(anchor, title, parent, own)
            for s in subs:
                head = next(k for k in s.kids if isinstance(k, Node) and k.tag in {"h1", "h2", "h3", "h4"})
                name = tidy("".join(text(k) for k in head.kids))
                pending.extend(n.a["id"] for n in head.walk() if n.a.get("id"))
                section(s, s.a.get("id", ""), name, title)

        section(body, "", "", "")
        alias[page] = first
        chapters.append(dict(page=page, title=chapter, first=first, count=len(units) - first))

    # Every link inside the text must lead somewhere: to a section, or to the online book.
    def fix(m):
        ref = html.unescape(m.group(1))
        if ref in alias:
            return m.group(0)
        if ref.split("#")[0] in alias:
            raise SystemExit(f"Broken link to {ref}")
        return f'href="{SITE}{html.escape(ref)}" target="_blank" rel="noopener"'
    for u in units:
        u["html"] = re.sub(r'href="#" data-ref="([^"]*)"', fix, u["html"])

    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(SRC, DIST)
    for i in sorted(images):
        (DIST / i).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(BOOK / i, DIST / i)
    logo = BOOK.parent / "images" / "logo"
    shutil.copyfile(logo / "mathegramming-app-icon.svg", DIST / "icon.svg")
    shutil.copyfile(logo / "favicon.png", DIST / "icon-180.png")
    data = json.dumps(dict(site=SITE, chapters=chapters, units=units, alias=alias), ensure_ascii=False)
    (DIST / "data.js").write_text("globalThis.HELP_DATA = " + data.replace("</", "<\\/") + ";\n", "utf8")

    files = sorted(p.relative_to(DIST).as_posix() for p in DIST.rglob("*")
                   if p.is_file() and p.name not in {"sw.js", ".DS_Store"})
    digest = hashlib.sha256()
    for f in files:
        digest.update(f.encode() + (DIST / f).read_bytes())
    sw = (DIST / "sw.js").read_text("utf8")
    sw = sw.replace("__VERSION__", digest.hexdigest()[:12]).replace("__FILES__", json.dumps(["./", *files]))
    (DIST / "sw.js").write_text(sw, "utf8")
    if not QUARTO:
        shutil.make_archive(str(HERE / "mathegramming-helper-offline"), "zip", HERE, "dist")
    size = sum(p.stat().st_size for p in DIST.rglob("*") if p.is_file())
    print(f"{len(chapters)} chapters, {len(units)} sections, {len(images)} pictures, {size / 1e6:.1f} MB in {DIST}")


main()
