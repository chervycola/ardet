// ═══════════════════════════════════════
// МЕСТА ГОРОДКА В ОБЪЁМЕ — этап 1 плана (weave/MODEL_PLAN_2026-12-11.md; слово автора 11.12: «осмысли план работ
// по моделированию надземных локаций и начинай от центра эпохам»). Формы собраны по рисункам игры
// (sprites/locations/canon.js, world/house.js, world/folk.js), в тех же мерах: единица — точка рисунка.
// Оси формы: x — вправо для смотрящего с юга, y — вверх от земли, z — к смотрящему; начало — середина низа места.
// Во сколько раз форма крупнее рисунка и где её упоры — в таблице TOWN_BUILDS (как BUILDS в models.js).
// Краски — канона: камень и дерево тоном, тёплого нет (свечи здесь не горят), киноварь — только там, где она в рисунке.
// ═══════════════════════════════════════
import { paced } from './roadkit.js';
import { C } from './mesh.js';
import { T, hh, NIGHT } from './models.js';
import { houseFloor, HOUSE_BLOCKERS, HOUSE_CLEAR, HOUSE_HOLE } from './wakehouse.js';
import { buildHouse } from './q_house.js';
import { liveHouse, houseNear } from './q_house_live.js';
import { buildMailbox, liveMailbox, mailNear } from './q_mailbox.js';
import { buildGates, gatesWood, gatesAsh, liveGates, glowGates, closeGates, gateSeats, pace, webLamp } from './q_gates.js'; import { past } from './q_ash.js';   // врата: weave/QUALITY_2027-01-02.md
import { buildCross, liveCross, glowCross, closeCross, crossFloor } from './q_cross.js';                       // крест с тёплым камнем
import { buildTent, TENT, TENT_FEET, TENT_CLEAR, TENT_MORE } from './q_tent.js';                      // палатка Старца — своим файлом
export { buildTent, TENT };
import { buildRadio, liveRadio, LIVES as RADIO_LIVES, FEET as RADIO_FEET, CLOSE as RADIO_CLOSE } from './q_radio.js';
export { RADIO, radioLight, phoneSlot } from './q_radio.js';
import { buildChurch, churchAlive, churchFloor, CHURCH_CLOSE, FALLEN } from './q_church.js';   // церковь: рёбра без сводов, водомёты; на одном — поздний
import { buildFountain, liveFountain, FOUNTAIN_CLOSE } from './q_fountain.js';   // фонтан: ангел с трубой, танец по борту, голова в чаше
import { buildTheater, liveTheater, peopleFigs, seatTargets, theaterFloor, LAMPS as STAGE_LAMPS, THEATER_FEET } from './playshow.js';   // Театр Теней: сцена, труппа, скамья (weave/THEATER_2027-01-01.md)
export { buildTheater, liveTheater, showTurn, viewerEyes } from './playshow.js';
export { fountainBubble, fountainCoinSpots, liveFountain, buildFountain } from './q_fountain.js';
export { churchLight, churchSunlit, churchFade, liveChurch, buildChurch } from './q_church.js';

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

// ── ДОМ ПРОБУЖДЕНИЯ ── изнутри — wakehouse.js (комната, сени, дверь, вещи), снаружи — q_house.js
// почтовый ящик у дома — q_mailbox.js


