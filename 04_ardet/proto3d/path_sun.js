// ═══════════════════════════════════════
// СОЛНЦЕ ЗОЛОТОМ ВНУТРЬ — путь «Колесница солнца», станции 1 и 2. Бронзовый конь на колёсах возит диск по кругу; золото — только на правом боку, и правый бок смотрит в
// середину. Снаружи видна чёрная спина: это и есть ночь. Вошёл в круг — там день в любой час. Заката нет: ночью диск идёт по другой стороне.
//   На деле: повозка из Трундхольма, около 1400 до н. э.: шесть колёс, четыре спицы, позолота с одного бока, кружки поясами 1 · 8 · 20 · 25. Днём солнце везут светлым боком,
//   ночью — тёмным: так читают вещь археологи. Что золото справа, потому что смотрело в середину круга, — вывод помощника: археологи читают вещь как путь туда и обратно, а следов круга никто не находил.
//   Днём диск стоит ровно под солнцем неба (то же направление, что у skyLight в main.js), ночью едет дальше: запад — север — восток. На восходе и закате почти стоит.
//   Второе — форма раскопу кургана (st_10): под чертой древней земли отпечаток, нижняя половина колеса. Синташта, около 2000 до н. э.: колёса сгнили, остались следы со спицами.
//   Спицы за обод не выходят и ничего другого из себя не складывают.
// Оси: +x — восток, +z — юг. Повозка собирается ходом к +x: правый бок — +z. 1 см подлинника — 1,2 единицы. Черновик и кадры — помощник 28.12.
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, GOLD = { tone: 0.75, code: C.CANDLE, emis: 2 }, BRONZE = 0.34;
const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

// меры: R — колесо, G — от оси повозки до середины колеса, XF, XM, XB — оси (передние ноги, задние, диск), DR, DY, DT — диск: радиус, высота середины, половина толщины
export const CART = { R: 7, G: 13, XF: 24, XM: 5, XB: -17.5, DR: 15, DY: 21, DT: 1.3 };
// круг: середина в мире, высота площадки, радиус хода, радиус площадки, откос; D — где кончается день (world/sky.js)
export const RING = { X: 12526, Y: 10245, TOP: 43, R: 48, PAD: 69, EDGE: 30, D: 0.42, FAR: 110 };
const E0 = Math.atan2(0.32, 1), LEAD = Math.atan2(-CART.XB, RING.R);      // LEAD — диск едет за серединой повозки: она впереди него на двадцать градусов
export const sunAz = p => { if (p < RING.D) { const u = Math.PI * p / RING.D; return Math.atan2(Math.max(0.32, Math.sin(u) * 0.5), Math.cos(u)); } return Math.PI - E0 + (Math.PI + 2 * E0) * (p - RING.D) / (1 - RING.D); };
// где повозка в час p: середина, поворот, сколько проехала (колёсам)
export function cartAt(p) { const az = sunAz(p) + LEAD, R = RING.R; return { az, x: Math.cos(az) * R, z: Math.sin(az) * R, a: -(az + Math.PI / 2), run: az * R, turn: -az }; }
// точка в осях повозки → в осях круга
const inRing = (s, x, z) => { const c = Math.cos(s.a), q = Math.sin(s.a); return [s.x + c * x + q * z, s.z - q * x + c * z]; };
// площадка — сама земля: ровный круг, откос сходит на рельеф (оборачивает heightAt, как roadbed.js), поэтому ноги идут по ней верно. Только в объёме: карта прежней игры та же
export const ringBed = base => (x, y) => { const dx = x - RING.X, dy = y - RING.Y; if (Math.abs(dx) > RING.PAD + RING.EDGE || Math.abs(dy) > RING.PAD + RING.EDGE) return base(x, y); const d = Math.hypot(dx, dy) - RING.PAD, h = base(x, y); return d > RING.EDGE ? h : h + (RING.TOP - h) * (1 - smooth(Math.max(0, d) / RING.EDGE)); };
// огонь золота: внутри круга, в двадцати шести единицах перед диском; наружу не выходит, днём — ноль
export function goldLight(p) { const [x, z] = inRing(cartAt(p), CART.XB, 26); return { x, y: 12, z, k: 0.9 * (p < 0.42 ? 0 : p < 0.55 ? (p - 0.42) / 0.13 : p < 0.92 ? 1 : (1 - p) / 0.08) }; }
// упор повозки: три круга вдоль неё, едут с ней
export const CART_R = 15.5; export const cartFeet = p => { const s = cartAt(p); return [-18, 2, 20].map(x => inRing(s, x, 0)); };
// сгорело первое кольцо — повозка стоит там, где её застал огонь
const KEY = 'ardet3d_sun'; let stopped = null; export const sunForget = () => { stopped = null; };
export function stopAt(p, hot) { if (!hot) return p; if (stopped !== null) return stopped; try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Number.isFinite(v)) return stopped = v; localStorage.setItem(KEY, JSON.stringify(+p.toFixed(4))); } catch (e) { /* не помнится — встанет, где стояла в этот раз */ } return stopped = +p.toFixed(4); }

