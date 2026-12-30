// ═══════════════════════════════════════
// ИЗНАНКА В ОБЪЁМЕ — этап 3: подсобка и холод (слово автора 17.12: «Этап 3 холод»; план — weave/UNDERGROUND_3D_2026-12-17.md
// §8, этап 3; канон — weave/UNDERGROUND.md: «U7 холодная жила», «Опись инеем», «Дежурный криосклепа»; CONTENT_POOL —
// «Круг на инее»; слова — src/content/underside.js, src/world/underside.js, src/world/useActions.js, дословно).
// U7: подсобка парка (неон · запад) → «❄ морозилка» → лаз в инее под дном морозилки → холодная жила (кабельный коллектор;
// к криосклепу стынет: иней гуще, пар изо рта, на стене опись инеем) → каптёрка Дежурного (единственное тёплое место
// маршрута: буржуйка, катушка от кабеля вместо стола, гранёный стакан; на шаги встаёт без удивления и наливает кипяток) →
// криосклеп «WD» (тупик: капсула под инеем, счётчик крутится; тёплых пятен ноль — уголёк становится пеплом, тускнеет
// вдвое быстрее и тикает; шёпотов нет; на стекле кадра растёт иней — растр инверсией).
// Нов. (план §3.3 и §6, без слов: «до текста рановато»): теплотрасса у тёплого конца жилы — спящие на трубах и кот.
// Кот идёт к настоящему теплу (канон), а настоящее тепло под землёй — горячие трубы.
// Оси — как у сцены (X вправо, Y вверх, Z вперёд); начало — под дном морозилки. Чистые части — без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { UNDER_TEXT } from '../src/content/underside.js';
import { MURMURS, FROST, FROST_FOREIGN, FROST_LINE, DUTY_POUR, DUTY_SHIFT, DUTY_LINE, WD_SILENCE, metLine } from '../src/world/underside.js';
import { useTexts } from '../src/world/useActions.js';
import { buildHatches, floorRound, hatchBlocks, hatchHoles, lineStarts, lineTargets } from './way_under.js';   // люк на линию

const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ── план (единицы сцены: странник — 24 ростом) ──
export const U7 = {
  TOP: 66, FLOOR: 6,
  DRIFT: { x0: -12, x1: 12, z0: -8, z1: 156, wall: 16, h: 30, flat: 10, foot: 150 },   // лаз: под дном морозилки — площадка, потом штрек вниз
  VEIN: { x0: -300, x1: 496, z0: 150, z1: 190, h: 34, rib: 40 },                      // жила: кабельный коллектор, тёплый конец — запад
  KAPT: { x0: 380, x1: 460, z0: 190, z1: 250, h: 30 },                                 // каптёрка: ниша с юга у самой двери криосклепа
  WD: { x0: 500, x1: 640, z0: 130, z1: 230, h: 40, d0: 160, d1: 180 },                 // криосклеп «WD»: тупик; d0…d1 — проём двери
  HEAT: { x0: -280, x1: -204, z0: 190, z1: 400, h: 26, pipes: [-268, -216], py: 10, pr: 6 },   // теплотрасса (нов.)
  FROST_X: [40, 120, 200, 280],                                                        // строки описи по южной стене жилы (канон: четыре, от тёплого конца)
  STOVE: { x0: 432, x1: 450, z0: 226, z1: 244, y1: 20 },
  REEL: { x: 402, z: 214, r: 10, h: 12 },
  STOOL: { x: 422, z: 224 },
  GLASS: { x: 409, z: 217 },                                                           // на краю катушки, к табурету
  CAPS: { x0: 540, x1: 600, z0: 165, z1: 195, y1: 26 },
  WIN: { x: 539.7, z: 180, y: 18, w: 7, h: 5 },                                        // окошко саркофага — на торце к двери
  METER: { x: 638, z: 160, y: 28 },
  CAT: { x: -216, z: 300 },
  SLEEPERS: [{ x: -268, z: 250 }, { x: -216, z: 340 }],
  START: { x: 0, z: 2, yaw: 0, pitch: -6 },
};
const driftY = z => U7.TOP - (U7.TOP - U7.FLOOR) * clamp((z - U7.DRIFT.flat) / (U7.DRIFT.foot - U7.DRIFT.flat), 0, 1);

