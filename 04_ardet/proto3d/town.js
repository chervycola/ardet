// ═══════════════════════════════════════
// МЕСТА ГОРОДКА В ОБЪЁМЕ — этап 1 плана (weave/MODEL_PLAN_2026-12-11.md; слово автора 11.12: «осмысли план работ
// по моделированию надземных локаций и начинай от центра эпохам»). Формы собраны по рисункам игры
// (sprites/locations/canon.js, world/house.js, world/folk.js), в тех же мерах: единица — точка рисунка.
// Оси формы: x — вправо для смотрящего с юга, y — вверх от земли, z — к смотрящему; начало — середина низа места.
// Во сколько раз форма крупнее рисунка и где её упоры — в таблице TOWN_BUILDS (как BUILDS в models.js).
// Краски — канона: камень и дерево тоном, тёплого нет (свечи здесь не горят), киноварь — только там, где она в рисунке.
// ═══════════════════════════════════════
import { TOWN_INK } from './townink.js';
import { C } from './mesh.js';
import { PAINT, paper, bars, skin, rnd, rule, frame } from './ink.js';
import { setType, stack } from './type.js';
import { T, wall, hh, BONE, BONE_D, NIGHT, WOOD, STEEL_D, IRON, RED_S } from './models.js';
import { buildWakeHouse, liveWakeHouse, houseFloor, HOUSE_BLOCKERS, HOUSE_CLEAR, HOUSE_HOLE } from './wakehouse.js';
import { coinAt, coinSpot, COIN, COINS_SHOWN } from './deedfx.js';
import { inBox } from './post.js';
import { boxLetters } from './post_box.js';
import { AIR } from './skyair.js';

const TAU = Math.PI * 2;
export const STONE = (v = 0, more) => T(0.5 + v, more), TURF = T(0.2), MOSS = T(0.3), RUST = T(0.24), DIM = { ...NIGHT, tone: 0.03 };
export const SHADE = { tone: 0, code: C.NIGHT, emis: 0 };                                          // тень: сплошная ночь, свет её не берёт
export const ball = (m, x, y, z, r, ink, n = 8) => m.push().move(x, y, z).lathe([[0, -r], [r * 0.72, -r * 0.7], [r, 0], [r * 0.72, r * 0.7], [0, r]], n, { smooth: true, ...ink }).pop();
// кладка рядами: брус из рядов высотой step; ряды через один темнее, у каждого свой номер — контур ложится по швам
export function courses(m, x0, z0, x1, z1, y0, y1, step, tone, seed = 0, skip = '') {
  for (let y = y0, k = 0; y < y1 - 1e-6; y += step, k++) m.box(x0, y, z0, x1, Math.min(y1, y + step), z1, { ...T(tone + (k % 2 ? -0.06 : 0) + (hh(k, seed, 3) - 0.5) * 0.05), skip: skip + (k ? 'd' : '') });
}
// дуга трубой: от угла a0 до a1 вокруг (cx, cy) в плоскости z; радиус по x и по y
export const arc = (m, cx, cy, rx, ry, a0, a1, z, rad, ink, n = 10) => m.tube(Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z]; }), rad, 4, ink);

// ── КРЕСТ НА ХОЛМЕ ── «Слишком большой для могильного… четыре зарубки. Три перечёркнуты. Одна — нет. Трава у подножия
// вытоптана по кругу. Круг не размыкается». Вкопан глубже, чем нужно кресту; у основания — камни подпорой
export function buildCross(m) {
  const hill = [[21, 0], [17, 1.6], [10, 3.2], [0, 4]], hy = r => { for (let k = 0; k < hill.length - 1; k++) if (r <= hill[k][0] && r >= hill[k + 1][0]) return hill[k][1] + (hill[k + 1][1] - hill[k][1]) * (hill[k][0] - r) / (hill[k][0] - hill[k + 1][0]); return 0; };
  m.lathe(hill, 14, { smooth: true, ...TURF });
  { const id = m.id(), n = 28, P = (a, r) => [Math.sin(a) * r, hy(r) + 0.12, Math.cos(a) * r];     // круг вытоптан — не размыкается
    for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU; m.quad(P(a0, 15), P(a1, 15), P(a1, 13), P(a0, 13), { ...T(0.09), id }); } }
  m.box(-2.5, 3, -1.6, 2.5, 46, 1.6, T(0.25)); m.box(-13.5, 32, -1.4, 13.5, 36, 1.4, T(0.27));   // столб и перекладина, тёсаные
  m.box(-2.5, 46, -1.6, 2.5, 46.4, 1.6, T(0.36));                                             // торец сверху
  for (const z of [1, -1]) for (const [dx, w] of [[-6, 4], [-3, 3], [3, 4], [6, 3]]) m.box(dx - 1, 3.2, z > 0 ? 1.4 : -4, dx - 1 + w, 6.4, z > 0 ? 4 : -1.4, STONE(hh(dx, z, 5) * 0.08 - 0.04));   // подпора
  for (const [fx, h] of [[-9, 4], [-8, 5], [-10, 3]]) { m.tube([[fx, 3, 5.5], [fx + 0.3, 3 + h, 5.7]], 0.2, 3, T(0.16)); m.box(fx - 0.7, 3 + h, 5.2, fx + 1, 3.7 + h, 6.2, T(0.13)); }   // истлевшие цветы
  m.push().move(6.8, 2.8, 6).lathe([[1, 0], [1, 2.6], [0.7, 3]], 6, { smooth: true, cap: 'u', ...BONE_D }).pop(); m.box(6.6, 5.8, 5.8, 7, 6.9, 6.2, NIGHT);   // огарок: фитиль чёрный, огня нет
  m.box(9, 2.4, 4.5, 15, 6.6, 9, STONE(-0.04));                                                 // камень с зарубками
  { const id = m.id(); for (let k = 0; k < 4; k++) { m.box(10 + k * 1.1, 3.6, 9, 10.3 + k * 1.1, 5.8, 9.08, { ...NIGHT, id }); if (k < 3) m.box(9.7 + k * 1.1, 4.5, 9.06, 10.7 + k * 1.1, 4.8, 9.14, { ...NIGHT, id }); } }   // три перечёркнуты
  return m;
}

// ── ДОМ ПРОБУЖДЕНИЯ ── настоящий изнутри: proto3d/wakehouse.js (комната, сени, дверь, вещи, следы в пыли)
// почтовый ящик у дома: столбик, ящик, щель; уголок извещения торчит. Вокруг — письма, что уже дома (post.js inBox; post_box.js)
export function buildMailbox(m, g = () => 0) {
  m.box(-1, 0, -1, 1, 12, 1, T(0.16)); m.box(-5, 11, -2.6, 5, 18, 2.6, T(0.32)); m.box(-5, 18, -2.6, 5, 18.3, 2.6, T(0.44));
  m.box(-3, 14.6, 2.6, 3, 15.4, 2.7, NIGHT); m.box(-2, 14.9, 2.6, 1, 16.3, 2.85, { ...BONE, id: m.id() });
  return boxLetters(m, inBox(), { g });
}

