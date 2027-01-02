// ═══════════════════════════════════════
// ПОЧТОВЫЙ ЯЩИК — «В почтовом ящике — извещение, сложенное вчетверо: „Извещаем: Вы не явились. Приглашение: не направлялось. Присутствие: зачтено.“ Марка не погашена» (src/world/folk.js:95).
//   Ящик не домашний, а уличный: в такой письма бросают, чтобы их увезли, — козырёк над щелью, рамка для часов выемки, внизу дверца, под которую почтальон подставляет мешок. Рамка пуста, дверца приржавела: выемки не было.
//   Кто это заметил, прочтёт извещение ещё раз. Оно не пришло — его отсюда не забрали. Поэтому и марка чистая, и приглашение не направлялось.
//   Чугун. Первые ящики в России, деревянные, обитые железом, уносили под мышкой; тогда стали лить из чугуна, под сорок килограммов (1848 и дальше). Этот не унесли — но и столб его не держит: покосился, ушёл в землю
//   и подпёрт рогатиной.
//   Створка щели лежит на извещении и приоткрыта ровно на его толщину. Ветер хлопает ею, как будто бросили письмо. Подошёл издалека — хлопнет один раз и без ветра; за ящиком никого.
//   Лежит дома непрочитанное (post.js: пришло, пока ходил) — дверцу внизу распирает: в щели видны края бумаги. Прочёл — садится на место.
//   Огонь: столб сгорел, чугун ушёл углом в землю, бумаги огонь не тронул. А марка на ней тлеет. Она не погашена.
// Меры — мира: единица — семь сантиметров, ноль — подошва столба, z — к улице. Крышка ровная, на высоте LID: на ней лежат письма (post_box.js). Чистый модуль (test/q_mailbox.mjs).
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { T, TAU } from './inks.js';
import { F } from './q_house.js';
import { cl, mix, roll, sound } from './roadkit.js';
import { inBox, postMem } from './post.js';
import { boxLetters, burntLetters } from './post_box.js';
import { mossPad, KIT } from './ruinkit.js';
import { AIR } from './skyair.js';

const NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 1, code: C.CINNABAR, emis: 0 };
// W — полуширина, LID — верх крышки, LOW — низ, D — от столба вперёд и назад; SLOT — щель [низ, верх]; DOOR — дверца [низ, верх]
export const BOX = { W: 5, LID: 18.3, LOW: 8.4, D: 2.6, SLOT: [14.5, 15.5], DOOR: [8.9, 11.5], LEAN: -0.055, NOD: 0.03 };
// ящик со столбом: подался под горку, к востоку, и чуть вперёд
const leaned = m => m.rotZ(BOX.LEAN).rotX(BOX.NOD);
const iron = (v = 0, more) => T(0.34 + v, more);

