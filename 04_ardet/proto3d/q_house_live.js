// ═══════════════════════════════════════
// ДОМ СНАРУЖИ · ЖИВОЕ И МЕЛОЧЬ ВБЛИЗИ — форма и замысел — в q_house.js.
//   Живёт: ставня на одной петле — низ отошёл к окну и на ветру скребёт по доскам; засов на двери — снаружи, звякает, когда ступишь на крыльцо; занавеску тянет сквозняком; угол жести хлопает, а в красный полдень
//   щёлкает; в дождь с края капает, из трубы течёт, кончился — ещё капает; ночью постоял рядом — скрипнул дом: дерево остывает.
//   Вблизи (close): гвозди и трещины; опилки под свежей доской; дуги от ставни; держатели ярлыков на ступени; клёпка жести; гнёзда от ступеньки в лестнице; швы кладки, где нет доски; круг от стакана на подоконнике.
// Меры и оси — дома (q_house.js). Чистый модуль (test/q_house.mjs)
// ═══════════════════════════════════════
import { T, TAU } from './inks.js';
import { HS, liveWakeHouse } from './wakehouse.js';
import { cl, mix, roll, sound } from './roadkit.js';
import { knockOf, creakOf } from './soundgrain.js';
import { AIR } from './skyair.js';
import { F, NIGHT, BONE, GONE, rect, disc, seq, tilted, LEAN, WALL, on, NY, NZ, EDGE, PANEL, panelAt, boardsOf, rise, DRUM, STEP, PIPE, LADDER, rung, flatAt } from './q_house.js';

