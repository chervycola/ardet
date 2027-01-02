// ═══════════════════════════════════════
// ДОМ ПРОБУЖДЕНИЯ В РАЗВАЛИНАХ — здесь просыпаются после падения (weave/TOWN_RUINS_2026-12-24.md §2). Та же комната
// (wakehouse.js, те же меры HS и строка таблицы ×2), но крыши нет, восточная стена рухнула наружу и лежит во дворе обоями вверх. В проломе,
// между обломанным краем северной стены и печью, — ночь и далеко один костёр. Стоят: печь с трубой; дверь в своей раме, изнутри
// на ней «ВЫХОДА НЕТ», а стены рядом с ней нет; западный щипец с обломком конька; северная стена с окном и следом снятой рамы.
// Своя кровать смята, как была. Вторая застелена так же туго, и на ней ни крошки — хотя обломки кругом.
// Слова у вещей комнаты прежние (src/world/house.js THINGS): они и так о том, что здесь есть.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T } from './inks.js';
import { HS, HOUSE_CLEAR, HOUSE_HOLE, houseFloor, paper, bed, stool, stove, windowFrame, doorLeaf, boots, spill } from './wakehouse.js';
import { houseAfter, chimney, bricks } from './q_house.js';
import { doorFace } from './q_house_live.js';
import { brickWall, jag, plate, heap, chunk, drift, mossPad, span, sash, dice, CUT } from './ruinkit.js';
import { buildRuinMailbox, liveRuinMailbox } from './q_mailbox.js';

const R = (tone, more) => ({ tone, code: C.GROUND, emis: 0, ...more });
const W = HS.W, D = HS.D, FL = HS.FL, IN = { x0: -17, x1: 17, z0: -29, z1: -1 };
const wallIn = R(0.5), wallOut = T(0.34), brk = CUT(), beam = T(0.17);
const bar = (m, a, b, w = 0.42, h = 0.72) => span(m, a, b, L => m.box(-w, -h, 0, w, h, L, { ...beam, id: m.id() }));       // брус: дом деревянный, железа в нём нет
// высота стен сейчас — вдоль каждой, от земли (в мерах формы): по ней и кладка, и обои, и упоры
const NORTH = jag([[-18, 20], [-11, 21.5], [-7.4, 18.5], [0.4, 17.6], [4.4, 16], [6, 11], [8, 7.4], [9.6, 3], [12, 1.8], [18, 1.2]], { rough: 0.5, run: 0.45, seed: 4 });
const WEST = jag([[-30, 20], [-24, 23.5], [-15, 33], [-11.5, 27], [-9, 21], [-5, 18], [-1, 13], [0, 12]], { rough: 0.6, run: 0.45, seed: 7 });
const FRONT = jag([[-18, 12.5], [-14.6, 15.6], [-8, 14.4], [-6.4, 10], [-5.6, 12], [-4, 15.8], [4, 15.8], [5, 12.4], [5.9, 6], [7.6, 2.2], [18, 1.1]], { rough: 0.35, run: 0.45, seed: 9 });
const EAST = jag([[-30, 1.2], [-24, 1.8], [-17, 1.4], [-15.8, 5.4], [-10.2, 6.2], [-9.4, 1.9], [-4, 1.2], [0, 1.1]], { rough: 0.3, run: 0.45, seed: 11 });

