"""Check the published chapter contract and run the actual short code examples."""
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

import yaml

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "site_src"
BUILD = ROOT / "site"


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.images, self.links, self.ids, self.h1 = [], [], set(), 0
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "img":
            self.images.append(attrs)
        if tag == "h1":
            self.h1 += 1
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])


def chapters():
    return sorted(SOURCE.glob("*.md"))


def metadata(path):
    return yaml.safe_load(path.read_text().split("---", 2)[1])


class ContentTests(unittest.TestCase):
    def test_one_unique_hero_for_every_supplied_image(self):
        pages = chapters()
        self.assertEqual(len(pages), 26)
        self.assertEqual(sorted(metadata(p)["chapter"] for p in pages), list(range(1, 27)))
        heroes = [metadata(p)["hero"] for p in pages]
        self.assertEqual(len(set(heroes)), 26)
        expected = {
            "img/art/hero-title-full.webp",
            *(
                f"img/slides/{p.stem.lower()}.webp"
                for p in (ROOT / "assets").glob("[0-9]*-*.png")
                if p.stem != "1-Title"
            ),
            *(f"img/art/art-{name}-full.webp" for name in
              ("cloud", "secure", "resilience", "evaluate", "change", "thanks")),
        }
        self.assertEqual(set(heroes), expected)
        for path in pages:
            meta = metadata(path)
            self.assertTrue((SOURCE / meta["hero"]).is_file(), path.name)
            self.assertTrue(meta["alt"], path.name)
            html = BUILD / ("index.html" if path.stem == "index" else f"{path.stem}/index.html")
            page = Page(html.read_text())
            self.assertEqual(len(page.images), 1, path.name)
            self.assertEqual(page.h1, 1, path.name)
            self.assertEqual(page.images[0]["alt"], meta["alt"])

    def test_all_built_local_links_resolve(self):
        for html in BUILD.rglob("*.html"):
            page = Page(html.read_text())
            for link in page.links:
                url = urlsplit(link)
                if url.scheme or url.netloc:
                    continue
                target = (html.parent / unquote(url.path)).resolve() if url.path else html
                if target.is_dir():
                    target /= "index.html"
                self.assertTrue(target.is_file(), f"{html.relative_to(BUILD)} -> {link}")
                if url.fragment and target.suffix == ".html":
                    self.assertIn(unquote(url.fragment), Page(target.read_text()).ids, link)

    def test_no_workshop_shell_or_provisioning(self):
        for path in chapters():
            text = path.read_text()
            self.assertNotRegex(text, r"(?i)\baz (?:login|group|deployment)\b|pip install|labs/")
        for html in BUILD.rglob("*.html"):
            text = html.read_text()
            self.assertNotRegex(text, r"<(?:canvas|dialog)\b|id=\"(?:gate|pitch|meter-fill)\"")
            self.assertNotIn("How this page was verified", text)
            self.assertNotIn("<h3>Credits</h3>", text)
        self.assertFalse((BUILD / "speakerscript.md").exists())

    def test_runnable_examples(self):
        count = 0
        self.assertIsNotNone(shutil.which("node"), "Node.js is needed to check JavaScript examples")
        for path in chapters():
            for language, code in re.findall(r"```(python|javascript)\n(.*?)```", path.read_text(), re.S):
                with self.subTest(chapter=path.name, language=language), tempfile.TemporaryDirectory() as work:
                    command = [sys.executable, "-"] if language == "python" else ["node", "--input-type=module"]
                    result = subprocess.run(command, input=code, text=True, capture_output=True,
                                            cwd=work, timeout=10)
                    self.assertEqual(result.returncode, 0, result.stderr)
                    self.assertNotIn("Assertion failed", result.stderr)
                    count += 1
        self.assertGreaterEqual(count, 12)


if __name__ == "__main__":
    unittest.main()
