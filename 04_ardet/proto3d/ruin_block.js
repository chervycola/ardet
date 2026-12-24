// ═══════════════════════════════════════
// ДОМ №7 В РАЗВАЛИНАХ — от двенадцати этажей осталась лестничная клетка до третьего (weave/TOWN_RUINS_2026-12-24.md §3).
// На неё можно взойти: тропа упирается в портал подъезда, за ним марш вверх, вокруг шахты лифта — ещё два. Наверху площадка: вход
// в сорок вторую без квартиры, «правое окно» без стены вокруг, и отсюда виден весь городок с одним огнём. У входа блюдце: слова о нём
// написаны давно (осмотр палатки: «У входа — блюдце. Молоко свежее. В мёртвом городе. Третий этаж.») — теперь это точное описание.
// Целая вещь — если странник осматривал дом: дверь тринадцатой с двадцатью замками, все открыты, и надпись на стене подъезда.
// Меры — единицы мира (строка таблицы ×1): странник 24. Начало — середина места, фасад — z = 0, дом уходит на −z.
// ═══════════════════════════════════════
import { T, hh, BONE, BONE_D } from './inks.js';
import { brickWall, panelWall, plate, plateOutline, rebar, heap, ibeam, flight, mossPad, drift, jag, dice, CONC, HOLE, IRONW } from './ruinkit.js';

// лестница: шахта — квадрат вокруг (cx, cz); полосы маршей шириной B вокруг неё; пролёт — L, этаж — 2 марша по H
export const STAIR = { cx: -15, cz: -46, S: 12, B: 14, H: 19, N: 8 };
const { cx, cz, S, B, H, N } = STAIR, XE = cx + S, XW = cx - S, ZN = cz - S, ZS0 = cz + S, L = S * 2;   // грани шахты: восток, запад, север, юг
const TOP = { x0: XW - B, x1: XW + 20, z0: ZS0, z1: ZS0 + 20, y: H * 3 };                                 // площадка третьего этажа
const foot0 = g => g(XE + B / 2, ZS0) + 0.2;                                                                  // откуда начинается первый марш
// пол под ногами: марши — ровным подъёмом, площадки — вровень; мимо них — земля. Стыки без уступа: на уступ, даже в палец, вязкий ход
// не всходит (крутизна меряется на шаг), поэтому полступеньки марша нарастают от его начала и сходят к концу, а низ растёт из самой земли
const rampY = u => H * u + H / N / 2 * Math.min(1, u * 6, (1 - u) * 6);
export function stairFloor(x, z, g = () => 0) {
  if (x >= XE && x <= XE + B) { if (z <= ZS0 && z >= ZN) { const u = (ZS0 - z) / L, k = Math.min(1, u * 5); return g(x, z) * (1 - k) + (foot0(g) * (1 - u) + rampY(u)) * k; } if (z < ZN && z >= ZN - B) return H; }
  if (z < ZN && z >= ZN - B) { if (x < XE && x >= XW) return H + rampY((XE - x) / L); if (x < XW && x >= XW - B) return H * 2; }
  if (x < XW && x >= XW - B && z >= ZN && z <= ZS0) return H * 2 + rampY((z - ZN) / L);
  if (x >= TOP.x0 && x <= TOP.x1 && z > TOP.z0 && z <= TOP.z1) return TOP.y;
  return undefined;
}

