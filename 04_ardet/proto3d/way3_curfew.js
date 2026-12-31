// ═══════════════════════════════════════
// НАКРОЙ ОГОНЬ — путь «Унесённый огонь», станция «Накрой огонь» (кольцо 3, запад). Слово автора 31.12: «делай дальше по списку из атласа объекты».
//   Англия, конец XI века. По вечернему колоколу огонь в домах накрывали глиняным колпаком: couvre-feu, «накрой огонь», — отсюда английское curfew, комендантский час. Закон приписывают
//   Вильгельму Завоевателю; твёрдо только слово (en.wikipedia.org/wiki/Curfew). Колпаки были круглые, под очаг посреди дома, с ручкой по середине, чтобы не перевешивал
//   (Medieval Ceramics 7, 1983, 101–107). Отверстия для воздуха на них бывали — у колпака из Чешира два прорезаны в ручке
//   (Journal of the Chester Archaeological Society 61, 33–38; по выдаче поиска). Три косых прореза — наши, с горшка из лодки.
//   Днём дом без стен: очаг горит, колпак прислонён к стене; осядет полено — искры идут к соломе и гаснут у самого края. В сумерки колокол на звоннице у дороги бьёт раз — за спиной у того, кто смотрит в огонь; обернулся на звон — позади стукнула глина
//   о камень, и света нет. Ночью под колпаком нитка огня по кромке и прорези. Идёт мимо странник — а после колокола ходить нельзя — ещё один удар, и свет под крышкой прижался; постоял рядом тихо —
//   отдышался, и лучи доползли до ног. Загорелся городок — накрыто и днём. Проходит огонь — перекладина
//   сгорает, колокол срывается и бьёт последний раз, о землю; дом горит вокруг накрытого очага. На пепле нет ни дома, ни звонницы, а под колпаком единственный живой огонь на всю округу.
//   Профиль — крышка горшка с углями из лодки (path_boat.js pot), те же три косых прореза, в два с половиной раза больше: та крышка огонь берегла, эта — запрещает.
// Поляна снимает опоры аркад против дома и иву на обратном пути: они стояли ровно перед огнём.
// Свои оси: +z — из дверей, навстречу идущему из городка; +x — к дороге; начало — середина очага. Крестовин (cruck) в доме нет: они появятся веком-двумя позже.
// ═══════════════════════════════════════
import { C, Mesh, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { burnNow, burnAt, burnsAt, timeOf } from './burn.js';
import { breathAt } from '../src/render/breath.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 1, code: C.CANDLE, emis: 2 };
// AT — очаг, COTE — звонница на бугре у дороги; TURN — куда смотрит дверь; BELL — час удара, DAWN — час, когда огонь снова открывают
export const CURFEW = { AT: [6592, 12056], COTE: [6722, 11970], TURN: 1.87, BELL: 0.5, DAWN: 0.97, W: 32, BACK: -44, DOOR: 43, POST: 29, RIDGE: 68 };
const CA = Math.cos(CURFEW.TURN), SA = Math.sin(CURFEW.TURN);
export const out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };

