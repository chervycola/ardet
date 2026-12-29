// ═══════════════════════════════════════
// ЭМУ — форма и походка (к road_s7.js). Рост до 1,9 м, у вожака — как раз вровень с глазом странника. Перо висит скатами по обе стороны пробора, шея выше середины голая, ноги длинные, гнутся назад
// (то, что кажется коленом, — пятка), пальцев три. Ступня стоит на земле, где её поставили, пока тело не прошло над ней; голова держится на месте и догоняет тело рывком, раз на шаг.
//   Меры птицы: +x — вперёд, y — вверх, z — вбок; поворот yaw: вперёд — (cos, −sin) в осях вещи.
// Чистый модуль: форма и числа.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { cl, mix, smooth, roll } from './roadkit.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, BRASS = { tone: 0.95, code: C.BONE, emis: 0 };
// STEP — шаг (одна нога), LEG — голень и плюсна, HIP — откуда растёт нога под пером, HEAD — где голова у стоящей: вперёд и вверх
export const EMU = { STEP: 14, LEG: [6.1, 6.4], HIP: [0.6, 11.4, 2.1], HEAD: [8.4, 25.4], DOWN: [12.2, 3.5], BED: [3.6, 8.2] };
export const ahead = yaw => [Math.cos(yaw), -Math.sin(yaw)];
export const inBird = (b, x, z) => { const [c, s] = ahead(b.yaw), dx = (x - b.x) / b.s, dz = (z - b.z) / b.s; return [c * dx + s * dz, c * dz - s * dx]; };
export const outBird = (b, f, w) => { const [c, s] = ahead(b.yaw); return [b.x + (c * f - s * w) * b.s, b.z + (s * f + c * w) * b.s]; };

// ── ступни ── b.feet: [{ x, z, u, x0, z0 }] — где стоит, доля переноса (1 — стоит), откуда поднялась
export const feetNew = b => [-1, 1].map(s => { const [x, z] = outBird(b, 0.8 + s * 1.2, s * 1.7); return { x, z, u: 1, x0: x, z0: z, h: 0 }; });
export function feetStep(b, dt) {
  const v = b.v, big = EMU.STEP * b.s * (0.55 + 0.45 * cl(v / 22) + cl((v - 44) / 60) * 1.1), [c, s] = ahead(b.yaw), T1 = big / Math.max(v, 1), sw = v > 1 ? cl(T1 * 0.86, 0.16, 0.7) : 0.42;   // перенос чуть короче шага: миг стоят обе
  b.feet.forEach((f, i) => {
    const side = i ? 1.7 : -1.7;
    if (f.u < 1) { f.u = Math.min(1, f.u + dt / f.T); const [hx, hz] = outBird(b, 0.8, side * (v > 30 ? 0.6 : 1)), rest = (1 - f.u) * f.T, tx = hx + c * (v * rest + big * 0.5 * cl(v / 6)), tz = hz + s * (v * rest + big * 0.5 * cl(v / 6)), k = smooth(f.u); f.x = mix(f.x0, tx, k); f.z = mix(f.z0, tz, k); f.h = Math.sin(Math.PI * Math.min(1, f.u * 1.06)) * (1.6 + 2.6 * cl(v / 24)); if (f.u >= 1) f.h = 0; return; }
    const o = b.feet[1 - i], [fx, fz] = inBird(b, f.x, f.z), late = v > 1 ? fx < 0.8 - big * 0.46 / b.s : Math.hypot(fx - 0.8 - (i ? 1.2 : -1.2), fz - side) > 2.6;
    if (late && (o.u >= 1 || (v > 60 && o.u > 0.55)) && b.turn !== i) { f.u = 0; f.x0 = f.x; f.z0 = f.z; f.T = sw; b.turn = i; b.beat = 0; } else if (late && o.u >= 1 && Math.hypot(fx, fz) > (v > 1 ? 9 : 3.4)) { f.u = 0; f.x0 = f.x; f.z0 = f.z; f.T = sw; b.turn = i; b.beat = 0; }
  });
  b.beat = Math.min(1, (b.beat ?? 1) + dt / Math.max(0.2, T1)); }

