// ═══════════════════════════════════════
// НА ПОЛЯХ — ЗВУК (weave/MARGIN_ROT_2026-12-31.md §4.5). Правила — как у всего верха (oversound.js): жеста не было или звук спит — ни узла; ползунок — «атмосфера»; не музыка.
//   Карандаш ростом с башню, а звук у него настоящий: маленький, сухой, у самого уха. Глаз видит великана, ухо слышит стол — и мера места сбита. С той стороны, где он ходит, —
//   грифель и дерево самого карандаша; под ногами, отовсюду, — доска под листом: чем он дальше, тем меньше шороха и тем больше стола. И равнине без края отвечает маленькая
//   комната: вокруг каждого стука — спальня (room). Глазу про неё ещё не сказали.
//   Бумага здесь — дорожка пластинки: волокна записаны раз, острие читает их со своим ходом. Быстрее ведёт — выше и громче, отпускает — тоньше. Так трение и устроено: касания острия
//   о шершавое, высота — от хода (Thoret, Aramaki, Kronland-Martinet и др., 2012–2016); по одному такому звуку люди узнают, что рисуют.
//   Голос дерева снят с записи настоящего карандаша (CC0, OpenGameArt): 500, 800, 1000 и 1600 герц, а выше двух тысяч — ровный шорох. Чужое ухо (YAMNet) без дерева слышит
//   баллончик с краской, с ровным ходом — ударную установку, а с гулом доски в такт — неприличное. Оттого дерево — главное, ход живой (margin.js hand), а доска не стучит.
//   Зовёт margingame.js: tick — каждый шаг мира, event — событие счёта, hush — всё смолкло. Журналу — riffle и shut, падению — pull.
// ═══════════════════════════════════════
import { ctx, out, filt, amp, chain, panner, wave, layer, run, ride, quit, stage, ready, anew } from './undersound.js';
import { grain, play, panOf, backOf, FOOT_LV } from './oversound.js';
import { loudOf } from './postsound.js';
import { FEET } from './soundgrain.js';
import { MG } from './margin.js';

const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (a, b) => a + (b - a) * Math.random(), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };

export const MSN = {
  DOWN: 0.62,                                              // доля штриха, что идёт по бумаге (margin.js stroke: u < 0.62); сверено проверкой
  LAG: 0.018,                                              // опоздание, одно на всех: штрих начинается между кадрами, и без него ход дрожал бы вместе с кадрами
  V0: 240,                                                 // ход острия, ед/с, при котором дорожка читается как записана
  SIDE: 0.62, NEAR: 230,                                   // насколько в сторону; за сколько единиц звук слабеет вдвое: в жизни — втрое раньше, но он у самого уха
  LV: { lead: 0.035, chase: 0.039, fill: 0.03, doodle: 0.034, desk: 0.9, high: 0.9, rod: 7, wood: 2.4, air: 0.009 },
  // тело карандаша и доска: [герц, узость, доля]
  ROD: [[505, 8, 0.6], [800, 7, 1], [1010, 10, 0.62], [1610, 9, 0.5], [2240, 8, 0.4]], DESK: [[140, 1.6, 0.7], [290, 2.2, 0.8], [505, 4, 0.5]],
  // штрих: [доля пути, грифель, дерево, ход]. Коснулся; повёл; нажим сходит раньше хода — к концу тоньше и светлее — и отрыв
  STROKE: [[0.02, 0.3, 1.7, 0.7], [0.09, 0.8, 0.9, 0.88], [0.22, 1, 0.9, 1.04], [0.42, 0.84, 0.6, 1.1], [0.7, 0.45, 0.24, 1.06], [0.9, 0.14, 0.05, 1], [1, 0, 0, 0.94]],
  // назад рука бумаги почти не касается — почти: без этого возврата слышна не рука, а барабанщик
  BACK: [[0.12, 0.2, 0.1, 0.8], [0.35, 1, 0.8, 0.9], [0.65, 0.7, 0.6, 0.86], [1, 0, 0, 0.7]], GRAZE: { lead: 0.22, chase: 0.45, fill: 0.65 },
  TONE: { lead: [1, 1], chase: [1.15, 1], fill: [0.95, 0.78] },     // сколько в штрихе дерева и насколько он острый
  TICK: [0.35, 1.05],                                      // как слышно касание в начале штриха: от — до
  WAVER: { lead: [-3.5, 2.2], chase: [-7, 3], fill: [-3, 2] },   // насколько один штрих громче другого, дБ
  // линия рисунка: длинную черту рука тянет не разом, а в несколько движений: потянула (pull — во сколько раз скорее, run — сколько секунд) — замялась (ease, lull). Начинается тихо и
  // набирает ход, хвост — чуть выше. fast: рисует он медленнее, чем штрихует, но карандаш и бумага те же — и голос тот же: прочти дорожку по-честному вдвое медленнее, и это уже не шорох,
  // а треск. Ровная черта в секунду длиной чужому уху — неприличное, а громкая точка перед ней — хлопушка
  LINE: { tick: 0.25, wood: 1, fast: 4.5, from: 0.25, pull: [1, 1.6], run: [0.12, 0.34], ease: [0.02, 0.2], lull: [0.05, 0.12], flick: 1.2 },
  CRUMB: [2.6, 6.2],                                       // вдогонку грифель крошится раз в столько секунд
  FLIP: 12.2,                                              // листов в секунду — не чаще
};
// громкость разовых — на слух, дБ(А) на выходе, когда рядом (мера почт, postsound.js LOUD: шаг −50…−53, бумага −52). Листы: чем чаще, тем каждый тише, — общая сила ровная
export const LOUD = { touch: -53, dot: -60, tuk: -52, snap: -52, crumb: -61, sheet: -54, stack: -53, card: -60.5, leaf: -58.5, page: -56, slap: -54.5, waft: -60, edge: -56, gap: -57, cover: -52 };

