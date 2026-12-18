// ═══════════════════════════════════════
// ИЗНАНКА В ОБЪЁМЕ — этап 6: бездна, ход мха U6 (слово автора 17.12: «далее 6 этап»; 18.12: «адаптируй всё и делай след шаг»;
// план — weave/UNDERGROUND_3D_2026-12-17.md §3.3, пласт 4, и §8, этап 6; канон — weave/UNDERGROUND.md «Ход мха»,
// src/world/underside.js (MOSS, mossY, moss.step — «Шаг по стуку сердца»), src/render/underside.js (рисунок хода),
// src/render/mindfx.js (сон — «путешествие по границам рассудка», слово автора 23.11); слова — src/content/underside.js,
// src/world/useActions.js, src/world/mossway.js — дословно).
// U6 — ход о двух концах: пифос в городке (лечь и уснуть) → круглый лаз «глубоко под всем, с линией не сшит» → нора у подножия
// огня (кольцо «сейчас», юг). Стены — подушки мха; уголёк здесь почти не нужен: на ударе сердца под ногой вспыхивает пятно
// и ещё одно — ровно на шаг вперёд; кто спешит, идёт в темноте — превышение гасится, свет вернётся на втором спокойном ударе;
// кто стоит, слышит, как мох растёт, и мох у ног правда прибавляется; у норы мох сухой и тёплый, последний участок светится
// сам, провожая, — как ни иди. Шёпотов нет («не шёпот, а рост»), эха нет («мох ест звук»), шагов не слышно.
// Извивы — канонные (mossY), в объёме вдвое шире: нора, а не труба; пол чуть вьётся и по высоте («пол вьётся»).
// Оси — X вдоль хода (на восток, к огню), Y вверх, Z на юг; начало — под дном пифоса. Чистые части — без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { UNDER_TEXT } from '../src/content/underside.js';
import { MOSS, mossY, MOSS_LINE, MURMURS } from '../src/world/underside.js';
import { useTexts } from '../src/world/useActions.js';
import { MOSS_WHISPER } from '../src/world/mossway.js';

const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const sstep = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// ── план (единицы сцены: странник — 24 ростом, глаз — на 21) ──
export const U6 = {
  FLOOR: 6, LEN: 900, HALF: 12, BAND: 8, WALL: 15, R: 12, WIND: 2,
  DRY: MOSS.dry - MOSS.x0, DRY_W: 48,                                          // сухой мох — с 804 (канон: 1224 − 420), переход 48
  WEST: { x: 21, r: 9, top: 74 }, EAST: { x: 879, r: 9, top: 74 },             // дыры наверх: под дном пифоса и под норой
  SPORES: { x0: 404, x1: 456 },                                                // «Мох»: коробочки спор на северной стене
  ROOTS: { x0: 560, x1: 640, LAG: 0.25 },                                      // корни свисают со свода; под ними пятно гаснет на четверть секунды позже
  START_W: { x: 44, yaw: -90, pitch: -4 }, START_E: { x: 856, yaw: 90, pitch: -4 },
};
// извив хода: канонный (mossY без своей основы), вдвое шире; zc(X) округлённый — ровно канон
export const zc = X => 9 * Math.sin(X / 70) + 5 * Math.sin(X / 31 + 1.3);
export const zw = X => zc(X) * U6.WIND;
export const fy = X => U6.FLOOR + 2.5 * Math.sin(X / 57 + 0.4);                 // пол вьётся и по высоте — чуть
export const mossDry = X => clamp((X - U6.DRY + 24) / U6.DRY_W, 0, 1);         // канон: доля сухости у норы
export const inRoots = X => X >= U6.ROOTS.x0 && X <= U6.ROOTS.x1;              // отрезок под корнями (тихо трещит счётчик — main.js)
// пол под ногами: высота или null — там мох стеной, концы хода
export function u6Floor(X, Z) {
  if (X <= 2 || X >= U6.LEN - 2) return null;
  return Math.abs(Z - zw(X)) < U6.BAND ? fy(X) : null;
}
// высота ковра мха в точке (живые точки и ростки ложатся на него, а не под него)
export const carpetY = (X, Z) => fy(X) + cushAt(X * 1.7 + 400, (Z - zw(X)) * 1.7 + 30).b * 0.45;
const carpetTop = (X, Z, r) => Math.max(carpetY(X, Z), carpetY(X - r, Z - r), carpetY(X + r, Z - r), carpetY(X + r, Z + r), carpetY(X - r, Z + r));   // точка лежит на ковре всеми углами
export const u6Area = (X) => (X < 60 ? 'west' : X >= U6.DRY - 24 ? 'dry' : 'moss');
export const u6Medium = () => 'charcoal';                                       // бездна: уголь (план §5.1)

