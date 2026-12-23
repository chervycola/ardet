// ═══════════════════════════════════════
// ПЕЧАТЬ РАСПАДА — числа и раскладка. Канон (WORLD_WEAVE §3½): за огнём «мир квантуется в серию точек без «между» — шкала распада =
// константа RASTER ротапринта, стиль и есть индикатор. Тепло не растрируется до последнего». Кадр становится экраном, к которому
// подошли слишком близко: клетка крупнее, между точками — ночь, порог в клетке — Байер 4×4, машинный, вместо живого синего шума.
// Пороги и доли — прежней игры (src/world/brainrot.js, src/render/feedPanels.js); равенство держат проверки «край · печать».
//   0,15 решётка · 0,3 пишется прошлое · 0,35 ряды рвутся · 0,55 полосы ленты · 0,6 крупные клетки · 0,8 провалы кадра · 0,95 и тепло
// Печатает render.js (postPass): коды кадра до распада (POST_FS, uMode 3) → клетки (CELL_FS) → оттиск (ROT_FS); прошлое — слоями
// (TAPE_FS). Мера — точка прежней игры: 360 рядов на высоту кадра, на телефоне стоя — 230 точек на ширину (src/render/scaler.js).
// Чистый модуль: холста и WebGL не зовёт.
// ═══════════════════════════════════════

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const rnd = n => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };   // жребий прежней игры (brainrot.js)

export const AT = { GRID: 0.15, REC: 0.3, TEAR: 0.35, TAPE: 0.55, BLOCK: 0.6, DROP: 0.8, WARM: 0.95 };
export const unitOf = (w, h) => Math.min(h / 360, w / 230);              // точка прежней игры в точках кадра

// ── решётка: сторона клетки — целыми точками прежней игры, ступенями от 1 до 8 ──
export const stepOf = k => (k < AT.GRID ? 0 : Math.min(8, 1 + Math.floor((k - AT.GRID) / (1 - AT.GRID) * 7 + 1e-6)));
// вглубь — сразу, назад — с запасом: у самого порога решётка не прыгает туда-сюда (was — нынешняя ступень, −1 — ещё нет)
export const stepNear = (k, was) => { const n = stepOf(k); return was >= 0 && n < was ? Math.min(was, stepOf(k + 0.012)) : n; };
// c — сторона клетки, d — точка в ней (дальше — ночь), ox, oy — начало решётки левее и ниже кадра: посередине кадра — клетка с номером,
// кратным четырём, и с новой ступенью решётка раздаётся от середины; cols, rows — сколько клеток
export function gridOf(n, w, h) {
  if (!n) return null;
  const c = Math.max(2, Math.round(n * unitOf(w, h))), d = c < 3 ? c : Math.round(c * 0.62);
  const at = s => 4 * c * Math.ceil(s / 2 / (4 * c)) - Math.floor(s / 2), ox = at(w), oy = at(h);
  return { n, c, d, ox, oy, cols: Math.ceil((w + ox) / c), rows: Math.ceil((h + oy) / c) };
}
// сколько остаётся: dens — доля клеток светлой массы (до 0,65 — все, у падения — каждая восьмая), line — доля клеток, которыми держится
// линия, ash — доля точек, ушедших из кости в пепел, warm — доля клеток, где и тепло уже точками
export const inkOf = k => ({
  dens: 1 - 0.88 * clamp((k - 0.65) / 0.35, 0, 1), line: 1 - 0.9 * smooth((k - 0.32) / 0.6),
  ash: smooth((k - 0.3) / 0.32), warm: clamp((k - AT.WARM) / 0.05, 0, 1),
});