// ── дорожка ── волокна бумаги: пять тысяч зацепок в секунду, немногие громкие, и густо они лежат не ровно, а хлопьями по одному-пяти миллиметрам
let pulpB = null; anew.push(() => { pulpB = null; });
export function pulpOf(sr, sec = 3.4, rnd = Math.random) {
  const n = Math.floor(sr * sec), d = new Float32Array(n); let fl = 0.8, to = 0.8, left = 0, top = 0;
  for (let x = 0; x < n;) {
    if ((left -= 1) <= 0) { left = 10 + 60 * rnd(); to = 0.45 + 0.85 * rnd(); } fl += 0.06 * (to - fl);
    const m = 1 + Math.floor(sr * (0.00001 + 0.00012 * rnd() ** 2)), a = fl * (0.16 + 0.84 * rnd() ** 2.4) * (rnd() < 0.5 ? -1 : 1), i0 = Math.floor(x);
    for (let j = 0; j < m; j++) d[(i0 + j) % n] += a * Math.sin(Math.PI * (j + 0.5) / m);
    x += sr / 5200 * (0.25 + 1.5 * rnd());
  }
  let lp = 0; const k = 1 - Math.exp(-TAU * 30 / sr); for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { lp += k * (d[i] - lp); if (r) { d[i] -= lp; top = Math.max(top, Math.abs(d[i])); } }
  for (let i = 0; i < n; i++) d[i] /= top; return d;
}
const bufOf = (d, sr = ctx.sampleRate) => { const b = ctx.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); return b; };
const pulp = () => { const s = ctx.createBufferSource(); s.buffer = pulpB ||= bufOf(pulpOf(ctx.sampleRate)); s.loop = true; return s; };

// ── карандаш ── один голос на всё время: дорожка, на ней — нажим (отдельно грифелю и дереву), а дальше — тело карандаша и доска
let P = null; anew.push(() => { P = null; });
const nearOf = d => MSN.NEAR / (MSN.NEAR + Math.max(0, d - 34));
function pencilUp() {
  const L = layer(); L.src0 = run(L, pulp(), R(0, 3)); L.rate = L.src0.playbackRate; L.lead = amp(0); L.wood = amp(0); L.at0 = -1; L.end = L.sure = 0;
  L.hand = amp(1); chain(run(L, wave(6.5), R(0, 8)), amp(0.28), L.hand.gain);                         // нажим живой: рука дрожит
  // ухо: ближнее слышит раньше, громче и ярче, дальнее — на полмиллисекунды позже и глуше. Так слышно то, что у самой головы, а не между колонок
  L.in = amp(1); L.lid = filt('lowpass', 9000, 0.4); L.in.connect(L.lid); L.ear = [-1, 1].map(s => { const q = ctx.createDelay(0.01), f = filt('lowpass', 8600, 0.4), g = amp(0.7); chain(L.lid, q, f, g, panner(s), L.g); return { s, q: q.delayTime, f: f.frequency, g: g.gain }; });
  const hp = filt('highpass', 1500, 0.5), l1 = filt('lowpass', 7900, 0.6), l2 = filt('lowpass', 8300, 0.9), body = amp(1); chain(L.src0, L.hand, L.lead, hp, l1, l2, amp(MSN.LV.high), L.in);
  L.wh = filt('bandpass', 3300, 26); L.whg = amp(0); chain(l2, L.wh, L.whg, L.in);                     // присвист: узкая полоса в том же шорохе
  const grip = amp(110); chain(run(L, wave(1.6), R(0, 8)), grip); L.hand.connect(L.wood); for (const [f, q, k] of MSN.ROD) { const b = filt('bandpass', f, q); grip.connect(b.detune); chain(L.wood, b, amp(k * MSN.LV.rod), body); } chain(body, L.in);      // пальцы перехватывают: голос дерева плывёт на полтона
  L.desk = amp(0.6); for (const [f, q, k] of MSN.DESK) chain(L.wood, filt('bandpass', f, q), amp(k * MSN.LV.wood), L.desk); L.desk.connect(L.g);
  return L;
}
// где оно от странника: d — сколько, pan — сторона, back — за спиной ли
const whereOf = (x, y, S) => { const dx = x - S.x, dz = y - S.y, d = Math.hypot(dx, dz); return { d, pan: panOf(dx, dz, S.yaw) * MSN.SIDE * smooth(d / 26), back: backOf(dx, dz, S.yaw) * smooth(d / 40) }; };
function turn(L, q, t) {
  if (t - L.at0 < 0.045) return; const tau = L.at0 < 0 ? 0.001 : 0.05; L.at0 = t;
  L.in.gain.setTargetAtTime(nearOf(q.d) * (1 - 0.2 * q.back), t, tau); L.desk.gain.setTargetAtTime(MSN.LV.desk * (0.5 + 0.5 * nearOf(q.d)), t, tau); L.lid.frequency.setTargetAtTime(9000 * 0.55 ** q.back, t, tau);
  for (const e of L.ear) { const k = q.pan * e.s; e.g.setTargetAtTime(Math.sin(Math.PI / 4 * (1 + k)), t, tau); e.q.setTargetAtTime(0.0005 + 0.00048 * Math.max(0, -k), t, tau); e.f.setTargetAtTime(8600 * 0.4 ** Math.max(0, -k), t, tau); }
}
// провести: t0 — когда, T — сколько ведёт весь штрих, u0 — с какой доли застали, v — ход; O: lv — сила, wood — сколько дерева, thin — присвист, dull — тупее, lean — где нажал,
// back — сколько длится возврат, graze — как сильно он задевает, tick — слышно ли, как коснулся
function draw(L, t0, T, u0, v, { lv, wood = 1, thin = 0, dull = 1, lean = 0, back = 0, graze = 0, tick = 1 }) {
  const k = cl((v / MSN.V0) ** 0.6, 0.3, 1.9) * dull, a = L.lead.gain, b = L.wood.gain, r = L.rate, from = t0 - u0 * T;
  for (const p of [a, b, r, L.whg.gain, L.wh.frequency]) p.cancelScheduledValues(t0); a.setValueAtTime(0, t0); b.setValueAtTime(0, t0); r.setValueAtTime(k * mix(0.55, 1, u0), t0);
  for (const [q, g, w, h] of MSN.STROKE) { if (q <= u0) continue; const t = from + q * T; a.linearRampToValueAtTime(lv * g * Math.max(0.1, 1 + lean * (q - 0.35)), t); b.linearRampToValueAtTime(lv * w * wood * (q < 0.05 ? tick : 1), t); r.linearRampToValueAtTime(k * h, t); }
  L.end = L.sure = from + T;
  if (back > 0) { const g = lv * graze; for (const [q, w, wd, h] of MSN.BACK) { const t = from + T + q * back; a.linearRampToValueAtTime(g * w, t); b.linearRampToValueAtTime(g * wd * wood, t); r.linearRampToValueAtTime(k * h, t); } L.end += back; }
  if (thin > 0) { const g = L.whg.gain, f = L.wh.frequency, hz = R(2900, 3900); g.setValueAtTime(0, t0); g.linearRampToValueAtTime(thin, from + mix(u0, 1, 0.45) * T); g.linearRampToValueAtTime(0, from + T); f.setValueAtTime(hz * 0.94, t0); f.linearRampToValueAtTime(hz * 1.05, from + mix(u0, 1, 0.5) * T); f.linearRampToValueAtTime(hz * 0.98, from + T); }
}
// оторвали на полпути
function lift(L, t, tau = 0.006) { for (const p of [L.lead.gain, L.wood.gain, L.whg.gain]) { p.cancelScheduledValues(t); p.setTargetAtTime(0, t, tau); } L.end = L.sure = t; }