// ── ЗАБРОШЕННАЯ ЦЕРКОВЬ ── фасадом: контрфорсы с пинаклями (правый сломан, верх лежит у подножия), щипец обломан
// наискось — крыши нет; большое стрельчатое окно без стекла, переплёт цел: два ланцета и круг с крестом; портал
// уступами, сквозь него — пол плитами, у дальней стены алтарь с чёрной тетрадью, над ним щель окна апсиды.
// Меры — с рисунка (chPart): середина 52,5; земля 92; средняя стена 61 в ширину; окно — арка 22 от 48 до 87;
// портал — арка 12, пята на 20
const CH = { W: 30.5, D: 84, T: 3, EAVE: 78, STEP: 2.5 };
const chGable = X => 78 + 1.44 * (30.5 - Math.abs(X));                                        // щипец целый
const CH_BRK = [[-5.5, 115], [-3.5, 107], [-1.5, 104], [0.5, 99], [3.5, 97], [7.5, 91], [11.5, 87], [15.5, 88], [18.5, 85], [21.5, 88], [24.5, 91]];   // слом щипца
function chTop(X) {
  let top = chGable(X);
  if (X >= -5.5 && X <= 24.5) for (let i = 0; i + 1 < CH_BRK.length; i++) { const [x0, y0] = CH_BRK[i], [x1, y1] = CH_BRK[i + 1]; if (X >= x0 && X <= x1) top = Math.min(top, y0 + (y1 - y0) * (X - x0) / (x1 - x0)); }
  return top;
}
// стрельчатая арка: полуширина проёма на высоте Y (hw — полуширина, spring — пята); выше вершины — ноль
const lancet = (Y, hw, spring) => (Y <= spring ? hw : Math.max(0, Math.sqrt(Math.max(0, 4 * hw * hw - (Y - spring) * (Y - spring))) - hw));
export function buildChurch(m) {
  const { W, D, T: TH, STEP } = CH, sx = (a, b) => (a < b ? [[a, b]] : []);
  // лицевая стена рядами: в каждом ряду — куски между порталом, окном и краем; сверху — щипец со сломом
  for (let y = 0, k = 0; y < 118; y += STEP, k++) {
    const ym = y + STEP / 2, pw = ym < 31 ? lancet(ym, 6, 20) : 0, ww = ym > 48 && ym < 88 ? lancet(ym, 11, 68) : 0, hole = Math.max(pw, ww);
    let x0 = -W, x1 = W;                                                                        // где стена ещё есть на этой высоте
    if (ym > 78) { while (x0 < 0 && chTop(x0 + 0.6) < ym) x0 += 1.2; while (x1 > x0 && chTop(x1 - 0.6) < ym) x1 -= 1.2; }
    if (x1 - x0 < 1) continue;
    const ink = T(0.52 + (Math.floor(k / 2) % 2 ? -0.05 : 0) + (hh(k, 7, 3) - 0.5) * 0.04, { id: Math.floor(k / 2) % 240 + 2 });
    for (const [a, b] of hole > 0 ? [...sx(x0, Math.min(x1, -hole)), ...sx(Math.max(x0, hole), x1)] : [[x0, x1]]) m.box(a, y, -TH, b, y + STEP, 0, ink);
  }
  // переплёт окна: средник, два ланцета, круг с крестом — камнем посветлее
  { const o = T(0.66, { id: m.id() }), z = -TH / 2;
    m.box(-0.5, 48, z - 0.5, 0.5, 74, z + 0.5, o);
    for (const cx of [-5.5, 5.5]) { arc(m, cx - 4.5, 61, 9, 9, 0, 1.05, z, 0.45, o, 6); arc(m, cx + 4.5, 61, 9, 9, Math.PI, Math.PI - 1.05, z, 0.45, o, 6); }
    arc(m, 0, 77.5, 4.2, 4.2, 0, TAU, z, 0.5, o, 14); m.box(-0.4, 74.5, z - 0.4, 0.4, 80.5, z + 0.4, o); m.box(-3, 77.1, z - 0.4, 3, 77.9, z + 0.4, o);
    m.box(-12, 47, -TH - 0.3, 12, 48, 0.9, T(0.66)); }                                           // подоконник
  // портал уступами и слезник над ним; надпись резьбой — слов не разобрать; баллончиком — киноварью
  for (let k = 1; k <= 3; k++) { const o = T(0.6 - k * 0.07, { id: m.id() }), hw = 6 + 2 * k - 1, z = 0.2 + (3 - k) * 0.5;
    arc(m, -hw, 20, 2 * hw, 2 * hw, 0, Math.PI / 3, z, 0.55, o, 7); arc(m, hw, 20, 2 * hw, 2 * hw, Math.PI, Math.PI * 2 / 3, z, 0.55, o, 7);
    for (const s of [-1, 1]) m.box(s * hw - 0.55, 0, z - 0.55, s * hw + 0.55, 20, z + 0.55, o); }
  { const id = m.id(), at = (u, v, n) => [u, v, 0.8 + n]; m.box(-22.5, 40.4, 0, 22.5, 44.4, 0.8, T(0.6, { id }));      // плита над порталом: резано в камне, полустёрто (looks.js church)
    setType(m, at, 'LASCIATE OGNI SPERANZA', { ...PAINT.black, id }, { face: 'roman', h: 1.9, x: 0, y: 41.5, align: 'c', track: 0.1, way: 'cut', lit: { ...PAINT.white, id }, n: 0.03 });
    const K = skin(m, at), A = m.st8(T(0.6, { id })), R = rnd(66); for (let k = 0; k < 26; k++) { const c = -19 + 38 * R(), w = 0.5 + 1.6 * R() * R(); K.fan(Array.from({ length: 7 }, (_, i) => [c + Math.cos(i / 7 * TAU) * w * (0.6 + 0.6 * R()), 42.4 + (R() - 0.5) * 1.6 + Math.sin(i / 7 * TAU) * 0.55 * (0.6 + 0.6 * R())]), 0.07, A); } }
  TOWN_INK.church(m);
  // боковые стены нефа, дальняя стена с щелью окна апсиды; пол плитами; алтарь с чёрной тетрадью
  for (const s of [-1, 1]) courses(m, s < 0 ? -W : W - TH, -D, s < 0 ? -W + TH : W, -TH, 0, 78, 5, s < 0 ? 0.5 : 0.42, s + 3);
  for (let y = 0, k = 0; y < 70; y += 5, k++) { const o = T(0.44 + (k % 2 ? -0.05 : 0), { id: 100 + k }), slit = y >= 22 && y < 30; for (const [a, b] of slit ? [[-W, -1], [1, W]] : [[-W, W]]) m.box(a, y, -D, b, y + 5, -D + TH, o); }
  m.quad([-W, 0.15, -TH], [W, 0.15, -TH], [W, 0.15, -D], [-W, 0.15, -D], T(0.4));
  { const id = m.id(); for (let z = -TH - 9; z > -D; z -= 9) m.box(-W + TH, 0.15, z - 0.12, W - TH, 0.22, z + 0.12, { ...T(0.24), id }); for (let x = -18; x <= 18; x += 12) m.box(x - 0.12, 0.15, -D + TH, x + 0.12, 0.22, -TH, { ...T(0.24), id }); }
  m.box(-4.5, 0, -D + TH + 1, 4.5, 4, -D + TH + 5, STONE(0.04)); m.box(-1.5, 4, -D + TH + 2, 1.5, 4.5, -D + TH + 4, NIGHT); m.box(1.5, 4, -D + TH + 2, 1.8, 4.4, -D + TH + 4, BONE_D);
  // приделы по бокам — ниже нефа, верх скосом
  for (const s of [-1, 1]) { const xa = s * W, xb = s * (W + 8), o = T(s < 0 ? 0.5 : 0.42);
    m.poly(s < 0 ? [[xb, 0, 0], [xa, 0, 0], [xa, 56, 0], [xb, 51, 0]] : [[xa, 0, 0], [xb, 0, 0], [xb, 51, 0], [xa, 56, 0]], o);
    m.box(Math.min(xa, xb), 0, -D, Math.max(xa, xb), 51, 0, { ...o, tone: o.tone - 0.06, skip: 'f' + (s < 0 ? 'r' : 'l') });
    m.quad(...(s < 0 ? [[xb, 51, 0], [xa, 56, 0], [xa, 56, -D], [xb, 51, -D]] : [[xa, 56, 0], [xb, 51, 0], [xb, 51, -D], [xa, 56, -D]]), T(0.3)); }
  // контрфорсы в три яруса с уступами; левый пинакль цел — шпиль с краббами; правый сломан
  for (const s of [-1, 1]) { const cx = s * 45, tiers = [[0, 30, 6], [30, 58, 5], [58, 92, 4]];
    for (const [y0, y1, hw] of tiers) { courses(m, cx - hw, -hw - 2, cx + hw, hw + 2, y0, y1, 5, s < 0 ? 0.55 : 0.46, s + 5); if (y0) m.taper(cx - hw - 1, -hw - 3, cx + hw + 1, hw + 3, y0 - 1.2, cx - hw, -hw - 2, cx + hw, hw + 2, y0 + 1.2, T(0.62)); }
    if (s < 0) { m.taper(cx - 3.6, -3.6, cx + 3.6, 3.6, 92, cx - 0.1, -0.1, cx + 0.1, 0.1, 117, T(0.52)); for (let y = 95; y < 115; y += 4) { const hw = (117 - y) / 25 * 3.6; m.box(cx - hw - 0.5, y, -0.4, cx - hw, y + 1, 0.4, T(0.5)); m.box(cx + hw, y, -0.4, cx + hw + 0.5, y + 1, 0.4, T(0.3)); } m.box(cx - 0.3, 117, -0.3, cx + 0.3, 119, 0.3, T(0.56)); }
    else { m.taper(cx - 4, -6, cx + 4, 6, 92, cx - 3, -5, cx + 1.5, 4, 95, T(0.3));               // слом
      m.push().move(46, 1.6, 11).rotY(0.5).rotZ(Math.PI / 2 - 0.12); m.taper(-3.2, -3.2, 3.2, 3.2, -8, -0.1, -0.1, 0.1, 0.1, 9, T(0.5)); m.pop(); } }   // верх пинакля лежит у подножия
  for (const s of [-1, 1]) m.taper(s * 30.5 - 1.6, -1.6, s * 30.5 + 1.6, 1.6, 78, s * 30.5 - 0.1, -0.1, s * 30.5 + 0.1, 0.1, 89, T(0.52));   // пинакли у плеч щипца
  // QR-код на правом контрфорсе: краской, клетка за клеткой, по линейке
  { const z = 8.02, id = m.id(); m.box(41.5, 13, 8, 50.5, 22, z, { ...T(0.86), id: m.id() });
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { const fin = (a < 3 && b < 3) || (a > 3 && b < 3) || (a < 3 && b > 3), on = fin ? !(a % 4 === 1 && b % 4 === 1) : hh(a, b, 117) < 0.5; if (on) m.box(42.5 + a, 20 - b, z, 43.5 + a, 21 - b, z + 0.05, { ...NIGHT, id }); } }
  // трещина по левой стене; осыпь у подножия, щебень от щипца — справа у портала; порог
  { const id = m.id(); let cx = -22.5; for (let k = 0; k < 34; k++) { cx += hh(k, 2, 119) < 0.33 ? -1 : hh(k, 2, 119) > 0.7 ? 1 : 0; m.box(cx, 37 - k, 0, cx + 0.7, 38 - k, 0.06, { ...NIGHT, id }); } }
  for (let k = 0; k < 16; k++) { const x = -51 + hh(k, 3, 123) * 102, w = 1 + hh(k, 4, 125) * 3; if (Math.abs(x) < 9) continue; m.box(x, 0, 1 + hh(k, 5, 3) * 5, x + w, 1.4 + hh(k, 6, 3), 3 + hh(k, 5, 3) * 5, STONE(k & 1 ? 0 : -0.1)); }
  for (const [x, y, w] of [[15.5, 3, 4], [19.5, 2, 3], [22.5, 1.4, 5], [27.5, 2, 2]]) m.box(x, 0, 2, x + w, y, 5 + w * 0.4, STONE(0.02));
  m.box(-8, 0, 0, 8, 0.7, 3, T(0.62));
  return m;
}

