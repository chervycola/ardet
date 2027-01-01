// ═══════════════════════════════════════
// ВНУТРИ НИКОГО — путь «Слон и шут», станция «Внутри никого» (кольцо 9, запад). Слово автора 31.12: «ну и жги дальше по списку».
//   Декабрь 2017 года. Программе дали одни правила; играя сама с собой, она за четыре часа обошла сильнейшую из прежних, за девять сыграла сорок четыре миллиона партий: на ход — сорок тысячных секунды
//   (Silver и др., arXiv:1712.01815, таблица S3; deepmind.google, AlphaZero, 6.12.2018). Человеческих партий ей не показывали.
//   Тот же ящик, что у «Турка» (way3_turk.js), те же мера и доска, только литой и чёрный. Все дверцы настежь, ящик выдвинут, и видно насквозь: ни шестерён, ни свечи, ни сиденья. А фигуры ходят сами, быстрее,
//   чем успеваешь смотреть. Подошёл — партия уже кончена, и лежит король с твоей стороны. Обошёл — лежит другой: с какой стороны ни встань, проиграл ты. Все разом едут домой, минуту всё стоит, как перед
//   первым ходом, — и ходят сами, и твои тоже: сперва не торопясь, потом снова не уследить. Куклы нет, и стула напротив нет: игроку здесь тоже делать нечего.
//   Издали внутри горит — как свеча у «Турка». Подошёл — пусто: это край мира горит за ним, и видно его насквозь.
//   Прошёл огонь — литое осело: крышка провисла до самого дна, ящик закрылся сам. Фигуры стоят наплывами там, где их застало.
// Наше: белая плита под ящиком (у «Турка» — ковёр), шесть дверец; чужая сторона проигрывает всегда та, где стоят; партии — свои, сыгранные простой программой самой с собой до мата, ходы в них настоящие.
// Свои оси — как у «Турка»: +z — к тому, кто подходит с дороги, +x — вправо от него; начало — середина ящика.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, sound, PRESS } from './roadkit.js';
import { burnNow, burnAt } from './burn.js';
import { TURK, BOARD, cell } from './way3_turk.js';
import { soot } from './way3_button.js';                                                    // белое, что легло плашмя, чернеет одной мерой: плита здесь, зебра там
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
// AT — у самого края: отсюда на дороге, от табло и ближе, в проёме стоит огонь; место искали счётом. W, D, LEG, TOP — ящик «Турка»; SLAB — плита: полуширина, полуглубина, скругление; NEAR — ближе он кончает партию;
// RATE — ходов в секунду, пока никто не подошёл
export const NOBODY = { AT: [1364, 11854], TURN: 0.93, W: TURK.W, D: TURK.D, LEG: TURK.LEG, TOP: TURK.TOP, SLAB: [25, 20, 7], NEAR: 66, RATE: 11 };
const CA = Math.cos(NOBODY.TURN), SA = Math.sin(NOBODY.TURN), out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };
const [SW, SD, SR] = NOBODY.SLAB, topOf = G => { let y = -1e9; for (let x = -SW; x <= SW; x += 5) for (let z = -SD; z <= SD; z += 5) if (Math.hypot(Math.max(0, Math.abs(x) - SW + SR), Math.max(0, Math.abs(z) - SD + SR)) <= SR) y = Math.max(y, G(x, z)); return y + 0.6; };                    // верх плиты: она вровень, земля под ней — нет