// ── память ── что было в прошлый шаг: чтобы знать ход острия и что началось. Пока не позвали, случая здесь не тратят: он один на весь мир (и на его проверки)
const fresh = () => ({ st: null, n: -1, u: 0, down: false, hatch: true, x: 0, y: 0, h: 0, dir: null, bend: 0, v: 0, len: {}, big: 3, chase: 0, crumb: 0, blunt: 0, fly: 0, tuk: -1e9, flip: -1e9, side: 1, up: false, sum: 0, next: 0, sway: 1, to: 1, beat: 0, lull: false, breath: 0, inn: true });
let M = fresh(); anew.push(() => { M = fresh(); });

// ── ИЗ ЧЕГО ── так вышло у распознавателя: пять чистых тонов — барабан, два десятка вразброс и маленькая комната вокруг — стук; бумага — не ровный шум и не один щелчок, а всплески
// по десять–тридцать миллисекунд, каждый со своей полосой, над тихим шелестом
const body = (R, n, lo, hi, tau, d = 0.7, tilt = 0.4) => Array.from({ length: n }, (_, i) => { const f = lo * (hi / lo) ** ((i + R(0, 1)) / n); return [f, (lo / f) ** tilt * R(0.35, 1) * (R(0, 1) < 0.5 ? -1 : 1), tau * (lo / f) ** d]; });
const soon = p => u => u ** p;
// комната: отражения всё глуше и нарочно вразнобой (ровные звенели бы), за ними — рассеянный хвост; a — доля, t0 — когда стукнуло
const room = (b, a, { lo = 260, hi = 2600, tau = 0.013, ms = 1.8, tilt = 0.4, n = 12, t0 = 0, tail = 0.05, len = 0.3 } = {}) => { let t = 0.0052, k = 0.27; for (let i = 0; i < 9; i++) { b.hit(a * k * b.R(0.6, 1.25), body(b.R, n, lo, hi * 0.9 ** i, tau, 0.6, tilt), ms * 1.12 ** i, t0 + t); t += b.R(0.0018, 0.0112) * (1 + 0.1 * i); k *= 0.79; } return b.hiss(a * tail, lo, hi * 0.8, len, t0 + 0.008, 0.06, 3.2); };
const rustle = (b, a, len, t = 0, n = 5, when = u => u, { bed = 0.22, lo = 900, hi = 7200, up = 0.3 } = {}) => { b.hiss(a * bed, lo * 1.1, hi, len, t, 0.4, 1, 70); for (let i = 0; i < n; i++) { const l = b.R(0.008, 0.03), k = a * b.R(0.25, 1) ** 1.3, at = t + (len - l) * when((i + b.R(0, 1)) / n), f = lo * b.R(0.9, 1.9); b.hiss(k, f, Math.min(hi, f * b.R(3, 6)), l, at, up, 1.7, 420).grit(0.5 * k, 5, f, hi, 0.25, l * 0.6, at, soon(1.4)); } return b; };
const NEAR = { lo: 500, hi: 4200, tau: 0.004, ms: 0.5, tilt: 0.1 };

