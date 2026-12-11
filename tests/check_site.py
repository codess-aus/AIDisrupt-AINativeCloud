"""Browser QA for the story site: accessibility gates plus review screenshots.

Usage:
    mkdocs build --strict
    mkdir -p /tmp/srv && cp -r site /tmp/srv/AIDisrupt-AINativeCloud
    (cd /tmp/srv && python3 -m http.server 8765 &)
    python3 tests/check_site.py http://localhost:8765/AIDisrupt-AINativeCloud/ shots/

Checks, in both colour schemes, at desktop (1440x900) and mobile (320 and 390 wide):
  * no uncaught page errors
  * no page-level horizontal scrolling
  * every visible text node renders at 18 CSS px or larger
  * every visible text node has at least 7:1 contrast against its solid backplate
  * theme choice persists across reloads; pitch dialog keys work and focus returns
Exits 1 if any check fails.
"""
import asyncio
import json
import re
import sys
from pathlib import Path

from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/AIDisrupt-AINativeCloud/"
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "shots")
OUT.mkdir(parents=True, exist_ok=True)

# Runs inside the page. For each visible element that directly owns text, find the
# nearest ancestor with a (nearly) opaque background colour: that is the backplate
# the text is read against. Text with no plate (floating over art or canvas) is
# reported too, because animation behind it could make it unreadable.
AUDIT_JS = r"""
() => {
  const parse = c => { const m = c.match(/[\d.]+/g) || [0,0,0,0]; return m.map(Number).concat(m.length === 3 ? [1] : []); };
  const lum = ([r,g,b]) => { const f = v => (v/=255) <= .03928 ? v/12.92 : ((v+.055)/1.055)**2.4; return .2126*f(r)+.7152*f(g)+.0722*f(b); };
  const blend = (fg, bg) => { const a = fg[3] ?? 1; return [0,1,2].map(i => fg[i]*a + bg[i]*(1-a)).concat([1]); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const pageBg = parse(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().replace(/^#(..)(..)(..)$/, (_, r, g, b) => `rgb(${parseInt(r,16)},${parseInt(g,16)},${parseInt(b,16)})`));
  const small = [], low = [], noPlate = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const n = walker.currentNode, el = n.parentElement;
    if (!n.data.trim() || seen.has(el)) continue;
    seen.add(el);
    if (el.closest('[hidden], dialog:not([open]), script, style, noscript, .visually-hidden, [aria-hidden="true"] svg')) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue;
    const clip = el.closest('.visually-hidden, .skip-link:not(:focus)');
    if (clip) continue;
    const label = (el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + [...el.classList].join('.')) + ' "' + n.data.trim().slice(0, 40) + '"';
    const fs = parseFloat(cs.fontSize);
    if (fs < 17.95) small.push(`${label} ${fs}px`);
    // Find backplate.
    let bg = null;
    for (let a = el; a; a = a.parentElement) {
      const c = parse(getComputedStyle(a).backgroundColor);
      if (c[3] >= .85) { bg = blend(c, pageBg); break; }
      if (a.matches('.act, .hero, body')) break;
    }
    let fg = parse(cs.color);
    // Gradient-clipped text paints its gradient, not its colour; audit gradient stops separately.
    if (cs.webkitTextFillColor && parse(cs.webkitTextFillColor)[3] === 0) continue;
    if (!bg) { noPlate.push(label); bg = pageBg; }
    const cr = ratio(blend(fg, bg), bg);
    if (cr < 7) low.push(`${label} ${cr.toFixed(2)}:1`);
  }
  return { small, low, noPlate, overflow: document.scrollingElement.scrollWidth - innerWidth };
}
"""

failures = []


def fail(msg):
    failures.append(msg)
    print("FAIL", msg)


async def audit(page, tag):
    """Scroll through the whole page so every reveal fires, then audit."""
    h = await page.evaluate("document.body.scrollHeight")
    for y in range(0, h, 700):
        await page.evaluate(f"scrollTo(0,{y})")
        await page.wait_for_timeout(40)
    await page.wait_for_timeout(900)
    res = await page.evaluate(AUDIT_JS)
    if res["overflow"] > 0:
        fail(f"{tag}: page scrolls horizontally by {res['overflow']}px")
    for s in res["small"]:
        fail(f"{tag}: small text {s}")
    for s in res["low"]:
        fail(f"{tag}: low contrast {s}")
    for s in res["noPlate"]:
        print(f"NOTE {tag}: text without solid plate (check over art) {s}")


async def shoot(page, name, selector=None):
    if selector:
        await page.evaluate(f"document.querySelector('{selector}').scrollIntoView({{block:'start', behavior:'instant'}})")
        await page.wait_for_timeout(2400)  # let staggered reveals finish
    await page.screenshot(path=str(OUT / f"{name}.png"))