// днём пустые рамы кладут на пол узор — два ланцета и круг; он ползёт за солнцем и к вечеру доходит до алтаря; ночью
// узора нет (игра: draw_church). u — где солнце: 0 — восход, 1 — закат; свет лежит растром, контура у него нет
export const churchLight = (az, el = 0) => (az === null || az === undefined ? null : { u: Math.max(0, Math.min(1, az / Math.PI)), a: 0.3 + 0.25 * el });
// светит ли солнце в точку пола нефа: крыши нет, тень дают стены (s — на солнце, в осях формы). В тени узор лежит
// растром света; на солнце пол и так светел — там узор ложится сплошной костью, с контуром
export function churchSunlit(x, z, s) {
  if (!s || s[1] <= 0.02) return false;
  const W = CH.W - CH.T, under = (t, top) => t > 0 && t * s[1] < top;
  if (s[0] < -1e-6) { const t = (-W - x) / s[0], zz = z + t * s[2]; if (zz > -CH.D && zz < 0 && under(t, 78)) return false; }
  if (s[0] > 1e-6) { const t = (W - x) / s[0], zz = z + t * s[2]; if (zz > -CH.D && zz < 0 && under(t, 78)) return false; }
  if (s[2] > 1e-6) { const t = (-CH.T - z) / s[2], xx = x + t * s[0], yy = t * s[1]; if (Math.abs(xx) < W && yy < chTop(xx) && !(yy > 48 && yy < 88 && Math.abs(xx) < lancet(yy, 11, 68)) && !(yy < 31 && Math.abs(xx) < lancet(yy, 6, 20))) return false; }
  if (s[2] < -1e-6) { const t = (-CH.D + CH.T - z) / s[2], xx = x + t * s[0]; if (Math.abs(xx) < W && under(t, 70)) return false; }
  return true;
}
// Узор держится на солнце: небо затянуло — он редеет и гаснет; в красный полдень солнце стоит высоко, а узора нет — тени ушли, и свету нечего вырезать (AIR.clear). На светлом
// полу он уходит строками: каждая всё тоньше, между ними — сам пол; в тени — точками
export const churchFade = clear => { const k = Math.max(0, Math.min(1, (clear - 0.3) / 0.6)); return k * k * (3 - 2 * k); };
export function liveChurch(m, tk, E) {
  const L = churchLight(E.az, E.el), k = churchFade(AIR.clear); if (!L || k <= 0.02) return;
  const x = -4 + L.u * 6, z = -14 - L.u * 42, y = 0.3, lit = (px, pz) => churchSunlit(px, pz, E.sun), bone = () => ({ tone: 1, code: C.BONE, emis: 0, id: m.id() }), dim = { tone: 0, code: C.GROUND, emis: L.a * k, id: 0 };
  // пятно: контур или строки поперёк; half(v) — полуширина на расстоянии v от его начала, len — вся длина. У строк контура нет (GROUND со своим светом): тонкую он съел бы
  const lay = (pts, cx, z0, len, half, N) => { if (!lit(cx, z0 - len / 2)) return m.poly(pts, dim); if (k > 0.98) return m.poly(pts, bone()); const o = { tone: 0, code: C.GROUND, emis: 1.4, id: 0 }; for (let i = 0; i < N; i++) { const a = len * (i + 0.5 - k * 0.45) / N, b = len * (i + 0.5 + k * 0.45) / N, p = half(a), q = half(b); m.quad([cx - p, y, z0 - a], [cx + p, y, z0 - a], [cx + q, y, z0 - b], [cx - q, y, z0 - b], o); } };
  for (const sx of [-3.2, 3.2]) lay([[x + sx - 2, y, z], [x + sx + 2, y, z], [x + sx + 2, y, z - 8.5], [x + sx, y, z - 12], [x + sx - 2, y, z - 8.5]], x + sx, z, 12, v => 2 * Math.min(1, (12 - v) / 3.5), 16);   // два ланцета — остриём к алтарю
  lay(m.ring(12, y, 2.6).map(p => [x + p[0], y, z - 16.5 + p[2]]), x, z - 13.9, 5.2, v => Math.sqrt(Math.max(0, 2.6 * 2.6 - (v - 2.6) ** 2)), 7);                                              // круг
}

