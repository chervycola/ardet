// ═══════════════════════════════════════
// РАКЕТА ЗА ПУТЯМИ, ОБРАТНАЯ СТОРОНА — место городка rocket (src/world/locations.js:101), перелеплена 02.01.2027 (weave/QUALITY_2027-01-02.md). Лицо, табличка и свеча — townroad_b.js, как были.
//   В осмотре: «Ржавая, стоит криво. „MARS: A FRESH START. $250,000 / ticket“. Пассажиры зашли. По списку — сорок один. Старт — pending. Они всё ещё внутри».
//   Ракета — подделка целиком (content/potemkin.js), после пожара от неё остаётся лист фанеры (ruin_east.js); настоящее в ней одно — свеча в среднем иллюминаторе.
//   Что видно: с дороги — ракета. Обошёл — фанера на двух подпорках, а на полках за ней живут: пять ярусов, буржуйка с трубой, чайник, постели, чемоданы, велосипед на крюке, бельё на верёвке. У лестницы доска со звонками — сорок один, у каждого своя кнопка.
//   Издали — крупное: ярусы, постели, чемоданы, печка с трубой, велосипед, бельё. Мелочь (кружка, книги, шахматы, ручки, дрова, звонки) лепится вблизи: в одну линию она со ста единиц рябила.
//   Свеча стоит на ящике у среднего иллюминатора: с дороги это и есть свет в ракете. Старт откладывается, а жить надо. Людей не видно: постучать некому, звонков слишком много.
//   Что случается: бельё на ветру, дымок из трубы; постоял сзади — на каком-то ярусе тихо звякнула ложка в стакане.
//   Мера места — 3, меры здесь — до неё; корпус стоит с креном (rotZ −0,1). Чистый модуль; проверка — test/q_rocket.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, BONE_D, NIGHT, TAU } from './inks.js';
import { dice } from './ruinkit.js';
import { cl, mix, roll, sound } from './roadkit.js';

