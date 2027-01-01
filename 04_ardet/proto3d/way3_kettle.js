// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ, КОЛЬЦО 7 · Котёл (юг, 16 августа 1908). Путь «Рука», станция 11. Общее — roadkit.js, узоры кожи — way3_kettle_ridges.js
//   На деле: Йоханнесбург, двор мечети Хамидия. Закон 1907 года велел индийцам Трансвааля взять свидетельство с отпечатками пальцев; к сроку записались 511 человек из тринадцати тысяч. В январе 1908-го Ганди
//   сговорился со Смэтсом: запишутся сами — закон отменят. До мая попросили 8700 свидетельств и выдали шесть тысяч. Закон остался, и 16 августа около трёх тысяч человек сошлись сжечь бумаги: большой котёл,
//   взятый в лавке, — трёхногий, — на помосте в углу двора, в нём керосин; отсталые несли свои к помосту до последней минуты (Ганди, «Сатьяграха в Южной Африке», гл. 27; South African History Online).
//   Значит, горело по большей части не взятое по закону, а то, что дали сами, под слово. Сколько там было тех и других, прямо не сказано нигде: вывод наш, из чисел.
//   Сколько сожгли — не сошлись: телеграммы тех дней называют четыреста; один и тот же отчёт с места приводят то с тысячей, то с тысячей тремястами и при них с полутысячей торговых лицензий; Ганди пишет о
//   двух с лишним тысячах, а к 31 августа, в письме из Йоханнесбурга, — о 2300 за все костры (Собрание сочинений, т. 9). Адреса — в atlas/links.json.
//   Здесь: помост у дороги, на нём котёл и стопка бумаг. Листы уходят в огонь по одному. На каждом — палец; сгорел лист — и тот же палец поднимается дымом, ростом с дом: гребень к гребню, у каждого
//   свой. Постоит над дорогой, и ветер его разбирает. Виден узор спереди, с дороги от городка; сбоку это просто дым. Меж гребнями дым плотен, как ночь: дом за ним не просвечивает. Никого не показываем.
//   Тот же след, что на обороте договора (path_contract.js), только там руку взяли, а здесь дали сами и забрали назад: там чёрным по белому, здесь белым по чёрному.
//   Ночью светит только котёл. В дождь листы не летят: огонь прибит, дыма нет. Так же и у стены с блокадной надписью, она в двух сотнях шагов: пока странник рядом с ней, здесь тихо.
//   Загорелось кольцо — котёл стоит, пока под ним цел настил, потом падает и ложится горлом к дороге. На земле чугунок и жестянка в копоти, помоста и бумаг нет.
//   Наше: дорога, помост без людей, лист, который уходит сам, дым. Узоры ничьи: настоящих отпечатков здесь нет ни одного.
// Оси: +x — восток, +z — юг; ноль — середина помоста. Чистый модуль (test/way3_kettle.mjs)
// ═══════════════════════════════════════
import { C, Mesh } from './mesh.js';
import { AIR } from './skyair.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { burnNow, burnAt, timeOf } from './burn.js';
import { ridges, RIDGE, halfAt } from './way3_kettle_ridges.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, FIRE = { tone: 0.9, code: C.CANDLE, emis: 2 };

// меры: помост X, Z на высоте Y; POT — котёл, CAN — жестянка, RIM — край котла над помостом; PILE — стопка на ящике, UP — её верх над помостом; WALL — на карте стена с блокадной надписью (am_stencil),
// ближе HUSH к ней здесь тихо; LYING — где котёл ляжет после огня
export const KT = { AT: [12850, 20212], X: [-24, 24], Z: [-14, 14], Y: 6.5, POT: [8, 0], CAN: [-1.5, 9.4], RIM: 14.4, PILE: [-13.5, 1], UP: 7.4, WALL: [12700, 20320], HUSH: 130, LYING: [3.7, -7.9] };
// дым: V — ход вверх, единиц в секунду; SC — мера узора; FUN — докуда он ещё собран в горловину; FADE — откуда ветер его разбирает, TOP — выше ничего нет.
// круг: лист дрожит (до LEAVE), летит (FLY), через LAG в дыму показывается палец; PER — следующий лист
export const SMOKE = { V: 8.8, SC: 1.12, FUN: 40, FADE: 158, TOP: 244, PER: 16.4, LEAVE: 2.6, FLY: 2.3, LAG: 0.5 };
const S = SMOKE, MOUTH = [KT.POT[0], KT.Y + KT.RIM, KT.POT[1]], LAND = S.LEAVE + S.FLY, LAMP = { x: MOUTH[0], y: MOUTH[1] + 6, z: MOUTH[2], k: 0.92 };
// чей лист: узор и сторона руки. Подряд не повторяется
export const whose = n => { const k = ((n % 5) + 5) % 5, turn = Math.floor(n / 5); return { i: (k + ((turn % 5) + 5) * 2) % 5, flip: roll(n, 9) < 0.5 ? -1 : 1 }; };