// пол под ногами: высота или null — там порода, стена, катушка, печка, капсула, трубы
export function u7Floor(X, Z) {
  const D = U7.DRIFT, V = U7.VEIN, K = U7.KAPT, W = U7.WD, H = U7.HEAT, F = U7.FLOOR;
  if (X > D.x0 && X < D.x1 && Z > D.z0 + 2 && Z <= D.z1) return driftY(Z);
  if (X > V.x0 + 4 && X < V.x1 - 2 && Z > V.z0 + 4 && Z < V.z1 - 4) return hatchBlocks('u7', X, Z) ? null : F;   // у стены против лаза — люк на линию
  if (X > K.x0 + 4 && X < K.x1 - 4 && Z >= V.z1 - 4 && Z < K.z1 - 4) {
    if (Math.hypot(X - U7.REEL.x, Z - U7.REEL.z) < U7.REEL.r + 3) return null;
    const S = U7.STOVE; if (X > S.x0 - 3 && X < S.x1 + 3 && Z > S.z0 - 3 && Z < S.z1 + 3) return null;
    return F;
  }
  if (X >= V.x1 - 2 && X <= W.x0 + 4 && Z > W.d0 + 2 && Z < W.d1 - 2) return F;           // проём двери
  if (X > W.x0 + 2 && X < W.x1 - 4 && Z > W.z0 + 4 && Z < W.z1 - 4) {
    const P = U7.CAPS; if (X > P.x0 - 3 && X < P.x1 + 3 && Z > P.z0 - 3 && Z < P.z1 + 3) return null;
    return F;
  }
  if (X > H.pipes[0] + H.pr + 4 && X < H.pipes[1] - H.pr - 4 && Z >= V.z1 - 4 && Z < H.z1 - 4) return F;
  return null;
}
// где стоит: лаз, жила, каптёрка, криосклеп, теплотрасса
export function u7Area(X, Z) {
  if (Z <= U7.VEIN.z0 && X > U7.DRIFT.x0 - 4 && X < U7.DRIFT.x1 + 4) return 'drift';
  if (X >= U7.WD.x0) return 'wd';
  if (Z >= U7.VEIN.z1 - 4 && X > U7.KAPT.x0 && X < U7.KAPT.x1) return 'kapt';
  if (Z >= U7.VEIN.z1 - 4 && X > U7.HEAT.x0 && X < U7.HEAT.x1) return 'heat';
  return 'vein';
}
// мороз: 0 — тепло, 1 — криосклеп. Жила стынет от тёплого конца к каптёрке; в каптёрке и у труб тепло (канон: «инея нет,
// пара изо рта нет»); в лазе — снег под ногами и пар
export function u7Cold(X, Z) {
  const a = u7Area(X, Z);
  if (a === 'kapt' || a === 'heat') return 0;
  if (a === 'wd') return 1;
  if (a === 'drift') return 0.55;
  return clamp(0.12 + 0.78 * X / 360, 0.06, 0.9);
}
export const STEAM = 0.3;                                                 // холоднее — выдох виден паром
// носитель пласта: подсобка — фотозерно; криосклеп — уже дно: гравюра и офорт (план §5.1)
export const u7Medium = area => (area === 'wd' ? 'etching' : 'photo');
// шёпоты: лаз — свои (канон), жила и каптёрка — жилы; в криосклепе шёпотов нет (канон); у труб — тишина (нов., без слов)
export const U7_WHISPERS = { drift: MURMURS.u7n, vein: MURMURS.vein, kapt: MURMURS.vein, wd: null, heat: null };

// ── дыхание на холоде считает изнанка (канон): идёшь — выдох раз в полторы секунды (80 шагов), стоишь — задержано до пяти
// (300 шагов). B: { t } — с последнего выдоха; true — выдох сейчас ──
export const BREATH = { WALK: 80 / 60, HOLD: 300 / 60 };
export function breathStep(B, dt, moving) {
  B.t += dt;
  if (B.t < (moving ? BREATH.WALK : BREATH.HOLD)) return false;
  B.t = 0; return true;
}
// ── опись инеем (канон): подошёл к строке — иней пишет её тем же пером, что шёпоты; увидев строку, вдыхаешь. Дочитал до конца,
// не выдохнув, — строка сохранена (в опись криосклепа, навсегда). Выдохнул на холоде или ушёл — тает, недописанной; за спуск
// больше не пишется. В тёплом начале жилы пара нет — там теряешь, только если уходишь ──
export const FROST_R = 46;
export const frostTime = text => (Array.from(text).length * 9 + 30) / 60;   // перо инея пишет строку столько (канон: readTime)
export function frostStep(F, dt, { exhaled, away, cold }) {
  if (away || (exhaled && cold >= STEAM)) return 'melt';
  F.t += dt;
  return F.t >= frostTime(F.text) ? 'kept' : null;
}
// строки описи на стене жилы и чужая — над дверью криосклепа (стоит всегда)
export const frostSpots = () => FROST.map((f, i) => ({ i, text: f.text, X: U7.FROST_X[i], Z: U7.VEIN.z1 - 2 }));

