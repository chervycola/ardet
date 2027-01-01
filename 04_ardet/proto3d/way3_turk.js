// ═══════════════════════════════════════
// ТУРОК — путь «Слон и шут», станция «Механический турок» (кольцо 5, запад). Слово автора 31.12: «делай дальше по списку из атласа объекты».
//   Вена, 1770. Кемпелен показал двору машину, что играет в шахматы: ящик на колёсиках, за дверцами шестерни, на крышке доска, за доской кукла в тюрбане, левая рука на подушке. Внутри на скользящем
//   сиденье прятался человек; под каждой клеткой висел на нитке магнит и подпрыгивал к фигуре, фигуру он вёл рычагом по своей маленькой доске, при свече, а дым свечи шёл трубками в тюрбан. Шах кукла
//   объявляла тремя кивками, при Мельцеле — голосом: «Échec!»; медлил противник — по рассказу, постукивала правой рукой. Сгорела в Филадельфии 5 июля 1854 года; сын последнего владельца писал, что слышал из огня
//   «échec! échec!!» (en.wikipedia.org/wiki/Mechanical_Turk; про стук — один источник, ripleys.com).
//   Здесь спереди — машина: шестерни, ключ, фигуры. Встал напротив — рука берёт ладью и ставит мат тому, кто стоит: у него король заперт собственными пешками, а ходить ему нечем. Три кивка. Ждёт,
//   постукивает. Сзади дверца открыта: свеча, рельсы — и пустое сиденье отъезжает от взгляда, как отъезжало от каждого, кто заглядывал. Внутри никого, а рычаг ведёт по доске, и рука наверху ставит
//   ладью обратно, к следующему. Дымит не трубка, а тюрбан. Подмены нет ни одной: всё, что движется, движется на глазах.
//   Загорелся городок — чёрный король уже лежит, а она всё ставит ему мат.
//   Проходит огонь — слышно то слово, дважды; сгорело плечо — железный рычаг падает на доску; магниты сыплются в ящик, рама с шестернями ложится набок. На пепле остаются шестьдесят четыре магнита,
//   восемь на восемь, как висели, и палец на той клетке, где мат.
//   Наше: ящик шире настоящего и дверца сзади просторнее; трубку он держал в левой, здесь она прислонена; позиция на доске; ковёр в поле. Красного рога нет: пять раз — предел (LINKS.md).
// Свои оси: +z — лицом к идущему из городка, +x — вправо для того, кто стоит перед ней (левая рука куклы); начало — середина ящика.
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { burnNow, burnAt, burnsAt, timeOf } from './burn.js';
import { TURK_AT } from './way3_turk_bed.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 1, code: C.CANDLE, emis: 2 };
// W, D — полуширина и полуглубина ящика, LEG — просвет под ним, TOP — крышка
export const TURK = { AT: TURK_AT, TURN: 1.02, W: 11.5, D: 6.8, LEG: 2.2, TOP: 15, NEAR: 42 };           // NEAR — ходит тому, кто уже видит доску
const CA = Math.cos(TURK.TURN), SA = Math.sin(TURK.TURN), out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };
const baseOf = G => Math.max(G(0, 0), ...[-1, 1].flatMap(a => [-1, 1].map(b => G(a * TURK.W, b * TURK.D)))) + 0.5;                              // на чём стоят колёсики
// ── доска ── клетка 1,3; вертикаль a — у левой руки куклы (+x), первый ряд — у куклы
export const BOARD = { S: 1.3, X: -0.2, Z: 0.6 }; export const cell = (f, r) => [BOARD.X + (4.5 - f) * BOARD.S, BOARD.Z + (r - 4.5) * BOARD.S];
// мат по последнему ряду: ладья d1 — d8, король g8 заперт своими пешками. [вертикаль 1…8, ряд, фигура, белая ли]; белыми, с первым ходом, играла кукла
export const MEN = [[7, 1, 'k', true], [6, 2, 'p', true], [7, 2, 'p', true], [8, 2, 'p', true], [7, 8, 'k', false], [6, 7, 'p', false], [7, 7, 'p', false], [8, 7, 'p', false]], FROM = [4, 1], TO = [4, 8];

const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
function man(m, kind, white) {
  const o = { ...(white ? BONE : NIGHT), id: m.id() }, band = { ...(white ? NIGHT : BONE), id: m.id() }, lat = (P, n = 9) => m.lathe(P, n, { smooth: true, cap: 'u', ...o });
  if (kind === 'p') { lat([[0.42, 0], [0.42, 0.18], [0.2, 0.42], [0.15, 0.95], [0.32, 1.05]]); m.lathe([[0.14, 1.02], [0.3, 1.2], [0.3, 1.42], [0.02, 1.62]], 8, { smooth: true, ...o }); m.lathe([[0.43, 0.05], [0.43, 0.13]], 9, band); }
  else if (kind === 'r') { lat([[0.5, 0], [0.5, 0.24], [0.3, 0.5], [0.25, 1.5], [0.46, 1.72], [0.46, 2.1]], 10); for (let k = 0; k < 5; k++) { m.push().rotY(k / 5 * TAU); m.box(-0.13, 2.1, 0.24, 0.13, 2.42, 0.46, o); m.pop(); } m.lathe([[0.51, 0.06], [0.51, 0.16]], 10, band); }
  else { lat([[0.52, 0], [0.52, 0.24], [0.28, 0.56], [0.2, 1.8], [0.46, 1.98]]); m.lathe([[0.22, 1.94], [0.44, 2.5], [0.3, 2.72], [0.02, 2.86]], 9, { smooth: true, ...o }); m.box(-0.09, 2.8, -0.09, 0.09, 3.5, 0.09, o); m.box(-0.28, 3.05, -0.09, 0.28, 3.24, 0.09, o); m.lathe([[0.53, 0.06], [0.53, 0.17]], 9, band); m.lathe([[0.3, 1.86], [0.42, 1.94]], 9, band); }
}