// ── надпись на стене подъезда: белой краской, от руки. Буквы — мазками, меры знака 4 × 6 ──
const GLYPH = { Ж: [[0, 6, 1.7, 3], [0, 0, 1.7, 3], [2, 0, 2, 6], [4, 6, 2.3, 3], [4, 0, 2.3, 3]], И: [[0, 0, 0, 6], [0, 0.4, 3.6, 5.6], [3.6, 0, 3.6, 6]], Л: [[0, 0, 1.6, 6], [1.6, 6, 3.4, 6], [3.4, 6, 3.4, 0]], Ь: [[0, 0, 0, 6], [0, 0, 2.8, 0.2], [2.8, 0.2, 2.8, 2.8], [2.8, 2.8, 0, 3]], Ц: [[0, 6, 0, 0], [0, 0, 3.4, 0], [3, 0, 3, 6], [3.6, 0, 3.6, -1.3]], Ы: [[0, 0, 0, 6], [0, 0, 2, 0], [2, 0, 2, 2.8], [2, 2.8, 0, 3], [3.7, 0, 3.7, 6]], С: [[3.4, 5.6, 1, 6], [1, 6, 0, 4.4], [0, 4.4, 0, 1.4], [0, 1.4, 1.2, 0], [1.2, 0, 3.5, 0.5]], Ъ: [[0, 6, 1.2, 6], [1.2, 6, 1.2, 0], [1.2, 0, 3.4, 0.2], [3.4, 0.2, 3.4, 2.7], [3.4, 2.7, 1.2, 3]], Е: [[0, 0, 0, 6], [0, 6, 3, 6], [0, 3.1, 2.4, 3.1], [0, 0, 3.2, 0]], Х: [[0, 0, 3.6, 6], [0, 6, 3.4, 0]], А: [[0, 0, 1.8, 6], [1.8, 6, 3.6, 0], [0.7, 2.2, 3, 2.2]], Р: [[0, 0, 0, 6], [0, 6, 2.8, 5.8], [2.8, 5.8, 2.8, 3.2], [2.8, 3.2, 0, 3]], Н: [[0, 0, 0, 6], [3.4, 0, 3.4, 6], [0, 3.1, 3.4, 3.1]], Ш: [[0, 6, 0, 0], [0, 0, 4, 0], [2, 0, 2, 5.8], [4, 0, 4, 6]], П: [[0, 0, 0, 6], [0, 6, 3.4, 6], [3.4, 6, 3.4, 0]], О: [[1, 0, 0, 1.6], [0, 1.6, 0, 4.6], [0, 4.6, 1.2, 6], [1.2, 6, 2.8, 6], [2.8, 6, 3.6, 4.4], [3.6, 4.4, 3.6, 1.4], [3.6, 1.4, 2.6, 0], [2.6, 0, 1, 0]] };
export const WALL_WORDS = ['ЖИЛЬЦЫ СЪЕХАЛИ', 'РАНЬШЕ ПОЖАРА'];                                            // дословно — осмотр дома (looks.js ruins)
function paint(m, str, x, y, z, k, seed) {
  const id = m.id(), o = { ...BONE, id }; let cur = x;
  [...str].forEach((ch, i) => { const dy = (hh(i, seed, 1) - 0.5) * 0.7 * k; for (const [ax, ay, bx, by] of GLYPH[ch] || []) { const dx = bx - ax, d2 = by - ay, l = Math.hypot(dx, d2) || 1, w = 0.36 * (0.8 + 0.4 * hh(i, ay + bx, seed)), nx = -d2 / l * w, ny = dx / l * w, P = (px, py) => [cur + px * k, y + py * k + dy, z]; m.quad(P(ax - nx, ay - ny), P(bx - nx, by - ny), P(bx + nx, by + ny), P(ax + nx, ay + ny), o); m.quad(P(ax + nx, ay + ny), P(bx + nx, by + ny), P(bx - nx, by - ny), P(ax - nx, ay - ny), o); }
    cur += (ch === ' ' ? 3.6 : 5.2) * k; });
}