// ── ЧУГУН ── тулово, крышка с полкой, козырёк над щелью, рожок, рамка без расписания; ноль — в оси столба
export function casting(m, { burnt = false } = {}) {
  const { W, LID, LOW, D, SLOT } = BOX, t = burnt ? -0.12 : 0, q = (x0, y0, x1, y1, z, o) => F(m, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1], o), edge = T(burnt ? 0.34 : 0.6, { id: m.id() }), id = m.id(), body = iron(t, { id }), B = D, w = W - 0.5;
  // тулово: бока с фаской, низ сведён
  const ring = (y, a, b) => [[-a + 0.5, y, b], [a - 0.5, y, b], [a, y, b - 0.5], [a, y, -b + 0.5], [a - 0.5, y, -b], [-a + 0.5, y, -b], [-a, y, -b + 0.5], [-a, y, b - 0.5]], R = [ring(LOW, w - 0.9, B - 0.8), ring(LOW + 0.55, w, B), ring(17.1, w, B)];
  for (let j = 0; j < 2; j++) for (let k = 0; k < 8; k++) { const l = (k + 1) % 8, A = R[j][k], C1 = R[j][l], c = [(A[0] + C1[0]) / 2, 0, (A[2] + C1[2]) / 2]; F(m, [A, C1, R[j + 1][l], R[j + 1][k]], c, k % 2 ? edge : body); } F(m, R[0], [0, -1, 0], iron(-0.2));
  // крышка: выкружка, полка, верх ровный; полка нависает и блестит по кромке
  m.taper(-w, -B, w, B, 17.1, -W - 0.35, -B - 0.35, W + 0.35, B + 0.35, 17.75, { ...iron(-0.1 + t), skip: 'ud' }); m.box(-W - 0.35, 17.75, -B - 0.35, W + 0.35, LID, B + 0.35, { ...T(burnt ? 0.3 : 0.62), skip: 'd' });
  // щель и козырёк
  q(-3.5, SLOT[0], 3.5, SLOT[1], B + 0.02, { ...NIGHT, id: m.id() }); m.box(-3.9, SLOT[0] - 0.42, B, 3.9, SLOT[0], B + 0.42, { ...edge, skip: 'b' });
  { const n = 6, v = m.id(), P = (i, z) => { const a = Math.PI * i / n; return [-Math.cos(a) * 4.25, 15.75 + Math.sin(a) * 0.95, z]; }; for (let i = 0; i < n; i++) { F(m, [P(i, B), P(i + 1, B), P(i + 1, B + 1.55), P(i, B + 1.55)], [0, 1, 0], T(burnt ? 0.3 : 0.56, { id: v })); F(m, [P(i, B + 1.55), P(i + 1, B + 1.55), [P(i + 1, 0)[0] * 0.94, P(i + 1, 0)[1] - 0.24, B + 1.55], [P(i, 0)[0] * 0.94, P(i, 0)[1] - 0.24, B + 1.55]], [0, 0, 1], edge); F(m, [P(i, B), P(i + 1, B), P(i + 1, B + 1.5), P(i, B + 1.5)].map(p => [p[0] * 0.94, p[1] - 0.24, p[2]]), [0, -1, 0], iron(-0.2)); } }
  // почтовый рожок — на боках: кольцо, раструб, мундштук
  for (const s of [-1, 1]) { const o = { ...T(burnt ? 0.34 : 0.66), id: m.id() }, y = 11.9, X = s * (w + 0.14), P = (z, h, k = 0) => [X + s * k, h, s * -z], L = Array.from({ length: 10 }, (_, i) => { const a = -0.5 + i / 9 * TAU * 0.86; return P(Math.cos(a) * 1.05, y + Math.sin(a) * 0.95, 0.04 * (i % 2)); }); m.tube([P(1.9, y + 1.15), ...L.slice(2)], u => 0.15 + 0.06 * u, 4, o); F(m, [P(0.55, y - 1.15), P(0.5, y - 0.72), P(-1.5, y - 0.5, 0.1), P(-1.5, y - 1.75, 0.1)], [s, 0, 0], o); F(m, [P(1.8, y + 0.9), P(2.15, y + 0.95), P(2.1, y + 1.45), P(1.78, y + 1.4)], [s, 0, 0], o); }
  for (const s of [-1, 1]) m.box(s * W * 0.985 - 0.35, 14.4, -0.7, s * W * 0.985 + 0.35, 16.1, 0.7, { ...iron(0.06 + t), skip: s < 0 ? 'r' : 'l' });        // ушки: за них его несли вдвоём
}
// дверца внизу: петли снизу, a — насколько распёрло; n — сколько бумаги за ней
export function pouch(m, a, n, { burnt = false } = {}) {
  const { DOOR: [y0, y1], D } = BOX, w = 3.9, h = y1 - y0, id = m.id(), o = iron(burnt ? -0.1 : 0.05, { id }), e = T(burnt ? 0.34 : 0.62, { id: m.id() });
  if (n > 0) for (let i = 0; i < Math.min(5, n + 1); i++) { const z = D + 0.1 + (a * h - 0.1) * (i + 0.6) / (Math.min(5, n + 1) + 0.4), s = (roll(i, 3) - 0.5) * 1.2, y = y1 - 0.12 + 0.34 * roll(i, 4); F(m, [[-2.9 + s, y0 + 0.4, z - 0.4], [2.7 + s, y0 + 0.4, z - 0.4], [2.7 + s, y + 0.12 * (i % 2), z], [-2.9 + s, y, z]], [0, 0.3, 1], { ...BONE, id: m.id() }); }
  m.push().move(0, y0, D + 0.03).rotX(a); m.box(-w, 0, 0, w, h, 0.3, { ...o, skip: 'b' }); const z = 0.33, q = (x0, v0, x1, v1, ink) => F(m, [[x0, v0, z], [x1, v0, z], [x1, v1, z], [x0, v1, z]], [0, 0, 1], ink); q(-w, h - 0.14, w, h, e); q(-w, 0, w, 0.14, e);
  // рамка расписания: пусто, в углу клочок бумаги
  for (const [x0, v0, x1, v1] of [[-3.1, 0.5, 0.7, 0.66], [-3.1, 2.0, 0.7, 2.16], [-3.1, 0.66, -2.94, 2.0], [0.54, 0.66, 0.7, 2.0]]) q(x0, v0, x1, v1, e); q(-2.94, 0.66, 0.54, 2.0, { ...NIGHT, id: m.id() }); if (!burnt) F(m, [[-2.94, 1.35, z + 0.01], [-2.94, 2.0, z + 0.01], [-2.1, 2.0, z + 0.01], [-2.5, 1.66, z + 0.01]], [0, 0, 1], BONE);
  F(m, Array.from({ length: 7 }, (_, k) => [2.3 + 0.52 * Math.cos(k / 7 * TAU), 1.3 + 0.52 * Math.sin(k / 7 * TAU), z]), [0, 0, 1], e); F(m, [[2.2, 0.95, z + 0.01], [2.4, 0.95, z + 0.01], [2.4, 1.6, z + 0.01], [2.2, 1.6, z + 0.01]], [0, 0, 1], { ...NIGHT, id: m.id() }); m.pop();      // замок
}
// створка щели: висит под козырьком, a — на сколько отошла
export const FLAP = { Y: 15.72, L: 1.3, W: 3.35 };
export function flap(m, a, burnt = false) { m.push().move(0, FLAP.Y, BOX.D + 0.16).rotX(-a); const id = m.id(); m.box(-FLAP.W, -FLAP.L, 0, FLAP.W, 0, 0.16, T(burnt ? 0.24 : 0.5, { id })); F(m, [[-FLAP.W, -FLAP.L, 0.18], [FLAP.W, -FLAP.L, 0.18], [FLAP.W, -FLAP.L + 0.16, 0.18], [-FLAP.W, -FLAP.L + 0.16, 0.18]], [0, 0, 1], T(burnt ? 0.34 : 0.8, { id: m.id() })); m.pop(); }
// извещение, сложенное вчетверо: торчит из щели и клонится; на лице — марка, чистая. burnt — после пожара: бумага цела, а вокруг марки прожжено
export const NOTE = { X: -0.9, W: 1.7, L: 2.5, T: 0.34, DROOP: 0.72 };
export function notice(m, burnt = false) {
  const { X, W, L, T: th, DROOP } = NOTE; m.push().move(X, 14.86, BOX.D - 0.1).rotX(DROOP).rotZ(0.03); const id = m.id(), paper = { ...BONE, id };
  for (let k = 0; k < 4; k++) { const y = -th / 2 + k * th / 4, e = 0.05 * (k % 2); m.box(-W + e, y, 0, W - 0.03 * k, y + th / 4, L - 0.07 * k, k < 3 ? T(k % 2 ? 0.72 : 0.9, { id: k % 2 ? id : id % 250 + 1, skip: 'b' }) : { ...paper, skip: 'b' }); }
  const y = th / 2 + 0.015, s = (x0, z0, x1, z1, o, h = 0) => F(m, [[x0, y + h, z0], [x1, y + h, z0], [x1, y + h, z1], [x0, y + h, z1]], [0, 1, 0], o), line = T(0.3, { id });
  for (const [z, x] of [[1.15, 0.1], [1.5, -0.15], [1.85, -0.5]]) s(-W + 0.35, z, x, z + 0.09, line);          // адрес: три строки — одни чёрточки
  // марка: зубцы, киноварь, лица на ней нет; после пожара — рваный уголёк в чёрном
  const a = 0.52, b = 1.5, c = 0.78, d = 1.0, n = 5, zub = m.id(); for (let i = 0; i < n; i++) for (const z of [b - 0.06, b + d - 0.02]) { const x = a + c * (i + 0.2) / n; s(x, z, x + c * 0.6 / n, z + 0.08, T(burnt ? 0.2 : 0.55, { id: zub }), 0.01); }
  const spot = (r, h, n, o) => F(m, Array.from({ length: n }, (_, k) => { const f = k / n * TAU, q = burnt ? r * (0.84 + 0.3 * roll(k, 12)) : r; return [a + c / 2 + c * q * Math.cos(f), y + h, b + d / 2 + d * q * Math.sin(f)]; }), [0, 1, 0], { ...o, id: m.id() });
  if (burnt) { spot(0.72, 0.02, 11, NIGHT); spot(0.46, 0.035, 9, RED); } else { s(a, b, a + c, b + d, { ...RED, id: m.id() }, 0.02); spot(0.26, 0.03, 7, BONE); } m.pop();
}
// ── СТОЛБ ── тёсаный, с трещиной; вкопан криво, под ним камни; с востока подпёрт рогатиной
function post(m, g) {
  const id = m.id(), o = T(0.5, { id }), e = T(0.66, { id: m.id() }), y0 = Math.min(g(0, 0), g(0, 2)) - 2; m.push(); leaned(m); const R = (y, a) => [[-a + 0.3, y, a], [a - 0.3, y, a], [a, y, a - 0.3], [a, y, -a + 0.3], [a - 0.3, y, -a], [-a + 0.3, y, -a], [-a, y, -a + 0.3], [-a, y, a - 0.3]], A = R(y0, 1.16), B = R(BOX.LOW + 1, 1.04); for (let k = 0; k < 8; k++) { const l = (k + 1) % 8; F(m, [A[k], A[l], B[l], B[k]], [A[k][0] + A[l][0], 0, A[k][2] + A[l][2]], k % 2 ? e : o); }
  F(m, [[0.1, 1.2, 1.17], [0.34, 1.4, 1.17], [0.2, 4.4, 1.14], [0.3, 7.6, 1.11], [0.06, 4.2, 1.14]], [0, 0, 1], { ...NIGHT, id: m.id() }); for (const s of [-1, 1]) m.box(s * 2.4 - 0.3, BOX.LOW - 0.5, -2.4, s * 2.4 + 0.3, BOX.LOW + 0.1, 2.0, { ...T(0.2), skip: 'u' }); m.box(-2.9, BOX.LOW - 0.9, -0.5, 2.9, BOX.LOW - 0.4, 0.5, T(0.24)); m.pop();                                                          // ящик лежит на двух полосах
  // рогатина: держит под правым краем
  const fx = 8.6, fz = -1.6, top = [4.3, 7.6, -0.9], bark = { ...T(0.42), id: m.id(), cap: true, hatch: 'along' }; m.tube(spline([[fx, g(fx, fz) - 0.8, fz], [7.3, 2.6, -1.5], [5.6, 5.4, -1.1], top], 3), u => 0.52 - 0.12 * u, 6, bark); m.tube(spline([[5.9, 5.0, -1.15], [6.1, 6.6, -1.0], [5.5, 8.4, -0.8]], 2), u => 0.36 - 0.1 * u, 5, { ...T(0.42), id: bark.id, cap: true }); m.tube(spline([[5.0, 6.3, -1.0], [3.8, 7.4, -1.3], [3.5, 8.3, -1.5]], 2), u => 0.34 - 0.1 * u, 5, { ...T(0.42), id: bark.id, cap: true });
  // камни у подошвы: забиты клином
  for (const [x, z, r, k] of [[-1.9, 1.0, 0.95, 1], [1.5, 1.7, 0.8, 2], [-0.2, 2.1, 0.6, 3], [1.9, -1.2, 0.9, 4], [fx + 0.9, fz + 0.4, 0.7, 5]]) { m.push().move(x, g(x, z) - 0.2, z).rotY(k * 1.3); m.taper(-r, -r * 0.8, r, r * 0.8, -0.4, -r * 0.55, -r * 0.5, r * 0.5, r * 0.42, r * 0.85, { ...T(0.44 + 0.05 * (k % 3)), skip: 'd' }); m.pop(); }
}
export function buildMailbox(m, g = () => 0, opt = {}) {
  post(m, g); m.push(); leaned(m); casting(m); notice(m); if (!opt.live) { flap(m, restOf()); pouch(m, 0, 0); } m.pop(); return boxLetters(m, inBox(), { g, on: leaned });
}

