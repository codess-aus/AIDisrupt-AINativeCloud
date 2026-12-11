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

SPEECH = """
    window.utterances = [];
    window.voiceList = [
        {name:'Daniel', lang:'en-AU', voiceURI:'daniel'},
        {name:'Samantha', lang:'en-US', voiceURI:'samantha'},
        {name:'Karen', lang:'en-AU', voiceURI:'karen'},
        {name:'Zira', lang:'en-US', voiceURI:'zira'}
    ];
    window.SpeechSynthesisUtterance = class {
        constructor(text) { this.text = text; }
    };
    const speech = new EventTarget();
    Object.assign(speech, {
        getVoices: () => window.voiceList,
        cancel() {},
        speak(u) { window.currentUtterance = u; window.utterances.push(u.text); }
    });
    Object.defineProperty(window, 'speechSynthesis', {value:speech});
"""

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
  if (!image) return issues;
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

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            # Navigation legitimately cancels in-flight lazy thumbnail requests.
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
        names = [p.stem for p in (ROOT / "site_src").glob("*.md") if p.stem != "resources"]
        for theme in ("light", "dark"):
            for width in (320, 390, 1440):
                context = self.browser.new_context(viewport={"width": width, "height": 900},
                                                   color_scheme=theme, reduced_motion="reduce")
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                for name in names:
                    with self.subTest(theme=theme, width=width, chapter=name):
                        page.goto(self.url + ("" if name == "index" else name + "/"))
                        page.wait_for_function("document.querySelector('.hero img').complete")
                        page.evaluate("document.fonts.ready")
                        self.assertEqual(page.locator(".hero img").count(), 1)
                        self.assertTrue(page.locator("#stardust").is_hidden())
                        self.assertEqual(page.locator("dialog[open]").count(), 0)
                        self.assertEqual(page.evaluate(AUDIT), [])
                        self.assertEqual(page.locator("#listen").get_attribute("aria-pressed"), "false")
                if width in (390, 1440):
                    page.goto(self.url + "copilot-app/")
                    page.screenshot(path=f"/tmp/quiet-story-{theme}-{width}.png", full_page=True)
                self.assertEqual(errors, [])
                context.close()

    def test_theme_navigation_and_no_javascript(self):
        page = self.browser.new_page(color_scheme="light", reduced_motion="reduce")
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
        self.assertFalse(page.locator("dialog[open]").count())
        page.goto(self.url)
        self.assertEqual(page.locator(".chapter-tiles a").count(), 26)
        page.locator('.chapter-tiles a[href="copilot-app/"]').click()
        self.assertIn("copilot-app", page.url)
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
        page.add_init_script(SPEECH)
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

    def test_voice_preference_selection_and_late_voices(self):
        page = self.browser.new_page()
        page.add_init_script(SPEECH)
        page.goto(self.url + "agents/")
        page.locator("summary").click()
        self.assertEqual(page.locator("#narrator").input_value(), "karen")
        page.locator("#narrator").select_option("samantha")
        page.locator("#listen").click()
        self.assertEqual(page.evaluate("currentUtterance.voice.voiceURI"), "samantha")
        page.goto(self.url + "review/")
        self.assertEqual(page.locator("#narrator").input_value(), "samantha")
        page.evaluate("""() => {
            voiceList = [];
            speechSynthesis.dispatchEvent(new Event('voiceschanged'));
        }""")
        self.assertTrue(page.locator("#listen").is_disabled())
        page.evaluate("""() => {
            voiceList = [{name:'Karen',lang:'en-AU',voiceURI:'karen'}];
            speechSynthesis.dispatchEvent(new Event('voiceschanged'));
        }""")
        self.assertEqual(page.locator("#narrator").input_value(), "karen")
        self.assertIn("unavailable", page.locator("#voice-note").text_content())
        self.assertEqual(page.evaluate("utterances.length"), 0)
        page.close()

    def test_intro_skip_timing_motion_and_gallery(self):
        page = self.browser.new_page(viewport={"width": 390, "height": 844})
        page.add_init_script(SPEECH)
        page.goto(self.url)
        self.assertTrue(page.locator("#intro").is_visible())
        self.assertEqual(page.evaluate("utterances.length"), 0)
        page.locator("#intro-skip").click()
        self.assertTrue(page.locator("#intro").is_hidden())
        page.reload()
        self.assertTrue(page.locator("#intro").is_hidden())
        page.locator("summary").click()
        page.locator("#intro-replay").click()
        page.clock.install()
        page.locator("#intro-silent").click()
        page.clock.run_for(5200)
        self.assertIn("somewhere solid", page.locator("#intro-title").text_content())
        self.assertTrue(page.locator("#intro").evaluate("el => el.classList.contains('is-layered')"))
        page.clock.run_for(3000)
        self.assertTrue(page.locator("#intro").is_hidden())
        self.assertEqual(page.locator(":focus").get_attribute("id"), "intro-replay")
        page.locator("#motion-toggle").click()
        self.assertTrue(page.locator("html").evaluate("el => el.classList.contains('motion-off')"))
        page.reload()
        self.assertTrue(page.locator("html").evaluate("el => el.classList.contains('motion-off')"))
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_function("document.querySelector('#motion-toggle').disabled")
        self.assertTrue(page.locator("#motion-toggle").is_disabled())
        page.locator('.chapter-tiles a[href="modernisation/"]').click()
        self.assertIn("modernisation", page.url)
        page.close()

    def test_pitch_voice_waits_for_speech_and_keyboard_navigation(self):
        page = self.browser.new_page()
        page.add_init_script(SPEECH)
        page.goto(self.url + "agents/")
        page.clock.install()
        page.locator("#pitch-open").click()
        self.assertTrue(page.locator("#pitch").is_visible())
        self.assertEqual(page.locator("#pitch-play").text_content(), "Pause")
        self.assertEqual(page.evaluate("utterances.length"), 0)
        page.locator("#pitch-narrate").click()
        self.assertEqual(page.evaluate("currentUtterance.voice.voiceURI"), "karen")
        original = page.locator("#pitch-count").text_content()
        page.clock.run_for(300000)
        self.assertEqual(page.locator("#pitch-count").text_content(), original)
        first = page.evaluate("currentUtterance.text")
        page.evaluate("currentUtterance.onend()")
        second = page.evaluate("currentUtterance.text")
        self.assertNotEqual(first, second)
        page.locator("#pitch-play").click()
        page.locator("#pitch-play").click()
        self.assertEqual(page.evaluate("currentUtterance.text"), second)
        page.evaluate("""() => {
            for (let i=0; i<200; i++) currentUtterance.onend();
        }""")
        page.clock.run_for(40)
        self.assertNotEqual(page.locator("#pitch-count").text_content(), original)
        page.locator("#pitch-play").click()
        page.locator("#pitch-title").focus()
        page.keyboard.press("ArrowRight")
        self.assertIn("6 / 26", page.locator("#pitch-count").text_content())
        page.keyboard.press("ArrowLeft")
        self.assertIn("5 / 26", page.locator("#pitch-count").text_content())
        page.locator("#pitch-voice").select_option("samantha")
        self.assertEqual(page.locator("#narrator").input_value(), "samantha")
        for number in range(6, 27):
            page.locator("#pitch-next").click()
            self.assertIn(f"{number} / 26", page.locator("#pitch-count").text_content())
            self.assertGreater(len(page.locator("#pitch-script").text_content()), 100)
        self.assertTrue(page.locator("#pitch-next").is_disabled())
        page.keyboard.press("Escape")
        self.assertEqual(page.locator(":focus").get_attribute("id"), "pitch-open")
        page.close()

    def test_pitch_speaks_deck_script_not_website_activities(self):
        page = self.browser.new_page(reduced_motion="reduce")
        page.add_init_script(SPEECH)
        page.goto(self.url + "modernisation/")
        page.locator("#pitch-open").click()
        page.locator("#pitch-narrate").click()
        self.assertIn("measured decision", page.locator("#pitch-title").text_content())
        page.evaluate("""() => {
            for (let i=0; i<200; i++) currentUtterance.onend();
        }""")
        spoken = " ".join(page.evaluate("utterances"))
        self.assertIn("Version prompts alongside code", spoken)
        self.assertNotIn("GitHub Copilot", spoken)
        self.assertNotRegex(spoken, r"(?i)\b(?:labs?|exercises?|website|chapter)\b")
        expected = " ".join([page.locator("#pitch-title").text_content(),
                             *page.locator("#pitch-script p").all_text_contents()])
        self.assertEqual(" ".join(spoken.split()), " ".join(expected.split()))
        page.close()

    def test_stardust_moves_with_scroll_and_respects_pause_and_contrast(self):
        for theme in ("light", "dark"):
            for width in (390, 1440):
                page = self.browser.new_page(viewport={"width": width, "height": 900}, color_scheme=theme)
                page.goto(self.url + "agents/")
                page.clock.install()
                page.clock.run_for(100)
                dust = page.locator("#stardust")
                self.assertTrue(dust.is_visible())
                self.assertEqual(dust.get_attribute("aria-hidden"), "true")
                self.assertEqual(dust.evaluate("el => getComputedStyle(el).pointerEvents"), "none")
                before = dust.evaluate("el => el.toDataURL()")
                page.clock.run_for(1000)
                self.assertNotEqual(before, dust.evaluate("el => el.toDataURL()"))
                before = dust.evaluate("el => el.toDataURL()")
                page.evaluate("window.scrollTo(0, 500)")
                page.clock.run_for(1000)
                self.assertNotEqual(before, dust.evaluate("el => el.toDataURL()"))
                # Composite actual canvas pixels over paper, then measure both text colours.
                contrast = dust.evaluate("""canvas => {
                  const rgb = text => text.match(/[\\d.]+/g).map(Number);
                  const opacity = Number(getComputedStyle(canvas).opacity);
                  const paper = rgb(getComputedStyle(document.body).backgroundColor);
                  const ink = rgb(getComputedStyle(document.body).color);
                  const accent = rgb(getComputedStyle(document.querySelector('a')).color);
                  const light = values => values.map(v => v/255).map(v =>
                    v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4)
                    .reduce((sum,v,i) => sum + v*[.2126,.7152,.0722][i], 0);
                  const ratio = (a,b) => (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
                  const pixels = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
                  let minimum = 100;
                  for(let i=0;i<pixels.length;i+=4) {
                    if(!pixels[i+3]) continue;
                    const alpha = pixels[i+3]/255 * opacity;
                    const background = light(paper.map((value,j) => value*(1-alpha)+pixels[i+j]*alpha));
                    minimum = Math.min(minimum, ratio(light(ink),background), ratio(light(accent),background));
                  }
                  return minimum;
                }""")
                self.assertGreaterEqual(contrast, 7)
                page.evaluate("window.scrollTo(0, 0)")
                page.locator("summary").click()
                page.locator("#motion-toggle").click()
                self.assertTrue(dust.is_hidden())
                frozen = dust.evaluate("el => el.toDataURL()")
                page.clock.run_for(1000)
                self.assertEqual(frozen, dust.evaluate("el => el.toDataURL()"))
                page.locator("#motion-toggle").click()
                self.assertTrue(dust.is_visible())
                page.locator("#pitch-open").click()
                self.assertTrue(dust.is_hidden())
                page.locator("#pitch-close").click()
                self.assertTrue(dust.is_visible())
                page.evaluate("""() => {
                    Object.defineProperty(document, 'hidden', {configurable:true, value:true});
                    document.dispatchEvent(new Event('visibilitychange'));
                }""")
                self.assertTrue(dust.is_hidden())
                page.evaluate("""() => {
                    Object.defineProperty(document, 'hidden', {configurable:true, value:false});
                    document.dispatchEvent(new Event('visibilitychange'));
                }""")
                self.assertTrue(dust.is_visible())
                page.clock.run_for(100)
                page.locator(".hero").scroll_into_view_if_needed()
                page.screenshot(path=f"/tmp/stardust-{theme}-{width}.png")
                page.emulate_media(reduced_motion="reduce")
                page.wait_for_function("document.querySelector('#stardust').hidden")
                page.close()

    def test_pitch_reflows_at_large_text_and_both_themes(self):
        for theme in ("light", "dark"):
            for width in (320, 390, 1440):
                page = self.browser.new_page(viewport={"width": width, "height": 900},
                                            color_scheme=theme, reduced_motion="reduce")
                page.add_init_script(SPEECH)
                page.goto(self.url)
                page.locator("#pitch-open").click()
                page.locator("#pitch-play").click()
                page.wait_for_function("document.querySelector('#pitch-image').naturalWidth > 0")
                self.assertEqual(page.evaluate(AUDIT), [])
                page.screenshot(path=f"/tmp/gentle-pitch-{theme}-{width}.png")
                for selector in ("#pitch-close", "#pitch-next", "#pitch-voice", "#pitch-link"):
                    page.locator(selector).focus()
                    self.assertEqual(page.locator(":focus").get_attribute("id"), selector[1:])
                stage = page.locator(".pitch-stage").bounding_box()
                art = page.locator(".pitch-art").bounding_box()
                copy = page.locator(".pitch-copy").bounding_box()
                if width < 900:
                    self.assertGreaterEqual(copy["y"], art["y"] + art["height"])
                self.assertGreater(stage["height"], 100)
                page.evaluate("document.documentElement.style.fontSize = '225%'")
                self.assertEqual(page.evaluate(AUDIT), [])
                page.locator("#pitch-close").click()
                page.close()

    def test_intro_reflows_without_sound_or_narration(self):
        for theme in ("light", "dark"):
            for width in (320, 1440):
                page = self.browser.new_page(viewport={"width": width, "height": 900},
                                            color_scheme=theme)
                page.add_init_script(SPEECH)
                page.goto(self.url)
                self.assertEqual(page.evaluate(AUDIT), [])
                page.clock.install()
                page.locator("#intro-silent").click()
                page.clock.run_for(7000)
                page.locator(".trace-lanes").evaluate(
                    "el => el.getAnimations().forEach(animation => animation.finish())")
                self.assertEqual(page.evaluate("utterances.length"), 0)
                self.assertEqual(page.locator("#sound-toggle").get_attribute("aria-pressed"), "false")
                page.screenshot(path=f"/tmp/gentle-intro-{theme}-{width}.png")
                page.evaluate("document.documentElement.style.fontSize = '225%'")
                self.assertEqual(page.evaluate(AUDIT), [])
                self.assertTrue(page.locator("#intro").evaluate("el => el.scrollWidth <= el.clientWidth"))
                page.locator("#intro-skip").click()
                page.evaluate("document.documentElement.style.fontSize = ''")
                page.locator(".hero").scroll_into_view_if_needed()
                page.screenshot(path=f"/tmp/gentle-hero-{theme}-{width}.png")
                page.locator(".chapter-gallery").evaluate("el => el.scrollIntoView({block:'start'})")
                page.locator(".chapter-tiles img").evaluate_all("""images => Promise.all(
                    images.map(image => { image.loading = 'eager'; return image.decode(); })
                )""")
                page.screenshot(path=f"/tmp/gentle-gallery-{theme}-{width}.png")
                page.close()

    def test_pitch_silent_playback_end_and_hidden_tab_pause(self):
        page = self.browser.new_page()
        page.add_init_script(SPEECH)
        page.goto(self.url + "monday/")
        page.clock.install()
        page.locator("#pitch-open").click()
        duration = page.evaluate("JSON.parse(document.querySelector('#chapter-data').textContent)[24].duration")
        page.clock.run_for((duration + 1) * 1000)
        self.assertIn("26 / 26", page.locator("#pitch-count").text_content())
        duration = page.evaluate("JSON.parse(document.querySelector('#chapter-data').textContent)[25].duration")
        page.clock.run_for((duration + 1) * 1000)
        self.assertEqual(page.locator("#pitch-play").text_content(), "Play")
        page.locator("#pitch-play").click()
        self.assertIn("1 / 26", page.locator("#pitch-count").text_content())
        page.evaluate("""() => {
            Object.defineProperty(document, 'hidden', {configurable:true, value:true});
            document.dispatchEvent(new Event('visibilitychange'));
        }""")
        self.assertEqual(page.locator("#pitch-play").text_content(), "Play")
        self.assertEqual(page.evaluate("utterances.length"), 0)
        page.close()

    def test_recorded_talk_drives_pitch_without_device_voice(self):
        page = self.browser.new_page()
        page.add_init_script(SPEECH)
        # A stand-in for the YouTube IFrame API, so the test needs no network.
        page.add_init_script("""
            window.ytCalls = [];
            window.YT = {PlayerState: {PLAYING: 1, PAUSED: 2}, Player: class {
                constructor(id, options) {
                    window.ytOptions = options; window.ytPlayer = this; this.time = 0;
                    setTimeout(() => options.events.onReady());
                }
                playVideo() { ytCalls.push('play'); }
                pauseVideo() { ytCalls.push('pause'); }
                seekTo(seconds) { ytCalls.push('seek ' + seconds); this.time = seconds; }
                getCurrentTime() { return this.time; }
            }};
        """)
        page.goto(self.url + "agents/")
        page.locator("#pitch-open").click()
        page.locator("#pitch-recording").click()
        self.assertEqual(page.locator("#pitch-recording").get_attribute("aria-pressed"), "true")
        self.assertIsNone(page.locator(".pitch-recording").get_attribute("hidden"))
        self.assertTrue(page.locator("#pitch-narrate").is_disabled())
        page.wait_for_function("ytCalls.includes('play')")
        self.assertEqual(page.evaluate("ytOptions.videoId"), "ewWp0LEwNBw")
        self.assertEqual(page.evaluate("ytOptions.host"), "https://www.youtube-nocookie.com")
        self.assertEqual(page.evaluate("utterances.length"), 0)
        page.locator("#pitch-play").click()
        self.assertEqual(page.evaluate("ytCalls.at(-1)"), "pause")
        page.locator("#pitch-play").click()
        page.evaluate("ytOptions.events.onStateChange({data: 2})")
        self.assertEqual(page.locator("#pitch-play").text_content(), "Play")
        page.keyboard.press("Escape")
        self.assertEqual(page.evaluate("ytCalls.at(-1)"), "pause")
        page.close()

    def test_resources_page_reflows_with_video(self):
        for theme in ("light", "dark"):
            for width in (320, 1440):
                page = self.browser.new_page(viewport={"width": width, "height": 900}, color_scheme=theme,
                                             reduced_motion="reduce")
                page.route("**/*youtube*/**", lambda route: route.fulfill(body="<title>video</title>"))
                page.goto(self.url + "resources/")
                page.evaluate("document.fonts.ready")
                self.assertTrue(page.locator(".hero-video iframe").is_visible())
                self.assertTrue(page.locator(".listen-controls").is_hidden())
                self.assertEqual(page.evaluate(AUDIT), [])
                page.screenshot(path=f"/tmp/resources-{theme}-{width}.png", full_page=width == 320)
                page.close()

    def test_narration_errors_and_unsupported_device(self):
        page = self.browser.new_page()
        page.add_init_script(SPEECH)
        page.goto(self.url + "agents/")
        page.locator("#listen").click()
        page.evaluate("currentUtterance.onerror({error:'synthesis-failed'})")
        self.assertIn("synthesis-failed", page.locator("#listen-status").text_content())
        self.assertEqual(page.locator("#listen").get_attribute("aria-pressed"), "false")
        page.close()
        page = self.browser.new_page(reduced_motion="reduce")
        page.add_init_script("delete window.speechSynthesis")
        page.goto(self.url)
        self.assertTrue(page.locator("#listen").is_hidden())
        page.locator("#pitch-open").click()
        self.assertTrue(page.locator("#pitch-narrate").is_disabled())
        self.assertEqual(page.locator("#pitch-play").text_content(), "Pause")
        page.close()


if __name__ == "__main__":
    unittest.main()