// ── ТЕАТР ТЕНЕЙ ── в холме вырезан зал: ярусы дугами спускаются к маленькой круглой сцене. На сцене четыре силуэта:
// один смеётся, один горит (тенью), один сидит, один молчит. В зале один зритель. У входа — афиша: название стёрто,
// в углу штамп. Перед сценой гардероб: одно пальто, тяжёлое. Сцена — на десять точек за линией места
const TH = { Z: -10, tiers: 6, R0: 15, DR: 4.4, H0: 2.5, DH: 3.0, STAGE: 12 };
const thP = (a, r, y) => [Math.cos(a) * r, y, TH.Z - Math.sin(a) * r];                           // a: 0 — восток, π/2 — север (вглубь), π — запад
// труппа теней и глаза зрителя — то, что в театре движется. turn — чей черёд: 0 смеётся (трясётся), 1 горит (язык выше),
// 2 сидит (кивает), 3 молчит (не шелохнётся); −1 — все замерли, как в неподвижной форме. Тени плоские, сплошной ночью
function troupe(m, turn, tk, eyes) {
  const hOf = k => TH.H0 + TH.DH * k;
  m.push().move(0, 2.6, TH.Z);
  const sh = (x, z, fn) => { m.push().move(x, 0, z); fn({ ...SHADE, id: m.id() }); m.pop(); };
  const man = (o, head = 0, up = 0) => { m.box(1 + head, 6 + up, -0.15, 2 + head, 7 + up, 0.15, o); m.box(0, 3 + up, -0.15, 3, 6 + up, 0.15, o); m.box(1, 2, -0.15, 2, 3 + up, 0.15, o); m.box(0, 0, -0.15, 1, 2, 0.15, o); m.box(2, 0, -0.15, 3, 2, 0.15, o); };
  { const act = turn === 0, b = act && (tk >> 3) & 1 ? 0.5 : 0; sh(-10.5, 1, o => { man(o, turn < 0 || act ? -1 : 0, b); m.box(3, 3 + b, -0.15, 4, 4 + b, 0.15, o); }); }   // смеётся: голова назад, рука на животе
  { const f = turn < 0 ? 2 : turn === 1 ? 2 + ((tk >> 4) & 1) : (tk >> 5) & 1; sh(-4.5, 0, o => { man(o); m.box(1, 7, -0.15, 2, 8 + f, 0.15, o); m.box(0, 7, -0.15, 1, 7.5 + (f >> 1), 0.15, o); if (f > 1) m.box(2, 8, -0.15, 3, 10, 0.15, o); }); }   // горит — тенью
  { const n = turn === 2 && (tk >> 5) & 1 ? 0.6 : 0; sh(1.5, 0, o => { m.box(-1, 0, -1, 2, 2, 1, T(0.3)); m.box(1 + n, 6, -0.15, 2 + n, 7, 0.15, o); m.box(0, 3, -0.15, 3, 6, 0.15, o); m.box(3, 2, -0.15, 5, 3, 0.15, o); m.box(4, 0, -0.15, 5, 2, 0.15, o); }); }   // сидит на камне; в свой черёд кивает
  sh(8.5, 1, o => { man(o); m.box(-1, 5, -0.15, 0, 6, 0.15, o); m.box(0, 6, -0.15, 1, 7, 0.15, o); });                                 // молчит: рука у рта
  m.pop();
  if (eyes) { const p = thP(0.3 * Math.PI, TH.R0 + TH.DR * 3.5, hOf(3)); m.push().move(p[0], p[1], p[2]).rotY(-0.5); m.box(-0.9, 4, 0.8, -0.4, 4.5, 0.86, { ...BONE, id: m.id() }); m.box(0.4, 4, 0.8, 0.9, 4.5, 0.86, { ...BONE, id: m.id() }); m.pop(); }
}
// представление: смех, огонь, сидит, тишина — по очереди; каждый круг чуть короче прежнего, но не короче четырёх секунд
// (игра: SHOW в sprites/locations/canon.js — начинается с сорок седьмого круга)
export function showTurn(tk) {
  const len = k => Math.max(240, Math.floor(1440 * Math.pow(0.985, k - 47)));
  let t = Math.max(0, tk), k = 47; while (t >= len(k) && k < 4000) { t -= len(k); k++; }
  return { turn: Math.min(3, Math.floor(t / len(k) * 4)), k };
}
// зритель моргает; изредка, на восемь секунд из двух минут, — часто (в игре у глаз тогда светится третьей краской; её здесь нет)
export const viewerEyes = tk => { const t = Math.max(0, tk); return t % 7200 < 480 ? t % 50 >= 6 : t % 230 >= 7; };
export function liveTheater(m, tk) { troupe(m, showTurn(tk).turn, Math.max(0, Math.floor(tk)), viewerEyes(tk)); }
export function buildTheater(m, g, opt = {}) {
  const { tiers, R0, DR, H0, DH } = TH, SEG = 16, hOf = k => (k < 0 ? 0 : H0 + DH * k), rTop = R0 + DR * tiers, hTop = hOf(tiers - 1);
  // ярусы: скамьи камнем блоками — подступёнок и сиденье; где-то блок выпал до земли; два прохода лесенками
  for (let k = 0; k < tiers; k++) { const r0 = R0 + DR * k, r1 = r0 + DR, h = hOf(k), hp = hOf(k - 1);
    for (let s = 0; s < SEG; s++) { const a0 = s / SEG * Math.PI, a1 = (s + 1) / SEG * Math.PI, gone = hh(s, k, 363) < 0.06, aisle = s === 5 || s === 10;
      const lit = (a0 + a1) / 2 > Math.PI / 2, id = m.id();                                    // левая половина смотрит от света
      if (gone) { m.quad(thP(a0, r0, hp), thP(a0, r1, hp + 0.4), thP(a1, r1, hp + 0.4), thP(a1, r0, hp), { ...T(0.2), id }); continue; }
      m.quad(thP(a1, r0, hp), thP(a0, r0, hp), thP(a0, r0, h), thP(a1, r0, h), T(aisle ? 0.5 : lit ? 0.24 : 0.36, { id }));
      m.quad(thP(a0, r0, h), thP(a0, r1, h), thP(a1, r1, h), thP(a1, r0, h), T(aisle ? 0.66 : 0.52 + (hh(s, k, 365) < 0.3 ? 0.1 : 0), { id }));
      if (aisle) { const hm = (h + hp) / 2, rm = r0 - DR * 0.5; m.quad(thP(a1, rm, hp), thP(a0, rm, hp), thP(a0, rm, hm), thP(a1, rm, hm), T(0.4, { id })); m.quad(thP(a0, rm, hm), thP(a0, r0, hm), thP(a1, r0, hm), thP(a1, rm, hm), T(0.6, { id })); }   // ступень прохода
      if (hh(s, k, 31) < 0.06 + 0.05 * k) m.quad(thP(a0, r0 + 0.2, h + 0.06), thP(a0, r0 + 1.6, h + 0.06), thP(a1, r0 + 1.6, h + 0.06), thP(a1, r0 + 0.2, h + 0.06), { ...MOSS, id });   // мох гуще кверху
    }
    m.quad(thP(0, r0, 0), thP(0, r1, 0), thP(0, r1, h), thP(0, r0, h), T(0.4)); m.quad(thP(Math.PI, r1, 0), thP(Math.PI, r0, 0), thP(Math.PI, r0, h), thP(Math.PI, r1, h), T(0.62));   // торцы ярусов
  }
  // холм: гребень за верхним ярусом и наружный скат; у концов дуги сходит на нет
  { const prof = [[rTop, hTop], [rTop + 3, hTop + 4.5], [rTop + 6, hTop + 6], [rTop + 10, hTop + 2], [rTop + 14, 9], [rTop + 18, 0]], N = 22, WRAP = 0.3, A0 = -WRAP, A1 = Math.PI + WRAP, id = m.id();
    const f = a => (a < 0 ? Math.max(0, 1 + a / WRAP) : a > Math.PI ? Math.max(0, 1 - (a - Math.PI) / WRAP) : 1), sm = v => v * v * (3 - 2 * v);
    const Q = (a, j) => { const [r, y] = prof[j], k = sm(f(a)); return thP(a, j === 0 && k < 1 ? R0 + (r - R0) * k : r, y * k); };
    for (let s = 0; s < N; s++) { const a0 = A0 + (A1 - A0) * s / N, a1 = A0 + (A1 - A0) * (s + 1) / N;
      for (let j = 0; j < prof.length - 1; j++) m.quad(Q(a0, j), Q(a0, j + 1), Q(a1, j + 1), Q(a1, j), { ...T(j < 2 ? 0.24 : 0.17 + (hh(s, j, 361) - 0.5) * 0.04), id });
      if (a0 < 0 || a1 > Math.PI) m.tri(thP(a0, R0, 0), Q(a0, 0), Q(a1, 0), { ...T(0.2), id }); }                                           // щёки холма у концов дуги
    for (let s = 0; s < N; s += 2) { const a = A0 + (A1 - A0) * (s + 0.5) / N, p = Q(a, 2); if (f(a) > 0.6) m.box(p[0] - 0.3, p[1], p[2] - 0.3, p[0] + 0.3, p[1] + 1.6 + hh(s, 1, 5), p[2] + 0.3, T(0.26)); } }   // трава торчком по гребню
  // круглая сцена: плиты кругом, лицевая сторона кладкой; трещина поперёк
  m.push().move(0, 0, TH.Z); m.lathe([[TH.STAGE, 0], [TH.STAGE, 2.6]], 16, { inks: k => T(k % 4 === 3 ? 0.3 : 0.44) }); m.poly(m.ring(16, 2.6, TH.STAGE), T(0.6));
  { const id = m.id(); for (let k = 0; k < 5; k++) m.box(-6 + k * 3, 2.6, (k & 1) - 0.3, -5.2 + k * 3, 2.66, (k & 1) + 0.3, { ...T(0.3), id }); }
  m.pop();
  // зритель: один, на четвёртом ярусе у прохода — голова, плечи, колени; глаза светлые (моргает — в живой части)
  { const p = thP(0.3 * Math.PI, R0 + DR * 3.5, hOf(3)), o = { ...SHADE, id: m.id() }; m.push().move(p[0], p[1], p[2]).rotY(-0.5);
    m.box(-1.5, 0, -0.8, 1.5, 3, 0.8, o); m.box(-1.5, 3, -0.8, 1.5, 5, 0.8, o); m.box(-1.6, 0, 0.8, 1.6, 1.6, 2.2, o); m.pop(); }
  // четыре тени на сцене и глаза зрителя — то, что здесь движется: в неподвижной форме все замерли
  if (!opt.live) troupe(m, -1, 0, true);
  // гардероб перед сценой: вешалка, одно пальто — тяжёлое; номерок; стойка, на ней книга выдачи раскрыта
  { const gx = 20, gz = -3; m.box(gx - 0.4, 0, gz - 0.4, gx + 0.4, 15, gz + 0.4, T(0.14)); m.box(gx - 2.5, 14.3, gz - 0.4, gx + 2.5, 15, gz + 0.4, T(0.16)); m.box(gx - 2.5, 0, gz - 1.5, gx + 2.5, 0.6, gz + 1.5, T(0.14));
    m.taper(gx - 3.4, gz - 1.1, gx + 1.2, gz + 1.4, 5, gx - 3, gz - 0.9, gx + 1, gz + 1.2, 14, T(0.17)); m.box(gx - 2.4, 13.2, gz + 1.2, gx - 0.2, 14, gz + 1.5, T(0.66)); m.box(gx + 1.1, 11.4, gz + 0.4, gx + 1.8, 13.2, gz + 0.9, { ...BONE, id: m.id() });
    m.box(gx + 4, 0, gz - 1.5, gx + 10, 5.4, gz + 1.5, T(0.16)); m.box(gx + 4, 5.4, gz - 1.7, gx + 10, 6, gz + 1.7, T(0.22)); m.box(gx + 4.6, 6, gz - 1.2, gx + 9.4, 6.5, gz + 1.2, { ...BONE, id: m.id() }); m.box(gx + 6.9, 6, gz - 1.2, gx + 7.1, 6.6, gz + 1.2, T(0.5)); }
  // афиша у входа: название стёрто, строки, полоска наклеена поверх; в углу — штамп
  { const z = -1; for (const x of [-26.5, -13]) m.box(x - 0.4, 0, z - 0.4, x + 0.4, 12, z + 0.4, T(0.14));
    m.box(-28, 6.2, z - 0.5, -11.5, 29, z + 0.3, T(0.2)); const at = (u, v, n) => [-27 + u, 10 + v, z + 0.3 + n], id = m.id(), S = paper(m, at, { x: 0.5, y: 0.4, w: 13.5, h: 17.6, seed: 202, torn: 0.4, rot: 0.01, o: { ...PAINT.paper, id }, miss: 'ne', part: 0.12 }), o = { ...PAINT.black, id };
    frame(m, S, o, 0.6, 0.6, 12.3, 16.4, 0.2); { const K = skin(m, S), A = m.st8({ ...PAINT.old, id }), R = rnd(9); for (let k = 0; k < 60; k++) K.bit(1.8 + 10 * R(), 12.6 + 2.6 * R(), 0.5 + 1.2 * R(), 0.12 + 0.2 * R(), 0.03, A); }        // название стёрто
    rule(m, S, o, 2, 11.6, 11.6, 11.6, 0.16); const y = stack(m, S, o, { x: 1.4, y: 10.8, w: 10.8, gap: 0.5 }, [['...каждый вечер.', 'book', 1.25], ['и ещё', 'book', 1.05], ['бесчисленное', 'fat', 1.5, { fit: true }], ['число раз.', 'book', 1.25]]); rule(m, S, o, 2, y, 11.6, y, 0.16); bars(m, S, o, { x: 1.8, y: y - 1, w: 10, rows: 2, seed: 5 });
    TOWN_INK.theater(m, { S, id });
    { const q = m.id(), Z = paper(m, S, { x: -1.2, y: 1.1, w: 14.6, h: 2.6, seed: 203, torn: 0.3, rot: 0.05, n: 0.08, o: { ...PAINT.white, id: q } }); setType(m, Z, 'актуально', { ...PAINT.red, id: q }, { face: 'poster', h: 1.35, x: 7.3, y: 0.7, align: 'c', n: 0.02, track: 0.06 }); } }
  return m;
}

