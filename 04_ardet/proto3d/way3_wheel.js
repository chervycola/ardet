// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ, КОЛЬЦО 3 · Храм на колёсах (восток, около 1250). Путь «Колесница солнца» (atlas/paths.json, станция «Храм на колёсах»). Общее — roadkit.js
//   На деле: Конарак, Одиша. Храм Солнца сделан колесницей: на северной и южной сторонах цоколя двенадцать пар каменных колёс, по три метра в поперечнике, у восточной лестницы семь коней (ЮНЕСКО, № 246).
//   Спицы — восемь широких, к середине ромбом с медальоном, и восемь тонких, набранных бусиной и диском; по ступице лепестки лотоса, по ободу вьюнок со зверями. Башня над богом рухнула в XIX веке — к 1837 году, а последний её угол, по другим, в 1848-м,
//   зал заложили и засыпали песком, чтобы стоял. Что колесо — часы и что по бусинам считали минуты, рассказывают гиды; серьёзного источника не нашлось. А что тень оси ходит по ободу — видно и так.
//   У Солнца есть жена, которая от него ушла: не вынесла света и оставила вместо себя Тень (Чхая). Бога в храме нет, а она ходит по кругу каждый день.
//   Здесь у странника есть тень от солнца — больше нигде в мире (в нише на краю её даёт проектор, под землёй — уголёк). Лежит она на камне храма, за краем камня тает; солнце то же, что у оси: стрелок становится две.
//   Туча, ночь, красный полдень — стрелок нет ни одной. Сгорело кольцо — камень в копоти, а тени ходят дальше.
//   Наше: обломок стены с одним колесом (настоящих двадцать четыре), ось длиннее настоящей, конь вплотную к колесу.
// Оси: +x — восток, +z — юг; колесо смотрит на юг, как южные колёса храма, и потому не врёт: в полдень тень отвесно вниз. Чистый модуль (test/proto3d.mjs)
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { AIR } from './skyair.js';
import { cl, mix, smooth, roll } from './roadkit.js';
import { manSpans } from './road_e9_light.js';
import { skyAt, shadowAt } from '../src/world/sky.js';
import { burnAt, burnNow } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });

// меры: R — обод снаружи, RI — изнутри, CY — середина над землёй, ZF — лицо обода, ZR — дно между спиц, HUB — ступица, AX — полуось, L — насколько ось выходит за обод
export const WH = { AT: [17705, 11765], R: 21, RI: 16.2, CY: 24.2, ZF: 7.4, ZR: 1.2, HUB: 5.2, AX: 1.75, L: 5.8, TOP: 57.5 };
const GLOW = 0.17;                                                                        // резной камень чуть светлее своей стены и в тени: без этого отвесная грань под полуденным солнцем юга почти черна
const FACE = T(0.95, { emis: GLOW }), DIM = T(0.62, { emis: 0.04 }), DEEP = T(0.1), PIT = T(0.27), WALL = T(0.5, { emis: 0.03 });

