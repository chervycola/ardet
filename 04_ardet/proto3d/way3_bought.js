// ═══════════════════════════════════════
// КУПЛЕНО, ЧТОБЫ НЕ БЫЛО — кольцо 6, восток, Шанхай — Усун, 1876–1877. Снятое полотно — way3_bought_bed.js
//   На деле: первую железную дорогу в Китае британская компания построила без спроса — говорила, что прокладывает проезжую. Власти купили её за 285 тысяч лянов серебра, в три взноса; пока платили, поезда ещё
//   ходили. В октябре 1877 года внесли последний, приняли дорогу в собственность — и к декабрю разобрали до рельса. Рельсы и вагоны увезли на Тайвань, там они и ржавели на берегу (Пон, «Modern Asian Studies», 1973).
//   Здесь: то же самое с дорогой, по которой идёт странник. Полотно обрывается ровно, дальше трава, дальше полотно снова. А на обочине оно же: снято плитами, переложено соломой, перевязано и опечатано, при нём
//   расписка — три слитка, три печати. Купили честно. Идти можно и так.
//   Поворот — за спиной: где прошёл, трава легла, и за тобой тянется тропа. Раз — стёжка, восемь раз — дорога, во всю прежнюю ширину. Её никто не покупал.
//     (Лу Синь, конец «Родины», «Новая молодёжь», май 1921: на земле дорог, собственно, нет; проходит много людей — получается и дорога. Случай и рассказ друг о друге не знают; мир об этом молчит.)
//   Сюда же, к дороге, с севера подходит железная дорога этого мира (та, что обходит палец, way3_finger.js). Рельсов на ней уже нет: одни следы от шпал.
//   Огонь: солома, верёвки, печать и расписка сгорят, плиты обожжёт в кирпич, и они осядут. Трава сгорит, а протоптанное — нет: по гари через разрыв идёт серая тропа. Не ходил — не идёт.
// Наше: дорога вместо рельсов, плиты, штабель, тропа, что помнит прохожего. Слитков и печатей на деле никто на штабель не вешал.
// Оси: +x — вдоль дороги, наружу, +z — к ней; ноль — середина штабеля. Чистый модуль (test/way3_bought.mjs)
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { burnNow, burnAt } from './burn.js';
import { LIFT, onWay, fromMap } from './way3_bought_bed.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.6, code: C.CINNABAR, emis: 0 };
export const AT = [21332, 11697], TURN = Math.atan2(0.43, 0.9); const CA = Math.cos(TURN), SA = Math.sin(TURN);
export const out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];