// ── ПАЛАТКА СТАРЦА ── «Брезент на арматуре… На полу — 9 жизней кота, записанных столбиком. 8 зачёркнуты. У входа —
// блюдце. Внутри — книги. Стопками, по возрасту». Каркас — пять дуг арматуры по длине; брезент провисает меж дуг;
// полог откинут и привязан к левой стойке; под свесом сохнут травы. Длинная сторона открыта к улице; Старец — внутри
export const TENT = { W: 30, D: 28, EAVE: 39, RIDGE: 51, RIBS: [-30, -15, 0, 15, 30] };
export function buildTent(m) {
  const { W, D, EAVE, RIDGE, RIBS } = TENT, prof = [[1, EAVE], [-3, EAVE + 6.5], [-9, RIDGE], [-17, RIDGE - 2], [-24, EAVE + 2], [-D, EAVE - 6], [-D, 0]];   // [z, y] дуги: свес спереди, конёк, спина до земли
  const canvas = T(0.3), inside = T(0.12);
  for (const x of RIBS) m.tube(prof.map(([z, y]) => [x, y, z]), 0.35, 4, RUST);                 // дуги арматуры, ржа
  // брезент: между дугами провисает (крыша — вниз, спина — внутрь); изнанка темнее; заплаты; торцы — левый на свету
  for (let r = 0; r < RIBS.length - 1; r++) { const xa = RIBS[r], xb = RIBS[r + 1], NS = 4, sag = u => Math.sin(Math.PI * u) * 1.5;
    const pt = (i, u) => { const [z, y] = prof[i], x = xa + (xb - xa) * u; return i >= 5 ? [x, y, z + sag(u) * 0.5] : [x, y - sag(u) * (i === 0 ? 0.6 : 1), z]; };
    for (let s = 0; s < NS; s++) { const u0 = s / NS, u1 = (s + 1) / NS, id = m.id(), tone = 0.3 + (r === 0 ? 0.06 : r === 3 ? -0.06 : 0) - Math.sin(Math.PI * (u0 + u1) / 2) * 0.06;
      for (let j = 0; j < prof.length - 1; j++) { const A = pt(j, u0), B = pt(j, u1), Cc = pt(j + 1, u1), Dd = pt(j + 1, u0); m.quad(A, B, Cc, Dd, T(tone, { id })); m.quad(B, A, Dd, Cc, { ...inside, id }); } } }
  for (const [x0, y0, w, h] of [[-16.5, 44.6, 5, 4], [3.5, 46.5, 6, 4], [15.5, 44, 4, 5]]) m.box(x0, y0, -5.4 - h, x0 + w, y0 + 0.5, -5.4, T(x0 > 8 ? 0.16 : 0.2));
  { const P = x => [[x, 0, 1], [x, EAVE, 1], [x, EAVE + 6.5, -3], [x, RIDGE, -9], [x, RIDGE - 2, -17], [x, EAVE + 2, -24], [x, EAVE - 6, -D], [x, 0, -D]];
    m.poly(P(-W), T(0.34)); m.poly(P(-W + 0.1).reverse(), inside); m.poly(P(W).reverse(), T(0.22)); m.poly(P(W - 0.1), inside); }
  for (const s of [-1, 1]) { m.box(s * 29 - 0.5, 0, 0.5, s * 29 + 0.5, EAVE + 1, 1.5, RUST); m.tube([[s * 29, EAVE, 1], [s * 38, 1.5, 3]], 0.16, 3, T(0.7)); m.box(s * 38 - 0.5, 0, 2.5, s * 38 + 0.5, 2.6, 3.5, T(0.2)); }   // стойки, растяжки, колышки
  for (let y = 16; y < EAVE; y += 3) { const w = 1 + (y - 16) * 0.16; m.box(-28.4, y, 0.2, -28.4 + w, y + 3, 0.8, T(0.3 - ((y / 3) & 1) * 0.06)); } m.box(-29.6, 24, 0.9, -26, 24.8, 1.2, T(0.7));   // полог откинут, привязан
  TOWN_INK.tent(m, TENT);
  m.tube([[-19.5, EAVE - 1.5, 0.6], [20.5, EAVE - 2.4, 0.6]], 0.14, 3, T(0.24));                 // бечёвка с травами
  for (let k = 0; k < 6; k++) { const hx = -18.5 + k * 7 + (k > 2 ? 2 : 0), L = 3 + (k & 1), y = EAVE - 1.6 - k * 0.15; m.box(hx - 1, y - 2 - L, 0.2, hx + 1.2, y - 2, 1, T(k % 3 ? 0.22 : 0.16)); m.box(hx - 0.15, y - 2, 0.5, hx + 0.15, y, 0.7, T(0.6)); }
  m.quad([-W, 0.12, 1], [W, 0.12, 1], [W, 0.12, -D], [-W, 0.12, -D], T(0.17));                   // пол
  // две стопки книг у задней стенки — по возрасту: внизу пласты, выше глина, свиток, кожа, переплёт, бумага; номера на корешках
  for (const [bx, n] of [[8, 9], [18, 7]]) for (let k = 0; k < n; k++) { const w = 6 - k * 0.28, y = k * 1.55; m.box(bx - w / 2, y, -D + 2, bx + w / 2, y + 1.5, -D + 7.5 - k * 0.2, T([0.3, 0.34, 0.42, 0.24, 0.2, 0.5, 0.62, 0.7, 0.78][k] || 0.5)); m.box(bx - 0.5, y + 0.4, -D + 7.5 - k * 0.2, bx + 0.5, y + 1, -D + 7.56 - k * 0.2, { ...BONE_D, id: m.id() }); }
  // девять жизней кота столбиком на полу: восемь зачёркнуты, девятая цела
  { const id = m.id(); for (let k = 0; k < 9; k++) { const z = -1.5 - k * 1.1, x0 = -23 + (k & 1) * 0.6; k < 8 ? m.box(x0 - 1, 0.13, z - 0.2, x0 + 3.4, 0.2, z + 0.2, { ...NIGHT, id }) : m.box(x0, 0.13, z - 0.2, x0 + 3, 0.2, z + 0.2, { ...BONE, id: m.id() }); } }
  m.push().move(14.5, 0.1, 5).lathe([[2.6, 0], [2.9, 0.7], [2.2, 0.75]], 8, { ...T(0.56) }); m.poly(m.ring(8, 0.7, 2.2), { ...BONE, id: m.id() }); m.pop();   // блюдце у входа — молоко свежее
  return m;
}