// ── шаг по стуку сердца (канон: src/world/underside.js moss.step — числа кадров в секундах) ──
// H: { t, bx, bz, breath, dark, told, k, pulse, glows } ; here — в ходе мха; dry — у норы, где мох сухой
export const HEART = { BEAT: 1.0, STRIDE: 40, GLOW: 0.9, AHEAD: 16, STILL_D: 2, BREATH: 2, ENTER: 1.15 };   // ENTER — допуск первому удару после входа в бездну (шаг 46 сбавляется до 39 не сразу)
export const heartInit = () => ({ t: 0, el: 0, bx: null, bz: null, breath: 0, dark: false, told: false, k: 0, pulse: 0, glows: [] });
export function heartStep(H, dt, { here, x, z, dry }) {
  H.k += ((here ? 1 : 0) - H.k) * (1 - Math.pow(0.94, 60 * dt));
  H.pulse *= Math.pow(0.88, 60 * dt);
  for (let i = H.glows.length - 1; i >= 0; i--) if ((H.glows[i].life -= dt) <= 0) H.glows.splice(i, 1);
  if (!here) { H.t = 0; H.el = 0; H.bx = null; return null; }
  if (H.bx === null) { H.bx = x; H.bz = z; H.el = 0; H.first = true; }        // только вошёл: шаг ещё не сбавился до 0,85 — первому удару допуск
  H.t += dt; H.el += dt;
  if (H.t < HEART.BEAT) return null;
  H.t -= HEART.BEAT; H.pulse = 1;                                               // удар сердца
  const dx = x - H.bx, dz = z - H.bz, d = Math.hypot(dx, dz) * HEART.BEAT / Math.max(H.el, 1e-3);   // путь за удар — по прошедшему времени
  H.el = 0;
  H.bx = x; H.bz = z;
  const lim = HEART.STRIDE * (H.first ? HEART.ENTER : 1); H.first = false;
  if (!dry && d > lim) {                                                        // спешишь — превышение гасится
    H.breath = HEART.BREATH; H.dark = true;
    if (H.told) return 'beat';
    H.told = true; return 'line';
  }
  if (!dry && H.breath > 0 && --H.breath > 0) return 'beat';                    // отдышаться
  H.dark = false;
  if (d < HEART.STILL_D && !dry) return 'beat';                                 // стоишь — нового шага нет
  const ux = d >= HEART.STILL_D ? dx / d : 1, uz = d >= HEART.STILL_D ? dz / d : 0;
  const life = HEART.GLOW + (inRoots(x) ? U6.ROOTS.LAG : 0);                   // под корнями мох помнит дольше (DEATH_SIGNS §3.2: «мох помнит» — не метафора)
  H.glows.push({ x, z, life, warm: dry }, { x: x + ux * HEART.AHEAD, z: z + uz * HEART.AHEAD, life, warm: dry });   // и ровно на шаг вперёд
  return 'beat';
}
// стоишь — мох растёт (канон: первый росток на 120-м кадре, дальше каждые 40; у ног ±10 по ходу, ±4 вбок; высоких 40 %; до 70);
// ростки живут до конца спуска. G: { still, next, sprouts } ; rnd — случай (для проверок — свой)
export const GROW = { FIRST: 2.0, EVERY: 40 / 60, MAX: 70, DX: 10, DZ: 4, TALL: 0.4 };
export const growInit = () => ({ still: 0, next: GROW.FIRST, sprouts: [] });
export function growStep(G, dt, { here, moving, x, z }, rnd = Math.random) {
  if (!here || moving) { G.still = 0; G.next = GROW.FIRST; return null; }
  G.still += dt;
  if (G.still < G.next) return null;
  G.next += GROW.EVERY;
  if (G.sprouts.length < GROW.MAX) {
    const sx = clamp(x - GROW.DX + rnd() * 2 * GROW.DX, 4, U6.LEN - 4), c = zw(sx);
    G.sprouts.push({ x: sx, z: clamp(z - GROW.DZ + rnd() * 2 * GROW.DZ, c - U6.BAND + 1, c + U6.BAND - 1), tall: rnd() < GROW.TALL, s: rnd() });
  }
  return 'grow';
}
// свет уголька в ходе мха (канон underLights): «видно только то, что светит» — круг сжимается; спешишь — остаётся сердцевина;
// на ударе огонёк вспыхивает
export const emberCircle = (er, k, dark) => er * (1 - 0.78 * k) * (dark ? 1 - 0.45 * k : 1);
export const emberBoost = (pulse, k) => 1 + 0.5 * pulse * k;
// у норы мох светится сам, провожая (канон): видно дальше — до самой норы
export const dryReach = X => 60 + 90 * mossDry(X);
export const MOSS_PACE = 0.85;                                                 // поверхность «мох» (канон surface.js): шаг 39 — в такт, бег 88 — спешка
// ход сна: доля пути от пифоса к норе (канон mindfx: у норы просыпаешься)
export const dreamP = X => clamp(X / U6.LEN, 0, 1);

// ── слова — канон дословно ──
export const U6_TEXT = {
  lie: useTexts.pithos_lie, burrow: useTexts.burrow_down, line: MOSS_LINE, whisper: MOSS_WHISPER,
  upWest: UNDER_TEXT.u_up_pithos, moss: UNDER_TEXT.u_moss, upEast: UNDER_TEXT.u_up_burrow,
};
// вещи (оси сцены): у дыр — сперва подуть на уголёк (вдох на пороге), потом наверх; «Мох» — без своего дела (тень цветка)
export function u6Targets() {
  const W = U6.WEST, E = U6.EAST, sx = (U6.SPORES.x0 + U6.SPORES.x1) / 2;
  return [
    { id: 'u_up_pithos', X: W.x, Y: fy(W.x) + 40, Z: zw(W.x), r: 14, ...U6_TEXT.upWest, use: 'up', side: 'west', greet: true, murmur: 'moss' },
    { id: 'u_moss', X: sx, Y: fy(sx) + 12, Z: zw(sx) - 10, r: 30, ...U6_TEXT.moss, murmur: 'moss' },
    { id: 'u_up_burrow', X: E.x, Y: fy(E.x) + 40, Z: zw(E.x), r: 14, ...U6_TEXT.upEast, use: 'up', side: 'east', greet: true, murmur: 'moss' },
  ];
}

