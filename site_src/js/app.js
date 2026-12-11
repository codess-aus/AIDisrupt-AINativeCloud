/* Optional atmosphere and presentation tools; the reading experience needs none of them. */
(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const chapters = JSON.parse($("#chapter-data").textContent);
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
  const selectors = Array.from(document.querySelectorAll("[data-voice-select]"));
  let voices = [], selectedVoice = null, speechVersion = 0;
  let speechQueue = [], speechIndex = 0, speechDone = null, speechError = null;
  let listening = false;
  const voiceKey = voice => voice.voiceURI || `${voice.name}|${voice.lang}`;
  // Web Speech has no gender field. Prefer known female voice names; never
  // label an unknown voice as female, and keep the reader's explicit choice.
  const femaleNames = /\b(karen|catherine|natasha|hayley|matilda|olivia|samantha|victoria|zira|susan|jenny|aria|sonia|libby|moira|tessa|serena|ava|allison|salli|joanna|sara|female)\b/i;
  function loadVoices() {
    const previous = selectedVoice;
    voices = speechSynthesis.getVoices().filter(voice => /^en(?:-|$)/i.test(voice.lang));
    const saved = storage.get("ainc-voice");
    const rank = voice => (femaleNames.test(voice.name) ? 100 : 0)
      + (/^en-AU$/i.test(voice.lang) ? 10 : 0)
      + (/natural|premium|enhanced|neural/i.test(voice.name) ? 3 : 0);
    voices.sort((a, b) => rank(b) - rank(a));
    selectedVoice = voices.find(voice => voiceKey(voice) === saved)
      || voices.find(voice => voiceKey(voice) === voiceKey(previous || {})) || voices[0] || null;
    selectors.forEach(select => {
      select.replaceChildren();
      voices.forEach(voice => {
        const option = document.createElement("option");
        option.value = voiceKey(voice);
        option.textContent = `${voice.name} (${voice.lang})`;
        select.append(option);
      });
      if (selectedVoice) select.value = voiceKey(selectedVoice);
      else select.add(new Option("No English voices available", ""));
      select.disabled = !voices.length;
    });
    listen.disabled = !voices.length;
    $("#pitch-narrate").disabled = !voices.length;
    $("#voice-note").textContent = !voices.length
      ? "No English voices are available yet. Check your device's speech settings or read the story below."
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
    if (!selectedVoice) {
      const error = speechError;
      cancelSpeech();
      error?.("no English voice available");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(speechQueue[speechIndex++]);
    utterance.voice = selectedVoice;
    utterance.lang = selectedVoice.lang;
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
    if (!selectedVoice) { error("no English voice available"); return; }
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
    listen.addEventListener("click", () => {
      if (listening) { cancelSpeech(); resetListening(); }
      else listenToChapter();
    });
    stop.addEventListener("click", () => { cancelSpeech(); resetListening(); listen.focus(); });
  } else {
    $("#pitch-narrate").disabled = true;
    selectors.forEach(select => {
      select.add(new Option("Narration unavailable", ""));
      select.disabled = true;
    });
  }

  const pitch = $("#pitch"), pitchPlay = $("#pitch-play"), pitchStatus = $("#pitch-status");
  let chapterIndex = currentChapter, playing = false, narrated = false, speaking = false;
  let elapsed = 0, lastFrame = 0, frame = 0, opener = null, pitchRemainder = null;
  // Recorded talk: the official YouTube player narrates instead of the device voice.
  // Slides follow the video only when every chapter has a start time.
  const recordingId = pitch.dataset.recording;
  const recordingButton = $("#pitch-recording");
  const timed = chapters.every(chapter => chapter.recording_start != null);
  const capturing = new URLSearchParams(location.search).has("timings");
  const captured = { [chapters[0]?.slug]: "0:00" }; // The talk opens on the first slide.
  let recording = false, player = null, playerReady = false;
  const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  const totalDuration = chapters.reduce((total, chapter) => total + chapter.duration, 0);
  function updateProgress() {
    const chapter = chapters[chapterIndex];
    const before = chapters.slice(0, chapterIndex).reduce((total, item) => total + item.duration, 0);
    $("#pitch-progress").value = Math.min(100, elapsed / chapter.duration * 100);
    $("#pitch-time").textContent = `${formatTime(before + Math.min(elapsed, chapter.duration))} / ~${formatTime(totalDuration)}`;
  }
  function startPitchSpeech() {
    speaking = false;
    if (!narrated || !playing || recording) return;
    speaking = true;
    const chapter = chapters[chapterIndex];
    const text = pitchRemainder || [chapter.pitch_title, ...chapter.pitch_paragraphs];
    pitchRemainder = null;
    speak(text, () => { speaking = false; }, error => {
      speaking = false;
      pitchRemainder = null;
      setPlaying(false);
      pitchStatus.textContent = `Narration stopped (${error}). You can continue reading or choose another voice.`;
    });
  }
  // Map the video position to the slide whose start time it has passed.
  function recordingChapter(seconds) {
    let index = 0;
    chapters.forEach((chapter, i) => { if (seconds >= chapter.recording_start) index = i; });
    return index;
  }
  function loadYouTube() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    return new Promise(resolve => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { previous?.(); resolve(window.YT); };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      document.head.append(script);
    });
  }
  function createPlayer() {
    loadYouTube().then(YT => {
      player = new YT.Player("pitch-player", {
        videoId: recordingId,
        host: "https://www.youtube-nocookie.com",
        playerVars: { rel: 0, playsinline: 1, start: Math.floor(chapters[chapterIndex].recording_start || 0) },
        events: {
          onReady: () => {
            playerReady = true;
            if (recording && playing) player.playVideo();
          },
          // Keep the Play/Pause button honest when someone uses the video's own controls.
          onStateChange: event => {
            if (!recording) return;
            if (event.data === YT.PlayerState.PLAYING && !playing) setPlaying(true);
            if (event.data === YT.PlayerState.PAUSED && playing) setPlaying(false);
          }
        }
      });
    });
  }
  function setRecording(on) {
    recording = on;
    recordingButton.textContent = on ? "Recorded talk on" : "Recorded talk off";
    recordingButton.setAttribute("aria-pressed", String(on));
    $(".pitch-recording").hidden = !on;
    $(".pitch-timings").hidden = !(on && capturing);
    $("#pitch-narrate").disabled = on || !supported;
    cancelSpeech();
    speaking = false;
    pitchRemainder = null;
    if (on && !player) createPlayer();
    if (!on && playerReady) player.pauseVideo();
    if (on && playing && playerReady) player.playVideo();
    pitchStatus.textContent = on
      ? (timed ? "The recorded talk is narrating. Slides follow the video."
               : "The recorded talk is narrating. Use Next to move through the slides.")
      : "";
  }
  function showChapter(index, fromRecording = false) {
    cancelSpeech();
    speaking = false;
    pitchRemainder = null;
    chapterIndex = Math.max(0, Math.min(chapters.length - 1, index));
    elapsed = 0;
    const chapter = chapters[chapterIndex];
    $("#pitch-count").textContent = `Chapter ${chapterIndex + 1} / ${chapters.length}`;
    $("#pitch-title").textContent = chapter.pitch_title;
    $("#pitch-image").src = chapter.hero;
    $("#pitch-image").alt = chapter.alt;
    $("#pitch-script").replaceChildren(...chapter.pitch_paragraphs.map(text => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      return paragraph;
    }));
    $("#pitch-link").href = chapter.url;
    $(".pitch-stage").scrollTop = 0;
    $(".pitch-copy").scrollTop = 0;
    $("#pitch-prev").disabled = chapterIndex === 0;
    $("#pitch-next").disabled = chapterIndex === chapters.length - 1;
    if (!recording) pitchStatus.textContent = "";
    updateProgress();
    if (chapterIndex === chapters.length - 1) motif(true);
    if (recording && !fromRecording && playerReady) {
      // A manual slide change jumps the video, or records a start time in capture mode.
      if (capturing) {
        captured[chapter.slug] = formatTime(player.getCurrentTime());
        $("#pitch-timings").value = Object.entries(captured).map(([slug, time]) => `${slug}: "${time}"`).join("\n");
      } else if (timed) player.seekTo(chapter.recording_start, true);
    }
    if (playing) startPitchSpeech();
  }
  function setPlaying(on) {
    playing = on;
    cancelAnimationFrame(frame);
    pitchPlay.textContent = on ? "Pause" : "Play";
    pitchPlay.setAttribute("aria-pressed", String(on));
    if (on) {
      if (chapterIndex === chapters.length - 1 && elapsed >= chapters[chapterIndex].duration)
        showChapter(0);
      lastFrame = performance.now();
      if (recording && playerReady) player.playVideo();
      startPitchSpeech();
      frame = requestAnimationFrame(tick);
    } else {
      if (speaking) pitchRemainder = speechQueue.slice(Math.max(0, speechIndex - 1));
      cancelSpeech();
      speaking = false;
      if (recording && playerReady) player.pauseVideo();
    }
  }
  function tick(now) {
    if (!playing || !pitch.open) return;
    elapsed += Math.max(0, (now - lastFrame) / 1000);
    lastFrame = now;
    updateProgress();
    if (recording) {
      // The talk sets the pace: follow its timings, or wait for Next when there are none.
      if (timed && playerReady && !capturing) {
        const index = recordingChapter(player.getCurrentTime());
        if (index !== chapterIndex) showChapter(index, true);
      }
    } else if (elapsed >= chapters[chapterIndex].duration && !speaking) {
      if (chapterIndex === chapters.length - 1) { setPlaying(false); return; }
      showChapter(chapterIndex + 1);
    }
    frame = requestAnimationFrame(tick);
  }
  $("#pitch-open").hidden = false;
  $("#pitch-open").addEventListener("click", event => {
    cancelSpeech();
    resetListening();
    opener = event.currentTarget;
    showChapter(currentChapter);
    pitch.showModal();
    setPlaying(true);
    pitchPlay.focus();
  });
  pitch.addEventListener("close", () => {
    setPlaying(false);
    opener?.focus();
  });
  $("#pitch-close").addEventListener("click", () => pitch.close());
  $("#pitch-prev").addEventListener("click", () => showChapter(chapterIndex - 1));
  $("#pitch-next").addEventListener("click", () => showChapter(chapterIndex + 1));
  pitchPlay.addEventListener("click", () => setPlaying(!playing));
  if (recordingId) recordingButton.addEventListener("click", () => setRecording(!recording));
  else recordingButton.hidden = true;
  $("#pitch-narrate").addEventListener("click", event => {
    narrated = !narrated;
    event.currentTarget.textContent = narrated ? "Narration on" : "Narration off";
    event.currentTarget.setAttribute("aria-pressed", String(narrated));
    if (playing && narrated) startPitchSpeech();
    else { cancelSpeech(); speaking = false; }
  });
  pitch.addEventListener("keydown", event => {
    if (["SELECT", "INPUT", "TEXTAREA"].includes(event.target.tagName)) return;
    if (["ArrowRight", "PageDown", "ArrowLeft", "PageUp"].includes(event.key)) {
      event.preventDefault();
      showChapter(chapterIndex + (["ArrowRight", "PageDown"].includes(event.key) ? 1 : -1));
    } else if (event.key === " " && !["BUTTON", "A"].includes(event.target.tagName)) {
      event.preventDefault();
      setPlaying(!playing);
    }
  });
  selectors.forEach(select => select.addEventListener("change", () => {
    selectedVoice = voices.find(voice => voiceKey(voice) === select.value);
    storage.set("ainc-voice", voiceKey(selectedVoice));
    selectors.forEach(other => { other.value = select.value; });
    if (pitch.open && playing && narrated) startPitchSpeech();
    else if (listening) listenToChapter();
  }));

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
    if (playing) setPlaying(false);
    if (intro?.open) endIntro();
    if (sound.enabled) void setSound(false);
  }
  addEventListener("pagehide", stopActivity);
  document.addEventListener("visibilitychange", () => {
    root.classList.toggle("page-hidden", document.hidden);
    if (document.hidden) stopActivity();
  });
})();
