// ═══════════════════════════════════════
// ЛИСТ В РУКАХ МОКНЕТ — открыл план (M, plan.js) или опись (I, opisform.js) под открытым небом в дождь: на бумагу ложатся капли. Тёмное пятно с рваным краем проступает за полсекунды, сохнет за десяток
// секунд от края к середине, а бумага там остаётся покоробленной: едва заметный волнистый след — до конца показа. Под крышей, в доме, под землёй и в сухом круге (костёр, мешок с актом) лист сух.
// Свой слой-холст поверх листа: сам лист не перерисовывается. Краска пятна — та же сепия, что у букв: бумага темнеет, а строка — нет.
// Чистый счёт отдельно (spotAt, edgeOf, placeFor) — его держит test/sky_paper.mjs.
// ═══════════════════════════════════════
export const WET = { GROW: 0.5, HOLD: 1.4, DRY: 10.5, R: [10, 20], SMALL: 0.62, RATE: 2.2, FIRST: 0.22, LINE: 5, WET_MAX: 26, MAX: 180, FPS: 20 };
const INK = '66,52,34';                                                  // сепия бумаги, теплее на тон: мокрая бумага не сереет
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = k => { k = cl(k); return k * k * (3 - 2 * k); }, roll = (a, b = 0) => { const s = Math.sin(a * 91.7 + b * 217.3) * 24634.6345; return s - Math.floor(s); };
// сколько капель в секунду ложится на лист: drops — доля капель в небе (skyair.js), line — подлинник; лист на телефоне меньше — и капель на него меньше
export const rateOf = (drops, line, area = 1) => (drops > 0 ? (WET.FIRST + (line ? WET.LINE : WET.RATE) * drops) * cl(area, 0.35, 1.2) : 0);
// пятно в возрасте a секунд: r — доля радиуса, wet — насколько тёмное, rim — тёмная кайма по краю, пока сохнет, mark — след
export function spotAt(a, calm = false) {
  if (!(a >= 0)) return { r: 0, wet: 0, rim: 0, mark: 0 };
  const g = sm(a / (calm ? 1 : WET.GROW)), k = sm((a - WET.HOLD) / (WET.DRY - WET.HOLD));
  return { r: (calm ? 1 : 0.5 + 0.5 * g) * (1 - 0.3 * k), wet: g * (1 - k), rim: g * k * (1 - k) * 4, mark: k };
}
// рваный край: радиусы по кругу. Крупная волна — капля легла не ровно; мелкая — волокно бумаги тянет воду, где длиннее, где короче
export const EDGE_N = 72;
export function edgeOf(seed) {
  const a = k => roll(seed, k) * 6.283, L = Array.from({ length: EDGE_N }, (_, i) => { const t = i / EDGE_N * Math.PI * 2; return 1 + 0.085 * Math.sin(t + a(1)) + 0.07 * Math.sin(t * 2 + a(2)) + 0.045 * Math.sin(t * 3 + a(3)) + 0.03 * Math.sin(t * 7 + a(4)) + 0.05 * (roll(seed, 10 + i) - 0.5); });
  for (let k = 0; k < 7; k++) { const i = Math.floor(roll(seed, 100 + k) * EDGE_N), h = 0.05 + 0.12 * roll(seed, 110 + k) ** 2; L[i] += h; L[(i + 1) % EDGE_N] += h * 0.45; }
  return L;
}
// куда лечь капле: из шести мест то, что дальше от ещё мокрых: строка под водой читается, и пятна не сливаются в лужу
export function placeFor(spots, now, w, h, rnd) {
  let best = null, far = -1; for (let i = 0; i < 6; i++) { const x = w * (0.02 + 0.96 * rnd()), y = h * (0.02 + 0.96 * rnd()); let d = 1e9; for (const q of spots) if (now - q.t < WET.DRY) d = Math.min(d, Math.hypot(q.x - x, q.y - y)); if (d > far) { far = d; best = [x, y]; } } return best;
}
// env: { host — куда класть слой, calm, tap(pan) — капля стукнула по бумаге, rnd }
export function makeWet(env) {
  const rnd = env.rnd || Math.random; let cv = null, g = null, now = 0, due = 0, drawn = 0, key = null, paper = null, W = 0, H = 0, mask = null, n = 0, live = false; const pages = new Map(), list = () => { let L = pages.get(key); if (!L) pages.set(key, L = []); return L; };
  const off = () => { if (cv) { cv.hidden = true; cv.width = cv.height = 0; } pages.clear(); key = paper = mask = null; due = 0; live = false; };
  // холст — по листу: та же середина окна, те же точки; лист сменил рост или экран повернули — капли остаются на своих долях
  const fit = el => {
    const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return false; if (!cv) { cv = document.createElement('canvas'); cv.id = 'p3wet'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none'; env.host.append(cv); g = cv.getContext('2d'); }
    const k = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1); if (w === W && h === H && cv.width === Math.round(w * k) && !cv.hidden) return true;
    for (const L of pages.values()) for (const q of L) { q.x *= w / (W || w); q.y *= h / (H || h); } W = w; H = h; cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.hidden = false; g.setTransform(k, 0, 0, k, 0, 0); drawn = -1; return true;
  };
  // план прогорает насквозь (plan.js): на дыру капля не ляжет. Маска — тот же холст листа, мелко
  const solid = (x, y) => { const c = paper && paper.querySelector && paper.querySelector('canvas.pc'); if (!c || !c.width) return true; if (!mask || now - mask.t > 2) { const m = (mask && mask.c) || document.createElement('canvas'); m.width = m.height = 96; const q = m.getContext('2d', { willReadFrequently: true }); try { q.drawImage(c, 0, 0, 96, 96); mask = { c: m, t: now, d: q.getImageData(0, 0, 96, 96).data }; } catch (e) { return true; } } return mask.d[(cl(Math.floor(y / H * 96), 0, 95) * 96 + cl(Math.floor(x / W * 96), 0, 95)) * 4 + 3] > 200; };
  const drop = () => { const L = list(), p = placeFor(L, now, W, H, rnd); if (!p || !solid(...p)) return; const s = cl(Math.min(W, H) / 520, WET.SMALL, 1); L.push({ x: p[0], y: p[1], r: (WET.R[0] + (WET.R[1] - WET.R[0]) * rnd() ** 1.6) * s, t: now, e: edgeOf(++n), n }); if (L.length > WET.MAX) L.shift(); if (env.tap) env.tap((p[0] / W - 0.5) * 0.8); };
  const ring = (q, k, dx = 0, dy = 0) => { g.beginPath(); for (let i = 0; i <= EDGE_N; i++) { const a = i / EDGE_N * Math.PI * 2, r = q.r * k * q.e[i % EDGE_N]; g[i ? 'lineTo' : 'moveTo'](q.x + dx + Math.cos(a) * r, q.y + dy + Math.sin(a) * r); } };
  const draw = () => {
    g.clearRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(1, 1, W - 2, H - 2); g.clip(); g.lineJoin = 'miter';
    for (const q of list()) {
      const s = spotAt(now - q.t, env.calm);
      // след: бумагу повело — светлая складка и тень рядом, ещё одна внутри
      if (s.mark > 0.02) { g.lineWidth = 0.9; for (const [k, dx, dy, c, a] of [[1, -0.7, -0.7, '255,250,236', 0.4], [1, 0, 0, INK, 0.13], [0.62, 0.9, 0.5, INK, 0.07], [0.6, 0.2, -0.2, '255,250,236', 0.22]]) { g.strokeStyle = `rgba(${c},${(a * s.mark).toFixed(3)})`; ring(q, k, dx, dy); g.stroke(); } }
      // вода: светлая кайма впитывается дальше, середина темнее; брызги рядом
      if (s.wet > 0.004) {
        g.fillStyle = `rgba(${INK},${(0.13 * s.wet).toFixed(3)})`; ring(q, s.r); g.fill(); g.fillStyle = `rgba(${INK},${(0.19 * s.wet).toFixed(3)})`; ring(q, s.r * 0.84, 0.4, 0.3); g.fill();
        for (let j = 0; j < 4; j++) if (roll(q.n, 50 + j) > 0.42) { const a = roll(q.n, 60 + j) * 6.28, d = q.r * (1.3 + 0.9 * roll(q.n, 70 + j)), r = q.r * 0.13 * (0.5 + roll(q.n, 80 + j)); g.beginPath(); for (let i = 0; i < 9; i++) { const t = i / 9 * 6.28, v = r * (0.8 + 0.4 * roll(q.n + j, 120 + i)); g.lineTo(q.x + Math.cos(a) * d + Math.cos(t) * v, q.y + Math.sin(a) * d + Math.sin(t) * v); } g.closePath(); g.fill(); }
      }
      if (s.rim > 0.02) { g.strokeStyle = `rgba(${INK},${(0.17 * s.rim).toFixed(3)})`; g.lineWidth = 1.3; ring(q, s.r); g.stroke(); }
    }
    g.restore();
  };
  return {
    // раз в шаг мира: el — открытый лист или null, page — какая его страница (у каждой свои капли), drops — сколько капель над ним (под крышей — 0), line — подлинник
    tick(dt, el, page = '', drops = 0, line = false) {
      if (!el) { if (paper) off(); return 0; } if (el !== paper) { off(); paper = el; } now += dt;
      if (page !== key) { key = page; drawn = -1; } if (!(drops > 0) && !pages.size) return 0; if (!fit(el)) return 0;
      const L = list(); if (L.filter(q => now - q.t < WET.DRY).length < WET.WET_MAX) { due += dt * rateOf(drops, line, W * H / 480000); if (due >= 1) { due = rnd() * 0.5 - 0.25; drop(); drawn = -1; } }
      const wet = L.some(q => now - q.t < WET.DRY + 0.2); if (drawn < 0 || ((wet || live) && now - drawn >= 1 / WET.FPS)) { draw(); drawn = now; live = wet; } return L.length;
    },
    get spots() { return pages.get(key) || []; }, get canvas() { return cv; }, now: () => now,
  };
}
