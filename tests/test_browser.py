"""Exercise the actual build at the GitHub Pages base path in Chromium."""
import tempfile
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "AIDisrupt-AINativeCloud"

# Audit actual reading text, not decorative image pixels or hidden controls.
AUDIT = """() => {
  const rgb = value => value.match(/[\\d.]+/g).map(Number);
  const luminance = colour => {
    const c = colour.slice(0, 3).map(v => {
      v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    });
    return .2126*c[0] + .7152*c[1] + .0722*c[2];
  };
  const issues = [];
  for (const element of document.querySelectorAll('body *')) {
    if (!Array.from(element.childNodes).some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const style = getComputedStyle(element), rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height || style.visibility === 'hidden') continue;
    if (parseFloat(style.fontSize) < 18) issues.push('small text: ' + element.tagName);
    let parent = element, background;
    while (parent) {
      const colour = rgb(getComputedStyle(parent).backgroundColor);
      if (colour.length === 3 || colour[3] === 1) { background = colour; break; }
      parent = parent.parentElement;
    }
    if (!background) continue;
    const a = luminance(rgb(style.color)), b = luminance(background);
    const contrast = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    if (contrast < 7) issues.push('contrast ' + contrast.toFixed(2) + ': ' + element.tagName);
  }
  if (document.scrollingElement.scrollWidth > innerWidth) issues.push('horizontal overflow');
  const image = document.querySelector('.hero img');
  const rect = image.getBoundingClientRect();
  if (Math.abs(rect.width / rect.height - image.naturalWidth / image.naturalHeight) > .01)
    issues.push('hero is cropped or distorted');
  if (rect.top < document.querySelector('.site-header').getBoundingClientRect().bottom)
    issues.push('hero overlaps header');
  return issues;
}"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


class BrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.work = tempfile.TemporaryDirectory()
        (Path(cls.work.name) / BASE).symlink_to(ROOT / "site", target_is_directory=True)
        cls.server = ThreadingHTTPServer(
            ("127.0.0.1", 0), partial(QuietHandler, directory=cls.work.name))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.url = f"http://127.0.0.1:{cls.server.server_port}/{BASE}/"
        cls.p = sync_playwright().start()
        cls.browser = cls.p.chromium.launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.p.stop()
        cls.server.shutdown()
        cls.thread.join()
        cls.server.server_close()
        cls.work.cleanup()

    def test_every_chapter_reflows_in_both_themes(self):
        names = [p.stem for p in (ROOT / "site_src").glob("*.md")]
        for theme in ("light", "dark"):
            for width in (320, 390, 1440):
                context = self.browser.new_context(viewport={"width": width, "height": 900},
                                                   color_scheme=theme)
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                for name in names:
                    with self.subTest(theme=theme, width=width, chapter=name):
                        page.goto(self.url + ("" if name == "index" else name + "/"))
                        page.wait_for_function("document.querySelector('.hero img').complete")
                        page.evaluate("document.fonts.ready")
                        self.assertEqual(page.locator("main img").count(), 1)
                        self.assertEqual(page.locator("canvas, dialog").count(), 0)
                        self.assertEqual(page.evaluate(AUDIT), [])
                        self.assertEqual(page.locator("#listen").get_attribute("aria-pressed"), "false")
                if width in (390, 1440):
                    page.goto(self.url + "copilot-app/")
                    page.screenshot(path=f"/tmp/quiet-story-{theme}-{width}.png", full_page=True)
                self.assertEqual(errors, [])
                context.close()

    def test_theme_navigation_and_no_javascript(self):
        page = self.browser.new_page(color_scheme="light")
        page.goto(self.url)
        page.locator("#theme-toggle").click()
        page.reload()
        self.assertEqual(page.locator("html").get_attribute("data-theme"), "dark")
        page.locator('a[rel="next"]').click()
        self.assertIn("/native/", page.url)
        page.keyboard.press("Tab")
        self.assertEqual(page.locator(":focus").inner_text(), "Skip to the story")
        page.close()
        context = self.browser.new_context(java_script_enabled=False)
        page = context.new_page()
        page.goto(self.url + "modernisation/")
        self.assertTrue(page.locator("h1").is_visible())
        self.assertTrue(page.locator("pre").first.is_visible())
        self.assertTrue(page.locator("#listen").is_hidden())
        context.close()

    def test_large_text_and_keyboard_code_access(self):
        page = self.browser.new_page(viewport={"width": 320, "height": 720})
        page.goto(self.url + "cloud-agent/")
        page.evaluate("document.documentElement.style.fontSize = '225%'")
        self.assertEqual(page.evaluate(AUDIT), [])
        page.goto(self.url + "gateway/")
        code = page.locator("pre").first
        code.focus()
        self.assertEqual(page.locator(":focus").get_attribute("tabindex"), "0")
        self.assertIn("scroll horizontally", code.get_attribute("aria-label"))
        page.close()

    def test_narration_is_opt_in_spoken_story_only(self):
        page = self.browser.new_page()
        page.add_init_script("""
            window.utterances = [];
            window.SpeechSynthesisUtterance = class {
                constructor(text) { this.text = text; }
            };
            Object.defineProperty(window, 'speechSynthesis', { value: {
                getVoices: () => [{lang: 'en-AU'}],
                cancel() {},
                speak(u) { window.currentUtterance = u; window.utterances.push(u.text); }
            }});
        """)
        page.goto(self.url + "modernisation/")
        self.assertEqual(page.evaluate("window.utterances"), [])
        page.locator("#listen").click()
        page.evaluate("""() => {
            for (let i=0; i<200 && document.querySelector('#stop').hidden === false; i++)
                window.currentUtterance.onend();
        }""")
        spoken = " ".join(page.evaluate("window.utterances"))
        self.assertIn("Modernisation", spoken)
        self.assertIn("GitHub Copilot", spoken)
        self.assertNotIn("legacy_total", spoken)
        self.assertNotIn("Try the idea", spoken)
        self.assertNotIn("(Pause", spoken)
        self.assertEqual(page.locator("#listen").get_attribute("aria-pressed"), "false")
        page.close()


if __name__ == "__main__":
    unittest.main()
