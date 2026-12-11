"""Check the published chapter contract and run the actual short code examples."""
import json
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
        self.images, self.heroes, self.links, self.ids, self.h1 = [], [], [], set(), 0
        self.in_hero = False
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "figure" and attrs.get("class") == "hero":
            self.in_hero = True
        if tag == "img":
            self.images.append(attrs)
            if self.in_hero:
                self.heroes.append(attrs)
        if tag == "h1":
            self.h1 += 1
        if attrs.get("id"):
            self.ids.add(attrs["id"])
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
        if tag == "audio" and attrs.get("src"):
            self.links.append(attrs["src"])

    def handle_endtag(self, tag):
        if tag == "figure":
            self.in_hero = False


def chapters():
    # Numbered story chapters only; the Resources page carries the video instead.
    return sorted(p for p in SOURCE.glob("*.md") if p.stem != "resources")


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
            self.assertEqual(len(page.heroes), 1, path.name)
            self.assertEqual(page.h1, 1, path.name)
            self.assertEqual(page.heroes[0]["alt"], meta["alt"])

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
            self.assertNotRegex(text, r"id=\"(?:gate|meter-fill)\"")
            self.assertIn('<canvas id="stardust" aria-hidden="true" hidden>', text)
            # Setup disclaimers should simply be absent, not announced.
            self.assertNotRegex(text, r"(?i)subscription|don't need Azure|no Azure|requires no|"
                                      r"full lab|without provisioning|nothing needs to be deployed|"
                                      r"requires no Copilot access|not a prerequisite")
            self.assertNotIn("How this page was verified", text)
            self.assertNotIn("<h3>Credits</h3>", text)
        self.assertFalse((BUILD / "speakerscript.md").exists())

    def test_pitch_follows_deck_and_tiles_share_chapter_art(self):
        expected = sorted(chapters(), key=lambda path: metadata(path)["chapter"])
        notes = (ROOT / "docs/speakerscript.md").read_text()
        starts = [int(minutes) * 60 + int(seconds) for minutes, seconds in
                  re.findall(r"^## Slide \d+: .+ \[(\d+):(\d\d)–", notes, re.M)]
        spoken = " ".join(line for line in notes.splitlines()[1:]
                          if not line.startswith(("## Slide", "*Saturday", "---"))).split()
        self.assertEqual(len(starts), 27)
        for path in expected:
            html = BUILD / ("index.html" if path.stem == "index" else f"{path.stem}/index.html")
            text = html.read_text()
            data = json.loads(re.search(
                r'<script type="application/json" id="chapter-data">(.*?)</script>',
                text, re.S).group(1))
            self.assertEqual(len(data), 26)
            for chapter, source in zip(data, expected):
                self.assertEqual(chapter["title"], metadata(source)["title"])
                self.assertTrue(chapter["paragraphs"])
                for key in ("hero", "url"):
                    target = (html.parent / chapter[key]).resolve()
                    self.assertTrue(target.exists(), chapter[key])
                self.assertNotRegex(" ".join(chapter["paragraphs"]),
                                    r"(?i)\((?:pause|wait|beat)|```|##|Try the idea")
            slides = json.loads(re.search(
                r'<script type="application/json" id="pitch-data">(.*?)</script>',
                text, re.S).group(1))
            self.assertEqual([slide["start"] for slide in slides], starts)
            self.assertEqual([slide["chapter"] for slide in slides],
                             [*range(1, 21), 22, 21, 23, 24, 25, 26, 26])
            self.assertEqual(" ".join(paragraph for slide in slides
                                      for paragraph in slide["paragraphs"]).split(), spoken)
            self.assertNotIn("Saturday 12 December", text)
            for slide in slides:
                chapter = data[slide["chapter"] - 1]
                self.assertEqual(slide["hero"], chapter["hero"])
                self.assertEqual(slide["url"], chapter["url"])
        home = Page((BUILD / "index.html").read_text())
        self.assertEqual(len([image for image in home.images if image.get("loading") == "lazy"]), 26)

    def test_resources_page_embeds_recording_and_links_to_learning_paths(self):
        text = (BUILD / "resources/index.html").read_text()
        self.assertIn('src="https://www.youtube-nocookie.com/embed/ewWp0LEwNBw?rel=0"', text)
        self.assertRegex(text, r'<iframe[^>]+title="[^"]+"')
        self.assertIn("docs.github.com/en/copilot", text)
        links = Page(text).links
        self.assertIn("https://awesome-copilot.github.com/learning-hub/", links)
        self.assertIn("https://learn.microsoft.com/en-us/training/paths/gh-developing-agentic-systems-1", links)
        self.assertIn("https://learn.microsoft.com/en-us/training/paths/github-agentic-systems-part-two/github-agentic-systems-part-two", links)
        self.assertIn('href="../resources/"', (BUILD / "agents/index.html").read_text())

    def test_pitch_publishes_the_original_recording(self):
        source = ROOT / "assets/AI Disrupt - Building the AI Native Cloud.m4a"
        self.assertTrue((BUILD / "audio/pitch.m4a").read_bytes() == source.read_bytes())
        self.assertIn('id="pitch-audio" src="audio/pitch.m4a"', (BUILD / "index.html").read_text())
        self.assertIn('id="pitch-audio" src="../audio/pitch.m4a"', (BUILD / "agents/index.html").read_text())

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
