// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ · Война с эму (юг 7). Замысел и источники — weave/ROADS_2026-12-29.md; общее для всех — roadkit.js; птицы — road_s7_bird.js (форма), road_s7_flock.js (нрав)
//   Западная Австралия, ноябрь — декабрь 1932: три солдата, два «Льюиса», десять тысяч патронов против двадцати тысяч птиц. Один пулемёт поставили на грузовик: птиц он не догнал, а трясло так,
//   что стрелок не выстрелил ни разу. Поэтому гильз под грузовиком нет — они лежат дорожкой там, где стреляли с земли. Птицы остались.
//   Поперёк дороги — забор от кроликов. Проезд в нём есть, ворота настежь, а рядом — пролом: его сделал сам грузовик, гоняясь за птицей (по пересказам газет, так и было: снесли метров десять).
//   Теперь птицы ходят проломом, а в тени забора, по сю сторону, сидит кролик. На стволе — шляпа с пером: перья эму шли на шляпы лёгкой конницы. Больше о погибших птицах не сказано ничего.
// Начало — у пролома, на черте забора; +x — восток, +z — юг (к краю). Дорога идёт с севера на юг через проезд, x ≈ −52.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { hit, sound, roll, cl, mix } from './roadkit.js';
import { track, ruts, drift } from './road_s_track.js';
import { drawBird, drawHare } from './road_s7_bird.js';
import { flockNew, flockStep, HERD, isNight } from './road_s7_flock.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 };
export const WAR = { X: 12584, Y: 20690, BAY: 53, POST: 18.5, W: -454, E: 501, CAR: [42, -40, 1.01], KEY: 'ardet3d_emu' };