// ── СТАВНЯ ── дверца приёмного окна: так и осталось в ней оконце с полочкой, куда подавали бумаги. Держит её одна верхняя петля
export const LEAF = { X: 14.55, Y: 13.5, W: 3.3, H: 7.9, REST: 0.15, MIN: 0.03, MAX: 0.33 };
const gustAt = (t, w) => cl(w, 0, 1.4) * (0.5 + 0.5 * Math.sin(t * 0.83 + 1.3 * Math.sin(t * 0.31))) * (0.62 + 0.38 * Math.sin(t * 2.27 + 0.6));
// S: a — насколько отвисла, v — куда идёт. Отдаёт размах, когда повернула назад: тогда скрипит
export function leafStep(S, dt, wind, t) {
  const v0 = S.v, f = -13 * (S.a - LEAF.REST) - 1.7 * S.v - 2.6 * gustAt(t, wind); S.v += f * dt; S.a += S.v * dt; if (S.a < LEAF.MIN || S.a > LEAF.MAX) { S.a = cl(S.a, LEAF.MIN, LEAF.MAX); S.v *= -0.25; }
  if (v0 * S.v < 0) { const w = Math.abs(S.a - (S.turn ?? LEAF.REST)); S.turn = S.a; return w; } return 0;
}
export function shutter(m, a, near = true) {
  const { X, Y, W, H } = LEAF, z = 0.28, d = z + 0.2, wood = T(0.5, { id: m.id() }), b = (x0, y0, x1, y1, o = wood, z0 = z, z1 = d) => m.box(x0, y0, z0, x1, y1, z1, { ...o, skip: 'b' }); m.push().move(X, Y, 0).rotZ(-a).move(0, -H + 0.45, 0); if (!near) { b(0, 0, W, H); m.pop(); return; }
  for (const [x0, y0, x1, y1] of [[0, 0, 0.6, H], [W - 0.6, 0, W, H], [0.6, 0, W - 0.6, 0.7], [0.6, H - 0.75, W - 0.6, H], [0.6, 3.1, W - 0.6, 3.7]]) b(x0, y0, x1, y1); b(0.6, 0.7, W - 0.6, 3.1, T(0.4, { id: m.id() }), z, z + 0.14);  // обвязка, филёнка; выше перекладины — оконце насквозь, над ним дуга
  for (const f of [x => x, x => W - x]) F(m, [[f(0.6), 6, d], [f(0.6), H - 0.75, d], [W / 2, H - 0.75, d], [f(1.05), 6.75, d]], [0, 0, 1], wood);
  b(0.35, 3.7, W - 0.35, 3.95, T(0.16, { id: m.id() }), z, z + 0.72); b(0.55, 2.65, W - 0.55, 3, T(0.92, { id: m.id() }), d, d + 0.06); for (const x of [0.75, W - 0.95]) F(m, [[x, 3.7, d], [x + 0.2, 3.7, d], [x + 0.2, 3.7, z + 0.66], [x, 3.7, z + 0.66]], [0, -1, 0], T(0.3));  // полочка и дощечка под ней: слов на ней нет
  m.box(-0.35, H - 0.75, d, 1.7, H - 0.35, d + 0.07, T(0.14)); m.push().move(0.1, 0.9, d).rotZ(a * 2.2 - 0.5).box(-0.1, -1.5, 0, 0.26, 0, 0.07, T(0.14)).pop(); m.pop();  // верхняя петля держит, нижняя болтается
}
// занавеска: выцвела, отдёрнута наполовину, висит на шнурке. blow — насколько её отнесло внутрь
export function curtain(m, x0, x1, blow = 0) {
  const [y0, y1] = HS.WIN_Y, n = 12, W = (x1 - x0) * 0.54;
  m.loft(seq(5, j => { const v = j / 4; return seq(n + 1, i => { const u = i / n; return [x0 + 0.06 + W * u * (1 - 0.34 * Math.sin(Math.PI * 0.8 * v) * u), mix(y1 - 0.3 - 0.34 * Math.sin(Math.PI * u * 0.54), y0 + 0.3 + 0.16 * Math.sin(u * 9), v), -0.78 + 0.13 * Math.cos(i * 1.57) * (0.45 + 0.55 * v) - blow * v * v * (0.3 + u)]; }); }), { ...T(0.66), open: true, hatch: 'along', id: m.id() });
  m.tube([[x0, y1 - 0.28, -0.78], [(x0 + x1) / 2, y1 - 0.64, -0.78], [x1, y1 - 0.24, -0.78]], 0.05, 3, T(0.7));
}
// ── ДВЕРЬ С УЛИЦЫ ── кованые петли и засов. Засов висит, не задвинут, и на досках под ним дуга: задвигали его часто
export function doorFace(m, open, sw = 0) {
  const X = 7, Y = 9.7, L = 2.5, z = 0.2, e = z + 0.06, iron = T(0.56, { id: m.id() }), put = (P, k, o) => F(m, P.map(p => [...p, k]), [0, 0, 1], o), arc = T(0.42, { id: m.id() }), P = (q, r) => [X + Math.sin(q) * r, Y - Math.cos(q) * r]; m.push().move(HS.DOOR.x0, 0, -0.5).rotY(-1.75 * open);
  for (const y of [3.4, 11.5]) { put([[0.05, y - 0.24], [4.6, y - 0.13], [4.6, y + 0.13], [0.05, y + 0.24]], e, iron); for (const s of [-1, 1]) put([[4.5, y], [5.1, y + s * 0.52], [5.55, y + s * 0.34], [5, y + s * 0.1]], e, iron); put([[4.6, y - 0.12], [5.9, y], [4.6, y + 0.12]], e, iron); }
  for (let i = 0; i < 6; i++) { const a = -0.25 + i * 0.27, b = a + 0.27; if (P(b, L)[0] > 7.9) break; put([P(a, L - 0.1), P(b, L - 0.1), P(b, L + 0.03), P(a, L + 0.03)], z + 0.02, arc); }
  m.push().move(X, Y, z).rotZ(sw + 0.05); m.box(-0.17, -L, 0.05, 0.17, 0.3, 0.2, T(0.7, { id: m.id(), skip: 'b' })); m.box(-0.1, -0.1, 0.2, 0.1, 0.1, 0.3, NIGHT); m.pop(); m.pop();
}
export const swingStep = (S, dt) => { S.v += (-58 * S.a - 3.4 * S.v) * dt; S.a += S.v * dt; };