// ── Дежурный криосклепа (канон): сидит у печки, руки к теплу; на шаги ближе девяноста точек встаёт без удивления, через
// полсекунды наливает кипяток в гранёный стакан — раз за спуск, над стаканом три минуты пар; ушёл надолго — сел обратно.
// D: { st: sit | up | pour | wait, t, poured, away }; отдаёт 'poured', когда налил ──
export const DUTY = { NEAR: 90, UP: 0.6, POUR: 80 / 60, FAR: 150, AWAY: 10, STEAM: 180 };
export function dutyStep(D, dt, d, moving) {
  D.t += dt;
  if (D.st === 'sit') { if (d < DUTY.NEAR && moving) { D.st = 'up'; D.t = 0; } return null; }
  if (D.st === 'up') { if (D.t >= DUTY.UP) { D.st = D.poured ? 'wait' : 'pour'; D.t = 0; } return null; }
  if (D.st === 'pour') { if (D.t >= DUTY.POUR) { D.st = 'wait'; D.t = 0; D.poured = true; return 'poured'; } return null; }
  if (d > DUTY.FAR) { D.away += dt; if (D.away > DUTY.AWAY) { D.st = 'sit'; D.t = 0; D.away = 0; } } else D.away = 0;
  return null;
}
// разговор: строка описи, сохранённая в прошлый спуск, встречает странника здесь — одна за разговор, каждая раз (канон, нов.);
// сохранённая в этот же спуск до него ещё не дошла. Дальше — его смена и прочерк
export function dutyTalk(kept, keptNow, met) {
  const said = kept.find(s => !met.includes(s) && !keptNow.includes(s)) || null;
  return { said, lines: [...(said ? [metLine(said)] : []), DUTY_SHIFT, DUTY_LINE] };
}
// капсула: в осмотре — опись криосклепа (канон)
export const capsuleLook = kept => UNDER_TEXT.u_capsule.look + (kept.length ? '\n\nВ описи криосклепа: ' + kept.map(s => '«' + s + '»').join(', ') + '. Хранение бессрочное.' : '');
// ── круг на инее (CONTENT_POOL): наклонился к окошку саркофага и постоял — дыхание протапливает в инее маленький круг; на
// секунды видно тёмное стекло — и больше ничего. Зарастает; иней в этом месте ложится тоньше с каждым визитом, дотаять до
// конца ему не дадут счета ──
export const CIRCLE = { NEAR: 24, GROW: 3, SHRINK: 8 };
export const circleStep = (c, dt, breathing) => clamp(c + (breathing ? dt / CIRCLE.GROW : -dt / CIRCLE.SHRINK), 0, 1);
export const frostThin = visits => Math.max(0.42, 0.86 - 0.05 * visits);
// у печки уголёк отходит — с самого тусклого до полного за двенадцать секунд (канон); в криосклепе тускнеет вдвое быстрее
export const STOVE_NEAR = 80, STOVE_MEND = 12;

// ── слова — канон дословно ──
const half = (s, i) => String(s).split('\n\n')[i] || String(s);
export const U7_TEXT = {
  freezer: useTexts.freezer_down,                                                     // сцена у морозилки
  up: UNDER_TEXT.u_up_freezer,                                                        // дно морозилки над головой
  top: { name: 'Скобы', look: half(useTexts.freezer_down.text, 1) },                  // «Дно отходит, как вторая крышка: под ним скобы вниз, в иней…»
  frost: UNDER_TEXT.u_frost, frostLine: UNDER_TEXT.u_frost_line, watchman: UNDER_TEXT.u_watchman, log: UNDER_TEXT.u_duty_log,
  vatnik: UNDER_TEXT.u_vatnik, meter: UNDER_TEXT.u_meter,
  kept: FROST_LINE, foreign: FROST_FOREIGN, pour: DUTY_POUR, silence: WD_SILENCE, dutyName: 'Дежурный криосклепа',
};
// вещи для осмотра и дела (оси сцены)
export function u7Targets() {
  const F = U7.FLOOR, V = U7.VEIN;
  return [
    { id: 'u7_up', X: 0, Y: U7.TOP + 26, Z: U7.DRIFT.z0 + 2, r: 20, ...U7_TEXT.up, use: 'up', useLabel: '↑ наверх' },
    { id: 'u7_top', X: 0, Y: U7.TOP + 4, Z: 26, r: 22, ...U7_TEXT.top, use: 'blow', useLabel: '☼ подуть на уголёк' },
    { id: 'u_frost', X: 160, Y: F + 18, Z: V.z1 - 2, r: 40, ...U7_TEXT.frost },
    { id: 'u_watchman', X: U7.STOOL.x, Y: F + 22, Z: U7.STOOL.z, r: 20, ...U7_TEXT.watchman, use: 'talk', useLabel: 'говорить' },
    { id: 'u_duty_log', X: U7.REEL.x, Y: F + U7.REEL.h + 1, Z: U7.REEL.z, r: 14, ...U7_TEXT.log },
    { id: 'u_vatnik', X: 446, Y: F + 20, Z: U7.KAPT.z1 - 2, r: 14, ...U7_TEXT.vatnik },
    { id: 'u_frost_line', X: V.x1 - 2, Y: F + 34, Z: (U7.WD.d0 + U7.WD.d1) / 2, r: 24, ...U7_TEXT.frostLine, use: 'read', useLabel: '❄ дочитать, не выдохнув' },
    { id: 'u_capsule', X: (U7.CAPS.x0 + U7.CAPS.x1) / 2, Y: F + 16, Z: (U7.CAPS.z0 + U7.CAPS.z1) / 2, r: 34, name: UNDER_TEXT.u_capsule.name, look: UNDER_TEXT.u_capsule.look, capsule: true },
    { id: 'u_meter', X: U7.METER.x - 2, Y: F + U7.METER.y - 6, Z: U7.METER.z, r: 14, ...U7_TEXT.meter },
    ...lineTargets('u7'),                                                    // люк на линию (way_under.js) — без слов
  ];
}