// ── очаг ── глиняная подушка, на ней камни кольцом: между ними щели — ночью в них виден огонь
const KERB = { N: 13, R: 15, BED: 18.6, TOP: 3.7 };                                          // TOP — на какой высоте от подушки лежит кромка колпака
const bedOf = G => { let y = G(0, 0); for (let k = 0; k < 12; k++) y = Math.max(y, G(Math.sin(k / 12 * TAU) * 17, Math.cos(k / 12 * TAU) * 17)); return y + 0.9; };
const STONES = Array.from({ length: KERB.N }, (_, k) => ({ a: (k + 0.22 * (roll(k, 1) - 0.5)) / KERB.N * TAU, w: 2.75 + 0.5 * roll(k, 3), h: 2.7 + 0.95 * roll(k, 5), d: 1.7 + 0.5 * roll(k, 7), t: 0.5 + 0.22 * roll(k, 9), tilt: (roll(k, 11) - 0.5) * 0.16 }));
// щели между соседними камнями: [угол середины, полуширина]
export const GAPS = STONES.map((s, k) => { const q = STONES[(k + 1) % KERB.N], a0 = s.a + s.w / KERB.R, a1 = q.a + (k === KERB.N - 1 ? TAU : 0) - q.w / KERB.R; return [(a0 + a1) / 2, Math.max(0.018, (a1 - a0) / 2)]; });
function bed(m, G, F, hot) {
  const n = 26, id = m.id(), side = m.id(), R = (k, r) => r * (1 + 0.035 * (roll(k % n, 21) - 0.5)), P = (k, r, y) => { const a = k / n * TAU, q = R(k, r); return [Math.sin(a) * q, y, Math.cos(a) * q]; };
  for (let k = 0; k < n; k++) { const lo = i => { const p = P(i, 21.5, 0); return [p[0], Math.min(F - 0.6, G(p[0], p[2])) - 1.6, p[2]]; }; m.quad(lo(k), lo(k + 1), P(k + 1, KERB.BED, F), P(k, KERB.BED, F), T(hot ? 0.2 : 0.4, { id: side })); m.tri(P(k, KERB.BED, F), P(k + 1, KERB.BED, F), [0, F, 0], T(hot ? 0.26 : 0.56, { id })); }
  for (const s of STONES) { m.push().rotY(s.a).move(0, F - 0.3, KERB.R).rotY(s.tilt); const w = s.w, d = s.d, h = s.h; m.taper(-w, -d, w, d, 0, -w * 0.84, -d * 0.7, w * 0.88, d * 0.72, h + 0.3, T(hot ? s.t * 0.42 : s.t, { id: undefined, skip: 'd' })); m.pop(); }
  // зола: светлая, горкой; к середине темнее
  m.lathe([[13.4, F + 0.25], [9, F + 0.9], [4.5, F + 1.5], [0, F + 1.7]], 18, { ...T(hot ? 0.4 : 0.86), smooth: true });
}
// ── колпак ── кромка — на y = 0. Профиль — крышка горшка из лодки: [5.6, 0], [5, 1.3], [3.1, 2.6], [1.1, 3.1] × 2,6, повыше; вместо шишечки — ленточная ручка
const LID = [[14.6, 0], [14.5, 0.8], [14.0, 2.1], [13.0, 3.7], [11.5, 5.3], [9.5, 6.9], [7.0, 8.3], [4.3, 9.3], [2.0, 9.75], [0.02, 9.9]], NK = 36;
const lidR = y => { for (let i = 1; i < LID.length; i++) if (y <= LID[i][1]) { const [r0, y0] = LID[i - 1], [r1, y1] = LID[i]; return mix(r0, r1, (y - y0) / (y1 - y0)); } return 0; };
const ringAt = (r, y, n = NK) => Array.from({ length: n }, (_, k) => [Math.sin(k / n * TAU) * r, y, Math.cos(k / n * TAU) * r]);
function lid(m, sooty = 0) {
  const base = mix(0.2, 0.12, sooty);
  // снаружи чёрен от копоти: светлы только гончарные линии, борозды ножа и стёртая кромка
  m.loft(LID.map(([r, y]) => ringAt(r, y)), { ...T(base), hatch: 'ring', id: m.id() });
  const IN = LID.map(([r, y], i) => [Math.max(0.02, r - 1.25), Math.max(0.02, y - (i > 4 ? 1.1 : 0.15 * i))]); m.loft(IN.slice().reverse().map(([r, y]) => ringAt(r, y)), { ...T(0.03), id: m.id() });
  { const id = m.id(), A = ringAt(LID[0][0], 0), B = ringAt(LID[0][0] - 1.25, 0); for (let k = 0; k < NK; k++) { const n = (k + 1) % NK; m.quad(A[n], A[k], B[k], B[n], T(0.6, { id })); } m.lathe([[LID[0][0] + 0.06, 0], [LID[1][0] + 0.1, 0.75]], NK, { ...(sooty ? T(0.5) : BONE), smooth: true, id: m.id() }); }                       // торец и край кромки
  for (const y of [3.5, 4.3]) { const r = lidR(y) + 0.07, q = lidR(y + 0.24) + 0.07; m.lathe([[r, y], [q, y + 0.24]], NK, { ...T(sooty ? 0.4 : 0.9), smooth: true, id: m.id() }); }                                    // две борозды ножом
  m.sweep(spline([[-5.2, 8.0, 0], [-5.9, 10.4, 0], [-4.1, 13.5, 0], [0, 14.9, 0], [4.1, 13.5, 0], [5.9, 10.4, 0], [5.2, 8.0, 0]], 4), u => [0.8, 1.7 + 0.7 * Math.abs(2 * u - 1) ** 3], 8, { ...T(base * 1.4), id: m.id() });       // ручка лентой, к концам примята
}
// прорези в плече: по три косых с двух сторон; w — раствор, ink — ночь днём, огонь ночью
const CUTS = [-0.3, 0, 0.3].flatMap(a => [a, a + Math.PI]);
function cuts(m, w, ink) { if (ink === NIGHT) cuts(m, w + 0.34, T(0.8)); const id = m.id(), n = 5, up = ink === NIGHT || ink.emis ? 0.2 : 0.14; for (const a0 of CUTS) { const P = i => { const u = i / n, y = 5.9 + 2.3 * u, a = a0 + 0.17 * (u - 0.5), r = lidR(y) + up, hw = w * (0.35 + 0.65 * Math.sin(Math.PI * cl(0.1 + 0.8 * u))) / r; return [[Math.sin(a - hw) * r, y, Math.cos(a - hw) * r], [Math.sin(a + hw) * r, y, Math.cos(a + hw) * r]]; }; for (let i = 0; i < n; i++) { const [a, b] = P(i), [c, d] = P(i + 1); m.quad(a, b, d, c, { ...ink, id }); } } }
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
// где стоит снятый: прислонён к стене, что к дороге, ребром на полу, куполом внутрь: из дверей виден сбоку — кромка, спина, ушко ручки на просвет
export const LEAN = { x: 24.6, z: -27, tilt: 1.12, r: 12 };
// оси колпака: на очаге или у стены. Снять — m.pop()
function lidAt(m, G, F, shut) {
  if (shut) m.push().move(0, F + KERB.TOP, 0).rotY(0.42); else { const R = LID[0][0], s = Math.sin(LEAN.tilt), c = Math.cos(LEAN.tilt), x0 = LEAN.x - R * c; m.push().move(LEAN.x, G(x0, LEAN.z) + R * s - 0.3, LEAN.z).rotY(-Math.PI / 2 + 0.3).rotX(LEAN.tilt).rotY(Math.PI / 2); }
}
function putLid(m, G, F, shut, soot) { lidAt(m, G, F, shut); m.stamp(part('колпак' + (soot ? 1 : 0), q => lid(q, soot ? 1 : 0))); }