// ── ХОД ── капля: u — доля пути по времени
const drop = (m, x, y0, y1, z, u, o) => { const y = y0 - (y0 - y1) * u * u, l = 0.16 + 0.5 * u; F(m, [[x - 0.05, y, z], [x + 0.05, y, z], [x + 0.03, y + l, z], [x - 0.03, y + l, z]], [0, 0, 1], o); F(m, [[x, y, z - 0.05], [x, y, z + 0.05], [x, y + l, z + 0.03], [x, y + l, z - 0.03]], [1, 0, 0], o); };
const HINGE = creakOf('hinge', [13, 26, 10], 0.7), BEAM = creakOf('beam', [14, 27, 17], 0.9, 0.1), DRIP = [0.16, b => b.drops(1, 2, 620, 1500, 0.05)], at0 = () => ({ a: 0, v: 0 });
export function liveShell(m, tk, E, g = () => 0, mem = {}) {
  const t = tk / 60, dt0 = mem.t === undefined ? 0 : t - mem.t, go = dt0 > 0 && dt0 < 3 && !E.paper, dt = go ? Math.min(dt0, 0.25) : 0, ex = E.x ?? 0, ez = E.z ?? 99, D = Math.hypot(ex, ez + 15), near = D < 100, wind = (E.wind || 0) * (E.calm ? 0.35 : 1), door = (E.house || {}).door || 0, s = Math.floor(t); mem.t = t;
  const S = mem.leaf ||= { a: LEAF.REST, v: 0 }, B = mem.bolt ||= at0(), K = mem.cloth ||= at0(), Z = mem.tin ||= at0(), once = (k, gap, f) => { if (near && t - (mem[k] ?? -9) > gap) { mem[k] = t; f(); } }; if (mem.door === undefined) mem.door = door;
  for (let left = dt; left > 1e-6; left -= 0.02) { const h = Math.min(left, 0.02), at = t - left, q = leafStep(S, h, wind, at), w = gustAt(at + 5, wind), was = Z.a; swingStep(B, h);
    if (q > 0.035) once('said', 1.7, () => sound(E, 'qh-leaf', HINGE, 16, 1, { R: 110, lv: 0.05 * cl(q / 0.16, 0.25, 1), rate: 0.86 + 0.2 * roll(s, 3) }));
    K.v += (9 * (0.55 * gustAt(at + 2, wind) - 0.9 * cl((door - mem.door) / dt, -1, 1) - K.a) - 2.4 * K.v) * h; K.a += K.v * h;  // открыл дверь — потянуло
    Z.v += (-30 * Z.a - 3 * Z.v + (w > 0.34 ? 26 * (w - 0.34) * (1 + Math.sin(t * 11)) : 0)) * h; Z.a += Z.v * h; if (Z.a < 0) { Z.a = 0; if (Z.v < -0.5 && was > 0) once('clap', 2.6, () => sound(E, 'qh-tin', knockOf('tin', 3), -13, 8, { R: 130, lv: 0.03, rate: 0.55 })); Z.v *= -0.2; } if (Z.a > 0.8) { Z.a = 0.8; Z.v = 0; } }
  mem.door = door;
  // шаг по крыльцу
  if (Math.abs(ex) < 6.4 && ez > -0.9 && ez < 2.7) { if (mem.px !== undefined) { mem.path = (mem.path ?? 9) + Math.hypot(ex - mem.px, ez - mem.pz); if (go && mem.path > 2.3) { const n = mem.steps = (mem.steps || 0) + 1, k = 0.7 + 0.5 * roll(n, 7); mem.path = 0; B.v += (n % 2 ? 1 : -1) * 2.6 * k; sound(E, 'qh-bolt', knockOf('latch', 1.6), 3, 0.3, { R: 40, lv: 0.055 * k, rate: 0.82 + 0.22 * roll(n, 8) }); sound(E, 'qh-bolt2', knockOf('iron', 2.4), 3, 0.3, { R: 40, lv: 0.02 * k, rate: 1.7, at: 0.14 }); } } } else mem.path = 9;
  mem.px = ex; mem.pz = ez;
  // ночью дерево остывает: постоял рядом — дом скрипнул
  if (go && E.sky && E.sky.night && (E.still || 0) > 6 && D < 46) { mem.cool = (mem.cool ?? 4) - dt; if (mem.cool < 0) { mem.cool = 22 + 16 * roll(s, 9); S.v += 0.1; sound(E, 'qh-beam', BEAM, 4, -12, { R: 90, lv: 0.045, rate: 0.72 + 0.2 * roll(s, 10) }); } }
  // красный полдень: жесть нагрелась — щёлкнула, остыла — щёлкнула
  const hot = AIR.noon > 0.5; if (go && mem.hot !== undefined && mem.hot !== hot) { Z.v += 5; if (D < 90) sound(E, 'qh-pop', knockOf('tin', 1.4), -3, -4, { R: 150, lv: 0.06, rate: 0.5 }); } mem.hot = hot;
  tilted(m, () => { shutter(m, S.a, near); const [la, lb] = PANEL.LOOSE, N = [0, NY, NZ], A = panelAt(0, 0), P = panelAt(la, 0), Q = panelAt(0, lb), q = A.map((v, i) => mix(v, (P[i] + Q[i]) / 2, 0.24 * Z.a) + N[i] * 1.9 * Math.sin(Z.a)); F(m, [q, P, Q], N, T(0.34, { id: 236 })); F(m, [q, P, Q].map(p => [p[0], p[1] - 0.05, p[2] - 0.05]), [0, -NY, -NZ], T(0.2, { id: 236 })); });  // отставший угол щита
  if (!near) return; doorFace(m, door, B.a); curtain(m, ...HS.WIN_S[0], K.a);
  // дождь: с края крыши капает там, где между стропилами просело; из трубы течёт, а кончилось — капает
  const wet = AIR.wet, rain = AIR.hide ? 0 : AIR.drops, c = AIR.t || 0, o = { ...BONE, id: 237 }; if (wet <= 0.06 && rain <= 0.02) return;
  for (let i = 0; i < 6; i++) { const per = mix(5.5, 0.55, cl(rain * 1.6 + 0.12 * wet)), q = c / per + roll(i, 41), n = Math.floor(q), u = (q - n) * per / 0.62, x = -15 + i * 6 + 0.8 * (roll(i, n % 50) - 0.5); if (u < 1) drop(m, x, EDGE - 0.5 - x * Math.sin(LEAN), g(x, 1.9), 1.9, u, o); }
  const [px, oz] = PIPE.OUT, pz = oz + 0.1, py = g(px, oz) + 0.65, gy = g(px, pz + 1.2); if (rain > 0.12) { const k = cl(rain * 1.4, 0.3, 1), R = seq(5, i => [px + 0.06 * Math.sin(c * 9 + i * 2), mix(py, gy + 0.03, (i / 4) ** 2), pz + 1.1 * k * i / 4]); for (let i = 0; i < 4; i++) { const a = R[i], b = R[i + 1], h = 0.2 * k * (1 - 0.12 * i); F(m, [[a[0] - h, a[1], a[2]], [a[0] + h, a[1], a[2]], [b[0] + h * 0.9, b[1], b[2]], [b[0] - h * 0.9, b[1], b[2]]], [0, 0.4, 1], T(0.86, { id: 238 })); } return; }
  const per = 1.5 + 2.6 * (1 - wet), q = c / per, n = Math.floor(q), u = (q - n) * per / 0.24; if (u < 1) drop(m, px, py, gy, pz, u, o); if (mem.drip !== n) { if (mem.drip !== undefined && go) sound(E, 'qh-drip', DRIP, px, pz, { R: 46, lv: 0.035, rate: 0.9 + 0.25 * roll(n, 42) }); mem.drip = n; }
}
export const liveHouse = (m, tk, E, g, mem) => { liveWakeHouse(m, tk, E); liveShell(m, tk, E, g, mem); };