// ── формы ──
// стена, пол, свод — одним номером на поверхность; иней — светлее к криосклепу (тон по морозу)
export function buildU7(m) {
  const F = U7.FLOOR, D = U7.DRIFT, V = U7.VEIN, K = U7.KAPT, W = U7.WD, H = U7.HEAT;
  const wallX = (x, z0, z1, y0, y1, o) => m.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o);
  const wallZ = (z, x0, x1, y0, y1, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
  const floorQ = (x0, x1, z0, z1, y, o) => m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], o);
  const frostTone = c => 0.4 + 0.42 * c;                                       // бетон в инее: белеет к морозу
  // кабели на кронштейнах вдоль стены жилы (канон: «кабели на кронштейнах»)
  const cablesX = (z, x0, x1, side, from = 10) => {
    for (const y of [14, 18, 22]) m.tube([[x0, F + y, z - side * 2], [x1, F + y, z - side * 2]], 0.9, 4, T(0.22, { id: 30 }));
    for (let x = x0 + from; x < x1; x += V.rib) m.box(x - 0.6, F + 12, z - side * 4, x + 0.6, F + 24, z, T(0.3, { id: 31 }));
  };

  // ── лаз: под дном морозилки площадка, скобы вверх, иней стрелкой вниз; штрек вниз к жиле, по стенам кабели «прочего» ──
  for (let z = D.z0; z < D.z1; z += 8) {
    const za = z, zb = Math.min(z + 8, D.z1), ya = driftY(za), yb = driftY(zb), c = 0.55;
    m.quad([-D.wall, ya, za], [D.wall, ya, za], [D.wall, yb, zb], [-D.wall, yb, zb], T(0.7, { id: 10 }));                 // снег под ногами
    m.quad([-D.wall, ya + D.h, za], [D.wall, ya + D.h, za], [D.wall, yb + D.h, zb], [-D.wall, yb + D.h, zb], T(frostTone(c), { id: 11 }));
    for (const s of [-1, 1]) m.quad([s * D.wall, ya, za], [s * D.wall, yb, zb], [s * D.wall, yb + D.h, zb], [s * D.wall, ya + D.h, za], T(frostTone(c), { id: 12 }));
    for (const s of [-1, 1]) for (const dy of [8, 12]) m.tube([[s * (D.wall - 1.5), ya + dy, za], [s * (D.wall - 1.5), yb + dy, zb]], 0.8, 4, T(0.22, { id: 13 }));
  }
  wallZ(D.z0, -D.wall, D.wall, U7.TOP, U7.TOP + D.h, T(frostTone(0.6), { id: 14 }));
  floorQ(-10, 10, D.z0, D.z0 + 14, U7.TOP + D.h - 0.5, T(0.84, { id: 15 }));      // дно морозилки над головой: эмаль в инее
  for (let y = U7.TOP + 3; y < U7.TOP + D.h - 2; y += 5) m.box(-4, y, D.z0, 4, y + 0.8, D.z0 + 2.2, T(0.36, { id: 16 }));   // скобы
  const arrow = [[-1.2, 22], [1.2, 22], [1.2, 12], [4, 12], [0, 6], [-4, 12], [-1.2, 12]];                                     // иней стрелкой вниз
  m.poly(arrow.map(([x, y]) => [x + 8, U7.TOP + y, D.z0 + 0.3]), { tone: 0.95, code: C.BONE, id: 17 });

  // ── жила: кабельный коллектор, свод, иней гуще к востоку; на южной стене — опись инеем ──
  for (let x = V.x0; x < V.x1; x += 40) {
    const xa = x, xb = Math.min(x + 40, V.x1), c = u7Cold((xa + xb) / 2, (V.z0 + V.z1) / 2), o = T(frostTone(c), { id: 20 });
    floorRound(xa, xb, V.z0, V.z1, hatchHoles('u7'), (x0, x1, z0, z1) => floorQ(x0, x1, z0, z1, F, T(0.28 + 0.4 * c, { id: 21 })));   // с вырезом под люк
    floorQ(xa, xb, V.z0, V.z1, F + V.h, o);
    if (xb <= -D.wall || xa >= D.wall) wallZ(V.z0, xa, xb, F, F + V.h, o);
    else { if (xa < -D.wall) wallZ(V.z0, xa, -D.wall, F, F + V.h, o); if (xb > D.wall) wallZ(V.z0, D.wall, xb, F, F + V.h, o); wallZ(V.z0, -D.wall, D.wall, F + D.h, F + V.h, o); }
    const opens = [[K.x0, K.x1], [H.x0, H.x1]];
    let segs = [[xa, xb]];
    for (const [a, b] of opens) segs = segs.flatMap(([p, q]) => (q <= a || p >= b) ? [[p, q]] : [...(p < a ? [[p, a]] : []), ...(q > b ? [[b, q]] : [])]);
    for (const [p, q] of segs) wallZ(V.z1, p, q, F, F + V.h, o);
    for (const [a, b] of opens) if (xa < b && xb > a) wallZ(V.z1, Math.max(xa, a), Math.min(xb, b), F + (a === K.x0 ? K.h : H.h), F + V.h, o);
  }
  // проём лаза кабели обходят поверху, под сводом: лаз открыт, и с него видно жилу до стены
  const GAP = D.wall + 6; cablesX(V.z0, V.x0, -GAP, -1); cablesX(V.z0, GAP, V.x1, -1, 8);
  for (const [k, y] of [14, 18, 22].entries()) { const xs = D.wall + 1.6 + k * 1.9, yt = F + V.h - 1.1 - (k & 1) * 1.9, zt = V.z0 + 1.4 + (k >> 1) * 1.9; m.tube([[-GAP, F + y, V.z0 + 2], [-xs, F + y, V.z0 + 2], [-xs, yt, zt], [xs, yt, zt], [xs, F + y, V.z0 + 2], [GAP, F + y, V.z0 + 2]], 0.9, 4, T(0.22, { id: 30 })); }
  // западный конец — решётка (к крипте; не пройти); восточный — стена с проёмом криосклепа
  wallX(V.x0, V.z0, V.z1, F, F + V.h, T(0.4, { id: 22 }));
  for (let z = V.z0 + 4; z < V.z1; z += 5) m.box(V.x0 + 1, F, z - 0.5, V.x0 + 2, F + V.h - 2, z + 0.5, T(0.2, { id: 23 }));
  const eo = T(frostTone(0.95), { id: 24 });
  wallX(V.x1, V.z0, W.d0, F, F + V.h, eo); wallX(V.x1, W.d1, V.z1, F, F + V.h, eo); wallX(V.x1, W.d0, W.d1, F + 30, F + V.h, eo);
  // опись инеем: белые полосы ворса на стене там, где иней пишет строки; над дверью — чужая
  for (const x of U7.FROST_X) m.quad([x - 16, F + 17, V.z1 - 0.3], [x + 16, F + 17, V.z1 - 0.3], [x + 16, F + 21, V.z1 - 0.3], [x - 16, F + 21, V.z1 - 0.3], T(0.92, { id: 25 }));
  m.quad([V.x1 - 0.3, F + 32, W.d0 - 6], [V.x1 - 0.3, F + 32, W.d1 + 6], [V.x1 - 0.3, F + 35, W.d1 + 6], [V.x1 - 0.3, F + 35, W.d0 - 6], T(0.95, { id: 26 }));

  // ── каптёрка: ниша без инея; катушка вместо стола, журнал, стакан, табурет, буржуйка с чайником, труба в темноту;
  // на дальней стене график дежурств на кнопках и ватник на гвозде ──
  const ko = T(0.42, { id: 40 });
  floorQ(K.x0, K.x1, V.z1, K.z1, F, T(0.3, { id: 41 })); floorQ(K.x0, K.x1, V.z1, K.z1, F + K.h, ko);
  wallX(K.x0, V.z1, K.z1, F, F + K.h, ko); wallX(K.x1, V.z1, K.z1, F, F + K.h, ko); wallZ(K.z1, K.x0, K.x1, F, F + K.h, ko);
  cablesX(K.z1, K.x0, K.x1, 1);
  const R = U7.REEL;
  m.push().move(R.x, F, R.z);
  m.lathe([[R.r, 0], [R.r, 1.6], [4, 1.6], [4, R.h - 1.6], [R.r, R.h - 1.6], [R.r, R.h]], 10, { tone: 0.46, code: 0, id: 42, cap: 'u' });
  m.pop();
  m.box(R.x - 6, F + R.h, R.z - 2, R.x + 2, F + R.h + 0.6, R.z + 4, T(0.16, { id: 43 }));                                   // журнал: обложка
  m.box(R.x - 5.6, F + R.h + 0.6, R.z - 1.6, R.x + 1.6, F + R.h + 0.9, R.z + 3.6, T(0.84, { id: 44 }));                     // страницы — одни прочерки
  for (let k = 0; k < 4; k++) m.box(R.x - 4.8, F + R.h + 0.95, R.z - 1 + k * 1.2, R.x - 2.4, F + R.h + 1.0, R.z - 0.7 + k * 1.2, T(0.18, { id: 45 }));
  m.push().move(U7.GLASS.x, F + R.h, U7.GLASS.z);
  m.lathe([[1.2, 0], [1.5, 3.4], [1.2, 3.4], [0.9, 0.4]], 8, { tone: 0.74, code: 0, id: 46 });                                // гранёный стакан
  m.pop();
  m.box(U7.STOOL.x - 4, F, U7.STOOL.z - 4, U7.STOOL.x + 4, F + 9, U7.STOOL.z + 4, T(0.3, { id: 47 }));                   // табурет
  const S = U7.STOVE;
  for (const [x, z] of [[S.x0 + 1, S.z0 + 1], [S.x1 - 2, S.z0 + 1], [S.x0 + 1, S.z1 - 2], [S.x1 - 2, S.z1 - 2]]) m.box(x, F, z, x + 1, F + 4, z + 1, T(0.16, { id: 48 }));
  m.box(S.x0, F + 4, S.z0, S.x1, F + S.y1, S.z1, T(0.2, { id: 49 }));                                                    // буржуйка
  m.quad([S.x0 - 0.2, F + 7, S.z0 + 5], [S.x0 - 0.2, F + 7, S.z1 - 5], [S.x0 - 0.2, F + 13, S.z1 - 5], [S.x0 - 0.2, F + 13, S.z0 + 5], { tone: 0.9, code: C.CANDLE, id: 50 });   // жар в дверце
  for (let k = 0; k < 4; k++) m.box(S.x0 - 0.6, F + 7, S.z0 + 5.5 + k * 2.2, S.x0 - 0.2, F + 13, S.z0 + 6.2 + k * 2.2, T(0.14, { id: 51 }));   // решётка дверцы
  // чайник — живой: стоит на буржуйке, пока Дежурный не нальёт (buildDuty)
  m.tube([[(S.x0 + S.x1) / 2 - 4, F + S.y1, (S.z0 + S.z1) / 2 + 3], [(S.x0 + S.x1) / 2 - 4, F + K.h + 40, (S.z0 + S.z1) / 2 + 3]], 1.6, 6, T(0.24, { id: 53 }));   // труба уходит в темноту
  for (let k = 0; k < 6; k++) m.box(392 + (k % 3) * 7, F + 18 + Math.floor(k / 3) * 6, K.z1 - 0.6, 397 + (k % 3) * 7, F + 22 + Math.floor(k / 3) * 6, K.z1 - 0.3, T(0.84, { id: 54 }));   // график на кнопках
  m.box(445.6, F + 25, K.z1 - 1, 446.4, F + 26, K.z1, T(0.5, { id: 55 }));                                               // гвоздь
  m.push().move(446, F + 24.5, K.z1 - 1.6);
  m.lathe([[1.4, -12], [5.2, -11], [5.4, -4], [4.4, 0]], 7, { tone: 0.2, code: 0, id: 56, sz: 0.4 });                    // ватник на гвозде
  m.pop();

  // ── криосклеп «WD»: дверь, всё под инеем; капсула на постаменте, окошко на торце к двери, табличка; счётчик крутится ──
  const wo = T(0.82, { id: 60 });
  floorQ(W.x0, W.x1, W.z0, W.z1, F, T(0.72, { id: 61 })); floorQ(W.x0, W.x1, W.z0, W.z1, F + W.h, wo);
  wallX(W.x0, W.z0, W.d0, F, F + W.h, wo); wallX(W.x0, W.d1, W.z1, F, F + W.h, wo); wallX(W.x0, W.d0, W.d1, F + 30, F + W.h, wo);
  wallX(W.x1, W.z0, W.z1, F, F + W.h, wo); wallZ(W.z0, W.x0, W.x1, F, F + W.h, wo); wallZ(W.z1, W.x0, W.x1, F, F + W.h, wo);
  floorQ(V.x1, W.x0, W.d0, W.d1, F, T(0.6, { id: 62 })); floorQ(V.x1, W.x0, W.d0, W.d1, F + 30, T(0.7, { id: 62 }));
  wallZ(W.d0, V.x1, W.x0, F, F + 30, T(0.7, { id: 63 })); wallZ(W.d1, V.x1, W.x0, F, F + 30, T(0.7, { id: 63 }));
  m.box(W.x0 + 1, F, W.d1 + 1, W.x0 + 4, F + 29, W.d1 + 20, T(0.5, { id: 64 }));                                          // гермодверь отведена к стене
  const P = U7.CAPS;
  m.box(P.x0 + 4, F, P.z0 + 4, P.x1 - 4, F + 6, P.z1 - 4, T(0.4, { id: 65 }));                                            // постамент
  m.box(P.x0, F + 6, P.z0, P.x1, F + P.y1, P.z1, T(0.86, { id: 66 }));                                                    // капсула под инеем
  for (const z of [P.z0 + 8, P.z1 - 8]) m.box(P.x0 - 0.2, F + 6, z - 0.4, P.x1 + 0.2, F + P.y1 + 0.2, z + 0.4, T(0.5, { id: 67 }));
  const N = U7.WIN;
  m.quad([N.x - 0.1, F + N.y - N.h, N.z - N.w], [N.x - 0.1, F + N.y - N.h, N.z + N.w], [N.x - 0.1, F + N.y + N.h, N.z + N.w], [N.x - 0.1, F + N.y + N.h, N.z - N.w], { tone: 0.05, code: C.NIGHT, id: 68 });   // тёмное стекло
  m.box(N.x - 0.6, F + N.y - 2, N.z + N.w + 2, N.x, F + N.y + 1, N.z + N.w + 7, T(0.28, { id: 69 }));                     // табличка «WD»
  const M = U7.METER;
  m.box(M.x - 2, F + M.y - 10, M.z - 5, M.x + 2, F + M.y + 2, M.z + 5, T(0.62, { id: 70 }));                              // счётчик
  m.tube([[M.x, F + M.y + 2, M.z], [M.x, F + W.h, M.z]], 0.8, 4, T(0.3, { id: 71 }));

  // ── теплотрасса (нов., без слов): две трубы в изоляции вдоль низкого хода; тепло, которое никто не выдавал ──
  const ho = T(0.4, { id: 80 });
  floorQ(H.x0, H.x1, V.z1, H.z1, F, T(0.3, { id: 81 })); floorQ(H.x0, H.x1, V.z1, H.z1, F + H.h, ho);
  wallX(H.x0, V.z1, H.z1, F, F + H.h, ho); wallX(H.x1, V.z1, H.z1, F, F + H.h, ho); wallZ(H.z1, H.x0, H.x1, F, F + H.h, ho);
  for (const px of H.pipes) {
    m.tube([[px, F + H.py, V.z1 - 6], [px, F + H.py, H.z1]], H.pr, 8, T(0.5, { id: 82 }));
    for (let z = V.z1 + 4; z < H.z1; z += 20) m.tube([[px, F + H.py, z], [px, F + H.py, z + 1.2]], H.pr + 0.4, 8, T(0.34, { id: 83 }));
    for (let z = V.z1 + 14; z < H.z1; z += 40) m.box(px - 2, F, z - 1, px + 2, F + H.py - H.pr + 0.5, z + 1, T(0.26, { id: 84 }));
  }
  // спящие на трубах — под пальто, с головой; кот на трубе — калачиком (неподвижны, дышат еле заметно — не нужно)
  for (const s of U7.SLEEPERS) {
    const y = F + H.py + H.pr - 1;
    m.push().move(s.x, y, s.z).rotX(Math.PI / 2);
    m.lathe([[0, -12], [3.6, -10], [4.6, -2], [4.2, 6], [2.6, 11], [0, 12]], 8, { tone: 0.22, code: 0, id: 85, sz: 0.7 });
    m.pop();
    m.push().move(s.x, y + 2.2, s.z - 14);
    m.lathe([[0, -2.4], [2.4, -1.4], [2.6, 0.6], [1.8, 2.2], [0, 2.6]], 7, { tone: 0.3, code: 0, id: 86 });
    m.pop();
  }
  const ct = U7.CAT, cy = F + H.py + H.pr - 0.6;
  m.push().move(ct.x, cy, ct.z);
  m.lathe([[0, 0], [2.6, 0.4], [2.9, 1.4], [2.2, 2.4], [0, 2.8]], 9, { tone: 0.2, code: 0, id: 87, sz: 0.8 });          // калачик
  m.pop();
  m.push().move(ct.x + 1.6, cy + 2.2, ct.z - 1.6);
  m.lathe([[0, -1], [1.3, -0.6], [1.3, 0.4], [0, 1]], 7, { tone: 0.2, code: 0, id: 87 });                                // голова на лапах
  m.tri([0.6, 0.6, -0.4], [1.2, 0.6, 0.4], [1.0, 1.8, 0], { tone: 0.2, code: 0, id: 87 }); m.tri([-0.6, 0.6, -0.4], [-1.2, 0.6, 0.4], [-1.0, 1.8, 0], { tone: 0.2, code: 0, id: 87 });
  m.pop();
  m.tube([[ct.x - 2.4, cy + 0.6, ct.z + 1], [ct.x - 1, cy + 0.6, ct.z + 3], [ct.x + 1.6, cy + 0.5, ct.z + 2.6]], 0.55, 4, T(0.2, { id: 87 }));   // хвост обёрнут
  buildHatches(m, 'u7');                                                     // люк на линию — у стены против лаза
  return m;
}