// SLAB — плита полотна: вдоль, поперёк, толщина; LAID — сколько плит видно с каждой стороны разрыва; PILE — штабель: столько стопок, столько рядов, последней нет — она прислонена сбоку, полотном к прохожему; STRAW — прослойка
export const RD = { SLAB: [12, 11, 2.7], LAID: 13, PILE: [3, 6], STRAW: 0.75, CART: [32, -2], NOTE: [-31, 7], LAST: [13, 9.4] };
const [SL, SW, SH] = RD.SLAB, GAP = 0.45;
// верх плиты: светлое полотно, две колеи
const TOP = { tone: 0.95, code: C.GROUND, emis: 0 }, EARTH = T(0.42);
// плита, уложенная в дорогу: углы по земле
function laid(m, g, s0, s1, soot = 0, pale = 1) {
  const at = (s, t, e) => { const [x, y, u, v] = onWay(s), X = x - v * t - AT[0], Z = y + u * t - AT[1]; return [X, g(X, Z) + e, Z]; }, w = SW / 2, id = m.id(), a = s0 + GAP / 2, b = s1 - GAP / 2, h = 0.9, top = { ...TOP, tone: mix(mix(0.5, 0.95, pale), 0.42, soot), id }, rut = { tone: 0.12, code: C.GROUND, emis: 0.0012, id: m.id() }, R = [w, 3.45, 2.35, -2.35, -3.45, -w]; for (let k = 0; k < 5; k++) m.quad(at(a, R[k], h), at(b, R[k], h), at(b, R[k + 1], h), at(a, R[k + 1], h), k % 2 ? rut : top);
  for (const [p, q] of [[[a, w], [b, w]], [[b, w], [b, -w]], [[b, -w], [a, -w]], [[a, -w], [a, w]]]) m.quad(at(...p, -1.4), at(...q, -1.4), at(...q, h), at(...p, h), T(0.4, { id }));
}
// снятая плита: лежит срезом к дороге (+z): светлая корка с двумя колеями, под ней земля и камни; burnt — обожжена
function slab(m, k, burnt) {
  const [w, l, h] = [SW / 2, SL / 2, SH], id = m.id(), id2 = m.id(), ids = m.id(), earth = burnt ? T(0.5, { id: id2 }) : { ...EARTH, id: id2 }, crust = burnt ? T(0.66, { id: ids }) : { ...BONE, id: ids }, top = burnt ? T(0.5, { id }) : { ...BONE, id }, R = [[-w, h], [-3.7, h], [-3.3, h - 0.75], [-2.5, h - 0.75], [-2.1, h], [2.1, h], [2.5, h - 0.75], [3.3, h - 0.75], [3.7, h], [w, h]], c = 0.72;
  for (let i = 0; i + 1 < R.length; i++) { const [a, b] = [R[i], R[i + 1]]; m.quad([a[0], a[1], l], [b[0], b[1], l], [b[0], b[1], -l], [a[0], a[1], -l], i === 2 || i === 6 || i === 1 || i === 3 || i === 5 || i === 7 ? { ...NIGHT, id } : top); for (const s of [-1, 1]) { const z = s * l, q = [[a[0], a[1] - c, z], [b[0], b[1] - c, z], [b[0], b[1], z], [a[0], a[1], z]], e = [[a[0], 0, z], [b[0], 0, z], [b[0], b[1] - c, z], [a[0], a[1] - c, z]]; m.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), crust); m.quad(...(s > 0 ? e : [e[1], e[0], e[3], e[2]]), earth); } }
  for (const s of [-1, 1]) { const x = s * w, r = [[x, 0, l], [x, 0, -l], [x, h, -l], [x, h, l]]; m.quad(...(s > 0 ? r : [r[1], r[0], r[3], r[2]]), earth); }
  for (let i = 0; i < 4; i++) { const x = mix(-w + 0.9, w - 0.9, roll(i, k * 3 + 1)), y = 0.45 + 0.7 * roll(i, k * 3 + 2), r = 0.24 + 0.26 * roll(i, k * 3); m.poly(Array.from({ length: 6 }, (_, j) => [x + Math.cos(j / 6 * TAU) * r * 1.4, y + Math.sin(j / 6 * TAU) * r, l + 0.05]), { ...(i % 2 ? BONE : T(0.7)), id: m.id() }); }
}
const LAYER = SH + RD.STRAW, spots = (() => { const L = [], [n, r] = RD.PILE; for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) if (!(j === r - 1 && i === n - 1)) L.push([(i - (n - 1) / 2) * (SW + 0.5) + 0.5 * (roll(i + j * 3, 1) - 0.5), j, 0.6 * (roll(i + j * 3, 2) - 0.5), 0.04 * (roll(i + j * 3, 3) - 0.5)]); return L; })(), BASE = 2.2;
const baseOf = g => { let y = -1e9; for (const [x, z] of [[-18, -5], [18, -5], [-18, 5], [18, 5], [0, 0]]) y = Math.max(y, g(...out(x, z))); return y; };
// соломы нет — плиты осели: down — насколько (0…1)
function pile(m, g, down = 0, burnt = false) { const y = baseOf(g) + BASE * (1 - down); spots.forEach(([x, j, z, a], k) => { m.push().move(x + down * 1.4 * (roll(k, 21) - 0.5), y + j * (SH + RD.STRAW * (1 - down)), z + down * 1.8 * (roll(k, 22) - 0.5)).rotY(a + down * 0.16 * (roll(k, 23) - 0.5)); slab(m, k, burnt); m.pop(); }); }
// последняя: стоит, прислонённая, полотном к прохожему
const last = (m, g, burnt) => { const [x, z] = RD.LAST; m.push().move(x, g(...out(x, z)) - 0.3, z).rotY(0.05).rotX(1.3).move(0, 0, -SL / 2); slab(m, 40, burnt); m.pop(); };
// следы от шпал: железная дорога кончается здесь же, рельсы с неё сняты
const BEDS = [[21423.5, 11672], [21430, 11659], [21442, 11625], [21453, 11590], [21466, 11538], [21473, 11485]];
function sleepers(m, g) { const o = { tone: 0.1, code: C.GROUND, emis: 0.0012, id: 251 }; let left = 16; for (let i = 0; i + 1 < BEDS.length; i++) { const [a, b] = [BEDS[i], BEDS[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (; left < L; left += 10) { const x = a[0] + u[0] * left - AT[0], z = a[1] + u[1] * left - AT[1], P = (p, q) => { const X = x + u[0] * p - u[1] * q, Z = z + u[1] * p + u[0] * q; return [X, g(X, Z) + 0.35, Z]; }; m.quad(P(1.7, -10.5), P(1.7, 10.5), P(-1.7, 10.5), P(-1.7, -10.5), o); } left -= L; } }

// ── УПАКОВКА ── брусья, солома между рядами, верёвки, бумажные полосы крест-накрест и печать; расписка на шесте; тачка с последней плитой
function pack(m, g) {
  const y = baseOf(g), [n, r] = RD.PILE, W = n * (SW + 0.5) / 2, D = SL / 2, H = BASE + r * LAYER - RD.STRAW - 0.2; for (const x of [-12, 0, 12]) m.box(x - 1.2, g(...out(x, 0)) - 2, -D - 1.5, x + 1.2, y + BASE, D + 1.5, T(0.44));
  for (let j = 1; j < r; j++) { const h = y + BASE + j * LAYER - RD.STRAW, id = m.id(); m.box(-W - 0.2, h, -D - 0.2, W + 0.2, h + RD.STRAW, D + 0.2, { ...T(0.78, { id }), skip: 'ud' }); for (let k = 0; k < 34; k++) { const s = k % 2 ? 1 : -1, x = mix(-W, W, roll(k, j * 5)), l = 0.8 + 1.7 * roll(k, j * 5 + 1), d = 1.6 * (roll(k, j * 5 + 2) - 0.5); m.tri([x - 0.14, h + 0.4, s * (D + 0.1)], [x + 0.14, h + 0.4, s * (D + 0.1)], [x + d, h - 0.2 - 0.5 * l, s * (D + l)], { ...BONE, id }); m.tri([x + 0.14, h + 0.4, s * (D + 0.1)], [x - 0.14, h + 0.4, s * (D + 0.1)], [x + d, h - 0.2 - 0.5 * l, s * (D + l)], { ...BONE, id }); } }
  const rope = (x, w = D + 0.45, top = H) => { const q = m.id(); for (const e of [-0.5, 0.5]) m.tube([[x + e, y + BASE - 0.4, w], [x + e, y + top + 0.35, w], [x + e, y + top + 0.35, -w], [x + e, y + BASE - 0.4, -w], [x + e, y + BASE - 0.4, w]], 0.3, 4, { ...T(0.86), id: q }); }; for (const [x, t] of [[-SW - 3.2, H], [-SW + 2.4, H], [-3, H], [3, H], [SW + 0.6, H - LAYER]]) rope(x, D + 0.45, t);
  // крест: две полосы от угла до угла, на пересечении печать
  { const z = D + 1.05, R = SW / 2 - 0.4, a = [-W + 0.8, y + BASE + 0.8], b = [R, y + BASE + 0.8], t = y + H - 0.8, strip = (p, q, e) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L * 1.5, ny = (q[0] - p[0]) / L * 1.5, id = m.id(); m.quad([p[0] - nx, p[1] - ny, z + e], [q[0] - nx, q[1] - ny, z + e], [q[0] + nx, q[1] + ny, z + e], [p[0] + nx, p[1] + ny, z + e], { ...BONE, id }); m.quad([q[0] - nx, q[1] - ny, z + e - 0.02], [p[0] - nx, p[1] - ny, z + e - 0.02], [p[0] + nx, p[1] + ny, z + e - 0.02], [q[0] + nx, q[1] + ny, z + e - 0.02], { ...BONE, id }); }; strip(a, [R, t], 0); strip([-W + 0.8, t], b, 0.08); stampRed(m, (a[0] + R) / 2, (a[1] + t) / 2, z + 0.16, 2.5, 0.06); }
}
// печать — красный квадрат, по нему белая рамка и четыре клетки: знака на ней нет
function stampRed(m, x, y, z, r, a = 0) { m.push().move(x, y, z).rotZ(a); m.quad([-r, -r, 0], [r, -r, 0], [r, r, 0], [-r, r, 0], { ...RED, id: m.id() }); const id = m.id(), q = (a, b, c, d) => m.quad([a, b, 0.05], [c, b, 0.05], [c, d, 0.05], [a, d, 0.05], { ...BONE, id }), w = r * 0.07, e = r * 0.76; q(-e, -e, e, -e + w); q(-e, e - w, e, e); q(-e, -e, -e + w, e); q(e - w, -e, e, e); q(-w / 2, -e, w / 2, e); q(-e, -w / 2, e, w / 2); m.pop(); }
// слиток «башмаком», как на ассигнациях: борт телом, темнее бумаги, губы вверх; между ними светлое зеркало, посередине — горбом. Одной линией он был улыбкой
const HULL = [[-2.45, 1.95, -2.2, 0.75], [-1.7, 1.05, -1.75, -0.35], [-0.85, 0.62, -0.95, -0.95], [0, 0.5, 0, -1.02], [0.85, 0.62, 0.95, -0.95], [1.7, 1.05, 1.75, -0.35], [2.45, 1.95, 2.2, 0.75]], FAR = [1.95, 1.55, 1.38, 1.33, 1.38, 1.55, 1.95];
function ingot(m, x, y, z) {
  const P = (a, b, d = 0) => [x + a, y + b, z + d], hull = { ...T(0.3), id: m.id() }, lid = { ...BONE, id: m.id() }, line = { ...NIGHT, id: m.id() };
  for (let i = 0; i + 1 < HULL.length; i++) { const [a, b, c, d] = HULL[i], [e, f, g, q] = HULL[i + 1]; m.quad(P(c, d), P(g, q), P(e, f), P(a, b), hull); m.quad(P(a, b), P(e, f), P(e, FAR[i + 1]), P(a, FAR[i]), lid); m.quad(P(a, FAR[i] - 0.06, 0.02), P(e, FAR[i + 1] - 0.06, 0.02), P(e, FAR[i + 1] + 0.06, 0.02), P(a, FAR[i] + 0.06, 0.02), line); }
  const D = k => { const f = Math.PI * (1 - k / 8); return [Math.cos(f) * 1.02, 0.66 + Math.sin(f) * 1.05]; }; m.poly([P(-1.02, 0.66, 0.03), P(0, 0.5, 0.03), P(1.02, 0.66, 0.03), ...Array.from({ length: 7 }, (_, k) => P(...D(7 - k), 0.03))], lid); for (let k = 0; k < 8; k++) { const [a, b] = D(k), [c, d] = D(k + 1), l = Math.hypot(c - a, d - b), nx = -(d - b) / l * 0.07, ny = (c - a) / l * 0.07; m.quad(P(a - nx, b - ny, 0.05), P(c - nx, d - ny, 0.05), P(c + nx, d + ny, 0.05), P(a + nx, b + ny, 0.05), line); }
}
// расписка: три слитка, против каждого печать
function note(m, g) {
  const [x0, z0] = RD.NOTE, y = g(...out(x0, z0)); m.push().move(x0, y, z0).rotY(0.16); for (const s of [-1, 1]) m.tube([[s * 5.6, -2, -0.4], [s * 5.4, 27, -0.4]], 0.5, 6, { ...T(0.62), id: m.id(), cap: true }); for (const h of [25.2, 8.6]) m.tube([[-7, h, -0.3], [7, h, -0.3]], 0.38, 5, { ...T(0.66), id: m.id(), cap: true });
  { const id = m.id(), n = 4, P = (i, s) => [s * 5, mix(24.8, 9, i / n), 0.15 + 0.35 * Math.sin(i / n * Math.PI * 2) * (s > 0 ? 1 : 0.6)]; for (let i = 0; i < n; i++) { m.quad(P(i + 1, -1), P(i + 1, 1), P(i, 1), P(i, -1), { ...BONE, id }); m.quad(P(i + 1, 1), P(i + 1, -1), P(i, -1), P(i, 1), { ...BONE, id }); } }
  for (let k = 0; k < 3; k++) { const h = 21.5 - k * 4.9, z = 0.72; ingot(m, -1.75, h, z); stampRed(m, 2.9, h + 0.1, z, 1.25, 0.12 * (k - 1)); } m.pop();
}
// тачка: одно большое колесо посередине, груз — по обе стороны от него
function barrow(m, g) {
  const [x0, z0] = RD.CART, y = g(...out(x0, z0)), R = 9, wood = T(0.52); m.push().move(x0, y, z0).rotY(-0.5); m.push().move(0, R, 0); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, b = (k + 1) / 20 * TAU, P = (r, f, z) => [Math.cos(f) * r, Math.sin(f) * r, z]; m.quad(P(R, a, 0.6), P(R, a, -0.6), P(R, b, -0.6), P(R, b, 0.6), T(0.3)); for (const s of [-1, 1]) { const q = [P(R - 1.2, a, s * 0.6), P(R, a, s * 0.6), P(R, b, s * 0.6), P(R - 1.2, b, s * 0.6)]; m.quad(...(s > 0 ? q : q.reverse()), T(0.56, { id: 240 + (s > 0 ? 1 : 2) })); } } for (let k = 0; k < 10; k++) m.push().rotZ(k / 10 * TAU).box(1, -0.3, -0.35, R - 1, 0.3, 0.35, wood).pop(); m.push().rotX(Math.PI / 2).lathe([[1.5, -1.6], [1.5, 1.6]], 9, { ...T(0.4), cap: 'ud' }).pop(); m.pop();
  for (const s of [-1, 1]) { m.tube([[-20, 11.4, s * 5.2], [-8, 9.6, s * 4.4], [11, 9.2, s * 3.6]], 0.7, 5, { ...wood, id: m.id(), cap: true }); m.tube([[-9, 9.6, s * 4.4], [-10.4, 0, s * 5.2]], 0.55, 5, { ...wood, id: m.id() }); for (let j = 0; j < 3; j++) { const z = s * (1.5 + j * 1.7); m.box(-8, 9.9, z - 0.7, 9, 10.5, z + 0.7, T(0.46 + 0.1 * roll(j, s + 5))); } } m.tube([[-8.4, 9.6, -4.6], [-8.4, 9.6, 4.6]], 0.55, 5, wood); m.pop();
}