// ── забор ── столбы через 3,7 м; проволока в пяти рядах, сетка в землю. Дальше от дороги — только столбы и проволока
const WIRES = [1.6, 7.2, 13, 14.7, 16.4];
const posts = () => { const L = []; for (let x = 24; x <= WAR.E; x += WAR.BAY) L.push(x); for (let x = -75; x >= WAR.W; x -= WAR.BAY) L.push(x); L.push(-29); return L.sort((a, b) => a - b); };
const post = (m, x, y, z, h, i, lean = [0, 0], big = 1) => { m.push().move(x, y, z).rotX(lean[0]).rotZ(lean[1]); const r = 1.05 * big, id = m.id(); m.tube([[0, -3, 0], [(roll(i, 1) - 0.5) * 0.7, h * 0.5, (roll(i, 2) - 0.5) * 0.5], [0, h, 0]], u => r * (1.15 - 0.2 * u), 6, { ...T(0.2 + roll(i, 3) * 0.12, { id }), cap: true, hatch: 'along' }); m.pop(); };
const rib = (m, a, b, w, o) => { const v = Math.abs(b[1] - a[1]) > Math.hypot(b[0] - a[0], b[2] - a[2]); m.quad(...(v ? [[a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]]] : [[a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]], [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]]]), o); };
export function buildFence(m, g, o = {}) {
  if (o.hot) lying = []; const P = posts(), wire = T(0.6, { id: 247 }), net = T(0.5, { id: 246 });
  P.forEach((x, i) => { const far = Math.abs(x) > 260, lean = x === 24 ? [0.16, -0.2] : [(roll(i, 5) - 0.5) * 0.1, (roll(i, 6) - 0.5) * 0.1]; post(m, x, g(x, 0), 0, WAR.POST - (roll(i, 7) * 1.6), i, lean, x === -29 || x === -75 ? 1.5 : 1); if (far) return; });
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (a === -75 || a === -29) continue; const n = Math.abs(a) > 230 ? 2 : 4, near = a >= 24 && a < 130 || a < -75 && a > -185;
    for (const h of WIRES) { let q = [a, g(a, 0) + h, -1.1]; for (let k = 1; k <= n; k++) { const u = k / n, x = mix(a, b, u), p = [x, mix(g(a, 0), g(b, 0), u) + h - Math.sin(Math.PI * u) * (0.5 + roll(i, h) * 0.9) + (h < 3 ? g(x, 0) - mix(g(a, 0), g(b, 0), u) : 0), -1.1]; rib(m, q, p, h > 14 ? 0.13 : 0.1, wire); q = p; if (h === 14.7 && near) for (let j = 0; j < 3; j++) { const bx = x - j * (b - a) / n / 3, by = p[1]; m.tri([bx - 0.5, by - 0.45, -1.1], [bx + 0.1, by, -1.1], [bx + 0.5, by + 0.5, -1.1], wire); } } }
    if (near) mesh(m, g, a, b, -1.15, net, (x, y) => (a === 24 ? x < 27 + (13 - y) * 0.5 + 2 * Math.sin(y * 1.3) : false)); }
  // пролом: пень столба, сам столб в песке, концы проволоки завиты, сетка легла на землю
  { const x = -3, y = g(x, 0); m.push().move(x, y, 0).rotX(-0.2); m.tube([[0, -2, 0], [0.1, 2.6, 0]], 1.1, 6, { ...T(0.26), id: m.id() }); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; m.tri([Math.cos(a) * 1.1, 2.4, Math.sin(a) * 1.1], [Math.cos(a + 1.3) * 1.1, 2.4, Math.sin(a + 1.3) * 1.1], [Math.cos(a + 0.6) * 0.7, 3.6 + roll(k, 8) * 1.8, Math.sin(a + 0.6) * 0.7], T(0.8, { id: m.id() })); } m.pop(); }
  { const A = [-1, -9], B = [-15, -21]; m.tube([A, B].map(([x, z], i) => [x, g(x, z) + 0.7 + i * 0.4, z]), 1, 6, { ...T(0.24), id: m.id(), cap: true, hatch: 'along' }); }
  for (const [x, s] of [[-29, 1], [24, -1]]) for (const [k, h] of WIRES.entries()) { const y = g(x, 0) + h * (x === 24 ? 0.94 : 1), L = 5 + roll(k, x) * 7, dz = (roll(k, x + 2) - 0.7) * 5, pts = [[x, y, -1.1]]; for (let j = 1; j <= 5; j++) { const u = j / 5, px = x + s * L * u, pz = -1.1 + dz * u * u; pts.push([px, Math.max(g(px, pz) + 0.3, y - h * 1.05 * u * u), pz]); } const [ex, ey, ez] = pts[5], c = 0.8 + roll(k, x + 3) * 0.8; for (let j = 1; j <= 5; j++) { const a = j / 5 * 4.4; pts.push([ex + s * Math.sin(a) * c, ey + (1 - Math.cos(a)) * c, ez + a * 0.25]); } m.tube(pts, 0.12, 3, T(0.6, { id: 247 })); }   // провисла до песка и на конце свилась
  drag(m, g);
  // ворота настежь: створка откинута к забору по ту сторону
  { const x = -75, gy = g(x, 0), D = p => [x - 2 - p[0] * 0.97, gy + 1.4 + p[1] + p[0] * -0.02, 3 + p[0] * 0.2], L = 38, bar = (a, b, w) => { const A = D(a), B = D(b); m.push(); m.tube([A, B], w, 4, { ...T(0.32), id: m.id(), cap: true }); m.pop(); }; for (const h of [0, 5, 10, 14]) bar([0, h], [L, h], 0.5); for (const p of [0, L]) bar([p, -0.6], [p, 14.8], 0.75); bar([0, 0], [L, 14], 0.45); }
  hat(m, g);
  return m;
}
// сетка: ячея крупнее настоящей — чтобы в печати была сеткой, а не рябью. cut(x, y) — где вырвано
function mesh(m, g, a, b, z, o, cut) {
  const H = 13, st = 3.3, ga = x => g(x, 0) - 0.5, seg = (x0, y0, x1, y1) => { if (cut((x0 + x1) / 2, (y0 + y1) / 2)) return; rib(m, [x0, ga(x0) + y0, z], [x1, ga(x1) + y1, z], 0.075, o); };
  for (const s of [1, -1]) for (let k = -Math.ceil(H / st); k < (b - a) / st; k++) { let x = a + k * st, ends = []; for (let j = 0; j < 2; j++) { const y0 = j * H / 2, y1 = (j + 1) * H / 2, X0 = s > 0 ? x + y0 : x + H - y0, X1 = s > 0 ? x + y1 : x + H - y1; if (Math.min(X0, X1) < a || Math.max(X0, X1) > b) continue; ends.push([X0, y0, X1, y1]); } ends.forEach(q => { const A = ga(q[0]) + q[1], B = ga(q[2]) + q[3]; if (cut((q[0] + q[2]) / 2, (q[1] + q[3]) / 2)) return; const w = 0.09; m.quad([q[0] - w, A, z], [q[0] + w, A, z], [q[2] + w, B, z], [q[2] - w, B, z], o); }); }
}
// сорванная сетка тянется за грузовиком по песку
function drag(m, g) { const o = T(0.42, { id: 245 }), A = [22, -2], B = [34, -15], P = (u, v) => { const x = mix(A[0], B[0], u) + Math.sin(u * 5) * 2 + (v - 0.5) * 9 * (1 - 0.4 * u), z = mix(A[1], B[1], u) + (v - 0.5) * 3; return [x, g(x, z) + 0.35 + 0.8 * Math.abs(Math.sin(u * 9 + v * 4)), z]; }; for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) { const p = P(i / 11, j / 4), q = P((i + 1) / 11, (j + 1) / 4), r = P((i + 1) / 11, j / 4), s = P(i / 11, (j + 1) / 4); for (const [a, b] of [[p, q], [r, s]]) m.quad([a[0] - 0.1, a[1], a[2]], [a[0] + 0.1, a[1], a[2] + 0.1], [b[0] + 0.1, b[1], b[2] + 0.1], [b[0] - 0.1, b[1], b[2]], o); } }

