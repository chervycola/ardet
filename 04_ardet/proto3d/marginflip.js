// ═══════════════════════════════════════
// НА ПОЛЯХ — УГОЛОК ЖУРНАЛА (weave/MARGIN_ROT_2026-12-31.md §2, шаг 10): дома, F у журнала. Он раскрывается во весь экран: страницы пусты, и только в нижнем углу карандашом нарисован странник. Держишь F
// или палец на странице — листы бегут из-под пальца, и фигурка бежит, как в любой школьной тетради; отпустил — остановилась. Слов у этого дела нет.
//   ЧТО НАРИСОВАНО — собственный ход за огнём (margin.js marginEnd): шёл шагом — длинная ровная прогулка; бежал — несколько листов, корешки вырванных, прыжок. Постоял у рисунка на полях — он и тут стоит,
//   пока тот рисуется. В конце каждого хода — черта полей: она напечатана на каждой странице и всё это время ждала. За чертой земли нет, и карандаш там его не дорисовывает; дальше — чистый лист.
//   ЧЕТВЁРТОЕ ПАДЕНИЕ. На последней странице он к черте подошёл и стоит. Лист больше не перевернуть, ничего не движется — и тогда он оборачивается.
// Раскадровка (storyOf, bookOf) — чистый счёт; лист — холстом, гладкой линией, как и прочие бумаги в руках (plan.js). Фигурка — marginman.js, рисунки на полях — marginform.js DOODLES.
// ═══════════════════════════════════════
import { manPose, manSide, manStand, soften, STILL, LEAP, LAND, OVER } from './marginman.js';
import { DOODLES } from './marginform.js';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };
const roll = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const INK = { paper: '#E8DCC3', lead: '56,51,47', blue: '104,156,190', red: '#C23B2B', candle: '#E28A3A', night: '#0D0B0A', sepia: '58,48,38', bone: '#D9CFB8' };

// ═══ РАСКАДРОВКА ═══
export const STORY = {
  PER: 2,                                                  // листов на одну запись хода (тридцать шесть единиц пути)
  WALK: [0.85, 9], RUN: [1.62, 7],                         // ростов на полный шаг (два шага ног) и рисунков на него
  SPEED: 3,                                                // за столько записей до первой вырванной он уже бежит
  NEAR: 2.15,                                               // на столько ростов до черты он идёт по листу; раньше — листы ведут землю под ним
  DRAW: 9, WAIT: 3,                                        // рисунок на полях: сколько листов рисуется и сколько он ещё стоит
  LOOKS: 4,                                                // с какого падения он оборачивается
};
const KIND = { h: 'hand', o: 'onfim', s: 'snail', r: 'rabbit' };
// один ход → листы: { pose, ph, gait, x — ростов до черты (минус — не дошёл), s — путь от начала (по нему едет земля), torn — сколько вырвано перед этим листом, met: [что, доля] , ghost, look, blank }
export function storyOf(run, { last = false, nth = 1 } = {}) {
  const S = STORY, { n, skip } = run, out = [], met = [...(run.met || '')].map((c, k, L) => ({ kind: KIND[c], at: run.at && run.at[k] !== undefined ? run.at[k] : Math.round((k + 1) / (L.length + 1) * n) })).filter(q => q.kind), gait = i => { for (let d = 0; d <= S.SPEED; d++) if (skip[i + d] === '1') return 1; return 0; }, open = i => skip[i] !== '1';
  // стоял он там, где лист цел: ближайший к записанному
  for (const q of met) { let b = -1; for (let i = 0; i < n; i++) if (open(i) && (b < 0 || Math.abs(i - q.at) < Math.abs(b - q.at))) b = i; q.at = b; }
  let s = 0, ph = 0.1, torn = 0, kick = 0;
  const put = o => { out.push({ ph, gait: 0, s, x: 0, torn, kick, ...o }); torn = 0; kick = kick > 0.02 ? kick * 0.62 : 0; };
  for (let i = 0; i < n; i++) {
    const g = gait(i), [far, per] = g ? S.RUN : S.WALK;
    if (!open(i)) { torn++; s += far / per * S.PER; continue; }                                        // вырвана: пути прибавилось, а рисунка нет
    if (torn) { kick = Math.min(1.5, 0.45 + 0.12 * torn); put({ pose: 'land', gait: 1 }); s += far / per; ph += 0.06; }
    const stop = met.filter(q => q.at === i);
    for (let k = out.length && out[out.length - 1].pose === 'land' ? 1 : 0; k < S.PER; k++) {
      const jump = k === S.PER - 1 && !open(i + 1) && i + 1 < n; put({ pose: jump ? 'leap' : 'step', gait: g }); s += far / per; ph += 1 / per;
    }
    for (const q of stop) { for (let k = 0; k < S.DRAW + S.WAIT; k++) put({ pose: 'still', met: [q.kind, cl((k + 1) / S.DRAW)] }); q.s = s; }
  }
  if (torn) { put({ pose: 'land', gait: 1, end: true }); s += 0.3; }
  if (last && nth >= S.LOOKS) { for (let k = 0; k < 3; k++) { put({ pose: 'step', gait: 0 }); s += S.WALK[0] / S.WALK[1] * (1 - k * 0.3); ph += 1 / S.WALK[1]; } put({ pose: 'still' }); put({ pose: 'look', look: true }); }
  else { OVER.forEach((q, k) => put({ pose: 'over', k })); put({ pose: null, blank: true }); }
  // где он на листе: у черты — идёт по листу, раньше — земля едет под ним
  const end = s, stand = last && nth >= S.LOOKS ? -0.42 : -0.34; for (const p of out) { const d = end - p.s; p.x = p.pose === 'over' ? OVER[p.k].dx : stand - S.NEAR * Math.tanh(d / S.NEAR) + p.kick * smooth(d / 1.2); }
  out.seen = met.filter(q => q.at >= 0).map(q => ({ kind: q.kind, s: q.s + 1.2 })); return out;
}
// весь журнал: ходы подряд; mark — где лежит закладка: с начала последнего хода
export function bookOf(runs) { const P = [], L = []; let mark = 0; runs.forEach((r, i) => { const A = storyOf(r, { last: i === runs.length - 1, nth: i + 1 }); mark = P.length; L.push(A.length); A.forEach((p, k) => { p.run = i; p.no = P.length; p.first = k === 0; p.seen = A.seen; P.push(p); }); }); return { pages: P, mark, lens: L, torn: runs.reduce((s, r) => s + [...r.skip].filter(c => c === '1').length, 0) }; }
// чужие записи — для снимков и проверок: первая — шагом, вторая — бегом, третья — и так и так, четвёртая — почти дошёл шагом
export function demoRuns(n = 4) { const A = [{ n: 30, skip: '0'.repeat(30), far: 0.97, met: 'ho' }, { n: 31, skip: '0'.repeat(4) + '1'.repeat(27), far: 0.97, met: '' }, { n: 40, skip: '0'.repeat(9) + '1111100' + '0'.repeat(8) + '11111111' + '0'.repeat(8), far: 0.97, met: 's' }, { n: 34, skip: '0'.repeat(12) + '111' + '0'.repeat(19), far: 0.97, met: 'r' }]; return Array.from({ length: n }, (_, i) => A[i % 4]); }