// ── ТРОПА ── разрыв поделён на куски по STEP; у каждого — где по нему ходят (вбок от середины) и сколько раз прошли. MOST — с этого раза это снова дорога; AWAY — отошёл от куска дальше — следующий проход в счёт
export const PATH = { STEP: 6, MOST: 8, AWAY: 28, WIDE: [3.6, SW] }; const KEY = 'ardet3d_bought', N = Math.ceil((LIFT.CUT[1] - LIFT.CUT[0]) / PATH.STEP); let D = null, READY = null;
const load = () => { if (D) return D; D = Array.from({ length: N }, () => [0, 0]); try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(v) && v.length === N) D = v.map(q => [cl(+q[0] || 0, -30, 30), cl(Math.floor(+q[1] || 0), 0, PATH.MOST)]); } catch (e) { /* не помнится — начнёт сначала */ } return D; }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D.map(([t, n]) => [+t.toFixed(1), n]))); } catch (e) { /* не помнится */ } };
export const boughtForget = () => { D = READY = null; }, trodden = () => load();
// шаг странника: (x, y) — на карте. Отдаёт номер куска, если на нём прибавилось: топтаться на месте — не ходить
export function tread(x, y) {
  const [s, t] = fromMap(x, y), f = (s - LIFT.CUT[0]) / PATH.STEP, off = Math.max(0, Math.abs(t) - 26), R = READY ||= Array(N).fill(true); for (let i = 0; i < N; i++) if (!R[i] && Math.hypot((f - i - 0.5) * PATH.STEP, off) > PATH.AWAY) R[i] = true;
  if (!(f >= 0 && f < N) || off > 0) return -1; const i = Math.floor(f); if (!R[i]) return -1; R[i] = false; const q = load()[i]; q[1] = Math.min(PATH.MOST, q[1] + 1); q[0] = q[1] === 1 ? t : mix(q[0], t, 1 / Math.min(q[1], 4)) * (q[1] >= PATH.MOST ? 0.5 : 1); keep(); return i;
}
// прошёл из (x0, y0) в (x, y): по шагу в половину куска — быстрый бег и редкий кадр дыр не оставляют
export function treadAlong(x0, y0, x, y) { const l = Math.hypot(x - x0, y - y0), L = []; if (l > 120) return L; for (let n = Math.max(1, Math.ceil(l / (PATH.STEP / 2))), k = 1; k <= n; k++) { const i = tread(mix(x0, x, k / n), mix(y0, y, k / n)); if (i >= 0) L.push(i); } return L; }
const wideAt = n => (n ? mix(PATH.WIDE[0], PATH.WIDE[1], (n - 1) / (PATH.MOST - 1)) : 0);
// лента тропы: там, где ходили; у полотна сходится с ним. o — краска
function trail(m, g, o, rise = 0.55) {
  const Q = load(), P = []; for (let i = -1; i <= N; i++) { const q = Q[cl(i, 0, N - 1)], edge = i < 0 || i >= N, s = edge ? (i < 0 ? LIFT.CUT[0] - 1 : LIFT.CUT[1] + 1) : LIFT.CUT[0] + (i + 0.5) * PATH.STEP; let t = q[0], k = 1; if (!edge) for (const e of [-1, 1]) { const z = Q[i + e]; if (z && z[1]) { t += z[0] * 0.7; k += 0.7; } } P.push(q[1] ? { s, t: cl(t / k, edge ? -3.6 : -26, edge ? 3.6 : 26), w: wideAt(q[1]) * (0.9 + 0.2 * roll(i + 1, 5)) / 2 } : null); }
  const at = (q, e) => { const [x, y, u, v] = onWay(q.s), d = q.t + e * q.w, X = x - v * d - AT[0], Z = y + u * d - AT[1]; return [X, g(X, Z) + rise, Z]; }; const id = m.id(); let n = 0; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]]; if (!a || !b) continue; const M = Math.max(1, Math.ceil((a.w + b.w) / 2.8)); for (let k = 0; k < M; k++) { const e0 = -1 + 2 * k / M, e1 = -1 + 2 * (k + 1) / M; m.quad(at(a, e1), at(b, e1), at(b, e0), at(a, e0), { ...o(i, k), id }); } n++; } return n;
}
const SWISH = [0.4, b => b.hiss(1, 900, 5200, 0.34, 0, 0.3, 1.4, 22)];
export const VOICE = { SWISH };
export function livePath(m, tk, E, g, mem) {
  const t = tk / 60, x = E.x + AT[0], y = E.z + AT[1]; if (mem.t !== undefined && t > mem.t && !E.paper && !E.seam && (E.vel || 0) > 6) for (const i of treadAlong(mem.x, mem.y, x, y)) if (i % 2 === 0 && load()[i][1] < 4) sound(E, 'bt-swish', SWISH, E.x, E.z, { lv: 0.018, rate: 0.9 + 0.2 * roll(i, 7) }); Object.assign(mem, { t, x, y }); if (Math.hypot(E.x, E.z) < 900) trail(m, g, () => TOP);
}
// ── ТРАВА ── на месте полотна; где ходят, её нет. По краям обоих срезов — не тронутая никогда
function tuft(m, X, Y, Z, k, dark, lite) { const h = 3.4 + 4.6 * roll(k, 33); for (let j = 0; j < 4; j++) { const f = roll(k, 34 + j) * TAU, l = h * (0.25 + 0.3 * roll(k, 40 + j)), cx = Math.cos(f), cz = Math.sin(f), w = 0.3, a = [X - cz * w, Y, Z + cx * w], b = [X + cz * w, Y, Z - cx * w], c = [X + cx * l, Y + h * (0.75 + 0.35 * roll(k, 46 + j)), Z + cz * l], o = (k + j) % 3 ? lite : dark; m.tri(a, b, c, o); m.tri(b, a, c, o); } }
const inks = m => [{ ...T(0.3), id: m.id() }, { ...T(0.85), id: m.id() }], spot = (s, e) => { const [x, y, u, v] = onWay(s); return [x - v * e - AT[0], y + u * e - AT[1]]; };
export function buildVerge(m, g, o = {}) { if (o.hot) grass(m, g, 1); const I = inks(m); for (let k = 0; k < 26; k++) { const s = LIFT.CUT[k % 2] + (k % 2 ? -1 : 1) * 16 * roll(k, 51), e = (k % 4 < 2 ? 1 : -1) * (SW / 2 + 1.5 + 9 * roll(k, 52)), [X, Z] = spot(s, e); tuft(m, X, g(X, Z) - 0.3, Z, k + 200, ...I); } return m; }
export const liveGrass = (m, tk, E, g) => grass(m, g, Math.hypot(E.x, E.z) > 420 ? 2 : 1);
// в разрыве — каждая every-я; в огне та же трава горит сама (o.hot), а не пропадает
function grass(m, g, every) {
  const Q = load(), I = inks(m); for (let k = 0; k < 150; k += every) { const s = mix(LIFT.CUT[0] + 2, LIFT.CUT[1] - 2, (k + roll(k, 31)) / 150), e = 1.7 * (roll(k, 32) - 0.5) * SW * 0.62, q = Q[cl(Math.floor((s - LIFT.CUT[0]) / PATH.STEP), 0, N - 1)]; if (q[1] && Math.abs(e - q[0]) < wideAt(q[1]) / 2 + 0.6) continue; const [X, Z] = spot(s, e); tuft(m, X, g(X, Z) - 0.3, Z, k, ...I); }
}

