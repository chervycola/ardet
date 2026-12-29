// ═══════════════════════════════════════
// РУКА НА СТЕНЕ — надписи на постройках эпох (слова автора: src/content/arch_walls.js, 82 стены) в объёме. В плоской игре они проступают тому, кто постоял рядом
// (src/world/inscriptions.js), а в объёме их не было вовсе. Правило то же: с дороги стена пуста; постоял у неё две с половиной секунды, глядя на неё, — проступило всё
// разом, и осмотр договаривает словами («На стене, рукой: …» — inscriptions.js wallShown). Ушёл раньше — уходит обратно в камень; проступило целиком — остаётся навсегда,
// и после падения тоже: от самого странника в мире остаются чужие имена — там, где он стоял.
//   Рука у каждого века своя: наёмники рубят топором, лорд вырезает имя с засечками, солдат пишет мелом, Вася — ножом, казённое набито по трафарету, на рунных стенах —
//   руны с теми же звуками, на востоке — столбцы иероглифов справа налево (wallhanzi.js). Почерк — от слов, а не от места: «ЗДЕСЬ БЫЛ ВАСЯ» на всех стенах пишет одна рука, черта в черту, и Килрой тоже. Чем писано — HANDS, кто чем — HAND_OF.
//   Место находится само: ровный кусок без проёмов на той стороне, что видна с дороги (placeWall). Каждый писал на уровне своих глаз, поэтому позднее имя выше раннего: земли
//   под тем, кто пришёл позже, здесь ещё нет. У Килроя пола нет вовсе — он там, куда не достать. Для пяти стен места заданы рукой (FIXED), и первая из них — пилон: грек
//   подписался, стоя на песке, которого больше нет, а на высоте глаз странника стена пустая.
// Чистый модуль: числа и сетка, ни холста, ни страницы (test/proto3d.mjs).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { GLYPH, RUNE, runesOf, wideOf } from './wallfont.js';
import { EAST, signOf } from './wallhanzi.js';

