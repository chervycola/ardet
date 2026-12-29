// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Огонь (запад 7). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Двенадцать стальных держателей в ряд вдоль дороги и чаша перед собором с обломком шпиля. Горит всегда один — тот, у которого странник; огонь переходит искрой вперёд, а
//   позади остаётся чёрный огарок, и он больше не загорится. Дошёл — вспыхнула чаша, и за ней видно то, что стало через семь лет.
//   На деле: эстафету с огнём придумали для Игр 1936 года, в древности её не было. 3331 бегун, держатель — 27 см нержавеющей стали с оружейного завода Круппа, магниевая
//   свеча с двумя фитилями горела около десяти минут. Держатель оставался у бегуна. Ряд стоек вдоль дороги — наш образ: стояли не они, а люди.
// Начало — у седьмого держателя. +x — восток (к городку), +z — юг. Ни знаков, ни слов.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { cl, mix, smooth, roll, hear, hit, sound } from './roadkit.js';
import { ZS } from './terrain.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, WHITE = { tone: 1, code: C.LIT, emis: 2 };
export const RELAY = { AT: [3494, 11988], STEP: 37, H: 19, WICK: 29.4, AHEAD: 1.9, FIRST: 0.9, LAST: 2.6 };                     // первый ждёт дольше: даёт увидеть себя целым
// держатели и точка дороги против каждого — в мире (сняты с 'road:west', шаг 37 по дороге, семнадцать — двадцать пять в сторону)
const RODS_W = [[3684.5, 11880.3], [3659, 11902.8], [3633.3, 11929.5], [3603, 11955.7], [3564.4, 11973.6], [3527.4, 11980.9], [3493.9, 11988.5], [3480, 12021], [3431.6, 12028], [3389.6, 12023.5], [3354.5, 12009.5], [3325.7, 12001.7]];
const BOWL_W = [3292, 11895], here = ([x, y]) => [x - RELAY.AT[0], (y - RELAY.AT[1]) * ZS];
export const RODS = RODS_W.map(here), BOWL = here(BOWL_W), N = RODS.length;

// ── держатель ── гвоздь шляпкой вверх: рукоять, плоский щиток, над ним свеча. st: 0 — цел, 1 — горит, 2 — догорел
const stock = new Map(), part = (k, f) => { let q = stock.get(k); if (!q) { q = new Mesh(); f(q); stock.set(k, q); } return q; };
function rod(m, st, far = false) {
  const H = RELAY.H, dead = st === 2, steel = dead ? 0.16 : 0.78, n = far ? 5 : 8, w = far ? 8 : 14, id = m.id();
  m.lathe([[0.12, -2], [0.62, 3.4], [0.95, 5.2]], n, { ...T(dead ? 0.24 : 0.5), smooth: true });                                             // остриё: воткнут в землю
  m.lathe([[0.95, 5.2], [1.28, 6.2], [1.12, 8.4], [1.12, H - 2.2], [2.1, H - 0.9], [4.5, H - 0.15]], far ? 6 : 10, { ...T(steel), smooth: true, id });
  if (!far) for (const y of [8.6, 9.8, 11]) m.lathe([[1.14, y], [1.3, y + 0.14], [1.3, y + 0.4], [1.14, y + 0.54]], n, { ...T(dead ? 0.1 : 0.42), smooth: true });
  m.lathe([[4.5, H - 0.15], [4.75, H], [4.75, H + 0.5]], w, { ...(dead ? T(0.3) : BONE), smooth: true });                                     // кромка щитка
  m.lathe([[4.75, H + 0.5], [0.9, H + 0.35]], w, { ...(dead ? NIGHT : T(0.8)), id: m.id() });
  m.lathe([[1.15, H + 0.4], [1.0, H + 1.9]], 8, { ...T(dead ? 0.06 : 0.4), smooth: true, cap: 'u' });
  if (!dead) m.lathe([[0.72, H + 1.9], [0.72, RELAY.WICK - (st ? 0.8 : 0)]], far ? 5 : 7, { ...BONE, smooth: true, cap: 'u' });
  else { m.push().move(0, H + 1.8, 0).rotZ(-0.12); m.lathe([[0.72, 0], [0.66, 1.1], [0.4, 1.9]], 6, { ...NIGHT, smooth: true, cap: 'u' }); if (!far) for (const [a, b] of [[0.3, 0.9], [-0.25, -0.5]]) m.tube([[a, 1.6, 0], [a * 1.2, 2.7, 0], [a + b, 3.4, 0.2]], 0.13, 3, { ...NIGHT, cap: true }); m.pop();   // огарок и два фитиля; на щитке белый налёт
    if (far) return; const ash = { ...BONE, id: m.id() }; for (let k = 0; k < 5; k++) { const a = k * 1.7 + 0.4, r = 2 + 1.7 * roll(k, 3), q = 0.35 + 0.35 * roll(k, 9); m.push().move(Math.cos(a) * r, H + 0.5, Math.sin(a) * r); m.lathe([[q, 0], [q * 0.5, q * 0.7], [0, q * 0.8]], 5, ash); m.pop(); } }
}
const rods = (m, g, st, far = () => false) => RODS.forEach(([x, z], i) => { const f = far(x, z); m.push().move(x, g(x, z), z).stamp(part('d' + st(i) + f, q => rod(q, st(i), f))).pop(); });