// ── партии ── по два знака на ход: откуда и куда. LOST[0] — мат чёрным (они ближе к дороге), LOST[1] — мат белым
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';
export const LOST = [
  ['Mc+tFT5qGM0kBS90EG8+SjtjcjqbKSbMDMzrNdkdFd2mdc6lc0lTMU1tJZ3nIYwgZhmePXxpXeneCQTaUs+-AEaR0z76se91en-+n1+-13', 'Kazjaj7jBSjbGVbzVkzbkT5zMUbfFM+tEG0kOWfmNdkdUd9iGHmlJZibIY8+CQtjWelsdlsrZhziScr0TibADAxpis1sQ0j0Ak0lelslkj6sjs+-Fl48l989Lb2usk-+Ma91kywgho3ny1+-1+'],
  ['BS+tLT5qGV0kCm9ZMczjIQjcmt2tTcZSJS8+Fa6sajsjcjq0SaxhahkcVb0jDe+-ec98bs8sNVtlcMsMEM78MF8hFGhiGFiaFGabGFbAFNAHKajdOeHPNFPMFGMO', 'GV+tBSzjVb0kbV5qLbkcVf6sCd9rdryrNV2mVcmfcjtjMcjUDT7mENUaJRqZTVseFaeVOVmLSMLKHCZTaTKTCDThMShZSjZQjy80y40zNGxhbjfXckrkVdkdDbQiAD-4RZ4+GHirDT+mTXmjbcjDHOrqOVDEVdqcdmcOXWOLmtLNtm1tmeEcenNPWXPX'],
];
// куда валится король: у каждой партии свой угол — на свободные поля, мимо соседей и съеденных, и не за край крышки
const LIE = [[0, 3.67], [2.6, 0.79]];
// фигуры: 0…7 — белые a1…h1, 8…15 — их пешки, 16…23 — чёрные a8…h8, 24…31 — пешки. Дом — поле 0…63 (вертикаль + ряд × 8); съеденная стоит на крышке сбоку: −1 − какая по счёту
const BACK = 'rnbqkbnr', kindOf = i => (i % 16 < 8 ? BACK[i % 8] : 'p'), white = i => i < 16, homeOf = i => (white(i) ? i : i < 24 ? i + 40 : i + 24), KING = [20, 4];             // чей король ближе к дороге и чей — с тыла
const spotOf = (i, q) => { if (q >= 0) return cell((q & 7) + 1, (q >> 3) + 1); const n = -1 - q, s = white(i) ? -1 : 1; return [BOARD.X + s * (6.9 + (n >> 3) * 1.5), BOARD.Z + s * ((n & 7) - 3.5) * 1.24]; };
// разыграть запись: на каждый ход — что сдвинулось [фигура, поле, стала ли ферзём]
const read = new Map(); export function movesOf(text) {
  let G = read.get(text); if (G) return G; const at = new Array(64).fill(-1), kind = Array.from({ length: 32 }, (_, i) => kindOf(i)), dead = [0, 0], L = []; for (let i = 0; i < 32; i++) at[homeOf(i)] = i;
  for (let k = 0; k < text.length; k += 2) { const a = AB.indexOf(text[k]), b = AB.indexOf(text[k + 1]), i = at[a], ev = [], eat = q => { const j = at[q]; if (j < 0) return; at[q] = -1; ev.push([j, -1 - dead[white(j) ? 0 : 1]++]); };
    eat(b); if (kind[i] === 'p' && (a & 7) !== (b & 7) && !ev.length) eat((a & 56) + (b & 7));                                                                                                              // на проходе
    at[a] = -1; at[b] = i; if (kind[i] === 'k' && Math.abs((a & 7) - (b & 7)) === 2) { const far = (b & 7) > 4, r = (a & 56) + (far ? 7 : 0), t = (a & 56) + (far ? 5 : 3); at[t] = at[r]; at[r] = -1; ev.push([at[t], t]); }             // рокировка
    const up = kind[i] === 'p' && ((b >> 3) === 0 || (b >> 3) === 7); if (up) kind[i] = 'q'; ev.push([i, b, up]); L.push(ev); }
  const end = Array.from({ length: 32 }, () => null); for (const ev of L) for (const [i, q] of ev) end[i] = q; read.set(text, G = { L, at, kind, end: end.map((q, i) => q ?? homeOf(i)) }); return G;
}