// ── КОЛЕСО ── половина ширины спицы на радиусе r: широкая — узкое горло, ромб с медальоном, снова узко и подножие у обода
const lin = (P, r) => { if (r <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (r <= P[i][0]) { const [a, p] = P[i - 1], [b, q] = P[i]; return p + (q - p) * (r - a) / (b - a); } return P[P.length - 1][1]; };
const BROAD = [[4.8, 1.15], [6.2, 0.72], [7.6, 1.0], [10.4, 2.75], [13.2, 1.0], [14.8, 0.78], [16.4, 1.7]], THIN = 0.62;
export const broadW = r => lin(BROAD, r);
// высота камня в точке колеса (u, v — от оси): z либо null — мимо колеса
export function wheelZ(u, v) {
  const r = Math.hypot(u, v); if (r > WH.R) return null; if (r >= WH.RI) return WH.ZF; if (r <= WH.HUB) return WH.ZF + 0.5;
  const a = Math.atan2(u, v), d8 = a - Math.round(a / (TAU / 8)) * (TAU / 8), d16 = Math.abs(d8) - TAU / 16;
  if (Math.hypot(Math.sin(d8) * r, Math.cos(d8) * r - 10.4) < 2.12) return WH.ZF + 0.56; if (Math.abs(Math.sin(d8) * r) < broadW(r)) return WH.ZF; if (Math.abs(Math.sin(d16) * r) < THIN) return WH.ZF - 0.7; return WH.ZR;
}
const P2 = (r, a, z) => [Math.sin(a) * r, Math.cos(a) * r, z];                               // a — от верха по часовой
// кольцо лицом к +z
function band(m, r0, r1, z, o, n = 48, z1 = z) { for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; m.quad(P2(r0, b, z), P2(r0, a, z), P2(r1, a, z1), P2(r1, b, z1), o); } }
const disc = (m, x, y, r, z, n, o, up = 0, ph = 0) => { const P = Array.from({ length: n }, (_, k) => { const a = ph - k / n * TAU; return [x + Math.sin(a) * r, y + Math.cos(a) * r, z]; }); if (!up) { m.poly(P, o); return; } for (let k = 0; k < n; k++) m.tri(P[k], P[(k + 1) % n], [x, y, z + up], o); };
function broad(m, k) {
  const id = m.id(), o = { ...FACE, id }, side = { ...DEEP, id: m.id() }, R = [4.8, 6.2, 7.6, 10.4, 13.2, 14.8, 16.4], z = WH.ZF; m.push().rotZ(-k / 8 * TAU);
  for (let i = 0; i < R.length - 1; i++) { const [a, b] = [R[i], R[i + 1]], wa = broadW(a), wb = broadW(b);
    // лицо — двускатное: ребро по середине; кромка уже лица и темнее
    m.quad([-wa * 0.78, a, z - 0.25], [0, a, z + 0.35], [0, b, z + 0.35], [-wb * 0.78, b, z - 0.25], o); m.quad([0, a, z + 0.35], [wa * 0.78, a, z - 0.25], [wb * 0.78, b, z - 0.25], [0, b, z + 0.35], o);
    for (const s of [-1, 1]) { const q = [[s * wa * 0.78, a, z - 0.25], [s * wa, a, z - 0.9], [s * wb, b, z - 0.9], [s * wb * 0.78, b, z - 0.25]], w = [[s * wa, a, z - 0.9], [s * wa, a, WH.ZR], [s * wb, b, WH.ZR], [s * wb, b, z - 0.9]]; m.poly(s > 0 ? q : q.reverse(), { ...DIM, id }); m.poly(s > 0 ? w : w.reverse(), side); } }
  // медальон: валик, поле и резьба; у каждого своя
  { const y = 10.4, zz = z + 0.55, rid = m.id(), ink = T(0.04, { id: rid }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, q = (r, t, h) => [Math.sin(t) * r, y + Math.cos(t) * r, h]; m.quad(q(1.62, b, zz), q(1.62, a, zz), q(2.12, a, zz), q(2.12, b, zz), { ...FACE, id: rid }); m.quad(q(2.12, b, zz), q(2.12, a, zz), q(2.12, a, z - 0.2), q(2.12, b, z - 0.2), { ...DIM, id: rid }); }
    disc(m, 0, y, 1.62, zz - 0.18, 12, ink); m.push().move(0, y, zz - 0.06).rotZ(k / 8 * TAU); MARKS[k % MARKS.length](m, { ...FACE, id: rid }); m.pop(); }
  m.pop();
}
// резьба медальонов — на полтора шага: то, что на них и есть: двое, пляска, барабан, лотос, конь, слон, птица, солнце
const fl = (m, L, o) => { for (const P of L) m.poly(P.map(([x, y]) => [x, y, 0]), o); };
const MARKS = [
  (m, o) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.push().rotZ(a); fl(m, [[[-0.24, 0.3], [0.24, 0.3], [0.3, 0.85], [0, 1.4], [-0.3, 0.85]]], o); m.pop(); } disc(m, 0, 0, 0.24, 0.05, 6, o); },
  (m, o) => fl(m, [[[-0.95, -1.15], [-0.35, -1.15], [-0.3, 0.1], [-0.2, 0.55], [-0.62, 0.6], [-0.85, 0.2]], [[-0.66, 0.66], [-0.3, 0.66], [-0.22, 1.0], [-0.5, 1.22], [-0.74, 1.0]], [[0.35, -1.15], [0.95, -1.15], [0.85, 0.15], [0.6, 0.5], [0.16, 0.45], [0.28, 0]], [[0.2, 0.58], [0.58, 0.58], [0.66, 0.92], [0.4, 1.14], [0.14, 0.92]], [[-0.3, 0.05], [0.3, -0.12], [0.3, 0.1], [-0.3, 0.27]]], o),
  (m, o) => fl(m, [[[-0.95, -0.7], [-0.55, -0.7], [-0.42, 0.1], [-0.75, 0.22], [-1.0, 0]], [[-0.8, 0.0], [0.7, 0.05], [0.75, 0.55], [0.1, 0.62], [-0.8, 0.45]], [[0.35, -0.75], [0.68, -0.75], [0.72, 0.15], [0.4, 0.15]], [[0.6, 0.3], [0.98, 0.95], [0.72, 1.12], [0.35, 0.55]], [[0.7, 1.1], [0.98, 0.95], [1.3, 0.62], [1.2, 0.5]]], o),
  (m, o) => { for (let i = 0; i < 12; i++) { m.push().rotZ(i / 12 * TAU); fl(m, [[[-0.13, 0.72], [0.13, 0.72], [0, 1.4]]], o); m.pop(); } disc(m, 0, 0, 0.6, 0.04, 10, o); },
  (m, o) => fl(m, [[[-1.05, -0.2], [-0.2, -0.45], [0.55, -0.2], [0.6, 0.45], [-0.2, 0.62], [-1.0, 0.4]], [[0.5, -0.1], [1.05, 0.05], [1.1, 0.55], [0.6, 0.6]], [[1.0, 0.15], [1.25, -0.2], [1.12, -0.85], [0.98, -0.85], [1.05, -0.2], [0.9, 0.05]], [[-0.95, -0.95], [-0.6, -0.95], [-0.55, -0.1], [-0.95, 0]], [[0.12, -0.95], [0.45, -0.95], [0.5, -0.1], [0.1, -0.1]]], o),
  (m, o) => fl(m, [[[-0.2, -1.1], [0.15, -1.1], [0.35, -0.1], [0, 0.1], [-0.3, -0.2]], [[-0.3, -0.1], [0.4, 0], [0.32, 0.62], [-0.2, 0.62]], [[0.35, 0.35], [1.0, 0.95], [0.9, 1.12], [0.25, 0.6]], [[-0.2, 0.6], [-1.0, 0.2], [-1.08, 0.38], [-0.25, 0.78]], [[-0.12, 0.68], [0.26, 0.68], [0.32, 1.02], [0.08, 1.24], [-0.16, 1.02]], [[0.1, -0.2], [0.85, -0.55], [0.8, -0.75], [0.05, -0.55]]], o),
  (m, o) => fl(m, [[[-1.1, -0.35], [-0.2, -0.5], [0.45, 0], [0.4, 0.5], [-0.3, 0.45]], [[0.35, 0.05], [0.75, 0.3], [0.72, 0.85], [0.35, 0.55]], [[0.7, 0.6], [1.2, 0.55], [0.74, 0.86]], [[-0.1, -0.45], [0.06, -0.45], [0.06, -1.05], [-0.1, -1.05]]], o),
  (m, o) => fl(m, [[[-0.7, -1.1], [-0.3, -1.1], [-0.15, 0], [-0.5, 0.1]], [[0.1, -1.1], [0.5, -1.1], [0.35, 0.1], [0, 0]], [[-0.5, 0], [0.4, 0], [0.34, 0.6], [-0.4, 0.6]], [[-0.3, 0.66], [0.12, 0.66], [0.18, 1.0], [-0.08, 1.22], [-0.36, 1.0]], [[-1.0, 0.05], [-0.72, 0.42], [0.9, 0.18], [0.9, -0.22], [-0.8, -0.2]]], o),
];
// тонкая спица: стержень, на нём бусина — диск — бусина
function thin(m, k) {
  const id = m.id(), z = WH.ZF - 0.7, o = { ...FACE, id }, side = { ...DEEP, id }; m.push().rotZ(-(k + 0.5) / 8 * TAU);
  m.quad([-0.26, 4.8, z - 0.3], [0.26, 4.8, z - 0.3], [0.26, 16.4, z - 0.3], [-0.26, 16.4, z - 0.3], { ...DIM, id }); for (const s of [-1, 1]) { const w = [[s * 0.26, 4.8, z - 0.3], [s * 0.26, 4.8, WH.ZR], [s * 0.26, 16.4, WH.ZR], [s * 0.26, 16.4, z - 0.3]]; m.poly(s > 0 ? w : w.reverse(), side); }
  for (let i = 0; i < 7; i++) { const y = 5.9 + i * 1.55; disc(m, 0, y, 0.66, z - 0.1, 6, o, 0.45); m.box(-0.74, y + 0.68, z - 0.5, 0.74, y + 0.94, z + 0.12, { ...o, skip: 'bud' }); }
  m.pop();
}
function hub(m) {
  const z = WH.ZF, id = m.id(), o = { ...FACE, id }; band(m, 0.5, 5.25, z - 0.35, { ...DEEP, id: m.id() }, 24); m.push().move(0, 0, 0); { const n = 24, sid = m.id(); for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; m.quad(P2(5.25, b, z - 0.35), P2(5.25, a, z - 0.35), P2(5.25, a, WH.ZR), P2(5.25, b, WH.ZR), { ...DEEP, id: sid }); } } m.pop();
  for (let k = 0; k < 16; k++) { m.push().rotZ(-k / 16 * TAU); m.poly([[-0.34, 3.1, z + 0.1], [0.34, 3.1, z + 0.1], [0.78, 4.2, z + 0.42], [0.5, 4.8, z + 0.36], [0, 5.12, z + 0.2], [-0.5, 4.8, z + 0.36], [-0.78, 4.2, z + 0.42]], { ...FACE, id: k % 2 ? id : m.id() }); m.pop(); }
  for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; disc(m, Math.sin(a) * 2.88, Math.cos(a) * 2.88, 0.36, z + 0.35, 5, o, 0.3); }
  // ось: втулка, валик, конец с лотосом и чекой
  m.push().rotX(Math.PI / 2); m.lathe([[2.55, z - 0.2], [2.45, z + 0.7], [1.95, z + 1.2], [WH.AX, z + 1.5], [WH.AX, z + WH.L - 1.5]], 16, { smooth: true, ...T(0.8, { emis: 0.1, id: m.id() }) }); m.lathe([[WH.AX + 0.1, z + WH.L - 1.5], [2.25, z + WH.L - 1.3], [2.25, z + WH.L - 0.25], [2.0, z + WH.L]], 16, { ...FACE, id: m.id() }); m.pop();
  const cid = m.id(); disc(m, 0, 0, 2.0, z + WH.L, 16, { ...FACE, id: cid }); for (let k = 0; k < 8; k++) { m.push().rotZ(k / 8 * TAU); fl2(m, [[-0.2, 0.62], [0.2, 0.62], [0.34, 1.2], [0, 1.72], [-0.34, 1.2]], z + WH.L + 0.06, T(0.05, { id: cid })); m.pop(); } disc(m, 0, 0, 0.4, z + WH.L + 0.06, 8, T(0.05, { id: cid }));
}
const fl2 = (m, P, z, o) => m.poly(P.map(([x, y]) => [x, y, z]), o);
export function buildWheel(m) {
  const { R, RI, ZF: z, ZR } = WH, id = m.id(); m.push().move(0, WH.CY, 0);
  { const n = 48, oid = m.id(), iid = m.id(); for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU; m.quad(P2(R, b, z - 0.3), P2(R, a, z - 0.3), P2(R, a, -1), P2(R, b, -1), { ...WALL, id: oid }); m.quad(P2(RI, a, z), P2(RI, b, z), P2(RI, b, ZR), P2(RI, a, ZR), { ...DEEP, id: iid }); } }
  band(m, RI, 16.6, z, { ...FACE, id }); band(m, 16.6, 17.5, z - 0.4, { ...DEEP, id: m.id() }); band(m, 17.5, 17.85, z, { ...FACE, id: m.id() }); band(m, 17.85, 19.75, z - 0.35, T(0.16, { id: m.id() })); band(m, 19.75, 20.15, z, { ...FACE, id: m.id() }); band(m, 20.15, R, z - 0.05, { ...FACE, id: m.id() }, 48, z - 0.3);
  { const o = { ...FACE, id: m.id() }; for (let k = 0; k < 56; k++) { const a = k / 56 * TAU; disc(m, Math.sin(a) * 17.05, Math.cos(a) * 17.05, 0.46, z - 0.35, 4, o, 0.4, a); } }
  // вьюнок: стебель волной и двадцать четыре завитка, в каждом кто-нибудь
  for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * TAU, rid = m.id(), o = { ...FACE, id: rid }; m.push().rotZ(-a).move(0, 18.8, z - 0.12); for (let i = 0; i < 8; i++) { const p = i / 8 * TAU, q = (i + 1) / 8 * TAU, S = (r, t) => [Math.sin(t) * r, Math.cos(t) * r, 0]; m.quad(S(0.62, q), S(0.62, p), S(0.9, p), S(0.9, q), o); } if (k % 3 === 0) fl(m, [[[-0.5, -0.1], [0.1, -0.35], [0.45, 0.1], [0.1, 0.35]], [[0.35, 0], [0.6, 0.25], [0.3, 0.4]]], o); else if (k % 3 === 1) disc(m, 0, 0, 0.32, 0, 5, o); else fl(m, [[[-0.42, -0.4], [-0.2, -0.4], [-0.1, 0.2], [-0.4, 0.2]], [[-0.4, 0], [0.42, 0], [0.4, 0.34], [-0.36, 0.34]], [[0.18, -0.4], [0.38, -0.4], [0.4, 0.1], [0.2, 0.1]]], o);
    const s = k % 2 ? 1 : -1; fl(m, [[[1.0, s * 0.7], [1.45, s * 0.25], [1.5, -s * 0.5], [1.2, 0]].map(p => [p[0] + 0.45, p[1]])], o); m.pop(); }
  for (let k = 0; k < 8; k++) { broad(m, k); thin(m, k); } hub(m); m.pop();
}

