// ═══════════════════════════════════════
// БЕРЕГ ТОКСИЧНОГО ОЗЕРА — место городка lake (src/world/locations.js:75), достроен 02.01.2027 (weave/QUALITY_2027-01-02.md). Гладь, плёнка, корка, скелеты и столб с табличкой — townfar.js, как были.
//   В осмотре: «Неподвижная зелёная поверхность химического супа. На берегу скелеты рыб. Один скелет живой и переливается от нефти. Приспособился. На столбе у воды табличка: „ВОДОЁМ ЗАРЫБЛЕН. ЛОВ ЗАПРЕЩЁН“. Запрет на ловлю никто не игнорирует».
//   Что видно: вдоль южного берега ряд удочек на рогульках, у каждой своё сиденье, банка и колокольчик на кончике. Все по правилам: крючок у каждой висит на пядь ВЫШЕ воды. Лов запрещён — никто и не ловит; сидеть с удочкой не запрещали.
//   Посреди ряда одно место свободно: стульчик отодвинут, рогулька пустая.
//   Что случается: живой скелет раз в полминуты поднимается из воды стоймя под чьим-нибудь крючком, тычется в него и, подождав, уходит обратно. Он и сам, похоже, надеется.
//   Огонь воду обходит, а ряд на берегу — нет (ruins.js RUIN_KEEP, q_ash.js): стоят головни рогулек, жестяные банки и два ведра, на которых сидели. Лески сгорели, и поплавки упали в воду — крючки впервые там, где рыба. Она по-прежнему
//   поднимается под них. Никого нет.
//   Мера места — 2, меры здесь — до неё. Чистый модуль; контур и уровень воды даёт townfar.js; проверка — test/q_lake.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, BONE, BONE_D, NIGHT, TAU } from './inks.js';
import { cl, mix, smooth, roll } from './roadkit.js';
import { past, fell, dreamt, stub } from './q_ash.js';

