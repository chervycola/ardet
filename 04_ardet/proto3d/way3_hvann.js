// ═══════════════════════════════════════
// ХУТОР, КОТОРЫЙ УШЁЛ — путь «Рай», станция «Поле бессмертных» (кольцо 3, север, Исландия, около 1300). Замысел — weave/LINKS.md; общее для дорог — roadkit.js
//   Как было: Ódáinsakur, «поле бессмертных», — так язычники звали то, что христиане зовут землёй живых или раем: этими словами его и обещает найти Эйрик Путешественник (сага, около 1300; Gripla 1980,
//   timarit.is/page/4817864). Показывали его и дома: Хванндалир, глухая долина на севере Исландии. По рассказу, на той земле нельзя было умереть, и двор оттуда перенесли: жить с такой судьбой люди не смогли
//   (fjallabyggd.is: страница Hvanndalir и карта троп; рассказ — не документ, и куда перенесли, говорят по-разному). Олавиус в 1777-м записал про тамошние травы: от них живут вечно. Первая запись о поле — 1689 год, без объяснений.
//   Что видно: у дороги, в снегу, стоит на катках дом — криво, на гребне, дверь почти на аршин от земли, лямки брошены. Рядом свежий холмик, и лопата ещё стоит. За домом — низкий дерновый вал, он здесь продавлен; через него
//   уходит колея. За валом снега нет: трава. Посреди травы — каменный след этого же дома, порог, и на очаге огонь: забрать его не смогли, а погаснуть он не может. У огня лежит баран, и трава вокруг него уже поднялась:
//   рогам его никто не считал колец, и поднять их он давно не пробует. Из рая съехали. Дальше вала не повезли: здесь уже можно.
//   Что случается: баран жуёт и смотрит на вошедшего одними глазами. Подошёл и постоял — вздохнул всем боком, голова легла на вытянутую ногу, глаза закрылись. И бок замер; пять секунд кажется, что отмучился. Вдохнул.
//   Главное — в пожаре: огонь доходит до вала и обходит поле. Дом сгорает (он-то снаружи), от холмика остаётся холмик, а внутри посреди чёрного — трава, огонь и баран. Последний каток лёг через вал — и сгорает ровно
//   до его гребня. Правило одно и держится само: spared (pathways.js) — не горят ни земля, ни вещь, ни шаг по ней. До пожара поле — тёмное пятно в снегу, после — светлое в пепле; само оно при этом не меняется.
//   Наше: дом на катках, холмик, огонь, баран и снег вокруг; дом меньше настоящего.
// Свои оси: +z — куда везли (к югу), +x — к дороге; ноль — середина поля. В мире повёрнуто на TURN.
// ═══════════════════════════════════════
import { C, Mesh, spline, sweepRings } from './mesh.js';
import { woodMark } from './matter_wood.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';

const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, FIRE = { tone: 1, code: C.CANDLE, emis: 2 }, SOIL = (tone, id) => ({ tone, code: C.GROUND, emis: 0, id });
// RX, RZ — полуоси вала; WALL — его полуширина, H — рост; GAP — где его продавили (x) и на сколько; OLD, NEW — середина следа и дома; L, B — длина и ширина дома
export const HV = { AT: [12650, 7690], TURN: -0.262, RX: 78, RZ: 60, WALL: 7, H: 9, GAP: [8, 21], OLD: [8, -2], NEW: [8, 107], L: 66, B: 42 };
const cT = Math.cos(HV.TURN), sT = Math.sin(HV.TURN);
export const out = (x, z) => [x * cT + z * sT, -x * sT + z * cT], into = (X, Z) => [X * cT - Z * sT, X * sT + Z * cT];
const land = g => (x, z) => g(...out(x, z));

// ── ВАЛ ── радиус по углу (0 — на юг, четверть — к дороге); сколько от точки до его середины вдоль луча (минус — внутри); рост с учётом продавленного
const radius = a => (1 + 0.045 * Math.sin(a * 3 + 1.2) + 0.03 * Math.sin(a * 5 + 0.4)) / Math.hypot(Math.sin(a) / HV.RX, Math.cos(a) / HV.RZ);
export const fromWall = (x, z) => Math.hypot(x, z) - radius(Math.atan2(x, z));
const pressed = (x, z) => (z > 0 ? 1 - 0.86 * (1 - smooth((Math.abs(x - HV.GAP[0]) - HV.GAP[1] + 5) / 11)) : 1);
export const wallH = (x, z) => { const d = Math.abs(fromWall(x, z)) / HV.WALL; return d >= 1 ? 0 : HV.H * pressed(x, z) * (1 - smooth((d - 0.16) / 0.84)) * (0.9 + 0.2 * Math.sin(x * 0.21 + z * 0.13)); };
// огонь обходит: внутри вала, до его гребня. m — запас наружу
export const spared = (X, Z, m = 0) => { const [x, z] = into(X, Z); return fromWall(x, z) < m + 1; };
const polar = (a, d) => { const r = radius(a) + d; return [Math.sin(a) * r, Math.cos(a) * r]; };
// inner — половина, что внутри, с гребнем: её огонь обходит. Наружный скат — уже не поле: он чернеет вместе со всем (отдельной строкой)
function wall(m, G, inner) {
  const N = 76, D = inner ? [-7, -5, -2.6, -0.4, 1.8] : [1.8, 4.4, 7], id = m.id(), top = m.id(), P = (k, d) => { const [x, z] = polar(k / N * TAU, d); return [x, G(x, z) + wallH(x, z) + (Math.abs(d) > 6.9 ? -0.4 : 0.15), z]; };
  // изнутри и по гребню — дёрн: снег здесь не лежит; снаружи — снег
  for (let k = 0; k < N; k++) for (let j = 0; j + 1 < D.length; j++) m.quad(P(k, D[j + 1]), P(k + 1, D[j + 1]), P(k + 1, D[j]), P(k, D[j]), inner ? SOIL(0.5 + 0.05 * j, id) : SOIL(0.88, top)); if (!inner) return;
  for (let i = 0; i < 84; i++) { const a = (i + 0.7 * roll(i, 2)) / 84 * TAU, d = 0.6 - 3.4 * roll(i, 4) ** 1.6, [x, z] = polar(a, d); if (pressed(x, z) > 0.7 && !trod(x, z)) tuft(m, x, G(x, z) + wallH(x, z) - 0.2, z, 2.4 + 2.6 * roll(i, 6), i + 400); }
  for (let i = 0; i < 30; i++) { const a = (i + 0.6 * roll(i, 3)) / 30 * TAU, [x, z] = polar(a, -5.6 + 1.2 * roll(i, 5)); if (pressed(x, z) < 0.9) continue; rockAt(m, x, G(x, z) + 1.2, z, 1.5 + 1.3 * roll(i, 7), 0.42 + 0.2 * roll(i, 9), i); }
}
const rockAt = (m, x, y, z, s, tone, i) => { m.push().move(x, y, z).rotY(roll(i, 41) * TAU).rotX(0.3 * (roll(i, 43) - 0.5)); m.taper(-s * 1.2, -s * 0.8, s * 1.1, s * 0.85, -s, -s * 0.8, -s * 0.5, s * 0.75, s * 0.55, s * (0.6 + 0.4 * roll(i, 45)), T(tone, { id: m.id(), skip: 'd' })); m.pop(); };

