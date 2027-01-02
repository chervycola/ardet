// ═══════════════════════════════════════
// КРАТЕР — место городка crater (src/world/locations.js:47), достроен 02.01.2027 (weave/QUALITY_2027-01-02.md). Чаша, стекло на дне, монета и мох — townfar.js, как были.
//   В осмотре: «Монета расплавила песок и навсегда осталась неподъёмной, будто кто-то до пожара бросил её, загадав желание. Жар сплавил стороны в одну поверхность. Ни орла, ни решки — гладкий диск. В центре — мох…»
//   Что видно: над ямой стоят козлы из трёх брёвен, с блока к монете спущена цепь. Рядом лом, которым её поднимали до того: согнулся дугой.
//   По краю ямы — стеклянная корона: расплавленный песок плеснул и застыл на лету, зубцами с каплей на конце, как плещет молоко от капли на снимке Эджертона (1957). Монета упала каплей и стала короной; крона — тоже монета. С юга зубцы обломаны: там сходят.
//   Что случается: взялся поднять монету сам — цепь натягивается вместе с тобой, скрипит блок; держит, дрожит — и отпускает. Монета не шевельнулась. Ночью в стекле на дне стоят звёзды.
//   Огонь яму обходит, а козлы нет (ruins.js RUIN_KEEP, q_ash.js): стоят, но чёрные, обгоревшие вдвое тоньше, как спички. Цепь висит, и тянуть её больше некому. Монета та же. Мера места — 2, меры здесь — до неё. Чистый модуль; проверка — test/q_crater.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, BONE_D, NIGHT, TAU } from './inks.js';
import { dice } from './ruinkit.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { fell, CHAR } from './q_ash.js';

export const PIT0 = { Z: -20, R: 15, COIN: 1.9 };                                             // середина ямы, гребень вала, радиус монеты (townfar.js CR)
export const HOIST = { TOP: 31, R: 18.6, A: [0.52, 2.62, 4.55] };                             // козлы: рост, где стоят ноги, под какими углами (0 — к идущему с юга); между первой и третьей — проход
const GLASS = tone => ({ tone, code: 0, emis: 0.02 }), at = (a, r) => [Math.sin(a) * r, PIT0.Z + Math.cos(a) * r];
// корона: зубцы по кругу; к югу — обломаны, там сходят к монете
export const PRONGS = Array.from({ length: 19 }, (_, k) => { const a = k / 19 * TAU + 0.12 * (hh(k, 1, 7) - 0.5), s = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return { a, h: s < 0.62 ? 0.7 + 0.5 * hh(k, 2, 7) : 3.6 + 4.2 * hh(k, 3, 7), cut: s < 0.62 || k === 8 }; });
// держат: пята и наклон каждого бревна, каждый целый зубец: сквозь стекло и дерево не проходят, между зубцами — шагают. Сплошным кольцом корону не замыкать: через яму идут две тропы — к трассе и к канцелярии (src/world/townPaths.js)
export const HOIST_FEET = [...HOIST.A.flatMap(a => [[...at(a, HOIST.R), 1], [...at(a, HOIST.R * 0.8), 1]]), ...PRONGS.filter(p => !p.cut).map(p => [...at(p.a, PIT0.R + 1.5), 0.9])];