// ── плита и доска ──
const plate = (w, d, r, y, n = 5) => { const P = []; for (let q = 0; q < 4; q++) { const sx = q < 2 ? 1 : -1, sz = q === 0 || q === 3 ? 1 : -1; for (let i = 0; i <= n; i++) { const a = (q + i / n) * TAU / 4; P.push([sx * (w - r) + Math.sin(a) * r, y, sz * (d - r) + Math.cos(a) * r]); } } return P; };
export const buildSlab = (m, g0, o = {}) => (o.hot ? m : slab(m, g0, 0));
function slab(m, g0, e) { // e — оплыла: край осел волной
  const G = turned(g0), y = topOf(G), k = m => plate(SW - m, SD - m, SR, 0), low = plate(SW, SD, SR, 0).map(([x, , z]) => [x, Math.min(G(x, z), y - 1.2) - 1.2, z]), at = (d, h) => k(d).map(([x, , z]) => { const u = Math.atan2(x, z), w = e * (1.3 + 0.55 * Math.sin(3 * u + 1) + 0.35 * Math.sin(5 * u)); return [x * (1 + 0.03 * w), y + h - w * (d < 2 ? 1 : 0), z * (1 + 0.03 * w)]; }); m.push().rotY(NOBODY.TURN); m.loft([low, at(0, -0.8), at(0.25, -0.25), at(0.9, 0), at(5, 0)], { ...T(soot(e)), id: m.id(), cap: 'b' }); m.tri([0, y - 40, 0], [0, y - 40, 0], [0, y - 40, 0], T(0.9)); m.pop(); return m;                // точка без площади глубоко внизу: иначе печать темнит плиту, как всякую подошву (matter_plastic_room.js lumpOf)
}
export const slabFloor = (X, Z, g0) => { const [x, z] = own(X, Z); return Math.hypot(Math.max(0, Math.abs(x) - SW + SR), Math.max(0, Math.abs(z) - SD + SR)) <= SR ? topOf(turned(g0)) : undefined; };
// как осело: точка ящика (x, y — над плитой, z) → куда. Крышка провисает посередине до самого дна, дверцы обвисают, низ расползается
const sag = (e, [x, y, z]) => { if (!(e > 0)) return [x, y, z]; const h = cl(y / (NOBODY.TOP - 0.9)), mid = Math.exp(-((x / 9) ** 2) - (z / 6.2) ** 2), far = Math.max(0, Math.abs(z) - NOBODY.D); return [x * (1 + 0.16 * e * (1 - h) ** 2), Math.max(0.12, y - e * (0.42 * y + 5.6 * h * h * mid + 0.55 * far * h)), z * (1 + 0.2 * e * (1 - h) ** 2) + e * h * Math.sign(z) * 0.12 * far]; };
export function buildBoard(m, g0, o = {}) { if (o.hot && !o.sag) return m; const e = o.sag || 0, y0 = topOf(turned(g0)); m.push().rotY(NOBODY.TURN).move(0, y0, 0); const b = { ...NIGHT, id: m.id() }, w = { ...BONE, id: m.id() }, P = (x, z, u) => sag(e, [x, NOBODY.TOP + u, z]), Q = (x0, x1, z0, z1, u, q) => m.quad(P(x0, z1, u), P(x1, z1, u), P(x1, z0, u), P(x0, z0, u), q);
  for (let f = 1; f <= 8; f++) for (let r = 1; r <= 8; r++) { const [x, z] = cell(f, r), h = BOARD.S / 2; Q(x - h, x + h, z - h, z + h, 0.34, (f + r) % 2 ? w : b); }
  const H = BOARD.S * 4, k = 0.42, X = BOARD.X, Z = BOARD.Z; for (const [a, b2, c, d] of [[X - H - k, X + H + k, Z + H, Z + H + k], [X - H - k, X + H + k, Z - H - k, Z - H], [X - H - k, X - H, Z - H, Z + H], [X + H, X + H + k, Z - H, Z + H]]) for (let i = 0; i < 4; i++) (b2 - a > d - c ? Q(mix(a, b2, i / 4), mix(a, b2, (i + 1) / 4), c, d, 0.34, w) : Q(a, b2, mix(c, d, i / 4), mix(c, d, (i + 1) / 4), 0.34, w)); m.pop(); return m; }

