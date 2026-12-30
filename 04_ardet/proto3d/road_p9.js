// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Второе солнце (равнина 9). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   На деле: 15 февраля 2013, Челябинск. Небесный камень на миг стал ярче солнца, и тени побежали по кругу. Все пошли к окнам — смотреть. Минуты через две пришла волна.
//   Обломок пробил лёд озера Чебаркуль: полынья вышла почти круглой, метров шесть–восемь.
//   Здесь: у дороги замёрзшее озерцо, у берега вырублена лунка — отсюда носят воду к пальме (road_p9_palm.js), — больше ничего. Один раз за игру, когда странник подходит к пальме, — свет без
//   звука, и тени всего вокруг обходят его ноги. Самого камня не видно: в небе один хозяин, Сол. Потом тихо. Потом удар, и во льду чёрный круг. Взошёл Сол раньше — вспышки уже не будет:
//   полынья стоит, и всё.
// Рифма: чёрный квадрат на той же дороге (road_p7.js) — солнце заперли; здесь оно упало. У взошедшего Сола с тыла тоже чёрный круг.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { roll, cl, mix, smooth, sound } from './roadkit.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };

import { LAKE, edgeK, overIce, onIce } from './road_p9_lake.js';
import { PALM } from './road_p9_palm.js';
export { LAKE, overIce, onIce };

// ── СВЕТ ── t — секунд от начала; весь — четыре с половиной секунды, одно нарастание и один спад
export const SUN2 = { RISE: 0.45, LAST: 4.6, HUSH: 8, OPEN: 1.9, FOG: 75, REST: 0.6, PALM: 100 };   // HUSH — удар: кто остановился, видит его впереди; кто идёт, — сбоку, поравнявшись с озером; кто бежит, уже стоит у стены огня и слышит его за спиной
const KEY = 'ardet3d_sun2'; export const KEYS = [KEY];
const st = { t: null, done: null, at: 0, now: 0 };
const load = () => { if (st.done === null) try { st.done = localStorage.getItem(KEY) === '1'; } catch (e) { st.done = false; } return st.done; };
export const sun2Forget = () => { st.t = null; st.done = null; };
const keep = () => { st.done = true; try { localStorage.setItem(KEY, '1'); } catch (e) { /* не запомнится — случится ещё раз */ } };
// часы — мира (S.t), а не вещи: убежал посреди вспышки, и вещь уже не живёт, — свет всё равно гаснет в срок, а лёд пробьёт и без него
export function sun2Tick(now) { st.now = now; if (st.t === null) return; st.t = now - st.at; if (st.t > SUN2.HUSH + 6 && !load()) keep(); }
export const sun2Age = () => st.t;
export const flashK = t => (t === null || t < 0 || t > SUN2.LAST ? 0 : smooth(t / SUN2.RISE) * (1 - smooth((t - 3) / (SUN2.LAST - 3))) * (0.62 + 0.38 * Math.exp(-(((t - 2) / 0.75) ** 2))));
// где свет: поднялся на северо-востоке, прошёл севером над головой, упал на западе (азимут от севера по часовой)
const pathAt = u => { const az = mix(74, -112, u * u * (3 - 2 * u)) * Math.PI / 180, el = 0.2 + 0.52 * Math.sin(Math.PI * cl(u * 0.92 + 0.06)); return [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]; };
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
// свет суток L → свет со вторым солнцем (main.js skyLight). Час, имя суток и светило на небе не меняются: orb — где оно и было
export function secondSun(L, calm = false, t = st.t) {
  const k = flashK(t) * (calm ? 0.55 : 1); if (!(k > 0)) return L;
  const w = smooth(t / 0.3) * (1 - smooth((t - 3.7) / 0.9)), p = pathAt(calm ? 0.5 : cl((t - 0.1) / 3.7)), d = unit(L.dir.map((q, i) => mix(q, p[i], w)));
  return { ...L, orb: L.dir, dir: d, sun: mix(L.sun, 1.55, k), amb: mix(L.amb, 0.46, k), night: k > 0.22 ? false : L.night, moon: L.moon * (1 - k), day: Math.max(L.day, k), haze: L.haze * (1 - k), stars: L.stars * (1 - smooth(k * 3)), fogD: mix(L.fogD, 5200, k), bone: skyOf(L.bone, k) };
}
// и небо на миг — кость (sky.js skyProbe: тон у горизонта, к зениту, крутизна, вид светила, доля виньетки, контур, строки развёртки)
const skyOf = (b, k) => { const q = b || [0, 0, 1.6, 0, 0.6, 1, 0.5]; return [mix(q[0], 1, k), mix(q[1], 0.86, k), q[2], q[3], q[4], q[5], q[6]]; };
// идёт от городка — свет ждёт, пока пальма не встанет впереди в PALM единицах: полторы секунды она в кадре, а потом тень её кроны обгоняет его и ложится на дорогу. С другой стороны — у озера, как подошёл
const early = E => LAKE.X + E.x < PALM.AT[0] - SUN2.PALM;
// есть ли чему случиться: один раз, пока не взошёл Сол
const due = E => !load() && !(E.rise > 0) && st.t === null;
export const holed = E => load() || (E && E.rise > 0);
// оттиску — заранее собрать белое небо, пока вспышки ещё нет (render.js warmSky): иначе первый её кадр запнётся
let warm = false; export const sun2Warm = () => { const w = warm; warm = false; return w; };
// земля вздрогнула: полсекунды после удара
export const sun2Jolt = () => (st.t === null || !st.done || st.t < SUN2.HUSH ? 0 : Math.max(0, 1 - (st.t - SUN2.HUSH) / 0.6));