const hh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
// SEE, DROP — с какой дали буквы собираются и разбираются; NEAR — круг, в котором стена отвечает; STILL, RISE, SINK — сколько постоять, за сколько проступает и уходит;
// H, LEAD — рост буквы и шаг строк; LOW, TOP — от земли у стены до низа и верха строк; REACH — выше этого не достать
export const WALL = { SEE: 460, DROP: 620, NEAR: 144, STILL: 2.5, RISE: 1.8, SINK: 1.2, H: 6.2, LEAD: 1.62, LOW: 11, TOP: 58, REACH: 62, HIGH: 128 };
// slant — наклон, dance — пляска строки, size — насколько буквы разного роста, gap — просвет, w — толщина черты, h — рост против обычного; way: cut — вырублено
// (светлая черта и тень в борозде), chalk — мел крошится, paint — краска ложится сплошь, stencil — по трафарету, с перемычками
export const HANDS = {
  axe:     { slant: 0.02, dance: 0.9, size: 0.16, gap: 1.5, w: 0.62, way: 'cut' },
  mason:   { slant: 0, dance: 0, size: 0, gap: 1.9, w: 0.5, way: 'cut', serif: 0.9 },
  lord:    { slant: 0, dance: 0.15, size: 0.05, gap: 2, w: 0.55, way: 'cut', serif: 0.7 },
  chalk:   { slant: 0.16, dance: 0.5, size: 0.08, gap: 1.6, w: 0.74, way: 'chalk', h: 1.12 },
  knife:   { slant: -0.05, dance: 0.9, size: 0.2, gap: 1.5, w: 0.5, way: 'cut' },
  rune:    { slant: 0.04, dance: 0.3, size: 0.06, gap: 1.2, w: 0.48, way: 'cut', runes: true },
  finger:  { slant: 0.05, dance: 0.35, size: 0.08, gap: 1.9, w: 1.0, way: 'paint', h: 1.3 },
  brush:   { slant: 0.08, dance: 0.35, size: 0.06, gap: 1.6, w: 0.95, way: 'paint', h: 1.25 },
  stencil: { slant: 0, dance: 0, size: 0, gap: 1.8, w: 0.95, way: 'stencil' },
  ink:     { slant: 0, dance: 0.25, size: 0.05, gap: 1, w: 0.46, way: 'paint', h: 1.3, down: true },
  pen:     { slant: 0.2, dance: 0.4, size: 0.08, gap: 1.3, w: 0.42, way: 'paint', h: 0.9 },
};
// кто чем пишет: по строке. Чего тут нет — решает письмо: греки топором, русские ножом, латынь — резцом
const BY = {
  lord: ['BYRON', 'SCOPERTA DA G. BELZONI', '2. MAR. 1818', 'JOHN SMITH 28TH CAV', '28TH APRIL 1819', 'ILLE HIC EST RAPHAEL', 'NEWPORT · 17·XI·1869', 'CHEZ PIERRE MARTEAU', 'DIERTGENS', 'SHESEP ANKH', 'ABU AL-HOL', 'CERVESAM NON HABUNT', 'ADMIROR, PARIES,', 'TE NON CECIDISSE', 'RUINIS'],
  mason: ['ΣΩΣΤΡΑΤΟΣ ΚΝΙΔΙΟΣ', 'ΘΕΟΙΣ ΣΩΤΗΡΣΙ', 'ΑΦΟΒΟΝ Ο ΘΕΟΣ', 'ПЕТЕРБУРГУ', 'БЫТЬ ПУСТУ', 'УРОВЕНЬ ВОДЫ 1824'],
  finger: ['MENE MENE', 'TEKEL UPHARSIN'],
  chalk: ['KILROY WAS HERE', 'KONG WAS HERE', 'RED ADAIR WAS HERE', 'WOT, NO ROOF?', 'SOUS LES PAVÉS,', 'LA PLAGE', 'NE TRAVAILLEZ JAMAIS', 'IL EST INTERDIT', "D'INTERDIRE", 'OH, THE HUMANITY', 'INUTILE ET MONSTRUEUSE', 'QUOD NON FECERUNT', 'BARBARI,', 'FECERUNT BARBERINI', 'CACATOR CAVE MALUM', 'LEIF VAR FØRST', "ÉCRASEZ L'INFÂME", 'BIG WIND', 'CROSSROADS', 'BAKER 25·VII·1946', 'NOUS BRÛLERONS NOS RICHESSES', "JE TIENS L'AFFAIRE", '21·VI·1919', 'ITALIA 1928', "85°57'N 1895", 'КАКОГО ГОДА?', '1937·VII·7', 'FISHBALLS ↓', 'SCHWERTER ZU PFLUGSCHAREN'],
  brush: ['ПЯТИЛЕТКУ — В 4 ГОДА', 'СЛАВА ТРУДУ', 'ОТКРЫТИЕ 1 МАЯ', 'СПАРТАК — ЧЕМПИОН', 'ЦОЙ ЖИВ', 'КИНО', 'CAPTURED IN EGYPT', 'BY THE BRITISH ARMY', 'IN 1801', 'CHICAGO 1893'],
  stencil: ['FRAM', 'ENDURANCE', 'NORGE 12·V·1926', 'LZ 129', 'НЕ ВЛЕЗАЙ — УБЬЁТ', 'СДАЧА — IV КВ.', 'СКЛАД № 2', 'КИПЯТОК', 'ЗДЕСЬ БУДЕТ ДВОРЕЦ', '0 MILE', 'SHINBASHI 1872', 'DENTIST 2/F →', 'ARTICLE XVI'],
  rune: ['HALFTAN', 'ARNI', 'GYDA SEGIR', 'AT THU GAKK HEIM', 'THORIR REIST RUNAR', 'ER HANN FOR HER UM', 'AVE MARIA', 'THUR VIKI THISI RUNAR', 'IORSALAFARAR BRUTU', 'INGIGERTH ER', 'ALLRA KVENNA VAENST', 'INGIBIORG HIN FAGRA EKKIA', 'LANGT ER SIDAN', 'RYNSTR FYRIR VESTAN HAF', 'HERMUNDR HARDEKSI REIST'],
  pen: ['Вход в бассейн →', 'Виктор, мы с тобой', 'Лена + Серёжа', 'Лена + Дима', 'МИСЮСЬ, ГДЕ ТЫ?', 'Citrus medica · Asia', 'Thea · China'],
};
// ── места, заданные рукой ── [сторона, строки, x, y, рост буквы, наклон°]: x — от середины постройки вправо, если стоять к ней лицом; y — низ нижней строки от подошвы
export const FIXED = {
  ar_1: { near: 260, at: [['b', ['ΕΓΡΑΦΕ Δ ΑΜΕ ΑΡΧΩΝ'], -80, 60, 4.6, 10], ['b', ['AN 6 DE LA RÉPUBLIQUE'], -77.5, 99, 3.4, 0]] },     // пилон, к нилометру: сорок шесть единиц над землёй, строка наклонена как песок у подножия; французы стояли ещё выше
  ar_26: { near: 300, at: [['f', ['KILROY WAS HERE'], 0, 80, 5, -2], ['f', ['CERVESAM NON HABUNT'], -57, 41, 2.2, 0]] },                          // башня лимеса: два солдата на одной стене
  ar_36: { at: [['f', ['HALFTAN'], 172, 4, 4, 0]] },                                                                                  // София: наёмник на чужой службе, низко, на уровне груди
  ar_15: { at: [['f', ['ЗДЕСЬ', 'БЫЛ', 'ВАСЯ'], 31, 78, 4.6, 0]] },                                                                    // каменная баба: столбиком
  ar_0: { at: [['f', ['BYRON'], 32, 50, 3.2, 0]] },                                                                                   // у основания колонны
};
const HAND_OF = new Map(Object.entries(BY).flatMap(([h, L]) => L.map(s => [s, h])));
export const handOf = s => (EAST[s] ? 'ink' : HAND_OF.get(s)) || (/[Α-Ω]/.test(s) ? 'axe' : /[А-яЁё]/.test(s) ? 'knife' : 'mason');
export const HAND_ROWS = BY;
const seedOf = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) % 9973; return h; };

