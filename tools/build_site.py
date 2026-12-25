#!/usr/bin/env python3
"""Usage: tools/build_site.py OUT

Writes the whole site into the new folder OUT, which is what GitHub Pages publishes: a copy of
the plain files, and the guides, whose Markdown in guides/NAME/ becomes the pages guides/NAME/.
To look at it: tools/build_site.py /tmp/site && python3 -m http.server -d /tmp/site

A guide is a folder with an index.md. The quoted line under a page's heading lists the guide's
pages in their order and becomes the row of tabs, and the section "Contents" becomes the list of
sections beside the text. Links to a page's .md file lead to its page, and headings have the same
anchors as on GitHub. Needs markdown-it-py (Ubuntu: python3-markdown-it). Exits 1 when a guide
breaks one of these rules.
"""
import html
import pathlib
import re
import shutil
import sys

from markdown_it import MarkdownIt

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://adamjeremy-sk.ca/"
STATIC = ["*.html", "*.css", "*.js", "favicon.svg", "CNAME", "robots.txt", "fonts", "images"]
# The guides in the order of the list, each with what one line can say about it.
GUIDES = [
    ("permissions", "File permissions", "Who may read, change or run a file: the mode bits, <code>rwxr-xr-x</code>, <code>755</code>, and how Unix came to have them."),
    ("symlinks", "Symbolic links", "One path that stands for another: how links work, where they come from, and how to write code that handles them safely."),
    ("races", "Race conditions", "When the result depends on who gets there first: in threads, in files, in databases, and in the incidents that made the news."),
]


def fail(message):
    sys.exit("build_site: " + message)


def slug(text, seen):
    """GitHub's anchor for a heading."""
    base = re.sub(r"[^\w\- ]", "", text.strip().lower()).replace(" ", "-")
    n = seen.get(base, 0)
    seen[base] = n + 1
    return "%s-%d" % (base, n) if n else base


def address(name):
    return "./" if name == "index" else name + ".html"


def plain(fragment):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", "", fragment)).split())


def description(body):
    """The page's first paragraph outside a quote, cut at a sentence or a word to 160 characters."""
    text = plain(re.search(r"<p>(.*?)</p>", re.sub(r"<blockquote>.*?</blockquote>", "", body, flags=re.S), re.S).group(1))
    if len(text) <= 160:
        return text
    end = text[:160].rfind(". ")
    return text[:end + 1] if end >= 60 else text[:159].rsplit(" ", 1)[0].rstrip(",;:") + "\u2026"


def tabs_of(source, text, names):
    """The guide's pages from the quoted line of a page, as (name, label), and TEXT without it."""
    line = re.search(r"^> \*\*[^*]+ guide\*\* · (.+)\n", text, re.M)
    if not line:
        fail("%s has no line with the guide's pages" % source)
    tabs = []
    for item in line.group(1).split(" · "):
        link = re.fullmatch(r"\[(.+)\]\((.+)\.md\)", item)
        tabs.append((link.group(2), link.group(1)) if link else (source.stem, item.strip("*")))
    if sorted(n for n, _ in tabs) != sorted(names):
        fail("%s lists other pages than its folder holds" % source)
    return tabs, text[:line.start()] + text[line.end():]


def convert(source, text):
    """The page's body, its title and its sections as (anchor, heading in HTML)."""
    text = re.sub(r"<!--.*?-->\s*", "", text, flags=re.S)
    text = re.sub(r"^## Contents\n.*?(?=^#|^---$)", "", text, count=1, flags=re.S | re.M)
    text = re.sub(r"^(?:---\n\s*)+(?=## )", "", text, flags=re.M)
    md = MarkdownIt("commonmark", {"html": False}).enable("table").enable("strikethrough")
    tokens, seen, title, sections = md.parse(text), {}, None, []
    for i, token in enumerate(tokens):
        if token.type == "heading_open":
            words = tokens[i + 1]
            token.attrSet("id", slug(words.content, seen))
            if token.tag == "h1":
                title = title or words.content
            elif token.tag == "h2":
                sections.append((token.attrGet("id"), re.sub(r"</?a\b[^>]*>", "", md.renderer.render([words], md.options, {}))))
        elif token.type in ("th_open", "td_open") and token.attrGet("style"):
            token.attrs = {"class": token.attrGet("style").replace("text-align:", "")}
        for child in token.children or []:
            if child.type == "link_open":
                path, mark, anchor = child.attrGet("href").partition("#")
                if ":" not in path and path:
                    if not (path.endswith(".md") and (source.parent / path).is_file()):
                        fail("%s links to %s, which does not exist" % (source, path))
                    child.attrSet("href", address(path[:-3]) + mark + anchor)
    if not title:
        fail("%s has no heading" % source)
    body = md.renderer.render(tokens, md.options, {})
    body = body.replace("<table>", '<div class="scroll" tabindex="0"><table>').replace("</table>", "</table></div>")
    return body.replace("<pre>", '<pre tabindex="0">').replace("<th>", '<th scope="col">'), title, sections