// ── ЛУГ ── в снегу он темнее всего вокруг, в пепле — светлее: земля полутоном, по ней светлые пучки, между ними цветы — те самые
const HX = HV.B / 2, HZ = HV.L / 2, inHouse = (x, z, p = 0) => Math.abs(x - HV.OLD[0]) < HX + p && Math.abs(z - HV.OLD[1]) < HZ + p;
function meadow(m, G) {
  const N = 60, F = [0, 0.14, 0.28, 0.42, 0.55, 0.67, 0.78, 0.89, 1], id = m.id(), P = (k, f) => { const [x, z] = polar(k / N * TAU, -4), X = x * f, Z = z * f; return [X, G(X, Z) + 0.45, Z]; };
  for (let k = 0; k < N; k++) for (let j = 0; j + 1 < F.length; j++) { const o = SOIL(0.47 + 0.08 * roll(k * 7 + j, 11), id); if (!j) m.tri(P(k, F[1]), P(k + 1, F[1]), P(0, 0), o); else m.quad(P(k, F[j + 1]), P(k + 1, F[j + 1]), P(k + 1, F[j]), P(k, F[j]), o); }
  for (let i = 0, n = 0; i < 900 && n < 190; i++) { const a = roll(i, 13) * TAU, f = Math.sqrt(roll(i, 15)) * 0.94, [px, pz] = polar(a, -6), x = px * f, z = pz * f; if (inHouse(x, z, 3) || inRut(x, z) || trod(x, z)) continue; n++; tuft(m, x, G(x, z) + 0.3, z, 2.6 + 3.2 * roll(i, 17) ** 2, i); }
  for (let i = 0, n = 0; i < 300 && n < 30; i++) { const a = roll(i, 23) * TAU, f = Math.sqrt(roll(i, 25)) * 0.9, [px, pz] = polar(a, -8), x = px * f, z = pz * f; if (inHouse(x, z, 5) || inRut(x, z) || trod(x, z)) continue; n++; herb(m, x, G(x, z), z, i); }
}
function tuft(m, x, y, z, h, s) { const n = 5, id = m.id(), tone = 0.8 + 0.16 * roll(s, 19), b = 0.7 * (roll(s, 21) - 0.5); for (let k = 0; k < n; k++) { const a = k / n * Math.PI + roll(s, k + 30), w = 0.42, c = Math.cos(a), q = Math.sin(a), t = (k - 2) * 0.55 + b * h, l = h * (0.7 + 0.45 * roll(k, s)); m.tri([x - c * w + t * 0.2, y, z - q * w], [x + c * w + t * 0.2, y, z + q * w], [x + t, y + l, z + 0.6 * (roll(k, s + 5) - 0.5) * h], T(tone, { id })); } }
function herb(m, x, y, z, s) { const h = 5 + 4 * roll(s, 27), id = m.id(), dx = 1.2 * (roll(s, 29) - 0.5); m.tube([[x, y, z], [x + dx * 0.4, y + h * 0.6, z], [x + dx, y + h, z]], 0.16, 3, T(0.85, { id })); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + s, r = 1.15; m.poly([[x + dx, y + h, z], [x + dx + Math.cos(a) * r, y + h + 0.35, z + Math.sin(a) * r], [x + dx + Math.cos(a + 0.7) * r * 1.25, y + h + 0.2, z + Math.sin(a + 0.7) * r * 1.25]], { ...BONE, id }); } }

// от порога к дороге натоптано: высокая трава там не растёт, и с дороги видно, кто лежит у огня
const trod = (x, z) => x > HV.OLD[0] + HX && Math.abs(z - mix(-16, -5, cl((x - 29) / 50))) < 8;

// ── КОЛЕЯ ── две борозды от лежней и между ними, поперёк, — отпечаток каждого катка: лестница, положенная на землю
const RUT = [HV.OLD[1] + HZ + 3, HV.NEW[1] - HZ - 2], RAIL = 15, inRut = (x, z) => z > RUT[0] - 3 && Math.abs(x - HV.OLD[0]) < RAIL + 6;
function ruts(m, G, z0, z1, up, tone) {
  const id = m.id(), o = SOIL(tone, id), Y = (x, z) => G(x, z) + wallH(x, z) + up; const q = (x0, x1, a, b) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(b - a)) / 5)), long = Math.abs(b - a) > Math.abs(x1 - x0); for (let i = 0; i < n; i++) { const [A, B, X0, X1] = long ? [mix(a, b, i / n), mix(a, b, (i + 1) / n), x0, x1] : [a, b, mix(x0, x1, i / n), mix(x0, x1, (i + 1) / n)]; m.quad([X0, Y(X0, B), B], [X1, Y(X1, B), B], [X1, Y(X1, A), A], [X0, Y(X0, A), A], o); } };
  for (const s of [-1, 1]) for (let z = z0; z < z1 - 0.1; z += 5) { const x = HV.OLD[0] + s * RAIL, w = 1.5 + 0.5 * roll(Math.round(z), s + 3); q(x - w, x + w, z, Math.min(z1, z + 5)); }
  for (let k = Math.ceil(z0 / 7.6); k * 7.6 < z1 - 1; k++) { const z = k * 7.6 + 1.2 * (roll(k, 51) - 0.5), l = RAIL + 3 + 2.4 * roll(k, 53); q(HV.OLD[0] - l, HV.OLD[0] + l - 1.4 * roll(k, 55), z - 0.8, z + 0.8); }
}