// лист → штрихи фигурки; turned — на сколько рисунков он уже обернулся (последняя страница четвёртого падения)
export const strokesOf = (p, turned = -1) => (p.pose === 'look' && turned >= 0 ? manStand({ yaw: Math.PI / 2 * (1 - cl(turned / 4) * 0.93), hyaw: Math.PI / 2 * (1 - cl(turned / 3)), up: turned >= 5 ? 0.6 : 0, eyes: turned >= 5 ? 1 : 0 })
  : p.pose === 'look' || p.pose === 'still' ? manSide(STILL, { hem: 0 }) : p.pose === 'leap' ? manSide(LEAP, { hem: 1, wave: 0.15 }) : p.pose === 'land' ? manSide(LAND, { hem: 0.85, wave: 0.55 }) : p.pose === 'over' ? manSide(OVER[p.k].P, { hem: p.k > 2 ? 0.7 : 0.05, wave: 0.2 * p.k }) : manSide(manPose(p.ph, p.gait)));

// ═══ КАРАНДАШ ═══ штрихи фигурки — на прозрачном слое: линия живая, набухает к середине, концы сходят на нет. «Закрыть позади» — стереть то, что уже нарисовано: клетка сквозь него видна, как на любой тетради.
// X, Y — где стоит (точки листа), H — рост; turn — повёрнут целиком (градусы, вокруг пояса)
export function pencil(g, L, X, Y, H, { seed = 1, blue = 1, turn = 0, part = 'all', wipe = true } = {}) {
  const c = Math.cos(-turn * Math.PI / 180), s = Math.sin(-turn * Math.PI / 180), at = p => { const x = p[0], y = p[1] - 0.55; return [X + (turn ? x * c - y * s : x) * H, Y - ((turn ? x * s + y * c : y) + 0.55) * H]; }; let n = 0; g.lineCap = g.lineJoin = 'round';
  const path = P => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
  for (const pass of ['lead', 'blue', 'ember']) { if (part !== 'all' && part !== pass) continue; n = 0;
    for (const q of L) {
      n++; const ink = q.ink === 'blue' ? 'blue' : q.ink === 'ember' ? 'ember' : 'lead'; if (ink !== pass) continue;
      if (ink === 'ember') { const [x, y] = at(q.pts[0]), r = Math.max(1.05, q.w * H * 0.5); g.fillStyle = INK.candle; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); continue; }
      const j = 0.004 * H + 0.12, P = soften(q.pts, q.fill ? 3 : 4).map((p, i) => { const [x, y] = at(p); return [x + (roll(seed * 7 + n, i >> 2) - 0.5) * j, y + (roll(seed * 11 + n, (i >> 2) + 40) - 0.5) * j]; });
      if (q.fill) { path(P); g.closePath(); if (q.ink === 'paper') { if (!wipe) continue; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(); g.restore(); } else { g.fillStyle = `rgba(${INK.lead},0.93)`; g.fill(); } continue; }
      const m = P.length; if (m < 2) continue; const w = Math.max(ink === 'blue' ? 0.7 : 0.95, q.w * H * (ink === 'blue' ? 1.05 : 1.2)), A = [], B = [];
      for (let i = 0; i < m; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = i / (m - 1), h = w * 0.5 * (q.close ? 1 : 0.45 + 0.7 * Math.sin(Math.PI * cl(u * 0.9 + 0.08)) ** 0.7) * (0.8 + 0.4 * roll(seed + n * 3, i >> 1)), nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h; A.push([P[i][0] + nx, P[i][1] + ny]); B.push([P[i][0] - nx, P[i][1] - ny]); }
      g.save(); if (ink === 'blue') { g.globalCompositeOperation = 'destination-over'; g.fillStyle = `rgba(${INK.blue},${0.8 * blue})`; } else g.fillStyle = `rgba(${INK.lead},0.9)`; path([...A, ...B.reverse()]); g.closePath(); g.fill(); g.restore();
    } }
}
// одна линия от руки — земля, камешек, рисунок на полях
function lineBy(g, P, w, a, seed, color = INK.lead) { if (P.length < 2) return; g.strokeStyle = `rgba(${color},${a})`; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i + 1 < P.length; i++) { g.lineWidth = w * (0.72 + 0.56 * roll(seed, i >> 1)); g.beginPath(); g.moveTo(...P[i]); g.lineTo(...P[i + 1]); g.stroke(); } }