// удочки: угол по берегу (четверть — юг, откуда идут), чем ближе к середине, тем ближе к свободному месту; у столба с табличкой места не занимают
export const FREE = Math.PI / 2, POST = 0.795, SPAN = 1.7;                                     // SPAN — на сколько крючок выше воды
export const RODS = [-0.93, -0.8, -0.66, -0.53, -0.39, -0.25, 0.25, 0.38, 0.52, 0.93, 1.06].map((d, i) => ({ a: FREE - d + 0.03 * (hh(i, 1, 5) - 0.5), h: 13.6 + 5.4 * hh(i, 2, 5), out: 0.67 + 0.07 * hh(i, 3, 5), seat: [0, 2, 1, 3, 0, 4, 1, 0, 2, 3, 1][i], tone: 0.3 + 0.4 * hh(i, 4, 5) }));
const dirAt = (P, a) => { const [x0, z0] = P(a, 1), [x1, z1] = P(a, 1.3), L = Math.hypot(x1 - x0, z1 - z0) || 1; return [(x1 - x0) / L, (z1 - z0) / L]; };      // от воды
export const tipOf = (P, wl, r) => { const [x, z] = P(r.a, r.out); return [x, wl + r.h, z]; };
const midOf = (P, r, tip) => { const [x, z] = P(r.a, 1.17); return [Math.round(x + tip[0]), Math.round(z + tip[2])]; };      // середина удочки от подошвы места, в единицах мира: по ней меряется огонь (мера места — 2)
// пять сидений: складной стул, ящик, ведро вверх дном, чурбак, табурет; место — середина, лицом к воде
const SEATS = [
  (m, t) => { const a = T(t, { id: m.id() }), c = T(0.66, { id: m.id() }); for (const s of [-1, 1]) { m.tube([[s * 1.3, 0, -1.1], [s * 1.3, 2.9, 1.1]], 0.14, 4, a); m.tube([[s * 1.3, 0, 1.1], [s * 1.3, 2.9, -1.1]], 0.14, 4, a); } m.quad([-1.4, 2.9, 1.1], [1.4, 2.9, 1.1], [1.4, 2.55, 0], [-1.4, 2.55, 0], c); m.quad([-1.4, 2.55, 0], [1.4, 2.55, 0], [1.4, 2.9, -1.1], [-1.4, 2.9, -1.1], c); },
  (m, t) => { const a = T(t, { id: m.id() }), b = T(t + 0.16, { id: m.id() }); for (let i = 0; i < 3; i++) m.box(-1.6, 0.1 + i * 0.95, -1.1, 1.6, 0.85 + i * 0.95, 1.1, i % 2 ? b : a); },
  m => { m.lathe([[1.5, 0], [1.1, 2.5], [1, 2.6]], 11, { smooth: true, ...T(0.6), cap: 'u' }); m.tube([[-1.45, 0.3, 0.3], [-0.9, 0.2, 1.7], [0.9, 0.2, 1.7], [1.45, 0.3, 0.3]], 0.1, 3, T(0.3)); },
  m => { m.lathe([[1.35, 0], [1.2, 1.4], [1.28, 2.6]], 9, { smooth: true, ...T(0.24), hatch: 'along' }); m.poly(m.ring(9, 2.6, 1.28), T(0.74, { hatch: 'ring' })); },
  (m, t) => { const a = T(t, { id: m.id() }); m.box(-1.3, 2.5, -1, 1.3, 2.85, 1, T(0.56)); for (const s of [-1, 1]) for (const f of [-1, 1]) m.tube([[s * 1.35, 0, f * 1.05], [s * 1, 2.5, f * 0.75]], 0.17, 4, a); },
];
const fork = (m, x, y, z, d) => { const o = T(0.3, { id: m.id() }), n = [-d[1], d[0]]; m.tube([[x, y - 0.8, z], [x + 0.1, y + 1.7, z]], 0.17, 4, o); for (const s of [-1, 1]) m.tube([[x + 0.1, y + 1.7, z], [x + n[0] * s * 0.55, y + 2.7, z + n[1] * s * 0.55]], 0.13, 4, { ...o, cap: true }); };
const PAIL = 2, footOf = (P, g, wl, a) => { const [x, z] = P(a, 1.05); return [x, Math.max(g(x, z), wl + 0.5), z]; }, seatAt = (m, g, P, r, i) => { const d = dirAt(P, r.a), [sx, sz] = P(r.a, 1.24); m.push().move(sx, g(sx, sz), sz).rotY(Math.atan2(-d[0], -d[1]) + 0.3 * (hh(r.seat, r.a * 9, 7) - 0.5)); SEATS[i](m, r.tone); m.pop(); };
// вёдра вверх дном — железо: стоят и после огня
export function buildPails(m, g, P) { for (const r of RODS) if (r.seat === PAIL) seatAt(m, g, P, r, PAIL); }
// удочки, рогульки, стулья, ящики, чурбаки — дерево
export function woodRods(m, g, P, wl) {
  for (const r of RODS) { const d = dirAt(P, r.a), F0 = footOf(P, g, wl, r.a), [bx, bz] = P(r.a, 1.17), t = tipOf(P, wl, r); fork(m, ...F0, d);
    const A = [bx, g(bx, bz) + 0.5, bz], F = [F0[0] + 0.1, F0[1] + 2.3, F0[2]]; m.tube([A, F, [mix(F[0], t[0], 0.45), mix(F[1], t[1], 0.56), mix(F[2], t[2], 0.45)], [mix(F[0], t[0], 0.8), mix(F[1], t[1], 0.93), mix(F[2], t[2], 0.8)], t], u => 0.27 - 0.17 * u, 4, { ...T(r.tone), cap: true });
    if (r.seat !== PAIL) seatAt(m, g, P, r, r.seat); }
  // свободное место: рогулька стоит, стульчик отодвинут вполоборота
  { const d = dirAt(P, FREE), [sx, sz] = P(FREE + 0.02, 1.34); fork(m, ...footOf(P, g, wl, FREE), d); m.push().move(sx, g(sx, sz), sz).rotY(Math.atan2(-d[0], -d[1]) + 0.75); SEATS[0](m, 0.5); m.pop(); }
}
// от них — головни рогулек, в ряд, и на свободном месте тоже
export function ashRods(m, g, P, wl) { [...RODS.map(r => r.a), FREE].forEach((a, i) => { const [x, y, z] = footOf(P, g, wl, a), d = dirAt(P, a), h = 1.1 + 1.3 * hh(i, 6, 5); stub(m, [x, y - 0.8, z], [x + 0.25 * d[0], y + h, z + 0.25 * d[1]], 0.26, i + 20, 4); }); }
// вблизи: банки — под червей и под улов; у каждой удочки — катушка: сгорела удочка — катушка лежит на берегу
export function nearRods(m, g, P) {
  const burnt = fell(g, 'lake', 30); RODS.forEach((r, i) => { const [x, z] = P(r.a + 0.035, 1.2), y = g(x, z), [u, v] = P(r.a, 1.14); m.push().move(x, y, z); if (i % 3 === 1) { m.lathe([[0.75, 0], [0.75, 1.5], [0.62, 1.7], [0.66, 1.9]], 9, { smooth: true, ...T(0.84) }); m.poly(m.ring(9, 0.06, 0.7), NIGHT); } else { m.lathe([[0.55, 0], [0.55, 0.85], [0.47, 0.85], [0.47, 0.5]], 9, { smooth: true, ...T(0.5) }); m.push().move(0.5, 0.85, 0).rotZ(-0.9).lathe([[0.53, 0], [0.53, 0.06]], 9, { cap: 'ud', ...T(0.74) }).pop(); m.poly(m.ring(9, 0.5, 0.47), T(0.1)); } m.pop();
    m.push().move(u, g(u, v) + (burnt ? 0.3 : 1.5), v).rotZ(burnt ? 0.25 : Math.PI / 2).lathe([[0.42, -0.24], [0.28, -0.16], [0.28, 0.16], [0.42, 0.24]], 8, { cap: 'ud', ...T(0.7) }).pop(); });
}

