// ═══════════════════════════════════════
// ИЗНАНКА В ОБЪЁМЕ — этап 4: подполье (слово автора 17.12: «Этап 4 подполье»; план — weave/UNDERGROUND_3D_2026-12-17.md
// §3.3, пласт 2, и §8, этап 4; канон — weave/UNDERGROUND.md: «U2 катакомбы», «Гербарий темноты»; слова — src/content/underside.js,
// src/world/underside.js, src/world/useActions.js, дословно).
// U2: тёмная дверь Красной колоннады (портики, юг) → ступени вниз, к срезу: линия прошла сквозь катакомбы, на север ход завален →
// подход вниз → галерея-оссуарий под садом света (белый известняк, пояс черепов, ниже кости торцами, корни сквозь свод), столб
// корней посреди хода → стрельчатый проём, ступени наверх, в крипту чёрного собора (свет и сад, запад). Ход-нитка: спустился в
// одном кольце — вышел в другом (план: «ходы как нитки, сшивающие далёкие места»).
// Гербарий темноты (канон): у белой стены среза поднёс уголёк — раскрылась тень пиона; снял — она в кармане до первого дневного
// света; положенная на вещь изнанки, на минуту делает её «верхней» — тёплой и отвечающей.
// Нов., без слов (план §3.3: «здесь прячут всерьёз, а не для вида»; «до текста рановато»):
//  · схрон — неподвижный взгляд проявляет шов тайника (план §4.6, показуха наоборот): кирпич выходит из кладки, полка отходит
//    дверью; за ней подпольная типография под лавкой (по рассказу о типографии на Лесной, 1905–1906): станок, кассы, листы
//    сохнут на верёвках, колодец наверх — к лавке, у люка полоска дня;
//  · машинистка печатает при свече спиной к входу и не оборачивается; постоишь за спиной — протянет назад бледную копию
//    (план §6) и положит её на край стола; тайна ходит по рукам, не будучи сказанной;
//  · стена тегов у начала галереи — имена без сообщения; с каждым спуском свежих больше; за завалом — фонари диггеров.
// Оси — как у сцены (X — восток, Y — вверх, Z — юг); начало — у среза. Чистые части — без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { UNDER_TEXT } from '../src/content/underside.js';
import { MURMURS, BLOOM_LINE, HERB_LINE, answerOf } from '../src/world/underside.js';
import { useTexts } from '../src/world/useActions.js';
import { lineStarts, lineTargets } from './way_under.js';                    // обратно на линию — у торца среза

const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });
const LIME_T = 0.78;                                                      // известняк кирпича схрона
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };   // шум без случая

// ── план (единицы сцены: странник — 24 ростом) ──
export const U2 = {
  FLOOR: 6, FT: 22, TOPW: 76, TOPE: 66,                                                 // пол галереи, пол линии, верх западных и восточных ступеней
  WEST: { x0: -186, x1: -164, x2: -108, w: 10 },                                        // площадка у тёмной двери (x0…x1), ступени вниз (x1…x2)
  TUBE: { cx: -80, cy: 40, r: 34, x0: -108, x1: -54, z0: -116, z1: 66, c0: -40, c1: 40, far: -240 },   // линия: ось вдоль Z; c0…c1 — срез
  CUT: { x: -48, w: -112, top: 72 },                                                    // срез: белая стена (восток), западная — со ступенями
  ARCH: { z: 0, w: 9, h: 24 },                                                          // заваленный ход в стене среза
  RUBBLE: { z: -118, cx: -84, cw: 7, cy0: 38, cy1: 46 },                                // завал на север до свода; щель на уровне глаз — фонари диггеров
  RAMP: { x0: -54, x1: 12, z0: 40, z1: 64 },
  GAL: { x0: 12, x1: 466, z0: 38, z1: 66, h: 24, apex: 38 },
  ROOTS: { x: 200, z: 52, r: 6 },
  TAGS: { x0: 30, x1: 170 },
  SHELF: { x0: 304, x1: 326, h: 23 },                                                   // полка-дверь на южной стене галереи: ровно в проём
  BRICK: { x: 336, y: 15 },
  PASS: { x0: 304, x1: 326, z1: 94, h: 24 },
  ROOM: { x0: 274, x1: 396, z0: 94, z1: 186, h: 36 },
  DESK: { x0: 298, x1: 334, z0: 170, z1: 186, h: 11 },
  TYPIST: { x: 316, z: 164 },                                                           // лицом к югу, к столу; вход за спиной
  PRESS: { x0: 343, x1: 377, z0: 108, z1: 132 },
  CASES: { x0: 382, x1: 396, z0: 106, z1: 174 },
  LAMP: { x: 350, y: 28, z: 146 },
  WELL: { x: 288, z: 106, r: 7, h: 64 },
  EAST: { x0: 466, x1: 540, x2: 554, z0: 42, z1: 62 },
  START_W: { x: -180, z: 0, yaw: -90, pitch: -12 },                                     // сошёл от колоннады: вниз по ступеням, на восток
  START_E: { x: 548, z: 52, yaw: 90, pitch: -12 },                                      // сошёл из крипты собора: вниз, на запад
};
// состояние места, которое видит пол: схрон открыт — проход за полкой проходим
export const U2_STATE = { open: false, visits: 0 };

// пол под ногами: высота или null — там порода, стена, столб корней, мебель
export function u2Floor(X, Z, open = U2_STATE.open) {
  const { FLOOR: F, FT, TOPW, TOPE, WEST: W, TUBE: Tb, RAMP: Rp, GAL: G, ROOTS: R, PASS: P, ROOM: Rm, DESK: D, PRESS: Pr, CASES: Cs, TYPIST: Ty, EAST: E } = U2;
  if (X > W.x0 && X <= W.x1 && Math.abs(Z) < W.w) return TOPW;
  if (X > W.x1 && X < Tb.x0 && Math.abs(Z) < W.w) return TOPW - (TOPW - FT) * clamp((X - W.x1) / (W.x2 - W.x1), 0, 1);
  if (X >= Tb.x0 && X <= Tb.x1 && Z > Tb.z0 && Z < Tb.z1 - 2) return FT;
  if (X > Tb.x1 && X < Rp.x1 && Z > Rp.z0 && Z < Rp.z1) return FT - (FT - F) * (X - Tb.x1) / (Rp.x1 - Tb.x1);
  if (X >= G.x0 && X < G.x1 && Z > G.z0 + 2 && Z < G.z1 - 2) return Math.hypot(X - R.x, Z - R.z) < R.r + 3 ? null : F;
  if (open && X > P.x0 && X < P.x1 && Z >= G.z1 - 2 && Z < P.z1 + 2) return F;
  if (X > Rm.x0 + 2 && X < Rm.x1 - 2 && Z >= Rm.z0 && Z < Rm.z1 - 2) {
    if (X > D.x0 - 2 && X < D.x1 + 2 && Z > D.z0 - 2) return null;
    if (X > Pr.x0 - 2 && X < Pr.x1 + 2 && Z > Pr.z0 - 2 && Z < Pr.z1 + 2) return null;
    if (X > Cs.x0 - 2 && Z > Cs.z0 - 2 && Z < Cs.z1 + 2) return null;
    if (Math.hypot(X - Ty.x, Z - Ty.z) < 8) return null;
    return F;
  }
  if (X >= G.x1 && X < E.x1 && Z > E.z0 && Z < E.z1) return F + (TOPE - F) * (X - G.x1) / (E.x1 - G.x1);
  if (X >= E.x1 && X < E.x2 && Z > E.z0 && Z < E.z1) return TOPE;
  return null;
}
// где стоит: ступени от колоннады, срез, галерея (с подходом), проход за полкой, типография, ступени в крипту
export function u2Area(X, Z) {
  if (X < U2.TUBE.x0) return 'west';
  if (X <= U2.TUBE.x1) return 'cut';
  if (X >= U2.GAL.x1) return 'east';
  if (Z >= U2.GAL.z1 - 2 && Z < U2.ROOM.z0) return 'cache';
  if (Z >= U2.ROOM.z0) return 'press';
  return 'gallery';
}
// носитель пласта «подполье» (план §5.1): печатный растр и копирка
export const u2Medium = () => 'press';
// шёпоты: галереи (канон) — у ступеней, у среза и в галерее; в типографии шепчут клавиши, слов нет
export const U2_WHISPERS = { west: MURMURS.u2, cut: MURMURS.u2, gallery: MURMURS.u2, east: MURMURS.u2, cache: null, press: null };