// ── ящик ── чёрное литьё вокруг пустоты: крышка, дно, торцы, по стойке спереди и сзади; дверцы — настежь; нижний ящик выдвинут и пуст
const BOXED = new Map(); function shell() {
  if (BOXED.has(0)) return BOXED.get(0); const m = new Mesh(); BOXED.set(0, m); const { W, D, LEG, TOP } = NOBODY, black = (t, more) => T(PRESS.cast ? t : 0.12 * t, more), o = () => black(0.8, { id: m.id() }), Y0 = 5.2, Y1 = TOP - 0.9;                       // без литья (?look=0) чёрное красит себя само
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.push().move(sx * (W - 1.4), 0, sz * (D - 1.3)).lathe([[0.95, 0], [0.8, 0.5], [0.8, LEG]], 10, { ...o(), smooth: true }).pop();
  // крышка — плашками, мелкими: ей провисать, а доска на ней не должна проступить снизу
  { const id = m.id(), q = black(0.86, { id }), nx = 16, nz = 10, X = i => mix(-W - 0.8, W + 0.8, i / nx), Z = j => mix(-D - 0.8, D + 0.8, j / nz); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { m.quad([X(i), TOP, Z(j + 1)], [X(i + 1), TOP, Z(j + 1)], [X(i + 1), TOP, Z(j)], [X(i), TOP, Z(j)], q); m.quad([X(i), Y1, Z(j)], [X(i + 1), Y1, Z(j)], [X(i + 1), Y1, Z(j + 1)], [X(i), Y1, Z(j + 1)], q); } for (let i = 0; i < nx; i++) for (const s of [1, -1]) { const z = s * (D + 0.8), A = [[X(i), Y1, z], [X(i + 1), Y1, z], [X(i + 1), TOP, z], [X(i), TOP, z]]; m.quad(...(s > 0 ? A : [A[1], A[0], A[3], A[2]]), q); } for (let j = 0; j < nz; j++) for (const s of [1, -1]) { const x = s * (W + 0.8), A = [[x, Y1, Z(j + 1)], [x, Y1, Z(j)], [x, TOP, Z(j)], [x, TOP, Z(j + 1)]]; m.quad(...(s > 0 ? A : [A[1], A[0], A[3], A[2]]), q); } }
  for (const s of [-1, 1]) m.box(s > 0 ? W - 0.7 : -W, LEG, -D, s > 0 ? W : -W + 0.7, Y1, D, o());                                                                              // торцы
  m.box(-W, Y0 - 0.4, -D, W, Y0, D, o()); m.box(-W, LEG, -D, W, LEG + 0.6, D, o()); m.box(-W, LEG + 0.6, -D, W, Y0 - 0.4, -D + 0.5, o()); for (const s of [-1, 1]) m.box(-3.6, Y0, s * D - (s > 0 ? 0.7 : 0), -3.05, Y1, s * D + (s > 0 ? 0 : 0.7), o());
  // нижний ящик: лоток без ничего
  { const z0 = D - 2.4, z1 = D + 6.2, y = LEG + 0.75; m.box(-W + 1, y, z0, W - 1, y + 0.3, z1, o()); for (const s of [-1, 1]) m.box(s > 0 ? W - 1.35 : -W + 1, y + 0.3, z0, s > 0 ? W - 1 : -W + 1.35, y + 1.9, z1, o()); m.box(-W + 0.7, y - 0.15, z1, W - 0.7, y + 2.15, z1 + 0.6, o()); for (const s of [-1, 1]) knob(m, s * 6.4, y + 1, z1 + 0.6, 1); }
  // дверцы: у «Турка» открыта одна; здесь все, с обеих сторон. [петля, куда, ширина, на сколько]
  for (const s of [1, -1]) for (const [hx, dir, w, a] of [[-W + 0.4, 1, 6.9, 2.08], [-3.3, 1, 7.0, 1.62], [W - 0.4, -1, 7.0, 2.08]]) { m.push().move(hx, 0, s * (D + 0.25)).rotY(-s * dir * a); const x0 = Math.min(0, dir * w), x1 = Math.max(0, dir * w), id = m.id(); m.box(x0, Y0 + 0.25, -0.27, x1, Y1 - 0.25, 0.27, black(0.8, { id })); for (const k of [-1, 1]) { const zz = k * 0.3, P = [[x0 + 0.9, Y0 + 1.2, zz], [x1 - 0.9, Y0 + 1.2, zz], [x1 - 0.9, Y1 - 1.2, zz], [x0 + 0.9, Y1 - 1.2, zz]]; m.quad(...(k > 0 ? P : [P[1], P[0], P[3], P[2]]), black(0.24, { id })); } for (const k of [-1, 1]) knob(m, dir * (w - 0.75), (Y0 + Y1) / 2, k * 0.27, k); m.pop(); }
  return m;
}
const knob = (m, x, y, z, s) => m.push().move(x, y, z).rotX(s * Math.PI / 2).lathe([[0.2, 0], [0.2, 0.3], [0.42, 0.5], [0.34, 0.8], [0, 0.9]], 8, { ...T(0.9), smooth: true, id: m.id() }).pop();
const reachOut = m => { for (const [x, y, z] of [[-15, 0, -17], [15, 17, 17], [-15, 0, 17], [15, 0, -17]]) m.tri([x, y, z], [x, y, z], [x, y, z], T(0.8)); };                                               // точки без площади: печать не выпускает литое за первую его мерку (matter_plastic.js frameOf)
function box(m, g0, e) { const y0 = topOf(turned(g0)); m.push().rotY(NOBODY.TURN).move(0, y0, 0); let q = shell(); if (e > 0) { const s = q; q = new Mesh(); q.stamp(s, { keep: true }); for (let i = 0; i < q.p.length; i += 3) { const [x, y, z] = sag(e, [q.p[i], q.p[i + 1], q.p[i + 2]]); q.p[i] = x; q.p[i + 1] = y; q.p[i + 2] = z; } } m.stamp(q); reachOut(m); m.pop(); return m; }
export const buildBox = (m, g0, o = {}) => (o.hot ? m : box(m, g0, 0));