// ── РАДИОВЫШКА ── «Ржавая конструкция. Красный огонь на верхушке мигает одиннадцать лет подряд. У основания — стопка
// дисков. Каждый следующий тоньше предыдущего. Последний — прозрачный». Мачта решёткой, сужается к верху (125 в высоту,
// полуширина от 16 у земли до 3 наверху), пояса через двенадцать, раскосы крестом, панели антенн, лестница, шкаф
// с решёткой динамика, растяжки в землю. Огонь на верхушке — живой, отдельно (radioLight)
export const RADIO = { H: 125, Z: -16, hw: y => 3 + (125 - y) / 125 * 13 };
export function buildRadio(m) {
  const { H, Z, hw } = RADIO, leg = T(0.2), id = m.id();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { m.tube([[sx * hw(0), 0, Z + sz * hw(0)], [sx * hw(H), H, Z + sz * hw(H)]], 0.55, 4, { ...leg, id }); m.box(sx * 16 - 3, 0, Z + sz * 16 - 3, sx * 16 + 3, 1.6, Z + sz * 16 + 3, T(0.42)); }   // ноги, башмаки
  const belts = []; for (let y = 115; y > 0; y -= 12) belts.push(y); belts.push(0.8);
  for (let b = 0; b < belts.length; b++) { const y = belts[b], w = hw(y), C4 = [[-w, -w], [w, -w], [w, w], [-w, w]];
    if (b < belts.length - 1) for (let k = 0; k < 4; k++) m.tube([[C4[k][0], y, Z + C4[k][1]], [C4[(k + 1) % 4][0], y, Z + C4[(k + 1) % 4][1]]], 0.4, 3, { ...leg, id });   // пояса
    if (b) { const y1 = belts[b - 1], w1 = hw(y1), U4 = [[-w1, -w1], [w1, -w1], [w1, w1], [-w1, w1]];                                       // раскосы крестом
      for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; m.tube([[C4[k][0], y, Z + C4[k][1]], [U4[k2][0], y1, Z + U4[k2][1]]], 0.22, 3, T(0.3, { id })); m.tube([[C4[k2][0], y, Z + C4[k2][1]], [U4[k][0], y1, Z + U4[k][1]]], 0.22, 3, T(0.14, { id })); } } }
  { const lid = m.id(); for (let y = 3; y < 119; y += 3) { const w = hw(y); m.box(-2 - w * 0.2, y, Z + w, 1 - w * 0.2, y + 0.4, Z + w + 0.4, T(0.3, { id: lid })); } }   // лестница
  for (const [x, yb, h] of [[2, 100, 9], [-8, 77, 8], [3, 50, 7]]) { const w = hw(yb); m.box(x, yb, Z + w + 0.4, x + 4, yb + h, Z + w + 1.6, T(0.72)); m.box(x + 3, yb, Z + w + 0.4, x + 4, yb + h, Z + w + 1.6, T(0.4)); }   // панели антенн
  m.box(-2.5, H, Z - 2.5, 2.5, H + 4, Z + 2.5, T(0.24)); m.box(-0.4, H + 4, Z - 0.4, 0.4, H + 8, Z + 0.4, T(0.6));   // колпак огня, громоотвод
  m.box(6, 0, Z + 17, 17, 13, Z + 23, T(0.26)); { const gid = m.id(); for (let k = 0; k < 12; k++) m.box(8 + (k % 4) * 2, 7 + (k >> 2) * 2, Z + 23, 9 + (k % 4) * 2, 8 + (k >> 2) * 2, Z + 23.06, { ...NIGHT, id: gid }); }   // шкаф с решёткой динамика
  for (const [ax, by] of [[-27, 103], [27, 103], [-21, 67], [21, 67]]) { const w = hw(by) * Math.sign(ax); m.tube([[w, by, Z], [ax, 0.5, Z]], 0.14, 3, T(0.3)); m.box(ax - 1.5, 0, Z - 1, ax + 1.5, 1, Z + 1, T(0.14)); }   // растяжки, якоря
  // стопка дисков: каждый следующий тоньше; последний — прозрачный: одна кромка
  m.push().move(-11.5, 0, Z + 21); let y = 0; for (const [th, tone] of [[2, 0.2], [2, 0.34], [1, 0.26], [1, 0.4]]) { m.lathe([[4.5, y], [4.5, y + th]], 10, { smooth: true, cap: 'u', ...T(tone) }); y += th; }
  m.push().move(1.2, 0, 0); TOWN_INK.disc(m); m.pop(); m.pop();
  m.box(-5, 0, Z + 19, -1, 2, Z + 21.5, T(0.08)); m.box(-4, 2, Z + 19.6, -2, 2.06, Z + 21, T(0.5, { id: m.id() }));   // телефон у основания: лента едет сама
  return m;
}
// телефон у основания: лента едет сама — светлая метка идёт по экрану, шаг за шагом (игра: мигает раз в четверть секунды)
export const phoneSlot = tk => Math.floor(Math.max(0, tk) / 16) % 4;
export function liveRadioPhone(m, tk) { const x = -4 + phoneSlot(tk) * 0.5; m.box(x, 2.06, RADIO.Z + 19.8, x + 0.4, 2.1, RADIO.Z + 20.8, { ...BONE, id: m.id() }); }
// красный огонь на верхушке: «мигает одиннадцать лет подряд» — горит пятьдесят шагов из ста двадцати, как в игре
export function radioLight(m, tk) {
  const on = ((tk % 120) + 120) % 120 < 50, { H, Z } = RADIO;
  m.box(-1.5, H + 1, Z + 2.5, 1.5, H + 3, Z + 2.9, on ? { ...RED_S, emis: 2, id: m.id() } : { ...T(0.12), id: m.id() });
  return m;
}

