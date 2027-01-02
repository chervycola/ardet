// ═══════════════════════════════════════
// ЖИВОЕ НА СЦЕНЕ — как выглядит всё, что в Театре Теней движется: шестеро людей, пальто на крючке, пустой стул, чашка, чайник, звонок, дым (weave/THEATER_2027-01-01.md).
// Каждый рисуется по кадру спектакля Q (playact.js): там — поза и что в руках, здесь — одежда и вещь. Места — theater.js, люди — actors.js.
//   сидит — пальто на нём, ворот поднят: он в нём и сидит; горит — кепка, пальто с поясом, из кармана дым, по краю тлеет, руки греет о себя; смеётся — колпак о трёх рогах, книга учёта
//   (его двойник у костра — jester.js); молчит — шляпа, спина с хлястиком; с фонарём — фуражка и пелерина (пелерина за кулисой — garments.js cape); в зале — один, моргает.
// Тёплое пятно одно — стекло фонаря. Тлеет киноварью: это не свет. Дым и пар — растром, без контура.
// Чистая форма: часы (tk — шаги мира) и кадр приходят снаружи.
// ═══════════════════════════════════════
import { rig, turn, onBody, coatForm, lapForm, sleeveForm, handForm, legForm, skullForm, HATS, HANG, INK, stand, seated } from './actors.js';
import { TH, K, DOOR, COAT, DESK, HALL, onStage, spotYaw, rowTop, chairForm, kettleForm, cupForm, spline } from './theater.js';
import { inWorld, KETTLE_AT } from './playact.js';
import { C } from './mesh.js';
import { PAINT, skin, bars, rule } from './ink.js';
import { setType } from './type.js';
import { hh, TAU, T, BONE, BONE_D, NIGHT, CANDLE, FLAME, RED_S, WOOD } from './inks.js';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
// мягкий шум по времени: между узлами — плавно
export const soft = (t, seed) => { const i = Math.floor(t), f = sm(t - i); return mix(hh(i, seed, 3), hh(i + 1, seed, 3), f); };
const headOn = (m, J, fn) => { const P = J.P; m.push().move(...J.head).rotY(P.pel + P.tw + P.hy).rotX(P.lean + P.hunch * 0.42 + P.hp).rotZ(P.side * 0.5 + P.hr); fn(); m.pop(); };
// поставить человека: место сцены, шаг с него (at: вправо-вперёд в его осях) и поворот
const place = (m, id, P, y = TH.TOP) => { onStage(m, id, y); if (P.at) m.move(P.at[0], P.at[1] || 0, P.at[2]); if (P.face) m.rotY(P.face); };
const hands = (m, J, ink, near) => { for (const a of J.arms) handForm(m, a.W, a.f, a.n, a.d, a.c, ink, 1, near, a.fc); };
const legs = (m, J, near, o) => { for (const L of J.legs) legForm(m, L, { near, ...o }); };
const sleeves = (m, J, near, o) => { for (const a of J.arms) sleeveForm(m, a, { near, ...o }); };
// точка в кулаке: чуть дальше запястья, у ладони
export const grip = a => add(a.W, add(mul(a.f, 1.35), mul(a.n, 0.45)));