export function buildHoist(m, g, Y) {
  const ground = (x, z) => Y(x, z) ?? g(x, z);
  // корона: от гребня вверх и наружу, тонеет к концу; на конце капля; между зубцами стекло провисает дугой
  { const base = m.id(), N = PRONGS.length; PRONGS.forEach((p, k) => { const q = PRONGS[(k + 1) % N], da = ((q.a - p.a + TAU) % TAU), id = k % 2 ? base : m.id(), f = (a, r, h) => { const [x, z] = at(a, r); return [x, ground(...at(a, PIT0.R + 0.4)) - 0.2 + h, z]; }, w = 0.085, out = 1.9 + 0.5 * hh(k, 4, 7), tip = f(p.a, PIT0.R + 0.5 + out * (p.cut ? 0.3 : 1), p.h), o = { ...GLASS(0.56 + 0.2 * hh(k, 5, 7)), id }, L = f(p.a - w, PIT0.R + 0.3, 0), R = f(p.a + w, PIT0.R + 0.3, 0), B = f(p.a, PIT0.R + 1.5, 0), F = f(p.a, PIT0.R - 0.5, 0);
      m.tri(F, R, tip, o); m.tri(R, B, tip, { ...o, tone: o.tone * 0.6 }); m.tri(B, L, tip, { ...o, tone: o.tone * 0.45 }); m.tri(L, F, tip, o); if (!p.cut) m.push().move(...tip).lathe([[0, -0.42], [0.36, -0.1], [0.3, 0.24], [0, 0.46]], 6, { smooth: true, ...GLASS(0.9) }).pop();
      for (let i = 0; i < 3; i++) { const u = i / 3, v = (i + 1) / 3, hh0 = t => 1.25 * (4 * (t - 0.5) ** 2) + 0.25, a0 = p.a + da * u, a1 = p.a + da * v; m.quad(f(a0, PIT0.R + 0.2, 0), f(a1, PIT0.R + 0.2, 0), f(a1, PIT0.R + 0.75, hh0(v)), f(a0, PIT0.R + 0.75, hh0(u)), { ...GLASS(0.66), id: base }); m.quad(f(a1, PIT0.R + 1.6, -0.1), f(a0, PIT0.R + 1.6, -0.1), f(a0, PIT0.R + 0.75, hh0(u)), f(a1, PIT0.R + 0.75, hh0(v)), { ...GLASS(0.34), id: base }); } }); }
  // козлы: вверху связаны цепью в пять оборотов; под каждой ногой — пята
  HOIST.A.forEach(a => { const [x, z] = at(a, HOIST.R); m.push().move(x, g(x, z) - 0.2, z).rotY(a); m.lathe([[2, 0], [1.7, 0.9], [0.9, 1.2]], 7, { ...T(0.2) }); m.pop(); });
  for (let i = 0; i < 5; i++) { const y = HOIST.TOP - 1 + i * 0.55, r = 1.5 + 0.12 * (i % 2); m.tube(Array.from({ length: 9 }, (_, q) => [Math.sin(q / 8 * TAU) * r, y + 0.25 * Math.sin(q * 2 + i), PIT0.Z + Math.cos(q / 8 * TAU) * r]), 0.2, 3, T(0.6)); }
  // лом: концом под монетой, согнулся дугой, другой конец — на валу
  { const a = -1.35, [x1, z1] = at(a, 15.6), [x0, z0] = at(a, 2), y0 = ground(x0, z0) + 0.5, y1 = ground(x1, z1) + 1.4; m.sweep([[x0, y0, z0], [mix(x0, x1, 0.3), y0 + 2.2, mix(z0, z1, 0.3)], [mix(x0, x1, 0.66), y1 + 2.4, mix(z0, z1, 0.66)], [x1, y1, z1]], () => 0.34, 6, { ...T(0.72), fine: 4, cap: 'ab' }); }
}

// три бревна: концы торчат врозь. После огня — те же три, чёрные: концов над вязкой нет, тело объедено неровно
export function woodHoist(m, g) {
  HOIST.A.forEach((a, k) => { const [x, z] = at(a, HOIST.R), y = g(x, z), ov = at(a + Math.PI, 2.6); m.tube([[x, y - 1.6, z], [x * 0.52, mix(y, HOIST.TOP, 0.48) + 0.4, PIT0.Z + (z - PIT0.Z) * 0.52], [0, HOIST.TOP + 0.3 * k, PIT0.Z], [ov[0], HOIST.TOP + 4.4 + k * 0.8, ov[1]]], u => 0.86 - 0.34 * u, 7, { ...T(0.26 + 0.07 * k, { hatch: 'along' }), cap: true }); });
}
export function ashHoist(m, g) {
  HOIST.A.forEach((a, k) => { const [x, z] = at(a, HOIST.R), y = g(x, z), n = 7, o = CHAR(m), P = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, w = 0.5 * (hh(i, k, 31) - 0.5) * (i && i < n ? 1 : 0), e = k * 0.3 + 0.7; return [x * (1 - u) + w, mix(y - 1.6, HOIST.TOP + e, u) + 0.9 * Math.sin(u * Math.PI), PIT0.Z + (z - PIT0.Z) * (1 - u) + w]; }); m.tube(P, u => (0.82 - 0.36 * u) * (0.62 + 0.42 * hh(Math.round(u * n), k, 33)), 6, { ...o, cap: true }); });
}

