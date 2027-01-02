// ═══════════════════════════════════════
// ПОГАСШИЙ ФОНАРЬ — место городка (слова — src/content/looks.js:14, relooks.js:32). Слово автора 02.01: «делай дальше по очереди объекты на качество».
//   «Кто-то искал с ним человека — днём. Техника не подвела». Диоген «зажёг среди бела дня светильник и ходил, говоря: ищу человека» (Диоген Лаэртский, VI.41).
//   Большой — уличный, чугунный, литой: цоколь, ствол с дорожками, перекладина, к которой фонарщик прислонял лестницу, на четырёх лапах — стеклянный домик под шатром. Ручной висит на перекладине — тот самый: бронзовое донце,
//   две стойки, крышка полушарием с дырками, внутри глиняный светильник; роговой стенки осталась половина (так описывает античный фонарь словарь Смита, Laterna).
//   «Фитиль подрезан ровно, масла — на донышке. Фонарь не разбили: его погасили, как гасят после смены». Куда делось масло: наливали конопляное, его и ели, — фонари гасли задолго до полуночи, и тогда в масло стали лить скипидар
//   (mos.ru, «Городское хозяйство»). За хомут на столбе заткнута ложка.
//   Живёт: днём он ещё ищет — издали. Остановился шагах в десяти перед дверцей — она приоткрывается, в глубине зеркальце, и от подножия к тебе по земле идёт солнечный зайчик, в нём тень фитиля. Не дошёл, постоял; дверца
//   закрылась: не тот. Вплотную не ищет — нечего, ночью — никогда, в дождь — тоже.
//   Ветер его не качает — чугун; качается паутина под шатром, пустая.
//   Огонь: городок сгорел, столб ушёл в песок по плечи и довернулся; домик теперь вровень с глазом. Стёкол протёрто два, одно против другого, на прямой к костру: с северо-запада огонь W стоит ровно на холодном фитиле
//   (так было и в прежней развалине). Дверца — с той же стороны. Людей нет, кроме тебя: подойдёшь днём — откроется и больше не закроется. Нашёл — и горит.
// Наше: что дверца открывается; зайчик; ложка. Второе стекло не выпало, а съехало в раме — его не били. На цоколе — потёк, как у всякого фонаря на улице, где есть собаки; Диогена и звали Псом.
// Оси места: x — восток, z — юг. Домик повёрнут дверцей к тропе (YAW). Чистый модуль (test/q_lantern.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { creakOf } from './soundgrain.js';
import { mossPad, drift } from './ruinkit.js';
import { AIR } from './skyair.js';
import { drips } from './q_pithos.js';
import { HEART } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, Q2 = Math.SQRT2;
const ring = (n, f) => Array.from({ length: n }, (_, k) => f(k / n * TAU, k));
// на пепелище тот же фонарь, но крупнее гранью: развалин в кадре весь городок
let COARSE = 1; const seg = n => Math.max(4, Math.round(n * COARSE)), fine = () => COARSE === 1;

// X — где столб; YAW — куда смотрит дверца: к югу, чуть к западу; BAR — перекладина; домик: низ Y0 полуширина W0, верх Y1 — W1
export const LAN = { X: -2.5, YAW: -0.24, BAR: 31.1, BARW: 5.6, Y0: 34.5, W0: 1.95, Y1: 41.5, W1: 3.15, TOP: 47.4, BAND: 19.6, SINK: 19.6 };
const head = (m, f, yaw = LAN.YAW) => { m.push().rotY(yaw); f(); m.pop(); };
// после пожара домик довёрнут: дверца — прямо от костра, на северо-запад
export const PLACE = [11673, 11559], TURNED = Math.atan2(HEART.x - PLACE[0] - LAN.X, HEART.y - PLACE[1]) + Math.PI;
// точка боковины домика: side 0 — дверца (+z), 1 — восток, 2 — зад, 3 — запад; u — вправо (−1…1), если смотреть снаружи, v — вверх (0…1), d — наружу
const side = (k, u, v, d = 0) => { const w = mix(LAN.W0, LAN.W1, v), y = mix(LAN.Y0, LAN.Y1, v), a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), x = u * w, z = w + d; return [x * c + z * s, y, -x * s + z * c]; };
const quad = (m, k, u0, u1, v0, v1, d, o) => m.quad(side(k, u0, v0, d), side(k, u1, v0, d), side(k, u1, v1, d), side(k, u0, v1, d), o);