// ── НЕПОДВИЖНОЕ И ОГОНЬ ──
const each = (m, g, soot) => { const [a, b] = LIFT.CUT; for (let i = 0; i < RD.LAID; i++) { const pale = 1 - smooth((i - 3) / (RD.LAID - 3)); laid(m, g, a - (i + 1) * SL, a - i * SL, soot, pale); laid(m, g, b + i * SL, b + (i + 1) * SL, soot, pale); } };
export function buildRoad(m, g, o = {}) { if (o.hot) return m; each(m, g, 0); sleepers(m, g); m.push().rotY(TURN); pile(m, g); last(m, g); m.pop(); return m; }
export function buildPack(m, g) { m.push().rotY(TURN); pack(m, g); note(m, g); barrow(m, g); m.pop(); return m; }
// прошёл огонь: соломы нет — плиты осели и обожжены; протоптанное не горит, только сереет
export function flowRoad(m, g) { const F = burnNow() - burnAt(...AT), k = smooth((F - 6) / 40); each(m, g, k); m.push().rotY(TURN); pile(m, g, k, F > 10); last(m, g, F > 10); m.pop(); trail(m, g, (i, j) => ({ tone: 0.6, code: C.GROUND, emis: 0.3 * k * (0.7 + 0.5 * roll(i * 3 + j, 61)) + 0.0012 }), 0.6); return m; }