export const OPEN = 1.72, FLOORS = [8.5, 15.6, 22.6, 29.8, 36.8], BELLS = 41;                    // фанера обнимает лицо: угол в обе стороны от взгляда с дороги; ярусы; по списку
// обечайка не вокруг, а только спереди: profile — [радиус, высота]; снаружи — out, изнутри, на толщину листа глубже, — inn (грани видны с обеих сторон: в одной плоскости краски дерутся)
export function shield(m, profile, n, out, inn) { const o = { ...out, id: out.id ?? m.id() }, q = { ...inn, id: inn.id ?? m.id() }, P = (a, [r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]; for (let k = 0; k < n; k++) { const a = mix(-OPEN, OPEN, k / n), b = mix(-OPEN, OPEN, (k + 1) / n); for (let i = 1; i < profile.length; i++) { const A = P(a, profile[i - 1]), B = P(b, profile[i - 1]), D = P(b, profile[i]), F = P(a, profile[i]), e = ([r, y]) => [Math.max(0.05, r - 0.24), y]; m.quad(A, B, D, F, o); m.quad(P(b, e(profile[i - 1])), P(a, e(profile[i - 1])), P(a, e(profile[i])), P(b, e(profile[i])), q); if (k === 0 || k === n - 1) { const s = k ? b : a; m.quad(P(s, profile[i - 1]), P(s, e(profile[i - 1])), P(s, e(profile[i])), P(s, profile[i]), { ...q, tone: 0.8 }); } } } }
const PLY = tone => T(tone, { hatch: 'along' });
const shelf = (m, y, o, e) => { const n = 9, r = 4.75, arc = Array.from({ length: n + 1 }, (_, k) => { const a = mix(-1.5, 1.5, k / n); return [Math.sin(a) * r, y, Math.cos(a) * r]; }), back = [[r, y, -4.2], [-r, y, -4.2]]; m.poly([...back, ...arc].reverse(), o); m.poly([...back, ...arc].map(([x, , z]) => [x, y - 0.35, z]), { ...o, tone: 0.08 }); m.quad([r, y - 0.35, -4.2], [-r, y - 0.35, -4.2], [-r, y, -4.2], [r, y, -4.2], e); for (const s of [-1, 1]) { const A = [s * r, y - 0.35, -4.2], B = [s * r, y - 0.35, 0.4], D = [s * r, y, 0.4], F = [s * r, y, -4.2]; if (s > 0) m.quad(B, A, F, D, e); else m.quad(A, B, D, F, e); } };
const CHESTS = [[-2.9, -2.4, 1.7, 1.1, 1.1, 0.24, 0], [-2.8, -2.4, 1.5, 1, 1, 0.5, 1.1], [-3, -2.3, 1.2, 0.8, 0.9, 0.34, 2.1]], BOOKS = i => -3.9 + i * 0.62;
const bikeAt = m => m.push().move(-6.3, 24.4, -3.2).rotY(Math.PI / 2 + 0.12).rotZ(1.2);
// железо, что переживёт огонь (ruin_east.js): буржуйка — начало в середине её пола, дверцей на −z; колесо велосипеда — в плоскости x, y: обод и спицы
export function potbelly(m) { m.lathe([[1.5, 0.5], [1.5, 3], [1.2, 3.3], [0.5, 3.35]], 9, { smooth: true, ...T(0.2), cap: 'd' }); m.box(-0.6, 1.1, -1.55, 0.6, 2.1, -1.4, T(0.55)); }
const hoop = (m, x, o, n = 12, r = 0.18, w = 4) => m.tube(Array.from({ length: n + 1 }, (_, k) => [x + Math.cos(k / n * TAU) * 2.1, Math.sin(k / n * TAU) * 2.1, 0]), r, w, o), spokes = (m, x, o) => { for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI; m.tube([[x - Math.cos(a) * 2, -Math.sin(a) * 2, 0], [x + Math.cos(a) * 2, Math.sin(a) * 2, 0]], 0.045, 3, o); } };
export function bikeWheel(m, x, o, n = 12, r = 0.18, w = 4) { hoop(m, x, o, n, r, w); spokes(m, x, o); }
// всё, что за фанерой, — в осях корпуса (крен общий): крупное
export function buildHome(m) {
  for (const x of [-4.75, 4.75]) m.box(x - 0.35, 1, -4.4, x + 0.35, 41.5, -3.7, PLY(0.34));                                                         // стойки каркаса
  FLOORS.forEach((y, k) => shelf(m, y, T(0.44 - 0.03 * k, { id: m.id() }), T(0.66)));
  // ярус 1: прихожая — чемоданы столбом, пальто на перекладине
  { const y = FLOORS[0]; for (const [x, z, w, h, d, t, u] of CHESTS) m.box(x - w, y + u, z - d, x + w, y + u + h, z + d, T(t, { id: m.id() })); const id = m.id(); for (let i = 0; i < 4; i++) { const x = 0.2 + i * 1, l = 2.6 + 0.9 * hh(i, 1, 3); m.taper(x - 0.38, -3.9, x + 0.38, -3.5, y + 5.9 - l, x - 0.16, -3.85, x + 0.16, -3.6, y + 5.9, T([0.2, 0.5, 0.26, 0.4][i], { id: i % 2 ? id : m.id() })); } }
  // ярус 2: постели в два этажа; одеяло свесилось
  { const y = FLOORS[1]; for (const h of [0.5, 3.6]) { m.box(-4.3, y + h, -3.9, 3, y + h + 0.95, -0.6, T(h > 1 ? 0.76 : 0.5)); m.box(-4.1, y + h + 0.95, -3.4, -2.5, y + h + 1.45, -1, { ...BONE_D, tone: 0.86, id: m.id() }); } m.quad([1.8, y + 2.1, -4.05], [-0.9, y + 1.7, -4.05], [-0.9, y + 4.5, -3.95], [1.8, y + 4.5, -3.95], T(0.84, { id: m.id() })); }
  // ярус 3: стол-ящик у иллюминатора, на нём свеча
  { const y = FLOORS[2]; m.box(-1.6, y, 2, 1.6, y + 2.4, 4.4, T(0.4)); m.push().move(0, y + 2.4, 3.1).lathe([[0.6, 0], [0.66, 0.1], [0.2, 0.12], [0.2, 1]], 6, { smooth: true, ...BONE_D }).pop(); }
  // ярус 4: буржуйка; труба выходит вбок и вверх, выше носа
  { const y = FLOORS[3]; m.push().move(2, y, -2); potbelly(m); m.pop(); m.tube([[2, y + 3.2, -1.2], [2, y + 4.6, -1.3], [5.4, y + 4.9, -2.6], [7.1, y + 5.2, -3], [7.2, y + 21.5, -3]], 0.5, 7, { ...T(0.46) }); m.push().move(7.2, y + 21.4, -3).lathe([[0.8, 0.4], [0.05, 1.2]], 7, { smooth: true, ...T(0.5) }).pop(); }
  // ярус 5: под самым носом — ряд книг, радиоприёмник
  { const y = FLOORS[4]; m.box(-3.9, y, -3.6, BOOKS(9) - 0.12, y + 1.25, -2.5, T(0.34)); m.box(2.2, y, -3.6, 4.2, y + 1.5, -2.6, T(0.3)); }
  // велосипед на крюке снаружи, слева от ярусов
  { bikeAt(m); const o = T(0.6, { id: m.id() }), f = T(0.3, { id: m.id() }); for (const x of [-2.9, 2.9]) hoop(m, x, o); m.tube([[-2.9, 0, 0], [-1, 3, 0], [1.9, 3.1, 0], [-0.3, -0.1, 0], [-2.9, 0, 0]], 0.17, 4, f); m.tube([[-0.3, -0.1, 0], [-1.15, 3.6, 0]], 0.17, 4, f); m.tube([[2.9, 0, 0], [1.8, 3.9, 0]], 0.17, 4, f); m.pop(); }
}
// то же вблизи: чем живут
function nearHome(m) {
  for (const a of [-1.2, 0, 1.2]) m.box(Math.sin(a) * 4.7 - 0.25, 2, Math.cos(a) * 4.7 - 0.5, Math.sin(a) * 4.7 + 0.25, 42, Math.cos(a) * 4.7 - 0.1, T(0.3));      // рёбра фанеры
  { const y = FLOORS[0]; for (const [x, z, w, h, d, , u] of CHESTS) m.box(x - 0.3, y + u + h * 0.55, z - d - 0.12, x + 0.3, y + u + h * 0.8, z - d, T(0.8)); m.box(-0.5, y + 5.8, -4, 4.1, y + 6.05, -3.7, T(0.5)); }      // ручки чемоданов, перекладина
  { const y = FLOORS[1]; for (const x of [-4.2, 2.9]) m.box(x - 0.16, y, -3.95, x + 0.16, y + 5.4, -3.6, T(0.4)); for (const h of [0.5, 3.6]) m.box(-4.34, y + h, -3.94, 3.04, y + h + 0.3, -3.85, T(0.3)); }      // стойки и царги постелей
  // кружка; на полу — чья-то шахматная доска, партия не кончена
  { const y = FLOORS[2]; m.push().move(1.1, y + 2.4, 2.6).lathe([[0.36, 0], [0.36, 0.7]], 7, { smooth: true, ...T(0.6), cap: 'u' }).pop(); m.box(-3.6, y, -3.8, -0.8, y + 0.22, -1, T(0.72)); const id = m.id(); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) m.box(-3.6 + i * 0.7, y + 0.22, -3.8 + j * 0.7, -2.9 + i * 0.7, y + 0.25, -3.1 + j * 0.7, { ...NIGHT, id }); for (const [x, z, t] of [[-3.2, -1.4, 0.9], [-2.4, -2.1, 0.12], [-1.2, -3.4, 0.9], [-1.9, -2.7, 0.14], [-3.2, -3.4, 0.16]]) m.push().move(x, y + 0.24, z).lathe([[0.22, 0], [0.1, 0.35], [0.17, 0.6], [0, 0.8]], 5, { smooth: true, ...T(t) }).pop(); }
  // чайник, дрова
  { const y = FLOORS[3]; m.push().move(1.7, y + 3.35, -2.2).lathe([[0.75, 0], [0.8, 0.5], [0.45, 0.95], [0.1, 1.1]], 8, { smooth: true, ...T(0.6) }).pop(); for (let i = 0; i < 6; i++) { const a = i % 3, b = Math.floor(i / 3); m.tube([[-3.9 + a * 0.95 + b * 0.45, y + 0.45 + b * 0.8, -3.9], [-3.9 + a * 0.95 + b * 0.45, y + 0.45 + b * 0.8, -1.5]], 0.42, 6, { ...T(0.34), cap: true }); } }
  { const y = FLOORS[4], r = dice(83); for (let i = 0; i < 9; i++) { const x = BOOKS(i), h = r(1.3, 2); m.box(x, y, -3.7, x + 0.5, y + h, -2.5, T(r(0.2, 0.8))); } m.push().move(2.9, y + 0.8, -3.62).rotX(-Math.PI / 2); m.poly(m.ring(8, 0, 0.5), T(0.7)); m.pop(); }      // корешки; шкала
  { bikeAt(m); const o = T(0.6, { id: m.id() }), f = T(0.3, { id: m.id() }); for (const x of [-2.9, 2.9]) spokes(m, x, o); m.box(-1.8, 3.5, -0.3, -0.5, 3.85, 0.3, T(0.16)); m.tube([[1.8, 3.9, -1], [1.8, 4, 0], [1.8, 3.9, 1]], 0.14, 3, f); m.pop(); }      // спицы, седло, руль
}
// то, что стоит на земле: подпорки, лестница, доска со звонками
export const PROPS = [[-7.6, -16.5], [6.4, -17]];
export function buildGround(m, g) {
  PROPS.forEach(([x, z], k) => { const top = [x * 0.42 + 3.2, 33.5, -4.3]; m.tube([[x, g(x, z) - 1.4, z], [mix(x, top[0], 0.5), mix(g(x, z), top[1], 0.5) - 0.5, mix(z, top[2], 0.5)], top], 0.62, 6, { ...T(0.2), cap: true }); for (let i = 0; i < 4; i++) { const a = i * 1.7 + k, u = x + Math.cos(a) * 1.7, v = z + Math.sin(a) * 1.5; m.push().move(u, g(u, v) + 0.1 + 0.8 * (i === 3 ? 1 : 0), v).rotY(a).lathe([[1, 0], [1.25, 0.45], [0.7, 0.9], [0, 0.95]], 7, { smooth: true, ...T(0.5 + 0.1 * (i % 2)) }).pop(); } });
  { const o = T(0.5, { id: m.id() }), x0 = 3.3, zb = -9, zt = -4.6, H = 38.5, at = y => mix(zb, zt, y / H), y0 = g(x0, zb), lean = y => 0.1 * y; for (const x of [x0 - 0.9, x0 + 0.9]) m.tube([[x, y0 - 0.5, zb], [x + lean(H), H, zt]], 0.22, 4, { ...o, cap: true }); for (let y = 1.6; y < H - 0.5; y += 1.95) m.tube([[x0 - 0.9 + lean(y), y, at(y)], [x0 + 0.9 + lean(y), y, at(y)]], 0.16, 3, { ...o, tone: y < 9 ? 0.84 : 0.6 }); }
  // доска: сорок один звонок. Шесть в ряд, последний ряд не полон
  { const x = -9.6, z = -8.4, y = g(x, z); m.push().move(x, y, z).rotY(Math.PI + 0.35); for (const s of [-2.2, 2.2]) m.box(s - 0.3, -1.5, -0.35, s + 0.3, 8.6, 0.05, T(0.26)); m.box(-2.9, 2, 0.05, 2.9, 9, 0.45, T(0.6)); m.pop(); }
}
// вблизи: мелочь ярусов; кнопки звонков и под каждым бумажка; провода от них — пучком вверх, к ярусам
export function nearRocket(m, g) {
  m.push().rotZ(-0.1); nearHome(m); m.pop();
  const x = -9.6, z = -8.4, y = g(x, z); m.push().move(x, y, z).rotY(Math.PI + 0.35); const a = m.id(), b = m.id(), c = m.id(); for (let i = 0; i < BELLS; i++) { const u = -2.35 + (i % 6) * 0.94, v = 8.35 - Math.floor(i / 6) * 0.9, t = (hh(i, 1, 9) - 0.5) * 0.12; m.box(u - 0.17, v - 0.17, 0.45, u + 0.17, v + 0.17, 0.54, T(0.24, { id: a })); m.box(u - 0.08, v - 0.08, 0.54, u + 0.08, v + 0.08, 0.66, { ...BONE_D, id: b }); m.quad([u - 0.3, v - 0.46 + t, 0.47], [u + 0.3, v - 0.46 - t, 0.47], [u + 0.3, v - 0.25 - t, 0.47], [u - 0.3, v - 0.25 + t, 0.47], T(0.7 + 0.25 * hh(i, 2, 9), { id: c })); for (let k = 0; k < 1 + i % 4; k++) m.quad([u - 0.22 + k * 0.12, v - 0.41, 0.48], [u - 0.19 + k * 0.12, v - 0.41, 0.48], [u - 0.19 + k * 0.12, v - 0.3, 0.48], [u - 0.22 + k * 0.12, v - 0.3, 0.48], { ...NIGHT, id: a }); } m.pop();      // на бумажке — чёрточки: сколько раз звонить
  { const r = dice(91); for (let i = 0; i < 6; i++) m.sweep([[x + 1.4 - i * 0.3, y + 9, z + 0.6], [x + 3 + r(-0.5, 0.5), y + 14 + i, z + 2.6], [-4.9, FLOORS[i % 5] + 4 + r(0, 1), -4.3]], () => 0.08, 3, { ...T(0.3), fine: 3 }); }
}