// ── СТОЛБ ── чугун чёрный, одной отливкой: номер общий, обведён только силуэт. Белым на нём горят находки: зеркальце, ложка, ручной. Листья, филёнки, рёбра проступают вблизи (castLantern)
let CAST = 1;
const IRON = (v = 0, more) => T(0.2 + 0.2 * v, more), MASS = more => IRON(0, { id: CAST, ...more });
const shaftR = y => mix(1.34, 0.96, (y - 9.2) / 20);
// цоколь и шатёр: o — чем красить, e — насколько раздуть (второй слой вблизи: те же пояса, каждый обведён)
const foot = (m, o, e = 0) => { const R = L => L.map(([r, y]) => [r + e, y]); m.lathe(R([[3.3 * Q2 * 0.96, -2.4], [3.3 * Q2, 0.5], [3.1 * Q2, 1.1]]), 4, { ...IRON(0.02), ...o, ph: Math.PI / 4, cap: e ? '' : 'u' }); m.lathe(R([[2.95, 1.1], [3, 1.9], [2.55, 2.3], [2.4, 7.2], [2.75, 7.7], [2.75, 8.2], [2.2, 8.5], [1.5, 9.4]]), 8, { ...IRON(), ...o, ph: Math.PI / 8 }); };
function hat(m, o, e = 0) {
  const { Y1, W1 } = LAN, R = L => L.map(([r, y]) => [r && r + e, y]), S = [[W1 * Q2 + 0.45, Y1 + 0.5], [3, Y1 + 1.7], [1.85, Y1 + 3.1]], q = { ph: Math.PI / 4, ...IRON(0.1), ...o }, rib = IRON(0.1, { id: m.id(), ...o }); m.lathe(R([[W1 * Q2 + 0.25, Y1 - 0.25], [W1 * Q2 + 0.75, Y1 + 0.1], [W1 * Q2 + 0.7, Y1 + 0.55]]), 4, { ...q, cap: e ? '' : 'd' }); m.lathe(R(S), 4, q);
  for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2; m.tube(S.map(([r, y]) => [Math.sin(a) * (r + 0.05), y + 0.05, Math.cos(a) * (r + 0.05)]), 0.17 + e, fine() ? 4 : 3, rib); }
  m.lathe(R([[1.5, Y1 + 3], [1.35, Y1 + 3.3], [1.35, Y1 + 4.2]]), seg(8), { ...IRON(0.1), ...o }); m.lathe(R([[2, Y1 + 4.15], [1.7, Y1 + 4.6], [0.5, Y1 + 5], [0.34, Y1 + 5.2], [0.5, Y1 + 5.45], [0.3, Y1 + 5.75], [0, Y1 + 6.1]]), seg(10), { ...IRON(0.1), ...o, smooth: true });
}
function post(m, g, sink = 0) {
  if (!sink) { foot(m, { id: CAST }); m.lathe([[1.45, 9.2], [1.45, 10.8], [1.5, 11.8], [1.95, 12.7], [1.2, 13]], 8, MASS({ smooth: true })); }
  // ствол: дорожки. Ушёл в песок — видно только верх
  { const N = sink ? 16 : 24, y0 = sink ? sink - 5 : 9.2, y1 = 29.2, P = (k, y) => { const a = k / N * TAU, r = shaftR(y) * (k % 2 ? 0.84 : 1); return [Math.sin(a) * r, y, Math.cos(a) * r]; }; for (let k = 0; k < N; k++) m.quad(P(k, y0), P(k + 1, y0), P(k + 1, y1), P(k, y1), MASS()); }
  if (!sink) m.lathe([[1.28, LAN.BAND - 0.9], [1.5, LAN.BAND - 0.6], [1.5, LAN.BAND + 0.6], [1.26, LAN.BAND + 0.9]], 12, { ...IRON(0.14), smooth: true });
  m.lathe([[1, 28.6], [1.5, 29.3], [1.62, 29.9], [1.05, 30.4], [0.86, 32.2], [1.1, 32.8]], seg(12), MASS({ smooth: true }));
}
// с девяноста пяти шагов (дальше — одна чёрная масса): пояса цоколя и шатра, прорези трубы, филёнки, листья воротника, свет на рёбрах ствола
export function castLantern(m) {
  m.push().move(LAN.X, 0, 0); foot(m, {}, 0.03); head(m, () => { hat(m, {}, 0.03); const { Y1 } = LAN, o = { ...NIGHT, id: m.id() }; for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, c = Math.cos(a), s = Math.sin(a), r = 1.38 * Math.cos(Math.PI / 8) + 0.03; m.quad([s * r - c * 0.24, Y1 + 3.45, c * r + s * 0.24], [s * r + c * 0.24, Y1 + 3.45, c * r - s * 0.24], [s * r + c * 0.24, Y1 + 4.05, c * r - s * 0.24], [s * r - c * 0.24, Y1 + 4.05, c * r + s * 0.24], o); } });
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, c = Math.cos(a), s = Math.sin(a), P = (u, y, d) => { const r = mix(2.55, 2.4, (y - 2.3) / 4.9) * Math.cos(Math.PI / 8) + d; return [s * r + c * u, y, c * r - s * u]; }; m.quad(P(-0.62, 2.95, 0.07), P(0.62, 2.95, 0.07), P(0.56, 6.6, 0.07), P(-0.56, 6.6, 0.07), IRON(k % 2 ? 0.34 : 0.1, { id: m.id() })); }
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, c = Math.cos(a), s = Math.sin(a), R = [[1.72, 9], [1.62, 10.4], [1.6, 11.7], [2.05, 12.8], [2.3, 12.5]]; m.leaf(R.map(([r, y]) => [s * r, y, c * r]), u => 0.62 * Math.sin(Math.PI * (0.22 + 0.74 * u)) ** 0.8, [c, 0, -s], [s, 0.2, c], IRON(0.3, { id: m.id(), thin: true, fold: 0.3 })); }
  { const o = T(0.52, { id: m.id() }); for (let k = 0; k < 24; k += 2) for (const [y0, y1] of [[13.4, 18.4], [20.8, 28.3]]) { const P = (y, e) => { const a = k / 24 * TAU + e, r = shaftR(y) + 0.02; return [Math.sin(a) * r, y, Math.cos(a) * r]; }; m.quad(P(y0, -0.035), P(y0, 0.035), P(y1, 0.035), P(y1, -0.035), o); } }
  m.pop();
}
// перекладина под лестницу: с одной стороны от ствола две ложбинки — там стояла лестница, каждый вечер; на восточном конце — крюк
function bar(m) {
  const { BAR: y, BARW: w } = LAN, o = MASS(); m.tube([[-w, y, 0], [w, y, 0]], 0.36, seg(7), o); for (const s of [-1, 1]) m.push().move(s * (w + 0.35), y, 0).lathe([[0, -0.62], [0.5, -0.36], [0.62, 0], [0.5, 0.36], [0, 0.62]], seg(8), MASS({ smooth: true })).pop(); m.lathe([[1.02, y - 0.6], [1.16, y - 0.3], [1.16, y + 0.3], [1.02, y + 0.6]], seg(10), o);
  if (fine()) for (const x of [1.9, 3.2]) m.push().move(x, y, 0).rotZ(Math.PI / 2).lathe([[0.37, -0.34], [0.33, 0], [0.37, 0.34]], 8, { ...T(0.86), smooth: true }).pop();
}
const DUST = { tone: 0.36, code: C.GROUND, emis: 0 };
// протёртое стекло: пыль — только там, куда тряпка не дошла; сквозь него видно
function wiped(m, P) { const o = { ...DUST, id: m.id() }, W = [[-0.94, 0.3], [-0.6, 0.15], [-0.1, 0.07], [0.5, 0.06], [0.94, 0.17]]; for (let i = 1; i < W.length; i++) m.quad(P(W[i - 1][0], 0.03), P(W[i][0], 0.03), P(W[i][0], W[i][1]), P(W[i - 1][0], W[i - 1][1]), o); m.tri(P(-0.94, 0.97), P(-0.94, 0.76), P(-0.44, 0.97), o); m.tri(P(0.94, 0.97), P(0.56, 0.97), P(0.94, 0.82), o); }
// ── ДОМИК ── четыре лапы, рама, стёкла, зад — жесть с зеркальцем; шатёр, труба, шишка. Дверца — живая; after — после пожара
function house(m, after = false) {
  const fr = IRON(0.12, { id: m.id() }), { Y0, W0, Y1, W1 } = LAN;
  for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), P = spline([[0.7, 31.9], [1.5, 31.7], [2.2, 32.6], [2, 33.7], [W0 * Q2 - 0.1, 34.5]], fine() ? 2 : 1); m.tube(P.map(([r, y]) => [s * r, y, c * r]), u => 0.3 - 0.06 * u, fine() ? 4 : 3, MASS()); }
  m.lathe([[W0 * Q2 + 0.1, Y0 - 0.35], [W0 * Q2 + 0.34, Y0], [W0 * Q2 + 0.2, Y0 + 0.28]], 4, { ...IRON(0.12), ph: Math.PI / 4, cap: 'ud' });
  for (let k = 0; k < 4; k++) m.tube([side(k, 1, 0, 0), side(k, 1, 1, 0)], 0.26, 4, fr);
  const pane = (k, P, o) => m.poly(P.map(([u, v, d]) => side(k, u, v, d)), o), glass = T(0.06, { id: m.id() }), glint = { ...BONE, id: glass.id };
  // горелка: фитиль подрезан ровно
  m.lathe([[1.15, Y0 + 0.25], [1.2, Y0 + 1.1], [0.55, Y0 + 1.5], [0.34, Y0 + 1.7], [0.34, Y0 + 2.5], [0.46, Y0 + 2.6], [0.42, Y0 + 2.9]], seg(9), { ...T(0.34), smooth: true, cap: 'u' }); m.box(-0.26, Y0 + 2.9, -0.08, 0.26, Y0 + 3.25, 0.08, { ...NIGHT, id: m.id() });
  if (after) { for (const k of [1, 3]) pane(k, [[-0.94, 0.03, -0.08], [0.94, 0.03, -0.08], [0.94, 0.97, -0.08], [-0.94, 0.97, -0.08]], { ...DUST, id: m.id() }); wiped(m, (u, v) => side(2, u, v, -0.05)); }
  else {
 // стёкла: восточное цело, в пыли и с бликом; западное съехало в раме — в щель видно нутро; зад — жестяной, в нём зеркальце
    pane(1, [[-0.94, 0.03, -0.08], [0.94, 0.03, -0.08], [0.94, 0.98, -0.08], [-0.94, 0.98, -0.08]], glass); for (const [u, w, v0, v1] of [[-0.45, 0.16, 0.3, 0.9], [-0.1, 0.07, 0.42, 0.9]]) pane(1, [[u, v0, -0.04], [u + w, v0, -0.04], [u + w + 0.3, v1, -0.04], [u + 0.3, v1, -0.04]], glint);
    { const o = { ...glass, id: m.id() }; pane(3, [[-0.9, 0.02, -0.14], [0.96, 0.02, -0.14], [0.92, 0.6, -0.14], [-0.86, 0.83, -0.14]], o); pane(3, [[0.1, 0.16, -0.1], [0.24, 0.16, -0.1], [0.42, 0.6, -0.1], [0.28, 0.62, -0.1]], { ...BONE, id: o.id }); pane(3, [[-0.86, 0.8, -0.1], [0.92, 0.57, -0.1], [0.92, 0.6, -0.1], [-0.86, 0.83, -0.1]], { ...T(0.8), id: o.id }); }
    pane(2, [[-0.96, 0.02, -0.05], [0.96, 0.02, -0.05], [0.96, 0.98, -0.05], [-0.96, 0.98, -0.05]], IRON(0.02)); { const o = IRON(0.2, { id: m.id() }); for (const e of [-1, 1]) m.tube([side(2, -e * 0.9, 0.06, 0), side(2, e * 0.9, 0.94, 0)], 0.16, 4, o); }
    m.push().move(0, Y0 + 3.9, -1.75).rotX(Math.PI / 2 - 0.12).lathe([[2.05, 0.32], [1.3, 0.06], [0, 0]], 14, { ...T(0.9, { emis: 0.1 }), id: m.id() }).pop();
  }
  hat(m, after ? {} : { id: CAST }); // шатёр: скаты чуть вогнуты, по рёбрам валики; труба, шишка
}

