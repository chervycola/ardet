// ═══════════════════════════════════════
// ПОГОДА · БУМАГА И КРАЙ — купон подписки, сухой круг акта, перевозчик и рыба в сухом русле, промерная рейка (свод — skythings.js; прочее из той же мысли — на своих местах: зонт — scraps_c.js, мокрый лист —
// wetsheet.js, строка описи — opisform.js, дело купона — deeds.js). Каждая делает ровно то, что о ней сказано: слова — в утверждённых текстах, здесь — только исполнение.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { AIR } from './skyair.js';
import { setType } from './type.js';
import { write, stroke, patch } from './scrapkit.js';
import { sound } from './roadkit.js';
import { PAPERS, fmt } from '../src/content/clauses.js';
import { TOWN } from '../src/world/disc.js';

const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sm = k => { k = cl(k); return k * k * (3 - 2 * k); };
const roll = (a, b = 0) => { const s = Math.sin(a * 91.7 + b * 217.3) * 24634.6345; return s - Math.floor(s); };
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), own = (m, o) => ({ ...o, id: m.id() }), BONE = { tone: 1, code: C.BONE, emis: 0 }, INK = { tone: 0, code: C.NIGHT, emis: 0 };

// ── КУПОН ПОДПИСКИ «ДЕЙЛИ-ПОРТИК» ── кольцо 8, юг. «У киоска — стойка с купонами подписки. Купон с отрывным корешком; пять пунктов одним кеглем» (src/content/clauses.js:101). Стоики получили имя от портика —
// и стойка им и стоит: рекламный портик из пластика, спереди колонны и фронтон, сзади щит на подпорке. В тимпане, где у здания год, — число из подвала бумаги: «Купонов оторвано: 96 409». Оторвал корешок —
// число перекинулось; сжёг — не убыло. На верхнем купоне после первого — «корешок оторван; осталась перфорация»: под ним ждёт следующий
export const STAND = { W: 9.2, COL: 7, Y0: 2.2, Y1: 20.4, ARCH: 23.2, TOP: 28.6, Z: 1.5, RIP: 0.42, GO: 0.95 };
const PLASTIC = T(0.9, { emis: 0.2 }), PLY = T(0.4), CP = { w: 8.4, h: 12.8, cut: -3.3 };
// купон висит на планке: начало — середина его верха; turn — сдвинут веером
const hung = (m, turn, z, f) => { m.push().move(0, 18.9, z).rotX(-0.03).rotZ(turn).move(0, -CP.h / 2, 0); f(); m.pop(); };
const flat = (x, y, up = 0) => [x, y, up];
// корешок: полоска под перфорацией; own — его слово. k — на сколько он ещё держится (0 — висит, 1 — оторван): рвут слева направо
function stub(m, wave = 0) {
  const y0 = -CP.h / 2, y1 = CP.cut, w = CP.w / 2, id = m.id(), on = (x, y, up = 0) => [x, y, wave * ((y1 - y) / (y1 - y0)) ** 2 + up], N = 3;
  for (let i = 0; i < N; i++) { const a = mix(y1, y0, i / N), b = mix(y1, y0, (i + 1) / N); m.quad(on(-w, b), on(w, b), on(w, a), on(-w, a), { ...BONE, id }); m.quad(on(w, b, -0.02), on(-w, b, -0.02), on(-w, a, -0.02), on(w, a, -0.02), { ...BONE, id }); }
  const t = own(m, INK); setType(m, on, PAPERS.portik.acc, t, { face: 'poster', h: 1.1, x: 0, y: y0 + 1.05, align: 'c', n: 0.05 }); return on;
}
// перфорация: ряд чёрточек; torn — корешка нет, край зубцами
function perf(m, torn) {
  const w = CP.w / 2, n = 13, t = own(m, INK);
  // ножницы у начала черты: режут по ней (знак — из подписи дела, «✂ ОТОРВАТЬ КУПОН»)
  { const X = -w + 0.72, Y = CP.cut, on = (x, y, up = 0.06) => [X + x, Y + y, up]; for (const q of [-1, 1]) { stroke(m, on, [[-0.16, q * 0.2], [0.62, -q * 0.16]], 0.1, t, 0.06); stroke(m, on, Array.from({ length: 8 }, (_, i) => [-0.32 + 0.19 * Math.cos(i / 7 * TAU), q * 0.26 + 0.19 * Math.sin(i / 7 * TAU)]), 0.08, t, 0.06); } }
  if (!torn) { for (let i = 3; i < n; i++) { const x = mix(-w, w, (i + 0.5) / n); m.quad([x - 0.17, CP.cut - 0.05, 0.05], [x + 0.17, CP.cut - 0.05, 0.05], [x + 0.17, CP.cut + 0.05, 0.05], [x - 0.17, CP.cut + 0.05, 0.05], t); } return; }
  const id = m.id(); for (let i = 0; i < n; i++) { const a = mix(-w, w, i / n), b = mix(-w, w, (i + 1) / n), d = 0.16 + 0.2 * roll(i, 3); m.tri([a, CP.cut + 0.01, 0], [mix(a, b, 0.5), CP.cut - d, 0.03], [b, CP.cut + 0.01, 0], { ...BONE, id }); }
}
// тело купона: «Купон подписки», пять пунктов одним кеглем — строками по длине настоящих слов
function body(m, print) {
  const w = CP.w / 2, y0 = CP.cut, y1 = CP.h / 2; m.quad([-w, y0, 0], [w, y0, 0], [w, y1, 0], [-w, y1, 0], own(m, BONE)); if (!print) return;
  const t = own(m, INK), on = Object.assign((x, y, up = 0.05) => [x, y, up], { w: CP.w, h: CP.h }); setType(m, flat, 'Купон подписки', t, { face: 'poster', h: 1, x: 0, y: y1 - 2.35, align: 'c', fit: CP.w - 1.3, n: 0.05 }); patch(m, on, -w + 0.5, y1 - 2.9, w - 0.5, y1 - 2.76, t);
  write(m, on, { text: PAPERS.portik.clauses.map((s, i) => `${i + 1} ${s}`).join('\n'), ink: 'print', size: 0.3, lead: 0.42, left: -w + 0.5, right: w - 0.5, top: y1 - 3.45, bottom: y0 + 0.25, id: t.id });
}
export function buildStand(m, g, o = {}) {
  const S = STAND, f = o.face ?? 0, c = Math.cos(f), s = Math.sin(f), G = (x, z) => g(x * c + z * s, z * c - x * s), y0 = g(0, 0), lo = Math.min(0, ...[[-9.6, -5], [9.6, -5], [9.6, 5.4], [-9.6, 5.4]].map(([x, z]) => G(x, z) - y0)) - 1;
  m.push().move(0, y0, 0).rotY(f);
  // три ступени, две колонны с каннелюрами, архитрав, фронтон — литой пластик; всё это — лицо
  for (const [w, a, b, z0, z1] of [[9.8, lo, 0.8, -2.6, 5.4], [9.1, 0.8, 1.5, -2.6, 4.7], [8.5, 1.5, S.Y0, -2.6, 4]]) m.box(-w, a, z0, w, b, z1, PLASTIC);
  for (const x of [-S.COL, S.COL]) { m.push().move(x, S.Y0, S.Z); const id = m.id(), dark = T(0.52, { emis: 0.08, id }), lit = { ...PLASTIC, id }; m.lathe([[1.45, 0], [1.45, 0.45], [1.16, 0.8], [0.98, 16.6], [1.12, 16.9], [1.5, 17.5]], 12, { ...PLASTIC, inks: k => (k % 2 ? dark : lit) }); m.box(-1.6, 17.5, -1.6, 1.6, 18.2, 1.6, PLASTIC); m.pop(); }
  m.box(-S.W, S.Y1, -0.9, S.W, S.ARCH, 3.1, own(m, PLASTIC)); m.box(-S.W - 0.6, S.ARCH, -0.9, S.W + 0.6, S.ARCH + 0.6, 3.8, PLASTIC);
  setType(m, (x, y, n) => [x, y, 3.1 + n], 'ДЕЙЛИ-ПОРТИК', own(m, INK), { face: 'poster', h: 1.62, x: 0, y: S.Y1 + 0.62, align: 'c', track: 0.16, n: 0.06 });
  { const y1 = S.ARCH + 0.6, w = S.W + 0.6, H = S.TOP - y1, id = m.id(), k = 0.82, zt = 2.1; m.poly([[-w, y1, zt], [w, y1, zt], [0, S.TOP, zt]], own(m, INK));                                       // тимпан — в тени карниза, число светлое
    for (const q of [-1, 1]) { const A = [q * w, y1, 0], B = [0, S.TOP, 0], a = [q * (w - 2.4), y1, 0], b = [0, y1 + H * k - 0.2, 0], P = (p, z) => [p[0], p[1], z], Q = q > 0 ? [A, B, b, a] : [a, b, B, A]; m.poly(Q.map(p => P(p, 3.8)), { ...PLASTIC, id }); const top = q > 0 ? [P(A, 3.8), P(A, -0.9), P(B, -0.9), P(B, 3.8)] : [P(A, -0.9), P(A, 3.8), P(B, 3.8), P(B, -0.9)]; m.poly(top, own(m, T(0.96, { emis: 0.2 }))); const in4 = q > 0 ? [P(b, 3.8), P(b, zt), P(a, zt), P(a, 3.8)] : [P(a, 3.8), P(a, zt), P(b, zt), P(b, 3.8)]; m.poly(in4, T(0.45, { id })); } }
  // щит и пачка на планке: веером — следующие
  m.box(-5.7, S.Y0, -0.9, 5.7, S.Y1, -0.3, { ...T(0.2), skip: 'b' }); for (const [a, z] of [[-0.085, -0.2], [0.07, -0.12]]) hung(m, a, z, () => { body(m, false); stub(m); }); hung(m, 0, 0, () => body(m, true));
  m.box(-4.7, 18.2, 0.02, 4.7, 19.4, 0.55, T(0.32)); for (const x of [-3.9, 3.9]) m.box(x - 0.24, 18.56, 0.55, x + 0.24, 19.04, 0.66, own(m, BONE));
  // изнанка: фанера, рейки, подпорка на земле — портик плоский
  m.poly([[S.W, S.Y0, -0.92], [-S.W, S.Y0, -0.92], [-S.W, S.ARCH + 0.6, -0.92], [0, S.TOP, -0.92], [S.W, S.ARCH + 0.6, -0.92]], own(m, PLY)); for (const x of [-5.2, 5.2]) m.box(x - 0.55, S.Y0, -1.7, x + 0.55, S.ARCH, -0.92, T(0.26)); m.box(-5.2, 15.2, -1.9, 5.2, 16.2, -1.2, T(0.3));
  { const yb = G(0, -10) - y0; m.tube([[0, 15.6, -1.7], [0, yb, -10]], 0.5, 4, own(m, T(0.24))); m.tube([[0, yb + 0.5, -9.8], [0, 1.4, -2.4]], 0.36, 4, own(m, T(0.24))); }
  m.pop(); return m;
}
// живое: корешок верхнего купона дрожит на ветру; оторвали — рвётся по перфорации слева направо и уходит к тому, кто оторвал; число в тимпане перекидывается, как в отрывном табло. Дальше — зубцы и корешок следующего
export function liveStand(m, tk, E, g) {
  const S = STAND, f = E.face || 0, c = Math.cos(f), s = Math.sin(f), n = Math.max(0, E.done || 0), t = E.deed ?? 1e9, d = Math.hypot(E.x, E.z), near = d < 130, ripping = n > 0 && t < S.GO; if (d > 420) return m;
  m.push().move(0, g(0, 0), 0).rotY(f);
  // число: пока карточка летит, видно прежнее
  { const u = ripping ? cl((t - 0.3) / 0.4) : 1, N = n > 0 && u < 0.5 ? n - 1 : n, k = Math.abs(1 - 2 * u), y = S.ARCH + 1.25, h = 1.75; if (near || d < 260) setType(m, (x, v, q) => [x, y + h / 2 + (v - h / 2) * Math.max(0.06, k), 2.1 + q], fmt(PAPERS.portik.base + N).replace(/\u00a0/g, ' '), own(m, BONE), { face: 'poster', h, x: 0, y: 0, align: 'c', track: 0.06, n: 0.06 }); }
  if (near) {
    const torn = n > 0, wave = E.calm ? 0.12 : 0.12 + (0.1 + 0.9 * (E.wind || 0)) * (0.55 + 0.45 * Math.sin(tk * 0.052)) * (0.7 + 0.3 * Math.sin(tk * 0.17 + 1));
    if (!torn) hung(m, 0, 0.02, () => { perf(m, false); stub(m, wave); });
    else hung(m, 0, 0.02, () => perf(m, !(n === 1 && t < S.RIP)));
    if (ripping) {                                                                     // рвётся: левый край отходит первым, правый держит; оторвался — к руке
      const u = cl(t / S.RIP), v = cl((t - S.RIP) / (S.GO - S.RIP)), ex = E.x * c - E.z * s, ez = E.x * s + E.z * c, ey = E.y - 5 - g(0, 0), k = v * v;
      m.push().move(mix(0, ex, 0.7 * k), 18.9 - CP.h / 2 + mix(0, ey - 12, 0.7 * k), 0.12 + mix(0, ez, 0.7 * k)).move(CP.w / 2, CP.cut, 0).rotZ(-0.34 * sm(u) - 1.2 * v).rotX(-0.5 * sm(u) - 0.8 * v).scale(1 - 0.55 * k).move(-CP.w / 2, -CP.cut, 0); stub(m, 0.5 * u); m.pop();
    }
  }
  m.pop(); return m;
}