// ── дом ── столбы в земле, балки, стропила крест-накрест на коньке; солома и глина целы только в глубине
function pole(m, A, B, r0, r1, o) { m.tube([A, [mix(A[0], B[0], 0.5) + 0.25, mix(A[1], B[1], 0.5), mix(A[2], B[2], 0.5)], B], u => mix(r0, r1, u), 6, { ...o, cap: true }); }
const FRAMES = [CURFEW.BACK, -15, 14, CURFEW.DOOR], EAVE = [37.5, 21], slope = x => mix(EAVE[1], CURFEW.RIDGE, 1 - Math.abs(x) / EAVE[0]);       // высота ската над точкой x
function frame(m, G, z, i) {
  const { W, POST, RIDGE } = CURFEW, w = T(0.72 + 0.08 * roll(i, 2)), y0 = G(0, z);
  for (const s of [-1, 1]) { const x = s * W; pole(m, [x, G(x, z) - 3, z], [x, y0 + POST, z], 1.55, 1.3, w); }
  if (i < 3) pole(m, [-W - 3.5, y0 + POST + 1.2, z], [W + 3.5, y0 + POST + 1.4, z], 1.4, 1.25, w);          // у дверей балки нет: входят как в шатёр, и колокол виден целиком
  for (const s of [-1, 1]) pole(m, [s * EAVE[0], y0 + EAVE[1], z + s * 0.9], [-s * 5.2, y0 + RIDGE + 6, z + s * 0.9], 1.35, 1.0, w);
  if (i !== 2) pole(m, [-14, y0 + slope(14) - 0.5, z], [14, y0 + slope(14) - 0.3, z], 1.0, 0.95, w);
}
// стена: колья, плетень, глина. A → B — подошва; hi(u) — докуда цела; лицо наружу — вправо от хода
function wall(m, G, y0, A, B, hi, seed, { thick = 1.5 } = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(2, Math.round(L / 3.4)), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L, nx = -dz * thick / 2, nz = dx * thick / 2, fo = m.id(), fi = m.id(), up = m.id();
  const q = i => { const u = i / n, x = mix(A[0], B[0], u), z = mix(A[1], B[1], u); return { x, z, b: G(x, z) - 2, t: y0 + hi(u, i) }; };
  for (let i = 0; i < n; i++) { const a = q(i), b = q(i + 1), F = (s, p, h) => [p.x + nx * s, h, p.z + nz * s], bare = roll(i, seed) > 0.8 && a.t - y0 > 8, tone = bare ? 0.16 : 0.66 + 0.08 * roll(i, seed + 1);
    m.quad(F(-1, b, b.b), F(-1, a, a.b), F(-1, a, a.t), F(-1, b, b.t), T(tone, { id: fo })); m.quad(F(1, a, a.b), F(1, b, b.b), F(1, b, b.t), F(1, a, a.t), T(tone * 0.8, { id: fi })); m.quad(F(-1, a, a.t), F(1, a, a.t), F(1, b, b.t), F(-1, b, b.t), T(0.8, { id: up }));
    if (bare) { const o = { ...BONE, id: m.id() }, top = Math.min(a.t, b.t) - 1; for (const s of [-1, 1]) for (let y = y0 + 1.5, k = 0; y < top; y += 1.7, k++) { const z = 0.35 * (k % 2 ? 1 : -1), P = [F(s * 1.2, a, y + z), F(s * 1.2, b, y - z), F(s * 1.2, b, y - z + 0.55), F(s * 1.2, a, y + z + 0.55)]; m.quad(...(s > 0 ? P : [P[1], P[0], P[3], P[2]]), o); } }                    // где глина отпала — прутья
  }
  for (let i = 0; i <= n; i += 2) { const p = q(i); if (p.t - y0 > 5) pole(m, [p.x, p.b, p.z], [p.x, p.t + 1.2 + 2.6 * roll(i, seed + 4), p.z], 0.42, 0.36, T(0.6)); }        // колья торчат выше глины
}
// солома рядами: ряд лежит на ряду, край рваный
function thatch(m, y0, z0, z1) {
  const rows = 6, n = Math.round((z1 - z0) / 2.6); for (const s of [-1, 1]) for (let r = 0; r < rows; r++) { const u0 = r / rows, u1 = (r + 1.25) / rows, X = u => s * EAVE[0] * 1.06 * (1 - u), Y = (u, up) => y0 + slope(EAVE[0] * (1 - Math.min(1, u))) + up, id = m.id(), it = m.id(), lo = k => u0 - 0.05 - 0.05 * roll(k + r * 31, s + 5), end = k => (k === 0 ? -1.5 * roll(r, 7) : k === n ? 3.4 * roll(r, 9) : 0);
    for (let k = 0; k < n; k++) { const za = mix(z0, z1, k / n) + end(k), zb = mix(z0, z1, (k + 1) / n) + end(k + 1), a = lo(k), b = lo(k + 1), top = Math.min(1, u1), A = [X(a), Y(a, 2.9), za], B = [X(b), Y(b, 2.9), zb], C2 = [X(top), Y(top, 2.1), zb], D = [X(top), Y(top, 2.1), za], t = T(0.4 + 0.2 * roll(k + r * 17, s + 11), { id }); m.quad(...(s > 0 ? [B, A, D, C2] : [A, B, C2, D]), t);
      const A2 = [X(a), Y(a, 0.9), za], B2 = [X(b), Y(b, 0.9), zb]; m.quad(...(s > 0 ? [B2, A2, A, B] : [A2, B2, B, A]), T(0.14, { id: it }));                  // торец ряда — тень под ним
      if (r === rows - 1 || r === 0) { const C3 = [X(top), Y(top, 0), zb], D3 = [X(top), Y(top, 0), za]; m.quad(...(s > 0 ? [A2, B2, C3, D3] : [B2, A2, D3, C3]), T(0.08)); } }
    if (r > 0 && r < rows - 1) m.quad(...(s > 0 ? [[X(u0), Y(u0, 0.6), z0], [X(u0), Y(u0, 0.6), z1], [X(u1), Y(u1, 0.6), z1], [X(u1), Y(u1, 0.6), z0]] : [[X(u0), Y(u0, 0.6), z1], [X(u0), Y(u0, 0.6), z0], [X(u1), Y(u1, 0.6), z0], [X(u1), Y(u1, 0.6), z1]]), T(0.08)); }
}
export function buildHouse(m, g0, o = {}) {
  const G = turned(g0), { W, BACK, DOOR, POST, RIDGE } = CURFEW, y0 = Math.max(G(0, BACK), G(0, 0)) + 0.5; m.push().rotY(CURFEW.TURN);
  FRAMES.forEach((z, i) => frame(m, G, z, i));
  const w = T(0.74); pole(m, [0, G(0, BACK) + RIDGE + 0.8, BACK - 5], [0, G(0, DOOR) + RIDGE + 0.8, DOOR + 5], 1.4, 1.2, w); for (const s of [-1, 1]) pole(m, [s * W, G(0, BACK) + POST + 0.6, BACK - 3], [s * W, G(0, DOOR) + POST + 0.6, DOOR + 3], 1.35, 1.2, w);
  for (const [s, z1] of [[-1, 30], [1, 6]]) pole(m, [s * 19, G(0, BACK) + slope(19), BACK - 3], [s * 19, G(0, z1) + slope(19), z1], 1.05, 0.9, w);                              // прогоны: один обломан
  // глухая стена сзади — до балки, над ней доски фронтона; длинные стены сходят на нет к дверям
  wall(m, G, y0, [W, BACK], [-W, BACK], u => POST - 0.6 + 0.5 * Math.sin(u * 9), 41); for (const s of [-1, 1]) { const A = [s * W, BACK], B = [s * W, DOOR - 1], H = (u, i) => { const v = u * (DOOR - 1 - BACK); return v < 26 ? POST - 0.6 : mix(s > 0 ? 9 : 14, 1.2, cl((v - 26) / 52)) + 3.2 * roll(i, s + 13) * cl((84 - v) / 30) + (v < 30 ? 9 : 0); }; if (s > 0) wall(m, G, y0, B, A, (u, i) => H(1 - u, i), 57); else wall(m, G, y0, A, B, H, 43); }
  { const id = m.id(), z = BACK - 0.9, y = G(0, BACK), n = 11; for (let k = 0; k < n; k++) { const x0 = -30 + k * 60 / n, x1 = x0 + 60 / n - 0.35, h = x => y + slope(x) - 0.4; for (const f of [1, -1]) { const P = [[x0, y + POST + 1.4, z + f * 0.5], [x1, y + POST + 1.4, z + f * 0.5], [x1, Math.max(y + POST + 1.5, h(x1)), z + f * 0.5], [x0, Math.max(y + POST + 1.5, h(x0)), z + f * 0.5]]; m.quad(...(f > 0 ? P : [P[1], P[0], P[3], P[2]]), T(f > 0 ? 0.16 : 0.5 + 0.14 * roll(k, 81), { id: f > 0 ? id : undefined })); } } }
  thatch(m, G(0, BACK), BACK - 6, -13);
  logs(m, bedOf(G)); m.pop(); return m;
}
// поленья в очаге: торцами к середине, концы обуглены
function logs(m, F) { for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.5, r1 = 11.6, c = Math.sin(a), s = Math.cos(a), t = roll(k, 91); m.tube([[c * 1.4, F + 3.6 + t, s * 1.4], [c * 5, F + 2.7 + t * 0.6, s * 5], [c * r1, F + 1.5, s * r1]], 1.25 + 0.3 * t, 6, { ...T(0.3 + 0.12 * t), cap: true }); m.tube([[c * 1.2, F + 3.65 + t, s * 1.2], [c * 4.4, F + 2.85 + t * 0.6, s * 4.4]], 1.45 + 0.3 * t, 6, { ...NIGHT, cap: true }); } }