// ── РУЧНОЙ ── висит на восточном конце перекладины. Оси: y — вверх, ноль — у кольца
export const HAND = [4.5, LAN.BAR, 0];
function handLamp(m, far) {
  const br = { ...T(0.5), id: m.id() }; if (far) { m.lathe([[1.2, -6.9], [1.25, -3.8], [0.3, -2.7]], 5, br); m.tube([[0, -2.7, 0], [0, -0.3, 0]], 0.12, 3, br); return; }
  m.tube(ring(seg(9), a => [Math.sin(a) * 0.44, -0.1 + Math.cos(a) * 0.52, 0]).concat([[0, 0.42, 0]]), 0.1, fine() ? 4 : 3, br); m.tube([[-1.05, -1.55, 0], [0, -0.58, 0], [1.05, -1.55, 0]], 0.11, fine() ? 4 : 3, br); // кольцо и ручка
  for (const e of [-1, 1]) m.tube([[e * 1.05, -1.5, 0], [e * 1.28, -4.1, 0]], 0.08, 3, { ...br, tone: 0.8 }); // цепочки мимо крышки — к стойкам
  m.lathe([[1.5, -4.15], [1.42, -3.55], [1, -2.95], [0.4, -2.7], [0.16, -2.35], [0, -2.25]], seg(12), { ...br, smooth: true }); m.lathe([[1.62, -4.3], [1.62, -4.1]], seg(12), { ...T(0.7), cap: 'ud' });
  if (fine()) { const o = { ...NIGHT, id: br.id }; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = 1.24; m.poly(ring(5, b => { const A = a + Math.cos(b) * 0.11; return [Math.sin(A) * r, -3.28 + Math.sin(b) * 0.13, Math.cos(A) * r]; }).map(([x, y, z]) => [x * 1.02, y, z * 1.02]), o); } }
  for (const e of [-1, 1]) m.box(e * 1.34 - 0.14, -7.1, -0.2, e * 1.34 + 0.14, -4.2, 0.2, br); m.lathe([[1.7, -7.5], [1.7, -7.2], [1.5, -7.05]], seg(12), { ...T(0.56), cap: 'ud' }); if (fine()) for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; m.push().move(Math.sin(a) * 1.35, -7.72, Math.cos(a) * 1.35).lathe([[0.1, -0.2], [0.24, 0], [0.16, 0.24]], 5, br).pop(); }
  // роговая стенка: осталась половина, с севера; край обломан
  { const o = { ...T(0.82), id: m.id() }, n = 7; for (let k = 0; k < n; k++) { const P = (i, y) => { const a = mix(1.75, 4.4, i / n); return [Math.sin(a) * 1.4, y, Math.cos(a) * 1.4]; }, h = i => (i === 0 ? -5.4 : i === 1 ? -4.5 : -4.28); m.quad(P(k, -7.05), P(k + 1, -7.05), P(k + 1, h(k + 1)), P(k, h(k)), o); } }
  // глиняный светильник: круглый, носик обожжён, фитиль срезан
  m.lathe([[0.5, -7.05], [0.82, -6.75], [0.74, -6.45], [0.34, -6.34]], seg(10), { ...T(0.66), smooth: true }); m.poly(ring(8, a => [Math.sin(a) * 0.3, -6.33, Math.cos(a) * 0.3]), { ...NIGHT, id: m.id() }); m.tube([[0, -6.62, 0.6], [0, -6.56, 1.02], [0, -6.48, 1.25]], u => 0.3 - 0.09 * u, seg(6), { ...T(0.5), cap: true }); m.box(-0.08, -6.5, 1.14, 0.08, -6.22, 1.28, { ...NIGHT, id: m.id() });
}

