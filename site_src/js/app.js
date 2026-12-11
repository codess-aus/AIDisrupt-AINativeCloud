/* =========================================================================
   Building the AI Native Cloud: story engine
   One SCENES list drives everything: the living world, HUD meter, sound cues
   and pitch mode. Plain JavaScript, no dependencies.
   ========================================================================= */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const root = document.documentElement;
  const osReduced = matchMedia("(prefers-reduced-motion: reduce)");
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  /* ---------------------------------------------------------------------
     1. SCENES: the single source of truth.
     world.order: 0 = loose sparks, 1 = five ordered lanes of light.
     world.glitch: share of packets that fail loudly (red, jittering).
     world.quiet: share of packets that "look fine but are wrong" (hollow).
     trust: the illustrative HUD meter value (gate at 0.80).
     slides: pitch-mode slides for this act (durations follow the 20-minute talk).
     --------------------------------------------------------------------- */
  const S = "img/slides/", A = "img/art/";
  const SCENES = [
    { id: "open", name: "Cold open", trust: .30, cue: "motif", world: { hue: 300, energy: 1.0, order: .15, glitch: .05, quiet: 0 },
      slides: [{ img: A + "hero-title-full.webp", title: "Building the AI Native Cloud", dur: 37,
        script: "(Lights up. Soft pad.) Hi everyone. Over the next twenty minutes: adding AI to an app is easy now. A few lines of code and you have a demo. (Pause.) Engineering an app people can actually trust with AI is the hard part. That is what we are going to dig into." }] },
    { id: "define", name: "AI native cloud", trust: .34, cue: "accent", world: { hue: 270, energy: 1.0, order: .3, glitch: .04, quiet: 0 },
      slides: [{ img: S + "2-ainativecloud.webp", title: "Cloud native made apps elastic. AI native makes them intelligent, and trustworthy.", dur: 44,
        script: "Before we engineer it, let's define it. The AI native cloud adds five building blocks: models as a service, agents that act, open protocols like MCP, data for grounding, and evals and traces. (Beat.) The big shift: cloud native is deterministic, so we test for equality. AI native is probabilistic, so we score against a threshold." }] },
    { id: "agents", name: "Agents and MCP", trust: .38, cue: "accent", world: { hue: 250, energy: 1.2, order: .45, glitch: .03, quiet: 0 },
      slides: [
        { img: S + "3-agents.webp", title: "No magic: the model picks a step, a tool runs it, the result goes back in.", dur: 45,
          script: "So what is an agent? A model in a loop. It picks the next step, we run the tool, the result goes back into the context, and we loop until there is an answer or we hit a step limit. A tool is just a function with a name, a description and a schema. Every safety pattern in this talk hangs off this loop." },
        { img: S + "4-mcp.webp", title: "One open protocol so any agent can use any tool.", dur: 45,
          script: "How do agents get their tools? Increasingly through the Model Context Protocol. A host such as VS Code talks through a client to MCP servers, which expose tools and data. (Tap.) Decorate a function and it becomes a tool any MCP-capable agent can call. Same server, any agent." }] },
    { id: "sdlc", name: "Agentic lifecycle", trust: .45, cue: "accent", world: { hue: 230, energy: 1.2, order: .55, glitch: .02, quiet: 0 },
      slides: [
        { img: S + "5-sdlc.webp", title: "Agents join every stage of the lifecycle. People keep the decisions.", dur: 45,
          script: "At every stage of the lifecycle an agent can take work: planning from an issue, writing code, taking a delegated task, opening a pull request, watching traces in production. (Beat.) What does not move: people own the intent, the acceptance criteria, the review and the merge." },
        { img: S + "6-delegate.webp", title: "Give agents a clear brief, a sandbox and the same checks as any contributor.", dur: 44,
          script: "Delegation works when the brief is good and the gates are real. An issue with acceptance criteria. An AGENTS file that says how to build and test and what is off limits. A sandbox and a scoped token. Then the same required checks, evals and human review as anyone else." }] },
    { id: "demo", name: "Demo vs system", trust: .26, cue: "glitch", world: { hue: 330, energy: 1.6, order: .2, glitch: .22, quiet: 0 },
      slides: [
        { img: S + "7-problem.webp", title: "Seven lines make a demo. Production needs five more layers.", dur: 61,
          script: "(Glitch.) Here's the demo we've all seen on stage. Seven lines, and it genuinely works. But the key is a secret in code. User input goes straight to the model. There is no retry, no test that tells you the answer is right, and no telemetry when it isn't. On the right: identity, safety, resilience, evaluation and observability." },
        { img: S + "8-blueprint.webp", title: "Each layer owns one job, so no single line of code has to be perfect.", dur: 61,
          script: "Here's the blueprint. The request path: your app or agent, an AI gateway, a safety layer, the models and tools, and grounding data underneath. Four principles cut across it: secure by design, resilient by default, observable everywhere, ready for change. (Pause.) Each layer owns one job." }] },
    { id: "identity", name: "Identity", trust: .52, cue: "layer1", world: { hue: 190, energy: 1.0, order: .6, glitch: .12, quiet: 0 },
      slides: [{ img: S + "9-identity.webp", title: "Managed identity plus a scoped role. Nothing to leak, nothing to rotate.", dur: 74,
        script: "Secure by design starts with one rule: no secrets in code. Ever. (Beat.) Turn on a managed identity. Give it one narrow role. Turn off key authentication, so a leaked key is worthless. Use DefaultAzureCredential, which works on your laptop and in Azure. And put the endpoint on a private network." }] },
    { id: "input", name: "Untrusted input", trust: .62, cue: "layer2", world: { hue: 265, energy: 1.0, order: .68, glitch: .09, quiet: 0 },
      slides: [
        { img: S + "10-input.webp", title: "User text, retrieved documents and tool results can all carry instructions.", dur: 73,
          script: "Every prompt is untrusted input, including the documents you retrieve and the results your tools return. Indirect prompt injection is the one that catches teams out. Five habits: policy in the system prompt, delimit retrieved text, screen with Prompt Shields, filter the output, and validate structured output before you act." },
        { img: S + "11-scope.webp", title: "Agents act, not just answer. Scope every tool and gate the irreversible.", dur: 61,
          script: "Agents don't just say things, they do things. Think of autonomy as a ladder: read, suggest, approve and act, act alone. Approve and act is the sensible default today. Every tool declares its risk, write tools need approval and limits, and every decision goes to the audit log." }] },
    { id: "gateway", name: "AI gateway", trust: .70, cue: "layer3", world: { hue: 320, energy: 1.3, order: .74, glitch: .14, quiet: 0 },
      slides: [{ img: S + "12-gateway.webp", title: "One policy gives every app the same auth, limits, caching and failover.", dur: 73,
        script: "Resilient by default starts with a gateway. The gateway uses its own managed identity, so apps never hold model credentials. It limits tokens, not requests, per app. A semantic cache answers near-duplicates. A backend pool routes by priority and weight: Australia East first, other regions take over. And it emits token metrics per team." }] },
    { id: "retry", name: "Retries", trust: .76, cue: "layer3", world: { hue: 335, energy: 1.5, order: .78, glitch: .18, quiet: 0 },
      slides: [{ img: S + "13-client.webp", title: "Throttling is not an edge case. Retry the right errors and degrade gracefully.", dur: 61,
        script: "Even with a gateway, client code must expect failure. A 429 is not an edge case. (Beat.) It's Tuesday. Retry only what is retryable. Never retry a 400. Back off exponentially with jitter. Time out every call, cap the attempts, then fall back to something useful." }] },
    { id: "quiet", name: "Quiet failures", trust: .41, cue: "glitch", world: { hue: 280, energy: .7, order: .82, glitch: .02, quiet: .35 },
      slides: [{ img: S + "14-failure.webp", title: "Resilience catches the loud ones. Only evals and tracing catch the quiet ones.", dur: 37,
        script: "(Silence. Then a single glitch.) Pause here, because this is the heart of the talk. Loud failures light up your monitoring. Quiet failures are a 200. Fast. Confident. And wrong. Nothing pages you. The only way to catch them is evaluation and tracing." }] },
    { id: "evals", name: "Evals", trust: .82, cue: "layer4", world: { hue: 45, energy: 1.0, order: .9, glitch: .02, quiet: .12 },
      slides: [{ img: S + "15-qualitygates.webp", title: "You can't assert an exact string from a model. You can score it.", dur: 85,
        script: "Evals are the new unit tests. Start with a golden dataset of real questions and the facts a good answer must contain. Run your real pipeline over it. Score groundedness, relevance and safety. Compare with main. And gate the pull request: below the threshold, the build fails. (Gate chime.)" }] },
    { id: "trace", name: "Tracing", trust: .88, cue: "layer5", world: { hue: 140, energy: 1.0, order: .95, glitch: .01, quiet: .04 },
      slides: [
        { img: S + "16-tracing.webp", title: "OpenTelemetry gives every model call, tool call and retry its own span.", dur: 61,
          script: "Quiet failures need visibility. Configure the Azure Monitor exporter once. Instrument the model client so every call is a span with model and token attributes. Propagate one trace end to end. Add the attributes only you know, like prompt version and eval score. And alert on quality, not just errors." },
        { img: S + "17-observe.webp", title: "One question, seven hops. The slow step was a tool, not the model.", dur: 49,
          script: "Here's what that buys you, in an illustrative trace. One question, seven hops, three seconds. Without tracing you'd blame the model and shop for a faster one. With tracing you see the slowest step was a downstream tool. Latency and cost, in one place." }] },
    { id: "change", name: "Ready for change", trust: .92, cue: "accent", world: { hue: 200, energy: .9, order: 1, glitch: .01, quiet: 0 },
      slides: [
        { img: S + "18-change.webp", title: "New models ship every few months. Upgrading should be measured, not scary.", dur: 73,
          script: "You will upgrade. The question is whether it's a rewrite or a config change. Prompts in Git. Pinned model versions. Deployment names from configuration. Then a small canary slice through the gateway's pool weights, compare evals and traces, and promote or roll back in one change." },
        { img: S + "19-end-to-end.webp", title: "Five hops on the request path, three disciplines across all of them.", dur: 61,
          script: "The whole picture on one slide. Apps and agents, the AI gateway, Content Safety, models and tools, and your data. Underneath: identity, observability and delivery. (Beat.) None of this is exotic. It's the engineering discipline we already know, applied to a new kind of component." }] },
    { id: "finale", name: "Monday", trust: .96, cue: "finale", world: { hue: 150, energy: .8, order: 1, glitch: 0, quiet: 0 },
      slides: [
        { img: S + "20-monday.webp", title: "Eight changes that turn an AI demo into an AI product.", dur: 61,
          script: "If you take one slide home, take this one. Managed identity. Scoped tools. Prompt Shields. A gateway. Retries and a fallback. An eval gate on every pull request. A trace on every call. Versioned prompts and pinned models. You can start all eight on Monday." },
        { img: A + "art-thanks-full.webp", title: "The model brings the intelligence. The engineering makes it trustworthy.", dur: 49,
          script: "(The opening motif returns, resolved. Final chord.) So here's where we land. The model brings the intelligence. The engineering makes it trustworthy. Everything today is on Microsoft Learn, and the lab code is on GitHub. Thank you. Let's build what comes next." }] },
  ];

  const acts = SCENES.map(s => document.getElementById(s.id));
  const reduced = () => osReduced.matches || root.classList.contains("motion-off");

  /* ---------------------------------------------------------------------
     2. Theme switch: follows the OS until the user chooses, then remembers.
     --------------------------------------------------------------------- */
  const themeBtn = $("#theme-toggle");
  let palette = {};
  function readPalette() {
    const cs = getComputedStyle(root);
    palette = Object.fromEntries(["c1", "c2", "c3", "c4", "c5", "danger", "ok", "text", "line"].map(k => [k, cs.getPropertyValue("--" + k).trim()]));
    palette.light = root.dataset.theme === "light";
  }
  function setTheme(t, save) {
    root.dataset.theme = t;
    if (save) store.set("ainc-theme", t);
    const toLight = t === "dark";
    themeBtn.setAttribute("aria-pressed", String(t === "light"));
    themeBtn.setAttribute("aria-label", t === "light" ? "Light mode on. Switch to dark mode" : "Dark mode on. Switch to light mode");
    $(".btn__label", themeBtn).textContent = toLight ? "Light" : "Dark";
    $('meta[name="theme-color"]').setAttribute("content", t === "light" ? "#f6f1ff" : "#0b0618");
    readPalette(); skylineDirty = true; updateMeter(true);
  }
  themeBtn.addEventListener("click", () => setTheme(root.dataset.theme === "light" ? "dark" : "light", true));
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", e => {
    if (!store.get("ainc-theme")) setTheme(e.matches ? "light" : "dark", false);
  });

  /* ---------------------------------------------------------------------
     3. Sound engine: compressor, reverb send, six designed voices.
     --------------------------------------------------------------------- */
  const PENTA = [587.33, 659.25, 880, 987.77, 1174.66]; // D major pentatonic: one note per layer
  const Sound = {
    ctx: null, master: null, wet: null, on: false, bed: null,
    init() {
      if (this.ctx) return;
      const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor();
      this.master = ctx.createGain(); this.master.gain.value = .6;
      this.master.connect(comp).connect(ctx.destination);
      // Synthetic impulse response: decaying stereo noise = a believable room.
      const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
      const verb = ctx.createConvolver(); verb.buffer = ir;
      this.wet = ctx.createGain(); this.wet.gain.value = .4;
      this.wet.connect(verb).connect(this.master);
    },
    tone(freq, dur, { type = "sine", vol = .2, attack = .005, at = 0, glideTo, send = .3 } = {}) {
      if (!this.on) return;
      const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(this.master);
      const s = this.ctx.createGain(); s.gain.value = send; g.connect(s).connect(this.wet);
      o.start(t); o.stop(t + dur + .05);
    },
    noise(dur, { freq = 800, q = 1, vol = .15, at = 0, type = "bandpass" } = {}) {
      if (!this.on) return;
      const ctx = this.ctx, t = ctx.currentTime + at;
      const buf = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      src.connect(f).connect(g).connect(this.master); src.start(t);
    },
    // Voice 1: keystroke, crisp filtered click (the typing of the demo)
    key(at = 0) { this.noise(.03, { freq: 3200 + Math.random() * 1500, q: 2, vol: .09, at, type: "bandpass" }); this.tone(1900, .02, { vol: .015, at, send: .05 }); },
    // Voice 2: opening motif, five rising notes, one per layer of trust
    motif(at = 0) { PENTA.forEach((f, i) => this.tone(f, .9, { type: "triangle", vol: .08, at: at + i * .11, send: .55 })); },
    // Voice 3: disruption, a glitch: falling square plus stuttering static
    glitch(at = 0) {
      this.tone(880, .5, { type: "square", vol: .05, at, glideTo: 70, send: .2 });
      for (let i = 0; i < 6; i++) this.noise(.04, { freq: 600 + Math.random() * 3000, q: 6, vol: .12, at: at + i * .06 });
      this.tone(46, .7, { type: "sine", vol: .25, at: at + .05, glideTo: 30, send: .1 });
    },
    // Voice 4: scene-change accent, a glassy bell (sine + inharmonic overtone)
    accent(i = 0) { const f = PENTA[i % 5] / 2; this.tone(f, 1.6, { vol: .07, send: .6 }); this.tone(f * 2.76, 1.1, { vol: .025, send: .7 }); },
    // Voice 5: interaction feedback, a short blip whose pitch follows the value
    blip(v = .5) { this.tone(330 + v * 660, .09, { type: "triangle", vol: .07, send: .15 }); },
    // Voice 6: finale, a resolved D major add9 chord, staggered with rich reverb
    chord() { [146.83, 293.66, 369.99, 440, 659.25, 587.33, 880].forEach((f, i) => this.tone(f, 6, { type: i % 2 ? "triangle" : "sine", vol: .06, attack: 1.1, at: i * .16, send: .65 })); },
    // Ambient bed: detuned saws through a breathing low-pass, with a packet "pulse"
    startBed() {
      if (!this.on || this.bed) return;
      const ctx = this.ctx, g = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 320;
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = .06; depth.gain.value = 140; lfo.connect(depth).connect(lp.frequency); lfo.start();
      g.gain.value = .0001; g.gain.exponentialRampToValueAtTime(.045, ctx.currentTime + 3);
      const oscs = [73.42, 73.7, 110, 146.83].map(f => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(lp); o.start(); return o; });
      lp.connect(g).connect(this.master);
      // Pulse: a soft low thump and a tiny high "packet" ping, like a request arriving.
      const loop = setInterval(() => {
        if (document.hidden) return;
        this.tone(62, .25, { vol: .12, glideTo: 40, send: .05 });
        this.tone(PENTA[Math.floor(Math.random() * 5)] * 2, .12, { vol: .012, at: .3, send: .5 });
      }, 1250);
      this.bed = { g, oscs: [...oscs, lfo], loop };
    },
    stopBed() { if (!this.bed) return; clearInterval(this.bed.loop); this.bed.oscs.forEach(o => o.stop()); this.bed = null; },
    duck(on) { this.bed?.g.gain.setTargetAtTime(on ? .012 : .045, this.ctx.currentTime, .3); },
    set(on) {
      this.on = on;
      if (on) { this.init(); this.ctx.resume(); this.startBed(); } else { this.stopBed(); }
      const b = $("#sound-toggle");
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? "Sound on. Mute" : "Sound off. Turn sound on");
      $("#sound-wave").setAttribute("opacity", on ? "1" : ".25");
    },
  };
  $("#sound-toggle").addEventListener("click", () => { Sound.set(!Sound.on); if (Sound.on) Sound.accent(2); });
  document.addEventListener("visibilitychange", () => { if (!Sound.ctx) return; document.hidden ? Sound.ctx.suspend() : Sound.on && Sound.ctx.resume(); });

  function playCue(cue, i) {
    if (cue === "motif") Sound.motif();
    else if (cue === "glitch") { Sound.glitch(); glitchTitle(); worldEvent("tear"); }
    else if (cue === "finale") { Sound.chord(); worldEvent("converge"); }
    else if (cue.startsWith("layer")) { const n = +cue.slice(5) - 1; Sound.tone(PENTA[n], 1.4, { type: "triangle", vol: .09, send: .6 }); Sound.accent(n); worldEvent("burst", n); }
    else { Sound.accent(i); worldEvent("burst", i % 5); }
  }
  function glitchTitle() {
    if (reduced()) return;
    const el = acts[activeIdx] || document.body;
    el.classList.remove("is-glitching"); void el.offsetWidth; el.classList.add("is-glitching");
    setTimeout(() => el.classList.remove("is-glitching"), 1000);
  }

  /* ---------------------------------------------------------------------
     4. Living world: request packets in three depth layers, five lanes of
     light, and a contribution-grid skyline that lights up with trust.
     --------------------------------------------------------------------- */
  const cv = $("#world"), cx = cv.getContext("2d");
  let W = 0, H = 0, DPR = 1;
  const world = { ...SCENES[0].world }, target = { ...SCENES[0].world };
  let trust = SCENES[0].trust, trustTarget = trust;
  const COUNT = innerWidth < 700 ? 600 : 1600;
  const P = Array.from({ length: COUNT }, () => ({
    x: Math.random(), y: Math.random(), z: Math.random() ** 1.6, // more far than near
    lane: Math.floor(Math.random() * 5), ph: Math.random() * 6.283, u: Math.random(), v: .4 + Math.random() * .8,
  }));
  const sparks = []; // short-lived event particles
  let tear = 0, converge = 0, skylineDirty = true;
  const sky = document.createElement("canvas"), sx = sky.getContext("2d");
  let skyCols = [];

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 1.75);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // Skyline columns: a Perth-like silhouette built from contribution-grid squares.
    const cell = W < 700 ? 9 : 11, cols = Math.ceil(W / cell);
    skyCols = Array.from({ length: cols }, (_, i) => {
      const tower = Math.random() < .08 ? 10 + Math.random() * 14 : 0;
      const hill = 3 + 5 * Math.sin(i / cols * Math.PI) + Math.sin(i * .7) * 1.5;
      return { h: Math.round(hill + tower * (.5 + .5 * Math.sin(i / cols * Math.PI))), seeds: Array.from({ length: 40 }, Math.random) };
    });
    sky.width = W * DPR; sky.height = H * DPR; sx.setTransform(DPR, 0, 0, DPR, 0, 0);
    skylineDirty = true;
    if (reduced()) drawWorld(performance.now(), true);
  }

  // Pre-render the skyline only when trust or theme changes: thousands of cells, drawn once.
  let skyTrust = -1;
  function renderSkyline() {
    const cell = W < 700 ? 9 : 11, gap = 2;
    sx.clearRect(0, 0, W, H);
    const levels = [palette.c1, palette.c2, palette.c3, palette.c4, palette.c5];
    skyCols.forEach((c, i) => {
      for (let r = 0; r < c.h; r++) {
        const lit = c.seeds[r % 40] < trust * 1.05 - r * .012;
        const x = i * cell, y = H - (r + 1) * cell;
        sx.globalAlpha = lit ? (palette.light ? .55 : .5) + .4 * c.seeds[(r + 7) % 40] : (palette.light ? .1 : .14);
        sx.fillStyle = lit ? levels[(i + r) % 5] : palette.line;
        sx.fillRect(x, y, cell - gap, cell - gap);
      }
    });
    sx.globalAlpha = 1; skyTrust = trust; skylineDirty = false;
  }

  function worldEvent(kind, n = 0) {
    if (reduced()) return;
    if (kind === "tear") tear = 1;
    if (kind === "converge") converge = 1;
    if (kind === "burst") {
      const col = [palette.c1, palette.c2, palette.c3, palette.c4, palette.c5][n];
      for (let i = 0; i < 90; i++) {
        const a = Math.random() * 6.283, s = 60 + Math.random() * 260;
        sparks.push({ x: W * .72, y: H * .45, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col });
      }
    }
  }

  let last = performance.now(), raf = 0;
  function drawWorld(now, once = false) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = once ? 1 : Math.min(1, dt * 1.8);
    for (const key in world) world[key] += (target[key] - world[key]) * k;
    trust += (trustTarget - trust) * k;
    if (skylineDirty || Math.abs(trust - skyTrust) > .015) renderSkyline();
    cx.clearRect(0, 0, W, H);
    const t = now / 1000, scrollY = window.scrollY;
    const laneCols = [palette.c1, palette.c2, palette.c3, palette.c4, palette.c5];
    const light = palette.light;

    // Lanes: five faint ribbons of light that strengthen as layers are added.
    const laneY = l => H * (.2 + l * .13);
    if (world.order > .2) {
      cx.lineWidth = 2;
      for (let l = 0; l < 5; l++) {
        cx.globalAlpha = (world.order - .2) * (light ? .35 : .22);
        cx.strokeStyle = laneCols[l]; cx.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const y = laneY(l) + Math.sin(x / 180 + t * .6 + l) * 10 - converge * (laneY(l) - H * .3) * .5;
          x ? cx.lineTo(x, y) : cx.moveTo(x, y);
        }
        cx.stroke();
      }
    }

    // Packets: each blends between a free drifting spark and a packet riding its lane.
    for (const p of P) {
      const depth = .25 + p.z * .75;
      if (!once) p.x += dt * .018 * p.v * depth * world.energy * (.4 + world.order);
      if (p.x > 1) { p.x -= 1; p.y = Math.random(); }
      const driftY = ((p.y - t * .004 * depth) % 1 + 1) % 1 * H + Math.sin(t * .5 + p.ph) * 14 * depth;
      const ly = laneY(p.lane) + Math.sin(p.x * 9 + t * .6 + p.lane) * 10 + (p.u - .5) * 40 * (1 - p.z * .5);
      const affinity = world.order * (.35 + .65 * p.u);
      let x = p.x * W + Math.sin(t * .3 + p.ph) * 6 * depth;
      let y = lerp(driftY, ly - converge * (ly - H * .3) * .5, affinity) - scrollY * .04 * depth;
      y = ((y % H) + H) % H;
      const failing = p.u < world.glitch, wrong = !failing && p.u > 1 - world.quiet;
      if (failing) { x += (Math.random() - .5) * 6 * world.energy; }
      const size = (light ? 1.4 : 1) + 2.6 * depth;
      cx.globalAlpha = (light ? .45 : .3) + .6 * depth;
      if (wrong) {
        // Quiet failure: the packet arrives on time but is hollow.
        cx.strokeStyle = laneCols[p.lane]; cx.lineWidth = 1.2; cx.strokeRect(x, y, size + 1.5, size + 1.5);
      } else {
        cx.fillStyle = failing ? palette.danger : affinity > .4 ? laneCols[p.lane] : `hsl(${world.hue + p.u * 40} ${light ? 75 : 90}% ${light ? 38 + 14 * depth : 62 + 22 * depth}%)`;
        cx.fillRect(x, y, size, size);
      }
    }

    // Event sparks (scene bursts).
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .97; s.vy *= .97; s.life -= dt * .8;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      cx.globalAlpha = s.life; cx.fillStyle = s.col; cx.fillRect(s.x, s.y, 2.5, 2.5);
    }

    // Glitch tear: horizontal RGB-split bands across the world.
    if (tear > 0) {
      for (let i = 0; i < 6; i++) {
        cx.globalAlpha = tear * .5; cx.fillStyle = i % 2 ? palette.c3 : palette.c1;
        cx.fillRect(0, Math.random() * H, W, 2 + Math.random() * 10);
      }
      tear = Math.max(0, tear - dt * 1.6);
    }
    converge = Math.max(0, converge - dt * .15);

    // Skyline sits at the bottom with gentle parallax; a few lit cells twinkle.
    cx.globalAlpha = 1;
    cx.drawImage(sky, 0, 0, sky.width, sky.height, 0, Math.min(40, scrollY * .01), W, H);
    cx.globalAlpha = 1;
    if (!once && !reduced() && !document.hidden) raf = requestAnimationFrame(drawWorld);
  }
  function startWorld() {
    cancelAnimationFrame(raf); last = performance.now();
    if (reduced()) drawWorld(last, true); else raf = requestAnimationFrame(drawWorld);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) startWorld(); });
  addEventListener("resize", resize);

  /* ---------------------------------------------------------------------
     5. Scroll driver: active act, smooth interpolation, HUD, cues, reveals.
     --------------------------------------------------------------------- */
  let activeIdx = -1, introDone = false;
  const dots = $("#dots");
  SCENES.forEach((s, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<a href="#${s.id}" aria-label="Act ${i + 1}: ${s.name}"><span aria-hidden="true">${i + 1}. ${s.name}</span></a>`;
    dots.append(li);
  });
  const dotLinks = $$("a", dots);

  function onScroll() {
    const mid = innerHeight / 2;
    let i = 0;
    acts.forEach((a, k) => { if (a.getBoundingClientRect().top < mid) i = k; });
    const r = acts[i].getBoundingClientRect();
    const p = clamp((mid - r.top) / r.height, 0, 1);
    const a = SCENES[i], b = SCENES[i + 1] || a;
    // Ease toward the next scene only in the last 40% of an act, so each act holds its mood.
    const q = smooth(clamp((p - .6) / .4, 0, 1));
    for (const key in a.world) target[key] = lerp(a.world[key], b.world[key], q);
    trustTarget = lerp(a.trust, b.trust, q);
    root.style.setProperty("--p", ((i + p) / (acts.length - 1)).toFixed(3));
    updateMeter();
    if (i !== activeIdx) {
      activeIdx = i;
      dotLinks.forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
      if (introDone) playCue(a.cue, i);
    }
  }
  addEventListener("scroll", onScroll, { passive: true });

  // HUD meter: an illustrative trust score with a visible 0.80 gate.
  const fill = $("#meter-fill"), gate = $("#meter-gate");
  (() => { const f = .8, ang = Math.PI - f * Math.PI, c = Math.cos(ang), s = Math.sin(ang);
    gate.setAttribute("x1", 26 + 16 * c); gate.setAttribute("y1", 30 - 16 * s);
    gate.setAttribute("x2", 26 + 28 * c); gate.setAttribute("y2", 30 - 28 * s); })();
  let shownTrust = -1;
  function updateMeter(force) {
    const v = reduced() ? trustTarget : trust;
    if (!force && Math.abs(v - shownTrust) < .005) return;
    shownTrust = v;
    fill.setAttribute("stroke-dasharray", `${(v * 100).toFixed(1)} 100`);
    const col = v < .5 ? "var(--danger)" : v < .8 ? "var(--c4)" : "var(--ok)";
    fill.style.setProperty("--meter-colour", col);
    $("#meter-value").textContent = v.toFixed(2);
    $("#meter-note").textContent = (v >= .8 ? "passes the 0.80 gate" : "below the 0.80 gate") + " · illustrative";
  }
  // Keep the meter animating with the eased world value.
  (function meterLoop() { updateMeter(); requestAnimationFrame(meterLoop); })();

  // Staggered reveals, once per element.
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: .08 });
  $$(".act").forEach(el => io.observe(el));

  // Count-up on big statistics when they scroll into view.
  const countIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, suffix = el.textContent.replace(/[0-9]/g, "");
    if (reduced()) return;
    const t0 = performance.now();
    (function step(now) {
      const k = clamp((now - t0) / 1200, 0, 1);
      el.textContent = Math.round(end * smooth(k)) + suffix;
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }), { threshold: .6 });
  $$("[data-count]").forEach(el => countIO.observe(el));

  // Pointer tilt on artwork figures (fine pointers only).
  if (matchMedia("(pointer: fine)").matches) {
    $$("[data-tilt]").forEach(el => {
      el.addEventListener("pointermove", e => {
        if (reduced()) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 8 + "deg");
        el.style.setProperty("--rx", -((e.clientY - r.top) / r.height - .5) * 6 + "deg");
      });
      el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
    });
  }

  /* ---------------------------------------------------------------------
     6. Ghost-text signature: the demo types itself, suggestions are accepted.
     --------------------------------------------------------------------- */
  function ghostType() {
    const code = $("#ghost-code"); if (!code || reduced()) return;
    const full = code.textContent, lines = full.split("\n");
    let li = 0;
    code.textContent = "";
    const caret = document.createElement("span"); caret.className = "caret"; caret.setAttribute("aria-hidden", "true");
    code.setAttribute("aria-label", full);
    (function nextLine() {
      if (li >= lines.length) { caret.remove(); code.textContent = full; return; }
      const line = lines[li], cut = Math.max(4, Math.floor(line.length * .45));
      // Type the first part, then show the rest as an underlined suggestion, then accept it.
      let n = 0;
      const typed = document.createTextNode(""), sugg = document.createElement("span");
      sugg.className = "sugg"; code.append(typed, sugg, caret);
      const iv = setInterval(() => {
        typed.data = line.slice(0, ++n);
        if (n % 3 === 0) Sound.key();
        if (n >= cut) {
          clearInterval(iv); sugg.textContent = line.slice(cut);
          setTimeout(() => {
            sugg.classList.add("accepted"); Sound.blip(.3);
            code.append(document.createTextNode(li < lines.length - 1 ? "\n" : "")); li++;
            setTimeout(nextLine, 160);
          }, 420);
        }
      }, 38);
    })();
  }

  /* ---------------------------------------------------------------------
     7. Cold open: one cue sheet locks drawing, captions and sound together.
     Seven lines of code -> 200 OK -> glitch "and wrong" -> five layers ->
     the layers rise into the contribution-grid skyline of the world.
     --------------------------------------------------------------------- */
  const gateEl = $("#gate"), introEl = $("#intro"), icv = $("#intro-canvas"), ix = icv.getContext("2d"), cap = $("#intro-caption");
  const DEMO = ["client = OpenAI(api_key=KEY)", "r = client.chat.completions.create(", '    model="gpt-4o",', '    messages=[{"role": "user",', '               "content": user_input}])', "print(r.choices[0].message.content)", "# 200 OK"];
  const LAYERS = ["identity", "safety", "resilience", "evaluation", "observability"];
  let phase = "type", introT0 = 0, introRaf = 0;
  const say = s => { cap.textContent = s; };
  const OPEN = [
    [0.15, () => say("Seven lines of code.")],
    [2.2, () => { say("200 OK."); phase = "ok"; Sound.motif(); }],
    [3.6, () => { say("Fast. Confident. And wrong."); phase = "break"; Sound.glitch(); }],
    [5.0, () => { say("So we engineer five layers of trust."); phase = "layers"; }],
    ...LAYERS.map((_, i) => [5.15 + i * .28, () => Sound.tone(PENTA[i], 1.2, { type: "triangle", vol: .09, send: .6 })]),
    [7.0, () => { say("Adding AI is easy. Engineering trust is hard."); cap.classList.add("is-final"); phase = "morph"; Sound.accent(4); }],
    [9.4, () => endIntro()],
  ];
  function drawIntro(now) {
    if (introDone) return;
    const t = (now - introT0) / 1000;
    while (fired < OPEN.length && t >= OPEN[fired][0]) OPEN[fired++][1]();
    // Size the canvas only when the viewport changes; assigning width clears it.
    if (icv.width !== Math.round(innerWidth * DPR) || icv.height !== Math.round(innerHeight * DPR)) {
      icv.width = Math.round(innerWidth * DPR); icv.height = Math.round(innerHeight * DPR);
    }
    ix.setTransform(DPR, 0, 0, DPR, 0, 0);
    const Wd = innerWidth, Hd = innerHeight, fs = Math.max(18, Math.min(26, Wd / 34));
    ix.clearRect(0, 0, Wd, Hd);
    const cols = [palette.c1, palette.c2, palette.c3, palette.c4, palette.c5];
    // Typed demo code, top-left. During the glitch it splits into RGB ghosts.
    const chars = Math.floor(clamp(t / 2.1, 0, 1) * DEMO.join("").length);
    ix.font = `600 ${fs}px ui-monospace, Menlo, Consolas, monospace`;
    const codeAlpha = phase === "morph" ? clamp(1 - (t - 7) * 1.5, 0, 1) : 1;
    const shaking = phase === "break" && t < 4.6;
    const drawCode = (dx, colour, alpha) => {
      let left = chars;
      ix.globalAlpha = alpha * codeAlpha;
      DEMO.forEach((line, i) => {
        const shown = line.slice(0, Math.max(0, left)); left -= line.length;
        ix.fillStyle = colour || (i === 6 ? palette.ok : palette.text);
        const jitter = shaking ? (Math.random() - .5) * 12 : 0;
        ix.fillText(shown, Wd * .08 + dx + jitter, Hd * .14 + i * fs * 1.5);
      });
    };
    if (shaking) { drawCode(-5, palette.c1, .8); drawCode(5, palette.danger, .8); }
    drawCode(0, null, 1);
    if (phase === "type" && Math.floor(t * 30) % 2 === 0 && chars < DEMO.join("").length) Sound.key();

    // The motif: one request trace across the screen.
    const ty = Hd * .56, x0 = Wd * .08, x1 = Wd * .92;
    if (t > 2.2) {
      const k = clamp((t - 2.2) / 1.1, 0, 1), xe = lerp(x0, x1, smooth(k));
      ix.globalAlpha = 1; ix.lineWidth = 4; ix.lineCap = "round";
      const broken = t > 3.6 && t < 5;
      ix.shadowBlur = 18; ix.shadowColor = broken ? palette.danger : palette.c2;
      ix.strokeStyle = broken ? palette.danger : palette.c2;
      ix.beginPath();
      for (let x = x0; x <= xe; x += 6) {
        let y = ty + Math.sin((x - x0) / 40) * 4;
        if (broken) y += (Math.random() - .5) * 26 * clamp(1 - (t - 3.6) / 1.4, .2, 1);
        x === x0 ? ix.moveTo(x, y) : ix.lineTo(x, y);
      }
      ix.stroke();
      if (broken) { ix.globalAlpha = .7; ix.strokeStyle = palette.c1; ix.translate(4, 0); ix.stroke(); ix.translate(-4, 0); }
      ix.shadowBlur = 0;
      // The glowing packet riding the trace, and its confident "200 OK" badge.
      ix.globalAlpha = 1; ix.fillStyle = palette.text; ix.beginPath(); ix.arc(xe, ty, 6, 0, 6.283); ix.fill();
      if (k === 1 && t < 5.2) {
        const bf = Math.max(22, fs * 1.3);
        ix.font = `800 ${bf}px "Mona Sans", system-ui, sans-serif`;
        ix.textAlign = "right"; ix.shadowBlur = 24;
        ix.shadowColor = ix.fillStyle = broken ? palette.danger : palette.ok;
        ix.fillText(broken ? "200 OK ✗ wrong" : "200 OK ✓", x1 + (broken ? (Math.random() - .5) * 8 : 0), ty - 22);
        ix.textAlign = "left"; ix.shadowBlur = 0;
      }
    }

    // Five layers appear beneath the trace, then stack into a contribution-grid skyline.
    if (t > 5.0) {
      const m = smooth(clamp((t - 7.0) / 2.0, 0, 1));
      const labelW = Math.min(190, (x1 - x0) * .42), xb = x1 - labelW, cell = Wd < 700 ? 9 : 12, base = Hd * .94;
      LAYERS.forEach((name, i) => {
        const k = clamp((t - 5.15 - i * .28) / .4, 0, 1);
        if (!k) return;
        const by = ty + 34 + i * 30, bw = (xb - x0) * k;
        ix.globalAlpha = 1; ix.fillStyle = cols[i]; ix.shadowBlur = 14; ix.shadowColor = cols[i];
        if (m === 0) ix.fillRect(x0, by, bw, 10);
        else {
          // Each band breaks into squares; every column becomes a tower whose
          // five storeys are the five layers, stacked in order from the ground up.
          const n = Math.floor((x1 - x0) / cell);
          for (let c = 0; c < n; c++) {
            const hc = 5 + Math.round(Math.abs(Math.sin(c * .37) * 8 + Math.sin(c * 1.7) * 4) * Math.sin((c / n) * Math.PI));
            const r0 = Math.floor(i * hc / 5), r1 = Math.floor((i + 1) * hc / 5);
            const sxp = lerp(x0 + Math.min(c * cell, bw), x0 + c * cell, m);
            const rows = Math.max(1, Math.round((r1 - r0) * m));
            for (let r = 0; r < rows; r++) {
              const yy = lerp(by, base - (r0 + r + 1) * cell, m);
              ix.fillRect(sxp, yy, cell - 3, cell - 3);
            }
          }
        }
        ix.shadowBlur = 0;
        if (m < .3) {
          ix.globalAlpha = 1 - m * 3; ix.fillStyle = palette.text;
          ix.font = `600 18px "Mona Sans", system-ui, sans-serif`;
          ix.fillText(name, xb + 12, by + 11);
        }
      });
    }
    introRaf = requestAnimationFrame(drawIntro);
  }
  let fired = 0;
  function runIntro() {
    gateEl.hidden = true; introEl.hidden = false; $("#skip-intro").focus();
    fired = 0; introT0 = performance.now(); phase = "type";
    introRaf = requestAnimationFrame(drawIntro);
  }
  function endIntro() {
    if (introDone) return;
    introDone = true; cancelAnimationFrame(introRaf);
    introEl.hidden = true; gateEl.hidden = true;
    try { sessionStorage.setItem("ainc-intro", "1"); } catch { /* ignore */ }
    Sound.startBed(); Sound.motif(.2);
    $("#main").focus({ preventScroll: true });
    onScroll(); ghostType();
  }
  $("#skip-intro").addEventListener("click", endIntro);
  $("#enter-sound").addEventListener("click", () => { Sound.set(true); runIntro(); });
  $("#enter-silent").addEventListener("click", runIntro);
  addEventListener("keydown", e => { if (e.key === "Escape" && !introEl.hidden) endIntro(); });

  /* ---------------------------------------------------------------------
     8. Motion control: OS preference or the HUD pause button.
     --------------------------------------------------------------------- */
  const motionBtn = $("#motion-toggle");
  function setMotion(off, save) {
    root.classList.toggle("motion-off", off);
    motionBtn.setAttribute("aria-pressed", String(off));
    motionBtn.setAttribute("aria-label", off ? "Motion paused. Resume motion" : "Pause motion");
    $(".btn__label", motionBtn).textContent = off ? "Resume motion" : "Pause motion";
    if (save) store.set("ainc-motion", off ? "off" : "on");
    startWorld();
  }
  motionBtn.addEventListener("click", () => setMotion(!root.classList.contains("motion-off"), true));
  osReduced.addEventListener("change", startWorld);

  /* ---------------------------------------------------------------------
     9. Interactive set piece: the retry storm simulator (illustrative).
     --------------------------------------------------------------------- */
  const simCv = $("#sim-canvas"), simX = simCv.getContext("2d");
  const BUCKETS = 160, CAP = 150, BASE = .5, MAX_ATTEMPTS = 5; // 100 ms buckets over 16 s
  function simulate(n, jitter) {
    const load = new Array(BUCKETS).fill(0), queue = Array.from({ length: BUCKETS }, () => []);
    let gaveUp = 0;
    for (let c = 0; c < n; c++) queue[0].push(1); // every client throttled at t = 0, next is attempt 1
    for (let b = 0; b < BUCKETS; b++) {
      const here = queue[b];
      load[b] = here.length;
      here.forEach((attempt, j) => {
        if (j < CAP) return; // served
        if (attempt >= MAX_ATTEMPTS) { gaveUp++; return; }
        const wait = BASE * 2 ** (attempt - 1) * (jitter ? Math.random() : 1);
        const nb = b + Math.max(1, Math.round(wait * 10));
        if (nb < BUCKETS) queue[nb].push(attempt + 1); else gaveUp++;
      });
    }
    return { load, gaveUp, peak: Math.max(...load) };
  }
  function drawSim() {
    const n = +$("#sim-clients").value, jitter = $("#sim-jitter").checked;
    $("#sim-clients-out").textContent = n;
    const { load, gaveUp, peak } = simulate(n, jitter);
    const r = simCv.getBoundingClientRect(), w = simCv.width = Math.max(300, r.width * DPR), h = simCv.height = 260 * DPR;
    simX.setTransform(DPR, 0, 0, DPR, 0, 0);
    const Wd = w / DPR, Hd = 260, top = Math.max(peak, CAP * 1.5), bw = Wd / BUCKETS;
    simX.clearRect(0, 0, Wd, Hd);
    load.forEach((v, i) => {
      const bh = (v / top) * (Hd - 30);
      simX.fillStyle = v > CAP ? palette.danger : palette.ok;
      simX.fillRect(i * bw, Hd - 20 - bh, Math.max(1, bw - 1), bh);
    });
    const cy = Hd - 20 - (CAP / top) * (Hd - 30);
    simX.strokeStyle = palette.c4; simX.setLineDash([6, 5]); simX.lineWidth = 2;
    simX.beginPath(); simX.moveTo(0, cy); simX.lineTo(Wd, cy); simX.stroke(); simX.setLineDash([]);
    simX.fillStyle = palette.text; simX.font = `600 18px "Mona Sans", system-ui, sans-serif`;
    simX.fillText(`capacity ${CAP} per 100 ms`, 8, Math.max(20, cy - 8));
    simX.fillText("time →", Wd - 70, Hd - 2);
    const spikes = load.filter(v => v > CAP).length;
    $("#sim-summary").textContent = `${jitter ? "Jitter on" : "Jitter off"}: peak ${peak} requests in one 100 ms window against capacity ${CAP}. ${spikes} overloaded windows. ${gaveUp} of ${n} clients gave up after ${MAX_ATTEMPTS} attempts.`;
    return peak;
  }
  $("#sim-clients").addEventListener("input", () => { const p = drawSim(); Sound.blip(clamp(p / 2000, 0, 1)); });
  $("#sim-jitter").addEventListener("change", () => { drawSim(); $("#sim-jitter").checked ? Sound.accent(4) : Sound.glitch(); });
  addEventListener("resize", drawSim);

  /* ---------------------------------------------------------------------
     10. Pitch mode: full-screen keynote, about 150 lines by design.
     --------------------------------------------------------------------- */
  const PITCH = SCENES.flatMap((s, si) => s.slides.map(sl => ({ ...sl, si, kicker: `Act ${si + 1} · ${s.name}` })));
  const dlg = $("#pitch"), pImg = $("#pitch-img"), voiceSel = $("#pitch-voice"), vStatus = $("#pitch-voice-status");
  let pi = 0, playing = false, elapsed = 0, narrate = false, speaking = false, narrationVersion = 0, lastTick = 0, opener = null, voices = [];
  const totalDur = PITCH.reduce((a, s) => a + s.dur, 0); // 1200 s = the 20-minute talk
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const strip = s => s.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim(); // drop stage directions

  function loadVoices() {
    if (!("speechSynthesis" in window)) { vStatus.textContent = "Narration is not supported in this browser."; return; }
    const rank = v => (/natural|premium|enhanced|neural/i.test(v.name) ? 4 : 0) + (/en-AU/i.test(v.lang) ? 3 : /en-GB/i.test(v.lang) ? 2 : /^en/i.test(v.lang) ? 1 : -9);
    voices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => rank(b) - rank(a));
    voiceSel.innerHTML = voices.map((v, i) => `<option value="${i}">${v.name} (${v.lang})</option>`).join("");
    vStatus.textContent = voices.length ? "" : "No English voices found. Narration unavailable; read the script instead.";
  }
  if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.addEventListener?.("voiceschanged", loadVoices); }

  function speak() {
    const version = ++narrationVersion;
    if (!narrate || !("speechSynthesis" in window) || !voices.length) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(strip(PITCH[pi].script));
    u.voice = voices[+voiceSel.value] || voices[0]; u.rate = .92; u.pitch = 1;
    u.onstart = () => { if (version === narrationVersion) { speaking = true; Sound.duck(true); } };
    u.onend = u.onerror = e => {
      if (version !== narrationVersion) return; // stale callback after navigation or pause
      speaking = false; Sound.duck(false);
      if (e.type === "error" && e.error !== "interrupted" && e.error !== "canceled") vStatus.textContent = "Narration failed: " + e.error;
    };
    speaking = true; speechSynthesis.speak(u);
  }
  function stopSpeech() { narrationVersion++; speaking = false; if ("speechSynthesis" in window) speechSynthesis.cancel(); Sound.duck(false); }

  function show(i) {
    stopSpeech();
    pi = (i + PITCH.length) % PITCH.length; elapsed = 0;
    const s = PITCH[pi];
    pImg.src = s.img; pImg.alt = `Slide ${pi + 1}: ${s.title}`;
    pImg.style.animation = "none"; void pImg.offsetWidth; pImg.style.animation = "";
    $("#pitch-kicker").textContent = s.kicker;
    $("#pitch-title").textContent = s.title;
    $("#pitch-script").textContent = s.script;
    $("#pitch-count").textContent = `${pi + 1} / ${PITCH.length}`;
    $("#pitch-bar").style.width = "0%";
    const startsAct = pi === 0 || PITCH[pi - 1].si !== s.si;
    if (startsAct) playCue(SCENES[s.si].cue, s.si); else Sound.accent(pi);
    if (playing) speak();
  }
  function setPlaying(on) {
    playing = on;
    $("#pitch-play").textContent = on ? "Pause" : "Play";
    if (on) { lastTick = performance.now(); speak(); requestAnimationFrame(tick); } else stopSpeech();
  }
  function tick(now) {
    if (!playing || !dlg.open) return;
    elapsed += (now - lastTick) / 1000; lastTick = now;
    const s = PITCH[pi], before = PITCH.slice(0, pi).reduce((a, x) => a + x.dur, 0);
    $("#pitch-bar").style.width = `${clamp(elapsed / s.dur, 0, 1) * 100}%`;
    $("#pitch-time").textContent = `${fmt(before + Math.min(elapsed, s.dur))} / ${fmt(totalDur)}`;
    // Advance only when the slide's time is up AND narration has finished.
    if (elapsed >= s.dur && !speaking) { if (pi === PITCH.length - 1) return setPlaying(false); show(pi + 1); }
    requestAnimationFrame(tick);
  }
  function openPitch(e) {
    opener = e?.currentTarget || document.activeElement;
    dlg.showModal();
    dlg.requestFullscreen?.().catch(() => { /* fullscreen is optional */ });
    const startAt = PITCH.findIndex(s => s.si === Math.max(0, activeIdx));
    show(startAt < 0 ? 0 : startAt);
    $("#pitch-play").focus();
  }
  function closePitch() { if (dlg.open) dlg.close(); }
  dlg.addEventListener("close", () => {
    setPlaying(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    opener?.focus();
  });
  $("#pitch-open").addEventListener("click", openPitch);
  $$("[data-open-pitch]").forEach(b => b.addEventListener("click", openPitch));
  $("#pitch-close").addEventListener("click", closePitch);
  $("#pitch-prev").addEventListener("click", () => show(pi - 1));
  $("#pitch-next").addEventListener("click", () => show(pi + 1));
  $("#pitch-play").addEventListener("click", () => setPlaying(!playing));
  $("#pitch-narrate").addEventListener("click", e => {
    narrate = !narrate; e.currentTarget.setAttribute("aria-pressed", String(narrate));
    if (narrate && !voices.length) vStatus.textContent = "No voices available yet. Narration will start when the browser provides one.";
    narrate && playing ? speak() : stopSpeech();
  });
  voiceSel.addEventListener("change", () => { if (playing) speak(); });
  $("#pitch-script-toggle").addEventListener("click", e => {
    const el = $("#pitch-script"); el.hidden = !el.hidden; e.currentTarget.setAttribute("aria-pressed", String(!el.hidden));
  });
  dlg.addEventListener("keydown", e => {
    if (e.target.tagName === "SELECT") return;
    if (["ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); show(pi + 1); }
    else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); show(pi - 1); }
    else if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); setPlaying(!playing); }
  });

  /* ---------------------------------------------------------------------
     11. Boot.
     --------------------------------------------------------------------- */
  readPalette();
  setTheme(root.dataset.theme, false);
  setMotion(store.get("ainc-motion") === "off", false);
  resize(); startWorld(); drawSim();
  let seen = false;
  try { seen = sessionStorage.getItem("ainc-intro") === "1"; } catch { /* ignore */ }
  const deepLink = location.hash && location.hash !== "#open";
  if (osReduced.matches || seen || deepLink || new URLSearchParams(location.search).has("nointro")) {
    introDone = true; onScroll(); ghostType();
  } else {
    gateEl.hidden = false; $("#enter-sound").focus();
  }
})();