// ── ящик ── сборка вокруг пустоты: три дверцы спереди (левая открыта), длинный выдвижной внизу, сзади — открытый лаз
const GEARS = { x0: -10.5, x1: -3.6, y0: 5.4, y1: 13.4 }, LAIR = { x0: -10.6, x1: -0.9, y0: 3.2, y1: 13.7 };        // проёмы: спереди и сзади
function box(m) {
  const { W, D, LEG, TOP } = TURK, w = T(0.44), lite = T(0.66), dark = T(0.06), yb = LEG, yt = TOP - 0.9, F = (x0, x1, y0, y1, o) => m.quad([x0, y0, D], [x1, y0, D], [x1, y1, D], [x0, y1, D], o), B = (x0, x1, y0, y1, o) => m.quad([x1, y0, -D], [x0, y0, -D], [x0, y1, -D], [x1, y1, -D], o);
  // лицо вокруг проёма, тыл вокруг лаза, бока, дно, крышка
  const f = { ...w, id: m.id() }, g = GEARS, l = LAIR; F(-W, W, yb, g.y0, f); F(-W, W, g.y1, yt, f); F(-W, g.x0, g.y0, g.y1, f); F(g.x1, W, g.y0, g.y1, f); const b = { ...w, id: m.id() }; B(-W, W, yb, l.y0, b); B(-W, W, l.y1, yt, b); B(-W, l.x0, l.y0, l.y1, b); B(l.x1, W, l.y0, l.y1, b);
  for (const s of [-1, 1]) m.quad(...(s > 0 ? [[W, yb, D], [W, yb, -D], [W, yt, -D], [W, yt, D]] : [[-W, yb, -D], [-W, yb, D], [-W, yt, D], [-W, yt, -D]]), T(0.4)); m.quad([-W, yb, -D], [W, yb, -D], [W, yb, D], [-W, yb, D], dark);
  m.box(-W - 0.8, yt, -D - 0.8, W + 0.8, TOP, D + 0.8, T(0.58));
  // нутро: стенки изнутри, пол
  const e = 0.5, inn = T(0.1, { id: m.id() }), X = W - e, Z = D - e, q = (...p) => m.quad(...p, inn); q([-X, yb + e, -Z], [-X, yt - 0.1, -Z], [-X, yt - 0.1, Z], [-X, yb + e, Z]); q([X, yb + e, Z], [X, yt - 0.1, Z], [X, yt - 0.1, -Z], [X, yb + e, -Z]); q([-X, yb + e, Z], [X, yb + e, Z], [X, yb + e, -Z], [-X, yb + e, -Z]); q([-X, yt - 0.1, -Z], [X, yt - 0.1, -Z], [X, yt - 0.1, Z], [-X, yt - 0.1, Z]);
  m.quad([X, yb + e, Z], [g.x1, yb + e, Z], [g.x1, yt, Z], [X, yt, Z], inn); m.quad([l.x1, yb + e, -Z], [X, yb + e, -Z], [X, yt, -Z], [l.x1, yt, -Z], inn);
  // откосы проёмов
  for (const [r, z0, z1] of [[g, D, Z], [l, -Z, -D]]) { const o = T(0.3, { id: m.id() }); m.quad([r.x0, r.y0, z0], [r.x0, r.y0, z1], [r.x0, r.y1, z1], [r.x0, r.y1, z0], o); m.quad([r.x1, r.y0, z1], [r.x1, r.y0, z0], [r.x1, r.y1, z0], [r.x1, r.y1, z1], o); m.quad([r.x0, r.y0, z0], [r.x1, r.y0, z0], [r.x1, r.y0, z1], [r.x0, r.y0, z1], o); }
  // ящичек внизу и две закрытые дверцы справа: филёнки, шарики, скважина
  const panel = (x0, x1, y0, y1, z, o = {}) => { const k = 0.42; m.box(x0, y0, z, x1, y1, z + 0.28, T(0.52, { skip: 'b' })); m.quad([x0 + k, y0 + k, z + 0.31], [x1 - k, y0 + k, z + 0.31], [x1 - k, y1 - k, z + 0.31], [x0 + k, y1 - k, z + 0.31], { ...NIGHT, id: m.id() }); m.quad([x0 + k + 0.24, y0 + k + 0.24, z + 0.34], [x1 - k - 0.24, y0 + k + 0.24, z + 0.34], [x1 - k - 0.24, y1 - k - 0.24, z + 0.34], [x0 + k + 0.24, y1 - k - 0.24, z + 0.34], T(0.6)); };
  const knob = (x, y, z) => m.push().move(x, y, z).rotX(Math.PI / 2).lathe([[0.2, 0], [0.2, 0.3], [0.42, 0.55], [0.3, 0.85], [0, 0.95]], 7, { ...BONE, smooth: true }).pop();
  panel(-10.9, 10.9, 2.55, 4.95, D); knob(-6.4, 3.75, D + 0.3); knob(6.4, 3.75, D + 0.3); panel(-3.1, 3.7, 5.4, 13.6, D); panel(4.0, 10.9, 5.4, 13.6, D); knob(3.1, 9.4, D + 0.3); knob(4.7, 9.4, D + 0.3);
  // открытые створки: левая спереди и та, что сзади
  const door = (x, z, a, s, wd, y0, y1) => { m.push().move(x, 0, z).rotY(a); m.box(Math.min(0, s * wd), y0, -0.28, Math.max(0, s * wd), y1, 0.28, T(0.5)); for (const k of [-1, 1]) { const zz = k * 0.31, u0 = Math.min(s * 0.6, s * (wd - 0.6)), u1 = Math.max(s * 0.6, s * (wd - 0.6)), P = [[u0, y0 + 0.6, zz], [u1, y0 + 0.6, zz], [u1, y1 - 0.6, zz], [u0, y1 - 0.6, zz]]; m.quad(...(k > 0 ? P : [P[1], P[0], P[3], P[2]]), T(0.24, { id: m.id() })); } m.push().move(s * (wd - 0.7), (y0 + y1) / 2, 0.3); m.lathe([[0, -0.4], [0.4, 0], [0, 0.4]], 6, { ...BONE, smooth: true }); m.pop(); m.pop(); };
  door(g.x0, D + 0.3, -1.95, 1, g.x1 - g.x0 - 0.1, g.y0, g.y1); door(l.x0 - 0.7, -D - 0.2, -1.78, 1, l.x1 - l.x0 - 0.1, l.y0, l.y1);
  // доска, подушка для руки
  const H = BOARD.S * 4, y = TOP + 0.34; m.box(BOARD.X - H - 0.5, TOP, BOARD.Z - H - 0.5, BOARD.X + H + 0.5, y - 0.03, BOARD.Z + H + 0.5, T(0.2)); const bn = { ...NIGHT, id: m.id() }, wh = { ...BONE, id: m.id() }; for (let a = 1; a <= 8; a++) for (let r = 1; r <= 8; r++) { const [x, z] = cell(a, r), h = BOARD.S / 2; m.quad([x - h, y, z + h], [x + h, y, z + h], [x + h, y, z - h], [x - h, y, z - h], (a + r) % 2 ? wh : bn); }
  // загорелся городок — король на доске уже лежит. Мат она ставит по-прежнему
  const fell = burnsAt(burnNow()); for (const [a, r, k, white] of MEN) { const [x, z] = cell(a, r), down = fell && k === 'k' && !white; m.push().move(x + (down ? 1.2 : 0), y + (down ? 0.42 : 0), z + (down ? 0.3 : 0)); if (down) m.rotY(-1.9).rotX(Math.PI / 2 - 0.05); m.stamp(part(k + white, q => man(q, k, white))).pop(); }
  { const P = [[-1, 0.3], [-0.8, 1.0], [0, 1.15], [0.8, 1.0], [1, 0.3]]; m.push().move(CUSH[0], TOP, CUSH[2]); m.loft(P.map(([u, h]) => Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU, q = 1 - 0.32 * Math.abs(u) ** 2; return [Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8 * 2.0 * q, 0.72 + Math.cos(a) * h * 0.62, u * 3.3]; })), { ...T(0.24), cap: 'ab', id: m.id() }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.push().move(sx * 1.75, 0.6, sz * 3.2).lathe([[0, -0.3], [0.36, 0], [0, 0.3]], 6, { ...BONE, smooth: true }).pop(); m.pop(); }
}
const CUSH = [8.9, 0, 0.8];