// ── ФОРМА ──
export function buildLantern(m, g = () => 0) {
  CAST = m.id(); m.push().move(LAN.X, 0, 0); post(m, g); head(m, () => { bar(m); house(m); });
  // ложка: деревянная, заткнута за хомут черпаком вверх — чтобы не потерялась
  { const a = 0.62, w = T(0.9, { id: m.id() }); m.push().rotY(a).move(0, LAN.BAND, 1.62).rotX(0.1).rotZ(0.16); m.tube([[0, -3, 0], [0, 0, 0.06], [0, 2.3, 0]], u => 0.14 + 0.06 * u, 5, { ...w, cap: true }); m.loft([[0.16, 2.1], [0.5, 2.6], [0.62, 3.2], [0.5, 3.8], [0.14, 4.15]].map(([r, y]) => ring(8, b => [Math.sin(b) * r, y, Math.cos(b) * (Math.cos(b) > 0 ? 0.08 : 0.3) * (r / 0.62)])), { ...w, cap: 'ab' }); m.poly(ring(9, b => [Math.sin(b) * 0.42, 3.15 + Math.cos(b) * 0.68, 0.09]), { ...T(0.66), id: m.id() }); m.pop(); }
  m.pop(); mossPad(m, LAN.X - 2.6, -3, 1.9, { g, h: 0.8, seed: 81, tufts: 5 }); return m;
}