// за городком вещь смотрит на городок (main.js faceOf); с другой стороны у неё оборот
const faceAt = (x, y) => Math.atan2((TOWN.x0 + TOWN.x1) / 2 - x, (TOWN.y0 + TOWN.y1) / 2 - y), at = faceAt(17298, 20847), off = (x, z) => [x * Math.cos(at) + z * Math.sin(at), z * Math.cos(at) - x * Math.sin(at)];
const BUILDS = [
  ['lc_portik', buildStand, 1, [0, 0], [[...off(-6.6, 1), 4.6], [...off(0, 0.6), 4.2], [...off(6.6, 1), 4.6]], [-11, 11, -11, 11], { live: liveStand, back: at + Math.PI, view: [40, 0] }],
];

// ── АКТ МЕТЕООБЕСПЕЧЕНИЯ ── записка cv_акт_метеообеспечения (scraps_c.js): «Над площадью — ясно, по плану. Облачность встречена на подступах» (src/content/cover_layer.js:58). Вокруг льёт, а над мешком с актом —
// сухой круг с ровным краем, шагов в пять: войдёшь — стоишь сухой. Крыши над ним нет. Мешок после огня остаётся — остаётся и круг
const DRY = { 'cv_акт_метеообеспечения': [52] };

// ── ПЕРЕВОЗЧИК В СУХОМ РУСЛЕ ── folk_ferryman, кольцо 9, юг. «Сухое русло. Плоскодонка на полозьях… Столбик „ПРИСТАНЬ“ — единственный предмет в пустом русле. Сходни поданы, хотя борт вровень с берегом: порядок»
// (src/content/folk_residents.js:20). Лодка — настоящая, с нутром: дождю есть куда литься, а перевозчику что вычерпывать. Фигура и её работа — figures.js folk_ferryman, распорядок — life.js.
// Оси лодки: x — вдоль русла (к корме, вниз по лощине), z — к северному берегу, откуда сходни; начало — на песке под её серединой
export const FERRY = { yaw: 2.917, L: 21, DECK: [15.4, 4.3], WELL: [2.4, 1.5], FLOOR: 1.5, BIN: [-6.5, 11] };
const HULL = [[-21, 3.5, 6, 4.2, 5.2], [-15.5, 1, 5.3, 5, 6.2], [-6, 1, 5, 5.2, 6.5], [6, 1, 5, 5.2, 6.5], [15.5, 1, 5.3, 5, 6.2], [21, 3.5, 6, 4.2, 5.2]];        // шпангоуты: x, днище, борт, полуширина внизу и вверху
export function buildFerry(m) {
  const W = t => T(t), out = own(m, W(0.3)), inn = own(m, W(0.17)), flo = own(m, W(0.24)), rim = own(m, W(0.5)), s2 = [-1, 1]; m.push().rotY(FERRY.yaw).rotZ(0.03);
  for (let j = 0; j + 1 < HULL.length; j++) { const [xa, ya, ga, ba, ta] = HULL[j], [xb, yb, gb, bb, tb] = HULL[j + 1];
    for (const q of s2) { const P = (a, b, c, d) => (q > 0 ? [a, b, c, d] : [b, a, d, c]);
      m.quad(...P([xa, ya, q * ba], [xb, yb, q * bb], [xb, gb, q * tb], [xa, ga, q * ta]), out); m.quad(...P([xb, yb + 0.5, q * (bb - 0.5)], [xa, ya + 0.5, q * (ba - 0.5)], [xa, ga, q * (ta - 0.75)], [xb, gb, q * (tb - 0.75)]), inn); m.quad(...P([xa, ga, q * ta], [xb, gb, q * tb], [xb, gb, q * (tb - 0.75)], [xa, ga, q * (ta - 0.75)]), rim); }
    m.quad([xa, ya + 0.5, ba - 0.5], [xb, yb + 0.5, bb - 0.5], [xb, yb + 0.5, -(bb - 0.5)], [xa, ya + 0.5, -(ba - 0.5)], flo); m.quad([xa, ya, -ba], [xb, yb, -bb], [xb, yb, bb], [xa, ya, ba], own(m, W(0.12))); }
  for (const q of s2) { const [x, y, g, b, t] = HULL[q < 0 ? 0 : HULL.length - 1], P = (a, z, c, d) => (q > 0 ? [a, z, c, d] : [z, a, d, c]); m.quad(...P([x, y, b], [x, y, -b], [x, g, -t], [x, g, t]), own(m, W(0.36))); m.quad(...P([x - q * 0.7, y + 0.4, -b], [x - q * 0.7, y + 0.4, b], [x - q * 0.7, g, t], [x - q * 0.7, g, -t]), inn); m.quad(...P([x, g, t], [x, g, -t], [x - q * 0.7, g, -t], [x - q * 0.7, g, t]), rim); }
  // доски борта — две строки; банка поперёк; помост на корме; полозья
  for (const q of s2) for (const y of [2.5, 3.8]) for (let j = 0; j + 1 < HULL.length; j++) { const z = i => { const [, yy, g, b, t] = HULL[i]; return mix(b, t, (y - yy) / (g - yy)) + 0.05; }; if (y < HULL[j][1] || y < HULL[j + 1][1]) continue; const a = [HULL[j][0], y, q * z(j)], b = [HULL[j + 1][0], y, q * z(j + 1)]; m.quad(...(q > 0 ? [a, b, [b[0], y + 0.16, b[2]], [a[0], y + 0.16, a[2]]] : [b, a, [a[0], y + 0.16, a[2]], [b[0], y + 0.16, b[2]]]), own(m, W(0.08))); }
  m.box(-9.4, 3.5, -5.9, -6.8, 4.1, 5.9, W(0.36)); m.box(11.4, 3.7, -5.6, 19.6, 4.3, 5.6, W(0.36)); for (const z of [-1.9, 1.9]) m.box(11.4, 4.3, z - 0.07, 19.6, 4.34, z + 0.07, W(0.1)); for (const q of s2) m.box(-15, -0.5, q * 3.6 - 0.6, 15, 1.05, q * 3.6 + 0.6, W(0.14));
  // столбик «ПРИСТАНЬ» и сходни: борт вровень с берегом, а доска подана
  m.push().move(-25.5, 0, 8.6).rotY(-0.12); m.tube([[0, -1.5, 0], [0.2, 15.2, 0]], 0.62, 5, own(m, W(0.24))); m.box(-6.2, 11.8, 0.5, 6.4, 15, 1, own(m, BONE)); setType(m, (x, y, n) => [x, y, 1 + n], 'ПРИСТАНЬ', own(m, INK), { face: 'sign', h: 1.75, x: 0.1, y: 12.5, align: 'c', track: 0.1, n: 0.05 }); for (const x of [-5.4, 5.6]) m.box(x - 0.16, 13.2, 1, x + 0.16, 13.5, 1.08, own(m, INK)); m.pop();
  m.push().move(-4.2, 0, 0); for (const q of s2) m.box(q * 1.45 - 1.3, 5.05, 5.6, q * 1.45 + 1.3, 5.5, 20.4, W(0.42)); for (let i = 0; i < 6; i++) m.box(-2.7, 5.5, 7.4 + i * 2.3, 2.7, 5.72, 7.75 + i * 2.3, W(0.2)); m.pop();
  m.pop(); return m;
}
// краска воды — как у луж земли (render.js): днём бумага, ночью серая, у подлинника — дневное небо
const waterOf = A => (A.blue ? { tone: 0.6, code: C.DAY, emis: 0 } : { tone: 0, code: C.GROUND, emis: A.night ? 0.6 : 1 });
// вода в лодке: сколько набралось — столько и лежит; банка и помост над ней. Черпают её с середины, а она не убывает: сверху льёт
export function ferryBilge(m, A, fill, tk) {
  if (!(fill > 0.05)) return m; const y = 1.5 + 1.25 * fill, z = 4.75 + 0.45 * fill, x0 = -16, x1 = 11.3, o = own(m, waterOf(A)); m.quad([x0, y, z], [x1, y, z], [x1, y, -z], [x0, y, -z], o);
  const d = A.drops > 0.004 ? Math.max(1, Math.round(5 * Math.sqrt(A.drops))) : 0, t = own(m, INK); for (let i = 0; i < d; i++) { const f = A.t / (0.8 + 0.4 * roll(i, 2)) + roll(i, 5) * 7, n = Math.floor(f), u = f - n, x = mix(x0 + 1.8, x1 - 1.8, roll(i * 7 + n, 3)), v = mix(-z + 1.8, z - 1.8, roll(i * 5 + n, 4)); annulus(m, x, y + 0.06, v, 0.3 + 1.3 * Math.sqrt(u), 0.2 * (1 - u) + 0.05, 10, t); }
  return m;
}
// круг на воде: плоское кольцо лёжа
function annulus(m, x, y, z, r, w, n, o, ok = null) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, P = (t, q) => [x + Math.sin(t) * q, y, z + Math.cos(t) * q], A = P(a, r), B = P(b, r); if (ok && !(ok(A[0], A[2]) && ok(B[0], B[2]))) continue; m.quad(P(a, r - w), A, B, P(b, r - w), o); } }