// ── ПОМОСТ ── стойки по земле, доски; на нём ящик и стопка. Ступеней нет: наверх не зовут
function stage(m, g) {
  const [x0, x1] = KT.X, [z0, z1] = KT.Z, y = KT.Y; for (const x of [x0 + 2, 0, x1 - 2]) for (const z of [z0 + 1.6, z1 - 1.6]) m.box(x - 1.1, g(x, z) - 3, z - 1.1, x + 1.1, y - 2.4, z + 1.1, { ...T(0.3), skip: 'ud' }); for (const z of [z0 + 1.6, z1 - 1.6]) m.box(x0 + 0.6, y - 2.6, z - 0.9, x1 - 0.6, y - 1, z + 0.9, T(0.36)); for (const [a, b] of [[x0 + 2, 0], [x1 - 2, 0]]) for (const z of [z0 + 0.3, z1 - 0.3]) m.tube([[a, g(a, z) - 1, z], [b, y - 2, z]], 0.55, 4, T(0.26));
  for (let i = 0; i < 9; i++) { const a = mix(z0, z1, i / 9) + 0.08, b = mix(z0, z1, (i + 1) / 9) - 0.08, l = 1.6 * (roll(i, 1) - 0.5), r = 1.6 * (roll(i, 2) - 0.5), d = 0.25 * (roll(i, 3) - 0.5); m.box(x0 - 0.8 + l, y - 1 + d, a, x1 + 0.8 + r, y + d, b, { ...T(0.5 + 0.26 * roll(i, 4)), skip: 'd' }); }
  // ящик из реек и на нём стопка: листы вразнобой
  { const [x, z] = KT.PILE, h = KT.UP - 2.7; m.push().move(x, y, z).rotY(0.09); m.box(-4.4, 0, -3.6, 4.4, h - 0.5, 3.6, { ...T(0.2), skip: 'd' }); for (const yy of [0.2, 1.8, 3.4]) { m.box(-4.7, yy, -3.9, 4.7, yy + 1.15, 3.9, { ...T(0.5 + 0.12 * roll(yy, 6)), skip: 'd' }); } m.box(-4.9, h - 0.5, -4.1, 4.9, h, 4.1, { ...T(0.62), skip: 'd' }); m.pop();
    for (let i = 0; i < 11; i++) { m.push().move(x + 0.5 * (roll(i, 11) - 0.5), y + h + i * 0.24, z + 0.5 * (roll(i, 12) - 0.5)).rotY(0.16 * (roll(i, 13) - 0.5)); m.box(-3.3, 0, -2.4, 3.3, 0.24, 2.4, { ...T(0.9 + 0.1 * (i % 2), { emis: 0.12 }), skip: i < 10 ? 'd' : '', id: m.id() }); m.pop(); } }
}
// ── ЧУГУН ── три ноги, брюхо с поясами, отогнутый край, уши, дужка; soot — копоть, 0…1
const BELLY = [[0, 3.1], [3.4, 3.3], [5.9, 4.6], [7.2, 7], [7.3, 9.2], [6.5, 11.4], [5.6, 12.8], [5.45, 13.5], [6.5, 14.4]];
function pot(m, soot) {
  const iron = T(mix(0.21, 0.17, soot), { emis: 0.02 }), n = 20;
  for (let k = 0; k < 3; k++) { m.push().rotY(k / 3 * TAU + 0.5); m.tube([[0, 5.2, 4.6], [0, 2.2, 6.2], [0, 0, 6.8]], u => mix(1.35, 0.7, u), 6, { ...iron, id: m.id(), cap: true }); m.pop(); }
  m.lathe(BELLY, n, { ...iron, smooth: true, id: m.id() }); for (const [r, h] of [[7.42, 8.1], [7.1, 10], [5.75, 12.5]]) m.lathe([[r, h - 0.22], [r + 0.16, h], [r, h + 0.22]], n, { ...T(0.4, { emis: 0.05 }), id: m.id(), smooth: true });
  { const id = m.id(); for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, P = (r, u, h) => [Math.sin(u) * r, h, Math.cos(u) * r]; m.quad(P(6.5, a, 14.4), P(6.5, b, 14.4), P(5.5, b, 14.3), P(5.5, a, 14.3), T(0.62, { id, emis: 0.08 })); m.quad(P(5.5, a, 14.3), P(5.5, b, 14.3), P(4.9, b, 12.6), P(4.9, a, 12.6), T(0.1, { id })); m.quad(P(4.9, a, 12.6), P(4.9, b, 12.6), P(5.6, b, 9), P(5.6, a, 9), T(0.06, { id })); } m.poly(Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [Math.sin(a) * 5.7, 9, Math.cos(a) * 5.7]; }), T(mix(0.12, 0.05, soot))); }
  for (const s of [-1, 1]) { m.push().move(0, 12.6, s * 5.9); m.tube([[-1.1, -0.6, 0], [-0.9, 0.6, s * 1.1], [0, 1, s * 1.5], [0.9, 0.6, s * 1.1], [1.1, -0.6, 0]], 0.42, 5, { ...iron, tone: 0.34, id: m.id() }); m.pop(); }
  m.tube(Array.from({ length: 13 }, (_, k) => { const a = k / 12 * Math.PI; return [7.4 * Math.sin(a) * 0.94, 13.4 - 5.2 * Math.sin(a), 6.8 * Math.cos(a)]; }), 0.26, 5, T(0.5, { emis: 0.05 }));
}
// керосиновая жестянка: квадратная, мятая, с ручкой; пробка снята
function can(m, soot) {
  { const id = m.id(), w = 1.95, h = 5.9; for (let k = 0; k < 4; k++) { m.push().rotY(k * Math.PI / 2); m.quad([-w, 0, w], [w, 0, w], [w, h, w], [-w, h, w], T(mix(0.62, 0.26, soot), { id: m.id(), emis: 0.03 })); m.tube([[-w * 0.8, 0.7, w + 0.02], [w * 0.8, h - 0.7, w + 0.02]], 0.13, 3, T(0.34)); m.tube([[w * 0.8, 0.7, w + 0.02], [-w * 0.8, h - 0.7, w + 0.02]], 0.13, 3, T(0.34)); m.pop(); } m.quad([-w, h, w], [w, h, w], [w, h, -w], [-w, h, -w], T(mix(0.86, 0.3, soot), { id })); m.push().move(1, h, 0.9).lathe([[0.5, 0], [0.42, 0.7]], 7, T(0.5)).pop(); m.poly(Array.from({ length: 7 }, (_, k) => { const a = k / 7 * TAU; return [1 + Math.sin(a) * 0.4, h + 0.71, 0.9 + Math.cos(a) * 0.4]; }), NIGHT); m.tube([[-1.4, h, 0], [-1, h + 1.3, 0], [0.2, h + 1.3, 0], [0.4, h, 0]], 0.16, 4, T(0.4)); }
}
// стоят на помосте; в пожаре их ведёт flowIron
export function buildIron(m, g, o = {}) { if (o.hot) return m; m.push().move(KT.POT[0], KT.Y, KT.POT[1]); pot(m, 0); m.pop(); m.push().move(KT.CAN[0], KT.Y, KT.CAN[1]).rotY(0.4); can(m, 0); m.pop(); return m; }
// ── ОГОНЬ ПРОХОДИТ ── чугун не горит, горит помост, и срез идёт по нему сверху. DECK — через сколько единиц пути огня он доходит до досок под котлом: до тех пор котёл стоит, как стоял. Дальше — по часам огня,
// как падает всякое тело: вниз, на ноги, — и опрокидывается между двумя, горлом к дороге из городка (LEAN). Жестянка — с ним
export const WHEN = { DECK: 33 }; const LEAN = -2.641, TILT = 1.22, DROP = 70; let b0 = null, far = 1e9, past = null; const passed = () => burnNow() - (b0 ??= burnAt(...KT.AT)), since = u => timeOf(burnNow()) - timeOf(b0 + u);
// секунд с той минуты → [высота, наклон, сколько ещё качается]. T — миг, когда ноги на земле
export function fallOf(s, yg) { const t = Math.sqrt(Math.max(0, KT.Y - yg) / DROP), u = s - t, k = 4.2, all = Math.acosh(TILT / 0.1) / k, v = u - all; return { y: s <= 0 ? KT.Y : Math.max(yg, KT.Y - DROP * s * s), tilt: s <= 0 ? 0 : u < 0 ? 0.1 * s / t : v < 0 ? 0.1 * Math.cosh(k * u) : TILT - 0.17 * Math.abs(Math.sin(8.5 * v)) * Math.exp(-4.4 * v), t, down: t + all }; }
// насколько приподнять наклонённый, чтобы ни нога, ни брюхо, ни край не ушли в землю
const liftOf = a => { const s = Math.sin(a), c = Math.cos(a); return Math.max(0, 3.4 * s + 0.7 * s, 7.6 * s - 8.1 * c, 7.3 * s - 9.2 * c, 6.5 * s - 14.4 * c); };
const DONG = [2.2, b => b.hit(1, [[112, 0.8, 0.5], [287, 0.8, 0.42], [498, 0.55, 0.3], [811, 0.4, 0.2], [1270, 0.25, 0.12]], 2.6).grit(0.3, 16, 500, 2400, 1.4, 0.5, 0.03)];
export function flowIron(m, g) {
  const F = passed(), s = since(WHEN.DECK), soot = cl(F / 30), yg = g(...KT.LYING) - 0.4, P = fallOf(s, yg), tk = (AIR.t || 0) * 60; m.push().move(KT.POT[0], P.y + liftOf(P.tilt), KT.POT[1]).rotY(LEAN).move(0, 0, 3.4 * (1 - Math.cos(P.tilt))).rotX(P.tilt).rotY(-LEAN); pot(m, soot); m.pop();
  if (F < WHEN.DECK) { m.push().move(...MOUTH); flames(m, tk, -0.04 - 0.2 * soot, far); m.pop(); }                         // бумаги кончились, а керосин догорает
  { const [cx, cz] = KT.CAN, k = cl((s - P.t) / 0.45), y1 = g(cx, cz + 4) - 0.4, a = k * k * (3 - 2 * k); m.push().move(cx, s <= 0 ? KT.Y : Math.max(mix(g(cx, cz), y1, a), KT.Y - DROP * s * s), cz + 4 * a).rotY(0.4).rotZ(1.45 * a).move(1.6 * a, 0, 0); can(m, soot); m.pop(); }
  if (past !== null && past < WHEN.DECK && F >= WHEN.DECK && F - past < 4 && far < 460) { const q = { x: 0, z: far, yaw: 0 }; sound(q, 'kt-dong', DONG, 0, 0, { R: 460, lv: 0.12, at: P.t }); sound(q, 'kt-dong', DONG, 0, 0, { R: 460, lv: 0.09, rate: 0.82, at: P.down }); } past = F; return m;
}
export function buildStage(m, g, o = {}) { stage(m, g); if (o.hot) { m.push().move(...pileTop()).rotY(-Math.PI / 2); leaf(m, whose(0), 400, 0); m.pop(); } return m; }
const pileTop = () => [KT.PILE[0], KT.Y + KT.UP + 0.02, KT.PILE[1]];