// ── грузовик ── открытая полуторка начала тридцатых, без знака на радиаторе; +x — вперёд. Задние колёса ушли в песок
const inCar = (m, g) => { const [x, z, a] = WAR.CAR; return m.move(x, g(x, z) - 0.6, z).rotY(a).rotZ(0.075).rotX(-0.05); };
const carAt = (lx, lz) => { const [x, z, a] = WAR.CAR, c = Math.cos(a), s = Math.sin(a); return [x + c * lx + s * lz, z - s * lx + c * lz]; };
const GUN = { at: [-15, 23.4, 0], yaw: -2.75, pitch: 0.3 };
const inGun = m => m.move(...GUN.at).rotY(GUN.yaw).rotZ(GUN.pitch);
function wheel(m, x, y, z, s) { m.push().move(x, y, z).rotX(Math.PI / 2 * s); const R = 5.7; m.lathe([[R - 1.3, -0.9], [R - 0.2, -1.05], [R, -0.5], [R, 0.5], [R - 0.2, 1.05], [R - 1.3, 0.9]], 16, { ...T(0.08), id: m.id(), smooth: true }); m.lathe([[R - 1.25, 0.5], [2.1, 0.15]], 16, { ...T(0.5), id: m.id(), smooth: true }); m.lathe([[2.1, 0.15], [1.5, 0.9], [0, 1.1]], 8, { ...T(0.62), id: m.id(), smooth: true }); m.poly(m.ring(16, -0.4, R - 1.25).reverse(), T(0.12)); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; m.push().rotY(a).move(3.1, 0.34, 0).poly(m.ring(5, 0, 0.62), { ...NIGHT, id: m.id() }).pop(); } m.pop(); }
export function buildCar(m, g) {
  m.push(); inCar(m, g); const paint = 0.36, B = (x0, y0, z0, x1, y1, z1, t, o = {}) => m.box(x0, y0, z0, x1, y1, z1, T(t, o));
  for (const s of [-1, 1]) { B(-31, 6.2, s * 4.5 - 0.7, 27, 7.8, s * 4.5 + 0.7, 0.14); wheel(m, 19.5, 5.5, s * 9.6, s); wheel(m, -18.5, 4.6, s * 10, s); wheel(m, -18.5, 4.6, s * 7.6, s); }
  m.tube([[19.5, 5.5, -9], [19.5, 5.5, 9]], 0.8, 5, T(0.12)); m.tube([[-18.5, 4.6, -9], [-18.5, 4.6, 9]], 1, 5, T(0.12)); m.lathe([[0, 3], [2.2, 4.6], [0, 6.2]], 6, T(0.12));
  // капот: гранёный, со щелями; радиатор с пробкой
  { const X0 = 7, X1 = 25.4, pr = x => { const k = mix(1, 0.86, (x - X0) / (X1 - X0)); return [[-5.6 * k, 8], [-5.6 * k, 14.4 * mix(1, 0.97, (x - X0) / (X1 - X0))], [-3 * k, 16.8], [3 * k, 16.8], [5.6 * k, 14.4 * mix(1, 0.97, (x - X0) / (X1 - X0))], [5.6 * k, 8]].map(([z, y]) => [x, y, z]); }, a = pr(X0), b = pr(X1); for (let k = 0; k < 5; k++) m.quad(a[k], b[k], b[k + 1], a[k + 1], T(paint + (k === 2 ? 0.12 : 0))); for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const x = 10.4 + k * 1.7, z = s * (5.68 - (x - X0) / 18.4 * 0.78); m.quad([x, 9.6, z], [x + 0.7, 9.6, z], [x + 0.7, 13.2, z], [x, 13.2, z], { ...NIGHT, id: 243 }); } }
  B(25.4, 7, -5.4, 27.4, 17.2, 5.4, 0.62); m.quad([27.46, 8, 4.4], [27.46, 8, -4.4], [27.46, 16, -4.4], [27.46, 16, 4.4], { ...NIGHT, id: 242 }); for (let k = 0; k < 8; k++) { const z = -3.7 + k * 1.06; m.quad([27.52, 8.2, z + 0.16], [27.52, 8.2, z - 0.16], [27.52, 15.8, z - 0.16], [27.52, 15.8, z + 0.16], T(0.5, { id: 241 })); } m.lathe([[0.8, 17.2], [0.9, 18], [0.3, 18.8]], 6, T(0.7)); m.p.length;
  B(28.6, 6.4, -9.5, 29.4, 8, 9.5, 0.3); for (const s of [-1, 1]) B(26, 6.6, s * 4 - 0.5, 28.6, 7.6, s * 4 + 0.5, 0.2);
  for (const s of [-1, 1]) { m.push().move(27, 13.4, s * 7.4).rotZ(-Math.PI / 2 + (s > 0 ? -0.32 : 0)).lathe([[0, -2.4], [1.5, -1.5], [2.1, 0], [2.1, 0.5]], 10, { ...T(0.56), id: m.id(), smooth: true }); if (s < 0) m.poly(m.ring(10, 0.52, 1.9), { ...BONE, id: m.id() }); else { m.poly(m.ring(10, 0.2, 1.8), NIGHT); m.poly([[0.2, 0.55, 1.8], [1.7, 0.55, 0.6], [0.8, 0.55, -0.4]], { ...BONE, id: m.id() }); } m.pop(); }   // правая фара разбита
  // крылья одним махом: через колесо на подножку
  for (const s of [-1, 1]) { const L = [[27.2, 6.6], [26.4, 9.6], [23.6, 12], [19.6, 12.7], [15.6, 11.6], [12.4, 8.4], [9.6, 5.4], [6.5, 4.4], [-5, 4.4]], id = m.id(), i2 = m.id(); for (let k = 0; k < L.length - 1; k++) { const [x0, y0] = L[k], [x1, y1] = L[k + 1]; m.quad([x0, y0, s * 6.4], [x0, y0 - 0.2, s * 11.6], [x1, y1 - 0.2, s * 11.6], [x1, y1, s * 6.4], T(paint - 0.06, { id })); m.quad([x0, y0 - 0.2, s * 11.6], [x0, y0 - 1.1, s * 11.7], [x1, y1 - 1.1, s * 11.7], [x1, y1 - 0.2, s * 11.6], T(0.2, { id: i2 })); } }
  // кабина открыта: щит, стекло без стекла, низкие борта, скамья, руль
  B(4.6, 8, -8.2, 7, 16.8, 8.2, paint + 0.02); for (const s of [-1, 1]) { B(6, 16.8, s * 7.6 - 0.35, 6.7, 25.4, s * 7.6 + 0.35, 0.5); m.quad([4.6, 8, s * 8.2], [-7, 8, s * 8.2], [-7, 14.6, s * 8.2], [4.6, 12, s * 8.2], T(paint)); } B(6, 24.8, -7.9, 6.7, 25.5, 7.9, 0.5); B(6, 20.6, -7.6, 6.7, 21, 7.6, 0.5); m.poly([[6.35, 21, 7.4], [6.35, 24.8, 7.4], [6.35, 24.8, 1.6], [6.35, 23.1, 2.8], [6.35, 22.6, 5]], { ...BONE, id: m.id() });
  B(-6, 8, -7.8, -0.4, 11.8, 7.8, 0.2); m.push().move(-6.6, 11.6, 0).rotZ(0.16); B(-0.9, 0, -7.8, 0.9, 6.6, 7.8, 0.24); m.pop();
  m.push().move(2.4, 16.4, 3.6).rotZ(0.95); m.lathe([[2.9, -0.2], [3.25, 0], [2.9, 0.2], [2.7, 0]], 14, { ...T(0.12), id: m.id(), smooth: true }); for (let k = 0; k < 2; k++) { m.push().rotY(k * Math.PI / 2 + 0.4); B(-2.8, -0.1, -0.18, 2.8, 0.1, 0.18, 0.4); m.pop(); } m.tube([[0, 0, 0], [0, -5, 0]], 0.35, 4, T(0.2)); m.pop();
  // кузов: настил и решётчатые борта; задний откинут
  B(-32, 8.8, -11.2, -8, 9.9, 11.2, 0.3); for (let k = 0; k < 5; k++) { const x = -31.6 + k * 5.7; for (const s of [-1, 1]) B(x, 8.8, s * 11.5 - 0.4, x + 0.9, 17, s * 11.5 + 0.4, 0.22); } for (const s of [-1, 1]) for (const y of [11.2, 13.6, 16]) B(-32, y - 0.75, s * 11 - 0.25, -8, y + 0.75, s * 11 + 0.25, 0.34); for (const y of [11.2, 13.6, 16]) B(-8.5, y - 0.75, -11, -8, y + 0.75, 11, 0.34); m.push().move(-32, 9, 0).rotZ(0.24); for (const y of [2, 4.4, 6.8]) B(-0.4, -y - 0.75, -11, 0, -y + 0.75, 11, 0.34); m.pop();
  B(-29, 9.9, 3, -22.5, 13.4, 9, 0.42); B(-28.4, 13.4, 3.6, -23.1, 13.5, 8.4, 0.16); B(-29, 9.9, -8.6, -23, 12.6, -3.4, 0.36);                                                       // два ящика с патронами: почти полны
  // «Льюис» на треноге: толстый кожух, плоский диск сверху
  for (const [x, z] of [[-19, 5], [-19, -5], [-6.8 - 2, 0]]) m.tube([[x + 0, 9.9, z], [GUN.at[0], GUN.at[1] - 1.2, 0]], 0.42, 5, T(0.16)); m.push(); inGun(m); lewis(m); m.pop(); m.pop();
  // песок намело к колёсам
  for (const [lx, lz, r, h] of [[-20.5, 10, 12, 3.4], [-22, -10, 13, 3.6], [21, 10.5, 10, 2.2]]) drift(m, g, ...carAt(lx, lz), r, r * 0.72, h, WAR.CAR[2] + 0.35);
  tracks(m, g);
  return m;
}
function lewis(m) { const o = T(0.2); m.push().rotZ(-Math.PI / 2); m.lathe([[1.05, 2.4], [1.15, 2.6], [1.15, 12.2], [0.75, 12.6], [0.75, 14]], 9, { ...o, id: m.id(), smooth: true, cap: 'u' }); m.pop(); for (let k = 0; k < 4; k++) m.push().move(4 + k * 2.4, 0, 0).rotZ(-Math.PI / 2).lathe([[1.2, -0.12], [1.2, 0.12]], 9, { ...T(0.5), id: m.id() }).pop();
  m.box(-3.4, -1, -0.8, 2.6, 0.9, 0.8, T(0.26)); m.push().move(0.2, 1.1, 0); m.lathe([[2.5, 0], [2.65, 0.3], [2.5, 1], [1.4, 1.25]], 16, { ...T(0.44), id: m.id(), smooth: true }); m.poly(m.ring(16, 1.25, 1.4), T(0.6)); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; m.quad([Math.cos(a) * 1.5, 1.24, Math.sin(a) * 1.5], [Math.cos(a + 0.08) * 2.4, 1.05, Math.sin(a + 0.08) * 2.4], [Math.cos(a - 0.08) * 2.4, 1.05, Math.sin(a - 0.08) * 2.4], [Math.cos(a - 0.02) * 1.5, 1.24, Math.sin(a - 0.02) * 1.5], { ...NIGHT, id: 240 }); } m.pop();
  m.taper(-9.5, -0.7, -3.4, 0.7, -2.6, -9.5, -0.5, -3.4, 0.6, 0.4, T(0.4)); m.box(-3.1, -3.4, -0.4, -2.1, -1, 0.4, T(0.36)); }