// ── сбои: часы общие, 8 раз в секунду («меньше движения» — 2), и каждый держится своё число долей ──
export const HZ = { PLAY: 8, CALM: 2 };
const beat = (tick, calm) => Math.floor(tick * (calm ? HZ.CALM : HZ.PLAY) / 60 + 1e-6);
const slot = (b, i, lo, span) => { const hold = lo + Math.floor(rnd(i * 5 + 3) * span); return Math.floor((b + i) / hold) + i * 101; };
// рваные ряды: [ряд клеток от, до, сдвиг в точках кадра]. Едет сам ряд, с точками, и не на целое число клеток: решётка ровная, и
// разрыв в ней виден сразу; полоса вдвое выше прежней — в пустыне рвать нечего, кроме горизонталей
export function tearsOf(k, tick, calm, g, w, h) {
  const u = unitOf(w, h), n = g && k > AT.TEAR ? Math.floor((k - AT.TEAR) * 22) : 0, b = beat(tick, calm), out = [];
  for (let i = 0; i < n; i++) {
    const s = slot(b, i, 1, 3), y = Math.floor(rnd(s * 7 + i) * g.rows), hh = 1 + Math.floor(rnd(s * 3 + i * 5) * (2 + k * 9));
    let dx = Math.round((rnd(s + i * 11) - 0.5) * k * 46 * (calm ? 0.5 : 1) * u);
    if (dx % g.c === 0) dx -= Math.sign(dx || -1) * (g.c >> 1);
    out.push([y, y + Math.max(1, Math.round(2 * hh * u / g.c)), dx]);
  }
  return out;
}
// крупные клетки: [x, y, сторона] — несколько клеток слиплись в одну и печатают её середину
export function blocksOf(k, tick, calm, g, w, h) {
  const u = unitOf(w, h), n = g && k > AT.BLOCK ? Math.floor((k - AT.BLOCK) * 70 + 1e-9) : 0, b = beat(tick, calm), out = [];
  for (let i = 0; i < n; i++) {
    const s = slot(b, i, 4, 5), side = clamp(Math.round((4 + Math.floor(rnd(i * 3 + s) * 10)) * u / g.c), 2, 4);
    out.push([Math.floor(rnd(s * 13 + i) * g.cols) - (side >> 1), Math.floor(rnd(s * 17 + i) * g.rows) - (side >> 1), side]);
  }
  return out;
}
// провалы кадра: [ряд от, до] — в точках кадра, во всю ширину
export function dropsOf(k, tick, calm, w, h) {
  const u = unitOf(w, h), n = k > AT.DROP ? Math.floor((k - AT.DROP) * 25 + 1e-9) : 0, b = beat(tick, calm), out = [];
  for (let i = 0; i < n; i++) { const s = slot(b, i, 4, 6), y = Math.floor(rnd(s * 29 + i) * h); out.push([y, y + Math.max(1, Math.round((1 + Math.floor(rnd(i + s) * 6)) * u))]); }
  return out;
}

