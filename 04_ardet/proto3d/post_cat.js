// ═══════════════════════════════════════
// ПИСЬМО 5 · КОТ И ЦИНКОВЫЙ ШАР (postmen.js; из XIX века — в кольцо XVIII). Кот играет с жестянкой, и только.
//   Что было. 1870–71, осада Парижа: письма запаивали в полые цинковые шары с лопастями и пускали катиться по дну Сены. Пустили пятьдесят пять, до конца осады не пришёл ни один; их находят до сих пор,
//   и письма из них вручают. 1876: «Нью-Йорк таймс» пошутила, что в Льеже завели кошачью почту, — и полтора века шутку пересказывают как факт. Кошачьей почты не было.
//   Почта, которой не было, доставляет почту, которая не дошла. Вслух этого никто не говорит.
//   Кот — чёрный, той же породы, что у люка (way_cat.js): позы и лепка оттуда. Занят шаром, а не странником: взглянет один раз.
// Оси — почты (postgame.js): ноль — где шар ляжет, +z — откуда катится. Дорога — Q.way(u): минус — ещё идёт, плюс — уже уходит. Меры — единицы мира (7 см): кот сидя — семь с половиной, шар — три.
// Чистый модуль: ни холста, ни страницы (test/letters_b.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { TAU, cl, mix, smooth, ease, part, roll } from './postkit.js';
import { POSE, blend } from './way_cat.js';
import { egg } from './way_yardkit.js';
const BONE = { tone: 1, code: C.BONE, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 };
const V = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), over = v => Math.max(0, v);

// ── ШАР ── ось — по x, крышка — к +x; катится к +z (rotX). Корпус с двумя куполами, вокруг двенадцать гнутых лопастей: в сборе — шар. Крышка отошла, из щели — пачка писем
export const BALL = { R: 1.7, fins: 12, r: 1.02 };
// drawn — крайний лист: 0 на месте, 1 вытянут (взялись), 2 — уже в руке
export function boule(m, drawn = 0) {
  const { R, fins, r } = BALL, zinc = (t, id, more) => ({ tone: t, code: 0, emis: 0.02, id, ...more }), shell = m.id(), rim = m.id();
  // корпус: нижний купол и цилиндр до шва; он в тени лопастей и темнее их
  m.push().rotZ(-Math.PI / 2); m.lathe([[0, -1.6], [0.5, -1.5], [0.84, -1.24], [1.0, -0.86], [r, -0.5], [r, 0.62]], 14, { smooth: true, ...zinc(0.26, shell) }); m.lathe([[r + 0.12, 0.56], [r + 0.12, 0.72]], 14, { smooth: true, ...BONE, id: rim }); m.poly(m.ring(14, 0.7, r + 0.1), { ...NIGHT, id: rim });
  // крышка: приподнята с той стороны, где пачка; под ней — темно
  m.move(0, 0.74, -r).rotX(-0.27 - 0.3 * Math.min(1, drawn)).move(0, 0, r); const lid = m.id(); m.poly(m.ring(14, 0, r + 0.1).reverse(), { ...NIGHT, id: lid }); m.lathe([[r + 0.12, 0], [r + 0.12, 0.15]], 14, { smooth: true, ...BONE, id: lid }); m.lathe([[r, 0.15], [0.97, 0.42], [0.8, 0.68], [0.48, 0.87], [0, 0.95]], 14, { smooth: true, ...zinc(0.6, m.id()) }); m.pop();
  // пачка: сложенные листы веером, каждый своим краем; на крайнем — марка. Такое письмо стоило франк: двадцать сантимов почте, восемьдесят — изобретателям шаров, и эта марка красная
  for (let i = 0; i < (drawn > 1 ? 4 : 5); i++) { const id = m.id(), pull = i === 4 ? 0.95 * drawn : 0, top = 1.36 + 0.24 * roll(i, 5) + (i === 4 ? 0.12 : 0), w = 0.52 + 0.1 * roll(i, 6); m.push().move(0.74 + i * 0.07, 0.3 + pull, 0).rotZ(-0.07 * i - 0.12 * pull).rotX((roll(i, 3) - 0.5) * 0.34); m.box(0, 0, -w, 0.06, top, w, { ...BONE, id });
    if (i === 4) { m.box(0.06, top - 0.42, 0.12, 0.08, top - 0.08, 0.42, { tone: 1, code: C.CINNABAR, emis: 0, id }); for (const [y, z0, z1] of [[top - 0.62, -0.4, 0.3], [top - 0.76, -0.4, 0.1]]) m.box(0.06, y, z0, 0.075, y + 0.045, z1, { ...NIGHT, id }); } m.pop(); }
  // лопасти: по меридианам, каждая загнута, как у турбины; по кромке — белый налёт, у трёх он сошёл на всё перо
  const N = 6, X = j => mix(-1.36, 0.54, j / N), out = x => R * Math.sqrt(1 - ((x + 0.16) / 1.66) ** 2 * 0.86), inn = x => (x < -0.5 ? r * Math.sqrt(over(1 - ((x + 0.5) / 1.12) ** 2)) : r) * 0.98;
  for (let k = 0; k < fins; k++) { const f = (k + 0.5) / fins * TAU, id = m.id(), P = (j, u) => { const x = X(j), q = mix(inn(x), out(x), u), A = f + 0.5 * u * u; return [x, q * Math.cos(A), q * Math.sin(A)]; }, white = k % 5 === 1;
    for (let j = 0; j < N; j++) { for (const [u, v, o] of [[0, 0.5, zinc(0.5, id)], [0.5, 0.8, white ? { ...BONE, id } : zinc(0.62, id)], [0.8, 1, { ...BONE, id }]]) m.quad(P(j, u), P(j + 1, u), P(j + 1, v), P(j, v), o); } }
}

