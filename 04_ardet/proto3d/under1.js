// ═══════════════════════════════════════
// ИЗНАНКА В ОБЪЁМЕ — этап 6.3–6.4: U1 «крипта» (слово автора 18.12: «адаптируй всё и делай след шаг»; план —
// weave/UNDERGROUND_3D_2026-12-17.md §8, этап 6; канон — weave/UNDERGROUND.md «U1 «крипта»», слова — src/content/underside.js,
// src/world/useActions.js, src/world/underside.js — дословно).
// Ход о двух концах: ставкирка (свет и сад, север: дверца за алтарём) → сухая цистерна нилометра (осевое время, юг). Ход идёт
// назад по времени: кладка стареет к востоку — смолёные брёвна стоймя, известняк крипты, песчаник без раствора; шов свой
// у каждого ряда. Цистерна — единственное место изнанки, откуда видно небо: днём костяной свет, ночью звёзды.
// За цистерной — пещера ладоней (план §9, вариант А): ниша в южной стене открывается, когда наверху, на юге колец, набежал
// разлив выше девятой зарубки (канон пула: «ниша с до-осевым слоем»); на шкале влажный след поднимается до уровня — без слов.
// Копия залита ровным светом, у входа печать «СВЕРЕНО С ОРИГИНАЛОМ · ОРИГИНАЛ НЕ ПРЕДЪЯВЛЕН» (NEUROSTYLE §Печати); проход
// в подлинник задёрнут пологом — его поднимают (ἀποκάλυψις — «снятие покрова»; слова в игре нет). В подлиннике темно:
// ладони — облака киновари вокруг пустого силуэта; есть пустое место — ладонь странника, одна и навсегда; стоишь лицом
// к стене — встаёт твоя тень от своего же уголька.
// Под дном цистерны — река: только блик в трещинах ила и шум. Адаптации записки weave/DEATH_SIGNS_2026-12-18.md §3.2:
// полынь у шкалы и одна яркая звезда в круге неба; полог подлинника; тёмный циферблат в иле у трещины. Новых слов нет.
// Оси — X на восток (вдоль хода), Y вверх, Z на юг; начало — у нижней ступени дверцы. Чистые части — без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { UNDER_TEXT } from '../src/content/underside.js';
import { MURMURS } from '../src/world/underside.js';
import { useTexts } from '../src/world/useActions.js';
import { MOSS_PACE } from './under6.js';
import { buildHatches, floorRound, hatchBlocks, hatchHoles, lineStarts, lineTargets } from './way_under.js';   // люки на линию

const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

// ── план (единицы сцены: странник — 24 ростом, глаз — на 21) ──
export const U1 = {
  FLOOR: 6, TOPW: 66,
  STAIRS: { x0: -72, half: 14, n: 9, top: -80 },                    // девять смолёных ступеней; площадка у дверцы — x −80…−72
  PASS: { x1: 768, half: 18, h: 40 },
  B1: 216, B2: 556, JIT: 13, ROW: 8,                                 // ставы → известняк → песчаник; шов у каждого ряда свой
  BRANCH: { x0: 256, x1: 300, z1: 46 },                              // на юг — подход к крипте: три ступени вниз и завал
  SEAM: { x: 556 },
  CIST: [[784, -44], [856, -44], [874, -26], [874, 16], [856, 34], [784, 34], [768, 16], [768, -26]],
  BLOCKS: 54, MOUTH: 170,
  SCALE: { x: 798, z: -44 },
  FLOODS: [13, 15, 17, 20, 23, 27, 32],                              // следы паводков — гуще книзу; выше ни одного
  NOTCH: [2, 2, 3, 3, 4, 5, 6, 7], NOTCH_K: 1.5,                     // насечки шкалы снизу вверх
  STAIR: { n: 18, rise: 6, tread: 7, w: 8, land: 23 },              // полка витком по стене: от середины северной — по часовой
  WORMWOOD: { x: 799, z: -39 }, WATCH: { x: 828, z: 4 },
  NICHE: { x0: 795, x1: 819, z1: 72, h: 22 },
  COPY: { x0: 750, x1: 870, z0: 72, z1: 150, h: 36, walk: { x0: 798, x1: 816 } },
  CURTAIN: { x0: 798, x1: 816, z: 150, h: 22 },
  ORIG: { x0: 762, x1: 852, z0: 152, z1: 222, h: 28 },
  PALM: { x: 852, y: 18, z: 187 },                                   // пустое место на восточной стене подлинника
  LECTERN: { x: 820, z: 90 },                                        // у настила при входе в копию — пюпитр с заверенным листом
  NILE: { OPEN: 10, MAX: 12, PER: 60 },                              // разлив (канон nileLevel): 1 + минуты наверху на юге; ниша — с 10
  START_W: { x: -76, z: 0, yaw: -90, pitch: -16 },
  START_E: { x: 850, z: 29, yaw: 140, pitch: -28 },
};
// печать копии — канон дословно (src/assets/NEUROSTYLE_ROTAPRINT.md, «Печати канцелярии»: заверенные копии)
export const STAMP_COPY = 'СВЕРЕНО С ОРИГИНАЛОМ · ОРИГИНАЛ НЕ ПРЕДЪЯВЛЕН';
// состояние на спуск: niche — ниша открыта (разлив выше девятой зарубки), level — уровень разлива (влажный след на шкале),
// curtain — полог поднят (0…1)
export const U1_STATE = { niche: false, level: 1, curtain: 0, area: '' };   // area — где странник (печать копии и ладонь видны только на месте)
export const nileLevel = south => Math.min(U1.NILE.MAX, 1 + Math.floor(Math.max(0, south) / U1.NILE.PER));

// ── цистерна: восьмигранник; полка лестницы — путь по стене ──
const CEN = (() => { let x = 0, z = 0; for (const [a, b] of U1.CIST) { x += a; z += b; } return [x / U1.CIST.length, z / U1.CIST.length]; })();
const EDGES = U1.CIST.map((a, i) => { const b = U1.CIST[(i + 1) % U1.CIST.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  let nx = -uz, nz = ux; if ((CEN[0] - a[0]) * nx + (CEN[1] - a[1]) * nz < 0) { nx = -nx; nz = -nz; } return { a, b, ux, uz, nx, nz, len }; });
// расстояние до стены цистерны внутрь (меньшее по граням); снаружи — отрицательное
export const cistIn = (X, Z) => Math.min(...EDGES.map(e => (X - e.a[0]) * e.nx + (Z - e.a[1]) * e.nz));
// путь полки: середина северной стены (X 820) → северо-восток → восток → юго-восток → площадка по южной (до X 833)
const PATH = (() => { const out = [], pts = [[820, -44], [856, -44], [874, -26], [874, 16], [856, 34], [833, 34]]; let s = 0;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    let nx = -uz, nz = ux; if ((CEN[0] - a[0]) * nx + (CEN[1] - a[1]) * nz < 0) { nx = -nx; nz = -nz; } out.push({ a, ux, uz, nx, nz, len, s0: s }); s += len; }
  return out; })();