// шляпа лежит на диске, как на полке; одно перо. Сгорит первой
function hat(m, g) { m.push(); inCar(m, g); inGun(m); m.move(0.2, 2.5, 0).rotZ(0.1).rotX(0.12).rotY(0.5); const o = T(0.46), id = m.id(), n = 14, R = (r, y, w = 0) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU, up = w * Math.pow(Math.abs(Math.sin(a)), 3) * (Math.sin(a) > 0 ? 2.2 : 0.35); return [Math.cos(a) * r * 1.1 * (1 - up * 0.12), y + up, Math.sin(a) * r * (1 - up * 0.16)]; }); const rings = [R(5.3, -0.1, 1.3), R(5.2, 0.15, 1.3), R(2.9, 0.25), R(2.75, 2.2), R(2.2, 3.7)]; for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) { const q = (k + 1) % n; m.quad(rings[j][q], rings[j][k], rings[j + 1][k], rings[j + 1][q], { ...o, id: j < 2 ? id : id + 1 }); } m.id(); m.poly([...R(5.3, -0.1, 1.3)], T(0.12, { id: m.id() })); { const T0 = R(2.2, 3.7), i2 = m.id(); for (let k = 0; k < n; k++) m.tri(T0[(k + 1) % n], T0[k], [0, 3, 0], T(0.3, { id: i2 })); }
  m.lathe([[2.98, 0.35], [2.94, 1.15]], n, { ...NIGHT, id: m.id(), smooth: true, sz: 0.92 }); m.leaf([[-0.6, 0.9, 2.9], [-1.8, 3.6, 3.5], [-3.4, 6.2, 3.7], [-5.8, 7.9, 3.4]], u => 0.3 + 0.85 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.03)), [0.3, 0.3, 1], [-1, 0.4, 0], { ...T(0.6), id: m.id(), fine: 3 }); m.pop(); }