// ── ДВЕРЦА ── на западных петлях, наружу. k — насколько открыта, 0…1
const turnAbout = (p, a, n, f) => { const v = p.map((q, i) => q - a[i]), c = Math.cos(f), s = Math.sin(f), d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], x = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]]; return v.map((q, i) => a[i] + q * c + x[i] * s + n[i] * d * (1 - c)); };
export const DOOR = { U: 0.94, WIDE: 1.32, OFF: 2.15 }; // OFF — настежь: после пожара
function door(m, k, far, after = false) {
  const U = DOOR.U, A = side(0, -U, 0.02, 0.1), B = side(0, -U, 0.98, 0.1), l = Math.hypot(...B.map((v, i) => v - A[i])), n = B.map((v, i) => (v - A[i]) / l), P = (u, v, d = 0.1) => turnAbout(side(0, u, v, d), A, n, -(after ? DOOR.OFF : DOOR.WIDE) * k), glass = { ...T(0.06), id: m.id() }; if (after) wiped(m, (u, v) => P(u, v, 0.06)); else m.quad(P(-U, 0.02, 0.06), P(U, 0.02, 0.06), P(U, 0.98, 0.06), P(-U, 0.98, 0.06), glass); if (far) return;
  const o = IRON(0.16, { id: m.id() }); m.tube([P(-U, 0.02), P(U, 0.02), P(U, 0.98), P(-U, 0.98), P(-U, 0.02)], 0.2, 4, o); if (!after) for (const [u, w, v0, v1] of [[-0.6, 0.15, 0.34, 0.9], [-0.28, 0.07, 0.46, 0.9]]) m.quad(P(u, v0, 0.1), P(u + w, v0, 0.1), P(u + w + 0.26, v1, 0.1), P(u + 0.26, v1, 0.1), { ...BONE, id: glass.id }); m.push().move(...P(U * 0.96, 0.46, 0.34)).lathe([[0.1, -0.3], [0.2, 0], [0.1, 0.3]], 5, T(0.8)).pop();
}
// ── ИЩЕТ ── x, z — странник от столба; day — солнце на небе; keep — людей больше нет: нашёл и не отпускает
// NEAR, FAR — где ему есть кого искать; CLOSE — то же на пепелище: там к нему подходят вплотную. GO — сколько идёт зайчик, SHORT — сколько не доходит до гостя: ближе его закрыл бы низ кадра
export const SEEK = { NEAR: 45, FAR: 120, CLOSE: 13, HALF: 0.92, STILL: 0.5, OPEN: 0.8, HOLD: 2.4, SHUT: 0.9, AWAY: 5, GO: 1.5, SHORT: 52, FOOT: 10 };
export const facing = (x, z, yaw = LAN.YAW, near = SEEK.NEAR) => { const c = Math.cos(yaw), s = Math.sin(yaw), d = Math.hypot(x, z); return d > near && d < SEEK.FAR && Math.abs(Math.atan2(x * c - z * s, x * s + z * c)) < SEEK.HALF; };
export const fresh = () => ({ st: 'wait', u: 0, k: 0, still: 0, away: 0 }), LOST = fresh(), FOUND = fresh();
export function seek(q, dt, { x, z, day, rain = 0, vel = 0, keep = false }) {
  const say = [], here = keep ? facing(x, z, TURNED, SEEK.CLOSE) : facing(x, z), ok = day && rain < 0.15; q.u += dt; const go = st => { q.st = st; q.u = 0; };
  if (q.st === 'wait') { q.still = here && ok && vel < 6 ? q.still + dt : 0; q.k = 0; if (q.still > SEEK.STILL) { go('open'); say.push('open'); } }
  else if (q.st === 'open') { q.k = smooth(q.u / SEEK.OPEN); if (q.u >= SEEK.OPEN) go('look'); }
  else if (q.st === 'look') { q.k = 1; if (!keep && (q.u > SEEK.HOLD || !ok)) { go('shut'); say.push('shut'); } }
  else if (q.st === 'shut') { q.k = 1 - smooth(q.u / SEEK.SHUT); if (q.u >= SEEK.SHUT) { q.k = 0; q.away = 0; go('seen'); } }
  else { q.k = 0; q.away = here ? 0 : q.away + dt; if (q.away > SEEK.AWAY || keep) { q.still = 0; go('wait'); } }
  return say;
}
// зайчик: от подножия — к гостю, не дойдя, стоит, уходит с дверцей. Он не вещь, а земля, на которую лёг свет: тон у неё тот же, что вокруг, к краю свет сходит на нет, и линии по краю нет. От края к середине —
// тень фитиля: земля, куда свет не попал. Фитиль стоит перед зеркальцем снизу, поэтому и тень входит с края; легла наискось, срез ровный. Горелку целиком не рисовать: плечи и шейка в круге — человечек с кнопки.
// x, z — куда; k — открыта, p — сколько прошёл. Туда — своим ходом, обратно — вместе с дверцей: она закрывается и уводит его к столбу. j — дрожь: дверца на петлях, и зайчик не стоит мёртво
export const spotAt = (d, p) => mix(SEEK.FOOT, Math.max(SEEK.FOOT, d - SEEK.SHORT), p), spotGo = (q, calm) => (calm ? 1 : q.st === 'shut' ? q.k : smooth((q.st === 'open' ? q.u : q.u + SEEK.OPEN) / SEEK.GO));
const WICK = [[0.99, 0.08], [0.94, 0.32], [-0.42, 0.06], [-0.44, -0.15]], BEAM = [[0, 1.3], [0.8, 1.3], [1, 0.003]];      // WICK — вдоль луча (плюс — к гостю) и поперёк, в долях овала; BEAM — на какой доле сколько света
function spot(m, g, x, z, k, p, j) {
  if (k < 0.04) return; const d = Math.hypot(x, z) || 1, dx = x / d, dz = z / d, D = spotAt(d, p) + j[0], L = 6.2, W = 3 * k, o = { tone: g.tone ?? 0.4, code: C.GROUND, id: 243 },      // вытянут вдоль луча: от гостя он виден полого и потому круглый
    P = (a, b, h) => { const A = D + a * L, B = b * W + (1 - k) * 1.4 + j[1], X = dx * A + dz * B, Z = dz * A - dx * B; return [X + LAN.X, g(X + LAN.X, Z) + h, Z]; }, N = 18, up = m.D(0, 1, 0), at = (a, r, e) => m.vert(m.V(...P(Math.cos(a) * r, Math.sin(a) * r, 0.3)), up, m.st8({ ...o, emis: e }));
  const c = at(0, ...BEAM[0]), [I, O] = BEAM.slice(1).map(q => ring(N, a => at(a, ...q))); for (let i = 0; i < N; i++) { const j = (i + 1) % N; m.i.push(c, I[i], I[j], I[i], O[i], O[j], I[i], O[j], I[j]); }
  m.poly(WICK.map(([a, b]) => P(a, b, 0.42)), { ...o, emis: 0.003 });
}
// зеркальце поймало солнце: маленький круг. Фитиля в нём нет — его тень на земле
function gleam(m, k) { if (k < 0.15) return; const o = { ...BONE, id: 244 }, y = LAN.Y0 + 3.9, r = 0.9; m.poly(ring(12, a => [Math.sin(a) * r * k, y + Math.cos(a) * r, -1.2]), o); }
// паутина под шатром, у западной лапы: пустая; её и качает
function web(m, t, wind) {
  const A = [-5.2, LAN.BAR + 0.3, 0.1], B = [-0.95, LAN.BAR + 0.9, 0.2], D = [-LAN.W0 - 0.1, LAN.Y0 - 0.2, LAN.W0], b = 0.55 * wind * Math.sin(t * 2.3) + 0.25 * wind * Math.sin(t * 5.1 + 1), H = [0, 1, 2].map(i => (A[i] * 1.1 + B[i] + D[i] * 1.2) / 3.3 + [0.1, -0.1, 0.9][i] * b), o = { ...T(0.95, { emis: 0.25 }), id: 245 }, w = 0.032;
  const rim = [A, [0, 1, 2].map(i => mix(A[i], B[i], 0.5)), B, [0, 1, 2].map(i => mix(B[i], D[i], 0.5)), D, [0, 1, 2].map(i => mix(D[i], A[i], 0.36)), [0, 1, 2].map(i => mix(D[i], A[i], 0.7))], N = rim.length, line = (p, q) => m.quad([p[0], p[1] - w, p[2]], [q[0], q[1] - w, q[2]], [q[0], q[1] + w, q[2]], [p[0], p[1] + w, p[2]], o), at = (i, v) => H.map((h, c) => mix(h, rim[i % N][c], v) + (c === 1 ? -0.09 * Math.sin(Math.PI * v) : 0));
  for (let i = 0; i < N; i++) { line(H, rim[i]); for (const v of [0.26, 0.48, 0.72]) if ((i * 3 + Math.round(v * 10)) % 7 !== 2) line(at(i, v), at(i + 1, v)); }
}
// с шатра капает по углам, с ручного — с донца
const EAVES = [0, 1, 2, 3].flatMap(k => { const a = (k + 0.5) * Math.PI / 2, r = LAN.W1 * Q2 + 0.7; return [[Math.sin(a) * r, LAN.Y1, Math.cos(a) * r]]; }).concat([[HAND[0], LAN.BAR - 7.6, 1.5], [HAND[0] - 1.3, LAN.BAR - 7.6, -0.6], [-LAN.BARW - 0.4, LAN.BAR - 0.5, 0]]).map(([x, y, z]) => { const c = Math.cos(LAN.YAW), s = Math.sin(LAN.YAW); return [x * c + z * s + LAN.X, y, -x * s + z * c]; });
export const SQUEAK = creakOf('hinge', [16, 34, 12], 0.5);
export function liveLantern(m, tk, E, g, mem) {
  const t = tk / 60, x = E.x - LAN.X, z = E.z, d = Math.hypot(x, z), far = d > 200; if (d > 900) return; const q = mem.q ||= LOST, dt = mem.t === undefined || E.paper || E.seam ? 0 : cl(t - mem.t, 0, 0.1); mem.t = t;
  const say = seek(q, dt, { x, z, day: !!E.sun && !(AIR.noon > 0.1), rain: AIR.rain || 0, vel: E.vel || 0 }); mem.sw = (mem.sw || 0) * Math.exp(-dt * 0.9); for (const w of say) { if (w === 'open') mem.sw = 1; if (!E.seam) sound(E, 'ln-' + w, SQUEAK, LAN.X, 0, { R: 190, lv: 0.045, rate: w === 'open' ? 1.06 : 0.92 }); }
  m.push().move(LAN.X, 0, 0).rotY(LAN.YAW); door(m, q.k, far); m.push().move(...HAND).rotZ(E.calm ? 0 : 0.1 * mem.sw * Math.sin(t * 4.6)).rotY(0.35); handLamp(m, far); m.pop(); if (!far) { if (E.sun && (AIR.clear ?? 1) > 0.6) gleam(m, q.k); if (d < 90) web(m, t, E.calm ? 0 : Math.min(1, (E.wind || 0) * 1.6)); } m.pop();
  if (!far && AIR.rain > 0.1) drips(m, EAVES, g, t, AIR.rain);
  if (!far && E.sun && (AIR.clear ?? 1) > 0.6 && q.k > 0) { if (q.st === 'open') mem.at = [x, z]; else if (!mem.at) mem.at = [x, z]; spot(m, g, ...mem.at, q.k, spotGo(q, E.calm), E.calm ? [0, 0] : [0.34 * Math.sin(t * 5.2) + 0.18 * Math.sin(t * 8.3 + 1), 0.24 * Math.sin(t * 6.7 + 2)].map(v => v * (0.5 + (E.wind || 0)))); }
}