// ── ВРАТА ── «Открыты всегда; створки вросли; за ними небо едва теплеет». Каменные пилоны рядами, капители, шары;
// кованая арка, на ней — табличка без слов: должность значится до сих пор. Створки распахнуты наружу и вросли, сквозь
// левую проросло деревце. У правого пилона — будка привратника: дверь настежь, внутри никого, табурет.
// Сразу за порогом — первое блюдце молока
export function buildGates(m) {
  for (const px of [-16, 16]) {                                                                 // пилоны: цоколь, ствол рядами, капитель, шар
    m.box(px - 5, 0, -5, px + 5, 5, 5, T(0.36)); courses(m, px - 4, -4, px + 4, 4, 5, 48, 4, 0.5, px);
    m.box(px - 5, 48, -5, px + 5, 51, 5, T(0.62)); ball(m, px, 53.4, 0, 2.4, STONE(0.06));
    for (let k = 0; k < 5; k++) if (hh(px, k, 7) < 0.5) m.box(px - 4 + hh(px, k, 9) * 7, 8 + hh(px, k, 11) * 30, 4, px - 3.2 + hh(px, k, 9) * 7, 8.8 + hh(px, k, 11) * 30, 4.06, MOSS); }
  { const o = T(0.12, { id: m.id() });                                                          // кованая арка: дуга двойной полосой, стойки; завитки у пилонов
    arc(m, 0, 47, 12, 5, 0, Math.PI, 0, 0.3, o, 12); arc(m, 0, 44, 12, 5, 0, Math.PI, 0, 0.3, o, 12);
    for (let i = 2; i <= 22; i += 4) { const a = i / 24 * Math.PI, x = -Math.cos(a) * 12, y = Math.sin(a) * 5; m.tube([[x, 44 + y, 0], [x, 47 + y, 0]], 0.22, 3, o); }
    for (const s of [-1, 1]) arc(m, s * 9.6, 45.2, 1.2, 1.2, 0, TAU * 0.8, 0, 0.2, o, 8); }
  m.box(-4, 42, -0.4, 4, 47, 0.4, T(0.18)); m.box(-3, 43, 0.4, 3, 46, 0.46, { ...T(0.74), id: m.id() });   // табличка без слов
  // створки распахнуты наружу, наискось к идущему; вросли: дёрн по низу, вьюн по прутьям
  for (const s of [-1, 1]) { const hx = s * 21, a = 0.95, dx = s * Math.cos(a), dz = Math.sin(a), o = T(0.13, { id: m.id() });
    for (let k = 0; k < 6; k++) { const t = k * 2 + 1, x = hx + dx * t, z = 3 + dz * t; m.tube([[x, -1, z], [x, 42, z]], 0.25, 3, o); m.tri([x - 0.5, 42, z], [x + 0.5, 42, z], [x, 44.5, z], { ...T(0.5), id: o.id }); }
    for (const ry of [8, 24, 40]) m.tube([[hx, ry, 3], [hx + dx * 12, ry, 3 + dz * 12]], 0.22, 3, o);
    { const id = m.id(); for (let k = 0; k < 7; k++) { const t = k * 1.9, h = 2 + hh(k, s, 13) * 4; m.box(hx + dx * t - 0.9, 0, 3 + dz * t - 0.9, hx + dx * t + 0.9, h, 3 + dz * t + 0.9, { ...T(k % 3 ? 0.22 : 0.16), id }); } }
    { const id = m.id(); for (let k = 0; k < 12; k++) { const t = 2 + k * 0.8 + Math.sin(k * 1.3) * 1.5; m.box(hx + dx * t - 0.4, 6 + k * 3, 3 + dz * t - 0.4, hx + dx * t + 0.4, 6.9 + k * 3, 3 + dz * t + 0.4, { ...T(k % 4 ? 0.3 : 0.4), id }); } } }
  m.tube([[-27, 0, 9], [-27.3, 12, 9.2], [-26.6, 21, 9]], 0.4, 4, WOOD); ball(m, -27, 23.5, 9, 3.2, T(0.26), 6); ball(m, -25, 21.5, 8, 2, T(0.32), 5);   // деревце сквозь левую створку
  TOWN_INK.gates(m);
  // порог и плиты дорожки за ним; первое блюдце молока
  m.box(-12, 0, -1.5, 12, 0.7, 1.5, T(0.5)); for (const z of [-9, -16, -23, -30]) m.box(-5, 0, z - 2, 5, 0.4, z + 2, T(0.4 + hh(z, 1, 3) * 0.1));
  m.push().move(2.5, 0.1, -4.5).lathe([[2.8, 0], [3.2, 0.7], [2.4, 0.75]], 8, { ...T(0.56) }); m.poly(m.ring(8, 0.7, 2.4), { ...BONE, id: m.id() }); m.pop();
  // будка привратника: дверь настежь, внутри пусто, табурет; табличка; крючок — ключа нет
  { const x0 = 26, x1 = 38, D = 11; wall(m, x0, x1, 0, 22, 0, [{ x0: 29, x1: 35, y0: 0, y1: 16, depth: D - 0.6, back: T(0.1), jamb: T(0.14) }], T(0.5));
    m.box(x0, 0, -D, x1, 22, 0, { ...T(0.42), skip: 'f' }); m.taper(x0 - 1, -D - 1, x1 + 1, 1, 22, 31.5, -D / 2 - 0.3, 32.5, -D / 2 + 0.3, 29, T(0.2));
    m.box(30, 0, -5, 33, 4.6, -2.6, T(0.24)); m.push().move(35, 0, 0).rotY(-1.15); m.box(0, 0, 0, 3.4, 15, 0.4, WOOD); m.pop();        // табурет; дверь настежь
    m.box(28, 18, 0, 34, 20, 0.2, { ...T(0.74), id: m.id() }); m.box(27, 12, 0, 27.3, 14.4, 0.5, T(0.14)); }
  return m;
}

