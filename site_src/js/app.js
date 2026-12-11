/* Quiet reading tools only: no background animation, gates, or automatic audio. */
(() => {
  "use strict";
  const root = document.documentElement;
  const theme = document.querySelector("#theme-toggle");
  function updateThemeButton() {
    const dark = root.dataset.theme === "dark";
    theme.textContent = dark ? "Light mode" : "Dark mode";
    theme.setAttribute("aria-pressed", String(dark));
  }
  theme.hidden = false;
  updateThemeButton();
  theme.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("ainc-theme", root.dataset.theme); } catch {}
    updateThemeButton();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", event => {
    let saved;
    try { saved = localStorage.getItem("ainc-theme"); } catch {}
    if (!saved) {
      root.dataset.theme = event.matches ? "dark" : "light";
      updateThemeButton();
    }
  });

  // Keep code blocks locally scrollable with the keyboard, without trapping focus.
  document.querySelectorAll("pre").forEach(pre => {
    pre.tabIndex = 0;
    pre.setAttribute("aria-label", "Code example, scroll horizontally if needed");
  });
  if (!("speechSynthesis" in window)) return;
  const listen = document.querySelector("#listen");
  const stop = document.querySelector("#stop");
  const status = document.querySelector("#listen-status");
  const story = [];
  // Read only the story before the first subheading, not code, links or exercises.
  for (const element of document.querySelector(".chapter-body").children) {
    if (element.tagName === "H2") break;
    if (["P", "BLOCKQUOTE"].includes(element.tagName)) story.push(element.textContent.trim());
  }
  document.querySelector(".listen-controls").hidden = false;
  let version = 0, queue = [], index = 0;
  function reset() {
    version++;
    speechSynthesis.cancel();
    listen.textContent = "Listen to this chapter";
    listen.setAttribute("aria-pressed", "false");
    stop.hidden = true;
    status.textContent = "";
  }
  function speakNext(token) {
    if (token !== version) return;
    if (index >= queue.length) { reset(); return; }
    // Short, sentence-sized utterances avoid long-text truncation in mobile voices.
    const utterance = new SpeechSynthesisUtterance(queue[index++]);
    const voices = speechSynthesis.getVoices();
    utterance.voice = voices.find(voice => voice.lang === "en-AU")
      || voices.find(voice => voice.lang.startsWith("en")) || null;
    utterance.lang = utterance.voice?.lang || "en-AU";
    utterance.rate = .96;
    utterance.onend = () => speakNext(token);
    utterance.onerror = event => {
      if (token !== version || ["canceled", "interrupted"].includes(event.error)) return;
      reset();
      status.textContent = `Narration unavailable (${event.error}). The full story is below.`;
    };
    speechSynthesis.speak(utterance);
  }
  listen.addEventListener("click", () => {
    if (listen.getAttribute("aria-pressed") === "true") { reset(); return; }
    reset();
    const segmenter = typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter("en", { granularity: "sentence" }) : null;
    queue = [document.querySelector("h1").textContent, ...story]
      .flatMap(paragraph => segmenter
        ? Array.from(segmenter.segment(paragraph), part => part.segment) : [paragraph]);
    index = 0;
    listen.textContent = "Stop listening";
    listen.setAttribute("aria-pressed", "true");
    stop.hidden = false;
    status.textContent = "Reading this chapter";
    speakNext(version);
  });
  stop.addEventListener("click", () => { reset(); listen.focus(); });
  addEventListener("pagehide", reset);
  document.addEventListener("visibilitychange", () => { if (document.hidden) reset(); });
})();