// ── чаша ── две ступени, треножник, плоская чаша
const CUP = { R: 12, Y: 36 };
function bowl(m, g, lit) {
  const [x, z] = BOWL, y = Math.max(g(x, z), g(x - 14, z), g(x + 14, z), g(x, z - 14), g(x, z + 14)), low = Math.min(g(x - 17, z), g(x + 17, z), g(x, z - 17), g(x, z + 17)) - y - 2;
  m.push().move(x, y, z);
  m.lathe([[19, low], [19, 1.6]], 24, T(0.55)); m.lathe([[19, 1.6], [14.5, 1.6]], 24, T(0.8, { id: m.id() })); m.lathe([[14.5, 1.6], [14.5, 4.2]], 24, T(0.55)); m.lathe([[14.5, 4.2], [0, 4.2]], 24, T(0.8, { id: m.id() }));
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5, c = Math.cos(a), s = Math.sin(a); m.tube([[c * 10, 4, s * 10], [c * 8.6, 18, s * 8.6], [c * 9.6, CUP.Y - 3.5, s * 9.6]], 0.85, 6, { ...T(0.62), cap: true }); m.box(c * 10 - 1.6, 4.2, s * 10 - 1.6, c * 10 + 1.6, 5, s * 10 + 1.6, T(0.3)); }
  m.lathe([[8.2, 17.6], [8.9, 17.6], [8.9, 18.8], [8.2, 18.8]], 18, { ...T(0.5), smooth: true });
  m.lathe([[1.5, CUP.Y - 7.5], [6, CUP.Y - 6.6], [10.4, CUP.Y - 3.4], [CUP.R, CUP.Y], [CUP.R + 0.9, CUP.Y + 0.2], [CUP.R + 0.9, CUP.Y + 1.2]], 24, { ...T(0.6), smooth: true });
  m.lathe([[CUP.R + 0.9, CUP.Y + 1.2], [CUP.R - 0.4, CUP.Y + 1.2], [7, CUP.Y - 1.4], [0, CUP.Y - 2]], 24, lit ? NIGHT : T(0.4));
  m.pop();
}
const cupTop = g => { const [x, z] = BOWL; return Math.max(g(x, z), g(x - 14, z), g(x + 14, z), g(x, z - 14), g(x, z + 14)) + CUP.Y; };

