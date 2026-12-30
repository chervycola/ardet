// ═══════════════════════════════════════
// ПИСЬМО 8 · ТЕЛЕФОН (из наших дней — в кольцо неона). Его никто не приносил: лежит за спиной экраном вниз и ползёт от собственной дрожи.
//   Мотор внутри бьёт не по середине, поэтому плитка идёт не прямо, а по кругу: за звонок — пять градусов и волос. В пыли за ней остаётся гребёнка — столько раз уже звонили.
//   Днём её находят по звуку: чёрная плитка, под краем — щель света. Ночью холодное пятно на земле видно издалека.
//   E — плитка ложится на спину, экраном к тому, кто поднял: светлая карточка, последняя строка срезана краем на полуслове. Прочитал — экран гаснет, и это уже зеркало: в нём полоска неба.
//   Ни знаков, ни букв, ни цифр; тёплого нет — свет экрана кость. Вместе с ней вздрагивает и настоящее устройство в руке, а у вкладки встаёт «(1)».
// Всё — числа от секунды и от счёта звонков. Счёт ведёт сам звук (loops.also): толчок и дрожь не расходятся; нет звука — считает секунда.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { TAU, cl, mix, smooth, part, roll } from './postkit.js';

const NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, LIT = { tone: 1, code: C.LIT, emis: 1 }, UPW = [0, 1, 0];
export const TILE = { L: 1.15, W: 0.55, H: 0.14, R: 0.2, UP: 0.06 };                        // полдлины, полширины, толщина, скругление, щель под краем: 2,3 × 1,1 × 0,14
export const RING = { EVERY: 3.4, ON: 0.17, GAP: 0.09, STEP: 0.085, R: 1.9 };                // звонок: два толчка по 170 мс через 90; поворот за звонок; круг, по которому ползёт
const PAIR = 2 * RING.ON + RING.GAP, FLIP = 0.7, HIT = [0, RING.ON + RING.GAP];

// ── счёт звонков ── n — который сейчас, s — секунд от его начала
export function beat(Q) {
  const M = Q.mem; if (M.rang) return { n: M.rang, s: Q.t - M.rungAt };
  const t = Q.open >= 0 ? Math.max(0, Q.t - Q.open) : Q.t, n = Math.floor(t / RING.EVERY) + 1; return { n, s: Q.t - (n - 1) * RING.EVERY };
}
// дрожь — в каждом толчке; свет — одной волной на оба: мигания нет
const push = s => { for (const a of HIT) if (s >= a && s <= a + RING.ON) return Math.sqrt(Math.sin(Math.PI * (s - a) / RING.ON)); return 0; };
const swell = (s, calm) => (s < 0 ? 0 : calm ? 0.6 * smooth(s / 0.7) * (1 - smooth((s - 0.9) / 1.4)) : smooth(s / 0.12) * (1 - smooth((s - PAIR) / 0.8)));
const turned = k => k * RING.STEP + 0.02 * Math.sin(k * 2.3);                                // сколько прошла по кругу к концу звонка k
// где лежит: круг проходит через ноль, середина его — в стороне
export function lieAt(Q) {
  const { n, s } = beat(Q), quiet = Q.read >= 0, hush = quiet || (Q.open >= 0 && Q.open < FLIP + 0.1), u = quiet ? 1 : Q.calm ? smooth(s / 0.9) : (part(s, HIT[0], HIT[0] + RING.ON) + part(s, HIT[1], HIT[1] + RING.ON)) / 2, a = mix(turned(n - 1), turned(n), u) - turned(1);
  return { n, s, a, hush, x: RING.R * (Math.cos(a) - 1), z: RING.R * Math.sin(a), yaw: -Math.PI / 2 - a, shake: hush || Q.calm ? 0 : push(s), glow: hush ? 0 : swell(s, Q.calm) };
}
// как её поднимут — решается один раз, по тому, где стоит странник: дальний край остаётся на земле, ближний идёт вверх и от него — экран открывается ему, верхом от него (long — через длинный край;
// turn — на сколько при этом довернётся, чтобы строки легли к нему)
function flipOf(Q, P) {
  const M = Q.mem; if (M.flip) return M.flip;
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw), dx = Q.ex - P.x, dz = Q.ez - P.z, u = dx * c - dz * s, v = dx * s + dz * c, long = u <= 0;
  return (M.flip = { long, side: long ? (v < 0 ? 1 : -1) : (u < 0 ? 1 : -1), turn: cl(long ? Math.atan2(v, -u) : -Math.atan2(v, u), -0.9, 0.9) });
}
// доля переворота: встаёт на ребро, падает, раз подскакивает
const over = o => (o <= 0 ? 0 : o < 0.56 ? 0.35 * smooth(o / 0.56) + 0.65 * (o / 0.56) ** 3 : 1 - 0.045 * Math.sin(Math.PI * cl((o - 0.56) / 0.14)));
const screen = Q => (Q.read < 0 ? 1 : 1 - part(Q.read, 3, 3.6));                             // экран: горит, пока не прочли; потом меркнет и гаснет
export function poseOf(Q) {
  const P = lieAt(Q); if (Q.open < 0 && Q.read < 0) return { ...P, k: 0, e: 0, turn: 0, cx: P.x, cz: P.z };
  const F = flipOf(Q, P), k = Q.open < 0 ? 1 : over(Q.open), d = 2 * F.side * (F.long ? TILE.W : TILE.L), e = (1 - Math.cos(Math.PI * k)) / 2, c = Math.cos(P.yaw), s = Math.sin(P.yaw), ox = F.long ? 0 : d * e, oz = F.long ? d * e : 0;
  return { ...P, F, k, e, turn: F.turn * e, cx: P.x + ox * c + oz * s, cz: P.z - ox * s + oz * c };
}