// удар: воздух, потом земля, потом раскат
const BOOM = [3.4, b => b.hit(1, [[31, 1, 0.5], [47, 0.8, 0.34], [72, 0.5, 0.2], [118, 0.3, 0.1]], 3).hiss(0.8, 40, 420, 1.1, 0.02, 0.06, 1.6).hiss(0.5, 60, 260, 2.4, 0.5, 0.2, 0.7).grit(0.25, 60, 90, 700, 1.4, 1.6, 0.5)];
const CRACK = [1.2, b => b.hit(1, [[240, 1, 0.05], [610, 0.8, 0.03], [1490, 0.6, 0.02], [3300, 0.4, 0.01]], 0.8).grit(1, 90, 700, 5200, 1.6, 0.9, 0.02, u => u ** 1.6).hiss(0.7, 300, 3600, 0.9, 0.06, 0.12, 1.2)];

// ── ФОРМА ──
const flat = (m, P, y, o) => { for (let i = 1; i + 1 < P.length; i++) m.tri([P[0][0], y, P[0][1]], [P[i + 1][0], y, P[i + 1][1]], [P[i][0], y, P[i][1]], o); };
const rimAt = (a, k = 1) => [Math.cos(a) * LAKE.A * edgeK(a) * k, Math.sin(a) * LAKE.B * edgeK(a) * k];
function reeds(m, g) {
  const o = T(0.3, { id: m.id() }), head = T(0.12, { id: m.id() });
  for (const [a0, n] of [[0.35, 13], [1.2, 9], [2.7, 15], [4.0, 8], [5.3, 11]]) for (let i = 0; i < n; i++) {
    const a = a0 + (roll(i, a0) - 0.5) * 0.42, [x0, z0] = rimAt(a, 0.99 + 0.09 * roll(i, a0 + 3)), y = g(x0, z0) - 0.4, h = 11 + 12 * roll(i, a0 + 5), lx = (roll(i, a0 + 7) - 0.35) * 4.5, lz = (roll(i, a0 + 9) - 0.5) * 3;
    m.tube([[x0, y, z0], [x0 + lx * 0.35, y + h * 0.55, z0 + lz * 0.35], [x0 + lx, y + h, z0 + lz]], u => 0.34 - 0.18 * u, 3, o); if (roll(i, a0 + 11) > 0.45) m.tube([[x0 + lx * 0.86, y + h * 0.9, z0 + lz * 0.86], [x0 + lx * 1.02, y + h * 1.1, z0 + lz * 1.02]], () => 0.62, 5, { ...head, cap: true }); }
}
// лёд: светлое поле под снегом, по нему — тёмные продутые языки и трещины; кромка — вал снега
function ice(m) {
  const n = 56, y = 0.35, P = Array.from({ length: n }, (_, k) => rimAt(k / n * TAU)); flat(m, [[0, 0], ...P, P[0]], y, { ...BONE, id: m.id() });
  const dark = T(0.42, { id: m.id() }), line = { ...NIGHT, id: m.id() };
  for (const [x, z, l, w, a] of [[52, -30, 46, 7, 0.22], [18, 34, 60, 9, 0.12], [-78, 26, 34, 6, 0.3], [84, 16, 26, 5, 0.16], [-30, -50, 40, 5, 0.1]]) { const c = Math.cos(a), s = Math.sin(a), Q = Array.from({ length: 14 }, (_, k) => { const t = k / 14 * TAU, r = 0.8 + 0.35 * roll(k, x); return [x + Math.cos(t) * l * r * c - Math.sin(t) * w * r * s, z + Math.cos(t) * l * r * s + Math.sin(t) * w * r * c]; }); flat(m, [[x, z], ...Q, Q[0]], y + 0.1, dark); }
  for (const [x, z, a, len] of [[-110, 10, 0.12, 190], [-20, 66, -0.95, 120], [60, -62, 1.25, 96]]) { let p = [x, z], d = a; for (let i = 0; i < 12; i++) { d += (roll(i, x) - 0.5) * 0.7; const q = [p[0] + Math.cos(d) * len / 12, p[1] + Math.sin(d) * len / 12]; if (overIce(...q) > -3) break; const nx = -Math.sin(d) * 0.42, nz = Math.cos(d) * 0.42; m.quad([p[0] - nx, y + 0.18, p[1] - nz], [p[0] + nx, y + 0.18, p[1] + nz], [q[0] + nx, y + 0.18, q[1] + nz], [q[0] - nx, y + 0.18, q[1] - nz], line); p = q; } }
}
// лунка: вырублена, а не пробита, — почти квадрат; вынутый кусок льда лежит рядом. Мокрые кляксы от неё ведёт пальма
function well(m) {
  const { X, Z, R, TURN } = LAKE.WELL, y = 0.47, P = [[-R, R * 0.86], [R * 0.94, R * 0.8], [R, -R * 0.84], [-R * 0.93, -R * 0.9]], id = m.id(), o = T(0.6, { id: m.id() }); m.push().move(X, 0, Z).rotY(TURN); m.poly(P.map(([x, z]) => [x, y, z]), { ...NIGHT, id });
  P.forEach(([x, z], k) => { const [u, v] = P[(k + 1) % 4], q = 1.24; m.quad([x * q, 0.4, z * q], [u * q, 0.4, v * q], [u, y + 0.5, v], [x, y + 0.5, z], o); });
  m.push().move(R * 2.7, 0.3, R * 0.5).rotY(0.5).rotZ(0.12); m.taper(-R * 0.9, -R * 0.78, R * 0.86, R * 0.74, 0, -R * 0.84, -R * 0.7, R * 0.82, R * 0.7, 2.1, T(0.9)); m.pop(); m.pop();
}
// льдины: где легли, как повёрнуты; летят из середины по дуге
const SLABS = Array.from({ length: 26 }, (_, k) => { const a = k / 26 * TAU + (roll(k, 1) - 0.5) * 0.2, d = LAKE.R + 5 + 26 * roll(k, 2) ** 1.6; return { x: LAKE.HX + Math.cos(a) * d, z: LAKE.HZ + Math.sin(a) * d * 0.92, a: roll(k, 3) * TAU, s: 3.4 + 6 * roll(k, 4) * (1 - (d - LAKE.R) / 60), tilt: (roll(k, 5) - 0.4) * 0.7, up: 24 + 46 * roll(k, 6) }; });
// чёрный круг, кромка битого льда, льдины. f — сколько прошло от удара (0…1 — раскрылось)
export function hole(m, f = 1) {
  const n = 48, y = 0.62, r = LAKE.R * smooth(cl(f * 2.4)), at = (a, q) => [LAKE.HX + Math.cos(a) * q, LAKE.HZ + Math.sin(a) * q]; if (r < 1) return;
  const P = Array.from({ length: n }, (_, k) => at(k / n * TAU, r)); flat(m, [[LAKE.HX, LAKE.HZ], ...P, P[0]], y, { ...NIGHT, id: m.id() });
  const o = T(0.7, { id: m.id() }), lip = T(0.34, { id: o.id }); for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, w0 = 1.6 + 2.6 * roll(k, 41), w1 = 1.6 + 2.6 * roll((k + 1) % n, 41), h0 = 0.9 + 1.7 * roll(k, 43), h1 = 0.9 + 1.7 * roll((k + 1) % n, 43), A = at(a, r), B = at(b, r), Ao = at(a, r + w0), Bo = at(b, r + w1);
    m.quad([Ao[0], 0.3, Ao[1]], [A[0], y + h0, A[1]], [B[0], y + h1, B[1]], [Bo[0], 0.3, Bo[1]], o); m.quad([A[0], y + h0, A[1]], [A[0], y, A[1]], [B[0], y, B[1]], [B[0], y + h1, B[1]], lip); }
  for (const q of SLABS) { const u = cl((f - 0.04) / 0.96), x = mix(LAKE.HX, q.x, u), z = mix(LAKE.HZ, q.z, u), h = q.up * 4 * u * (1 - u); m.push().move(x, 0.7 + h, z).rotY(q.a + (1 - u) * 5).rotX(q.tilt + (1 - u) * 4); m.taper(-q.s, -q.s * 0.62, q.s, q.s * 0.62, 0, -q.s * 0.8, -q.s * 0.5, q.s * 0.86, q.s * 0.55, 1.5, T(0.86, { id: m.id() })); m.pop(); }
}
// столб воды и пар
function burst(m, f) { if (!(f > 0 && f < 1)) return; const id = m.id(), up = Math.sin(Math.PI * cl(f * 1.15)); 
  for (let k = 0; k < 34; k++) { const a = k / 34 * TAU + roll(k, 51) * 0.5, lean = 0.12 + 0.62 * roll(k, 52), H = (30 + 88 * roll(k, 53) ** 1.4) * (1.25 - lean) * up, lo = cl(f * 1.5 - 0.35), at = q => [LAKE.HX + Math.cos(a) * (3 + 9 * roll(k, 55) + lean * H * q ** 1.7), 0.6 + H * q * (1.12 - 0.12 * q), LAKE.HZ + Math.sin(a) * (3 + 9 * roll(k, 55) + lean * H * q ** 1.7) * 0.92]; if (H < 2) continue;
    m.tube([at(lo * 0.7), at(lo * 0.7 + 0.25 * (1 - lo * 0.7)), at(lo * 0.7 + 0.6 * (1 - lo * 0.7)), at(1)], u => (0.9 + 1.5 * roll(k, 54)) * (1 - u) ** 0.8 * (1 - 0.5 * f) + 0.04, 4, { ...BONE, id });
    for (let d = 0; d < 3; d++) { const q = 1.04 + 0.13 * d + 0.1 * roll(k, 57 + d), [x, y, z] = at(q), fall = 120 * Math.max(0, f - 0.45) ** 2 * (1 + d * 0.3), r = 0.35 + 0.5 * roll(k, 60 + d); if (y - fall > 0.8) m.push().move(x, y - fall, z).lathe([[0, -r], [r, 0], [0, r * 1.3]], 4, { ...BONE, id }).pop(); } } }