// ── формы ──
// сечение хода: от кромки пола вверх по стене, сводом, вниз по другой стене; s — длина по сечению (для подушек)
const PROF = (() => {
  const { HALF: H, WALL: Wl, R } = U6, pts = [];
  for (const y of [0, 3.5, 7.5, 11.5]) pts.push([-H, y]);
  for (let k = 0; k <= 12; k++) { const a = Math.PI - Math.PI * k / 12; pts.push([R * Math.cos(a), Wl + R * Math.sin(a)]); }
  for (const y of [11.5, 7.5, 3.5, 0]) pts.push([H, y]);
  let s = 0; return pts.map((p, i) => { if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); return { z: p[0], y: p[1], s }; });
})();
const PROF_LEN = PROF[PROF.length - 1].s;
// подушки мха: центры по сетке (вдоль хода, по сечению) со сдвигом; горб внутрь хода — не больше 2 (канон CUSH: r 3,2…6,6)
const CUSH_DX = 7, CUSH_DS = 6.2;
function cushAt(x, s) {
  const i0 = Math.floor(x / CUSH_DX), j0 = Math.floor(s / CUSH_DS);
  let best = 0, bid = -1;
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
    const cx = (i + 0.5 + (hh(i, j, 3) - 0.5) * 0.7) * CUSH_DX, cs = (j + 0.5 + (hh(i, j, 4) - 0.5) * 0.6) * CUSH_DS;
    const r = 4.6 + hh(i, j, 5) * 2.4, d = Math.hypot(x - cx, (s - cs) * 1.1);                              // подушки сходятся: щели — узкие
    if (d >= r) continue;
    const k = 1 - (d / r) * (d / r), b = (1.2 + hh(i, j, 6) * 0.8) * k * k;
    if (b > best) { best = b; bid = i * 31 + j; }
  }
  return { b: best, id: bid };
}
export function buildU6(m) {
  const { LEN, HALF: H, WEST: Wt, EAST: Ea } = U6, DXS = 3;
  const hole = (x, z, y) => {                                                    // дыры в своде — под пифосом и под норой
    for (const Hl of [Wt, Ea]) if (y > U6.WALL + 1 && Math.hypot(x - Hl.x, z - zw(Hl.x)) < Hl.r + 1.2) return true;
    return false;
  };
  // стены и свод — подушками; щели между подушками тёмные; у норы всё рыжее и светлее (сухой мох)
  const P = (x, i) => { const p = PROF[i], c = cushAt(x, p.s), n = p.y > U6.WALL ? [-(p.z) / U6.R, -(p.y - U6.WALL) / U6.R] : [p.z < 0 ? 1 : -1, 0];
    return { v: [x, fy(x) + p.y + n[1] * c.b, zw(x) + p.z + n[0] * c.b], b: c.b, id: c.id, y: p.y }; };
  let prev = PROF.map((_, i) => P(0, i));
  for (let x = DXS; x <= LEN + 0.01; x += DXS) {
    const cur = PROF.map((_, i) => P(x, i));
    for (let i = 0; i + 1 < PROF.length; i++) {
      const a = prev[i], b = cur[i], c = cur[i + 1], d = prev[i + 1];
      const mx = (a.v[0] + c.v[0]) / 2, mz = (a.v[2] + c.v[2]) / 2, my = (a.y + c.y) / 2;
      if (hole(mx, mz, my)) continue;
      const bb = (a.b + b.b + c.b + d.b) / 4, dry = mossDry(mx), top = my > U6.WALL ? 0.06 : 0, side = (a.v[2] - zw(mx)) < 0 ? 0.04 : 0;   // верх и левый бок светлее
      const crev = bb < 0.12, tone = crev ? 0.18 + 0.1 * dry : clamp(0.3 + 0.12 * bb + top + side + 0.15 * dry, 0, 0.82);
      const ids = [a.id, b.id, c.id, d.id].sort(), id = crev ? 2 : 20 + ((ids[2] % 220) + 220) % 220;   // подушка — своим номером: контур идёт по щелям
      m.quad(a.v, b.v, c.v, d.v, T(tone, { id }));
    }
    prev = cur;
  }
  // пол — ковёр мха комками; у норы — сухой
  for (let x = 0; x < LEN; x += DXS) for (let zq = -H; zq < H; zq += 3) {
    const pt = (xx, zz) => { const cb = cushAt(xx * 1.7 + 400, zz * 1.7 + 30); return [xx, fy(xx) + cb.b * 0.45, zw(xx) + zz]; };
    const a = pt(x, zq), b = pt(x + DXS, zq), c = pt(x + DXS, zq + 3), d = pt(x, zq + 3), cb = cushAt((x + 1.5) * 1.7 + 400, (zq + 1.5) * 1.7 + 30);
    m.quad(a, d, c, b, T(clamp(0.3 + 0.12 * cb.b + 0.15 * mossDry(x), 0, 0.8), { id: cb.b < 0.2 ? 3 : 4 + (cb.id % 9 + 9) % 9 }));
  }
  // с краёв свода свисают пряди; у норы — сухие
  for (let x = 6; x < LEN - 6; x += 9) for (const sd of [-1, 1]) {
    if (hh(x, sd, 9) < 0.35) continue;
    const z0 = zw(x) + sd * (H - 1.2), y0 = fy(x) + U6.WALL + 1.5, L = 2.5 + hh(x, sd, 10) * 4;
    m.tube([[x, y0, z0], [x + 0.4, y0 - L * 0.55, z0 - sd * 0.5], [x + 0.2, y0 - L, z0 - sd * 0.9]], 0.28, 3, T(0.26 + 0.2 * mossDry(x), { id: 5 }));
  }
  // торцы — стенка мха: на западе живой, на востоке сухой
  for (const [x, tone] of [[0, 0.34], [LEN, 0.55]]) {
    m.poly(PROF.map(p => [x, fy(x) + p.y, zw(x) + p.z]), T(tone, { id: 6 }));
    for (let k = 0; k < 9; k++) { const a = Math.PI * (0.1 + 0.8 * hh(k, x, 11)), r = 3 + hh(k, x, 12) * 6, y = fy(x) + 3 + hh(k, x, 13) * 20, z = zw(x) + (hh(k, x, 14) - 0.5) * 18;
      m.push().move(x + (x ? -0.5 : 0.5), y, z).rotZ(x ? Math.PI / 2 : -Math.PI / 2); m.lathe([[r, 0], [r * 0.8, 0.9], [0, 1.6 + a * 0.2]], 7, { smooth: true, ...T(tone + 0.06, { id: 7 + k }) }); m.pop(); }
  }
  // дно пифоса: круглая дыра вверх, обод глиняный (слева светлее), корни ступенями; наверху — глиняное дно со щёлкой в одну точку света
  shaft(m, Wt, [0.44, 0.36], true);
  // нора: дыра, обод сухого мха; в щели сверху угли огня — три точки свечой, одна киноварью; выше — пятно огня
  shaft(m, Ea, [0.6, 0.5], false);
  // «Мох»: на северной стене девять коробочек спор на тонких ножках — ножка в три точки, головка костью
  for (let k = 0; k < 9; k++) {
    const x = U6.SPORES.x0 + (k + 0.5) / 9 * (U6.SPORES.x1 - U6.SPORES.x0) + (hh(k, 2) - 0.5) * 3, y = fy(x) + 6 + hh(k, 3) * 9, z = zw(x) - H + 1.6;
    m.tube([[x, y, z], [x + 0.3, y + 1.4, z + 1.2], [x + 0.2, y + 3, z + 1.6]], 0.12, 3, T(0.42, { id: 30 }));
    m.push().move(x + 0.2, y + 3, z + 1.6); m.lathe([[0, -0.4], [0.5, -0.1], [0.55, 0.4], [0, 0.8]], 6, { smooth: true, tone: 0.88, code: C.BONE, id: 31 }); m.pop();
  }
  // корни со свода (адаптация DEATH_SIGNS §3.2 «Ход мха под рыжими корнями»; рыжего в палитре нет — корни пеплом, их цвет
  // остаётся за словом, которого в игре нет): тонкие, кривые, ниже колен не достают
  for (let k = 0; k < 46; k++) {
    const x = U6.ROOTS.x0 + hh(k, 81) * (U6.ROOTS.x1 - U6.ROOTS.x0), z = zw(x) + (hh(k, 82) - 0.5) * 12, top = fy(x) + U6.WALL + Math.sqrt(Math.max(0, U6.R * U6.R - (z - zw(x)) * (z - zw(x)))) - 0.6;
    const L = 3 + 6 * hh(k, 83), bx = (hh(k, 84) - 0.5) * 3.2, bz = (hh(k, 85) - 0.5) * 3.2, wob = (hh(k, 88) - 0.5) * 1.6;
    m.tube([[x, top + 0.8, z], [x + bx * 0.3 + wob, top - L * 0.3, z + bz * 0.3 - wob], [x + bx * 0.7 - wob, top - L * 0.65, z + bz * 0.7 + wob], [x + bx, top - L, z + bz]], u => (0.1 + 0.06 * hh(k, 86)) * (1 - 0.6 * u), 3, T(0.42 + 0.14 * hh(k, 87), { id: 32 }));   // тонкие, кривые, ниже головы не свисают
  }
  return m;
}
// шахта наверх (дыра в своде): стенка — от линии, где её режет свод (седло), до верха; обод — полоской по своду вокруг дыры;
// наверху — дно пифоса (запад) или щель с углями (восток)
const vaultY = (x, z) => { const o = z - zw(x); return fy(x) + U6.WALL + Math.sqrt(Math.max(0, U6.R * U6.R - o * o)); };
function shaft(m, Hl, [rimT, wallT], west) {
  const x = Hl.x, z = zw(x), y1 = fy(x) + Hl.top, N = 20;
  for (let k = 0; k < N; k++) {
    const a = k / N * Math.PI * 2, b = (k + 1) / N * Math.PI * 2, lt = Math.cos(a) < 0 ? 0.08 : 0;                    // слева светлее
    const pa = [x + Math.cos(a) * Hl.r, z + Math.sin(a) * Hl.r], pb = [x + Math.cos(b) * Hl.r, z + Math.sin(b) * Hl.r];
    const ya = vaultY(pa[0], pa[1]) - 0.6, yb = vaultY(pb[0], pb[1]) - 0.6;
    m.quad([pa[0], ya, pa[1]], [pb[0], yb, pb[1]], [pb[0], y1, pb[1]], [pa[0], y1, pa[1]], T(wallT + lt * 0.5, { id: west ? 40 : 50 }));
    const qa = [x + Math.cos(a) * (Hl.r + 2.6), z + Math.sin(a) * (Hl.r + 2.6)], qb = [x + Math.cos(b) * (Hl.r + 2.6), z + Math.sin(b) * (Hl.r + 2.6)];
    m.quad([qa[0], vaultY(qa[0], qa[1]) - 0.15, qa[1]], [qb[0], vaultY(qb[0], qb[1]) - 0.15, qb[1]], [pb[0], yb - 0.3, pb[1]], [pa[0], ya - 0.3, pa[1]], T(rimT + lt, { id: west ? 41 : 51 }));
  }
  const y0 = fy(x) + U6.WALL + 4;
  if (west) {
    for (let k = 0; k < 5; k++) { const a = 0.6 + k * 1.15, yy = y0 + 6 + k * 9;                                    // корни ступенями
      m.tube([[x + Math.cos(a) * Hl.r, yy, z + Math.sin(a) * Hl.r], [x + Math.cos(a) * (Hl.r - 4.5), yy - 0.8, z + Math.sin(a) * (Hl.r - 4.5)], [x + Math.cos(a + 0.5) * (Hl.r - 1), yy - 1.6, z + Math.sin(a + 0.5) * (Hl.r - 1)]], 0.9, 5, T(0.3, { id: 42 + k })); }
    m.push().move(x, y1, z); m.lathe([[Hl.r + 0.5, 0], [Hl.r * 0.6, 0.6], [0, 0.9]], 18, T(0.44, { id: 47 })); m.pop();          // дно пифоса — глина
    m.quad([x - 0.4, y1 - 0.05, z - 3], [x + 0.4, y1 - 0.05, z - 3], [x + 0.4, y1 - 0.05, z + 3], [x - 0.4, y1 - 0.05, z + 3], { tone: 0.95, code: C.LIT, id: 48 });   // щёлка — свет дня или луны
  } else {
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3, yy = y0 + 4 + k * 8;                                       // сухой мох по краю — клочьями
      m.push().move(x + Math.cos(a) * (Hl.r - 0.6), yy, z + Math.sin(a) * (Hl.r - 0.6)); m.lathe([[1.8, 0], [1.2, 1.2], [0, 1.8]], 6, { smooth: true, ...T(0.62, { id: 52 + k }) }); m.pop(); }
    const yc = y1 - 2;                                                                                                  // щель с углями
    for (let k = 0; k < 4; k++) { const ax = x + (k - 1.5) * 2.4, az = z + (hh(k, 7) - 0.5) * 3;
      m.quad([ax - 0.6, yc, az - 0.6], [ax + 0.6, yc, az - 0.6], [ax + 0.6, yc, az + 0.6], [ax - 0.6, yc, az + 0.6], { tone: 0.9, code: k === 2 ? C.CINNABAR : C.CANDLE, id: 60 + k }); }
    m.push().move(x, y1 + 6, z); m.lathe([[0, 0], [Hl.r * 0.9, 0.2], [0, 0.4]], 14, { tone: 0.9, code: C.CANDLE, id: 64 }); m.pop();   // пятно огня сверху
  }
}