// ── белый огонь ── магний: ядро дрожит, искры сыплются, дым белый
function shard(m, a, b, w, o) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, u = [-d[2] / l * w, 0, d[0] / l * w], v = [0, w, 0], M = [a[0] + d[0] * 0.3, a[1] + d[1] * 0.3, a[2] + d[2] * 0.3]; for (const q of [u, v]) { m.quad(a, [M[0] + q[0], M[1] + q[1], M[2] + q[2]], b, [M[0] - q[0], M[1] - q[1], M[2] - q[2]], o); } }
function blaze(m, x, y, z, k, tk, calm, { sparks = 10, s = 1, rays = 17 } = {}) {
  const j = calm ? 0 : Math.floor(tk / 3), R = a => roll(j % 997, a), o = { ...WHITE, id: m.id() }, r = (1.25 + 0.6 * R(1)) * k * s, h = r * (1.25 + 0.5 * R(2));
  m.push().move(x, y, z);
  // ядро — ком без формы: каждую двадцатую секунды другой
  m.loft([[0.3, -0.7], [0.9, -0.25], [1, 0.25], [0.62, 0.75], [0.05, 1.1]].map(([q, yy], i) => m.ring(8, 0, 1, 1, R(3)).map(([u, , w], n) => { const e = r * q * (0.72 + 0.5 * R(50 + i * 8 + n)); return [u * e, h * yy + r * 0.55, w * e]; })), o);
  // иглы: тонкие, разной длины, вверх чаще
  for (let i = 0; i < rays; i++) { const a = (i + R(10 + i)) / rays * TAU * 2.4, e = Math.asin(cl(R(30 + i) * 1.7 - 0.6, -1, 1)), l = r * (1.7 + 4.2 * R(70 + i) ** 2), c = Math.cos(e), q = r * 0.55; shard(m, [Math.cos(a) * c * r * 0.5, q + Math.sin(e) * r * 0.5, Math.sin(a) * c * r * 0.5], [Math.cos(a) * c * l, q + Math.sin(e) * l, Math.sin(a) * c * l], (0.17 + 0.12 * R(90 + i)) * s, o); }
  // капли металла: падают дугой, на лету гаснут
  for (let i = 0; i < sparks; i++) { const T0 = 34 + 26 * roll(i, 5), n = Math.floor(tk / T0 + roll(i, 7)) % 997, u = (tk / T0 + roll(i, 7)) % 1, a = roll(n, i) * TAU, v = (6 + 10 * roll(n, i + 40)) * s, up = (5 + 9 * roll(n, i + 60)) * s, P = t => [Math.cos(a) * v * t, r * 0.5 + up * t - 30 * s * t * t, Math.sin(a) * v * t]; if (calm && i > 2) break; shard(m, P(u), P(Math.max(0, u - 0.07)), 0.24 * s * (1 - 0.6 * u), o); }
  m.pop();
}
// пламя в чаше: языки белые, рваные, с иглами у корня
function bonfire(m, x, y, z, k, tk, E) {
  const o = { ...WHITE, id: m.id() }, q = tk * (E.calm ? 0.3 : 1), lean = (E.wx || 0) * (2 + 10 * (E.wind || 0));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, R0 = i ? 3 + 5 * roll(i, 2) : 0, b = 0.7 + 0.24 * Math.sin(q * (0.11 + 0.05 * roll(i, 3)) + i * 2) + 0.16 * Math.sin(q * (0.27 + 0.1 * roll(i, 4)) + i), h = (i ? 13 + 15 * roll(i, 5) : 40) * b * k, w = i ? 1.7 + 1.5 * roll(i, 6) : 4.2, bx = x + Math.cos(a) * R0, bz = z + Math.sin(a) * R0; let was = null;
    for (let j = 0; j <= 6; j++) { const u = j / 6, r = Math.max(0.04, w * (0.6 + 1.1 * u) * (1 - u) ** 0.75 * (1 + 0.2 * Math.sin(u * 9 - q * 0.35 + i))), cx = bx * 1 + (x - bx) * 0.45 * u + lean * u * u + Math.sin(u * 5 - q * 0.17 + i * 1.7) * w * 0.95 * u, cz = bz + (z - bz) * 0.45 * u + Math.cos(u * 4.4 - q * 0.14 + i) * w * 0.8 * u, R = m.ring(5, y + h * u, r, r, i).map(p => [p[0] + cx, p[1], p[2] + cz]); if (was) for (let n = 0; n < 5; n++) { const e = (n + 1) % 5; m.quad(was[n], was[e], R[e], R[n], o); } was = R; } }
}
// дым магния — белый: одна лента, внизу плотная, выше рвётся
function smoke(m, x, y, z, k, tk, E, { H = 74, W = 1, J = 15 } = {}) {
  const wx = E.wx || 0.2, wind = E.wind || 0.2, id = m.id(), K = 7, t = tk * (E.calm ? 0.2 : 1), at = u => { const h = u * H; return [x + wx * (6 + 60 * wind) * u ** 1.5 + (Math.sin(h * 0.12 / W - t * 0.05) * 1.9 + Math.sin(h * 0.05 / W - t * 0.021 + 1) * 4.2) * u ** 0.75 * W, y + h, z + (Math.sin(h * 0.1 / W - t * 0.043 + 2) * 1.7 + Math.sin(h * 0.041 / W - t * 0.018) * 3) * u ** 0.75 * W]; };
  let was = null; for (let j = 0; j <= J; j++) { const u = j / J, p = at(u), lump = 0.72 + 0.42 * Math.sin(u * H * 0.3 / W - t * 0.11) * smooth(u * 3), r = (0.25 + 4.8 * u ** 0.9) * W * k * lump * (1 - smooth((u - 0.72) / 0.28)), ring = m.ring(K, p[1], Math.max(0.03, r), Math.max(0.03, r), j * 0.4).map(q => [q[0] + p[0], q[1] + 0.35 * r * Math.sin(q[0] * 3 + j), q[2] + p[2]]);
    if (was && !(u > 0.42 && (j + Math.floor(t / 26)) % 4 === 0)) for (let n = 0; n < K; n++) { const q = (n + 1) % K; m.quad(was[n], was[q], ring[q], ring[n], { tone: 0.3, code: C.GROUND, emis: 0.02 + 0.34 * (1 - u) ** 1.5, id }); } was = ring; }
}