// ── звонница ── два столба, перекладина, навес из дранки; колокол висит на бруске и качается вместе с ним
const COTE = { W: 9, H: 45, BAR: 38, R: 4.6 };
export function buildCote(m, g, o = {}) {
  const { W, H, BAR } = COTE, w = T(0.74), G = turned(g); m.push().rotY(CURFEW.TURN); const y0 = Math.max(G(-W, 0), G(W, 0));
  for (const s of [-1, 1]) { m.taper(s * W - 1.7, -1.7, s * W + 1.7, 1.7, G(s * W, 0) - 4, s * W - 1.4, -1.4, s * W + 1.4, 1.4, y0 + H, { ...w, skip: 'd' }); for (const q of [-1, 1]) pole(m, [s * W, G(s * W, q * 9) - 2, q * 9], [s * W, y0 + 15, q * 1.2], 1.0, 0.8, w); }
  m.box(-W - 3.4, y0 + H, -1.7, W + 3.4, y0 + H + 2.4, 1.7, w); m.box(-W, y0 + 20, -0.9, W, y0 + 21.8, 0.9, w);
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) { const x0 = -W - 4 + k * (2 * W + 8) / 7, x1 = x0 + (2 * W + 8) / 7 - 0.3, u0 = r / 4, u1 = (r + 1.2) / 4, Z = u => s * 8.4 * (1 - u), Y = u => y0 + H + 1.4 + 9 * u, d = 0.5 * roll(k + r * 9, s + 3), P = [[x0, Y(u0) + 0.7 - d, Z(u0) + s * d], [x1, Y(u0) + 0.7 - d, Z(u0) + s * d], [x1, Y(Math.min(1, u1)) + 0.2, Z(Math.min(1, u1))], [x0, Y(Math.min(1, u1)) + 0.2, Z(Math.min(1, u1))]], q = [P[1], P[0], P[3], P[2]]; m.quad(...(s > 0 ? P : q), T(0.44 + 0.22 * roll(k + r * 5, s + 7))); m.quad(...(s > 0 ? q : P).map(v => [v[0], v[1] - 0.35, v[2]]), T(0.08)); }
  if (!o.live && !o.hot) hang(m, y0 + BAR, 0); m.pop(); return m;                         // колокол — бронза, срезом не горит: в пожаре его ведёт flowBell
}
const BELL_P = [[4.7, 0], [4.55, 0.7], [3.7, 2.1], [3.05, 4.2], [2.75, 6.4], [2.3, 7.6], [1.2, 8.3], [0, 8.5]];
function bell(m, tone = 0.3) { m.lathe(BELL_P, 16, { ...T(tone), smooth: true, id: m.id() }); m.lathe(BELL_P.slice(0, 6).map(([r, y]) => [r - 0.5, y]).reverse(), 16, { ...T(0.03), smooth: true, id: m.id() }); m.lathe([[4.75, 0.75], [4.4, 1.25]], 16, { ...BONE, smooth: true }); m.lathe([[3.0, 5.0], [2.98, 5.35]], 16, { ...BONE, smooth: true }); m.box(-0.5, 8.2, -1.3, 0.5, 9.8, 1.3, T(tone)); }
// a — отклонение; язык отстаёт
function hang(m, y, a, b = 0) { m.push().move(0, y, 0).rotX(a); m.box(-COTE.W, -0.9, -1.1, COTE.W, 0.9, 1.1, T(0.6)); m.push().move(0, -10.2, 0); bell(m); m.pop(); m.push().move(0, -1.6, 0).rotX(b); m.tube([[0, 0, 0], [0, -7.6, 0]], 0.32, 4, NIGHT); m.lathe([[0, -9.4], [0.95, -8.6], [0.9, -7.8], [0.3, -7.2]], 7, { ...T(0.2), smooth: true }); m.pop();
  m.box(COTE.W - 2.6, -0.4, -5.4, COTE.W - 1.8, 0.4, 0, T(0.6)); m.pop(); }