// ── тело ── far — издали: меньше граней
const seg = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function ankle(K, F) { const [a, b] = EMU.LEG, d = Math.min(a + b - 0.02, seg(K, F)), u = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - u * u)), t = [(F[0] - K[0]) / d, (F[1] - K[1]) / d, (F[2] - K[2]) / d], n = Math.hypot(t[1], t[0]) || 1; return [K[0] + t[0] * u + t[1] / n * h, K[1] + t[1] * u - t[0] / n * h, K[2] + t[2] * u]; }   // пятка смотрит назад
export function drawBird(m, b, g, far, tk = 0) {
  const s = b.s, lie = smooth(b.lie || 0), gy = g(b.x, b.z), tone = b.tone, body = m.id(), bob = b.v > 3 && !lie ? 0.32 * Math.sin(b.beat * Math.PI) : 0, pitch = (b.pitch || 0) * (1 - lie), shake = b.shake || 0, roll1 = shake * 0.09 * Math.sin(tk * 0.9);
  const y0 = mix(14 + bob, 5.2, lie), N = far ? 6 : 8, coat = T(tone, { id: body, hatch: 'along' });
  m.push().move(b.x, gy, b.z).rotY(b.yaw).scale(s);
  m.push().move(0.6, y0, 0).rotZ(-pitch).rotX(roll1);
  const wide = 1 + lie * 0.32, tall = 1 - lie * 0.06;
  m.sweep([[-9.8, -4.6 + lie * 1.2, 0], [-8, -1.9, 0], [-4.6, 0, 0], [-0.4, 0.5, 0], [3.4, 0.2, 0], [5.8, -0.1, 0], [7.2, 0.7, 0]], (u, a, j) => { const V = [0.5, 2.5, 3.9, 4.3, 3.7, 2.5, 1.5][j], W = [0.6, 2.6, 4.1, 4.5, 3.6, 2.2, 1.3][j]; return [W * wide, V * tall]; }, N, { ...coat, front: [0, 1, 0], cap: 'ab' });
  // скаты пера: лохматый край висит по бокам и сзади
  { const n = far ? 5 : 12, w = Math.sin(tk * 0.02 + b.i) * (b.wind || 0) * 0.7; for (const z of [-1, 1]) for (let k = 0; k < n; k++) { const u = k / (n - 1), x = mix(-9, 4.8, u), wd = 15 / n * 1.05, Z = z * (1.2 + 3.35 * Math.sin(Math.PI * cl(0.1 + u * 0.82))) * wide, top = -0.8 + Math.sin(Math.PI * u) * 0.8, low = mix(-3.4 - 1.5 * Math.sin(Math.PI * cl(u * 0.95 + 0.03)) - roll(k, b.i * 7 + z) * 2.1 + (k % 2 ? 0.9 : 0) - (u < 0.2 ? 0.9 : 0), -8.4, lie); m.poly([[x - wd, top, Z * 0.94], [x + wd, top, Z * 0.94], [x + wd * 0.3 - 0.8, low + 0.8, Z * 1.04 + z * 0.25], [x - wd * 0.5 - 1.1 + w, low, Z * 1.0 + z * 0.1]], T(tone * (k % 3 === 1 ? 0.7 : 1.05), { id: far || lie > 0.5 || k % 3 ? body : m.id() })); } }
  if (!far) m.poly([[-8.6, 0.62, 0.16], [-0.4, 4.92, 0.16], [4, 3.95, 0.16], [4, 3.95, -0.16], [-0.4, 4.92, -0.16], [-8.6, 0.62, -0.16]], { ...NIGHT, id: body });   // пробор по хребту
  // крылышки: с ладонь; видны, когда их расправят
  const wing = Math.max(b.wing || 0, 0); if (wing > 0.05 || (!far && b.v > 60)) for (const z of [-1, 1]) { const a = wing * (1.1 + 0.25 * Math.sin(tk * 0.5 + z)), W = [1.8, 0.6, z * 4.1], Z = Math.sin(a) * 4.2 * z, Y = -Math.cos(a) * 4.2; for (let k = 0; k < 3; k++) m.tri([W[0] - k * 0.5, W[1], W[2]], [W[0] - 0.9 - k * 0.5, W[1] - 0.2, W[2]], [W[0] - 2.2 - k * 1.2, W[1] + Y * (1 - k * 0.14), W[2] + Z * (1 - k * 0.1)], T(tone * 1.6, { id: m.id() })); }
  m.pop(); const cp = Math.cos(pitch), sp = Math.sin(pitch), bx = (0.6 + 5.7 * cp + 0.9 * sp) * s, [c0, s0] = ahead(b.yaw), base = [b.x + c0 * bx, gy + (y0 - 5.7 * sp + 0.9 * cp) * s, b.z + s0 * bx];
  // ноги
  if (lie < 0.6) b.feet.forEach((f, i) => {
    const [fx, fz] = inBird(b, f.x, f.z), fy = (g(f.x, f.z) - gy) / s + f.h, z = (i ? 1 : -1) * EMU.HIP[2], up = f.u < 1 ? Math.sin(Math.PI * f.u) : 0, back = cl((-fx - 2) / 7) * (f.u >= 1 ? 1 : 0.6), F = [fx - 0.4, fy + 0.5 + back * 1.6, mix(z, fz, 0.9)], K = [EMU.HIP[0] + 0.42 * fx + 0.8, EMU.HIP[1] + bob * 0.6 - lie * 6 + up * 0.7, z], A = ankle(K, F), sk = T(0.42, { id: m.id() });
    m.tube([[K[0] - 0.5, K[1] + 2, K[2]], K, [mix(K[0], A[0], 0.62), mix(K[1], A[1], 0.62), mix(K[2], A[2], 0.62)]], u => (u < 0.4 ? 2.2 : u < 0.75 ? 1.75 : 0.72), far ? 4 : 6, T(tone * 0.9, { id: body }));
    m.tube([[mix(K[0], A[0], 0.5), mix(K[1], A[1], 0.5), mix(K[2], A[2], 0.5)], A, F], u => (u > 0.3 && u < 0.7 ? 0.72 : 0.5), far ? 3 : 5, sk);
    const toe = f.u < 1 ? -0.9 * up : 0, hy = fy + 0.06; for (const [a, l] of far ? [[0, 2.7]] : [[-0.5, 2.1], [0, 2.9], [0.5, 2.1]]) { const x1 = F[0] + Math.cos(a) * l, z1 = F[2] + Math.sin(a) * l; m.tri([F[0] - 0.5 + 0.35 * a, F[1] + 0.15, F[2] - 0.5], [F[0] - 0.5 + 0.35 * a, F[1] + 0.15, F[2] + 0.5], [x1, hy + toe, z1], sk); }
  });
  m.pop();
  // шея и голова: голова — точка мира (b.hx, b.hy, b.hz), шея к ней тянется изгибом
  neck(m, b, base, far, tk); }
