// ═══════════════════════════════════════
// САД ЗА СТЕНОЙ · СТАЯ (road_e7.js). Двадцать шесть воробьёв, у каждого своё место в кроне. Загремело — срываются вразнобой, за полсекунды, и кружат облаком: у каждого свой
// путь, общий только снос; сесть нельзя, пока звенит. Стихло — садятся по одному, каждый на своё. Один складывает крылья на дальней от странника стороне и падает за стену:
// ни звука, ни подсветки. Остальные три не падают никогда.
//   Полёт воробья: пять-шесть взмахов — и сложился, летит дробью. Рост птицы — вполтора-два против настоящего: настоящий с дороги не виден.
// Чистый модуль: ни холста, ни страницы (тест: test/proto3d.mjs).
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { roll, cl, mix, smooth } from './roadkit.js';
const TAU = Math.PI * 2, DARK = { tone: 0.1, code: 0, emis: 0 }, NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
// N — сколько было, LAST — кто не падает; UP — за сколько секунд сорвались все; FALL — когда складывается один; QUIET — через сколько после волны начинают садиться; SIT — за сколько сели
export const FLOCK = { N: 26, LAST: 3, UP: 0.5, FALL: 2.7, QUIET: 3.1, SIT: 4.8, FAR: 150, Y: 97, KEY: 'ardet3d_sparrows', G: 140, IN: 33 };
export const sparrowsLeft = () => { try { const v = JSON.parse(localStorage.getItem(FLOCK.KEY) || 'null'); if (v && Number.isFinite(v.n)) return Math.max(FLOCK.LAST, Math.min(FLOCK.N, Math.floor(v.n))); } catch (e) { /* не помнится */ } return FLOCK.N; };
const save = n => { try { localStorage.setItem(FLOCK.KEY, JSON.stringify({ n })); } catch (e) { /* не помнится */ } };

