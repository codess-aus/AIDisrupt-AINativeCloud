# Building the AI Native Cloud

A cinematic, scroll-driven workshop site and extended playable keynote for
**Building the AI Native Cloud** (AI Disrupt Summit, Perth). It shows how to
take an AI demo to a production app people can trust, through five layers of
engineering: identity, safety, resilience, evaluation and observability.

**Live site:** https://codess-aus.github.io/AIDisrupt-AINativeCloud/

## What is in the site

- **Cold open**: seven lines of demo code return `200 OK`, glitch into a
  quiet failure, then rebuild as five layers that become a contribution-grid
  skyline. You can skip it, and it is skipped automatically for reduced motion.
- **14 acts**, each with the deck artwork from `assets/`, workshop content and
  exercises in plain view.
- **Living world canvas**: request packets that snap into five lanes as trust
  grows. A HUD shows an illustrative trust meter with a 0.80 gate.
- **Retry storm simulator**: lets you change the number of clients and toggle
  jitter, with a text summary of the result.
- **Pitch mode**: 21 slides with expanded, conversational narration following an
  imaginary order-support assistant from demo to dependable product. Playback
  estimates allow 125 words per minute plus transitions, rather than compressing
  the script into the original 20-minute slot. Slides wait for narration to finish.
  Includes optional browser narration and keyboard control (arrows, Page Up/Down,
  Space, Esc). Displayed and spoken scripts contain no speaker directions.
- **Accessibility**: light and dark modes (your choice is remembered), sound
  that is off until you opt in, a pause-motion control, and text at 18px or
  larger with 7:1 contrast.

## Repository layout

| Path | Purpose |
| --- | --- |
| `site_src/` | Hand-authored HTML, CSS, JS, fonts and processed art (MkDocs `docs_dir`) |
| `tools/build_art.py` | Crops the deck art in `assets/` into WebP heroes and mobile variants |
| `labs/` | Five runnable Python labs (MCP server, scoped tools, retries, eval gate, tracing) |
| `tests/run_labs.sh` | Runs every lab, including the eval gate's expected failure case |
| `tests/check_site.py` | Browser QA: reflow, 18px minimum text, 7:1 contrast, theme, pitch keys |
| `.github/workflows/pages.yml` | Builds with MkDocs and deploys to GitHub Pages |
| `.github/workflows/labs.yml` | Runs the labs and eval gate on pushes and pull requests |

## Build and preview locally

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-site.txt
mkdocs serve            # http://127.0.0.1:8000/AIDisrupt-AINativeCloud/
```

To regenerate the art after changing `assets/`, run:

```bash
pip install pillow
python3 tools/build_art.py
```

## Run the labs

The labs run offline. They need no Azure subscription.

```bash
pip install -r labs/requirements.txt
bash tests/run_labs.sh python3
```

## Browser QA

```bash
pip install playwright && python3 -m playwright install chromium
mkdocs build --strict
mkdir -p /tmp/srv && cp -r site /tmp/srv/AIDisrupt-AINativeCloud
(cd /tmp/srv && python3 -m http.server 8765 &)
python3 tests/check_site.py http://localhost:8765/AIDisrupt-AINativeCloud/ shots/
```

## Speaker notes

`docs/speakerscript.md` is the presenter's private script and is **not
published**. MkDocs builds from `site_src/`, never from `docs/`. All the
on-page copy and pitch scripts are paraphrased.