// ── РАЗБИТЫЙ ФОНТАН ── «Каменная чаша с отбитыми фигурами. Вместо воды — зеленоватая жижа. Статуя ангела без головы.
// На постаменте: „ПОМНИ“. Рядом — крысиный скелет в миниатюрной докторской шапочке». Очередь мелом по кругу — замкнута;
// монеты на дне лицом вверх. Чаша — на шестнадцать точек за линией места
// жижа дышит: пузырь раз в пять секунд — вздувается, лопается; место всякий раз чуть другое
// (жижа — овал вокруг столба; пузырь встаёт перед столбом, со стороны идущего с юга)
export function fountainBubble(tk) { const t = Math.max(0, tk), b = t % 300; if (b >= 40) return null; const n = Math.floor(t / 300), k = b / 40; return { x: -5 + (n % 6) * 2, z: -16 + 5.5 + ((n * 7) % 5 - 2) * 0.9, y: 2.06 + k * 0.5, r: k > 0.6 ? 0.75 : 0.5, pop: k >= 0.8 }; }
const segNear = (ax, az, bx, bz, px, pz) => { const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1, k = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / L)); return Math.hypot(ax + vx * k - px, az + vz * k - pz); };   // от точки до отрезка
export function liveFountain(m, tk, E = {}) { const b = fountainBubble(tk); if (b) ball(m, b.x, b.y, b.z, b.r, T(b.pop ? 0.24 : 0.5, { id: m.id() }), 6); fountainCoins(m, E); }
// брошенные монеты (дело «МОНЕТА», deeds.js): «звякает о сухое дно и ложится к остальным. Монет много, все лежат лицом
// вверх». Лежат все брошенные (до сорока — у сухого края, где лежат прежние); последняя летит от руки, крутится на ребре
// и ложится (deedfx.js coinAt — в такт со звоном, undersound.js coin)
// места брошенных монет — не на лежащих (14 монет рисунка и прежние брошенные: ближе 1,2 — проба дальше)
let COIN_SPOTS = null;
export function fountainCoinSpots() {
  if (COIN_SPOTS) return COIN_SPOTS;
  const fixed = Array.from({ length: 14 }, (_, k) => { const a = hh(k, 5, 5) * TAU, r = 13 + hh(k, 6, 5) * 3; return [Math.sin(a) * r, Math.cos(a) * r - 16]; });
  const out = [];
  for (let i = 0; i < COINS_SHOWN; i++) {
    let s = null;
    for (let salt = 0; salt < 80 && !s; salt++) { const c = coinSpot(i, salt); if ([...fixed, ...out].every(([x, z]) => Math.hypot(c[0] - x, c[1] - z) >= 1.2)) s = c; }
    out.push(s || coinSpot(i, 0));
  }
  return (COIN_SPOTS = out);
}
function fountainCoins(m, E) {
  const n = Math.min(E.done || 0, COINS_SHOWN); if (!n) return;
  const ink = T(0.7, { id: m.id() }), c = coinAt(E.deed), busy = c && E.deed < COIN.FALL + COIN.SPIN, spots = fountainCoinSpots();
  for (let i = 0; i < n; i++) {
    const [x, z, rot] = spots[i];
    if (i === n - 1 && busy) {
      if (c.fly) {                                                                 // летит: с края чаши со стороны бросившего, дугой; через ангела — выше него
        const ax = E.x ?? x, az = E.z ?? z + 30, da = Math.hypot(ax, az + 16) || 1, sx = ax / da * 20.5, sz = -16 + (az + 16) / da * 20.5, u = c.u;
        const ex = sx + (x - sx) * u, ez = sz + (z - sz) * u, over = segNear(sx, sz, x, z, 0, -16) < 5.5, top = over ? 33 : 9;
        m.push().move(ex, 7 + (2.1 - 7) * u + Math.sin(Math.PI * u) * (top - 5), ez).rotY(c.spin).rotZ(c.tilt);
      } else m.push().move(x, 2.02 + 0.4 * Math.sin(c.tilt), z).rotY(rot + c.spin).rotZ(c.tilt);   // на ребре: крутится, ложится
      m.box(-0.4, -0.05, -0.4, 0.4, 0.05, 0.4, ink); m.pop();
    } else { m.push().move(x, 2.02, z).rotY(rot); m.box(-0.4, 0, -0.4, 0.4, 0.1, 0.4, ink); m.pop(); }
  }
}
export function buildFountain(m) {
  m.push().move(0, 0, -16);
  { const id = m.id(), n = 48; for (let k = 0; k < n; k++) { if (k % 3 === 2) continue; const a0 = k / n * TAU, a1 = (k + 0.8) / n * TAU, P = (a, r) => [Math.sin(a) * r, 0.14, Math.cos(a) * r]; m.quad(P(a0, 24.6), P(a1, 24.6), P(a1, 23.6), P(a0, 23.6), { ...T(0.8), id }); } }   // очередь мелом по кругу — замкнута
  m.lathe([[20, 0], [20, 6]], 18, { inks: k => T(k % 3 ? 0.5 : 0.42) });                         // чаша: наружная стенка, кромка, дно
  { const id = m.id(), A = m.ring(18, 6, 20), B = m.ring(18, 6, 17); for (let k = 0; k < 18; k++) m.quad(A[k], A[(k + 1) % 18], B[(k + 1) % 18], B[k], T(0.64, { id })); }
  m.lathe([[17, 2], [17, 6]], 18, { smooth: true, ...T(0.3) }); m.poly(m.ring(18, 2, 17), T(0.26)); m.poly(m.ring(12, 2.06, 12, 9), { ...MOSS, id: m.id() });   // сухо по краям, жижа в середине
  { const id = m.id(); for (let k = 0; k < 14; k++) { const a = hh(k, 5, 5) * TAU, r = 13 + hh(k, 6, 5) * 3; m.box(Math.sin(a) * r - 0.4, 2.02, Math.cos(a) * r - 0.4, Math.sin(a) * r + 0.4, 2.12, Math.cos(a) * r + 0.4, { ...T(0.7), id }); } }   // монеты лицом вверх
  for (const fx of [-15, -6, 9, 16]) { const z = -Math.sqrt(Math.max(0, 18.5 * 18.5 - fx * fx)); m.box(fx - 1, 6, z - 1, fx + 1, 8, z + 1, STONE(0.08)); }   // обрубки фигур — одни ступни
  // столб и постамент с надписью штрихами; ангел без головы: ряса, левое крыло, правое отбито, шея — скол
  m.box(-3.5, 2, -3.5, 3.5, 19, 3.5, STONE()); m.box(-4.5, 10, -4.5, 4.5, 14, 4.5, STONE(0.1)); { const id = m.id(); m.quad([-4.5, 10, 4.52], [4.5, 10, 4.52], [4.5, 14, 4.52], [-4.5, 14, 4.52], STONE(0.1, { id })); setType(m, (u, v, n) => [u, v, 4.53 + n], 'ПОМНИ', { ...PAINT.black, id }, { face: 'fat', h: 1.9, x: 0, y: 11.1, align: 'c', track: 0.08, way: 'cut', lit: { ...PAINT.white, id }, n: 0.03, sx: 0.86 }); }
  m.taper(-2.8, -2.2, 2.8, 2.2, 19, -1.9, -1.5, 1.9, 1.5, 29, STONE(0.08)); m.box(-1.3, 29, -1, 1.3, 30.6, 1, STONE(-0.1));
  { const id = m.id(); for (let k = 0; k < 6; k++) m.box(-3 - k, 30 - k * 0.6 - (6 - k * 0.7), -1.4, -2 - k, 30 - k * 0.6, -0.8, STONE(k & 1 ? 0 : 0.08, { id })); } m.box(2.8, 26, -1.4, 4.6, 29, -0.8, STONE(-0.04));
  TOWN_INK.fountain(m);
  m.box(-0.5, 6, 3.5, 0, 9, 3.56, MOSS); m.box(1, 5, 3.5, 1.5, 8.4, 3.56, T(0.22));              // жижа по столбу — потёк
  // крысиный скелет в докторской шапочке — у кромки справа
  { const id = m.id(), o = { ...BONE, id }; m.box(20, 0.2, 12, 22, 2, 13.4, o); m.box(22, 0.6, 12.4, 26, 1.4, 13, o); for (let k = 0; k < 3; k++) m.box(23 + k, 0.4, 12, 23.4 + k, 1.8, 13.4, o); m.box(26, 0.4, 12.5, 29, 0.9, 12.9, o);
    m.box(20, 2, 12, 22, 3.4, 13.4, { ...BONE, id: m.id() }); m.box(20.8, 2.5, 13.4, 21.4, 3.1, 13.46, { ...RED_S, id: m.id() }); }
  m.pop();
  return m;
}

// ── ТАБЛИЦА: место, сборщик, во сколько раз крупнее рисунка, сдвиг, упоры ([x0, x1, z0, z1] — брус, [x, z, r] — круг),
// поляна ([x0, x1, z0, z1] — где форма встала: деревья и мелочь поля оттуда убираются: игра сажала их вокруг рисунка,
// а форма крупнее) ──
// Крупнее рисунка — по слову автора 11.12 «постройки увеличивай»: дом ×2 (дверь выше странника), церковь ×3 и радио ×4
// (как было у рисунка в толщину), театр ×2,4, крест и фонтан ×1,5; палатка и врата — в меру рисунка (п)
const ring = (r, n, a0, a1, rr) => Array.from({ length: n }, (_, k) => { const a = a0 + (a1 - a0) * k / (n - 1); return [Math.cos(a) * r, TH.Z - Math.sin(a) * r, rr]; });
export const TOWN_BUILDS = [
  ['cross', buildCross, 1.5, [0, 0], [[0, 0, 3.2], [12, 6.5, 3.2]], [-16, 16, -16, 16]],
  // дом пробуждения: земля под ним вырезана — пол свой; упоры — стены с проёмами и мебель; дверь держит main.js, пока закрыта
  ['wake_house', buildWakeHouse, 2, [0, 0], HOUSE_BLOCKERS, HOUSE_CLEAR, { holes: [['p', ...HOUSE_HOLE]], floor: houseFloor, floorBox: [-18.6, 18.6, -30.6, 2.2], live: liveWakeHouse, view: [112, 6] }],
  // дом вдвое крупнее своего рисунка, а ящик стоял по рисунку — в его южной стене: шедший от двери к костру упирался в него
  // (проверка сведённого 23.12). Сдвиг ставит его к углу дома так же, как на рисунке: 9 ед. от стены до столбика
  ['house_mailbox', buildMailbox, 1, [17, 0], [[0, 0, 2.2]]],
  ['church', buildChurch, 3, [0, 0], [[-30.5, -6, -3, 0], [6, 30.5, -3, 0], [-30.5, -27.5, -84, -3], [27.5, 30.5, -84, -3], [-30.5, 30.5, -84, -81], [-38.5, -30.5, -84, 0], [30.5, 38.5, -84, 0], [-51, -39, -8, 8], [39, 51, -8, 8], [-4.5, 4.5, -80, -75]], [-53, 53, -87, 10], { live: liveChurch }],
  // театр и радио в рисунке — соседи; выросшие, они въехали бы друг в друга: театр сдвинут на двадцать восемь точек
  // к востоку, мачта — на сорок пять к западу (п)
  ['theater', buildTheater, 2.4, [28, 0], [[0, TH.Z, 11.5], ...ring(27, 7, 0, Math.PI, 13), ...ring(48, 11, -0.15, Math.PI + 0.15, 12), [-19, -1, 6.5], [22, -3, 3], [27, -3, 3.5]], [-61, 61, -72, 3], { live: liveTheater }],
  ['tent', buildTent, 1, [0, 0], [[-30, 30, -29, -26], [-31, -29, -28, 1], [29, 31, -28, 1]], [-32, 32, -30, 7]],
  ['radio', buildRadio, 4, [-45, 0], [[-16, RADIO.Z - 16, 2.5], [16, RADIO.Z - 16, 2.5], [-16, RADIO.Z + 16, 2.5], [16, RADIO.Z + 16, 2.5], [6, 17, RADIO.Z + 17, RADIO.Z + 23], [-11.5, RADIO.Z + 21, 5]], [-28, 28, RADIO.Z - 19, RADIO.Z + 25], { live: liveRadioPhone }],
  ['gates', buildGates, 1, [0, 0], [[-21, -11, -5, 5], [11, 21, -5, 5], [26, 34, -11, 0]], [-23, 34, -33, 14]],
  ['fountain', buildFountain, 1.5, [0, 0], [[0, -16, 20.5]], [-25, 25, -41, 9], { live: liveFountain }],
];
