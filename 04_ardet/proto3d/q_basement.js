// ═══════════════════════════════════════
// ЗАТОПЛЕННЫЙ ПОДВАЛ — место городка basement (src/world/locations.js), достроен 02.01.2027 (weave/QUALITY_2027-01-02.md). Пять углов, марш, вода, дверь и слова на стене — townfar.js, townink.js, как были.
//   В осмотре: «Бетонный спуск в темноту. Вода стоит по пояс. На стене — граффити: „Iä! Iä! Shub—“. Надпись обрывается. Углов в подвале — пять». У двери карандашом: «Звонить три раза. Если откроют — не заходи».
//   Что видно: дом над подвалом сошёл, остался угол с обоями: окно без стёкол, полка, на ней две банки с закатками и светлые кольца от остальных. Остальные — внизу: плавают.
//   Огурцы, помидоры, перец, крышка под тряпочкой — как у всех. Ходят по воде кругом, тихо постукивая; каждая доплывает до пятого угла, уходит в него и чуть погодя всплывает в первом. Одну хозяйка не подписала: в ней что-то с присосками, лавровый лист и горошина перца.
//   Ничего не происходит. Это просто кладовка.
//   Огонь яму и воду обходит, а комнату нет (ruins.js RUIN_KEEP, q_ash.js): обои, рама и полка сгорели, от угла — голый кирпич с дырой окна. Банки внизу плавают, как плавали: до них огонь не достал.
//   Мера места — 2, меры здесь — до неё. Чистый модуль; проверка — test/q_basement.mjs.
// ═══════════════════════════════════════
import { T, BONE_D, TAU } from './inks.js';
import { dice } from './ruinkit.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { fell } from './q_ash.js';

// банка: низ в начале осей. Прямые бока, плечо, узкое горло, тёмная крышка — по ним её и узнают; штрих по стеклу — вдоль. what — что в ней: 0 огурцы, 1 помидоры, 2 перец, 3 — та, неподписанная: на прочих наклеен ярлык
export function jar(m, what, far = false) {
  const n = far ? 6 : 8; m.lathe([[0.86, 0], [1.12, 0.25], [1.12, 2.6], [0.68, 3.12], [0.68, 3.3]], n, { smooth: true, ...T(0.9, { id: m.id() }), hatch: 'along' }); m.lathe([[0.86, 3.2], [0.88, 3.68], [0, 3.76]], n, { smooth: true, ...T(0.1), id: m.id() }); if (far) return;
  const P = (a, y, r = 1.13) => [Math.sin(a) * r, y, Math.cos(a) * r], d = T(what === 1 ? 0.3 : 0.14, { id: m.id() });
  if (what === 0) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, w = 0.33; m.poly([P(a - w * 0.7, 0.35), P(a + w * 0.7, 0.35), P(a + w, 0.95), P(a + w * 0.8, 2.2), P(a, 2.5), P(a - w * 0.8, 2.2), P(a - w, 0.95)], d); }
  else if (what === 1) for (let i = 0; i < 8; i++) { const a = i / 4 * TAU / 2 + (i > 3 ? 0.4 : 0), y = i > 3 ? 1.85 : 0.85, w = 0.38; m.poly(Array.from({ length: 7 }, (_, k) => P(a + Math.cos(k / 7 * TAU) * w, y + Math.sin(k / 7 * TAU) * 0.45)), d); }
  else if (what === 2) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; m.poly([P(a - 0.36, 2.3), P(a + 0.32, 2.35), P(a + 0.38, 1.3), P(a + 0.06, 0.45), P(a - 0.32, 1.3)], d); }
  else { const N = 13, at = k => { const f = k / N; return [0.3 + f * 7.4, 0.45 + 1.75 * f, 0.36 * (1 - 0.72 * f)]; }; for (let k = 0; k < N; k++) { const [a, y, w] = at(k), [b, z, v] = at(k + 1); m.quad(P(a, y - w), P(b, z - v), P(b, z + v), P(a, y + w), d); if (k % 2 === 0 && k < N - 2) { const s = w * 0.42; m.poly(Array.from({ length: 5 }, (_, q) => P(a + 0.26 + Math.cos(q / 5 * TAU) * s, y + 0.04 + Math.sin(q / 5 * TAU) * s, 1.16)), { ...BONE_D, id: m.id() }); } } m.poly([P(-0.5, 0.6), P(-0.28, 1.1), P(-0.42, 1.8), P(-0.64, 1.2)], T(0.3, { id: m.id() })); }      // присоски; лавровый лист
  if (what !== 3) { const a = 0.55, L = (u, y, r = 1.17) => P(a + u, y, r), id = m.id(); for (let k = 0; k < 2; k++) m.quad(L(-0.5 + k * 0.5, 1), L(k * 0.5, 1), L(k * 0.5, 1.9), L(-0.5 + k * 0.5, 1.9), { ...T(1), id }); m.quad(L(-0.34, 1.4, 1.2), L(0.3, 1.4, 1.2), L(0.3, 1.52, 1.2), L(-0.34, 1.52, 1.2), T(0.1, { id: m.id() })); }      // ярлык: строка от руки
}