export const PATH_LEN = PATH[PATH.length - 1].s0 + PATH[PATH.length - 1].len;
const SLIT_S = PATH_LEN - 4;                                        // прорезь к устью — в конце площадки: туда и выходят наверх
const STAIR_LEN = U1.STAIR.n * U1.STAIR.tread;                       // 126: дальше — площадка
export const stairY = s => U1.FLOOR + U1.STAIR.n * U1.STAIR.rise * clamp(s / STAIR_LEN, 0, 1);   // пол — ровный подъём (ступени — рисунком)
// где на полке: s — вдоль пути, d — от стены внутрь; null — не у пути. s берётся по углу вокруг середины цистерны: на углах
// восьмигранника он идёт без скачка (по ближайшей грани s прыгал, и полку было не пройти выше первого угла — ревью 18.12);
// end — за концом площадки (там пустота: с площадки в цистерну не шагнуть)
const ANG = (() => { const v = [PATH[0].a, ...PATH.map(p => [p.a[0] + p.ux * p.len, p.a[1] + p.uz * p.len])], out = []; let s = 0;
  for (let i = 0; i < v.length; i++) { if (i) s += Math.hypot(v[i][0] - v[i - 1][0], v[i][1] - v[i - 1][1]); out.push({ a: Math.atan2(v[i][1] - CEN[1], v[i][0] - CEN[0]), s }); }
  return out; })();
export function stairAt(X, Z) {
  const d = cistIn(X, Z); if (d < 0 || d > 12) return null;
  const a = Math.atan2(Z - CEN[1], X - CEN[0]), A0 = ANG[0].a, A1 = ANG[ANG.length - 1].a;
  if (a < A0) return null;
  if (a > A1) return a < A1 + 0.12 ? { s: PATH_LEN, d, end: true } : null;
  for (let i = 0; i < ANG.length - 1; i++) if (a <= ANG[i + 1].a) return { s: ANG[i].s + (ANG[i + 1].s - ANG[i].s) * (a - ANG[i].a) / (ANG[i + 1].a - ANG[i].a), d };
  return null;
}
// точка у стены на пути: s — вдоль, off — от стены внутрь, y — высота
function pathPt(s, off, y) {
  let p = PATH[0]; for (const q of PATH) if (s >= q.s0) p = q;
  const t = clamp(s - p.s0, 0, p.len); return [p.a[0] + p.ux * t + p.nx * off, y, p.a[1] + p.uz * t + p.nz * off];
}

// ── пол под ногами: высота или null — там кладка, завал, шахта цистерны мимо полки, полог ──
export function u1Floor(X, Z) {
  const { FLOOR: F, TOPW, STAIRS: St, PASS: P, BRANCH: Br, NICHE: N, COPY: Cp, CURTAIN: Cu, ORIG: O } = U1;
  if (X > St.top + 2 && X < 0 && Math.abs(Z) < St.half - 2) return X <= St.x0 ? TOPW : F + (TOPW - F) * (-X / -St.x0);   // ступени — ровным подъёмом
  if (X >= 0 && X < P.x1 + 2 && Math.abs(Z) < P.half - 2) return hatchBlocks('u1', X, Z) ? null : F;                    // у стены — люк на линию
  if (X > Br.x0 + 2 && X < Br.x1 - 2 && Z >= P.half - 2 && Z < Br.z1 - 10) return F - 9 * clamp((Z - P.half) / 18, 0, 1);   // три ступени вниз, дальше — завал
  const d = cistIn(X, Z);
  if (d > 2) {
    const st = stairAt(X, Z);
    if (st && st.end) return st.d < U1.STAIR.w + 2.5 ? null : F;                       // конец площадки: стена, с неё в цистерну не шагнуть
    if (st && st.d < U1.STAIR.w) return stairY(st.s);
    if (st && st.d < U1.STAIR.w + 2.5 && stairY(st.s) > F + 8) return null;            // мимо полки — в цистерну не шагнуть
    if (Math.hypot(X - U1.WORMWOOD.x, Z - U1.WORMWOOD.z) < 3) return null;             // куст полыни
    return F;
  }
  if (!U1_STATE.niche) return null;
  if (X > N.x0 + 2 && X < N.x1 - 2 && Z > 30 && Z <= Cp.z0 + 2) return F;
  if (X > Cp.walk.x0 + 2 && X < Cp.walk.x1 - 2 && Z > Cp.z0 && Z < Cu.z - 1) return F;               // копия: по настилу, за перила — нельзя
  if (X > Cu.x0 + 2 && X < Cu.x1 - 2 && Z >= Cu.z - 1 && Z <= O.z0 + 3) return U1_STATE.curtain > 0.85 ? F : null;
  if (X > O.x0 + 2 && X < O.x1 - 2 && Z > O.z0 + 2 && Z < O.z1 - 2) return F;
  return null;
}
// где стоит
export function u1Area(X, Z) {
  if (X < 0) return 'stairs';
  if (cistIn(X, Z) > -1) return 'cistern';
  if (Z > U1.PASS.half + 1 && X > U1.BRANCH.x0 - 2 && X < U1.BRANCH.x1 + 2 && Z < U1.BRANCH.z1) return X < U1.B1 + U1.JIT ? 'staves' : X < U1.B2 ? 'lime' : 'sand';
  if (Z > U1.CIST[4][1] - 1) return Z < U1.COPY.z0 ? 'niche' : Z < U1.CURTAIN.z - 1 ? 'copy' : 'orig';
  return X < U1.B1 ? 'staves' : X < U1.B2 ? 'lime' : 'sand';
}
// носитель: «чем глубже, тем старше носитель» — ход идёт назад по времени: ставы — печатный растр, известняк — офорт,
// песчаник, цистерна и ниша — уголь; подлинник — распыл (план §3.3: «в пещере распыл — трафарет»); копия — газетная точка (она и есть оттиск)
export const u1Medium = a => (a === 'stairs' || a === 'staves' ? 'press' : a === 'lime' ? 'etching' : a === 'copy' ? 'halftone' : a === 'orig' ? 'spray' : 'charcoal');
// шёпоты (канон): в ходе — свои строки, в цистерне — «...выше вода не поднималась...»; в копии вместо шёпота — экскурсия;
// в подлиннике тихо
export const U1_WHISPERS = { stairs: MURMURS.u1, staves: MURMURS.u1, lime: MURMURS.u1, sand: MURMURS.u1, cistern: MURMURS.u1c, niche: MURMURS.u1c, copy: null, orig: null };
// эхо: ход — 1,8, цистерна — 2,2 (канон); копия глухая (музей), подлинник низкий
export const u1Echo = a => (a === 'cistern' || a === 'niche' ? 2.2 : a === 'copy' ? 0.6 : a === 'orig' ? 1.0 : 1.8);
// бездна — с песчаника: ход по стуку сердца; в копии — нет (её ходят под экскурсию)
export const u1Heart = a => a === 'sand' || a === 'cistern' || a === 'niche' || a === 'orig';

// ── небо (только в цистерне; канон main.js underLights): днём устье — кость, свет сверху у верха лестницы; ночью звёзды ──
// day — доля дня (min(1, 0,3 + высота солнца)), moon — свет луны (0…1)
export const skyDay = sk => (sk && sk.sun ? Math.min(1, 0.3 + sk.sun.elev) : 0);
export const skyLightK = (day, moon) => (day > 0 ? 1.3 * day : 0.8 * moon);
export const cistSeeR = (er, day, moon) => (day > 0 ? Math.max(er, 60 + 120 * day) : Math.max(er, 40 + 50 * moon));
// разлив: высота влажного следа на шкале
export function levelY(level) {
  const F = U1.FLOOR; if (level <= 0) return F;
  let y = 0; const tops = U1.NOTCH.map(g => (y += g * U1.NOTCH_K));
  if (level <= 8) return F + tops[level - 1];
  return F + tops[7] + 2.5 + (level - 9) * 4;                         // девятая — мел «выше вода не поднималась», дальше — выше мела
}

