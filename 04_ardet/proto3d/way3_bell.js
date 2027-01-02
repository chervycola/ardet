// ═══════════════════════════════════════
// ПЕРВОССЫЛЬНЫЙ — путь «Счёт» (кольцо 4, равнина, Углич — Тобольск, 1591–1593). Слова автора 01.01: «под линейку нельзя натягивать сову»; «случайные хтонические совпадения, которые нужно отдельно подчёркивать красной чертой».
//   В день гибели царевича Димитрия в Угличе ударили в набат. Колокол, рассказывают, судили: сбросили со звонницы, вырвали язык, отсекли ухо, били плетьми — и сослали в Сибирь. В Тобольске воевода велел запереть его в приказной избе и
//   записать: «первоссыльный неодушевлённый с Углича» (наказание и надпись — по краеведческим пересказам, самой записи мы не видели). Сослали с ним шестьдесят семей угличан, и, по преданию, они тащили его на себе почти год; по именам в той записи никого нет.
//   Потом его повесили отбивать часы. Тобольский пожар 1677 года летописец записал так: «колокол часобитный угличский — всё раздалось и растопилось без остатку» («Сибирский летописец»). Тот, что в 1892 году вернули в Углич,
//   скорее всего, отлит заново; спорят до сих пор.
//   Здесь: у моста сани, на них колокол на боку. Рот открыт назад, к тем, от кого увозят, и в нём пусто: от языка — петля и обрывок ремня. Одно ухо цело, другое срублено. Плеть измочалена, на меди ни следа.
//   От саней вперёд натянуты верёвки, на концах — лямки, на высоте груди. В лямках никого, одна совсем низко. Тянут: раз в три счёта сани кряхтят, и ни с места.
//   F — ударить: глухо, как по мешку. Лямки замрут — услышали — и опять тянут.
//   Загорелся городок — колокол гудит сам, без языка: он своё дело знает. Верёвки на земле, а лямки повёрнуты назад, к дому.
//   Дошёл огонь сюда — «раздался»: гудит громче всего, садится вместе с санями, расползается и на полуслове смолкает. Остаётся медная лепёшка, и из неё торчит ухо.
// Наше: лямки без людей, на весу; колокол крупнее вдвое; что гудит сам; что всё это у моста. «Раздаться» — и прозвучать, и разойтись: слово летописца, не наше.
// Свои оси: +z — куда везут, +x — влево по ходу; ноль — середина саней. Чистый модуль (test/way3_bell.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { creakOf } from './soundgrain.js';
import { burnNow, burnAt, burnsAt } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// DECK — верх настила; LIP, LONG — радиус губы и длина колокола; TILT — осел плечами; PER — с какой частотой тянут, HEAR — сколько стоят, услышав удар
export const BELL = { AT: [18488, 8817], TURN: 1.36, DECK: 4.4, LIP: 10.6, LONG: 21, TILT: 0.2, PER: 2.9, HEAR: 3.6, REACH: 34 };
const CA = Math.cos(BELL.TURN), SA = Math.sin(BELL.TURN); export const out = (x, z) => [x * CA + z * SA, -x * SA + z * CA], own = (X, Z) => [X * CA - Z * SA, X * SA + Z * CA];
const turned = g0 => { const g = (x, z) => g0(...out(x, z)); g.tone = g0.tone; return g; };
let b0 = null; const passed = () => burnNow() - (b0 ??= burnAt(...BELL.AT)); export const calls = () => burnsAt(burnNow());       // горит дом — зовёт