// ── колесо ── обод, четыре спицы крестом, ступица
function wheel(m, R) {
  const id = m.id(), n = 20, w = 0.75, t = 1.05, o = T(BRONZE + 0.1, { id }), P = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
  for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU;
    m.quad(P(R, a0, -w), P(R, a1, -w), P(R, a1, w), P(R, a0, w), o); m.quad(P(R - t, a0, w), P(R, a0, w), P(R, a1, w), P(R - t, a1, w), o);
    m.quad(P(R, a0, -w), P(R - t, a0, -w), P(R - t, a1, -w), P(R, a1, -w), o); m.quad(P(R - t, a1, -w), P(R - t, a0, -w), P(R - t, a0, w), P(R - t, a1, w), o); }
  for (let s = 0; s < 2; s++) { m.push().rotZ(s * Math.PI / 2); m.box(-R + t * 0.6, -0.5, -0.45, R - t * 0.6, 0.5, 0.45, T(BRONZE + 0.14)); m.pop(); }
  m.push().rotX(Math.PI / 2).lathe([[1.5, -1.8], [1.7, 0], [1.5, 1.8]], 8, { smooth: true, cap: 'ud', ...T(BRONZE + 0.2) }).pop();
}
// ── бок диска ── sd 1 — золото: четыре пояса кружков, петли третьего пояса (два вперёд, один назад), лучи по краю; sd −1 — почти ночь: 1 + 8 + 20 + 25 кружков костью, лучей
// нет: они есть только у дня. Щёки плоские: выпуклую полдень делит светом пополам. Издали — одни кольца поясов: кружки рябят
function side(m, sd, far) {
  const { DR, DT } = CART, id = m.id(), z = sd * DT * 0.96, base = sd > 0 ? { ...GOLD, id } : T(0.14, { id }), ln = sd > 0 ? { ...NIGHT, id: m.id() } : { ...BONE, id: m.id() }, n = far ? 24 : 36;
  const Q = (q, o) => m.quad(...(sd > 0 ? q : q.reverse()), o), P = (r, a, e = 0) => [Math.cos(a) * r, Math.sin(a) * r, z + e * sd];
  for (let k = 0; k < n; k++) { const t = [[0, 0, z], P(DR - 0.6, k / n * TAU), P(DR - 0.6, (k + 1) / n * TAU)]; m.tri(...(sd > 0 ? t : t.reverse()), base); }
  for (const r of sd > 0 ? [3.1, 6.9, 10.8, 12.6] : [3.1, 6.9, 10.8]) { const w = far ? 0.24 : 0.13; for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU; Q([P(r - w, a0, 0.12), P(r + w, a0, 0.12), P(r + w, a1, 0.12), P(r - w, a1, 0.12)], ln); } }
  if (far) return;
  const dot = (r, a, q) => { const cx = Math.cos(a) * r, cy = Math.sin(a) * r, e = z + 0.14 * sd, S = (rr, b) => [cx + Math.cos(b) * rr, cy + Math.sin(b) * rr, e]; for (let k = 0; k < 6; k++) { const a0 = k / 6 * TAU, a1 = (k + 1) / 6 * TAU; Q([S(q * 0.62, a0), S(q, a0), S(q, a1), S(q * 0.62, a1)], ln); } };
  for (const [r, c, q] of sd > 0 ? [[0, 1, 2.3], [5.0, 8, 1.35], [8.85, 16, 1.4], [11.7, 27, 0.6]] : [[0, 1, 2.3], [5.0, 8, 1.35], [8.85, 20, 1.2], [12.6, 25, 1.25]]) for (let k = 0; k < c; k++) dot(r, (k + 0.5) / c * TAU, q);
  if (sd < 0) return;
  for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * TAU, b = a + (k % 3 === 2 ? -1 : 1) * TAU / 16; Q([P(7.6, a - 0.012, 0.13), P(10.1, b - 0.012, 0.13), P(10.1, b + 0.012, 0.13), P(7.6, a + 0.012, 0.13)], ln); }
  for (let k = 0; k < 60; k++) { const a = k / 60 * TAU, d = 0.014; Q([P(12.9, a - d, 0.14), P(14.2, a - d, 0.14), P(14.2, a + d, 0.14), P(12.9, a + d, 0.14)], ln); }
}
// ── конь ── стоит на стержне, ногами не перебирает: крутятся колёса. Штрих — вдоль тела: поперёк выходит зебра
function horse(m) {
  const { XF, XM } = CART, o = T(BRONZE + 0.06, { id: m.id() });
  m.sweep([[1.5, 24.8, 0], [4, 25.6, 0], [10, 25.2, 0], [17, 25.6, 0], [22, 26.4, 0], [25, 27.6, 0]], u => (u < 0.12 ? 2.2 + u * 22 : 4.7 - 0.7 * Math.sin((u - 0.12) / 0.88 * Math.PI)), 9, { ...o, cap: 'ab', hatch: 'along', fine: 3 });
  m.sweep([[22, 27, 0], [25.6, 31.2, 0], [27, 35.6, 0], [26.6, 39.4, 0], [25.4, 41.2, 0]], u => [2.0 - 0.5 * u, 4.3 - 2.2 * u], 8, { ...o, id: m.id(), cap: 'ab', hatch: 'along', fine: 3, front: [1, 0, 0] });
  m.sweep([[24.6, 40.6, 0], [27.4, 40.2, 0], [30.2, 37.4, 0], [32.2, 34.2, 0]], u => [1.75 - 0.6 * u, 2.4 - 1.1 * u], 8, { ...o, id: m.id(), cap: 'ab', fine: 3 });
  for (const s of [-1, 1]) m.tube([[25, 41.4, s * 0.9], [24.7, 44, s * 1.3]], u => 0.75 - 0.6 * u, 4, { ...o, id: m.id(), cap: true });
  { const mid = m.id(); for (let k = 0; k < 9; k++) { const u = k / 8, x = 21 + 3.6 * Math.sin(u * 1.5) - (u > 0.7 ? (u - 0.7) * 5 : 0), y = 30.6 + u * 11.4; m.box(x - 1.1, y - 0.55, -0.55, x + 0.5, y + 0.55, 0.55, T(BRONZE - 0.1, { id: mid })); } }   // грива щёткой
  for (const [x0, x1, top] of [[XF, 23.4, 25], [XM, 4.6, 24]]) for (const s of [-1, 1]) m.tube([[x1, top, s * 1.9], [x1 + (x1 > 10 ? 0.9 : -0.6), 16.4, s * 1.7], [x0, 7.4, s * 1.4]], u => 1.7 - 0.95 * u, 6, { ...o, id: m.id(), cap: true });
  m.tube([[1.6, 26, 0], [-0.8, 24.2, 0], [-1.2, 20.6, 0]], u => 0.9 - 0.4 * u, 5, { ...o, id: m.id(), cap: true });
}
// кузов и колесо собираются один раз; на ходу повозка из них складывается: шесть колёс, у каждого свой поворот
const stock = new Map(), part = (k, f) => { let q = stock.get(k); if (!q) { q = new Mesh(); f(q); stock.set(k, q); } return q; };
export function buildCart(m, st, far = false) {
  const { R, G, XF, XM, XB } = CART; m.stamp(part(far ? 'издали' : 'вблизи', q => body(q, far)));
  for (const x of [XF, XM, XB]) for (const s of [-1, 1]) m.push().move(x, R, s * G).rotZ(-(st.run + s * G * st.turn) / R).stamp(part('колесо', q => wheel(q, R))).pop();
  return m;
}
function body(m, far) {
  const { R, G, XF, XM, XB, DR, DY, DT } = CART, rod = T(BRONZE + 0.1); m.box(XB - 1, R - 0.7, -0.8, XF + 1, R + 0.7, 0.8, rod);
  for (const x of [XF, XM, XB]) { m.push().move(x, R, 0).rotX(Math.PI / 2).lathe([[0.65, -G - 2.4], [0.65, G + 2.4]], 6, { smooth: true, cap: 'ud', ...rod }).pop(); }
  m.push().move(XB, DY, 0); m.push().rotX(Math.PI / 2).lathe([[DR - 0.7, -DT * 0.95], [DR, -DT * 0.5], [DR, DT * 0.5], [DR - 0.7, DT * 0.95]], 36, { smooth: true, ...T(BRONZE + 0.16) }).pop(); side(m, 1, far); side(m, -1, far); m.pop();
  for (const s of [-1, 1]) m.box(XB - 0.9, R, s * 2.3 - 0.5, XB + 0.9, R + 5.4, s * 2.3 + 0.5, rod);   // вилка держит диск ребром по ходу
  horse(m);
}
// колея: оси глухие, и каждая режет свой круг — внутри три, снаружи три. В середине ничего: колеи и так ведут взгляд туда
function rut(m) {
  const { G, XF, XM, XB } = CART, n = 60, w = 0.95, o = T(0.06, { id: 252 }), P = (r, a, y = 0.45) => [Math.cos(a) * r, y, -Math.sin(a) * r];
  for (const s of [-1, 1]) for (const x of [XF, XM, XB]) { const r = Math.hypot(RING.R + s * G, x); for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU; m.quad(P(r - w, a0), P(r + w, a0), P(r + w, a1), P(r - w, a1), o); } }
}
const stand = (m, p, far) => { const s = cartAt(p); m.push().move(s.x, 0, s.z).rotY(s.a); buildCart(m, s, far); m.pop(); };
// неподвижное — колея; в мире, до которого дошёл огонь, и сама повозка: стоит
export function buildSun(m, g, o = {}) { rut(m); if (o.hot) stand(m, stopAt(o.phase ?? 0.71, true), false); return m; }
export function liveSun(m, tk, E) { const s = cartAt(E.phase); stand(m, E.phase, Math.hypot(E.x - s.x, E.z - s.z) > RING.FAR); }