// ── ЛИСТ ── лежит лицом вверх, верх листа — к −z; строки, внизу справа палец. bend — выгнут; вблизи палец — тот самый узор, вдали — тёмное пятнышко
const kit = new Map(), part = (k, f) => { let q = kit.get(k); if (!q) { q = new Mesh(); f(q); kit.set(k, q); } return q; };
const LW = 2.35, LH = 3.25, TIP_K = 0.031;
const thumb = (m, w) => { for (const L of ridges(w.i)) { const n = L.length / 2, Q = []; for (let k = 0; k < n; k += k + 2 < n ? 2 : 1) Q.push([w.flip * L[2 * k] * TIP_K, -(L[2 * k + 1] - RIDGE.H / 2) * TIP_K]); for (let k = 0; k + 1 < Q.length; k++) { const [a, b] = [Q[k], Q[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 0.034, nz = (b[0] - a[0]) / l * 0.034; m.quad([a[0] - nx, 0, a[1] - nz], [a[0] + nx, 0, a[1] + nz], [b[0] + nx, 0, b[1] + nz], [b[0] - nx, 0, b[1] - nz], { ...NIGHT, id: 233 }); } } };
function leaf(m, w, D, bend) {
  const at = (x, z, e = 0) => [x, bend * Math.cos(Math.PI * z / (2 * LH)) + e, z], J = 4, ink = { ...BONE, id: 233 }; for (let j = 0; j < J; j++) { const a = mix(-LH, LH, j / J), b = mix(-LH, LH, (j + 1) / J); m.quad(at(-LW, b), at(LW, b), at(LW, a), at(-LW, a), ink); m.quad(at(-LW, a, -0.03), at(LW, a, -0.03), at(LW, b, -0.03), at(-LW, b, -0.03), { ...T(0.8, { emis: 0.15 }), id: 234 }); }
  const cx = LW - 1.38, cz = LH - 1.85; if (D < 46) { const bar = (x0, x1, z, h) => m.quad(at(x0, z + h, 0.04), at(x1, z + h, 0.04), at(x1, z, 0.04), at(x0, z, 0.04), { ...NIGHT, id: 233 }); bar(-1.2, 1.2, -LH + 0.4, 0.2); for (let i = 0; i < 7; i++) { const z = -LH + 1.05 + i * 0.46; let x = -LW + 0.35; for (let k = 0; x < (i > 3 ? 0.1 : LW - 0.5); k++) { const l = 0.3 + 0.6 * roll(k, i + w.i * 7); bar(x, Math.min(LW - 0.35, x + l), z, 0.085); x += l + 0.14; } } bar(-LW + 0.35, -0.3, LH - 0.7, 0.05);
    m.push().move(...at(cx, cz, 0.05)).rotX(bend * Math.sin(Math.PI * cz / (2 * LH)) * Math.PI / (2 * LH)); m.stamp(part('палец' + w.i + w.flip, q => thumb(q, w)), { id: 233 }); m.pop(); }
  else m.poly(Array.from({ length: 8 }, (_, k) => { const a = -k / 8 * TAU; return at(cx + Math.cos(a) * 1, cz + Math.sin(a) * 1.4, 0.05); }).reverse(), { ...NIGHT, id: 233 });
}

// ── ДЫМ ── всё решает высота s над краем котла: внизу узор свит в жгут, к FUN расходится во всю ширину, выше FADE его разбирает ветер. Узор едет вверх сквозь это целиком
export const spread = s => mix(0.045, 1, smooth(s / S.FUN)) * (1 + 0.09 * cl((s - S.FUN) / 150));
// где точка узора: u — поперёк (уже в мере дыма), s — высота, t — часы, wd — ветер со знаком
export function drift(u, s, t, wd) {
  const k = smooth(s / 40), f = (1 - smooth(s / (S.FUN * 0.9))) * 2.5, w = u * spread(s), d = wd * 30 * Math.pow(cl(s / 150, 0, 1.5), 1.8);
  return [w * Math.cos(f) + 3.2 * k * Math.sin(s * 0.036 - t * 0.5 + 0.6) + 1.1 * smooth(s / 16) * Math.sin(s * 0.1 - t * 1.15) + d, w * Math.sin(f) + k * (5.2 * Math.sin(u * 0.05 + s * 0.035 - t * 0.45) + 1.9 * Math.sin(u * 0.13 - s * 0.06 + t * 0.6)) + d * 0.2];
}
export const gone = (s, wd, wet = 0) => cl((s - S.FADE + 34 * Math.abs(wd) + 110 * wet) / (S.TOP - S.FADE));
// круг: лист дрожит, летит, дошёл; дым от него живёт сам. up — чьи пальцы в воздухе и сколько секунд. В дождь новый лист не уйдёт, а поднявшийся дым дождь прибьёт. hush — странник у стены памяти: лист не
// уйдёт тоже, а дым разойдётся весь, и обратно не соберётся (off — сколько его уже разошлось)
export const kettleNew = () => ({ n: 40, tau: 9.4, clock: 0, wet: 0, hush: 0, up: [{ n: 40, t: 9.4 - LAND - S.LAG, off: 0 }, { n: 39, t: 9.4 - LAND - S.LAG + S.PER, off: 0 }] });
export function kettleStep(K, dt, wet = false, hush = false) {
  const ev = [], was = K.tau, cross = t => was < t && K.tau >= t; K.clock += dt; K.wet = cl(K.wet + (wet ? dt : -dt) / 3); K.hush = cl(K.hush + (hush ? dt : -dt) / 2.4); K.hold = (wet || hush) && K.tau < S.LEAVE * 0.7; if (!K.hold) K.tau += dt; if (cross(S.LEAVE)) ev.push('leave'); if (cross(LAND)) ev.push('land'); for (const q of K.up) { q.t += dt; q.off = Math.max(q.off, K.hush); } if (cross(LAND + S.LAG)) { K.up.push({ n: K.n, t: 0, off: K.hush }); ev.push('puff'); }
  K.up = K.up.filter(q => q.t * S.V - RIDGE.H * S.SC < S.TOP && q.off < 1); if (K.tau >= S.PER) { K.tau -= S.PER; K.n++; } return ev;
}
// стоит ли странник у стены памяти (x, z — в мерах вещи)
export const atWall = (x, z) => Math.hypot(x - KT.WALL[0] + KT.AT[0], z - KT.WALL[1] + KT.AT[1]) < KT.HUSH;
const B = { X: new Float64Array(256), Y: new Float64Array(256), Z: new Float64Array(256), W: new Float64Array(256), O: new Uint8Array(256) };
export function print(m, n, top, clock, wd, E, fine = 1, wet = 0, off = 0) {
  const w = whose(n), L = ridges(w.i), ex = E.x - MOUTH[0], ey = (E.y ?? 21) - MOUTH[1], ez = E.z - MOUTH[2], { X, Y, Z, W, O } = B, ids = [m.id(), m.id(), m.id()]; for (let l = 0; l < L.length; l++) { const q = L[l], N = q.length / 2; if (fine > 1 && N < 4) continue; let c = 0;
    for (let j = 0; j < N; j += j + fine < N || j === N - 1 ? fine : N - 1 - j) { const v = q[2 * j + 1], s = top - (RIDGE.H - v) * S.SC; if (s < 0 || s > S.TOP) { if (c) O[c - 1] = 0; continue; } const u = w.flip * q[2 * j] * S.SC, f = Math.max(off, gone(s, wd, wet)), [x, z] = drift(u, s, clock, wd), a = 17 * f * f, h = roll(l * 7 + (j >> 1), n + 3); X[c] = x + a * Math.sin(u * 0.2 + v * 0.06 + clock * 0.55 + n); Y[c] = s + a * 0.5 * Math.cos(u * 0.16 - v * 0.12 + clock * 0.45); Z[c] = z + a * 0.6 * Math.sin(v * 0.15 - clock * 0.5);
      const D = Math.hypot(X[c] - ex, Y[c] - ey, Z[c] - ez), end = Math.min(1, 0.45 + 0.3 * Math.min(j, N - 1 - j)); W[c] = Math.max((1.3 + 0.34 * Math.sin(j * 0.4 + l * 1.7)) * mix(0.34, 1, spread(s)) * (1 - 0.6 * f) * end, D * 0.0029 * (1 - 0.35 * f)) / 2; O[c] = h > f * 1.12 - 0.06 && N - 1 !== j ? 1 : 0; c++; if (c > 250) break; }
    // лента к глазу: ширина — поперёк хода и поперёк взгляда; соседние куски делят край
    let was = -1; const st = m.st8({ ...BONE, id: ids[l % 3] }); for (let j = 0; j < c; j++) { const a = j ? j - 1 : 0, b = j < c - 1 ? j + 1 : j, dx = X[b] - X[a], dy = Y[b] - Y[a], dz = Z[b] - Z[a], vx = X[j] - ex, vy = Y[j] - ey, vz = Z[j] - ez; let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const len = Math.hypot(nx, ny, nz) || 1, k = W[j] / len; nx *= k; ny *= k; nz *= k; const i = m.vert(m.V(X[j] - nx, Y[j] - ny, Z[j] - nz), FACE, st); m.vert(m.V(X[j] + nx, Y[j] + ny, Z[j] + nz), FACE, st); if (was >= 0) m.i.push(was, i, i + 1, was, i + 1, was + 1); was = O[j] ? i : -1; } }
}
const FACE = [0, 1, 0];
// сам дым меж гребнями: ночь по очерку узора, на волос дальше линий от глаза, — чтобы дом за ним не просвечивал. Контура у него нет (свой свет у грани-земли, render.js), против ночного неба он не виден; ветер рвёт
// его теми же клочьями. Своей моделью: тени не бросает. Рисует то, что в этом кадре нарисовал liveKettle (AIRED)
const SMOG = { tone: 0, code: C.GROUND, emis: 0.0012, id: 251 }, AIRED = { tk: null };
export function veil(m, n, top, clock, wd, E, fine = 1, wet = 0, off = 0) {
  const ex = E.x - MOUTH[0], ey = (E.y ?? 21) - MOUTH[1], ez = E.z - MOUTH[2], J = fine > 1 ? 13 : 24, K = fine > 1 ? 4 : 8, G = []; for (let j = 0; j <= J; j++) { const v = mix(-0.5, 101, j / J), s = top - (RIDGE.H - v) * S.SC; if (s < 0 || s > S.TOP) { G.push(null); continue; } const f = Math.max(off, gone(s, wd, wet)), h = halfAt(v) * S.SC, a = 17 * f * f, R = []; for (let k = 0; k <= K; k++) { const u = mix(-h, h, k / K), [x, z] = drift(u, s, clock, wd), X = x + a * Math.sin(u * 0.2 + v * 0.06 + clock * 0.55 + n), Y = s + a * 0.5 * Math.cos(u * 0.16 - v * 0.12 + clock * 0.45), Z = z + a * 0.6 * Math.sin(v * 0.15 - clock * 0.5), D = Math.hypot(X - ex, Y - ey, Z - ez) || 1, q = 1 + Math.min(3, 0.2 * D) / D; R.push([ex + (X - ex) * q, ey + (Y - ey) * q, ez + (Z - ez) * q]); } G.push({ R, f }); }
  for (let j = 0; j < J; j++) { const A = G[j], B = G[j + 1]; if (A && B) for (let k = 0; k < K; k++) if (roll(j * 13 + k, n + 7) > Math.max(A.f, B.f) * 1.12 - 0.06) m.quad(A.R[k], A.R[k + 1], B.R[k + 1], B.R[k], SMOG); }
}
export function veilKettle(m, tk, calm, g, E) { if (AIRED.tk !== tk || !E || E.hot) return; const { K, wd, fine } = AIRED; m.push().move(...MOUTH); for (const q of K.up) veil(m, q.n, q.t * S.V, K.clock, wd, E, fine, K.wet, q.off); m.pop(); }

// ── ОГОНЬ ── языки над краем; surge 0…1 — лист дошёл
function flames(m, tk, q, D) {
  const n = D < 90 ? 7 : D < 300 ? 5 : 3, N = D < 90 ? 6 : 4, J = D < 90 ? 6 : 4, ink = { ...FIRE, id: m.id() }; for (let k = 0; k < n; k++) { const a = k * 2.4, r = k ? 3.2 : 0, h = (k ? 4.6 + 2.6 * roll(k, 51) : 8.4) * (0.62 + 0.9 * q) * (0.82 + 0.13 * Math.sin(tk * 0.09 + k * 2) + 0.08 * Math.sin(tk * 0.23 + k * 5)), w = (k ? 1.5 : 2.5) * (0.85 + 0.35 * q), R = []; for (let j = 0; j <= J; j++) { const u = j / J, p = Math.max(0.03, w * (0.7 + 1.1 * u) * (1 - u) ** 0.85), dx = Math.sin(u * 4.2 - tk * 0.11 + k * 1.9) * 1.1 * u, dz = Math.cos(u * 3.7 - tk * 0.09 + k * 2.7) * 1.1 * u; R.push(Array.from({ length: N }, (_, i) => { const b = i / N * TAU; return [Math.sin(a) * r + dx + Math.sin(b) * p, -2.6 + h * u, Math.cos(a) * r + dz + Math.cos(b) * p]; })); } m.loft(R, ink); }
  m.poly(Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU; return [Math.sin(a) * 5, -2, Math.cos(a) * 5]; }), ink);
}
export const surgeAt = tau => { const t = tau - LAND + 0.05; return t < 0 ? 0 : (1 - Math.exp(-t / 0.22)) * Math.exp(-t / 1.9); };
// лист в пути: 0…1 от стопки до огня
export function flight(u) { const A = pileTop(), Q = [MOUTH[0], MOUTH[1] + 7.5, MOUTH[2]], M = [mix(A[0], Q[0], 0.42), Math.max(A[1], Q[1]) + 13, 3.4], k = cl(u / 0.8), e = k * k * (3 - 2 * k), d = smooth((u - 0.8) / 0.2), p = [0, 1, 2].map(i => A[i] * (1 - e) * (1 - e) + 2 * M[i] * e * (1 - e) + Q[i] * e * e); p[1] -= 14.5 * d; return { p, yaw: -Math.PI / 2 + 1.7 * smooth(u), pitch: 1.35 * smooth((u - 0.5) / 0.42) + 0.34 * Math.sin(u * 15) * Math.sin(Math.PI * cl(u / 0.85)), roll: 0.4 * Math.sin(u * 11 + 0.6) * Math.sin(Math.PI * cl(u / 0.9)), bend: 0.75 * Math.sin(u * 13) * Math.sin(Math.PI * u) }; }