// ── звук ── магний шипит сухо и высоко; запал — «пшш» с треском; в чаше сперва глухой вдох
const HISS = [1.3, b => b.hiss(0.8, 2600, 9200, 1.25, 0.02, 0.35, 0.55, 90).grit(0.5, 60, 2800, 8200, 0.35, 1.2)], FUSE = [0.95, b => b.hiss(1, u => 1500 + 2600 * u, u => 5200 + 4200 * u, 0.85, 0, 0.09, 1.3, 140).grit(0.9, 80, 1900, 7600, 0.6, 0.6, 0, u => u ** 1.6)], WHOOMP = [1.6, b => b.hiss(1, 60, u => 900 - 620 * u, 1.3, 0, 0.12, 1.6).hit(0.7, [[52, 1, 0.12], [88, 0.5, 0.08]], 22).hiss(0.35, 1800, 7600, 1.4, 0.08, 0.2, 1.1, 110)];
function voice(E, mem, t, p, big) { if (!(t >= (mem.say ?? 0))) return; mem.say = t + 0.82; sound(E, 'relay-hiss', HISS, p.x, p.z, { R: big ? 300 : 170, lv: big ? 0.05 : 0.036, rate: (big ? 0.72 : 1) * (0.92 + 0.16 * roll(Math.floor(t * 7) % 997, 3)) }); }