export const GRAIN = {
  // коснулся после переноса: грифель о бумагу, и доска под ней; dot — то же посреди рисунка, одним грифелем
  touch: [0.32, b => room(b.hit(1, body(b.R, 24, 260, 5600, 0.012, 0.7, 0.3), 0.6, 0.002).grit(0.6, 14, 1800, 5600, 0.3, 0.02, 0.002, soon(1.6)), 0.6)],
  dot: [0.085, b => b.hit(1, body(b.R, 22, 520, 7000, 0.005, 0.7, 0.15), 0.3, 0.001).grit(1, 16, 1800, 6400, 0.3, 0.02, 0.001, soon(1.5))],
  // концом о стол: дерево о дерево, сквозь бумагу
  tuk: [0.4, b => room(b.hit(1, body(b.R, 26, 180, 5200, 0.026, 0.7, 0.35), 0.5, 0.002).hit(0.45, body(b.R, 10, 780, 2400, 0.009, 0.5, 0.3), 0.4, 0.002), 0.9, { lo: 180, tau: 0.024, ms: 1.1 })],
  // грифель крошится: щелчок, и крошки по бумаге — всё реже
  snap: [0.45, b => { room(b.hit(1, body(b.R, 24, 900, 8000, 0.0028, 0.5, 0.1), 0.18, 0.002).hit(0.5, body(b.R, 12, 420, 2400, 0.008, 0.6, 0.3), 0.4, 0.002).grit(0.5, 8, 2400, 6800, 0.3, 0.012, 0.002, soon(1.5)), 0.3, { ...NEAR, tau: 0.007, ms: 0.8, t0: 0.002, tail: 0.02, len: 0.15 }); let t = 0.028; for (let k = 0; k < 8; k++) { b.hit(0.32 * 0.82 ** k * b.R(0.4, 1), body(b.R, 12, 1400, 7000, 0.002, 0.4, 0), 0.22, t); t += b.R(0.012, 0.03) * (1 + 0.32 * k); } }],
  // отскочила ластиковая крошка: тянулась — и отпустила
  crumb: [0.13, b => room(b.grit(0.5, 7, 1500, 5200, 0.35, 0.03, 0, soon(0.6)).hit(1, body(b.R, 20, 600, 5600, 0.0035, 0.5, 0.2), 0.5, 0.031), 0.35, { t0: 0.031, lo: 600, hi: 2800, tau: 0.006, ms: 1.2, tail: 0.02, len: 0.09 })],
  // лист лёг на лист (0,13): воздух из-под него, мягкое касание — не всё сразу — и край
  sheet: [0.46, b => room(b.grit(0.5, 60, 900, 4200, 0.45, 0.13, 0, soon(0.5)).hiss(0.1, 500, 2600, 0.13, 0, 0.85, 0.6, 60).hit(0.8, body(b.R, 26, 260, 3600, 0.01, 0.7, 0.4), 2.2, 0.13).grit(1.1, 120, 900, 4800, 0.4, 0.13, 0.129, soon(1.6)), 0.6, { ms: 3, t0: 0.13 })],
  // сошлись все: стопку подровняли о стол
  stack: [0.66, b => { for (const [t, a] of [[0.004, 1], [0.21, 0.62]]) room(b.hit(a, body(b.R, 30, 220, 5000, 0.015, 0.72, 0.36), 1.2, t).grit(0.9 * a, 80, 950, 5000, 0.4, 0.05, t, soon(1.7)), 0.8 * a, { t0: t, lo: 220, tau: 0.015 }); }],
  // ── листы ── чем реже кадры, тем лист крупнее и суше: карточка в спицах; листок; страница; большой лист. Удар — в начале, взмах перед ним — waft
  card: [0.045, b => b.hiss(1, 1100, 6200, 0.014, 0.001, 0.14, 2.2, 500).hit(0.4, body(b.R, 22, 900, 5000, 0.002, 0.45, 0.1), 0.25, 0.001)],
  leaf: [0.09, b => rustle(b.hiss(1, 900, 6000, 0.026, 0.001, 0.09, 2, 420).hit(0.3, body(b.R, 22, 600, 4600, 0.003, 0.45, 0.2), 0.3, 0.001), 0.35, 0.05, 0.02, 2, soon(1.4))],
  page: [0.24, b => room(rustle(b.hiss(1, 800, 5600, 0.04, 0.001, 0.07, 2.1, 380).hiss(0.35, 110, 420, 0.03, 0, 0.16, 2).hit(0.3, body(b.R, 24, 420, 4200, 0.004, 0.45, 0.25), 0.4, 0.002), 0.45, 0.08, 0.012, 3, soon(1.5)), 0.22, { ...NEAR, len: 0.18 })],
  slap: [0.42, b => room(rustle(b.hiss(1, 700, 5400, 0.055, 0.001, 0.06, 2, 320).hiss(0.5, 80, 300, 0.05, 0, 0.16, 2).hit(0.32, body(b.R, 28, 260, 3800, 0.006, 0.5, 0.3), 0.5, 0.002), 0.6, 0.17, 0.012, 6, soon(1.5), { bed: 0.27 }), 0.23, { ...NEAR, tail: 0.055, len: 0.26 })],
  waft: [0.15, b => rustle(b, 1, 0.135, 0, 6, soon(0.65), { bed: 0.3 })],
  // ── журнал ── край страницы сорвался с пальца; палец провалился в вырванное; обложка: воздух из-под неё, шлепок (сразу) и табурет
  edge: [0.07, b => rustle(b.hiss(1, 1300, 6400, 0.012, 0.004, 0.2, 1.9, 480).hit(0.4, body(b.R, 20, 800, 5200, 0.0024, 0.45, 0.1), 0.24, 0.005), 0.25, 0.04, 0.01, 2, soon(1.4), { hi: 6400 })],
  gap: [0.16, b => room(b.hiss(0.5, 240, 1100, 0.05, 0, 0.35, 1.8).hit(0.8, body(b.R, 22, 220, 1900, 0.01, 0.6, 0.45), 2.4, 0.02), 0.4, { lo: 240, hi: 1500, ms: 3, t0: 0.02, tail: 0.03, len: 0.12 })],
  cover: [0.75, b => room(rustle(b.hit(1, body(b.R, 32, 120, 4200, 0.026, 0.75, 0.42), 1.3, 0.002).hiss(0.7, 90, 420, 0.07, 0, 0.1, 2).hiss(0.55, 500, 4200, 0.06, 0.001, 0.06, 2.1, 260).hit(0.4, body(b.R, 14, 96, 900, 0.05, 0.6, 0.5), 3, 0.004), 0.3, 0.26, 0.03, 6, soon(1.7), { hi: 5200 }), 0.8, { lo: 150, hi: 2600, tau: 0.02, ms: 1.8, tail: 0.07, len: 0.42 })],
};