// ── ЦОКОЛЬ ── ряды снизу вверх: [низ, верх, лицо z, левый край, правый край]. Слева обвалился ступенями, справа обрывается у коня
export const ROWS_Y = [[-16, 2.4, 6.6, -50, 52], [2.4, 4, 5.2, -48.5, 51], [4, 9.8, 3.2, -47, 50], [9.8, 12, 5.2, -47.6, 49], [12, 19, 1.2, -45.5, 47], [19, 26, 1.2, -41, 45.5], [26, 33, 1.2, -44, 46], [33, 36.4, 4.2, -40.5, 41], [36.4, 43, 1.2, -30.5, 42.5], [43, 49, 1.2, -33.5, 35], [49, 51, 3.2, -31.8, 35.6], [51, 55.2, 5.8, -24.5, 32], [55.2, 57.5, 4.8, -26, 14.5]];
const BACK = -21, WHEEL_AT = y => { const v = y - WH.CY; return Math.abs(v) >= WH.R ? 0 : Math.sqrt(WH.R ** 2 - v * v); };
// лицо камня в точке (x, y): z либо null — камня нет. Ряд по высоте — таблицей: тень спрашивает тысячу раз за кадр
const LAY = Array.from({ length: 150 }, (_, i) => ROWS_Y.findIndex(r => i / 2 - 16 + 0.25 < r[1]));
export function stoneZ(x, y) { let z = null, i = LAY[Math.max(0, Math.floor((y + 16) * 2))]; if (i >= 0 && y >= -16) { if (y >= ROWS_Y[i][1]) i++; else if (y < ROWS_Y[i][0]) i--; const r = ROWS_Y[i]; if (r && x > r[3] && x < r[4]) z = r[2]; } const v = y - WH.CY; if (x * x + v * v > WH.R * WH.R) return z; const w = wheelZ(x, v); return z === null || w > z ? w : z; }
// ряд — из блоков: швы вразбежку, края сколоты, задняя сторона рваная
function plinth(m) {
  ROWS_Y.forEach(([y0, y1, z, a, b], i) => {
    const flat = [4, 5, 6, 8, 9].includes(i), tone = flat ? 0.27 : 0.5, emis = flat ? 0.05 : 0.04, cuts = [a]; for (let x = a + 9 + 9 * roll(i, 1), k = 0; x < b - 7; x += 11 + 9 * roll(i, 11 + k++)) cuts.push(x); cuts.push(b);
    for (let k = 0; k < cuts.length - 1; k++) {
      let l0 = cuts[k], r0 = cuts[k + 1], l1 = l0, r1 = r0; const id = m.id(), o = T(tone, { emis, id }), back = BACK - 4 * roll(i, 31 + k) + (i > 9 ? 5 : 0), hide = (l0 + r0) / 2, seen = !(Math.abs(l0) < WHEEL_AT(y0) - 1 && Math.abs(r0) < WHEEL_AT(y0) - 1 && Math.abs(l0) < WHEEL_AT(y1) - 1 && Math.abs(r0) < WHEEL_AT(y1) - 1);
      if (k === 0 && i) l1 += 3.2 * roll(i, 52) - 0.8; if (k === cuts.length - 2 && i) r1 -= 3 * roll(i, 54) - 0.8;
      const bev = i === 3 ? 1.5 : i === 11 ? 2.6 : 0, ym = bev ? (y0 + y1) / 2 + (i === 11 ? 0.5 : 0) : y1, zl = z - bev, zu = bev ? z - 1.3 : z, core = T(0.3 + 0.12 * roll(i, 61 + k), { id });
      if (bev) { m.quad([l0, y0, zl], [r0, y0, zl], [r0, ym, z], [l0, ym, z], T(0.4, { id, emis })); m.quad([l0, ym, z], [r0, ym, z], [r1, y1, zu], [l1, y1, zu], { ...o, tone: 0.62 }); }
      else if (seen || !flat) m.quad([l0, y0, z], [r0, y0, z], [r1, y1, z], [l1, y1, z], o);
      m.quad([l1, y1, zu], [r1, y1, zu], [r1, y1, back], [l1, y1, back], T(0.6, { id })); m.quad([r0, y0, back], [l0, y0, back], [l1, y1, back], [r1, y1, back], core); if (i > 1) m.quad([l0, y0, back], [r0, y0, back], [r0, y0, zl], [l0, y0, zl], T(0.16, { id }));
      if (k === 0) m.quad([l0, y0, back], [l0, y0, zl], [l1, y1, zu], [l1, y1, back], T(0.46, { id })); if (k === cuts.length - 2) m.quad([r0, y0, zl], [r0, y0, back], [r1, y1, back], [r1, y1, zu], T(0.46, { id }));
    }
  });
  // дно колеса: стена между спиц
  { const n = 24, id = m.id(); for (let k = 0; k < n; k++) { const p = k / n * TAU, q = (k + 1) / n * TAU; m.tri([Math.sin(q) * 16.4, WH.CY + Math.cos(q) * 16.4, WH.ZR], [Math.sin(p) * 16.4, WH.CY + Math.cos(p) * 16.4, WH.ZR], [0, WH.CY, WH.ZR], { ...PIT, id }); } }
}
// ── РЕЗЬБА ЦОКОЛЯ ── слоны идут туда же, куда колесо: на восток. Выше ниши, поясок ромбов, арочки, лепестки карниза
const ELE = [[[-2.3, 1.7], [-1.2, 1.5], [1.1, 1.6], [1.5, 3.4], [0.2, 4.1], [-1.6, 3.9], [-2.4, 3.1]], [[1.1, 2.1], [2.1, 2.2], [2.5, 3.3], [1.9, 4.2], [1.0, 3.9]], [[2.05, 2.9], [2.45, 3.2], [2.95, 1.6], [2.75, 0.3], [2.45, 0.35], [2.5, 1.5]], [[-2.2, 0], [-1.3, 0], [-1.25, 1.8], [-2.25, 1.9]], [[0.3, 0], [1.2, 0], [1.3, 1.8], [0.2, 1.8]], [[-1.0, 0], [-0.4, 0], [-0.3, 1.6], [-1.1, 1.6]], [[-2.35, 3.2], [-2.6, 2.6], [-2.75, 1.4], [-2.55, 1.5]]];
const RELIEF = T(0.78, { emis: 0.1 });
const flat = (m, L, x, y, z, k, o) => { for (const P of L) m.poly(P.map(([a, b]) => [x + a * k, y + b * k, z]), o); };
function carving(m) {
  for (let x = -43.4, i = 0; x < 48; x += 6.15, i++) { const w = WHEEL_AT(7) + 2.4; if (Math.abs(x) < w) continue; const id = m.id(); flat(m, ELE, x, 4.35 + 0.1 * (i % 2), 3.55, 1.12, { ...RELIEF, id }); m.poly([[x + 1.5, 7.1, 3.6], [x + 2.15, 7.1, 3.6], [x + 2.0, 8.4, 3.6], [x + 1.45, 8.3, 3.6]], T(0.1, { id })); }
  // ниша: пилястры, ступенчатый верх, в глубине — кто-то
  const niche = (x, fig) => { const id = m.id(), o = T(0.6, { emis: 0.05, id }), dark = T(0.03, { id: m.id() }); m.quad([x - 3.4, 13.4, 1.35], [x + 3.4, 13.4, 1.35], [x + 3.4, 28.4, 1.35], [x - 3.4, 28.4, 1.35], dark); m.poly([[x - 3.4, 28.4, 1.35], [x + 3.4, 28.4, 1.35], [x + 1.7, 30.4, 1.35], [x, 31, 1.35], [x - 1.7, 30.4, 1.35]], dark);
    for (const s of [-1, 1]) { const X = x + s * 4.5; m.box(X - 0.95, 12, 1.2, X + 0.95, 28.6, 2.3, { ...o, skip: 'bd' }); for (const y of [14.2, 19.6, 25]) m.box(X - 1.25, y, 1.2, X + 1.25, y + 1.1, 2.75, { ...o, tone: 0.8, skip: 'bd' }); }
    m.box(x - 6, 12, 1.2, x + 6, 13.4, 3.4, { ...o, tone: 0.72, skip: 'bd' }); m.box(x - 5.8, 28.6, 1.2, x + 5.8, 29.6, 3, { ...o, tone: 0.72, skip: 'bd' }); m.box(x - 4, 31, 1.2, x + 4, 31.9, 2.7, { ...o, tone: 0.72, skip: 'bd' }); m.box(x - 2.2, 31.9, 1.2, x + 2.2, 32.8, 2.5, { ...o, skip: 'bd' }); m.push().move(x, 13.4, 1.6); fig(m); m.pop(); };
  niche(-33.2, drummer); niche(28.4, dancer);
  // поясок: ромбы; над ним арочки; карниз — лепестками вниз
  { const id = m.id(), o = T(0.05, { id }); for (let x = -37; x < 42; x += 2.9) if (Math.abs(x) > WHEEL_AT(34.7) + 1) m.quad([x - 1.1, 34.7, 4.3], [x, 33.6, 4.3], [x + 1.1, 34.7, 4.3], [x, 35.8, 4.3], o); }
  for (let x = -30, i = 0; x < 34; x += 5.1, i++) { if (Math.abs(x) < WHEEL_AT(44) + 1.6) continue; const id = m.id(), o = T(0.62, { emis: 0.05, id }), n = 7, S = (r, k) => { const t = -Math.PI / 2 + k / n * Math.PI; return [x + Math.sin(t) * r, 45.4 + Math.cos(t) * r, 1.5]; }; for (let k = 0; k < n; k++) m.quad(S(1.35, k + 1), S(1.35, k), S(2.0, k), S(2.0, k + 1), o); for (const s of [-1, 1]) m.box(x + s * 1.68 - 0.33, 43, 1.2, x + s * 1.68 + 0.33, 45.4, 1.6, { ...o, skip: 'bd' }); if (i % 2) disc(m, x, 45, 0.7, 1.5, 6, o, 0.3); }
  { const id = m.id(), o = T(0.05, { id }); for (let x = -26.5; x < 29; x += 2.75) m.poly([[x - 0.9, 53.4, 5.95], [x, 51.5, 3.95], [x + 0.9, 53.4, 5.95]], o); }
}
// фигуры в нишах: рост в две трети. Тело — мягкими трубами, как у прочих фигур игры
const limb = (m, P, r0, r1, o) => m.sweep(P, u => mix(r0, r1, u), 6, { ...o, fine: 2, cap: 'ab' });
function body(m, hip, id) { const o = T(0.86, { emis: 0.13, id }), h = hip; m.sweep([[h * 0.2, 6.4, 0.6], [h, 7.8, 0.7], [h * 0.35, 9.6, 0.75], [-h * 0.25, 11.2, 0.8], [-h * 0.2, 11.9, 0.7]], u => [[1.35, 1.5, 0.92, 1.35, 0.55][Math.round(u * 4)] ?? 1, 0.9], 8, { ...o, cap: 'ab' }); m.push().move(-h * 0.1, 13.05, 0.9).scale(0.82, 1.0, 0.8).lathe([[0, -1], [0.75, -0.65], [1, 0], [0.75, 0.65], [0, 1]], 8, { smooth: true, ...o, id: m.id() }).pop(); m.push().move(-h * 0.1, 14.0, 0.7).lathe([[0.7, -0.2], [0.5, 0.5], [0.16, 1.3]], 6, { ...T(0.7, { emis: 0.1 }), id: m.id(), cap: 'u' }).pop(); return o; }
function drummer(m) { const id = m.id(), o = body(m, 0.7, id); limb(m, [[-0.5, 6.8, 0.6], [-1.5, 3.8, 1.0], [-1.0, 0.4, 0.6]], 0.95, 0.42, o); limb(m, [[1.0, 6.8, 0.6], [1.6, 3.7, 1.2], [1.5, 0.4, 0.6]], 0.95, 0.42, o); limb(m, [[-1.3, 11.3, 0.8], [-2.5, 9.6, 1.4], [-1.9, 8.5, 2.2]], 0.46, 0.34, o); limb(m, [[1.1, 11.3, 0.8], [2.4, 9.9, 1.4], [2.1, 8.3, 2.2]], 0.46, 0.34, o); m.push().move(0.1, 8.5, 2.1).rotZ(Math.PI / 2 - 0.14).lathe([[0.7, -2.1], [1.1, -0.4], [1.1, 0.4], [0.7, 2.1]], 9, { ...T(0.5, { emis: 0.08 }), id: m.id(), cap: 'ud' }).pop(); }
function dancer(m) { const id = m.id(), o = body(m, -0.95, id); limb(m, [[0.2, 6.8, 0.6], [1.5, 3.8, 1.1], [0.5, 0.4, 0.6]], 0.95, 0.42, o); limb(m, [[-1.4, 6.9, 0.6], [-2.6, 4.9, 1.5], [-1.0, 3.3, 1.3]], 0.95, 0.42, o); limb(m, [[-0.9, 11.4, 0.8], [-2.5, 12.2, 1.1], [-2.0, 14.4, 1.0]], 0.46, 0.32, o); limb(m, [[1.4, 11.3, 0.8], [2.6, 9.9, 1.3], [1.3, 8.6, 1.7]], 0.46, 0.34, o); }