// ── живое: вспышки мха на ударе (у ног и на шаг вперёд; у норы — тёплые), ростки, тление сухого мха у норы ──
export function buildMossLife(m, H, G, tk, px, pz) {
  for (const g of H.glows) {
    const a = clamp(g.life / HEART.GLOW, 0, 1), n = Math.round(26 * a), code = g.warm ? C.CANDLE : C.LIT;
    for (let i = 0; i < n; i++) { const r = 9 * Math.sqrt(hh(i, g.x, 1)), an = hh(i, g.z, 2) * Math.PI * 2, x = g.x + Math.cos(an) * r, z = g.z + Math.sin(an) * r * 0.8;
      if (Math.abs(z - zw(x)) > U6.HALF - 0.5) continue;
      const y = carpetTop(x, z, 0.3) + 0.12;
      m.quad([x - 0.3, y, z - 0.3], [x + 0.3, y, z - 0.3], [x + 0.3, y, z + 0.3], [x - 0.3, y, z + 0.3], { tone: 0.95, code, id: 70 }); }
  }
  if (!H.dark && H.k > 0.5 && px !== undefined) {                                                                      // у ног — редкие точки, если не темно
    for (let i = 0; i < 7; i++) { const r = 6 * Math.sqrt(hh(i, Math.floor(tk / 20), 3)), an = hh(i, Math.floor(tk / 20), 4) * Math.PI * 2, x = px + Math.cos(an) * r, z = pz + Math.sin(an) * r;
      if (Math.abs(z - zw(x)) > U6.BAND) continue;
      const y = carpetTop(x, z, 0.25) + 0.12;
      m.quad([x - 0.25, y, z - 0.25], [x + 0.25, y, z - 0.25], [x + 0.25, y, z + 0.25], [x - 0.25, y, z + 0.25], { tone: 0.9, code: C.LIT, id: 71 }); }
  }
  for (const s of G.sprouts) {                                                                                         // мох у ног прибавился
    const h = s.tall ? 2.2 + s.s : 0.9 + s.s * 0.5;
    m.push().move(s.x, carpetY(s.x, s.z) - 0.2, s.z); m.lathe([[0.9, 0], [0.6, h * 0.5], [0, h]], 5, T(0.42 + 0.08 * s.s, { id: 72 })); m.pop();
  }
  const t = tk / 60;                                                                                                    // сухой мох тлеет ровно и чуть дышит
  for (let x = U6.DRY - 24; x < U6.LEN - 2; x += 3) {
    const d = mossDry(x); if (d <= 0) continue;
    for (let k = 0; k < 2; k++) {
      if (hh(x, k, Math.floor(t * 2)) >= (0.1 + 0.16 * (0.5 + 0.5 * Math.sin(1.8 * t + 0.21 * x + k))) * d) continue;
      const sd = k ? 1 : -1, wy = 2 + hh(x, k, 5) * 10, y = fy(x) + wy, z = zw(x) + sd * (U6.HALF - cushAt(x, sd < 0 ? wy : PROF_LEN - wy).b - 0.15);
      m.quad([x - 0.3, y - 0.3, z], [x + 0.3, y - 0.3, z], [x + 0.3, y + 0.3, z], [x - 0.3, y + 0.3, z], { tone: 0.9, code: C.CANDLE, id: 73 });
    }
  }
  return m;
}