// ── слова — канон дословно ──
export const U1_TEXT = { west: useTexts.stave_altar, east: useTexts.nilometer_down, upWest: UNDER_TEXT.u_up_stave, seam: UNDER_TEXT.u_u1_seam, scale: UNDER_TEXT.u_nilo_scale, upEast: UNDER_TEXT.u_up_nilometer };
// вещи (оси сцены): у дверцы и у верха лестницы — сперва подуть на уголёк (вдох на пороге), потом наверх; сквозь кладку
// вещи не видны — каждая показывается на своём месте
const PASSAGE = new Set(['staves', 'lime', 'sand']);
export function u1Targets() {
  const F = U1.FLOOR, top = pathPt(SLIT_S, 0.5, 0);
  return [
    { id: 'u_up_stave', X: U1.STAIRS.top + 2, Y: U1.TOPW + 12, Z: 0, r: 14, ...U1_TEXT.upWest, use: 'up', side: 'west', greet: true, murmur: 'u1', shown: () => U1_STATE.area === 'stairs' || U1_STATE.area === '' },
    { id: 'u_u1_seam', X: U1.SEAM.x, Y: F + 20, Z: -U1.PASS.half + 1, r: 26, ...U1_TEXT.seam, murmur: 'u1', shown: () => PASSAGE.has(U1_STATE.area) },
    { id: 'u_nilo_scale', X: U1.SCALE.x, Y: F + 26, Z: U1.SCALE.z + 1, r: 22, ...U1_TEXT.scale, murmur: 'u1c', shown: () => U1_STATE.area === 'cistern' },
    { id: 'u_up_nilometer', X: top[0], Y: stairY(PATH_LEN) + 24, Z: top[2], r: 16, ...U1_TEXT.upEast, use: 'up', side: 'east', greet: true, reach: 34, murmur: 'u1c', shown: () => U1_STATE.area === 'cistern' || U1_STATE.area === '' },
    // пещера ладоней (6.4): печать копии — бумага без слов, одна печать; полог — поднять; пустое место — ладонь (раз и навсегда)
    { id: 'u1_copy', X: U1.LECTERN.x, Y: F + 10, Z: U1.LECTERN.z, r: 10, name: '', look: '', stamp: STAMP_COPY, noLay: true, shown: () => U1_STATE.niche && U1_STATE.area === 'copy' },
    { id: 'u1_curtain', X: 807, Y: F + 11, Z: U1.CURTAIN.z, r: 12, name: '', look: '', use: 'curtain', noLay: true, shown: () => U1_STATE.niche && U1_STATE.curtain < 0.5 && U1_STATE.area === 'copy' },
    { id: 'u1_palm', X: U1.PALM.x - 1, Y: F + U1.PALM.y, Z: U1.PALM.z, r: 9, name: '', look: '', use: 'palm', noLay: true, shown: () => U1_STATE.niche && U1_STATE.area === 'orig' },
    // люки на линию (way_under.js): у западных ступеней и у цистерны — без слов
    ...lineTargets('u1', st => PASSAGE.has(U1_STATE.area) || (st === 'ar_41' && U1_STATE.area === 'stairs')),
  ];
}

// ═══ ФОРМЫ ═══
// ладонь: силуэт (ладонь и пять пальцев) в своих мерах — u вправо, v вверх, рост ~8; inHand — точка внутри
const FINGERS = [[-2.0, 3.4, 0.55, 3.0, -0.35], [-0.75, 3.9, 0.55, 3.6, -0.1], [0.55, 3.9, 0.55, 3.8, 0.05], [1.8, 3.5, 0.5, 3.2, 0.2], [2.7, 0.9, 0.55, 2.6, 0.95]];
export function inHand(u, v) {
  if (Math.abs(u) < 2.4 && v > -3.2 && v < 3.4 && (u * u) / 6.5 + ((v - 0.2) * (v - 0.2)) / 12 < 1.05) return true;   // ладонь и запястье
  if (Math.abs(u) < 1.6 && v > -4.6 && v <= -2.4) return true;
  for (const [x, y, r, l, a] of FINGERS) { const ca = Math.cos(a), sa = Math.sin(a), du = u - x, dv = v - y, t = du * sa + dv * ca, w = du * ca - dv * sa; if (t > -0.3 && t < l && Math.abs(w) < r) return true; }
  return false;
}
// отрицательный контур: облако точек вокруг пустого силуэта; at(u, v) — точка на стене; smear — смазано (0…1)
export function stencil(m, at, seed, o, n = 150, grow = 1, smear = 0) {
  let k = 0;
  for (let i = 0; i < n * 6 && k < n; i++) {
    const a = hh(seed, i, 1) * Math.PI * 2, r = (2.2 + 5.2 * Math.sqrt(hh(seed, i, 2))) * grow;
    let u = Math.cos(a) * r * 0.8, v = Math.sin(a) * r + 0.2;
    if (inHand(u / Math.max(grow, 0.05), v / Math.max(grow, 0.05))) continue;
    if (smear > 0) { v -= smear * 3 * hh(seed, i, 3); u += smear * (hh(seed, i, 4) - 0.5) * 2; }   // отнял раньше — потекло
    const s = 0.16 + 0.14 * hh(seed, i, 5), p = (du, dv) => at(u + du, v + dv);
    m.quad(p(-s, -s), p(s, -s), p(s, s), p(-s, s), o); k++;
  }
  return k;
}
// силуэт ладони заливкой (копия: растр киновари) — полосками по v
export function handFill(m, at, o) {
  for (let v = -4.6; v < 7.6; v += 0.5) {
    let u0 = null;
    for (let u = -4.2; u <= 4.3; u += 0.25) { const inside = inHand(u, v + 0.25); if (inside && u0 === null) u0 = u; if ((!inside || u > 4.2) && u0 !== null) { m.quad(at(u0, v), at(u, v), at(u, v + 0.5), at(u0, v + 0.5), o); u0 = null; } }
  }
}