const WHOOMP = [1.1, b => b.hiss(1, u => 70 + 60 * u, u => 900 - 520 * u, 1.05, 0, 0.1, 1.7, 26).grit(0.35, 26, 700, 3200, 1.1, 0.7, 0.06)], POP = [0.1, b => b.grit(1, 3, 900, 4200, 1.1, 0.05).hit(0.4, [[420, 0.6, 0.006], [1150, 0.5, 0.004]], 0.7)], FLAP = [0.5, b => { for (const [t, a] of [[0, 0.7], [0.11, 1], [0.24, 0.8], [0.36, 0.5]]) b.hiss(a, 500, 4200, 0.09, t, 0.3, 1.5).grit(a * 0.6, 26, 1400, 5600, 0.35, 0.06, t); }], BURN = [2.3, b => b.hiss(1, 60, 420, 2.25, 0, 0.45, 1, 11).hiss(0.3, 500, 1800, 2.25, 0, 0.5, 1, 17)];
export function liveKettle(m, tk, E, g, mem) {
  const t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.15), K = mem.K ||= kettleNew(); mem.t = t; const D = Math.hypot(E.x - KT.POT[0], E.z - KT.POT[1]), ev = dt ? kettleStep(K, dt, AIR.rain > 0.2, atWall(E.x, E.z)) : []; mem.w = mix(mem.w ?? (E.wind || 0), (E.wind || 0) * (E.calm ? 0.5 : 1), 1 - Math.exp(-dt * 0.4)); mem.s = mix(mem.s ?? Math.sign(E.wx || 1), Math.sign(E.wx || 1), 1 - Math.exp(-dt * 0.25));
  LAMP.k = 0.92 * (1 - 0.6 * K.hush); if (D > 1700) return; const { n, tau } = K, wd = mem.w * mem.s, fine = D > 640 ? 2 : 1, low = Math.max(K.wet * 0.08, K.hush * 0.36); Object.assign(AIRED, { tk, K, wd, fine }); m.push().move(...MOUTH); flames(m, tk, surgeAt(tau) * (1 - Math.max(K.wet, K.hush)) - low, D); for (const q of K.up) print(m, q.n, q.t * S.V, K.clock, wd, E, fine, K.wet, q.off); m.pop();
  // стопка: верхний лист дрожит — и уходит; отогнулся — под ним уже виден следующий, с другим пальцем
  const near = Math.hypot(E.x - KT.PILE[0], E.z - KT.PILE[1]), a = tau < S.LEAVE && !K.hold ? smooth(tau / S.LEAVE) : 0; m.push().move(...pileTop()).rotY(-Math.PI / 2); if (a > 0.05) { m.push().move(0, -0.06, 0); leaf(m, whose(n + 1), near, 0); m.pop(); } if (a > 0) m.move(0, 0.05 * Math.min(1, a * 20), -LH).rotX(-(0.03 + 0.42 * a * a * (0.62 + 0.38 * Math.sin(tk * (E.calm ? 0.12 : 0.27))))).move(0, 0, LH); leaf(m, whose(tau < S.LEAVE ? n : n + 1), near, 0.4 * a); m.pop();
  if (tau >= S.LEAVE && tau < LAND) { const f = flight((tau - S.LEAVE) / S.FLY); m.push().move(...f.p).rotY(f.yaw).rotX(f.pitch).rotZ(f.roll); leaf(m, whose(n), near, f.bend); m.pop(); }
  // ── слышно ──
  const loud = 1 - K.hush; if (!dt || D > 260 || loud < 0.05) return; for (const e of ev) if (e === 'leave') sound(E, 'kt-flap', FLAP, ...KT.PILE, { lv: 0.034, rate: 0.95 + 0.1 * roll(n, 21) }); else if (e === 'land') sound(E, 'kt-whoomp', WHOOMP, ...KT.POT, { lv: 0.06, rate: 0.94 + 0.1 * roll(n, 22) });
  if ((mem.b = (mem.b ?? 0) - dt) <= 0) { mem.b = 1.5; sound(E, 'kt-burn', BURN, ...KT.POT, { lv: 0.05 * (1 - 0.6 * K.wet) * loud }); } if ((mem.p = (mem.p ?? 0) - dt) <= 0) { const k = mem.pn = (mem.pn || 0) + 1; mem.p = 0.12 + 0.7 * roll(k, 23) ** 2; sound(E, 'kt-pop', POP, ...KT.POT, { lv: (0.03 + 0.07 * roll(k, 24) ** 3) * loud, rate: 0.8 + 0.5 * roll(k, 25) }); }
}

// упор котла — там, где он ляжет: пока стоит помост, не подойти и так
const [X0, X1] = KT.X, [Z0, Z1] = KT.Z;
export const ROWS = [
  ['path_kettle', KT.AT, { stone: true }, buildIron, 1, [0, 0], [[...KT.LYING, 9.6]], [-60, 60, -52, 52], { view: [215, 13], flow: flowIron, own: d => { far = d; const F = passed(); return F > WHEN.DECK + 60 ? 1e9 : d < 700 ? 0 : 8; } }],
  ['path_kettle_stage', KT.AT, { of: 'path_kettle' }, buildStage, 1, [0, 0], [[X0 - 3.4, X1 + 3.4, Z0 - 2.6, Z1 + 2.6]], null, { live: liveKettle, lives: [], glow: { build: veilKettle, every: d => (d < 1800 ? 0 : 60) }, lamps: [{ x: LAMP.x, y: LAMP.y, z: LAMP.z, r: 98, k: LAMP.k, breath: 0.1, flicker: 0.12, ph: 0.2, at: () => LAMP, stop: p => p }] }],
];
export const KEYS = [];