// ── СЛЕД ДОМА ── ряд камней по очерку, порог к дороге, утоптанный пол, ямы от столбов, очаг
const DOOR = [HV.OLD[0] + HX, HV.OLD[1] - 14], HEARTH = [HV.OLD[0] - 1, HV.OLD[1] + 15];
function footing(m, G) {
  const [cx, cz] = HV.OLD, id = m.id(), Y = (x, z) => G(x, z) + 1; for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const X = k => cx - HX + 2 + k / 6 * (HV.B - 4), Z = k => cz - HZ + 2 + k / 8 * (HV.L - 4); m.quad([X(i), Y(X(i), Z(j + 1)), Z(j + 1)], [X(i + 1), Y(X(i + 1), Z(j + 1)), Z(j + 1)], [X(i + 1), Y(X(i + 1), Z(j)), Z(j)], [X(i), Y(X(i), Z(j)), Z(j)], SOIL(0.4 + 0.1 * roll(i * 9 + j, 57), id)); }
  let n = 0; const stone = (x, z, turn) => { const s = 2.5 + 1.1 * roll(n, 61); m.push().move(x + 0.8 * (roll(n, 63) - 0.5), G(x, z) - 0.6, z + 0.8 * (roll(n, 65) - 0.5)).rotY(turn + 0.24 * (roll(n, 67) - 0.5)); m.taper(-s * 1.25, -s * 0.8, s * 1.25, s * 0.8, 0, -s * 1.05, -s * 0.62, s * 1.0, s * 0.6, 2.6 + 1.9 * roll(n, 69), T(0.5 + 0.26 * roll(n, 71), { id: m.id(), skip: 'd' })); m.pop(); n++; };
  for (let z = cz - HZ; z <= cz + HZ + 0.1; z += 6.6) for (const s of [-1, 1]) { const x = cx + s * HX; if (s > 0 && Math.abs(z - DOOR[1]) < 6.4) continue; stone(x, z, Math.PI / 2); } for (let x = cx - HX + 6.8; x < cx + HX - 4; x += 6.8) for (const s of [-1, 1]) { if (s > 0 && Math.abs(Math.abs(x - cx) - RAIL) < 3) continue; stone(x, cz + s * HZ, 0); }
  // порог — плита, стёртая посередине
  { const [x, z] = DOOR, y = G(x, z); m.push().move(x + 0.5, y - 0.5, z); m.taper(-3.4, -6.4, 3.8, 6.6, 0, -3, -6, 3.4, 6.2, 2.7, T(0.74, { id: m.id(), skip: 'd' })); m.quad([-1.8, 2.8, 3.2], [2.2, 2.8, 3.4], [2.4, 2.8, -3], [-1.6, 2.8, -3.2], T(0.4, { id: m.id() })); m.pop(); }
  { const pid = m.id(); for (const sx of [-0.52, 0.52]) for (const sz of [-0.62, 0, 0.62]) { const x = cx + sx * HX, z = cz + sz * HZ, y = Y(x, z) + 0.15; if (Math.hypot(x - HEARTH[0], z - HEARTH[1]) < 9) continue; m.poly(Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU; return [x + Math.cos(a) * 1.6, y, z - Math.sin(a) * 1.6]; }), { ...NIGHT, id: pid }); } }
  // очаг: длинный, плашмя; камни на ребре, зола
  { const [x, z] = HEARTH, y = G(x, z); m.push().move(x, y, z); m.box(-5, -1, -9, 5, 1, 9, SOIL(0.62, m.id())); for (let k = 0; k < 14; k++) { const s = k % 2 ? 1 : -1, i = k >> 1, end = k > 9, px = end ? (k - 11.5) * 3.4 : s * 5.6, pz = end ? (k % 2 ? 10 : -10) : -7.2 + i * 3.6; m.push().move(end ? (i % 2 ? 2.6 : -2.6) : px, 0, pz).rotY((end ? 0 : Math.PI / 2) + 0.2 * (roll(k, 75) - 0.5)); m.taper(-2, -0.8, 2, 0.8, -1, -1.7, -0.6, 1.6, 0.6, 2.4 + 1.2 * roll(k, 77), T(0.36 + 0.2 * roll(k, 79), { id: m.id(), skip: 'd' })); m.pop(); } m.pop(); }
}
// огонь на очаге: невысокий, ровный — ему не гаснуть, торопиться некуда. Своей моделью: тени от огня не бывает (main.js: glow)
function flame(m, tk, calm, g) {
  const [x, z] = HEARTH, y = land(g)(x, z) + 1.2, t = calm ? 0 : tk, ink = { ...FIRE, id: 243 }; m.push().rotY(HV.TURN); for (const [dx, dz, w, h, ph] of [[0, -1.2, 1.8, 13, 0], [-1.6, 2.4, 1.2, 8, 2], [1.5, 3.6, 1, 6.4, 4], [0.7, -4.8, 1, 6, 5.5]]) { let was = null; const H = h * (0.9 + 0.1 * Math.sin(t * 0.05 + ph) + 0.05 * Math.sin(t * 0.17 + ph * 2)); for (let j = 0; j <= 5; j++) { const u = j / 5, r = Math.max(0.04, w * (0.7 + 0.9 * u) * (1 - u) ** 0.7), sx = Math.sin(u * 4.2 - t * 0.07 + ph) * w * 0.7 * u, sz = Math.cos(u * 3.6 - t * 0.06 + ph) * w * 0.5 * u, R = Array.from({ length: 5 }, (_, k) => { const a = k / 5 * TAU + ph; return [x + dx + sx + Math.sin(a) * r, y + H * u, z + dz + sz + Math.cos(a) * r]; }); if (was) for (let k = 0; k < 5; k++) { const n = (k + 1) % 5; m.quad(was[k], was[n], R[n], R[k], ink); } was = R; } } m.pop();
}

