# Building the AI Native Cloud

A chapter-based developer story for AI Disrupt Summit, Perth. The story
follows an imaginary order-support assistant from demo to dependable product,
alongside the GitHub Copilot workflows that help a team build it.

**Website:** https://codess-aus.github.io/AIDisrupt-AINativeCloud/

## Reading experience

There are 26 chapters: one supplied image from `assets/` as the sole hero on each
page, followed by spacious, single-column prose. The Copilot app, coding agents,
cloud agents, code review and app modernisation each receive focused treatment.
The original slide artwork is preserved, including slides with cloud examples;
the accompanying chapters translate those responsibilities into local exercises.

Runnable Python and JavaScript snippets use standard libraries only. Optional
Copilot exercises depend on the reader's plan, policies and usage allowance.
Cloud sessions and code review may incur usage charges.

The site has light and dark modes, an eight-second skippable opening, a gentle
hero glow, a twinkling starfield and homepage thumbnail links to every chapter.
Voice and atmosphere settings stay tucked away until needed. Motion can be paused
and follows the device's reduced-motion preference. Four-point stars (golden in
light mode, pale in dark mode) slowly fade in and out, shift gently with scroll
depth, use fewer particles on phones and stop in hidden tabs or while a dialog is open.
Its low-opacity ceiling keeps reading text at least 7:1 against the background.
Sound is opt-in, a brief transition motif
rather than a continuous soundtrack.

Play pitch presents all 26 supplied images with their original uncropped artwork.
Its dedicated spoken-only script in `tools/pitch_script.yml` follows the topic of
each slide, rather than narrating website exercises, setup or navigation.
Navigation works with Previous/Next or arrow keys; Space toggles playback when
not on another control, and Escape closes the presentation. Timings follow the
actual story length, and narrated chapters never advance before speech finishes.
Pausing narration resumes from the unfinished sentence. Hidden tabs pause playback
and stop sound; returning never starts audio automatically.

**Recorded talk** in pitch mode narrates with the real recording
(https://youtu.be/ewWp0LEwNBw) through the official, visible YouTube player
(youtube-nocookie), loaded only when chosen. Play/Pause drives the video and the
device voice is switched off. Slides follow the video once every chapter has a
start time in `tools/recording_timings.yml`; until then, use Next. To capture times,
open the site with `?timings`, turn on Recorded talk, press Next as each slide
begins, then paste the generated list into that file. The Resources page embeds
the same recording with the official guides behind each chapter.

Both chapter listening and pitch narration share a remembered voice choice.
The initial preference favours known female English voices, Australian first
when available. Web Speech provides no standard gender metadata, so this is a
voice-name heuristic, not a guarantee. Readers can choose another installed voice;
missing voices are reported rather than silently presented as the saved choice.
Narration is opt-in and reads only the visible story, never code or exercises.

## Build locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-site.txt
mkdocs serve
```

MkDocs builds the Markdown chapters in `site_src/` with the minimal theme in
`theme/`. `tools/story_hooks.py` combines each chapter's artwork with its deck
script and keeps chapter listening separate from pitch narration. The private presenter
script in `docs/` is not part of the build.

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