// ── разовые звуки листа ── все — через одну ручку: смолкло — значит, смолкли и они. Громкость — на слух: варианты разные, а сила одна (LOUD). Выше восьми тысяч герц нет ничего
const TOP = 0.126;                                          // вершина разового — не выше −27 дБ на выходе
let bus = null, ones = [], lvOf = new WeakMap(); anew.push(() => { bus = null; ones = []; lvOf = new WeakMap(); });
const busOf = () => { const to = stage(); if (!bus || bus.of !== to) { bus = amp(1); bus.of = to; bus.end = filt('lowpass', 8300, 1.2); chain(bus, filt('lowpass', 8000, 0.55), bus.end, to); } return bus; };      // падение сменило общий выход — ручка встаёт на новый
const grainOf = (name, kinds) => grain('mg:' + name, GRAIN[name], kinds);
// первая лепка — самое долгое: по одному зерну, пока кадр отдыхает (как почты, postsound.js prep), — чтобы бег не споткнулся о первый же лист
const queue = []; let kneading = false; anew.push(() => { queue.length = 0; kneading = false; });
const idle = f => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 900 }) : setTimeout(f, 60));
const knead = () => { const name = queue.shift(); kneading = queue.length > 0; if (name && ctx) grainOf(name, 5); if (kneading) idle(knead); };
function prep() { if (kneading) return; queue.push('dot', 'tuk', 'card', 'leaf', 'waft', 'page', 'slap', 'crumb', 'snap', 'sheet', 'stack', 'touch'); kneading = true; idle(knead); }
function one(name, { at = 0, k = 1, kinds = 5, rate = 1, pan = 0, back = 0, top = 7600 } = {}) {
  const b = grainOf(name, kinds), t = ctx.currentTime; let lv = lvOf.get(b); if (lv === undefined) lvOf.set(b, lv = 10 ** ((LOUD[name] + 9.03 - loudOf(b.getChannelData(0), b.sampleRate)) / 20));
  const s = play(b, { at, lv: Math.min(TOP, lv * k), rate, pan, back, top, to: busOf() }); ones = ones.filter(q => q.end > t); ones.push({ s, end: t + at + b.length / b.sampleRate / rate }); return s;
}

// ── ноги на листе ── маленький человек идёт по бумаге, что лежит на столе: так шагают по ней двумя пальцами (main.js underFoot → 'page')
FEET.page = [[0.34, b => room(rustle(b.hit(0.9, body(b.R, 24, 250, 4800, 0.012, 0.7, 0.35), 0.9, 0.001), 0.32, 0.06, 0.002, 3, soon(1.5), { hi: 4200, bed: 0.15 }), 0.9)], [0.3, b => room(rustle(b.hit(0.45, body(b.R, 22, 300, 4200, 0.01, 0.7, 0.35), 1.1, 0.001), 0.45, 0.09, 0.002, 4, soon(1.2), { hi: 4200, bed: 0.2 }), 0.5)]];
FOOT_LV.page = 0.058;

// ── воздух комнаты ── не пустыня: ветра нет, стоит тишина закрытой комнаты — один низ, на пределе. Выше полутора сотен герц ему нельзя: с таким фоном чужое ухо слышит улицу, а в
// карандаше — голубя. Что вокруг комната, говорят отражения (room). Петля — девять секунд, у каждого уха своя
let A = null, hushB = null; anew.push(() => { A = null; hushB = null; });
function airUp() {
  const L = layer(), sr = 11025, n = sr * 9, m = 2000; if (!hushB) { const d = (hushB = ctx.createBuffer(1, n, sr)).getChannelData(0); let a = 0, c = 0; for (let i = 0; i < n; i++) { const x = Math.random() * 2 - 1; a += 0.05 * (x - a); c += 0.02 * (x - c); d[i] = 4 * (a - c); } for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * Math.sqrt(k) + d[n - m + i] * Math.sqrt(1 - k); } }
  for (const s of [-1, 1]) { const q = ctx.createBufferSource(), g = amp(0.8); q.buffer = hushB; q.loop = true; q.loopEnd = (n - m) / sr; q.playbackRate.value = s < 0 ? 0.93 : 1.07; chain(run(L, wave(0.21 + 0.06 * s), R(0, 8)), amp(0.16), g.gain); chain(run(L, q, R(0, 8)), filt('lowpass', 800, 0.4), g, panner(0.8 * s), L.g); }
  return L;
}
const airTo = (v, tau) => { if (!A && v > 0) A = airUp(); const L = A; if (L) ride(L, v, tau, () => { if (A === L) A = null; }); };