// ── КОЛОКОЛ ── вдоль +y от губы: [радиус, высота]; изнутри — свой очерк
const SHELL = [[9.8, 0], [10.6, 0.5], [10.5, 1.3], [9.5, 2.7], [8.3, 4.6], [7.3, 7.2], [6.6, 10.4], [6.25, 13.8], [6.1, 16.6], [5.6, 18.4], [4.3, 19.8], [2.3, 20.5], [0, 20.6]], HOLLOW = [[9.8, 0], [8.8, 1.3], [7.4, 5], [6.3, 9], [5.6, 14], [5, 17.2], [3.3, 18.6], [0, 19]];
function ear(m, o, cut) { if (!cut) { m.tube(spline([[-1.9, 0, 0], [-1.8, 2.4, 0], [0, 4.1, 0], [1.8, 2.4, 0], [1.9, 0, 0]], 4), 0.92, 8, { ...o, id: m.id(), cap: true }); return; } for (const s of [-1, 1]) { m.push().move(s * 1.9, 0, 0).rotZ(-s * 0.1); m.lathe([[0.95, -0.2], [0.92, 1 + 0.5 * (s > 0 ? 1 : 0)]], 8, { ...o, id: m.id(), smooth: true }); const h = 1 + 0.5 * (s > 0 ? 1 : 0); m.poly(arc(8, u => [Math.sin(u * TAU) * 0.94, h + 0.5 * Math.cos(u * TAU + 0.6) * 0.9, Math.cos(u * TAU) * 0.94]).slice(0, -1), { ...BONE, id: m.id() }); m.pop(); } }      // срублено — белым сколом
// обрывок ремня, на котором висел язык: свисает с петли и лежит на нижней стенке, как язык во рту, — до губы не достаёт. Гудит — дрожит. В осях колокола низ — это +z
function strap(m, hum, tk) { const j = hum * 0.5 * Math.sin(tk * 0.9), L = spline([[0.3, 12.5, 0.2], [0.6 + j * 0.5, 11.3, 3.4], [0.5 - j, 9.2, 5.9], [0.9 + j, 6.8, 6.6], [0.4 - j, 4.8, 7.05]], 4), o = { ...T(0.86, { emis: 0.5 }), id: m.id() }, e = L[L.length - 1]; m.leaf(L, u => 1.05 * (1 - 0.25 * u), [1, 0, 0], [0, 0, -1], { ...o, thin: true, fold: 0.1, soft: true }); for (const d of [-0.7, -0.1, 0.5]) m.tube([[e[0] + d * 0.8, e[1], e[2]], [e[0] + d, 3.9 - 0.5 * Math.abs(d), 7.3]], 0.15, 3, o); }
export function drawBell(m, soot) {
  const n = 30, cu = T(mix(0.52, 0.2, soot), { emis: 0.02, id: m.id() }); m.lathe(SHELL, n, { ...cu, smooth: true });
  for (const h of [3.4, 16.2, 17.4]) { let i = 1; while (SHELL[i][1] < h) i++; const [a, b] = [SHELL[i - 1], SHELL[i]], r = mix(a[0], b[0], (h - a[1]) / (b[1] - a[1])), q = [[r + 0.05, h - 0.18], [r + 0.34, h], [r + 0.05, h + 0.18]]; m.lathe(q, n, { ...T(mix(0.7, 0.3, soot), { emis: 0.03, id: m.id() }), smooth: true }); }
  if (soot < 0.5) { const o = { ...BONE, id: m.id() }, on = (a, h, d = 0.07) => { const r = shellAt(h) + d; return [Math.sin(a) * r, h, -Math.cos(a) * r]; }, cut = (a0, h0, a1, h1, w) => { const da = h1 - h0, dh = a0 - a1, l = Math.hypot(da / 7, dh) || 1, u = w * da / 7 / l / 7, v = w * dh / l; m.poly([on(a0 - u, h0 - v), on(a1 - u, h1 - v), on(a1 + u, h1 + v), on(a0 + u, h0 + v)], o); m.poly([on(a0 + u, h0 + v), on(a1 + u, h1 + v), on(a1 - u, h1 - v), on(a0 - u, h0 - v)], o); };
    for (const [a, h0, h1, w] of [[-0.34, 4.2, 15.6, 0.17], [-0.22, 6, 12.4, 0.08], [1.02, 4.2, 15, 0.1]]) for (let i = 0; i < 8; i++) { const h = v => mix(h0, h1, v / 8), [p, q] = [on(a - w / 7, h(i)), on(a + w / 7, h(i))], [r, t] = [on(a + w / 7, h(i + 1)), on(a - w / 7, h(i + 1))]; m.poly([p, q, r, t], o); m.poly([t, r, q, p], o); }
    // крест сбит зубилом: остались зарубки
    for (let i = 0; i < 19; i++) { const bar = i % 3 === 2, a = -1.12 + (bar ? 0.52 * (roll(i, 31) - 0.5) : 0.1 * (roll(i, 32) - 0.5)), h = bar ? 11.4 + 0.9 * (roll(i, 33) - 0.5) : mix(7.4, 13.2, roll(i, 34)), t = 0.6 + 0.5 * (roll(i, 35) - 0.5); cut(a - 0.055, h - 0.42 * t, a + 0.055, h + 0.42 * t, 0.09 + 0.05 * roll(i, 36)); } }
  // нутро: чернота, в глубине петля и обрывок ремня — дрожит, когда гудит
  { const P = HOLLOW, id = m.id(); for (let j = 0; j + 1 < P.length; j++) { const [r0, h0] = P[j], [r1, h1] = P[j + 1], o = j ? { ...NIGHT, id } : { ...T(mix(0.9, 0.34, soot), { emis: 0.08 }), id: m.id() }, A = m.ring(n, h0, r0), B = m.ring(n, h1, r1); for (let i = 0; i < n; i++) { const l = (i + 1) % n; if (r1 < 0.01) m.tri(A[l], A[i], [0, h1, 0], o); else m.quad(A[l], A[i], B[i], B[l], o); } } }
  m.tube(spline([[-1.3, 17.6, 0], [-1.35, 14, 0], [0, 12.4, 0], [1.35, 14, 0], [1.3, 17.6, 0]], 4), 0.42, 6, { ...T(0.8, { emis: 0.14 }), id: m.id() });
}
// как лежит: осью вдоль саней, ртом назад. k — сколько прожил в огне, 0…1: сани сгорели — сел на землю, потом раздался: вширь и ниц
const LYING = Math.PI / 2 + BELL.TILT, DROP = k => smooth(k / 0.34), WIDE = k => smooth((k - 0.3) / 0.7); export function onSled(m, G, k, f, loose = null) {
  const w = WIDE(k), y = G(0, 0) + mix(BELL.DECK, 0.15, DROP(k)), sx = 1 + 0.62 * w, sy = 1 - 0.93 * w, sz = 1 + 0.34 * w; m.push().move(0, y, 0).scale(sx, sy, sz).move(0, BELL.LIP * 0.985, -10).rotX(LYING); f(); m.pop();
  // уши: медь вокруг них сошла, а сами — нет; целое встаёт из лепёшки
  if (loose) for (const s of [1, -1]) { const h = 19.8, p = [s * 2.8 * sx, y + (BELL.LIP * 0.985 + h * Math.cos(LYING)) * sy, (-10 + h * Math.sin(LYING)) * sz]; m.push().move(p[0], Math.max(p[1], G(p[0], p[2]) + 0.3), p[2]).rotX(mix(LYING, 0.5, w)).rotZ(-s * 0.22).rotY(Math.PI / 2); if (s > 0 || w < 0.5) loose(s); m.pop(); }
}
// точка колокола (y — вдоль него от губы) — в осях саней, от земли; радиус снаружи на этой высоте
const onBell = (x, h, z) => [x, BELL.DECK + BELL.LIP * 0.985 + h * Math.cos(LYING) - z * Math.sin(LYING), -10 + h * Math.sin(LYING) + z * Math.cos(LYING)], shellAt = h => { let i = 1; while (i < SHELL.length - 1 && SHELL[i][1] < h) i++; const [a, b] = [SHELL[i - 1], SHELL[i]]; return mix(a[0], b[0], cl((h - a[1]) / (b[1] - a[1]))); };
// ── САНИ ── полозья, копылья, нахлёстки, настил; на них солома; колокол увязан, как преступник
const RUN = [[7.2, 1.2, -19], [7.2, 0.9, -8], [7.2, 0.9, 6], [7.2, 1.2, 14], [6.9, 2.9, 19], [6.5, 6, 21.6]];
export function buildSled(m, g0, o = {}) {
  const G = turned(g0), y0 = G(0, 0), e = o.hot ? 1 : 0; m.push().rotY(BELL.TURN); m.push().move(0, y0, 0);
  for (const s of [-1, 1]) { m.sweep(RUN.map(([x, y, z]) => [s * x, y, z]), (u, a) => [0.62, 1.05], 8, { ...T(0.6), fine: 4, cap: 'ab', id: m.id() }); for (const z of [-14, -5, 4, 13]) m.box(s * 7.2 - 0.6, 1.4, z - 0.6, s * 7.2 + 0.6, 4.1, z + 0.6, { ...T(0.44), skip: 'ud' }); m.box(s * 8.1 - 0.5, 3.2, -18, s * 8.1 + 0.5, 4.3, 17, T(0.66)); }
  for (const z of [-14, -5, 4, 13]) m.box(-9.4, 2.9, z - 0.7, 9.4, 3.9, z + 0.7, T(0.5)); m.tube([[-6.5, 6, 21.6], [6.5, 6, 21.6]], 0.7, 7, { ...T(0.56), cap: true });
  for (let i = 0; i < 6; i++) { const x = -7.5 + i * 2.55, d = 0.12 * (roll(i, 2) - 0.5); m.box(x, 3.9 + d, -17.4 - 1.4 * roll(i, 3), x + 2.35, BELL.DECK + d, 16 + 1.6 * roll(i, 4), T(0.34 + 0.2 * roll(i, 5))); }
  // солома под боком и у губы
  const a = m.id(), b = m.id(); for (let i = 0; i < 74; i++) { const s = i % 2 ? 1 : -1, z = -12.5 + 26 * roll(i, 11), x = s * (4.2 + 4.6 * roll(i, 12)), l = 2.2 + 2.6 * roll(i, 13), w = s * (0.35 + 0.9 * roll(i, 14)), up = 0.5 + 1.3 * roll(i, 15), dz = 1.6 * (roll(i, 16) - 0.5), y = BELL.DECK + 0.2; m.tri([x, y, z - 0.16], [x + Math.sin(w) * l, y + up, z + dz], [x, y, z + 0.16], { ...T(0.92, { emis: 0.05 }), id: i % 3 ? a : b }); m.tri([x, y, z + 0.16], [x + Math.sin(w) * l, y + up, z + dz], [x, y, z - 0.16], { ...T(0.92, { emis: 0.05 }), id: i % 3 ? a : b }); }
  // верёвки поперёк тулова — по самой меди
  for (const h of [6.4, 13.4]) { const r = shellAt(h) + 0.42, L = arc(12, u => { const a = mix(-1.95, 1.95, u); return onBell(Math.sin(a) * r, h, -Math.cos(a) * r); }), [a, b] = [L[0], L[L.length - 1]]; m.tube(spline([[-8.2, 4, a[2]], ...L, [8.2, 4, b[2]]], 3), 0.46, 6, { ...T(0.9, { emis: 0.06 }), id: m.id() }); for (const s of [-1, 1]) m.push().move(s * 8.2, 4, a[2]).lathe([[0, -0.9], [0.9, -0.3], [0.9, 0.4], [0, 1]], 6, { ...T(0.9, { emis: 0.06 }), id: m.id() }).pop(); }
  m.pop(); whip(m, G); m.pop(); return m;
}
// плеть измочалена до нитки
function whip(m, G) { const P = (x, z, h = 0.5) => [x, G(x, z) + h, z], o = { ...T(0.16), id: m.id() }; m.tube([P(-12.6, -19), P(-15.4, -24.6, 0.6)], 0.5, 6, { ...T(0.72), cap: true }); m.tube(spline([P(-12.6, -19), P(-10.8, -16.6), P(-12.6, -14.4), P(-15.4, -15), P(-15.8, -12.2), P(-13.4, -10.6)], 5), u => 0.44 - 0.14 * u, 5, o); for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.26; m.tube(spline([P(-13.4, -10.6), P(-13.4 + Math.sin(a) * 1.7, -10.6 + Math.cos(a) * 1.5, 0.55 + 0.25 * roll(i, 6)), P(-13.4 + Math.sin(a * 1.3) * 3.4, -10.6 + Math.cos(a * 1.2) * 2.8 + 0.5 * roll(i, 7), 0.4)], 3), 0.13, 3, { ...T(0.3), id: o.id }); } }
// колея: от саней назад, на дорогу, к городку. Точки — мира, от подошвы
const RUT = [[-17, 1.6], [-34, 7], [-56, 20], [-76, 37], [-100, 52], [-126, 60], [-152, 60]];
function tracks(m, G) { const W = spline(RUT.map(([x, z]) => { const [a, b] = own(x, z); return [a, 0, b]; }), 6), n = W.length, o = { tone: 0.06, code: C.GROUND, emis: 0, id: m.id() }, lip = { tone: 0.75, code: C.GROUND, emis: 0.02, id: m.id() }; for (const s of [-1, 1]) for (let i = 0; i + 1 < n; i++) { const p = W[i], q = W[i + 1], d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...d) || 1, nx = -d[1] / l, nz = d[0] / l, f = 1 - i / n, band = (c0, c1, h, ink) => { const P = (w, c) => { const x = w[0] + nx * (s * 7.1 + c), z = w[2] + nz * (s * 7.1 + c); return [x, G(x, z) + h, z]; }, [A, B, D, E] = [P(p, c0), P(p, c1), P(q, c1), P(q, c0)]; m.poly([A, B, D, E], ink); m.poly([E, D, B, A], ink); }; band(-1 * (0.5 + 0.5 * f), 1 * (0.5 + 0.5 * f), 0.3, o); band(1 * (0.5 + 0.5 * f), 1 * (0.5 + 0.5 * f) + 0.35, 0.34, lip); } }