// ── БАРАН ── лежит у огня, и лежит давно: трава кругом него поднялась. Смотрит на дорогу, куда все уехали. Рог растёт от темени — вверх, назад, вниз, вперёд; конец его старше всего. Пять витков разошлись раковиной, легли на землю
// и держат голову на весу: поднять её он не может, опустить — только выдохнув, на вытянутую ногу. Руно не стрижено, до земли. Вещь вся живая и своей моделью (own): вздыхает он боком, и рога перекатываются вместе с головой
export const RAM = { AT: [3.5, -20], YAW: 0.54, K: 1.2, TURNS: 5.2, R: 4.9, r: 1.95, CROWN: [1.75, 2.35, -0.3], Z: 13.8 };
// рог в осях головы: n — виток. Ось раковины глядит вбок, вперёд и вниз: одна раковина видна с дороги, другая — от огня
const unit = v => v.map(q => q / Math.hypot(...v)), A0 = -1.13, AX = unit([0.74, -0.45, 0.5]), HU = unit([-AX[0] * AX[1], 1 - AX[1] * AX[1], -AX[2] * AX[1]]), HB = [HU[1] * AX[2] - HU[2] * AX[1], HU[2] * AX[0] - HU[0] * AX[2], HU[0] * AX[1] - HU[1] * AX[0]];
const thick = n => 0.1 + (RAM.r - 0.1) * (1 - n / RAM.TURNS) ** 1.25, HC = RAM.CROWN.map((v, i) => v - RAM.R * (HU[i] * Math.cos(A0) + HB[i] * Math.sin(A0)));
export const hornAt = n => { const a = A0 + n * TAU, R = RAM.R * 0.765 ** n, h = 3.5 * (1 - 0.69 ** n) / 0.31; return HC.map((v, i) => v + AX[i] * h + R * (HU[i] * Math.cos(a) + HB[i] * Math.sin(a))); };
// на какой высоте середина раковины, если она лежит на земле, а голова наклонена на p
const rest = p => { let lo = 0; for (let n = 0; n <= RAM.TURNS; n += 0.06) { const q = hornAt(n), y = q[1] - HC[1], z = q[2] - HC[2]; lo = Math.min(lo, y * Math.cos(p) - z * Math.sin(p) - thick(n)); } return -lo - 0.25; };
// номер у каждого витка свой: край между соседними витками виден и с дороги
let HORN = null; const horns = () => { if (HORN) return HORN; HORN = new Mesh(); const M = 16, N = Math.round(RAM.TURNS * M), K = 6; for (const s of [-1, 1]) { const q = sweepRings(Array.from({ length: N + 1 }, (_, i) => { const [x, y, z] = hornAt(i / N * RAM.TURNS); return [s * x, y, z]; }), (u, a, j) => thick(u * RAM.TURNS) * (1 + (j % 2 ? 0.07 : -0.05)), K); for (let i = 0; i < N; i += M) { const n = Math.min(M, N - i) + 1; HORN.loft({ J: n, K, p: q.p.subarray(i * K * 3, (i + n) * K * 3) }, { ...T(0.2, { emis: 0.05 }), id: HORN.id(), hatch: 'ring', cap: i + M >= N ? 'b' : '' }); } } return HORN; };
// бок: вдоль z — полуширина и рост; спина провисла, над крестцом горб. t — от хребта (0) до земли (1), br — вдох, lift — прочь от кожи
const BODY = [[-10.4, 2, 4.6], [-9.2, 5.7, 9], [-6.2, 8.6, 11.7], [-1.6, 9.2, 10.4], [2.6, 8.4, 11.3], [5.8, 6.2, 10.2], [8.6, 4.4, 8.6], [11.2, 3.7, 8], [14, 3.4, 8.3]];
const girth = z => { let i = 0; while (i < BODY.length - 2 && z > BODY[i + 1][0]) i++; const [a, b] = [BODY[i], BODY[i + 1]], k = smooth((z - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], k), mix(a[2], b[2], k)]; };
const flank = (z, t, s, br, lift = 0) => { const [w, h] = girth(z), f = br * Math.exp(-(((z + 1.5) / 7) ** 2)), a = t * 1.66; return [s * (w * (1 + 0.13 * f) + lift) * Math.sin(Math.min(a, 1.5708)) ** 0.85, Math.max(-0.4, (h * (1 + 0.09 * f) + lift) * Math.max(0, Math.cos(a)) ** 0.8 - 0.4 * t), z]; };
// пряди: рядами от хребта до земли, остриём вниз; нижние — длиннее и легли на траву
const LOCKS = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const q = i + 9 * r + (s > 0 ? 60 : 0); LOCKS.push({ s, z: -9.6 + (i + (r % 2) * 0.5) * 2.6 + 1.2 * (roll(q, 91) - 0.5), t: 0.01 + 0.155 * r + 0.06 * roll(q, 93), l: 0.27 + 0.13 * roll(q, 95) + 0.015 * r, w: 1.25 + 0.55 * roll(q, 97), d: -0.9 - 1.5 * roll(q, 99), tone: 0.8 + 0.18 * roll(q, 92), id: q % 11, b: 0.9 * (roll(q, 94) - 0.5) }); }
function ramBody(m, br, down, far) {
  const id = m.id(), ids = Array.from({ length: 11 }, (_, i) => (far && i % 3 ? id : m.id())), Z = [-10.4, -9.2, -6.8, -4, -1, 2, 4.6, 7.2, 9.6, 12, 14], dip = (z, y) => -down * smooth((z - 5) / 8) * cl(y / 5), o = T(0.86, { emis: 0.03 });
  m.loft(Z.map(z => Array.from({ length: 14 }, (_, k) => { const q = k <= 7 ? k : 14 - k, p = k === 7 ? [0, -0.5, z] : flank(z, Math.min(1, q / 6), k < 7 ? 1 : -1, br); return [p[0], p[1] + dip(z, p[1]), p[2]]; })), { ...o, id, cap: 'ab' });
  for (const q of LOCKS) { const P = [0, 0.35, 0.72, 1].map((u, j) => { const t = Math.min(1.08, q.t + q.l * u), p = flank(Math.max(-10.3, q.z + q.d * u + q.b * Math.sin(u * 5)), Math.min(1, t), q.s, br, [-0.35, 0.35, 0.7, 0.75][j]); return [p[0] + q.s * Math.max(0, t - 0.92) * 11, Math.max(0.1, p[1] + dip(q.z, p[1])), p[2]]; }); m.leaf(P, u => q.w * (u < 0.35 ? 0.8 + 0.57 * u : 1 - 0.93 * ((u - 0.35) / 0.65) ** 1.3), [0, 0.15, 1], [q.s * Math.sin(q.t * 1.7), Math.cos(q.t * 1.7), 0], { ...T(q.tone, { emis: 0.03 }), thin: true, fold: 0.5, id: ids[q.id], hatch: 'along' }); }
  for (let i = 0; i < 13; i++) { const a = (i - 6) / 6, x = 5.4 * a, h = 8.6 - 2.6 * a * a, r = i % 2 ? 0.55 : 0, l = 5.5 + 1.6 * roll(i, 86); m.leaf([[x * 0.9, h - r * 4, -8.4 + 1.2 * a * a], [x, h - 1.4 - r * 4, -10.3 + 1.6 * a * a - r], [x * 1.04 + 0.4 * a, h - 1.4 - l * 0.55 - r * 4, -11.2 + 1.5 * a * a - r], [x * 1.06 + 0.6 * a, Math.max(0.1, h - 1.4 - l - r * 4), -11.4 + 1.5 * a * a - r]], u => (i === 6 ? 1.9 : 1.5) * (u < 0.4 ? 0.85 + 0.4 * u : 1.01 - 0.93 * ((u - 0.4) / 0.6) ** 1.4), [1, 0, 0], [0, 0.3, -1], { ...T(0.82 + 0.15 * roll(i, 87), { emis: 0.03 }), thin: true, fold: 0.5, id: ids[i % 11], hatch: 'along' }); }
  // нога вытянута под мордой
  const leg = T(0.45, { emis: 0.05 }); m.sweep([[-3, 2.4, 9.6], [-2.5, 1.7, 15.2], [-2.1, 1.05, 20.4]], u => 1.15 - 0.4 * u + 0.22 * Math.exp(-(((u - 0.52) / 0.1) ** 2)), 6, { ...leg, cap: 'ab', id: m.id() }); for (const q of [-0.5, 0.5]) m.sweep([[-2.1 + q * 0.9, 0.95, 19.9], [-2.05 + q * 1.05, 0.72, 21.3], [-2 + q * 1.15, 0.5, 22.3]], u => 0.72 - 0.2 * u, 6, { ...T(0.12, { emis: 0.04 }), cap: 'ab', id: m.id() });
}
// череп: [z, середина, полуширина, верх, низ]; нос горбатый. far — с дороги: морда чистая, без штриха, иначе она тонет в полу. Глаза — по бокам, верхнее веко тяжёлое, от внутреннего угла вниз — слёзная ямка: у овец она есть на самом деле. lid — закрыт ли глаз, gaze — куда смотрит, ear — дёрнул ухом
const SKULL = [[-2.4, 0.3, 1.5, 1.4, 1.4], [-1.2, 0.2, 2.4, 2.3, 2.4], [0.6, 0, 2.7, 2.7, 2.7], [2.2, 0, 2.65, 2.55, 2.6], [3.6, -0.1, 2.1, 2.3, 2.3], [5.2, -0.3, 1.6, 2, 1.7], [6.7, -0.6, 1.42, 1.55, 1.3], [7.7, -0.85, 1.38, 1.15, 1.05], [8.25, -1, 1.02, 0.78, 0.8]];
function ramHead(m, { jaw = 0, lid = 0, gaze = 0, ear = 0, down = 0, far = false }) {
  const K = 12, skin = far ? T(0.9, { emis: 0.42 }) : T(0.76, { emis: 0.08 }), id = m.id(), dark = { ...NIGHT, id: m.id() }, both = (Q, o) => { m.poly(Q, o); m.poly(Q.slice().reverse(), o); };
  m.loft(SKULL.map(([z, c, w, u, d]) => Array.from({ length: K }, (_, k) => { const a = k / K * TAU, x = Math.sin(a), y = Math.cos(a); return [Math.sign(x) * Math.abs(x) ** 0.9 * w, c + y * (y > 0 ? u : d), z]; })), { ...skin, id, cap: 'ab' });
  m.sweep([[jaw * 0.4, -2.2, 0.6], [jaw * 0.9, -2.35, 4.4], [jaw, -2.15, 7.4]], u => [1.5 - 0.6 * u, 0.75 - 0.2 * u], 8, { ...T(0.5, { emis: 0.06 }), id: m.id(), cap: 'ab', front: [0, 1, 0] });
  // ноздри — щелями, борозда под ними и рот — углами вниз
  const line = (x0, y0, x1, y1, w, w1 = w) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, a = -(y1 - y0) / l, b = (x1 - x0) / l, z = 8.31; both([[x0 - a * w, y0 - b * w, z], [x1 - a * w1, y1 - b * w1, z], [x1 + a * w1, y1 + b * w1, z], [x0 + a * w, y0 + b * w, z]], dark); };
  for (const s of [-1, 1]) { line(s * 0.2, -1.06, s * 0.78, -0.42, 0.15, 0.1); line(0, -1.4, s * 0.92, -1.72, 0.09); } line(0, -1.02, 0, -1.42, 0.08);
  for (const s of [-1, 1]) {
    // глазница: внешний угол ниже внутреннего
    m.push().move(s * 2.15, 1.15, 2.5).rotY(s * 0.72).rotX(-0.36).rotZ(-s * 0.3); const ring = (rx, ry, z, n = 12) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, c = Math.cos(a), q = Math.sin(a); return [c * rx, q * ry * (1 - 0.25 * c * c), z]; }), e = m.id();
    m.loft([ring(2, 1.7, -0.9), ring(1.75, 1.4, 0.18)].map(R => R.slice().reverse()), { ...skin, id, cap: 'b' }); m.poly(ring(1.66, 1.24, 0.24), dark);
    if (lid < 0.98) { m.poly(ring(1.4, 0.96, 0.3), { ...BONE, id: e }); const g = 0.4 * gaze; m.poly([[-0.8, -0.34], [0.8, -0.34], [0.95, 0], [0.8, 0.36], [-0.8, 0.36], [-0.95, 0]].map(([x, y]) => [x + g, y - 0.05, 0.36]), dark); }
    // веко: опускается сверху; закрыт — остаётся тёмная дуга ресниц
    { const y = mix(0.52, -0.72, lid), n = 6, X = k => -1.7 + 3.4 * k / n, top = x => 1.36 * Math.sqrt(Math.max(0, 1 - (x / 1.74) ** 2)), low = x => Math.min(top(x), y * (1 - 0.5 * (x / 1.7) ** 2)), A = m.id(); for (let k = 0; k < n; k++) { const a = X(k), b = X(k + 1); m.quad([a, low(a), 0.46], [b, low(b), 0.46], [b, top(b), 0.3], [a, top(a), 0.3], { ...skin, tone: 0.58, id: A }); m.quad([a, low(a) - 0.22, 0.48], [b, low(b) - 0.22, 0.48], [b, low(b) + 0.04, 0.48], [a, low(a) + 0.04, 0.48], dark); } }
    m.pop(); both([[s * 1.45, 1.55, 4.2], [s * 1.72, 1.28, 4.2], [s * 1.34, 0.62, 5.9], [s * 1.24, 0.76, 5.9]], dark);
    // ухо висит между щекой и рогом
    m.leaf([[s * 2.3, 0.9, -0.2], [s * 4.1, 0.7 + ear * s - 0.5 * down, 0.5], [s * 5.1, -1 + ear * s - 0.9 * down, 1.1], [s * 5.1, -2.6 - 0.6 * down, 1.5]], u => 1.25 * Math.sin(Math.PI * (0.18 + 0.8 * u)), [0, 0.35, 1], [s * 0.3, 1, 0], { ...skin, tone: 0.6, id: m.id(), thin: true });
  }
  // чёлка: закрывает корни рогов, пряди врозь
  [[-2.5, 1.5, 0.9], [2.4, 1.6, -0.8], [-1.5, 2.6, 0.5], [1.5, 2.3, -0.3], [-0.6, 3.3, -0.25], [0.7, 3, 0.35], [0, 2, 0.1]].forEach(([x, l, d], i) => { const q = x * x * 0.1; m.leaf([[x * 0.8, 2.2 - q, -1.9], [x, 3.5 - q, -0.3], [x + d * 0.5, 3.1 - q, 0.9 + 0.35 * l], [x + d, 2.35 - q, 1 + 0.72 * l]], u => 1.25 * (1 - u * u) + 0.06, [1, 0, 0], [0, 1, 0.3], { ...T(0.88 + 0.1 * roll(i, 63), { emis: 0.04 }), id: m.id(), thin: true, fold: 0.6 }); });
}
// точка барана (вбок, вперёд) — в осях поля; упоры: бок, грудь, раковины рогов, морда с ногой
export const ramSpot = (x, z) => { const c = Math.cos(RAM.YAW) * RAM.K, s = Math.sin(RAM.YAW) * RAM.K; return [RAM.AT[0] + x * c + z * s, RAM.AT[1] - x * s + z * c]; };
const RAMFEET = [[0, -7, 8.5], [0, -2.5, 11.4], [0, 4.5, 10], [6.2, 10, 7], [-6.2, 10, 7], [0, 15, 5.4], [-1, 20.5, 4]];
// всё вместе: рога лежат на земле и катятся — голова поворачивается вокруг их середины
export function ram(m, G, { br = 0, down = 0, far = false, ...q } = {}) {
  const [x, z] = RAM.AT, d = 10, c = Math.cos(RAM.YAW), s = Math.sin(RAM.YAW), y = Math.min(G(x, z), (G(x + s * d, z + c * d) + G(x - s * d, z - c * d)) / 2); m.push().move(x, y + 0.2, z).rotY(RAM.YAW).rotX(Math.atan2(G(x - s * d, z - c * d) - G(x + s * d, z + c * d), 2 * d)).scale(RAM.K);
  ramBody(m, br, down, far); const p = 0.03 + 0.19 * down; m.push().move(0, rest(p), RAM.Z + HC[2] + 0.6 * down).rotX(p).move(0, -HC[1], -HC[2]); m.stamp(horns()); ramHead(m, { down, far, ...q }); m.pop(); m.pop(); return m;
}
export function buildField(m, g) { const G = land(g); m.push().rotY(HV.TURN); meadow(m, G); wall(m, G, true); ruts(m, G, RUT[0], polarZ(HV.GAP[0]) - 1, 0.75, 0.66); footing(m, G); stray(m, G, true); for (let i = 0; i < 30; i++) { const a = 0.95 + 4.4 * (i + 0.6 * roll(i, 46)) / 30, r = 1 + 0.16 * roll(i, 47), [x, z] = ramSpot(Math.sin(a) * 10.2 * r, -2.5 + Math.cos(a) * 10 * r); tuft(m, x, G(x, z) + 0.9, z, 2.6 + 3 * roll(i, 48), i + 700); } m.pop(); return m; }
const polarZ = x => { let z = HV.RZ; for (let i = 0; i < 12; i++) z -= fromWall(x, z); return z; };