// ── пар ── первые секунды — низкое сплошное облако над самой водой: клубы серым растром, без граней и контура; у воды каждый гаснет в черноту, а верх рассыпается точками — края нет. Потом редеет
// клуб за клубом, под ним открывается чёрный круг, и минуту ещё парит вода. Струи — только издали: вблизи тонкая читалась щепкой, а рваная и с дороги — пунктиром
const VAPOR = { N: 12, K: 10, EDGE: 140, JETS: 3, THICK: 4, THIN: 12, NEAR: 60 }, PUFF = [[1.03, 0], [1, 0.13, 0.46, 0.12], [0.94, 0.31, 0.78, 0.32], [0.82, 0.54, 0.95, 0.58], [0.62, 0.77, 1, 0.82], [0.34, 0.94, 1, 0.97], [0.01, 1, 1, 1]];   // PUFF — кольца клуба снизу вверх: радиус, высота, доля света у густого и у осевшего
function steam(m, f, t0, E) {
  const { HX, HZ, R } = LAKE, V = VAPOR, k0 = 1 - f / SUN2.FOG; if (!(f > 0.25 && k0 > 0)) return; const t = t0 * (E.calm ? 0.3 : 1), wind = (E.wx || 0) * (E.wind || 0), P = [];
  for (let i = 0; i < V.N; i++) {
    const q = (i + 0.5) / V.N, a0 = i * 2.39996 + 0.3, s = f - 0.25 - 0.7 * q; if (s <= 0) continue; const die = V.THICK + (V.THIN - V.THICK) * roll(i, 81), thin = smooth((f - die) / 5), left = (0.55 + 0.35 * roll(i, 82)) * smooth(k0 * 2.4);
    const r = (10.5 + 4 * roll(i, 83)) * (1.12 - 0.34 * q) * (1 - Math.exp(-s * 1.7)) * mix(1, left, thin); if (r < 0.8) continue;
    const rr = R * 0.64 * Math.sqrt(q) * (1 - Math.exp(-f * 1.9)), x = HX + Math.cos(a0) * rr + wind * (3 + 0.8 * Math.min(s, 12)) + Math.sin(t * 0.31 + i) * 1.4, z = HZ + Math.sin(a0) * rr * 0.92 + Math.cos(t * 0.27 + i * 1.7) * 1.4, h = r * mix(0.7 + 0.42 * roll(i, 84), 0.24, thin), lit = mix(0.54 + 0.1 * (roll(i, 86) - 0.5), 0.45, thin); P[i] = [x, z, r, h, thin];
    m.loft(PUFF.map(([c, y], j) => Array.from({ length: V.K }, (_, k) => { const a = k / V.K * TAU, w = r * c * (1 + 0.16 * Math.sin(a * 2 + i * 1.7 + t * 0.21) + 0.11 * Math.sin(a * 3 - i * 2.3 + j * 0.7 - t * 0.34) + 0.05 * Math.sin(a * 4 + t * 0.7 + i)); return [x + Math.sin(a) * w, 0.66 + h * y * (1 + 0.12 * Math.sin(a * 2 + i + t * 0.4)), z + Math.cos(a) * w]; })), { id: 0, inks: (_, j) => ({ tone: 0, code: C.GROUND, emis: 0.02 + lit * mix(PUFF[j + 1][2], PUFF[j + 1][3], thin) }) });
  }
  // точка — квадратик лицом к глазу, на экране всегда одной меры
  const o = { ...BONE, id: m.id() }, dot = (x, y, z, k) => { const dx = E.x - x, dz = E.z - z, l = Math.hypot(dx, dz) || 1, d = Math.hypot(l, E.y - y), w = d * 0.0027 * k, ux = dz / l * w, uz = -dx / l * w; if (d < 14) return; m.quad([x - ux, y - w, z - uz], [x + ux, y - w, z + uz], [x + ux, y + w, z + uz], [x - ux, y + w, z - uz], o); };
  for (let i = 0; i < V.EDGE; i++) if (P[i % V.N]) {
    const [x, z, r, h, thin] = P[i % V.N], T0 = 3.5 + 3 * roll(i, 91), c = t / T0 + roll(i, 92), n = Math.floor(c), u = c - n, a = roll(i, 93 + n % 7) * TAU, e = 0.35 + 1.1 * roll(i, 101 + n % 5), l = 0.9 + 0.7 * u * u + 0.2 * u; if (roll(i, 95) < thin * 0.6) continue;
    dot(x + Math.cos(a) * Math.cos(e) * r * l + wind * 9 * u * u, 0.8 + Math.sin(e) * h * l + (1.5 + 4 * roll(i, 96)) * u * u, z + Math.sin(a) * Math.cos(e) * r * l, 1.25 * Math.sin(Math.PI * (0.18 + 0.78 * u)));
  }
  // подошёл — струи оседают в облако, а не тончают до волоска
  const far = smooth((Math.hypot(E.x - HX, E.z - HZ) - V.NEAR) / 45) * smooth((f - 2.4) / 3.5); if (!(far > 0.05)) return;
  for (let i = 0; i < V.JETS; i++) {
    const a = i * 2.39996 + 1, L = (30 + 26 * roll(i, 63)) * far * (0.5 + 0.5 * k0), at = u => [HX + Math.cos(a) * R * 0.5 + wind * (18 + 60 * u) * u + Math.sin(u * 5.4 - t * 0.55 + i * 0.7) * (0.6 + 4.2 * u), 10 + L * u, HZ + Math.sin(a) * R * 0.45 + Math.cos(u * 4.4 - t * 0.45 + i) * (0.6 + 3.4 * u)], wide = u => (0.35 + 0.65 * far) * (0.8 + 2.6 * u) * (0.6 + 0.4 * k0) * (1 - smooth((u - 0.45) / 0.55)) * (0.8 + 0.4 * Math.sin(u * 13 - t * 1.3 + i * 2)) + 0.02;
    m.loft(Array.from({ length: 11 }, (_, j) => { const u = j / 10, [x, y, z] = at(u), w = wide(u); return m.ring(4, y, w, w, i).map(q => [q[0] + x, q[1], q[2] + z]); }), { id: 0, inks: (_, j) => ({ tone: 0.08, code: C.GROUND, emis: 0.6 - 0.032 * j }) });
    for (let k = 0; k < 30; k++) { const u = (t * (0.05 + 0.02 * roll(i, 64)) + k / 30 + 0.02 * roll(k, i)) % 1; if (roll(k, i + 7) > far * (0.4 + 0.6 * k0)) continue; const [x, y, z] = at(u), w = 1 + 6 * u; dot(x + (roll(k, i + 11) - 0.5) * w, y, z + (roll(k, i + 13) - 0.5) * w, (1.25 - 0.45 * u) * (1 - smooth((u - 0.8) / 0.2))); }
  }
}
// след в небе: две полосы рядом, расходятся и рвутся; через минуту с небольшим их нет. Самого камня не показываем
const TRAIL = { R: 5200, W: 26, GAP: 58, LIFE: 80 };
function trail(m, age) {
  const k = 1 - age / TRAIL.LIFE; if (!(k > 0)) return; const id = m.id(), n = 30, u1 = cl((age + 0.2) / 3.2), o = { tone: 1, code: C.BONE, emis: 1, id };
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = 0.08 + 0.86 * i / n, b = 0.08 + 0.86 * (i + 1) / n; if (a > u1 || roll(i, side + 71) > 0.35 + k * 1.1) continue;
    const P = pathAt(a), Q = pathAt(Math.min(b, u1)), sag = q => [q[0] * TRAIL.R, q[1] * TRAIL.R + side * TRAIL.GAP * (0.55 + 0.45 * age / TRAIL.LIFE) * (0.5 + roll(i, 73)), q[2] * TRAIL.R], w = TRAIL.W * (0.5 + 0.9 * roll(i, side + 75)) * k * (0.4 + 0.6 * Math.sin(Math.PI * a)); const A = sag(P), B = sag(Q);
    m.quad([A[0], A[1] - w, A[2]], [B[0], B[1] - w, B[2]], [B[0], B[1] + w, B[2]], [A[0], A[1] + w, A[2]], o); m.quad([B[0], B[1] - w, B[2]], [A[0], A[1] - w, A[2]], [A[0], A[1] + w, A[2]], [B[0], B[1] + w, B[2]], o); }
}