// ── СИДИТ ──
function sitForm(m, Q, near) {
  const P = Q.sit, J = rig(P), ink = { ...INK.WOOL, tone: 0.19 }; place(m, 'sit', P); legs(m, J, near, { ink: INK.LEG }); if (P.sit) { coatForm(m, J, { noskirt: true, girth: 1.1, collar: 'up', seed: 2, ink, near, buttons: [0.3, 0.5] }); lapForm(m, J, { girth: 1.1, seed: 2, ink, hem: 2.6 }); } else coatForm(m, J, { hem: 3.6, girth: 1.08, collar: 'up', seed: 2, ink, near, buttons: [0.3, 0.5], vent: true, flare: 1.24 });          // встал — и пола с колен ложится подолом
  sleeves(m, J, near, { ink, girth: 1.06 }); hands(m, J, INK.HAND, near);
  headOn(m, J, () => { skullForm(m, near); HATS.thin(m, near); });
  const L = J.arms[1];
  if (Q.letter > 0.02) { const g = grip(L), k = Q.letter, id = m.id(); m.push().move(g[0], g[1] + 0.2, g[2] + 0.2).rotY(-0.25).rotX(-0.5); m.poly([[-1.5, -0.4, 0], [1.5, -0.4, 0], [1.5, -0.4 + 4.0 * k, 0.1], [-1.5, -0.4 + 4.0 * k, 0.1]], { ...BONE, id }); m.poly([[-1.5, -0.4 + 4.0 * k, 0.04], [1.5, -0.4 + 4.0 * k, 0.04], [1.5, -0.4, -0.06], [-1.5, -0.4, -0.06]], { ...BONE_D, id }); m.pop(); }
  m.pop();
}
// ── ГОРИТ ── край пальто изъеден, по нему ходят угольки: один разгорается, другой гаснет — не чаще раза в секунду
function burnForm(m, Q, near, tk) {
  const P = Q.burn, J = rig(P), ink = INK.CLOTH; place(m, 'burn', P); legs(m, J, near, {}); const E = coatForm(m, J, { hem: 5.6, seed: 4, belt: true, rag: 2.6, near, ink, flare: 1.34, fold: 0.13, tail: P.tail }); sleeves(m, J, near, { ink }); hands(m, J, INK.HAND, near);
  headOn(m, J, () => { skullForm(m, near); if (!Q.capOff) HATS.cap(m, near); else HATS.thin(m, near); });
  if (Q.capOff) { const g = grip(J.arms[0]); m.push().move(g[0], g[1], g[2]).rotX(0.5 + Q.capOff * 0.9).move(0, -4.2, 0); HATS.cap(m, near); m.pop(); }
  const t = tk / 60, hot = Q.ember ?? 0.55, ink2 = { ...FLAME, id: m.id() };
  const coal = (p, r) => m.push().move(p[0], p[1], p[2]).lathe([[0, -r], [r, 0], [0, r]], 4, { smooth: true, ...ink2 }).pop();
  for (let k = 0; k < E.length; k++) { const q = E[k], n = E[(k + 1) % E.length]; for (const f of near ? [0, 0.5] : [0]) { const v = soft(t * 0.55 + k * 1.7 + f * 9, k + f * 50), on = sm((v - (0.86 - 0.5 * hot)) / 0.18); if (on > 0.05) coal([mix(q[0], n[0], f) * 1.01, mix(q[1], n[1], f) + 0.06, mix(q[2], n[2], f) * 1.01], (0.13 + 0.2 * hh(k, f * 7, 5)) * on * (0.7 + 0.5 * hot)); } }
  { const p = onBody(P, 0.1, [2.45, 0, 1.45]), q = onBody(P, 0.1, [1.5, 0.05, 2.15]), id = m.id(); m.tube([p, q], 0.16, 4, { ...T(0.08), id, cap: true }); for (let i = 0; i < 3; i++) { const v = soft(t * 0.6 + i * 3.1, i + 90); if (v > 0.45 - 0.4 * (Q.smoke ?? 0.5)) coal([mix(p[0], q[0], (i + 0.5) / 3), mix(p[1], q[1], 0.5) + 0.12, mix(p[2], q[2], (i + 0.5) / 3)], 0.13 + 0.06 * v); } }      // щель кармана
  if (Q.box > 0.02) { const g = grip(J.arms[1]); m.push().move(g[0], g[1] + 0.1, g[2]).rotZ(0.3).scale(Q.box); m.box(-0.55, -0.25, -0.85, 0.55, 0.25, 0.85, { ...BONE_D, id: m.id() }); m.pop(); }
  m.pop();
}
// ── СМЕЁТСЯ ── сидит на краю сцены боком к залу: одна нога на досках, другая висит. Рога колпака отстают от смеха на полтакта
const HORN = (() => { const K0 = [[0, 1.0], [0.18, 1.18], [0.5, 0.82], [0.8, 0.44], [1, 0.2]]; return u => { let i = 0; while (i < K0.length - 2 && u > K0[i + 1][0]) i++; const [a, p] = K0[i], [b, q] = K0[i + 1]; return mix(p, q, sm((u - a) / (b - a))); }; })();
const TUNIC = [{ tone: 0.21, code: 0, emis: 0, hatch: 'along' }, { tone: 0.12, code: 0, emis: 0, hatch: 'along' }];
const jing = (m, p, r) => m.push().move(p[0], p[1], p[2]).lathe([[0, -r], [r * 0.8, -r * 0.6], [r, 0.05 * r], [r * 0.7, r * 0.7], [0, r]], 7, { smooth: true, ...BONE }).pop();
function foolHead(m, near, sway) {
  skullForm(m, near); const N = near ? 17 : 11, rows = [[-0.9, 2.5, 2.1, 0.3], [0.1, 1.72, 1.7, 0.45], [1.1, 1.86, 1.86, 0.72], [2.2, 1.95, 1.98, 0.84], [3.2, 1.92, 1.95, 0.74], [3.9, 1.8, 1.82, 0.04], [4.6, 1.45, 1.5, 0.03], [5.2, 0.7, 0.75, 0.02]];
  m.loft(rows.map(([y, rx, rz, gap]) => Array.from({ length: N }, (_, i) => { const a = gap + i / (N - 1) * (TAU - 2 * gap), c = Math.cos(a); return [Math.sin(a) * rx, y, c * rz * (c > 0 ? 0.92 : 1.04)]; })), { ...TUNIC[0], open: true, gores: k => TUNIC[k < (N - 1) / 2 ? 0 : 1] });
  const [sx, sy] = sway, horn = (pts, ink) => { const n = pts.length - 1, L = spline(pts.map((p, i) => { const u = (i / n) ** 2; return [p[0] + sx * u, p[1] + sy * u, p[2]]; }), near ? 3 : 2); m.sweep(L, HORN, near ? 8 : 5, { ...ink, hatch: 'ring', slant: 0.25 }); const e = L[L.length - 1]; jing(m, [e[0], e[1] - 0.35, e[2]], 0.46); };
  horn([[-1.1, 4.3, 0.1], [-2.6, 6.9, 0.4], [-4.9, 7.5, 0.7], [-6.4, 5.9, 0.9], [-6.7, 4.3, 0.9]], TUNIC[1]); horn([[1.1, 4.3, 0.1], [2.5, 7.1, 0.2], [4.7, 8.1, 0.1], [6.3, 6.8, 0.2], [6.9, 5.2, 0.3]], TUNIC[0]); horn([[0, 4.8, -0.8], [0.1, 7.3, -1.9], [0.3, 7.9, -4.0], [0.4, 6.3, -5.7], [0.4, 4.6, -6.0]], TUNIC[1]);
}
// книга учёта: лежит на колене; b — насколько раскрыта, lines — сколько записано. Расчерчена, писать в неё почти нечего
function ledgerForm(m, b, near, flip = 0) {
  const W = 2.5, D = 3.5, cov = T(0.09), half = (s, a) => { m.push().rotZ(s * a); const id = m.id(), x = v => s * v, lo = Math.min(x(0), x(W + 0.15)), hi = Math.max(x(0), x(W + 0.15)); m.box(lo, -0.16, -D - 0.15, hi, 0, D + 0.15, { ...cov, id: m.id() }); m.box(Math.min(x(0.08), x(W)), 0, -D, Math.max(x(0.08), x(W)), 0.42, D, { ...T(0.5), id, skip: 'u' }); m.poly(s > 0 ? [[0.08, 0.43, D], [W, 0.43, D], [W, 0.43, -D], [0.08, 0.43, -D]] : [[-W, 0.43, D], [-0.08, 0.43, D], [-0.08, 0.43, -D], [-W, 0.43, -D]], { ...BONE, id });
    if (near && b > 0.5) { const at = (u, v, n) => [s > 0 ? 2.45 - u : -0.13 - u, 0.45 + n, -D + 0.3 + v], o = { ...PAINT.black, id }; for (let i = 0; i < 11; i++) rule(m, at, { ...PAINT.old, id }, 0.1, 0.5 + i * 0.58, 2.2, 0.5 + i * 0.58, 0.05, 0.01); rule(m, at, o, 1.7, 0.2, 1.7, 6.7, 0.06, 0.012); bars(m, at, o, { x: 0.25, y: 6.3, w: 1.3, rows: s > 0 ? 4 : 8, lead: 0.58, t: 0.12, seed: 31 + s, n: 0.015, justify: false }); } m.pop(); };
  half(-1, 0); half(1, Math.PI * 0.985 * (1 - b)); if (flip > 0) { const a = Math.PI * flip, c = Math.cos(a), s2 = Math.sin(a), id = m.id(); m.poly([[0, 0.5, D], [c * W, 0.5 + s2 * W, D], [c * W, 0.5 + s2 * W, -D], [0, 0.5, -D]], { ...BONE, id }); } m.tube([[0, -0.1, -D - 0.1], [0, -0.1, D + 0.1]], 0.22, 5, cov);
}
function foolLeg(m, L, ink, near, bell) {
  legForm(m, L, { ink, girth: 0.72, near, shoe: { tone: 0.06, code: 0, emis: 0, hatch: 'ring' } }); const c = Math.cos(L.yaw), s = Math.sin(L.yaw), f = [s * Math.cos(L.tip), -Math.sin(L.tip), c * Math.cos(L.tip)], y0 = L.lift, at = (t, h) => [L.W[0] + f[0] * t, y0 + h + f[1] * (t - 2.2), L.W[2] + f[2] * t];
  m.sweep(spline([at(2.2, 0.42), at(3.4, 0.5), at(4.3, 1.1), at(4.3, 2.0), at(3.7, 2.4)], near ? 3 : 2), u => 0.5 - 0.36 * u, 6, { tone: 0.06, code: 0, emis: 0, hatch: 'ring' }); if (bell) { const e = at(3.6, 2.5); jing(m, e, 0.3); }
}
function laughForm(m, Q, near) {
  const P = Q.laugh, J = rig(P); place(m, 'laugh', P); foolLeg(m, J.legs[0], INK.LEG, near, true); foolLeg(m, J.legs[1], { tone: 0.46, code: 0, emis: 0, hatch: 'ring', slant: 0.25 }, near, true);
  coatForm(m, J, { noskirt: true, girth: 0.96, collar: 'none', seed: 9, near, ink: TUNIC[0] });
  // подол зубцами: лежит на досках, у края свисает
  const hip = [P.sway, P.hip, P.back]; for (let k = 0; k < 9; k++) { const a = (k + 0.5) / 9 * TAU, s = Math.sin(a), c = Math.cos(a), low = s < -0.25 ? -2.6 : 0.3, r = 1 + 0.25 * hh(k, 3, 3), ink = TUNIC[k % 2]; if (c > 0.5) continue; m.leaf([[hip[0] + s * 2.3, hip[1] + 1.3, hip[2] + c * 1.7], [hip[0] + s * 3.1, hip[1] + 0.4, hip[2] + c * 2.5], [hip[0] + s * 4.0 * r, Math.max(low, 0.5), hip[2] + c * 3.4 * r], [hip[0] + s * 4.5 * r, low, hip[2] + c * 4.3 * r]], u => 1.15 * (1 - Math.pow(u, 1.6)) + 0.04, [c, 0, -s], [s, 0.5, c], { ...ink, fine: near ? 3 : 1, thin: !near }); }
  sleeves(m, J, near, { ink: TUNIC[1], girth: 0.9 }); hands(m, J, INK.HAND, near);
  // ворот зубцами, на концах бубенцы
  const Rn = J.R; for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, s = Math.sin(a), c = Math.cos(a), at = (r, y, z = 0.8) => add(J.neck, Rn([s * r, y, c * r * z])); const L = [at(1.2, 0.5), at(2.2, 0.0), at(3.1, -1.0, 0.72), at(3.5, -2.2, 0.66)]; m.leaf(L, u => 1.0 * (1 - Math.pow(u, 1.7)) + 0.04, Rn([c, 0, -s]), Rn([s, 0.6, c]), { ...TUNIC[k % 2], fine: near ? 2 : 1, thin: !near }); if (near) jing(m, add(L[3], [0, -0.25, 0]), 0.28); }
  const sh = P.shake || 0, ph = P.shakePh || 0; headOn(m, J, () => foolHead(m, near, [0.9 * sh * Math.sin(ph - 1.1) + (Q.air || 0), 1.3 * sh * Math.sin(ph * 2 - 1.4)]));
  const B = Q.book; m.push().move(B.p[0], B.p[1], B.p[2]).rotY(B.yaw || 0).rotX(B.tilt).rotZ(B.roll || 0); ledgerForm(m, B.open, near, Q.flip || 0); m.pop();
  const R = J.arms[0], g = grip(R); if (!Q.pencilAway) { const q = Q.pencil || [0.15, -0.72, 0.68], a = add(g, mul(q, -1.7)), b = add(g, mul(q, 1.5)); m.tube([a, b], 0.15, 5, T(0.42, { cap: true })); m.tube([b, add(g, mul(q, 2.1))], u => 0.15 - 0.13 * u, 5, { ...NIGHT }); }
  if (Q.strip > 0.02) { const n = 9, id = m.id(), id2 = m.id(), p = i => { const u = i / n * Q.strip; return [B.p[0] - 1.8 - 0.5 * (i % 2), B.p[1] - 0.2 - u * 9.5, B.p[2] + 1.6 + (i % 2 ? 0.8 : -0.2) + u * 0.8]; }; for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); m.poly([[a[0], a[1], a[2] - 1.5], [a[0], a[1], a[2] + 1.5], [b[0], b[1], b[2] + 1.5], [b[0], b[1], b[2] - 1.5]], { ...(i % 2 ? BONE_D : BONE), id: i % 2 ? id : id2 }); } }
  if (Q.keys > 0.02) { const o = T(0.55), c0 = add(g, [0, -0.9, 0.2]), sw = Q.keySway || 0; m.tube(Array.from({ length: 11 }, (_, k) => { const a = k / 10 * TAU; return [c0[0] + Math.sin(a) * 0.9, c0[1] + Math.cos(a) * 0.9, c0[2]]; }), 0.1, 4, o); for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.35 + sw, x = c0[0] + Math.sin(a) * 0.9, y = c0[1] - Math.cos(a) * 0.9; m.tube([[x, y, c0[2]], [x + Math.sin(a * 0.7) * 2.1, y - 2.1, c0[2] + 0.1 * i]], 0.13, 4, { ...o, id: m.id() }); m.box(x + Math.sin(a * 0.7) * 1.8 - 0.05, y - 2.05, c0[2] - 0.05, x + Math.sin(a * 0.7) * 1.8 + 0.5, y - 1.6, c0[2] + 0.12, { ...o, id: m.id() }); } }
  m.pop();
}
// ── МОЛЧИТ ── спиной
function muteForm(m, Q, near) {
  const P = Q.mute, J = rig(P); place(m, 'mute', P); legs(m, J, near, {}); coatForm(m, J, { hem: 3.0, seed: 6, vent: true, near, ink: { ...INK.CLOTH, tone: 0.21 }, flare: 1.22, tail: P.tail }); sleeves(m, J, near, { ink: { ...INK.CLOTH, tone: 0.21 } }); hands(m, J, INK.HAND, near); headOn(m, J, () => { skullForm(m, near); HATS.brim(m, near); }); m.pop();
}
// ── С ФОНАРЁМ ── пелерина поверх пальто; фонарь висит на дужке, за пламенем — жестяной щиток: светит вперёд. dim — шторка
export const LANTERN = { DROP: 4.3 };
// где пламя в осях сцены: рука Q.lamp, фонарь под ней отвесно
export function lampAt(Q) { const P = Q.lamp, J = rig(P), g = grip(J.arms[0]), q = [g[0], g[1] - LANTERN.DROP, g[2]], r = turn(P.face || 0)(q); return [r[0] + (P.at ? P.at[0] : 0), r[1] + TH.TOP, r[2] + (P.at ? P.at[2] : 0)]; }
function lanternForm(m, near, dim, aim, far = 0) {
  const o = T(0.2), d = T(0.1), n = near ? 14 : 8; m.push().rotY(aim); m.lathe([[1.25, -1.75], [1.35, -1.5], [1.35, -1.0], [1.05, -0.8]], n, { ...o, smooth: true, cap: 'd' });
  const h = 2.3 * (1 - dim); if (h > 0.05) { const w = 1 + far; m.lathe([[0.72 * w, -0.8 - far], [0.98 * w, -0.8 + h * 0.4], [0.9 * w, -0.8 + h * 0.75], [0.6 * w, -0.8 + h + far]], n, { ...CANDLE, emis: 2, smooth: true, id: m.id() }); }      // far — издали огонёк не мельчает: его видно из городка
  for (const a of [0.8, 2.34, 3.94, 5.48]) m.tube([[Math.sin(a) * 1.2, -1.0, Math.cos(a) * 1.2], [Math.sin(a) * 1.15, 1.7, Math.cos(a) * 1.15]], 0.11, 4, d);
  m.loft([-0.9, 0.4, 1.7].map(y => Array.from({ length: 7 }, (_, i) => { const a = Math.PI + (i / 6 - 0.5) * 2.1; return [Math.sin(a) * 1.3, y, Math.cos(a) * 1.3]; })), { ...T(0.3), open: true });             // щиток
  m.lathe([[1.35, 1.6], [1.4, 1.8], [0.75, 2.5], [0.7, 2.9], [0.9, 3.0], [0.1, 3.35]], n, { ...o, smooth: true }); m.pop(); m.tube([[-1.25, 1.7, 0], [-1.15, 3.2, 0], [0, LANTERN.DROP, 0], [1.15, 3.2, 0], [1.25, 1.7, 0]], 0.1, 4, d);
}
function lampForm(m, Q, near, tk, far = 0) {
  const P = Q.lamp, J = rig(P), ink = INK.CLOTH; place(m, 'lamp', P); legs(m, J, near, {}); coatForm(m, J, { hem: 4.0, seed: 8, girth: 1.06, near, ink, collar: 'none', flare: 1.25 }); sleeves(m, J, near, { ink }); hands(m, J, INK.HAND, near);
  // пелерина: от ворота до локтей, над рукой с фонарём приподнята
  const N = near ? 24 : 14, R = J.arms[0], lift = cl((R.W[1] - 12) / 7), rows = [[0.2, 1.75, 1.5], [-0.5, 2.6, 1.9], [-1.5, 3.7, 2.4], [-3.6, 4.5, 2.95], [-6.0, 5.1, 3.3], [-8.3, 5.5, 3.6]], turnR = J.R;
  const ring = (j) => { const [y, rx, rz] = rows[j]; return Array.from({ length: N }, (_, k) => { const a = k / N * TAU, s = Math.sin(a), c = Math.cos(a), f = 1 + 0.07 * (j / 5) * (k % 2 ? 1 : -1) * (0.5 + hh(k >> 1, 8, 3)), up = j < 2 ? 0 : lift * Math.max(0, -s * 0.75 + c * 0.66) * (j - 1) * 0.85; const q = turnR([s * rx * f, 0, c * rz * f + up * 0.5]); return [J.neck[0] + q[0], J.neck[1] + y + up + (j === 5 ? 0.25 * (hh(k, 8, 9) - 0.5) : 0), J.neck[2] + q[2]]; }); };
  const L = rows.map((_, j) => ring(j)).reverse(), cut = k0 => L.map(r => Array.from({ length: N / 2 + 1 }, (_, i) => r[(k0 + i) % N])); m.loft(cut(1), { ...INK.WOOL, tone: 0.17, open: true }); m.loft(cut(1 + N / 2), { ...INK.WOOL, tone: 0.19, open: true });
  m.loft([[-0.25, 1.85, 1.6], [0.9, 1.75, 1.55], [1.25, 1.6, 1.4]].map(([y, rx, rz]) => Array.from({ length: 13 }, (_, i) => { const a = 0.35 + i / 12 * (TAU - 0.7); return add(J.neck, turnR([Math.sin(a) * rx, y, Math.cos(a) * rz])); })), { ...INK.CLOTH, tone: 0.14, open: true }); jing(m, add(J.neck, turnR([0.35, 0.1, 1.75])), 0.24);
  headOn(m, J, () => { skullForm(m, near); HATS.peak(m, near); });
  const g = grip(R); m.push().move(g[0], g[1] - LANTERN.DROP, g[2]); lanternForm(m, near, Q.dim || 0, P.pel + P.tw + (P.ray || 0), far); m.pop(); m.pop();
}
// ── СОСЕД ── один на весь зал: котелка не снял — сзади никого, глаза — две светлые точки; изредка подносит к ним светящееся
export const hallAxes = m => { const c = Math.cos(HALL.a), s = Math.sin(HALL.a), r = TH.R0 + TH.DR * HALL.row + 3.4; return m.push().move(c * r, rowTop(HALL.row) - 6.4, TH.Z - s * r).rotY(Math.atan2(-c, s)); };
function hallForm(m, Q, near) {
  const P = Q.hall, J = rig(P), ink = { ...INK.WOOL, tone: 0.17 }; hallAxes(m); legs(m, J, near, {}); coatForm(m, J, { noskirt: true, girth: 1.08, collar: 'down', seed: 15, near, ink, vent: true }); lapForm(m, J, { girth: 1.05, seed: 15, ink, hem: 2.8 }); sleeves(m, J, near, { ink }); hands(m, J, INK.HAND, near);
  headOn(m, J, () => { skullForm(m, near); HATS.bowl(m, near); if (!Q.blink) for (const s of [-1, 1]) m.poly([[s * 0.62 - 0.22, 2.5, 1.58], [s * 0.62 + 0.22, 2.5, 1.58], [s * 0.62 + 0.22, 2.78, 1.6], [s * 0.62 - 0.22, 2.78, 1.6]], { ...BONE, code: C.BONE, id: m.id() }); });
  if (Q.glow) { const g = grip(J.arms[1]), id = m.id(), id2 = m.id(); m.push().move(g[0], g[1] + 0.5, g[2]).rotY(Math.PI + 0.1).rotX(0.35); m.box(-0.75, -0.9, -0.12, 0.75, 1.5, 0.05, { ...T(0.08), id: id2 }); m.poly([[-0.62, -0.75, 0.07], [0.62, -0.75, 0.07], [0.62, 1.35, 0.07], [-0.62, 1.35, 0.07]], { tone: 1, code: C.LIT, emis: 0, id }); m.pop(); }
  m.pop();
}
// «вдвоём»: из-за пальто в обе стороны выходят две его тени — плоские, сплошной ночью, как все тени в этом театре до людей
const SHADOW = [[[-4.5, 11.4], [-3.7, 20.2], [-3.1, 20.9], [-3.0, 11.4]], [[-3.1, 4.9], [-3.1, 20.9], [-1.3, 21.8], [1.3, 21.8], [3.1, 20.9], [3.1, 4.9]], [[3.0, 11.4], [3.1, 20.9], [3.7, 20.2], [4.5, 11.4]], [[-4.4, 4.9], [-3.1, 13], [-3.1, 4.9]], [[3.1, 4.9], [3.1, 13], [4.4, 4.9]]];
function twinForm(m, Q) { const k = Q.twin || 0; if (k <= 0.02 || (Q.coat.gone || 0) > 0) return; for (const s of [-1, 1]) { const o = { tone: 0, code: C.NIGHT, emis: 0, id: m.id() }; m.push().move(s * 7.2 * k, 0, -1.9 - 0.1 * s).rotY(-s * 0.1 * k).rotZ(-s * 0.03 * k); for (const P of SHADOW) m.poly([...P].reverse().map(([x, y]) => [x, y, 0]), o); m.pop(); } }
// ── ПАЛЬТО ── висит без человека: плечи держит вешалка, рукава — сами. rise — вздохнуло, sway — качнулось; рукав идёт по позе, как рука
export function coatAlone(m, Q, near, g = 0) {
  const W = Q.coat; if (W.gone >= 1) { m.push().move(COAT.x, g, COAT.z).rotY(COAT.yaw).move(0.1, 21.6, 0.9).rotZ((W.tag || 0) * 0.8); tagForm(m, near); m.pop(); return; } const P = { ...stand(), hip: 14.0 + (W.rise || 0) * 0.45, hunch: 0.05, sway: 0, L: { ...stand().L, p: [3.95, 11.6, 0.4], c: 0.3, e: [0.4, -0.1, -1] }, R: { ...stand().R, p: [-3.95, 11.4, 0.3], c: 0.3, e: [-0.4, -0.1, -1] }, ...W.P }, J = rig(P), ink = { ...INK.CLOTH, tone: 0.19 };
  const fly = sm(W.gone || 0), F = W.fly || [COAT.x, 0, COAT.z]; m.push().move(mix(COAT.x, F[0], fly * 0.86), g + mix(0, F[1] - 17, fly * 0.86) + 2.2 * Math.sin(fly * Math.PI), mix(COAT.z, F[2], fly * 0.86)).rotY(COAT.yaw + (W.turn || 0) + fly * 2.6).move(0, 22.8, 0).rotZ(W.sway || 0).rotX(W.nod || 0).move(0, -22.8, 0); coatForm(m, J, { hem: 4.9, seed: 12, near, ink, shape: HANG, flare: 1.42, fold: 0.15, girth: 1 + 0.14 * (W.rise || 0), vent: true, buttons: [0.3, 0.48, 0.66], tail: [W.sway ? -W.sway * 9 : 0, 0] }); sleeves(m, J, near, { ink, girth: 1.02 });
  twinForm(m, Q);
  m.tube([[0, 22.0, 0], [0.5, 22.7, 0], [0.1, 23.4, 0], [-0.5, 23.1, 0.1]], 0.13, 4, T(0.5)); m.tube([[-2.6, 20.7, 0], [0, 21.9, 0], [2.6, 20.7, 0]], 0.26, 4, WOOD);
  // номерок на нитке
  m.push().move(...onBody(P, 0.74, [1.55, 0, 2.0])).rotZ(W.tag || 0); tagForm(m, near); m.pop(); m.pop();
}
function tagForm(m, near) { m.scale(1.3); m.tube([[0, 0.5, -0.4], [0, -0.9, 0]], 0.05, 3, BONE_D); const id = m.id(); m.push().move(0, -1.75, 0.05).rotX(Math.PI / 2); m.lathe([[0.95, -0.08], [0.95, 0.08]], 14, { ...BONE, id, cap: 'ud' }); m.pop(); if (near) setType(m, (u, v, n) => [u, v - 1.75, 0.15 + n], '1889', { ...PAINT.black, id }, { face: 'sign', h: 0.52, x: 0, y: -0.26, align: 'c', n: 0.01 }); }