// ── ДОМ ── стоит на гребне, концами на весу. Стены из стоячих плах, крыша — дёрн; дверь к дороге, порога под ней нет
export const HOUSE = { Y: 16, SILL: 3.4, WALL: 23, RIDGE: 17, OVER: 4.5 };
function house(m, G, live) {
  const { Y, SILL, WALL, RIDGE, OVER } = HOUSE, [cx, cz] = HV.NEW; let i0 = m.i.length; const wooden = () => { woodMark(m, i0); i0 = m.i.length; };      // деревянное — вещество (matter_wood.js); дёрн, земля и верёвки — нет
  m.push().move(cx, Y, cz).rotX(-0.035).rotZ(0.03);
  for (const s of [-1, 1]) m.box(s * RAIL - 1.9, 0, -HZ - 5, s * RAIL + 1.9, SILL, HZ + 7, T(0.62, { id: m.id() }));                              // лежни с проушинами
  m.box(-HX, SILL, -HZ, HX, SILL + 1.4, HZ, T(0.3, { id: m.id() }));
  const y0 = SILL + 1.4, y1 = y0 + WALL; const plank = (x0, z0, x1, z1, i, h0, h1, nx, nz) => { const id = m.id(), t = T(0.34 + 0.22 * roll(i, 101), { id }), e = 0.5; m.quad(...(nx + nz > 0 === (x1 - x0) * nz - (z1 - z0) * nx > 0 ? [[x0 + nx * e, y0, z0 + nz * e], [x1 + nx * e, y0, z1 + nz * e], [x1 + nx * e, h1, z1 + nz * e], [x0 + nx * e, h0, z0 + nz * e]] : [[x1 + nx * e, y0, z1 + nz * e], [x0 + nx * e, y0, z0 + nz * e], [x0 + nx * e, h0, z0 + nz * e], [x1 + nx * e, h1, z1 + nz * e]]), t); };
  const NP = 13, dz = HV.L / NP; for (const s of [-1, 1]) for (let i = 0; i < NP; i++) { const z = -HZ + i * dz; if (s > 0 && (i === 3 || i === 4)) continue; plank(s * HX, z + (s > 0 ? dz - 0.25 : 0.25), s * HX, z + (s > 0 ? 0.25 : dz - 0.25), i + (s > 0 ? 20 : 40), y1, y1, s, 0); }
  const gable = x => y1 + RIDGE * (1 - Math.abs(x) / HX), MP = 9, dx = HV.B / MP; for (const s of [-1, 1]) for (let i = 0; i < MP; i++) { const a = -HX + i * dx + 0.2, b = a + dx - 0.4, [p, q] = s > 0 ? [a, b] : [b, a]; const mid = a < 0 && b > 0; if (mid) { const id = m.id(), t = T(0.4, { id }), z = s * (HZ + 0.5); m.poly((s > 0 ? [[a, y0, z], [b, y0, z], [b, gable(b), z], [0, gable(0), z], [a, gable(a), z]] : [[b, y0, z], [a, y0, z], [a, gable(a), z], [0, gable(0), z], [b, gable(b), z]]), t); } else plank(p, s * HZ, q, s * HZ, i + (s > 0 ? 60 : 80), gable(p), gable(q), 0, s); }
  // дверь: низкая, приоткрыта; внутри темно
  { const z0 = -HZ + 3 * dz, z1 = z0 + 2 * dz, h = y0 + 17; m.quad([HX - 0.6, y0, z1], [HX - 0.6, y0, z0], [HX - 0.6, h, z0], [HX - 0.6, h, z1], { ...NIGHT, id: m.id() }); m.quad([HX + 0.5, h, z1], [HX + 0.5, h, z0], [HX + 0.5, y1, z0], [HX + 0.5, y1, z1], T(0.5, { id: m.id() })); for (const z of [z0, z1]) m.box(HX - 0.4, y0, z - 0.8, HX + 1.5, h + 1.6, z + 0.8, T(0.7, { id: m.id() })); m.box(HX - 0.4, h, z0 - 1.4, HX + 1.6, h + 2, z1 + 1.4, T(0.7, { id: m.id() }));
    m.push().move(HX + 1.2, y0 + 0.4, z0 + 0.8).rotY(1.05); m.box(-0.35, 0, 0, 0.35, 16.2, 2 * dz - 1.8, T(0.52, { id: m.id() })); m.box(0.35, 3, 0.6, 0.7, 4.4, 2 * dz - 2.6, { ...NIGHT, id: m.id() }); m.box(0.35, 11.6, 0.6, 0.7, 13, 2 * dz - 2.6, { ...NIGHT, id: m.id() }); m.pop(); }
  for (const s of [-1, 1]) for (const z of [-HZ, HZ]) m.box(s * HX - 1.4, y0, z - 1.4, s * HX + 1.4, y1, z + 1.4, T(0.66, { id: m.id() }));
  wooden(); roof(m, y1, RIDGE, OVER); m.pop(); i0 = m.i.length;
  // катки: семь под домом; один откатился назад, на колею
  for (let i = 0; i < 7; i++) { const z = cz - HZ + 5 + i * (HV.L - 10) / 6 + 1.4 * (roll(i, 111) - 0.5), a = 0.07 * (roll(i, 113) - 0.5), r = 2.5 + 0.5 * roll(i, 115); roller(m, cx, G, z, r, a, HV.B / 2 + 5 + 3 * roll(i, 117), Y - 0.035 * (z - cz) * -1); }
  wooden(); stray(m, G, false);
}
function roller(m, cx, G, z, r, a, l, under) { const y = under - r, c = Math.cos(a), s = Math.sin(a), id = m.id(); m.tube([[cx - l * c, y, z + l * s], [cx, y, z], [cx + l * c, y, z - l * s]], r, 8, { ...T(0.56), id, cap: true }); for (const q of [-1, 1]) { const e = m.id(), X = cx + q * l * c, Z = z - q * l * s; m.poly(Array.from({ length: 8 }, (_, k) => { const b = -q * k / 8 * TAU; return [X + q * 0.06, y + Math.cos(b) * r * 0.96, Z + Math.sin(b) * r * 0.96]; }), { ...BONE, id: e }); { const gy = G(X - q * 6, Z); if (y - r - gy > 1.2) m.box(X - q * 6 - 2.6, gy - 1, Z - 2.2, X - q * 6 + 2.6, y - r, Z + 2.2, T(0.4, { id: m.id() })); } } }
// последний каток вывернулся и лёг через вал: концом в поле. Граница огня режет его: наружная половина — дому, внутренняя — траве; после пожара из вала торчит половина бревна, и торец её чёрный
export const STRAY = { A: [32, 37], B: [6, 77], R: 2.7 };
function stray(m, G, inner) {
  const { A, B, R } = STRAY, N = 24, at = u => [mix(A[0], B[0], u), mix(A[1], B[1], u)], top = u => { const [x, z] = at(u); return G(x, z) + wallH(x, z); }; let y0 = top(0), y1 = top(1), lift = 0, cut = 0.5; for (let i = 0; i <= N; i++) lift = Math.max(lift, top(i / N) - mix(y0, y1, i / N)); for (let i = 0, a = 0, b = 1; i < 30; i++) { cut = (a + b) / 2; if (fromWall(...at(cut)) < 1) a = cut; else b = cut; }
  const P = u => { const [x, z] = at(u); return [x, mix(y0, y1, u) + lift + R * 0.86, z]; }, [u0, u1] = inner ? [0, cut] : [cut, 1], id = m.id(), l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; const i0 = m.i.length; m.tube([0, 0.5, 1].map(k => P(mix(u0, u1, k))), R, 8, { ...T(0.56), id }); woodMark(m, i0);
  const disc = (u, q, o) => { const [x, y, z] = P(u); m.poly(Array.from({ length: 8 }, (_, k) => { const b = -q * k / 8 * TAU, c = Math.sin(b) * R * 0.96; return [x + d[0] * q * 0.06 - d[1] * c, y + Math.cos(b) * R * 0.96, z + d[1] * q * 0.06 + d[0] * c]; }), { ...o, id: m.id() }); }; if (inner) { disc(0, -1, BONE); disc(cut, 1, NIGHT); } else disc(1, 1, BONE);
}
// дёрн: толстый, с торца виден слоями; сверху трава — мёртвая, полегла: сюда её тоже вывезли — и снег на дальнем от дороги скате
function roof(m, y1, H, over) {
  const X = HX + over, Z = HZ + over, n = 10, th = 3.4, slope = x => y1 + H * (1 - Math.abs(x) / HX), id = m.id(), low = m.id(); for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const z0 = mix(-Z, Z, k / n), z1 = mix(-Z, Z, (k + 1) / n), sag = z => -1.1 * Math.sin(Math.PI * (z + Z) / (2 * Z)), P = (x, z, up) => [s * x, slope(x) + up + sag(z), z], F = (a, b, c, d, o) => m.quad(...(s > 0 ? [a, b, c, d] : [b, a, d, c]), o), R = 3; for (let j = 0; j < R; j++) { const x0 = mix(X, 0, j / R), x1 = mix(X, 0, (j + 1) / R), b = z => 0.5 * roll(Math.round(z * 3), j + 121); F(P(x0, z1, th + b(z1)), P(x0, z0, th + b(z0)), P(x1, z0, th + b(z0) * 0.6), P(x1, z1, th + b(z1) * 0.6), s < 0 ? SOIL(0.9, id) : T(0.5 + 0.12 * roll(k, j + 131), { id })); } F(P(X, z1, 0), P(X, z0, 0), P(X, z0, th), P(X, z1, th), T(0.26, { id: low })); F(P(X, z0, 0), P(X, z1, 0), P(0, z1, 0), P(0, z0, 0), T(0.08, { id: low })); }
  for (const e of [-1, 1]) for (const s of [-1, 1]) { const z = e * Z, q = [[s * X, slope(X), z], [0, slope(0), z], [0, slope(0) + th, z], [s * X, slope(X) + th, z]]; m.poly(e * s > 0 ? q.reverse() : q, T(0.3, { id: m.id() })); m.quad(...(e * s > 0 ? [[0, slope(0) - 1.6, z + e * 0.3], [s * X, slope(X) - 1.6, z + e * 0.3], [s * X, slope(X) + 0.5, z + e * 0.3], [0, slope(0) + 0.5, z + e * 0.3]] : [[s * X, slope(X) - 1.6, z + e * 0.3], [0, slope(0) - 1.6, z + e * 0.3], [0, slope(0) + 0.5, z + e * 0.3], [s * X, slope(X) + 0.5, z + e * 0.3]]), T(0.72, { id: m.id() })); }
  for (let i = 0; i < 70; i++) { const s = i % 3 ? 1 : -1, x = s * X * Math.sqrt(roll(i, 141)), z = (roll(i, 143) - 0.5) * 1.9 * Z, y = slope(x) + th - 1; limp(m, x, y, z, 3 + 3 * roll(i, 145), s, i); }
}
function limp(m, x, y, z, h, s, i) { const id = m.id(), t = T(0.5 + 0.3 * roll(i, 147), { id }); for (let k = 0; k < 3; k++) { const d = (k - 1) * 0.8, l = h * (0.7 + 0.4 * roll(k, i)); m.tri([x, y, z + d - 0.35], [x, y, z + d + 0.35], [x + s * l * 0.75, y + l * 0.45, z + d * 1.6], t); } }
// лямки: четыре верёвки от лежней, с петлями на плечо; бросили разом
function harness(m, G) { const [cx, cz] = HV.NEW, z0 = cz + HZ + 7; [[-1, 0, 30], [-1, -9, 24], [1, 3, 33], [1, 12, 22]].forEach(([s, dx, l], i) => { const x0 = cx + s * RAIL, P = [[x0, HOUSE.Y - 0.6, z0]]; for (let k = 1; k <= 6; k++) { const u = k / 6, x = x0 + dx * u + 2.6 * Math.sin(u * 5 + i * 1.7), z = z0 + l * u; P.push([x, G(x, z) + 0.5, z]); } const [ex, , ez] = P[6]; for (let k = 0; k <= 8; k++) { const a = 0.3 + k / 8 * TAU, x = ex + Math.sin(a) * 4 - 1.2, z = ez + 4 - Math.cos(a) * 3.6; P.push([x, G(x, z) + 0.5 + (k === 8 ? 0.6 : 0), z]); } m.tube(spline(P, 3), 0.42, 4, { ...BONE, id: m.id() }); }); }
// лопата стоит в холмике
const GRAVE = [58, 116, 0.12];
function spade(m, G) { const [x, z] = GRAVE; m.push().move(x + 1.2, G(x, z) + 4.6, z + 7.5).rotY(0.4).rotZ(0.16).rotX(-0.1); const i0 = m.i.length; m.tube([[0, 1, 0], [0, 17, 0]], 0.62, 6, { ...T(0.74), id: m.id(), cap: true }); m.box(-2.6, 16.4, -0.55, 2.6, 17.6, 0.55, T(0.74, { id: m.id() })); woodMark(m, i0); m.taper(-2.3, -0.35, 2.3, 0.35, -2.4, -2.5, -0.4, 2.5, 0.4, 5.6, T(0.4, { id: m.id() })); m.pop(); }
export function buildSlope(m, g) { m.push().rotY(HV.TURN); wall(m, land(g), false); m.pop(); return m; }
export function buildHouse(m, g) { const G = land(g); m.push().rotY(HV.TURN); ruts(m, G, polarZ(HV.GAP[0]) + 1, HV.NEW[1] + HZ - 6, 0.8, 0.04); house(m, G); harness(m, G); spade(m, G); m.pop(); return m; }
// холмик: земля ещё чёрная, снегом не занесло; в головах — плоский камень
export function buildGrave(m, g, o = {}) {
  const G = land(g), [x, z, a] = GRAVE, N = 14, id = m.id(); m.push().rotY(HV.TURN).move(x, 0, z).rotY(a); const c = Math.cos(a), s = Math.sin(a), Y = (u, v) => G(x + u * c + v * s, z - u * s + v * c), P = (k, f) => { const t = k / N * TAU, u = Math.sin(t) * 5.6 * f, v = Math.cos(t) * 13 * f; return [u, Y(u, v) + (f >= 1 ? -0.4 : 7 * (1 - f ** 2.4) + 0.9 * roll(k % N, 151 + Math.round(f * 9))), v]; };
  m.loft([1, 0.86, 0.66, 0.42, 0.18, 0.02].map(f => Array.from({ length: N }, (_, k) => P(k, f))), { ...T(o.hot ? 0.08 : 0.3), id, hatch: 'ring' });
  for (let i = 0; i < 9; i++) { const t = roll(i, 153) * TAU, u = Math.sin(t) * 7.4, v = Math.cos(t) * 14.6; rockAt(m, u, Y(u, v) + 0.3, v, 0.7 + 0.5 * roll(i, 155), o.hot ? 0.08 : 0.16, i + 70); }
  m.push().move(0, Y(0, -14) - 1, -14.5).rotX(-0.12); m.taper(-3.4, -0.8, 3.2, 0.8, 0, -2.6, -0.6, 2.4, 0.6, 7.6, T(o.hot ? 0.2 : 0.62, { id: m.id(), skip: 'd' })); m.pop(); m.pop(); return m;
}

