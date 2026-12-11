# Building the AI Native Cloud

A quiet, chapter-based developer story for AI Disrupt Summit, Perth. The story
follows an imaginary order-support assistant from demo to dependable product,
alongside the GitHub Copilot workflows that help a team build it.

**Website:** https://codess-aus.github.io/AIDisrupt-AINativeCloud/

## Reading experience

There are 26 chapters: one supplied image from `assets/` as the sole hero on each
page, followed by spacious, single-column prose. The Copilot app, coding agents,
cloud agents, code review and app modernisation each receive focused treatment.
The original slide artwork is preserved, including slides with cloud examples;
the accompanying chapters translate those responsibilities into local exercises.

There are no full labs, Azure setup steps, subscriptions or API keys to provision.
Runnable Python and JavaScript snippets use standard libraries only. Optional
Copilot exercises depend on the reader's plan, policies and usage allowance.
Cloud sessions and code review may incur usage charges.

The site has light and dark modes and optional, user-started chapter narration.
Narration reads the story, not code or exercises. There is no background motion,
automatic audio, HUD, pitch dialog or time-limited playback.

## Build locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-site.txt
mkdocs serve
```

MkDocs builds the Markdown chapters in `site_src/` with the minimal theme in
`theme/`. The private presenter script in `docs/` is not part of the build.

```bash
mkdocs build --strict
python3 -m unittest discover -s tests -p test_content.py
```

The content checks execute every runnable fenced Python and JavaScript example,
check chapter/hero coverage, navigation and built local links. Python and Node.js
must be on PATH. The examples create no cloud resources and install no packages.

For browser checks, with Playwright available:

```bash
python3 -m unittest discover -s tests -p test_browser.py
```

The browser suite uses a temporary local server, checks all chapters in both
themes at phone and desktop widths, and checks narration, persistence, keyboard
focus and the no-JavaScript reading path. Screenshots are saved to the session's
temporary directory, not committed.

`.github/workflows/pages.yml` publishes the strict MkDocs build. The separate
chapter checks workflow validates content and examples on pushes and pull requests.

## Artwork

The WebP exports in `site_src/img/` come from the supplied images in `assets/`.
To regenerate them after changing an original image, install Pillow in your
development environment and run `python3 tools/build_art.py`.
The Mona Sans font licence remains in `site_src/fonts/OFL.txt`.