// ── ТАБЛИЦА: место, сборщик, во сколько раз крупнее рисунка, сдвиг, упоры ([x0, x1, z0, z1] — брус, [x, z, r] — круг),
// поляна ([x0, x1, z0, z1] — где форма встала: деревья и мелочь поля оттуда убираются: игра сажала их вокруг рисунка,
// а форма крупнее) ──
// Крупнее рисунка — по слову автора 11.12 «постройки увеличивай»: дом ×2 (дверь выше странника), церковь ×3 и радио ×4
// (как было у рисунка в толщину), театр ×2,4, крест и фонтан ×1,5; палатка и врата — в меру рисунка (п)
export const TOWN_BUILDS = [
  ['cross', buildCross, 1.5, [0, 0], [[0, 0, 4.6], [9.4, 6.2, 2.9]], [-20, 20, -20, 20], { live: liveCross, own: paced(), glow: { build: glowCross, every: d => (d < 200 ? 0 : 30) }, close: { r: 84, build: closeCross }, floor: crossFloor, floorBox: [-22.4, 22.4, -22.4, 22.4], step: 'ground' }],
  // дом пробуждения: земля под ним вырезана — пол свой; упоры — стены с проёмами и мебель; дверь держит main.js, пока закрыта
  ['wake_house', buildHouse, 2, [0, 0], HOUSE_BLOCKERS, HOUSE_CLEAR, { holes: [['p', ...HOUSE_HOLE]], floor: houseFloor, floorBox: [-18.6, 18.6, -30.6, 2.2], live: liveHouse, close: { r: 150, build: houseNear }, view: [112, 6] }],
  // дом вдвое крупнее своего рисунка, а ящик стоял по рисунку — в его южной стене: шедший от двери к костру упирался в него
  // (проверка сведённого 23.12). Сдвиг ставит его к углу дома так же, как на рисунке: 9 ед. от стены до столбика
  ['house_mailbox', buildMailbox, 1, [17, 0], [[0, 0, 2.2]], null, { live: liveMailbox, close: { r: 130, build: mailNear } }],
  ['church', buildChurch, 3, [0, 0], [[-30.5, -6, -3, 0], [6, 30.5, -3, 0], [-30.5, -27.5, -84, -3], [27.5, 30.5, -84, -3], [-30.5, 30.5, -84, -81], [-38.5, -30.5, -84, 0], [30.5, 38.5, -84, 0], [-51, -39, -8, 8], [39, 51, -8, 8], [-6.4, 6.4, -80.6, -74.2], ...[-1, 1].flatMap(s => [-23, -43, -63, -81.4].map(z => [s < 0 ? -46 : 38.5, s < 0 ? -38.5 : 46, z - 2.5, z + 2.5])), ...[-1, 1].flatMap(s => [-63, -43, -23, -3.7].map(z => [s < 0 ? -27.5 : 25.2, s < 0 ? -25.2 : 27.5, z - 1.6, z + 1.6])), [...FALLEN, 2.6]], [-53, 53, -87, 10], { live: churchAlive, close: CHURCH_CLOSE, floor: churchFloor, floorBox: [-27.5, 27.5, -81, 0.1], clears: [[39, 62, 4, 19], [-51, -39, 8, 19]] }],
  // театр и радио в рисунке — соседи; выросшие, они въехали бы друг в друга: театр сдвинут на двадцать восемь точек
  // к востоку, мачта — на сорок пять к западу (п)
  ['theater', buildTheater, 2.4, [28, 0], THEATER_FEET, [-61, 61, -72, 3], { live: liveTheater, people: peopleFigs, seats: seatTargets, lamps: STAGE_LAMPS, lampsOnly: true, floor: theaterFloor, floorBox: [-42, 42, -52, 7], clears: [[-33, 30, 3, 58], [32, 50, 24, 54], [-89, -82, 123, 130]], view: [150, 4] }],   // clears: между скамьёй и городком за сценой стволов нет, у афиши — тоже; третья — сухая ель поодаль: со скамьи она росла из кепки того, кто горит
  ['tent', buildTent, 1, [0, 0], TENT_FEET, TENT_CLEAR, TENT_MORE],
  ['radio', buildRadio, 4, [-45, 0], RADIO_FEET, [-28, 28, -35, 9], { live: liveRadio, own: paced(300), lives: RADIO_LIVES, close: RADIO_CLOSE }],
  ['gates', buildGates, 1, [0, 0], [[-21, -11, -5, 5], [11, 21, -5, 5], [26.4, 37.6, -11.6, -1], [-20.4, -13, 6, 9.6], [8.4, -12.8, 2.3]], [-34, 34, -33, 20], { wood: gatesWood, ash: gatesAsh, feetOn: i => i !== 3 || past('gates') < 24, live: liveGates, own: pace, glow: { build: glowGates, every: d => (d < 200 ? 0 : d < 700 ? 3 : 30) }, close: { r: 84, build: closeGates }, lamps: [webLamp], seats: gateSeats, press: [{ x: 28, y: 19.5, z: 15.4, r: 8, size: 5, reach: 21 }] }],
  ['fountain', buildFountain, 1.5, [0, 0], [[0, -16, 20.5], [21.6, -9, 2.2]], [-25, 25, -41, 9], { live: liveFountain, close: FOUNTAIN_CLOSE }],
];