// ── ЖИВОЕ ── огонь; баран дышит боком, жуёт, водит ухом, моргает и смотрит на вошедшего — одними глазами. Подошёл и постоял — вздыхает и закрывает глаза: и этот пройдёт
const CUD = [0.34, b => b.hiss(1, 380, 1500, 0.22, 0, 0.4, 1.4, 34).grit(0.3, 9, 500, 1800, 2, 0.2)], SIGH = [2.3, b => b.hiss(1, u => 420 - 220 * u, u => 1300 - 800 * u, 2.2, 0, 0.14, 1.5, 11)];
// вздох по секундам: набрал воздуха — бок поднялся; выдохнул — бок опал ниже прежнего, голова легла, веки сошлись. И замер: пять секунд кажется, что отмучился. Вдохнул
export const sighAt = q => { const a = smooth(q / 1.7), c = Math.max(0, q - 9.6); return { br: mix(1.25 * a, -0.85, smooth((q - 2.1) / 2.3)) + (c ? 0.15 - 0.15 * Math.cos(c * TAU / 5.6) : 0), down: mix(-0.3 * a, 1, smooth((q - 2.2) / 2.2)), lid: smooth((q - 2.7) / 1.3) }; };
export function liveField(m, tk, E, g, mem) {
  const G = land(g), [ex, ez] = into(E.x, E.z), [rx, rz] = RAM.AT, d = Math.hypot(ex - rx, ez - rz), t = tk / 60, nose = out(...ramSpot(0, 19)), turn = () => { mem.from = mem.p; mem.at = t; };
  if (d < 64 && (E.still || 0) > 3 && !mem.sighed) { mem.sighed = t; mem.said = 0; turn(); } if (mem.sighed && (d > 90 || t < mem.sighed)) { mem.sighed = 0; turn(); }
  const q = mem.sighed ? t - mem.sighed : 0; if (q > 2.1 && !mem.said) { mem.said = 1; sound(E, 'баран вздохнул', SIGH, ...nose, { lv: 0.05, R: 130 }); }
  // жуёт приступами: восемь секунд жуёт, четыре думает; жвачка — вбок
  const k = mem.from ? smooth((t - mem.at) / (mem.sighed ? 0.6 : 1.8)) : 1, c = t % 12, chew = mem.sighed || k < 1 ? 0 : smooth(c / 0.5) * (1 - smooth((c - 8) / 0.5)), jaw = E.calm ? 0 : 0.5 * chew * Math.sin(t * 5.2), beat = Math.floor(t * 5.2 / Math.PI / 2); if (chew > 0.5 && beat !== mem.beat && d < 70) { mem.beat = beat; sound(E, 'баран жуёт', CUD, ...nose, { lv: 0.022, R: 80 }); }
  const to = mem.sighed ? sighAt(q) : { br: E.calm ? 0 : 0.22 * Math.sin(t * TAU / 3.4), down: 0, lid: t % 5.3 < 0.16 ? 1 : 0 }, p = mem.p = mem.from && k < 1 ? { br: mix(mem.from.br, to.br, k), down: mix(mem.from.down, to.down, k), lid: mix(mem.from.lid, to.lid, k) } : to, dx = ex - rx, dz = ez - rz;
  m.push().rotY(HV.TURN); ram(m, G, { ...p, far: d > 84, jaw, gaze: cl(Math.atan2(dx * Math.cos(RAM.YAW) - dz * Math.sin(RAM.YAW), dx * Math.sin(RAM.YAW) + dz * Math.cos(RAM.YAW) - 20), -1, 1), ear: E.calm ? 0 : 0.5 * smooth(1 - Math.abs((t % 7.7) - 7.2) / 0.25) }); m.pop();
}