// ── раскоп ── разрез лицом к идущему из городка: снизу материк, выше насыпь, меж ними чёрная черта — земля, по которой ходили. Под чертой нижняя половина колеса, двенадцать
// спиц; верхней нет. Таблички места не трогает: скифская могила — верхняя, эта под ней старше на тысячу лет
export function buildDig(m, g) {
  const GR = { tone: 0.4, code: C.GROUND, emis: 0, id: 251 }, F = 9, HW = 26, R = 28, H = 11, n = 14, Rw = 7.5, SP = 12, hill = r => F + H * Math.pow(Math.max(0, 1 - (r / R) ** 2), 0.8), P = (a, r) => [Math.cos(a) * r, hill(r), -Math.sin(a) * r];
  m.push().move(0, g(0, 0) - 1.2, 0).rotY(-105 * Math.PI / 180);
  for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI, a1 = (k + 1) / n * Math.PI, r0 = R * j / 4, r1 = R * (j + 1) / 4; if (j) m.quad(P(a0, r0), P(a0, r1), P(a1, r1), P(a1, r0), GR); else m.tri(P(a0, r1), P(a1, r1), P(a0, 0), GR); }
  m.quad([-HW, 0, 0], [HW, 0, 0], [HW, F, 0], [-HW, F, 0], T(0.5, { id: m.id() }));
  { const id = m.id(); for (let k = 0; k < 14; k++) { const x0 = -R + k * 4, x1 = x0 + 4; m.quad([x0, F, 0], [x1, F, 0], [x1, hill(x1), 0], [x0, hill(x0), 0], T(0.32, { id })); } }
  m.quad([-HW, F - 0.18, 0.15], [HW, F - 0.18, 0.15], [HW, F + 0.18, 0.15], [-HW, F + 0.18, 0.15], { ...NIGHT, id: m.id() });
  const ink = { ...NIGHT, id: m.id() }, Q = (r, a) => [Math.cos(a) * r, F + Math.sin(a) * r, 0.2];
  for (let k = 0; k < 16; k++) { const a0 = Math.PI + k / 16 * Math.PI, a1 = a0 + Math.PI / 16; m.quad(Q(Rw - 0.85, a0), Q(Rw, a0), Q(Rw, a1), Q(Rw - 0.85, a1), ink); m.tri(Q(0, a0), Q(1.5, a0), Q(1.5, a1), ink); }
  for (let k = 0; k <= SP / 2; k++) { const a = Math.PI + k / (SP / 2) * Math.PI, c = Math.cos(a), s = Math.sin(a), w = 0.32, r0 = 1.2, r1 = Rw - 0.6; m.quad([c * r0 + s * w, F + s * r0 - c * w, 0.2], [c * r1 + s * w, F + s * r1 - c * w, 0.2], [c * r1 - s * w, F + s * r1 + c * w, 0.2], [c * r0 - s * w, F + s * r0 + c * w, 0.2], ink); }
  for (const [x, h] of [[-27, 12], [27, 11]]) m.box(x - 0.5, 0, 3.4, x + 0.5, h, 4.4, T(0.22)); m.box(-28.6, 9.2, 4.4, -25.2, 11.8, 4.8, T(0.85)); m.pop();   // два колышка и бирка — с прежнего рисунка места
  return m;
}
