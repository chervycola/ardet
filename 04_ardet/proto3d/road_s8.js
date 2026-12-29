// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Единственное дерево (юг 8). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js
//   Дерево Тенере: одна акация на сотни километров Сахары, её ставили на карты. В 1973-м в неё въехал грузовик (водитель, по рассказам, был пьян). Остаток увезли в музей в Ниамее,
//   а на месте стоит дерево из труб. Позже на ветви вешали колпаки от колёс, чтобы шофёрам блестело ночью.
//   С дороги это живая акация: крона зонтом, слоями. Колея идёт по дороге, дорога поворачивает — колея нет. Вблизи ствол сварен из труб, а листва — то, что остаётся от грузовиков:
//   колпаки, ободки и осколки фар, прутья. На стволе вмятина на высоте бампера. Мир этого не поясняет: шутит пустота, место есть с любой стороны.
//   Ночью луна отражается в каждом колпаке там, где ей положено: идёшь — огоньки переходят с листа на лист.
// Начало — у ствола; +x — восток, +z — юг. Колея приходит с северо-запада.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { hit, sound, roll, cl, mix } from './roadkit.js';
import { track, ruts } from './road_s_track.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, GLINT = { tone: 1, code: C.BONE, emis: 0 };
export const TREE = { X: 12970, Y: 21670, TOP: 78 };
// колея: по самой дороге, её серединой (точки road:south в мире), и там, где дорога сворачивает к югу, — дальше прямо: дерево стоит ровно на её продолжении
const ROAD = [[12698.6, 21286.7], [12706.2, 21296], [12714.3, 21304.9], [12722.8, 21313.4], [12731.5, 21321.6], [12740.2, 21329.9], [12748.9, 21338.2], [12757.3, 21346.7], [12765.5, 21355.5], [12773.1, 21364.8], [12780, 21374.6], [12786.1, 21384.9], [12791.4, 21395.7], [12796.1, 21406.7], [12800.6, 21417.9], [12805.4, 21428.9], [12810.8, 21439.6], [12816.8, 21449.9], [12823.6, 21459.9], [12830.7, 21469.5], [12838.2, 21478.9], [12845.7, 21488.2], [12853.1, 21497.7], [12860, 21507.5]].map(([x, y]) => [x - TREE.X, y - TREE.Y]);
export const OFF = ROAD[ROAD.length - 1], IN = [-OFF[0] / Math.hypot(...OFF), -OFF[1] / Math.hypot(...OFF)], WAY = track([...ROAD, [-IN[0] * 17, -IN[1] * 17]]);     // кончается там, где встали передние колёса. IN — куда ехал грузовик: по нему стоят и вмятина, и проём в бочках, и битое стекло
const turned = (x, z, a = Math.atan2(-IN[0], -IN[1]) + 2.4245) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];                // место, снятое при прежнем въезде (−139°), — к нынешнему
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };

// ── крона ── подушки зонта: где, насколько высоко, какого размаха; ветвь — от какого сука
const PADS = [[-2, 74, 1.3, 19, 0], [17, 72, -11.7, 17, 1], [-19, 71, -13.0, 17, 0], [6, 71, 22.1, 17, 1], [-17, 69.5, 19.5, 16, 0], [36, 66, 3.9, 17, 1], [-38, 65, -2.6, 17, 0], [25, 65, 35.1, 15, 1], [-9, 64.5, 45.5, 15, 0], [-29, 63, 37.7, 14, 0], [10, 65, -40.3, 16, 1], [33, 63.5, -33.8, 14, 1], [-20, 64, -40.3, 15, 0], [52, 61, 18.2, 11, 1], [-54, 60, 14.3, 11, 0], [-45, 61.5, -31.2, 11, 0]];
const LIMB = [[-13, 45, 3], [11, 42, -3]], FORK = [-1.2, 21, 0.4];
// колпаки: место, ось, размах — одни и те же для формы и для луны в них
const CAPS = PADS.flatMap(([x, y, z, R], p) => Array.from({ length: Math.round(R * 0.44) }, (_, k) => {
  const a = k * 2.399 + p * 1.7, r = R * Math.sqrt((k + 0.6) / (R * 0.44)) * 0.94, u = r / R, side = roll(k, p + 40) < 0.4, out = Math.atan2(x, z), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, lean = side ? 0.75 + roll(k, p + 9) * 0.6 : (roll(k, p + 5) - 0.3) * 0.5, dir = side ? Math.atan2(px, pz) + (roll(k, p + 3) - 0.5) * 1.6 : a;
  return { x: px, y: y + 2.2 - 3.4 * u * u + (roll(k, p + 7) - 0.5) * 1.6 - (side ? 1.2 : 0), z: pz, n: unit([Math.sin(dir) * Math.sin(lean), Math.cos(lean), Math.cos(dir) * Math.sin(lean)]), r: 2.1 + roll(k, p + 11) * 1.9, kind: Math.floor(roll(k, p + 13) * 3), out }; }));