// ── статичное: ступени, ход, подход к крипте, цистерна, ниша и пещера (если открыта), река ──
export function buildU1(m) {
  const { FLOOR: F, TOPW, STAIRS: St, PASS: P, BRANCH: Br, ROW } = U1, H = P.h;
  const G = (t, id) => T(t, { id: id ?? m.id() });
  const wallX = (x, z0, z1, y0, y1, o) => m.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o);
  const wallZ = (z, x0, x1, y0, y1, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
  const seamOf = (r, side, k) => (k === 1 ? U1.B1 : U1.B2) + (hh(r, side * 7 + k, 11) * 2 - 1) * U1.JIT;
  // кладка одного ряда стены хода: ставы (брёвна стоймя), известняк (блоки в растворе, потёки), песчаник (без раствора)
  const course = (z, side, r, x0, x1, y0, y1, cut) => {
    const s1 = seamOf(r, side, 1), s2 = seamOf(r, side, 2), f = (a, b, o, inset = 0) => { const lo = Math.max(a, x0), hi = Math.min(b, x1); if (hi - lo < 0.3) return;
      for (const [c0, c1] of cut(lo, hi, y0, y1)) wallZ(z - side * inset, c0, c1, y0 + (inset ? 0.35 : 0), y1 - (inset ? 0.35 : 0), o); };
    for (let x = Math.floor(x0 / 8) * 8; x < Math.min(s1, x1); x += 8) f(x, Math.min(x + 8, s1), G(0.22 + 0.12 * hh(Math.floor(x / 8), side), 1));             // ставы: бревно — одно на все ряды
    f(s1, s2, G(0.32, 2));                                                                                                                            // раствор
    for (let x = s1, k = 0; x < s2; k++) { const w = 11 + 9 * hh(r, k, side + 3); f(x + 0.3, Math.min(x + w, s2) - 0.3, G(0.58 + 0.12 * hh(r, k, side + 5)), 0.06); x += w; }
    f(s2, P.x1, G(0.28, 3));
    for (let x = s2 - ((r & 1) ? 14 : 0), k = 0; x < P.x1; x += 28, k++) f(Math.max(x, s2) + 0.12, Math.min(x + 28, P.x1) - 0.12, G(0.5 + 0.1 * hh(r, k, side + 9)), 0.06);
  };
  const none = (a, b) => [[a, b]];
  // ── ступени к дверце: смолёные, площадка, стены-ставы, свод поднимается со ступенями; дверца низкая, под ней — щель света ──
  for (let k = 0; k < St.n; k++) { const xa = -8 * (k + 1), xb = -8 * k, y = F + (TOPW - F) * (k + 1) / St.n; m.box(xa, F - 0.5, -St.half, xb, y, St.half, { ...G(0.2 + 0.06 * hh(k, 2)), skip: 'd' }); }
  m.box(St.top, F - 0.5, -St.half, St.x0, TOPW, St.half, { ...G(0.22, 4), skip: 'd' });
  const ceilAt = x => F + H + (TOPW + 30 - F - H) * clamp(-x / -St.top, 0, 1);
  for (let x = St.top; x < 0; x += 8) { const xb = Math.min(0, x + 8); for (const sz of [-1, 1]) { m.quad([x, F - 1, sz * St.half], [xb, F - 1, sz * St.half], [xb, ceilAt(xb), sz * St.half], [x, ceilAt(x), sz * St.half], G(0.22 + 0.12 * hh(Math.floor(x / 8), sz + 3))); }
    m.quad([x, ceilAt(x), -St.half], [xb, ceilAt(xb), -St.half], [xb, ceilAt(xb), St.half], [x, ceilAt(x), St.half], G(0.2, 5)); }
  wallX(St.top, -St.half, St.half, TOPW, ceilAt(St.top), G(0.24, 6));
  m.box(St.top + 0.1, TOPW, -6.5, St.top + 0.9, TOPW + 19, -5.5, G(0.08, 7)); m.box(St.top + 0.1, TOPW, 5.5, St.top + 0.9, TOPW + 19, 6.5, G(0.08, 7)); m.box(St.top + 0.1, TOPW + 18, -6.5, St.top + 0.9, TOPW + 19.2, 6.5, G(0.08, 7));   // смолёная рама
  wallX(St.top + 0.5, -5.5, 5.5, TOPW + 0.5, TOPW + 18, G(0.06, 8));                                                                            // дверца, чёрная от смолы
  wallX(St.top + 0.6, -5.4, 5.4, TOPW + 0.05, TOPW + 0.45, { tone: 0.9, code: C.LIT, id: 9 });                                                   // щель под дверцей
  // ── ход: пол по векам, свод, торцы; стены рядами; на юге — подход к крипте; на северной стене у шва — трещина ──
  const HO = hatchHoles('u1'), slab = (x0, x1, o) => floorRound(x0, x1, -P.half, P.half, HO, (a, b, c, d) => m.quad([a, F, c], [b, F, c], [b, F, d], [a, F, d], o));   // пол с вырезами под люки
  slab(0, U1.B1, G(0.32, 10));
  for (let x = U1.B1; x < U1.B2; x += 14) m.quad([x + 0.2, F, -P.half], [Math.min(x + 14, U1.B2) - 0.2, F, -P.half], [Math.min(x + 14, U1.B2) - 0.2, F, P.half], [x + 0.2, F, P.half], G(0.38 + 0.06 * hh(x, 3)));
  m.quad([U1.B1, F - 0.05, -P.half], [U1.B2, F - 0.05, -P.half], [U1.B2, F - 0.05, P.half], [U1.B1, F - 0.05, P.half], G(0.18, 11));
  for (let x = 0; x < P.x1; x += 24) { const xb = Math.min(x + 24, P.x1), t = x < U1.B1 ? 0.2 : x < U1.B2 ? 0.52 : 0.44; m.quad([x, F + H, -P.half], [xb, F + H, -P.half], [xb, F + H, P.half], [x, F + H, P.half], G(t + 0.05 * hh(x, 4)));
    if (x < U1.B1) m.box(x, F + H - 2.2, -P.half + 0.06, x + 2.6, F + H, P.half - 0.06, G(0.16, 13)); else if (x >= U1.B2) m.box(x - 0.15, F + H - 0.1, -P.half, x + 0.15, F + H, P.half, G(0.2, 14)); }
  const BRH = 32, cutS = (a, b, y0) => (y0 < F + BRH && a < Br.x1 && b > Br.x0 ? [[a, Br.x0], [Br.x1, b]].filter(([p, q]) => q - p > 0.2) : [[a, b]]);   // проём — по верх ряда
  for (let r = 0; r < H / ROW; r++) { const y0 = F + r * ROW, y1 = y0 + ROW; course(-P.half, -1, r, 0, P.x1, y0, y1, none); course(P.half, 1, r, 0, P.x1, y0, y1, cutS); }
  for (const sz of [-1, 1]) wallX(0, sz * St.half, sz * P.half, F - 1, F + H, G(0.24, 15));
  // потёки на известняке: тонкие тёмные полосы под блоками
  for (let k = 0; k < 22; k++) { const x = U1.B1 + 20 + hh(k, 21) * (U1.B2 - U1.B1 - 40), side = k & 1 ? 1 : -1, y = F + 10 + hh(k, 22) * 26, l = 3 + hh(k, 23) * 7; wallZ(side * (P.half - 0.1), x, x + 0.45, y - l, y, G(0.42, 16)); }
  { let px = U1.SEAM.x + 3, py = F; for (let k = 1; k <= 10; k++) { const ny = F + k * 4, nx = U1.SEAM.x + (hh(k, 31) - 0.5) * 14; m.quad([px - 0.3, py, -P.half + 0.12], [px + 0.3, py, -P.half + 0.12], [nx + 0.3, ny, -P.half + 0.12], [nx - 0.3, ny, -P.half + 0.12], T(0.02, { code: C.NIGHT, id: 17 })); px = nx; py = ny; } }
  // подход к крипте: три ступени вниз, стены известняка, завал (крипты в объёме нет)
  for (let k = 0; k < 3; k++) m.box(Br.x0, F - 3 * (k + 1) - 0.5, P.half + 6 * k, Br.x1, F - 3 * (k + 1), P.half + 6 * (k + 1), G(0.42 + 0.05 * k));
  m.box(Br.x0, F - 9.5, P.half + 18, Br.x1, F - 9, Br.z1, G(0.36, 18));
  for (const x of [Br.x0, Br.x1]) wallX(x, P.half, Br.z1, F - 10, F + BRH, G(0.56 + 0.06 * hh(x, 5)));
  m.quad([Br.x0, F + BRH, P.half], [Br.x1, F + BRH, P.half], [Br.x1, F + BRH, Br.z1], [Br.x0, F + BRH, Br.z1], G(0.5, 19));
  wallZ(Br.z1, Br.x0, Br.x1, F - 10, F + BRH, G(0.3, 20)); wallZ(P.half, Br.x0, Br.x1, F - 3.5, F, G(0.4, 20));   // подступёнок к первой ступени
  for (let k = 0; k < 26; k++) { const x = Br.x0 + 2 + hh(k, 41) * (Br.x1 - Br.x0 - 8), z = P.half + 26 + hh(k, 42) * 16, y = F - 9 + hh(k, 43) * (22 - (z - P.half - 26)), w = 3 + hh(k, 44) * 5;   // завал
    m.push().move(x + w / 2, y + w / 3, z).rotY(hh(k, 45) * 3).rotZ((hh(k, 46) - 0.5) * 0.6); m.box(-w / 2, -w / 3, -w / 2.4, w / 2, w / 3, w / 2.4, G(0.5 + 0.12 * hh(k, 47))); m.pop(); }
  // ── цистерна: восьмигранник; внизу двенадцать рядов глыб, выше песчаник до устья; следы паводков; дно — ил плитками ──
  const N = U1_STATE.niche;
  for (const e of EDGES) {
    const isW = e.a[0] === 768 && e.b[0] === 768, isS = e.a[1] === 34 && e.b[1] === 34;
    const holes = []; if (isW) holes.push([Math.min(...[-P.half, P.half].map(z => (z - e.a[1]) / e.uz)), Math.max(...[-P.half, P.half].map(z => (z - e.a[1]) / e.uz)), F + H]);
    if (isS && N) { const t0 = (U1.NICHE.x0 - e.a[0]) / e.ux, t1 = (U1.NICHE.x1 - e.a[0]) / e.ux; holes.push([Math.min(t0, t1), Math.max(t0, t1), F + U1.NICHE.h]); }
    const P3 = (t, y, off = 0) => [e.a[0] + e.ux * t + e.nx * off, y, e.a[1] + e.uz * t + e.nz * off];
    const span = (t0, t1, y0, y1, o, off = 0) => {
      const cut = holes.filter(([, , hy]) => y0 < hy), split = cut.length ? Math.min(y1, Math.max(...cut.map(h => h[2]))) : y0;
      if (split > y0) { let segs = [[t0, t1]]; for (const [h0, h1] of cut) segs = segs.flatMap(([a, b]) => [[a, Math.min(b, h0)], [Math.max(a, h1), b]]).filter(([a, b]) => b - a > 0.2);
        for (const [a, b] of segs) m.quad(P3(a, y0, off), P3(b, y0, off), P3(b, split, off), P3(a, split, off), o); }
      if (y1 > split + 0.01) m.quad(P3(t0, split, off), P3(t1, split, off), P3(t1, y1, off), P3(t0, y1, off), o); };
    const back = (y0, y1, t) => span(0, e.len, y0, y1, G(t));
    back(F - 1, F + U1.BLOCKS, 0.26); back(F + U1.BLOCKS, F + U1.MOUTH, 0.3);
    for (let r = 0; r < 12; r++) { const y0 = F + r * U1.BLOCKS / 12, y1 = y0 + U1.BLOCKS / 12; for (let t = -(r % 3) * 6, k = 0; t < e.len; k++) { const w = 14 + 9 * hh(r, k, e.a[0]); span(Math.max(t, 0) + 0.3, Math.min(t + w, e.len) - 0.3, y0 + 0.3, y1 - 0.3, G(0.34 + 0.12 * hh(r, k, e.a[1])), 0.06); t += w; } }
    for (let y = F + U1.BLOCKS, r = 0; y < F + U1.MOUTH; y += 10, r++) for (let t = -(r & 1) * 14, k = 0; t < e.len; t += 28, k++) span(Math.max(t, 0) + 0.12, Math.min(t + 28, e.len) - 0.12, y + 0.12, Math.min(y + 10, F + U1.MOUTH) - 0.12, G(0.5 + 0.1 * hh(r, k, e.a[0] + 1)), 0.06);
    for (const fy of U1.FLOODS) span(0, e.len, F + fy, F + fy + 0.7, T(0.06, { code: C.NIGHT, id: 21 }), 0.12);                                // следы паводков
  }
  // дно: ил высох плитками 10×8, края загнулись; в трещинах — глубокая темнота, ниже — река (блик видно волной стука)
  { const cx = z => 768 + ((Math.round((z + 44) / 8) & 1) ? 5 : 0), cor = (i, j, a) => (hh(i, j, a) - 0.5) * 2.4;   // углы плиток гуляют вокруг сетки 10×8
    // плитка обрезается по стенам восьмигранника (а не выбрасывается по середине — у стен оставались дыры до воды)
    const clip = poly => { let P = poly; for (const e of EDGES) { const inside = q => (q[0] - e.a[0]) * e.nx + (q[1] - e.a[1]) * e.nz - 0.3, out = [];
      for (let n = 0; n < P.length; n++) { const A = P[n], B = P[(n + 1) % P.length], da = inside(A), db = inside(B);
        if (da >= 0) out.push(A); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } }
      P = out; if (P.length < 3) return null; } return P; };
    for (let z = -44, j = 0; z < 34; z += 8, j++) for (let x = cx(z) - 10, i = 0; x < 874; x += 10, i++) {
      const q = clip([[x + cor(i, j, 1), z + cor(i, j, 2)], [x + 10 + cor(i + 1, j, 1), z + cor(i + 1, j, 2)], [x + 10 + cor(i + 1, j + 1, 1), z + 8 + cor(i + 1, j + 1, 2)], [x + cor(i, j + 1, 1), z + 8 + cor(i, j + 1, 2)]]);
      if (!q) continue;
      const mx = q.reduce((a, p) => a + p[0], 0) / q.length, mz = q.reduce((a, p) => a + p[1], 0) / q.length; const st = stairAt(mx, mz); if (st && st.d < U1.STAIR.w - 0.5 && stairY(st.s) > U1.FLOOR + 1) continue;
      const g = 0.06 + 0.04 * hh(i, j, 5), k = q.map(([a, b], n) => [a + (mx - a) * g, F + 0.2 + 0.35 * hh(i, j, 6 + n), b + (mz - b) * g]), c = [mx, F + 0.04, mz], o = G(0.32 + 0.1 * hh(i, j, 4));   // края загнулись, меж плитками — трещины
      for (let n = 0; n < k.length; n++) m.tri(c, k[n], k[(n + 1) % k.length], o); } }
  { const pts = U1.CIST.map(([a, b]) => [a, F - 26, b]); m.poly(pts, { tone: 0.5, code: C.WATER, id: 22 }); }
  // шкала: желобок в северной стене, восемь насечек (гуще книзу), над верхней — мел каракулей; влажный след — до уровня разлива
  { const S = U1.SCALE, z = S.z + 0.1; m.quad([S.x - 1.5, F, z], [S.x + 1.5, F, z], [S.x + 1.5, F + 56, z], [S.x - 1.5, F + 56, z], G(0.14, 23));
    let y = 0; for (const g of U1.NOTCH) { y += g * U1.NOTCH_K; m.quad([S.x - 3.5, F + y - 0.3, z + 0.05], [S.x + 3.5, F + y - 0.3, z + 0.05], [S.x + 3.5, F + y + 0.3, z + 0.05], [S.x - 3.5, F + y + 0.3, z + 0.05], T(0.04, { code: C.NIGHT, id: 24 })); }
    for (let k = 0; k < 9; k++) { const x0 = S.x - 4 + k * 0.95, y0 = F + y + 1.6 + Math.sin(k * 1.7) * 0.8, x1 = x0 + 0.9, y1 = F + y + 1.6 + Math.sin(k * 1.7 + 1.4) * 0.8;   // мел: волна без букв
      m.quad([x0, y0, z + 0.07], [x1, y1, z + 0.07], [x1, y1 + 0.28, z + 0.07], [x0, y0 + 0.28, z + 0.07], T(0.9, { code: C.BONE, id: 25 })); }
    const wy = levelY(U1_STATE.level); if (wy > F + 0.5) m.quad([S.x - 1.45, F, z + 0.06], [S.x + 1.45, F, z + 0.06], [S.x + 1.45, wy, z + 0.06], [S.x - 1.45, wy, z + 0.06], T(0.03, { code: C.NIGHT, id: 26 })); }
  // полынь у шкалы: серебристый куст — тонкие стебли, перистые листья (без слов)
  { const W = U1.WORMWOOD; for (let k = 0; k < 11; k++) { const a = hh(k, 51) * Math.PI * 2, h = 4 + 3.5 * hh(k, 52), lean = 0.8 + 1.6 * hh(k, 53), tx = W.x + Math.cos(a) * lean, tz = W.z + Math.sin(a) * lean;
      m.tube([[W.x + Math.cos(a) * 0.3, F, W.z + Math.sin(a) * 0.3], [(W.x + tx) / 2, F + h * 0.55, (W.z + tz) / 2], [tx, F + h, tz]], 0.09, 3, G(0.58, 27));
      for (let j = 0; j < 6; j++) { const f = 0.35 + j * 0.11, x = W.x + (tx - W.x) * f, y = F + h * f, z = W.z + (tz - W.z) * f, s = (j & 1 ? 1 : -1) * 0.7;
        m.quad([x, y, z], [x + s * Math.cos(a + 1.2), y + 0.25, z + s * Math.sin(a + 1.2)], [x + s * 1.1 * Math.cos(a + 1.2), y + 0.55, z + s * 1.1 * Math.sin(a + 1.2)], [x, y + 0.3, z], G(0.66, 28)); } } }
  // циферблат в иле у трещины: часы лежат стеклом вверх, цифры давно не светятся (без слов)
  { const Wt = U1.WATCH; m.push().move(Wt.x, F + 0.3, Wt.z); m.lathe([[0.95, 0], [0.95, 0.28], [0.8, 0.34], [0, 0.36]], 12, G(0.5, 29)); m.pop();
    m.push().move(Wt.x, F + 0.67, Wt.z); m.lathe([[0.78, 0], [0, 0.01]], 12, T(0.02, { code: C.NIGHT, id: 30 })); m.pop();
    m.box(Wt.x - 0.35, F + 0.2, Wt.z - 3.2, Wt.x + 0.35, F + 0.34, Wt.z - 0.9, G(0.2, 31)); m.push().move(Wt.x, F + 0.2, Wt.z + 0.9).rotX(-0.25); m.box(-0.35, 0, 0, 0.35, 0.14, 2.4, G(0.2, 31)); m.pop(); }
  // полка лестницы: ступени по стене — проступь, подступёнок, торец внутрь; площадка; над площадкой — прорезь к устью
  for (let k = 0; k < U1.STAIR.n + 1; k++) {
    const s0 = k * U1.STAIR.tread, s1 = k < U1.STAIR.n ? s0 + U1.STAIR.tread : PATH_LEN, y = F + U1.STAIR.rise * Math.min(k + 1, U1.STAIR.n), yp = F + U1.STAIR.rise * k, w = U1.STAIR.w;
    for (let s = s0; s < s1 - 0.01;) { let e = s1; for (const p of PATH) if (p.s0 > s + 0.01 && p.s0 < e) e = p.s0;
      m.quad(pathPt(s, 0, y), pathPt(e, 0, y), pathPt(e, w, y), pathPt(s, w, y), G(0.52 + 0.06 * hh(k, 61)));
      m.quad(pathPt(s, w, F - 0.5), pathPt(e, w, F - 0.5), pathPt(e, w, y), pathPt(s, w, y), G(0.38 + 0.05 * hh(k, 62)));
      s = e; }
    m.quad(pathPt(s0, 0, yp), pathPt(s0, w, yp), pathPt(s0, w, y), pathPt(s0, 0, y), G(0.3, 63));
  }
  { const s = SLIT_S, y0 = stairY(PATH_LEN); m.quad(pathPt(s - 3.6, 0.1, y0 + 5), pathPt(s + 3.6, 0.1, y0 + 5), pathPt(s + 3.6, 0.1, F + U1.MOUTH), pathPt(s - 3.6, 0.1, F + U1.MOUTH), T(0.22, { id: 64 }));
    m.quad(pathPt(s - 2.6, 0.16, y0 + 6), pathPt(s + 2.6, 0.16, y0 + 6), pathPt(s + 2.6, 0.16, F + U1.MOUTH), pathPt(s - 2.6, 0.16, F + U1.MOUTH), T(0.04, { code: C.NIGHT, id: 65 })); }   // прорезь к устью — перед кладкой
  if (N) buildCave(m);
  slab(U1.B2, P.x1, G(0.36, 12)); buildHatches(m, 'u1');              // пол песчаника и люки на линию: у ступеней и у цистерны
  return m;
}