// след: через пролом, петлёй — гнались
function tracks(m, g) { const L = [[104, 168], [70, 118], [30, 70], [4, 36], [-4, 8], [6, -8], [31, -23]], P = []; for (let k = 0; k < L.length - 1; k++) for (let i = 0; i < 14; i++) { const u = i / 14, q = [L[Math.max(0, k - 1)], L[k], L[k + 1], L[Math.min(L.length - 1, k + 2)]], c = a => 0.5 * (2 * q[1][a] + (q[2][a] - q[0][a]) * u + (2 * q[0][a] - 5 * q[1][a] + 4 * q[2][a] - q[3][a]) * u * u + (3 * q[1][a] - q[0][a] - 3 * q[2][a] + q[3][a]) * u * u * u); P.push([c(0), c(1)]); }
  const Q = track(P.slice(6, -3), 0.75, 2); ruts(m, g, Q, { off: 8.8, w: 1.1, tone: 0.32, soft: 1.3, thin: k => cl(Math.min(k / 46, (Q.length - k) / 14), 0.1, 1) }); }

// ── гильзы ── дорожкой: лежали на песке у обочины и вели стволом к забору. Проглоченные помнятся
export const SHELLS = Array.from({ length: 64 }, (_, i) => { const u = Math.pow(roll(i, 101), 0.8), n = (roll(i, 102) + roll(i, 103) - 1) * (3.4 + 3 * u); return { x: +(mix(-20, -22, u) + n * 0.95).toFixed(2), z: +(mix(-84, -35, u) + n * 0.4 + (roll(i, 105) - 0.5) * 3).toFixed(2), a: roll(i, 104) * TAU, on: true }; });
let ate = null; const load = () => { if (ate) return; ate = []; try { const v = JSON.parse(localStorage.getItem(WAR.KEY) || '[]'); if (Array.isArray(v)) ate = v.filter(i => Number.isInteger(i) && SHELLS[i]).slice(-40); } catch (e) { /* не помнится */ } SHELLS.forEach((s, i) => { s.on = !ate.includes(i); }); };
const eaten = i => { load(); if (!ate.includes(i)) ate.push(i); if (ate.length > 40) SHELLS[ate.shift()].on = true; try { localStorage.setItem(WAR.KEY, JSON.stringify(ate)); } catch (e) { /* не помнится */ } };
export const emuForget = () => { ate = null; };
// огневая: три мешка с песком, на верхнем — жёлоб от ствола
export function buildShells(m, g) { load(); for (const [x, z, y, a, i] of [[-20.5, -31, 0, 0.5, 0], [-17.2, -28.4, 0, 0.72, 1], [-18.9, -29.8, 1.7, 0.6, 2]]) { m.push().move(x, g(x, z) + 0.75 + y, z).rotY(-a - 0.2).rotZ((roll(i, 91) - 0.5) * 0.12); const id = m.id(); m.sweep([[-2.7, 0, 0], [-2.2, 0, 0], [-0.8, -0.05, 0], [0.2, i === 2 ? -0.3 : 0, 0], [1.2, -0.05, 0], [2.3, 0, 0], [2.6, 0.05, 0], [3.2, 0.25, 0]], (u, q, j) => [[0.5, 1.15, 1.45, 1.5, 1.45, 0.9, 0.3, 0.6][j], [0.4, 0.8, 0.95, i === 2 ? 0.62 : 0.95, 0.95, 0.65, 0.28, 0.4][j]], 8, { ...T(0.5, { id }), front: [0, 1, 0], cap: 'ab' }); m.pop(); } return m; }
export function liveShells(m, tk, E, g) { load(); for (const s of SHELLS) { if (!s.on) continue; const c = Math.cos(s.a) * 0.5, q = Math.sin(s.a) * 0.5, y = g(s.x, s.z) + 0.32; m.tube([[s.x - c, y, s.z - q], [s.x + c, y + 0.08, s.z + q]], 0.2, 3, { ...BONE, id: 244, cap: true }); } }