// висят на проволоке под кромкой и ходят на ветру
const HUNG = [[30, 57, 42], [-36, 55, 43], [58, 52, 17], [-60, 51, 10], [-24, 55, -50], [16, 55, -52], [43, 54, -38], [-10, 55, 56], [-52, 53, -32]];

// колпак: пологая чашка; ось — y
function cap(m, r, kind, o) {
  const n = 8, a = o.id ?? m.id(), h = r * 0.26; m.lathe([[r, 0], [r * 0.45, h]], n, { ...o, id: a, smooth: true });
  m.poly(m.ring(6, h, r * 0.47, r * 0.47), kind === 1 ? { ...NIGHT, id: a } : { ...o, id: kind === 2 ? m.id() : a });
}
const toAxis = (m, n) => m.rotY(Math.atan2(n[0], n[2])).rotX(Math.acos(cl(n[1], -1, 1)));
// труба с муфтами: колена сварены под углом, не гнуты
function pipe(m, pts, r0, r1, o, n = 7) { for (let k = 0; k < pts.length - 1; k++) { const u = k / (pts.length - 1), v = (k + 1) / (pts.length - 1); m.tube([pts[k], pts[k + 1]], q => mix(r0, r1, mix(u, v, q)), n, { ...o, id: m.id() }); } }
function flange(m, p, q, r, o) { const d = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]); m.push().move(...p); toAxis(m, d).lathe([[r * 1.7, -0.45], [r * 1.7, 0.45]], 6, { ...o, id: m.id(), cap: 'ud' }).pop(); }