// ── КОНЬ ── последний из семи: тянет на восток. Круп остался в камне, дальняя нога обломана, морда к груди, на шее бубенцы
const HORSE = { X: 46, Y: 10.4, Z: -6 };
function horse(m) {
  const o = T(0.84, { emis: 0.09 }), sk = o2 => ({ ...o, id: m.id(), ...o2 }), band2 = T(0.12, { id: m.id() }); m.push().move(HORSE.X, HORSE.Y, HORSE.Z);
  // постамент и камень, из которого он выходит
  m.box(-8, -12, -8, 36, 0, 8.4, T(0.5, { emis: 0.02 })); m.box(-9, -14, -10, 38, -3.4, 10.4, T(0.42)); m.taper(-9, -7.4, 3.5, 7.4, 0, -9, -7, 1.5, 6.6, 14, T(0.44)); m.taper(-9, -7, 1.2, 6.2, 14, -9, -6, -1.5, 5, 23, T(0.4));
  // туловище: круп — грудь
  m.sweep([[0, 17.2, 0], [4, 18.6, 0], [10, 17.4, 0], [17, 17.2, 0], [22.6, 18.2, 0], [26.4, 18.6, 0], [28.4, 18, 0]], u => { const w = lin([[0, 5.4], [0.14, 6.5], [0.36, 5.9], [0.62, 6.2], [0.82, 6.7], [0.94, 5.4], [1, 2.6]], u); return [w, w * 0.84]; }, 12, { ...sk({ hatch: 'ring' }), cap: 'ab', fine: 2 });
  // шея дугой, грива щёткой
  const N = [[23, 21.4, 0], [27.4, 26.4, 0], [29.8, 31.2, 0], [31, 35.2, 0], [32.6, 37.6, 0]]; m.sweep(N, u => [mix(4.0, 1.9, u), mix(7.2, 3.1, Math.pow(u, 0.8))], 10, { ...sk({ hatch: 'ring' }), cap: 'ab', fine: 3, front: [1, -0.6, 0] });
  { const id = m.id(); for (let k = 0; k < 11; k++) { const u = k / 10, x = mix(19.6, 30.6, u) - 1.3 * Math.sin(u * Math.PI), y = mix(25.6, 40.2, Math.pow(u, 0.92)); m.push().move(x, y, 0).rotZ(0.5 - 0.9 * u); m.box(-1.5, -0.95, -0.7, 0.6, 0.95, 0.7, T(k % 2 ? 0.5 : 0.7, { id, emis: 0.05 })); m.pop(); } }
  // голова: лоб — храп — губы; челюсть
  m.sweep([[31.2, 38.4, 0], [34.2, 37.4, 0], [37.2, 33.8, 0], [39, 30.4, 0], [39.3, 28.6, 0]], u => [lin([[0, 1.9], [0.25, 2.2], [0.6, 1.5], [0.9, 1.35], [1, 0.9]], u), lin([[0, 2.2], [0.25, 3.0], [0.6, 2.0], [0.9, 1.7], [1, 1.0]], u)], 9, { ...sk(), cap: 'ab', fine: 2, front: [0.7, 0.7, 0] });
  for (const s of [-1, 1]) { m.tube([[31.6, 39.4, s * 1.1], [31.0, 42.6, s * 1.7]], u => 0.85 - 0.7 * u, 5, { ...sk(), cap: true }); const id = m.id(); m.push().move(34.4, 36.9, s * 2.05).scale(0.62, 0.5, 0.22).lathe([[0, -1], [1, 0], [0, 1]], 7, T(0.02, { id })).pop(); m.push().move(38.6, 30.3, s * 1.25).scale(0.36, 0.5, 0.2).lathe([[0, -1], [1, 0], [0, 1]], 6, T(0.02, { id })).pop(); }
  // узда и нагрудник с бубенцами
  for (const [P, r] of [[[[33, 34.6, 2.3], [35.8, 34, 2.05], [38.4, 33.6, 1.2]], 0.32], [[[32.2, 38.8, 2.0], [33.6, 35.6, 2.5], [33.8, 33.2, 1.9]], 0.32]]) for (const s of [-1, 1]) m.tube(P.map(([x, y, z]) => [x, y, z * s]), r, 4, band2);
  { const n = 11, id = m.id(), B = [], q = k => { const a = k / n * TAU; return [24.6 + 3.4 * Math.cos(a), 22 + 0.4 * Math.cos(a) - 5.9 * Math.cos(a) * 0.62, Math.sin(a) * 5.6]; }; for (let k = 0; k <= n; k++) B.push(q(k)); m.tube(B, 0.62, 5, T(0.16, { id })); for (let k = 0; k < n; k++) { const [x, y, z] = q(k); m.push().move(x + 0.7, y - 1.2, z * 1.04).lathe([[0, -0.95], [0.95, -0.1], [0, 0.95]], 5, { smooth: true, ...sk() }).pop(); } }
  // чепрак: полотно, тёмная кайма, кисти
  { const id = m.id(), hem = m.id(), S = (x, a, r = 1) => [x, 17.3 + Math.cos(a) * 6.9 * r, Math.sin(a) * 6.0 * r]; for (const s of [-1, 1]) { const P = (x, a) => { const q = S(x, a); return [q[0], q[1], q[2] * s]; }, put = (x0, x1, a0, a1, o) => { const L = [P(x0, a1), P(x1, a1), P(x1, a0), P(x0, a0)]; m.poly(s > 0 ? L : L.reverse(), o); };
    for (let i = 0; i < 4; i++) put(8.2, 18.2, i * 0.34, (i + 1) * 0.34, T(0.66, { id, emis: 0.06 })); put(8.2, 18.2, 1.36, 1.6, T(0.06, { id: hem })); for (let k = 0; k < 5; k++) { const x = 9.2 + k * 2; m.tri(P(x - 0.7, 1.6), P(x, 1.86), P(x + 0.7, 1.6), T(0.7, { id: hem, emis: 0.08 })); m.quad(P(x - 0.55, 0.98), P(x, 1.2), P(x + 0.55, 0.98), P(x, 0.76), T(0.06, { id })); } } }
  // ноги: ближняя передняя поднята, дальняя обломана; задняя упёрлась
  const leg = (P, r, hoof) => { m.sweep(P, u => lin(r, u), 7, { ...sk({ hatch: 'ring' }), cap: 'ab', fine: 2 }); if (hoof) { const [x, y, z, a] = hoof; m.push().move(x, y, z).rotZ(a).lathe([[1.75, 0], [1.25, 2.2]], 8, { ...T(0.3), id: m.id(), cap: 'ud' }).pop(); } };
  leg([[23.4, 15.6, 3.2], [28.6, 13.4, 3.6], [33.4, 12.6, 3.4], [32.2, 8.4, 3.3], [30.6, 5.4, 3.3]], [[0, 4.2], [0.3, 2.7], [0.55, 1.9], [0.8, 1.3], [1, 1.25]], [30.5, 3.2, 3.3, -0.5]);
  leg([[23.2, 15.4, -3.2], [25.6, 9.6, -3.5], [26.2, 6.4, -3.5]], [[0, 4.0], [0.6, 2.3], [1, 1.7]]);
  leg([[3.4, 15, 3.4], [6.4, 9.8, 3.7], [2.6, 5.6, 3.6], [4.4, 2.2, 3.6]], [[0, 5.2], [0.4, 2.8], [0.7, 1.7], [1, 1.35]], [4.8, 0, 3.6, 0.1]);
  m.pop();
}
// сзади — дверь, которую заложили: зал засыпан песком, чтобы стоял; песок всё равно сыплется
function walled(m) {
  const z = BACK - 5.2, id = m.id(), jam = T(0.55, { id }); m.push().move(6, 0, z); for (const s of [-1, 1]) m.box(s * 9 - 2, -14, -1.4, s * 9 + 2, 32, 6, { ...jam, skip: 'd' }); m.box(-13, 32, -2, 13, 36, 6, { ...T(0.6, { id: m.id() }), skip: 'd' }); m.quad([7.2, -2, 0.6], [-7.2, -2, 0.6], [-7.2, 32, 0.6], [7.2, 32, 0.6], T(0.05, { id: m.id() }));
  for (let r = 0, y = -2; r < 7; r++) { const h = 3.4 + 1.2 * roll(r, 91); let x = -7.1; for (let k = 0; x < 6.4; k++) { const w = Math.min(7.1 - x, 3.6 + 3 * roll(r, 93 + k)); if (!(r === 6 && k > 0) && !(r === 5 && k === 2)) m.box(x + 0.15, y, -0.7 - 0.9 * roll(r, 97 + k), x + w - 0.15, y + h - 0.25, 1, { ...T(0.34 + 0.2 * roll(r, 101 + k), { id: m.id() }), skip: 'fd' }); x += w; } y += h; }
  { const sid = m.id(), n = 9, P = (r, a, y) => [Math.cos(a) * r * 1.25 + 1, y, -Math.sin(a) * r]; for (let k = 0; k < n; k++) { const a = k / n * Math.PI, b = (k + 1) / n * Math.PI; for (const [r0, y0, r1, y1] of [[0.4, 9.5, 5, 3.4], [5, 3.4, 11, -1.2]]) m.quad(P(r1, a, y1), P(r1, b, y1), P(r0, b, y0), P(r0, a, y0), { tone: 0.8, code: C.GROUND, emis: 0, id: sid }); } }
  m.pop();
}
// обломки у подножия: блоки, кусок обода
function rubble(m, g) {
  for (const [x, z, w, h, d, a, t] of [[-55, 4, 9, 6, 7, 0.4, 0.2], [-60, -10, 11, 7, 8, -0.5, -0.15], [-53, -20, 8, 5, 9, 0.2, 0.1], [-66, 8, 6, 4.5, 5, 0.9, 0.3], [-46, 15, 6.5, 4, 5, -0.3, 0.12]]) { m.push().move(x, g(x, z) - 1.4, z).rotY(a).rotZ(t); m.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, T(0.5)); m.pop(); }
}