// ── лента: прошлое кадра. Пишется пять раз в секунду, 44 записи — ≈8,8 с. Раскладка, задержки, вход и прокрутка — прежней игры,
// число в число (src/render/feedPanels.js: сам модуль тянет за собой экран той игры) ──
export const TAPE = { EVERY: 12, KEEP: 44, GAP: 3, MAX: 4 };
// полоса: s — сколько ширин от середины; delay — секунд назад; at — с какой доли распада
export const SLOTS = [{ s: 1, delay: 2, at: 0.55 }, { s: -1, delay: 4, at: 0.65 }, { s: 2, delay: 8, at: 0.78 }, { s: -2, delay: 6, at: 0.78 }];
export const panelWidth = (w, h) => Math.max(24, Math.round(Math.min(h * 9 / 16, w / 2.2)));   // 9:16, на узком экране — не шире половины
export function layout(k, w, h) {
  const pw = panelWidth(w, h), cx0 = Math.floor((w - pw) / 2), panels = [];
  for (const q of SLOTS) {
    const alpha = clamp((k - q.at) / 0.08, 0, 1), x = cx0 + q.s * pw, x0 = Math.max(0, x), x1 = Math.min(w, x + pw);
    if (alpha > 0 && x1 - x0 >= 4) panels.push({ s: q.s, delay: q.delay, x: x0, w: x1 - x0, src: x0 - x, alpha });
  }
  return { pw, cx0, panels };
}
// какую запись показать: последнюю, что не моложе задержки; нет такой — самую старую
export function pickIndex(frames, now, delay) { let best = frames.length ? 0 : -1; for (let i = 0; i < frames.length; i++) if (frames[i] <= now - delay * 60) best = i; return best; }
export const makeTape = () => ({ hist: [], free: [], used: 0, last: -1e9, scroll: 0, at: -1, stills: new Map() });
export const tapeSize = (w, h) => ({ w: layout(0, w, h).pw, x: layout(0, w, h).cx0, h });
// слой под новую запись: старшие отпускаются; слой, на котором застыла полоса, не трогают
function tapeRoom(tp) {
  const held = new Set(tp.stills.values());
  while (tp.hist.length >= TAPE.KEEP) { const o = tp.hist.shift(); if (!held.has(o.l)) tp.free.push(o.l); }
  return tp.free.length ? tp.free.pop() : tp.used++;
}
export const TAPE_LAYERS = TAPE.KEEP + TAPE.MAX;                          // с запасом на застывшие полосы («меньше движения»)
// шаг: k — распад, tick — часы. Отдаёт { rec — в какой слой записать этот кадр (−1 — не сейчас), panels } — полосы на кадре:
// { x, w — где лежит, src — с какой точки записи, layer, off — насколько прокручена вверх (точек кадра), gap — шов, a — проявилась, edge — где линия ночи }
export function tapeStep(tp, { k, tick, w, h, calm }) {
  if (k < AT.REC) { if (tp.hist.length) Object.assign(tp, makeTape()); return { rec: -1, panels: [] }; }   // отпустило — прошлое забыто
  if (tick < tp.last) { tp.last = -1e9; tp.at = -1; }
  let rec = -1;
  if (tick - tp.last >= TAPE.EVERY - 1e-6) {
    while (tp.hist.length && tick - tp.hist[0].f > (TAPE.KEEP + 1) * TAPE.EVERY) { const o = tp.hist.shift(); if (![...tp.stills.values()].includes(o.l)) tp.free.push(o.l); }
    rec = tapeRoom(tp); tp.hist.push({ l: rec, f: tick }); tp.last = tick;
  }
  const u = unitOf(w, h), vh = h / u, loop = vh + TAPE.GAP, L = layout(k, w, h).panels, frames = tp.hist.map(o => o.f);
  for (const s of [...tp.stills.keys()]) if (!calm || !L.some(p => p.s === s)) { const l = tp.stills.get(s); tp.stills.delete(s); if (!tp.hist.some(o => o.l === l) && ![...tp.stills.values()].includes(l)) tp.free.push(l); }
  if (!calm) { const dt = tp.at < 0 ? 1 : clamp(tick - tp.at, 0, 4); tp.scroll = (tp.scroll + dt * (0.3 + 0.45 * k)) % loop; }   // лента едет вверх
  tp.at = tick;
  const panels = L.map(p => {
    let layer = tp.hist[pickIndex(frames, tick, p.delay)].l;
    if (calm) { if (!tp.stills.has(p.s)) tp.stills.set(p.s, layer); layer = tp.stills.get(p.s); }
    const off = ((calm ? 0 : tp.scroll) + p.s * 97 + 400) % loop;
    return { x: p.x, w: p.w, src: p.src, layer, off: Math.floor(off * u), gap: Math.round(TAPE.GAP * u), a: p.alpha, edge: p.s > 0 ? p.x : p.x + p.w - 1, s: p.s, delay: p.delay };
  });
  return { rec, panels };
}

// ── ступень сменилась — новая решётка ложится строкой развёртки, а не вся разом: вглубь — сверху вниз, назад — снизу вверх ──
export const WIPE = 21;                                                   // шагов по 1/60 с
export const makeWipe = () => ({ n: -1, from: 0, at: 0 });
// отдаёт { n — ступень, from — прежняя (легла не вся), part — доля кадра, где уже новая, down — идёт вниз }
export function wipeStep(st, n, tick) {
  if (st.n < 0) { st.n = n; st.from = n; st.at = tick - WIPE; }
  else if (n !== st.n) { st.from = st.n; st.n = n; st.at = tick; }
  const part = clamp((tick - st.at) / WIPE, 0, 1);
  return { n: st.n, from: st.from, part: st.from === st.n ? 1 : part, down: st.n > st.from };
}