// ── ЖИВОЕ ──────────────────────────────────────────────────────────
// лежит на извещении: угол — по его толщине; засунули в щель листовку (письмо шестое) — отошла дальше
export const restOf = () => (postMem.home.has(6) ? 0.72 : 0.36);
export const unread = () => [...postMem.home].filter(n => !postMem.got.has(n)).length;
// створка: тяжёлая, качается на петле; внизу её ждёт бумага. Отдаёт силу шлепка, когда легла
export function flapStep(S, dt, wind, rest, t) {
  const gust = cl(wind, 0, 1.4) * Math.max(0, Math.sin(t * 0.71 + 1.7 * Math.sin(t * 0.23))) ** 3, f = -26 * Math.sin(S.a) - 1.2 * S.v + 60 * gust * (0.75 + 0.25 * Math.sin(t * 5.1)); S.v += f * dt; S.a += S.v * dt; if (S.a > 1.25) { S.a = 1.25; S.v *= -0.2; }
  if (S.a < rest) { const hit = -S.v; S.a = rest; S.v = hit > 0.9 ? hit * 0.24 : 0; return hit > 0.5 ? hit : 0; } return 0;
}
const CLAP = [0.5, b => b.hit(1, [[176, 0.9, 0.06], [412, 0.8, 0.07], [873, 0.5, 0.05], [1490, 0.3, 0.03]], 2.6).hiss(0.3, 500, 3800, 0.05, 0.004, 0.1, 2).grit(0.2, 6, 1200, 4200, 0.6, 0.05, 0.01)];
export function liveMailbox(m, tk, E, g = () => 0, mem = {}) {
  const t = tk / 60, dt0 = mem.t === undefined ? 0 : t - mem.t; mem.t = t; const go = dt0 > 0 && dt0 < 3 && !E.paper, dt = go ? Math.min(dt0, 0.25) : 0, D = Math.hypot(E.x ?? 99, E.z ?? 99), rest = restOf(), S = mem.flap ||= { a: rest, v: 0 }, n = unread();
  for (let left = dt; left > 1e-6; left -= 0.02) { const hit = flapStep(S, Math.min(left, 0.02), (E.wind || 0) * (E.calm ? 0.4 : 1), rest, t - left); if (hit && D < 200 && t - (mem.said ?? -9) > 0.22) { mem.said = t; sound(E, 'qm-clap', CLAP, 0, 2, { R: 170, lv: 0.075 * cl(hit / 5, 0.15, 1), rate: 0.9 + 0.12 * roll(Math.floor(t * 5), 3) }); } }
  const want = n ? 0.1 + 0.05 * Math.min(5, n) : 0; if (mem.door === undefined) mem.door = want; mem.door += (want - mem.door) * (1 - Math.exp(-dt * 1.6)); mem.n = n || (mem.door > 0.03 ? mem.n || 0 : 0);
  m.push(); leaned(m); flap(m, S.a); pouch(m, mem.door, mem.n); m.pop();
  // дождь: с углов козырька — по капле
  if (D < 110 && !AIR.hide && (AIR.drops > 0.03 || AIR.wet > 0.15)) for (const k of [0, 1]) { const per = mix(3.4, 0.7, cl(AIR.drops * 1.6)), q = (AIR.t || 0) / per + k * 0.43, u = (q % 1) * per / 0.34, x = k ? 4.9 : -3.5, z = BOX.D + 1.9; if (u < 1) { const y0 = 15.4, gy = g(x, z), y = mix(y0, gy, u * u); F(m, [[x - 0.08, y, z], [x + 0.08, y, z], [x + 0.04, y + 0.7, z], [x - 0.04, y + 0.7, z]], [0, 0, 1], { ...BONE, id: 239 }); } }
}