// ── кукла ── сидит за ящиком; одета, лица почти нет: тень тюрбана, усы, борода
const FIG = { X: 4.5, Z: -10.8, SH: 22, HEAD: 25.4 };
const ell = (m, x, y, z, rx, ry, rz, ink, n = 12, k = 8) => m.loft(Array.from({ length: k + 1 }, (_, j) => { const v = -Math.PI / 2 + j / k * Math.PI, c = Math.max(Math.cos(v), 0.001), s = Math.sin(v); return Array.from({ length: n }, (_, i) => { const u = i / n * TAU; return [x + Math.sin(u) * rx * c, y + s * ry, z + Math.cos(u) * rz * c]; }); }), { hatch: 'ring', ...ink });
function body(m, G, y0) {
  const { X, Z, SH } = FIG, robe = T(0.13); m.push().move(X, 0, Z);
  // подол до земли, стан, плечи — одним чехлом
  const R = [[-0.4, 6.4, 5.4, -1.2], [3, 6.0, 5.1, -1.0], [8, 5.3, 4.5, -0.6], [11.5, 4.6, 3.8, -0.1], [14.5, 4.2, 3.2, 0.2], [17.5, 4.5, 3.2, 0.2], [20, 5.0, 3.1, 0], [21.6, 4.8, 2.8, -0.2], [22.8, 3.3, 2.3, -0.3], [23.6, 1.7, 1.7, -0.2]]; const n = 22;
  m.loft(R.map(([y, rx, rz, z], j) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, w = 1 + (j < 4 ? 0.07 * Math.sin(a * 6 + 1) * (1 - j / 4) : 0); return [Math.sin(a) * rx * w, y === -0.4 ? Math.min(y0, G(X + Math.sin(a) * rx, Z + z + Math.cos(a) * rz)) - y0 - 0.3 : y, z + Math.cos(a) * rz * w]; })), { ...robe, id: m.id(), hatch: 'along' });
  // меховая оторочка: по вороту и вниз по бортам; кушак
  const fur = { ...BONE, id: m.id() }, chest = (x, y) => { let i = 0; while (i < R.length - 2 && y > R[i + 1][0]) i++; const [ya, a, b, z] = R[i], [yb, a2, b2, z2] = R[i + 1], t = cl((y - ya) / (yb - ya)), rx = mix(a, a2, t), rz = mix(b, b2, t); return mix(z, z2, t) + rz * Math.sqrt(Math.max(0.02, 1 - (x / rx) ** 2)) + 0.12; };
  for (const s of [-1, 1]) { const P = Array.from({ length: 9 }, (_, k) => { const v = k / 8, y = mix(22.9, 12.6, v), x = s * mix(2.5, 0.75, v ** 0.6); return [x, y]; }); for (let k = 0; k < 8; k++) { const [a, ya] = P[k], [b, yb] = P[k + 1], w = 0.62 + 0.14 * Math.sin(k * 2.4), V = (x, y) => [x, y, chest(x, y) + 0.1], q = [V(a - w, ya), V(b - w, yb), V(b + w, yb), V(a + w, ya)]; m.quad(...q, fur); } }
  m.lathe([[3.6, 22.4], [2.9, 23.4], [2.1, 23.9]], 14, { ...BONE, smooth: true, sz: 0.78, id: m.id() }); m.lathe([[4.55, 13.3], [4.6, 14.6]], 18, { ...T(0.6), smooth: true, sz: 0.8, id: m.id() });
  m.pop();
}
// голова: p — кивок, w — поворот. Тюрбан надвинут; глаз не видно — под ним тень
function head(m, p, w) {
  const { X, Z, HEAD } = FIG; m.push().move(X, HEAD - 2.4, Z + 0.2).rotY(w).rotX(p); m.move(0, 2.4, 0.3);
  m.tube([[0, -3.2, -0.4], [0, -1.4, -0.1]], 1.15, 9, T(0.5)); ell(m, 0, 0.1, 0, 1.95, 2.45, 2.05, { ...T(0.86), id: m.id() }, 11, 6);
  { const id = m.id(), fz = (x, y) => 2.05 * Math.sqrt(Math.max(0.02, 1 - (x / 1.95) ** 2 - ((y - 0.1) / 2.45) ** 2)), V = (x, y, e = 0.07) => [x, y, fz(x, y) + e]; for (let k = 0; k < 8; k++) { const a = -1.72 + k * 0.43, b = a + 0.43, lo = x => 0.36 + 0.1 * Math.abs(x); m.quad(V(a, lo(a)), V(b, lo(b)), V(b, 1.35), V(a, 1.35), { ...NIGHT, id }); }                    // тень от тюрбана — вместо глаз
    m.tri(V(-0.36, -0.42), V(0.36, -0.42), [0, -0.36, 2.72], T(0.9, { id: m.id() })); m.tri(V(0.36, -0.42), V(0, 0.62), [0, -0.36, 2.72], T(0.7, { id: m.id() })); m.tri(V(0, 0.62), V(-0.36, -0.42), [0, -0.36, 2.72], T(1, { id: m.id() })); }
  // борода и усы — ночь
  m.loft([[-0.78, 1.62, 1.75, 0.35], [-1.5, 1.6, 1.75, 0.55], [-2.5, 1.35, 1.5, 0.75], [-3.6, 0.85, 0.95, 1.1], [-4.7, 0.12, 0.15, 1.5]].map(([y, rx, rz, z]) => Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU; return [Math.sin(a) * rx, y, z + Math.cos(a) * rz]; })).reverse(), { ...NIGHT, id: m.id(), cap: 'b' });
  for (const s of [-1, 1]) m.sweep(spline([[0, -0.72, 2.12], [s * 0.9, -0.8, 2.1], [s * 1.75, -1.15, 1.75], [s * 2.3, -1.9, 1.5]], 3), u => 0.36 * (1 - 0.75 * u), 6, { ...NIGHT, id: m.id(), cap: 'b' });
  // тюрбан: витки костью, между ними ночь; трубка в макушке
  m.push().move(0, 2.5, -0.15).rotX(-0.08); ell(m, 0, 0.7, 0, 3.55, 2.5, 3.3, { ...BONE, id: m.id() }, 12, 6); for (let q = 0; q < 5; q++) { const a0 = q / 6 * Math.PI, id = m.id(), n = 12, tilt = 0.42; const P = (k, d) => { const u = k / n * TAU, x = Math.sin(u), y = Math.cos(u) * Math.sin(tilt + a0 * 0.34 * (q % 2 ? 1 : -1)), z = Math.cos(u) * Math.cos(tilt), l = Math.hypot(x / 3.62, (y + d) / 2.56, z / 3.38) || 1, r = 1 / l; return [x * r, 0.7 + (y + d) * r, z * r]; }; for (let k = 0; k < n; k++) { const c = -0.75 + q * 0.3; m.quad(P(k, c), P(k + 1, c), P(k + 1, c + 0.055), P(k, c + 0.055), { ...NIGHT, id }); } }
  m.lathe([[1.5, 2.6], [1.15, 3.7], [0.55, 4.1], [0.5, 4.5]], 10, { ...T(0.3), smooth: true, id: m.id() }); m.lathe([[0.5, 4.5], [0.34, 4.5], [0.3, 3.9]], 8, { ...NIGHT, smooth: true }); m.pop(); m.pop();
}
// рука: плечо S, кисть H — локоть считается сам; рукав широкий, манжета меховая, перчатка. grip — сжаты ли пальцы, down — кисть пальцами вниз
const L1 = 8.6, L2 = 9.6;
function elbowOf(S0, H, pole) { const d = [H[0] - S0[0], H[1] - S0[1], H[2] - S0[2]], L = Math.min(L1 + L2 - 0.05, Math.hypot(...d)), u = d.map(v => v / Math.hypot(...d)), a = (L1 * L1 - L2 * L2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), k = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2], n = pole.map((v, i) => v - u[i] * k), nl = Math.hypot(...n) || 1; return [0, 1, 2].map(i => S0[i] + u[i] * a + n[i] / nl * h); }
function arm(m, S0, H, pole, grip, taps = null) { const fat = taps ? 0.84 : 1;
  const E = elbowOf(S0, H, pole), robe = T(0.13), W2 = [mix(E[0], H[0], 0.86), mix(E[1], H[1], 0.86) + 0.5, mix(E[2], H[2], 0.86)]; m.sweep(spline([S0, [mix(S0[0], E[0], 0.5), mix(S0[1], E[1], 0.5) + 0.2, mix(S0[2], E[2], 0.5)], E, [mix(E[0], H[0], 0.42), mix(E[1], H[1], 0.42) + 0.1, mix(E[2], H[2], 0.42)]], 2), u => fat * (1.75 + 0.35 * Math.sin(u * 3) + 0.75 * smooth((u - 0.7) / 0.3)), 9, { ...robe, id: m.id(), hatch: 'ring', cap: 'ab' });
  { const a = [0, 1, 2].map(i => mix(E[i], H[i], 0.38)), b = [0, 1, 2].map(i => mix(E[i], H[i], 0.52)); m.tube([a, b], 2.55 * fat, 10, { ...BONE, cap: true, id: m.id() }); }
  m.tube([[mix(E[0], H[0], 0.48), mix(E[1], H[1], 0.48) + 0.1, mix(E[2], H[2], 0.48)], W2], u => 1.15 - 0.25 * u, 8, { ...T(0.5), id: m.id() });
  // кисть
  const g = { ...BONE, id: m.id() }; if (!taps) { m.push().move(H[0], H[1], H[2]); const yaw = Math.atan2(H[0] - E[0], H[2] - E[2]); m.rotY(yaw); ell(m, 0, 0.35, -0.15, 0.95, 0.62, 1.15, g, 8, 4); const q = mix(0.55, 0.2, grip); for (const [x, z, l] of [[-0.52, 0.75, 1.7], [0, 0.92, 1.85], [0.52, 0.75, 1.7]]) m.tube([[x, 0.2, z * 0.85], [x * (0.9 + 0.4 * (1 - grip)), -0.75, z + q], [x * 0.7, -l, z * 0.42 + q * 0.9]], u => 0.3 - 0.08 * u, 4, { ...g, cap: true }); m.tube([[-0.5, 0.1, -0.5], [-0.6, -0.7, -0.75 - q * 0.5], [-0.15, -1.55, -0.28 - q * 0.6]], u => 0.32 - 0.08 * u, 4, { ...g, cap: true }); m.pop(); }
  else { m.push().move(H[0], H[1], H[2]).rotY(Math.atan2(H[0] - E[0], H[2] - E[2])); ell(m, 0, 0.3, 0, 1.0, 0.5, 1.1, g, 8, 4); for (let k = 0; k < 4; k++) { const x = -0.72 + k * 0.48, up = taps[k]; m.tube([[x, 0.35, 0.8], [x * 1.1, 0.6 + up * 0.9, 1.7], [x * 1.12, 0.12 + up * 1.1, 2.5]], u => 0.27 - 0.07 * u, 4, { ...g, cap: true }); } m.tube([[-0.8, 0.2, 0.2], [-1.35, 0.15, 1.1]], 0.28, 5, { ...g, cap: true }); m.pop(); }
}
const SHOULDER = s => [FIG.X + s * 4.3, FIG.SH - 0.6, FIG.Z + 0.6], REST = [CUSH[0], TURK.TOP + 2.0, CUSH[2] + 0.4], RIGHT = [-0.5, TURK.TOP + 0.35, -5.2];

