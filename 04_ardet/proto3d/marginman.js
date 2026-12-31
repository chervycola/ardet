// ═══════════════════════════════════════
// НА ПОЛЯХ — ФИГУРКА В УГЛУ СТРАНИЦЫ (weave/MARGIN_ROT_2026-12-31.md §2, шаги 9–10): странник, каким его рисуют от скуки в тетради. Из построений — овал, хребет, оси
// и суставы голубым, — а поверх графитом то, по чему его узнают: пыльник и капюшон с тьмой (src/sprites/wardrobe.js: «лица нет — капюшон и тьма… огонёк у сердца»).
// Огонёк у сердца и два уголька под капюшоном печатаются целыми, что бы ни творилось с листом (замысел §3): по ним его видно и в рисунке с ноготь.
// Отдаёт не картинку, а штрихи: { ink, pts, w, close, fill } — точки в ростах фигуры, x — вперёд (или вправо), y — вверх от земли. Рисуют их двое: лист в руках — карандашом
// (marginflip.js), падение — точками кадра (marginfall.js). Чистый счёт, без холста.
//   manPose(ph, run)      — суставы идущего и бегущего: восемь поз на шаг левой и правой, между ними — плавно;
//   manSide(P, o)         — он же сбоку, штрихами;   manStand(o) — стоит, повёрнут как угодно: спиной, боком, лицом.
// ═══════════════════════════════════════
const TAU = Math.PI * 2, RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };
// по кругу через восемь поз — гладко (Катмулл — Ром)
const turn = (L, ph) => { const n = L.length, u = ((ph % 1) + 1) % 1 * n, i = Math.floor(u), t = u - i, a = L[(i + n - 1) % n], b = L[i % n], c = L[(i + 1) % n], d = L[(i + 2) % n]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };

// мера: рост — единица. Ноги длиннее правды на волос — рисунок с ноготь, а шаг должен читаться
export const BODY = { hip: 0.515, thigh: 0.245, shank: 0.235, heel: 0.036, toe: 0.1, sole: 0.04, spine: 0.285, neck: 0.055, head: 0.082, arm: 0.165, fore: 0.17, half: 0.1 };
// позы: бедро вперёд, колено назад, ступня носком вверх — градусы; первая — пятка встала. Шаг и бег — по раскадровкам походки: касание, осел, прошёл, оттолкнулся
const WALK = { t: [25, 18, 5, -7, -19, -15, 9, 25], k: [4, 17, 8, 4, 13, 47, 60, 28], f: [19, 2, 0, -5, -30, -60, -22, 9] };
const RUN = { t: [30, 9, -17, -31, -16, 18, 44, 46], k: [20, 42, 24, 30, 88, 113, 92, 46], f: [5, 0, -24, -64, -88, -62, -26, 5] };
const leg = (hx, hy, t, k, f) => {
  const a = t * RAD, b = (t - k) * RAD, c = f * RAD, B = BODY, kx = hx + Math.sin(a) * B.thigh, ky = hy - Math.cos(a) * B.thigh, ax = kx + Math.sin(b) * B.shank, ay = ky - Math.cos(b) * B.shank, cs = Math.cos(c), sn = Math.sin(c);
  return { hip: [hx, hy], knee: [kx, ky], ankle: [ax, ay], heel: [ax - cs * B.heel + sn * B.sole, ay - sn * B.heel - cs * B.sole], toe: [ax + cs * B.toe + sn * B.sole, ay + sn * B.toe - cs * B.sole] };
};
const low = L => Math.min(L.heel[1], L.toe[1]);
// высота таза на фазе: нижняя ступня стоит на земле; у бегущего между толчками земли нет — пролёт. Таблица, чтобы рост не дёргался между позами
const HIPS = {};
function hipAt(ph, run) {
  const key = Math.round(run * 8) / 8; let T = HIPS[key];
  if (!T) { const n = 48, raw = Array.from({ length: n }, (_, i) => { const p = i / n, y = q => { const G = mixGait(key); return low(leg(0, 0, turn(G.t, q), turn(G.k, q), turn(G.f, q))); }, u = (p * 2) % 1, fly = key * 0.055 * Math.sin(Math.PI * cl((u - 0.52) / 0.48)); return -Math.min(y(p), y(p + 0.5)) + fly; }); T = HIPS[key] = raw.map((_, i) => { let s = 0, w = 0; for (let d = -3; d <= 3; d++) { const q = 4 - Math.abs(d); s += raw[(i + d + n) % n] * q; w += q; } return s / w; }); }
  return turn(T, ph);
}
const GAIT = new Map();
function mixGait(run) { const key = Math.round(run * 8); let G = GAIT.get(key); if (!G) GAIT.set(key, G = Object.fromEntries(['t', 'k', 'f'].map(q => [q, WALK[q].map((v, i) => mix(v, RUN[q][i], key / 8))]))); return G; }

