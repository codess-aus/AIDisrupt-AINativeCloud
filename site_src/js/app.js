/* Optional atmosphere and presentation tools; the reading experience needs none of them. */
(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const chapters = JSON.parse($("#chapter-data").textContent);
  const pitchSlides = JSON.parse($("#pitch-data").textContent);
  const currentChapter = Number(document.body.dataset.chapter) - 1;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} },
  };
  const theme = $("#theme-toggle");
  function updateThemeButton() {
    const dark = root.dataset.theme === "dark";
    theme.textContent = dark ? "Light mode" : "Dark mode";
    theme.setAttribute("aria-pressed", String(dark));
  }
  theme.hidden = false;
  updateThemeButton();
  theme.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    storage.set("ainc-theme", root.dataset.theme);
    updateThemeButton();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", event => {
    if (!storage.get("ainc-theme")) {
      root.dataset.theme = event.matches ? "dark" : "light";
      updateThemeButton();
    }
  });
  document.querySelectorAll("pre").forEach(pre => {
    pre.tabIndex = 0;
    pre.setAttribute("aria-label", "Code example, scroll horizontally if needed");
  });

  const motionButton = $("#motion-toggle");
  root.classList.add("motion-ready");
  function updateMotion() {
    const off = reduced.matches || storage.get("ainc-motion") === "off";
    root.classList.toggle("motion-off", off);
    motionButton.textContent = reduced.matches ? "Reduced motion on" : off ? "Resume gentle motion" : "Pause gentle motion";
    motionButton.setAttribute("aria-pressed", String(off));
    motionButton.disabled = reduced.matches;
    document.dispatchEvent(new Event("atmospherechange"));
  }
  updateMotion();
  motionButton.addEventListener("click", () => {
    storage.set("ainc-motion", root.classList.contains("motion-off") ? "on" : "off");
    updateMotion();
  });
  document.querySelector(".atmosphere-controls").hidden = false;
  document.querySelector(".experience-settings").hidden = false;

  // Three sparse layers of twinkling stars sit behind artwork and text, with gentle scroll parallax.
  const dust = $("#stardust"), dustContext = dust.getContext("2d");
  if (dustContext) {
    let width = 0, height = 0, particles = [], dustFrame = 0, lastDust = 0;
    let dustTime = 0, scrollDepth = scrollY;
    let palette = [];
    function sizeDust() {
      width = innerWidth;
      height = innerHeight;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      dust.width = Math.round(width * ratio);
      dust.height = Math.round(height * ratio);
      dustContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      particles = Array.from({ length: width < 600 ? 100 : 240 }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        depth: 1 + Math.floor(Math.random() * 3),
        phase: Math.random() * Math.PI * 2,
        // Each star twinkles at its own unhurried pace (one cycle every 4 to 12 seconds).
        speed: .5 + Math.random() * 1.1,
      }));
    }
    function colourDust() {
      const style = getComputedStyle(root);
      palette = ["--dust-a", "--dust-b", "--dust-c"].map(key => style.getPropertyValue(key).trim());
    }
    function drawDust(now) {
      if (lastDust && now - lastDust < 32) {
        dustFrame = requestAnimationFrame(drawDust);
        return;
      }
      const seconds = lastDust ? Math.min((now - lastDust) / 1000, .1) : 0;
      lastDust = now;
      dustTime += seconds;
      scrollDepth += (scrollY - scrollDepth) * Math.min(1, seconds * 5);
      dustContext.clearRect(0, 0, width, height);
      for (const particle of particles) {
        const depth = particle.depth;
        // Barely drift; the life of the layer comes from twinkling, plus gentle scroll parallax.
        const x = (particle.x + Math.sin(dustTime * .05 + particle.phase) * 3 + width) % width;
        const y = ((particle.y - dustTime * depth * .4 - scrollDepth * depth * .035) % height + height) % height;
        // Cubing a sine keeps stars mostly dim, then fades them up to a brief, soft peak.
        const glow = Math.max(0, Math.sin(dustTime * particle.speed + particle.phase)) ** 3;
        if (glow < .02) continue;
        const reach = (1.2 + depth * 1.1) * (.55 + glow * .45);
        dustContext.fillStyle = palette[depth - 1];
        dustContext.globalAlpha = glow;
        // A four-point sparkle: curves pinch to the centre so the arms stay slender.
        dustContext.beginPath();
        dustContext.moveTo(x, y - reach);
        dustContext.quadraticCurveTo(x, y, x + reach, y);
        dustContext.quadraticCurveTo(x, y, x, y + reach);
        dustContext.quadraticCurveTo(x, y, x - reach, y);
        dustContext.quadraticCurveTo(x, y, x, y - reach);
        dustContext.fill();
      }
      dustContext.globalAlpha = 1;
      dustFrame = requestAnimationFrame(drawDust);
    }
    function syncDust() {
      cancelAnimationFrame(dustFrame);
      lastDust = 0;
      const stopped = root.classList.contains("motion-off") || document.hidden
        || document.querySelector("dialog[open]");
      dust.hidden = Boolean(stopped);
      if (!stopped) dustFrame = requestAnimationFrame(drawDust);
    }
    sizeDust();
    colourDust();
    syncDust();
    addEventListener("resize", sizeDust);
    document.addEventListener("atmospherechange", syncDust);
    document.addEventListener("visibilitychange", syncDust);
    new MutationObserver(colourDust).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    document.querySelectorAll("dialog").forEach(dialog => {
      new MutationObserver(syncDust).observe(dialog, { attributes: true, attributeFilter: ["open"] });
    });
  } else {
    console.warn("Stardust unavailable: this browser did not provide a canvas context.");
  }

  // Sound is a brief five-note motif at transitions, never a continuous bed.
  const sound = { context: null, enabled: false };
  const soundButton = $("#sound-toggle");
  async function setSound(enabled) {
    if (enabled) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) {
        soundButton.textContent = "Sound unavailable";
        soundButton.disabled = true;
        return;
      }
      try {
        sound.context ||= new Audio();
        await sound.context.resume();
      } catch {
        soundButton.textContent = "Sound unavailable";
        return;
      }
    } else if (sound.context) {
      await sound.context.suspend();
    }
    sound.enabled = enabled;
    soundButton.textContent = enabled ? "Sound on" : "Sound off";
    soundButton.setAttribute("aria-pressed", String(enabled));
  }
  function motif(finale = false) {
    if (!sound.enabled || document.hidden) return;
    const context = sound.context;
    [293.66, 329.63, 440, 493.88, 587.33].forEach((frequency, index) => {
      const oscillator = context.createOscillator(), gain = context.createGain();
      const at = context.currentTime + index * .13;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(.025, at + .03);
      gain.gain.exponentialRampToValueAtTime(.0001, at + (finale ? 2 : 1));
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + (finale ? 2.1 : 1.1));
    });
  }
  soundButton.addEventListener("click", async () => {
    await setSound(!sound.enabled);
    motif();
  });

  const supported = "speechSynthesis" in window;
  const listen = $("#listen"), stop = $("#stop"), status = $("#listen-status");
  const narrator = $("#narrator");
  let voices = [], selectedVoice = null, speechVersion = 0;
  let speechQueue = [], speechIndex = 0, speechDone = null, speechError = null;
  let listening = false;
  const voiceKey = voice => voice.voiceURI || `${voice.name}|${voice.lang}`;
  // Web Speech has no gender field. Prefer known female voice names; never
  // label an unknown voice as female, and keep the reader's explicit choice.
  const femaleNames = /\b(michelle|emily|orla|karen|catherine|natasha|hayley|matilda|olivia|samantha|victoria|zira|susan|jenny|aria|sonia|libby|moira|tessa|serena|ava|allison|salli|joanna|sara|female)\b/i;
  // Default order: Microsoft Michelle Online (Natural), then a female Irish
  // voice (for example Microsoft Emily or Apple Moira), then other female voices.
  const isMichelle = voice => /michelle online.*natural/i.test(voice.name);
  const isIrishFemale = voice => /^en-IE$/i.test(voice.lang.replace("_", "-")) && femaleNames.test(voice.name);
  function loadVoices() {
    const previous = selectedVoice;
    voices = speechSynthesis.getVoices().filter(voice => /^en(?:[-_]|$)/i.test(voice.lang));
    const saved = storage.get("ainc-voice");
    const rank = voice => (isMichelle(voice) ? 10000 : 0)
      + (isIrishFemale(voice) ? 1000 : 0)
      + (femaleNames.test(voice.name) ? 100 : 0)
      + (/^en-AU$/i.test(voice.lang) ? 10 : 0)
      + (/natural|premium|enhanced|neural/i.test(voice.name) ? 3 : 0);
    voices.sort((a, b) => rank(b) - rank(a));
    // Without a saved choice, always take the best-ranked voice, because
    // online voices such as Michelle often arrive after the first load.
    selectedVoice = voices.find(voice => voiceKey(voice) === saved)
      || (saved ? voices.find(voice => voiceKey(voice) === voiceKey(previous || {})) : null)
      || voices[0] || null;
    narrator.replaceChildren(...voices.map(voice => new Option(`${voice.name} (${voice.lang})`, voiceKey(voice))));
    if (selectedVoice) narrator.value = voiceKey(selectedVoice);
    // Android Chrome (for example Pixel phones) often lists no voices, yet can
    // still speak with the phone's default text-to-speech voice.
    else narrator.add(new Option("Device default voice", ""));
    narrator.disabled = !voices.length;
    $("#voice-note").textContent = !voices.length
      ? "Your device doesn't list its voices, so its default voice will read. Change it in your phone's text-to-speech settings."
      : saved && !voices.some(voice => voiceKey(voice) === saved)
        ? "Your saved voice is unavailable on this device. Choose another voice to remember it."
        : !saved && !femaleNames.test(selectedVoice.name)
          ? "A recognised female voice wasn't found. Preview the available voices or install one in your device's speech settings."
          : "A known female voice is preferred initially. Voice names and availability depend on your device; your choice is remembered.";
  }
  function cancelSpeech() {
    speechVersion++;
    if (supported) speechSynthesis.cancel();
    speechDone = null;
    speechError = null;
  }
  function readNext(token) {
    if (token !== speechVersion) return;
    if (speechIndex >= speechQueue.length) {
      const done = speechDone;
      speechDone = null;
      done?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(speechQueue[speechIndex++]);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang;
    } else {
      // No listed voice: let the device pick its default English voice.
      utterance.lang = /^en\b/i.test(navigator.language) ? navigator.language : "en-US";
    }
    utterance.rate = .96;
    utterance.onend = () => readNext(token);
    utterance.onerror = event => {
      if (token !== speechVersion || ["canceled", "interrupted"].includes(event.error)) return;
      const error = speechError;
      cancelSpeech();
      error?.(event.error);
    };
    speechSynthesis.speak(utterance);
  }
  function speak(paragraphs, done, error) {
    cancelSpeech();
    const segmenter = typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter("en", { granularity: "sentence" }) : null;
    speechQueue = paragraphs.flatMap(paragraph => segmenter
      ? Array.from(segmenter.segment(paragraph), part => part.segment) : [paragraph]);
    speechIndex = 0;
    speechDone = done;
    speechError = error;
    readNext(speechVersion);
  }
  function resetListening() {
    listening = false;
    listen.textContent = "Listen to this chapter";
    listen.setAttribute("aria-pressed", "false");
    stop.hidden = true;
    status.textContent = "";
  }
  function listenToChapter() {
    resetListening();
    const chapter = chapters[currentChapter];
    listening = true;
    listen.textContent = "Stop listening";
    listen.setAttribute("aria-pressed", "true");
    stop.hidden = false;
    status.textContent = "Reading this chapter";
    speak([chapter.title, ...chapter.paragraphs], resetListening, error => {
      resetListening();
      status.textContent = `Narration unavailable (${error}). The full story is below.`;
    });
  }
  if (supported) {
    // Only numbered chapters can be read aloud; the Resources page has no story text.
    document.querySelector(".listen-controls").hidden = currentChapter < 0;
    document.querySelector(".voice-controls").hidden = false;
    loadVoices();
    speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    // Some mobile browsers never fire voiceschanged, so check again shortly.
    [500, 1500, 4000].forEach(delay => setTimeout(() => { if (!voices.length) loadVoices(); }, delay));
    listen.addEventListener("click", () => {
      if (listening) { cancelSpeech(); resetListening(); }
      else listenToChapter();
    });
    stop.addEventListener("click", () => { cancelSpeech(); resetListening(); listen.focus(); });
    narrator.addEventListener("change", () => {
      selectedVoice = voices.find(voice => voiceKey(voice) === narrator.value);
      storage.set("ainc-voice", voiceKey(selectedVoice));
      if (listening) listenToChapter();
    });
  }

  const pitch = $("#pitch"), pitchPlay = $("#pitch-play"), pitchStatus = $("#pitch-status");
  const pitchAudio = $("#pitch-audio");
  let slideIndex = 0;

  const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  function updateProgress() {
    const { currentTime, duration } = pitchAudio;
    const hasDuration = Number.isFinite(duration) && duration > 0;
    $("#pitch-progress").value = hasDuration ? currentTime / duration * 100 : 0;
    $("#pitch-time").textContent = formatTime(currentTime) + (hasDuration ? ` / ${formatTime(duration)}` : "");
  }
  function showSlide(index) {
    slideIndex = index;
    const slide = pitchSlides[index];
    $("#pitch-count").textContent = `Slide ${index + 1} / ${pitchSlides.length}`;
    $("#pitch-title").textContent = slide.title;
    $("#pitch-image").src = slide.hero;
    $("#pitch-image").alt = slide.alt;
    $("#pitch-script").replaceChildren(...slide.paragraphs.map(text => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      return paragraph;
    }));
    $("#pitch-link").href = slide.url;
    $(".pitch-stage").scrollTop = 0;
    $(".pitch-copy").scrollTop = 0;
    $("#pitch-prev").disabled = index === 0;
    $("#pitch-next").disabled = index === pitchSlides.length - 1;
  }
  function seekToSlide(index) {
    if (!pitchSlides[index]) return;
    pitchAudio.currentTime = pitchSlides[index].start;
    showSlide(index);
    updateProgress();
  }
  function syncPlayButton() {
    const active = !pitchAudio.paused && !pitchAudio.ended && !pitchAudio.error;
    pitchPlay.textContent = active ? "Pause" : "Play";
    pitchPlay.setAttribute("aria-pressed", String(active));
  }
  function reportPitchError() {
    pitchStatus.textContent = "The recording couldn't play. Try Play again, or continue with the slides.";
  }
  function playPitchAudio() {
    pitchStatus.textContent = "";
    if (pitchAudio.error) {
      pitchAudio.load();
      pitchAudio.currentTime = pitchSlides[slideIndex].start;
    }
    pitchAudio.play().catch(error => {
      // Pausing, closing or hiding the presentation can interrupt a pending play.
      if (pitch.open && error.name !== "AbortError") reportPitchError();
    });
  }
  function togglePitchPlayback() {
    if (!pitchAudio.paused && !pitchAudio.ended && !pitchAudio.error) {
      pitchAudio.pause();
      return;
    }
    if (pitchAudio.ended) seekToSlide(0);
    playPitchAudio();
  }
  pitchAudio.addEventListener("timeupdate", () => {
    updateProgress();
    // The media clock, not a second timer, controls the slide during playback.
    if (pitch.open && !pitchAudio.error) {
      const index = pitchSlides.findLastIndex(slide => slide.start <= pitchAudio.currentTime);
      if (index >= 0 && index !== slideIndex) showSlide(index);
    }
  });
  pitchAudio.addEventListener("durationchange", updateProgress);
  pitchAudio.addEventListener("error", reportPitchError);
  for (const event of ["play", "pause", "ended", "error"])
    pitchAudio.addEventListener(event, syncPlayButton);
  pitchAudio.addEventListener("ended", () => {
    if (pitch.open && !document.hidden) motif(true);
  });
  const pitchOpen = $("#pitch-open");
  pitchOpen.hidden = false;
  pitchOpen.addEventListener("click", () => {
    cancelSpeech();
    resetListening();
    const start = pitchSlides.findIndex(slide => slide.chapter === currentChapter + 1);
    seekToSlide(Math.max(0, start));
    pitch.showModal();
    playPitchAudio();
    pitchPlay.focus();
  });
  pitch.addEventListener("close", () => {
    if (!pitchAudio.paused) pitchAudio.pause();
    pitchOpen.focus();
  });
  $("#pitch-close").addEventListener("click", () => pitch.close());
  $("#pitch-prev").addEventListener("click", () => seekToSlide(slideIndex - 1));
  $("#pitch-next").addEventListener("click", () => seekToSlide(slideIndex + 1));
  pitchPlay.addEventListener("click", togglePitchPlayback);
  pitch.addEventListener("keydown", event => {
    if (["ArrowRight", "PageDown", "ArrowLeft", "PageUp"].includes(event.key)) {
      event.preventDefault();
      seekToSlide(slideIndex + (["ArrowRight", "PageDown"].includes(event.key) ? 1 : -1));
    } else if (event.key === " " && !["BUTTON", "A"].includes(event.target.tagName)) {
      event.preventDefault();
      togglePitchPlayback();
    }
  });

  const intro = $("#intro");
  let introTimer = 0, introStart = 0, introCue = -1, introOpener = null;
  const cues = [
    [0, "A little intelligence. A lot of possibility.", "The model brings the intelligence."],
    [2600, "A quick answer isn't the whole story.", "Fast and confident can still be wrong."],
    [5000, "Give the possibility somewhere solid to stand.", "The engineering makes it trustworthy."],
  ];
  function endIntro() {
    clearTimeout(introTimer);
    if (!intro?.open) return;
    intro.close();
  }
  function finishIntro() {
    clearTimeout(introTimer);
    intro.classList.remove("is-playing", "is-layered");
    if (introOpener?.isConnected) introOpener.focus();
    else $("#story").focus({ preventScroll: true });
  }
  function advanceIntro() {
    if (!intro.open) return;
    const elapsed = performance.now() - introStart;
    if (elapsed >= 8000) { endIntro(); return; }
    let cue = 0;
    cues.forEach((entry, index) => { if (elapsed >= entry[0]) cue = index; });
    if (cue !== introCue) {
      introCue = cue;
      $("#intro-title").textContent = cues[cue][1];
      $("#intro-caption").textContent = cues[cue][2];
      if (cue === 2) { intro.classList.add("is-layered"); motif(true); }
    }
    introTimer = setTimeout(advanceIntro, 100);
  }
  function startIntro() {
    $("#intro-entry").hidden = true;
    if (reduced.matches || root.classList.contains("motion-off")) { endIntro(); return; }
    intro.classList.add("is-playing");
    introStart = performance.now();
    introCue = -1;
    motif();
    advanceIntro();
  }
  function openIntro(opener = null) {
    if (reduced.matches || root.classList.contains("motion-off")) return;
    introOpener = opener;
    intro.classList.remove("is-playing", "is-layered");
    $("#intro-entry").hidden = false;
    $("#intro-title").textContent = "A little intelligence. A lot of possibility.";
    $("#intro-caption").textContent = "The model brings the intelligence.";
    intro.showModal();
    try { sessionStorage.setItem("ainc-intro", "seen"); } catch {}
    $("#intro-silent").focus();
  }
  if (intro) {
    intro.addEventListener("close", finishIntro);
    $("#intro-skip").addEventListener("click", endIntro);
    $("#intro-silent").addEventListener("click", async () => { await setSound(false); startIntro(); });
    $("#intro-sound").addEventListener("click", async () => { await setSound(true); startIntro(); });
    $("#intro-replay").addEventListener("click", event => openIntro(event.currentTarget));
    let seen = false;
    try { seen = sessionStorage.getItem("ainc-intro") === "seen"; } catch {}
    if (!seen && !location.hash) openIntro();
  }
  reduced.addEventListener("change", () => {
    updateMotion();
    if (reduced.matches) endIntro();
  });
  motionButton.addEventListener("click", () => {
    if (root.classList.contains("motion-off")) endIntro();
  });
  function stopActivity() {
    cancelSpeech();
    resetListening();
    if (!pitchAudio.paused) pitchAudio.pause();
    if (intro?.open) endIntro();
    if (sound.enabled) void setSound(false);
  }
  addEventListener("pagehide", stopActivity);
  document.addEventListener("visibilitychange", () => {
    root.classList.toggle("page-hidden", document.hidden);
    if (document.hidden) stopActivity();
  });
})();