// ── шаг мира ──
export function tick(st, S, dt) {
  if (!st || st.stop || !(dt > 0) || !ready()) return; const t = ctx.currentTime; if (M.st !== st) { M = fresh(); M.st = st; M.n = Math.floor(st.ph); M.crumb = R(...MSN.CRUMB); prep(); }
  airTo(MSN.LV.air * (st.E && st.E.depth !== undefined ? smooth(st.E.depth * 1086 / 90) : 1), 1.2); pencil(st, S, dt, t); waft(st, t); breathe(st, t);
}
function pencil(st, S, dt, t) {
  const T = st.tip, hatch = T.mode !== 'doodle', n = Math.floor(st.ph), u = st.ph - n, down = T.press > 0, q = whereOf(T.x, T.y, S), L = P || (P = pencilUp()), way = Math.hypot(T.x - M.x, T.y - M.y, T.h - M.h);
  ride(L, 1, 0.01, () => { if (P === L) P = null; }); turn(L, q, t); if (T.mode === 'chase') M.chase += dt;
  if (hatch) {
    const key = T.mode + (st.job ? st.job.kind : ''), old = M.down && M.hatch && n === M.n, dk = old ? smooth(u / MSN.DOWN) - smooth(M.u / MSN.DOWN) : 0; if (dk > 0.15) M.len[key] = cl(way / dk, 6, 120);         // сколько прошло острие — столько и штрих
    if (down && !old) {
      const pace = st.rate || MG.HATCH * (T.mode === 'chase' ? 1.7 : 1), len = M.len[key] || (T.mode === 'chase' ? 34 : st.job && st.job.kind === 'thing' ? 40 : MG.STROKE), Td = MSN.DOWN / pace, late = u / pace, u0 = late > MSN.LAG ? cl(u / MSN.DOWN, 0, 0.8) : 0;
      stroke(L, T.mode, t + Math.max(0, MSN.LAG - late), Td, u0, len / Td, q, st.rests);
    } else if (!down && (u < MSN.DOWN || st.arm) && t < L.end - 0.02) lift(L, t);
  } else line(L, T, down, way / dt, t, q);
  // перелетел и встал: коснулся (рисунок начинает линия сама)
  if (st.arm) M.fly = Math.max(M.fly, T.h); else if (M.fly) { if (hatch) one('touch', { k: cl(0.35 + M.fly / 45, 0.4, 1) * nearOf(q.d), rate: R(0.92, 1.06), pan: q.pan, back: 0.5 * q.back }); M.fly = 0; }
  Object.assign(M, { n, u, down, hatch, x: T.x, y: T.y, h: T.h });
}
function stroke(L, mode, t0, T, u0, v, q, rests) {
  const big = --M.big <= 0, chase = mode === 'chase', fill = mode === 'fill'; if (big) M.big = 4 + Math.floor(R(0, 4));                    // каждый пятый-шестой штрих — с нажимом
  const [tw, td] = MSN.TONE[mode] || MSN.TONE.lead; let wood = tw * 10 ** (R(-3.5, 3) / 20), dull = td * R(0.92, 1.1), thin = Math.random() < (fill ? 0.06 : chase ? 0.42 : 0.28) ? R(1.4, 3.4) : 0;
  if (chase && M.chase > M.crumb) { M.crumb = M.chase + R(...MSN.CRUMB); M.blunt = 3; one('snap', { at: Math.max(0, t0 - ctx.currentTime), k: 0.25 + 0.75 * nearOf(q.d), rate: R(0.9, 1.12), pan: q.pan, back: 0.4 * q.back, top: 8000 }); }
  if (M.blunt > 0) { M.blunt--; wood *= 1.5; dull *= 0.72; thin = 0; }                   // сломанный — тупой: два-три штриха глуше
  draw(L, t0, T, u0, v, { lv: (MSN.LV[mode] || MSN.LV.lead) * 10 ** (R(...(MSN.WAVER[mode] || MSN.WAVER.lead)) / 20) * (big ? 1.3 : 1) * cl((v / MSN.V0) ** 0.3, 0.7, 1.35), wood, thin, dull, lean: R(-0.7, 0.9), back: rests ? 0 : T * (1 / MSN.DOWN - 1) * 0.96, graze: (MSN.GRAZE[mode] || 0.2) * R(0.5, 1.4), tick: fill ? 0.35 : R(...MSN.TICK) });
}
// рисунок на полях ведётся линией: сила и высота — за остриём, а на изгибе рука медлит — «закон двух третей» (скорость падает с кривизной в степени одна треть): слышно, что рисуют
function line(L, T, down, v, t, q) {
  const W = MSN.LINE; if (!down) { if (M.down || M.hatch) { lift(L, t, 0.018); L.rate.setTargetAtTime(L.rate.value * W.flick, t, 0.03); } M.v = 0; M.dir = null; return; }
  const dx = T.x - M.x, dy = T.y - M.y, dh = T.h - M.h, l = Math.hypot(dx, dy, dh); if (!M.down || M.hatch) { M.v = 60; M.dir = null; M.bend = 0; M.next = 0; M.sway = W.from; M.lull = true; M.beat = 0; one('dot', { k: W.tick * nearOf(q.d) * R(0.7, 1.2), rate: R(0.9, 1.15), pan: q.pan, back: 0.5 * q.back }); }
  if (l > 0.02 && l < 30) { const d = [dx / l, dy / l, dh / l]; if (M.dir) M.bend += (Math.min(1.2, Math.acos(cl(d[0] * M.dir[0] + d[1] * M.dir[1] + d[2] * M.dir[2], -1, 1)) / l) - M.bend) * 0.35; M.dir = d; M.v += (Math.min(v * 1.5 * (1 + M.bend / 0.06) ** (-1 / 3), 400) - M.v) * 0.4; }
  if (t < M.next) return; M.next = t + 0.028; if (t > M.beat) { M.lull = !M.lull; M.beat = t + R(...(M.lull ? W.lull : W.run)); M.to = R(...(M.lull ? W.ease : W.pull)); } M.sway += (M.to - M.sway) * 0.55;
  const w = M.v * M.sway, k = cl((w * W.fast / MSN.V0) ** 0.45, 0.34, 1.5), g = MSN.LV.doodle * cl((w / 70) ** 0.6, 0, 1.4) * T.press / 0.8;
  // рука встала — звук отпускает сам: следующий шаг счёта отпускание снимет
  for (const [P, v1, tau] of [[L.lead.gain, g, 0.02], [L.wood.gain, W.wood * g, 0.025]]) { P.cancelScheduledValues(t); P.setTargetAtTime(v1, t, tau); P.setTargetAtTime(0, t + 0.12, 0.03); } L.rate.setTargetAtTime(k, t, 0.03); L.whg.gain.setTargetAtTime(w > 60 ? 1.2 : 0, t, 0.08); L.wh.frequency.setTargetAtTime(2700 + 700 * k, t, 0.05); L.end = L.sure = t + 0.1;
}
// задумался — концом о стол, дважды: миг даёт счёт (margin.js nod → 'tap'), остриё в нём внизу; второй раз слабее
function tuk(t, q) { const second = t - M.tuk < 0.5; M.tuk = t; one('tuk', { kinds: 4, k: (second ? 0.68 : 1) * (0.35 + 0.65 * nearOf(q.d)), rate: (second ? 1.03 : 1) * R(0.97, 1.03), pan: 0.7 * q.pan, back: 0.4 * q.back }); }