// ── пещера ладоней (6.4): ниша, копия под ровным светом, рама полога, подлинник в темноте ──
export const COPY_PALMS = Array.from({ length: 14 }, (_, i) => { const wall = i < 5 ? 'w' : i < 10 ? 'e' : 's', k = i < 5 ? i : i < 10 ? i - 5 : i - 10;
  return wall === 's' ? { wall, x: [764, 778, 836, 850][k] ?? 790, y: 14 + 6 * hh(i, 71), z: U1.COPY.z1 } : { wall, x: wall === 'w' ? U1.COPY.x0 : U1.COPY.x1, y: 10 + 14 * hh(i, 72), z: U1.COPY.z0 + 12 + k * 14 + 4 * hh(i, 73) }; });
export const ORIG_PALMS = Array.from({ length: 14 }, (_, i) => { const wall = i < 6 ? 'w' : i < 10 ? 'n' : 'e', k = i < 6 ? i : i < 10 ? i - 6 : i - 10;
  if (wall === 'w') return { wall, x: U1.ORIG.x0, y: 8 + 12 * hh(i, 81), z: U1.ORIG.z0 + 10 + k * 10 + 3 * hh(i, 82) };
  if (wall === 'n') return { wall, x: U1.ORIG.x0 + 8 + k * 7, y: 9 + 10 * hh(i, 83), z: U1.ORIG.z0 + 1 };
  return { wall, x: U1.ORIG.x1, y: 8 + 10 * hh(i, 84), z: [164, 176, 202, 212][k] }; });