const glyphsOf = (text, H) => (H.down ? [...EAST[text]].map(signOf) : H.runes ? [...runesOf(text)].map(ch => RUNE[ch] || null) : [...text].map(ch => (ch === ' ' ? null : GLYPH[ch] || null)));
const SPACE = 3.2;
// ── ШТРИХОМ ── слово автора 25.10: «надписи штрихами». По знаку на букву, как рука плоской игры (src/render/hand.js handWrite): стойка, у половины знаков — перекладина, у каждого
// четвёртого — росчерк сверху; пробел — просвет, стрелка остаётся стрелкой. Прочесть нельзя: слова — в осмотре. Одна и та же надпись всегда ложится одними и теми же штрихами,
// тем же инструментом и на том же месте, что буквы. Знаку востока — два штриха в клетке
const PX = 1.6, mixOf = (seed, k, code) => { let h = (seed * 131 + k * 977 + code * 61) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const strokeOf = (ch, k, seed, x = 0) => { const h = mixOf(seed, k, ch.codePointAt(0)), y = PX * (1.5 - ((h >> 2) & 1)), g = [[x, 0, x, PX * (3 - (h & 1))]]; if (h & 2) g.push([x, y, x + PX * 1.3, y]); if ((h & 24) === 24) g.push([x - 0.2, PX * 3.6, x + PX * 1.5, PX * 3.6]); g.adv = PX * (2 + ((h >> 5) & 1)); return g; };
export const strokesOf = (text, hand, seed) => (HANDS[hand].down ? [...EAST[text]].map((ch, i) => [...strokeOf(ch, i, seed, 1.2), ...strokeOf(ch, i + 50, seed, 3.9)]) : [...text].map((ch, i) => (ch === ' ' ? null : ch === '→' ? GLYPH[ch] : strokeOf(ch, i, seed))));
const strokeW = G => G.reduce((u, g) => u + (g ? g.adv || wideOf(g) + 1.6 : PX * 3), 0);
// столбец: знак в клетке 6, шаг вниз — STEP
const STEP = 7.1; const tallOf = (text, h, hand) => { const H = HANDS[hand], k = h * (H.h || 1) / 6; return H.down ? ([...EAST[text]].length * STEP - STEP + 6) * k : 6 * k; };
export function rowWidth(text, h, hand, seed = 1) { const H = HANDS[hand], k = h * (H.h || 1) / 6; if (H.down) return 6 * k; let u = 0; glyphsOf(text, H).forEach((g, i) => { u += g ? (wideOf(g) + H.gap) * k * (1 + (hh(i, seed, 1) - 0.5) * 2 * H.size) : SPACE * k; }); return Math.max(0, u - H.gap * k); }
const BONE = { tone: 1, code: C.BONE, emis: 0 }, HALO = { tone: 0, code: C.GROUND, emis: 0.003 };
// строка: at(u, v, n) — точка стены (u — вправо для читающего, v — вверх, n — от стены); h — рост прописной. Вокруг черты — ореол: ночь без контура. Днём стена вокруг буквы
// расступается, и её видно на растре светлого камня, а ночью ореола нет
export function writeRow(m, text, at, h, hand, { seed = 1, fine = 0, strokes = false } = {}) {
  const H = HANDS[hand], G = strokes ? strokesOf(text, hand, seed) : glyphsOf(text, H), k = h * (H.h || 1) / 6, W = H.w * k, ids = [m.id(), m.id()];
  // штрих ложится на то же место: разрежен или сжат под ширину букв и стоит по её середине
  const full = strokes && !H.down ? rowWidth(text, h, hand, seed) : 0, fit = full ? Math.min(1.25, Math.max(0.8, full / (strokeW(G) * k))) : 1, from = full ? (full - strokeW(G) * k * fit) / 2 : 0;
  // черта от a до b полуширины wd; e — на сколько полуширин она длиннее. По неровному (fine) — короткими звеньями: каждое ложится на свой камень
  const bar = (a, b, wd, n, o, e = 0.6) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, cx = dx / l, cy = dy / l, nx = -cy * wd, ny = cx * wd, s0 = -wd * e, len = l + 2 * wd * e, N = fine ? Math.ceil(len / fine) : 1; for (let z = 0; z < N; z++) { const p = s0 + len * z / N, q = s0 + len * (z + 1) / N, X = (s, k) => at(a[0] + cx * s + nx * k, a[1] + cy * s + ny * k, n); m.quad(X(p, -1), X(q, -1), X(q, 1), X(p, 1), o); } };
  for (const halo of [1, 0]) { let u = from; G.forEach((g, i) => {
    if (!g) { u += (strokes ? PX * 3 * fit : SPACE) * k; return; }
    const lift = H.down ? (G.length - 1 - i) * STEP * k : 0;
    const kk = k * (1 + (hh(i, seed, 1) - 0.5) * 2 * H.size), dy = (hh(i, seed, 2) - 0.5) * H.dance * k, rot = (hh(i, seed, 3) - 0.5) * 0.12 * (H.dance > 0.2 ? 1 : 0), P = (x, y) => [u + (x + y * H.slant + y * rot) * kk, y * kk + dy + lift];
    g.forEach((L, j) => { for (let q = 0; q + 3 < L.length; q += 2) {
      const a = P(L[q], L[q + 1]), b = P(L[q + 2], L[q + 3]), s = i * 13 + j * 5 + q, ww = W * 0.5 * (H.way === 'stencil' ? 1 : 0.82 + 0.4 * hh(s, seed, 4));
      if (halo) { bar(a, b, ww + 0.95 * k, 0.12, { ...HALO, id: ids[0] }, 0.9); continue; }
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), at2 = (c, o = 0) => [a[0] + (b[0] - a[0]) * c + o, a[1] + (b[1] - a[1]) * c], o = { ...BONE, id: ids[1] };
      if (H.way === 'chalk') { const n = Math.max(1, Math.round(len / (W * 2.4))); for (let z = 0; z < n; z++) { if (n > 2 && hh(s, z, seed) < 0.12) continue; bar(at2(z / n, (hh(i, j * 7 + z, seed) - 0.5) * W * 0.24), at2(Math.min(1, (z + 1.08) / n), (hh(i, j * 7 + z, seed) - 0.5) * W * 0.24), ww * (0.8 + 0.5 * hh(z, i, j)), 0.3, o, 0.1); } }
      else if (H.way === 'stencil' && len > 3.4 * k) { const c = 0.42 + 0.16 * hh(s, seed, 6), g1 = 0.36 * k / len; bar(a, at2(c - g1), ww, 0.3, o, 0.5); bar(at2(c + g1), b, ww, 0.3, o, 0.5); }                                                                 // перемычка: краска там не прошла
      else bar(a, b, ww, 0.3, o);
      if (H.serif && !strokes && Math.abs(b[0] - a[0]) < 0.4 * Math.abs(b[1] - a[1])) for (const [e, end] of [[a, q === 0], [b, q + 4 >= L.length]]) if (end) bar([e[0] - H.serif * 0.5 * k, e[1]], [e[0] + H.serif * 0.5 * k, e[1]], ww * 0.6, 0.32, o);
    } });
    if (!H.down) u += strokes ? (g.adv || wideOf(g) + 1.6) * fit * k : (wideOf(g) + H.gap) * kk;
  }); }
  return m;
}