export function buildTurk(m, g0, o = {}) {
  const G = turned(g0), y0 = baseOf(G); m.push().rotY(TURK.TURN); carpet(m, G); m.push().move(0, y0, 0); box(m); body(m, G, y0); m.pop(); pipe(m, G, y0);
  if (!o.live || o.hot) { m.push().move(0, y0, 0); figure(m, 0.1, 0, REST, 0, [0, 0, 0, 0]); const [x, z] = cell(...FROM); m.push().move(x, TURK.TOP + 0.34, z); man(m, 'r', true); m.pop(); m.pop(); } m.pop(); return m;                // в огне она стоит и горит — своей рукой уже не ходит
}
function figure(m, p, w, H, grip, taps) { if (p !== null) head(m, p, w); arm(m, SHOULDER(1), H, [0.75, -0.35, -0.2], grip); arm(m, SHOULDER(-1), RIGHT, [-0.12, -0.5, -0.9], 0, taps); }
// ковёр лежит по земле: кайма, поле, медальон, бахрома
const RUG = { W: 27, F: 23, B: -24 };
function carpet(m, G) {
  const { W, F, B } = RUG, nx = 12, nz = 10, y = (x, z) => G(x, z) + 0.35, edge = m.id(), a = m.id(), b = m.id(), Q = (x0, x1, z0, z1, o) => m.quad([x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0], o);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const rim = i === 0 || j === 0 || i === nx - 1 || j === nz - 1, in2 = !rim && (i === 1 || j === 1 || i === nx - 2 || j === nz - 2); Q(mix(-W, W, i / nx), mix(-W, W, (i + 1) / nx), mix(B, F, j / nz), mix(B, F, (j + 1) / nz), rim ? { ...NIGHT, id: edge } : in2 ? T(0.72, { id: a }) : T(0.3, { id: b })); }
  // зубцы по кайме и клетка в клетке по полю — костью; ромбов здесь нет (слово автора)
  const on = (P, o, up = 0.12) => m.poly(P.map(([x, z]) => [x, y(x, z) + up, z]), o), cell = (x, z, r, o, up) => on([[x - r, z + r], [x + r, z + r], [x + r, z - r], [x - r, z - r]], o, up), bo = { ...BONE, id: m.id() }, ni = { ...NIGHT, id: m.id() }, h = 1.7, l = 3.5;
  for (let i = 0; i < 12; i++) { const x = mix(-W, W, (i + 0.5) / 12); on([[x - h, B + 0.6], [x, B + l], [x + h, B + 0.6]], bo); on([[x + h, F - 0.6], [x, F - l], [x - h, F - 0.6]], bo); }
  for (let j = 1; j < 9; j++) { const z = mix(B, F, (j + 0.5) / 10); on([[-W + 0.6, z + h], [-W + l, z], [-W + 0.6, z - h]], bo); on([[W - 0.6, z - h], [W - l, z], [W - 0.6, z + h]], bo); }
  for (const [x, z] of [[-17, 13], [17, 13], [-17, -14], [17, -14], [-17, 0], [17, 0]]) { cell(x, z, 2.9, bo); cell(x, z, 1.95, ni, 0.2); cell(x, z, 1, bo, 0.28); } for (const x of [-9, 0, 9]) { cell(x, 14, 2.2, bo); cell(x, 14, 1.2, ni, 0.2); }
  for (let i = 0; i < 40; i++) for (const [z, s] of [[B, -1], [F, 1]]) { const x = mix(-W, W, (i + 0.5) / 40), l = 1.6 + 0.5 * roll(i, s + 3), dx = 0.4 * (roll(i, s + 7) - 0.5), P = [[x - 0.2, y(x, z), z], [x + 0.2, y(x, z), z], [x + dx + 0.1, y(x + dx, z + s * l) - 0.1, z + s * l], [x + dx - 0.1, y(x + dx, z + s * l) - 0.1, z + s * l]]; m.quad(...(s > 0 ? [P[3], P[2], P[1], P[0]] : P), ni.id ? { ...BONE, id: ni.id } : bo); }
}
// трубка: прислонена к углу, не курится
function pipe(m, G, y0) { const A = [13.6, G(13.6, 11) + 0.9, 11], B = [10.6, y0 + TURK.TOP + 4.5, 6.4]; m.tube([A, [mix(A[0], B[0], 0.5) + 0.2, mix(A[1], B[1], 0.5), mix(A[2], B[2], 0.5)], B], 0.26, 6, { ...T(0.8), cap: true }); m.push().move(A[0], A[1] - 0.4, A[2] + 0.2); m.lathe([[0.3, -0.5], [0.8, 0], [0.95, 0.9], [1.1, 1.5]], 9, { ...BONE, smooth: true, id: m.id() }); m.lathe([[1.1, 1.5], [0.8, 1.5], [0.5, 0.6]], 9, { ...NIGHT, smooth: true }); m.pop(); }

// ── железо ── колёсики, рама механизма, рельсы, подсвечник, канделябр с огарками, ключ. Сгорело кольцо — рама осела на землю, рычаг руки согнут над магнитами
const WHEELS = [[-4.9, 9.5, 2.75, 22, 1], [-8.55, 6.9, 1.75, 14, -22 / 14], [-7.45, 12.25, 1.0, 8, -22 / 8], [-5.3, 5.77, 1.0, 8, -22 / 8]];          // x, y, радиус, зубьев, ход; сцеплены все с большим. Слева — просвет: в него видно пламя
function gear(m, r, n, t, a, o, back = false, w = 0.42) { m.push().rotZ(a); const id = m.id(), hub = m.id(), P = (q, k, z) => { const u = k / (n * 2) * TAU; return [Math.sin(u) * q, Math.cos(u) * q, z]; }, r1 = r * 0.72; for (let k = 0; k < n * 2; k++) { const R = k % 2 ? r : r * 1.13; if (back) m.quad(P(r1, k, -w), P(r1, k + 1, -w), P(R, k + 1, -w), P(R, k, -w), { ...o, id }); else m.quad(P(r1, k + 1, w), P(r1, k, w), P(R, k, w), P(R, k + 1, w), { ...o, id }); if (k % 2 === 0) m.quad(P(R, k + 1, -w), P(R, k + 1, w), P(R, k, w), P(R, k, -w), { ...o, id }); }
  for (let k = 0; k < t; k++) { m.push().rotZ(k / t * TAU); m.box(-0.2, r * 0.15, -w * 0.6, 0.2, r * 0.76, w * 0.6, { ...o, id: hub, skip: back ? 'udf' : 'udb' }); m.pop(); } m.push().rotX(back ? -Math.PI / 2 : Math.PI / 2).lathe([[r * 0.22, 0], [r * 0.22, w * 1.3]], 7, { ...o, id: hub, cap: 'u' }).pop(); m.pop(); }
function works(m, a, o, back = false) { for (const [x, y, r, n, k] of WHEELS) { m.push().move(x, y, 4.1); gear(m, r, n, r > 1.5 ? 5 : 3, a * k + r, o, back); m.pop(); }
  // барабан со штифтами — вверху, между перекладинами рамы: ниже он закрывал доску со штырьками тому, кто смотрит в лаз
  m.push().move(-7.6, 11.25, 2.2).rotZ(Math.PI / 2).rotY(a * 0.6); m.lathe([[1.25, -2.45], [1.25, 2.45]], 10, { ...o, smooth: true, id: m.id() }); const id = m.id(); for (let k = 0; k < 14; k++) { m.push().rotY(k * 2.4).move(0, -2.05 + (k % 8) * 0.58, 1.3); m.quad([-0.16, -0.16, 0], [0.16, -0.16, 0], [0.16, 0.16, 0], [-0.16, 0.16, 0], { ...NIGHT, id }); m.pop(); } m.pop(); }