// ── УПАВШЕЕ ── второе колесо лежит лицом вверх поперёк дороги: сорвалось со стены, ось обломана, на её месте дыра. Дорога идёт через середину; встал в неё — и стрелка у этих часов есть
export const LIE = { X: 31, Z: 50, Y: 3.9, A: 0.16, PIT: 0.9, HOLE: 2.7 };
const lieUV = (x, z) => { const a = x - LIE.X, b = LIE.Z - z, c = Math.cos(LIE.A), q = Math.sin(LIE.A); return [c * a + q * b, c * b - q * a]; }, inLie = (x, z) => (x - LIE.X) ** 2 + (z - LIE.Z) ** 2 <= WH.R * WH.R;
export function buildFallen(m) {
  const { R, RI } = WH, D = LIE.PIT, N = 40, B = 0.9, SUN = T(0.92, { emis: 0 }), CUT = T(0.13), lost = k => k >= 24 && k < 30; m.push().move(LIE.X, LIE.Y, LIE.Z).rotX(-Math.PI / 2).rotZ(LIE.A);
  // обод: шесть долей отломились, съехали и осели
  const part = on => { const id = [0, 1, 2, 3, 4, 5, 6].map(() => m.id()), Qd = (r0, r1, k, z0, z1, o) => { const p = k / N * TAU, q = (k + 1) / N * TAU; m.quad(P2(r0, q, z0), P2(r0, p, z0), P2(r1, p, z1), P2(r1, q, z1), o); };
    for (let k = 0; k < N; k++) { if (lost(k) !== on) continue; Qd(RI, 16.6, k, 0, 0, { ...SUN, id: id[0] }); Qd(16.6, 17.5, k, -0.35, -0.35, { ...CUT, id: id[1] }); Qd(17.5, 17.85, k, 0, 0, { ...SUN, id: id[2] }); Qd(17.85, 19.75, k, -0.3, -0.3, { ...CUT, id: id[3] }); Qd(19.75, 20.15, k, 0, 0, { ...SUN, id: id[4] }); Qd(20.15, R, k, -0.05, -0.35, { ...SUN, id: id[5] }); Qd(R, R, k, -0.35, -6, T(0.42, { id: id[6] })); Qd(RI, RI, k, -D, 0, { ...CUT, id: id[1] }); }
    { const o = { ...SUN, id: m.id() }; for (let k = 0; k < N; k++) if (lost(k) === on) { const a = (k + 0.5) / N * TAU; disc(m, Math.sin(a) * 17.05, Math.cos(a) * 17.05, 0.46, -0.3, 4, o, 0.35, a); } }
    for (let k = 0; k < 20; k++) { if (lost(k * 2) !== on) continue; const a = (k + 0.5) / 20 * TAU, rid = m.id(), o = { ...SUN, id: rid }, cx = Math.sin(a) * 18.8, cy = Math.cos(a) * 18.8, S = (r, i) => [cx + Math.sin(i / 7 * TAU) * r, cy + Math.cos(i / 7 * TAU) * r, -0.12]; for (let i = 0; i < 7; i++) m.quad(S(0.55, i + 1), S(0.55, i), S(0.88, i), S(0.88, i + 1), o); if (k % 2) disc(m, cx, cy, 0.3, -0.12, 5, o); } };
  part(false); m.push().move(-1.5, -1.9, -0.9).rotZ(-0.045).rotY(0.05); part(true); m.pop();
  disc(m, 0, 0, RI + 0.2, -D, 24, { tone: 0.66, code: C.GROUND, emis: 0, id: m.id() });                                                  // между спиц — песок: море рядом, храм веками стоял в дюнах
  for (let k = 0; k < 8; k++) { m.push().rotZ(-k / 8 * TAU); const id = m.id(), side = { ...CUT, id }, L = [4.8, 6.2, 7.6, 10.4, 13.2, 14.8, 16.4]; for (let i = 0; i < 6; i++) { if (k === 5 && i === 4) continue; const [p, q] = [L[i], L[i + 1]], wa = broadW(p) * B, wb = broadW(q) * B; m.quad([-wa, p, 0], [wa, p, 0], [wb, q, 0], [-wb, q, 0], { ...SUN, id }); m.quad([wa, p, 0], [wa, p, -D], [wb, q, -D], [wb, q, 0], side); m.quad([-wa, p, -D], [-wa, p, 0], [-wb, q, 0], [-wb, q, -D], side); }
    { const y = 10.4, rid = m.id(); for (let i = 0; i < 10; i++) { const q = (r, t, h) => [Math.sin(t / 10 * TAU) * r, y + Math.cos(t / 10 * TAU) * r, h]; m.quad(q(1.6, i + 1, 0.35), q(1.6, i, 0.35), q(2.1, i, 0.1), q(2.1, i + 1, 0.1), { ...SUN, id: rid }); } disc(m, 0, y, 1.6, 0.2, 10, T(0.04, { id: rid })); m.push().move(0, y, 0.28).rotZ(k / 8 * TAU); MARKS[(k + 3) % 8](m, { ...SUN, id: rid }); m.pop(); } m.pop();
    m.push().rotZ(-(k + 0.5) / 8 * TAU); { const id2 = m.id(), o = { ...SUN, id: id2 }; m.quad([-0.24, 4.8, -0.7], [0.24, 4.8, -0.7], [0.24, 16.4, -0.7], [-0.24, 16.4, -0.7], { ...T(0.5), id: id2 }); for (let i = 0; i < 7; i++) { const y = 5.9 + i * 1.55; disc(m, 0, y, 0.62, -0.5, 6, o, 0.35); m.quad([-0.72, y + 0.68, -0.35], [0.72, y + 0.68, -0.35], [0.72, y + 0.94, -0.35], [-0.72, y + 0.94, -0.35], o); } } m.pop(); }
  // ступица: лепестки, а в середине — дыра с рваным краем
  { const n = 16, h = LIE.HOLE, id = m.id(), rag = k => h + 0.35 * (roll(k % n, 131) - 0.5), S = (r, k, z) => { const a = k / n * TAU; return [Math.sin(a) * r, Math.cos(a) * r, z]; }; for (let k = 0; k < n; k++) { m.quad(S(rag(k + 1), k + 1, -0.1), S(rag(k), k, -0.1), S(5.2, k, -0.1), S(5.2, k + 1, -0.1), { ...CUT, id }); m.quad(S(rag(k), k, -0.1), S(rag(k + 1), k + 1, -0.1), S(rag(k + 1) * 0.92, k + 1, -1.6), S(rag(k) * 0.92, k, -1.6), T(0.4, { id: m.id() })); m.push().rotZ(-k / n * TAU); m.poly([[-0.36, 3.15, 0.05], [0.36, 3.15, 0.05], [0.8, 4.2, 0.3], [0.5, 4.8, 0.24], [0, 5.12, 0.1], [-0.5, 4.8, 0.24], [-0.8, 4.2, 0.3]], { ...SUN, id: m.id() }); m.pop(); } disc(m, 0, 0, h, -1.6, 14, T(0.09, { id: m.id() })); const sid = m.id(); for (const [x, y, r] of [[-0.9, 0.5, 0.9], [0.8, -0.7, 1.1], [0.3, 1.2, 0.6]]) disc(m, x, y, r, -1.55, 5, T(0.5, { id: sid }), 0.45, x); }
  m.pop();
  // сама ось — рядом: обломилась и откатилась к краю
  m.push().move(60, 1.9, 59).rotY(0.75).rotX(Math.PI / 2); m.lathe([[1.5, -4.4], [WH.AX, -3.6], [WH.AX, 2.6]], 12, { smooth: true, ...T(0.72, { id: m.id() }), cap: 'd' }); m.lathe([[1.85, 2.6], [2.25, 2.8], [2.25, 3.9], [2.0, 4.1]], 12, { ...T(0.85), id: m.id(), cap: 'u' }); { const cid = m.id(); m.push().rotX(-Math.PI / 2); m.pop(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, S = (r, d) => [Math.sin(a + d) * r, 4.16, Math.cos(a + d) * r]; m.poly([S(0.6, -0.25), S(0.6, 0.25), S(1.2, 0.26), S(1.7, 0), S(1.2, -0.26)], T(0.05, { id: cid })); } } m.pop();
  return m;
}