// ── МЕЛОЧЬ КАДРА ── стул, чашка, чайник, звонок, лист, снег, дым и пар
// дым: несколько нитей, каждая вьётся своим ходом; у корня — сплошная кость, выше редеет до точек и тает. Одним столбом он читался лучом света. w — доля силы
export function plume(m, at, tk, { h = 13, r0 = 0.1, r1 = 0.5, e = 1, seed = 1, lean = 0.9, k = 1, n = 3, wide = 1 } = {}) {
  if (k <= 0.02) return; const t = tk * 0.016 + seed * 2.3, N = 15, one = [0, 1, 2, 3], up = h * (0.5 + 0.5 * k);
  for (let j = 0; j < n; j++) { const p = t + j * 2.17, H = up * (1 - 0.16 * j), a = wide * (0.72 + 0.3 * hh(j, seed, 5)), P = u => [at[0] + lean * 3 * u * u + a * (Math.sin(p * 1.3 - u * 7.2) * u * 1.15 + Math.sin(p * 0.7 - u * 13 + j) * u * u * 0.7), at[1] + u * H + 0.35 * Math.sin(p - u * 9) * u, at[2] + a * (Math.cos(p * 1.1 - u * 6.1 + seed) * u * 1.0 + Math.cos(p * 0.6 - u * 11) * u * u * 0.5)]; let was = null;
    for (let i = 0; i <= N; i++) { const u = i / N, c = P(u), r = (mix(r0, r1, u) + 0.16 * r1 * Math.sin(p * 2 - u * 15)) * (i === N ? 0.1 : 1) * (0.7 + 0.3 * k), ring = one.map(q => { const g = q / 4 * TAU + 0.6; return [c[0] + Math.sin(g) * r, c[1] + 0.2 * Math.cos(g) * r, c[2] + Math.cos(g) * r]; }); if (was) { const em = e * k * Math.pow(1 - u, 1.15) + 0.015; for (const q of one) m.quad(was[q], was[(q + 1) % 4], ring[(q + 1) % 4], ring[q], { tone: 0, code: C.GROUND, emis: em, id: 0 }); } was = ring; } }
}
const gripIn = (Q, id, k) => inWorld(id, Q[id], grip(rig(Q[id]).arms[k]));            // где кулак: точка мира театра
function thingsForm(m, Q, tk, alone = false) {          // alone — людей уже нет (огонь): дымить некому
  // пустой стул и чашка на нём; взяли — едет с рукой
  const c = Q.chair, seatOf = q => { const r = turn(c.turn || 0)(q); return inWorld('chair', {}, [r[0] + (c.x || 0), r[1] + (c.y || 0), r[2] + (c.z || 0)]); };
  onStage(m, 'chair'); m.move(c.x || 0, c.y || 0, c.z || 0).rotY(c.turn || 0); if (c.tip) m.move(0, 0, -3).rotX(-c.tip).move(0, 0, 3); chairForm(m); m.pop();
  { const u = Q.cup, A = seatOf([0.3 + (u.dx || 0), 6.5, 0.35 + (u.dz || 0)]), B = u.h > 0 ? gripIn(Q, 'sit', 1) : A, p = A.map((v, i) => mix(v, B[i] - (i === 1 ? 0.7 : 0), u.h)); m.push().move(...p).rotY(1.9).rotX(-(u.tilt || 0) * u.h); cupForm(m); m.pop(); if (u.steam > 0.02) { m.push().move(...p); plume(m, [0, 1.2, 0], tk, { h: 5.5, r0: 0.06, r1: 0.2, seed: 7, lean: 0.15, k: u.steam, n: 2, wide: 0.45 }); m.pop(); } }
  { const k = Q.kettle, [x, y, z, r] = KETTLE_AT[k.on], A = inWorld('kettle', {}, [x, y, z]), B = k.h > 0 ? gripIn(Q, 'sit', 0) : A, p = A.map((v, i) => mix(v, B[i] - (i === 1 ? 4.45 : 0), k.h)); m.push().move(...p).rotY(spotYaw('kettle') + r).rotZ(-(k.tilt || 0)); kettleForm(m); m.pop(); if (k.steam > 0.02) { m.push().move(...p).rotY(spotYaw('kettle') + r); plume(m, [3.0, 2.8, 0], tk, { h: 17, r0: 0.09, r1: 0.5, e: 1.5, seed: 3, lean: -1.1, k: k.steam, n: 3, wide: 0.9 }); m.pop(); } }          // пар идёт от носика назад, в темноту у двери: перед полосатым пальто его не видно
  // дым из кармана и от края пальто
  if (!alone && !Q.empty) { const P = Q.burn; place(m, 'burn', P); const p = onBody(P, 0.13, [2.35, 0, 1.75]); plume(m, p, tk, { h: 21, r0: 0.13, r1: 0.52, e: 1.5, seed: 1, lean: 0.75, k: 0.35 + 0.65 * (Q.smoke ?? 0.5), n: 4, wide: 1.25 }); plume(m, [-2.6, 7.0, -1.2], tk, { h: 9, r0: 0.07, r1: 0.26, e: 1.1, seed: 5, lean: 0.35, k: 0.35 + 0.5 * (Q.ember ?? 0.5), n: 2, wide: 0.7 }); m.pop(); }
  // звонок на пружинке
  onStage(m, 'door'); if (Q.doorSway) m.rotX(Q.doorSway); { const [x] = DOOR.BELL, y = DOOR.H + 1.2, a = Q.bell || 0, s = Math.sin(a), q = Math.cos(a), n = 10; m.tube(Array.from({ length: n }, (_, i) => { const u = i / (n - 1), t = u * TAU * 1.25; return [x - 0.2 + Math.sin(t) * (0.55 - 0.3 * u) + s * u * 1.2, y - Math.cos(t) * (0.5 - 0.25 * u) + 0.2, 1.95 + u * 0.9]; }), 0.09, 4, T(0.5)); m.push().move(x - 0.2 + s * 1.3, y + 0.1, 2.95).rotZ(-a * 1.3); m.lathe([[0.95, -1.9], [0.82, -1.5], [0.55, -0.9], [0.4, -0.35], [0.12, -0.1]], 12, { ...T(0.78), smooth: true }); m.poly(m.ring(12, -1.88, 0.86).reverse(), NIGHT); m.push().move(-s * 0.5, -1.95, 0).lathe([[0, -0.24], [0.24, 0], [0, 0.24]], 6, { smooth: true, ...T(0.3) }).pop(); m.pop(); } m.pop();
  // вырванный лист: летит на доски
  if (Q.sheet) { const { u, x, z } = Q.sheet, y = TH.TOP + 0.1 + (1 - u) * 8, a = (1 - u) * 5; onStage(m, 'laugh', 0); m.move(x + Math.sin(a) * 1.6 * (1 - u), y, z + 2 * u).rotY(a * 0.5).rotX(0.5 * Math.sin(a * 1.3) * (1 - u)); const id = m.id(); m.poly([[-1.2, 0, 1.7], [1.2, 0, 1.7], [1.2, 0, -1.7], [-1.2, 0, -1.7]], { ...BONE, id }); m.pop(); }
  if (Q.drip !== undefined) for (let i = 0; i < 3; i++) { const u = Q.drip * 3.2 - i * 0.9, y = 4.6 - 26 * u * u; if (u < 0 || y < 0.1) continue; m.push().move(COAT.x + (i - 1) * 2.1, y, COAT.z + 1.9 - 0.4 * i).lathe([[0, -0.3], [0.17, -0.05], [0, 0.42]], 5, { smooth: true, ...BONE }).pop(); }
  if (Q.page > 0.01) { const a = Q.page * 2.2, id = m.id(); m.push().move(DESK.x, 13.72, DESK.z).rotY(DESK.yaw).move(-0.6, 0, 0.3).rotY(-0.12); m.poly([[0, 0, 1.9], [Math.cos(a) * 3, Math.sin(a) * 3, 1.9 - 0.3 * Q.page], [Math.cos(a) * 3, Math.sin(a) * 3, -1.9], [0, 0, -1.9]], { ...BONE, id }); m.pop(); }
  // снег, он же пепел: редкие хлопья над сценой, каждый своим ходом
  if (Q.snow > 0.01) { const id = m.id(), t = tk / 60; for (let i = 0; i < 46; i++) { if (hh(i, 5, 61) > Q.snow) continue; const T0 = 7 + 4 * hh(i, 6, 61), u = ((t / T0 + hh(i, 7, 61)) % 1 + 1) % 1, r = TH.R * Math.sqrt(hh(i, 8, 61)), a = hh(i, 9, 61) * TAU, x = Math.cos(a) * r + Math.sin(t * 0.8 + i) * 1.1, z = TH.Z + Math.sin(a) * r + Math.cos(t * 0.6 + i * 2) * 0.9, y = TH.TOP + (1 - u) * 34, s = 0.17 + 0.14 * hh(i, 3, 61); m.poly([[x - s, y, z], [x, y - s, z + s * 0.6], [x + s, y, z], [x, y + s, z - s * 0.6]], { ...BONE, id }); } }
}
// части кадра: каждая — своей моделью (строка места: people), собирается, когда шевельнулась
export const PARTS = { sit: sitForm, burn: burnForm, laugh: laughForm, mute: muteForm, lamp: lampForm, hall: hallForm };
// вся живая часть разом — для неподвижной формы и стенда
export function allLife(m, Q, tk = 0, near = true, g = 0) { m.push().scale(1 / K); onStage(m, 'sit'); chairForm(m); m.pop(); for (const [id, f] of Object.entries(PARTS)) if (!Q[id].away) f(m, Q, near, tk); coatAlone(m, Q, near, g); thingsForm(m, Q, tk); m.pop(); return m; }
export { thingsForm, seated, stand, RED_S };