// земля под плиткой: высота, уклоны вдоль и поперёк; ни один угол не ниже неё
function bedOf(Q, x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw), g = (u, v) => Q.ground(x + u * c + v * s, z - u * s + v * c), { L, W } = TILE, sx = (g(L, 0) - g(-L, 0)) / (2 * L), sz = (g(0, W) - g(0, -W)) / (2 * W), y = g(0, 0);
  return { sx, sz, y: Math.max(y, ...[[L, W], [L, -W], [-L, W], [-L, -W], [L, 0], [-L, 0], [0, W], [0, -W]].map(([u, v]) => g(u, v) - sx * u - sz * v)) };
}

// ── плитка ── свои оси: x — длина (верх экрана — к +x), y — вверх, z — ширина; экран — внизу
const round = (x, z, r, n = 5) => { const out = []; for (let q = 0; q < 4; q++) for (let k = 0; k <= n; k++) { const a = (q + k / n) * Math.PI / 2; out.push([(q === 0 || q === 3 ? 1 : -1) * (x - r) + Math.cos(a) * r, (q > 1 ? 1 : -1) * (z - r) - Math.sin(a) * r]); } return out; };
const ringAt = (d, y) => round(TILE.L - d, TILE.W - d, Math.max(0.05, TILE.R - d)).map(([x, z]) => [x, y, z]);
const belt = (m, A, B, o, n = UPW) => { const a = m.st8(o), K = A.length, b = m.p.length / 3; for (const P of [A, B]) for (const q of P) m.vert(m.V(q[0], q[1], q[2]), n, a); for (let k = 0; k < K; k++) { const j = (k + 1) % K; m.i.push(b + k, b + K + k, b + K + j, b + k, b + K + j, b + j); } };
const plate = (m, x0, x1, z0, z1, y, o) => { const a = m.st8(o), b = m.p.length / 3; for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]) m.vert(m.V(x, y, z), UPW, a); m.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
const card = (m, x0, x1, z0, z1, y, r, o) => m.poly(round((x1 - x0) / 2, (z1 - z0) / 2, r, 3).map(([x, z]) => [x + (x0 + x1) / 2, y, z + (z0 + z1) / 2]), o);
const SHELL = [ringAt(0.06, 0), ringAt(0, 0.045), ringAt(0, 0.095), ringAt(0.05, TILE.H)];
// полоска неба на гладком: идёт по стеклу вслед за глазом
function sheen(m, P, Q, y, w, id) {
  const az = Math.atan2(Q.ez - P.cz, Q.ex - P.cx) + P.yaw + P.turn, x = 0.5 * Math.sin(az * 2 + 0.7), z = TILE.W - 0.07, o = { ...BONE, id };
  for (const [d, h] of [[0, w], [w + 0.07, w * 0.35]]) { const a = m.st8(o), b = m.p.length / 3; for (const [u, v] of [[x + d - h / 2 - 0.2, z], [x + d + h / 2 - 0.2, z], [x + d + h / 2 + 0.2, -z], [x + d - h / 2 + 0.2, -z]]) m.vert(m.V(cl(u, -TILE.L + 0.1, TILE.L - 0.1), y, v), UPW, a); m.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
}
// что на экране: стекло чуть светится, на нём карточка — короткая строка и три длинных; последняя кончается не словом, а краем. Строки идут от +z к −z
const LINES = [[0.79, 0.1, [[0.34, 0.02]]], [0.6, 0.06, [[0.34, 0.12], [0.06, -0.14], [-0.2, -0.33]]], [0.46, 0.06, [[0.34, 0.24], [0.18, -0.06], [-0.12, -0.35]]], [0.32, 0.06, [[0.34, 0.02], [-0.04, -0.22], [-0.28, -0.43]]]];
function face(m, on, id) {
  if (on <= 0.02) return; const dim = on < 0.98;
  m.poly(ringAt(0.09, -0.004).reverse(), { tone: 0, code: C.GROUND, emis: 0.2 * on, id });
  card(m, 0.18, 0.93, -0.43, 0.43, -0.01, 0.09, dim ? { tone: 0, code: C.GROUND, emis: 0.3 + 0.4 * on, id } : { ...LIT, id });
  for (const [x, h, W] of LINES) for (const [a, b] of W) plate(m, x - h / 2, x + h / 2, b, a, -0.016, { ...NIGHT, id });
  plate(m, -0.98, -0.94, -0.17, 0.17, -0.012, dim ? { tone: 0, code: C.GROUND, emis: 0.4 * on, id } : { ...LIT, id });
}
function tile(m, P, Q, id, on) {
  const N = { ...NIGHT, id }, B = { ...BONE, id };
  belt(m, SHELL[0], SHELL[1], B); belt(m, SHELL[1], SHELL[2], N); belt(m, SHELL[2], SHELL[3], B);
  m.poly(SHELL[3], N); m.poly([...SHELL[0]].reverse(), N);
  // глазок камеры — просто точка; больше на гладкой спине ничего нет
  { const x = TILE.L - 0.29, z = 0.27 - TILE.W, c = (r, y, o) => m.poly(Array.from({ length: 10 }, (_, k) => { const a = k / 10 * TAU; return [x + Math.cos(a) * r, y, z - Math.sin(a) * r]; }), o); c(0.12, TILE.H + 0.006, B); c(0.075, TILE.H + 0.012, N); }
  if (P.k >= 0.4) { face(m, on, id); if (on < 0.4) sheen(m, P, Q, -0.012, 0.09, id); }
}

// ── вокруг неё ──
// темно ли: сходит за четыре секунды, чтобы пятно не вспыхивало в миг заката. Час берётся там, где почта считает свет (lamps): у кадра и у хода он бывает разный
const night = Q => { const M = Q.mem, w = M.late ?? Q.night ? 1 : 0; if (M.dark === undefined) { M.dark = w; M.darkAt = Q.tk; } const dt = cl((Q.tk - M.darkAt) / 240, 0, 0.1); M.darkAt = Q.tk; M.dark += cl(w - M.dark, -dt, dt); return M.dark; };
// ночью свет ложится сам — лампой (lamps): она светит земле, какая та есть; своя краска поверх дороги вышла бы темнее неё. Рисуется только кайма у самого края
const RIM = [-0.05, 0.1, 0.24].map(d => round(TILE.L + d, TILE.W + d, TILE.R + d)), BRIGHT = [1, 0.8];
function halo(m, P, Q, k) {
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw), G = RIM.map(R => R.map(([x, z]) => { const X = P.x + x * c + z * s, Z = P.z - x * s + z * c; return [X, Q.ground(X, Z) + 0.035, Z]; })), id = m.id();
  BRIGHT.forEach((e, j) => belt(m, G[j], G[j + 1], { tone: 0, code: C.GROUND, emis: e * k, id }));
}
// днём: под краем — щель света, вокруг неё тень; лежит на спине — одна тень
function shade(m, P, Q, slit) {
  const c = Math.cos(P.yaw + P.turn), s = Math.sin(P.yaw + P.turn), id = m.id(), at = w => round(TILE.L + w, TILE.W + w, Math.max(0.05, TILE.R + w)).map(([x, z]) => { const X = P.cx + x * c + z * s, Z = P.cz - x * s + z * c; return [X, Q.ground(X, Z) + 0.03, Z]; }), dark = { tone: 0, code: C.GROUND, emis: 0.003, id };
  if (slit) { belt(m, at(-0.1), at(slit), { ...LIT, id }); belt(m, at(slit), at(slit + 0.17), dark); } else belt(m, at(-0.2), at(0.12), dark);
}
// гребёнка в пыли: по черте на звонок, старые заносит
function comb(m, P, Q) {
  const id = m.id(), o = { ...NIGHT, id }, R = RING.R;
  for (let j = 1; j < 27; j++) {
    const k = P.n - j, a = turned(k) - turned(1) - TILE.L / R * 0.97, w = TILE.W * (1.02 - 0.3 * roll(k, 3) - 0.6 * smooth((j - 12) / 15)), h = 0.026 * (1 - 0.4 * smooth((j - 10) / 16)), cut = roll(k, 4) * 0.5 - 0.25; if (w < 0.12) continue;
    for (const [r0, r1] of j < 8 ? [[R - w, R + w]] : [[R - w, R + w * cut - 0.07], [R + w * cut + 0.07, R + w]]) { const st = m.st8(o), b = m.p.length / 3; for (const [r, q] of [[r0, a - h / R], [r1, a - h / R], [r1, a + h / R], [r0, a + h / R]]) { const X = R * -1 + Math.cos(q) * r, Z = Math.sin(q) * r; m.vert(m.V(X, Q.ground(X, Z) + 0.03, Z), UPW, st); } m.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  }
}
// камешки: одни внутри круга, другие снаружи — под плитку не попадают; в толчок подпрыгивают, ближние выше
const STONES = Array.from({ length: 13 }, (_, i) => { const inn = i < 4, r = inn ? 0.25 + 0.8 * roll(i, 61) : 2.95 + 1.5 * roll(i, 62) ** 1.4, a = inn ? roll(i, 63) * TAU : -1 + 3.4 * roll(i, 64); return { x: Math.cos(a) * r - RING.R, z: Math.sin(a) * r, s: 0.09 + 0.13 * roll(i, 65), y: roll(i, 66) * TAU, f: 0.55 + 0.35 * roll(i, 67) }; });
function stones(m, P, Q) {
  STONES.forEach((q, i) => {
    const near = Math.exp(-Math.hypot(q.x - P.x, q.z - P.z) / 2.4), wob = (n, k) => 0.16 * near * (roll(n + i * 31, k) - 0.5), n = P.n * 2 + (P.s >= HIT[1] ? 0 : -1), a = P.s >= HIT[1] ? P.s - HIT[1] : P.s, T = 0.15 + 0.14 * roll(n, i), u = Q.calm ? 1 : cl(a / T), h = P.hush ? 0 : (0.75 * near * (0.6 + 0.8 * roll(n, i + 9))) * 4 * u * (1 - u);
    const x = q.x + mix(wob(n - 1, 71), wob(n, 71), u), z = q.z + mix(wob(n - 1, 72), wob(n, 72), u), g = Q.ground(x, z);
    m.push().move(x, g + q.s * 0.3 + h, z).rotY(q.y + n * near).rotX(h * 3).lathe([[0, -q.s * q.f], [q.s, -q.s * 0.15], [q.s * 0.8, q.s * 0.4], [0, q.s * q.f]], 5, { tone: 0.2, id: m.id(), emis: 0 }).pop();
  });
}

export const K = {
  put: { FROM: 26, BEST: 36, TO: 58 }, unseen: true, lands: 0.6, before: FLIP, body: [[-RING.R, 0, 5.5]], slope: 0.22, reach: 12,
  build(m, Q) {
    const P = poseOf(Q), dark = night(Q), on = screen(Q), T = TILE, shut = P.k < 0.02, J = P.shake, f = Q.t * 173, hop = 0.05 * J * (0.6 + 0.4 * Math.sin(f)), A = bedOf(Q, P.x, P.z, P.yaw); let sx = A.sx, sz = A.sz, up = A.y;
    comb(m, P, Q); stones(m, P, Q);
    if (shut && dark >= 0.5) halo(m, P, Q, 0.72 + 0.28 * P.glow); if (dark < 0.5 && (shut || P.k > 0.98)) shade(m, P, Q, shut ? 0.055 + 0.05 * P.glow : 0);
    const id = m.id(), { F, e } = P, a = Math.PI * P.k, px = F && F.long ? 0 : F ? F.side * T.L : 0, pz = F && F.long ? F.side * T.W : 0;
    // перевернулась — лежит уже на другом месте: высота и уклон сходят к тамошним
    if (F) { const c = Math.cos(P.yaw), s = Math.sin(P.yaw), B = bedOf(Q, P.x + 2 * (px * c + pz * s), P.z + 2 * (pz * c - px * s), P.yaw + F.turn); sx = mix(A.sx, B.sx, e); sz = mix(A.sz, B.sz, e); up = mix(A.y, B.y, e) - 2 * e * (sx * px + sz * pz); }
    m.push().move(P.cx, 0, P.cz).rotY(P.turn).move(-P.cx, 0, -P.cz).move(P.x + 0.03 * J * Math.sin(f * 1.3), up + T.UP + hop, P.z + 0.03 * J * Math.cos(f * 0.9)).rotY(P.yaw + 0.02 * J * Math.sin(f * 0.7)).rotX(-Math.atan(sz)).rotZ(Math.atan(sx) + 0.018 * J * Math.sin(f * 1.1));
    if (shut) belt(m, ringAt(0.03, 0.01), ringAt(0.015, -T.UP - hop + 0.02), { ...LIT, id });                                                                 // щель света под краем
    else { m.move(px, T.H * e, pz); if (F.long) m.rotX(F.side * a); else m.rotZ(-F.side * a); m.move(-px, 0, -pz); }
    tile(m, P, Q, id, on); m.pop();
  },
  take(Q) { const P = poseOf(Q); return [P.cx, Q.ground(P.cx, P.cz) + 0.3, P.cz]; },
  still: Q => (Q.read >= 0 ? false : Q.open < 0 && beat(Q).s > 1.3 && beat(Q).s < RING.EVERY - 0.2 && Math.hypot(Q.ex, Q.ez) > 60),
  lamps(Q) { Q.mem.late = !!Q.night; const P = poseOf(Q), on = screen(Q), up = P.k > 0.02; return [{ x: P.cx, y: up ? 1 + 3 * P.k : 1.6, z: P.cz, r: up ? 13 + 6 * P.k : 11.5 + 4 * P.glow, k: (up ? 0.24 + 0.2 * P.k : 0.2 + 0.2 * P.glow) * on * mix(0.1, 1, night(Q)), warm: false }]; },      // днём экран земле не светит
  loops: [
    { name: 'buzz', every: Q => (Q.read >= 0 ? 0 : RING.EVERY), more: Q => ({ n: beat(Q).n }), also: (device, Q) => { const M = Q.mem; M.rang = (M.rang || Math.floor(Q.t / RING.EVERY)) + 1; M.rungAt = Q.t; M.real = M.real || 0; if (M.real < 3 && !Q.calm && Math.hypot(Q.ex, Q.ez) < 110) { M.real++; device.buzz([170, 90, 170]); } device.title(true); } },      // настоящий телефон вздрагивает трижды, рядом с письмом; дальше — только этот
    // прочитано — «(1)» у вкладки снимается: звука у этого имени нет
    { name: 'hush', every: Q => (Q.read >= 0 && !Q.mem.hushed ? 0.01 : 0), also: (device, Q) => { Q.mem.hushed = true; device.title(false); } },
  ],
  onOpen: 'glass',
  voice(Q) { const P = poseOf(Q); return [P.cx, 0.5, P.cz]; },
  bye: device => device.title(false),
};