export const RUIN_HOUSE_BLOCKERS = [
  [-18.5, 8.6, -30.5, -27.4], [-18.5, -15.4, -30.5, 0.5],                                                                            // северная стена и западная
  [-18.5, HS.DOOR.x0 - 0.2, -2.6, 0.5], [HS.DOOR.x1 + 0.2, 6.2, -2.6, 0.5],                                                           // фасад: слева стена с окном, справа — только косяк
  [-17.6, -7.1, 0.5, 3.3],                                                                                                            // жесть с крыши — стоит у стены (q_house.js goods)
  [0.4, 8.4, -11.4, -8.2],                                                                                                            // кусок стенки сеней с крючками
  [HS.BED.x0, HS.BED.x1, HS.BED.z0, HS.BED.z1], [HS.BED2.x0, HS.BED2.x1, HS.BED2.z0, HS.BED2.z1],
  [HS.BED2.x1, 18.5, -30.5, HS.STOVE.z0 + 0.2], [HS.STOVE.x0 - 0.5, 18.5, HS.STOVE.z0 - 0.5, HS.STOVE.z1 + 0.5], [HS.STOOL.x, HS.STOOL.z, 2.1],
];
// рухнувшая стена: куски плашмя, обоями вверх — [середина x, z, ширина, глубина, поворот, наклон, рваные стороны]
const FALLEN = [[29.6, -23.4, 19, 10.4, 0.05, 0.045, 'es', 3], [27.2, -12.2, 13, 8.2, -0.09, 0.07, 'enw', 5], [30.4, -4.2, 17, 6.6, 0.12, 0.035, 'ew', 8]];