// каменные башмаки столбов
export function buildCoteStone(m, g, o = {}) {
  const G = turned(g); m.push().rotY(CURFEW.TURN);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const b = k / 6 * TAU + 0.3 * roll(k, s + 5), r = 3.4, x = s * COTE.W + Math.sin(b) * r, z = Math.cos(b) * r, w = 1.3 + 0.5 * roll(k, s + 9); m.push().move(x, G(x, z) - 1, z).rotY(b); m.taper(-w, -1.1, w, 1.1, 0, -w * 0.8, -0.8, w * 0.75, 0.7, 2.6 + roll(k, 3), T(o.hot ? 0.2 : 0.5, { skip: 'd' })); m.pop(); }
  m.pop(); return m;
}

// ── огонь ── открытый: языки над поленьями
function tongue(m, x, y, z, w, h, ph, tk, N, J, ink) { let was = null; for (let j = 0; j <= J; j++) { const u = j / J, r = Math.max(0.05, w * (0.7 + 0.9 * u) * (1 - u) ** 0.7 * (1 + 0.16 * Math.sin(u * 8 - tk * 0.16 + ph))), dx = Math.sin(u * 4.6 - tk * 0.09 + ph) * w * 0.8 * u, dz = Math.cos(u * 3.9 - tk * 0.075 + ph * 1.7) * w * 0.6 * u, R = []; for (let k = 0; k < N; k++) { const a = k / N * TAU + ph; R.push([x + dx + Math.sin(a) * r, y + h * u, z + dz + Math.cos(a) * r]); } if (was) for (let k = 0; k < N; k++) { const n = (k + 1) % N; m.quad(was[k], was[n], R[n], R[k], ink); } was = R; } }
const LICK = [[0, 0, 3.4, 19], [-4.2, 1.8, 2.3, 11], [3.8, -2.4, 2.5, 13], [1.6, 4.4, 2.1, 9.5], [-2.2, -4.2, 2.0, 10], [6.2, 2.2, 1.4, 5.5]];
const lungs = (i, tk) => 0.8 + 0.16 * Math.sin(tk * 0.023 * (0.7 + i * 0.13) + i * 2) + 0.1 * Math.sin(tk * 0.071 + i * 3.1) + 0.07 * Math.sin(tk * 0.19 + i);
function flames(m, F, tk, near) { const ink = { ...FIRE, id: m.id() }, N = near ? 6 : 4, J = near ? 6 : 4; LICK.forEach(([x, z, w, h], i) => { if (near || i < 4) tongue(m, x, F + 2, z, w, h * lungs(i, tk), i * 1.7, tk, N, J, ink); }); }
// дым: лента, внизу сплошная, вверху рвётся; ночью и на пепле — волос из прорези
function smoke(m, x, y, z, H, k, tk, wx, wind) {
  const id = m.id(), J = 16, at = u => { const h = u * H; return [x + wx * (5 + 55 * wind) * u ** 1.5 + (Math.sin(h * 0.075 - tk * 0.02) * 3.6 + Math.sin(h * 0.031 - tk * 0.009 + 2) * 5) * u ** 0.9 * Math.min(1, k + 0.3), y + h, z + (Math.sin(h * 0.06 - tk * 0.016 + 2) * 3 + Math.sin(h * 0.027 - tk * 0.007) * 4) * u * Math.min(1, k + 0.3)]; };
  const strip = (a, b, n, ends) => m.tube(Array.from({ length: n + 1 }, (_, i) => at(mix(a, b, i / n))), v => Math.max(0.05, k * (0.7 + 2.6 * mix(a, b, v)) * (0.8 + 0.28 * Math.sin(mix(a, b, v) * 23 - tk * 0.05)) * (ends ? 0.9 * Math.sin(Math.PI * v) ** 0.8 : Math.min(1, (1 - v) * 6))), 5, { tone: 0.5, code: C.GROUND, emis: 0.5 - 0.3 * a, id });
  const top = 0.6 + 0.06 * Math.sin(tk * 0.011); strip(0, top, J, false); for (let u = top + 0.02, n = 0; u < 0.96; n++) { const l = 0.06 + 0.07 * roll(n, 2); strip(u, u + l, 5, true); u += l + 0.012 + 0.05 * roll(n, 3); }
}
// накрытый: обод огня за камнями — виден в щели и ниткой под кромкой; из щелей по земле лучи; k — сколько его видно, 0…1
function covered(m, G, F, k, tk, dark = 1) {
  const ink = { ...FIRE, id: m.id() }; m.lathe([[13.2, F + 0.4], [13.2, F + 0.4 + (KERB.TOP - 0.3) * (0.35 + 0.65 * k)]], 26, { ...ink, smooth: true });
  { const n = 46, y1 = F + KERB.TOP + 0.02, h = 0.12 + 0.5 * k; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, r = 14.35, w = (q, j) => h * (0.45 + 0.75 * roll(j % n, 5)); m.quad([Math.sin(a) * r, y1 - w(a, i), Math.cos(a) * r], [Math.sin(b) * r, y1 - w(b, i + 1), Math.cos(b) * r], [Math.sin(b) * r, y1, Math.cos(b) * r], [Math.sin(a) * r, y1, Math.cos(a) * r], ink); } }
  // из каждой щели — свет по земле: клином, шире и слабее к краю. Не краска и не линия: контура нет, край тает
  if (k * dark > 0.03) { const id = m.id(), Z = [[0, 0.9], [0.18, 0.72], [0.42, 0.42], [0.7, 0.17], [1, 0]]; GAPS.forEach(([a0, hw], i) => { const L = (7 + 23 * roll(i, 43) ** 1.5) * (0.25 + 0.9 * k) * Math.min(1.25, 0.6 + hw * 6), P = (u, s) => { const r = 16.6 + L * u, a = a0 + s * hw * (0.9 + 0.75 * u), x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, (r < KERB.BED ? F : Math.max(G(x, z), mix(F, G(x, z), cl((r - KERB.BED) / 3)))) + 0.3, z]; };
    for (let j = 0; j < Z.length - 1; j++) { const [u0, e0] = Z[j], [u1, e1] = Z[j + 1]; m.quad(P(u0, -1), P(u1, -1), P(u1, 1), P(u0, 1), { tone: 0.12, code: C.GROUND, emis: 0.02 + Math.min(1, 1.15 * k) * dark * (e0 + e1) / 2, id }); } }); }
}
function spark(m, F, t0, t, n, calm) { const u = (t - t0) / 3.4; if (u < 0 || u > 1 || calm) return; const a = CUTS[n % CUTS.length], h = 46 * u ** 0.8, x = Math.sin(a) * (9 + 3 * u) + Math.sin(u * 9 + n) * 3 * u, z = Math.cos(a) * (9 + 3 * u) + Math.cos(u * 7 + n * 2) * 3 * u, y = F + KERB.TOP + 7 + h, s = 0.42 * (1 - u) ** 0.6 + 0.04, o = { ...FIRE, id: m.id() }; m.push().move(x, y, z); for (let k = 0; k < 2; k++) { m.rotY(Math.PI / 2 * k); m.quad([-s, 0, 0], [0, -s * 1.7, 0], [s, 0, 0], [0, s * 1.7, 0], o); m.quad([s, 0, 0], [0, -s * 1.7, 0], [-s, 0, 0], [0, s * 1.7, 0], o); } m.pop(); }

