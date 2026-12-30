// ═══════════════════════════════════════
// ВХОДЫ В ПОДЗЕМКУ · решётка у газового фонаря (gas_grate, запад 6). Сцена канона: «Ты поддеваешь решётку у фонаря. Под ней — скобы вниз, в кирпичный свод. Снизу тянет паром и мокрой бумагой.
// Фонарь остаётся гореть. Он здесь один.» Фонарь стоит в низинке; решётка — там, куда стекает вода, в двух шагах от него, в куске мостовой: улицы больше нет. Решётку таскают в одну сторону: на камне дуги.
// Крюк, которым её поддевают, прислонён к фонарю. К прутьям прилип мокрый лист, и его треплет паром.
// Ответ: решётка со скрежетом съезжает и так лежит.
// ═══════════════════════════════════════
import { frame, feet, tray, smooth } from './waykit.js';
import { C, T, NIGHT, BONE, TAU, cl, mix, roll, soil, tuft, DIRT } from './way_low_kit.js';

export const AT = [4015, 10625], F = frame([-0.9, -0.436]);
const LAMP = F.own(4033 - AT[0], 10623 - AT[1]), H = 6.5, KERB = 9.2, G = 7.3, DEEP = -15, SHIFT = [12.6, 1.2, 0.2], state = { a: 0, hot: false };
const wet = [[-11.5, 9.4, 0.5, 3.3, 4.6], [3.4, 13.6, 2.1, 3.1, 4.3], [-4.6, -11.6, 1.2, 3, 4.2]];                      // листы, что вода прибила к камню
// ровно ли тут камень: круг вокруг решётки, у фонаря — своя плита
const onLamp = (x, z, r) => { const [u, v] = F.world(x - LAMP[0], z - LAMP[1]); return Math.abs(u) < 7 + r && Math.abs(v) < 7 + r; }, inPit = (x, z, r) => Math.abs(x) < KERB + 1.3 + r && Math.abs(z) < KERB + 0.9 + r;