const frame = (m, iron) => { for (const z of [2.2, 5.0]) { for (const x of [-10.2, -3.9]) m.box(x - 0.22, 4.9, z - 0.2, x + 0.22, 13.2, z + 0.2, iron); for (const y of [5.1, 9.4, 13.1]) m.box(-10.2, y - 0.2, z - 0.18, -3.9, y + 0.2, z + 0.18, iron); } };        // рама: две стойки, перекладины
const holder = (m, iron) => m.lathe([[1.15, 0], [1.2, 0.3], [0.3, 0.6], [0.28, 1.9], [0.75, 2.2], [0.5, 2.5]], 9, { ...iron, smooth: true });
function branches(m, o, stubs) { m.lathe([[1.2, 0], [1.1, 0.35], [0.28, 0.8], [0.4, 2.2], [0.25, 3.2], [0.3, 6.6]], 8, { ...o, smooth: true }); for (const s of [-1, 1]) m.tube([[0, 4.2, 0], [s * 1.6, 4.0, 0], [s * 2.3, 5.2, 0], [s * 2.3, 6.0, 0]], 0.2, 5, o); for (const [u, h] of [[-2.3, 6], [0, 6.6], [2.3, 6]]) { m.push().move(u, h, 0); m.lathe([[0.25, 0], [0.62, 0.3], [0.62, 0.5]], 7, o); if (stubs) { m.lathe([[0.3, 0.45], [0.34, 0.75 + 0.3 * roll(u, 1)], [0.12, 0.95 + 0.3 * roll(u, 1)]], 6, { ...BONE, smooth: true }); m.box(-0.05, 0.9, -0.05, 0.05, 1.5, 0.05, NIGHT); } m.pop(); } }
const RAILS = [[-5.2, -7.7, 0.05], [-1.4, -6.1, -0.04]], rail = (m, o) => m.box(-10.6, 0, -0.22, 10.6, 0.5, 0.22, o), BRANCH = [-10, -4.9];                         // рельсы: где лежат, куда откатятся, как лягут
export function buildIron(m, g0, o = {}) {
  const G = turned(g0), y0 = baseOf(G), hot = !!o.hot, iron = T(hot ? 0.2 : 0.26), { W, D, LEG, TOP } = TURK; m.push().rotY(TURK.TURN);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (W - 1.5), z = sz * (D - 1.4), y = hot ? Math.min(y0, G(x, z) + 0.2) : y0; m.push().move(x, y, z).rotY(0.5 + sx * sz); m.push().move(0, 0.75, -0.5).rotZ(Math.PI / 2).lathe([[0.75, -0.3], [0.75, 0.3]], 10, { ...iron, cap: 'ud' }).pop(); m.box(-0.5, 0.7, -0.6, -0.36, LEG - 0.1, 0.4, iron); m.box(0.36, 0.7, -0.6, 0.5, LEG - 0.1, 0.4, iron); m.box(-0.7, LEG - 0.2, -0.7, 0.7, LEG, 0.7, iron); m.pop(); }
  if (hot) { m.pop(); return m; }
  m.push().move(0, y0, 0); frame(m, iron); for (const [z] of RAILS) { m.push().move(0, 3.0, z); rail(m, T(0.5)); m.pop(); }
  m.push().move(CANDLE_AT[0], 3.0, CANDLE_AT[2]); holder(m, iron); m.pop(); m.push().move(BRANCH[0], TOP, BRANCH[1]); branches(m, T(0.7), true); m.pop(); m.pop();
  m.pop(); return m;
}
// ── огонь проходит ── ящик и кукла горят срезом сверху, как бумага (main.js); железо и магниты — нет, их ведёт этот ход, от первого дыма до пепла. Счёт — в единицах пути огня за вещью: на
// двадцать второй из огня слышно то слово, дважды; сгорело плечо (ARM) — рычаг падает с подушки на доску, на ту клетку, где мат; сгорела крышка (TOP) — магниты сыплются на дно ящика, канделябр — в
// траву; сгорело дно (LOW) — всё это садится на землю, а рама с шестернями ложится набок. since — секунд с той единицы: падает всё с одной скоростью, как бы быстро ни шёл огонь
const WHEN = { VOICE: 22, ARM: 41.5, TOP: 43, LOW: 56.5 }; let b0 = null; const passed = () => burnNow() - (b0 ??= burnAt(...TURK.AT)), since = u => timeOf(burnNow()) - timeOf(b0 + u), fall = (s, d) => cl(s / d) ** 2;
const SPILL = [2.7, b => b.grit(1, 64, 1500, 5400, 1.8, 2.4).grit(0.4, 30, 500, 1500, 1.4, 2.2, 0.1)], CLANK = [2, b => b.hit(0.5, [[164, 0.7, 0.1], [388, 1, 0.12], [742, 0.7, 0.08]], 1.6).hit(1, [[131, 0.6, 0.2], [322, 1, 0.34], [517, 0.8, 0.4], [871, 0.6, 0.26], [1433, 0.4, 0.14]], 2.4, 0.62).grit(0.35, 14, 900, 3800, 1.4, 0.8, 0.66)];
export function leftOver(m, g0) {
  const G = turned(g0), y0 = baseOf(G), t = clock, F = passed(), u = cl(F / 45), dark = (a, b) => T(mix(a, b, u)), floor = y0 + 3.1, sLow = since(WHEN.LOW), sTop = since(WHEN.TOP), { TOP } = TURK;
  const hear = (at, key, make, lv, rate = 1) => { if (past !== null && past < at && F >= at && F - past < 4 && far < 420) sound({ x: 0, z: far, yaw: 0 }, key, make, 0, 0, { R: 460, lv, rate }); };
  hear(WHEN.VOICE, 'turk-echec', ECHEC, 0.1, 0.84); hear(WHEN.VOICE + 3, 'turk-echec', ECHEC, 0.13, 0.9); hear(WHEN.ARM + 0.8, 'turk-tock', TOCK, 0.14, 0.7); hear(WHEN.TOP + 0.3, 'turk-spill', SPILL, 0.09); hear(WHEN.LOW + 0.2, 'turk-clank', CLANK, 0.15); past = F;
  m.push().rotY(TURK.TURN);
  // рама: проседает и ложится на левый бок; шестерни докручиваются
  { const s = sLow, a = 1.62 * fall(s - 0.3, 0.7) - (s > 1 ? 0.12 * Math.abs(Math.sin((s - 1) * 7)) * Math.exp(-(s - 1) * 2.6) : 0), px = -10.4; m.push().move(px, mix(y0 + 4.9, G(px - 4, 3.6) + 0.2, fall(s, 0.34)), 0).rotZ(Math.max(0, a)).move(-px, -4.9, 0); frame(m, dark(0.26, 0.12)); works(m, S.wind * 1.1 + (s > 0 ? 2.6 * (1 - Math.exp(-s * 0.9)) : 0), F < 0 ? { ...BONE } : dark(0.9, 0.12)); m.pop(); }
  RAILS.forEach(([z, z1, a]) => { const r = smooth(cl((sLow - 0.25) / 0.9)), Z = mix(z, z1, r); m.push().move(0, mix(y0 + 3.0, G(0, Z) + 0.15, fall(sLow, 0.34)), Z).rotY(a * r); rail(m, dark(0.5, 0.2)); m.pop(); });
  // свеча догорает вместе с ящиком; подсвечник так и остаётся стоять
  if (F < WHEN.TOP) { m.push().move(0, y0, 0); flame(m, t * 60, false); m.pop(); } { const [x, , z] = CANDLE_AT; m.push().move(x, mix(y0 + 3.0, G(x, z) + 0.1, fall(sLow, 0.34)), z); holder(m, dark(0.26, 0.14)); m.pop(); }
  { const l = cl(sTop / 0.7), x = mix(BRANCH[0], -17.2, l), z = mix(BRANCH[1], -9, l); m.push().move(x, mix(y0 + TOP, G(-17.2, -9) + 0.7, fall(sTop, 0.7)), z).rotY(0.5 * l).rotZ(1.35 * l ** 1.5); branches(m, dark(0.7, 0.16), F < 30); m.pop(); }
  // магниты: восемь на восемь, как висели; сыплются вразнобой, каждый на своё место
  if (sTop > 0) for (let f = 1; f <= 8; f++) for (let r = 1; r <= 8; r++) { const s = sTop - 2.2 * roll(f * 9 + r, 61); if (s < 0) continue; const [x, z] = cell(f, r), w = x + 0.34 * (roll(f, r) - 0.5), v = z + 0.34 * (roll(r, f + 9) - 0.5), y = s < 0.42 ? mix(y0 + TOP - 1.3, floor, fall(s, 0.42)) : mix(floor, G(w, v) + 0.22, fall(sLow - 0.25 * roll(f, r + 5), 0.3)); m.push().move(w, y, v).rotZ((roll(f, r + 3) - 0.5) * 0.3); m.lathe([[0.36, 0], [0.36, 0.2], [0.02, 0.24]], 6, { ...BONE, id: m.id() }); m.pop(); }
  // стан и рычаг руки: пока цел рукав, их не видно; сгорело плечо — палец падает на d8
  if (F > 10) { const X = FIG.X, Z = FIG.Z, gy = G(X, Z), rod = (P, r, tone = 0.3) => m.tube(P, r, 5, { ...T(tone), cap: true, id: m.id() }); rod([[X, gy - 1, Z], [X, gy + 17.5, Z]], 0.42);
    if (F > 37) { rod([[X - 3.6, gy + 17.2, Z], [X + 4.3, gy + 17.6, Z]], 0.36); const S0 = [X + 4.3, gy + 17.6, Z], [tx, tz] = cell(...TO), q = fall(since(WHEN.ARM), 0.55), hy = mix(mix(y0 + REST[1], floor + 1.3, q), G(tx, tz) + 1.4, fall(sLow, 0.34)), H = [mix(REST[0], tx, q), hy, mix(REST[2], tz, q)], E1 = [mix(S0[0], tx, 0.42) + 2.6, gy + 15.4, mix(S0[2], tz, 0.46)], E = [mix(X + 6.2, E1[0], q), mix(gy + 16, E1[1], q), mix(mix(Z, REST[2], 0.5), E1[2], q)];
      rod([S0, E], 0.36); rod([[S0[0] - 0.9, S0[1] - 0.7, S0[2] + 0.4], [E[0] - 0.9, E[1] - 0.7, E[2] + 0.4]], 0.2); rod([E, H], 0.32); m.push().move(...E).lathe([[0, -0.7], [0.75, 0], [0, 0.7]], 8, T(0.6)).pop(); for (const s of [-1, 0, 1]) rod([[H[0], H[1] + 0.7, H[2]], [H[0] + s * 0.5, H[1] - 0.2, H[2] + 0.35], [H[0] + s * 0.22, H[1] - 1.15, H[2] + 0.05]], 0.16, 0.85); rod([[H[0], H[1] + 0.7, H[2]], [H[0] - 0.4, H[1] - 0.3, H[2] - 0.6], [H[0] - 0.1, H[1] - 1.1, H[2] - 0.15]], 0.16, 0.85); } }      // светлы одни пальцы: они и сейчас над полем
  // дымит, пока цел тюрбан; занялся — гуще
  if (F < 26) smoke(m, FIG.X, y0 + FIG.HEAD + 7.2 - 5 * cl((F - 12) / 14), FIG.Z, 78, (0.5 + 0.24 * Math.sin(t * 1.05) + 1.5 * cl(F / 12)) * cl((26 - F) / 9), t * 60, 0.2, 0.2, 0.55 * cl((far - 50) / 200));
  m.pop(); return m;
}
let clock = 0, far = 1e9, past = null;