// ── живое ──
let lying = []; export const bedOn = i => !!lying[i];
export function liveEmu(m, tk, E, g, mem) {
  const t = tk / 60; let F = mem.F; if (!F) { F = mem.F = flockNew(E.phase ?? 0.3); mem.t = t - 0.017; }
  const d = Math.hypot(E.x - 30, E.z), P = { x: E.x, z: E.z, y: E.y, v: E.vel || 0, stood: E.still || 0, phase: E.phase ?? 0.3, quiet: !!E.paper, shells: SHELLS, wind: E.wind || 0 }; let dt = t - mem.t; mem.t = t; if (!(dt > 0)) dt = 0; if (dt > 1.5) dt = 1.5;
  if (d < 1500) for (let n = Math.max(1, Math.ceil(dt / 0.034)), k = 0; k < n && dt > 0; k++) { flockStep(F, dt / n, P); for (const e of F.events) { if (e.k === 'take') { eaten(SHELLS.findIndex(s => s.x === e.x && s.z === e.z)); hit(E, 'cup', e.x, e.z, { lv: 0.05, rate: 1.25, R: 120 }); } else if (e.k === 'gulp') sound(E, 'emu-gulp', [0.3, b => b.hit(1, [[170, 1, 0.03], [310, 0.5, 0.02]], 9).drops(0.3, 2, 240, 420, 0.08, 0.05)], e.x, e.z, { lv: 0.045, R: 90 }); } }
  lying = F.birds.map(b => b.lie > 0.5);
  if (dt > 0) for (const b of F.birds) { if (b.peck > 0.98 && !b.pk) { b.pk = true; if (Math.hypot(E.x - b.x, E.z - b.z) < 110 && roll(tk, b.i) < 0.5) sound(E, 'emu-peck', [0.1, q => q.hit(0.6, [[190, 1, 0.012], [520, 0.4, 0.006]], 3).grit(0.6, 8, 900, 3200, 0.5, 0.04)], b.hx, b.hz, { lv: 0.028, R: 120, rate: 0.85 + roll(tk, 3) * 0.4 }); } else if (b.peck < 0.5) b.pk = false; }
  // самка гудит: воздушный мешок на шее, низко, как в пустую бочку. Редко, по два-три раза
  mem.boom = (mem.boom ?? 14) - dt; if (mem.boom <= 0) { const b = F.birds[2]; mem.left = mem.left > 0 ? mem.left - 1 : 2; mem.boom = mem.left ? 0.95 : 38 + 40 * roll(tk, 9); if (d < 420) sound(E, 'emu-boom', [0.7, q => q.hit(1, [[74, 1, 0.13], [111, 0.5, 0.09], [149, 0.2, 0.05]], 22)], b.x, b.z, { lv: 0.06, R: 460 }); }
  const R = F.birds.map(b => Math.hypot(E.x - b.x, E.z - b.z)), four = [...R].sort((a, b) => a - b)[3];
  for (const b of F.birds) { const r = R[b.i], far = r > 210 || r > four, gy = g(b.x, b.z); b.hy = gy + b.hh; const low = g(b.hx, b.hz); if (b.lie < 0.02) b.hy = Math.max(b.hy + (low - gy) * cl((20 - b.hh) / 14), low + (1.2 + 2.1 * cl(-b.nod / 1.25)) * b.s); drawBird(m, b, g, far, tk); }
  if (Math.hypot(E.x - F.hare.x, E.z - F.hare.z) < 420) drawHare(m, F.hare, g, tk);
}