// ── ВБЛИЗИ ── болты плиты, шов литья, ржавчина под перекладиной, краска чешуёй; на цоколе — потёк на высоте собачьей лапы
export function closeLantern(m, g = () => 0) {
  m.push().move(LAN.X, 0, 0);
  for (const [x, z] of [[-2.45, -2.45], [2.45, -2.45], [2.45, 2.45], [-2.45, 2.45]]) m.push().move(x, 1.1, z).lathe([[0.46, 0], [0.46, 0.28], [0.3, 0.44]], 6, { ...IRON(0.3), cap: 'u' }).pop();
  // шов полуформ и раковины
  { const o = { ...T(0.5), id: m.id() }, dk = { ...NIGHT, id: m.id() }; for (const a of [1.2, 1.2 + Math.PI]) for (let k = 0; k < 9; k++) { const y0 = 10.2 + k * 2.05, y1 = y0 + 1.5, r = y => mix(1.34, 0.96, (y - 9.2) / 20) + 0.03, P = (y, e) => [Math.sin(a + e) * r(y), y, Math.cos(a + e) * r(y)]; m.quad(P(y0, -0.03), P(y0, 0.03), P(y1, 0.03), P(y1, -0.03), o); }
    for (let i = 0; i < 16; i++) { const a = roll(i, 11) * TAU, y = 2.6 + 4.4 * roll(i, 12), r = mix(2.55, 2.4, (y - 2.3) / 4.9) * 0.965 + 0.06, s = 0.05 + 0.07 * roll(i, 13); m.poly(ring(5, b => [Math.sin(a + Math.cos(b) * s / r) * r, y + Math.sin(b) * s, Math.cos(a + Math.cos(b) * s / r) * r]), dk); } }
  // краска: чешуйки отстали, под ними светлее
  { const o = { ...T(0.66), id: m.id() }; for (let i = 0; i < 40; i++) { const a = 2.2 + 2.6 * roll(i, 21), y = 10.4 + 17 * roll(i, 22) ** 1.3, r = mix(1.34, 0.96, (y - 9.2) / 20) + 0.02, w = 0.06 + 0.16 * roll(i, 23), h = 0.12 + 0.42 * roll(i, 24), P = (u, v) => [Math.sin(a + u / r) * r, y + v, Math.cos(a + u / r) * r]; m.poly([P(-w, 0), P(w * 0.3, -h * 0.5), P(w, h * 0.2), P(w * 0.5, h), P(-w * 0.6, h * 0.8)], o); } }
  // потёк: на юго-западном углу цоколя, невысоко
  { const a0 = -0.52, o = { ...T(0.62), id: m.id() }, wet = { ...NIGHT, id: o.id }, P = (u, y, d) => { const r = (y > 2.3 ? mix(2.55, 2.4, (y - 2.3) / 4.9) : mix(3, 2.55, cl((y - 1.9) / 0.4))) * 0.98 + d; return [Math.sin(a0 + u / r) * r, y, Math.cos(a0 + u / r) * r]; }; m.poly([[-0.5, 4.2], [-0.56, 3.2], [-0.72, 2.3], [0.66, 2.3], [0.52, 3.3], [0.58, 4.4], [0.1, 4.9]].map(([u, y]) => P(u, y, 0.1)), o); m.poly([[-0.34, 4.1], [-0.4, 3.2], [-0.54, 2.35], [0.5, 2.35], [0.36, 3.3], [0.42, 4.25], [0.06, 4.66]].map(([u, y]) => P(u, y, 0.13)), wet);
    const x = Math.sin(a0) * 5.1, z = Math.cos(a0) * 5.1, X = LAN.X, q = { tone: (g.tone ?? 0.42) * 0.45, code: C.GROUND, emis: 0.003, id: 0 }, R = ring(9, (b, i) => { const r = 1.15 * (0.7 + 0.5 * roll(i, 31)), px = x + Math.sin(b) * r * 1.3, pz = z + Math.cos(b) * r; return [px, g(px + X, pz) + 0.12, pz]; }); for (let i = 0; i < 9; i++) m.tri([x, g(x + X, z) + 0.13, z], R[i], R[(i + 1) % 9], q); }
  // ржавчина под перекладиной, у кольца ручного
  m.push().rotY(LAN.YAW); { const o = { ...T(0.5), id: m.id() }; for (const [x, l] of [[-0.5, 2.6], [0.1, 3.4], [0.55, 1.8]]) m.poly([[x - 0.09, 28.6, 1.06], [x + 0.09, 28.6, 1.06], [x + 0.03, 28.6 - l, 1.1], [x - 0.03, 28.6 - l, 1.1]], o); } m.pop(); m.pop();
}