// ═══ ЛИСТ НА ЭКРАНЕ ═══ журнал больше экрана: левая страница уходит за его край. W, H — страница, gx, gy — корешок и верх, red — черта полей, mh — рост фигурки, land — уровень земли
export function layoutFlip(w, h) {
  const tall = w < 620 && h > w, low = h < 460, H = tall ? Math.min(Math.round(h * 0.76), Math.round((w - 26) * 1.4)) : Math.min(Math.round(h * (low ? 0.86 : 0.83)), 720), W = tall ? w - 26 : Math.min(Math.round(H * 1.22), Math.round(w * 0.74)), gx = tall ? 13 : Math.round((w - W) / 2 + Math.min(90, w * 0.065)), gy = Math.round((h - H) / 2 - (tall ? 14 : low ? 10 : 12)), mh = Math.round(0.168 * Math.sqrt(W * H));
  return { w, h, W, H, gx, gy, tall, low, mh, red: Math.round(W * 0.805), land: H - Math.round(mh * 0.42), cell: Math.max(9, Math.round(H / 40)), edge: tall ? 4 : 7 };
}
// загнутый лист: a — сколько точек прошёл угол (0 — лежит, 2W — перевёрнут). Отдаёт сгиб: середина и нормаль к углу
export function foldAt(L, a) { const { W, H } = L, x = -a, y = -0.46 * a * (1 - a / (2 * W)), l = Math.hypot(x, y) || 1; return { mx: W + x / 2, my: H + y / 2, nx: -x / l, ny: -y / l }; }
// часть страницы по одну сторону сгиба: side 1 — у угла, −1 — у корешка
export function cutPage(L, f, side) { const P = [[0, 0], [L.W, 0], [L.W, L.H], [0, L.H]], out = [], d = p => side * ((p[0] - f.mx) * f.nx + (p[1] - f.my) * f.ny); for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], da = d(a), db = d(b); if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const k = da / (da - db); out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]); } } return out; }