// ── дрожь воздуха у огня: на сколько точек ходят ряды (1–3); «меньше движения» — вчетверо слабее ──
export const heatAmp = (heat, calm) => 3 * clamp(heat || 0, 0, 1) * (calm ? 0.25 : 1);
// где огонь от глаза: [куда, x и z; сколько до него; ] — по кольцу (F.rim: середина городка от глаза и полуразмеры, r — радиус кольца)
export function fireSide(rim, r) {
  if (!rim) return [0, 1, 1e4];
  const dx = -rim[0], dz = -rim[1], qx = Math.sign(dx) * Math.max(0, Math.abs(dx) - rim[2]), qz = Math.sign(dz) * Math.max(0, Math.abs(dz) - rim[3]), l = Math.hypot(qx, qz);
  if (l < 1e-6) return [0, 1, 1e4];
  const s = r - l, k = s < 0 ? -1 : 1;                                     // за кольцом огонь — за спиной наружу смотрящего
  return [qx / l * k, qz / l * k, Math.abs(s)];
}

// ── форма, которую распад не берёт: где она в кадре — [x0, y0, x1, y1] точек, null — не видна; b — её рамка в сцене, VP — по столбцам ──
export function boxOf(pos) {
  if (!pos || !pos.length) return null;
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let a = 0; a < 3; a++) { const v = pos[i + a]; if (v < b[a]) b[a] = v; if (v > b[a + 3]) b[a + 3] = v; }
  return b;
}
export function screenBox(b, VP, w, h, pad = 3) {
  if (!b) return null;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, back = 0;
  for (let i = 0; i < 8; i++) {
    const X = b[i & 1 ? 3 : 0], Y = b[i & 2 ? 4 : 1], Z = b[i & 4 ? 5 : 2], q = VP[3] * X + VP[7] * Y + VP[11] * Z + VP[15];
    if (q < 1) { back++; continue; }
    const x = ((VP[0] * X + VP[4] * Y + VP[8] * Z + VP[12]) / q * 0.5 + 0.5) * w, y = ((VP[1] * X + VP[5] * Y + VP[9] * Z + VP[13]) / q * 0.5 + 0.5) * h;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (back === 8) return null;
  if (back) return [0, 0, w, h];                                           // стоит вплотную: часть рамки за глазом
  const r = [Math.max(0, Math.floor(x0) - pad), Math.max(0, Math.floor(y0) - pad), Math.min(w, Math.ceil(x1) + pad), Math.min(h, Math.ceil(y1) + pad)];
  return r[0] < r[2] && r[1] < r[3] ? r : null;
}

// ── падение (F.sink): номер стихии оттиску; окошки хлама — прямоугольниками, верхние последними ──
export const SINK = { sand: 1, ice: 2, lake: 3, junk: 4 };
export const WINS = 32;
// окошки сыплются сверху и ложатся: сперва мелкие, потом крупнее, места — вразброс, но ровно по кадру (последовательность R2);
// к f = 0,85 кадр завален, что осталось открытым, гаснет в оттиске; «меньше движения» — не падают, а встают на место. [x0, y0, x1, y1]
// — от низа кадра
export function winsOf(f, w, h, calm = false) {
  const u = unitOf(w, h), out = [];
  for (let i = 0; i < WINS; i++) {
    const k = i / (WINS - 1), fall = (f - 0.03 - 0.72 * Math.pow(k, 0.8)) / 0.1;
    if (fall <= 0) break;
    const big = k * k, W = Math.round(Math.min((58 + rnd(i * 2) * 58) * u * (1 + 3 * big), w * (0.55 + 0.25 * big))), H = Math.round(Math.min((36 + rnd(i * 3) * 26) * u * (1 + 3.2 * big), h * 0.62));
    const px = (0.5 + (i + 1) * 0.7548776662) % 1, py = (0.5 + (i + 1) * 0.5698402910) % 1;
    const x = Math.round(px * w - W * (0.2 + 0.6 * px)), y = Math.round(py * h - H * (0.25 + 0.72 * py)), e = calm ? 1 : clamp(fall, 0, 1), dy = Math.round((1 - e * e) * (h - y + 4));
    out.push([x, y + dy, x + W, y + dy + H]);
  }
  return out;
}