// угол дома: [вдоль стены от угла, до, низ, верх у начала, верх у конца]; задняя стена — за кромкой, правая — вдоль правой; слева — марш, его не загораживать
const BACK = [[0, 5, 0, 19.5, 20.4], [5, 7.2, 0, 20.4, 18], [7.2, 12.6, 0, 7, 7], [7.2, 12.6, 15.4, 18, 18.6], [12.6, 15, 0, 18.6, 15], [15, 18, 0, 15, 8.4], [18, 22.5, 0, 8.4, 2.2]], SIDE = [[0, 4, 0, 19.5, 15.5], [4, 7.5, 0, 15.5, 7], [7.5, 12, 0, 7, 1.6]];
const onBack = (u, y, n = 0) => [20 - u, y, -38.6 + n], onSide = (u, y, n = 0) => { const c = 0.23, d = Math.sqrt(1 - c * c); return [20 + u * c - n * d, y, -38.6 + u * d + n * c]; };
export const WALL_FEET = [[17.4, 23, -40.2, -37], [19.4, 23.6, -38, -27]];
const SHELF = { U0: 0.9, U1: 6.6, Y: 10.6, D: 1.7 };
const footY = g => Math.min(g(20, -38.6), g(-2, -38.6)) - 0.6, WALLS = [[BACK, onBack], [SIDE, onSide]], topAt = (W, u) => { const s = W.find(([a, b, lo]) => !lo && u >= a && u < b); return s ? mix(s[3], s[4], (u - s[0]) / (s[1] - s[0])) : 0; };
// кладка: её огонь не берёт
export function buildCorner(m, g) {
  const y0 = footY(g); for (const [W, at] of WALLS) { const face = T(W === BACK ? 0.42 : 0.3, { id: m.id() }), back = T(0.3, { id: m.id() }), cut = T(0.7, { id: m.id() }), P = (u, y, n) => { const q = at(u, y, n); return [q[0], y0 + q[1], q[2]]; }; for (const [a, b, lo, ha, hb] of W) { m.quad(P(a, lo, 0), P(b, lo, 0), P(b, hb, 0), P(a, ha, 0), face); m.quad(P(b, lo, -1.3), P(a, lo, -1.3), P(a, ha, -1.3), P(b, hb, -1.3), back); m.quad(P(a, ha, 0), P(b, hb, 0), P(b, hb, -1.3), P(a, ha, -1.3), cut); if (lo) m.quad(P(a, lo, -1.3), P(b, lo, -1.3), P(b, lo, 0), P(a, lo, 0), T(0.12)); } const [, e, lo, , he] = W.at(-1); m.quad(P(e, lo, 0), P(e, lo, -1.3), P(e, he, -1.3), P(e, he, 0), cut); }
}
// комната: обои в полоску, окно без стёкол — косяки, крест, подоконник; полка с двумя банками; дранка на сломе. Всё это горит. Обои и полоса видны отовсюду: на ста пятидесяти единицах они вставали на глазах
export function cornerWood(m, g) {
  const y0 = footY(g); for (const [W, at, paper, ink] of [[BACK, onBack, 0.6, 0.3], [SIDE, onSide, 0.4, 0.62]]) { const P = (u, y, n) => { const q = at(u, y, n); return [q[0], y0 + q[1], q[2]]; }, o = T(paper, { id: m.id() }), l = T(ink, { id: m.id() }), end = W.at(-1)[1]; for (const [a, b, lo, ha, hb] of W) m.quad(P(a, lo, 0.07), P(b, lo, 0.07), P(b, hb - 0.3, 0.07), P(a, ha - 0.3, 0.07), o);
    for (let u = 0.5; u < end - 0.3; u += 1.5) { const h = Math.min(topAt(W, u), topAt(W, u + 0.16)) - 0.5; if (h > 1) m.quad(P(u, 0.2, 0.12), P(u + 0.16, 0.2, 0.12), P(u + 0.16, h, 0.12), P(u, h, 0.12), l); } }
  const P = (u, y, n) => { const q = onBack(u, y, n); return [q[0], y0 + q[1], q[2]]; }, bar = (u0, v0, u1, v1, n0, n1, o) => { const a = P(u0, v0, n0), b = P(u1, v1, n1); m.box(Math.min(a[0], b[0]), a[1], a[2], Math.max(a[0], b[0]), b[1], b[2], o); }, w = T(0.78), d = T(0.5); bar(7, 6.7, 12.8, 7.2, -1.5, 0.9, w); for (const u of [7.2, 12.1]) bar(u, 7, u + 0.5, 15.4, -0.9, 0.2, w); bar(7.2, 15, 12.6, 15.5, -0.9, 0.2, w); bar(9.7, 7, 10.1, 15.2, -0.7, -0.3, d); bar(7.4, 11.6, 12.4, 11.9, -0.7, -0.3, d);
  bar(SHELF.U0, SHELF.Y, SHELF.U1, SHELF.Y + 0.4, 0, SHELF.D, T(0.5)); for (const u of [SHELF.U0 + 0.6, SHELF.U1 - 0.9]) { const a = P(u, SHELF.Y, 0.1), b = P(u, SHELF.Y - 1.6, 0.1), c = P(u, SHELF.Y, SHELF.D - 0.2); m.tri(a, b, c, T(0.3)); }
  for (const [u, k] of [[1.9, 1], [5.6, 2]]) { const q = P(u, SHELF.Y + 0.4, 0.95); m.push().move(...q).scale(0.72); jar(m, k); m.pop(); }
  const r = dice(19), l = T(0.74, { id: m.id() }); for (let i = 0; i < 16; i++) { const u = r(12.8, 21), h = topAt(BACK, u), a = P(u, h - 0.5, -0.5), L = r(0.7, 2.4); m.tube([a, [a[0] + r(-0.3, 1), a[1] + L, a[2] + r(-0.2, 0.2)]], 0.09, 3, l); }
}
// вблизи: веточка на обоях; на полке кольца от остальных банок
export function nearCorner(m, g) {
  if (fell(g, 'basement')) return; const y0 = footY(g); for (const [W, at, t] of [[BACK, onBack, 0.3], [SIDE, onSide, 0.62]]) { const o = T(t, { id: m.id() }), P = (u, y, n = 0.13) => { const q = at(u, y, n); return [q[0], y0 + q[1], q[2]]; }, end = W.at(-1)[1]; for (let u = 0.5; u < end - 0.3; u += 1.5) { const h = topAt(W, u) - 0.5; for (let y = 1.4 + (Math.round(u * 2) % 2) * 1.3; y < h - 1; y += 2.6) { const c = u + 0.82; if (W === BACK && ((c > 6.6 && c < 13) || (c > SHELF.U0 && c < SHELF.U1 && Math.abs(y - SHELF.Y) < 1.9))) continue; if (topAt(W, c) < y + 1.1) continue; for (const q of [0.5, 2.6, 4.7]) m.tri(P(c, y), P(c + Math.cos(q) * 0.42, y + Math.sin(q) * 0.42), P(c + Math.cos(q + 0.5) * 0.3, y + Math.sin(q + 0.5) * 0.3), o); } } }
  const id = m.id(); for (const u of [2.9, 3.75, 4.6]) { const q = onBack(u, SHELF.Y + 0.42, 0.95); m.poly(Array.from({ length: 9 }, (_, k) => [q[0] + Math.sin(k / 9 * TAU) * 0.62, y0 + q[1], q[2] + Math.cos(k / 9 * TAU) * 0.62]), T(0.8, { id })); }
}