export const palmAt = (p, lift = 0.06) => { const F = U1.FLOOR;
  if (p.wall === 'w') return (u, v) => [p.x + lift, F + p.y + v * 0.9, p.z + u * 0.9];
  if (p.wall === 'e') return (u, v) => [p.x - lift, F + p.y + v * 0.9, p.z - u * 0.9];
  if (p.wall === 'n') return (u, v) => [p.x + u * 0.9, F + p.y + v * 0.9, p.z + lift];
  return (u, v) => [p.x - u * 0.9, F + p.y + v * 0.9, p.z - lift]; };
function buildCave(m) {
  const { FLOOR: F, NICHE: N, COPY: Cp, CURTAIN: Cu, ORIG: O } = U1;
  const G = (t, id) => T(t, { id: id ?? m.id() });
  const wallX = (x, z0, z1, y0, y1, o) => m.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o);
  const wallZ = (z, x0, x1, y0, y1, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
  const floorQ = (x0, x1, z0, z1, y, o) => m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], o);
  // ниша: до-осевой слой — порода рваная; перед ней обвалились камни
  floorQ(N.x0, N.x1, 34, Cp.z0, F, G(0.3, 101)); floorQ(N.x0, N.x1, 34, Cp.z0, F + N.h, G(0.2, 102));
  for (let z = 34; z < Cp.z0; z += 6) { const zb = Math.min(z + 6, Cp.z0); wallX(N.x0 + hh(z, 1) * 0.8, z, zb, F, F + N.h, G(0.32 + 0.1 * hh(z, 2))); wallX(N.x1 - hh(z, 3) * 0.8, z, zb, F, F + N.h, G(0.3 + 0.1 * hh(z, 4))); }
  for (let k = 0; k < 9; k++) { const x = N.x0 + 2 + hh(k, 91) * (N.x1 - N.x0 - 4), z = 26 + hh(k, 92) * 7, w = 1.4 + hh(k, 93) * 2.4; m.push().move(x, F + w / 3, z).rotY(hh(k, 94) * 3); m.box(-w / 2, -w / 3, -w / 2, w / 2, w / 3, w / 2, G(0.42 + 0.1 * hh(k, 95))); m.pop(); }
  // копия: «порода» слишком ровная — гладкие стены одним тоном; настил с перилами; ладони — растр киновари; лампы без дрожи
  floorQ(Cp.x0, Cp.x1, Cp.z0, Cp.z1, F - 0.6, G(0.46, 103)); floorQ(Cp.x0, Cp.x1, Cp.z0, Cp.z1, F + Cp.h, G(0.56, 104));
  wallX(Cp.x0, Cp.z0, Cp.z1, F - 1, F + Cp.h, G(0.58, 105)); wallX(Cp.x1, Cp.z0, Cp.z1, F - 1, F + Cp.h, G(0.58, 105));
  wallZ(Cp.z0, Cp.x0, N.x0, F - 1, F + Cp.h, G(0.58, 105)); wallZ(Cp.z0, N.x1, Cp.x1, F - 1, F + Cp.h, G(0.58, 105)); wallZ(Cp.z0, N.x0, N.x1, F + N.h, F + Cp.h, G(0.58, 105));
  wallZ(Cp.z1, Cp.x0, Cu.x0, F - 1, F + Cp.h, G(0.58, 105)); wallZ(Cp.z1, Cu.x1, Cp.x1, F - 1, F + Cp.h, G(0.58, 105)); wallZ(Cp.z1, Cu.x0, Cu.x1, F + Cu.h, F + Cp.h, G(0.58, 105));
  for (let z = Cp.z0; z < Cp.z1; z += 4) floorQ(Cp.walk.x0, Cp.walk.x1, z + 0.1, Math.min(z + 4, Cp.z1) - 0.1, F, G(0.44 + 0.04 * hh(z, 5), 106));                  // доски настила
  for (const x of [Cp.walk.x0, Cp.walk.x1]) { for (let z = Cp.z0 + 2; z < Cp.z1; z += 8) m.box(x - 0.3, F, z - 0.3, x + 0.3, F + 7, z + 0.3, G(0.26, 107)); m.box(x - 0.2, F + 6.6, Cp.z0, x + 0.2, F + 7.1, Cp.z1 - 1, G(0.3, 108)); }
  for (const p of COPY_PALMS) handFill(m, palmAt(p), { tone: 0.62, code: C.CINNABAR_RASTER, id: 109 });
  for (const [x, z] of COPY_LAMPS) { m.box(x - 0.3, F, z - 0.3, x + 0.3, F + 9, z + 0.3, G(0.24, 110)); m.box(x - 1.1, F + 9, z - 0.8, x + 1.1, F + 10.4, z + 0.8, { tone: 0.9, code: C.LIT, id: 112 }); }   // ровные лампы: плафон светится сам
  // рама полога: тяжёлая перекладина над проходом
  m.box(Cu.x0 - 1.5, F + Cu.h, Cu.z - 0.7, Cu.x1 + 1.5, F + Cu.h + 1.4, Cu.z + 0.7, G(0.2, 113));
  // подлинник: низко, известняк неровный; темно — только уголёк; ладони — облака киновари вокруг пустого силуэта
  floorQ(O.x0, O.x1, O.z0, O.z1, F, G(0.36, 114));
  for (let x = O.x0; x < O.x1; x += 10) for (let z = O.z0; z < O.z1; z += 10) { const y = F + O.h - 2 * hh(x, z, 6); m.quad([x, y, z], [x + 10, F + O.h - 2 * hh(x + 10, z, 6), z], [x + 10, F + O.h - 2 * hh(x + 10, z + 10, 6), z + 10], [x, F + O.h - 2 * hh(x, z + 10, 6), z + 10], G(0.44 + 0.08 * hh(x, z, 7))); }
  const rough = (a, b, c0, c1, side, axis) => { for (let u = c0; u < c1; u += 8) for (let y = F; y < F + O.h; y += 7) { const ub = Math.min(u + 8, c1), yb = Math.min(y + 7, F + O.h), j = (q, w) => side * 0.9 * hh(q, w, axis), t = G(0.48 + 0.1 * hh(u, y, axis + 1));
    if (axis === 0) m.quad([a + j(u, y), y, u], [a + j(ub, y), y, ub], [a + j(ub, yb), yb, ub], [a + j(u, yb), yb, u], t); else m.quad([u, y, a + j(u, y)], [ub, y, a + j(ub, y)], [ub, yb, a + j(ub, yb)], [u, yb, a + j(u, yb)], t); } };
  rough(O.x0, 0, O.z0, O.z1, 1, 0); rough(O.x1, 0, O.z0, O.z1, -1, 0); rough(O.z1, 0, O.x0, O.x1, -1, 2);
  wallZ(O.z0, O.x0, Cu.x0, F, F + O.h, G(0.46, 115)); wallZ(O.z0, Cu.x1, O.x1, F, F + O.h, G(0.46, 115)); wallZ(O.z0, Cu.x0, Cu.x1, F + Cu.h, F + O.h, G(0.46, 115));
  floorQ(Cu.x0, Cu.x1, Cu.z, O.z0, F, G(0.34, 116)); wallX(Cu.x0, Cu.z, O.z0, F, F + Cu.h, G(0.4, 117)); wallX(Cu.x1, Cu.z, O.z0, F, F + Cu.h, G(0.4, 117)); floorQ(Cu.x0, Cu.x1, Cu.z, O.z0, F + Cu.h, G(0.3, 118));
  ORIG_PALMS.forEach((p, i) => stencil(m, palmAt(p, p.wall === 'n' ? 0.06 : 1.0), 300 + i, { tone: 0.9, code: C.CINNABAR, id: 119 }, 120));
  // пюпитр у входа в копию: на нём заверенный лист (печать — в осмотре)
  { const L = U1.LECTERN; m.box(L.x - 0.4, F, L.z - 0.4, L.x + 0.4, F + 8, L.z + 0.4, G(0.26, 125)); m.push().move(L.x, F + 8.6, L.z).rotX(-0.5); m.box(-2.4, -0.2, -1.6, 2.4, 0.2, 1.6, G(0.3, 126)); m.quad([-2, 0.22, -1.3], [2, 0.22, -1.3], [2, 0.22, 1.3], [-2, 0.22, 1.3], { tone: 0.9, code: C.BONE, id: 127 }); m.pop(); }
}
export const COPY_LAMPS = [[782, 92], [832, 92], [782, 130], [832, 130]];
// полог: тяжёлая ткань складками; поднят — свёрнут к перекладине (lift 0…1)
export function buildCurtain(m, lift) {
  const { FLOOR: F, CURTAIN: Cu } = U1, top = F + Cu.h, bot = F + Cu.h * clamp(lift, 0, 1) * 0.96, n = 12;
  for (let i = 0; i < n; i++) { const x0 = Cu.x0 + (Cu.x1 - Cu.x0) * i / n, x1 = Cu.x0 + (Cu.x1 - Cu.x0) * (i + 1) / n, z0 = Cu.z + 0.55 * Math.sin(i * 1.7), z1 = Cu.z + 0.55 * Math.sin((i + 1) * 1.7);
    m.quad([x0, bot, z0], [x1, bot, z1], [x1, top, z1], [x0, top, z0], T(0.22 + 0.08 * (i & 1), { id: 120 })); }
  if (lift > 0.05) m.tube([[Cu.x0, bot + 0.4, Cu.z], [Cu.x1, bot + 0.4, Cu.z]], 0.45 + 0.35 * lift, 6, T(0.3, { id: 121 }));      // скатка
  return m;
}
// ладонь странника — на пустом месте восточной стены: forming — сколько выдохнул (0…1); smear — смазано
export function buildPalm(m, seed, forming, smear) {
  const p = { wall: 'e', x: U1.PALM.x, y: U1.PALM.y, z: U1.PALM.z };
  stencil(m, palmAt(p, 1.0), seed, { tone: 0.9, code: C.CINNABAR, id: 122 }, Math.round(150 * clamp(forming, 0, 1)), Math.max(0.15, clamp(forming, 0, 1)), smear);
  return m;
}
// тень странника от своего уголька: силуэт сплошной ночью на стене перед ним; at(u, v) — точка на стене, k — проступила
export function buildShadow(m, at, k) {
  if (k <= 0.01) return m;
  const s = 1.55 * clamp(k, 0, 1), o = { tone: 0, code: C.NIGHT, id: 123 }, P = (u, v) => at(u * s, v * s);
  const head = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; head.push(P(Math.cos(a) * 2.2, 13.5 + Math.sin(a) * 2.6)); } m.poly(head, o);
  m.poly([P(-1, 10.6), P(1, 10.6), P(1.1, 11.6), P(-1.1, 11.6)], o);
  m.poly([P(-5.2, 10.4), P(5.2, 10.4), P(4.4, 0), P(-4.4, 0)], o);
  m.poly([P(-4.4, 0), P(4.4, 0), P(3.6, -9), P(-3.6, -9)], o);
  return m;
}
// небо в устье: днём — кость клетками (доля дня), ночью — звёзды и одна яркая (stella ardens); край устья светлеет днём
export function buildSky(m, day, night) {
  const F = U1.FLOOR, y = F + U1.MOUTH + 0.5, L = { tone: 0.9, code: C.LIT, id: 124 };
  if (day > 0.02) for (let x = 770; x < 874; x += 6) for (let z = -44; z < 34; z += 6) { if (cistIn(x + 3, z + 3) < 0.5 || hh(x, z, 9) > day) continue; m.quad([x, y, z], [x + 6, y, z], [x + 6, y, z + 6], [x, y, z + 6], L); }
  if (night > 0.02) { for (let k = 0; k < 26; k++) { const x = 772 + hh(k, 101) * 98, z = -40 + hh(k, 102) * 70; if (cistIn(x, z) < 2 || hh(k, 103) > night) continue; const s = 0.55 + 0.35 * hh(k, 104); m.quad([x - s, y, z - s], [x + s, y, z - s], [x + s, y, z + s], [x - s, y, z + s], L); }
    const sx = 836, sz = -12, s = 1.6; m.quad([sx - s, y - 0.1, sz], [sx, y - 0.1, sz - s * 1.6], [sx + s, y - 0.1, sz], [sx, y - 0.1, sz + s * 1.6], L); m.quad([sx - s * 1.6, y - 0.1, sz], [sx, y - 0.1, sz - s], [sx + s * 1.6, y - 0.1, sz], [sx, y - 0.1, sz + s], L); }
  if (day > 0.3) for (const e of EDGES) m.quad([e.a[0] + e.nx * 0.2, y - 1.6, e.a[1] + e.nz * 0.2], [e.b[0] + e.nx * 0.2, y - 1.6, e.b[1] + e.nz * 0.2], [e.b[0] + e.nx * 0.2, y - 0.5, e.b[1] + e.nz * 0.2], [e.a[0] + e.nx * 0.2, y - 0.5, e.a[1] + e.nz * 0.2], L);
  return m;
}