// ── ПОЛ И УПОРЫ ── через вал переступают: он поднимает ногу; внутри шаг — по траве. Дом, след и баран держат
export const floorAt = (X, Z, g) => { const [x, z] = into(X, Z), d = fromWall(x, z); return d < HV.WALL ? g(X, Z) + wallH(x, z) : undefined; };
const FEET = (() => {
  const L = [], R = [], put = (to, x, z, r) => to.push([...out(x, z).map(v => +v.toFixed(1)), r]), [ox, oz] = HV.OLD, [nx, nz] = HV.NEW;
  for (const [x, z, r] of RAMFEET) put(L, ...ramSpot(x, z), r); put(L, HEARTH[0], HEARTH[1] - 4, 8); put(L, HEARTH[0], HEARTH[1] + 5, 8);
  for (let z = -HZ - 1; z <= HZ + 1.1; z += (2 * HZ + 2) / 5) for (const s of [-1, 1]) put(R, nx + s * (HX - 8.5), nz + z, 15); put(R, nx, nz - HZ, 13); put(R, nx, nz + HZ, 13); put(R, nx + HX + 7, nz - HZ + 19.4, 3.8);                   // последний — створка двери: она отворена, и верх её выше глаза
  put(R, GRAVE[0] + 1, GRAVE[1] + 9, 3.6); for (let i = 0; i <= 6; i++) { const u = i / 6, x = mix(STRAY.A[0], STRAY.B[0], u), z = mix(STRAY.A[1], STRAY.B[1], u); put(fromWall(x, z) < 1 ? L : R, x, z, 5); } return [L, R];
})();
export const ROWS = [
  ['path_hvann', HV.AT, { spared: true }, buildField, 1, [0, 0], FEET[0], [-96, 96, -84, 84], { live: liveField, own: d => (d < 130 ? 1 : d < 320 ? 4 : 45), floor: floorAt, floorBox: [-96, 96, -84, 84], step: 'ground', spared, glow: { build: flame, every: d => (d < 400 ? 0 : 6) }, view: [150, 4], lamps: [{ x: out(...HEARTH)[0], y: 9, z: out(...HEARTH)[1], r: 96, k: 0.75, breath: 0.16, flicker: 0.1, ph: 0.3, dot: false }] }],
  ['path_hvann_house', HV.AT, { of: 'path_hvann' }, buildHouse, 1, [0, 0], FEET[1], (c => [Math.min(...c.map(q => q[0])), Math.max(...c.map(q => q[0])), 60, 190])([[-30, 60], [80, 60], [-30, 180], [80, 180]].map(q => out(...q))), {}],
  ['path_hvann_slope', HV.AT, { stone: true, of: 'path_hvann' }, buildSlope, 1, [0, 0], [], null, {}],
  ['path_hvann_grave', HV.AT, { stone: true, of: 'path_hvann' }, buildGrave, 1, [0, 0], [[...out(GRAVE[0], GRAVE[1] - 14).map(v => +v.toFixed(1)), 4]], null, {}],
];
export const KEYS = [];