// ── КОТ ── лепка way_cat.js (buildCat), и сверх неё: одна передняя лапа — куда надо (paw: [x, y, z, доля]), голова поворачивается (turn, dip), глаз открыт (eye 0…1).
// Оси кота: +z — куда идёт, +x — его левый бок; ноль — на земле под серединой
export function mouser(m, P, { step = null, gait = 1, lift = () => 0, paw = null, hand = 1, turn = 0, dip = 0, cock = 0, eye = 1, ear = 0, tip = 0, br = 0 } = {}) {
  const fur = () => ({ ...NIGHT, id: m.id() }), body = fur(), b = 1 + 0.03 * br;
  const R = [[0, 0.5, 0.5], [0.11, 1.25, 1.3], [0.33, 1.36, 1.5], [0.56, 1.3, 1.5], [0.75, 1.12, 1.35], [0.93, 0.8, 0.88], [1, 0.72, 0.76]], rad = u => { let i = 0; while (i < R.length - 2 && u > R[i + 1][0]) i++; const [a, w0, h0] = R[i], [c, w1, h1] = R[i + 1], k = smooth((u - a) / (c - a)); return [mix(w0, w1, k) * P.fat * b, mix(h0, h1, k) * P.fat * b]; };
  m.sweep(spline([V(P.rump, P.back, -0.42), P.rump, P.back, P.chest, P.neck, V(P.neck, P.head, 0.42)], 4), rad, 12, { ...body, cap: 'ab', front: [0, 1, 0] });
  // голова: череп, морда, уши, глаза — миндалём, зрачок щёлкой; закрыт — чертой
  const hd = fur(), lit = { ...BONE, id: hd.id }; m.push().move(...P.head).rotY(turn).rotX(P.nod + dip).rotZ(cock); egg(m, 0, 0, 0, 1.12, 1.05, 1.16, hd, 12, 7); egg(m, 0, -0.36, 0.92, 0.62, 0.5, 0.6, hd, 8);
  for (const s of [-1, 1]) {
    m.push().move(s * 0.66, 0.66, -0.12).rotZ(-s * (0.24 + (s > 0 ? ear * 0.7 : 0))).rotY(s * 0.35); m.taper(-0.5, -0.26, 0.5, 0.26, 0, -0.05, -0.05, 0.05, 0.05, 1.28, hd); m.pop();
    if (eye < 0.12) { m.tube([[s * 0.92, 0.16, 0.62], [s * 0.86, 0.05, 0.82], [s * 0.7, 0.08, 0.98]], 0.055, 3, lit); continue; }
    // глаз лежит на черепе: миндаль, наружный угол выше; веко опускается — щель
    m.push().move(s * 0.6, 0.14, 0.84).rotY(s * 0.62).rotX(-0.1); const E = (x, y, o) => [s * x, y + 0.2 * x, 0.12 - 0.35 * x * x + o]; m.poly(Array.from({ length: 10 }, (_, i) => { const f = i / 10 * TAU; return E(0.35 * Math.cos(f), 0.25 * eye * Math.sin(f) * (1 - 0.25 * Math.cos(f) ** 2), 0); }), lit);
    { const w = 0.05 + 0.03 * (1 - eye), h = 0.23 * eye, o = { ...NIGHT, id: hd.id }; m.poly([E(-w, 0, 0.03), E(0, -h, 0.03), E(w, 0, 0.03), E(0, h, 0.03)], o); } m.pop();
  }
  m.pop();
  const [tx, ty, tz, ta, tb, tc] = P.thigh; for (const s of [-1, 1]) egg(m, s * tx, ty, tz, ta, tb, tc, fur(), 12, 7);
  for (const [foot, root, ph, s, bend] of [[P.fore, P.chest, 0, 1, P.elbow], [P.fore, P.chest, 0.5, -1, P.elbow], [P.hind, [0, P.thigh[1], P.thigh[2]], 0.5, 1, -P.knee], [P.hind, [0, P.thigh[1], P.thigh[2]], 0, -1, -P.knee]]) {
    let [x, y, z] = foot; if (step !== null) { const u = ((step + ph) % 1 + 1) % 1, air = u < 0.42, q = air ? u / 0.42 : (u - 0.42) / 0.58; z += gait * (air ? mix(-1.7, 1.7, smooth(q)) : mix(1.7, -1.7, q)); y += air ? Math.min(1, gait) * 0.9 * Math.sin(q * Math.PI) : 0; } y += lift(s * x, z);
    const o = fur(), top = [s * (Math.abs(root[0]) + x * 0.85), root[1] - 0.35, root[2]]; let mid = [(top[0] + s * x) / 2, mix(top[1], y, 0.52), mix(top[2], z, 0.5) - bend], a = [s * x, y + 0.42, z - 0.05], e = [s * x, y + 0.3, z + 0.55];
    if (paw && root === P.chest && s === hand) { const k = paw[3], q = [paw[0], paw[1], paw[2]], d = [0, 1, 2].map(i => q[i] - top[i]), l = Math.hypot(...d) || 1, g = Math.sqrt(over(2.3 ** 2 - l * l / 4)), M = [(top[0] + q[0]) / 2, (top[1] + q[1]) / 2 - g * 0.8, (top[2] + q[2]) / 2 - g * 0.45], w = [q[0], q[1] - 0.12, q[2] + 0.5]; mid = V(mid, M, k); a = V(a, q, k); e = V(e, w, k); }
    m.sweep([top, mid, a, e], u => mix(0.62, 0.36, u), 5, { ...o, cap: 'ab', fine: 2 });
  }
  const T5 = P.tail.map((p, i) => (i === 4 ? [p[0] + 0.5 * tip, p[1] + 0.5 * tip, p[2] - 0.2 * tip] : i === 3 ? [p[0] + 0.2 * tip, p[1] + 0.2 * tip, p[2]] : p)); m.sweep(spline([V(P.rump, P.back, -0.3), ...T5].map((p, i) => (P.tail[4][1] < 1 && i > 1 ? [p[0], p[1] + lift(p[0], p[2]), p[2]] : p)), 2), u => mix(0.5, 0.34, u), 5, { ...fur(), cap: 'ab' });
}
// позы сверх тех, что у люка: рысцой за шаром; прижался и целится; ударил; сидит — лапа на шаре; уходит — хвост трубой
export const MINE = {
  trot: { ...POSE.stand, rump: [0, 3.95, -2.9], back: [0, 4.15, -0.3], chest: [0, 3.75, 2.4], neck: [0, 4.45, 3.9], head: [0, 4.95, 5.1], nod: 0.3, fat: 0.97, tail: [[0, 4.5, -4.2], [0, 4.5, -5.6], [0.1, 4.3, -6.9], [0.2, 4.5, -8.1], [0.3, 5.2, -9.0]] },
  aim: { ...POSE.stand, rump: [0, 4.15, -2.5], back: [0, 3.6, -0.4], chest: [0, 2.75, 1.9], neck: [0, 3.05, 3.4], head: [0, 3.6, 4.5], nod: 0.05, thigh: [0.82, 3.0, -2.2, 0.86, 1.6, 1.35], fore: [0.68, 0, 2.9], hind: [0.85, 0, -2.3], elbow: 0.7, knee: 1.05, tail: [[0.1, 4.7, -3.7], [0.5, 4.8, -5.1], [1.1, 4.4, -6.3], [1.9, 4.5, -7.1], [2.7, 5.0, -7.4]] },
  swat: { ...POSE.stand, rump: [0, 4.0, -2.3], back: [0, 3.9, -0.1], chest: [0, 3.4, 2.4], neck: [0, 4.0, 3.8], head: [0, 4.5, 4.8], nod: 0.35, elbow: 0.5, tail: [[0, 4.8, -3.6], [0.3, 5.3, -4.9], [0.8, 5.6, -6.1], [1.4, 6.2, -6.9], [2.0, 7.0, -7.1]] },
  seat: { ...POSE.sit, chest: [0, 3.95, 0.8], neck: [0, 5.35, 1.15], head: [0, 6.4, 1.65], nod: 0.12 },
  leave: { ...POSE.stand, head: [0, 6.2, 4.7], nod: 0.02, tail: [[0, 5.0, -3.7], [0, 6.4, -4.1], [0, 8.0, -4.0], [0.1, 9.5, -3.9], [0.25, 10.6, -3.3]] },
};
// ── ХОД ── всё — из секунды: когда ударил, куда укатился, докуда добежал. Дорога меряется в [s, o]: s — сколько до места, o — вбок
export const LANDS = 15.5;
// удары: [секунда, сколько до места, вбок]; последняя строка — где шар лёг
export const HITS = [[-0.8, 280, 1.5], [1.05, 248, -3], [2.9, 217, 3.5], [4.85, 182, -2.5], [6.7, 149, 4], [8.5, 114, -3], [10.4, 78, 3], [12.3, 38, -2], [14.05, 0, 0]];
const LAST = HITS.length - 2, D0 = 7.75, SEAT = 4.95, RUN = 1.75;
// шар: после удара катится всё тише, как катится всякое; в конце качнётся меж двух лопастей. v — скорость 0…1, d — сколько прокатился
const sway = (q, k) => 0.7 * Math.sin(q * 9 + k) * (1 - q) * Math.min(1, q * 6);
export function ballAt(t) {
  let k = 0; while (k < LAST && t >= HITS[k + 1][0]) k++; const [t0, s0, o0] = HITS[k], [t1, s1, o1] = HITS[k + 1], T = Math.min(1.55, t1 - t0 - 0.25), u = cl((t - t0) / T), q = 1 - (1 - u) ** 2, L = s0 - s1, after = over(t - t0 - T);
  return { k, u, s: mix(s0, s1, q), o: mix(o0, o1, q) + sway(q, k), v: u < 1 ? cl(2 * (1 - u) * L / T / 56) : 0, d: HITS[0][1] - mix(s0, s1, q), since: t - t0, rock: after > 0 ? 0.13 * Math.exp(-after * 3.4) * Math.sin(after * 11) : 0 };
}
// издали выходит точкой: первые три секунды и кот, и шар мельче себя
const grown = t => mix(0.5, 1, smooth(t / 3.2));
const unit = (a, b) => { const l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
// где кот стоит, когда бьёт, и куда смотрит — за шаром, на одной прямой с тем местом, куда тот покатится
const stand = k => { const [t, s, o] = HITS[k], [, s1, o1] = HITS[k + 1], u = unit(s - s1, o - o1), d = D0 * grown(t); return [s + u[0] * d, o + u[1] * d, -u[0], -u[1]]; };
const herm = (A, B, la, lb, u) => { const u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = 3 * u2 - 2 * u3, d = u3 - u2; return [0, 1].map(i => a * A[i] + b * la * A[i + 2] + c * B[i] + d * lb * B[i + 2]); };
// сколько шагов на доле пути u, если разгоняется и тормозит мягко (smooth), а шаг тем длиннее, чем быстрее: лапа, что на земле, не едет
const stepsAt = (L, u, g) => L * 3 / (5.86 * g) * ((2 * u - 1) * Math.sqrt(over(u - u * u)) / 4 + Math.asin(cl(2 * u - 1, -1, 1)) / 8 + Math.PI / 16);

// дорога мимо странника: ближе двух шагов к нему не подходят — и он к ним: встал на пути — обойдут
function lane(Q) {
  const M = Q.mem, A = Q.way(-1)[2], e = [Math.sin(A), Math.cos(A)], n = [e[1], -e[0]], sw = Q.ex * e[0] + Q.ez * e[1], h = Q.ex * n[0] + Q.ez * n[1]; if (!M.side) M.side = h > 3 ? -1 : 1;
  const f = M.side, by = f * cl(20 + f * h, 0, 50) * (1 - smooth((f * h - 10) / 26)), off = s => by * over(1 - ((s - sw) / 82) ** 2) ** 2 * smooth(s / 38);
  return { e, n, side: f, at: (s, o) => { const w = o + off(s), p = [e[0] * s + n[0] * w, e[1] * s + n[1] * w], d = [p[0] - Q.ex, p[1] - Q.ez], k = 1.1 * over(1 - (d[0] * d[0] + d[1] * d[1]) / 169) ** 2 * smooth(s / 34); return [p[0] + d[0] * k, p[1] + d[1] * k]; } };
}
// кот на дороге: место, куда носом, поза и чем занят
export function catAt(Q) {
  const t = Q.t, R = lane(Q), M = Q.mem, f = R.side; let k = 0; while (k < LAST && t >= HITS[k + 1][0]) k++;
  const T = HITS[k][0], fin = k === LAST, A = stand(k), B = fin ? [0.2, f * SEAT, 0, -f] : stand(k + 1), T1 = fin ? HITS[k + 1][0] + 0.62 : HITS[k + 1][0] - 0.44, u = part(t, T + 0.15, T1), w = smooth(u), L = Math.hypot(A[0] - B[0], A[1] - B[1]), la = fin ? L * 0.9 : L, lb = fin ? L * 0.62 : L, path = q => { const p = herm(A, B, la, lb, cl(q)); return R.at(p[0], p[1]); };
  const p = path(w), a = path(Math.min(w, 0.98) - 0.02), b = path(Math.max(w, 0.02) + 0.02), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const gait = RUN * 2 * Math.sqrt(over(w - w * w)) * (u > 0 && u < 1 ? 1 : 0), run = cl(gait / 0.5), step = stepsAt(L, w, RUN), hop = 0.22 * run * Math.cos(step * 2 * TAU);
  const out = { x: p[0], z: p[1], yaw, step: gait > 0.02 ? step : null, gait, hop, hand: k % 2 ? 1 : -1, paw: null, turn: 0, dip: 0, eye: 1, wag: 0, br: 0, tip: 0, ear: 0, run };
  // до следующего удара: прижался, прицелился, качнул задом — ударил
  const near = fin ? 9 : HITS[k + 1][0] - t, past = t - T, nh = fin ? 0 : (k + 1) % 2 ? 1 : -1; let P = MINE.trot;
  const aim = fin ? 0 : 1 - ease(near, 0.26, 0.56), hit = fin ? 0 : 1 - ease(near, 0, 0.12); P = blend(P, MINE.aim, aim); P = blend(P, MINE.swat, hit);
  if (past < 0.42) P = blend(MINE.swat, P, ease(past, 0.1, 0.42));
  if (near < 0.4 && !Q.calm) out.wag = 0.34 * Math.sin((0.4 - near) * 40) * smooth((near - 0.1) / 0.1) * smooth((0.4 - near) / 0.08);
  // лапа: вверх — вперёд, по шару — вниз
  const G = [0.68, 0.42, 2.9], U = [0.75, 3.1, 4.0], C1 = [0.4, 2.3, 6.1], F = [0.2, 1.5, 6.9]; if (near < 0.26) { out.hand = nh; const q = near > 0.1 ? V(G, U, 1 - ease(near, 0.1, 0.26)) : V(U, C1, 1 - ease(near, 0, 0.1)); out.paw = [q[0] * nh, q[1], q[2], 1 - ease(near, 0.2, 0.26)]; } else if (past < 0.34) { const q = past < 0.09 ? V(C1, F, past / 0.09) : V(F, G, ease(past, 0.09, 0.34)); out.paw = [q[0] * out.hand, q[1], q[2], 1 - ease(past, 0.24, 0.34)]; }
  if (fin) { // последний раз догнал — сел рядом, лапа на шаре
    const sit = ease(t, T1 - 0.12, T1 + 0.5), hold = ease(t, T1 + 0.4, LANDS); P = blend(P, MINE.seat, sit); out.hand = -f; if (hold > 0) { const g = patted(Q), q = V([0.55, 0.42, 1.7], [0.3, 3.52 - 0.1 * g, 4.5 + 0.4 * g], hold); out.paw = [q[0] * -f, q[1], q[2], ease(t, T1 + 0.4, T1 + 0.6)]; out.push = g; }
    const s = Q.tk / 60; out.br = Math.sin(s * 1.9); out.ear = Math.floor(s * 10) % 87 < 3 ? 1 : 0; out.tip = 0.9 * Math.sin(s * 1.3) * over(Math.sin(s * 0.37));
    // один раз смотрит на странника: повернул голову, медленно моргнул — и опять к своему
    const dx = Q.ex - out.x, dz = Q.ez - out.z, d = Math.hypot(dx, dz); if (M.look === undefined && t > LANDS + 0.7 && d < 80) M.look = t; const l = M.look === undefined ? -1 : t - M.look, g = l < 0 ? 0 : ease(l, 0, 0.45) * (1 - ease(l, 3.1, 3.8)); out.turn = g * cl(wrap(Math.atan2(dx, dz) - yaw), -1.75, 1.75); out.dip = -0.1 * g + 0.1 * (1 - g) * sit;
    const purr = t > LANDS ? smooth((34 - d) / 12) : 0, blink = l > 1.3 && l < 2.2 ? Math.sin((l - 1.3) / 0.9 * Math.PI) : 0; out.eye = Math.max(0, mix(1, 0.42, purr * (1 - g)) * (1 - blink)); out.purr = purr;
  }
  if (M.met && t < LANDS) { const q = Math.sin(cl((t - M.met) / 0.5) * Math.PI); out.dip -= 0.34 * q; out.ear = Math.max(out.ear, 0.6 * q); out.eye = 1 - 0.7 * q; }                          // голос: приподнял голову, прижмурился
  if (run > 0) { const f = step * TAU, y = (q, d) => [q[0], q[1] + d * run, q[2]]; P = { ...P, back: y(P.back, 0.3 * Math.sin(2 * f)), rump: y(P.rump, 0.16 * Math.sin(2 * f + 1.6)), tail: P.tail.map(([a, b, c], i) => [a + 0.12 * i * i * 0.5 * run * Math.sin(f - i * 0.8), b + 0.07 * i * i * 0.6 * run * Math.sin(2 * f - i), c]) }; }
  out.P = P; if (Q.read >= 0) leave(Q, R, out); return out;
}
// раз в семь секунд лапа качает шар
const patted = Q => (Q.t > LANDS ? over(Math.sin((Q.t - LANDS) * 0.9)) ** 12 * (Q.calm ? 0.45 : 1) : 0);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// прочитали: встал, повернулся, потянулся — и пошёл к городку, хвост трубой. Не оглядывается
export const GO = 2.9, PACE = 17;
function leave(Q, R, c) {
  const r = Q.read, A = Q.way(1)[2], e = [Math.sin(A), Math.cos(A)], up = ease(r, 0.12, 0.6), turn = ease(r, 0.55, 1.2), bow = ease(r, 1.25, 1.7) * (1 - ease(r, 2.25, 2.75)), q = over(r - GO), go = PACE * (q - 0.5 * (1 - Math.exp(-q / 0.5))), away = ease(r, 2.3, 3), g = Math.min(1, q / 0.8);
  // и его обходят, если стоит на пути
  const n = [e[1], -e[0]], sw = Q.ex * e[0] + Q.ez * e[1], h = Q.ex * n[0] + Q.ez * n[1], by = (h > 0 ? -1 : 1) * over(15 - Math.abs(h)), x0 = c.x, z0 = c.z, way = g => { const q = smooth(g / 90), o = by * over(1 - ((g - sw) / 60) ** 2) ** 2 * smooth(g / 40); return [x0 * (1 - q) + e[0] * g + n[0] * o, z0 * (1 - q) + e[1] * g + n[1] * o]; }, p = way(go), a = way(go + 0.4);
  c.x = p[0]; c.z = p[1]; c.yaw = c.yaw + wrap(Math.atan2(a[0] - p[0], a[1] - p[1]) - c.yaw) * turn; c.P = blend(blend(blend(c.P, POSE.stand, up), MINE.leave, away), POSE.bow, bow); c.hop = 0;
  c.step = turn > 0 && turn < 1 ? turn * 1.5 : q > 0 ? go / (5.86 * 1.15) : null; c.gait = q > 0 ? 1.15 * g : 0.35 * Math.sin(turn * Math.PI); c.paw = c.paw && up < 1 ? [c.paw[0], mix(c.paw[1], 0.42, up), mix(c.paw[2], 2.4, up), c.paw[3] * (1 - ease(r, 0.3, 0.6))] : null; c.turn *= 1 - up; c.dip *= 1 - up; c.eye = mix(c.eye, bow > 0.5 ? 0 : 1, up); c.tip = away * 0.5 * Math.sin(Q.tk / 60 * 2.1); c.ear = 0; c.go = go;
}
// ушёл далеко и с глаз — и нет его; пока на него смотрят, идёт
function gone(Q, c) { const M = Q.mem; if (M.gone || !c.go) return !!M.gone; const dx = c.x - Q.ex, dz = c.z - Q.ez, d = Math.hypot(dx, dz) || 1; return (M.gone = d > 760 || (d > 240 && (dx * Q.fx + dz * Q.fz) / d < 0.3)); }

// след: лопасти метят землю — черта, черта, черта; от того места, где разминулись, до самого шара. Где шар прошёл, там след и остаётся
const MARK = 1.78, FROM = 112;
function track(m, Q, R, b) {
  const L = Q.mem.track ||= [], n = Math.floor((FROM - b.s) / MARK); while (L.length < n) { const s = FROM - (L.length + 1) * MARK, k = HITS.findIndex((q, i) => i < HITS.length - 1 && s <= q[1] && s > HITS[i + 1][1]), [, s0, o0] = HITS[k], [, s1, o1] = HITS[k + 1], q = (s0 - s) / (s0 - s1), o = mix(o0, o1, q) + sway(q, k), p = R.at(s, o), a = R.at(s - 0.6, o); L.push(q < 0.14 || s < 1.2 ? null : [p[0], p[1], Math.atan2(a[0] - p[0], a[1] - p[1])]); }
  const o = { tone: 0, code: C.GROUND, emis: 0.003, id: m.id() }; for (let i = 0; i < L.length; i++) { const q = L[i]; if (!q) continue; const big = smooth((i + 2) / 12), w = (0.5 + 0.22 * roll(i, 3)) * big, l = (0.13 + 0.06 * roll(i, 4)) * big, c = Math.cos(q[2]), n = Math.sin(q[2]), g = (x, z) => { const X = q[0] + x * c + z * n, Z = q[1] - x * n + z * c; return [X, Q.ground(X, Z) + 0.07, Z]; }; m.quad(g(-w, l), g(w, l), g(w, -l), g(-w, -l), o); }
}

// ── ПОЧТА ──
let SEE = [[0, 0, 6]];                                                                     // пока уходящий кот в кадре, письмо со сцены не уходит (postgame.js seenAt)
const REST = -0.62 + TAU * 40;                                                              // как шар лежит под конец: пачка сверху и к страннику
export const K = {
  lands: LANDS, body: [[0, 0, 9]], walk: { from: 270, to: 260, r: 4 }, get see() { return SEE; }, feet: [[0, 0, 2.4]], take: Q => [Q.read < 0 && Q.mem.side ? 1.8 * Q.mem.side * lane(Q).n[0] : 0, 2.4, Q.read < 0 && Q.mem.side ? 1.8 * Q.mem.side * lane(Q).n[1] : 0], size: 10,
  sift: Q => cl(0.1 + Q.t / 0.6),
  build(m, Q) {
    const R = lane(Q), b = ballAt(Q.t), c = catAt(Q), k = grown(Q.t); SEE = [[0, 0, 6]];
    // шар: лопасти цепляют землю — подпрыгивает, виляет; пачка — на оборот по разу
    { const [x, z] = R.at(b.s, b.o), [x1, z1] = R.at(b.s - 0.5, b.o), turn = REST - (HITS[0][1] - b.d) / BALL.R + b.rock + (c.push || 0) * 0.16, w = b.v * (Q.calm ? 0.4 : 1), up = b.k ? (Q.calm ? 0.4 : 1) : 0, hop = w * (0.1 * Math.abs(Math.sin(turn * 6)) + 0.3 * over(Math.cos(turn - Math.PI)) ** 4) + up * (0.9 * over(Math.sin(cl(b.since / 0.3) * Math.PI)) + 0.45 * over(Math.sin(cl((b.since - 0.32) / 0.22) * Math.PI)));
      m.push().move(x, Q.ground(x, z), z).scale(k).move(0, BALL.R + hop - 0.04, 0).rotY((b.s > 0.5 ? Math.atan2(x1 - x, z1 - z) : Math.atan2(-R.e[0], -R.e[1])) + w * 0.34 * Math.sin(b.d * 0.21) + 0.9 * R.side * ease(b.k === LAST ? b.u : 0, 0.3, 1)).rotZ(w * 0.16 * Math.sin(b.d * 0.33 + 1)); if (R.side > 0) m.rotX(turn); else m.rotY(Math.PI).rotX(-turn); boule(m, Q.read >= 0 ? 2 : Q.open >= 0 ? ease(Q.open, 0, 0.45) : 0); m.pop(); }
    track(m, Q, R, b); if (gone(Q, c)) return; if (c.go > 0) SEE.push([c.x, c.z, 6]);
    { const g = Q.ground(c.x, c.z), cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), P = { ...c.P }; for (const q of ['rump', 'back', 'chest', 'neck', 'head', 'thigh']) { P[q] = P[q].slice(); P[q][1] += c.hop * (q === 'head' ? 0.35 : 1); } if (c.wag) { P.rump[0] += c.wag; P.back[0] += c.wag * 0.4; }
      m.push().move(c.x, g, c.z).rotY(c.yaw).scale(k); mouser(m, P, { ...c, lift: (x, z) => (Q.ground(c.x + (x * cs + z * sn) * k, c.z + (z * cs - x * sn) * k) - g) / k }); m.pop(); }
  },
  cues: HITS.slice(1, -1).map(q => [q[0], 'paw']), before: 0.5, onOpen: 'sheet',                             // лист тянут из пачки — потом бумага
  loops: [
    // катится — громче и чаще, чем быстрее; лежит, а кот его качнул — еле слышно
    { name: 'zinc', every: Q => { const v = rolls(Q); return v > 0.05 ? mix(0.6, 0.25, v) : 0; }, more: Q => ({ v: rolls(Q) }) },
    // поравнялся — мяукнул: раз, и больше не станет
    { name: 'meow', every: Q => (Q.t < LANDS && passed(Q) ? 900 : 0) },
    { name: 'purr', every: Q => { const c = purrs(Q); return c > 0.02 ? 1.3 : 0; }, more: Q => ({ v: purrs(Q) }) },
  ],
  voice: Q => { const c = catAt(Q), near = Q.t < LANDS && ballAt(Q.t); if (near) { const [x, z] = lane(Q).at(near.s, near.o); return [x, 2, z]; } return [c.x, 4, c.z]; },
};
function passed(Q) { const M = Q.mem; if (M.met) return true; const R = lane(Q), c = catAt(Q), dx = c.x - Q.ex, dz = c.z - Q.ez; if (Math.hypot(dx, dz) < 60 && dx * R.e[0] + dz * R.e[1] < 2) M.met = Q.t; return !!M.met; }
const rolls = Q => (Q.t < LANDS ? ballAt(Q.t).v : Q.read < 0 && patted(Q) > 0.4 ? 0.08 : 0);
const purrs = Q => (Q.t > LANDS && Q.read < 0.1 ? cl(1 - Math.hypot(Q.ex, Q.ez) / 30) : 0);