// ── ВБЛИЗИ ──
export function houseNear(m, g = () => 0) {
  const sq = (u, v, r) => rect(u - r, v - r, u + r, v + r), fresh = [], nail = { ...NIGHT, id: 201 }, crack = T(0.16, { id: 202 }), knot = T(0.24, { id: 203 });
  tilted(m, () => {
    for (const side in WALL) for (const [n, B] of boardsOf(side).entries()) { const w = WALL[side], L = B.q - B.p, put = (P, o) => F(m, P.map(([u, v]) => w.at(u, v + B.tl * ((u - B.p) / L * 2 - 1), rise(B, v))), w.out, o), r = k => roll(n, k); if (B.age === 0) fresh.push([w, B]); if (B.t - B.y < 0.9 || L < 1) continue;
      const k = Math.max(1, Math.round(L / 5)); for (let i = 0; i <= k; i++) put(sq(mix(B.p + 0.24, B.q - 0.24, i / k), B.y + (i % 2 ? 0.42 : 1.1), 0.065), nail);  // гвозди — у торцов и через шаг; трещины — от торцов; сучки
      if (B.age === null && r(101) < 0.55) { const s = r(102) < 0.5, l = 1.4 + 3.2 * r(103), v = B.y + 0.35 + 0.8 * r(104), a = s ? B.p : B.q, b = s ? Math.min(B.q, a + l) : Math.max(B.p, a - l); put([[a, v], [a, v + 0.1], [b, v + 0.12 * (r(105) - 0.5)]], crack); }
      if (r(106) < 0.3 && L > 3) put(disc(mix(B.p + 1, B.q - 1, r(107)), B.y + 0.55 + 0.5 * r(108), 0.22, 6, 0.13), knot); }
    { const o = T(0.9, { id: 204 }), P = (q, r) => [LEAF.X - Math.sin(q) * r + Math.cos(q) * 0.2, LEAF.Y - Math.cos(q) * r]; for (const r of [7.25, 7.05, 6.6]) for (let i = 0; i < 6; i++) { const a = 0.02 + i * 0.05, b = a + 0.05; on(m, WALL.s, [P(a, r), P(b, r), P(b, r + 0.05), P(a, r + 0.05)], 0.49, o); } }  // ставня скребла
    { const o = T(0.6, { id: 205 }), q = (...a) => on(m, WALL[GONE.side], rect(...a), 0.04, o); for (let i = 0; i < 3; i++) { const v = GONE.y + 0.3 + i * 0.65; q(0.6, v, 29.4, v + 0.07); for (let u = 1 + (i % 2); u < 29; u += 2.1) q(u, v + 0.07, u + 0.07, v + 0.65); } }  // доски нет — видна кладка
    { const o = T(0.16, { id: 206 }), q = (P, k) => F(m, P.map(p => panelAt(...p, k)), [0, NY, NZ], o); for (let i = 0; i < 12; i++) for (const b of [0.35, 6.65]) q(sq(4.4 + i * 1.62, b, 0.09), 1); q(rect(11.45, 0, 11.6, 7), 0.99); }  // клёпка по кромкам щита, шов
  // холст: наличник в две линии — тем же мелом, краска потекла, складки занавески; по кромке гвозди
    { const put = (P, k, o) => on(m, WALL.n, P.map(p => flatAt(...p, 0.82 + k)), 0, o), chalk = { ...BONE, id: 207 }, line = (a, b, c, d, t = 0.07) => { const l = Math.hypot(c - a, d - b) * 2 / t, x = (b - d) / l, y = (c - a) / l; put([[a - x, b - y], [c - x, d - y], [c + x, d + y], [a + x, b + y]], 0.06, chalk); };
      for (const [e, t] of [[3.1, 0.12], [3.55, 0.06]]) { const h = 0.65 + e; line(-e, -3.4, -e, h, t); line(e, -3.4, e, h, t); line(-e, h, e, h, t); } for (const q of [[-3.9, -3.35, 3.9, -3.4, 0.14], [-3.9, -3.75, 3.9, -3.8, 0.08], [-3.1, 3.75, -3.55, 4.2, 0.05], [3.1, 3.75, 3.55, 4.2, 0.05]]) line(...q);
      for (const [x, l] of [[-2.3, 1.1], [-0.7, 0.7], [0.6, 1.5], [1.9, 0.9], [2.5, 1.3]]) line(x, -2.9, x + 0.03, -2.9 - l, 0.09); for (let i = 0; i < 4; i++) { const x = 1.5 + i * 0.36; put([[x, 3.3], [x + 0.05, 3.3], [x + 0.45 + 0.1 * i, -2.9], [x + 0.38 + 0.1 * i, -2.9]], 0.05, { ...NIGHT, id: 208 }); } for (let i = 0; i < 14; i++) put(sq(i % 2 ? 4.1 : -4.1, -4.6 + (i >> 1) * 1.53, 0.07), 0.06, T(0.7, { id: 209 })); }
    for (const v of [LADDER.Y - 0.35, LADDER.Y + 2.6]) on(m, WALL.w, disc(rung(LADDER.GONE), v, 0.15, 6, 0.13), 1.2, T(0.7, { id: 210 }));  // гнёзда от той ступеньки
    { const P = (i, r) => { const f = i / 12 * TAU; return WALL.s.at(-12.02 + Math.cos(f) * r, 7.25, 1 + Math.sin(f) * r * 0.9); }; for (let i = 0; i < 12; i++) F(m, [P(i, 0.3), P(i + 0.9, 0.3), P(i + 0.9, 0.36), P(i, 0.36)], [0, 1, 0], T(0.2, { id: 211 })); }  // круг от стакана
  });
  for (const x of [-4.1, 0, 4.1]) { const tin = T(0.74, { id: m.id() }), q = (a, b, c, d, t = tin) => F(m, rect(x + a, HS.FL - 0.44 + b, x + c, HS.FL - 0.44 + d).map(p => [...p, STEP[3] + 0.015]), [0, 0, 1], t); q(-0.95, -0.26, 0.95, 0.26, T(0.12)); q(-0.95, -0.26, 0.95, -0.18); q(-0.95, 0.18, 0.95, 0.26); q(-0.95, -0.18, -0.87, 0.18); q(0.87, -0.18, 0.95, 0.18); for (const e of [-1.15, 1.15]) q(e - 0.06, -0.06, e + 0.06, 0.06, T(0.9)); }  // держатель: рамка есть, бумаги нет
  // под свежей доской — опилки и два обрезка
  for (const [w, B] of fresh.slice(0, 1)) { const u0 = mix(B.p, B.q, w === WALL.s ? 0.28 : 0.5), sit = (u, n) => { const p = w.at(u, 0, n); return [p[0], g(p[0], p[2]) + 0.05, p[2]]; }; for (let i = 0; i < 44; i++) { const [x, y, z] = sit(u0 + (roll(i, 111) - 0.5) * 4.6 * (0.5 + roll(i, 112)), 1.7 + 2.4 * roll(i, 113) ** 1.4), r = 0.05 + 0.07 * roll(i, 114), a = roll(i, 115) * TAU; F(m, seq(3, k => [x + r * Math.cos(a + k * 2.1), y, z + r * Math.sin(a + k * 2.1)]), [0, 1, 0], { ...BONE, id: 212 }); }
    for (const [d, n, r] of [[-1.3, 2.3, 0.5], [0.9, 3, -0.35]]) m.push().move(...sit(u0 + d, n)).rotY(r).taper(-0.62, -0.42, 0.62, 0.42, -0.02, -0.6, -0.42, 0.44, 0.42, 0.2, T(0.94, { skip: 'd' })).pop(); }
  for (const [a, h, l] of [[0.5, 1.7, 0.5], [0.94, 1.95, 0.4], [-0.18, 0.9, 0.7], [1.5, 1.2, 0.6]]) { const P = (b, y) => [DRUM.X + Math.sin(a + b) * (DRUM.R + 0.04), y, DRUM.Z + Math.cos(a + b) * (DRUM.R + 0.04)]; F(m, [P(-0.07, h), P(0.03, h - l * 0.6), P(0.09, h + 0.1), P(0.02, h + l * 0.5)], [Math.sin(a), 0, Math.cos(a)], T(0.96)); }  // барабан: сколы по рёбрам
  return m;
}