def page(at, title, about, name, tabs, contents, body, after):
    """A whole page at the address AT (from the site's root), dressed as a window of the desktop."""
    up = "../" * at.count("/")
    template = (ROOT / "tools" / "guide.html").read_text(encoding="utf-8")
    words = {"up": up, "url": SITE + at, "title": html.escape(title), "about": html.escape(about), "name": html.escape(name),
             "place": re.sub(r"(/|/index)?(\.html)?$", "", at), "tabs": tabs, "contents": contents, "body": body, "after": after}
    filled = re.sub(r"^ *\{\{(tabs|contents)\}\}\n", lambda m: words[m.group(1)] and m.group(0), template, flags=re.M)
    return re.sub(r"\{\{(\w+)\}\}", lambda m: words[m.group(1)].strip("\n"), filled)


def write(out, at, text):
    path = out / at / "index.html" if at.endswith("/") else out / at
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def build_guide(out, name, label):
    """Writes the pages of the guide NAME and returns their addresses and labels in order."""
    sources = {p.stem: p for p in (ROOT / "guides" / name).glob("*.md")}
    if "index" not in sources:
        fail("guides/%s has no index.md" % name)
    order = tabs_of(sources["index"], sources["index"].read_text(encoding="utf-8"), sources)[0]
    for i, (stem, _) in enumerate(order):
        tabs, text = tabs_of(sources[stem], sources[stem].read_text(encoding="utf-8"), sources)
        body, title, sections = convert(sources[stem], text)
        row = "".join('<a href="%s"%s>%s</a>' % (address(n), ' aria-current="page"' if n == stem else "", html.escape(t)) for n, t in tabs)
        contents = "" if len(sections) < 3 else ('<details class="toc" id="contents" open><summary>On this page</summary><ul>%s</ul></details>'
                                                 % "".join('<li><a href="#%s">%s</a></li>' % s for s in sections))
        after = "".join('<a class="btn%s" href="%s">%s: %s</a>' % (go, address(order[k][0]), way, html.escape(order[k][1]))
                        for k, way, go in ((i - 1, "Back", ""), (i + 1, "Next", " go")) if 0 <= k < len(order))
        at = "guides/%s/%s" % (name, "" if stem == "index" else stem + ".html")
        write(out, at, page(at, title, description(body), label, '<nav class="tabs" aria-label="Pages of this guide">%s</nav>' % row, contents, body, after))
    return [("guides/%s/%s" % (name, "" if n == "index" else n + ".html"), t) for n, t in order]


def main():
    if len(sys.argv) != 2:
        sys.exit("Usage: tools/build_site.py OUT")
    out = pathlib.Path(sys.argv[1])
    out.mkdir(parents=True)
    for pattern in STATIC:
        for path in ROOT.glob(pattern):
            (shutil.copytree if path.is_dir() else shutil.copy)(path, out / path.name)
    if sorted(n for n, _, _ in GUIDES) != sorted(p.name for p in (ROOT / "guides").iterdir()):
        fail("GUIDES and the folders in guides/ differ")
    addresses, items = ["", "guides/"], []
    for name, label, about in GUIDES:
        pages = build_guide(out, name, label)
        addresses += [at for at, _ in pages]
        links = " ".join('<a href="%s">%s</a>' % (at[len("guides/"):], html.escape(t)) for at, t in pages)
        items.append('<section><h2><a href="%s/">%s</a></h2><p>%s</p><p class="parts">%s</p></section>' % (name, label, about, links))
    # The same list stands in the Guides window of the front page.
    front = out / "index.html"
    text = front.read_text(encoding="utf-8")
    if text.count("<!-- guides -->") != 1:
        fail("index.html has no single mark for the guides")
    window = "\n        ".join(i.replace('href="', 'href="guides/').replace("h2>", "h3>") for i in items)
    front.write_text(text.replace("<!-- guides -->", window), encoding="utf-8")
    body = '<h1>Linux guides</h1><p class="lead">Three things that everybody who writes code for Linux meets sooner or later, each explained from the beginning.</p><div class="guides">%s</div>' % "".join(items)
    write(out, "guides/", page("guides/", "Linux guides", "Guides to file permissions, symbolic links and race conditions on Linux, each explained from the beginning.", "Guides", "", "", body, ""))
    write(out, "sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n'
          % "".join("  <url><loc>%s%s</loc></url>\n" % (SITE, a) for a in addresses))


main()