export function buildRuinBlock(m, g = () => 0, { whole = false } = {}) {
  const y0 = foot0(g), t = 2.4;
  // ── лестничная клетка: три марша вокруг шахты, площадки, столбы под углами ──
  const mid = c => c + B / 2;
  m.push().move(XE + B / 2, y0, ZS0); flight(m, N, B, L / N, (H - y0) / N); m.pop();
  m.push().move(XE, H, ZN - B / 2).rotY(Math.PI / 2); flight(m, N, B, L / N, H / N); m.pop();
  m.push().move(XW - B / 2, H * 2, ZN).rotY(Math.PI); flight(m, N, B, L / N, H / N); m.pop();
  const land = (x, z, w, d, y, broke, seed) => { m.push().move(x, y, z); plate(m, plateOutline(w, d, { broke, seed, bite: 0.1 }), t, CONC(0.04)); m.pop(); };
  land(XE + B / 2, ZN - B / 2, B + 0.6, B + 0.6, H, '', 1); land(XW - B / 2, ZN - B / 2, B + 0.6, B + 0.6, H * 2, 'w', 2); land((TOP.x0 + TOP.x1) / 2, (TOP.z0 + TOP.z1) / 2, TOP.x1 - TOP.x0, TOP.z1 - TOP.z0, TOP.y, 'e', 5);
  rebar(m, [TOP.x1 - 1.5, TOP.y - 1.3, mid(TOP.z0) + 2], [1, 0, 0.1], [0, 0, 14], 6, 8, 3); rebar(m, [XW - B - 0.2, H * 2 - 1.2, ZN - B / 2], [-1, 0.1, 0], [0, 0, 9], 4, 6, 5);
  { const id = m.id(), o = CONC(-0.12, { id }); for (const [x, z, y] of [[XE + B - 1.4, ZN - B + 1.4, H], [XW - B + 1.4, ZN - B + 1.4, H * 2], [XW - B + 1.4, TOP.z1 - 1.4, TOP.y], [TOP.x1 - 6, TOP.z1 - 1.4, TOP.y]]) m.box(x - 1.4, -8, z - 1.4, x + 1.4, y - t, z + 1.4, o); }
  // поручни: два колена уцелело, третье сорвано и висит
  { const id = m.id(), o = IRONW(0, { id }), rail = (P, h) => { m.tube(P.map(([x, y, z]) => [x, y + h, z]), 0.36, 4, o); for (const [x, y, z] of P) m.tube([[x, y, z], [x, y + h, z]], 0.28, 3, o); };
    rail([[XE + B - 0.8, y0 + 2, ZS0 - 1], [XE + B - 0.8, (y0 + H) / 2, cz], [XE + B - 0.8, H, ZN], [XE + B - 0.8, H, ZN - B + 1]], 11); rail([[XE - 3, H + 3, ZN - B + 0.8], [cx, H * 1.5, ZN - B + 0.8]], 11);
    m.tube([[cx, H * 1.5 + 11, ZN - B + 0.8], [cx - 5, H * 1.5 + 9, ZN - B - 1], [cx - 8, H * 1.5 - 4, ZN - B - 2]], 0.34, 4, o); }
  // ── шахта лифта: четыре панели, верх обломан; на третьем — чёрный проём без дверей ──
  const sh = (o) => panelWall(m, { t: 1.8, y0: -8, ink: CONC(-0.06), ...o }), door = (a0, a1, y) => ({ a0, a1, y0: y, y1: y + 18 });
  sh({ a0: XW, a1: XE, at: ZS0 - 0.4, pts: [[XW, 96], [XW + 9, 101], [XW + 13, 90], [XE, 86]], holes: [door(cx - 6.5, cx + 2.5, TOP.y + 0.6)] });
  sh({ a0: XW, a1: XE, at: ZN + 2, pts: [[XW, 92], [cx, 78], [XE, 71]] }); sh({ along: 'z', a0: ZN + 0.4, a1: ZS0 - 0.4, at: XE - 0.4, pts: [[ZN, 71], [cz, 74], [ZS0, 86]], holes: [door(cz + 0.5, cz + 9, y0 + 1)] }); sh({ along: 'z', a0: ZN + 0.4, a1: ZS0 - 0.4, at: XW + 2, pts: [[ZN, 92], [cz + 4, 104], [ZS0, 96]] });
  m.quad([XW + 2, TOP.y - 4, ZS0 - 5], [XE - 2, TOP.y - 4, ZS0 - 5], [XE - 2, 84, ZS0 - 5], [XW + 2, 84, ZS0 - 5], HOLE); m.quad([XE - 5, -6, ZS0 - 2], [XE - 5, -6, ZN + 2], [XE - 5, 30, ZN + 2], [XE - 5, 30, ZS0 - 2], HOLE);
  rebar(m, [XW + 1, 98, cz + 4], [0, 1, 0.1], [0, 0, 12], 5, 9, 7); rebar(m, [XE - 3, 84, ZS0 - 1], [0.3, 1, 0], [8, 0, 0], 4, 7, 8);
  // ── третий этаж: вход в сорок вторую и правое окно ──
  panelWall(m, { along: 'z', a0: TOP.z0 + 0.5, a1: TOP.z1, at: TOP.x0 + 2.6, t: 2, y0: TOP.y - t, pts: [[TOP.z0, TOP.y + 27], [TOP.z0 + 12, TOP.y + 24], [TOP.z1 - 4, TOP.y + 15], [TOP.z1, TOP.y + 9]], holes: [door(TOP.z0 + 3, TOP.z0 + 11, TOP.y)], ink: CONC(0.06) });
  panelWall(m, { a0: TOP.x0 + 0.6, a1: TOP.x0 + 15, at: TOP.z1, t: 2, y0: TOP.y - t, pts: [[TOP.x0, TOP.y + 10], [TOP.x0 + 9, TOP.y + 21.5], [TOP.x0 + 12.6, TOP.y + 20], [TOP.x0 + 15, TOP.y + 8]], holes: [{ a0: TOP.x0 + 4, a1: TOP.x0 + 11.4, y0: TOP.y + 7, y1: TOP.y + 17.5 }], ink: CONC(0.02) });
  { const id = m.id(), f = T(0.18, { id }); m.box(TOP.x0 + 0.4, TOP.y, TOP.z0 + 2.4, TOP.x0 + 2.8, TOP.y + 18.6, TOP.z0 + 3, f); m.box(TOP.x0 + 0.4, TOP.y, TOP.z0 + 11, TOP.x0 + 2.8, TOP.y + 18.6, TOP.z0 + 11.6, f); m.box(TOP.x0 + 0.4, TOP.y + 18, TOP.z0 + 2.4, TOP.x0 + 2.8, TOP.y + 18.6, TOP.z0 + 11.6, f); }
  // блюдце: молоко свежее
  { const [x, y, z] = SAUCER; m.push().move(x, y, z).lathe([[1.1, 0], [1.25, 0.25], [2.5, 0.75], [2.6, 1]], 12, { smooth: true, ...BONE_D }).lathe([[2.6, 1], [2.3, 0.86], [0, 0.8]], 12, { smooth: true, ...BONE, emis: 0.35 }).pop(); }
  // ── первый этаж под площадкой: дверь тринадцатой ──
  panelWall(m, { a0: XW - B, a1: TOP.x1 - 4, at: TOP.z1 - 0.2, t: 2.4, y0: -8, pts: [[XW - B, 31], [XW - 6, 34], [XW + 6, 29], [TOP.x1 - 10, 14], [TOP.x1 - 4, 6]], holes: [door(XW - 9, XW + 0.4, g(XW - 4, TOP.z1) + 0.4)], ink: CONC(-0.02) });
  m.quad([XW - B + 1, -6, TOP.z1 - 6], [TOP.x1 - 5, -6, TOP.z1 - 6], [TOP.x1 - 5, 34, TOP.z1 - 6], [XW - B + 1, 34, TOP.z1 - 6], HOLE);
  { const y = g(XW - 4, TOP.z1) + 0.4;
    if (whole) { const id = m.id(), x0 = XW - 9, x1 = XW + 0.4, z = TOP.z1 - 1; m.box(x0, y, z - 0.8, x1, y + 18, z, T(0.24, { id })); m.box(x0 + 1, y + 1, z, x1 - 1, y + 8, z + 0.2, T(0.2, { id: m.id() })); m.box(x0 + 1, y + 9.4, z, x1 - 1, y + 17, z + 0.2, T(0.2, { id: m.id() }));
      const lid = m.id(), q = dice(13); for (let k = 0; k < 20; k++) { const lx = x1 - 1.1 - (k % 2) * 2.1 - q(0, 0.4), ly = y + 1.4 + Math.floor(k / 2) * 1.62; m.box(lx - 0.75, ly, z + 0.2, lx + 0.75, ly + 1, z + 0.62, { ...BONE_D, id: lid }); m.box(lx - 0.16, ly + 0.25, z + 0.62, lx + 0.16, ly + 0.75, z + 0.68, { ...HOLE, id: lid }); } }   // двадцать замков в два столбца
    else { m.push().move(XW - 1, g(XW - 1, TOP.z1 + 7) + 0.8, TOP.z1 + 7).rotY(0.5).rotX(-0.06); m.box(-4.7, 0, -9, 4.7, 0.9, 9, T(0.22)); m.pop(); } }
  // ── портал подъезда: две стойки и козырёк; тропа входит в него, за ним — первый марш ──
  { const id = m.id(), o = CONC(0, { id }); for (const x of [-7, 14]) m.box(x - 1.6, -8, -1.6, x + 1.6, 29, 1.6, o); m.push().move(3.5, 31.4, 1.2).rotZ(0.035).rotX(0.06); plate(m, plateOutline(29, 15, { broke: 'e', seed: 9, bite: 0.12 }), 2.6, CONC(0.1)); m.pop(); rebar(m, [16.5, 29.6, 1], [1, 0, 0], [0, 0, 9], 5, 6, 12); }
  // ── стена подъезда с надписью (кирпич): осматривал — цела, нет — обломана ниже слов ──
  if (whole) { brickWall(m, { a0: -131, a1: -45, at: 0, t: 4, y0: -8, top: jag([[-131, 9], [-127, 24], [-120, 33], [-96, 37.5], [-70, 34], [-54, 36], [-49, 27], [-45, 12]], { rough: 1.4, tooth: 3, seed: 5 }), step: 3, tooth: 3, seam: 0, ink: T(0.3), back: T(0.42), brk: T(0.36), seed: 2 }); WALL_WORDS.forEach((s, i) => paint(m, s, -125 + i * 4, 21.5 - i * 11.5, 0.12, 1.02, 3 + i)); }
  else brickWall(m, { a0: -131, a1: -45, at: 0, t: 4, y0: -8, top: jag([[-131, 6], [-118, 13], [-100, 8], [-84, 4], [-66, 9], [-54, 16], [-45, 7]], { rough: 1.6, tooth: 3, seed: 5 }), step: 3, tooth: 3, ink: T(0.42), brk: T(0.34), seed: 2 });
  // ── западный угол: две стены в два этажа, пустые окна ──
  const win = (a, y, w = 10, h = 12) => ({ a0: a, a1: a + w, y0: y, y1: y + h });
  panelWall(m, { a0: -183, a1: -146, at: 0, t: 3.4, y0: -8, pts: [[-183, 62], [-171, 64], [-162, 50], [-156, 46], [-152, 24], [-146, 8]], holes: [win(-177, 11), win(-177, 37), win(-162, 11), win(-162, 37, 8)], ink: CONC(0.08) }); panelWall(m, { along: 'z', a0: -58, a1: -3.4, at: -179.6, t: 3.4, y0: -8, pts: [[-58, 12], [-48, 30], [-38, 34], [-24, 55], [-3.4, 62]], holes: [win(-46, 10), win(-24, 11), win(-22, 37, 9)], ink: CONC(-0.1) });
  m.push().move(-163, 29, -14).rotZ(-0.16).rotX(0.1); plate(m, plateOutline(30, 24, { broke: 'es', seed: 4 }), 2.6, CONC()); rebar(m, [11, -1.4, 0], [1, -0.2, 0], [0, 0, 18], 7, 10, 4); m.pop(); rebar(m, [-160, 51, -1.7], [0.5, 1, 0.2], [14, 4, 0], 6, 9, 9);
  // ── завалы: верхние этажи — во дворе; панели сложились одна на другую ──
  const slab = (x, z, y, w, d, ry, rz, rx, seed, hole) => { m.push().move(x, g(x, z) + y, z).rotY(ry).rotZ(rz).rotX(rx); plate(m, plateOutline(w, d, { broke: 'ew'[seed % 2] + 'n', seed }), 2.8, CONC(hh(seed, 1, 3) * 0.16 - 0.08)); if (hole) m.quad([-5, 0.06, 5], [5, 0.06, 5], [5, 0.06, -6], [-5, 0.06, -6], HOLE); if (seed % 3 === 0) rebar(m, [w * 0.42, -1.4, 0], [1, 0.05, 0], [0, 0, d * 0.6], 5, 9, seed); m.pop(); };
  heap(m, -108, -46, 40, 15, 21, { g, n: 20, size: [4, 11], long: 3, sz: 0.72 }); slab(-128, -34, 13, 36, 24, 0.3, -0.34, 0.12, 3, true); slab(-96, -58, 16, 34, 26, -0.4, 0.28, -0.2, 4, true); slab(-84, -30, 9, 30, 22, 0.9, -0.2, 0.3, 6); slab(-112, -64, 9, 38, 22, 0.1, 0.5, 0.05, 8, true);
  heap(m, 62, -36, 34, 18, 33, { g, n: 20, size: [4, 11], long: 4, sz: 0.85 }); slab(50, -20, 14, 34, 24, -0.5, 0.42, 0.1, 9, true); slab(82, -46, 15, 32, 24, 0.5, -0.4, -0.15, 10, true); slab(70, -14, 7, 30, 20, 1.2, 0.18, 0.24, 12);
  panelWall(m, { a0: 24, a1: 62, at: 1, t: 3.2, y0: -8, pts: [[24, 24], [31, 22], [38, 9], [46, 13], [62, 4]], holes: [win(28, 9, 8, 9)], ink: CONC(0.03) }); panelWall(m, { a0: 88, a1: 118, at: -2, t: 3.2, y0: -8, pts: [[88, 5], [98, 12], [108, 19], [114, 16], [118, 7]], ink: CONC(-0.05) });
  brickWall(m, { a0: -150, a1: -50, at: -84, t: 4, y0: -8, top: jag([[-150, 5], [-130, 14], [-116, 9], [-92, 18], [-74, 11], [-60, 21], [-50, 8]], { rough: 2, tooth: 4, seed: 8 }), step: 4, tooth: 4, ink: T(0.4), brk: T(0.32), seed: 6 });
  brickWall(m, { a0: 18, a1: 112, at: -86, t: 4, y0: -8, top: jag([[18, 6], [34, 17], [52, 10], [78, 6], [96, 14], [112, 5]], { rough: 2, tooth: 4, seed: 12 }), step: 4, tooth: 4, ink: T(0.38), brk: T(0.32), seed: 7 });
  ibeam(m, [20, g(20, -12) + 1, -12], [34, 30, -40], 2.2, IRONW()); ibeam(m, [-52, g(-52, -10) + 1, -10], [-74, 24, -34], 2, IRONW());
  // двор: песок у стен, мох на плитах
  drift(m, -92, 3, 60, 14, 4, { g, seed: 4 }); drift(m, 42, 4, 34, 10, 3, { g, seed: 6 }); mossPad(m, -120, -22, 7, { g: (x, z) => g(x, z) + 1, h: 1.6, seed: 2, tufts: 8 }); mossPad(m, XE + B - 3, ZS0 + 4, 4, { g, h: 1, seed: 5, tufts: 6 }); mossPad(m, TOP.x1 - 9, TOP.z1 - 4, 2.6, { y: TOP.y, h: 0.7, seed: 8, tufts: 6 });
  return m;
}
export const SAUCER = [TOP.x0 + 6.4, TOP.y, TOP.z0 + 7];                                                    // у входа в сорок вторую
// упоры [x0, x1, z0, z1, верх]: шахта держит всегда; у прочих — свой верх, выше него лестница их не знает
export const BLOCK_FEET = [
  [XW - 1.4, XE + 1.4, ZN - 1.4, ZS0 + 1.2], [TOP.x0 - 0.4, TOP.x0 + 3.8, TOP.z0 + 0.4, TOP.z0 + 3.2], [TOP.x0 - 0.4, TOP.x0 + 3.8, TOP.z0 + 10.8, TOP.z1],
  [XW - B - 1, TOP.x1 - 4, TOP.z1 - 4, TOP.z1 + 1.6, 36], [-9.4, -4.8, -2.4, 2.4, 30], [11.8, 16.4, -2.4, 2.4, 30],
  [-131, -44.4, -5, 1.4, 40], [-184, -145, -5, 1.4, 62], [-184, -178, -60, 0, 62], [-140, -72, -70, -18, 30], [26, 98, -62, -6, 34], [22, 64, -4, 2.4, 24], [87, 119, -7, -1, 20], [-152, -49, -89, -83, 22], [17, 113, -91, -85, 18],
];
export const RUIN_BLOCK = [['ruins', buildRuinBlock, 1, [0, 0], BLOCK_FEET, [-186, 122, -94, 6], { floor: stairFloor, floorBox: [XW - B - 1, XE + B + 1, ZN - B - 1, TOP.z1 + 1], ledge: true, whole: { at: [XW - 4, 12, TOP.z1], r: 16, size: 12 }, view: [250, 3],
  // слова блюдца — абзац осмотра палатки дословно: до развалин он был странностью, теперь — точное описание
  things: [{ id: 'ruin_saucer', at: [SAUCER[0], SAUCER[1] + 1, SAUCER[2]], r: 9, words: find => { const l = find('tent'); return ((l && l.look) || '').split('\n\n').map(s => s.trim()).find(s => s.startsWith('У входа — блюдце')) || ''; } }] }]];