// ── листы ── рывок кадра — перевёрнутый лист. Удар — в самый рывок, взмах — перед ним: когда он будет, видно по часам глаза (margin.js wait)
const LEAF = fps => (fps > 10 ? 'card' : fps > 6 ? 'leaf' : fps > 3 ? 'page' : 'slap');
function waft(st, t) {
  if (!st.fps || st.fps > 4.5 || st.rest > 0.3 || M.up) return; const big = st.fps < 3, left = 1 / st.fps - st.wait, ahead = big ? 0.135 : 0.085; if (left > ahead + 0.02) return;
  M.up = true; one('waft', { at: Math.max(0, left - ahead), k: big ? 1 : 0.8, rate: (big ? 1 : 1.55) * R(0.95, 1.05), pan: R(-0.2, 0.2), top: 6800 });
}
function flip(st, t) {
  M.up = false; const at = Math.max(0, MSN.LAG - (st.wait || 0), M.flip + 1 / MSN.FLIP - t); if (at > 0.07) return; M.flip = t + at; M.side = -M.side;              // кадры неровны, а листы ложатся ровно
  one(LEAF(st.fps), { at, kinds: 6, k: R(0.85, 1.1), rate: R(0.94, 1.07), pan: 0.1 * M.side + R(-0.05, 0.05) });
}

// ── дыхание ── носом, на пределе слуха и только стоящему. Пока рука ведёт рисунок, его задерживают; довела — выдох. Кто дышит, не объясняется
// шум сквозь пять резонансов, снятых с настоящего дыхания (CC0, OpenGameArt): 600, 950, 1450, 2100 и 4200 герц; ниже четырёхсот — ничего, иначе слышен прибой. Вдох выше и короче
const AIRY = 24000;                                         // отсчётов в секунду: выше пяти тысяч герц в дыхании ничего нет
const NOSE = [[600, 100, 0.6], [950, 120, 1], [1450, 145, 0.9], [2100, 205, 0.5], [4200, 250, 0.3]];
export function breathOf(sr, inn, rnd = Math.random) {
  const sec = inn ? 1.15 : 1.5, up = inn ? 0.36 : 0.1, fall = inn ? 0.7 : 1.6, n = Math.floor(sr * sec), d = new Float32Array(n), kh = 1 - Math.exp(-TAU * 420 / sr); let top = 1e-9, g0 = 1, g1 = 1, left = 0, all = 1, h1 = 0, h2 = 0;
  const Z = NOSE.map(([f, w, k], i) => { const F = inn ? f * 1.16 : f, W = inn ? w * 1.2 : w, r = Math.exp(-Math.PI * W / sr); return { F, r, k: k * (inn ? [0.4, 0.8, 1, 0.9, 0.7][i] : 1) * Math.sqrt(1 - r * r), a: 0, b: 0, c: 0 }; });
  for (let i = 0; i < n; i++) {
    const u = i / n; if (i % 64 === 0) for (const z of Z) z.c = 2 * z.r * Math.cos(TAU * z.F * (1 + (inn ? 0.1 : -0.12) * u) / sr); if (left-- <= 0) { g0 = g1; g1 = 1 - 0.25 * rnd(); left = all = Math.floor(sr * (0.03 + 0.09 * rnd())); }
    const e = (u < up ? Math.sin(Math.PI / 2 * u / up) ** 1.6 : ((1 - u) / (1 - up)) ** fall) * (g1 + (g0 - g1) * left / all), x = rnd() * 2 - 1; let s = 0; for (const z of Z) { const y = z.c * z.a - z.r * z.r * z.b + x * z.k; z.b = z.a; z.a = y; s += y; }
    h1 += kh * (s - h1); s -= h1; h2 += kh * (s - h2); d[i] = (s - h2) * e; top = Math.max(top, Math.abs(d[i]));
  }
  for (let i = 0; i < n; i++) d[i] /= top; return d;
}
let lungs = null, sigh = []; anew.push(() => { lungs = null; sigh = []; });
function breathe(st, t) {
  if (st.rest < 0.2 && lungs) { const L = lungs; lungs = null; L.gain.setTargetAtTime(0, t, 0.18); }
  if (st.rest < 2.4 || st.tip.mode === 'doodle') { M.breath = Math.max(M.breath, t + 0.4); return; }
  if (t < M.breath) return; const inn = M.inn, i = (inn ? 0 : 2) + Math.floor(R(0, 2)), b = sigh[i] ||= bufOf(breathOf(AIRY, inn), AIRY), rate = R(0.94, 1.04), sec = b.length / b.sampleRate / rate; M.inn = !inn;
  if (!lungs) { lungs = amp(1); lungs.connect(busOf()); } ones.push({ s: play(b, { lv: (inn ? 0.0058 : 0.0064) * R(0.85, 1.1), rate, pan: R(-0.08, 0.08), top: 3600, to: lungs }), end: t + sec }); M.breath = t + sec + (inn ? R(0.15, 0.35) : R(1.6, 2.8));
}