// ── ЖИВОЕ ── бельё между подпоркой и трубой; дымок; ложка в стакане
export const WASH = [[0.1, 2.6, 3.4, 0.9, 'рубаха'], [0.27, 1.1, 2.9, 0.34, 'чулок'], [0.35, 1.1, 2.9, 0.4, 'чулок'], [0.5, 4.4, 4.2, 0.8, 'простыня'], [0.72, 2.3, 2.6, 0.5, 'майка'], [0.88, 1.8, 3.2, 0.7, 'полотенце']], ROPE = [[-8.6, 20.6, -11.8], [9.4, 22.8, -9.6]];
export const spoonAt = n => 14 * (n + 0.35 * roll(n, 67));                                      // звякает в среднем раз в четырнадцать секунд, а ровного счёта нет
const SPOON = [0.5, b => b.hit(0.6, [[3120, 0.5, 0.05], [5230, 0.3, 0.03]], 0.2).hit(0.5, [[3120, 0.5, 0.05], [5230, 0.3, 0.03]], 0.2, 0.11).hit(0.4, [[3120, 0.5, 0.05], [5100, 0.3, 0.03]], 0.2, 0.24)];
export function liveHome(m, tk, E, mem) {
  const t = Math.max(0, tk) / 60, back = (E.z ?? 1) < -2, d = Math.hypot(E.x ?? 0, E.z ?? 99), w = E.calm ? 0.1 : cl(Math.abs(E.wx || 0) * 1.3 + (E.wind || 0) * 0.4 + 0.12, 0, 1), dir = (E.wx || 0.01) < 0 ? -1 : 1;
  if (!back && d < 200 && !E.rest) { smoke(m, t, E); return; }                                   // с дороги видна одна труба; съевшему хлеб собирают со всех сторон (main.js restE)
  const rope = f => [mix(ROPE[0][0], ROPE[1][0], f), mix(ROPE[0][1], ROPE[1][1], f) - 2.1 * Math.sin(f * Math.PI), mix(ROPE[0][2], ROPE[1][2], f)], L = Array.from({ length: 9 }, (_, i) => rope(i / 8)); m.tube(L, 0.09, 3, T(0.6));
  const sky = E.az == null ? 0 : 0.3;      // днём бельё на просвет неба — белое, а не заштрихованное: штрих на нём и рябил
  WASH.forEach(([f, bw, h, tone], i) => { const len = 18.2, a = rope(f), b = rope(Math.min(1, f + bw / len)), sw = w * (0.9 + 0.5 * Math.sin(t * 2.1 + i * 1.3)), o = { ...T(tone, { emis: sky * tone }), id: m.id() }, K = 3, p = (u, k) => { const q = k / K, A = [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]; return [A[0] + dir * sw * h * 0.35 * q * q, A[1] - h * q * (1 - 0.2 * sw * q), A[2] - sw * h * 0.55 * q * q + 0.2 * Math.sin(t * 3 + u * 5 + i) * q * w]; }; for (let k = 0; k < K; k++) m.quad(p(0, k + 1), p(1, k + 1), p(1, k), p(0, k), o); if (i === 0) for (const s of [0, 1]) { const q = p(s, 0), e = [q[0] + (s ? 1.5 : -1.5), q[1] - 1.9, q[2] - sw * 0.8], k = p(s, 1); m.tri(q, k, e, o); } });
  smoke(m, t, E);
  // постоял сзади — звякнула ложка
  let n = Math.floor(t / 14); if (t < spoonAt(n)) n--; if (mem.n !== undefined && mem.n !== n && back && d < 32 && (E.still || 0) > 2 && !E.seam && !E.paper) sound(E, 'ракета: ложка', SPOON, 0, -2, { R: 150, lv: 0.022, rate: 0.95 + 0.1 * roll(n, 3) }); mem.n = n;
}
function smoke(m, t, E) { const g0 = a => ({ tone: 0, code: C.GROUND, emis: a, id: 0 }), top = [7.2 + 0.1 * 52, 50.6, -3]; for (let i = 0; i < 5; i++) { const u = ((t * 0.16 + i / 5) % 1), s = 0.5 + 2 * u, a = 0.5 * (1 - u) ** 1.3; if (a < 0.13) continue; m.push().move(top[0] + (E.wx || 0) * 9 * u + Math.sin(u * 5 + i) * 0.7, top[1] + 9 * u, top[2] - 1.5 * u).lathe([[0, -s * 0.7], [s, -s * 0.1], [s * 0.7, s * 0.5], [0, s * 0.75]], 6, { smooth: true, ...g0(a) }).pop(); } }