// ── ПЕПЕЛИЩЕ ── ruin_near.js: столб ушёл в песок по плечи
export function buildRuinLantern(m, g = () => 0) { drift(m, 0.6, 4.4, 17, 9, 2.4, { yaw: 0.2, g, tone: 0.45, seed: 92 }); drift(m, -0.4, -3.6, 15, 7, 2.2, { yaw: Math.PI + 0.3, g, tone: 0.45, seed: 93 }); return m; }
const sunk = (m, g, f) => { m.push().move(LAN.X, g(LAN.X, 0) - LAN.SINK, 0).rotZ(0.03).rotX(-0.02); f(); m.pop(); };
export function wholeLantern(m, g = () => 0) { CAST = m.id(); COARSE = 0.55; sunk(m, g, () => { post(m, g, LAN.SINK); head(m, () => { bar(m); house(m, true); m.push().move(...HAND).rotY(0.35); handLamp(m, false); m.pop(); }, TURNED); }); COARSE = 1; mossPad(m, LAN.X - 3, -3, 2.6, { g, h: 1.2, seed: 95, tufts: 4 }); return m; }
// нашёл: открылась — и больше не закрывается. Глаз здесь — в осях сцены (ruins.js whole.live): начало формы — в сдвиге самой сборки
let was = null;
export function liveFound(m, tk, g, E = {}) {
  const t = tk / 60, X = (E.ex ?? 1e4) - m.M[9], Z = (E.ez ?? 1e4) - m.M[11], x = X - LAN.X, d = Math.hypot(x, Z); if (d > 900) return; const dt = was === null ? 0 : cl(t - was, 0, 0.1); was = t;
  if (seek(FOUND, dt, { x, z: Z, day: !!E.sun, rain: AIR.rain || 0, vel: E.vel || 0, keep: true }).length && !E.seam) sound({ ...E, x: X, z: Z }, 'ln-open', SQUEAK, LAN.X, 0, { R: 140, lv: 0.05, rate: 0.86 });
  sunk(m, g, () => head(m, () => door(m, FOUND.k, d > 200, true), TURNED));
}