// осело полено: горсть искр идёт вверх, к соломе над задней стеной, и гаснет у самого края. Ради этого огонь и велели накрывать
function shower(m, G, F, s, n) { const o = { ...FIRE, id: m.id() }; for (let k = 0; k < 8; k++) { const u = (s - 0.09 * k * roll(k, n)) / (2.1 + 1.1 * roll(k, n + 3)); if (u <= 0 || u >= 1) continue; const x1 = (roll(k, n + 5) - 0.5) * 44, y1 = G(0, CURFEW.BACK) + slope(x1) - 2, z1 = -11 - 9 * roll(k, n + 7), e = u ** 1.4, x = mix((roll(k, n + 9) - 0.5) * 6, x1, e) + Math.sin(u * 11 + k * 2) * 1.6 * u, z = mix((roll(k, n + 11) - 0.5) * 6, z1, e) + Math.cos(u * 9 + k) * 1.6 * u, y = mix(F + 11, y1, 1 - (1 - u) ** 1.7), q = 0.5 * (1 - u) ** 0.5 + 0.08; m.push().move(x, y, z); for (let j = 0; j < 2; j++) { m.rotY(Math.PI / 2 * j + 0.4); m.quad([-q, 0, 0], [0, -q * 2, 0], [q, 0, 0], [0, q * 2, 0], o); m.quad([q, 0, 0], [0, -q * 2, 0], [-q, 0, 0], [0, q * 2, 0], o); } m.pop(); } }