// ── ВОДА В РУСЛЕ ── «В дождь сухое русло реки Гераклита блестит, но вода СТОИТ и не течёт — река не согласилась войти дважды; прокат лодок не открывается» (src/content/world_cells.js, rain-copy). Русло у пристани —
// лощина: ниже лодки, за кормой, песок опускается на шесть единиц. Туда дождь и собирается: зеркало растёт от дна, к концу подходит к самой корме — и лодки не поднимает. Берег у воды — сама земля: где она выше
// уровня, там и край. Ни струи, ни ряби: блестит, и только круги от капель. Кончился дождь — уходит в песок
export const POND = { AT: [-47, -13], LOW: -5.8, HIGH: 0.35, RAYS: 40, FAR: 76 };
export const pondLevel = A => (A.rain > 0 || A.full > 0 ? sm((A.full || A.wet) / 0.6) : sm(A.wet));
// берег: от середины лощины в каждую сторону — до первой земли выше воды
export function pondShore(g, level) { const [cx, cz] = POND.AT; return Array.from({ length: POND.RAYS }, (_, i) => { const a = i / POND.RAYS * TAU, sx = Math.sin(a), sz = Math.cos(a); let r = 0; while (r < POND.FAR && g(cx + sx * (r + 2), cz + sz * (r + 2)) < level) r += 2; for (let j = 0, lo = r, hi = r + 2; j < 4; j++) { const v = (lo + hi) / 2; if (r < POND.FAR && g(cx + sx * v, cz + sz * v) < level) lo = r = v; else hi = v; } return r; }); }
export function livePond(m, tk, A, o, mem) {
  const d = Math.hypot(o.x - POND.AT[0], o.z - POND.AT[1]); if (d > 460) return m; const [cx, cz] = POND.AT, dt = mem.t === undefined ? 1e3 : Math.max(0, (tk - mem.t) / 60); mem.t = tk;
  const want = pondLevel(A); mem.fill = mem.fill === undefined ? want : mem.fill + cl(want - mem.fill, -dt / 9, dt / 9); if (!(mem.fill > 0.03)) return m;
  const y = Math.round(mix(POND.LOW, POND.HIGH, mem.fill) * 20) / 20; if (mem.y !== y) { mem.y = y; mem.R = pondShore(o.g, y); }
  const R = mem.R, N = R.length, P = (i, k, up = 0) => { const a = i / N * TAU, r = R[(i + N) % N] * k; return [cx + Math.sin(a) * r, y + up, cz + Math.cos(a) * r]; }; if (Math.max(...R) < 3) return m;
  const o1 = own(m, waterOf(A)); for (let i = 0; i < N; i++) m.tri([cx, y, cz], P(i, 1), P(i + 1, 1), o1);
  // мокрый берег: тёмная кромка снаружи — земля вокруг воды темнее
  const rim = own(m, INK); for (let i = 0; i < N; i++) m.quad(P(i, 1, 0.02), [P(i, 1)[0] + Math.sin(i / N * TAU) * 0.7, y + 0.02, P(i, 1)[2] + Math.cos(i / N * TAU) * 0.7], [P(i + 1, 1)[0] + Math.sin((i + 1) / N * TAU) * 0.7, y + 0.02, P(i + 1, 1)[2] + Math.cos((i + 1) / N * TAU) * 0.7], P(i + 1, 1, 0.02), rim);
  if (d > 240) return m;
  // блеск: короткие неподвижные чёрточки поперёк взгляда; круги — где упала капля
  const shore = (x, z) => { const a = Math.atan2(x - cx, z - cz), f = ((a / TAU % 1) + 1) % 1 * N, i = Math.floor(f) % N; return Math.hypot(x - cx, z - cz) < mix(R[i], R[(i + 1) % N], f - Math.floor(f)) - 0.4; }, ink = own(m, INK);
  if (!A.blue) for (let i = 0; i < 16; i++) { const a = roll(i, 21) * TAU, r = Math.sqrt(roll(i, 22)) * 60, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r * 0.6, w = 1.4 + 2.6 * roll(i, 23); if (shore(x - w, z) && shore(x + w, z)) m.quad([x - w, y + 0.03, z + 0.07], [x + w, y + 0.03, z + 0.07], [x + w * 0.8, y + 0.03, z - 0.07], [x - w * 0.8, y + 0.03, z - 0.07], ink); }
  const n = A.drops > 0.004 ? Math.max(1, Math.round((A.calm ? 6 : 14) * Math.sqrt(A.drops))) : 0; for (let i = 0; i < n; i++) { const f = A.t / (0.9 + 0.5 * roll(i, 31)) + roll(i, 32) * 11, k = Math.floor(f), u = f - k, a = roll(i * 7 + k, 33) * TAU, q = Math.sqrt(roll(i * 5 + k, 34)), j = Math.floor(a / TAU * N) % N, x = cx + Math.sin(a) * R[j] * q * 0.94, z = cz + Math.cos(a) * R[j] * q * 0.94; annulus(m, x, y + 0.05, z, 0.3 + 2.6 * Math.sqrt(u), 0.34 * (1 - u) + 0.06, 12, ink, shore); }
  return m;
}

