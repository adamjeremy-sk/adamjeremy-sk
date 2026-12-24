/* The wallpaper: a prairie under the real sky. The Sun and the Moon stand where they stand over
   Regina, Saskatchewan at the chosen minute. A sketch of what WeatherAPP Libre does properly. */
const Sky = (() => {
  const LAT = 50.45, LON = -104.62, R = Math.PI / 180, MIN = 60000;
  const back = document.getElementById("sky"), land = document.getElementById("land");
  const b = back.getContext("2d"), l = land.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), wrap = d => ((d % 360) + 360) % 360;
  let lifted = false, W = 0, H = 0, scale = 1, minute = null, now = null, stars = [], clouds = [], tick = 0;

  // Regina keeps UTC-6 all year, so its midnight is 06:00 UTC.
  const today = () => { const t = Date.now() - 6 * 60 * MIN; return t - (t % (1440 * MIN)) + 6 * 60 * MIN; };
  const nowMinute = () => Math.floor(((Date.now() - 6 * 60 * MIN) % (1440 * MIN)) / MIN);

  function place(lon, lat, d) {
    const e = 23.439;
    const ra = Math.atan2(sin(lon) * cos(e) - Math.tan(lat * R) * sin(e), cos(lon)) / R;
    const dec = Math.asin(sin(lat) * cos(e) + cos(lat) * sin(e) * sin(lon)) / R;
    const h = wrap(280.46062 + 360.98564737 * d + LON - ra);
    const alt = Math.asin(sin(LAT) * sin(dec) + cos(LAT) * cos(dec) * cos(h)) / R;
    const az = wrap(Math.atan2(-sin(h), Math.tan(dec * R) * cos(LAT) - sin(LAT) * cos(h)) / R);
    return { alt, az };
  }
  function at(m) {
    const d = (today() + m * MIN) / 86400000 + 2440587.5 - 2451545;
    const g = 357.529 + 0.98560028 * d, sl = wrap(280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g));
    const ml = 218.316 + 13.176396 * d, mm = 134.963 + 13.064993 * d, el = 297.85 + 12.190749 * d;
    const moonLon = wrap(ml + 6.289 * sin(mm) + 1.274 * sin(2 * el - mm) + 0.658 * sin(2 * el));
    const sun = place(sl, 0, d), moon = place(moonLon, 5.128 * sin(93.272 + 13.22935 * d), d);
    return { sun, moon, age: wrap(moonLon - sl) };
  }
  function phase(alt, m) {
    if (alt >= 6) return "daylight";
    if (alt > -4) return "golden hour";
    if (alt > -8) return "blue hour";
    if (alt > -18) return m < 720 ? "dawn twilight" : "dusk";
    return "night";
  }
  function event(set) {
    // The minute at which the Sun's upper edge meets the horizon.
    for (let m = set ? 720 : 0; m < (set ? 1440 : 720); m++) {
      const a = at(m).sun.alt + 0.833, c = at(m + 1).sun.alt + 0.833;
      if (set ? a >= 0 && c < 0 : a < 0 && c >= 0) return m + 1;
    }
    return null;
  }

  // Colours by the Sun's height: top of the sky, middle, horizon, far wheat, near wheat, silhouettes.
  const KEYS = [
    [-18, "#030716", "#081230", "#13234a", "#1a1a26", "#0c0c14", "#04050b"],
    [-12, "#07122f", "#122454", "#2b3f78", "#2a2734", "#14131c", "#070913"],
    [-8, "#0f2358", "#30478a", "#8a6f97", "#4a3c3e", "#221c22", "#0c0e1c"],
    [-4, "#1c3d80", "#6f6fa6", "#f0906a", "#7d5a3a", "#3a2a22", "#171424"],
    [0, "#28589f", "#a996ae", "#ffb35c", "#c48a34", "#6b461c", "#2a1f2b"],
    [5, "#1f67b8", "#79a9d4", "#ffdf9e", "#f2bd2f", "#b57f14", "#4a3038"],
    [12, "#0057b7", "#2f86d8", "#a9d8f7", "#ffd700", "#dba400", "#7c3126"]
  ].map(k => [k[0], ...k.slice(1).map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))]);
  function palette(alt) {
    if (alt <= KEYS[0][0]) return KEYS[0].slice(1).map(css);
    for (let i = 1; i < KEYS.length; i++) if (alt < KEYS[i][0]) {
      const a = KEYS[i - 1], c = KEYS[i], t = (alt - a[0]) / (c[0] - a[0]);
      return a.slice(1).map((p, j) => css(p.map((v, n) => v + (c[j + 1][n] - v) * t)));
    }
    return KEYS[KEYS.length - 1].slice(1).map(css);
  }
  const css = c => `rgb(${c.map(Math.round).join(" ")})`;
  const horizon = () => H * (lifted ? 0.355 : W < 700 ? 0.66 : 0.6);
  const spot = p => ({ x: W * (p.az - 85) / 190, y: horizon() - p.alt / 66 * horizon() * 0.95 });

  function drawSky(t) {
    const w = back.width, h = back.height, k = w / W, s = now, y = horizon() * k, c = palette(s.sun.alt);
    const g = b.createLinearGradient(0, 0, 0, y);
    g.addColorStop(0, c[0]); g.addColorStop(0.55, c[1]); g.addColorStop(1, c[2]);
    b.globalCompositeOperation = "source-over"; b.fillStyle = g; b.fillRect(0, 0, w, h);
    if (s.sun.alt > -14) {
      const p = spot(s.sun), r = w * 0.55, a = Math.max(0, 1 - Math.abs(s.sun.alt) / 16);
      const q = b.createRadialGradient(p.x * k, Math.min(p.y * k, y), 0, p.x * k, Math.min(p.y * k, y), r);
      q.addColorStop(0, `rgb(255 190 110 / ${0.75 * a + 0.1})`); q.addColorStop(1, "rgb(255 150 90 / 0)");
      b.fillStyle = q; b.fillRect(0, 0, w, y);
    }
    const lit = Math.max(0, Math.min(1, (s.sun.alt + 9) / 12));
    if (lit > 0) for (const o of clouds) {
      const x = ((o.x + t * o.v) % 1.4 - 0.2) * w;
      const tint = s.sun.alt > 8 ? "255 255 255" : s.sun.alt > 0 ? "255 226 196" : "240 150 140", u = Math.max(w, 260);
      b.save(); b.beginPath(); b.rect(0, 0, w, y); b.clip(); b.translate(x, o.y * y); b.scale(1, 0.42);
      for (const [dx, dy, r] of o.puffs) {
        const q = b.createRadialGradient(dx * u, dy * u, 0, dx * u, dy * u, r * u);
        q.addColorStop(0, `rgb(${tint} / ${0.42 * lit})`); q.addColorStop(0.45, `rgb(${tint} / ${0.2 * lit})`); q.addColorStop(1, `rgb(${tint} / 0)`);
        b.fillStyle = q; b.fillRect((dx - r) * u, (dy - r) * u, 2 * r * u, 2 * r * u);
      }
      b.restore();
    }
    const glow = Math.max(0, Math.min(1, (-s.sun.alt - 9) / 6));
    if (glow > 0) aurora(w, y, t, glow);
  }
  function aurora(w, y, t, glow) {
    b.globalCompositeOperation = "lighter";
    for (let band = 0; band < 3; band++) for (let x = 0; x < w; x += 2) {
      const u = x / w * 6 + band * 2.1;
      const wave = Math.sin(u * 0.9 + t * 5 + band) + 0.6 * Math.sin(u * 2.3 - t * 8) + 0.3 * Math.sin(u * 5.1 + t * 13);
      const power = Math.max(0, 0.5 + 0.5 * Math.sin(u * 1.4 - t * 6 + band * 1.7)) ** 1.6 * (0.7 + 0.3 * Math.sin(x * 0.9 + t * 40));
      const foot = y * (0.8 - band * 0.16) + wave * y * 0.055, tall = y * (0.34 + 0.16 * Math.sin(u + t * 4));
      const g = b.createLinearGradient(0, foot - tall, 0, foot + y * 0.03), a = 0.5 * glow * power;
      g.addColorStop(0, "rgb(120 60 190 / 0)"); g.addColorStop(0.35, `rgb(130 80 200 / ${a * 0.35})`);
      g.addColorStop(0.8, `rgb(70 235 150 / ${a})`); g.addColorStop(1, "rgb(70 235 150 / 0)");
      b.fillStyle = g; b.fillRect(x, foot - tall, 2, tall + y * 0.03);
    }
    b.globalCompositeOperation = "source-over";
  }

  function drawLand() {
    const s = now, c = palette(s.sun.alt), y = horizon();
    l.setTransform(scale, 0, 0, scale, 0, 0); l.clearRect(0, 0, W, H);
    const dark = Math.max(0, Math.min(1, (-s.sun.alt - 5) / 9));
    if (dark > 0) for (const o of stars) {
      l.fillStyle = `rgb(255 255 255 / ${o.a * dark})`; l.fillRect(o.x * W, o.y * y, o.s, o.s);
    }
    if (s.moon.alt > -3) moon(spot(s.moon), s.age, Math.max(0.35, dark), c[0]);
    if (s.sun.alt > -2) {
      const p = spot(s.sun); l.save(); l.beginPath(); l.rect(0, 0, W, y); l.clip();
      l.fillStyle = s.sun.alt > 8 ? "#fffbe0" : "#ffe3a0"; l.beginPath(); l.arc(p.x, p.y, Math.max(16, W * 0.016), 0, 7); l.fill(); l.restore();
    }
    const g = l.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, c[3]); g.addColorStop(1, c[4]); l.fillStyle = g; l.fillRect(0, y, W, H - y);
    // Seed rows, running to one point on the horizon.
    const vx = W * 0.42; l.strokeStyle = c[4]; l.globalAlpha = 0.5;
    for (let i = -60; i <= 60; i++) { l.lineWidth = 1.3; l.beginPath(); l.moveTo(vx + i * W * 0.014, y); l.lineTo(vx + i * W * 0.085, y + (H - y) * 1.02); l.stroke(); }
    l.globalAlpha = 1;
    poles(y, c[5]); elevator(y, c[5], dark); ears(c, y);
  }
  function moon(p, age, a, shade) {
    const r = Math.max(13, W * 0.013), lit = (1 - Math.cos(age * R)) / 2, right = age < 180;
    l.save(); l.globalAlpha = a; l.translate(p.x, p.y);
    const q = l.createRadialGradient(0, 0, r, 0, 0, r * 5);
    q.addColorStop(0, `rgb(240 240 255 / ${0.28 * lit})`); q.addColorStop(1, "rgb(240 240 255 / 0)");
    l.fillStyle = q; l.beginPath(); l.arc(0, 0, r * 5, 0, 7); l.fill();
    l.fillStyle = "#f4f1e4"; l.beginPath(); l.arc(0, 0, r, right ? -Math.PI / 2 : Math.PI / 2, right ? Math.PI / 2 : Math.PI * 1.5);
    l.ellipse(0, 0, r * Math.abs(1 - 2 * lit), r, 0, right ? Math.PI / 2 : -Math.PI / 2, right ? -Math.PI / 2 : Math.PI / 2, (lit > 0.5) !== true);
    l.fill(); l.fillStyle = "rgb(120 120 130 / .16)";
    if (lit > 0.8) for (const [x, v, z] of [[-0.3, -0.25, 0.26], [0.25, 0.1, 0.2], [-0.1, 0.42, 0.16]]) { l.beginPath(); l.arc(x * r, v * r, z * r, 0, 7); l.fill(); }
    l.restore();
  }
  function poles(y, ink) {
    l.strokeStyle = ink; l.fillStyle = ink;
    let px = null, ph = null;
    for (let i = 0; i < 9; i++) {
      const f = 0.72 ** i, x = W * 0.42 - (W * 0.42 + 60) * f, h = H * 0.27 * f, foot = y + (H * 0.13) * f, top = foot - h;
      l.lineWidth = Math.max(0.8, 6 * f); l.beginPath(); l.moveTo(x, foot); l.lineTo(x, top); l.moveTo(x - h * 0.1, top + h * 0.08); l.lineTo(x + h * 0.1, top + h * 0.08); l.stroke();
      if (px !== null) for (const s of [-0.1, 0.1]) {
        l.lineWidth = Math.max(0.5, 1.6 * f); l.beginPath(); l.moveTo(px + s * ph.h, ph.top + ph.h * 0.08);
        l.quadraticCurveTo((px + x) / 2, Math.max(ph.top, top) + h * 0.22, x + s * h, top + h * 0.08); l.stroke();
      }
      px = x; ph = { h, top };
    }
  }
  function elevator(y, ink, dark) {
    const u = Math.min(H * 0.05, W * 0.075), x = W * (W < 700 ? 0.62 : 0.78), f = y + u * 0.35;
    l.fillStyle = ink;
    const poly = (...p) => { l.beginPath(); p.forEach(([a, c], i) => l[i ? "lineTo" : "moveTo"](x + a * u, f - c * u)); l.closePath(); l.fill(); };
    poly([0, 0], [0, 4.4], [0.55, 5.3], [0.55, 6.3], [1.1, 6.9], [1.65, 6.3], [1.65, 5.3], [2.2, 4.4], [2.2, 0]);
    poly([2.2, 0], [2.2, 1.7], [3.3, 2.4], [4.4, 1.7], [4.4, 0]); poly([-1.5, 0], [-1.5, 1.1], [-0.75, 1.6], [0, 1.1], [0, 0]);
    l.fillRect(0, f - 1, W, 2.5);
    l.fillStyle = dark > 0.2 ? `rgb(255 214 120 / ${dark})` : "rgb(255 255 255 / .82)";
    l.font = `700 ${u * 0.86}px "Fantasque Sans Mono", monospace`; l.textAlign = "center"; l.fillText("GPL", x + 1.1 * u, f - 3.35 * u);
    if (dark > 0.2) { l.fillRect(x + 0.98 * u, f - 6 * u, u * 0.24, u * 0.3); l.fillRect(x - 0.9 * u, f - 0.75 * u, u * 0.32, u * 0.3); }
  }
  function ears(c, y) {
    // The nearest wheat, along the bottom edge.
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < W / 7; i++) {
      const x = i * 7 + rnd() * 7, h = 26 + rnd() * 44, lean = (rnd() - 0.4) * 14, top = H - h;
      l.strokeStyle = i % 3 ? c[3] : c[4]; l.lineWidth = 1.6; l.beginPath(); l.moveTo(x, H); l.quadraticCurveTo(x, top + 12, x + lean, top); l.stroke();
      l.fillStyle = c[3]; for (let e = 0; e < 5; e++) { l.beginPath(); l.ellipse(x + lean * (1 - e * 0.13) + (e % 2 ? 2.4 : -2.4), top + e * 4, 2, 4, lean * 0.04, 0, 7); l.fill(); }
    }
  }

  const listeners = [];
  function set(m, live) {
    minute = ((Math.round(m) % 1440) + 1440) % 1440; api.live = !!live; now = at(minute);
    drawSky(tick); drawLand();
    listeners.forEach(f => f(api.state()));
  }
  function size() {
    W = innerWidth; H = innerHeight; scale = Math.min(devicePixelRatio || 1, 2);
    land.width = W * scale; land.height = H * scale; back.width = Math.min(360, W); back.height = Math.round(back.width * H / W);
    set(minute ?? nowMinute(), api.live);
  }
  let last = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    if (calm.matches || document.hidden || t - last < 80) return;
    last = t; tick = t / 60000; if (now) drawSky(tick);
  }
  const api = {
    live: true, set, event, nowMinute, onchange: f => { listeners.push(f); f(api.state()); },
    now: () => set(nowMinute(), true),
    // On a phone the WeatherAPP window covers the lower half, so the horizon moves up to stay in sight.
    lift: on => { if (lifted !== on) { lifted = on; set(minute, api.live); } },
    state: () => ({ minute, live: api.live, alt: now.sun.alt, phase: phase(now.sun.alt, minute), moon: Math.round((1 - Math.cos(now.age * R)) * 50), moonUp: now.moon.alt > 0 }),
    start() {
      let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      stars = Array.from({ length: 260 }, () => ({ x: rnd(), y: rnd() ** 1.3, s: rnd() < 0.12 ? 2.2 : 1.2, a: 0.3 + rnd() * 0.7 }));
      clouds = Array.from({ length: 5 }, (_, i) => ({ x: rnd() * 1.4, y: 0.24 + rnd() * 0.5, v: 0.02 + rnd() * 0.03, puffs: Array.from({ length: 16 }, () => { const a = rnd() - 0.5, tall = 1 - Math.abs(a) * 1.7; return [a * 0.34, -rnd() * 0.09 * tall, 0.03 + rnd() * 0.055 * tall]; }) }));
      size(); addEventListener("resize", size); requestAnimationFrame(loop);
      document.fonts?.load('700 20px "Fantasque Sans Mono"').then(drawLand);
      setInterval(() => { if (api.live && nowMinute() !== minute) api.now(); }, 5000);
    }
  };
  return api;
})();