// суставы на доле шага ph (0…1 — два шага), run — 0 шагом, 1 бегом. x таза — ноль, ноги на земле — y = 0. a — ближняя сторона, b — дальняя
export function manPose(ph, run = 0) {
  const G = mixGait(run), at = q => [turn(G.t, q), turn(G.k, q), turn(G.f, q)], A = at(ph), B = at(ph + 0.5), y = hipAt(ph, run);
  const arm = (o, side) => { const s = (o - 4) * mix(0.62, 1.05, run); return { s: s + mix(0, 4, run), e: mix(16, 88, run) + mix(8, 14, run) * Math.sin((ph + side) * TAU) }; };
  return build({ hip: [0, y], a: A, b: B, lean: mix(3.5, 17, run), armA: arm(B[0], 0), armB: arm(A[0], 0.5), nod: mix(2, -7, run), run, ph });
}
// поза по углам: ею же рисуются прыжок и шаг через черту
export function build(q) {
  const { hip: [hx, hy], lean = 0 } = q, s = Math.sin(lean * RAD), c = Math.cos(lean * RAD), B = BODY, chest = [hx + s * B.spine * 0.62, hy + c * B.spine * 0.62], neck = [hx + s * B.spine, hy + c * B.spine], n = (lean * 0.7 + (q.nod || 0)) * RAD, head = [neck[0] + Math.sin(n) * (B.neck + B.head), neck[1] + Math.cos(n) * (B.neck + B.head)], sh = [neck[0] - s * 0.02 - c * 0.004, neck[1] - c * 0.03];
  const arm = o => { const a = (o.s + lean * 0.5) * RAD, b = a + o.e * RAD, el = [sh[0] + Math.sin(a) * B.arm, sh[1] - Math.cos(a) * B.arm]; return { sh, el, hand: [el[0] + Math.sin(b) * B.fore, el[1] - Math.cos(b) * B.fore] }; };
  return { hip: [hx, hy], chest, neck, head, tilt: n, lean: lean * RAD, a: leg(hx, hy, ...q.a), b: leg(hx, hy, ...q.b), armA: arm(q.armA || { s: 4, e: 12 }), armB: arm(q.armB || { s: -4, e: 12 }), run: q.run || 0, ph: q.ph || 0, air: q.air || 0 };
}
// стоит боком; прыжок через вырванное; шаг через черту — пять рисунков, dx — где таз от черты
export const STILL = build({ hip: [0, -low(leg(0, 0, 1, 2, 0))], a: [1.5, 2, 0], b: [-2, 3, 0], lean: 1, nod: 3 });
export const LEAP = build({ hip: [0, 0.63], a: [66, 60, 8], b: [-44, 26, -46], lean: 13, nod: -10, armA: { s: -62, e: 40 }, armB: { s: 74, e: 34 }, run: 1, air: 1 });
export const LAND = build({ hip: [0, 0.43], a: [46, 74, 4], b: [-4, 74, -34], lean: 24, nod: -14, armA: { s: -46, e: 30 }, armB: { s: 38, e: 50 }, run: 0.8 });
const over = (dx, a, b, lean, armA, armB, nod = 6) => { const q = { a, b, lean, armA, armB, nod, run: 0.1 }, y = -Math.min(low(leg(0, 0, ...a)), low(leg(0, 0, ...b))); return { dx, P: build({ ...q, hip: [0, y] }) }; };
// черта полей: занёс ногу, вынес — а за чертой земли нет: нога уходит вниз, и он за ней. dx — где он от черты, turn — на сколько его повернуло, dy — на сколько ниже земли
export const OVER = [
  over(-0.3, [58, 82, 4], [3, 5, 0], 2, { s: -14, e: 24 }, { s: 20, e: 30 }, 12),
  over(-0.22, [47, 20, 14], [-7, 5, -8], 5, { s: -24, e: 18 }, { s: 28, e: 26 }, 8),
  { ...over(-0.05, [27, 6, -30], [-26, 20, -36], 9, { s: -40, e: 20 }, { s: 44, e: 24 }, 14), dy: 0.05 },
  { ...over(0.17, [34, 40, -46], [-30, 44, -52], 12, { s: -96, e: 24 }, { s: 104, e: 30 }, -16), dy: 0.24, turn: 24 },
  { ...over(0.36, [52, 74, -50], [-10, 66, -56], 10, { s: -128, e: 34 }, { s: 136, e: 30 }, -22), dy: 0.62, turn: 50 },
];