// ── живое ──
const CANDLE_AT = [-9.1, 6.6, 1.0];
// S.board: 0 — ладья дома, 1 — мат; act — идёт ход; seat: 0 — сиденье у лаза, 1 — отъехало
// nod — наклон и поворот головы, peep — что видно в лаз: где ладья, где рука; голова и нутро — своими моделями, собираются реже руки
const START = { board: 0, act: null, seat: 0, last: -1e9, wind: 0, back: -1e9, away: 0, idle: 0, drum: -1e9, nod: [0.1, 0], peep: null };
export const S = { ...START }, forget = () => Object.assign(S, START);
// ход по часам: [когда кончается, что]. Рука: с подушки — над фигурой — взяла — несёт — поставила — обратно
const CUT = [0.75, 1.5, 2.5, 3.0, 3.3, 3.8, 5.2, 5.75, 6.05, 6.5, 7.6], jerk = u => { const n = 7, k = Math.floor(u * n), f = u * n - k; return mix(smooth(u), (k + smooth(cl(f * 1.9))) / n, 0.42); };       // машина идёт не гладко: зубцами
export const MOVE = CUT[CUT.length - 1], NODS = 1.5;
export function handAt(t, A, B) {
  const y = TURK.TOP + 0.34, hold = 2.15, hover = y + 6.6, a = [A[0], y + hold + 0.75, A[1]], b = [B[0], y + hold + 0.75, B[1]], up = p => [p[0], hover, p[2]], K = [REST, [REST[0] - 0.3, REST[1] + 3.4, REST[2] - 0.6], up(a), a, a, up(a), up(b), b, b, up(b), REST], G0 = [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0]; let i = 0; while (i < CUT.length - 1 && t > CUT[i]) i++;
  if (i === 0) return { H: REST, grip: 0, has: 0 }; const u = jerk(cl((t - CUT[i - 1]) / (CUT[i] - CUT[i - 1]))), P = K[i - 1], Q = K[i], lift = i === 6 ? 1.1 * Math.sin(Math.PI * u) : 0; return { H: [mix(P[0], Q[0], u), mix(P[1], Q[1], u) + lift, mix(P[2], Q[2], u)], grip: mix(G0[i - 1], G0[i], u), has: t < CUT[3] + 0.2 ? 0 : t < CUT[7] + 0.1 ? 1 : 2 };
}
const TICKS = [0.5, b => { for (let k = 0; k < 6; k++) b.hit(0.6 + 0.4 * (k % 2), [[1860, 0.7, 0.008], [3120, 0.5, 0.006], [760, 0.4, 0.014]], 0.4, 0.01 + k * 0.078); b.hiss(0.06, 600, 3400, 0.45)}], TOCK = [0.16, b => b.hit(1, [[310, 0.8, 0.02], [640, 1, 0.016], [1240, 0.6, 0.009]], 0.9)], TAPS = [0.5, b => { [0, 0.085, 0.165, 0.24].forEach((t, i) => b.hit(0.6 + 0.12 * i, [[260, 1, 0.022], [540, 0.7, 0.014], [1150, 0.35, 0.007]], 1.1, t)); }], GLIDE = [1.6, b => b.hiss(0.8, 60, 420, 1.35, 0, 0.2, 0.8, 26).rub(0.3, [[190, 1, 0.02], [420, 0.6, 0.012]], u => 26 + 18 * Math.sin(Math.PI * u), 1.3).hit(1, [[150, 1, 0.04], [330, 0.7, 0.02], [860, 0.3, 0.008]], 2, 1.36)];
// голос: мехи и трещотка в горле — «é», шип, «chec». Гласные — толчки в две-три форманты
const ECHEC = [0.95, b => b.hiss(0.1, 300, 2600, 0.08).rub(1, [[400, 1, 0.011], [2150, 0.55, 0.006], [2800, 0.3, 0.005]], u => 118 - 10 * u, 0.2, 0.06, u => Math.sin(Math.PI * cl(u * 1.1)) ** 0.4, 0.02).hiss(0.6, 1900, 5600, 0.17, 0.27, 0.3, 0.8, 60).rub(1.1, [[570, 1, 0.011], [1700, 0.6, 0.007], [2500, 0.3, 0.005]], u => 108 - 22 * u, 0.24, 0.43, u => Math.sin(Math.PI * cl(0.1 + u * 0.95)) ** 0.4, 0.02).hit(0.5, [[1500, 1, 0.006], [2600, 0.7, 0.004]], 0.5, 0.7).hiss(0.25, 1200, 4200, 0.06, 0.7, 0.05, 2)];
export function liveTurk(m, tk, E, g0, mem) {
  const G = turned(g0), y0 = baseOf(G), t = tk / 60, [ex, ez] = own(E.x, E.z), d = Math.hypot(ex, ez), dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2); mem.t = t; if (Math.abs(t - S.last) > 6) forget(); S.last = t; clock = t;
  const an = Math.abs(Math.atan2(ex, ez)), front = an < 1.3, behind = an > 1.95, still = E.still || 0, near = d < TURK.NEAR && !E.paper, snd = (k, make, x, z, o) => sound(E, k, make, ...out(x, z), o);
  // сиденье: заглянул сзади — отъехало; ушёл от лаза — вернулось
  const [lx, lz] = [ex - (LAIR.x0 + LAIR.x1) / 2, ez + TURK.D], peep = behind && d < 50 && (-(lx) * (E.fx * CA - E.fz * SA) - lz * (E.fx * SA + E.fz * CA)) / (Math.hypot(lx, lz) * (Math.hypot(E.fx || 0, E.fz || 0) || 1)) > 0.4; if (peep) S.back = t; const want = t - S.back < 2.6 ? 1 : 0, was = S.seat; if (S.seat !== want) { if ((was === 0 || was === 1) && d < 130) snd('turk-glide', GLIDE, -4, -3, { R: 120, lv: 0.075, rate: want ? 1 : 0.92 }); S.seat = want ? Math.min(1, S.seat + dt / 1.35) : Math.max(0, S.seat - dt / 1.35); }
  // ход: перед ней — ставит мат и ждёт; сзади — ходит сама, туда и обратно; ушли — ставит ладью на место
  S.away = d > 90 ? S.away + dt : 0; S.idle = S.act ? 0 : S.idle + dt;
  if (!S.act && !E.seam) { const go = near && front && !S.board && (still > 0.8 || d < 30) ? 1 : near && behind && d < 50 && still > 1.4 && S.seat === 1 && S.idle > 2.2 ? 1 - S.board : S.board && S.away > 2.5 ? 0 : null; if (go !== null && go !== S.board) { S.act = { t0: t, to: go }; if (d < 200) snd('turk-glide', GLIDE, 0, -2, { R: 90, lv: 0.04, rate: 1.3 }); } }
  let H = REST, grip = 0, rook = S.board ? TO : FROM, at = null, p = 0.1, w = 0, puff = 0; const A = cell(...FROM), B = cell(...TO);
  if (S.act) { const u = t - S.act.t0, [P, Q] = S.act.to ? [A, B] : [B, A], h = handAt(u, P, Q); H = h.H; grip = h.grip; if (h.has === 1) at = [H[0], H[1] - 2.9, H[2]]; else rook = (h.has === 2) === !!S.act.to ? TO : FROM; if (h.has === 2 && mem.has === 1 && d < 260) snd('turk-tock', TOCK, ...Q, { R: 200, lv: 0.09 }); mem.has = h.has; p = 0.1 + 0.26 * smooth(u / 0.8) * (1 - smooth((u - 6.4) / 0.8)); w = 0.22 * smooth(u / 0.8) * (1 - smooth((u - 6.4) / 0.8)) * cl((H[0] - FIG.X) / 8, -1, 1); puff = 1;
    if (u < MOVE) { S.wind += dt; if (d < 170 && !(t < mem.tick)) { mem.tick = t + 0.47; snd('turk-ticks', TICKS, -7, 5, { R: 150, lv: 0.05, rate: 0.95 + 0.1 * roll(Math.floor(t * 3) % 97) }); } }
    const v = u - 6.55; if (S.act.to && v > 0) { p = 0.1 + 0.36 * Math.abs(Math.sin(Math.PI * cl(v / NODS) * 3)); if (!mem.said) { mem.said = true; if (d < 240) snd('turk-echec', ECHEC, FIG.X, FIG.Z, { R: 200, lv: 0.1 }); } } if (u >= Math.max(MOVE, S.act.to ? 6.55 + NODS : 0)) { S.board = S.act.to; S.act = null; mem.said = false; mem.has = 0; S.drum = t + 3.5; } }
  // ждёт ответа: постукивает; отходил и вернулся — напомнит о себе сразу
  const face = near && front; if (face && !mem.face && S.board && !S.act) S.drum = t + 0.7; mem.face = face;
  let taps = [0, 0, 0, 0]; if (!S.act && S.board && near && front) { if (t > S.drum + 0.9) { S.drum = t + 6 + 3 * roll(Math.floor(t) % 97, 5); } const u = t - S.drum; if (u > 0) taps = taps.map((_, k) => { const v = u - k * 0.083; return v > 0 && v < 0.2 ? Math.sin(Math.PI * v / 0.2) : 0; }); if (u > 0.09 && mem.tapAt !== S.drum) { mem.tapAt = S.drum; snd('turk-taps', TAPS, ...[RIGHT[0], RIGHT[2]], { R: 130, lv: 0.075 }); } }
  m.push().rotY(TURK.TURN); if (E.sky && E.sky.night && d < 300) spill(m, G, tk, E.calm);
  S.nod = [p, w]; S.peep = an > 1.5 && d < 130 ? { rook: at ? null : rook, H } : null; m.push().move(0, y0, 0); figure(m, null, 0, H, grip, taps);
  { const [x, z] = cell(...rook), q = at || [x, TURK.TOP + 0.34, z]; m.push().move(...q).stamp(part('rtrue', k => man(k, 'r', true))).pop(); }
  if (d < 260) { works(m, S.wind * 1.1, { ...BONE }, an > 1.62); if (an < 2.4) key(m, S.wind); } flame(m, tk, E.calm); m.pop();
  // машина дышит: дымок из макушки, вдохами; работает — гуще
  const [wx] = own(E.wx || 0.2, 0), br = 0.5 + 0.5 * Math.sin(tk * 0.0175); smoke(m, FIG.X, y0 + FIG.HEAD + 7.2, FIG.Z, 78, 0.3 + 0.34 * br + 0.35 * puff, tk, wx, E.wind || 0.2, 0.55 * cl((d - 50) / 200)); m.pop();
}
export function liveHead(m, tk, E, g0, mem) { const t = tk / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2); mem.t = t; m.push().rotY(TURK.TURN).move(0, baseOf(turned(g0)), 0); head(m, ...S.nod); if (S.peep) inside(m, t, S.peep.rook, S.peep.H, mem, dt); m.pop(); }
// свеча из лаза ложится на ковёр и на траву: без контура, край тает
function spill(m, G, tk, calm) { const id = m.id(), f = calm ? 1 : 0.92 + 0.08 * Math.sin(tk * 0.21) * Math.sin(tk * 0.083), Z = [[0, 0.62], [0.25, 0.46], [0.55, 0.22], [1, 0]], P = (u, s) => { const z = -TURK.D - 1 - 20 * u, x = mix(LAIR.x0, LAIR.x1, 0.5) + s * mix(4.2, 10.5, u) + 1.5 * u; return [x, G(x, z) + 0.55, z]; }; for (let j = 0; j < Z.length - 1; j++) { const [u0, e0] = Z[j], [u1, e1] = Z[j + 1]; m.quad(P(u0, -1), P(u0, 1), P(u1, 1), P(u1, -1), { tone: 0.12, code: C.GROUND, emis: 0.02 + f * (e0 + e1) / 2, id }); } }
// ключ в левом боку ходит, пока она работает
function key(m, a) { m.push().move(-TURK.W, 9.5, 4.6).rotX(a * 1.6).rotZ(Math.PI / 2); m.lathe([[0.22, 0], [0.22, 1.9]], 6, T(0.6)); m.push().move(0, 2.6, 0); for (const s of [-1, 1]) { m.push().move(0, 0, s * 0.85).rotZ(Math.PI / 2); m.lathe([[0.9, -0.14], [0.9, 0.14]], 10, { ...BONE, cap: 'ud' }); m.pop(); } m.pop(); m.pop(); }
function flame(m, tk, calm) { const [x, y, z] = CANDLE_AT, f = calm ? 0 : Math.sin(tk * 0.31) * Math.sin(tk * 0.117), o = { ...FIRE, id: m.id() }; m.push().move(x, 0, z).lathe([[0.44, 5.3], [0.4, y + 2.2], [0.1, y + 2.4]], 7, { ...BONE, smooth: true, id: m.id() }).pop(); m.push().move(x, y + 2.3, z).lathe([[0.12, 0], [0.5, 0.65 + 0.1 * f], [0.32, 1.4], [0.02, 2.5 + 0.35 * f]], 7, { ...o, smooth: true }).pop(); }
// внутри: сиденье на рельсах, доска со штырьками, рычаг, под крышкой на нитках магниты
const PEG = { x: -5.9, y: 6.2, z: 1.6, s: 0.62, tilt: 0.75 };
function inside(m, t, rook, H, mem, dt) {
  // сиденье: тележка, кожаная подушка, посередине примята
  const x = mix(-6.4, 5.4, smooth(S.seat)); m.push().move(x, 3.5, -3.3); m.box(-3, 0.35, -2.2, 3, 0.95, 2.2, T(0.34)); for (const sx of [-1, 1]) for (const sz of [-1.9, 1.9]) m.push().move(sx * 2.2, 0.2, sz).rotX(Math.PI / 2).lathe([[0.34, -0.2], [0.34, 0.2]], 8, { ...T(0.6), cap: 'ud' }).pop();
  { const n = 6, id = m.id(), Y = (u, v) => { const e = Math.min(1 - Math.abs(u), 1 - Math.abs(v)); return 0.95 + 1.45 * smooth(e * 5) - 0.85 * Math.exp(-(u * u * 4 + v * v * 5)); }, P = (i, j) => { const u = -1 + 2 * i / n, v = -1 + 2 * j / n; return [u * 2.85, Y(u, v), v * 2.05]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), T(0.62, { id })); } m.pop();
  // доска со штырьками: та же позиция; остриё рычага идёт вслед за рукой наверху
  const { x: px, y: py, z: pz, s, tilt } = PEG, C2 = (f, r) => [(4.5 - f) * s, (r - 4.5) * s]; m.push().move(px, py, pz).rotX(-tilt); m.box(-2.85, -0.4, -2.85, 2.85, 0, 2.85, T(0.3)); { const a = { ...BONE, id: m.id() }, b = { ...NIGHT, id: m.id() }; for (let f = 1; f <= 8; f++) for (let r = 1; r <= 8; r++) { const [u, v] = C2(f, r), h = s / 2; m.quad([u - h, 0.03, v + h], [u + h, 0.03, v + h], [u + h, 0.03, v - h], [u - h, 0.03, v - h], (f + r) % 2 ? a : b); } } for (const [f, r, , wh] of [...MEN, ...(rook ? [[...rook, 'r', true]] : [])]) { const [u, v] = C2(f, r); m.push().move(u, 0, v).lathe([[0.17, 0], [0.17, 0.75], [0.24, 0.8], [0.02, 1.05]], 6, { ...(wh ? BONE : NIGHT), id: m.id() }).pop(); }
  // рычаг: где рука, там и он
  const u = cl((H[0] - BOARD.X) / BOARD.S * s, -3.4, 3.6), v = cl((H[2] - BOARD.Z) / BOARD.S * s, -3.2, 3.2), up = cl((H[1] - TURK.TOP - 3.2) / 4) * 1.5; m.tube([[u, 0.95 + up, v], [u * 0.5 + 1.8, 3.8 + up * 0.5, v * 0.4 - 0.6], [3.6, 7.2, 0.4]], 0.17, 5, { ...T(0.8), cap: true, id: m.id() }); m.push().move(u, 0.75 + up, v).lathe([[0.02, -0.45], [0.26, 0], [0.3, 0.5], [0.12, 0.7]], 7, { ...BONE, id: m.id() }).pop(); m.pop();
  // магниты: под фигурой — вверху, прочие висят; только что оставленный качается. Из лаза видны четыре дальних от руки ряда
  const on = new Set([...MEN.map(q => q[0] * 9 + q[1]), rook ? rook[0] * 9 + rook[1] : -1]); mem.mag ||= {}; const thr = { ...T(0.6), id: m.id() }, dk = { ...BONE, id: m.id() }, two = (a, b, c, d, o) => { m.quad(a, b, c, d, o); m.quad(b, a, d, c, o); };
  for (let f = 3; f <= 8; f++) for (let r = 1; r <= 8; r++) { const k = f * 9 + r, up = on.has(k), q = mem.mag[k] ||= { y: up ? 1 : 0, t: -9 }; if (up ? q.y < 1 : q.y > 0) { if (!up && q.y === 1) q.t = t; q.y = up ? Math.min(1, q.y + dt * 12) : Math.max(0, q.y - dt * 9); } const [x0, z0] = cell(f, r), sw = t - q.t < 6 ? 0.5 * Math.sin((t - q.t) * 9) * Math.exp(-(t - q.t) * 0.9) : 0, yt = TURK.TOP - 1.1, y = yt - 0.25 - 2.5 * (1 - q.y), X = x0 + sw; two([X - 0.05, y, z0], [X + 0.05, y, z0], [x0 + 0.05, yt, z0], [x0 - 0.05, yt, z0], thr); two([X - 0.32, y - 0.13, z0], [X + 0.32, y - 0.13, z0], [X + 0.32, y + 0.1, z0], [X - 0.32, y + 0.1, z0], dk); }
}
function smoke(m, x, y, z, H, k, tk, wx, wind, far = 0) {
  const id = m.id(), J = 11, at = u => { const h = u * H; return [x + wx * (5 + 55 * wind) * u ** 1.5 + (Math.sin(h * 0.09 - tk * 0.022) * 3.2 + Math.sin(h * 0.035 - tk * 0.01 + 2) * 4.4) * u ** 0.9, y + h, z + (Math.sin(h * 0.07 - tk * 0.018 + 2) * 2.6 + Math.sin(h * 0.03 - tk * 0.008) * 3.6) * u]; };
  const strip = (a, b, n, ends) => m.tube(Array.from({ length: n + 1 }, (_, i) => at(mix(a, b, i / n))), v => Math.max(0.05, (far + k * (0.8 + 2.8 * mix(a, b, v))) * (0.8 + 0.28 * Math.sin(mix(a, b, v) * 23 - tk * 0.05)) * (ends ? 0.9 * Math.sin(Math.PI * v) ** 0.8 : Math.min(1, (1 - v) * 6))), 4, { tone: 0.5, code: C.GROUND, emis: 0.62 - 0.36 * a, id });
  const top = 0.58 + 0.06 * Math.sin(tk * 0.011); strip(0, top, J, false); for (let u = top + 0.02, n = 0; u < 0.96; n++) { const l = 0.06 + 0.07 * roll(n, 2); strip(u, u + l, 4, true); u += l + 0.012 + 0.05 * roll(n, 3); }
}