function neck(m, b, B, far, tk) {
  const s = b.s, H = [b.hx, b.hy, b.hz], [c, q] = ahead(b.yaw), lie = b.lie || 0, d = seg(B, H), slack = Math.max(0, 14.5 * s - d) * 0.42 + 0.6, dn = cl((B[1] - H[1]) / (10 * s)), hy = b.hyaw, [hc, hq] = ahead(hy);
  // изгиб: внизу вперёд, у головы назад; у опущенной — дугой вниз
  const P1 = [B[0] + c * (2.4 * s + slack * 0.5), B[1] + mix(1.8, 0.4, dn) * s, B[2] + q * (2.4 * s + slack * 0.5)], P2 = [H[0] - hc * (0.7 + slack * 0.75 * (1 - dn)) * s - c * dn * 1.2, H[1] - mix(3.6, -4.2, dn) * s, H[2] - hq * (0.7 + slack * 0.75 * (1 - dn)) * s - q * dn * 1.2], E = [H[0] - hc * 0.7 * s, H[1] - 0.2 * s, H[2] - hq * 0.7 * s];
  const n = far ? 4 : 7, pts = Array.from({ length: n + 1 }, (_, k) => { const t = k / n, i = 1 - t; return [0, 1, 2].map(a => i * i * i * B[a] + 3 * i * i * t * P1[a] + 3 * i * t * t * P2[a] + t * t * t * E[a]); });
  const gulp = b.gulp > 0 && b.gulp < 1 ? 1 - b.gulp : -1, R = u => s * (mix(2.15, 0.82, Math.pow(u, 0.62)) + (gulp >= 0 ? 0.7 * Math.exp(-(((u - gulp) / 0.095) ** 2)) : 0));   // проглоченное катится по шее вниз
  const cut = Math.round(n * 0.5), wool = T(b.tone, { hatch: 'along' }); m.tube(pts.slice(0, cut + 1), u => R(u * cut / n), far ? 5 : 6, { ...wool, id: m.id() }); m.tube(pts.slice(cut), u => R((cut + u * (n - cut)) / n), far ? 5 : 6, T(Math.min(0.62, b.tone + 0.3), { id: m.id() }));
  // голова
  m.push().move(H[0], H[1], H[2]).rotY(hy).rotZ(b.nod || 0).scale(s * 1.08); const id = m.id(), o = T(b.tone * 0.9, { id });
  m.sweep([[-1.7, -0.1, 0], [-0.9, 0.25, 0], [0.3, 0.2, 0], [1.3, -0.1, 0]], (u, a, j) => [[0.35, 0.95, 0.95, 0.5][j], [0.4, 1.02, 0.95, 0.5][j]], far ? 5 : 7, { ...o, front: [0, 1, 0], cap: 'ab' });
  const gap = b.gape || 0; for (const [y, k] of [[0.02, 1], [-0.34 - gap * 0.5, -1]]) m.poly([[1, y, 0.62], [2.2, y - 0.05, 0.42], [3.35, y - 0.25 - (k < 0 ? gap * 0.5 : 0), 0], [2.2, y - 0.05, -0.42], [1, y, -0.62]], T(0.3, { id: m.id() })); m.poly([[1, 0.02, 0.6], [3.35, -0.23, 0], [2.0, 0.42, 0], [1, 0.55, 0]], T(0.36, { id })); m.poly([[1, 0.02, -0.6], [1, 0.55, 0], [2.0, 0.42, 0], [3.35, -0.23, 0]], T(0.24, { id }));
  if (!far) for (const z of [-1, 1]) { const y = 0.45, p = (u, v) => [0.72 + u * 0.8, y + v, z * (0.98 - u * 0.5)]; m.poly([p(-0.5, 0), p(-0.1, -0.4), p(0.5, -0.05), p(0, 0.36)].map(q => [q[0], q[1], q[2] * 0.97]), T(b.tone * 1.4, { id: m.id() })); if (!b.blink) { m.poly([p(-0.36, 0), p(0, -0.3), p(0.36, 0), p(0, 0.28)].map(q => [q[0], q[1], q[2] * 1.05]), { ...BONE, id: m.id() }); m.poly([p(-0.15, 0), p(0.02, -0.19), p(0.2, 0), p(0.02, 0.19)].map(q => [q[0], q[1], q[2] * 1.12]), { ...NIGHT, id: m.id() }); } }   // глаз навыкате, чуть вперёд: видно и спереди
  for (let k = 0; k < (far ? 2 : 5); k++) { const x = -1.3 + k * 0.38, z = (roll(k, b.i) - 0.5) * 0.7; m.tri([x - 0.3, 0.9, z], [x + 0.3, 0.95, z], [x - 0.8, 1.45 + roll(k, b.i + 3) * 0.45, z * 1.8], T(b.tone * 0.6, { id })); }   // хохолок торчком
  if (b.holds) m.push().move(3.1, -0.3, 0).rotX(0.4).box(-0.22, -0.22, -0.75, 0.22, 0.22, 0.75, { ...BRASS, id: m.id() }).pop();
  m.pop(); }