// ── ЖИВОЕ ── банки ходят по кругу; пятый угол их берёт
export const LOOP = [[-15, -20.6], [-11.6, -27], [12.4, -28.2], [15.6, -20.6], [0, -11.2]], JARS = [0, 1, 0, 3, 2, 1, 0], DRIFT = 0.42, SINK = 4.2;                     // путь; что в каких; ход, ед/с; сколько ед. пути уходит под воду и всплывает
const LEN = LOOP.slice(1).map((p, i) => Math.hypot(p[0] - LOOP[i][0], p[1] - LOOP[i][1])), ROUND = LEN.reduce((a, b) => a + b, 0) + 9;      // девять — столько её нет: путь из пятого угла в первый
// где банка: s — путь от первого угла. down — насколько ушла (0 плывёт, 1 нет её)
export function jarAt(s) { s = ((s % ROUND) + ROUND) % ROUND; const all = ROUND - 9, down = s > all ? 1 : Math.max(smooth(cl((s - all + SINK) / SINK)), 1 - smooth(cl(s / SINK))); let i = 0, q = Math.min(s, all - 1e-6); while (q > LEN[i]) q -= LEN[i++]; const f = q / LEN[i], a = LOOP[i], b = LOOP[i + 1]; return { x: mix(a[0], b[0], f), z: mix(a[1], b[1], f), down }; }
const TINK = [0.5, b => b.hit(0.7, [[1880, 0.5, 0.07], [3060, 0.35, 0.045], [4400, 0.2, 0.02]], 0.4).hit(0.25, [[2010, 0.5, 0.05], [3240, 0.3, 0.03]], 0.4, 0.12)];
export const TAPS = 13;                                                                        // раз во столько секунд, да не по часам, две соседние сходятся и стукаются
export const tapAt = n => TAPS * (n + 0.35 * roll(n, 65)), tapOf = t => { let n = Math.floor(t / TAPS); if (t < tapAt(n)) n--; return [n, t - tapAt(n)]; };            // n-й раз сдвинут внутри своего круга: ровный стук слышен часами; [который раз, сколько секунд от его начала]
export function liveJars(m, tk, E, mem, wl) {
  const t = Math.max(0, tk) / 60, d = Math.hypot(E.x ?? 0, (E.z ?? 0) + 20); if (d > 130) return; const [n, u] = tapOf(t), who = Math.floor(JARS.length * 0.999 * roll(n, 61)), near = Math.sin(cl(u / 6.5) * Math.PI) ** 2, gap = ROUND / JARS.length;
  JARS.forEach((what, i) => { const next = (who + 1) % JARS.length, push = i === who ? near * (gap - 2.55) / 2 : i === next ? -near * (gap - 2.55) / 2 : 0, p = jarAt(t * DRIFT + i * gap + push); if (p.down > 0.98) return; m.push().move(p.x, wl + 0.25 - 3.2 * p.down + 0.08 * Math.sin(t * 1.3 + i * 2), p.z).rotY(t * 0.1 + i * 1.7).rotZ(0.72 + 0.1 * Math.sin(t * 0.9 + i) - 0.4 * p.down).rotX(0.35 * Math.sin(t * 0.21 + i * 3)).move(0, -2, 0); jar(m, what, d > 60); m.pop(); });      // закрытая банка плавает наклонясь, горлом вверх
  if (mem.u !== undefined && mem.u < 3.25 && u >= 3.25 && d < 60 && !E.seam && !E.paper) { const p = jarAt(t * DRIFT + who * gap + gap / 2); sound(E, 'подвал: банки', TINK, p.x, p.z, { R: 110, lv: 0.03, rate: 0.9 + 0.2 * roll(n, 63) }); } mem.u = u;
}