// ── ЖИВОЕ ── лески с поплавками; скелет под крючком
export const RISE = { UP: 1.3, HOLD: 2.6, DOWN: 1.5, FIRST: 7, EVERY: 31, R: 130 }, SHOW = RISE.UP + RISE.HOLD + RISE.DOWN;
export const heave = t => (t <= 0 || t >= SHOW ? 0 : t < RISE.UP ? smooth(t / RISE.UP) : t < RISE.UP + RISE.HOLD ? 1 - 0.07 * Math.abs(Math.sin((t - RISE.UP) * 2.4)) : 1 - smooth((t - RISE.UP - RISE.HOLD) / RISE.DOWN));
export function liveRods(m, tk, E, g, mem, P, wl, oil) {
  const t = Math.max(0, tk) / 60, dt = mem.rt === undefined ? 0 : cl(t - mem.rt, 0, 0.2), d = Math.hypot((E.x ?? 0) - 1, (E.z ?? 0) + 4); mem.rt = t; if (d > 190) { mem.up = undefined; return; }
  if (mem.up === undefined) { mem.up = -RISE.FIRST; mem.no = (mem.no ?? 2) + 1; } mem.up += dt; if (mem.up > SHOW) { mem.up = -RISE.EVERY + SHOW; mem.no++; }
  const who = Math.floor(RODS.length * 0.999 * roll(mem.no, 41)), ht = heave(mem.up), mids = mem.mids ||= RODS.map(r => midOf(P, r, tipOf(P, wl, r))), o = { ...T(0.86), id: m.id() }, w = E.calm ? 0 : (E.wx || 0) * 0.9;
  const bob = (i, x, y, z) => m.push().move(x, y, z).lathe([[0, -0.7], [0.27, 0], [0, 0.5]], 4, { smooth: true, ...(i % 2 ? BONE_D : T(0.24)) }).pop();
  RODS.forEach((r, i) => { const a = tipOf(P, wl, r);
    // удочка сгорела — у каждой свой черёд: лески нет, поплавок лёг на гладь там, где висел; всплывает скелет — поплавок отходит в сторону
    if (!dreamt(g) && (g.apart === false ? g.ash : past('lake', ...mids[i]) > 22)) { const q = i === who ? 1.1 * smooth(ht * 2.5) : 0; m.push().move(a[0] + q, wl + 0.16, a[2] + 0.3 * q).rotZ(1.15).rotX(i).move(0, 0.1, 0); bob(i, 0, 0, 0); m.pop(); return; }
    const sw = w * (0.6 + 0.4 * Math.sin(t * 1.1 + i)) + 0.1 * Math.sin(t * 0.7 + i * 1.9), b = [a[0] + sw, wl + SPAN, a[2] + 0.1 * Math.sin(t * 0.5 + i)], q = f => [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)];
    m.tube([a, b], 0.045, 3, o); bob(i, ...q(1 - 1.5 / (r.h - SPAN)));
    m.tube([b, [b[0] + 0.04, b[1] - 0.48, b[2]], [b[0] + 0.38, b[1] - 0.28, b[2]]], 0.06, 3, o);                                                       // крючок — над водой
    m.push().move(a[0], a[1] - 0.12, a[2]).lathe([[0.42, -0.6], [0.3, -0.15], [0, 0.04]], 5, { smooth: true, ...BONE }).pop(); });
  if (ht <= 0) return;
  // скелет стоймя: рот — к крючку; над водой голова и два позвонка, остальное уходит в черноту
  const r = RODS[who], a = tipOf(P, wl, r), face = dirAt(P, r.a), sh = Math.floor(t * 8.5); m.push().move(a[0], wl - 3.1 + 3.55 * ht, a[2]).rotY(Math.atan2(face[0], face[1])).rotX(0.12 * Math.sin(t * 1.7));
  m.taper(-0.55, -0.42, 0.55, 0.42, 1.2, -0.32, -0.2, 0.32, 0.24, 2.5, { ...BONE, id: 206 }); for (const s of [-1, 1]) m.box(s * 0.36 - 0.14, 1.75, 0.3, s * 0.36 + 0.14, 2.05, 0.46, { ...NIGHT, id: 206 }); m.box(-0.3, 2.42, 0.06, 0.3, 2.6, 0.3, { ...NIGHT, id: 206 });
  for (let k = 0; k < 3; k++) { m.box(-0.15, 1.2 - k - 1 + 0.06, -0.15, 0.15, 1.2 - k, 0.15, oil(k, sh)); if (k < 2) for (const s of [-1, 1]) m.box(s > 0 ? 0.15 : -0.95 + k * 0.1, 0.72 - k, -0.12, s > 0 ? 0.95 - k * 0.1 : -0.15, 0.95 - k, 0.12, oil(k + 2, sh)); } m.pop();
  // гладь его отпускает нехотя: одно кольцо, медленно
  { const f = cl(mem.up / SHOW), R = 0.9 + 2.2 * f, n = 16, id = m.id(); for (let i = 0; i < n; i++) { const p = (q, rr) => [a[0] + Math.cos(q / n * TAU) * rr, wl + 0.07, a[2] + Math.sin(q / n * TAU) * rr]; m.quad(p(i, R), p(i + 1, R), p(i + 1, R + 0.14 * (1 - f) + 0.03), p(i, R + 0.14 * (1 - f) + 0.03), { tone: 1, code: C.BONE, emis: 0, id }); } }
}