// ── ход суток ── S.shut — накрыт ли. Меняется, только пока на очаг не смотрят; hush — час удара: свет прижался
export const S = { shut: null, last: -1e9, away: 0, hush: -1e9, calm: 0, glow: 1, armed: true };
export const forget = () => Object.assign(S, { shut: null, last: -1e9, away: 0, hush: -1e9, glow: 1, armed: true });
export const wants = p => burnsAt(burnNow()) || (p >= CURFEW.BELL && p < CURFEW.DAWN);
const LEAN_W = out(LEAN.x, LEAN.z);
// видит ли странник вещь радиусом r вокруг (x, z): по взгляду, с запасом на край кадра
const sees = (E, x, z, r) => { const dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz) || 1; if (d < r) return true; const c = (dx * (E.fx || 0) + dz * (E.fz || 0)) / (d * (Math.hypot(E.fx || 0, E.fz || 0) || 1)); return Math.acos(cl(c, -1, 1)) < Math.acos(cl(Math.min(E.brim ?? 0.6, 0.7), -1, 1)) + Math.asin(cl(r / d)); };
const PUT = [0.6, b => b.hit(1, [[96, 0.9, 0.05], [182, 1, 0.04], [330, 0.6, 0.026], [690, 0.3, 0.012]], 4).grit(0.5, 26, 700, 3400, 1.1, 0.34, 0.02).hiss(0.25, 200, 1500, 0.3, 0.03, 0.1, 1.6)], SNAP = [0.16, b => b.grit(1, 5, 900, 4200, 2.2, 0.09).hit(0.4, [[310, 1, 0.012], [760, 0.6, 0.007]], 1)], DULL = [0.3, b => b.grit(1, 4, 260, 1100, 3.4, 0.16).hit(0.5, [[128, 1, 0.03], [246, 0.6, 0.02]], 3)];
export function liveHearth(m, tk, E, g0, mem) {
  const G = turned(g0), F = bedOf(G), t = tk / 60, [ex, ez] = own(E.x, E.z), d = Math.hypot(ex, ez), dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.5), p = E.phase ?? 0.3, want = wants(p); mem.t = t;
  if (S.shut === null || Math.abs(t - S.last) > 4) { S.shut = want; S.glow = 1; S.away = 0; } S.last = t;                                                // пришёл издалека — застал как есть
  S.away = E.paper || sees(E, 0, 0, 21) || sees(E, ...LEAN_W, 16) ? 0 : S.away + dt;                                      // смотрит на очаг или туда, где стоит колпак, — на любой дали
  if (S.shut !== want && S.away > 0.35) { S.shut = want; S.glow = want ? 0.1 : 1; sound(E, 'curfew-put', PUT, 0, 0, { R: 260, lv: 0.16, rate: want ? 1 : 1.12 }); if (want) S.hush = t; }
  // прижался от удара; отходит, когда рядом стоят тихо, — или сам, не скоро
  const s = t - S.hush, still = d < 85 && (E.still || 0) > 1.2; if (s < 3) S.glow = Math.min(S.glow, mix(1, 0.04, smooth(s / 0.6))); else if (s < 16 && !still) S.glow = Math.max(0.04, S.glow - dt * 0.05); else S.glow = Math.min(1, S.glow + dt * (still ? 0.16 : 0.06));
  const near = cl(1 - (d - 24) / 50) * smooth(((E.still || 0) - 1) / 4), br = breathAt(tk, 0);
  m.push().rotY(CURFEW.TURN);
  if (S.shut) { covered(m, G, F, S.glow * mix(0.5 + 0.2 * br, 0.55 + 0.6 * br, near), tk, E.sky && !E.sky.night && E.sky.sun > 0.4 ? 0 : 1); lidAt(m, G, F, true); cuts(m, 0.16 + 0.75 * S.glow * mix(0.55 + 0.3 * br, 0.5 + 0.7 * br, near), FIRE); m.pop();
    if (near > 0.8 && S.glow > 0.7 && !(t < mem.next)) { mem.next = t + 7 + 5 * roll(Math.floor(t), 3); mem.sp = t; mem.n = (mem.n || 0) + 1; } if (mem.sp !== undefined) spark(m, F, mem.sp, t, mem.n, E.calm); if (S.glow > 0.3 && d < 420) smoke(m, 0, F + KERB.TOP + 9, 0, 60, 0.2, tk, own(E.wx || 0.2, 0)[0], E.wind || 0.2); }
  else { flames(m, F, tk, d < 150);
    if (d < 190 && !E.paper && !(t < mem.log)) { if (mem.log !== undefined) { mem.lt = t; mem.ln = (mem.ln || 0) + 1; sound(E, 'curfew-log', SNAP, 0, 0, { R: 190, lv: 0.1, rate: 0.55 }); } mem.log = t + (mem.log === undefined ? 3 : 8 + 7 * roll(Math.floor(t) % 97, 6)); } if (mem.lt !== undefined && t - mem.lt < 3.4 && !E.calm) shower(m, G, F, t - mem.lt, mem.ln);
    smoke(m, 0, F + 16, 0, 150, 1, tk, own(E.wx || 0.2, 0)[0], E.wind || 0.2); }
  m.pop();
  if (d < 170 && !E.paper && !(t < mem.snap)) { mem.snap = t + (S.shut ? 1.1 : 0.16) + (S.shut ? 2.4 : 0.9) * roll(Math.floor(t * 11) % 991, 2) ** 2; sound(E, S.shut ? 'curfew-dull' : 'curfew-snap', S.shut ? DULL : SNAP, 0, 0, { R: 170, lv: S.shut ? 0.045 * S.glow : 0.05, rate: 0.75 + 0.6 * roll(Math.floor(t * 7) % 997, 4) }); }
}
// сам колпак — своей моделью: место он меняет дважды в сутки, и собирать его каждый кадр незачем
export function liveLid(m, tk, E, g0) { const G = turned(g0), shut = S.shut ?? wants(E.phase ?? 0.3); m.push().rotY(CURFEW.TURN); putLid(m, G, bedOf(G), shut); if (!shut) cuts(m, 0.62, NIGHT); m.pop(); m.pop(); }
// ── колокол ── маленький, треснувший не вчера: удар, гул, язык ещё раз задел край
const DONG = [4.6, b => b.hit(1, [[231, 0.42, 1.5], [466, 0.75, 1.05], [556, 0.7, 0.8], [701, 0.3, 0.55], [938, 0.9, 0.5], [1392, 0.42, 0.24], [1871, 0.34, 0.14], [2510, 0.2, 0.08]], 0.9).hit(0.16, [[468, 0.75, 0.9], [936, 0.8, 0.4]], 1.4, 0.95).hiss(0.05, 900, 5200, 0.03)];
export function liveBell(m, tk, E, g, mem) {
  const t = tk / 60, p = E.phase ?? 0.3, d = Math.hypot(E.x, E.z), was = mem.p; mem.p = p; if (mem.t === undefined) { mem.t = -1e9; S.armed = true; }
  const strike = () => { mem.t = t; S.hush = t; S.armed = false; sound(E, 'curfew-bell', DONG, 0, 0, { R: 560, lv: 0.13 }); };
  if (d > 420) S.armed = true;
  if (was !== undefined && was < CURFEW.BELL && p >= CURFEW.BELL && p - was < 0.02 && d < 330) strike();                                                    // сумерки: один удар
  else if (S.armed && wants(p) && d < 150 && !E.paper && !E.seam) strike();                                                                                 // после колокола кто-то идёт
  const [a, b] = swing(t - mem.t, E.calm ? 0.35 : 1), sway = 0.012 * Math.sin(tk * 0.02) * (1 + 3 * (E.wind || 0));
  const G = turned(g); m.push().rotY(CURFEW.TURN); hang(m, Math.max(G(-COTE.W, 0), G(COTE.W, 0)) + COTE.BAR, a + sway, b); m.pop();
}