// ── место для движка изнанки (main.js): два конца — запад (пифос в городке, лечь и уснуть), восток (нора у подножия огня) ──
const startOf = s => ({ x: s.x, z: zw(s.x), yaw: s.yaw, pitch: s.pitch });
export const PLACE_U6 = { key: 'u6', entrance: 'pithos', entrances: { west: 'pithos', east: 'burrow' }, start: startOf(U6.START_W), starts: { west: startOf(U6.START_W), east: startOf(U6.START_E) },
  floor: (X, Z) => u6Floor(X, Z), area: u6Area, cold: () => 0, targets: u6Targets, build: buildU6, medium: u6Medium, whispers: () => null, echo: () => 0,
  drip: () => false, draft: () => 0, pace: () => MOSS_PACE, heart: () => true, silentSteps: true };

// ═══════════════════════════════════════
// БЕЗДНА ЦЕЛИКОМ — правило хода (канон moss.step, строка «Скорость хода — один пульс в секунду. Превышение гасится.»):
// где места бездны, ход по стуку сердца; в ходе мха — со вспышками мха, в граните и песчанике — без них: спешишь — уголёк
// сжимается до сердцевины, свет вернётся на втором спокойном ударе. Адаптация записки weave/DEATH_SIGNS_2026-12-18.md §3.2
// («правило хода мха … распространить на всю бездну»).
// ═══════════════════════════════════════
export const abyssEmber = (er, k, dark) => er * (1 - (dark ? 0.62 : 0) * k);

// ═══════════════════════════════════════
// ОНКАЛО (этап 6.2; канон — weave/UNDERGROUND.md: тупик у линии убежища, ход спиралью вниз на четыреста с лишним метров,
// надпись на семи языках и в рисунках; вещи и шёпоты — src/content/underside.js, src/world/underside.js). Штрек на юг от линии
// U4, зал в граните, шахта (в неё не шагнуть), плита на северной стене. Кит — здесь (бездна), вставка — PLACE_U4 (under4.js);
// оси — оси U4 (X — вдоль линии, на восток; Z — на юг). Своего входа нет: приходят линией убежища.
// Адаптации (DEATH_SIGNS §3.2): на кожухе источника у пандуса — трилистник; под кожухом — знак 2007 года (киноварный
// треугольник, волны, череп с костями, бегущий человек): кожух снимается, под ним тихо, а бежать здесь нельзя — в зале ход
// по стуку сердца; плита натирается касаниями — раз за спуск, без счёта на экране: штрихи светлеют.
// Свет — только уголёк. Слов новых нет: знак, трилистник и лицо на плите — рисунки, ни одной буквы.
// ═══════════════════════════════════════
export const ONK = {
  X0: 180, X1: 212, H: 26,                                                        // штрек: края — на кольцах линии ((x + 540) % 8 = 0)
  HALL: { x0: 60, x1: 360, z0: 250, z1: 440, h: 44 },
  SHAFT: { x: 210, z: 350, r: 58, turn: 14, coils: 9, deep: 400, ledge: 8 },     // пандус витками по стене: виток — 14 вниз
  PLATE: { x0: 246, x1: 294, h: 20, z: 250 },                                     // плита — правее проёма штрека
  COVER: { x: 143, z: 350 },                                                      // источник у входа на пандус (обод разомкнут на западе)
  POLISH: 9,                                                                      // после девяти касаний штрихи больше не светлеют
};
export const ONK_STATE = { covered: true, polish: 0, area: '' };   // area — где странник (вещи Онкало видны только из Онкало, вещи убежища — не из него)
export const ONK_AREAS = new Set(['onkalo', 'onkalod']);
// где стоит: штрек или зал — проверять раньше мест убежища (иначе южнее 188 вернётся «подвал»)
export function onkArea(X, Z, half) {
  const H = ONK.HALL;
  if (X > H.x0 - 2 && X < H.x1 + 2 && Z >= H.z0 - 2 && Z < H.z1 + 2) return 'onkalo';
  if (X > ONK.X0 - 2 && X < ONK.X1 + 2 && Z >= half - 2 && Z < H.z0 - 2) return 'onkalod';
  return null;
}
// пол: штрек и зал; в шахту не шагнуть (канон), у кожуха — сам кожух
export function onkFloor(X, Z, F, half) {
  const H = ONK.HALL, Sh = ONK.SHAFT, Cv = ONK.COVER;
  if (X > ONK.X0 + 2 && X < ONK.X1 - 2 && Z > half - 4 && Z <= H.z0 + 3) return F;
  if (X > H.x0 + 2 && X < H.x1 - 2 && Z > H.z0 + 2 && Z < H.z1 - 2) {
    if (Math.hypot(X - Sh.x, Z - Sh.z) < Sh.r + 3) return null;
    if (Math.abs(X - Cv.x) < 5.5 && Math.abs(Z - Cv.z) < 5.5) return null;
    if (!ONK_STATE.covered && X > Cv.x - 11.5 && X < Cv.x - 3.5 && Z > Cv.z - 1 && Z < Cv.z + 7.5) return null;   // снятый кожух лежит рядом
    return F;
  }
  return null;
}
// эхо: гранит зала — дольше всех (канон: ход на четыреста метров), штрек — как линия
export const onkEcho = area => (area === 'onkalo' ? 4.0 : 1.2);
export const ONK_WHISPERS = { onkalo: MURMURS.onkalo, onkalod: MURMURS.onkalo };
// вещи (оси U4): шахта и плита — слова канона; кожух — без слов, одно дело
export function onkTargets(F) {
  const Sh = ONK.SHAFT, P = ONK.PLATE, Cv = ONK.COVER;
  return [
    { id: 'u_spiral', X: Sh.x, Y: F - 8, Z: Sh.z, r: Sh.r + 2, ...UNDER_TEXT.u_spiral, murmur: 'onkalo', shown: () => ONK_AREAS.has(ONK_STATE.area) },
    { id: 'u_onkalo_sign', X: (P.x0 + P.x1) / 2, Y: F + 12, Z: P.z + 1, r: 24, ...UNDER_TEXT.u_onkalo_sign, use: 'touch', murmur: 'onkalo', shown: () => ONK_STATE.area === 'onkalo' },
    { id: 'u_onk_cover', X: Cv.x, Y: F + 4, Z: Cv.z, r: 8, name: '', look: '', use: 'cover', murmur: 'onkalo', shown: () => ONK_STATE.covered && ONK_STATE.area === 'onkalo' },
  ];
}