// ── ВБЛИЗИ ── литейный шов, ржа под козырьком, губа щели, стёртая руками, мох у камней
export function mailNear(m, g = () => 0) {
  const { W, D, SLOT } = BOX, q = (pts, out, o) => F(m, pts, out, o); m.push(); leaned(m); const rust = T(0.5, { id: 221 }), z = D + 0.03;
  for (const [x, l, w] of [[-3.7, 3.1, 0.24], [-2.9, 1.6, 0.16], [3.2, 2.5, 0.2], [3.9, 1.2, 0.14], [0.6, 0.7, 0.14]]) q([[x - w, SLOT[0] - 0.5, z], [x + w, SLOT[0] - 0.5, z], [x + w * 0.3, SLOT[0] - 0.5 - l, z]], [0, 0, 1], rust);
  q([[-2.6, SLOT[0] + 0.005, D + 0.1], [1.9, SLOT[0] + 0.005, D + 0.1], [1.5, SLOT[0] + 0.005, D + 0.4], [-2.2, SLOT[0] + 0.005, D + 0.4]], [0, 1, 0], T(0.96, { id: 222 }));
  for (const s of [-1, 1]) { q([[s * (W - 0.46), 9.2, -0.06], [s * (W - 0.46), 9.2, 0.06], [s * (W - 0.46), 17, 0.06], [s * (W - 0.46), 17, -0.06]], [s, 0, 0], T(0.5, { id: 223 })); for (const y of [9.6, 16.4]) q(Array.from({ length: 6 }, (_, k) => [s * 3.95 + 0.17 * Math.cos(k / 6 * TAU), y + 0.17 * Math.sin(k / 6 * TAU), z]), [0, 0, 1], T(0.7, { id: 224 })); }
  m.pop();
  mossPad(m, -1.4, 1.5, 1.5, { g, h: 0.4, seed: 7, tufts: 4 }); return m;
}