// упоры: штабель, шесты расписки, тачка
const FEET = [...[-16, -11, -6, 0, 6, 11, 16].flatMap(x => [-3, 3].map(z => [...out(x, z), 4.6])), [...out(RD.NOTE[0] - 5.4, RD.NOTE[1] + 0.9), 2], [...out(RD.NOTE[0], RD.NOTE[1]), 4.6], [...out(RD.NOTE[0] + 5.4, RD.NOTE[1] - 0.9), 2], ...[-9, -2, 6].map(d => [...out(RD.CART[0] + d * Math.cos(0.5), RD.CART[1] + d * Math.sin(0.5)), 7])];
// в разрыве дороги больше нет, и деревья сочли бы его полем: место держим сами
const GAP_CLEAR = Array.from({ length: 9 }, (_, i) => { const [x, y] = onWay(mix(LIFT.CUT[0] + 13, LIFT.CUT[1] - 13, i / 8)); return [x - AT[0] - 13, x - AT[0] + 13, y - AT[1] - 13, y - AT[1] + 13]; });
export const ROWS = [
  ['path_bought', AT, { stone: true }, buildRoad, 1, [0, 0], FEET.slice(0, 14), [-46, 54, -26, 22], { view: [90, 0], clears: GAP_CLEAR, flow: flowRoad, own: d => (burnNow() > burnAt(...AT) + 90 ? 1e9 : d < 600 ? 12 : 90) }],
  ['path_bought_pack', AT, { of: 'path_bought' }, buildPack, 1, [0, 0], FEET.slice(14), null, { live: livePath, lives: [] }],
  ['path_bought_grass', AT, { of: 'path_bought' }, buildVerge, 1, [0, 0], [], null, { live: liveGrass, lives: [], own: d => (d < 200 ? 10 : d < 700 ? 60 : 400) }],
];
export const KEYS = [KEY];