// кусок мостовой: рядами, край рваный. rim — насколько точка внутри: 1 — у решётки и фонаря, 0 — край
const MID = [LAMP[0] * 0.3, LAMP[1] * 0.3], AX = Math.atan2(LAMP[0], LAMP[1]), rim = (x, z) => { const u = x - MID[0], v = z - MID[1], a = u * Math.sin(AX) + v * Math.cos(AX), b = u * Math.cos(AX) - v * Math.sin(AX), q = Math.atan2(b, a); return 1 - Math.hypot(a / 30, b / 23) * (1 + 0.1 * Math.sin(q * 3 + 1) + 0.07 * Math.sin(q * 7 + 2)); };
function setts(m, h) {
  const bed = m.id(), id = m.id(); for (let r = -16; r <= 13; r++) { const z = r * 2.42 + 0.3, off = (r & 1) * 1.7 + roll(r, 3); for (let k = -12; k <= 12; k++) { const x = k * 3.42 + off, q = roll(k * 3 + 90, r + 40), e = rim(x, z); if (e < 0.02 + 0.12 * roll(k, r + 61) || onLamp(x, z, 1.4) || inPit(x, z, 0)) continue;
    const G = (u, v) => [x + u, h(x + u, z + v) + 0.1, z + v]; m.quad(G(-1.72, 1.22), G(1.72, 1.22), G(1.72, -1.22), G(-1.72, -1.22), DIRT(h.tone * 0.34, bed, 0.003)); if (e < 0.05 + 0.2 * q * q || q > 0.975) continue;                  // гнездо, а камня в нём может и не быть
    const w = 1.5 - 0.1 * q, d = 1.04, y = h(x, z) + 0.36 + 0.24 * roll(k, r + 11) - 0.3 * smooth((0.16 - e) / 0.16), c = 0.1 * (roll(k, r + 51) - 0.5), t = 0.2 * (roll(k, r + 21) - 0.5), V = (u, v, g) => [x + u - c * v, y + g, z + v + c * u], n = roll(k, r + 31); m.quad(V(-w, d, t), V(w, d, -t), V(w, -d, t), V(-w, -d, -t), { ...T(0.29 + 0.15 * n * n), id }); } }
  // плита фонаря: закрывает низ столба
  { const o = { ...T(0.44), id: m.id() }, y = h(...LAMP) + 0.8; m.push().move(LAMP[0], 0, LAMP[1]).rotY(-F.rot); for (const [a, b, c, d] of [[-7, -3.02, -7, 7], [3.02, 7, -7, 7], [-3.02, 3.02, -7, -3.02], [-3.02, 3.02, 3.02, 7]]) m.box(a, y - 3, c, b, y, d, { ...o, skip: 'd' }); m.pop(); }
}
// колодец: борт камнем, стальной обод, кирпич вниз, скобы на дальней стенке; ниже — свод и вода
function shaft(m, h) {
  const y = 0.7, A = m.id(), B = m.id(); for (let k = 0; k < 4; k++) { m.push().rotY(k * Math.PI / 2); m.poly([[-KERB, y, KERB], [KERB, y, KERB], [H + 0.7, y, H + 0.7], [-H - 0.7, y, H + 0.7]], { ...T(0.52), id: k & 1 ? A : B }); m.quad([-KERB, y - 3, KERB], [KERB, y - 3, KERB], [KERB, y, KERB], [-KERB, y, KERB], { ...T(0.4), id: A }); m.pop(); }
  { const o = { ...T(0.3), id: m.id() }; for (let k = 0; k < 4; k++) { m.push().rotY(k * Math.PI / 2); m.poly([[-H - 0.7, y + 0.02, H + 0.7], [H + 0.7, y + 0.02, H + 0.7], [H, y - 0.5, H], [-H, y - 0.5, H]], o); m.pop(); } }
  // кирпич: ряды и стыки; светлее у верха
  const ln = m.id(); for (let k = 0; k < 4; k++) { m.push().rotY(k * Math.PI / 2); const id = m.id(), far = k === 0 ? 1 : 0.8; for (let r = 0; r < 8; r++) { const y0 = y - 0.5 - r * 2, y1 = y0 - 2, q = 1 - r / 10; m.quad([-H, y1, -H], [H, y1, -H], [H, y0, -H], [-H, y0, -H], { ...T(0.5 * q * far, { emis: 0.05 * q }), id }); m.quad([-H, y1 - 0.12, -H + 0.04], [H, y1 - 0.12, -H + 0.04], [H, y1 + 0.12, -H + 0.04], [-H, y1 + 0.12, -H + 0.04], { ...T(0.08), id: ln }); for (let j = 0; j < 4; j++) { const x = -H + 1.4 + (r & 1) * 1.9 + j * 3.6; if (x < H - 0.4) m.quad([x, y1, -H + 0.04], [x + 0.24, y1, -H + 0.04], [x + 0.24, y0, -H + 0.04], [x, y0, -H + 0.04], { ...T(0.08), id: ln }); } } m.pop(); }
  // свод — вдоль x: бока уходят вниз по дуге, внизу чёрная вода, в ней строкой небо
  { const R0 = 13, L = 34, n = 7, id = m.id(), cy = DEEP - 9, Q = k => { const a = 0.5 + k / n * 1.15; return [Math.sin(a) * R0, cy + Math.cos(a) * R0]; }; for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const [z0, y0] = Q(k), [z1, y1] = Q(k + 1), t = 0.44 * (1 - k / n); for (const [x0, x1, f] of [[-L, -12, 0.25], [-12, 0, 1], [0, 12, 1], [12, L, 0.25]]) m.quad([x0, y0, s * z0], [x1, y0, s * z0], [x1, y1, s * z1], [x0, y1, s * z1], { ...T(t * f, { emis: 0.03 * f }), id: id }); }
    m.quad([-L, DEEP - 13, -H], [L, DEEP - 13, -H], [L, DEEP - 13, H], [-L, DEEP - 13, H], NIGHT); const o = { ...T(0.6, { emis: 0.2 }), id: m.id() }; for (let k = 0; k < 5; k++) { const x = -5 + 2.4 * k + roll(k, 3), z = -4 + 8 * roll(k, 5); m.quad([x, DEEP - 12.96, z], [x + 2.6, DEEP - 12.96, z], [x + 2.6, DEEP - 12.96, z + 0.24], [x, DEEP - 12.96, z + 0.24], o); } m.quad([-L, DEEP - 40, -R0], [L, DEEP - 40, -R0], [L, DEEP + 6, -R0 - 0.2], [-L, DEEP + 6, -R0 - 0.2], NIGHT); }
  // скобы: середина стёрта до блеска
  { const o = { ...T(0.62, { emis: 0.12 }), id: m.id() }; for (let k = 0; k < 6; k++) { const yy = -2.6 - k * 4.4; m.tube([[1.2, yy, -H], [1.2, yy, -H + 2.2], [6, yy, -H + 2.2], [6, yy, -H]], 0.42, 5, k < 4 ? o : { ...T(0.4), id: o.id }); } }
}
// решётка: рама, прутья, две стяжки, кольцо; лежит на ободе
function grate(m, a) {
  const e = smooth(cl(a / 0.12, 0, 1)), y = 0.62 + 0.75 * e, o = { ...T(0.5), id: m.id() }, d = { ...T(0.24), id: m.id() }; m.push().move(SHIFT[0] * a, y, SHIFT[1] * a).rotY(SHIFT[2] * a).rotZ(-0.05 * Math.sin(Math.PI * a)); const t = 1.1;
  const bar = (x0, x1, z0, z1) => { m.quad([x0, t, z1], [x1, t, z1], [x1, t, z0], [x0, t, z0], o); m.quad([x0, 0, z1], [x1, 0, z1], [x1, t, z1], [x0, t, z1], d); m.quad([x1, 0, z1], [x1, 0, z0], [x1, t, z0], [x1, t, z1], d); m.quad([x0, 0, z0], [x0, 0, z1], [x0, t, z1], [x0, t, z0], d); m.quad([x1, 0, z0], [x0, 0, z0], [x0, t, z0], [x1, t, z0], d); };
  bar(-G, G, G - 1.3, G); bar(-G, G, -G, -G + 1.3); bar(-G, -G + 1.3, -G + 1.3, G - 1.3); bar(G - 1.3, G, -G + 1.3, G - 1.3); for (let k = 0; k < 6; k++) { const x = -4.9 + k * 1.96; bar(x - 0.42, x + 0.42, -G + 1.3, G - 1.3); } bar(-G + 1.3, G - 1.3, -0.5, 0.5);
  m.tube(Array.from({ length: 9 }, (_, k) => { const q = k / 8 * TAU; return [Math.cos(q) * 1.2, t + 0.3, G - 0.7 + Math.sin(q) * 1.2 - 1.4]; }), 0.26, 4, { ...BONE, id: m.id() }); m.pop();
}
// дуги на камне: сюда её и таскают
function scars(m, h) { const o = { ...T(0.9), id: m.id() }; for (const [z, l, s] of [[6.8, 1, 1], [6.2, 0.7, 2], [-6.4, 0.9, 3], [-7, 0.6, 4], [1.4, 0.45, 5]]) { const P = u => { const x = KERB - 1.6 + 13.4 * u, q = z + 2.6 * u * u; return [x, h(x, q) + 0.86, q]; }; for (let k = 0; k < 9; k++) { if (roll(k, s) < 0.3) continue; const A = P(k / 9 * l), B = P((k + 0.7 + 0.3 * roll(k, s + 9)) / 9 * l), w = 0.07 + 0.09 * roll(k, s + 5); m.quad([A[0], A[1], A[2] + w], [B[0], B[1], B[2] + w * 0.6], [B[0], B[1], B[2] - w * 0.6], [A[0], A[1], A[2] - w], o); } } }
// крюк у фонаря; лоток — от столба, через борт и вниз
function hook(m, h) { const [x, z] = LAMP, y = h(x + 4.4, z + 5) + 0.8, o = { ...T(0.62), id: m.id() }; m.tube([[x + 5.2, y, z + 5.4], [x + 1.5, y + 17, z + 1.3]], 0.42, 5, o); m.tube([[x + 1.5, y + 17, z + 1.3], [x + 0.6, y + 18.6, z + 1.1], [x + 1.4, y + 19.6, z + 2.4], [x + 2.6, y + 18.6, z + 3]], 0.4, 5, o); }
function cable(m, h) { const [x, z] = LAMP, X = -3.6, P = (u, v, d = 1.1) => [u, h(u, v) + d, v], a = [x + 4.2, h(x, z) + 1, z + 3.8]; tray(m, [a, P(mix(a[0], X, 0.6), mix(a[2], -13, 0.6)), P(X, -11.4), [X, 1.2, -KERB + 0.4]], { up: [0, 1, 0] }); tray(m, [[X, 1.2, -KERB + 0.4], [X, 1, -H + 0.5], [X, -6, -H + 0.5], [X, DEEP - 4, -H + 0.5]], { up: [0, 0, 1], led: false }); }
export function build(m, g, o = {}) { const h = soil(F, g); state.hot = !!o.hot; F.into(m); setts(m, h); shaft(m, h); scars(m, h); cable(m, h); hook(m, h); if (o.hot || !o.live) grate(m, o.hot ? 1 : 0); m.pop(); return m; }
// бумага и трава — сгорят
const sheet = (m, P, ink) => { for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) m.quad(P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j], ink); };
export function buildWet(m, g) { const h = soil(F, g); F.into(m); const row = { ...T(0.36), id: m.id() }; wet.forEach(([x, z, a, w, l], n) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v, e = 0) => { const k = (0.9 + 0.1 * Math.sin(v * 5 + n)) * l / 2 * u, q = w / 2 * v * (0.92 + 0.08 * Math.sin(u * 4 + n * 2)), X = x + c * k + s * q, Z = z - s * k + c * q; return [X, h(X, Z) + 0.8 + e + 0.16 * Math.sin(u * 5 + v * 3 + n) + 1.1 * Math.max(0, u * (n & 1 ? -1 : 1) + v * 0.8 - 1.05), Z]; }; sheet(m, [-1, -0.5, 0, 0.5, 1].map(u => [-1, -0.4, 0.4, 1].map(v => P(u, v))), { ...BONE, id: m.id() }); for (let k = 0; k < 6; k++) { const u = -0.72 + k * 0.25, e = k === 5 ? 0.1 : 0.72; for (let j = 0; j < 3; j++) { const v0 = -0.72 + (e + 0.72) * j / 3, v1 = -0.72 + (e + 0.72) * (j + 0.92) / 3; m.quad(P(u, v0, 0.05), P(u, v1, 0.05), P(u + 0.09, v1, 0.05), P(u + 0.09, v0, 0.05), row); } } });
  const o = { ...T(0.5), id: m.id() }; for (let k = 0; k < 16; k++) { const a = roll(k, 41) * TAU, r = 25 + 9 * roll(k, 43), x = Math.sin(a) * r, z = Math.cos(a) * r; tuft(m, x, h(x, z), z, 4, 2.6, k + 60, o); } m.pop(); return m; }