let built = false;                                                                     // полынья уже в неподвижном наборе — живое её не повторяет
export function buildLake(m, g, o = {}) { ice(m); well(m); reeds(m, g); built = holed(o); if (built) hole(m); return m; }
export function liveLake(m, tk, E, g, mem) {
  const t = tk / 60; if (mem.t0 === undefined) { mem.t0 = t; if (due(E)) warm = true; }
  const d = Math.max(0, overIce(E.x, E.z)), clear = Math.hypot(E.x - LAKE.HX, E.z - LAKE.HZ) > LAKE.R + 9;
  if (E.seam) mem.t0 = t;                                                              // пока мир перешивается на девятое кольцо — ждёт: два больших события разом гасят друг друга
  // идёт мимо, ничего не читает — пальма впереди и до озера рукой подать
  if (due(E) && !E.paper && t - mem.t0 > SUN2.REST && !early(E) && d < LAKE.NEAR && d > 40 && (E.vel || 0) > 20) { st.t = 0; st.at = st.now; try { localStorage.setItem(KEY, '1'); } catch (e) { /* не запомнится — случится ещё раз */ } }   // закрыл страницу до удара — второй вспышки не будет: придёт к готовой полынье
  if (st.t !== null) { if (st.t > 0.35) trail(m, st.t - 0.35);
    const f = st.t - SUN2.HUSH; if (f > 0 && !mem.boom && !load()) { if (!clear) st.at += f; else { mem.boom = true; keep(); sound(E, 'удар', BOOM, LAKE.HX, LAKE.HZ, { R: 2600, lv: 0.5 }); sound(E, 'лёд', CRACK, LAKE.HX, LAKE.HZ, { R: 900, lv: 0.16, at: 0.12 }); } }
    if (mem.boom) { const u = cl(f / SUN2.OPEN); hole(m, u); burst(m, f / 2.4); steam(m, f, t, E); if (f > SUN2.FOG) mem.old = true; }
    else if (load() && !built) hole(m); }
  else if (load() && !built) hole(m);
}
// полынья держит только когда она есть
export const LAKE_FEET = [[LAKE.HX, LAKE.HZ, LAKE.R - 1.5], [LAKE.WELL.X, LAKE.WELL.Z, LAKE.WELL.R]], holeOn = i => i > 0 || load() || built;
export const ROWS = [['path_hole', [LAKE.X, LAKE.Y], { stone: true }, buildLake, 1, [0, 0], LAKE_FEET, [-LAKE.A - 12, LAKE.A + 12, -LAKE.B - 12, LAKE.B + 12], { live: liveLake, feetOn: holeOn, view: [150, 6] }]];