export const buildRut = (m, g0) => { m.push().rotY(BELL.TURN); tracks(m, turned(g0)); m.pop(); return m; };
// ── ЛЯМКИ ── в них никого: [влево, вперёд, высота груди, охват]. Держат форму того, кто тянет: широкая полоса по груди, две верёвки от неё сходятся за спиной. Одна — по пояс прочим. Дорога впереди поворачивает к ним: передние отступили, чтобы прохожий не шёл сквозь петлю
export const HAULERS = [[-4.6, 32, 16.6, 1], [5, 35, 15.4, 0.92], [0.4, 41, 9.6, 0.62], [-2.7, 47, 17, 1.04], [4.9, 50, 16.2, 1], [2.2, 62, 15.6, 0.92], [9, 65, 17, 1.02]];
// turn: 0 — тянут вперёд, 1 — обернулись к дому; pull — натяг, 0…1
export function drawHaulers(m, G, y0, turn, pull, t, calm) {
  const linen = { ...T(0.95, { emis: 0.1 }), id: m.id() }, rope = { ...T(0.9, { emis: 0.08 }), id: m.id() }; HAULERS.forEach(([x, z, h, w], i) => {
    // петля лежит вдоль верёвки: узел за спиной ниже груди, как оно и бывает, когда налегают; обернулись — висит ровно, грудью к дому
    const sway = calm ? 0 : 0.16 * Math.sin(t * 0.9 + i * 1.7), c = [x + sway, G(x, z) + h * (turn ? 1.05 : 1) - 0.5 * pull * (1 - turn), z + (turn ? -3 : 0.9 * pull)], from = [cl(x * 0.9, -6, 6), y0 + 6, 21.9], d = turn ? [0, 0, -1] : c.map((v, k) => v - from[k]), l = Math.hypot(...d), [dx, dy, dz] = d.map(v => v / l), sl = Math.hypot(dx, dz), side = [dz / sl, 0, -dx / sl], upv = [side[2] * dy, dz * side[0] - dx * side[2], -side[0] * dy].map(v => -v), ku = upv[1] < 0 ? -1 : 1, ro = (i % 2 ? 1 : -1) * 0.78, cr = Math.cos(ro), sr = Math.sin(ro), put = ([X0, Y0, Z]) => { const X = X0 * cr - Y0 * sr, Y = X0 * sr + Y0 * cr; return c.map((v, k) => v + (X * side[k] + Y * ku * upv[k] + Z * [dx, dy, dz][k]) * w); };                 // через плечо: один край выше — у соседей то левое, то правое
    // грудь: полоса, выгнутая вперёд; концы её — в верёвки, верёвки — в узел за спиной
    const B = arc(14, u => { const a = mix(-1.9, 1.9, u); return [Math.sin(a) * 3.7, 0.35 * Math.cos(a), Math.cos(a) * 2.9]; }), half = u => 0.3 + 0.42 * Math.sin(Math.PI * u) ** 0.7; for (let j = 0; j < 14; j++) { const q = (k, v) => put([B[k][0], B[k][1] + v * half(k / 14), B[k][2]]); m.poly([q(j, -1), q(j + 1, -1), q(j + 1, 1), q(j, 1)], linen); }
    for (const e of [B[0], B[14]]) m.tube(spline([e, [e[0] * 0.72, 0.25, -3], [0, 0.5, -6.2]], 4).map(put), 0.27, 5, rope); { const k = put([0, 0.5, -6.2]); m.push().move(...k).lathe([[0, -0.75], [0.7, -0.2], [0.7, 0.3], [0, 0.8]], 7, rope).pop(); }
    // верёвка от спины к саням: тянут — струной, обернулись — лежит
    const back = put([0, 0.5, -6.2]), sag = turn ? 1 : 0.05 + 0.1 * (1 - pull), L = arc(14, u => { const q = [mix(from[0], back[0], u), mix(from[1], back[1], u), mix(from[2], back[2], u)], low = G(q[0], q[2]) + 0.4; q[1] = turn ? Math.max(low, u < 0.5 ? mix(from[1], low, smooth(u * 6)) : low + (back[1] - low) * smooth((u - 0.86) / 0.14)) : Math.max(low, q[1] - 36 * sag * u * (1 - u)); if (turn) q[0] += 1.4 * Math.sin(u * 9 + i) * Math.sin(Math.PI * u); return q; }); m.tube(L, 0.3, 5, rope); });
}