// ═══ ХОД ═══ env: { host, calm, runs() → записи, size() → [w, h], dpr(), touch(), can(), free(), sound(что), onOpen(el), onClose(), canvas(w, h) — для проверок }
export const FLIP = { RATE: [10.5, 17], WARM: 3.5, FLY: [0.34, 0.2], CALM: 7, REST: 24, TORN: 0.2, GAZE: [1.3, 0.16] };
const WALKS = /^(KeyW|KeyA|KeyS|KeyD)$/, FORE = /^(KeyF|ArrowRight|ArrowDown|PageDown|Space)$/, BACK = /^(ArrowLeft|ArrowUp|PageUp|Backspace)$/;
// путь угла за полёт: медленный — как переворачивают; быстрый — над рисунком за пятидесятую секунды, остальное слева
export const sweep = (k, slow) => (slow ? smooth(k * 0.92 + 0.08 * k * k) : k < 0.12 ? 5.4 * k : 0.648 + 0.352 * ((k - 0.12) / 0.88) ** 1.1);
export function makeFlip(env) {
  const mk = (w, h) => (env.canvas ? env.canvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h })), st = { on: false, at: 0, L: null };
  let el = null, cv = null, g = null, dpr = 1, B = null, base = null, back = null, tooth = null, fly = [], dir = 0, held = '', heldFor = 0, due = 0, dirty = true, lift = 0, want = 0, gaze = 0, look = -1, still = 0, pause = 0, first = 0; const pics = new Map(), spare = [];
  const drop = (...L) => { for (const c of L) if (c && c.width !== undefined) c.width = c.height = 0; };
  function make() {
    if (el) return; el = document.createElement('div'); el.id = 'p3flip'; el.hidden = true; el.tabIndex = -1; for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', 'Журнал']]) el.setAttribute(k, v);
    el.style.cssText = 'position:absolute;inset:0;z-index:4;outline:none;touch-action:none;user-select:none;-webkit-user-select:none;opacity:.999'; env.host.append(el);
    el.addEventListener('click', e => { e.stopPropagation(); if (e.target.closest && e.target.closest('[data-do]')) O.close(); });
    const at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.button > 0 || (e.target.closest && e.target.closest('[data-do]'))) return; const p = at(e); if (!O.over(...p)) { O.close(); return; } if (el.setPointerCapture) try { el.setPointerCapture(e.pointerId); } catch (x) { /* не дали */ } hold('палец', O.side(...p)); });
    el.addEventListener('pointermove', e => { const p = at(e); if (held === 'палец') { const d = O.side(...p); if (d !== dir) hold('палец', d); } else if (e.pointerType === 'mouse') want = O.over(...p) && O.side(...p) > 0 && st.at < B.pages.length - 1 ? 1 : 0; });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { if (held === 'палец') let_(); });
    el.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); if (!st.on || Math.abs(e.deltaY) < 2) return; due -= Math.abs(e.deltaY) / 60; if (due <= 0) { due = 0.6; go(e.deltaY > 0 ? 1 : -1); } }, { passive: false });
  }
  // ── страница ── бумага одна на все листы: клетка, черта полей, волокно, побуревший край
  function paper(mirror) {
    const { W, H, cell, red } = st.L, c = mk(Math.round(W * dpr), Math.round(H * dpr)), q = c.getContext('2d'); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.fillStyle = INK.paper; q.fillRect(0, 0, W, H); if (mirror) { q.translate(W, 0); q.scale(-1, 1); }
    for (let i = 0, n = Math.round(W * H / 1100); i < n; i++) { const l = 2 + 7 * roll(i, 3), f = roll(i, 6) > 0.5; q.fillStyle = roll(i, 4) > 0.5 ? `rgba(255,246,223,${0.05 + 0.05 * roll(i, 5)})` : `rgba(${INK.sepia},${0.04 + 0.04 * roll(i, 5)})`; q.fillRect(roll(i, 1) * W, roll(i, 2) * H, f ? l : 1, f ? 1 : l * 0.6); }
    q.fillStyle = `rgba(${INK.blue},0.31)`; for (let x = red % cell; x < W; x += cell) q.fillRect(Math.round(x * dpr) / dpr, 0, 1 / Math.min(dpr, 1.5), H); for (let y = cell * 1.5; y < H; y += cell) q.fillRect(0, Math.round(y * dpr) / dpr, W, 1 / Math.min(dpr, 1.5));
    q.fillStyle = 'rgba(194,59,43,0.62)'; q.fillRect(red - 0.6, 0, 1.25, H);
    for (let i = 0, n = Math.round((W + H) * 0.8); i < n; i++) { const e = roll(i, 7) ** 4 * 12, s = Math.floor(roll(i, 8) * 3), t = roll(i, 9); q.fillStyle = `rgba(${INK.sepia},${0.08 + 0.14 * roll(i, 10)})`; q.fillRect(s === 0 ? W - e - 1 : t * W, s === 1 ? e : s === 2 ? H - e - 1 : t * H, 1 + roll(i, 11) * 1.5, 1); }
    // у корешка — штрихом: лист уходит в разворот
    for (let y = 1; y < H; y += 3) { const l = 9 + 9 * roll(y, 41); q.fillStyle = `rgba(${INK.sepia},0.3)`; q.fillRect(0, y, l * 0.55, 0.8); q.fillStyle = `rgba(${INK.sepia},0.16)`; q.fillRect(l * 0.55, y, l * 0.6, 0.8); }
    return c;
  }
  // рисунок листа — своим прозрачным слоем: нижний угол страницы
  const zone = () => { const { W, H, mh, land } = st.L, y = Math.max(0, Math.round(land - mh * 1.75)); return { x: 0, y, w: W, h: H - y }; };
  function picture(i) {
    let c = pics.get(i); if (c && i !== 'взгляд') return c; const Z = zone(), p = B.pages[i === 'взгляд' ? st.at : i]; if (!p || p.blank) return null; c = c || spare.pop() || mk(Math.round(Z.w * dpr), Math.round(Z.h * dpr)); const q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, c.width, c.height); q.setTransform(dpr, 0, 0, dpr, -Z.x * dpr, -Z.y * dpr);
    draw(q, p, i === 'взгляд' ? look : -1); q.globalCompositeOperation = 'destination-in'; q.fillStyle = q.createPattern(tooth, 'repeat'); q.fillRect(0, Z.y, Z.w, Z.h); q.globalCompositeOperation = 'source-over'; embers(q, p, i === 'взгляд' ? look : -1);
    pics.set(i, c); if (pics.size > 14) for (const k of pics.keys()) if (k !== i && k !== st.at && !fly.some(f => f.i === k)) { spare.push(pics.get(k)); pics.delete(k); break; } return c;
  }
  function draw(q, p, turned) {
    const { W, H, mh, red, land } = st.L, X = red + p.x * mh, seed = p.no * 13 + (turned > 0 ? turned : 0), O4 = p.pose === 'over' ? OVER[p.k] : null, Y = land + (O4 && O4.dy ? O4.dy * mh : 0);
    // земля: линия от руки и то, что на ней лежит, — едет под ним; у черты кончается
    { const a = X - mh * 2.9, from = Math.max(W * 0.05, a), P = []; for (let x = from; x <= red - 2; x += 9) P.push([x, land + 1.6 + 1.5 * Math.sin((x - X + p.s * mh) * 0.021) + 0.8 * (roll(p.no, Math.round(x)) - 0.5)]); lineBy(q, P, 1.15, 0.6, seed + 3);
      const w0 = p.s + (from - X) / mh, w1 = p.s + (red - X) / mh; for (let k = Math.floor(w0 / 0.31); k <= w1 / 0.31; k++) { const r = roll(k, 5), x = X + (k * 0.31 + 0.2 * roll(k, 6) - p.s) * mh; if (x < from + 4 || x > red - 8 || r < 0.3) continue; const y = land + 2; if (r < 0.62) lineBy(q, [[x, y + 5], [x + 7 + 8 * roll(k, 8), y + 4.6]], 0.9, 0.5, k + seed); else if (r < 0.84) lineBy(q, [[x - 3, y], [x - 1.6, y - 3.2], [x + 2, y - 3.6], [x + 4, y]], 0.9, 0.62, k + seed); else for (const d of [-3, 0, 3.4]) lineBy(q, [[x + d * 0.4, y], [x + d, y - 7 - 3 * roll(k, 9 + d)]], 0.8, 0.6, k + seed + d); } }
    // рисунки на полях: стоят там, где он их видел
    for (const m of p.seen || []) { const u = p.met && p.met[0] === m.kind ? p.met[1] : p.s > m.s - 1.2 + 0.01 ? 1 : 0, x = X + (m.s - p.s) * mh; if (u > 0 && x > -mh && x < red + mh * 0.4) doodle(q, m.kind, x, land, mh * 0.98, u, seed); }
    const L = strokesOf(p, turned); q.save(); q.beginPath(); q.rect(0, 0, red - 1, H); q.clip(); pencil(q, L, X, Y, mh, { seed, turn: O4 && O4.turn || 0, part: 'lead' }); q.restore();                     // за чертой его не дорисовали: одни построения
    pencil(q, L, X, Y, mh, { seed, turn: O4 && O4.turn || 0, part: 'blue', blue: O4 && O4.k > 3 ? 0.7 : 1 });
  }
  function embers(q, p, turned) { const { mh, red, land } = st.L, O4 = p.pose === 'over' ? OVER[p.k] : null; pencil(q, strokesOf(p, turned), red + p.x * mh, land + (O4 && O4.dy ? O4.dy * mh : 0), mh, { turn: O4 && O4.turn || 0, part: 'ember' }); }
  function doodle(q, kind, x, y, h, u, seed) { const D = DOODLES[kind]; if (!D) return; const n = D.reduce((s, l) => s + l.length, 0); let k = u * n; D.forEach((l, i) => { if (k <= 1) return; const P = l.slice(0, Math.min(l.length, Math.ceil(k))).map(([a, b], j) => [x + a * h + (roll(seed + i, j >> 1) - 0.5) * 0.7, y - b * h + (roll(seed + i + 9, j >> 1) - 0.5) * 0.7]); lineBy(q, P, Math.max(0.9, h * 0.0125 * (l.press || 1)), 0.82, seed + i); k -= l.length; }); }

  // ── кадр ── снизу вверх: крышка, стопка, лист, что лежит сверху; листы в полёте — новый ниже; корешки вырванных; закладка
  const shape = P => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const sheet = i => { const { W, H } = st.L, Z = zone(); g.drawImage(base, 0, 0, W, H); const c = picture(i === st.at && look >= 0 && B.pages[i].look ? 'взгляд' : i); if (c) g.drawImage(c, Z.x, Z.y, Z.w, Z.h); };
  const face = i => { sheet(i); stubs(i); if (i === B.mark) tape(); };
  // закладка — лента: вышла из корешка сверху, легла по листу мягкой волной и ушла за нижний край; тень от неё — штрихом
  const band = y => { const { W, H, tall } = st.L, u = y / H; return [W * (0.02 + 0.085 * smooth(u * 2.6)) + (tall ? 3 : 5) * Math.sin(u * 4.2 + 0.5) * smooth(u * 3) * (1 - smooth((u - 0.8) * 5)), (tall ? 6.5 : 8.5) * (1 - 0.14 * Math.sin(u * 5 + 1))]; };
  function tape() { const { H } = st.L, A = [], C = []; for (let y = 0; y <= H + 1; y += 6) { const [x, w] = band(y); A.push([x, y]); C.push([x + w, y]); } const [x1, w1] = band(H); A.push([x1, H + 1]); C.push([x1 + w1, H + 1]); g.fillStyle = `rgba(${INK.sepia},0.34)`; for (let y = 4; y < H; y += 3) { const [x, w] = band(y); g.fillRect(x + w, y, 2.4 + 1.4 * roll(y, 3), 0.9); } g.fillStyle = INK.red; shape([...A, ...C.reverse()]); g.fill(); g.fillStyle = 'rgba(13,11,10,0.2)'; for (let y = 1; y < H; y += 2) { const [x, w] = band(y); g.fillRect(x + w - 1.3, y, 1.3, 1); } }
  function render() {
    const L = st.L, { w, h, W, H, gx, gy, edge } = L, n = B.pages.length; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.save(); g.translate(gx, gy);
    g.fillStyle = 'rgba(13,11,10,0.62)'; g.fillRect(-W - edge + 6, -edge + 6, 2 * W + 2 * edge, H + 2 * edge); g.fillStyle = '#17120e'; g.fillRect(-W - edge, -edge, 2 * W + 2 * edge, H + 2 * edge); g.fillStyle = `rgba(217,207,184,0.28)`; g.fillRect(-W - edge, -edge, 2 * W + 2 * edge, 1);
    // стопки: справа — сколько осталось, слева — сколько прошло
    const right = Math.ceil((L.tall ? 4 : 6) * Math.sqrt((n - st.at) / n)), left = Math.ceil((L.tall ? 4 : 6) * Math.sqrt(st.at / n)); for (let k = right; k > 0; k--) { g.fillStyle = k % 2 ? '#d8cbaf' : '#efe5cf'; g.fillRect(0, 0, W + k * 0.8, H + k * 0.8); g.fillStyle = `rgba(${INK.sepia},0.5)`; g.fillRect(W + k * 0.8 - 0.6, 2, 0.6, H); g.fillRect(2, H + k * 0.8 - 0.6, W, 0.6); }
    for (let k = left; k > 0; k--) { g.fillStyle = k % 2 ? '#d8cbaf' : '#efe5cf'; g.fillRect(-W - k * 0.8, 0, W, H + k * 0.8); g.fillStyle = `rgba(${INK.sepia},0.5)`; g.fillRect(-W, H + k * 0.8 - 0.6, W - 2, 0.6); }
    if (st.at > 0 || !L.tall) g.drawImage(back, -W, 0, W, H);
    const top = fly.length && fly[0].d < 0 ? fly[0].under : st.at; g.fillStyle = `rgba(${INK.sepia},0.75)`; g.fillRect(-0.7, 0, 1.4, H); face(top); tail();
    // угол приподнят: под ним видно следующий рисунок
    const curl = !fly.length && lift > 0.5 && st.at < n - 1 ? [{ i: st.at, a: lift, d: 1 }] : []; if (curl.length) face(st.at + 1);
    for (const f of fly.length ? fly : curl) leaf(f);
    g.restore();
  }
  function leaf(f) {
    const { W, H } = st.L, F = foldAt(st.L, f.a), near = cutPage(st.L, F, -1), far = cutPage(st.L, F, 1); if (near.length > 2) { g.save(); shape(near); g.clip(); face(f.i); g.restore(); } if (far.length < 3) return;
    const flip = ([x, y]) => { const d = 2 * ((x - F.mx) * F.nx + (y - F.my) * F.ny); return [x - d * F.nx, y - d * F.ny]; }, Q = far.map(flip), a = Math.atan2(F.ny, F.nx), size = Math.min(1, f.a / 60);
    // тень на нижнем листе — штрихом вдоль сгиба
    g.save(); shape(far); g.clip(); g.translate(F.mx, F.my); g.rotate(a); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(${INK.sepia},${0.42 * (1 - k / 7)})`; g.fillRect((1.5 + k * 2.6 + k * k * 0.34) * size, -2 * W, 0.9, 4 * W); } g.restore();
    g.save(); shape(Q); g.clip(); g.save(); g.translate(F.mx, F.my); g.rotate(a); g.scale(-1, 1); g.rotate(-a); g.translate(-F.mx, -F.my); g.drawImage(base, 0, 0, W, H); g.restore();
    g.translate(F.mx, F.my); g.rotate(a); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(${INK.sepia},${0.3 * (1 - k / 9)})`; g.fillRect(-(2 + k * 3.4 + k * k * 0.5) * size, -2 * W, 0.8, 4 * W); } g.restore();
    shape(Q); g.strokeStyle = `rgba(${INK.sepia},0.7)`; g.lineWidth = 0.9; g.stroke();
  }
  // корешки: лист, перед которым вырвано, — у разворота торчат рваные полоски
  function stubs(i) { const p = B.pages[i]; if (!p || !p.torn) return; const { H, W } = st.L, m = Math.min(9, 1 + Math.round(Math.sqrt(p.torn) * 1.5)); for (let k = m; k > 0; k--) { const w = Math.min(W * 0.16, 9 + k * 4.2 + 8 * roll(k, p.no)), P = [[0, 0]]; for (let y = 0; y <= H + 5; y += 5 + 4 * roll(y, k)) P.push([w * (0.72 + 0.34 * roll(Math.round(y / 23), k * 7 + p.no)) + 3.4 * (roll(Math.round(y), k) - 0.5), Math.min(y, H)]); P.push([0, H]); g.fillStyle = k % 2 ? '#efe5cf' : '#e2d6bc'; shape(P); g.fill(); g.strokeStyle = `rgba(${INK.sepia},0.62)`; g.lineWidth = 0.8; g.beginPath(); P.slice(1, -1).forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } }
  // закладка лежит на первом листе последнего хода; хвост виден всегда
  function tail() { const { H, edge, tall } = st.L, [x, w] = band(H), y = H + edge + (tall ? 16 : 26); g.fillStyle = INK.red; shape([[x, H - 1], [x + w, H - 1], [x + w, y], [x + w / 2, y - w * 0.6], [x, y]]); g.fill(); }

  // ── ход листов ── d: 1 вперёд, −1 назад
  function go(d) {
    const n = B.pages.length, to = st.at + d; if (to < 0 || to >= n) return false; look = -1; gaze = 0; still = 0;
    const p = B.pages[d > 0 ? to : st.at]; env.sound(p && p.torn ? 'torn' : 'leaf'); if (p && p.torn && held) pause = FLIP.TORN;                               // палец спотыкается о корешки
    if (env.calm) { st.at = to; dirty = true; return true; }
    const slow = !fly.length && !(held && heldFor > 0.4);
    if (d > 0) { if (fly.length && fly[0].d < 0) fly = []; fly.unshift({ i: st.at, a: Math.max(1, lift), a0: lift, t: 0, d: 1, slow }); st.at = to; } else { if (fly.length && fly[0].d > 0) fly = []; fly.push({ i: to, a: 2 * st.L.W, a0: 0, t: 0, d: -1, under: st.at, slow }); if (fly.length > 1) fly.forEach(f => (f.under = fly[0].under)); st.at = to; }
    if (fly.length > 6) { if (d > 0) fly.pop(); else { fly.shift(); fly.forEach(f => (f.under = fly[0].i + 1)); } } lift = 0; dirty = true; return true;
  }
  function hold(by, d) { const n = B.pages.length; if (d > 0 && st.at >= n - 1) d = -1; else if (d < 0 && st.at <= 0) d = 1; held = by; dir = d; heldFor = 0; still = 0; if (go(d)) due = 1.5 / FLIP.RATE[0]; }               // нажал — лист уже пошёл; дошёл до конца — следующее нажатие ведёт обратно
  function let_() { held = ''; dir = 0; heldFor = 0; still = 0; }
  const O = {
    get on() { return st.on; }, get el() { make(); return el; }, st, get book() { return B; }, get flying() { return fly.length; }, get look() { return look; },
    open() {
      if (st.on || !env.can()) return false; const runs = env.runs(); if (!runs.length) return false; make(); B = bookOf(runs); st.on = true; st.at = B.mark; fly = []; look = -1; gaze = still = lift = want = pause = 0; let_(); first = env.calm ? 0 : 1;
      el.hidden = false; el.innerHTML = `<canvas class="fc" role="img" aria-label="Журнал" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;cursor:pointer"></canvas><button type="button" data-do="close" style="position:absolute;right:max(12px,env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));appearance:none;margin:0;padding:7px 10px;border:0;background:rgba(13,11,10,.78);color:#D9CFB8;font:500 11px/1.3 var(--ui);letter-spacing:.06em;cursor:pointer">${env.touch() ? 'закрыть' : 'esc — закрыть'}</button>`;
      cv = el.querySelector('.fc'); fit(); env.free(); env.sound('open'); if (env.onOpen) env.onOpen(el); if (el.focus) el.focus({ preventScroll: true }); return true;
    },
    close(quiet = false) { if (!st.on) return; st.on = false; fly = []; let_(); el.hidden = true; el.innerHTML = ''; drop(cv, base, back, ...pics.values(), ...spare); pics.clear(); spare.length = 0; cv = g = base = back = null; if (!quiet) env.sound('lay'); if (env.onClose) env.onClose(); },
    resize() { if (st.on) { fly = []; fit(); } },
    // где палец: на журнале ли; на правой странице — вперёд, на левой и у корешка — назад
    over(x, y) { const L = st.L; return !!L && x < L.gx + L.W + L.edge + 4 && y > L.gy - L.edge && y < L.gy + L.H + L.edge; }, side(x) { const L = st.L; return x > L.gx + L.W * (L.tall ? 0.36 : 0.22) ? 1 : -1; },
    key(code, repeat = false) {
      if (!st.on) return false; if (WALKS.test(code)) { O.close(); return false; } if (code === 'Escape' || code === 'KeyE' || code === 'Enter') { if (!repeat) O.close(); return true; }
      const f = FORE.test(code), b = BACK.test(code); if (!f && !b) return 'mute'; if (code === 'Space' && typeof document !== 'undefined' && document.activeElement && document.activeElement.tagName === 'BUTTON') return 'mute'; if (held === code || (repeat && held)) return true; hold(code, f ? 1 : -1); return true;                               // открыл журнал и не отпускает F — повторы клавиши и есть «держит»
    },
    up(code) { if (st.on && (!code || held === code)) let_(); },
    tick(dt) {
      if (!st.on) return; const L = st.L; if (first > 0) { first -= dt; want = first > 0.25 && first < 0.8 ? 1.6 : 0; }                                              // раскрылся — угол вздохнул: его можно листать
      if (held) { const was = heldFor; heldFor += dt; if (pause > 0) pause -= dt; else if (heldFor > 0) { if (was <= 0) due = 0; due -= dt; const rate = env.calm ? FLIP.CALM : mix(FLIP.RATE[0], FLIP.RATE[1], smooth(heldFor / FLIP.WARM - 0.4)); let k = 3; while (due <= 0 && k--) { if (!go(dir)) { due = 1; break; } due += 1 / rate; if (pause > 0) break; } } } else still += dt;
      for (const f of fly) { f.t += dt / FLIP.FLY[f.slow ? 0 : 1]; f.a = Math.max(1, f.a0 + (2 * L.W - f.a0) * sweep(f.d > 0 ? cl(f.t) : 1 - cl(f.t), f.slow)); } if (fly.length) { const n0 = fly.length; fly = fly.filter(f => f.t < 1); if (fly.length !== n0 && fly.length && fly[0].d < 0) fly.forEach(f => (f.under = fly[0].i + 1)); dirty = true; }
      const rest = env.calm ? FLIP.REST * 0.8 : FLIP.REST * (1 + want * 0.9) * (L.tall ? 0.85 : 1); if (!fly.length && !held && Math.abs(rest - lift) > 0.3) { lift += (rest - lift) * (1 - Math.exp(-dt / 0.09)); dirty = true; }
      // последняя страница: ничего не движется — и он оборачивается
      if (B.pages[st.at].look && !fly.length && !held && still > FLIP.GAZE[0] && look < 5) { gaze += dt; if (look < 0 || gaze > FLIP.GAZE[1] * (look === 4 ? 4 : 1)) { gaze = 0; look++; dirty = true; } }
      if (dirty && g) { dirty = false; render(); }
    },
  };
  function fit() {
    const [w, h] = env.size(); dpr = Math.min(2, Math.max(1, env.dpr ? env.dpr() : 1), Math.max(1, Math.sqrt(4.6e6 / (w * h)))); st.L = layoutFlip(w, h); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); g = cv.getContext('2d'); drop(base, back, ...pics.values(), ...spare); pics.clear(); spare.length = 0; base = paper(false); back = paper(true); tooth = tooth || toothTile(mk); dirty = true; lift = 0; render(); dirty = false;
  }
  return O;
}
// бумага шершавая: карандаш ложится на её зубцы (та же мера, что у плана: plan.js toothTile)
function toothTile(cv) { const c = cv(96, 96), g = c.getContext('2d'), im = g.createImageData(96, 96); for (let i = 0; i < 96 * 96; i++) { const v = roll(i, 77); im.data[i * 4 + 3] = v > 0.9 ? 110 : v > 0.66 ? 200 : 255; } g.putImageData(im, 0, 0); return c; }