// ── схрон (план §4.6, показуха наоборот): неподвижный взгляд проявляет шов тайника. Встал у полки лицом к ней и не двигаешься
// две с половиной секунды (кто уже знает, где, — секунду) — шов расходится: кирпич выходит из кладки, полка отходит дверью.
// Отвёл взгляд, пока шов не разошёлся до половины, — кладка смыкается; разошёлся — полка уже отходит. R: { still, r, open } ──
export const CACHE = { NEAR: 60, FACE: 0.75, STILL: 2.5, KNOWN: 1, OPEN: 2, FADE: 3 };
export function cacheStep(R, dt, { near, facing, moving, known }) {
  if (R.open) return null;
  R.still = near && facing && !moving ? R.still + dt : 0;
  const was = R.r;
  if (R.still >= (known ? CACHE.KNOWN : CACHE.STILL) || R.r >= 0.5) R.r = Math.min(1, R.r + dt / CACHE.OPEN);
  else R.r = Math.max(0, R.r - dt / CACHE.FADE);
  if (R.r >= 1) { R.open = true; return 'open'; }
  return was < 0.2 && R.r >= 0.2 ? 'brick' : null;
}
// у полки, лицом к ней: полка — на южной стене галереи
export const cacheNear = (X, Z) => Math.hypot(X - (U2.SHELF.x0 + U2.SHELF.x1) / 2, Z - (U2.GAL.z1 - 4)) < CACHE.NEAR && Z < U2.GAL.z1;

// ── машинистка (план §6): печатает при свече спиной ко входу и не оборачивается. Постоишь за спиной, не двигаясь, шесть секунд —
// перестаёт стучать и протягивает назад бледную копию; не уйдёшь ещё три — кладёт её на край стола, ближний к тебе; ушёл —
// опускает руку и печатает дальше. Одна копия за спуск. M: { st: type | offer | done, t, still } ──
export const TYPIST = { BEHIND: 46, HOLD: 6, OFFER: 3, LINE: 3.6 };
export const typistBehind = (X, Z) => Math.hypot(X - U2.TYPIST.x, Z - U2.TYPIST.z) < TYPIST.BEHIND && Z < U2.TYPIST.z - 6;
export function typistStep(M, dt, { behind, moving }) {
  M.t += dt;
  if (M.st === 'offer') {
    if (!behind) { M.st = 'type'; M.t = 0; M.still = 0; return 'back'; }
    if (M.t >= TYPIST.OFFER) { M.st = 'done'; M.t = 0; return 'give'; }
    return null;
  }
  M.still = M.st === 'type' && behind && !moving ? M.still + dt : 0;
  if (M.still >= TYPIST.HOLD) { M.st = 'offer'; M.t = 0; M.still = 0; return 'offer'; }
  return null;
}
// каретка: строка идёт LINE секунд, потом звонок и возврат; 0…1 — где каретка
export const carriageAt = t => (t % TYPIST.LINE) / TYPIST.LINE;

// ── гербарий темноты (канон): тень пиона раскрывается рядом с угольком, на белой стене — мимо заваленного хода; отошёл дальше
// семидесяти точек — гаснет. Положенная тень держит вещь «верхней» минуту ──
export const BLOOM = { FAR: 70, GROW: 2 };
export const UPPER = 60;
export function bloomZ(pz) {
  const A = U2.ARCH, side = pz < A.z ? -1 : 1;
  let bz = pz + side * 22;
  if (Math.abs(bz - A.z) < 18) bz = A.z + side * 24;
  return clamp(bz, U2.TUBE.c0 + 8, U2.TUBE.c1 - 8);
}

// ── фонари диггеров за завалом: два огонька ходят в темноте и иногда гаснут ──
export function diggerLights(t) {
  return [0, 1].map(i => {
    const ph = t * (0.09 + 0.04 * i) + i * 2.1;
    return { X: U2.RUBBLE.cx + 10 * Math.sin(ph * 1.7 + i), Y: U2.FT + 19 + 2 * Math.sin(ph * 3.1), Z: -160 - 50 * (0.5 + 0.5 * Math.sin(ph)), on: Math.sin(ph * 0.6 + i * 1.3) > -0.35 };   // за щелью завала, вдали
  });
}

// ── стена тегов: имена без сообщения. Каждый тег — несколько штрихов в плоскости стены (u — вдоль, v — вверх), по зерну n.
// С каждым спуском свежих тегов больше (диггеры приходят и без тебя) ──
export const tagCount = visits => 5 + Math.min(6, visits);
export function tagStrokes(n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const u0 = U2.TAGS.x0 + 8 + hh(k, 1) * (U2.TAGS.x1 - U2.TAGS.x0 - 30), v0 = 14.5 + hh(k, 2) * 4.5, w = 9 + hh(k, 3) * 12, h = 2.5 + hh(k, 4) * 2.5;   // по кладке над черепами
    const strokes = [], letters = 3 + Math.floor(hh(k, 5) * 4);
    for (let q = 0; q < letters; q++) {
      const a = u0 + q * w / letters, b = a + w / letters * 0.9, s = hh(k, q, 6);
      if (s < 0.35) strokes.push([[a, v0], [a + (b - a) * 0.5, v0 + h], [b, v0]]);                                   // зубец
      else if (s < 0.7) strokes.push([[b, v0 + h], [a, v0 + h * 0.8], [a + 0.2, v0 + h * 0.15], [b, v0]]);        // петля
      else strokes.push([[a, v0], [a, v0 + h], [b, v0 + h * 0.4], [a, v0 + h * 0.2]]);                             // крюк
    }
    strokes.push([[u0 - 1, v0 - 1.4], [u0 + w + 1, v0 - 0.6]]);                                                   // подчерк
    out.push({ strokes, red: hh(k, 7) < 0.45, fresh: k >= 5 });
  }
  return out;
}

// ── слова — канон дословно ──
export const U2_TEXT = {
  west: useTexts.colonnade_door,                                // «ВГЛУБЬ»: сцена у тёмной двери колоннады
  east: useTexts.cathedral_crypt,                               // «КРИПТА СОБОРА»: у чёрного собора
  upWest: UNDER_TEXT.u_up_colonnade, upEast: UNDER_TEXT.u_up_cathedral, roots: UNDER_TEXT.u_roots, cut: UNDER_TEXT.u_cut_catacomb,
  bloom: BLOOM_LINE, herb: HERB_LINE,
};
// что вещь отвечает, став «верхней» (канон): своя надпись; нет её — шёпот её места; нет и его — начало её осмотра
export const upperAnswer = T => answerOf({ id: T.id, look: T.look || '', room: T.murmur || '' });   // murmur — чьи шёпоты (поле room движок бережёт для дома)
// вещи для осмотра и дела (оси сцены); у ступеней наверх — сперва подуть на уголёк (канон: вдох на пороге), потом наверх
export function u2Targets() {
  const F = U2.FLOOR, FT = U2.FT;
  return [
    { id: 'u_up_colonnade', X: U2.WEST.x0 - 2, Y: U2.TOPW + 14, Z: 0, r: 16, ...U2_TEXT.upWest, use: 'up', side: 'west', greet: true, murmur: 'u2' },
    { id: 'u_up_cathedral', X: U2.EAST.x2 + 2, Y: U2.TOPE + 14, Z: (U2.EAST.z0 + U2.EAST.z1) / 2, r: 16, ...U2_TEXT.upEast, use: 'up', side: 'east', greet: true, murmur: 'u2' },
    { id: 'u_cut_catacomb', X: U2.CUT.x, Y: FT + 18, Z: U2.ARCH.z, r: 32, ...U2_TEXT.cut, use: 'herb', murmur: 'u2' },
    { id: 'u_roots', X: U2.ROOTS.x, Y: F + 16, Z: U2.ROOTS.z, r: 12, ...U2_TEXT.roots, murmur: 'u2' },
  ];
}