// ── СЛЫШНО ── гул — те же тоны, что у котла в Йоханнесбурге (way3_kettle.js DONG): медь и чугун на одной ноте
const HUM = [6.6, b => b.rub(1, [[112, 1, 2.6], [112.7, 0.8, 2.8], [224.5, 0.5, 2], [287, 0.62, 1.8], [288.1, 0.45, 1.9], [498, 0.28, 1.2], [811, 0.1, 0.7]], 38, 5.4, 0, u => Math.sin(Math.PI * u) ** 1.4, 0)],
  DULL = [0.5, b => b.hit(1, [[96, 1, 0.03], [158, 0.7, 0.022], [290, 0.3, 0.012]], 9).hiss(0.3, 300, 2400, 0.16, 0.01, 0.1, 1.8).grit(0.3, 22, 700, 3000, 0.9, 0.2, 0.02)];
export const SAY = { PER: 3.1, R: 620 };
// тянут: раз в PER секунд — рывок; услышали удар — стоят HEAR секунд
export const pullAt = (t, since) => (since < BELL.HEAR ? 0.55 * (1 - smooth(since / 0.3)) : (() => { const u = (t / BELL.PER) % 1; return u < 0.42 ? smooth(u / 0.3) : 1 - smooth((u - 0.42) / 0.5); })());
export function liveHaul(m, tk, E, g0, mem) {
  const G = turned(g0), t = tk / 60, dt = mem.t === undefined || E.paper ? 0 : cl(t - mem.t, 0, 0.3); mem.t = t; const D = Math.hypot(E.x, E.z), turn = calls() ? 1 : 0, age = E.deed ?? Infinity, hit = age < 0.6 && age < (mem.age ?? Infinity) - 1e-4; mem.age = age; if (hit) mem.hit = t;
  const since = t - (mem.hit ?? -1e9), pull = turn ? 0 : pullAt(t, since); m.push().rotY(BELL.TURN); drawHaulers(m, G, G(0, 0), turn, E.calm ? 0.5 * pull + 0.25 : pull, t, E.calm); m.pop(); if (E.seam || !dt) return;
  const [bx, bz] = out(0, -9); if (hit) sound(E, 'bl-dull', DULL, bx, bz, { R: 150, lv: 0.14, rate: 0.96 + 0.08 * roll(Math.floor(t * 7) % 31, 2) });
  if (!turn && since > BELL.HEAR) { const n = Math.floor(t / BELL.PER); if (mem.n !== undefined && n !== mem.n && D < 260) sound(E, 'bl-creak' + (n % 3), creakOf(n % 3 ? 'beam' : 'hinge', [9 + 2 * (n % 3), 21, 8], 1.05), ...out(0, 4), { R: 260, lv: 0.05, rate: 0.9 + 0.12 * roll(n, 5) }); mem.n = n; }
}
// гудит: пока горит дом — и пока сам не раздастся. Зовёт его свет костей: своя строка, чтобы пережить огонь у саней
export const voice = F => (F < 0 ? 0.62 + 0.38 * smooth((F + 260) / 260) : 1.15 * (1 - smooth((F - 34) / 10))); let sung = -1e9;
function sing(tk, E) { const t = tk / 60; if (!calls() || E.seam || E.paper) return; if (t < sung - 1) sung = -1e9; if (t - sung < SAY.PER) return; sung = t; const F = passed(), v = voice(F); if (v > 0.02) sound(E, 'bl-hum', HUM, ...out(0, -10), { R: SAY.R, lv: 0.2 * v, rate: 1 - 0.16 * smooth(F / 44) }); }