// ── ПТИЦА ── носом к +z. Сидит столбиком, брюшком вперёд; в полёте — веретено
const stock = new Map(), part = (k, f) => { let q = stock.get(k); if (!q) { q = new Mesh(); f(q); stock.set(k, q); } return q; };
const two = (m, q, o) => { m.poly(q, o); m.poly(q.slice().reverse(), o); };
function sitting(m) {
  const id = m.id(), R = (y, rx, z0, z1) => { const out = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, c = Math.cos(a); out.push([Math.sin(a) * rx, y, c > 0 ? c * z1 : -c * z0]); } return out; };
  const L = [R(0.1, 0.4, -0.5, 0.35), R(1.2, 1.1, -1.15, 1.2), R(2.65, 0.66, -0.52, 0.86), R(3.5, 0.36, -0.3, 0.5)];
  for (let j = 0; j < 3; j++) for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6, belly = j < 2 && k !== 2 && k !== 3, cheek = j === 2; m.quad(L[j][k], L[j][k2], L[j + 1][k2], L[j + 1][k], { ...(belly || cheek ? BONE : DARK), id }); }
  m.poly(L[3], { ...DARK, id }); m.tri([0, 3.3, 0.75], [-0.25, 3.05, 0.75], [0, 2.95, 1.5], { ...NIGHT, id }); m.tri([0.25, 3.05, 0.75], [0, 3.3, 0.75], [0, 2.95, 1.5], { ...NIGHT, id });
  two(m, [[-0.32, 0.9, -0.95], [0.32, 0.9, -0.95], [0.42, -0.75, -2.0], [-0.42, -0.75, -2.0]], { ...BONE, id });
}
// небо здесь чёрное и днём: птица — костью, тёмными остаются спина и кончик хвоста
function flying(m) {
  const id = m.id(), prof = [[0, 1.75], [0.6, 0.85], [0.82, -0.05], [0.22, -1.5]], ring = ([r, z]) => Array.from({ length: 5 }, (_, k) => [Math.sin(k / 5 * TAU) * r, Math.cos(k / 5 * TAU) * r * 0.9, z]);
  for (let j = 0; j < prof.length - 1; j++) { const A = ring(prof[j]), B = ring(prof[j + 1]); for (let k = 0; k < 5; k++) { const k2 = (k + 1) % 5, o = { ...(k === 0 && j > 0 ? DARK : BONE), id }; if (j) m.quad(B[k], B[k2], A[k2], A[k], o); else m.tri(B[k], B[k2], A[k], o); } }
  two(m, [[-0.2, 0, -1.4], [0.2, 0, -1.4], [0.62, 0, -2.9], [-0.62, 0, -2.9]], { ...BONE, id });
}
// издали — веретено и хвост, без щёк
function sittingFar(m) { const id = m.id(), o = { ...BONE, id }; m.push().move(0, 0.1, 0).lathe([[0.3, 0], [1.15, 1.3], [0.6, 2.7], [0, 3.6]], 5, o).pop(); m.quad([-0.35, 1, -0.9], [-0.4, -0.7, -2], [0.4, -0.7, -2], [0.35, 1, -0.9], o); }
function flyingFar(m) { const id = m.id(), o = { ...BONE, id }; m.push().rotX(Math.PI / 2).lathe([[0.45, -2.6], [0.75, -0.2], [0, 1.8]], 4, o).pop(); }
// крыло: плечо и кисть; a — взмах (вверх +), fold — сложено
function wings(m, a, fold, far) {
  const id = m.id(), o = { ...BONE, id };
  if (fold > 0.7) { for (const s of [-1, 1]) two(m, [[s * 0.7, 0.35, 0.9], [s * 0.95, 0.1, 0], [s * 0.35, 0.2, -2.1]], o); return; }
  const c1 = Math.cos(a), s1 = Math.sin(a), b = a * 1.5 - 0.25, c2 = Math.cos(b), s2 = Math.sin(b);
  for (const s of [-1, 1]) { const P = (x, y, z) => [s * x, y, z], e = [0.6 + 1.7 * c1, 0.3 + 1.7 * s1], h = [e[0] + 2.2 * c2, e[1] + 2.2 * s2]; if (far) { two(m, [P(0.4, 0.3, 0.8), P(e[0], e[1], 1.0), P(h[0], h[1], -0.5), P(0.4, 0.3, -0.8)], o); continue; } two(m, [P(0.5, 0.3, 0.85), P(e[0], e[1], 1.0), P(e[0], e[1], -0.65), P(0.5, 0.3, -0.8)], o); two(m, [P(e[0], e[1], 1.0), P(h[0], h[1], -0.35), P(e[0] + (h[0] - e[0]) * 0.55, e[1] + (h[1] - e[1]) * 0.55, -0.95), P(e[0], e[1], -0.65)], o); }
}
export const sitBird = (m, far) => m.stamp(far ? part('сидит·', sittingFar) : part('сидит', sitting));
// лежит на боку: лапками к тебе, крыло отошло
export const deadBird = m => { m.push().move(0, 0.75, 0).rotZ(1.9).stamp(part('летит', flying)); m.pop(); m.push().move(0, 0.75, 0).rotZ(1.9); wings(m, 0.9, 0); m.pop(); };
const airBird = (m, a, fold, far) => { m.stamp(far ? part('летит·', flyingFar) : part('летит', flying)); wings(m, a, fold, far); };