// ── МЕСТО НА СТЕНЕ ──
// Стороны постройки в её мерах (archadds.js toWall): x — вправо по лицу, y — вверх, z — от лица. uvn — точка в мерах стены, back — обратно
export const WALL_SIDES = {
  f: { uvn: (x, y, z) => [x, y, z], back: (u, v, n) => [u, v, n], out: [0, 0, 1] },
  b: { uvn: (x, y, z) => [-x, y, -z], back: (u, v, n) => [-u, v, -n], out: [0, 0, -1] },
  r: { uvn: (x, y, z) => [-z, y, x], back: (u, v, n) => [n, v, -u], out: [1, 0, 0] },
  l: { uvn: (x, y, z) => [z, y, -x], back: (u, v, n) => [-n, v, u], out: [-1, 0, 0] },
};
const CELL = 2.5;
// карта стороны: сколько стена выступает наружу в каждой клетке полосы [v0, v1] (−Infinity — стены нет) и темна ли там краска: ink(треугольник, доли) → 0…1
export function wallMap(local, idx, side, v0, v1, ink = null) {
  const S = WALL_SIDES[side], P = new Float32Array(local.length); let u0 = Infinity, u1 = -Infinity;
  for (let i = 0; i < local.length; i += 3) { const [u, v, n] = S.uvn(local[i], local[i + 1], local[i + 2]); P[i] = u; P[i + 1] = v; P[i + 2] = n; if (v < v1) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); } }
  if (!(u1 > u0)) return null;
  const nu = Math.ceil((u1 - u0) / CELL), nv = Math.ceil((v1 - v0) / CELL), N = new Float32Array(nu * nv).fill(-Infinity), T = new Float32Array(nu * nv).fill(1);
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, va = P[a + 1], vb = P[b + 1], vc = P[c + 1]; if (Math.max(va, vb, vc) < v0 || Math.min(va, vb, vc) > v1) continue;
    const ua = P[a], ub = P[b], uc = P[c], det = (ub - ua) * (vc - va) - (uc - ua) * (vb - va); if (Math.abs(det) < 1e-6) continue;
    const i0 = Math.max(0, Math.floor((Math.min(ua, ub, uc) - u0) / CELL - 0.5)), i1 = Math.min(nu - 1, Math.ceil((Math.max(ua, ub, uc) - u0) / CELL)), j0 = Math.max(0, Math.floor((Math.min(va, vb, vc) - v0) / CELL - 0.5)), j1 = Math.min(nv - 1, Math.ceil((Math.max(va, vb, vc) - v0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = u0 + (i + 0.5) * CELL, v = v0 + (j + 0.5) * CELL, l1 = ((u - ua) * (vc - va) - (uc - ua) * (v - va)) / det, l2 = ((ub - ua) * (v - va) - (u - ua) * (vb - va)) / det, l0 = 1 - l1 - l2; if (l0 < -1e-4 || l1 < -1e-4 || l2 < -1e-4) continue;
      const n = l0 * P[a + 2] + l1 * P[b + 2] + l2 * P[c + 2], q = j * nu + i; if (n > N[q] + 1e-3) { N[q] = n; T[q] = ink ? ink(idx[t], idx[t + 1], idx[t + 2], l0, l1, l2) : 1; }
    }
  }
  return { u0, v0, nu, nv, N, T };
}
// ровный ли кусок: n = a + b·u + c·v + d·(u − um)² по краям и середине, невязка — по всем клеткам. d — округлость: у брожа и башни строка обходит стену. Отдаёт коэффициенты или null
export function flatAt(M, u0, u1, v0, v1, tol = 0.75) {
  const i0 = Math.floor((u0 - M.u0) / CELL), i1 = Math.ceil((u1 - M.u0) / CELL) - 1, j0 = Math.floor((v0 - M.v0) / CELL), j1 = Math.ceil((v1 - M.v0) / CELL) - 1; if (i0 < 0 || j0 < 0 || i1 >= M.nu || j1 >= M.nv || i1 <= i0 || j1 < j0) return null;
  const n = (i, j) => M.N[j * M.nu + i], A = n(i0, j0), B = n(i1, j0), Cc = n(i0, j1); if (!Number.isFinite(A) || !Number.isFinite(B) || !Number.isFinite(Cc)) return null;
  const bu = (B - A) / ((i1 - i0) * CELL), cv = j1 > j0 ? (Cc - A) / ((j1 - j0) * CELL) : 0, half = (i1 - i0) * CELL / 2, im = (i0 + i1) / 2, sag = (n(Math.floor(im), j0) + n(Math.ceil(im), j0)) / 2 - (A + B) / 2, d = Math.abs(sag) < 0.5 ? 0 : -sag / (half * half); if (!Number.isFinite(sag) || Math.abs(bu) > 0.12 || Math.abs(cv) > 0.4 || d > 0 || Math.abs(2 * d * half) > 1.1) return null;
  let dark = 0, hi = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const w = (i - im) * CELL, e = n(i, j) - (A + bu * (i - i0) * CELL + cv * (j - j0) * CELL + d * (w * w - half * half)); if (!(Math.abs(e) < tol)) return null; hi = Math.max(hi, e); if (M.T[j * M.nu + i] < 0.12) dark++; }   // hi — самый высокий бугор под строкой: буквы лягут поверх него
  const um = M.u0 + (im + 0.5) * CELL; return { a: A + hi - bu * (M.u0 + (i0 + 0.5) * CELL) - cv * (M.v0 + (j0 + 0.5) * CELL) - d * half * half, b: bu, c: cv, d, um, dark: dark / ((i1 - i0 + 1) * (j1 - j0 + 1)) };
}
// стена под строкой, чьё место задано рукой: плоскость по клеткам прямоугольника; щели и ниши (дальше шести единиц от середины) не в счёт
export function planeAt(M, u0, u1, v0, v1) {
  const P = []; for (let j = Math.max(0, Math.floor((v0 - M.v0) / CELL)); j < Math.min(M.nv, Math.ceil((v1 - M.v0) / CELL)); j++) for (let i = Math.max(0, Math.floor((u0 - M.u0) / CELL)); i < Math.min(M.nu, Math.ceil((u1 - M.u0) / CELL)); i++) { const n = M.N[j * M.nu + i]; if (Number.isFinite(n)) P.push([M.u0 + (i + 0.5) * CELL, M.v0 + (j + 0.5) * CELL, n]); }
  if (P.length < 6) return null; const top = P.map(q => q[2]).sort((p, q) => p - q)[Math.floor(P.length * 0.6)], L = P.filter(q => Math.abs(q[2] - top) < 6), N = L.length, um = L.reduce((s, q) => s + q[0], 0) / N, vm = L.reduce((s, q) => s + q[1], 0) / N, nm = L.reduce((s, q) => s + q[2], 0) / N;
  let uu = 0, vv = 0, uv = 0, un = 0, vn = 0; for (const [u, v, n] of L) { uu += (u - um) ** 2; vv += (v - vm) ** 2; uv += (u - um) * (v - vm); un += (u - um) * (n - nm); vn += (v - vm) * (n - nm); } const det = uu * vv - uv * uv, bu = Math.abs(det) > 1e-6 ? (un * vv - vn * uv) / det : 0, cv = Math.abs(det) > 1e-6 ? (vn * uu - un * uv) / det : 0; return { a: nm - bu * um - cv * vm, b: bu, c: cv, d: 0, um, dark: 0, rough: true };
}
// неровная кладка (брох сложен всухую, у колокольни пояса): строка ложится по самому камню (wallAt по M), лишь бы под ней везде был камень и не дальше ROUGH от средней плоскости
const ROUGH = 5; export function roughAt(M, u0, u1, v0, v1) {
  const F = planeAt(M, u0, u1, v0, v1); if (!F || Math.abs(F.b) > 0.3 || Math.abs(F.c) > 0.6) return null; let n = 0, dark = 0;
  for (let j = Math.floor((v0 - M.v0) / CELL); j < Math.ceil((v1 - M.v0) / CELL); j++) for (let i = Math.floor((u0 - M.u0) / CELL); i < Math.ceil((u1 - M.u0) / CELL); i++) { if (i < 0 || j < 0 || i >= M.nu || j >= M.nv) return null; const q = j * M.nu + i, e = M.N[q] - (F.a + F.b * (M.u0 + (i + 0.5) * CELL) + F.c * (M.v0 + (j + 0.5) * CELL)); if (!(Math.abs(e) < ROUGH)) return null; n++; if (M.T[q] < 0.12) dark++; }
  return { ...F, dark: dark / n };
}
// что стена знает о месте перед собой: земля (по самому миру, а не по сетке сцены: иначе место строки зависело бы от того, откуда к ней пришли), дорога, можно ли встать.
// height(X, Z), free(X, Z) — в мерах сцены; roads — точки дорог там же. Точка перед стеной — в step единицах от самой выступающей клетки низа (у моста низа нет — от первой, что есть)
export function wallEnv(q, maps, { height, roads, free, fromWall }) {
  const cr = Math.cos(q.rot), sr = Math.sin(q.rot), out = s => { const [x, , z] = WALL_SIDES[s].out; return [x * cr + z * sr, -x * sr + z * cr]; };
  const stand = (s, u, step) => { const M = maps[s], i = Math.max(0, Math.min(M.nu - 1, Math.floor((u - M.u0) / CELL))); let n = -Infinity; for (let j = 0; j < M.nv && (j < 22 || !Number.isFinite(n)); j++) n = Math.max(n, M.N[j * M.nu + i]); return Number.isFinite(n) ? fromWall(q, ...WALL_SIDES[s].back(u, 0, n + step)) : null; };
  return {
    ground: (s, u) => { let g = NaN; for (const step of [3, 14]) { const p = stand(s, u, step); if (p) { const h = height(p[0], p[2]) - q.Y; g = Number.isFinite(g) ? Math.max(g, h) : h; } } return g; },
    free: (s, u) => { const p = stand(s, u, 34); return !!p && free(p[0], p[2]); },
    road: (s, u) => { const p = stand(s, u, 0); if (!p) return [9e9, -1]; let d = 1e9, r = null; for (const t of roads) { const e = Math.hypot(t[0] - p[0], t[1] - p[2]); if (e < d) { d = e; r = t; } } const o = out(s); return [d, r ? ((r[0] - p[0]) * o[0] + (r[1] - p[2]) * o[1]) / Math.max(1, d) : -1]; },
  };
}
// строки одной фразы вместе: ширина, высота и где каждая. Обычные — одна под другой; столбцы — справа налево, верхом вровень
export function blockOf(rows, h, hand, seed) {
  const H = HANDS[hand], k = h * (H.h || 1); if (H.down) { const T = rows.map(r => tallOf(r, h, hand)), top = Math.max(...T), s = k * 1.32; return { w: k + s * (rows.length - 1), tall: top, at: rows.map((_, i) => [s * (rows.length - 1 - i), top - T[i]]) }; }
  const W = rows.map((r, i) => rowWidth(r, h, hand, seed + i)), w = Math.max(...W), lead = k * WALL.LEAD; return { w, tall: k + lead * (rows.length - 1), at: rows.map((_, i) => [H.serif ? (w - W[i]) / 2 : hh(i, seed, 9) * 0.3 * (w - W[i]), lead * (rows.length - 1 - i)]) };
}
// место для фраз: phrases — [[строка, строка], [строка]] (строки одной фразы стоят одна под другой одной рукой). env: ground(side, u) — земля у стены в мерах стены,
// road(side, u) — [сколько до дороги, косинус угла между «от стены» и «к дороге»], free(side, u) — можно ли встать перед стеной; отдаёт [{ side, rows: [{ text, hand, h, seed, u, v }], a, b, c }]
export function placeWall(maps, phrases, env, fixed = null) {
  const got = [], used = [], done = new Set();
  for (const [side, rows, x, y, h, tilt] of (fixed && fixed.at) || []) {
    const M = maps[side], full = rows.join(' '), hand = handOf(full), H = HANDS[hand], seed = seedOf(full), { w, tall, at } = blockOf(rows, h, hand, seed), u = (side === 'b' ? -x : x) - w / 2, top = y + tall, F = M && (flatAt(M, u - 1, u + w + 1, y - 1, top + 1, 1.2) || planeAt(M, u - 1, u + w + 1, y - 1, top + 1)); if (!F) continue;
    done.add(full); used.push({ side, u0: u - 2, u1: u + w + 2, v0: y - 2, v1: top + 2 }); got.push({ side, a: F.a, b: F.b, c: F.c, d: F.d, um: F.um, M: F.rough ? M : null, mid: u + w / 2, v: y, w, score: 9, rows: rows.map((text, i) => ({ text, hand, h, seed: seed + i, u: u + (rows.length > 1 && !H.down ? 0 : at[i][0]), v: y + at[i][1], tilt: tilt * Math.PI / 180, tu: u + w / 2, tv: y })) });
  }
  // земля, дорога и «можно ли встать» спрашиваются по одному разу на восемь единиц стены
  const memo = new Map(), ask = (k, side, u) => { const q = Math.round(u / 8), key = k + side + q; if (!memo.has(key)) memo.set(key, env[k](side, q * 8)); return memo.get(key); };
  phrases.forEach((rows, pi) => {
    if (done.has(rows.join(' '))) return;
    const hand = handOf(rows[0]), seed = seedOf(rows.join(' ')), H = HANDS[hand], high = /^KILROY/.test(rows[0]), eye = high ? 86 : 21 + Math.min(18, pi * 9); let best = null;
    for (const [fit, floor] of [[flatAt, WALL.LOW], [roughAt, WALL.LOW], [flatAt, 5], [roughAt, 5]]) {   // сперва — ровное место; нет его — по неровному; нет и такого — у самой земли
    for (const h of [1, 0.84, 0.7, 0.56, 0.45].map(k => WALL.H * k)) {
      const { w, tall: hh1, at } = blockOf(rows, h, hand, seed), pad = 1.6;
      for (const [side, M] of Object.entries(maps)) { if (!M) continue; const end = M.u0 + M.nu * CELL;
        for (let u = M.u0 + 2; u + w + pad * 2 <= end; u += h < WALL.H * 0.8 ? CELL : CELL * 3) { const mid = u + pad + w / 2, G = [u + pad, mid, u + pad + w].map(x => ask('ground', side, x)); if (!G.every(Number.isFinite)) continue; const g = Math.max(...G);   // земля — по всей длине строки: на склоне её конец уходил под бугор
          const [far, cos] = ask('road', side, mid), top = cos * 1.5 - (fit === roughAt ? 0.8 : 0) - far / 700 - (side === 'b' ? 0.25 : 0) - (WALL.H - h) * 0.3; if ((best && top <= best.score) || !ask('free', side, mid)) continue;
          for (let up = high ? WALL.REACH : floor; up + hh1 < (high ? WALL.HIGH : WALL.TOP); up += CELL * 1.6) {
            const v = g + up, score = top - Math.abs(up + hh1 / 2 - eye) / 26; if (best && score <= best.score) continue;
            if (used.some(q => q.side === side && u < q.u1 + 6 && u + w + pad * 2 > q.u0 - 6 && v - pad < q.v1 + 3 && v + hh1 + pad > q.v0 - 3)) continue;
            const F = fit(M, u, u + w + pad * 2, v - pad, v + hh1 + pad); if (!F || F.dark > 0.3) continue; const clean = score - F.dark * 1.6; if (best && clean <= best.score) continue;   // по окнам не пишут, пока есть голая стена
            best = { score: clean, cos, side, h, w, u: u + pad, v, F, hand, seed, hh1, pad, at };
          } } }
      if (best && best.cos > 0.3) break;                                     // встало лицом к дороге — мельче не пробуем; спиной к ней — лучше мельче, но на виду
    } if (best && best.cos > 0.3) break; }
    if (!best) return;
    used.push({ side: best.side, u0: best.u - best.pad, u1: best.u + best.w + best.pad, v0: best.v - best.pad, v1: best.v + best.hh1 + best.pad });
    got.push({ side: best.side, a: best.F.a, b: best.F.b, c: best.F.c, d: best.F.d, um: best.F.um, M: best.F.rough ? maps[best.side] : null, mid: best.u + best.w / 2, v: best.v, w: best.w, score: best.score, rows: rows.map((text, i) => ({ text, hand, h: best.h, seed: best.seed + i, u: best.u + best.at[i][0], v: best.v + best.at[i][1] })) });
  });
  return got;
}
// сколько стена выступает в точке (u, v) места; на неровной черта выше своей подложки в семь раз: подложка с соседнего камня иначе её закрывает; фразы в сетку: put(x, y, z) — из мер постройки в мир
// стена ровная — по ней; кладка неровная (M: место задано рукой, баба, башня) — по самому камню под точкой: буква ложится в неё, а не тонет
export function wallAt(p, u, v) {
  const flat = p.a + p.b * u + p.c * v + p.d * (u - p.um) ** 2, M = p.M; if (!M) return flat;
  const i = Math.floor((u - M.u0) / CELL), j = Math.floor((v - M.v0) / CELL); let top = -Infinity; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) if (a >= 0 && b >= 0 && a < M.nu && b < M.nv) { const n = M.N[b * M.nu + a]; if (Number.isFinite(n) && Math.abs(n - flat) < 9) top = Math.max(top, n); }
  return Number.isFinite(top) ? top + 0.7 : flat;                                        // с запасом: меж клетками камень бывает выше, а башня сужается кверху
}
export function writeWall(m, places, put, { strokes = false } = {}) { for (const p of places) { const S = WALL_SIDES[p.side]; for (const r of p.rows) { const c = Math.cos(r.tilt || 0), s = Math.sin(r.tilt || 0); writeRow(m, r.text, (u0, v0, n) => { let u = r.u + u0, v = r.v + v0; if (r.tilt) { const x = u - r.tu, y = v - r.tv; u = r.tu + x * c - y * s; v = r.tv + x * s + y * c; } return put(...S.back(u, v, wallAt(p, u, v) + (p.M ? 7 : 1) * n)); }, r.h, r.hand, { seed: r.seed, fine: p.M ? 1.4 : 0, strokes }); } } return m; }
