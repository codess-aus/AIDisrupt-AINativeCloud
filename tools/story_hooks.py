"""Keep reading prose and deck narration distinct while sharing chapter artwork."""
import re
from html.parser import HTMLParser
from pathlib import Path

from mkdocs.exceptions import PluginError
from mkdocs.structure.files import File
from mkdocs.utils import get_relative_url

ROOT = Path(__file__).resolve().parents[1]
PITCH_AUDIO = "audio/pitch.m4a"
PITCH_SOURCE = ROOT / "assets" / "AI Disrupt - Building the AI Native Cloud.m4a"
# The recorded deck puts Ready for Change before the trace and uses one
# reading chapter for both closing slides.
PITCH_CHAPTERS = (
    "index", "native", "foundations", "agents", "tools", "copilot-app", "cloud-agent",
    "demo", "blueprint", "secure", "identity", "input", "scope", "resilience",
    "gateway", "retry", "quiet", "evaluate", "review", "tracing", "change", "evidence",
    "modernisation", "end-to-end", "monday", "finale", "finale",
)
SLIDE_HEADER = re.compile(r"^## Slide (\d+): (.+) \[(\d+:\d{2})[–-]\d+:\d{2}\]$", re.M)


def seconds(stamp):
    minutes, secs = map(int, stamp.split(":"))
    if minutes < 0 or not 0 <= secs < 60:
        raise PluginError(f"Invalid pitch cue: {stamp}")
    return minutes * 60 + secs


def load_pitch():
    notes = (ROOT / "docs/speakerscript.md").read_text(encoding="utf-8")
    headers = list(SLIDE_HEADER.finditer(notes))
    if [int(header[1]) for header in headers] != list(range(1, len(PITCH_CHAPTERS) + 1)):
        raise PluginError("Presenter notes must include each timed slide in deck order.")
    slides = []
    for index, header in enumerate(headers):
        end = headers[index + 1].start() if index + 1 < len(headers) else len(notes)
        blocks = re.split(r"\n[ \t]*\n", notes[header.end():end].strip())
        # Separators, italicised event notes and standalone directions aren't spoken.
        spoken = [block for block in blocks if block != "---"
                  and not re.fullmatch(r"\*[^*\n]+\*|\([^)\n]+\)", block)]
        start = seconds(header[3])
        if not spoken or (start <= slides[-1]["start"] if slides else start != 0):
            raise PluginError(f"Pitch slide {index + 1} needs spoken text and an increasing cue starting from 0:00.")
        slides.append({"title": header[2].removeprefix("Picture: "), "paragraphs": spoken, "start": start})
    return slides


PITCH_SLIDES = load_pitch()


def on_files(files, config):
    # Publish only this asset from outside docs_dir, not the source deck or notes.
    if not PITCH_SOURCE.is_file():
        raise PluginError(f"Pitch audio is missing: assets/{PITCH_SOURCE.name}")
    files.append(File.generated(config, PITCH_AUDIO, abs_src_path=str(PITCH_SOURCE)))
    return files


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
    chapters = {}
    for chapter in nav.pages:
        if not chapter.meta.get("chapter"):
            continue
        slug = Path(chapter.file.src_uri).stem
        parser = StoryText()
        parser.feed(chapter.content)
        chapters[slug] = {
            "number": chapter.meta["chapter"],
            "title": chapter.title,
            "description": chapter.meta["description"],
            "hero": get_relative_url(chapter.meta["hero"], page.url),
            "alt": chapter.meta["alt"],
            "url": get_relative_url(chapter.url, page.url),
            "paragraphs": parser.paragraphs,
        }
    # The recorded deck has its own order and an extra closing beat.
    slides = []
    for slug, pitch in zip(PITCH_CHAPTERS, PITCH_SLIDES, strict=True):
        chapter = chapters[slug]
        slides.append({
            **pitch,
            "chapter": chapter["number"],
            "hero": chapter["hero"],
            "alt": chapter["alt"],
            "url": chapter["url"],
        })
    context["chapters"] = list(chapters.values())
    context["pitch_slides"] = slides
    context["pitch_audio"] = PITCH_AUDIO
    return context