// ── ОГОНЬ ── «всё раздалось и растопилось»: сани сгорели — сел, губа пошла в стороны, дальше лепёшка
export const SPREAD = [4, 52], spreadOf = F => cl((F - SPREAD[0]) / (SPREAD[1] - SPREAD[0]));
const lay = (m, G, k, soot) => { const cu = T(mix(0.52, 0.2, soot), { emis: 0.02 }); onSled(m, G, k, () => drawBell(m, soot), s => ear(m, cu, s < 0)); };
export const buildBell = (m, g0, o = {}) => { if (o.hot) { irons(m, turned(g0)); return m; } const G = turned(g0); m.push().rotY(BELL.TURN); lay(m, G, 0, 0); m.pop(); return m; };
function irons(m, G) { m.push().rotY(BELL.TURN); for (const s of [-1, 1]) m.tube(spline([[s * 8.4, 0, -18], [s * 9.2, 0, -6], [s * 8, 0, 7], [s * 8.8, 0, 16], [s * 7.6, 2.4, 20.4]].map(([x, h, z]) => [x, G(x, z) + 0.35 + h, z]), 4), 0.42, 4, { ...T(0.26), flat: 0.5, cap: true }); m.pop(); }
export const flowBell = (m, g0) => { const k = spreadOf(passed()), G = turned(g0); m.push().rotY(BELL.TURN); lay(m, G, k, smooth(k * 2)); m.pop(); return m; };
// в кадре, кроме меди: обрывок ремня и, когда гудит, пыль с губы — ей хватает гула
const hearBell = (m, tk, calm, g0, E) => {
  sing(tk, E); const k = spreadOf(passed()), D = Math.hypot(E.x, E.z); if (k > 0.3 || D > 240) return; const G = turned(g0), on = calls(); m.push().rotY(BELL.TURN); onSled(m, G, k, () => strap(m, on && !calm ? 1 : 0, tk));
  if (on) { const o = { tone: 0.9, code: C.GROUND, emis: 0.5, id: 0 }, y = G(0, -12) + BELL.DECK; for (let i = 0; i < 14; i++) { const u = (tk / 60 * 0.5 + roll(i, 21)) % 1, a = roll(i, 22) * TAU, r = BELL.LIP * 0.9, x = Math.cos(a) * r, h = y + BELL.LIP + Math.sin(a) * r + 2.5 * u, z = -11 - 7 * u, s = 0.16 * Math.sin(Math.PI * u); m.quad([x - s, h - s, z], [x + s, h - s, z], [x + s, h + s, z], [x - s, h + s, z], o); } } m.pop();
};