// ── ДВОР ── терраса перед стеной кончается уступом; по нему с дороги к храму идёт лестница наискось, и сама дорога переходит двор по плитам. Стоит странник на камне — на нём и тень; за край плит она не выходит
export const YP = 2, STEP = { O: [-17, 60], N: 5, D: 4, W: 16, RISE: 2.2 };                  // O — низ лестницы, вверх — на северо-восток; N ступеней по D, верхняя — двор
const Q = Math.SQRT1_2, sOf = (x, z) => (x - STEP.O[0] - z + STEP.O[1]) * Q, wOf = (x, z) => (x - STEP.O[0] + z - STEP.O[1]) * Q, xz = (s, w) => [STEP.O[0] + (s + w) * Q, STEP.O[1] + (w - s) * Q], stepY = k => YP - STEP.RISE * (STEP.N - k);
const COURT = [-27.5, 59, 7, 63], ROWZ = [7, 15.4, 24.3, 32.2, 41.5, 49.6, 57, 63];
let SLABS = null;
// плиты: ряды вразбежку, край — по уступу; где земля выше камня — плиты нет, занесло. g — земля
function slabs(g) {
  const out = []; for (let r = 0; r < ROWZ.length - 1; r++) { const c = ROWZ[r], d = ROWZ[r + 1]; for (let x = COURT[0] - 7 * roll(r, 2), k = 0; x < COURT[1]; k++) { const a = x, b = Math.min(COURT[1] - 5 * roll(r, 4), x + 9 + 6 * roll(r, 20 + k)); x = b; if (b - a < 3) break; if (r === ROWZ.length - 2 && roll(r, 60 + k) > 0.72) continue; if ([[a, c], [b, c], [a, d], [b, d]].every(([p, q]) => Math.hypot(p - LIE.X, q - LIE.Z) < 19)) continue; if (Math.max(g(a, c), g(b, c), g(a, d), g(b, d), g((a + b) / 2, (c + d) / 2)) > 2.6) continue;
    let P = [[Math.max(a, COURT[0]), d], [b, d], [b, c], [Math.max(a, COURT[0]), c]]; if (b <= COURT[0]) continue; const O = []; for (let i = 0; i < P.length; i++) { const p = P[i], n = P[(i + 1) % P.length], u = sOf(...p) - STEP.N * STEP.D, v = sOf(...n) - STEP.N * STEP.D; if (u >= 0) O.push(p); if (u * v < 0) { const t = u / (u - v); O.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); } } if (O.length > 2) out.push({ P: O, x0: Math.max(a, COURT[0]), x1: b, z0: c, z1: d, t: 0.62 + 0.2 * roll(r, 40 + k) }); } }
  return out;
}
// камень под ногой: двор, ступень или ничего
let BY = null;
const onCourt = (x, z) => { if (!BY || x < COURT[0] || x > COURT[1] || z < COURT[2] || z > COURT[3]) return false; let r = 0; while (r < BY.length - 1 && z > ROWZ[r + 1]) r++; for (const [a, b] of BY[r]) if (x >= a && x <= b) return true; return false; };
export function floorOf(x, z) { if (inLie(x, z)) return LIE.Y; const s = sOf(x, z); if (s < 0) return undefined; if (s < STEP.N * STEP.D) return Math.abs(wOf(x, z)) <= STEP.W ? stepY(Math.floor(s / STEP.D)) : undefined; return onCourt(x, z) ? YP : undefined; }
function yard(m, g) {
  SLABS = slabs(g); BY = ROWZ.slice(0, -1).map(c => SLABS.filter(q => q.z0 === c).map(q => [q.x0, q.x1])); const inset = (P, e) => { const cx = P.reduce((q, p) => q + p[0], 0) / P.length, cz = P.reduce((q, p) => q + p[1], 0) / P.length; return P.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz) || 1; return [x - (x - cx) / d * e, z - (z - cz) / d * e]; }); };
  for (const q of SLABS) { const id = m.id(), P = inset(q.P, 0.28); m.poly(P.map(([x, z]) => [x, YP, z]), T(q.t, { id })); P.forEach((p, k) => { const n = P[(k + 1) % P.length], edge = Math.abs(sOf(...p) - STEP.N * STEP.D) < 1.2 && Math.abs(sOf(...n) - STEP.N * STEP.D) < 1.2, low = Math.min(g(...p), g(...n)) - 1.5; m.quad([p[0], edge ? low : Math.max(low, YP - 2.4), p[1]], [n[0], edge ? low : Math.max(low, YP - 2.4), n[1]], [n[0], YP, n[1]], [p[0], YP, p[1]], T(0.44, { id: edge ? m.id() : id })); }); }
  // лестница: каждая ступень — из трёх камней
  for (let k = 0; k < STEP.N; k++) { const y = stepY(k), s0 = k * STEP.D, s1 = s0 + STEP.D + 0.4, C = [-STEP.W, -5 + 3 * roll(k, 71), 6 + 3 * roll(k, 72), STEP.W]; for (let i = 0; i < 3; i++) { const id = m.id(), o = T(0.66 + 0.16 * roll(k, 80 + i), { id }), A = (s, w, h) => { const [x, z] = xz(s, w); return [x, h, z]; }, w0 = C[i] + 0.12, w1 = C[i + 1] - 0.12; m.quad(A(s0, w0, y), A(s0, w1, y), A(s1, w1, y), A(s1, w0, y), o); m.quad(A(s0, w0, y - 6), A(s0, w1, y - 6), A(s0, w1, y), A(s0, w0, y), T(0.5, { id })); if (i === 0) m.quad(A(s1, w0, y - 6), A(s0, w0, y - 6), A(s0, w0, y), A(s1, w0, y), T(0.4, { id })); if (i === 2) m.quad(A(s0, w1, y - 6), A(s1, w1, y - 6), A(s1, w1, y), A(s0, w1, y), T(0.4, { id })); } }
}

