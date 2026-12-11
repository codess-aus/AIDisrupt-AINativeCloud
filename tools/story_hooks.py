"""Keep reading prose and deck narration distinct while sharing chapter artwork."""
from html.parser import HTMLParser
from pathlib import Path

from mkdocs.utils import get_relative_url
import yaml

PITCH_SCRIPT = yaml.safe_load(
    Path(__file__).with_name("pitch_script.yml").read_text(encoding="utf-8"))


class StoryText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.paragraphs = []
        self.parts = None
        self.finished = False

    def handle_starttag(self, tag, attrs):
        if tag == "h2":
            self.finished = True
        if tag == "p" and not self.finished:
            self.parts = []

    def handle_data(self, data):
        if self.parts is not None and not self.finished:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == "p" and self.parts is not None:
            text = "".join(self.parts).strip()
            if text:
                self.paragraphs.append(text)
            self.parts = None


def on_page_context(context, page, nav, **kwargs):
    chapters = []
    for chapter in nav.pages:
        parser = StoryText()
        parser.feed(chapter.content)
        pitch = PITCH_SCRIPT[Path(chapter.file.src_uri).stem]
        text = " ".join([pitch["title"], *pitch["paragraphs"]])
        chapters.append({
            "number": chapter.meta["chapter"],
            "title": chapter.title,
            "description": chapter.meta["description"],
            "hero": get_relative_url(chapter.meta["hero"], page.url),
            "alt": chapter.meta["alt"],
            "url": get_relative_url(chapter.url, page.url),
            "paragraphs": parser.paragraphs,
            "pitch_title": pitch["title"],
            "pitch_paragraphs": pitch["paragraphs"],
            "duration": round(len(text.split()) * 60 / 125) + 4,
        })
    context["chapters"] = chapters
    return context