// ── штрихи ── ink: blue — построения, lead — графит, dark — тьма капюшона, ember — огонёк, paper — закрыть то, что позади. w — толщина в долях роста
const ring = (x, y, rx, ry, a = 0, n = 14, from = 0, len = TAU) => Array.from({ length: n + 1 }, (_, i) => { const t = from + len * i / n, u = Math.cos(t) * rx, v = Math.sin(t) * ry, c = Math.cos(a), s = Math.sin(a); return [x + u * c - v * s, y + u * s + v * c]; });
const between = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
// вдоль кости — рукав или штанина: две кромки, толщины у начала, середины и конца
const limb = (P, W) => { const L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; L.push([p[0] + nx * W[i], p[1] + ny * W[i]]); R.push([p[0] - nx * W[i], p[1] - ny * W[i]]); }); return [L, R.reverse()]; };
// кто его ведёт: ночь под капюшоном смотрит туда, куда он
const BLUE = 0.008, LEAD = 0.013;

// сбоку, лицом вправо. o: { hem — насколько полы отстали (0…1), blue — построения, lead — графит, ember — огонёк, wave — фаза складок }
export function manSide(P, o = {}) {
  const out = [], put = (ink, pts, w = LEAD, more) => out.push({ ink, pts, w, ...more }), { run } = P, blue = o.blue ?? 1, lead = o.lead ?? 1, B = BODY, c = Math.cos(P.lean), s = Math.sin(P.lean), side = (p, u, v = 0) => [p[0] + c * u + s * v, p[1] - s * u + c * v];
  if (blue) {                                                          // построения: ось спины, грудь и таз овалами, кости, суставы, голова с крестом
    put('blue', [side(P.head, 0, 0.12), P.head, P.neck, P.chest, P.hip, side(P.hip, -0.005, -0.09)], BLUE);
    put('blue', ring(P.head[0], P.head[1], B.head * 0.95, B.head * 1.08, -P.tilt, 16, 0.4), BLUE, { close: true }); put('blue', [[P.head[0] - B.head * 0.9, P.head[1] - 0.012], [P.head[0] + B.head * 1.1, P.head[1] + 0.004]], BLUE * 0.8);
    put('blue', ring(P.chest[0], P.chest[1] + 0.02, 0.062, 0.092, -P.lean, 14, 1.2), BLUE, { close: true }); put('blue', ring(P.hip[0], P.hip[1] + 0.012, 0.058, 0.048, -P.lean, 12, 2.1), BLUE, { close: true });
    for (const L of [P.b, P.a]) { put('blue', [L.hip, L.knee, L.ankle, L.toe], BLUE); put('blue', ring(...L.knee, 0.021, 0.021, 0, 9, 0.7), BLUE * 0.8, { close: true }); put('blue', ring(...L.ankle, 0.014, 0.014, 0, 8), BLUE * 0.8, { close: true }); }
    for (const A of [P.armB, P.armA]) { put('blue', [A.sh, A.el, A.hand], BLUE); put('blue', ring(...A.el, 0.015, 0.015, 0, 8, 2), BLUE * 0.8, { close: true }); }
  }
  if (!lead) return out;
  // пыльник: до щиколоток. Шагом перёд ведёт передняя нога, зад — задняя; бегом полы сносит назад, и из-под них видны ноги
  const hem = o.hem ?? run, wv = (o.wave ?? P.ph) * TAU, front = P.a.knee[0] > P.b.knee[0] ? P.a : P.b, back = front === P.a ? P.b : P.a, wF = side(P.hip, 0.058, 0.055), wB = side(P.hip, -0.062, 0.055);
  const F1 = side(P.hip, 0.075 + 0.5 * Math.max(0, front.knee[0] - P.hip[0]), -0.06), F2 = [mix(Math.max(front.knee[0], P.hip[0] + 0.05) + 0.036, front.knee[0] + 0.012, hem), mix(front.knee[1] + 0.02, front.knee[1] + 0.045, hem)], F3 = [mix(Math.max(front.ankle[0], P.hip[0] + 0.045) + 0.03, P.hip[0] + 0.035 - 0.02 * Math.sin(wv), hem), mix(0.075, F2[1] - 0.05, hem)];
  const lag = mix(8 + 7 * Math.sin(wv * 2 + 0.6), 62 + 9 * Math.sin(wv * 2 + 1.1), hem) * RAD, len = 0.43, B1 = [wB[0] - Math.sin(lag * 0.75) * len * 0.42, wB[1] - Math.cos(lag * 0.75) * len * 0.42], B0 = [B1[0] - Math.sin(lag * 1.18) * len * 0.62, B1[1] - Math.cos(lag * 1.18) * len * 0.62], by = mix(0.07, 0.12, hem), B2 = [Math.min(B0[0], mix(back.ankle[0] - 0.028, B0[0], hem)), Math.max(by, B0[1])];
  const M1 = [mix(B2[0], F3[0], 0.36), mix(B2[1], F3[1], 0.36) - 0.016 + 0.022 * Math.sin(wv * 2) * (0.4 + hem)], M2 = [mix(B2[0], F3[0], 0.7), mix(B2[1], F3[1], 0.7) + 0.012 - 0.018 * Math.sin(wv * 2 + 1) * (0.4 + hem)];
  const boot = (L, k) => { const [l, r] = limb([between(L.knee, L.ankle, -0.35), between(L.knee, L.ankle, 0.25), L.ankle], [0.034, 0.03, 0.021]); put('paper', [...l, ...r], 0, { close: true, fill: true }); put('lead', l, LEAD * k); put('lead', r, LEAD * k); const up = [L.ankle[0] * 1.0, L.ankle[1] + 0.005]; put('dark', [L.heel, [up[0] - 0.02, up[1] + 0.004], [up[0] + 0.022, up[1] + 0.006], [mix(up[0], L.toe[0], 0.72), mix(up[1], L.toe[1], 0.6)], L.toe], 0, { close: true, fill: true }); };
  const sleeve = (A, k) => { const [l, r] = limb([A.sh, A.el, between(A.el, A.hand, 0.92)], [0.031, 0.028, 0.026]); put('paper', [...l, ...r], 0, { close: true, fill: true }); put('lead', l, LEAD * k); put('lead', r, LEAD * k); put('lead', [l[l.length - 1], r[0]], LEAD * 0.8 * k); put('lead', [between(A.el, A.hand, 0.93), A.hand], LEAD * 1.5 * k); };
  sleeve(P.armB, 0.75); boot(back, 0.85); boot(front, 1);
  // полы, спина, грудь — одним куском; капюшон лежит на плечах
  const shB = side(P.neck, -0.052, -0.03), shF = side(P.neck, 0.045, -0.045), bk = side(P.chest, -0.074, 0.02), fr = side(P.chest, 0.068, 0.01);
  put('paper', [shB, bk, wB, B1, B2, M1, M2, F3, F2, F1, wF, fr, shF], 0, { close: true, fill: true });
  put('lead', [shB, bk, wB, B1, B2], LEAD * 1.15); put('lead', [shF, fr, wF, F1, F2, F3], LEAD); put('lead', [B2, M1, M2, F3], LEAD * 0.95);
  put('lead', [side(wB, 0.004, 0.004), side(P.hip, 0, 0.05), side(wF, -0.004, 0.004)], LEAD * 1.3);                                                     // пояс
  put('lead', [side(P.hip, -0.02, 0.03), between(B1, M1, 0.55), between(B2, M1, 0.7)], LEAD * 0.55); if (hem > 0.3) put('lead', [side(P.hip, 0.012, 0.02), between(F1, M2, 0.5), between(M1, M2, 0.6)], LEAD * 0.5);          // складки
  // капюшон: круглый сзади, с клином на затылке; спереди — вырез, в нём ночь
  const H = P.head, t = -P.tilt, hc = Math.cos(t), hs = Math.sin(t), h = (u, v) => [H[0] + hc * u - hs * v, H[1] + hs * u + hc * v];
  put('paper', [h(0.052, 0.07), h(0.0, 0.09), h(-0.06, 0.07), h(-0.092, 0.015), h(-0.075, -0.045), shB, shF, h(0.05, -0.07), h(0.068, -0.02)], 0, { close: true, fill: true });
  put('dark', [h(0.05, 0.062), h(0.078, 0.02), h(0.074, -0.03), h(0.046, -0.068), h(0.022, -0.04), h(0.018, 0.01), h(0.03, 0.045)], 0, { close: true, fill: true });
  put('lead', [h(0.056, 0.066), h(0.01, 0.092), h(-0.05, 0.078), h(-0.096, 0.012), h(-0.078, -0.04), shB], LEAD * 1.2); put('lead', [h(0.056, 0.066), h(0.022, 0.03), h(0.014, -0.02), h(0.044, -0.07), shF], LEAD * 0.8);
  sleeve(P.armA, 1);
  if (o.ember !== 0) put('ember', [side(P.chest, 0.05, 0.045)], 0.03);
  return out;
}