// ── формы Онкало (статичное: штрек, зал, шахта, пандус, плита-камень) ──
export function buildOnkalo(m, F, L) {
  const { HALL: H, SHAFT: Sh, PLATE: P } = ONK, top = F + ONK.H;
  const G = (t, id) => T(t, { id: id ?? m.id() });
  const wallX = (x, z0, z1, y0, y1, o) => m.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o);
  const wallZ = (z, x0, x1, y0, y1, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
  // шпуры: полутрубки от отбойки — тёмный жёлоб и светлая кромка; в штреке вдоль хода (заходки по 40, со сдвигом),
  // в зале — стоймя, каждые 11
  const grooveZ = (x, s, z0, z1, y) => { m.quad([x + s * 0.05, y - 0.3, z0], [x + s * 0.05, y - 0.3, z1], [x + s * 0.05, y + 0.3, z1], [x + s * 0.05, y + 0.3, z0], G(0.27, 201)); m.quad([x + s * 0.07, y + 0.3, z0], [x + s * 0.07, y + 0.3, z1], [x + s * 0.07, y + 0.55, z1], [x + s * 0.07, y + 0.55, z0], G(0.6, 202)); };
  const grooveY = (u, along, w0, y0, y1, s) => {
    if (along === 'x') { m.quad([u - 0.3, y0, w0 + s * 0.05], [u + 0.3, y0, w0 + s * 0.05], [u + 0.3, y1, w0 + s * 0.05], [u - 0.3, y1, w0 + s * 0.05], G(0.27, 203)); m.quad([u + 0.3, y0, w0 + s * 0.07], [u + 0.55, y0, w0 + s * 0.07], [u + 0.55, y1, w0 + s * 0.07], [u + 0.3, y1, w0 + s * 0.07], G(0.6, 204)); }
    else { m.quad([w0 + s * 0.05, y0, u - 0.3], [w0 + s * 0.05, y0, u + 0.3], [w0 + s * 0.05, y1, u + 0.3], [w0 + s * 0.05, y1, u - 0.3], G(0.27, 203)); m.quad([w0 + s * 0.07, y0, u + 0.3], [w0 + s * 0.07, y0, u + 0.55], [w0 + s * 0.07, y1, u + 0.55], [w0 + s * 0.07, y1, u + 0.3], G(0.6, 204)); } };
  // ── штрек: от проёма в линии на юг до зала; гранит, потолок плоский ──
  const z0 = L.half - 2, z1 = H.z0;
  m.quad([ONK.X0, F, L.half + 1], [ONK.X1, F, L.half + 1], [ONK.X1, F, z1], [ONK.X0, F, z1], G(0.3, 205));   // пол линии — до L.half + 1
  m.quad([ONK.X0, top, z0], [ONK.X1, top, z0], [ONK.X1, top, z1], [ONK.X0, top, z1], G(0.24, 206));
  for (let z = z0; z < z1; z += 20) { const zb = Math.min(z + 20, z1); wallX(ONK.X0, z, zb, F, top, G(0.4 + 0.06 * hh(z, 1))); wallX(ONK.X1, z, zb, F, top, G(0.4 + 0.06 * hh(z, 2))); }
  for (let z = z0 + 2, r = 0; z < z1 - 4; z += 40, r++) for (const [j, y] of [F + 6, F + 14, F + 21].entries()) { const dy = (r & 1) * 1.5 + hh(r, j) - 0.5;
    for (const [w, sx] of [[ONK.X0, 1], [ONK.X1, -1]]) { if (hh(r, j, w) < 0.2) continue; const a = z + 4 * hh(r, j, w + 1), b = Math.min(z + 26 + 12 * hh(r, j, w + 2), z1 - 1); grooveZ(w, sx, a, b, y + dy); } }   // заходки рваные: где полутрубка цела, где нет
  // ── зал: пол с дырой шахты (клетками; кромку закрывает обод), стены, свод ──
  const cell = 8;
  for (let x = H.x0; x < H.x1; x += cell) for (let z = H.z0; z < H.z1; z += cell) {
    const nx = clamp(Sh.x, x, x + cell), nz = clamp(Sh.z, z, z + cell); if (Math.hypot(nx - Sh.x, nz - Sh.z) < Sh.r + 0.5) continue;   // обод закрывает кромку
    m.quad([x, F, z], [x + cell, F, z], [x + cell, F, z + cell], [x, F, z + cell], G(0.28 + 0.05 * hh(x, z), 207));
  }
  m.quad([H.x0, F + H.h, H.z0], [H.x1, F + H.h, H.z0], [H.x1, F + H.h, H.z1], [H.x0, F + H.h, H.z1], G(0.2, 208));
  for (let x = H.x0; x < H.x1; x += 30) { const xb = Math.min(x + 30, H.x1), t = 0.4 + 0.07 * hh(x, 3);
    if (xb <= ONK.X0 || x >= ONK.X1) wallZ(H.z0, x, xb, F, F + H.h, G(t));
    else { if (x < ONK.X0) wallZ(H.z0, x, ONK.X0, F, F + H.h, G(t)); if (xb > ONK.X1) wallZ(H.z0, ONK.X1, xb, F, F + H.h, G(t)); wallZ(H.z0, Math.max(x, ONK.X0), Math.min(xb, ONK.X1), top, F + H.h, G(t)); }
    wallZ(H.z1, x, xb, F, F + H.h, G(0.38 + 0.07 * hh(x, 4))); }
  for (let z = H.z0; z < H.z1; z += 30) { const zb = Math.min(z + 30, H.z1); wallX(H.x0, z, zb, F, F + H.h, G(0.4 + 0.06 * hh(z, 5))); wallX(H.x1, z, zb, F, F + H.h, G(0.38 + 0.06 * hh(z, 6))); }
  for (let x = H.x0 + 6; x < H.x1 - 2; x += 11) { if (x > ONK.X0 - 2 && x < ONK.X1 + 2) continue; if (!(x > P.x0 - 2 && x < P.x1 + 2)) grooveY(x, 'x', H.z0, F + 2, F + H.h - 3 - 4 * hh(x, 7), 1); grooveY(x, 'x', H.z1, F + 2, F + H.h - 3 - 4 * hh(x, 8), -1); }
  for (let z = H.z0 + 6; z < H.z1 - 2; z += 11) { grooveY(z, 'z', H.x0, F + 2, F + H.h - 3 - 4 * hh(z, 9), 1); grooveY(z, 'z', H.x1, F + 2, F + H.h - 3 - 4 * hh(z, 10), -1); }
  // ── шахта: обод (светлее слева, на западе разомкнут — вход на пандус), стена вниз — темнее с каждым витком, дна нет ──
  const N = 48, gap = ONK.SHAFT.ledge / Sh.r, west = Math.PI;                    // угол a: x = cx + r cos a, z = cz + r sin a
  const P3 = (r, a, y) => [Sh.x + r * Math.cos(a), y, Sh.z + r * Math.sin(a)];
  for (let k = 0; k < N; k++) {
    const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2, mid = (a0 + a1) / 2;
    const dw = Math.abs(Math.atan2(Math.sin(mid - west), Math.cos(mid - west)));
    if (dw > gap) m.quad(P3(Sh.r - 0.4, a0, F + 0.1), P3(Sh.r + 7, a0, F + 0.1), P3(Sh.r + 7, a1, F + 0.1), P3(Sh.r - 0.4, a1, F + 0.1), G(0.36 + 0.14 * (0.5 - 0.5 * Math.cos(mid)), 209));
    for (let c = 0; c < 9; c++) { const y0 = F - c * Sh.turn, y1 = F - (c + 1) * Sh.turn, t = c < 1.5 ? 0.36 : c < 3.5 ? 0.26 : c < 5.5 ? 0.16 : c < 7.5 ? 0.09 : 0.04;
      m.quad(P3(Sh.r, a0, y0), P3(Sh.r, a1, y0), P3(Sh.r, a1, y1), P3(Sh.r, a0, y1), G(t + 0.04 * hh(k, c))); }
    m.quad(P3(Sh.r, a0, F - 9 * Sh.turn), P3(Sh.r, a1, F - 9 * Sh.turn), P3(Sh.r, a1, F - Sh.deep), P3(Sh.r, a0, F - Sh.deep), T(0.02, { code: C.NIGHT, id: 210 }));
  }
  // пандус: полоса шириной 8 по стене, от западного разрыва обода — по часовой, виток — 14 вниз; уступ темнеет по виткам
  const SEG = 36, ri = Sh.r - Sh.ledge;
  for (let s = 0; s < SEG * Sh.coils; s++) {
    const c = s / SEG, a0 = west + s / SEG * Math.PI * 2, a1 = west + (s + 1) / SEG * Math.PI * 2, y0 = F - c * Sh.turn, y1 = F - (s + 1) / SEG * Sh.turn;
    const t = c < 1.5 ? 0.5 : c < 3.5 ? 0.36 : c < 5.5 ? 0.2 : 0.12;
    m.quad(P3(ri, a0, y0), P3(Sh.r, a0, y0), P3(Sh.r, a1, y1), P3(ri, a1, y1), G(t, 211));
    m.quad(P3(ri, a0, y0), P3(ri, a1, y1), P3(ri, a1, y1 - 2.2), P3(ri, a0, y0 - 2.2), G(t * 0.6, 212));           // кромка уступа
  }
  // ── плита: камень правее проёма, гладкий; штрихи — отдельно (натираются) ──
  m.box(P.x0, F, P.z, P.x1, F + P.h, P.z + 0.7, G(0.46, 213));
}
// штрихи плиты (живое: светлеют с касаниями) — семь строк, пятая — квадратными знаками, шестая — вязью справа налево
// с точками; справа — лицо в ужасе (овал, глаза, рот кругом, руки к щекам), под ним — волна. Ни одной буквы.
export function buildOnkPlate(m, F, polish) {
  const P = ONK.PLATE, z = P.z + 0.75, t = 0.14 + 0.055 * clamp(polish, 0, ONK.POLISH);
  const q = (x0, y0, x1, y1) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], T(t, { id: 214 }));
  const left = P.x0 + 2, right = P.x0 + 31;
  for (let k = 0; k < 7; k++) {
    const y = F + P.h - 3 - k * 2.4;
    if (k === 4) { for (let x = left; x < right - 1; x += 1.5) if (hh(k, x) > 0.18) q(x, y, x + 0.9, y + 0.9); continue; }
    if (k === 5) {
      const x0 = left + 3 + hh(k, 7) * 4;
      q(x0, y + 0.2, right, y + 0.45);
      for (let x = right - 1; x > x0; x -= 1.1 + hh(k, x) * 1.4) { const u = hh(k, x, 2); if (u < 0.45) q(x, y + 0.2, x + 0.3, y + 1.3 + u); else if (u < 0.7) q(x - 0.2, y + 1.5, x + 0.2, y + 1.9); else q(x - 0.2, y - 0.5, x + 0.2, y - 0.1); }
      continue;
    }
    let x = left + (k === 6 ? 0 : hh(k, 3) * 2);
    while (x < right - 1) { const w = 0.8 + hh(k, x) * 3.2; q(x, y, Math.min(right, x + w), y + 0.8); x += w + 0.7 + hh(k, x, 1) * 0.6; }
  }
  const cx = P.x1 - 8.5, cy = F + 12.5;
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, x = cx + 3.2 * Math.cos(a), y = cy + 4.2 * Math.sin(a); q(x - 0.25, y - 0.25, x + 0.25, y + 0.25); }
  q(cx - 1.4, cy + 1, cx - 0.7, cy + 1.7); q(cx + 0.7, cy + 1, cx + 1.4, cy + 1.7);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, x = cx + 0.8 * Math.cos(a), y = cy - 2 + 1.1 * Math.sin(a); q(x - 0.18, y - 0.18, x + 0.18, y + 0.18); }
  for (const s of [-1, 1]) { q(cx + s * 3.9 - 0.3, cy - 2.6, cx + s * 3.9 + 0.3, cy + 1.2); q(cx + s * 3.8 - 0.3, cy + 0.9, cx + s * 3.1 + 0.3, cy + 1.6); }
  for (let k = 0; k < 10; k++) { const x = cx - 5 + k, y = F + 3 + (k & 1 ? 0.8 : 0); q(x, y, x + 1.1, y + 0.4); }
  return m;
}
// источник у входа на пандус: стальной стакан на плите; на стакане к штреку — знак 2007 года; кожух с трилистником —
// на нём (covered) или снят и лежит рядом
export function buildOnkCover(m, F, covered) {
  const { x, z } = ONK.COVER, N = { code: C.NIGHT, id: 220 };
  m.box(x - 3, F, z - 3, x + 3, F + 0.8, z + 3, T(0.3, { id: 221 }));
  m.push().move(x, F + 0.8, z); m.lathe([[2.2, 0], [2.2, 3.2], [1.6, 3.6], [0, 3.7]], 10, T(0.4, { id: 222 })); m.pop();
  // знак: треугольник киноварью (сплошной), в нём ночью — волны над трилистником, череп с костями слева, бегущий со стрелкой справа
  const zs = z - 2.25, y0 = F + 1.1, px = 0.2;
  m.poly([[x - 1.9, y0, zs], [x, y0 + 3.3, zs], [x + 1.9, y0, zs]], { tone: 0.9, code: C.CINNABAR, id: 223 });
  const dot = (u, v) => m.quad([x + u, y0 + v, zs - 0.03], [x + u + px, y0 + v, zs - 0.03], [x + u + px, y0 + v + px, zs - 0.03], [x + u, y0 + v + px, zs - 0.03], { tone: 0, ...N });
  for (const [u, v] of [[-0.1, 2.3], [-0.3, 2.1], [0.1, 2.1], [-0.5, 2.6], [-0.3, 2.8], [-0.1, 2.85], [0.1, 2.8], [0.3, 2.6]]) dot(u, v);   // трилистник и волны над ним
  for (const [u, v] of [[-1.0, 0.9], [-0.8, 0.9], [-1.0, 1.1], [-0.8, 1.1], [-0.9, 0.7], [-1.2, 0.4], [-0.6, 0.4], [-1.1, 0.5], [-0.7, 0.5]]) dot(u, v);   // череп, кости
  for (const [u, v] of [[0.8, 1.3], [0.7, 1.1], [0.7, 0.9], [0.5, 0.7], [0.9, 0.7], [0.4, 1.1], [1.0, 1.1], [1.25, 0.9], [1.45, 0.9]]) dot(u, v);  // бегущий и стрелка
  const blade = (cx, cy, cz, nrm, r0, r1) => { for (const a of [Math.PI / 2, Math.PI / 2 + 2.094, Math.PI / 2 + 4.189]) {
    const pts = []; for (let k = 0; k <= 4; k++) { const b = a - 0.52 + k * 0.26; pts.push([r1 * Math.cos(b), r1 * Math.sin(b)]); } for (let k = 4; k >= 0; k--) { const b = a - 0.52 + k * 0.26; pts.push([r0 * Math.cos(b), r0 * Math.sin(b)]); }
    m.poly(pts.map(([u, v]) => nrm(cx, cy, cz, u, v)), { tone: 0, ...N }); } };
  const disc = (cx, cy, cz, nrm, r) => { const pts = []; for (let k = 0; k < 14; k++) { const b = k / 14 * Math.PI * 2; pts.push(nrm(cx, cy, cz, r * Math.cos(b), r * Math.sin(b))); } return pts; };
  const front = (cx, cy, cz, u, v) => [cx + u, cy + v, cz], up = (cx, cy, cz, u, v) => [cx + u, cy, cz - v];
  const shell = (bx, by, bz) => {
    m.box(bx - 2.7, by, bz - 2.7, bx + 2.7, by + 4.6, bz + 2.7, T(0.62, { id: 224 }));
    m.poly(disc(bx, by + 2.4, bz - 2.75, front, 1.5), { tone: 0.9, code: C.BONE, id: 225 });
    m.poly(disc(bx, by + 2.4, bz - 2.8, front, 0.28), { tone: 0, ...N }); blade(bx, by + 2.4, bz - 2.8, front, 0.42, 1.3);
    m.poly(disc(bx, by + 4.65, bz, up, 1.5).reverse(), { tone: 0.9, code: C.BONE, id: 225 });
    m.poly(disc(bx, by + 4.7, bz, up, 0.28).reverse(), { tone: 0, ...N }); blade(bx, by + 4.7, bz, up, 0.42, 1.3);
  };
  if (covered) shell(x, F + 0.8, z);
  else { m.push().move(x - 7.5, F + 2.7, z + 3).rotY(0.5).rotZ(Math.PI / 2).move(-x, -(F + 0.8) - 2.3, -z); shell(x, F + 0.8, z); m.pop(); }   // снят: лежит на боку
  return m;
}