// пар: пряди из-под прутьев сходятся в одну ленту; рвётся она только вверху. Слабее четверти света не печатается — вышла бы тёмная дыра
function steam(m, tk, E, a) {
  const t = tk / 60 * (E.calm ? 0.35 : 1), wx = E.wx || 0.3, wind = E.wind || 0.2, [ox, oz] = F.own(wx, 0), far = cl((Math.hypot(E.x, E.z) - 40) / 120, 0, 1);
  for (const [i, x0, z0, tall, w0] of [[0, -6, -5.2, 46, 0.5], [1, 6, -5.4, 60, 0.66], [2, 5.8, 4.4, 26, 0.32]]) { const id = m.id(), at = u => { const y = u * tall, k = 1 - u, d = (4 + 34 * wind) * u ** 1.5; return [x0 * k * k + ox * d + (Math.sin(y * 0.15 - t * 1.5 + i * 2.1) * 1.8 + Math.sin(y * 0.06 - t * 0.7 + i * 4) * 3) * u ** 0.75, mix(1.6, -3, smooth((a - 0.3) / 0.6)) + y, z0 * k * k + oz * d + (Math.cos(y * 0.12 - t * 1.2 + i) * 1.6 + Math.sin(y * 0.05 - t * 0.6) * 2) * u]; }, wide = u => (w0 + 0.4 * far + 1.5 * u) * (0.8 + 0.3 * Math.sin(u * 21 - t * 2.6 + i));
    const strip = (p, q, n, lit, ends = 0) => m.tube(Array.from({ length: n + 1 }, (_, k) => at(mix(p, q, k / n))), v => Math.max(0.05, wide(mix(p, q, v)) * (ends ? ends * Math.sin(Math.PI * v) ** 0.8 : Math.min(1, (1 - v) * 5, 0.35 + v * 4))), 5, { tone: 0.06, code: C.GROUND, emis: lit + 0.12 * far, id });
    strip(0, 0.52, 9, 0.46); for (let k = 0; k < 4; k++) { const c = (k / 4 + t * 0.075 + i * 0.31) % 1, u = 0.46 + c * 0.48, l = 0.05 + 0.05 * roll(k, i), e = Math.sin(Math.PI * c) ** 0.7; if (e > 0.08) strip(u - l, Math.min(1, u + l), 4, 0.42 - 0.16 * (u - 0.46), e); } }
}
// лист на прутьях: прилип углом, пар его треплет
function leaflet(m, tk, a, E) {
  const t = tk / 60 * (E.calm ? 0.4 : 1), q = SHIFT[2] * a + 0.5, c = Math.cos(q), s = Math.sin(q), X = SHIFT[0] * a - 2.4, Z = SHIFT[1] * a + 1.2, k0 = 0.7 + 0.75 * smooth(a / 0.12), blow = 1 - 0.55 * smooth(a);
  const P = (u, v, e = 0) => { const up = u * u * blow * (3.2 + 1.2 * Math.sin(t * 5.1 + u * 3) + 0.6 * Math.sin(t * 8.7 + v)), U = u * 4.9 - 0.32 * up * u, V = v * 1.75; return [X + c * U + s * V, k0 + 1.2 + e + up + 0.35 * v * v * u + 0.24 * v * Math.sin(t * 4 + u * 4) * u, Z - s * U + c * V]; };
  sheet(m, [0, 0.2, 0.4, 0.6, 0.8, 1].map(u => [-1, -0.33, 0.33, 1].map(v => P(u, v))), { ...BONE, id: m.id() }); const row = { ...T(0.36), id: m.id() }; for (let k = 0; k < 5; k++) { const u = 0.16 + k * 0.16, e = k === 4 ? 0 : 0.7; for (let j = 0; j < 2; j++) { const v0 = -0.7 + (e + 0.7) * j / 2, v1 = v0 + (e + 0.7) * 0.44; m.quad(P(u, v0, 0.07), P(u, v1, 0.07), P(u + 0.05, v1, 0.07), P(u + 0.05, v0, 0.07), row); } }
}