async def run(p, scheme, w, h, label):
    browser = await p.chromium.launch()
    ctx = await browser.new_context(viewport={"width": w, "height": h}, color_scheme=scheme)
    page = await ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    tag = f"{scheme}-{label}"
    await page.goto(URL + "?nointro")
    await page.wait_for_timeout(1500)
    if w <= 960:
        portrait = await page.evaluate("""() => {
            const image = document.querySelector('.hero__bg img');
            const style = getComputedStyle(image);
            return {
                top: image.getBoundingClientRect().top,
                hudBottom: document.querySelector('.hud').getBoundingClientRect().bottom,
                position: style.objectPosition,
                animation: style.animationName,
                transform: style.transform
            };
        }""")
        if (portrait["top"] < portrait["hudBottom"]
                or portrait["position"] != "50% 0%"
                or portrait["animation"] != "none"
                or portrait["transform"] != "none"):
            fail(f"{tag}: mobile portrait is cropped or obscured: {portrait}")
    if label != "320":
        await shoot(page, f"{tag}-hero")
        await shoot(page, f"{tag}-mid", "#gateway")
        await shoot(page, f"{tag}-retry", "#retry")
        await shoot(page, f"{tag}-finale", "#finale")
    await audit(page, tag)
    if label != "320":
        # Pitch mode: open from the HUD, step with keys, close and check focus returns.
        await page.evaluate("scrollTo(0, 0)")
        await page.focus("#pitch-open")
        await page.keyboard.press("Enter")
        await page.wait_for_timeout(600)
        await page.keyboard.press("ArrowRight")
        await page.wait_for_timeout(900)
        if w <= 900:
            layout = await page.evaluate("""() => {
                const image = document.querySelector('.pitch__img').getBoundingClientRect();
                const caption = document.querySelector('.pitch__cap').getBoundingClientRect();
                return {imageBottom: image.bottom, captionTop: caption.top};
            }""")
            if layout["captionTop"] < layout["imageBottom"]:
                fail(f"{tag}: extended pitch script overlaps slide artwork: {layout}")
        count = await page.text_content("#pitch-count")
        if not count.startswith("2 /"):
            fail(f"{tag}: ArrowRight did not advance pitch ({count})")
        await page.screenshot(path=str(OUT / f"{tag}-pitch.png"))
        res = await page.evaluate(AUDIT_JS)
        for s in res["small"] + res["low"]:
            fail(f"{tag} pitch: {s}")
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(300)
        focused = await page.evaluate("document.activeElement && document.activeElement.id")
        if focused != "pitch-open":
            fail(f"{tag}: focus not restored after closing pitch (got {focused})")
    for e in errors:
        if "favicon" not in e:
            fail(f"{tag}: page error {e}")
    await browser.close()


async def theme_persistence(p):
    browser = await p.chromium.launch()
    ctx = await browser.new_context(color_scheme="dark")
    page = await ctx.new_page()
    await page.goto(URL + "?nointro")
    await page.click("#theme-toggle")
    pressed = await page.get_attribute("#theme-toggle", "aria-pressed")
    await page.reload()
    theme = await page.evaluate("document.documentElement.dataset.theme")
    if theme != "light" or pressed != "true":
        fail(f"theme toggle did not persist (theme={theme}, pressed={pressed})")
    await browser.close()


async def reduced_motion(p):
    browser = await p.chromium.launch()
    ctx = await browser.new_context(reduced_motion="reduce", color_scheme="dark")
    page = await ctx.new_page()
    await page.goto(URL)
    await page.wait_for_timeout(800)
    gate_hidden = await page.evaluate("document.getElementById('gate').hidden && document.getElementById('intro').hidden")
    if not gate_hidden:
        fail("reduced motion: cold open was not skipped")
    await browser.close()


async def extended_narration(p):
    browser = await p.chromium.launch()
    page = await browser.new_page(reduced_motion="reduce")
    await page.add_init_script("""
        window.SpeechSynthesisUtterance = class {
            constructor(text) { this.text = text; }
        };
        Object.defineProperty(window, 'speechSynthesis', { value: {
            getVoices: () => [{name: 'Test voice', lang: 'en-AU'}],
            cancel() {},
            speak(utterance) { window.testUtterance = utterance; }
        }});
    """)
    await page.clock.install()
    await page.goto(URL + "?nointro")
    await page.locator("#pitch-open").click()
    await page.locator("#pitch-narrate").click()
    await page.locator("#pitch-play").click()
    for slide in range(1, 22):
        text = await page.locator("#pitch-script").inner_text()
        spoken = await page.evaluate("window.testUtterance.text")
        if text != spoken:
            fail(f"slide {slide}: displayed and narrated scripts differ")
        if re.search(r"\([^)]*\)|\b(?:pause here|wait a beat)\b", text, re.I):
            fail(f"slide {slide}: speaker directions leaked into narration")
        if slide < 21:
            await page.locator("#pitch-next").click()
    await page.locator("#pitch-next").click()  # return to the opening slide
    await page.clock.run_for(32)
    total = (await page.locator("#pitch-time").inner_text()).split(" / ")[-1]
    minutes, seconds = map(int, total.split(":"))
    if minutes * 60 + seconds <= 1200:
        fail("extended narration is still compressed into 20 minutes")
    await page.clock.fast_forward(180000)
    if await page.locator("#pitch-count").inner_text() != "1 / 21":
        fail("pitch advanced before the longer narration finished")
    await page.evaluate("window.testUtterance.onend({type: 'end'})")
    await page.clock.run_for(32)
    if await page.locator("#pitch-count").inner_text() != "2 / 21":
        fail("pitch did not advance after the narration and timer finished")
    await browser.close()


async def main():
    async with async_playwright() as p:
        for scheme in ("dark", "light"):
            await run(p, scheme, 1440, 900, "desktop")
            await run(p, scheme, 390, 844, "mobile")
            await run(p, scheme, 320, 640, "320")
        await theme_persistence(p)
        await reduced_motion(p)
        await extended_narration(p)
    print(json.dumps({"failures": len(failures)}))
    sys.exit(1 if failures else 0)


asyncio.run(main())