const at2 = (x, z, r) => { const [X, Z] = out(x, z); return [+X.toFixed(1), +Z.toFixed(1), r]; }, CL = out(-6, -TURK.D - 3), CF = out(-7.5, TURK.D + 4);
const WOOD_FEET = [at2(-6.5, 1, 8.6), at2(0, 1.5, 8.6), at2(6.5, 1, 8.6), at2(FIG.X, FIG.Z - 1, 8.4), at2(-12.4, 11.4, 4), at2(-13.6, -3, 4), at2(13.6, 11, 2.4)], IRON_FEET = [at2(-14, 3.5, 5.4), at2(FIG.X, FIG.Z, 3), at2(2, -2, 4)];
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_turk', TURK.AT, {}, buildTurk, 1, [0, 0], WOOD_FEET, [-38, 38, -38, 38], { live: liveTurk, lives: [], view: [120, 6], lamps: [{ x: CL[0], y: 9, z: CL[1], r: 58, k: 0.72, breath: 0.08, flicker: 0.3, ph: 0.2, dot: false }, { x: CF[0], y: 9, z: CF[1], r: 27, k: 0.5, breath: 0.08, flicker: 0.3, ph: 0.2, dot: false }] }],                 // свеча внутри, а светит наружу: из лаза и сквозь шестерни
  ['path_turk_head', TURK.AT, { of: 'path_turk' }, m => m, 1, [0, 0], [], null, { live: liveHead, lives: [], own: d => (S.peep ? 1 : S.act ? 0 : d < 700 ? 8 : 40) }],
  ['path_turk_iron', TURK.AT, { stone: true, of: 'path_turk' }, buildIron, 1, [0, 0], IRON_FEET, null, { flow: leftOver, own: d => { far = d; return passed() > 68 ? 1e9 : d < 360 ? 0 : 6; }, lamps: [{ x: 0, y: 0, z: 0, r: 1, k: 0, dot: false, at: () => ({ x: 0, y: 0, z: 0, k: 0 }), stop: (p, hot) => { if (hot) clock = p * 720; return p; } }] }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