// ── ПОСЛЕ ОГНЯ ── столба нет; чугун ушёл углом в землю, вокруг вывернуло грунт; дверца отвалилась, за ней зола. Бумага цела
export const FELL = [[2.9, 4.5, 0.9], -0.62, 0.12];                                               // середина ящика, наклоны: по ним же встаёт и то, что осталось на нём от писем (post_box.js burntLetters)
const fallen = (m, f) => { const [p, a, b] = FELL; m.push().move(...p).rotZ(a).rotX(b).move(0, -15, 0); f(); m.pop(); };
export function buildRuinMailbox(m, g = () => 0, opt = {}) {
  fallen(m, () => { casting(m, { burnt: true }); flap(m, 0.62, true); pouch(m, 1.9, 0, { burnt: true }); F(m, [[-3.7, 9, BOX.D + 0.04], [3.7, 9, BOX.D + 0.04], [3.7, 11.4, BOX.D + 0.04], [-3.7, 11.4, BOX.D + 0.04]], [0, 0, 1], NIGHT); notice(m, true); });
  const soil = { tone: 0.3, code: C.GROUND, emis: 0, id: m.id() }; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.2, b = a + TAU / 9, P = (q, r, h) => { const x = 3.2 + Math.sin(q) * r * 1.5, z = 0.9 + Math.cos(q) * r; return [x, g(x, z) + h, z]; }, h = 0.6 + 0.7 * roll(k, 5), e = 0.6 + 0.7 * roll(k + 1, 5); F(m, [P(a, 4.7, -0.1), P(b, 4.7, -0.1), P(b, 3.4, e), P(a, 3.4, h)], [Math.sin(a), 0.6, Math.cos(a)], soil); F(m, [P(a, 3.4, h), P(b, 3.4, e), P(b, 2.2, -0.2), P(a, 2.2, -0.2)], [-Math.sin(a), 0.6, -Math.cos(a)], soil); }
  const coal = T(0.1, { id: m.id() }); for (const [x, z, l, r, t] of [[8.6, -1.9, 3.4, 0.4, 0.5], [-4.2, -1.4, 2.6, 0.5, -0.4], [11.2, 1.8, 1.6, 0.3, 1.1]]) { m.push().move(x, g(x, z) + r * 0.7, z).rotY(t); m.taper(-l, -r, l, r, -r, -l * 0.94, -r * 0.6, l * 0.9, r * 0.6, r, { ...coal }); m.pop(); }           // головни: столб и рогатина
  mossPad(m, -2.9, 1.4, 2.4, { g, h: 0.6, seed: 3 }); burntLetters(m, inBox(), { g, box: FELL, moss: KIT.moss }); return m;
}
// марка тлеет: над ней тонкий дымок, дышит раз в четыре с лишним секунды. Огня на ней нет: тёплое в сгоревшем городке одно
const STAMP = (() => { let p; const m = new Mesh(); fallen(m, () => { m.move(NOTE.X, 14.86, BOX.D - 0.1).rotX(NOTE.DROOP).rotZ(0.03); p = m.V(0.91, 0.2, 2); }); return p; })();                 // где марка после пожара
export const smokeAt = t => 0.56 + 0.44 * Math.sin(t / 4.6 * TAU) * (0.8 + 0.2 * Math.sin(t * 0.37));
export function liveRuinMailbox(m, tk, E, g = () => 0) {
  const t = tk / 60, k = smokeAt(t); if (Math.hypot(E.x ?? 0, E.z ?? 0) > 260) return;
  const w = (E.wx || 0) * (E.calm ? 0.3 : 1), P = (u, s) => [STAMP[0] + Math.sin(u * 5 + t * 0.9) * 0.5 * u + w * 9 * u * u + s * (0.06 + 0.24 * u), STAMP[1] + 0.1 + 11 * u, STAMP[2] + 0.3 * u * Math.sin(u * 4 + t * 0.6)]; for (let i = 0; i < 9; i++) { const a = i / 9, b = (i + 1) / 9, e = 0.9 * Math.sin(Math.PI * (a + 0.06)) * (0.7 + 0.3 * k); F(m, [P(a, -1), P(a, 1), P(b, 1), P(b, -1)], [0, 0, 1], { tone: 0, code: C.GROUND, emis: e, id: 0 }); }
}