// ── формы ──
// кладка: плитами, у каждой свой номер — контур проводит швы; tone — светлота камня
function masonry(m, plane, a0, a1, y0, y1, tone, seed, at) {
  for (let y = y0, row = 0; y < y1 - 0.01; y += 4, row++) {
    const yb = Math.min(y + 4, y1);
    for (let a = a0 - (row % 2) * 4; a < a1; ) {
      const len = 6 + hh(row, a, seed) * 6, b = Math.min(a + len, a1), aa = Math.max(a, a0);
      if (b - aa > 0.5) { const o = T(tone - 0.06 * hh(a, row, seed + 1), { id: m.id() }); at(aa, b, y, yb, o); }
      a += len;
    }
  }
}
// череп: округлый, глазницы и нос — ночью; s — куда смотрит (±1 по оси стены)
function skull(m, x, y, z, along, s, r = 1.7) {
  m.push().move(x, y, z);
  m.lathe([[0, -r * 0.9], [r * 0.85, -r * 0.55], [r, 0.1 * r], [r * 0.8, r * 0.75], [0, r]], 6, T(0.86, { id: m.id() }));
  const f = r * 0.86, eye = (dx, dy, w) => {
    const pts = Array.from({ length: 5 }, (_, q) => { const t = q / 5 * Math.PI * 2; return [dx + Math.cos(t) * w, dy + Math.sin(t) * w]; });
    m.poly(pts.map(([u, v]) => along === 'x' ? [u, v, s * f] : [s * f, v, u]), { tone: 0.02, code: C.NIGHT, id: 3 });
  };
  eye(-r * 0.38, r * 0.12, r * 0.26); eye(r * 0.38, r * 0.12, r * 0.26);
  m.poly([[0, -r * 0.08], [-r * 0.12, -r * 0.4], [r * 0.12, -r * 0.4]].map(([u, v]) => along === 'x' ? [u, v, s * (f + 0.05)] : [s * (f + 0.05), v, u]), { tone: 0.02, code: C.NIGHT, id: 3 });
  m.pop();
}