// ── кролик ── серый; сидит столбиком или горбком; up — насколько привстал, hop — доля прыжка
export function drawHare(m, q, g, tk) {
  const y = g(q.x, q.z) + Math.sin(Math.PI * q.hop) * 2.2, up = q.up || 0, st = Math.sin(Math.PI * q.hop), id = m.id(), o = T(0.4, { id }), ear = Math.floor(tk / 170) % 3 ? 0 : 0.16 * Math.sin(tk * 0.09); m.push().move(q.x, y, q.z).rotY(q.yaw).scale(1.3);
  m.sweep([[-3.1 - st, 1.1, 0], [-2.4 - st, 1.75, 0], [-0.7, 2.1 + up * 0.4, 0], [0.9 + st * 0.6, 2.5 + up * 1.6, 0], [2.1 + st - up * 0.4, 3.3 + up * 2.5, 0]], (u, a, j) => [[0.5, 1.5, 1.75, 1.25, 0.8][j], [0.6, 1.8, 2.1, 1.5, 0.95][j]], 9, { ...o, cap: 'ab', front: [0, 1, 0] });   // спина горбом
  for (const z of [-1, 1]) { m.sweep([[-2.9 - st * 1.4, 0.25, z * 1.3], [-1.4, 0.35, z * 1.45], [0.1 - st * 2, 0.2, z * 1.4]], (u, a, j) => [[0.3, 0.45, 0.25][j], [0.25, 0.4, 0.2][j]], 5, { ...o, id: m.id(), cap: 'ab', front: [0, 1, 0] }); m.tube([[1.5 + st, 2.6 + up * 2, z * 0.6], [1.9 + st * 1.6 - up * 0.2, 0.9 + up * 1.8, z * 0.62], [2.1 + st * 2, 0.1 + up * 1.5, z * 0.6]], 0.34, 4, { ...o, cap: true }); }
  const hx = 2.6 + st - up * 0.5, hy = 4 + up * 2.5, face = m.id(); m.sweep([[hx - 1, hy + 0.1, 0], [hx - 0.2, hy + 0.2, 0], [hx + 0.8, hy - 0.2, 0], [hx + 1.5, hy - 0.55, 0]], (u, a, j) => [[0.6, 0.95, 0.75, 0.35][j], [0.7, 1.05, 0.8, 0.4][j]], 7, { ...o, id: face, cap: 'ab', front: [0, 1, 0] });
  for (const z of [-1, 1]) { const b = 0.9 + st * 1.6 - up * 0.5; m.poly([[hx - 0.9, hy + 0.7, z * 0.3], [hx - 0.2, hy + 0.9, z * 0.45], [hx + 0.1 - b * 0.55, hy + 2.3, z * 0.85], [hx - b, hy + 3.8, z * (0.8 + ear)], [hx - 0.75 - b * 0.6, hy + 2.3, z * 0.7]], T(0.62, { id: m.id() })); m.poly([[hx + 0.15, hy + 0.25, z * 0.96], [hx + 0.45, hy + 0.55, z * 0.9], [hx + 0.75, hy + 0.25, z * 0.84], [hx + 0.45, hy, z * 0.9]], { ...NIGHT, id: face }); }
  m.push().move(-3.5 - st, 1.6, 0).lathe([[0, -0.75], [0.8, 0], [0, 0.75]], 6, { ...BONE, id: m.id(), smooth: true }).pop(); m.pop(); }
