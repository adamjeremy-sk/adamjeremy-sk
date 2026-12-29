/* The desktop: windows, the terminal, the looks, and the small programs. */
{
  const root = document.documentElement, $ = id => document.getElementById(id), all = (s, e = document) => [...e.querySelectorAll(s)];
  const phone = matchMedia("(max-width: 760px)"), night = matchMedia("(prefers-color-scheme: dark)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const born = Date.now(), hhmm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  const keep = { get: k => { try { return localStorage.getItem("aj-" + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem("aj-" + k, v); } catch { /* fine without */ } } };

  /* ---- Windows ---- */
  const wins = Object.fromEntries(all(".win").map(w => [w.id.slice(2), w])), placed = {}, onopen = {}, onclose = {};
  const spots = { terminal: [0.03, 0.31], vermilion: [0.2, 0.09], film: [0.14, 0.07], weather: [0.3, 0.13], pcmon: [0.58, 0.1], tranes: [0.36, 0.16], gate: [0.42, 0.12], guides: [0.32, 0.1], contact: [0.34, 0.12], looks: [0.4, 0.2] };
  let z = 20;
  const isOpen = id => !wins[id].hidden, openOnes = () => Object.keys(wins).filter(isOpen);
  function front(id) {
    all(".win.front").forEach(w => w.classList.remove("front"));
    wins[id].style.zIndex = phone.matches ? 850 + ++z : ++z; wins[id].classList.add("front");
  }
  function open(id, focus = true) {
    const w = wins[id], was = isOpen(id);
    if (!was) {
      w.hidden = false; w.classList.remove("new"); void w.offsetWidth; w.classList.add("new");
      if (!placed[id]) {
        const [x, y] = spots[id]; placed[id] = true;
        w.style.left = Math.max(12, Math.min(innerWidth * x, innerWidth - w.offsetWidth - 16)) + "px";
        w.style.top = Math.max(50, id === "terminal" ? Math.min(document.querySelector(".words").getBoundingClientRect().bottom + 22, innerHeight - 460) : innerHeight * y) + "px";
        w.style.maxHeight = Math.max(260, innerHeight - w.offsetTop - 118) + "px";
      }
      onopen[id]?.();
    }
    front(id); dock();
    if (focus && !(phone.matches && id === "terminal")) (id === "terminal" ? $("cmd") : id === "tranes" ? $("game") : w.querySelector(".shut")).focus({ preventScroll: true });
  }
  function shut(id) { wins[id].hidden = true; onclose[id]?.(); dock(); const last = openOnes().sort((a, b) => wins[b].style.zIndex - wins[a].style.zIndex)[0]; if (last) front(last); all(`[data-app="${id}"]`)[0]?.focus({ preventScroll: true }); }
  const dock = () => all("[data-app]").forEach(b => { b.dataset.open = isOpen(b.dataset.app); b.setAttribute("aria-expanded", isOpen(b.dataset.app)); });
  for (const [id, w] of Object.entries(wins)) {
    w.hidden = true;
    const bar = w.querySelector("header");
    w.addEventListener("pointerdown", () => isOpen(id) && front(id));
    w.querySelector(".shut").addEventListener("click", () => shut(id));
    w.querySelector(".grow").addEventListener("click", () => w.classList.toggle("max"));
    bar.addEventListener("dblclick", e => e.target.closest("button") || w.classList.toggle("max"));
    bar.addEventListener("pointerdown", e => {
      if (phone.matches || e.target.closest("button") || w.classList.contains("max")) return;
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      bar.setPointerCapture(e.pointerId); bar.style.cursor = "grabbing";
      const move = v => { w.style.left = Math.max(80 - r.width, Math.min(innerWidth - 80, v.clientX - dx)) + "px"; w.style.top = Math.max(38, Math.min(innerHeight - 60, v.clientY - dy)) + "px"; };
      const stop = () => { bar.removeEventListener("pointermove", move); bar.style.cursor = ""; };
      bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", stop, { once: true }); bar.addEventListener("pointercancel", stop, { once: true });
    });
  }
  /* Every window can be drawn larger or smaller by its edges and corners. */
  for (const w of Object.values(wins)) for (const side of ["n", "s", "w", "e", "nw", "ne", "sw", "se"]) {
    const edge = document.createElement("i"); edge.className = "edge " + side; w.append(edge);
    edge.addEventListener("pointerdown", e => {
      if (phone.matches || e.button) return;
      e.preventDefault(); edge.setPointerCapture(e.pointerId);
      const r = w.getBoundingClientRect(), x = e.clientX, y = e.clientY, fit = (v, low, high) => Math.max(low, Math.min(high, v));
      const floor = Math.max(y, document.querySelector(".dock").getBoundingClientRect().top);
      const move = v => {
        const dx = fit(v.clientX, 0, innerWidth) - x, dy = fit(v.clientY, side.includes("n") ? 38 + y - r.top : 0, floor) - y;
        if (/[we]/.test(side)) {
          const wide = Math.max(300, side.includes("w") ? r.width - dx : r.width + dx);
          w.style.width = wide + "px"; if (side.includes("w")) w.style.left = r.right - wide + "px";
        }
        if (/[ns]/.test(side)) {
          const high = Math.max(170, side.includes("n") ? r.height - dy : r.height + dy);
          w.style.height = high + "px"; w.style.maxHeight = "none"; w.classList.add("sized"); if (side.includes("n")) w.style.top = r.bottom - high + "px";
        }
      };
      const stop = () => edge.removeEventListener("pointermove", move);
      edge.addEventListener("pointermove", move); edge.addEventListener("pointerup", stop, { once: true }); edge.addEventListener("pointercancel", stop, { once: true });
    });
  }
  all("[data-app]").forEach(b => b.addEventListener("click", () => {
    const id = b.dataset.app;
    isOpen(id) && wins[id].classList.contains("front") && !phone.matches ? shut(id) : open(id);
  }));
  addEventListener("keydown", e => { if (e.key === "Escape") { const f = document.querySelector(".win.front:not([hidden])"); if (f) shut(f.id.slice(2)); } });
  all("[role=tablist]").forEach(list => {
    const tabs = all("[role=tab]", list), pick = (t, focus) => {
      tabs.forEach(o => { const on = o === t; o.setAttribute("aria-selected", on); o.tabIndex = on ? 0 : -1; $(o.getAttribute("aria-controls")).hidden = !on; });
      if (focus) { t.focus(); }
    };
    tabs.forEach((t, i) => { t.addEventListener("click", () => pick(t)); t.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) pick(tabs[(i + d + tabs.length) % tabs.length], true); }); });
    pick(tabs[0]);
  });

  /* ---- Looks ---- */
  const LOOKS = { gtk: "GTK", classic: "Classic", terminal: "Terminal" }, MODES = ["system", "light", "dark", "sky"];
  let look = LOOKS[keep.get("look")] ? keep.get("look") : "gtk", mode = MODES.includes(keep.get("mode")) ? keep.get("mode") : "system", up = true;
  function dress() {
    const dark = mode === "dark" || (mode === "system" && night.matches) || (mode === "sky" && !up);
    root.dataset.look = look; root.dataset.scheme = dark ? "dark" : "light";
    $("bar-look").textContent = "Look: " + LOOKS[look];
    all("[data-look-is]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lookIs === look));
    all("[data-mode-is]").forEach(b => b.setAttribute("aria-pressed", b.dataset.modeIs === mode));
    all("[data-shot]").forEach(i => { const src = `images/${i.dataset.shot}${i.dataset.shot === "editor" && look === "classic" ? "-classic" : ""}-${dark ? "dark" : "light"}.webp`; if (i.getAttribute("src") !== src) i.src = src; });
  }
  const setLook = v => { look = v; keep.set("look", v); dress(); }, setMode = v => { mode = v; keep.set("mode", v); dress(); };
  all("[data-look-is]").forEach(b => b.addEventListener("click", () => setLook(b.dataset.lookIs)));
  all("[data-mode-is]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.modeIs)));
  $("bar-look").addEventListener("click", () => { const k = Object.keys(LOOKS); setLook(k[(k.indexOf(look) + 1) % k.length]); });
  night.addEventListener("change", dress);

  /* ---- The sky ---- */
  let playing = 0;
  function play() {
    if (playing) return stopDay();
    let from = Sky.state().minute, t0 = performance.now(); $("sky-play").textContent = "Stop";
    const step = t => { const p = (t - t0) / 24000; if (p >= 1) { stopDay(); return Sky.now(); } Sky.set(from + p * 1440); playing = requestAnimationFrame(step); };
    playing = requestAnimationFrame(step);
  }
  function stopDay() { cancelAnimationFrame(playing); playing = 0; $("sky-play").textContent = "Play a day"; }
  $("sky-play").addEventListener("click", play);
  $("sky-now").addEventListener("click", () => { stopDay(); Sky.now(); });
  $("sky-slide").addEventListener("input", e => { stopDay(); Sky.set(+e.target.value); });
  Sky.start();
  Sky.onchange(s => {
    $("bar-time").textContent = `${hhmm(s.minute)}${phone.matches ? "" : " in Saskatchewan"}, ${s.phase}`; $("sky-time").textContent = hhmm(s.minute);
    $("sky-say").textContent = `${s.phase[0].toUpperCase() + s.phase.slice(1)}${s.moonUp ? `, Moon up, ${s.moon}% lit` : ""}`;
    if (document.activeElement !== $("sky-slide") || s.live || playing) $("sky-slide").value = s.minute;
    if (up !== s.alt > 0) { up = s.alt > 0; if (mode === "sky") dress(); }
  });
  dress();

  const gaze = on => { document.body.classList.toggle("gazing", on); Sky.lift(on); };
  onopen.weather = () => gaze(phone.matches); onclose.weather = () => { gaze(false); stopDay(); };

  /* ---- The film ---- */
  /* YouTube is asked only when somebody opens the window, and closing it takes the player away. */
  onopen.film = () => {
    const f = document.createElement("iframe"); f.src = `https://www.youtube-nocookie.com/embed/${phone.matches ? "wYw_APYOnIU" : "461ak3D5yQ8"}?autoplay=1&playsinline=1&rel=0`;
    f.title = "Vermilion Editor, the film"; f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin"; f.classList.toggle("upright", phone.matches);
    wins.film.querySelector(".body").replaceChildren(f);
  };
  onclose.film = () => wins.film.querySelector(".body").replaceChildren();
  all("[data-film]").forEach(a => a.addEventListener("click", e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); open("film"); }));

  /* ---- Terminal ---- */
  const out = $("out"), cmd = $("cmd"), past = []; let at = 0;
  const names = { vermilion: "vermilion", "vermilion-editor": "vermilion", weatherapp: "weather", weather: "weather", "weatherapp-libre": "weather", pcmon: "pcmon", tranes: "tranes", "gate-protocol": "gate", gate: "gate", gates: "gate", guides: "guides", contact: "contact", looks: "looks", settings: "looks", terminal: "terminal" };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const say = (t = "") => out.append(el("p", "", t || "\u00a0"));
  function link(text, run, about) { const d = el("div", "in"), b = el("button", "as-link", text); b.type = "button"; b.addEventListener("click", () => run.startsWith("https:") ? go(run) : exec(run)); d.append(b, el("span", "", about)); out.append(d); }
  function go(url) { const a = el("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; document.body.append(a); a.click(); a.remove(); }
  const PROJECTS = [["vermilion", "0.10.0   text and code editor for Linux"], ["weatherapp", "1.0.0   weather and natural light for Android"], ["pcmon", "a PC in one small window"], ["tranes", "an NES emulator, in planning"], ["gate-protocol", "how it all gets built"], ["guides", "permissions, symbolic links and race conditions"]];
  const DO = {
    help: () => [["ls", "list the projects"], ["open vermilion", "open one of them"], ["about", "who is this"], ["log", "the latest releases"], ["look classic", "gtk, classic or terminal"], ["light", "or dark, or system"], ["sky 17:00", "move the Sun, or: sky now"], ["day", "a whole day in 24 seconds"], ["play", "jump the bales"], ["man symlinks", "read a guide, or: man permissions, man races"], ["contact", "write to me"], ["clear", "start over"]].forEach(([c, d]) => link(c, c, d)),
    ls: () => PROJECTS.forEach(([n, d]) => link(n, "open " + n, d)),
    open: a => { const id = names[a]; if (!id) return say(a ? `There is no program called ${a}. Try: ls` : "Open what? Try: ls"); open(id); },
    about: () => say("Adam Jeremy, Saskatchewan.\nI write open source software. You should own what you buy.\nSlava Ukraini."),
    log: () => [["Dec 29", "Vermilion Editor 0.10.0, a text engine of its own"], ["Dec 29", "WeatherAPP Libre 1.0.0, faster charts and the end of the beta"], ["Dec 28", "WeatherAPP Libre 0.11.0, a globe, charts and seven languages"], ["Dec 26", "Vermilion Editor 0.9.2, word count and word completion"], ["Dec 25", "Vermilion Editor 0.9.1, 56 bugs fixed"], ["Dec 24", "Vermilion Editor 0.9.0, a new look, printing and six languages"], ["Dec 23", "WeatherAPP Libre 0.10.1"], ["Dec 20", "Vermilion Editor 0.1.8, spell checking, beta"], ["Dec 16", "tranes, the plan"]].forEach(([d, t]) => say(`${d}  ${t}`)),
    look: a => LOOKS[a] ? (setLook(a), say(`Look: ${LOOKS[a]}.`)) : say("Choose gtk, classic or terminal."),
    light: () => { setMode("light"); say("Light."); }, dark: () => { setMode("dark"); say("Dark."); }, system: () => { setMode("system"); say("Like your system."); },
    sky: a => { const m = /^(\d{1,2})(?::(\d\d))?$/.exec(a); if (a === "now") { stopDay(); Sky.now(); } else if (m && +m[1] < 24 && +(m[2] || 0) < 60) { stopDay(); Sky.set(+m[1] * 60 + +(m[2] || 0)); } else return say("Give a time, such as: sky 17:00, or: sky now"); const s = Sky.state(); say(`${hhmm(s.minute)}, ${s.phase}.`); if (phone.matches) shut("terminal"); },
    day: () => { play(); if (phone.matches) shut("terminal"); else say(playing ? "Watch the wallpaper." : "Stopped."); },
    play: () => open("tranes"), contact: () => open("contact"), clear: () => out.replaceChildren(), exit: () => shut("terminal"),
    github: () => go("https://github.com/adamjeremy-sk"), "ko-fi": () => go("https://ko-fi.com/adamjeremy"),
    date: () => say(`${new Date().toLocaleDateString("en-CA", { timeZone: "America/Regina", weekday: "long", year: "numeric", month: "long", day: "numeric" })}, ${hhmm(Sky.nowMinute())} in Saskatchewan. Sunrise ${hhmm(Sky.event(false))}, sunset ${hhmm(Sky.event(true))} in Regina.`),
    whoami: () => say("A visitor with good taste in websites."), pwd: () => say("/home/visitor"), echo: (a, raw) => say(raw),
    vim: () => say("You are now stuck in vim. Just kidding. Try: open vermilion"), emacs: () => say("A fine operating system. Try: open vermilion"), nano: () => say("Close. Try: open vermilion"), gedit: () => say("Replaced, on this computer. Try: open vermilion"),
    sudo: () => say("You are not in the sudoers file. The gopher has been told."), rm: () => say("No. You should own what you buy, and this one is mine."),
    gopher: () => { say("    __\n   (o )>   standing upright,\n   /| |    watching you\n  (_|_|)~"); }, make: () => say("make: Nothing to be done for 'all'. Except version 1.0.")
  };
  Object.assign(DO, { cat: () => DO.about(), man: a => { if (/^(permissions|symlinks|races)$/.test(a)) visit(`guides/${a}`); else if (a) say(`No manual entry for ${a}. Try: guides`); else open("guides"); }, guides: () => open("guides"), dir: () => DO.ls(), theme: DO.look, quit: DO.exit, git: () => DO.log(), releases: DO.log });
  function exec(line) {
    line = line.trim(); if (!line) return; past.push(line); at = past.length;
    const p = el("p", "cmd"); p.append(el("b", "", "~ $ "), line); out.append(p);
    const [c, ...rest] = line.split(/\s+/), k = c.toLowerCase(), raw = rest.join(" ");
    if (Object.hasOwn(DO, k)) DO[k](raw.toLowerCase(), raw); else if (names[k]) open(names[k]); else say(`${c}: command not found. Try: help`);
    while (out.children.length > 160) out.firstChild.remove();
    const b = out.parentElement; b.scrollTop = b.scrollHeight;
  }
  $("ask").addEventListener("submit", e => { e.preventDefault(); exec(cmd.value); cmd.value = ""; });
  cmd.addEventListener("keydown", e => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); at = Math.max(0, Math.min(past.length, at + (e.key === "ArrowUp" ? -1 : 1))); cmd.value = past[at] || ""; }
    if (e.key === "Tab" && cmd.value) { const parts = cmd.value.split(" "), w = parts.pop(), pool = parts.length ? (parts[0] === "look" ? Object.keys(LOOKS) : Object.keys(names)) : Object.keys(DO), hit = pool.find(n => n.startsWith(w)); if (hit) { e.preventDefault(); cmd.value = [...parts, hit].join(" "); } }
  });
  wins.terminal.querySelector(".body").addEventListener("click", e => { if (!phone.matches && !e.target.closest("button") && !getSelection().toString()) cmd.focus(); });
  for (const c of ["help", "ls", "log", "sky 17:00", "day", "look classic", "play"]) { const b = el("button", "", c); b.type = "button"; b.addEventListener("click", () => exec(c)); $("keys").append(b); }
  all("[data-run]").forEach(b => b.addEventListener("click", () => exec(b.dataset.run)));

  /* ---- pcmon ---- */
  {
    const c = $("fps"), g = c.getContext("2d"), hist = []; let id = 0, frames = 0, mark = 0;
    const tick = t => {
      id = requestAnimationFrame(tick); frames++;
      if (t - mark < 500) return;
      const fps = mark ? Math.round(frames * 1000 / (t - mark)) : 0; frames = 0; mark = t; if (!fps) return;
      hist.push(fps); if (hist.length > 60) hist.shift();
      c.width = c.clientWidth * 2; c.height = 260; const top = Math.max(60, ...hist) * 1.15, w = c.width / 60;
      g.strokeStyle = "#2b2e36"; for (const l of [0.25, 0.5, 0.75]) { g.beginPath(); g.moveTo(0, 260 * l); g.lineTo(c.width, 260 * l); g.stroke(); }
      g.fillStyle = "#56d69a"; hist.forEach((v, i) => g.fillRect(c.width - (hist.length - i) * w, 260 - v / top * 260, w - 3, v / top * 260));
      const s = Math.round((Date.now() - born) / 1000);
      $("m-fps").textContent = `${fps} frames a second`; $("m-win").textContent = openOnes().length; $("m-up").textContent = s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`;
      $("m-cpu").textContent = navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} threads, says your browser` : "Your browser will not say";
    };
    onopen.pcmon = () => { mark = 0; frames = 0; id = requestAnimationFrame(tick); }; onclose.pcmon = () => cancelAnimationFrame(id);
  }

  /* ---- The gopher ---- */
  {
    const c = $("game"), g = c.getContext("2d"), GROUND = 116; c.width = 768; c.height = 432; g.scale(3, 3);
    const PAL = { b: "#8a5a32", d: "#5e3a1e", l: "#d9ab74", k: "#1b1210", w: "#ffffff", p: "#e58a7a" };
    const RUN = ["......bbb.....", ".....bbbbbb...", ".....bbkwbbb..", ".....bbbbbbp..", "....bbbblww...", "...bbbbll.....", "..bbbbbll.....", ".dbbbbbllb....", "ddbbbbbll.b...", "d.bbbbbll.....", "..bbbbbbb....."];
    const LEGS = [["..bb...bb.....", "..d.....dd...."], ["...bb.bb......", "...dd.dd......"]];
    let id = 0, last = 0, mode2 = "ready", y = 0, v = 0, x = 0, speed = 0, things = [], next = 0, best = +(keep.get("best") || 0), score = 0;
    const art = (rows, px, py) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(px + i * 2, py + j * 2, 2, 2); } }));
    const text = (t, tx, ty, s = 12, col = "#fff") => { g.font = `700 ${s}px "Fantasque Sans Mono", monospace`; g.textAlign = "center"; g.fillStyle = "#00000088"; g.fillText(t, tx + 1, ty + 1); g.fillStyle = col; g.fillText(t, tx, ty); };
    const start = () => { mode2 = "run"; y = v = x = score = 0; speed = 105; things = []; next = 170; };
    const jump = () => { if (mode2 !== "run") { if (mode2 === "ready" || performance.now() - x > 350) start(); return; } if (y === 0) v = 236; };
    function draw() {
      const s = Sky.state(), day = s.alt > 5, dusk = s.alt > -6 && !day;
      g.fillStyle = day ? "#0057b7" : dusk ? "#c8674a" : "#0b1538"; g.fillRect(0, 0, 256, 144);
      if (!day && !dusk) { g.fillStyle = "#fff"; for (let i = 0; i < 24; i++) g.fillRect((i * 67 + 11) % 256, (i * 37 + 5) % 78, 1, 1); }
      g.fillStyle = day ? "#5b9fe0" : dusk ? "#f0a765" : "#22305f"; g.fillRect(0, 84, 256, 20);
      const far = (mode2 === "over" ? 0 : x) * 0.2 % 320, e = 290 - far; g.fillStyle = "#7c3126"; g.fillRect(e, 62, 22, 42); g.fillRect(e + 6, 52, 10, 12); g.fillRect(e + 22, 86, 20, 18);
      g.fillStyle = day ? "#ffd700" : dusk ? "#c48a34" : "#5a4a22"; g.fillRect(0, 100, 256, 44);
      g.fillStyle = day ? "#dba400" : dusk ? "#8c5c22" : "#3b3018"; for (let i = 0; i < 24; i++) { const q = ((i * 41 - (mode2 === "over" ? 0 : x)) % 264 + 264) % 264 - 4; g.fillRect(q, 120 + (i * 13) % 22, 5, 2); }
      for (const o of things) {
        if (o.k) { g.fillStyle = "#6b4a2c"; g.fillRect(o.x, GROUND - 24, 5, 26); g.fillRect(o.x + 12, GROUND - 24, 5, 26); g.fillStyle = "#cfd6df"; g.fillRect(o.x - 3, GROUND - 19, 24, 2); g.fillRect(o.x - 3, GROUND - 10, 24, 2); }
        else { g.fillStyle = "#b9812a"; g.beginPath(); g.arc(o.x + 10, GROUND - 8, 11, 0, 7); g.fill(); g.strokeStyle = "#f0c564"; g.lineWidth = 2; for (const r of [7, 3]) { g.beginPath(); g.arc(o.x + 10, GROUND - 8, r, 0, 7); g.stroke(); } }
      }
      const frame = y > 0 ? 1 : Math.floor((mode2 === "run" ? x : 0) / 12) % 2;
      art([...RUN, ...LEGS[frame]], 34, GROUND - 24 - y);
      if (mode2 === "run") text(`${Math.floor(score)} bushels`, 128, 18);
      if (mode2 === "ready") { text("JUMP THE BALES", 128, 42, 20); text("Tap, or press Space", 128, 62); }
      if (mode2 === "over") { text(`${Math.floor(score)} bushels`, 128, 42, 20); text(`Best ${best}. Tap to go again`, 128, 62); }
    }
    const loop = t => {
      id = requestAnimationFrame(loop); const dt = Math.min(0.034, (t - last) / 1000 || 0); last = t;
      if (mode2 === "run") {
        speed += dt * 3.4; x += speed * dt; score += speed * dt / 14; y += v * dt; v -= 720 * dt; if (y <= 0) { y = 0; v = 0; }
        if ((next -= speed * dt) < 0) { things.push({ x: 262, k: score > 25 && Math.random() < 0.4 }); next = speed * (0.78 + Math.random() * 0.95); }
        things.forEach(o => { o.x -= speed * dt; }); things = things.filter(o => o.x > -30);
        if (things.some(o => o.x < 54 && o.x + (o.k ? 16 : 19) > 40 && y < (o.k ? 21 : 15))) { mode2 = "over"; x = performance.now(); best = Math.max(best, Math.floor(score)); keep.set("best", best); }
      }
      draw();
    };
    c.addEventListener("pointerdown", e => { e.preventDefault(); c.focus({ preventScroll: true }); jump(); });
    c.addEventListener("keydown", e => { if ([" ", "ArrowUp", "Enter"].includes(e.key)) { e.preventDefault(); if (!e.repeat) jump(); } });
    onopen.tranes = () => { mode2 = "ready"; things = []; y = 0; last = 0; id = requestAnimationFrame(loop); }; onclose.tranes = () => cancelAnimationFrame(id);
  }

  /* ---- The gates ---- */
  {
    const li = all("#gates li"), say2 = $("gate-say");
    const PLAY = [[0, "The step is planned, with its tests."], [1, "The code is written, and the writer stops."], [2, "Finding: one case has no test. Back it goes."], [1, "The missing test is added."], [2, "Everything passes this time."], [3, "It builds, so the step is done."]];
    let n = 0;
    $("gate-go").addEventListener("click", () => {
      if (n === PLAY.length) { n = 0; li.forEach(l => { l.className = ""; l.lastElementChild.textContent = ""; }); say2.textContent = "The next step can begin."; $("gate-go").textContent = "Next"; return; }
      const [i, t] = PLAY[n++]; li.forEach((l, k) => { l.className = k < i ? "ok" : k === i ? "on" : ""; });
      say2.textContent = t; if (n === PLAY.length) { li.forEach(l => { l.className = "ok"; }); $("gate-go").textContent = "Another step"; }
    });
  }

  /* ---- Contact ---- */
  $("mail").addEventListener("submit", e => {
    e.preventDefault(); const v = i => $(i).value.trim();
    location.href = `mailto:adamhainstock@tutamail.com?subject=${encodeURIComponent(v("m-subject"))}&body=${encodeURIComponent(v("m-text") + "\r\n\r\n- " + v("m-name"))}`;
  });

  /* ---- Guides: read in their window. #guides/symlinks/security:ANCHOR is a page and a section of it. ---- */
  const gwin = wins.guides, gbody = gwin.querySelector(".body"), kept = {}; let reading = "", wanted = "";
  const guideAt = u => { const m = u.origin === location.origin && /\/guides\/([a-z]+)\/(?:([a-z-]+)\.html)?$/.exec(u.pathname); return m ? `guides/${m[1]}${m[2] ? "/" + m[2] : ""}${u.hash ? ":" + decodeURIComponent(u.hash.slice(1)) : ""}` : ""; };
  const visit = place => { if (decodeURIComponent(location.hash.slice(1)) === place) fromHash(); else location.hash = place; };
  function fitGuides(wide) {
    gwin.style.setProperty("--w", wide ? "1080px" : "620px");
    if (phone.matches || gwin.classList.contains("sized") || gwin.style.width) return;
    gwin.style.left = Math.max(12, (innerWidth - gwin.offsetWidth) / 2) + "px"; gwin.style.top = "50px"; gwin.style.maxHeight = Math.max(260, innerHeight - 50 - 118) + "px";
  }
  function listGuides() {
    wanted = ""; if (reading) kept[reading] = gbody.scrollTop;
    reading = ""; gwin.classList.remove("reading"); $("g-read").hidden = true; $("g-list").hidden = false; $("t-guides").textContent = "Guides"; gbody.scrollTop = 0; fitGuides(false);
  }
  async function readGuide(path, anchor) {
    const url = new URL(`guides/${path}${path.includes("/") ? ".html" : "/"}`, location.href); wanted = path;
    if (reading !== path) {
      let page;
      try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); page = new DOMParser().parseFromString(await r.text(), "text/html"); } catch { location.href = url; return; }
      if (wanted !== path) return;
      fitGuides(true);
      if (reading) kept[reading] = gbody.scrollTop;
      all("a[href]", page).forEach(a => { const u = new URL(a.getAttribute("href"), url); a.href = u; if (u.origin !== location.origin) { a.target = "_blank"; a.rel = "noopener"; } });
      all("[id]", page).forEach(e => { e.dataset.at = e.id; e.removeAttribute("id"); });
      const spread = el("div", "spread"), back = el("a", "", "\u2039 All"), tabs = page.querySelector(".tabs"), toc = page.querySelector(".toc"), more = page.querySelector("footer .row");
      back.href = "#guides"; tabs.prepend(back); if (toc) { toc.open = gwin.offsetWidth > 860; spread.append(toc); } spread.append(page.querySelector("article"));
      $("g-read").replaceChildren(tabs, spread, more); $("t-guides").textContent = page.querySelector(".name").textContent; reading = path;
    }
    $("g-list").hidden = true; $("g-read").hidden = false; gwin.classList.add("reading"); if (!gwin.style.getPropertyValue("--w").startsWith("1")) fitGuides(true);
    const tabs = $("g-read").querySelector(".tabs"), now = tabs.querySelector("[aria-current]"); tabs.scrollLeft = now.offsetLeft - 60;
    const mark = anchor && all("[data-at]", $("g-read")).find(e => e.dataset.at === anchor);
    gbody.scrollTop = mark ? gbody.scrollTop + mark.getBoundingClientRect().top - gbody.getBoundingClientRect().top - tabs.offsetHeight - 18 : kept[path] || 0;
    gbody.focus({ preventScroll: true });
  }
  gwin.addEventListener("click", e => {
    const a = e.target.closest("a[href]"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const place = guideAt(new URL(a.href)); if (place) { e.preventDefault(); visit(place); }
  });

  /* ---- Start: a link such as #vermilion opens that window ---- */
  function fromHash() {
    const place = decodeURIComponent(location.hash.slice(1)), g = /^guides\/([a-z]+(?:\/[a-z-]+)?)(?::(.+))?$/.exec(place), id = g ? "guides" : names[place.replace(/^w-/, "")];
    if (id) open(id, false);
    if (g) readGuide(g[1], g[2]); else if (id === "guides") listGuides();
    return !!id;
  }
  addEventListener("hashchange", fromHash);
  if (!fromHash() && !phone.matches) { out.replaceChildren(); open("terminal", false); exec("ls"); say(); say("Click a name, or type help."); past.length = 0; at = 0; }
  else { out.replaceChildren(); say("Hello. Tap a command, or type one."); }
  dock();
  root.classList.add("ready");
}