const hung = (m, [x, y, z], i, a, tw, o) => { const len = 5 + roll(i, 71) * 4, top = y + 8, px = x + Math.sin(a) * len, py = top - Math.cos(a) * len - 1, n = unit([Math.sin(tw), 0.12, Math.cos(tw)]), r = 2.4 + roll(i, 72); m.tube([[x, top, z], [px, py + 2, z]], 0.12, 3, T(0.3)); m.push().move(px, py, z); toAxis(m, n); cap(m, r, i % 3, { ...o, id: capId(150 + i) }); m.pop(); return [[px, py, z], n, r, capId(150 + i)]; };
const capId = i => 60 + (i * 7) % 180;                                                                     // номер колпака: у отражения тот же — иначе контур съедает его целиком
export function buildTree(m, g, o = {}) {
  if (o.hot) HUNG.forEach((q, i) => hung(m, q, i, 0, i * 2.3, T(0.6)));                                    // огонь прошёл: висят неподвижно
  const steel = T(0.34), dark = T(0.16);
  // ствол: обсадная труба, у бампера вмята; чуть отклонилась от удара
  { const n = 10, id = m.id(), ys = [-2, 3, 6.5, 8.5, 10.5, 12.5, 15, 21], rings = ys.map(y => { const u = Math.max(0, y) / 21, dent = Math.exp(-(((y - 10) / 2.6) ** 2)); return Array.from({ length: n }, (_, k) => { const a = k / n * TAU, sx = Math.sin(a), sz = Math.cos(a), f = Math.max(0, -sx * IN[0] - sz * IN[1]), r = 2.75 * (1 - 0.62 * dent * f * f + 0.1 * dent * (1 - f)); return [FORK[0] * u + sx * r + dent * 0.7 * IN[0], y, FORK[2] * u + sz * r + dent * 0.7 * IN[1]]; }); }); m.loft(rings, { ...steel, id, hatch: 'along' }); }
  flange(m, [-0.3, 3, 0.1], FORK, 2.6, dark); flange(m, FORK, LIMB[0], 2.5, dark);
  const mids = [[-8, 31, 3], [6, 30, -3]]; LIMB.forEach((q, i) => { pipe(m, [FORK, mids[i], q], 2.3, 1.7, steel, 8); flange(m, mids[i], q, 1.9, dark); });
  PADS.forEach(([x, y, z, R, l], p) => { const q = LIMB[l], k = 0.52 + roll(p, 2) * 0.12, bend = [mix(q[0], x, k), mix(q[1], y - 4, k * 0.66), mix(q[2], z, k)], hub = [x, y - 3.6, z]; pipe(m, [q, bend, hub], 1.35, 0.7, T(0.3), 5); flange(m, bend, hub, 0.95, dark);
    // прутья веером: растут от конца трубы вверх и в стороны, к краю ложатся
    const id = m.id(), N = Math.round(R * 0.48); for (let j = 0; j < N; j++) { const a = j / N * TAU + roll(j, p) * 0.3, r = R * (0.72 + roll(j, p + 1) * 0.36), s = Math.sin(a), c = Math.cos(a), y1 = 2.6 + roll(j, p + 2) * 1.6, e = [x + s * r, y - 2.2 + roll(j, p + 3) * 2.4, z + c * r], w = [x + s * r * 0.5, y - 3.6 + y1, z + c * r * 0.5];
      m.tube([hub, w, e], u => 0.42 - 0.2 * u, 3, T(0.24, { id })); const t = roll(j, p + 4) - 0.5, b = a + t * 1.4, L = R * 0.3; m.tube([w, [w[0] + Math.sin(b) * L, w[1] + 1.4, w[2] + Math.cos(b) * L]], 0.24, 3, T(0.24, { id }));
      if (j % 2 === 0) { const q2 = 0.9 + roll(j, p + 6) * 0.9, i2 = m.id(); m.poly([[e[0] - q2, e[1], e[2]], [e[0], e[1] - 0.4, e[2] + q2 * 0.8], [e[0] + q2 * 0.9, e[1] + 0.5, e[2]], [e[0] - 0.2, e[1] + 0.7, e[2] - q2 * 0.7]], T(0.9, { id: i2 })); } }   // осколок фары на конце
    // расплющенные бока бочек внутри подушки: от них крона густая
    for (let j = 0; j < 4; j++) { const a = j * 1.7 + p, r = R * 0.42, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r, q2 = R * (0.26 + roll(j, p + 8) * 0.12), yy = y - 0.6 + roll(j, p + 21) * 1.4; m.poly(Array.from({ length: 6 }, (_, i) => { const b = i / 6 * TAU, rr = q2 * (0.75 + roll(i, j + p) * 0.5); return [cx + Math.sin(b) * rr, yy + (roll(i, j + 3) - 0.5) * 0.9, cz + Math.cos(b) * rr]; }), T(0.46)); } });
  CAPS.forEach((c, i) => { m.push().move(c.x, c.y, c.z); toAxis(m, c.n); cap(m, c.r, c.kind, T(0.62 + roll(i, 4) * 0.3, { id: capId(i) })); m.pop(); });
  // бочки кругом; там, откуда пришла колея, круг открыт
  for (const [x, z, r, i] of DRUMS) { m.push().move(x, g(x, z) - 0.6 - roll(i, 3) * 3.4, z).rotX((roll(i, 5) - 0.5) * 0.22).rotZ((roll(i, 6) - 0.5) * 0.22); drum(m, i); m.pop(); }
  { const [x, z] = LAID; m.push().move(x, g(x, z) + 2.6, z).rotY(0.55).rotZ(Math.PI / 2).move(0, -6.3, 0); drum(m, 90); m.pop(); }
  // битое у ствола: ободок фары и стёкла в песке
  { const [x, z] = [-IN[0] * 8.9 + IN[1] * 1.2, -IN[1] * 8.9 - IN[0] * 1.2]; m.push().move(x, g(x, z) + 0.7, z).rotX(-0.5).rotZ(0.4).lathe([[1.9, 0], [2.1, 0.5], [1.7, 0.9]], 10, T(0.8, { id: m.id(), smooth: true })).pop(); for (let k = 0; k < 9; k++) { const a = roll(k, 61) * TAU, r = 3.5 + roll(k, 62) * 7, px = -IN[0] * 5.7 + Math.cos(a) * r * 0.7, pz = -IN[1] * 5.7 + Math.sin(a) * r * 0.7, s = 0.3 + roll(k, 63) * 0.5, y = g(px, pz) + 0.25; m.tri([px, y, pz + s], [px + s, y + 0.2, pz], [px - s * 0.6, y, pz - s], { ...BONE, id: m.id() }); } }
  ruts(m, g, WAY, { off: 9.4, w: 1.5, tone: 0.06, thin: k => cl(Math.min(k / 60, (WAY.length - k) / 9), 0.1, 1) });
  return m;
}
function drum(m, i) { const id = m.id(), o = T(0.22 + roll(i, 8) * 0.16, { id }); m.lathe([[4.1, 0], [4.1, 12.6]], 9, { ...o, smooth: true }); for (const y of [4.2, 8.6]) m.lathe([[4.3, y - 0.3], [4.3, y + 0.3]], 9, { ...o, id: m.id(), smooth: true }); m.poly(m.ring(9, 12.1, 3.8), T(0.1)); m.lathe([[4.1, 12.6], [3.75, 12.6]], 9, { ...T(0.5), id: m.id() }); }
const DRUMS = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU + 0.12 + (roll(i, 1) - 0.5) * 0.12, r = 27 + (roll(i, 2) - 0.5) * 3; return [...turned(Math.sin(a) * r, Math.cos(a) * r).map(v => +v.toFixed(1)), 4.6, i]; }).filter(([x, z]) => (x * -IN[0] + z * -IN[1]) / 27 < 0.84), LAID = turned(-32, 2).map(v => +v.toFixed(1));
// луна в колпаках ── отражение там, где ему положено (половина угла между глазом и светилом против оси колпака), но разом не больше четырёх: берём колпаки, что стоят к глазу лицом,
// не заслонены и не соседи друг другу. Огонёк — сплошной круг, колпак под ним чёрный. Идёшь — один гаснет, другой разгорается; держится, пока новый не станет заметно лучше.
const MOONS = 4, BARS = [[[0, 0, 0], FORK], ...LIMB.map(q => [FORK, q]), ...PADS.map(([x, y, z, , l], p) => { const q = LIMB[l], k = 0.52 + roll(p, 2) * 0.12; return [[q, [mix(q[0], x, k), mix(q[1], y - 4, k * 0.66), mix(q[2], z, k)]], [[mix(q[0], x, k), mix(q[1], y - 4, k * 0.66), mix(q[2], z, k)], [x, y - 3.6, z]]]; }).flat()]
  .flatMap(([a, b]) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2); return Array.from({ length: n }, (_, i) => [0, 1, 2].map(c => mix(a[c], b[c], (i + 0.5) / n))); });   // трубы точками: за ними огонька не видно