// ── СВЕТ ── то же солнце, что в небе (main.js skyLight): d — на единицу высоты вверх столько на восток и на юг; k — его сила. Луна светит в спину храма, с северо-востока, и двор ночью в тени стены
export function sunOf(p) { const s = skyAt(p); if (!s.sun) return null; const q = shadowAt(p); return { x: -q.dx, z: -q.dy, k: smooth(s.sun.elev / 0.12) }; }
// у лежащего колеса тень знает, где спица, а где дно; ногам это всё равно
const flatOf = (x, z) => { if (!inLie(x, z)) return floorOf(x, z); const [u, v] = lieUV(x, z), r = Math.hypot(u, v); if (r < LIE.HOLE) return LIE.Y - 1.6; return wheelZ(u, v) >= WH.ZF - 0.75 ? LIE.Y : LIE.Y - LIE.PIT; };
// плоскости, на которые ложится тень: ступени стены от лица вглубь, двор и ступени лестницы сверху вниз, лбы ступеней. n — куда смотрит, c — где стоит
const LIFT = 0.16, WALLS = [...new Set([WH.ZF + 0.56, WH.ZF + 0.5, WH.ZF, WH.ZF - 0.7, ...ROWS_Y.map(r => r[2]), WH.ZR])].sort((a, b) => b - a).map(c => ({ n: [0, 0, 1], c, bright: c >= WH.ZF - 0.75 }));
const FLATS = [LIE.Y, LIE.Y - LIE.PIT, LIE.Y - 1.6, YP, ...Array.from({ length: STEP.N }, (_, k) => stepY(STEP.N - 1 - k))].sort((a, b) => b - a).map(c => ({ n: [0, 1, 0], c })), LIPS = Array.from({ length: STEP.N + 1 }, (_, k) => ({ n: [-Q, 0, Q], c: -k * STEP.D - Q * (STEP.O[0] - STEP.O[1]), y: stepY(k) }));
// луч от точки прочь от солнца: первая плоскость с камнем либо null — мимо
export function landOf(x, y, z, S) {
  let best = null, at = 1e9;
  for (const q of FLATS) { const t = y - q.c; if (t < 0) continue; if (flatOf(x - S.x * t, z - S.z * t) === q.c) { best = q; at = t; break; } }
  const v = Q * (S.z - S.x); if (v > 1e-4 && sOf(x, z) < STEP.N * STEP.D) for (const q of LIPS) { const t = (Q * (z - x) - q.c) / v; if (t < 0 || t >= at) continue; const h = y - t; if (h < q.y && h > q.y - STEP.RISE && Math.abs(wOf(x - S.x * t, z - S.z * t)) <= STEP.W) { best = q; at = t; } }
  // вошёл в бок уступа (ступица, медальон) — тень лежит на плоскости перед ним: иначе стрелка рвалась бы между ступицей и ободом
  let was = null; if (z - S.z * at < WALLS[0].c) for (const q of WALLS) { const t = (z - q.c) / S.z; if (t < 0) continue; if (t >= at) break; const h = stoneZ(x - S.x * t, y - t); if (h !== null && Math.abs(h - q.c) < 0.02) { best = q; break; } if (h !== null && h > q.c && was) { best = was; break; } was = q; }
  return best;
}
// ── ЗЕМЛЯ ВОКРУГ ── за край камня тень не обрывается, а тает: в FADE единицах от плит её нет. Высоты и дали до камня — сеткой, один раз на сборку
const EARTH = { X: -66, Z: -4, ST: 2, NX: 96, NZ: 62, FADE: 24, h: null, d: null, tone: 0.4 };
function survey(g) {
  const { X, Z, ST, NX, NZ } = EARTH, h = EARTH.h = new Float32Array(NX * NZ), d = EARTH.d = new Float32Array(NX * NZ); EARTH.tone = g.tone ?? 0.4;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X + i * ST, z = Z + j * ST; h[j * NX + i] = g(x, z); d[j * NX + i] = floorOf(x, z) !== undefined ? 0 : 99; }
  const go = (j, i, a, b, c) => { const y = j + a, x = i + b; if (y >= 0 && y < NZ && x >= 0 && x < NX) d[j * NX + i] = Math.min(d[j * NX + i], d[y * NX + x] + c); };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { go(j, i, -1, 0, ST); go(j, i, 0, -1, ST); go(j, i, -1, -1, ST * 1.41); go(j, i, -1, 1, ST * 1.41); } for (let j = NZ - 1; j >= 0; j--) for (let i = NX - 1; i >= 0; i--) { go(j, i, 1, 0, ST); go(j, i, 0, 1, ST); go(j, i, 1, 1, ST * 1.41); go(j, i, 1, -1, ST * 1.41); }
}
const grid = (F, x, z) => { const { X, Z, ST, NX, NZ } = EARTH, a = cl((x - X) / ST, 0, NX - 1.001), b = cl((z - Z) / ST, 0, NZ - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * NX + i; return (F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + NX] * (1 - u) + F[k + NX + 1] * u) * v; };
// где луч войдёт в землю
function soil(x, y, z, S) { let t = Math.max(0, y - 11.6), was = t; while (t < 48 && y - t > grid(EARTH.h, x - S.x * t, z - S.z * t)) { was = t; t += 1.2; } let a = was, b = t; for (let i = 0; i < 4; i++) { const c = (a + b) / 2; if (y - c > grid(EARTH.h, x - S.x * c, z - S.z * c)) a = c; else b = c; } const X = x - S.x * b, Z = z - S.z * b; return [X, grid(EARTH.h, X, Z) + 0.22, Z]; }
// тень плоского силуэта: rows — [низ, верх, куски внизу, куски вверху] поперёк луча; at(s, h) — точка силуэта. Где камень меняет плоскость, строка делится пополам, пока перегиб не станет тоньше черты
function cast(put2, rows, at, S, step, earth = null) {
  const put = (p, q) => { const [a, b, c] = q.n, t = (a * p[0] + b * p[1] + c * p[2] - q.c - (q.c === LIE.Y ? 0.44 : LIFT)) / (a * S.x + b + c * S.z); return [p[0] - S.x * t, p[1] - t, p[2] - S.z * t]; };
  const piece = (h0, h1, A, B, n, deep) => {                                              // A, B — [от, до] на низу и на верху
    const at2 = (u, h) => { const k = (h - A.h) / (B.h - A.h || 1), l = mix(A.q[0], B.q[0], k), r = mix(A.q[1], B.q[1], k); return at(l + (r - l) * u, h); }, hit = (u, h) => { const p = at2(u, h); return landOf(p[0], p[1], p[2], S); }, e = (h1 - h0) * 0.04, U = [];
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = hit(u, h0 + e), q = hit(u, h1 - e); if (p !== q && deep > 0) { const c = (h0 + h1) / 2; piece(h0, c, A, B, n, deep - 1); piece(c, h1, A, B, n, deep - 1); return; } U.push(p === q ? p : hit(u, (h0 + h1) / 2)); }
    for (let i = 0; i < n;) { const q = U[i]; let j = i + 1; while (j < n && U[j] === q) j++;
      if (q) put2([put(at2(i / n, h0), q), put(at2(j / n, h0), q), put(at2(j / n, h1), q), put(at2(i / n, h1), q)], q.bright);
      else if (earth) { const G = (u, h) => { const p = at2(u, h); return soil(p[0], p[1], p[2], S); }, w = Math.max(1, Math.ceil((j - i) / 3)); let a = G(i / n, h0), b = G(i / n, h1); for (let k = 1; k <= w; k++) { const u = (i + (j - i) * k / w) / n, c = G(u, h0), d = G(u, h1), f = grid(EARTH.d, (a[0] + d[0]) / 2, (a[2] + d[2]) / 2) / EARTH.FADE; if (f < 1) earth([a, c, d, b], f); a = c; b = d; } }
      i = j; }
  };
  for (const [h0, h1, L, H] of rows) if (L.length === H.length) L.forEach((q, i) => { const w = Math.max(q[1] - q[0], H[i][1] - H[i][0]); piece(h0, h1, { h: h0, q }, { h: h1, q: H[i] }, Math.max(1, Math.round(w / step)), 3); });
}
// стрелка: тень оси. Силуэт — полоса вдоль оси; лежит она на лице колеса, а где камня нет — на дне
let HAND = null;
function axle(m, S, o) {
  if (!HAND || Math.abs(HAND.x - S.x) + Math.abs(HAND.z - S.z) > 0.004) { HAND = { x: S.x, z: S.z, L: [] }; hand((P, b) => HAND.L.push([P, b]), S); }
  for (const [P, b] of HAND.L) m.poly(P, b ? o.hi : o.lo);
}
function hand(put, S) {
  const e = Math.hypot(S.x, 1), ux = 1 / e, uy = -S.x / e, z = WH.ZF, L = WH.L, at = (s, h) => [ux * s, WH.CY + uy * s, z + h];                                                        // поперёк луча в плоскости колеса
  const rows = [], N = 16; for (let i = 0; i < N; i++) { const h0 = 0.6 + (L - 0.6) * i / N, h1 = 0.6 + (L - 0.6) * (i + 1) / N, w = (h0 + h1) / 2 > L - 1.5 ? 2.25 : WH.AX; rows.push([h0, h1, [[-w, w]], [[-w, w]]]); }
  // конец круглый
  for (let i = 0; i < 4; i++) { const q0 = i / 4 * 2.1, q1 = (i + 1) / 4 * 2.1, k = S.z / e, W = q => Math.sqrt(Math.max(0.01, 2.1 ** 2 - q * q)); rows.push([L + q0 * k, L + q1 * k, [[-W(q0), W(q0)]], [[-W(q1), W(q1)]]]); }
  cast(put, rows, at, S, 0.5);
}
// вторая стрелка: странник. Крой — тот же, что в луче у ниши (road_e9_light.js manSpans)
const TIP = 27.1;                                                                           // острый верх капюшона
function walker(m, S, B, o) {
  const l = Math.hypot(S.x, S.z), px = S.z / l, pz = -S.x / l, c = Math.abs(B.fx * S.x + B.fz * S.z) / l, s = (B.fx * px + B.fz * pz), rows = [], D = 1.05, at = h => manSpans(h, c, s, B.ph, B.amp); for (let h = 0; h < TIP; h += D) { const e = Math.min(TIP, h + D), p = at(h + 0.02), q = at(e - 0.02); if (e >= TIP && p.length) { const [a, b] = p[0]; rows.push([h, e, [[a, b]], [[(a + b) / 2 - 0.05, (a + b) / 2 + 0.05]]]); } else if (p.length && p.length === q.length) rows.push([h, e, p, q]); else { const n = at((h + e) / 2); if (n.length) rows.push([h, e, n, n]); } }
  cast((P, b) => m.poly(P, b ? o.hi : o.lo), rows, (u, h) => [B.x + px * u, B.y + h, B.z + pz * u], S, 0.8, EARTH.h && !B.burnt ? (P, f) => m.poly(P, { ...o.lo, tone: EARTH.tone * smooth(f) }) : null);
}
// циферблат: взошло солнце — дно между спиц светлеет, и стрелка на нём видна вся, от ступицы до обода; ушло — темнеет, и часов нет
function floorLit(m, k) { const id = m.id(), n = 24, o = T(0.27 + 0.05 * Math.min(1, k * 4), { emis: 0.4 * k, id }), z = WH.ZR + 0.06, P = a => [Math.sin(a) * 16.3, WH.CY + Math.cos(a) * 16.3, z]; for (let i = 0; i < n; i++) m.tri(P((i + 1) / n * TAU), P(i / n * TAU), [0, WH.CY, z], o); }
const shade = (m, k, grey = 0) => ({ lo: { tone: 0, code: C.GROUND, emis: 0.003 + (1 - k) * (0.2 + 0.5 * grey), id: m.id() }, hi: T(0.95, { emis: GLOW - 0.5 * k, id: m.id() }) });
// кто стоит на камне и куда идёт: шаг тени — от хода самого странника. fx, fz — куда смотрит, не известно — куда шёл
function stride(mem, dt, v) { mem.amp = (mem.amp || 0) + (cl(v / 40) - (mem.amp || 0)) * Math.min(1, dt * 6); mem.ph = ((mem.ph || 0) + dt * v * 0.115) % TAU; }
function hands(m, S, k, grey, B, g) {
  if (S.k * k < 0.05) return; floorLit(m, S.k * k); const o = shade(m, k, grey); axle(m, S, o);
  if (B && B.x > -110 && B.x < 90 && B.z > 5 && B.z < 110) walker(m, S, { ...B, y: floorOf(B.x, B.z) ?? g(B.x, B.z) }, o);
}
export function liveDial(m, tk, E, g, mem) {
  const dt = mem.tk === undefined ? 0 : cl((tk - mem.tk) / 60, 0, 0.1), S = sunOf(E.phase), n = Math.hypot(E.fx || 0, E.fz || 0) || 1; mem.tk = tk; stride(mem, dt, E.vel || 0);
  if (S) hands(m, S, cl(E.sky ? E.sky.sun / (0.75 * S.k || 1) : AIR.clear), (E.sky && E.sky.grey) || 0, { x: E.x, z: E.z, fx: (E.fx || 0) / n, fz: (E.fz || 0) / n, ph: mem.ph, amp: mem.amp }, g);
}
// кольцо сгорело: живого в нём не держат, а тени живым и не были. Час говорит немой огонь (lamps), место странника — пол под ним (floor)
// Огонь прошёл — на плиты легла зола, а гладкие кольца обода отчистил ветер: на саже тени не видно
const FOOT = { x: 0, z: 0, n: 0 }, AFTER = { n: 0 }, HOTAT = burnAt(...WH.AT); let hour = null;
function ashes(m, k, day) {
  const o = { tone: 0.62 * k, code: C.GROUND, emis: 0, id: m.id() }, rim = { ...T(0.27, { emis: 0.05 + 0.4 * k * day }), id: m.id() }, y = YP + 0.09, z = WH.ZF + 0.1;
  for (const q of SLABS || []) { const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2; m.poly(q.P.map(([a, b]) => [cx + (a - cx) * 0.93, y, cz + (b - cz) * 0.93]), o); }
  for (let i = 0; i < STEP.N; i++) { const s0 = i * STEP.D + 0.3, s1 = s0 + STEP.D - 0.3, w = STEP.W - 0.8, A = (s, v) => { const [x, c] = xz(s, v); return [x, stepY(i) + 0.09, c]; }; m.quad(A(s0, -w), A(s0, w), A(s1, w), A(s1, -w), o); }
  m.push().move(LIE.X, LIE.Y + 0.42, LIE.Z).rotX(-Math.PI / 2).rotZ(LIE.A); band(m, 16.4, 20.6, 0, o, 36); for (let i = 0; i < 8; i++) { m.push().rotZ(-i / 8 * TAU); for (const [a, b] of [[5, 7.6], [7.6, 10.4], [10.4, 13.2], [13.2, 16.4]]) { const p = broadW(a) * 0.8, q = broadW(b) * 0.8; m.quad([-p, a, 0], [p, a, 0], [q, b, 0], [-q, b, 0], o); } m.pop(); } m.pop();
  m.push().move(0, WH.CY, 0); band(m, WH.RI, 16.6, z, rim, 36); band(m, 17.5, 17.85, z, rim, 36); band(m, 19.75, WH.R, z - 0.1, rim, 36, z - 0.3); m.pop();
}
export function flowDial(m, g) {
  const S = hour === null ? null : sunOf(hour), M = AFTER, dt = cl(AIR.t - (M.t ?? AIR.t), 0, 0.1), far = M.x !== undefined && Math.hypot(FOOT.x - M.x, FOOT.z - M.z) > 25, here = FOOT.n !== M.n && !(far && !M.far); M.far = far; M.t = AIR.t; M.n = FOOT.n;                                                                          // пол спрашивает не только странник: один далёкий ответ — не он
  if (far && here) M.x = undefined;
  if (here) { const dx = FOOT.x - (M.x ?? FOOT.x), dz = FOOT.z - (M.z ?? FOOT.z), d = Math.hypot(dx, dz); if (d > 0.02 && d < 20) { M.fx = dx / d; M.fz = dz / d; } stride(M, dt, dt > 0 && d < 20 ? d / dt : 0); M.x = FOOT.x; M.z = FOOT.z; }
  const ash = smooth((burnNow() - HOTAT - 70) / 60); if (ash > 0.02) ashes(m, ash, S ? S.k * AIR.clear : 0);
  if (S) hands(m, S, AIR.clear * (1 - cl(AIR.noon * 2)), 0, here ? { x: FOOT.x, z: FOOT.z, fx: M.fx ?? 0, fz: M.fz ?? -1, ph: M.ph, amp: M.amp, burnt: true } : null, g);   // за краем камня — гарь: на чёрной земле тени нет
}
export function buildTemple(m, g, o = {}) { plinth(m); carving(m); walled(m); buildWheel(m); rubble(m, g); yard(m, g); survey(g); return m; }
export function buildHorse(m) { horse(m); return m; }

const own = d => (d < 260 ? 0 : d < 900 ? 15 : 90);
export const ROWS = [
  ['path_dial', WH.AT, { stone: true }, buildTemple, 1, [0, 0], [[-52, 54, -29, 11.6], [-7, 19, -32, -28], [0, 12, 7.5]], [-62, 90, -44, 74], { live: liveDial, lives: [], own, flow: flowDial, step: 'stone', view: [96, 0], clears: [[-70, 112, -84, -44]],
    floor: (x, z) => { FOOT.x = x; FOOT.z = z; FOOT.n++; return floorOf(x, z); }, floorBox: [-110, 90, 5, 110], lamps: [{ x: 0, y: 24, z: 0, r: 1, k: 0, dot: false, at: () => ({ x: 0, y: 24, z: 0, k: 0 }), stop: p => (hour = p) }] }],
  ['path_dial_fallen', WH.AT, { stone: true, of: 'path_dial' }, buildFallen, 1, [0, 0], [], null, {}],
  ['path_dial_horse', WH.AT, { stone: true, of: 'path_dial' }, buildHorse, 1, [0, 0], [[36, 86, -17, 6]], null, {}],
];
export const KEYS = [];