// ── СТАЯ ── sites — места в кроне: [x, y, z, куда носом]
export function flockNew(sites, n = sparrowsLeft()) {
  const B = []; for (let i = 0; i < n; i++) { const s = sites[i]; B.push({ i, st: 'sit', p: [s[0], s[1], s[2]], v: [0, 0, 0], yaw: s[3], site: i, ph: roll(i, 3) * 9, at: 0, f: [0, 1, 2].map(k => 1.15 + 0.85 * roll(i, 11 + k)), q: [0, 1, 2].map(k => roll(i, 21 + k) * TAU), A: 0.62 + 0.5 * roll(i, 31) }); }
  return { B, sites, n, noise: null, due: [], t: null, hop: 0, down: [] };
}
// загремело: t — когда
export function scare(F, t) { F.noise = t; F.due.push(t + FLOCK.FALL); for (const b of F.B) if (b.st === 'sit' || b.st === 'hop' || b.st === 'land') { b.go = t + 0.12 + FLOCK.UP * roll(b.i, 41 + Math.floor(t)) ** 1.3; } }
const away = b => b.st === 'air' || b.st === 'fall' || b.st === 'land';
export const flying26 = F => F.B.filter(away).length;
const herm = (a, va, b, vb, T, u) => { const u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + va * T * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + vb * T * (u3 - u2); };
// шаг: E — глаз странника в мерах сада (с дальней от него стороны и падают), ground(x, z) — земля во дворе
export function flockStep(F, t, E, ground, calm = false) {
  if (F.t === null || t < F.t || t - F.t > 4) { F.t = t; return; }
  for (const n = Math.ceil((t - F.t) / 0.05), h = (t - F.t) / n || 0; F.t < t - 1e-6;) { F.t += h; step(F, F.t, h, E, ground, calm); } F.t = t;   // кадр застрял — доигрывается по шагам
}
function step(F, t, dt, E, ground, calm) {
  const slow = calm ? 0.55 : 1, wide = calm ? 0.75 : 1, since = F.noise === null ? 1e9 : t - F.noise, w = t * slow;
  const cx = 15 * Math.sin(w * 0.83) + 8 * Math.sin(w * 1.37 + 1), cy = FLOCK.Y + 8 * Math.sin(w * 0.61 + 2), cz = 13 * Math.cos(w * 0.71 + 0.5) + 7 * Math.sin(w * 1.19);
  // кому падать: дальний от странника, над двором и повыше
  if (F.due.length && t >= F.due[0]) {
    if (F.n <= FLOCK.LAST || t - F.due[0] > 9) F.due.shift(); else {
    const L = Math.hypot(E.x, E.z) || 1, ux = -E.x / L, uz = -E.z / L; let best = null, top = -1e9;
    for (const b of F.B) if (b.st === 'air') { const r = Math.hypot(b.p[0], b.p[2]), k = b.p[0] * ux + b.p[2] * uz - Math.max(0, r - FLOCK.IN) * 3 + (b.p[1] - 80) * 0.5; if (k > top) { top = k; best = b; } }
    if (best && (top > 14 || t - F.due[0] > 1.3)) { const b = best, a = roll(b.i, 51) * TAU, tx = ux * 15 + Math.cos(a) * 9, tz = uz * 15 + Math.sin(a) * 9; b.st = 'fall'; b.at = t; b.v = [cl((tx - b.p[0]) / 1.5, -26, 26), Math.min(4, b.v[1]), cl((tz - b.p[2]) / 1.5, -26, 26)]; b.to = [tx, tz]; F.due.shift(); F.n--; save(F.n); } }
  }
  for (const b of F.B) {
    const s = F.sites[b.site];
    if (b.go !== undefined && t >= b.go) { const a = Math.atan2(b.p[0], b.p[2]) + (roll(b.i, 61) - 0.5) * 1.6; b.go = undefined; b.st = 'air'; b.at = t; b.sit = undefined; b.v = [Math.sin(a) * 34, 30 + 26 * roll(b.i, 63), Math.cos(a) * 34]; }
    if (b.st === 'air') {
      const k = smooth((t - b.at) / 1.1), S = (j, m) => Math.sin(w * b.f[j] * m + b.q[j]), tx = cx + (40 * S(0, 1) + 10 * S(1, 1.9)) * b.A * wide, ty = cy + (19 * S(1, 0.9) + 6 * S(2, 2.1)) * b.A * wide, tz = cz + (36 * S(2, 1) + 10 * S(0, 1.7)) * b.A * wide;
      const K = 7 * k + 0.6, D = 1.5 + 2.2 * k; for (let j = 0; j < 3; j++) { const T = [tx, ty, tz][j]; b.v[j] += ((T - b.p[j]) * K - b.v[j] * D) * dt; } const sp = Math.hypot(...b.v), mx = 78 * (calm ? 0.6 : 1); if (sp > mx) b.v = b.v.map(q => q * mx / sp); for (let j = 0; j < 3; j++) b.p[j] += b.v[j] * dt;
      if (since > FLOCK.QUIET) { if (b.sit === undefined) b.sit = F.noise + FLOCK.QUIET + FLOCK.SIT * roll(b.i, 71 + Math.floor(F.noise)); if (t >= b.sit) { b.st = 'land'; b.at = t; b.p0 = b.p.slice(); b.v0 = b.v.slice(); b.T = 0.9 + Math.hypot(b.p[0] - s[0], b.p[1] - s[1], b.p[2] - s[2]) / 42; } }
    } else if (b.st === 'land') {
      const u = Math.min(1, (t - b.at) / b.T), was = b.p.slice(); for (let j = 0; j < 3; j++) b.p[j] = herm(b.p0[j], b.v0[j], s[j], [0, 7, 0][j], b.T, u); b.v = b.p.map((q, j) => (q - was[j]) / dt); if (u >= 1) { b.st = 'sit'; b.p = [s[0], s[1], s[2]]; b.v = [0, 0, 0]; b.at = t; b.yaw = s[3]; }
    } else if (b.st === 'fall') {
      b.v[1] -= FLOCK.G * dt; b.v[1] *= Math.exp(-0.75 * dt); const kx = Math.exp(-0.35 * dt); b.v[0] *= kx; b.v[2] *= kx; for (let j = 0; j < 3; j++) b.p[j] += b.v[j] * dt; const r = Math.hypot(b.p[0], b.p[2]); if (r > FLOCK.IN && b.p[1] < 60) { b.p[0] *= FLOCK.IN / r; b.p[2] *= FLOCK.IN / r; }
      const y = ground(b.p[0], b.p[2]); if (b.p[1] <= y) { b.p[1] = y; b.st = 'gone'; F.down.push([b.p[0], y, b.p[2], roll(b.i, 81) * TAU]); }
    } else if (b.st === 'hop') { const u = (t - b.at) / 0.34; if (u >= 1) { b.st = 'sit'; b.p = [s[0], s[1], s[2]]; } else { b.p[1] = s[1] + 1.6 * Math.sin(Math.PI * u); } }
  }
  F.B = F.B.filter(b => b.st !== 'gone');
  // крона не стоит: то один вспорхнёт на месте, то другой перевернётся
  if (since > FLOCK.QUIET && t > F.hop) { F.hop = t + (calm ? 1.4 : 0.22) * (0.4 + 1.2 * roll(Math.floor(t * 7), 91)); const b = F.B[Math.floor(roll(Math.floor(t * 13), 93) * F.B.length)]; if (b && b.st === 'sit') { if (roll(Math.floor(t * 17), 95) < (F.asleep ? 0.04 : 0.45)) { b.st = 'hop'; b.at = t; } b.yaw += (roll(Math.floor(t * 19), 97) - 0.5) * 2.6; } }
}
// издали птица крупнее: иначе от стаи остаётся рябь
export function flockDraw(m, F, t, calm = false, d = 0) {
  const far = d > FLOCK.FAR, big = 1 + 0.8 * cl((d - 130) / 330);
  for (const b of F.B) {
    const [x, y, z] = b.p; m.push().move(x, y, z); if (big > 1) m.scale(big);
    if (b.st === 'sit') { m.rotY(b.yaw).rotX(0.22 + 0.2 * Math.max(0, Math.sin(t * 1.1 + b.ph) - 0.7)); sitBird(m, far); }
    else if (b.st === 'hop') { m.rotY(b.yaw).rotX(-0.5); airBird(m, 0.9 * Math.sin(t * 46), 0, far); }
    else if (b.st === 'fall') { m.rotY(b.ph + (t - b.at) * 2.2).rotX(1.2 + 0.5 * Math.sin((t - b.at) * 3)); airBird(m, 0, 1, far); }
    else {
      const sp = Math.hypot(b.v[0], b.v[2]), yaw = Math.atan2(b.v[0], b.v[2]), pitch = Math.atan2(b.v[1], Math.max(8, sp)), land = b.st === 'land' ? smooth((t - b.at) / b.T * 2 - 1) : 0, c = ((t * (calm ? 0.9 : 1.55) + b.ph) % 1), fold = !land && t - b.at > 0.7 && c > 0.72 ? 1 : 0;   // дробью: взмахи — и сложился
      m.move(0, fold ? 0 : 0.5, 0).rotY(yaw).rotX(-mix(pitch * 0.6, 0.9, land)); airBird(m, 0.15 + 0.95 * Math.sin(t * (calm ? 26 : 44) + b.ph * 5), fold, far);
    }
    m.pop();
  }
}