// ── РЫБА ПОСЛЕ ЛИВНЯ ── Йоро, Гондурас, «lluvia de peces»: после сильного ливня на земле находят живую серебристую рыбу, а как она падает, не видел никто — в такую грозу из дома не выходят. Здесь так же: дождь
// кончился, а странник переждал его под крышей (weather.js: AIR.fish — эти сутки), — на песке у русла лежит одна. Живая: раз в несколько секунд бьётся. К ночи её нет: собрали. Простоял под небом — песок пустой.
// Правило нигде не сказано. На глазах не появляется и не пропадает
const FISH_L = [[-3.2, 0.1, 0.1], [-2.9, 0.42, 0.2], [-2, 0.86, 0.4], [-0.8, 1.06, 0.5], [0.5, 0.96, 0.46], [1.7, 0.6, 0.3], [2.5, 0.28, 0.16], [2.8, 0.3, 0.1]];     // длина, полувысота (лежит на боку — это ширина), полутолщина
export const FISH = { EVERY: 4.4, FLIP: 0.62, NIGHT: 0.52 };
export const fishDue = (A, phase) => A.fish !== null && A.fish === A.day && !(phase >= FISH.NIGHT);
// удар номер n: когда в своём круге, куда лёг после
const flipAt = n => ({ at: 0.6 + 2.6 * roll(n, 41), yaw: 2.4 * (roll(n, 42) - 0.5), x: 3 * (roll(n, 43) - 0.5), z: 2.4 * (roll(n, 44) - 0.5), side: roll(n, 45) < 0.5 ? 0 : 1 });
export function fishPose(t, calm = false) {
  const n = Math.floor(t / FISH.EVERY), q = flipAt(n), p = flipAt(n - 1), u = (t - n * FISH.EVERY - q.at) / FISH.FLIP, k = calm ? (u > 0 ? 1 : 0) : sm(u), on = !calm && u > 0 && u < 1;
  return { n, on, u, x: mix(p.x, q.x, k), z: mix(p.z, q.z, k), yaw: mix(p.yaw, q.yaw, k), hop: on ? 2.5 * Math.sin(Math.PI * u) : 0, roll: on ? Math.sin(Math.PI * u) * (q.side ? 2.2 : -2.2) : 0, bend: on ? 1.15 * Math.sin(u * 15.7) * (1 - 0.6 * u) : 0.07 * Math.sin(t * 5.3) };
}
export function liveFish(m, tk, E, g, mem) {
  const want = fishDue(AIR, E.phase ?? 0), d = Math.hypot(E.x, E.z), a = E.yaw || 0, seen = d < 300 && (Math.sin(a) * E.x - Math.cos(a) * E.z) / (d || 1) > 0.5;       // взгляд — (−sin yaw, cos yaw)
  if (mem.on === undefined || (mem.on !== want && !seen)) mem.on = want; if (!mem.on || d > 400) return m;
  const t = tk / 60, q = fishPose(t, E.calm), y0 = g(q.x, q.z), N = d < 120 ? 10 : 6, back = T(0.3), silver = T(0.95, { emis: 0.3 });
  // бьётся — изгибается дугой: точка тела на доле пути x уходит вбок
  const S = x => q.bend * 0.16 * x * x * (x > 0 ? 1.25 : 0.8), id = m.id(); m.push().move(q.x, y0 + 0.42 + q.hop, q.z).rotY(q.yaw).rotX(q.roll);
  m.loft(FISH_L.map(([x, w, h]) => Array.from({ length: N }, (_, i) => { const A = i / N * TAU; return [x, Math.cos(A) * h, Math.sin(A) * w + S(x)]; })), { id, hatch: 'ring', cap: 'ab', inks: k => (k / N > 0.5 ? silver : k / N < 0.2 ? back : T(0.72, { emis: 0.12 })) });
  // хвост вилкой, плавники, жабра, глаз
  { const x = 2.75, z = S(3.4), o = own(m, T(0.5)); m.tri([x, 0.05, S(x)], [x + 1.6, 0.1, z + 1.15], [x + 0.85, 0.1, z], o); m.tri([x, 0.05, S(x)], [x + 0.85, 0.1, z], [x + 1.6, 0.1, z - 1.15], o); m.tri([-0.4, 0.2, 0.95 + S(0)], [1, 0.12, 0.8 + S(1)], [0.7, 0.14, 1.5 + S(0.7)], o); m.tri([0.6, 0.12, -0.8 + S(0.6)], [-0.5, 0.14, -0.96 + S(0)], [0.3, 0.12, -1.5 + S(0.3)], o); }
  if (d < 120) { const o = own(m, INK), up = 0.05, ring = (x, z, r, y, ink) => m.poly(Array.from({ length: 7 }, (_, i) => [x + Math.cos(i / 7 * TAU) * r, y, z - Math.sin(i / 7 * TAU) * r]), ink); ring(-2.45, 0.16 + S(-2.45), 0.2, 0.36, own(m, BONE)); ring(-2.45, 0.16 + S(-2.45), 0.11, 0.39, o); const L = [[-1.62, 0.6], [-1.44, 0.2], [-1.46, -0.24], [-1.64, -0.62]].map(([x, z]) => [x, 0.44 + up - 0.12 * Math.abs(z), z + S(x)]); m.tube(L, 0.06, 3, o); }
  m.pop();
  // песок из-под неё и шлепок
  if (q.on && q.u > 0.72) { const v = (q.u - 0.72) / 0.28, o = { tone: 0.6, code: C.GROUND, emis: 0.3, id: m.id() }; for (let i = 0; i < 7; i++) { const A = roll(i + q.n, 51) * TAU, r = (0.8 + 1.8 * roll(i, 52)) * (0.4 + v), h = 1.1 * Math.sin(Math.PI * v) * (0.4 + roll(i, 53)), x = q.x + Math.sin(A) * r, z = q.z + Math.cos(A) * r, y = g(x, z) + h; m.box(x - 0.12, y, z - 0.12, x + 0.12, y + 0.22, z + 0.12, o); } }
  if (q.on && q.u > 0.8 && mem.slap !== q.n) { mem.slap = q.n; sound(E, 'fish:slap', [0.22, b => b.hit(0.8, [[176, 1, 0.013], [410, 0.6, 0.008], [900, 0.25, 0.004]], 2.4).hiss(0.45, 500, 3600, 0.07, 0, 0.1, 2).drops(0.2, 3, 900, 1900, 0.06, 0.01)], q.x, q.z, { R: 170, lv: 0.055, rate: 0.9 + 0.25 * roll(q.n, 54) }); }
  return m;
}