// ── событие ──
export function event(name, st, S) {
  if (!st || !ready()) return; const t = ctx.currentTime, T = st.tip;
  if (name === 'jump') flip(st, t);
  else if (name === 'men') { const m = st.men[st.men.length - 1], q = m ? whereOf(m.x, m.y, S) : { pan: 0 }; one('crumb', { kinds: 6, k: R(0.6, 1.15), rate: R(0.85, 1.25), pan: q.pan + R(-0.25, 0.25), top: 6000 }); }
  else if (name === 'join') join(st);
  else if (name === 'tap') tuk(t, whereOf(T.x, T.y, S));
  else if (name === 'done') { const q = whereOf(T.x, T.y, S); if (T.mode === 'doodle') { M.inn = false; M.breath = t + 0.45; } one('dot', { k: 1.4 * nearOf(q.d), rate: R(0.85, 0.95), pan: q.pan, back: 0.5 * q.back }); }      // точка
}
// вошла в тебя: лист лёг на лист, и с каждой чуть выше. Сошлись все — стопку подровняли
function join(st) {
  const left = st.men.length, k = M.sum++ / Math.max(3, M.sum + left - 1); one('sheet', { kinds: 6, k: R(0.9, 1.08), rate: 0.8 * 2 ** (0.95 * k), pan: R(-0.12, 0.12), top: 6500 });
  if (!left) { M.sum = 0; one('stack', { at: 0.42, kinds: 2, rate: R(0.97, 1.02), top: 6000 }); }
}

// ── всё смолкло ── ушёл с листа — сошло; упал — оборвалось: карандаш встал на полуштрихе. Половина штриха ещё звучит — и нет её: мимо общего выхода, его падение гасит плавно (undersound.js fallHush)
export function hush() {
  if (!ctx) { M = fresh(); return; } const t = ctx.currentTime, cut = !!(M.st && M.st.stop);
  if (P) {
    const L = P, end = t + 0.062, g = L.g.gain; P = null; L.drop = null; g.cancelScheduledValues(t);
    if (cut) { L.g.disconnect(); L.g.connect(out); if (t > L.sure - 0.085) draw(L, t, 0.135, 0, 230, { lv: MSN.LV.chase, wood: 1.1 }); L.in.gain.setTargetAtTime(Math.max(0.6, L.in.gain.value), t, 0.004); g.setValueAtTime(1, t); g.setValueAtTime(1, end); g.linearRampToValueAtTime(0, end + 0.002); } else g.setTargetAtTime(0, t, 0.07);
    setTimeout(() => quit(L), cut ? 110 : 450);
  }
  if (A) { const L = A; A = null; L.drop = null; L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(0, t, cut ? 0.004 : 0.1); setTimeout(() => quit(L), cut ? 60 : 600); }
  if (bus) { const g = bus; bus = lungs = null; g.gain.setTargetAtTime(0, t, cut ? 0.004 : 0.03); for (const q of ones) try { q.s.stop(t + (cut ? 0.03 : 0.2)); } catch (e) { /* уже стоит */ } ones = []; setTimeout(() => { try { g.disconnect(); g.end.disconnect(); } catch (e) { /* уже снят */ } }, 300); }
  M = fresh();
}

// ── падение ── лист уезжает в угол страницы, и тишина оказывается комнатой: тот же воздух, что стоял над равниной, — только теперь в полный голос. Зовут каждый шаг падения; t — его секунды
export function pull(t) { if (ready()) airTo(MSN.LV.air * 4.5 * smooth((t - 0.4) / 2), 0.4); }
// пролистнули: n страниц; torn — вырванные: палец проваливается; sec — за сколько секунд (0 — как большим пальцем с угла, разгоняясь). Зовут и по одной: после паузы это лист, взятый
// рукой, — взмах и лёг, — а подряд — только края. Строкой '0110…' — где сколько вырвано. Отдаёт, сколько секунд звучит
let leafAt = -1e9; anew.push(() => { leafAt = -1e9; });
export function riffle(n = 1, torn = false, sec = 0) {
  if (!ready()) return 0; const t = ctx.currentTime, L = typeof n === 'string' ? [...n].map(c => c !== '0') : Array.from({ length: Math.min(96, Math.max(0, Math.round(+n || 0))) }, () => !!torn), slow = t - leafAt > 0.22; if (!L.length) return 0; leafAt = t;
  if (L.length === 1 && slow && !L[0]) { one('waft', { k: 1.2, rate: R(0.9, 1), top: 6500 }); one('page', { at: 0.27, k: 1.25, rate: R(0.88, 0.98), pan: -0.1, top: 6500 }); return 0.4; }
  let at = 0; L.forEach((gone, i) => { const step = sec ? sec / L.length : L.length > 1 ? 0.052 - 0.02 * smooth(i / 14) : 0.07; one(gone ? 'gap' : step > 0.06 ? 'leaf' : 'edge', { at, kinds: 6, k: R(0.85, 1.2) * (L[i - 1] && !gone ? 1.4 : 1), rate: R(0.92, 1.1) * (1 + 0.12 * i / Math.max(8, L.length)), pan: 0.12 + R(-0.05, 0.05), top: 6800 }); at += step * R(0.85, 1.15) * (gone && !sec ? 1.5 : 1); });
  return at;
}
// закрыли обложку: шлепок — сразу
export function shut() { if (ready()) one('cover', { kinds: 2, rate: R(0.97, 1.03), top: 6000 }); }