// ── память ── far — докуда дошёл огонь: 0…11 — держатель, 12 — чаша
const KEY = 'ardet3d_relay'; export const relayGet = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && Number.isInteger(v.far) ? cl(v.far, 0, N) : 0; } catch (e) { return 0; } }; const put = far => { try { localStorage.setItem(KEY, JSON.stringify({ far })); } catch (e) { /* не помнится */ } };
// докуда дошло — для ряда: он своей моделью, меняется редко
let lit = null;
export function liveRods(m, tk, E, g) { const L = lit || { far: relayGet(), fly: false }; rods(m, g, i => (i < L.far || (i === L.far && L.fly) ? 2 : i === L.far ? 1 : 0), (x, z) => Math.hypot(E.x - x, E.z - z) > 130); return m; }
// сгорело кольцо — магний догорел весь, у кого и не зажигали: стоят чёрные и холодные
export function buildRods(m, g, o = {}) { if (o.hot) rods(m, g, () => 2); return m; }
export function buildRelay(m, g, o = {}) { bowl(m, g, !!o.hot || relayGet() >= N); return m; }
const top = (g, i) => (i >= N ? [BOWL[0], cupTop(g) + 1, BOWL[1]] : [RODS[i][0], g(...RODS[i]) + RELAY.WICK, RODS[i][1]]);
// где странник вдоль ряда: 0 — против первого, 11 — против последнего; и насколько в стороне
const LINE = [[2 * RODS[0][0] - RODS[1][0], 2 * RODS[0][1] - RODS[1][1]], ...RODS, [2 * RODS[N - 1][0] - RODS[N - 2][0], 2 * RODS[N - 1][1] - RODS[N - 2][1]]];
export function along(x, z) { let best = 1e9, u = 0; for (let i = 0; i < LINE.length - 1; i++) { const [ax, az] = LINE[i], bx = LINE[i + 1][0] - ax, bz = LINE[i + 1][1] - az, L2 = bx * bx + bz * bz, k = ((x - ax) * bx + (z - az) * bz) / L2, q = cl(k), d = Math.hypot(x - ax - bx * q, z - az - bz * q); if (d < best) { best = d; u = i - 1 + (i === 0 ? Math.min(1, k) : i === LINE.length - 2 ? Math.max(0, k) : q); } } return [u, best]; }
let now = { x: 0, y: 0, z: 0, k: 0 }, wide = { x: BOWL[0], y: 60, z: BOWL[1], k: 0 };                     // свет: у горящего держателя; и большой — от чаши на собор
export function liveRelay(m, tk, E, g, mem) {
  if (mem.far === undefined) { mem.far = relayGet(); mem.fly = null; mem.u = null; mem.go = 0; }
  // огонь берут, подойдя к нему, и дальше он идёт впереди: до горящего осталось меньше двух шагов — искра уже летит к следующему. Идёт он только вперёд: вернёшься — останется, где был
  const t = tk / 60, [u, off] = along(E.x, E.z), dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2); mem.t = t;
  if (dt > 0 && mem.u !== null) mem.go = mix(mem.go, Math.abs(u - mem.u) > 2 ? 0 : (u - mem.u) / dt, Math.min(1, dt * 5)); mem.u = u;
  if (off < 70 && Math.abs(u - mem.far) < 2.15) mem.held = true; else if (off > 170 || Math.abs(u - mem.far) > 6) mem.held = false;
  if (mem.far < N && mem.fly === null && mem.held && !E.paper && mem.go > 0.08 && u > mem.far - (mem.far === N - 1 ? RELAY.LAST : mem.far ? RELAY.AHEAD : RELAY.FIRST) - ((E.vel || 0) > 70 ? 0.9 : 0)) { mem.fly = t; const q = RODS[mem.far]; sound(E, 'relay-fuse', FUSE, q[0], q[1], { R: 230, lv: 0.075, rate: mem.far === N - 1 ? 0.84 : 1 }); mem.len = mem.far === N - 1 ? 0.85 : (E.vel || 0) > 70 || u > mem.far ? 0.26 : 0.6; }
  let live = mem.far, lamp = null;
  if (mem.fly !== null) {
    const f = cl((t - mem.fly) / mem.len), A = top(g, mem.far), B = top(g, mem.far + 1), arc = mem.far === N - 1 ? 13 : 7, P = v => [mix(A[0], B[0], v), mix(A[1], B[1], v) + arc * 4 * v * (1 - v), mix(A[2], B[2], v)], q = P(f), w = { ...WHITE, id: m.id() };
    for (let i = 0; i < 7; i++) { const v0 = Math.max(0, f - i * 0.05), v1 = Math.max(0, v0 - 0.045); if (v0 > v1) shard(m, P(v0), P(v1), 0.95 * (1 - i / 7.5), w); }
    blaze(m, ...q, 0.6, tk, E.calm, { sparks: 4, rays: 8 }); lamp = { x: q[0], y: q[1], z: q[2], k: 1.3 };
    if (f >= 1) { mem.far++; mem.fly = null; mem.lit = t; put(mem.far); live = mem.far; if (live === N) sound(E, 'relay-bowl', WHOOMP, BOWL[0], BOWL[1], { R: 420, lv: 0.12 }); } else live = -1;
  }
  lit = { far: mem.far, fly: mem.fly !== null };
  if (live >= 0) { const B = top(g, live), k = mem.lit === undefined ? 1 : 1 + (live === N ? 1.3 : 0.9) * Math.exp(-(t - mem.lit) * 2.2); if (live === N) { bonfire(m, B[0], B[1] - 3, B[2], k, tk, E); blaze(m, B[0], B[1], B[2], k, tk, E.calm, { sparks: 14, s: 2.2, rays: 14 }); smoke(m, B[0], B[1] + 17, B[2], 1, tk, E, { H: 190, W: 2.6, J: 20 }); lamp = { x: B[0], y: B[1] + 10, z: B[2], k: 0.9 * k }; } else { blaze(m, B[0], B[1] - 1.4, B[2], k, tk, E.calm); smoke(m, B[0], B[1] + 2.5, B[2], 1, tk, E); lamp = { x: B[0], y: B[1] + 3, z: B[2], k: 1.15 * k }; } }
  if (lamp && live >= 0) voice(E, mem, t, lamp, live === N);
  now = lamp || { x: 0, y: 0, z: 0, k: 0 }; wide = { x: BOWL[0], y: cupTop(g) + 16, z: BOWL[1], k: live === N ? 0.5 * (mem.lit === undefined ? 1 : smooth((t - mem.lit) / 0.5) * (1 + 1.6 * Math.exp(-(t - mem.lit) * 0.9))) : 0 };     // вспышка показывает башню всю, потом свет садится: белый огонь должен быть светлее стены за ним
}
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROD_FEET = RODS.map(([x, z]) => [+x.toFixed(1), +z.toFixed(1), 2.4]), BOWL_FEET = [[BOWL[0], BOWL[1], 19]];
export const ROWS = [
  ['path_relay', RELAY.AT, { stone: true }, buildRelay, 1, [0, 0], BOWL_FEET, [BOWL[0] - 24, BOWL[0] + 24, BOWL[1] - 24, BOWL[1] + 24], { live: liveRelay, lives: [], view: [150, 4], clears: [...RODS.map(([x, z]) => [x - 10, x + 10, z - 10, z + 10]), [180, 212, -103, -87]], /* последняя поляна — дуб и сухой ствол у входа в кольцо (3701,11890 и 3679,11896): стояли ровно на первых огнях */ lamps: [{ x: 0, y: 20, z: 0, r: 175, k: 1, breath: 0, flicker: 0.3, ph: 0, dot: false, at: () => now, stop: p => p }, { x: BOWL[0], y: 60, z: BOWL[1], r: 420, k: 0, breath: 0, flicker: 0.22, ph: 0.3, dot: false, at: () => wide, stop: p => p }] }],
  ['path_relay_rods', RELAY.AT, { stone: true, of: 'path_relay' }, buildRods, 1, [0, 0], ROD_FEET, null, { live: liveRods, lives: [], own: d => (d < 700 ? 4 : 40) }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [KEY];