// ── фигуры ── профили — те же, что у «Турка» (way3_turk.js man), прочие в их ряд
const LATHE = {
  p: [[0.43, 0], [0.43, 0.18], [0.2, 0.42], [0.15, 0.95], [0.32, 1.1], [0.3, 1.4], [0.02, 1.62]], r: [[0.5, 0], [0.5, 0.24], [0.3, 0.5], [0.25, 1.5], [0.46, 1.72], [0.46, 2.3], [0.3, 2.3], [0.3, 2.05]], b: [[0.48, 0], [0.48, 0.22], [0.25, 0.52], [0.17, 1.6], [0.36, 1.76], [0.33, 2.1], [0.1, 2.6], [0.02, 2.66]],
  q: [[0.52, 0], [0.52, 0.24], [0.28, 0.56], [0.19, 1.8], [0.4, 2.0], [0.5, 2.62], [0.26, 2.7], [0.02, 3.02]], k: [[0.52, 0], [0.52, 0.24], [0.28, 0.56], [0.2, 1.8], [0.46, 1.98], [0.44, 2.5], [0.3, 2.72], [0.02, 2.86]], n: [[0.5, 0], [0.5, 0.24], [0.34, 0.44]],
};
const HEAD = [[[-0.3, 0.42], [0.32, 0.42], [0.36, 1.05], [0.1, 1.5], [-0.34, 1.7], [-0.42, 1.1]], [[-0.34, 1.7], [0.1, 1.5], [0.62, 1.32], [0.74, 1.58], [0.2, 2.12], [-0.12, 2.2]]];            // шея и морда коня
const kit = new Map(), manOf = (kind, n, side) => { let q = kit.get(kind + n + side); if (q) return q; kit.set(kind + n + side, q = new Mesh()); const id = q.id(), o = PRESS.cast ? T(0.85, { id }) : { ...(side ? NIGHT : BONE), id }; q.lathe(LATHE[kind], n, { ...o, smooth: true });
  if (kind === 'k') { q.box(-0.1, 2.8, -0.1, 0.1, 3.5, 0.1, o); q.box(-0.29, 3.04, -0.1, 0.29, 3.26, 0.1, o); } if (kind === 'n') for (const P of HEAD) { const t = 0.2; q.poly(P.map(([z, y]) => [t, y, z]).reverse(), o); q.poly(P.map(([z, y]) => [-t, y, z]), o); for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; q.quad([-t, a[1], a[0]], [t, a[1], a[0]], [t, b[1], b[0]], [-t, b[1], b[0]], o); } } return q; };