// ── живое: Дежурный (сидит у печки — встаёт — наливает), пар над стаканом, выдох паром, счётчик крутится, окошко в инее ──
// k — поза: 0 сидит, 1 стоит; pour — 0…1 наливает; hold — чайник у него в руке (иначе стоит на буржуйке). Крой — как у Старца
// (в труппе его играет Старец): плащ, капюшон, лица нет — тьма. Ростом — с человека: стоя чуть выше странника
export const DUTY_SCALE = 0.7;
const KETTLE = [[3, 0], [3.4, 2.4], [2.6, 4.6], [1.0, 5.6], [0, 5.8]];
const kettle = m => { m.lathe(KETTLE, 8, { tone: 0.34, code: 0, id: 52 }); m.tube([[2.8, 3, 0], [5.4, 5, 0]], 0.4, 3, T(0.3, { id: 52 })); };   // носик — по +X
export function buildDuty(m, k = 0, pour = 0, tk = 0, hold = false) {
  const CL = T(0.15), CL2 = T(0.19), F = U7.FLOOR, S = U7.STOOL, O = U7.STOVE, G = U7.GLASS;
  const sit = 1 - k, breath = Math.sin(tk * 0.02) * 0.3;
  const aSit = Math.atan2((O.x0 + O.x1) / 2 - S.x, (O.z0 + O.z1) / 2 - S.z), aStand = Math.atan2(G.x - S.x, G.z - S.z);
  const yaw = aSit + (aStand - aSit) * k, step = 3 * k;
  if (!hold) { m.push().move((O.x0 + O.x1) / 2 + 3, F + O.y1, (O.z0 + O.z1) / 2 - 2); kettle(m); m.pop(); }   // чайник на буржуйке
  m.push().move(S.x + Math.sin(aStand) * step, F, S.z + Math.cos(aStand) * step).rotY(yaw).scale(DUTY_SCALE);   // лицом к печке; встал — к катушке, к стакану
  // плащ: сидит — ниспадает с табурета; стоит — до земли
  m.lathe(sit > 0.5 ? [[8.6, 0.3], [8, 4], [6.6, 9.4], [6.2, 12]] : [[7.6, 0.3], [7, 8], [6, 16], [5.8, 20]], 9, { ...CL, sz: 0.74, cap: 'u', inks: q => (q % 3 ? CL : CL2) });
  const top = sit > 0.5 ? 12 : 20;
  m.push().move(0, top - 1 + breath, 0.6).rotX(0.15 * sit + 0.12 * pour);
  m.lathe([[6.4, 0], [5.8, 5.4], [4.8, 10.4], [3.8, 11.6]], 9, { ...CL, sz: 0.72, cap: 'u', inks: q => (q % 3 ? CL : CL2) });
  // капюшон, лица нет
  m.lathe([[6.0, 9.6], [6.2, 11.2], [5.2, 12.6], [5.2, 15.6], [4.4, 18.4], [2.4, 20], [0, 20.4]], 9, { smooth: true, sz: 0.92, ...CL });
  const fid = m.id(); m.poly(Array.from({ length: 10 }, (_, q) => { const a = q / 10 * Math.PI * 2; return [Math.cos(a) * 3.1, 15 + Math.sin(a) * 2.9, 4.9]; }), { tone: 0.02, code: C.NIGHT, id: fid });
  m.pop();
  // руки: сидит — к теплу печки; стоит — опущены; наливает — правая с чайником над стаканом (днище — над краем стакана,
  // носик — над стаканом)
  const sh = top + 8;
  if (k < 0.5) for (const sx of [-1, 1]) m.tube([[sx * 4.6, sh, 2], [sx * 3, sh - 4, 7], [sx * 1.6, sh - 5, 10.4]], u => 1.4 - 0.3 * u, 5, CL);
  else {
    m.tube([[-4.6, sh, 2], [-5.4, sh - 6, 3.4], [-5, sh - 10, 4]], u => 1.4 - 0.3 * u, 5, CL);
    if (!hold) m.tube([[4.6, sh, 2], [5.4, sh - 6, 3.4], [5, sh - 10, 4]], u => 1.4 - 0.3 * u, 5, CL);
    else {
      const px = 2.2, pz = 12 + 2 * pour, py = sh + 1 + 2.5 * pour;                     // наклоняя, приподнимает: днище не задевает стакан
      m.tube([[4.6, sh, 2], [4.4, sh - 1, 7], [px, py, pz]], u => 1.4 - 0.3 * u, 5, CL);
      m.push().move(px, py - 6.8, pz).rotX(0.7 * pour).rotY(-Math.PI / 2); kettle(m); m.pop();
    }
  }
  m.pop();
  return m;
}
// клубок пара: растёт, поднимаясь, и тает — светлым, не темнея (выдох на морозе, кипяток в стакане); a — 0…1 от рождения до таяния
export const PUFF_LIFE = 1.1;                                              // секунд; на ходу выдох раз в 1,33 с — между клубами просвет
export const puffR = (a, size = 1) => size * 0.95 * Math.pow(Math.sin(Math.PI * clamp(a, 0, 1)), 0.7);
export function buildPuff(m, x, y, z, a, size = 1) {
  const r = puffR(a, size), y0 = y + 1.6 * a * size;
  if (r < 0.05) return m;
  const o = { tone: 0.9, code: C.LIT, id: 91, smooth: true };   // пар — кость, сплошь: штрих по свету его съедал на светлом полу
  const lump = (dx, dy, dz, k) => { const q = r * k; m.push().move(x + dx * r, y0 + dy * r, z + dz * r); m.lathe([[0, -q], [q * 0.8, -q * 0.5], [q, 0], [q * 0.8, q * 0.5], [0, q]], 7, o); m.pop(); };
  lump(0, 0, 0, 0.9); for (let k = 0; k < 3; k++) { const t = 0.6 + k * 2.094; lump(0.72 * Math.cos(t), 0.18 + 0.12 * k, 0.72 * Math.sin(t), 0.66 - 0.05 * k); }   // клубы по кругу — облачко с любой стороны, не камешек
  return m;
}
// выдох виден перед собой, чуть ниже глаз: облачко идёт со взглядом (иначе идущий входит в собственный пар) — место в осях сцены
export function breathPuffAt(X, eyeY, Z, yaw, a) {
  const d = 8 + 2 * a, sn = Math.sin(yaw), cs = Math.cos(yaw);
  return [X - sn * d, eyeY - 4.2 + 1.2 * a, Z + cs * d];
}
// счётчик крутится: диск в окошке
export function buildMeterDisc(m, ang) {
  const M = U7.METER, F = U7.FLOOR;
  m.push().move(M.x - 2.2, F + M.y - 4, M.z).rotZ(Math.PI / 2).rotY(ang);
  m.lathe([[3.4, -0.2], [3.4, 0.2]], 12, { tone: 0.3, code: 0, id: 92, cap: 'ud' });
  m.box(-0.3, 0.25, -3.2, 0.3, 0.4, -1.2, { tone: 0.84, code: C.BONE, id: 93 });            // метка на диске
  m.pop();
  return m;
}
// иней на окошке саркофага: c — протаявший круг (0…1), thin — сколько инея лежит (тоньше с каждым визитом)
export function buildWindowFrost(m, c, thin) {
  const N = U7.WIN, F = U7.FLOOR, cx = N.z, cy = F + N.y, r = c * Math.min(N.w, N.h) * 0.8, x = N.x - 0.25;
  const edge = (a) => { const dx = Math.cos(a), dy = Math.sin(a), s = Math.min(N.w / Math.max(1e-6, Math.abs(dx)), N.h / Math.max(1e-6, Math.abs(dy))); return [cx + dx * s, cy + dy * s]; };
  const o = { tone: thin, code: 0, id: 94 };
  // углы рамки — среди лучей: иначе каждый клин срезает угол, и в инее по углам видно тёмное стекло
  const ac = Math.atan2(N.h, N.w), T2 = Math.PI * 2;
  const as = [...Array.from({ length: 16 }, (_, k) => k / 16 * T2), ac, Math.PI - ac, Math.PI + ac, T2 - ac].sort((p, q) => p - q);
  as.push(as[0] + T2);
  for (let k = 0; k + 1 < as.length; k++) {
    const a0 = as[k], a1 = as[k + 1];
    if (a1 - a0 < 1e-6) continue;
    const i0 = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r], i1 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r], e0 = edge(a0), e1 = edge(a1);
    m.quad([x, i0[1], i0[0]], [x, i1[1], i1[0]], [x, e1[1], e1[0]], [x, e0[1], e0[0]], o);
  }
  return m;
}

// ── место для движка изнанки (main.js): вход наверху, старт, пол, где стоит, мороз, вещи, формы, носитель, шёпоты ──
export const PLACE_U7 = { key: 'u7', entrance: 'park_freezer', start: U7.START, starts: lineStarts('u7'), floor: u7Floor, area: u7Area, cold: u7Cold, targets: u7Targets, build: buildU7, medium: u7Medium, whispers: a => U7_WHISPERS[a] || null };
