// ═══════════════════════════════════════
// ВХОДЫ В ПОДЗЕМКУ · бункер для вождя (st_209, запад 8). Канон: «Вход в гору. Пять этажей вниз, комнат за сотню. Построено для вождя — на случай. Случая не было; вождь здесь не жил.» На обороте:
// «Теперь музей. Вход платный.» Бетонный лоб в южном склоне, под башней с табличкой; крылья держат насыпь. Перед гермодверью в чистом поле один турникет: в его проходе выросла трава, а рядом,
// мимо него, протоптано до голой земли. Камера под козырьком смотрит не на турникет, а на эту тропу: внутри, по канону, экспозиция о слежке. Дежурная лампа горит день и ночь: ждут.
// От башни через гребень тянется лоток и уходит под порог. Ответ: штурвал доворачивается сам, дверь подаётся.
// ═══════════════════════════════════════
import { frame, tray, smooth } from './waykit.js';
import { C, T, NIGHT, BONE, TAU, cl, mix, roll, soil, face, trodden, tuft, down, along, DIRT } from './way_low_kit.js';

export const AT = [3006, 16770], F = frame([0, 1]);
const W = 24, H = 38, HW = 9, DH = 28, RE = 8, LEAF = { w: 17.4, h: 27, t: 3.6 }, WHEEL = [-8.7, 14.6], LAMP = [0, 34.2, 2.6];
const TURN = { x: 9.6, z0: 26, z1: 41, rail: -1.5 };                                                      // турникет: тумба справа, поручень слева, проход между ними
const HOLE = [[-10.5, -1.5], [10.5, -1.5], [10.5, -46], [-10.5, -46]];
const state = { a: 0, hot: false };                                                          // hot — кольцо сгорело: дверь стоит открытой
// насыпь: гребень над дверью сходит к верху холма, бока — откосом до земли
const line = (P, v) => { if (v >= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (v >= P[i][0]) return mix(P[i][1], P[i - 1][1], (v - P[i][0]) / (P[i - 1][0] - P[i][0])); return P.at(-1)[1]; };
const RIDGE = [[0, 41.4], [-20, 41], [-36, 37], [-50, 31], [-64, 25], [-84, 14]], wing = x => Math.max(0, Math.abs(x) - W) * 0.42;
export const berm = (x, z) => { const d = Math.max(0, Math.abs(x) - W + 1), b = line(RIDGE, z - wing(x)) - d * 0.86 - d * d * 0.0024; return b + 0.7 * Math.sin(x * 0.21 + z * 0.13) + 0.5 * Math.sin(x * 0.09 - z * 0.27); };

function mound(m, h, hot) {
  const X = [-74, -64, -55, -46, -38, -31, -24.5, -16, -8, 0, 8, 16, 24.5, 31, 38, 46, 55, 64, 74], S = [0.8, 5, 11, 18, 26, 35, 45, 56, 68], id = m.id();
  m.loft(S.map(s => X.map(x => { const z = wing(x) - s; return [x, Math.max(berm(x, z), h(x, z) - 1.4), z]; })), { ...DIRT(h.tone, id), open: true });
  if (hot) return; const o = { ...T(0.5), id: m.id() }; for (let k = 0; k < 26; k++) { const x = -60 + 120 * roll(k, 3), z = wing(x) - 2 - 30 * roll(k, 5), y = berm(x, z); if (y > h(x, z) + 1) tuft(m, x, y - 0.4, z, 4, 3.4, k + 40, o); }
}
// крыло: стенка, что держит откос; верх — по насыпи
function wingWall(m, h, s) {
  const X = [24, 33, 42, 51, 60, 68], id = m.id(), con = { ...T(0.56), id }, cap = { ...T(0.74), id: m.id() }, seam = { ...T(0.22), id: m.id() }, top = x => berm(x, wing(x) - 1) + 1.7, P = x => [s * x, wing(x)];
  for (let i = 0; i + 1 < X.length; i++) { const [a, za] = P(X[i]), [b, zb] = P(X[i + 1]), ya = top(X[i]), yb = top(X[i + 1]), ga = h(a, za) - 5, gb = h(b, zb) - 5, n = [-s * 0.4, 0, 1];
    face(m, [[a, ga, za], [b, gb, zb], [b, yb, zb], [a, ya, za]], con, n); face(m, [[a, ga, za - 3], [b, gb, zb - 3], [b, yb, zb - 3], [a, ya, za - 3]], con, [0, 0, -1]); face(m, [[a, ya, za + 0.7], [b, yb, zb + 0.7], [b, yb, zb - 3.4], [a, ya, za - 3.4]], cap, [0, 1, 0]); face(m, [[a, ya - 1.5, za + 0.7], [b, yb - 1.5, zb + 0.7], [b, yb, zb + 0.7], [a, ya, za + 0.7]], cap, n);
    for (let y = 5; y < 38; y += 5.4) { const ka = ya - 1.8 - y, kb = yb - 1.8 - y; if (ka < 0.4) continue; const u = kb < 0 ? cl(ka / (ka - kb), 0, 1) : 1, xe = mix(a, b, u), ze = mix(za, zb, u); m.quad([a, y, za + 0.06], [xe, y, ze + 0.06], [xe, y + 0.22, ze + 0.06], [a, y + 0.22, za + 0.06], seam); } }
  const [e, ze] = P(X.at(-1)); face(m, [[e, h(e, ze) - 5, ze], [e, h(e, ze) - 5, ze - 3], [e, top(X.at(-1)), ze - 3], [e, top(X.at(-1)), ze]], con, [s, 0, 0]);
}
function portal(m, h) {
  const con = { ...T(0.6), id: m.id() }, Y = -6, q = 13, up = 31;
  for (const s of [-1, 1]) { m.quad(...(s < 0 ? [[-W, Y, 0], [-q, Y, 0], [-q, up, 0], [-W, up, 0]] : [[q, Y, 0], [W, Y, 0], [W, up, 0], [q, up, 0]]), con); face(m, [[s * q, Y, 0], [s * HW, Y, -RE], [s * HW, DH, -RE], [s * q, up, 0]], T(s < 0 ? 0.62 : 0.5, { id: m.id() }), [-s, 0, 0.5]); }
  m.quad([-W, up, 0], [W, up, 0], [W, H, 0], [-W, H, 0], con); face(m, [[-q, up, 0], [q, up, 0], [HW, DH, -RE], [-HW, DH, -RE]], T(0.4, { id: m.id() }), [0, -1, 0.3]);
  // доски опалубки — на лбу, не на откосах проёма
  { const o = { ...T(0.24), id: m.id() }; for (let y = 5; y < H - 1; y += 5.4) for (const [a, b] of y < up ? [[-W, -q], [q, W]] : [[-W, W]]) m.quad([a, y, 0.06], [b, y, 0.06], [b, y + 0.22, 0.06], [a, y + 0.22, 0.06], o); for (const [x, y] of [[-19, 5], [-17, 15.8], [18.4, 10.4], [20, 21.2], [-20.5, 26.6]]) m.quad([x, y, 0.06], [x + 0.22, y, 0.06], [x + 0.22, y + 5.4, 0.06], [x, y + 5.4, 0.06], o); }
  // козырёк: скошен снизу, тень ложится на дверь
  { const a = W + 3, P = [[-6, H], [3, H], [9, H + 1.7], [9, H + 4.2], [-6, H + 4.2]], o = { ...T(0.72), id: m.id() }, u = { ...T(0.3), id: m.id() }; for (let i = 0; i < 4; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1]; m.quad([a, y0, z0], [a, y1, z1], [-a, y1, z1], [-a, y0, z0], i < 2 ? u : i === 2 ? { ...T(0.8), id: m.id() } : o); } for (const s of [-1, 1]) face(m, P.map(([z, y]) => [s * a, y, z]), o, [s, 0, 0]); }
  // порог и плита перед ним
  m.box(-W, -5, -RE - 4, W, 0.02, 13, T(0.34)); m.box(-HW, 0, -RE - 1.4, HW, 1, -RE + 0.6, T(0.7));
  // стальная рама проёма: уже дверного полотна — оно ложится на неё снаружи
  { const o = { ...T(0.2), id: m.id() }; for (const s of [-1, 1]) m.box(s > 0 ? 7.4 : -HW, 0, -RE - 1.2, s > 0 ? HW : -7.4, DH, -RE + 0.05, o); m.box(-HW, 26.2, -RE - 1.2, HW, DH, -RE + 0.05, o); }
}
// за дверью: площадка и ступени вниз. Стоящий у порога видит правую стену: по ней под уклон идут черта краски, поручень и лоток, что нырнул под порог снаружи; свет от двери по ней сходит на нет
const RUN = 4.2, RISE = 2.4, LAND = -17, floorY = z => (z > LAND ? 0 : (z - LAND) / RUN * RISE);
function inside(m) {
  const N = 11, Z = [-RE - 1, -13, LAND]; for (let k = 1; k <= 8; k++) Z.push(LAND - k * 5.2); const id = m.id(), id2 = m.id(), roof = m.id(), L = Z.length - 1;
  for (let i = 0; i < L; i++) { const a = Z[i], b = Z[i + 1], q = cl(1 - i / (L - 2.6), 0, 1), fa = floorY(a), fb = floorY(b), night = q < 0.06, wall = (t, e, k) => (night ? { ...NIGHT, id } : { ...T(t, { emis: e * q * q }), id: k });
    for (const s of [-1, 1]) { const x = s * HW, lit = s > 0 ? 1 : 0.5; face(m, [[x, fa - 3, a], [x, fb - 3, b], [x, fb + 12, b], [x, fa + 12, a]], wall(0.2, 0.05, id), [-s, 0, 0]); face(m, [[x, fa + 12, a], [x, fb + 12, b], [x, fb + 27, b], [x, fa + 27, a]], wall(0.6, 0.62 * lit, id2), [-s, 0, 0]); }
    face(m, [[-HW, fa + 27, a], [HW, fa + 27, a], [HW, fb + 27, b], [-HW, fb + 27, b]], wall(0.3, 0.2, roof), [0, -1, 0]); }
  m.box(-HW, -3, LAND, HW, 0, -RE - 1, { ...T(0.42), id: m.id(), skip: 'dlrb' }); down(m, -HW, HW, 0, LAND, N, RUN, RISE, { tone: 0.6, fade: 9 });
  const e = Z.at(-1), y = floorY(e); m.quad([-HW, y - 5, e + 0.2], [HW, y - 5, e + 0.2], [HW, y + 30, e + 0.2], [-HW, y + 30, e + 0.2], NIGHT);
  tray(m, [[HW - 0.3, 17.4, -RE - 1.4], [HW - 0.3, 17.4, LAND], [HW - 0.3, 17.4 + floorY(LAND - 31), LAND - 31]], { up: [-1, 0, 0], led: false });
  m.tube([[HW - 1.6, 11.4, -RE - 2.4], [HW - 1.6, 11.4, LAND + 0.6], [HW - 1.6, 11.4 + floorY(LAND - 27), LAND - 27]], 0.5, 5, { ...BONE, id: m.id() });
}
function turnstile(m, h, hot) {
  const { x, z0, z1, rail } = TURN, y = Math.max(h(x, z0), h(x, z1), h(rail, z0)) + 0.4, zm = (z0 + z1) / 2, steel = { ...T(0.34), id: m.id() };
  m.box(rail - 2.4, y - 4, z0 - 3, x + 6.4, y, z1 + 3, T(0.4));                                           // своя плита
  m.push().move(0, y, 0);
  m.box(x, 0, z0, x + 4.2, 13.4, z1, steel); m.box(x - 0.35, 13.4, z0 - 0.4, x + 4.6, 14.4, z1 + 0.4, T(0.74)); m.box(x + 1.1, 14.4, z1 - 3.4, x + 3.2, 14.8, z1 - 1.4, NIGHT);   // тумба, крышка, щель под жетон
  m.box(x - 0.1, 8, zm - 3, x, 13, zm + 3, T(0.2));
  { const o = { ...BONE, id: m.id() }, c = [x - 0.6, 10.9, zm], L = 9.6; for (const d of [[-1, 0, 0], [-0.25, -0.75, -0.612], [-0.25, -0.75, 0.612]]) m.tube([c, c.map((v, k) => v + d[k] * L)], 0.5, 6, { ...o, cap: true }); m.push().move(x, 11.4, zm).rotZ(Math.PI / 4).lathe([[1.7, 0], [1.7, 1.5], [0, 1.9]], 9, { smooth: true, ...T(0.5) }).pop(); }
  m.tube([[rail, -1, z0 + 0.6], [rail, 13.4, z0 + 0.6], [rail, 14.2, z0 + 1.6], [rail, 14.2, z1 - 1.6], [rail, 13.4, z1 - 0.6], [rail, -1, z1 - 0.6]], 0.55, 6, { ...BONE, id: m.id() });
  m.pop();
  if (!hot) { const o = { ...T(0.62), id: m.id() }; for (let k = 0; k < 11; k++) { const u = rail + 1.6 + (x - rail - 3) * roll(k, 71), v = z0 - 2 + (z1 - z0 + 4) * roll(k, 73); tuft(m, u, y - 0.2, v, 5, 4.6 + 2 * roll(k, 75), k + 80, o); } }   // в проходе — трава
}
// лоток: от башни через гребень, по насыпи и лбу — в щель у порога
function cable(m, h) {
  const on = (x, z, d = 0.7) => [x, Math.max(h(x, z), berm(x, z)) + d, z], run = [[58, -78], [51, -62], [45, -46], [38, -30], [30, -16], [21, -4.5]].map(([x, z]) => on(x, z)), roof = H + 4.7;
  tray(m, [...run.slice(0, -1), [21, roof, -6], [19.6, roof, 9.6]], { up: [0, 1, 0] }); tray(m, [[19.6, roof, 9.8], [19.6, H + 1, 9.8], [19.6, H - 2.4, 0.8], [19.6, 0.4, 0.8], [19.6, -3, 0.8]], { up: [0, 0, 1], led: false });
  { const o = { ...T(0.3), id: m.id() }; for (const y of [8, 18, 28]) m.box(17.4, y, 0, 21.8, y + 0.9, 0.9, o); }
  m.box(16.6, 0, 0.1, 22.6, 0.5, 5.6, T(0.3)); m.quad([17.3, 0.56, 5], [21.9, 0.56, 5], [21.9, 0.56, 0.2], [17.3, 0.56, 0.2], NIGHT);     // приямок
}
// перила на крыше входа: за ними обрыв
function rails(m) { const o = { ...T(0.62), id: m.id() }, a = W + 2, z = -20.6, y = (u, v) => berm(u, v) - 0.6, P = [[-a, -3], [-a, z], [-a / 2, z], [0, z], [a / 2, z], [a, z], [a, -3]]; for (const [u, v] of P) m.tube([[u, y(u, v) - 1.5, v], [u, y(u, v) + 8.6, v]], 0.36, 5, o); for (const h of [4.6, 8.6]) m.tube(P.map(([u, v]) => [u, y(u, v) + h, v]), 0.26, 4, o); }
// камера под козырьком: музей о слежке. Смотрит не на турникет, а туда, где ходят
function camera(m) { const x = -W + 1.4, y = H - 1.6, z = 6.4, o = { ...T(0.6), id: m.id() }; m.box(x - 0.5, y, z - 0.5, x + 0.5, H + 1, z + 0.5, T(0.3)); m.push().move(x, y - 0.6, z).rotY(0.34).rotX(0.72); m.box(-1.05, -0.95, -2.2, 1.05, 0.95, 2.6, o); m.box(-1.35, 0.95, -2.4, 1.35, 1.25, 3.5, { ...T(0.74), id: m.id() }); m.push().move(0, 0, 2.6).rotX(Math.PI / 2).lathe([[0.72, 0], [0.72, 0.5]], 8, { smooth: true, cap: 'u', ...NIGHT, id: m.id() }).pop(); m.pop(); }
export function build(m, g, o = {}) {
  const h = soil(F, g); state.hot = !!o.hot; F.into(m); mound(m, h, o.hot); wingWall(m, h, -1); wingWall(m, h, 1); portal(m, h); inside(m); rails(m); camera(m); turnstile(m, h, o.hot); cable(m, h);
  if (!o.hot) trodden(m, h, [[-46, 132, 2.6], [-38, 104, 3.4], [-24, 74, 3.8], [-15.6, 48, 4.4], [-12.4, 30, 4.6], [-8, 18, 5], [-3, 12.8, 5.6]], 0.54);
  if (o.hot || !o.live) { leaf(m, o.hot ? 0.9 : 0, o.hot ? 1 : 0); lamp(m, !o.hot); }                          // сгорело кольцо — живого в нём нет: дверь стоит приоткрытой, лампа погасла
  m.pop(); return m;
}
// полотно: петли справа, открывается наружу; a — насколько открыто, w — сколько провернулся штурвал
function leaf(m, a, w) {
  const { w: LW, h: LH, t } = LEAF, o = { ...T(0.2), id: m.id() }, e = { ...T(0.46), id: m.id() }, c = 2.2, R = [[-LW + c, 0.8], [-c, 0.8], [0, 0.8 + c], [0, LH - c], [-c, LH], [-LW + c, LH], [-LW, LH - c], [-LW, 0.8 + c]];
  m.push().move(HW - 0.3, 0.4, -RE + 0.1).rotY(a * 1.74);
  m.poly(R.map(([x, y]) => [x, y, t * 0.4]), o); m.poly(R.slice().reverse().map(([x, y]) => [x, y, -t * 0.6]), { ...T(0.24), id: m.id() }); for (let i = 0; i < 8; i++) { const [x0, y0] = R[i], [x1, y1] = R[(i + 1) % 8]; m.quad([x0, y0, -t * 0.6], [x1, y1, -t * 0.6], [x1, y1, t * 0.4], [x0, y0, t * 0.4], e); }
  { const b = { ...BONE, id: m.id() }, r = 3.7, n = 14; m.push().move(WHEEL[0], WHEEL[1], -t * 0.6); m.tube(Array.from({ length: n + 1 }, (_, k) => [Math.cos(k / n * TAU) * r, Math.sin(k / n * TAU) * r, -2]), 0.42, 5, b); for (let k = 0; k < 3; k++) { const q = k / 3 * TAU + 0.5 - w * TAU * 1.35; m.tube([[0, 0, 0], [Math.cos(q) * r, Math.sin(q) * r, -2]], 0.34, 4, b); } m.pop(); }   // изнутри — такой же, поменьше
  const z = t * 0.4, rib = { ...T(0.4), id: m.id() }; for (const y of [5.4, 22.4]) m.box(-LW + 1.2, y, z, 0.6, y + 1.7, z + 0.9, rib);
  { const p = { ...T(0.5), id: m.id() }; for (const y of [4.6, 21.6]) m.push().move(0.7, y, z + 0.2).lathe([[1.25, 0], [1.25, 3.3]], 8, { smooth: true, cap: 'ud', ...p }).pop(); }                                    // петли
  { const p = { ...T(0.62), id: m.id() }; for (const [x, y, s] of [[-LW + 0.6, 9.6, 1], [-LW + 0.6, 18.6, 1], [-0.6, 13.8, -1]]) m.push().move(x + s * 0.8, y, z + 0.6).rotZ(s * (0.1 + 1.1 * w)).box(-1.8, -0.5, -0.5, 1.8, 0.5, 0.5, p).pop(); }                   // задрайки
  m.push().move(WHEEL[0], WHEEL[1], z).rotZ(-w * TAU * 1.35); { const b = { ...BONE, id: m.id() }, r = 4.7, n = 18; m.tube(Array.from({ length: n + 1 }, (_, k) => [Math.cos(k / n * TAU) * r, Math.sin(k / n * TAU) * r, 2.7]), 0.52, 6, b); for (let k = 0; k < 5; k++) { const q = k / 5 * TAU + 0.3; m.tube([[0, 0, 2.2], [Math.cos(q) * r, Math.sin(q) * r, 2.7]], 0.36, 5, b); } m.push().rotX(Math.PI / 2).lathe([[1.3, 0], [1.3, 2.6], [0.7, 3.1], [0, 3.1]], 9, { smooth: true, ...b, id: m.id() }).pop(); } m.pop();
  m.pop();
}
// дежурная лампа в клетке
function lamp(m, on) {
  const [x, y, z] = LAMP; m.push().move(x, y, z - 2.6); m.box(-2.2, -1.5, 0, 2.2, 1.5, 0.7, T(0.3)); m.push().rotX(Math.PI / 2).lathe([[1.5, 0.6], [1.5, 1.6], [0.9, 2.5], [0, 2.8]], 8, { smooth: true, ...(on ? { tone: 1, code: C.CANDLE, emis: 2 } : T(0.4)) }).pop(); { const o = { ...T(0.2), id: m.id() }; for (let k = 0; k < 3; k++) { const q = k / 3 * Math.PI; m.tube([[Math.cos(q) * 1.9, Math.sin(q) * 1.9, 0.7], [Math.cos(q) * 1.6, Math.sin(q) * 1.6, 2.4], [0, 0, 3.2], [-Math.cos(q) * 1.6, -Math.sin(q) * 1.6, 2.4], [-Math.cos(q) * 1.9, -Math.sin(q) * 1.9, 0.7]], 0.14, 3, o); } } m.pop();
}
// ответ: сперва штурвал, потом полотно; дальше так и стоит
export const turned = t => smooth((t - 0.05) / 1.25), opened = t => { const k = cl((t - 0.95) / 1.9, 0, 1); return k * k * (3 - 2 * k) * 0.94 + 0.06 * smooth((t - 0.9) / 0.35); };
export function live(m, tk, E, g, mem) {
  const t = E.deed ?? Infinity, on = Number.isFinite(t), a = on ? opened(t) : 0, w = on ? turned(t) : 0; state.a = a;
  if (on && !mem.said) { mem.said = true; if (t < 0.6 && E.sfx) { E.sfx.creak?.(); E.sfx.hermo?.(); } }
  F.into(m); leaf(m, a, w);
  lamp(m, true);
  m.pop();
}
// по чему ходят: за дверью — площадка и ступень, снаружи — плиты и насыпь. Крыша над дверью закрыта перилами: пол у места один, а здесь их два — над головой и под ногами
export function floor(x, z, g) {
  const [u, v] = F.own(x, z); if (Math.abs(u) < HW && v < -RE + 2 && v > -21.6) return floorY(v); if (Math.abs(u) < W && v <= 13 && v >= -RE + 2) return 0;
  const h = soil(F, g); if (u > TURN.rail - 2.4 && u < TURN.x + 6.4 && v > TURN.z0 - 3 && v < TURN.z1 + 3) return Math.max(h(TURN.x, TURN.z0), h(TURN.x, TURN.z1), h(TURN.rail, TURN.z0)) + 0.4;
  if (v < wing(u) - 1) { const b = berm(u, v); if (b > h(u, v)) return b; } return undefined;
}
const SHUT = 0, FEET = [[-HW - 0.6, HW + 0.6, -13, -4.4], [-28, -HW - 0.2, -13, 3.6], [HW + 0.2, 28, -13, 3.6], [-27, 27, -22, 1, undefined, 26], [-HW, HW, -46, -21, 20],
  ...along([-24, 0], [-68, 18.5], 4.4), ...along([24, 0], [68, 18.5], 4.4), [TURN.x - 3.6, TURN.x + 7.4, TURN.z0 - 3, TURN.z1 + 3], [TURN.rail - 3, TURN.rail + 1.6, TURN.z0 - 2, TURN.z1 + 2], [TURN.rail, TURN.x, 31, 36], [HW - 0.6, 13.6, -8, 12.4]];
export const ROW = ['way_bunker', AT, { stone: true }, build, 1, [0, 0], FEET, [-80, 80, -78, 74], { live, lives: [], floor, floorBox: [-78, 78, -84, 48], holes: [['p', ...HOLE.map(([x, z]) => F.world(x, z))]], feetOn: i => (i === SHUT ? state.a < 0.5 && !state.hot : i === FEET.length - 1 ? state.a > 0.3 || state.hot : true), view: [120, 4],
  lamps: [{ x: 0, y: 25, z: 15, r: 74, k: 1, breath: 0.03, flicker: 0, ph: 0.3, dot: false, stop: p => p, at: p => ({ x: 0, y: 25, z: 15, k: 0.55 + 0.5 * smooth((p - 0.4) / 0.08) * (1 - smooth((p - 0.93) / 0.05)) }) }] }];
export const DOOR = { station: 'st_209', thing: 'way_bunker', at: AT, out: [-0.36, 0.933], steps: 15, how: 'stairs', h: 15 };