// ── ЖИВОЕ ── цепь: провисает; взялся за монету — натянулась, держит, отпустила
export const PULL = { R: 54, UP: 1.3, HOLD: 1.9, DOWN: 1.5, REST: 40 }, LIFT = PULL.UP + PULL.HOLD + PULL.DOWN;
// натяжение в секунду t от начала: 0 — висит, 1 — струной. Держит — дрожит; срывается рывком, с отдачей
export const strain = t => (t < 0 || t > LIFT + 2 ? 0 : t < PULL.UP ? smooth(t / PULL.UP) : t < PULL.UP + PULL.HOLD ? 1 : Math.exp(-(t - PULL.UP - PULL.HOLD) * 2.6) * Math.cos((t - PULL.UP - PULL.HOLD) * 9));
const CLANK = [0.5, b => b.hit(0.9, [[620, 0.5, 0.03], [1240, 0.5, 0.02], [2380, 0.3, 0.012]], 0.8).hit(0.5, [[540, 0.5, 0.03], [1120, 0.4, 0.02]], 0.8, 0.09).hit(0.35, [[700, 0.5, 0.03], [1480, 0.4, 0.016]], 0.8, 0.21)], GROAN = [1.5, b => b.hit(0.6, [[118, 0.6, 0.09], [236, 0.4, 0.06]], 6).hit(0.5, [[126, 0.6, 0.09], [250, 0.4, 0.06]], 6, 0.35).hit(0.5, [[133, 0.6, 0.1], [262, 0.4, 0.06]], 6, 0.68).hit(0.4, [[139, 0.6, 0.1]], 6, 0.98)];
export function liveCrater(m, tk, E, g, mem, fl) {
  const t = Math.max(0, tk) / 60, dt = mem.t === undefined ? 0 : cl(t - mem.t, 0, 0.2), d = Math.hypot(E.x ?? 0, (E.z ?? 0) - PIT0.Z); mem.t = t; if (mem.s === undefined) mem.s = 99; const was = mem.s; mem.s += dt;
  // поднимаешь монету (дело F) — с тобой тянут все, кто был до тебя: цепь струной, держит, срывается
  const pull = E.deed >= 0 && E.deed < LIFT + 2 && !fell(g, 'crater'); if (pull) { if (!mem.in) { mem.in = true; sound(E, 'кратер: блок', GROAN, 0, PIT0.Z, { R: 130, lv: 0.05 }); } mem.s = E.deed; } else mem.in = false;
  const slip = PULL.UP + PULL.HOLD; if (was < slip && mem.s >= slip) sound(E, 'кратер: цепь', CLANK, 0, PIT0.Z, { R: 130, lv: 0.06 });
  const k = strain(mem.s), shake = mem.s > PULL.UP && mem.s < slip && !E.calm ? 0.07 * Math.sin(t * 71) : 0, sag = 1.5 * (1 - Math.abs(k)) * (k < 0 ? -1 : 1) + 0.12 * Math.sin(t * 0.9), low = fl + 1.3, top = HOIST.TOP - 2.6 - 0.35 * Math.max(0, k);
  // блок под козлами; цепь — звено вдоль, звено поперёк
  m.push().move(0, top, PIT0.Z); m.box(-0.55, -1.3, -0.4, 0.55, 1.1, 0.4, T(0.34)); m.push().rotX(Math.PI / 2).lathe([[1.05, -0.3], [0.82, -0.12], [0.82, 0.12], [1.05, 0.3]], 10, { ...T(0.7), cap: 'ud' }).pop(); m.tube([[0, 1, 0], [0, 2.9, 0]], 0.2, 4, T(0.6)); m.pop();
  const n = d < 150 ? 22 : 8, o = [T(0.78, { id: m.id() }), T(0.5, { id: m.id() })], P = f => [sag * Math.sin(f * Math.PI) + shake * Math.sin(f * 9), mix(top - 1.4, low, f), PIT0.Z + 0.35 * sag * Math.sin(f * Math.PI * 2)]; for (let i = 0; i < n; i++) { const a = P(i / n), b = P((i + 0.92) / n); m.tube([a, b], i % 2 ? 0.16 : 0.24, 4, o[i % 2]); }
  // клещи: держат монету за край
  for (const s of [-1, 1]) m.tube([[s * 0.15, low + 0.1, PIT0.Z], [s * 1.25, low - 0.1, PIT0.Z], [s * 2.15, low - 0.75, PIT0.Z], [s * 1.95, fl + 0.18, PIT0.Z]], 0.2, 4, { ...T(0.62), cap: true });
  // ночью в стекле стоят звёзды — те, что над головой
  if (E.sky && E.sky.night && d < 90) { const id = m.id(); for (let i = 0; i < 16; i++) { const a = roll(i, 31) * TAU, r = 4.6 + 3.6 * roll(i, 33), s = 0.05 + 0.05 * roll(i, 35), x = Math.sin(a) * r, z = PIT0.Z + Math.cos(a) * r; m.quad([x - s, fl + 0.05, z + s], [x + s, fl + 0.05, z + s], [x + s, fl + 0.05, z - s], [x - s, fl + 0.05, z - s], { tone: 1, code: C.LIT, emis: 0, id }); } }
}
// вблизи: царапины у края монеты — по одной от каждого, кто поднимал; крошево стекла; пуговица и две монетки, брошенные следом
export function nearCrater(m, g, fl) {
  const r = dice(37); { const id = m.id(); for (const [a, L] of [[-1.35, 1.7], [-1.22, 1.1], [1.75, 1.5], [0.2, 1.2], [0.05, 0.8], [3, 1.4], [2.84, 0.9], [4.2, 1]]) { const c = Math.sin(a), s = Math.cos(a), p = (q, w) => [c * q + s * w, fl + 0.37, PIT0.Z + s * q - c * w]; m.quad(p(1.86, 0.05), p(1.86, -0.05), p(1.86 - L * 0.5, -0.02), p(1.86 - L * 0.5, 0.02), { ...NIGHT, id }); } }
  { const id = m.id(); for (let i = 0; i < 34; i++) { const a = r(0, TAU), q = r(15.6, 20.5), [x, z] = at(a, q), y = g(x, z), s = r(0.12, 0.34); m.tri([x - s, y + 0.05, z], [x + s * 0.7, y + 0.05, z + s], [x + s * 0.2, y + r(0.3, 0.9), z - s * 0.3], { ...GLASS(r(0.5, 0.95)), id }); } }
  { const a = m.id(), b = m.id(); for (let i = 0; i < 46; i++) { const q = r(0, TAU), R = 2.1 + 2.6 * r(0, 1) ** 1.8, x = Math.sin(q) * R, z = PIT0.Z + Math.cos(q) * R, h = r(0.35, 0.95) * (R < 3.2 ? 1.2 : 0.8), lx = r(-0.15, 0.15); m.tri([x - 0.05, fl, z], [x + 0.05, fl, z], [x + lx, fl + h, z], { ...T(0.6), id: a }); m.box(x + lx - 0.08, fl + h, z - 0.08, x + lx + 0.08, fl + h + 0.22, z + 0.08, { ...T(i % 4 ? 0.82 : 0.4), id: b, skip: 'd' }); } }      // мох у монеты цветёт: коробочки на ножках, к ней гуще
  for (const [x, z, s, tn] of [[3.3, 2.6, 0.34, 0.9], [-4.1, 3.4, 0.3, 0.7], [-2.6, -4.4, 0.32, 0.8]]) m.push().move(x, fl + 0.04, PIT0.Z + z).lathe([[s, 0], [s, 0.08], [0, 0.09]], 9, { smooth: true, ...T(tn) }).pop();
}