export function buildU2(m, visits = U2_STATE.visits || 0) {
  const { FLOOR: F, FT, TOPW, TOPE, WEST: W, TUBE: Tb, CUT: Ct, ARCH: A, RUBBLE: Rb, RAMP: Rp, GAL: G, ROOTS: R, SHELF: Sh, PASS: P, ROOM: Rm, EAST: E } = U2;
  const wallX = (x, z0, z1, y0, y1, o) => m.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o);
  const wallZ = (z, x0, x1, y0, y1, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
  const floorQ = (x0, x1, z0, z1, y, o) => m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], o);
  const LIME = 0.82;
  const masZ = (z, x0, x1, y0, y1, tone, seed) => masonry(m, 'z', x0, x1, y0, y1, tone, seed, (a, b, ya, yb, o) => wallZ(z, a, b, ya, yb, o));
  const masX = (x, z0, z1, y0, y1, tone, seed) => masonry(m, 'x', z0, z1, y0, y1, tone, seed, (a, b, ya, yb, o) => wallX(x, a, b, ya, yb, o));

  // ── ступени от тёмной двери колоннады: известняк, девять ступеней; дверь наверху — щель зноя (своя светлая краска) ──
  floorQ(W.x0, W.x1, -W.w - 2, W.w + 2, TOPW, T(0.5, { id: 10 }));
  const rise = (TOPW - FT) / 9, run = (W.x2 - W.x1) / 9;
  for (let k = 0; k < 9; k++) {
    const x0 = W.x1 + k * run, y = TOPW - (k + 1) * rise;
    m.box(x0, y - 2, -W.w - 2, x0 + run, y, W.w + 2, T(0.56 - 0.02 * (k % 2), { id: 11 }));
    wallX(x0, -W.w - 2, W.w + 2, y, y + rise, T(0.42, { id: 12 }));
  }
  for (const s of [-1, 1]) {
    const z = s * (W.w + 2);
    m.quad([W.x0, TOPW, z], [W.x1, TOPW, z], [W.x1, TOPW + 30, z], [W.x0, TOPW + 30, z], T(LIME - 0.08, { id: 13 }));
    for (let k = 0; k < 9; k++) { const x0 = W.x1 + k * run, x1 = x0 + run, ya = TOPW - (k + 1) * rise; m.quad([x0, ya - 2, z], [x1, ya - 2, z], [x1, ya + 32, z], [x0, ya + 32, z], T(LIME - 0.06 * (k % 2), { id: m.id() })); }
  }
  for (let k = 0; k < 9; k++) { const x0 = W.x1 + k * run, x1 = x0 + run, ya = TOPW - k * rise + 30; m.quad([x0, ya, -W.w - 2], [x1, ya - rise, -W.w - 2], [x1, ya - rise, W.w + 2], [x0, ya, W.w + 2], T(0.6, { id: 14 })); }
  floorQ(W.x0, W.x1, -W.w - 2, W.w + 2, TOPW + 30, T(0.6, { id: 14 }));
  wallX(W.x0, -W.w - 2, W.w + 2, TOPW, TOPW + 30, T(0.16, { id: 15 }));                                            // тёмная дверь
  for (const [z0, z1, y0, y1] of [[-6, 6, TOPW + 26, TOPW + 26.6], [-6.6, -6, TOPW, TOPW + 26.6], [6, 6.6, TOPW, TOPW + 26.6]]) m.quad([W.x0 + 0.3, y0, z0], [W.x0 + 0.3, y0, z1], [W.x0 + 0.3, y1, z1], [W.x0 + 0.3, y1, z0], { tone: 0.95, code: C.LIT, id: 16 });   // сверху тянет зноем: щель по краю двери

  // ── линия: бетонная труба вдоль Z, кольцами; на срезе (c0…c1) обделка не сомкнулась — торцы колец, между ними известняк ──
  const arc = (z0, z1, th0, th1, n, o) => {
    for (let k = 0; k < n; k++) {
      const a = th0 + (th1 - th0) * k / n, b = th0 + (th1 - th0) * (k + 1) / n;
      const pa = [Tb.cx + Tb.r * Math.cos(a), Tb.cy + Tb.r * Math.sin(a)], pb = [Tb.cx + Tb.r * Math.cos(b), Tb.cy + Tb.r * Math.sin(b)];
      m.quad([pa[0], pa[1], z0], [pb[0], pb[1], z0], [pb[0], pb[1], z1], [pa[0], pa[1], z1], o);
    }
  };
  const th0 = Math.asin((FT - Tb.cy) / Tb.r), thE = Math.asin((FT + 26 - Tb.cy) / Tb.r);
  for (let z = Tb.far; z < Tb.z1; z += 8) {
    const za = z, zb = Math.min(z + 8, Tb.z1);
    if (za >= Tb.c0 && zb <= Tb.c1) continue;
    const o = T(0.46 + 0.05 * ((z / 8) & 1), { id: 20 + ((z / 8) & 1) });
    arc(za, zb, za >= Tb.c1 ? thE : th0, Math.PI - th0, 14, o);                                                      // на юге восточный низ открыт — подход
    floorQ(Tb.x0 - 1, Tb.x1 + 1, za, zb, FT, T(0.3, { id: 22 }));
    m.box(Tb.x0 + 4, FT, za, Tb.x0 + 6, FT + 0.8, zb, T(0.22, { id: 23 })); m.box(Tb.x1 - 6, FT, za, Tb.x1 - 4, FT + 0.8, zb, T(0.22, { id: 23 }));   // лотки по краям
  }
  wallZ(Tb.z1, Tb.x0 - 2, Tb.x1 + 2, FT, Tb.cy + Tb.r, T(0.4, { id: 24 }));
  for (const zc of [Tb.c0, Tb.c1]) {                                                                                  // торцы последних колец; у северного — «на линию» (way_under.js HATCHES.u2)
    for (let k = 0; k < 14; k++) {
      const a = th0 + (Math.PI - 2 * th0) * k / 14, b = th0 + (Math.PI - 2 * th0) * (k + 1) / 14, r0 = Tb.r, r1 = Tb.r + 14;
      m.quad([Tb.cx + r0 * Math.cos(a), Tb.cy + r0 * Math.sin(a), zc], [Tb.cx + r0 * Math.cos(b), Tb.cy + r0 * Math.sin(b), zc], [Tb.cx + r1 * Math.cos(b), Tb.cy + r1 * Math.sin(b), zc], [Tb.cx + r1 * Math.cos(a), Tb.cy + r1 * Math.sin(a), zc], T(0.62, { id: 25 }));
    }
  }
  // срез: известняк своим материалом — стены, свод; на восточной — черепа рядами, ниже кости, заваленный ход, мел обрезан кольцом
  floorQ(Tb.x0 - 1, Tb.x1 + 1, Tb.c0, Tb.c1, FT, T(0.34, { id: 26 }));
  floorQ(Ct.w, Ct.x, Tb.c0, Tb.c1, Ct.top, T(LIME - 0.1, { id: 27 }));
  masX(Ct.w, Tb.c0, -W.w - 2, FT, Ct.top, LIME, 1); masX(Ct.w, W.w + 2, Tb.c1, FT, Ct.top, LIME, 2); masX(Ct.w, -W.w - 2, W.w + 2, FT + 32, Ct.top, LIME, 3);
  masX(Ct.x, Tb.c0, A.z - A.w - 2, FT + 15, Ct.top, LIME, 4); masX(Ct.x, A.z + A.w + 2, Tb.c1, FT + 15, Ct.top, LIME, 5); masX(Ct.x, A.z - A.w - 2, A.z + A.w + 2, FT + A.h + 2, Ct.top, LIME, 6);
  for (const [z0, z1] of [[Tb.c0, A.z - A.w - 2], [A.z + A.w + 2, Tb.c1]]) {
    wallX(Ct.x + 0.4, z0, z1, FT, FT + 15, T(0.14, { id: 28 }));
    for (let z = z0 + 1.5; z < z1 - 1; z += 2.6) for (const y of [FT + 2, FT + 4.6, FT + 7.2]) m.box(Ct.x - 0.3, y, z - 0.9, Ct.x + 0.4, y + 1.6, z + 0.9, T(0.84, { id: 29 }));   // кости торцами
    for (let z = z0 + 2; z < z1 - 1.5; z += 4) skull(m, Ct.x - 0.6, FT + 11.5, z, 'z', -1, 1.6);                          // черепа рядами
  }
  for (const s of [-1, 1]) m.box(Ct.x - 1, FT, A.z + s * (A.w + 2) - (s < 0 ? 2 : 0), Ct.x + 1, FT + A.h, A.z + s * (A.w + 2) + (s > 0 ? 2 : 0), T(0.7, { id: 30 }));
  for (let k = 0; k < 7; k++) { const a = Math.PI * k / 7, b = Math.PI * (k + 1) / 7; m.quad([Ct.x - 1, FT + A.h - 4 + 6 * Math.sin(a), A.z - (A.w + 1) * Math.cos(a)], [Ct.x - 1, FT + A.h - 4 + 6 * Math.sin(b), A.z - (A.w + 1) * Math.cos(b)], [Ct.x - 1, FT + A.h + 2, A.z - (A.w + 1) * Math.cos(b)], [Ct.x - 1, FT + A.h + 2, A.z - (A.w + 1) * Math.cos(a)], T(0.72, { id: 31 })); }
  wallX(Ct.x + 1.2, A.z - A.w - 1, A.z + A.w + 1, FT, FT + A.h + 2, T(0.08, { id: 34 }));                              // за аркой — темнота
  for (let k = 0; k < 26; k++) { const z = A.z - A.w + hh(k, 1) * 2 * A.w, y = FT + hh(k, 2) * (A.h - 4), s = 1.4 + hh(k, 3) * 2.4; m.box(Ct.x - 1.5 - hh(k, 4), y, z - s / 2, Ct.x + 0.5, y + s * 0.8, z + s / 2, T(0.4 + 0.3 * hh(k, 5), { id: m.id() })); }   // завал в арке
  { const pts = []; for (let k = 0; k <= 24; k++) { const z = 22 - k * 2.6; if (z < Tb.c0) break; pts.push([z, FT + 27 + 0.8 * Math.sin(k * 1.9) + 0.4 * Math.sin(k * 4.3)]); }       // мел: строка до кольца
    for (let k = 0; k + 1 < pts.length; k++) m.quad([Ct.x - 0.5, pts[k][1] - 0.3, pts[k][0]], [Ct.x - 0.5, pts[k + 1][1] - 0.3, pts[k + 1][0]], [Ct.x - 0.5, pts[k + 1][1] + 0.3, pts[k + 1][0]], [Ct.x - 0.5, pts[k][1] + 0.3, pts[k][0]], T(0.97, { id: 32 })); }
  // на север — завал до самого свода, над ним щель: за ней ходят огоньки
  const crack = (x, y) => Math.abs(x - Rb.cx) < Rb.cw && y > Rb.cy0 && y < Rb.cy1;
  for (let y = FT; y < Tb.cy + Tb.r; y += 4.5) for (let x = Tb.cx - Tb.r; x < Tb.cx + Tb.r; x += 5) {
    const jx = x + (hh(x, y, 11) - 0.5) * 2, jy = y + (hh(x, y, 12) - 0.5) * 1.5, s = 4.2 + hh(x, y, 13) * 3, z = Rb.z - 4 + (hh(x, y, 14) - 0.5) * 6;
    if (Math.hypot(jx - Tb.cx, jy + s / 2 - Tb.cy) > Tb.r - 1.5 || crack(jx, jy + s * 0.4)) continue;
    m.box(jx - s / 2, jy, z - s / 2, jx + s / 2, jy + s * 0.8, z + s / 2, T(0.3 + 0.32 * hh(x, y, 15), { id: m.id() }));
  }
  for (let k = 0; k < 14; k++) { const x = Tb.x0 + 2 + hh(k, 16) * (Tb.x1 - Tb.x0 - 4), z = Rb.z + 3 + hh(k, 17) * 6, s = 1.5 + hh(k, 18) * 3; m.box(x - s / 2, FT, z - s / 2, x + s / 2, FT + s * 0.7, z + s / 2, T(0.4 + 0.3 * hh(k, 19), { id: m.id() })); }   // осыпь у подножия
  { const z = Rb.z - 7.5, segs = [[Tb.cx - Tb.r, Rb.cx - Rb.cw, FT, Tb.cy + Tb.r], [Rb.cx + Rb.cw, Tb.cx + Tb.r, FT, Tb.cy + Tb.r], [Rb.cx - Rb.cw, Rb.cx + Rb.cw, FT, Rb.cy0], [Rb.cx - Rb.cw, Rb.cx + Rb.cw, Rb.cy1, Tb.cy + Tb.r]];
    for (const [x0, x1, y0, y1] of segs) wallZ(z, x0, x1, y0, y1, T(0.1, { id: 33 })); }                              // за кладкой завала — темнота, кроме щели
  // за завалом — линия дальше, в темноту (лишь фонари диггеров её трогают)

  // ── подход: со среза вниз, на восток — в галерею ──
  for (let k = 0; k < 8; k++) {
    const xa = Rp.x0 + (Rp.x1 - Rp.x0) * k / 8, xb = Rp.x0 + (Rp.x1 - Rp.x0) * (k + 1) / 8, ya = FT - (FT - F) * k / 8, yb = FT - (FT - F) * (k + 1) / 8;
    m.quad([xa, ya, Rp.z0 - 2], [xb, yb, Rp.z0 - 2], [xb, yb, Rp.z1 + 2], [xa, ya, Rp.z1 + 2], T(0.32, { id: 40 }));
    m.quad([xa, ya + 30, Rp.z0 - 2], [xb, yb + 30, Rp.z0 - 2], [xb, yb + 30, Rp.z1 + 2], [xa, ya + 30, Rp.z1 + 2], T(LIME - 0.1, { id: 41 }));
    for (const z of [Rp.z0 - 2, Rp.z1 + 2]) m.quad([xa, ya, z], [xb, yb, z], [xb, yb + 30, z], [xa, ya + 30, z], T(LIME - 0.04 * (k % 2), { id: m.id() }));
  }

  // ── галерея-оссуарий: понизу кости торцами, пояс черепов, выше кладка, свод; корни сада свисают сквозь свод ──
  floorQ(G.x0, G.x1, G.z0, G.z1, F, T(0.36, { id: 50 }));
  for (let k = 0; k < 90; k++) { const x = G.x0 + hh(k, 21) * (G.x1 - G.x0), z = G.z0 + 3 + hh(k, 22) * (G.z1 - G.z0 - 6); m.box(x, F, z, x + 0.6 + hh(k, 23), F + 0.25, z + 0.5, T(0.78, { id: 51 })); }   // костяная крошка
  for (const [z, s] of [[G.z0, 1], [G.z1, -1]]) {
    const segs = z === G.z1 ? [[G.x0, Sh.x0 - 2], [Sh.x1 + 2, G.x1]] : [[G.x0, G.x1]];
    for (const [x0, x1] of segs) {
      wallZ(z, x0, x1, F, F + 8, T(0.14, { id: 52 }));
      for (let x = x0 + 1.4; x < x1 - 1; x += 2.6) for (const y of [F + 0.8, F + 3.2, F + 5.6]) { const za = z + s * 0.1, zb = z + s * 0.7; m.box(x - 0.9, y, Math.min(za, zb), x + 0.9, y + 1.6, Math.max(za, zb), T(0.8 + 0.08 * hh(x, y), { id: 53 })); }
      wallZ(z, x0, x1, F + 8, F + 13, T(0.18, { id: 54 }));
      for (let x = x0 + 2; x < x1 - 1.5; x += 4) skull(m, x, F + 10.5, z + s * 0.6, 'x', s, 1.7);
      masZ(z, x0, x1, F + 13, F + G.h, LIME, z);
    }
    // свод: полукругом над галереей
  }
  const vault = (x0, x1, o) => { for (let k = 0; k < 10; k++) { const a = Math.PI * k / 10, b = Math.PI * (k + 1) / 10, zc = (G.z0 + G.z1) / 2, rz = (G.z1 - G.z0) / 2, ry = G.apex - G.h;
    m.quad([x0, F + G.h + ry * Math.sin(a), zc - rz * Math.cos(a)], [x1, F + G.h + ry * Math.sin(a), zc - rz * Math.cos(a)], [x1, F + G.h + ry * Math.sin(b), zc - rz * Math.cos(b)], [x0, F + G.h + ry * Math.sin(b), zc - rz * Math.cos(b)], o); } };
  for (let x = G.x0; x < G.x1; x += 20) vault(x, Math.min(x + 20, G.x1), T(LIME - 0.04 * ((x / 20) & 1), { id: 55 + ((x / 20) & 1) }));
  wallX(G.x0, G.z0, G.z1, F + 30, F + G.apex, T(LIME - 0.1, { id: 57 }));                                         // над подходом
  // корни сада: сквозь свод, повисли
  for (let k = 0; k < 46; k++) {
    const x = G.x0 + 10 + hh(k, 31) * (G.x1 - G.x0 - 20), z = G.z0 + 5 + hh(k, 32) * (G.z1 - G.z0 - 10), zc = (G.z0 + G.z1) / 2, rz = (G.z1 - G.z0) / 2;
    const top = F + G.h + (G.apex - G.h) * Math.sqrt(Math.max(0, 1 - ((z - zc) / rz) ** 2)), len = 4 + hh(k, 33) * 12, sw = (hh(k, 34) - 0.5) * 3;
    m.tube([[x, top + 0.5, z], [x + sw * 0.4, top - len * 0.5, z + sw * 0.2], [x + sw, top - len, z - sw * 0.3]], u => 0.55 - 0.4 * u, 4, T(0.24, { id: 58 }));
  }
  // столб корней посреди хода (канон): корни сада дошли до пола
  for (let k = 0; k < 8; k++) {
    const pts = [];
    for (let q = 0; q <= 8; q++) { const y = F + (G.apex + 1) * q / 8, a = k / 8 * Math.PI * 2 + q * 0.35, rr = R.r * (0.55 + 0.25 * Math.sin(q * 1.3 + k) + (q === 0 || q === 8 ? 0.6 : 0)); pts.push([R.x + Math.cos(a) * rr, y, R.z + Math.sin(a) * rr]); }
    m.tube(pts, u => 1.3 - 0.4 * Math.sin(u * Math.PI), 5, T(0.22 + 0.05 * (k % 2), { id: 59 }));
  }
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + 0.3; m.tube([[R.x + Math.cos(a) * 4, F + 3, R.z + Math.sin(a) * 4], [R.x + Math.cos(a) * 8, F + 0.6, R.z + Math.sin(a) * 8], [R.x + Math.cos(a + 0.2) * 12, F + 0.3, R.z + Math.sin(a + 0.2) * 12]], u => 0.9 - 0.5 * u, 4, T(0.2, { id: 59 })); }

  // ── стена тегов: на северной стене у начала галереи — штрихи краской (киноварь или ночь), имена без сообщения ──
  for (const tg of tagStrokes(tagCount(visits))) {
    const o = tg.red ? { tone: 0.8, code: C.CINNABAR, id: 60 } : { tone: 0.03, code: C.NIGHT, id: 61 };
    for (const st of tg.strokes) for (let q = 0; q + 1 < st.length; q++) {
      const [u0, v0] = st[q], [u1, v1] = st[q + 1], du = u1 - u0, dv = v1 - v0, l = Math.hypot(du, dv) || 1, nu = -dv / l * 0.35, nv = du / l * 0.35;
      m.quad([u0 - nu, F + v0 - nv, G.z0 + 0.95], [u1 - nu, F + v1 - nv, G.z0 + 0.95], [u1 + nu, F + v1 + nv, G.z0 + 0.95], [u0 + nu, F + v0 + nv, G.z0 + 0.95], o);
    }
  }

  // ── схрон: южная стена над полкой — кладка; проём за полкой; проход и типография под лавкой ──
  masZ(G.z1, Sh.x0 - 2, Sh.x1 + 2, F + Sh.h, F + G.h, LIME, 7);
  wallZ(G.z1, Sh.x0 - 2, P.x0, F, F + Sh.h, T(LIME - 0.1, { id: 62 })); wallZ(G.z1, P.x1, Sh.x1 + 2, F, F + Sh.h, T(LIME - 0.1, { id: 62 }));
  floorQ(P.x0, P.x1, G.z1, P.z1, F, T(0.36, { id: 63 })); floorQ(P.x0, P.x1, G.z1, P.z1, F + P.h, T(0.5, { id: 64 }));
  masX(P.x0, G.z1, P.z1, F, F + P.h, LIME - 0.12, 8); masX(P.x1, G.z1, P.z1, F, F + P.h, LIME - 0.12, 9);
  // типография: подвал кирпичом, балки, пол досками
  const BR = 0.5;
  floorQ(Rm.x0, Rm.x1, Rm.z0, Rm.z1, F, T(0.3, { id: 65 }));
  for (let z = Rm.z0; z < Rm.z1; z += 6) m.box(Rm.x0, F, z, Rm.x1, F + 0.2, z + 0.3, T(0.2, { id: 66 }));
  floorQ(Rm.x0, Rm.x1, Rm.z0, Rm.z1, F + Rm.h, T(0.34, { id: 67 }));
  for (let x = Rm.x0 + 12; x < Rm.x1; x += 22) m.box(x - 1.5, F + Rm.h - 3, Rm.z0, x + 1.5, F + Rm.h, Rm.z1, T(0.18, { id: 68 }));
  masZ(Rm.z0, Rm.x0, P.x0, F, F + Rm.h, BR, 10); masZ(Rm.z0, P.x1, Rm.x1, F, F + Rm.h, BR, 11); masZ(Rm.z0, P.x0, P.x1, F + P.h, F + Rm.h, BR, 12);
  masZ(Rm.z1, Rm.x0, Rm.x1, F, F + Rm.h, BR, 13); masX(Rm.x0, Rm.z0, Rm.z1, F, F + Rm.h, BR, 14); masX(Rm.x1, Rm.z0, Rm.z1, F, F + Rm.h, BR, 15);
  // стол машинистки, свеча на столе (тепло — сплошь)
  const D = U2.DESK;
  m.box(D.x0, F + D.h - 1, D.z0, D.x1, F + D.h, D.z1, T(0.26, { id: 70 }));
  for (const [x, z] of [[D.x0 + 1, D.z0 + 1], [D.x1 - 2, D.z0 + 1], [D.x0 + 1, D.z1 - 2], [D.x1 - 2, D.z1 - 2]]) m.box(x, F, z, x + 1, F + D.h - 1, z + 1, T(0.2, { id: 71 }));
  for (let k = 0; k < 6; k++) m.box(D.x0 + 2 + k * 0.4, F + D.h + k * 0.3, D.z0 + 3, D.x0 + 9 + k * 0.4, F + D.h + k * 0.3 + 0.3, D.z0 + 12, T(0.88, { id: 72 }));     // стопка папиросной бумаги
  m.push().move(D.x1 - 4, F + D.h, D.z0 + 6); m.lathe([[1, 0], [1, 3.5], [0.8, 3.6]], 6, T(0.85, { id: 73 }));
  m.push().move(0, 3.6, 0); m.lathe([[0, -0.2], [0.45, 0.4], [0.3, 1.2], [0, 2]], 6, { tone: 0.9, code: C.CANDLE, id: 74 }); m.pop(); m.pop();
  // станок: две станины, тигель, рычаг; кассы со шрифтом по восточной стене; листы сохнут на верёвках; стопы бумаги
  const Pr = U2.PRESS, px = (Pr.x0 + Pr.x1) / 2, pz = (Pr.z0 + Pr.z1) / 2;
  for (const s of [-1, 1]) m.box(px + s * 10 - 1.5, F, Pr.z0, px + s * 10 + 1.5, F + 22, Pr.z1, T(0.16, { id: 75 }));
  m.box(px - 12, F + 9, Pr.z0 - 2, px + 12, F + 11, Pr.z1 + 2, T(0.24, { id: 76 }));                                  // талер
  m.box(px - 8.5, F + 13, Pr.z0 + 4, px + 8.5, F + 15, Pr.z1 - 4, T(0.3, { id: 77 }));                                // тигель
  m.box(px - 12, F + 21, Pr.z0 + 2, px + 12, F + 24, Pr.z1 - 2, T(0.18, { id: 78 }));                                 // перекладина
  m.tube([[px + 11, F + 19, pz], [px + 17, F + 22, pz - 2], [px + 22, F + 25, pz - 3]], 0.7, 5, T(0.2, { id: 79 }));   // рычаг
  m.box(px - 7, F + 11, Pr.z0 + 3, px + 7, F + 11.3, Pr.z1 - 3, T(0.9, { id: 80 }));                                   // лист на талере
  const Cs = U2.CASES;
  m.box(Cs.x0, F, Cs.z0, Cs.x1, F + 14, Cs.z1, T(0.22, { id: 81 }));
  for (let z = Cs.z0 + 2; z < Cs.z1 - 2; z += 4) for (let y = F + 2; y < F + 13; y += 3) m.box(Cs.x0 - 0.3, y, z, Cs.x0 + 0.2, y + 2.2, z + 3.2, T(0.34 + 0.08 * hh(z, y), { id: 82 }));
  m.taper(Cs.x0, Cs.z0, Cs.x1, Cs.z1, F + 14, Cs.x0 + 4, Cs.z0, Cs.x1, Cs.z1, F + 19, T(0.4, { id: 83 }));                 // наклонная касса
  for (const z of [104, 150]) {
    m.tube([[Rm.x0 + 4, F + 33, z], [Rm.x1 - 16, F + 32.6, z]], 0.12, 3, T(0.3, { id: 84 }));
    for (let x = Rm.x0 + 10; x < Rm.x1 - 22; x += 9) { const sw = (hh(x, z) - 0.5) * 0.6; m.quad([x, F + 32.6, z + sw], [x + 6, F + 32.6, z + sw], [x + 6, F + 26, z], [x, F + 26, z], T(0.9 - 0.15 * hh(x, z, 1), { id: 85 + (x / 9 & 1) })); }   // листы сохнут над головой; каждый бледнее
  }
  for (let k = 0; k < 4; k++) { const x = Pr.x0 - 10 + (k % 2) * 6, z = Pr.z1 + 6 + Math.floor(k / 2) * 9; m.box(x, F, z, x + 5, F + 3 + hh(k, 41) * 4, z + 7, T(0.86, { id: 87 })); }   // стопы бумаги
  // керосиновая лампа под балкой (тепло — сплошь)
  const L = U2.LAMP;
  m.tube([[L.x, F + Rm.h - 3, L.z], [L.x, F + L.y + 3, L.z]], 0.15, 3, T(0.2, { id: 88 }));
  m.push().move(L.x, F + L.y - 2, L.z); m.lathe([[1.6, 0], [1.8, 1.2], [1.1, 1.6], [1.3, 3.8], [0.6, 5]], 6, T(0.3, { id: 89 }));
  m.push().move(0, 1.7, 0); m.lathe([[0, 0], [0.5, 0.5], [0.35, 1.4], [0, 2.2]], 6, { tone: 0.9, code: C.CANDLE, id: 90 }); m.pop(); m.pop();
  // колодец наверх — к лавке: скобы, люк, у люка полоска дня (своя светлая краска); внизу — пусто, стоять можно
  const Wl = U2.WELL;
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, b = (k + 1) / 10 * Math.PI * 2; m.quad([Wl.x + Math.cos(a) * Wl.r, F + Rm.h, Wl.z + Math.sin(a) * Wl.r], [Wl.x + Math.cos(b) * Wl.r, F + Rm.h, Wl.z + Math.sin(b) * Wl.r], [Wl.x + Math.cos(b) * Wl.r, F + Rm.h + Wl.h, Wl.z + Math.sin(b) * Wl.r], [Wl.x + Math.cos(a) * Wl.r, F + Rm.h + Wl.h, Wl.z + Math.sin(a) * Wl.r], T(0.44 + 0.06 * (k % 2), { id: 91 })); }
  for (let y = F + Rm.h - 6; y < F + Rm.h + Wl.h - 4; y += 5) m.box(Wl.x - 2.5, y, Wl.z - Wl.r + 0.2, Wl.x + 2.5, y + 0.7, Wl.z - Wl.r + 1.8, T(0.28, { id: 92 }));
  m.box(Wl.x - Wl.r, F + Rm.h + Wl.h, Wl.z - Wl.r, Wl.x + Wl.r, F + Rm.h + Wl.h + 1, Wl.z + Wl.r, T(0.24, { id: 93 }));
  for (const dz of [-2.2, 2.2]) m.quad([Wl.x - Wl.r + 1, F + Rm.h + Wl.h - 0.25, Wl.z + dz - 0.25], [Wl.x + Wl.r - 1, F + Rm.h + Wl.h - 0.25, Wl.z + dz - 0.25], [Wl.x + Wl.r - 1, F + Rm.h + Wl.h - 0.25, Wl.z + dz + 0.25], [Wl.x - Wl.r + 1, F + Rm.h + Wl.h - 0.25, Wl.z + dz + 0.25], { tone: 0.95, code: C.LIT, id: 95 });   // щели меж досок люка
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, b = (k + 1) / 10 * Math.PI * 2, r0 = Wl.r - 0.2, r1 = Wl.r - 2.4; m.quad([Wl.x + Math.cos(a) * r0, F + Rm.h + Wl.h - 0.2, Wl.z + Math.sin(a) * r0], [Wl.x + Math.cos(b) * r0, F + Rm.h + Wl.h - 0.2, Wl.z + Math.sin(b) * r0], [Wl.x + Math.cos(b) * r1, F + Rm.h + Wl.h - 0.2, Wl.z + Math.sin(b) * r1], [Wl.x + Math.cos(a) * r1, F + Rm.h + Wl.h - 0.2, Wl.z + Math.sin(a) * r1], { tone: 0.95, code: C.LIT, id: 94 }); }

  // ── к собору: стрельчатый проём, ступени наверх; наверху — стеллаж погреба с бутылками ──
  wallX(G.x1, G.z0, E.z0, F, F + G.apex, T(0.5, { id: 100 })); wallX(G.x1, E.z1, G.z1, F, F + G.apex, T(0.5, { id: 100 }));
  { const zc = (E.z0 + E.z1) / 2, hw = (E.z1 - E.z0) / 2; for (let k = 0; k < 8; k++) { const a = k / 8, b = (k + 1) / 8, ya = F + 20 + 9 * Math.sin(a * Math.PI / 2), yb = F + 20 + 9 * Math.sin(b * Math.PI / 2);
    for (const s of [-1, 1]) m.quad([G.x1, ya, zc + s * hw * (1 - a)], [G.x1, yb, zc + s * hw * (1 - b)], [G.x1, F + G.apex, zc + s * hw * (1 - b)], [G.x1, F + G.apex, zc + s * hw * (1 - a)], T(0.5, { id: 101 })); } }
  const rE = (TOPE - F) / 9, runE = (E.x1 - G.x1) / 9;
  for (let k = 0; k < 9; k++) { const x0 = G.x1 + k * runE, y = F + (k + 1) * rE; m.box(x0, y - 2, E.z0 - 2, x0 + runE, y, E.z1 + 2, T(0.3 - 0.02 * (k % 2), { id: 102 })); wallX(x0, E.z0 - 2, E.z1 + 2, y - rE, y, T(0.22, { id: 103 })); }
  for (const z of [E.z0 - 2, E.z1 + 2]) for (let k = 0; k < 9; k++) { const x0 = G.x1 + k * runE, x1 = x0 + runE, ya = F + k * rE; m.quad([x0, ya, z], [x1, ya, z], [x1, TOPE + 30, z], [x0, TOPE + 30, z], T(0.36 + 0.04 * (k % 2), { id: m.id() })); }
  floorQ(E.x1, E.x2 + 2, E.z0 - 2, E.z1 + 2, TOPE, T(0.3, { id: 104 }));
  for (const z of [E.z0 - 2, E.z1 + 2]) m.quad([E.x1, TOPE, z], [E.x2 + 2, TOPE, z], [E.x2 + 2, TOPE + 30, z], [E.x1, TOPE + 30, z], T(0.36, { id: 105 }));
  floorQ(G.x1, E.x2 + 2, E.z0 - 2, E.z1 + 2, TOPE + 30, T(0.3, { id: 106 }));
  wallX(E.x2 + 6, E.z0 - 2, E.z1 + 2, TOPE, TOPE + 30, T(0.14, { id: 107 }));
  for (let y = TOPE + 2; y < TOPE + 26; y += 6) { m.box(E.x2 + 3, y, E.z0, E.x2 + 6, y + 0.6, E.z1, T(0.26, { id: 108 })); for (let z = E.z0 + 2; z < E.z1 - 1; z += 3) { m.push().move(E.x2 + 4.5, y + 0.6, z).rotZ(Math.PI / 2); m.lathe([[0.9, -2.2], [0.9, 1], [0.35, 1.8], [0.35, 2.6]], 5, T(0.12, { id: 109 })); m.pop(); } }   // бутылки лёжа
  return m;
}