// все фигуры одного цвета: where(i) — [x, z, над доской, упала ли]
function men(m, g0, side, far, e = 0) {
  const y0 = topOf(turned(g0)), n = far > 150 ? 4 : far > 60 ? 6 : 8; m.push().rotY(NOBODY.TURN).move(0, y0, 0); for (let j = 0; j < 16; j++) { const i = side * 16 + j, [x, z, up, down] = whereIs(i), [X, Y, Z] = sag(e, [x, NOBODY.TOP + 0.34, z]); m.push().move(X, Y + up * (1 - e), Z); if (down) m.move(0, 0.42 * down, 0).rotY(S.lie).rotZ(-1.46 * down); if (kindNow[i] === 'n') m.rotY(side ? Math.PI : 0); if (e > 0) m.scale(1 + 0.5 * e, 1 - 0.7 * e, 1 + 0.5 * e); m.stamp(manOf(kindNow[i], n, side)); m.pop(); } reachOut(m); m.pop(); return m;
}

// ── игра ── S.now: play — ходят, mate — король лежит, home — едут по местам, wait — стоят, как перед первым ходом
const kindNow = Array.from({ length: 32 }, (_, i) => kindOf(i)), M = Array.from({ length: 32 }, (_, i) => { const [x, z] = spotOf(i, homeOf(i)); return { a: [x, z], b: [x, z], t: -9, d: 1, up: 0 }; });
const START = { now: 'play', t0: 0, game: 0, side: 0, ply: 0, next: 0, slow: false, fell: -1, rose: -1, lie: 0, up: -9, by: false, last: -1e9, t: 0, say: 0, n: 0 }; export const S = { ...START };
export const forget = () => { Object.assign(S, START); for (let i = 0; i < 32; i++) { const [x, z] = spotOf(i, homeOf(i)); M[i] = { a: [x, z], b: [x, z], t: -9, d: 1, up: 0 }; kindNow[i] = kindOf(i); } };
const placeOf = (q, t) => { const u = cl((t - q.t) / q.d), e = smooth(u); return [mix(q.a[0], q.b[0], e), mix(q.a[1], q.b[1], e), q.up * 4 * u * (1 - u)]; };
const whereIs = i => { const [x, z, up] = placeOf(M[i], S.t), f = S.fell === i ? cl((S.t - S.t0) / 0.34) : 0, r = S.rose === i ? 1 - smooth((S.t - S.up) / 0.45) : 0; return [x, z, up, f ? f * f * (1 + 0.14 * Math.sin(f * 9) * (1 - f)) : r]; };
const send = (i, q, t, d, up = 0) => { const [x, z] = placeOf(M[i], t), b = spotOf(i, q); M[i] = { a: [x, z], b, t, d, up: Math.hypot(b[0] - x, b[1] - z) > 0.05 ? up : 0 }; };
const text = () => LOST[S.side][S.game % LOST[S.side].length];
// перекинуть все фигуры в положение партии после хода k
const throwTo = (k, t, d) => { const G = movesOf(text()), q = Array.from({ length: 32 }, (_, i) => homeOf(i)); for (let i = 0; i < 32; i++) kindNow[i] = kindOf(i); for (let j = 0; j < k; j++) for (const [i, s, up] of G.L[j]) { q[i] = s; if (up) kindNow[i] = 'q'; } q.forEach((s, i) => send(i, s, t + 0.12 * d * roll(i, 3), d * 0.88, 0.5)); S.ply = k; };
// t — часы, near — подошёл ли кто, side — с какой он стороны (0 — с дороги, 1 — с тыла). Отдаёт, что случилось: 'ход', 'мат', 'домой', 'первый'
export function play(t, near, side, calm) {
  const ev = [], set = k => { S.now = k; S.t0 = t; }; S.t = t; if (near && S.by && side !== S.side && S.now !== 'mate') { S.side = side; if (S.now === 'play') { throwTo(Math.min(S.ply, movesOf(text()).L.length - 6), t, 0.4); S.next = t + 0.42; } }
  if (near && !S.by) { S.side = side; if (S.now !== 'mate') { S.n++; throwTo(movesOf(text()).L.length, t, 0.5); S.now = 'mate'; S.t0 = t + 0.55; S.fell = -1; } } S.by = near;
  if (S.now === 'play') { const L = movesOf(text()).L, rate = calm ? 2.5 : NOBODY.RATE; for (let k = 0; k < 6 && S.now === 'play' && t >= S.next; k++) { const gap = S.slow ? Math.max(1 / rate, 0.95 * 0.76 ** S.ply) : 1 / rate, d = Math.max(0.2, Math.min(0.5, gap * 0.9)); for (const [i, q, up] of L[S.ply]) { send(i, q, t, q < 0 ? d * 1.3 : d, q < 0 ? 1.4 : 0.5); if (up) kindNow[i] = 'q'; } ev.push(gap > 0.2 ? 'первый' : 'ход'); S.next = Math.max(S.next, t - 0.1) + gap; if (++S.ply >= L.length) { S.now = 'mate'; S.t0 = t + d + 0.1; S.fell = -1; } } }
  else if (S.now === 'mate') { if (t >= S.t0 && S.fell < 0) { S.fell = KING[S.side]; S.lie = LIE[S.side][S.game % LOST[S.side].length]; ev.push('мат'); } if (t - S.t0 > (near ? 2.4 : 0.8)) { S.rose = S.fell; S.up = t; S.fell = -1; for (let i = 0; i < 32; i++) { send(i, homeOf(i), t + 0.3 * roll(i, S.n), near ? 0.8 : 0.5, 0.9); kindNow[i] = kindOf(i); } S.game++; if (!near) S.side = roll(S.game, 7) > 0.5 ? 1 : 0; ev.push('домой'); set('home'); } }
  else if (S.now === 'home') { if (t - S.t0 > (near ? 1.2 : 0.85)) set('wait'); } else if (t - S.t0 > (near ? 2.2 : 0.3)) { S.slow = near; S.ply = 0; S.next = t; set('play'); }
  return ev;
}
const TAPS = [0, 1, 2].map(s => [0.42, b => { for (let k = 0; k < 4; k++) b.hit(0.5 + 0.5 * roll(k, s), [[1500 + 500 * roll(k, s + 5), 0.8, 0.005], [2900, 0.5, 0.003], [640, 0.5, 0.008]], 0.4, 0.004 + k * 0.091 + 0.02 * roll(k, s + 9)); }]), TAP = [0.12, b => b.hit(1, [[430, 0.7, 0.016], [980, 0.9, 0.01], [2100, 0.4, 0.005]], 0.8)], FALL = [0.42, b => b.hit(1, [[260, 1, 0.024], [610, 0.8, 0.015], [1350, 0.4, 0.007]], 1).hit(0.35, [[290, 1, 0.018], [700, 0.7, 0.01]], 0.8, 0.13).hit(0.14, [[320, 1, 0.014]], 0.8, 0.21).rub(0.12, [[420, 1, 0.012], [900, 0.6, 0.008]], u => 40 - 26 * u, 0.2, 0.2)], HOME = [1.1, b => b.hiss(0.35, 500, 2600, 0.9, 0, 0.4, 0.8, 60).grit(0.9, 26, 700, 3000, 2.2, 0.95, 0.06)];
export function liveBoard(m, tk, E, g0, mem) {
  const t = tk / 60, [ex, ez] = own(E.x, E.z), d = Math.hypot(ex, ez); if (Math.abs(t - S.last) > 6) { forget(); S.next = S.t0 = t; } S.last = t;
  const near = d < (S.by ? NOBODY.NEAR + 14 : NOBODY.NEAR), side = S.by && Math.abs(ez) < 5 ? S.side : ez > 0 ? 0 : 1, snd = (k, make, o) => { if (!E.paper && !E.seam) sound(E, k, make, 0, 0, o); };
  for (const e of play(t, near, side, E.calm)) { if (e === 'мат') snd('ящик-мат', FALL, { R: 220, lv: 0.1 }); else if (e === 'домой') snd('ящик-домой', HOME, { R: 200, lv: 0.05 }); else if (e === 'первый') snd('ящик-ход', TAP, { R: 200, lv: 0.06, rate: 0.95 + 0.1 * roll(S.ply, 2) }); else if (!(t < S.say)) { S.say = t + 0.37; const k = Math.floor(3 * roll(Math.floor(t * 3) % 97, 4)); snd('ящик-ходы' + k, TAPS[k], { R: 240, lv: 0.05, rate: 0.9 + 0.2 * roll(Math.floor(t * 3) % 97, 6) }); } }
}
const liveMen = side => (m, tk, E, g0) => men(m, g0, side, Math.hypot(E.x, E.z));