// стоит, земля под ним — ноль. o: yaw — куда повёрнут (0 — лицом к нам, π — спиной, π/2 — боком вправо), head — на сколько голова повёрнута дальше тела к нам, up — запрокинул (0…1),
// eyes — угольки видны (0…1), fall — полы, arm — рука козырьком (0…1), big — крупно: с построениями и штрихом
export function manStand(o = {}) {
  const out = [], put = (ink, pts, w = LEAD, more) => out.push({ ink, pts, w, ...more }), yaw = o.yaw || 0, B = BODY, blue = o.blue ?? 1, lead = o.lead ?? 1, c = Math.cos(yaw), s = Math.sin(yaw), wide = (a, b) => Math.hypot(a * c, b * s);      // полуширина тела: плечи шире спины
  const sh = wide(0.122, 0.078), be = wide(0.082, 0.064), he = wide(0.128, 0.118), yS = 0.79, yB = 0.565, yH = 0.062, ny = 0.835, hy = 0.905, up = o.up || 0, hyaw = o.hyaw ?? yaw, hc = Math.cos(hyaw), hs = Math.sin(hyaw), nx = 0.012 * s;
  if (blue) {
    put('blue', [[nx, 1.03], [nx, ny], [0, 0.7], [0, 0.5], [0, 0.42]], BLUE); put('blue', [[-sh * 0.96, yS + 0.004], [sh * 0.96, yS - 0.004]], BLUE); put('blue', ring(0, 0.705, wide(0.08, 0.062), 0.098, 0, 16, 1), BLUE, { close: true }); put('blue', ring(0, 0.53, wide(0.074, 0.056), 0.05, 0, 14, 2), BLUE, { close: true });
    for (const k of [-1, 1]) { const x = k * 0.05 * c, z = k * 0.05 * s; put('blue', [[x, 0.52], [x * 1.05, 0.28], [x * 1.1, 0.045], [x * 1.1 + 0.03 * s, 0.012]], BLUE); put('blue', ring(x * 1.05, 0.28, 0.021, 0.021, 0, 9, k), BLUE * 0.8, { close: true }); void z; const ax = k * sh * 0.98; if (!(k > 0 && o.arm)) { put('blue', [[ax, yS - 0.02], [ax * 1.06, 0.62], [ax * 1.04, 0.47]], BLUE); put('blue', ring(ax * 1.06, 0.62, 0.015, 0.015, 0, 8), BLUE * 0.8, { close: true }); } }
    put('blue', ring(nx, hy, wide(0.068, 0.078), 0.09, 0, 18, 0.5), BLUE, { close: true });
    // крест разметки: середина лица и линия глаз лежат на овале — повернул голову, и они уехали
    { const R = [0.068, 0.09], on = (u, v) => { const cu = Math.cos(u), y0 = Math.sin(v), z0 = Math.cos(v) * cu, x0 = Math.cos(v) * Math.sin(u), p = up * 0.6, y1 = y0 * Math.cos(p) + z0 * Math.sin(p), z1 = z0 * Math.cos(p) - y0 * Math.sin(p); return [nx + (x0 * hc + z1 * hs) * R[0], hy + y1 * R[1], z1 * hc - x0 * hs]; }, arc = f => { const L = []; for (let i = -8; i <= 8; i++) { const q = f(i / 8 * 1.35); if (q[2] > -0.05) L.push([q[0], q[1]]); } if (L.length > 2) put('blue', L, BLUE * 0.9); }; arc(v => on(0, v)); arc(u => on(u, 0.12)); }
  }
  if (!lead) return out;
  for (const k of [-1, 1]) { const x = k * 0.05 * c + 0.004, t = 0.045 * s, f = 0.03 * Math.max(0, c); put('dark', [[x - 0.026 - t * 0.3, 0], [x - 0.024, 0.085], [x + 0.024, 0.085], [x + 0.028 + t, 0.028], [x + 0.03 + t * 1.3, 0], [x, -f * 0.5]], 0, { close: true, fill: true }); }
  const sway = (o.sway || 0) * 0.012, L = [[-sh * 0.62, 0.822], [-sh, yS - 0.012], [-be * 1.04, yB + 0.05], [-be, yB], [-be * 1.12, yB - 0.09], [-he * 0.9 + sway * 0.5, 0.25], [-he + sway, yH]], Rr = L.map(([x, y], i) => [-x + (i > 4 ? 2 * sway * (i - 4) / 2 : 0), y]), hem = [[-he + sway, yH], [-he * 0.4 + sway, yH - 0.012], [he * 0.35 + sway, yH - 0.008], [he + sway, yH]];
  put('paper', [...L, ...hem, ...[...Rr].reverse()], 0, { close: true, fill: true });
  put('lead', L, LEAD * 1.1); put('lead', Rr, LEAD * 1.1); put('lead', hem, LEAD);
  put('lead', [[-be * 0.98, yB + 0.004], [0, yB - 0.006], [be * 0.98, yB + 0.004]], LEAD * 1.4);
  // шов запаха спереди, шлица сзади: едут по телу с поворотом
  { const seam = c >= 0 ? s : -s, x = seam * be * 0.98, x1 = seam * he * 0.98 + sway; put('lead', [[x, yB - 0.01], [mix(x, x1, 0.4), 0.33], [x1, yH + 0.004]], LEAD * 0.75); if (Math.abs(c) > 0.35) { put('lead', [[-be * 0.5, yB - 0.03], [-he * 0.52, 0.3], [-he * 0.56 + sway, 0.12]], LEAD * 0.45); put('lead', [[be * 0.55, yB - 0.05], [he * 0.56, 0.34], [he * 0.6 + sway, 0.16]], LEAD * 0.45); } }
  // рукава: вдоль тела; одна рука — козырьком
  const slv = (P, w = 1) => { const [l, r] = limb(P, [0.03, 0.029, 0.026]); put('paper', [...l, ...r], 0, { close: true, fill: true }); put('lead', l, LEAD * w); put('lead', r, LEAD * w); put('lead', [l[l.length - 1], r[0]], LEAD * 0.8 * w); };
  const arms = k => { const ax = k * sh * 0.94; if (k > 0 && o.arm > 0.02) { const a = smooth(o.arm), el = [mix(ax * 1.05, ax * 1.62, a), mix(0.63, 0.755, a)], ha = [mix(ax * 1.0, nx + 0.055, a), mix(0.49, hy + 0.052, a)]; slv([[ax, yS - 0.025], el, between(el, ha, 0.86)]); put('lead', [between(el, ha, 0.86), ha], LEAD * 1.8); } else { slv([[ax, yS - 0.025], [ax * 1.07, 0.64], [ax * 1.05, 0.515]]); put('lead', [[ax * 1.05, 0.512], [ax * 1.02, 0.478]], LEAD * 1.6); } };
  if (Math.abs(c) > 0.3) { arms(-1); arms(1); } else arms(s > 0 ? 1 : -1);
  if (o.ember !== 0 && c > -0.1) put('ember', [[s * wide(0.07, 0.06), 0.735]], 0.034 * cl(c + 0.55, 0.3, 1));
  // капюшон: яйцом, сзади клин; вырез поворачивается с головой, и в нём ночь
  const w = wide(0.077, 0.088), dy = -0.012 * up, top = 0.998 + dy, HB = [[nx - 0.032, top - 0.002], [nx - w * 0.72, 0.968 + dy], [nx - w, 0.905 + dy], [nx - w * 0.92, 0.85], [nx - sh * 0.62, 0.812]], HR = HB.map(([x, y]) => [2 * nx - x, y]);
  put('paper', [...HB, ...[...HR].reverse()], 0, { close: true, fill: true });
  put('lead', [...[...HB].reverse(), [nx, top + 0.007], ...HR], LEAD * 1.15);
  if (hc > -0.25) {
    const k = cl(hc * 0.9 + 0.25), fx = nx + hs * w * 0.62, fy = hy - 0.004 + 0.02 * up + dy, rx = 0.05 * k + 0.004, ry = 0.066 - 0.008 * up, face = ring(fx, fy, rx, ry, 0, 14, 0);
    put('dark', face, 0, { close: true, fill: true }); put('lead', ring(fx, fy, rx * 1.12, ry * 1.1, 0, 14, 0.3), LEAD * 0.8, { close: true });
    const e = o.eyes || 0; if (e > 0 && hc > 0.2) for (const q of [-1, 1]) put('ember', [[fx + q * 0.021 * k + hs * 0.012, fy + 0.012 + 0.016 * up]], 0.0175 * e);
  } else if (hc < -0.6) put('lead', [[nx + hs * 0.03, 0.985 + dy], [nx + hs * 0.035, 0.93], [nx + hs * 0.02, 0.86]], LEAD * 0.6);
  return out;
}

// сгладить ломаную штриха — для обоих рисовальщиков: точки через Катмулла — Рома, n отрезков между соседними
export function soften(pts, n = 4, close = false) {
  const m = pts.length; if (m < 3 || n < 2) return pts; const out = [], at = i => (close ? pts[(i + m) % m] : i < 0 ? [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]] : i >= m ? [2 * pts[m - 1][0] - pts[m - 2][0], 2 * pts[m - 1][1] - pts[m - 2][1]] : pts[i]);
  for (let i = 0; i < (close ? m : m - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } }
  if (!close) out.push(pts[m - 1]); return out;
}