export function buildRuinHouse(m, g = () => 0, opt = {}) {
  const { DOOR, WIN_Y, WIN_S, WIN_N, SENI, STOVE } = HS, winN = { a0: WIN_N[0], a1: WIN_N[1], y0: WIN_Y[0], y1: WIN_Y[1] }, winL = { a0: WIN_S[0][0], a1: WIN_S[0][1], y0: WIN_Y[0], y1: WIN_Y[1] }, B = { step: 2, tooth: 1.5, y0: -4, brk };
  // стены: внутренняя грань — обои (растром по свету, как земля), наружная — камень
  brickWall(m, { ...B, a0: -W, a1: W, at: IN.z0, t: 1.2, top: NORTH, holes: [winN], ink: wallIn, back: wallOut });
  brickWall(m, { ...B, along: 'z', a0: -D, a1: 0, at: IN.x0, t: 1.2, top: WEST, ink: wallIn, back: T(0.3) });
  brickWall(m, { ...B, a0: -W, a1: W, at: 0, t: 1.1, top: FRONT, holes: [winL, { a0: DOOR.x0, a1: DOOR.x1, y0: -5, y1: DOOR.y1 }], ink: wallOut, back: wallIn });
  brickWall(m, { ...B, along: 'z', a0: -D, a1: 0, at: W, t: 1.2, top: EAST, ink: T(0.34), back: wallIn });
  // окна: в северной стене рама цела; у фасада — выбита
  windowFrame(m, WIN_N[0], WIN_N[1], IN.z0, 1, true); sash(m, winL.a0, winL.a1, WIN_Y[0], WIN_Y[1], -0.6, { bar: 0.4, miss: 0.6, glass: 3, seed: 6 }); m.box(winL.a0 - 1.2, WIN_Y[0] - 1.6, 0, winL.a1 + 1.2, WIN_Y[0] - 0.8, 0.9, T(0.72));
  { const f = T(0.16, { id: m.id() }); m.box(DOOR.x0 - 0.5, 0, 0, DOOR.x0, DOOR.y1 + 0.5, 0.25, f); m.box(DOOR.x1, 0, 0, DOOR.x1 + 0.5, DOOR.y1 + 0.5, 0.25, f); m.box(DOOR.x0 - 0.5, DOOR.y1, 0, DOOR.x1 + 0.5, DOOR.y1 + 0.5, 0.25, f);   // рама двери — с обеих сторон
    m.box(DOOR.x0 - 0.5, FL, -1.35, DOOR.x0, DOOR.y1 + 0.5, -1.1, f); m.box(DOOR.x1, FL, -1.35, DOOR.x1 + 0.5, DOOR.y1 + 0.5, -1.1, f); m.box(DOOR.x0 - 0.5, DOOR.y1, -1.35, DOOR.x1 + 0.5, DOOR.y1 + 0.5, -1.1, f); }
  houseAfter(m, g); bricks(m, 'w', [[2.4, 8.6, 4, 3], [13.4, 5, 3, 7], [24.2, 7.4, 4, 12], [13.6, 20.6, 4, 21], [4.2, 15.6, 2, 30]], 0.3, 0.1, 29.9, u => WEST(u - D)); bricks(m, 'n', [[13.4, 10.6, 4, 5], [1.2, 15.2, 2, 9], [-4.6, 5.4, 3, 15]], 0.68, -8, 17.9, u => NORTH(-u)); bricks(m, 's', [[-16.6, 9.6, 3, 8]], 0.48, -17.9, -14.2, FRONT);                                                                                                                  // ступень, косяки, дощечка, барабан, жесть, крюки: что осталось от чужого (q_house.js)
  // обои: где стена ещё выше панели — плинтус и панель, выше — узор по высоте слома; светлый след снятой рамы и гвоздь
  const above = (f, k = 0.8) => (a, y) => y > f(a) - k, inN = (a, y) => (a > WIN_N[0] - 0.9 && a < WIN_N[1] + 0.9 && y > WIN_Y[0] - 1.2 && y < WIN_Y[1] + 0.9) || (a > HS.FRAME.x0 - 0.5 && a < HS.FRAME.x1 + 0.5 && y > HS.FRAME.y0 - 0.5);
  paper(m, 'n', IN.x0, 7.6, IN.z0, 3, (a, y) => inN(a, y) || above(NORTH)(a, y)); paper(m, 'w', IN.z0, -1.2, IN.x0, 5, above(WEST)); paper(m, 's', IN.x0, -6.2, -1.1, 9, (a, y) => above(FRONT)(a, y) || (a > winL.a0 - 0.9 && a < winL.a1 + 0.9 && y > WIN_Y[0] - 1.2));
  { const { x0, x1, y0, y1 } = HS.FRAME, z = IN.z0 + 0.05, id = m.id(); m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], R(0.62, { id })); m.box(x0, y1 - 0.12, IN.z0, x1, y1, z + 0.02, R(0.74, { id })); m.box(x0, y0, IN.z0, x0 + 0.12, y1, z + 0.02, R(0.74, { id })); m.box((x0 + x1) / 2 - 0.07, y1 + 0.5, IN.z0, (x0 + x1) / 2 + 0.07, y1 + 0.9, IN.z0 + 0.45, T(0.1)); }
  // пол: доски вдоль дома; у пролома их нет через одну — торчат лаги, между ними земля
  for (let z = IN.z0, k = 0; z < 0; z += 2, k++) { const cut = [17, 17, 17, 17, 17, 17, 17, 17, 17, 17, 14.2, 17, 11.8, 16.2, 13.4][k] ?? 17, id = 60 + k, z1 = Math.min(0, z + 2), o = R(k % 2 ? 0.56 : 0.62, { id }); m.quad([IN.x0, FL, z1], [cut, FL, z1], [cut, FL, z], [IN.x0, FL, z], o); m.quad([cut, FL - 0.4, z1], [cut, FL - 0.4, z], [cut, FL, z], [cut, FL, z1], o); }
  m.quad([IN.x0, FL - 0.5, 0], [W, FL - 0.5, 0], [W, FL - 0.5, IN.z0], [IN.x0, FL - 0.5, IN.z0], R(0.2, { id: m.id() }));
  // сени: от стенки остался кусок с двумя пустыми крючками и низ вдоль пола
  brickWall(m, { a0: HS.GAP[1], a1: 8.2, at: SENI.z0, t: 0.6, y0: FL - 0.2, top: jag([[0.5, 13.6], [5.9, 13.2], [6.8, 8], [8.2, 3]], { rough: 0.3, run: 0.45, seed: 5 }), step: 1.6, tooth: 0.9, ink: R(0.36), back: R(0.36), brk: T(0.6) });
  m.box(HS.GAP[1] - 0.05, FL, SENI.z0 - 0.75, HS.GAP[1] + 0.3, 13.2, SENI.z0 + 0.12, beam); m.box(8.2, FL, SENI.z0 - 0.6, W - 1.2, FL + 0.5, SENI.z0, R(0.3)); m.box(SENI.x0 - 0.5, FL, SENI.z0 - 0.6, HS.GAP[0], FL + 0.7, SENI.z0, R(0.3)); m.box(SENI.x0 - 0.5, FL, SENI.z0, SENI.x0, FL + 0.6, -1.2, R(0.3));
  for (const x of [3, 5.6]) { const o = T(0.14, { id: m.id() }), z = SENI.z0; m.box(x - 0.09, 11.5, z, x + 0.09, 12.5, z + 0.18, o); m.box(x - 0.09, 11.5, z + 0.18, x + 0.09, 11.68, z + 0.62, o); m.box(x - 0.09, 11.68, z + 0.5, x + 0.09, 12.0, z + 0.62, o); }
  // вещи — те же
  bed(m, HS.BED, false); bed(m, HS.BED2, true); stool(m, opt); stove(m);
  chimney(m, { y0: FL + STOVE.h + 0.8, top: 37.4 });                                                                                            // печная труба стоит одна: верх обломан; прежняя крыша держалась за неё
  // щипец: стропила по западной стене и обломок конька — в небо; две балки потолка торчат из стены
  const S0 = [-16.4, 18.2, -29.4], TOP = [-16.4, 34.6, -15];
  bar(m, S0, TOP); bar(m, [-16.4, 14.6, -0.6], [-16.4, 28, -11.6]); bar(m, [-12.4, 20, -27.8], [-12.2, 33.6, -15.8]); m.tube([[-20.6, 35.2, -15], [-7.4, 33.7, -15.4]], u => 0.86 - 0.14 * u, 6, { ...beam, cap: true, hatch: 'along' });       // конёк — то же бревно с торчащим концом
  for (const [z, x1, dy] of [[-26.6, -8.6, 0.8], [-20.4, -11.4, 2.2], [-8.2, -9.4, 1.4]]) bar(m, [-17.4, 17.4, z], [x1, 17.4 - dy, z + 0.6], 0.5, 0.6);
  // рухнувшая восточная стена: плашмя во дворе, обоями вверх
  FALLEN.forEach(([x, z, w, d, ry, rx, broke, seed]) => {
    const y = g(x, z) + 0.85; m.push().move(x, y, z).rotY(ry).rotZ(-rx);
    const pts = plateOf(w, d, broke, seed); plate(m, pts, 1, R(0.5), brk); const pid = m.id(), q = dice(seed * 3), inside = (px, pz) => { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((b[0] - a[0]) * (pz - a[1]) - (b[1] - a[1]) * (px - a[0]) > -0.5 * Math.hypot(b[0] - a[0], b[1] - a[1])) return false; } return true; };
    for (let u = -w / 2 + 1; u < w / 2; u += 2.2) for (let v = -d / 2 + 0.8 + ((Math.round(u * 10) % 44) ? 1.1 : 0); v < d / 2; v += 3.3) if (inside(u, v) && q() > 0.24) m.quad([u - 0.16, 0.03, v + 0.16], [u + 0.16, 0.03, v + 0.16], [u + 0.16, 0.03, v - 0.16], [u - 0.16, 0.03, v - 0.16], R(0.8, { id: pid }));
    m.pop();
  });
  // обломки: у северо-восточного угла, за фасадом, у подошвы; на второй кровати — ни крошки
  const f0 = (x, z) => (x < IN.x1 && x > IN.x0 && z > IN.z0 && z < 0 ? FL : g(x, z));
  heap(m, 14.6, -25.4, 4.2, 3.2, 3, { g: f0, n: 7, size: [0.8, 2.2], slabs: 1, long: 0 }); heap(m, 11.4, 4.4, 4, 2, 6, { g, n: 5, size: [0.9, 2.2], slabs: 1, long: 0 }); heap(m, -13, -33.6, 7, 4, 8, { g, n: 7, size: [1, 3], long: 0 });
  { const q = dice(17), bit = T(0.4, { id: m.id() }); for (let k = 0; k < 13; k++) { const x = q(7.5, 24), z = q(-8.6, 6); if (Math.abs(x - HS.BOOTS.x) < 3 && z > -6) continue; m.push().move(x, f0(x, z), z).rotY(q(0, 6)); chunk(m, q(0.6, 1.5), 40 + k, bit); m.pop(); } }
  m.push().move(-13.2, FL + 0.7, -7.4).rotY(0.5).rotZ(0.1); m.box(-0.5, -0.4, -5.4, 0.5, 0.4, 5.4, beam); m.pop(); m.push().move(-10.6, FL + 0.6, -5.4).rotY(-0.4); m.box(-0.45, -0.4, -4, 0.45, 0.4, 4, beam); m.pop();   // стропила, упавшие в комнату у западной стены
  // песок: вошёл через пролом языком — до печи и до порога; у кровати, где проснулся, его ещё нет
  drift(m, 16.4, -4.6, 9, 11, 1.7, { yaw: -Math.PI / 2, g: () => FL, tone: 0.56, seed: 2 }); drift(m, 12.6, -8.6, 9, 4.6, 1.2, { yaw: 0.15, g: () => FL, tone: 0.54, seed: 4 }); drift(m, -17.6, 1.4, 14, 5, 1.6, { yaw: 0, g, tone: 0.5, seed: 6 });
  mossPad(m, -15.2, -12.6, 2.6, { y: FL, h: 0.5, seed: 2, tufts: 7 }); mossPad(m, 24.5, -19.4, 2.4, { g: (x, z) => g(x, z) + 0.95, h: 0.5, seed: 5, tufts: 6 }); mossPad(m, -7.1, 2.1, 1.3, { g, h: 0.4, seed: 7, tufts: 4 });
  if (!opt.live) { doorLeaf(m, 0); boots(m); }
  return m;
}
// контур куска стены: одна сторона (у цоколя) ровная, прочие рваные; обход — как у plate
function plateOf(w, d, broke, seed) {
  const q = dice(seed), x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, e = s => (broke.includes(s) ? 1 : 0);
  return [[x0 + e('w') * q(0.4, 2), z1 - e('s') * q(0, 1)], [x1 - e('e') * q(1, 5), z1 - e('s') * q(0.4, 1.6)], [x1 - e('e') * q(0, 1.2), z1 - d * q(0.35, 0.6)], [x1 - e('e') * q(2, 6), z0 + e('n') * q(0.3, 1.4)], [x0 + e('w') * q(0, 1.6), z0 + e('n') * q(0, 1)]].reverse();
}
// живое: дверь на петлях, ботинки у порога, песок у них; ни луча из окна, ни полосы под дверью — крыши нет, свет отовсюду один
export function liveRuinHouse(m, tk, E) {
  const H = E.house || {}, dist = H.dist ?? 999;
  doorLeaf(m, H.door || 0, dist < 8 ? 1 : dist < 18 ? (18 - dist) / 10 : 0); if (dist < 90) doorFace(m, H.door || 0);
  if (H.boots) boots(m); if (H.spill && H.near !== false) spill(m, H.spill);
}
const YARD = [HOUSE_CLEAR[0], 42, -37, 9];                                                                     // двор — вместе с рухнувшей стеной: домов квартала и деревьев на ней нет
export const RUIN_HOME = [
  ['wake_house', buildRuinHouse, 2, [0, 0], RUIN_HOUSE_BLOCKERS, YARD, { holes: [['p', ...HOUSE_HOLE]], floor: houseFloor, floorBox: [-18.6, 18.6, -30.6, 2.2], live: liveRuinHouse, view: [70, 4],
    // из «стены, крыша, дверь» цела одна дверь: она и есть целая вещь — стоит у всех
    whole: { forAll: true, at: [0, 7, 1.4], r: 7, size: 7, words: [{ say: 'Здесь просыпаются.' }], stamp: 'once' } }],
  // ящик у двери — первая бумага развалин: извещение о неявке в место, которого нет
  ['house_mailbox', buildRuinMailbox, 1, [17, 0], [[3.2, 0.9, 4]], null, { live: liveRuinMailbox, whole: { forAll: true, at: [4, 6, 4], r: 12, size: 8, words: ['В почтовом ящике — извещение'], stamp: 'returned' } }],
];