// ── огонь ── ящик не горит, а оседает; пока его не накрыло, играет дальше: огонь ему не противник
const LONG = 70, passed = () => burnNow() - burnAt(...NOBODY.AT), heat = () => smooth((passed() - 3) / LONG), every = near => d => { const e = heat(); return e >= 1 ? 1e9 : e > 0 ? (d < 500 ? 3 : 9) : near; },
  game = wait => d => (heat() > 0 ? every(0)(d) : passed() > -420 && wait ? wait : d < 420 ? 0 : d < 900 ? 5 : 40);          // пока играют — каждый кадр: своя модель строки собирается той же мерой
let clock = 0; const burnMen = side => (m, g0) => { if (side === 0 && passed() < 12) { if (Math.abs(clock - S.last) > 6) forget(); S.last = clock; play(clock, false, 0, false); } return men(m, g0, side, 100, heat()); };

const at2 = (x, z, r) => { const [X, Z] = out(x, z); return [+X.toFixed(1), +Z.toFixed(1), r]; };
// упоры: ящик; выдвинутый лоток — до передней доски и чуть дальше; створки — до самого края: крайние в два круга, средняя сзади в один (передняя — над лотком)
const FEET = [at2(-6.4, 0, 9.2), at2(0, 0, 9.2), at2(6.4, 0, 9.2), at2(0, 11.6, 4.4), ...[-1, 1].flatMap(x => [at2(4.3 * x, 11.6, 4.4), at2(8.6 * x, 11.2, 4.2), ...[-1, 1].flatMap(z => [at2(13.4 * x, 9.4 * z, 3.8), at2(14.2 * x, 12.2 * z, 3)])]), at2(-3.6, -12.2, 3.4)];
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_nobody', NOBODY.AT, { stone: true }, buildBoard, 1, [0, 0], FEET, [-30, 34, -30, 32], { live: liveBoard, lives: [], view: [120, 6], floor: slabFloor, step: 'stone', floorBox: [-34, 34, -34, 34], flow: (m, g0) => buildBoard(m, g0, { sag: heat() || 1e-6 }), own: game(60), lamps: [{ x: 0, y: 0, z: 0, r: 1, k: 0, dot: false, at: () => ({ x: 0, y: 0, z: 0, k: 0 }), stop: (p, hot) => { if (hot) clock = p * 720; return p; } }] }],
  ['path_nobody_slab', NOBODY.AT, { stone: true, of: 'path_nobody' }, buildSlab, 1, [0, 0], [], null, { cast: 0, flow: (m, g0) => slab(m, g0, heat()), own: every(60) }],
  ['path_nobody_box', NOBODY.AT, { stone: true, of: 'path_nobody' }, buildBox, 1, [0, 0], [], null, { cast: 3, flow: (m, g0) => box(m, g0, heat()), own: every(60) }],
  ['path_nobody_white', NOBODY.AT, { stone: true, of: 'path_nobody' }, m => m, 1, [0, 0], [], null, { cast: 0, live: liveMen(0), lives: [], flow: burnMen(0), own: game(0) }],
  ['path_nobody_black', NOBODY.AT, { stone: true, of: 'path_nobody' }, m => m, 1, [0, 0], [], null, { cast: 3, live: liveMen(1), lives: [], flow: burnMen(1), own: game(0) }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