// ── шаги ритуалов пещеры (чистые) ──
// ладонь (канон пула: «приложить ладонь, подуть»): выдох держится три секунды — облако растёт; на первой секунде из глубины
// вдох; шевельнулся раньше — отпечаток смазан (1 − t/3). P: { t } ; вернёт 'inhale' | 'done' | null
export const PALM = { HOLD: 3.0, INHALE: 1.0, NEAR: 18, FACE: 0.75 };
export function palmStep(Pm, dt, moved) {
  const was = Pm.t; Pm.t += dt;
  if (moved) { Pm.smear = clamp(1 - Pm.t / PALM.HOLD, 0, 1); return 'done'; }
  if (Pm.t >= PALM.HOLD) { Pm.smear = 0; return 'done'; }
  if (was < PALM.INHALE && Pm.t >= PALM.INHALE) return 'inhale';
  return null;
}
// тень: стоишь лицом к стене 2,5 с — встаёт за 1,5 с; на ходу сходит за 0,67 с. Sh: { still, k }
export const SHADOW = { STILL: 2.5, RISE: 1.5, FALL: 0.67 };
export function shadowStep(Sh, dt, { facing, moving }) {
  if (moving || !facing) { Sh.still = 0; Sh.k = Math.max(0, Sh.k - dt / SHADOW.FALL); return Sh.k; }
  Sh.still += dt; if (Sh.still > SHADOW.STILL) Sh.k = Math.min(1, Sh.k + dt / SHADOW.RISE);
  return Sh.k;
}
// полог: поднимают медленно (2,2 с), он остаётся поднятым до конца спуска
export const CURTAIN_UP = 2.2;

// ── место для движка изнанки (main.js): два конца — запад (ставкирка; id — по upKey 'stave'), восток (нилометр) ──
export const PLACE_U1 = { key: 'u1', entrance: 'nilometer', entrances: { west: null, east: 'nilometer' }, start: U1.START_W, starts: { west: U1.START_W, east: U1.START_E, ...lineStarts('u1') },
  floor: (X, Z) => u1Floor(X, Z), area: u1Area, cold: () => 0, targets: u1Targets, build: buildU1, medium: u1Medium, whispers: a => U1_WHISPERS[a] || null, echo: u1Echo,
  drip: () => false, draft: () => 0, heart: u1Heart, pace: a => (u1Heart(a) ? MOSS_PACE : 1), dark: a => a !== 'copy' };