// горит кольцо: колокол ещё висит и бьёт тому, кто идёт; перекладина сгорела (CUT) — сорвался, ударил последний раз и лёг у пеньков. since — секунд с той единицы пути огня
let cb = null, farB = 1e9, prev = null; const coteBurnt = () => burnNow() - (cb ??= burnAt(...CURFEW.COTE)), CUT = 45, HOT = { t: -1e9, armed: true }, swing = (s, w = 1) => (s >= 0 && s < 14 ? [w * 0.46 * Math.sin(s * 3.3) * Math.exp(-s * 0.3), -w * 0.34 * Math.sin(s * 3.3 - 0.9) * Math.exp(-s * 0.26)] : [0, 0]);
export function flowBell(m, g) {
  const G = turned(g), F = coteBurnt(), t = clock / 60, y = Math.max(G(-COTE.W, 0), G(COTE.W, 0)) + COTE.BAR, from = { x: 0, z: farB, yaw: 0 }; m.push().rotY(CURFEW.TURN);
  if (F < CUT) { if (farB > 420) HOT.armed = true; if (HOT.armed && farB < 150) { HOT.armed = false; HOT.t = t; sound(from, 'curfew-bell', DONG, 0, 0, { R: 560, lv: 0.13 }); } const [a, b] = swing(t - HOT.t); hang(m, y, a + 0.012 * Math.sin(clock * 0.02), b); }
  else { const s = timeOf(burnNow()) - timeOf(cb + CUT), u = cl(s / 0.66) ** 2, w = smooth(cl((s - 0.6) / 0.7)), rock = s > 1.3 ? 0.12 * Math.sin((s - 1.3) * 6) * Math.exp(-(s - 1.3) * 1.8) : 0, ye = G(1.5, 6) + 3.6; if (prev !== null && prev < CUT && farB < 560) { sound(from, 'curfew-bell', DONG, 0, 0, { R: 560, lv: 0.12, rate: 0.94, at: 0.62 }); sound(from, 'curfew-put', PUT, 0, 0, { R: 400, lv: 0.12, rate: 0.8, at: 0.64 }); }
    m.push().move(1.5 * w, mix(y - 10.2 + 3.4, ye, u), 6 * w).rotY(0.7 * w).rotX(1.32 * w + rock).move(0, -3.4, 0); bell(m, mix(0.3, 0.16, cl((F - CUT) / 20))); m.pop(); if (F > 78) for (const q of [-1, 1]) stub(m, G, q * COTE.W, 0, 2.4 + 2 * roll(q, 7)); }
  prev = F; m.pop(); return m;
}
// обугленный пенёк: скол наискось, торчат щепы
function stub(m, G, x, z, h) { const id = m.id(), top = m.id(), n = 7, r = 1.75, y = G(x, z), a0 = roll(x, z) * TAU, P = (k, q, up) => { const a = k / n * TAU, e = r * q * (0.86 + 0.28 * roll(k % n, x)); return [x + Math.sin(a) * e, up, z + Math.cos(a) * e]; }, H = k => y + h + 1.5 * Math.cos(k / n * TAU - a0) + 1.3 * roll(k % n, z + 5) ** 2; for (let k = 0; k < n; k++) { m.quad(P(k, 1.15, y - 2), P(k + 1, 1.15, y - 2), P(k + 1, 1, H(k + 1)), P(k, 1, H(k)), T(0.04, { id })); m.tri(P(k, 1, H(k)), P(k + 1, 1, H(k + 1)), [x, y + h * 0.7, z], T(0.16, { id: top })); } }
// ── камень и глина ── кольцо сгорело — колпак на очаге, в копоти; от дома — пеньки столбов
export function buildHearth(m, g0, o = {}) {
  const G = turned(g0), F = bedOf(G); m.push().rotY(CURFEW.TURN); bed(m, G, F, !!o.hot);
  if (o.hot) { putLid(m, G, F, true, true); m.pop(); }
  m.pop(); return m;
}
// после огня живое ведёт flow: часы — из stop (час мира), даль — из own (main.js живому сгоревшего места своих часов не даёт)
let clock = 0, far = 1e9, dusk = 1, hb = null; export const ashTick = p => { clock = p * 43200; dusk = p < 0.42 ? 0 : p < 0.55 ? (p - 0.42) / 0.13 : p < 0.92 ? 1 : (1 - p) / 0.08; };
export function flowAsh(m, g0) {
  const G = turned(g0), F = bedOf(G), br = breathAt(clock, 0), s = clock / 60 - HOT.t, hush = s < 0 || s > 17 ? 1 : s < 3 ? mix(1, 0.08, smooth(s / 0.6)) : mix(0.08, 1, smooth((s - 3) / 14)), k = hush * (far < 90 ? 0.6 + 0.55 * br : 0.62 + 0.3 * br); m.push().rotY(CURFEW.TURN);
  if (burnNow() - (hb ??= burnAt(...CURFEW.AT)) > 88) for (const z of FRAMES) for (const s of [-1, 1]) stub(m, G, s * CURFEW.W, z, 1.2 + 3.4 * roll(s * 3, z));                 // столбы догорели — торчат пеньки
  covered(m, G, F, k, clock, dusk); m.push().move(0, F + KERB.TOP, 0).rotY(0.42); cuts(m, 0.2 + 0.75 * k, FIRE); m.pop(); if (far < 700) smoke(m, 0, F + KERB.TOP + 9, 0, 74, 0.24, clock, 0.2, 0.25); m.pop();
}
const paceOf = d => { far = d; return d < 260 ? 0 : d < 700 ? 4 : d < 1500 ? 16 : 90; };

const at2 = (x, z, r) => { const [X, Z] = out(x, z); return [+X.toFixed(1), +Z.toFixed(1), r]; }, { W: HW, BACK: HB, DOOR: HD } = CURFEW;
const line = (A, B, r) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.ceil(L / (r * 1.5))); return Array.from({ length: n + 1 }, (_, k) => at2(mix(A[0], B[0], k / n), mix(A[1], B[1], k / n), r)); };
const WALLS = [...line([-HW, HB], [HW, HB], 4.4), ...line([HW, HB + 5], [HW, HD], 4.4), ...line([-HW, HB + 5], [-HW, HD], 4.4), ...line([-HW + 4, HD], [-12.5, HD], 4), ...line([12.5, HD], [HW - 4, HD], 4)];
export const HEARTH_FEET = [[0, 0, 22], at2(LEAN.x, LEAN.z + 1, LEAN.r)];
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_curfew', CURFEW.AT, {}, buildHouse, 1, [0, 0], WALLS, [-60, 60, -52, 52], { view: [150, 8], clears: [[60, 86, -42, -16], [-62, -44, -90, -72]] }],
  ['path_curfew_hearth', CURFEW.AT, { stone: true, of: 'path_curfew' }, buildHearth, 1, [0, 0], HEARTH_FEET, null, { live: liveHearth, lives: [], own: paceOf, flow: flowAsh, feetOn: i => i === 0 || !S.shut,
    lamps: [{ x: 0, y: 16, z: 0, r: 150, k: 1, breath: 0.12, flicker: 0.14, ph: 0, dot: false, at: () => (S.shut ? { x: 0, y: 3, z: 0, k: 0.13 * S.glow } : { x: 0, y: 17, z: 0, k: 1 }), stop: (p, hot) => { if (hot) { ashTick(p); S.shut = true; } return p; } }] }],
  ['path_curfew_lid', CURFEW.AT, { stone: true, of: 'path_curfew' }, m => m, 1, [0, 0], [], null, { live: liveLid, lives: [], own: d => (d < 700 ? 6 : 40) }],
  ['path_curfew_bell', CURFEW.COTE, { of: 'path_curfew' }, buildCote, 1, [0, 0], [at2(-COTE.W, 0, 3.6), at2(COTE.W, 0, 3.6), at2(0, 0, 5)], [-16, 16, -16, 16], { live: liveBell, lives: [] }],
  ['path_curfew_bell_foot', CURFEW.COTE, { stone: true, of: 'path_curfew' }, buildCoteStone, 1, [0, 0], [at2(-COTE.W, 0, 4.6), at2(COTE.W, 0, 4.6)], null, { flow: flowBell, own: d => { farB = d; return coteBurnt() > 90 ? 1e9 : d < 500 ? 0 : 8; } }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