// упоры забора: полосами между столбами; проезд и пролом свободны
const FENCE_FEET = [[24, WAR.E, -2.4, 2.4], [WAR.W, -73, -2.4, 2.4], [-29, 0, 2.6]], BED_FEET = HERD.map(h => [h.bed[0], h.bed[1], 8.5]);
const CAR_FEET = [-24, -11, 2, 15, 22].map((x, i) => [...carAt(x, 0).map(v => +v.toFixed(1)), i === 4 ? 10.5 : 12]);
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_emu', [WAR.X, WAR.Y], {}, buildFence, 1, [0, 0], [...FENCE_FEET, ...BED_FEET], [-70, 150, -70, 110], { live: liveEmu, lives: [], own: d => (d < 420 ? 0 : d < 900 ? 3 : d < 1600 ? 20 : 200), view: [150, 2], feetOn: i => i < FENCE_FEET.length || bedOn(i - FENCE_FEET.length) }],
  ['path_emu_car', [WAR.X, WAR.Y], { stone: true, of: 'path_emu' }, buildCar, 1, [0, 0], CAR_FEET, [-70, 150, -70, 110], {}],
  ['path_emu_brass', [WAR.X, WAR.Y], { stone: true, of: 'path_emu' }, buildShells, 1, [0, 0], [], null, { live: liveShells, own: d => (d < 200 ? 6 : d < 600 ? 60 : 400) }],
];
// что вещь помнит о страннике в его браузере (ключи localStorage); ?burn=new забывает
export const KEYS = [WAR.KEY];