function moons(m, caps, eye, L, d, dt, mem) {
  const G = mem.moon || (mem.moon = new Map()), S = caps.map(([p, n], i) => { const e = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]], v = unit(e), h = unit([v[0] + L[0], v[1] + L[1], v[2] + L[2]]), c = h[0] * n[0] + h[1] * n[1] + h[2] * n[2], a = Math.acos(cl(Math.abs(c))), f = Math.abs(v[0] * n[0] + v[1] * n[1] + v[2] * n[2]); return { i, v, h, c, f, far: Math.hypot(...e), k: a > 1.1 || f < 0.35 ? -1 : 1 - a / 1.1 + 0.45 * f + (G.has(i) && G.get(i).on ? (G.get(i).t < 0.9 ? 0.6 : 0.34) : 0) }; });
  const hid = s => { const [p, , r] = caps[s.i]; return BARS.some(q => { const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], u = x * s.v[0] + y * s.v[1] + z * s.v[2]; return u > 1 && Math.hypot(x - s.v[0] * u, y - s.v[1] * u, z - s.v[2] * u) < 1.7; }) || caps.some(([q, , R], j) => { if (j === s.i) return false; const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], u = e[0] * s.v[0] + e[1] * s.v[1] + e[2] * s.v[2]; return u > 1 && Math.hypot(e[0] - s.v[0] * u, e[1] - s.v[1] * u, e[2] - s.v[2] * u) < R * 0.75 + r * 0.25; }); };
  const on = []; for (const s of S.filter(q => q.k > 0).sort((a, b) => b.k - a.k)) { if (on.length >= MOONS) break; if (on.some(q => Math.acos(cl(q.v[0] * s.v[0] + q.v[1] * s.v[1] + q.v[2] * s.v[2])) * s.far < 15) || hid(s)) continue; on.push(s); }
  for (const g of G.values()) g.on = false; for (const s of on) { if (!G.has(s.i)) G.set(s.i, { k: 0, t: 0 }); const g = G.get(s.i); g.on = true; g.t += dt; }
  for (const [i, g] of G) { g.k = cl(g.k + (g.on ? dt / 0.4 : -dt / 0.3)); if (!g.on && g.k <= 0) { G.delete(i); continue; }
    const s = S[i], [p, n, r, id] = caps[i], u = g.k * g.k * (3 - 2 * g.k), big = 0.55 + 0.0105 * s.far, k = big * u * (0.85 + 0.09 * (r - 2)), R = Math.max(r * 1.03, big * 1.7), sg = s.c > 0 ? 1 : -1, slip = Math.max(0, r - k) * 0.8, up0 = s.v[0] * n[0] + s.v[1] * n[1] + s.v[2] * n[2] > 0 ? 1 : -1, q = [0, 1, 2].map(j => p[j] + n[j] * r * 0.14 + s.v[j] * r * 0.5);
    const rx = unit([s.v[2], 0, -s.v[0]]), up = [s.v[1] * rx[2] - s.v[2] * rx[1], s.v[2] * rx[0] - s.v[0] * rx[2], s.v[0] * rx[1] - s.v[1] * rx[0]], A = unit([n[1] + n[2], n[2] - n[0], -n[0] - n[1]]), B = [n[1] * A[2] - n[2] * A[1], n[2] * A[0] - n[0] * A[2], n[0] * A[1] - n[1] * A[0]];
    const disc = (o, X, Y, rr, N, c) => { const at = m.st8({ ...c, id }), I = Array.from({ length: N }, (_, j) => { const b = j / N * TAU, x = Math.cos(b) * rr, y = Math.sin(b) * rr; return m.vert(m.V(o[0] + X[0] * x + Y[0] * y, o[1] + X[1] * x + Y[1] * y, o[2] + X[2] * x + Y[2] * y), m.D(...s.v), at); }); for (let j = 1; j < N - 1; j++) m.i.push(I[0], I[j], I[j + 1]); };
    disc(q, A, B, R * (0.5 + 0.5 * u), 9, NIGHT); disc([0, 1, 2].map(j => q[j] + (s.h[j] * sg - n[j] * Math.abs(s.c)) * slip * up0 + s.v[j] * (R * 0.5 + 0.3)), rx, up, k, 12, GLINT); }
}
// ── живое ── висячие колпаки качаются, трубы поют, в колпаках ходит луна (днём — солнце)
export function liveTree(m, tk, E, g, mem) {
  const t = tk / 60, w = cl(E.wind || 0), d = Math.hypot(E.x, E.z), eye = [E.x, E.y, E.z], L = E.sky && E.sky.dir, still = E.calm ? 0.4 : 1, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2); mem.t = t;
  if (d > 900) return;
  const steel = T(0.75), caps = CAPS.map((c, i) => [[c.x, c.y, c.z], c.n, c.r, capId(i)]);
  HUNG.forEach((q, i) => { const [x, , z] = q, ph = i * 2.3, a = still * (0.05 + 0.42 * w) * Math.sin(t * (1.5 + 0.13 * i) + ph) * (0.6 + 0.4 * Math.sin(t * 0.37 + ph)); caps.push(hung(m, q, i, a, t * 0.3 * still * Math.sin(ph) + ph + a, steel));
    const sg = Math.sign(a - (mem['a' + i] ?? 0)); if (mem['s' + i] && sg !== mem['s' + i] && Math.abs(a) > 0.12 && roll(Math.floor(t * 3), i) < 0.35) hit(E, 'tin', x, z, { lv: 0.02 + 0.03 * w, rate: 1.35 + roll(i, 73) * 0.8, soft: 1.5, R: 170 }); mem['s' + i] = sg; mem['a' + i] = a; });
  if (L && L[1] > 0.02 && E.sky.sun > 0.1) moons(m, caps, eye, L, d, dt, mem);
  // ветер в трубах: низко, в пустой ствол; громче только на порыве
  mem.sing = (mem.sing ?? 1) - dt; if (mem.sing <= 0) { const f = [98, 131, 147][Math.floor(roll(tk, 1) * 3)]; mem.sing = 3.2 + roll(tk, 2) * 5; if (w > 0.12) sound(E, 'pipe' + f, [3.4, b => b.hiss(1, f * 0.985, f * 1.02, 3.2, 0, 0.45, 1.3, 5).hiss(0.35, f * 2.96, f * 3.06, 2.6, 0.3, 0.5, 1.4, 7).hiss(0.08, 300, 1500, 3, 0, 0.5, 1.2, 9)], 0, 0, { R: 280, lv: 0.02 + 0.05 * w, rate: 0.94 + roll(tk, 3) * 0.1 }); }
}
export const TREE_FEET = [[-0.4, 0, 4.2], ...DRUMS.map(([x, z, r]) => [x, z, r]), [LAID[0], LAID[1], 7]];
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [['path_tenere', [TREE.X, TREE.Y], { stone: true }, buildTree, 1, [0, 0], TREE_FEET, [-150, 150, -170, 90], { live: liveTree, lives: [], view: [170, 2], clears: [[-320, -60, -390, -120], [-140, 220, -330, -165], [60, 240, -170, 120]] }]];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [];