// ── ПРОМЕРНАЯ РЕЙКА ── st_236, кольцо 9, юг. «Свая пирса, промерная рейка. Деления и числа, счёт от воды. Замеры ведутся»; с тыла — «те же деления, подписи вместо чисел: „три огня… портики и сады… свет и сад… два
// очага… мелкий шрифт… пар и тени… век катастроф… неон…“. Годы не проставлены. Отметка „сейчас“ — там, где мокро» (src/content/eggs_transfer.js:127). Восемь делений и мокрый низ: сейчас. В дождь рейка мокрая сверху
// донизу — «сейчас» все эпохи сразу; потом сохнет сверху вниз, и настоящее снова у воды. Мокрая эмаль — та же рейка наоборот: ночь с костью. Засечки высокой воды на кромке — с рисунка (sprites/arch/now.js tidePost)
export const GAUGE = { TOP: 41.6, STEP: 4.6, EDGE: 3.1, W: 2.9, NAMES: ['неон', 'век катастроф', 'пар и тени', 'мелкий шрифт', 'два очага', 'свет и сад', 'портики и сады', 'три огня'] };
// какие отрезки рейки мокрые, снизу вверх: [[от, до], …]. Льёт — вода идёт сверху вниз и смыкается с кромкой; кончилось — верх сохнет первым
export function wetSpans(A) { const { TOP, EDGE } = GAUGE, w = cl(A.wet); if (!(w > 0.01)) return [[0, EDGE]]; if (A.rain > 0.02) { const y = mix(TOP, EDGE, cl(w * 1.15)); return y <= EDGE + 0.01 ? [[0, TOP]] : [[0, EDGE], [y, TOP]]; } return [[0, mix(EDGE, TOP, w)]]; }
export function buildGauge(m, g, o = {}) {
  const y0 = g(0, 0), G = GAUGE, f = o.face ?? 0; m.push().move(0, y0, 0).rotY(f);
  // свая: бревно, у воды чёрное; срез светлый, стяжка на метре, болты
  m.tube([[0, -4, 0], [0.1, 20, 0], [0, G.TOP + 1.6, 0]], u => 2.35 - 0.2 * u, 10, own(m, T(0.27))); m.poly(m.ring(10, G.TOP + 1.62, 2.15), own(m, T(0.62))); m.tube([[0, G.TOP + 1.63, 0], [0, G.TOP + 1.66, 0]], 1.1, 8, own(m, T(0.4)));
  for (const y of [22.4, 6.2]) m.lathe([[2.6, y], [2.6, y + 0.9]], 12, { smooth: true, ...own(m, T(0.2)) });
  for (const q of [-1, 1]) m.box(-G.W, 0.4, q > 0 ? 2 : -2.7, G.W, G.TOP, q > 0 ? 2.7 : -2, { ...T(0.2), skip: q > 0 ? 'f' : 'b' });
  // засечки высокой воды по кромке: процарапанная — рекорд, на палец ниже киноварью — «почти», низкая — новая
  for (const [y, w, ink] of [[39.9, 1.9, T(0.55)], [38.4, 2.6, { tone: 0.9, code: C.CINNABAR, emis: 0 }], [15.2, 1.9, BONE]]) m.box(G.W, y, 1.7, G.W + w, y + 0.42, 2.72, own(m, ink));
  // сухие водоросли у подножия
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, r = 2.5, h = 3.4 + 2.4 * roll(i, 61), dx = 0.5 * (roll(i, 62) - 0.5); m.tube([[Math.sin(a) * r, h, Math.cos(a) * r], [Math.sin(a) * (r + 0.25) + dx, h * 0.5, Math.cos(a) * (r + 0.25)], [Math.sin(a) * (r + 0.5) - dx, 0.1, Math.cos(a) * (r + 0.6)]], u => 0.3 - 0.14 * u, 3, own(m, T(0.14))); }
  m.pop(); return m;
}
// живое — раз в десяток кадров: сама рейка с двух сторон, её деления, числа и подписи. Мокрое — ночью с костью, сухое — костью с ночью; граница — потёками
export function liveGauge(m, tk, E, g) {
  const G = GAUGE, f = E.face || 0, d = Math.hypot(E.x, E.z), y0 = g(0, 0), spans = wetSpans(AIR), wet = y => spans.some(([a, b]) => y >= a && y <= b), near = d < 150; if (d > 420) return m; m.push().move(0, y0, 0).rotY(f);
  for (const q of [1, -1]) {                                                          // лицо — числа, тыл — подписи
    m.push(); if (q < 0) m.rotY(Math.PI); const Z = 2.72, on = (x, y, n = 0) => [x, y, Z + n], cuts = [0.4]; for (const [a, b] of spans) for (const y of [a, b]) if (y > 0.4 && y < G.TOP) cuts.push(y); cuts.push(G.TOP); cuts.sort((a, b) => a - b);
    const COL = 6, drip = (i, y) => (y <= 0.4 || y >= G.TOP ? 0 : 0.7 * (roll(i, Math.round(y)) - 0.3)), dry = own(m, BONE), dark = own(m, T(0.1));
    for (let j = 0; j + 1 < cuts.length; j++) { const a = cuts[j], b = cuts[j + 1]; if (b - a < 0.05) continue; const o = wet((a + b) / 2) ? dark : dry; for (let i = 0; i < COL; i++) { const x0 = mix(-G.W, G.W, i / COL), x1 = mix(-G.W, G.W, (i + 1) / COL), k = (y, e) => Math.min(b + 1, Math.max(a - 1, y + (y === a ? drip(i + 9 * q, a) : drip(i + 9 * q, b)) * e)); m.quad(on(x0, k(a, 1)), on(x1, k(a, 1)), on(x1, k(b, 1)), on(x0, k(b, 1)), o); } }
    // мокрое блестит: отвесные блики
    const shine = own(m, BONE); for (const [a, b] of spans) for (let i = 0; i < 9; i++) { const y = mix(1.6, G.TOP - 0.6, (i + roll(i, 71)) / 9), h = 0.9 + 1.7 * roll(i, 72), x = (i % 3 ? 1 : -1) * (G.W - 0.14 - 0.1 * roll(i, 73)); if (y - h > a && y < b) m.quad(on(x - 0.05, y - h, 0.02), on(x + 0.05, y - h, 0.02), on(x + 0.05, y, 0.02), on(x - 0.05, y, 0.02), shine); }
    for (let i = 1; i <= 8; i++) {
      const y = i * G.STEP, ink = m.id(), mark = v => (wet(v) ? { ...BONE, id: ink } : { ...INK, id: ink }), bar = (x0, x1, v, h) => m.quad(on(x0, v, 0.04), on(x1, v, 0.04), on(x1, v + h, 0.04), on(x0, v + h, 0.04), mark(v + h / 2));
      if (q > 0) { const L = i % 2 ? -1 : 1, X = (a, b) => (L < 0 ? [-G.W + a, -G.W + b] : [G.W - b, G.W - a]); bar(...X(0.3, 0.85), y + 0.3, 1.2); bar(...X(0.3, 0.85), y + 1.5, 1.2); bar(...X(0.3, 0.85), y + 2.7, 1.3); for (const v of [0.3, 1.85, 3.4]) bar(...X(0.85, 2.3), y + v, 0.6); if (near) setType(m, on, String(i), mark(y + 2.2), { face: 'poster', h: 2.5, x: -L * 1.35 * -1 * -1, y: y + 0.95, align: 'c', n: 0.05 }); }
      else { bar(-G.W + 0.25, G.W - 0.25, y + 0.05, 0.16); for (const v of [1.15, 2.3, 3.45]) bar(-G.W + 0.25, -G.W + 0.9, y + v, 0.14); if (d < 110) setType(m, on, G.NAMES[i - 1], mark(y + 1.6), { face: 'pencil', h: 1.08, x: 0.35, y: y + 1.45, align: 'c', fit: Math.min(4.3, 0.62 * G.NAMES[i - 1].length + 0.6), n: 0.05 }); else bar(-G.W + 1.2, G.W - 0.8, y + 1.7, 0.5); }
    }
    m.pop();
  }
  // песок у подножия сырой всегда
  m.poly(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, r = 5 + 1.6 * roll(i, 81), x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, 0.08, z]; }), { tone: 0.02, code: C.GROUND, emis: 0.003, id: m.id() });
  m.pop(); return m;
}

BUILDS.push(['now:south:промерная рейка:2882', buildGauge, 1, [0, 0], [[0, 0, 5.4]], [-7, 7, -7, 7], { live: liveGauge, own: d => (AIR.rain > 0 || AIR.wet > 0 ? (d < 200 ? 12 : 40) : 60), back: faceAt(13748, 21985) + Math.PI, view: [40, 4] }]);
const THINGS = [['sky_fish', [6912, 21031], {}, m => m, 1.25, [0, 0], [], [-5, 5, -5, 5], { live: liveFish }]];

export default { BUILDS, THINGS, DRY, SPOTS: { folk_ferryman: livePond } };