// ответ: сперва приподнялась, потом едет со скрежетом, с одной остановкой
export const slide = t => { const k = cl((t - 0.25) / 1.7, 0, 1); return 0.08 * smooth(t / 0.3) + 0.92 * (k < 0.45 ? 0.5 * smooth(k / 0.45) : k < 0.56 ? 0.5 : 0.5 + 0.5 * smooth((k - 0.56) / 0.44)); };
export function live(m, tk, E, g, mem) {
  const t = E.deed ?? Infinity, on = Number.isFinite(t), a = on ? slide(t) : 0; state.a = a;
  if (on && !mem.said) { mem.said = true; if (t < 0.6 && E.sfx) { E.sfx.clank?.(); E.sfx.brick?.(); } } if (on && t > 1.95 && !mem.down) { mem.down = true; if (t < 2.4 && E.sfx) E.sfx.thud?.(0.35); }
  F.into(m); grate(m, a); if (!E.paper) leaflet(m, tk, a, E); else leaflet(m, 0, a, E); steam(m, tk, E, a); m.pop();
}
const FEET = feet(F, [[0, 0, 7.4], [-4, -4, 4], [4, -4, 4], [-4, 4, 4], [4, 4, 4], [LAMP[0] + 4.6, LAMP[1] + 4.6, 3]]), OPEN = 5;                    // упор над ямой — только когда решётка снята
export const GRATE = ['way_grate', AT, { stone: true }, build, 1, [0, 0], FEET, [-32, 14, -28, 28], { live, lives: [], holes: [['p', ...[[-H, -H], [H, -H], [H, H], [-H, H]].map(([x, z]) => F.world(x, z))]], feetOn: i => i >= OPEN || state.a > 0.4 || state.hot, view: [70, -6] }];
export const WET = ['way_grate_wet', AT, { of: 'way_grate' }, buildWet, 1, [0, 0], [], null, {}];
export const DOOR = { station: 'gas_grate', thing: 'way_grate', at: AT, out: [-0.9, -0.436], steps: 8, how: 'rungs', h: 2 };