const FEET = [[0, -7, 11.4], [0, 4, 9.8], [0, 14, 9]].map(([x, z, r]) => [...out(x, z).map(v => +v.toFixed(2)), r]), MOUTH = out(0, -11);
// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_bell', BELL.AT, { stone: true }, buildBell, 1, [0, 0], FEET, [-44, 74, -34, 24], { view: [120, 4], clears: [[8, 30, -64, -44], [56, 78, -66, -46]] /* дуб и ель за колоколом: за ним должно быть небо */, flow: flowBell, own: () => { const k = spreadOf(passed()); return k >= 1 ? 1e9 : 0; }, glow: { build: hearBell, every: () => 1 }, press: [{ x: MOUTH[0], y: 15, z: MOUTH[1], r: 11, size: 10, reach: BELL.REACH }] }],
  ['path_bell_rut', BELL.AT, { stone: true, of: 'path_bell' }, buildRut, 1, [0, 0], [], null, {}],                                              // колея — своей строкой: она тянется к городку, и огонь дошёл бы до саней на полтораста единиц раньше, чем на деле
  ['path_bell_sled', BELL.AT, { of: 'path_bell' }, buildSled, 1, [0, 0], [], null, { live: liveHaul, lives: [], own: d => (d < 180 ? 1 : d < 420 ? 5 : 30) }],
];
export const KEYS = [];