// ── живое ──
// полка-дверь схрона и кирпич: r — сколько шов разошёлся (0…1)
export function buildCacheDoor(m, r) {
  const { FLOOR: F, GAL: G, SHELF: Sh, BRICK: B } = U2, ang = clamp((r - 0.5) / 0.5, 0, 1) * Math.PI / 2, out = clamp((r - 0.2) / 0.3, 0, 1) * 3;
  m.box(B.x - 2.5, F + B.y, G.z1 - out - 0.6, B.x + 2.5, F + B.y + 3.4, G.z1 - out + 1.4, T(LIME_T, { id: 120 }));
  m.push().move(Sh.x0, F, G.z1).rotY(-ang);                                                     // петли — у западного края, отходит внутрь
  const w = Sh.x1 - Sh.x0;
  m.box(0, 0, -1.6, w, Sh.h, 0, T(0.24, { id: 121 }));
  for (const y of [5, 10.5, 16]) {
    m.box(0, y, -4, w, y + 0.8, -1.6, T(0.32, { id: 122 }));
    for (let k = 0; k < 3; k++) { const x = 3.5 + k * 7 + hh(y, k) * 1.5; if (hh(k, y, 1) < 0.5) skull(m, x, y + 2.4, -2.6, 'x', -1, 1.5); else { m.push().move(x, y + 0.8, -2.8); m.lathe([[0.8, 0], [0.8, 2.6], [0, 2.8]], 5, T(0.84, { id: 123 })); m.pop(); } }   // черепа и свечные огарки
  }
  m.pop();
  return m;
}
// машинистка спиной: сидит на стуле у стола, лицом к стене; st — type | offer | done; t — с начала состояния; tk — такты кадра
export function buildTypist(m, st, t, tk) {
  const { FLOOR: F, TYPIST: P, DESK: D } = U2, CL = T(0.16), CL2 = T(0.2), SK = T(0.62);
  const offer = st === 'offer' ? clamp(t / 0.8, 0, 1) : 0;
  m.push().move(P.x, F, P.z);
  // стул
  m.box(-4, 6.5, -4, 4, 7.2, 3, T(0.24, { id: 130 })); m.box(-4, 7.2, -4.6, 4, 15, -3.8, T(0.24, { id: 130 }));
  for (const [x, z] of [[-3.6, -3.6], [3, -3.6], [-3.6, 2.4], [3, 2.4]]) m.box(x, 0, z, x + 0.7, 6.5, z + 0.7, T(0.2, { id: 131 }));
  // юбка до пола, кофта, плечи чуть вперёд, к машинке
  m.lathe([[6.2, 0.2], [5.4, 3], [4.6, 7.2], [3.6, 8.6]], 9, { ...CL, sz: 0.8, cap: 'u', inks: q => (q % 3 ? CL : CL2) });
  m.push().move(0, 8, 0.6).rotX(0.16);
  m.lathe([[4.2, 0], [4.4, 3], [3.8, 6.4], [2.4, 7.6], [1.2, 8]], 9, { ...T(0.28), sz: 0.8, cap: 'u' });
  // голова чуть наклонена к листу; волосы в пучок — затылком к входу
  m.push().move(0, 9.4, 0.4).rotX(0.22);
  m.lathe([[0, -0.4], [1.9, 0.3], [2.3, 2], [1.9, 3.6], [0, 4.2]], 8, { smooth: true, ...SK });
  m.lathe([[0, -0.2], [2.1, 0.8], [2.45, 2.2], [2.05, 3.8], [0, 4.5]].map(([r, y]) => [r * 1.02, y]), 8, { smooth: true, ...T(0.12) });   // волосы: затылок
  m.push().move(0, 2.6, -2.3); m.lathe([[0, -1.2], [1.3, -0.6], [1.4, 0.4], [0, 1.2]], 7, { smooth: true, ...T(0.1) }); m.pop();   // пучок
  m.pop();
  // руки: печатает — кисти над клавишами, по очереди; протягивает — левая назад, через плечо, с бледным листом
  const sh = 6.6, key = Math.floor(tk / 7), hit = s => (st !== 'offer' && ((key + (s > 0 ? 1 : 0)) % 2 === 0) ? -0.6 : 0);
  m.tube([[3.8, sh, 0.4], [4.4, sh - 3.2, 3.6], [2.2, sh - 0.9 + hit(1), 7.2]], u => 1 - 0.25 * u, 5, CL2);
  if (!offer) m.tube([[-3.8, sh, 0.4], [-4.4, sh - 3.2, 3.6], [-2.2, sh - 0.9 + hit(-1), 7.2]], u => 1 - 0.25 * u, 5, CL2);
  else {
    const hx = -4.6 - 1.4 * offer, hy = sh - 3 + 7 * offer, hz = 3 - 9 * offer;
    m.tube([[-3.8, sh, 0.4], [-5.2, sh - 1 + 3 * offer, -1 * offer], [hx, hy, hz]], u => 1 - 0.25 * u, 5, CL2);
    m.push().move(hx, hy, hz).rotX(-0.3);
    m.quad([-2.6, 0, -0.2], [2.6, 0, -0.2], [2.6, 7, 0.4], [-2.6, 7, 0.4], T(0.93, { id: 132 }));                       // бледная копия
    for (let q = 0; q < 6; q++) m.quad([-2, 5.8 - q, 0.32], [1.6 - (q === 5 ? 1.2 : 0), 5.8 - q, 0.32], [1.6 - (q === 5 ? 1.2 : 0), 6 - q, 0.34], [-2, 6 - q, 0.34], T(0.78, { id: 133 }));   // строки едва видны
    m.pop();
  }
  m.pop();
  m.pop();
  // машинка на столе: корпус, ряды клавиш, валик с листом; каретка ходит
  const c = carriageAt(tk / 60), cx = P.x + 4 - 8 * c;
  m.box(P.x - 5, F + D.h, D.z0 + 1, P.x + 5, F + D.h + 2.6, D.z0 + 7, T(0.14, { id: 134 }));
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) m.box(P.x - 4.2 + k * 1.1, F + D.h + 2.6 + r * 0.25, D.z0 + 1.6 + r * 1.3, P.x - 3.5 + k * 1.1, F + D.h + 3, D.z0 + 2.4 + r * 1.3, T(0.7, { id: 135 }));
  m.push().move(cx, F + D.h + 4.2, D.z0 + 6.5).rotZ(Math.PI / 2); m.lathe([[0.9, -6], [0.9, 6]], 8, { tone: 0.2, code: 0, id: 136, cap: 'ud' }); m.pop();
  m.quad([cx - 4, F + D.h + 4.6, D.z0 + 6.8], [cx + 4, F + D.h + 4.6, D.z0 + 6.8], [cx + 4, F + D.h + 11, D.z0 + 7.6], [cx - 4, F + D.h + 11, D.z0 + 7.6], T(0.9, { id: 137 }));
  return m;
}
// бледная копия на краю стола — та, что положила машинистка (одна за спуск)
export function buildCopy(m) {
  const { FLOOR: F, DESK: D } = U2, x = D.x0 + 3, z = D.z0 + 1.5, y = F + D.h + 0.05;
  m.quad([x, y, z], [x + 5.4, y, z], [x + 5.4, y, z + 7], [x, y, z + 7], T(0.93, { id: 138 }));
  for (let q = 0; q < 6; q++) m.quad([x + 0.6, y + 0.02, z + 1 + q], [x + 4.6 - (q === 5 ? 1.4 : 0), y + 0.02, z + 1 + q], [x + 4.6 - (q === 5 ? 1.4 : 0), y + 0.02, z + 1.2 + q], [x + 0.6, y + 0.02, z + 1.2 + q], T(0.8, { id: 139 }));
  return m;
}
// тень пиона на извёстке: крупная, дышащая; k — раскрытие 0…1, breath — дыхание
export function buildBloom(m, z, y, k, breath = 0) {   // ярусы — с номерами: контур проводит их края
  const s = (0.35 + 0.65 * k) * (1 + 0.05 * breath), o = id => ({ tone: 0.02, code: C.NIGHT, id });
  const at = (u, v, d = 0) => [U2.CUT.x - 0.5 - d, y + v * s, z + u * s];
  const petal = (a, len, wid, oo, d, cx = 0, cy = 0) => {
    const pts = [];
    for (let q = 0; q <= 10; q++) { const t = q / 10 * Math.PI, rr = Math.sin(t) * wid * (1 + 0.18 * Math.sin(t * 4 + a * 3)), along = (1 - Math.cos(t)) / 2 * len; pts.push([cx + Math.cos(a) * along - Math.sin(a) * rr, cy + Math.sin(a) * along + Math.cos(a) * rr]); }
    m.poly(pts.map(([u, v]) => at(u, v, d)), oo);
  };
  for (let q = 0; q < 11; q++) petal(q / 11 * Math.PI * 2 + 0.2, 8.2, 3.6, o(140), 0);                                 // наружный ярус — широкие, с волной
  for (let q = 0; q < 9; q++) petal(q / 9 * Math.PI * 2 + 0.55, 6, 3, o(141), 0.04);
  for (let q = 0; q < 7; q++) petal(q / 7 * Math.PI * 2 + 1.0, 4, 2.4, o(142), 0.08);
  for (let q = 0; q < 5; q++) petal(q / 5 * Math.PI * 2 + 1.4, 2.2, 1.7, o(143), 0.12);                                // сердце пиона — тесно
  m.poly([at(-0.35, -2), at(0.35, -2), at(1.4, -16), at(0.7, -16)], o(144));                                          // стебель
  petal(-Math.PI / 2 - 1.1, 7, 2.6, o(145), 0, 0.5, -8); petal(-Math.PI / 2 + 0.9, 6, 2.3, o(145), 0, 1, -11);           // листья — от стебля
  return m;
}
// огоньки диггеров: точки света в темноте (своя светлая краска)
export function buildDiggers(m, lights) {
  for (const L of lights) if (L.on) { m.push().move(L.X, L.Y, L.Z); m.lathe([[0, -1.6], [1.6, 0], [0, 1.6]], 6, { tone: 0.95, code: C.LIT, id: 141 }); m.pop(); }
  return m;
}

// ── место для движка изнанки (main.js): вход наверху по стороне (запад — колоннада, восток — собор; собор движок находит по
// миру), старт по стороне, пол, где стоит, мороз (нет), вещи, формы, носитель, шёпоты ──
export const PLACE_U2 = { key: 'u2', entrance: 'colonnade', entrances: { west: 'colonnade', east: null }, start: U2.START_W, starts: { west: U2.START_W, east: U2.START_E, ...lineStarts('u2') },
  floor: (X, Z) => u2Floor(X, Z), area: u2Area, cold: () => 0, targets: () => [...u2Targets(), ...lineTargets('u2')], build: buildU2, medium: u2Medium, whispers: a => U2_WHISPERS[a] || null };
