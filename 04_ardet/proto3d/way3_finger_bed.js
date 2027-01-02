// ═══════════════════════════════════════
// ПРЯМАЯ ПО ЛИНЕЙКЕ И ЕЁ ЗЕМЛЯ — для вещи «Палец» (way3_finger.js, шестое кольцо равнины). Замысел и источники — там.
//   Железная дорога в этом мире уже есть: дуга шестого кольца (src/world/arteries.js, 'arc:rail') шла по земле серой полосой, кривой, как все здешние дороги. У равнинной дороги она теперь прямая на две с
//   половиной тысячи единиц: выемка сквозь бугры, насыпь через низины — линейка земли не спрашивает, — и одна дужка, там, где палец. Карта прежней игры та же: перекладка — только в объёме (world.js).
//   Оси пальца: a — вдоль прямой, к югу, b — от неё в поле, к востоку; ноль — середина сгиба, на прямой. Прямая — b = 0, подушечка — b от LOW до кончика.
// Чистый модуль без ввозов: его берёт мера земли (world.js)
// ═══════════════════════════════════════
// FROM, TO — точки дуги, между которыми она выпрямлена, [номер, x, y]; S0 — где на прямой середина сгиба, единиц от FROM
export const RUN = { ID: 'arc:rail', FROM: [1400, 19981.5, 6591.2], TO: [1880, 21129.2, 9036], S0: 1550, HW: 8 };
const LEN = Math.hypot(RUN.TO[1] - RUN.FROM[1], RUN.TO[2] - RUN.FROM[2]), U = [(RUN.TO[1] - RUN.FROM[1]) / LEN, (RUN.TO[2] - RUN.FROM[2]) / LEN], N = [U[1], -U[0]], P0 = [RUN.FROM[1] + U[0] * RUN.S0, RUN.FROM[2] + U[1] * RUN.S0];
export const ALONG = U, OUTWARD = N, CREASE = P0, ENDS = [-RUN.S0, LEN - RUN.S0];
export const toMap = (a, b) => [P0[0] + a * U[0] + b * N[0], P0[1] + a * U[1] + b * N[1]], toFinger = (x, y) => { const u = x - P0[0], v = y - P0[1]; return [u * U[0] + v * U[1], u * N[0] + v * N[1]]; };

// РИСУНОК СКЛАДЫВАЕТСЯ С ОДНОГО МЕСТА: с вершины бугра. Там глаз EYE — b, высота над полем, наклон взгляда; рисунок лежит в его кадре, а на землю брошен оттуда же, поэтому поле — клином: у сгиба узкое, к кончику
// широкое. С дороги и с карты это не палец, а дужка лампочкой. Узор — 80 × 104 (way3_kettle_ridges.js): V0, V1 — где на земле его низ и верх (b), ASPECT — во сколько раз он ниже настоящего, WIDE — от середины
// до оси пути, в мерах узора, BC — где кончается бок и начинается кончик, TIP — его вылет, POW — насколько тупой; BEND — радиус, которым путь сходит с прямой
export const EYE = { B: -120, H: 103.6, PITCH: 0.3 }, PAD = { V0: 19, V1: 300, ASPECT: 0.82, WIDE: 51, BC: 52, TIP: 57, POW: 2.3, BEND: 46 };
const mix = (a, b, k) => a + (b - a) * k, J = PAD, sin = Math.sin(EYE.PITCH), cos = Math.cos(EYE.PITCH);
const deepOf = b => (b - EYE.B) * cos + EYE.H * sin, riseOf = b => ((b - EYE.B) * sin - EYE.H * cos) / deepOf(b);                       // глубина точки поля в кадре с бугра и её место по высоте кадра
const Y0 = riseOf(J.V0), KV = (riseOf(J.V1) - Y0) / 104, KX = KV / J.ASPECT, LEAN = J.WIDE * KX * cos, SLANT = Math.hypot(1, LEAN);
// точка узора (x — от середины, v — от сгиба к кончику) → земля [a, b]
export const pressed = (x, v) => { const Y = Y0 + KV * v, t = EYE.H / (sin - Y * cos); return [x * KX * t, EYE.B + t * (cos + Y * sin)]; };
const vOf = b => (riseOf(b) - Y0) / KV, sideAt = b => J.WIDE * KX * deepOf(b);              // и обратно: v точки поля; как далеко от середины идёт путь по боку
export const CX = sideAt(0) + J.BEND * (LEAN + SLANT);                                      // где кончается прямая, по обе стороны от середины: сход — дуга BEND, касательная и к прямой, и к боку
// ось пути от прямой вокруг пальца и обратно: точки [a, b] через шаг
function loopOf(step) {
  const T = [], turn = Math.PI / 2 + Math.atan(LEAN), v0 = vOf(J.BEND * (1 + LEAN / SLANT)); for (let i = 0; i < 40; i++) { const f = i / 40 * turn; T.push([-CX + J.BEND * Math.sin(f), J.BEND - J.BEND * Math.cos(f)]); }
  for (let i = 0; i <= 60; i++) T.push(pressed(-J.WIDE, mix(v0, J.BC, i / 60)));
  for (let i = 1; i <= 300; i++) { const f = Math.PI - Math.PI / 2 * i / 300, c = Math.cos(f), s = Math.sin(f), k = 2 / J.POW; T.push(pressed(-J.WIDE * Math.abs(c) ** k, J.BC + J.TIP * Math.abs(s) ** k)); }
  const Q = []; let left = 0; for (let i = 1; i < T.length; i++) { const [p, q] = [T[i - 1], T[i]], d = Math.hypot(q[0] - p[0], q[1] - p[1]); for (; left < d; left += step) Q.push([p[0] + (q[0] - p[0]) * left / d, p[1] + (q[1] - p[1]) * left / d]); left -= d; }
  const half = Q.filter(p => p[0] < -step * 0.4); return [...half, [0, pressed(0, J.BC + J.TIP)[1]], ...half.slice().reverse().map(([a, b]) => [-a, b])];
}
// весь путь от a0 до a1 (по прямой) с дужкой: точки через шаг, у каждой [a, b]
export function trackOf(a0, a1, step = 6) { const Q = [], L = loopOf(step), run = (p, q) => { const n = Math.max(1, Math.round((q - p) / step)); for (let i = 0; i < n; i++) Q.push([p + (q - p) * i / n, 0]); }; run(a0, -CX); Q.push(...L, [CX, 0]); run(CX, a1); Q.push([a1, 0]); return Q; }

// ── ПЕРЕКЛАДКА ── дуга между FROM и TO ложится по линейке; точек столько же, сколько было: остальная дуга остаётся при своих номерах
let LAID = null; export const railway = () => LAID;                                         // путь, как он лёг: P — точки на карте, S — путь до каждой, IN и OUT — где с него сходят вокруг пальца и где возвращаются
export function layFinger(lines) {
  const line = lines.find(l => l.id === RUN.ID), P = line && line.pts, [i0, x0, y0] = RUN.FROM, [i1, x1, y1] = RUN.TO; if (!P || !P[i1] || Math.hypot(P[i0].x - x0, P[i0].y - y0) > 3 || Math.hypot(P[i1].x - x1, P[i1].y - y1) > 3) return false;   // дуга в этом мире легла иначе — не трогаем
  const Q = trackOf(ENDS[0], ENDS[1], 4).map(([a, b]) => toMap(a, b)), S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const all = S[S.length - 1]; for (let i = i0, j = 0; i <= i1; i++) { const s = all * (i - i0) / (i1 - i0); while (j < S.length - 2 && S[j + 1] < s) j++; const k = Math.min(1, (s - S[j]) / (S[j + 1] - S[j] || 1)); P[i] = { ...P[i], x: Q[j][0] + (Q[j + 1][0] - Q[j][0]) * k, y: Q[j][1] + (Q[j + 1][1] - Q[j][1]) * k, hw: RUN.HW }; }
  // у концов прямой дуга входит в неё не углом: два десятка точек по обе стороны сглажены
  for (const c of [i0, i1]) { const K = P.slice(c - 24, c + 25).map(p => [p.x, p.y]); for (let i = -20; i <= 20; i++) { const r = Math.min(4 + Math.abs(20 - Math.abs(i)), 24 - Math.abs(i)); let x = 0, y = 0; for (let e = -r; e <= r; e++) { x += K[24 + i + e][0]; y += K[24 + i + e][1]; } P[c + i] = { ...P[c + i], x: x / (2 * r + 1), y: y / (2 * r + 1) }; } }
  { const Q = P.slice(i0 - 120, i1 + 121).map(p => [p.x, p.y]), L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const off = Q.map(q => toFinger(...q)[1] > 1 && Math.abs(toFinger(...q)[0]) < CX); LAID = { P: Q, S: L, IN: L[off.indexOf(true)], OUT: L[off.lastIndexOf(true)] }; }
  return true;
}

// ── ЗЕМЛЯ ── LV — высота поля и пути у пальца: посередине между горизонталями, чтобы ни одна через узор не прошла (шаг 3,6 — main.js contourStep). HILL — бугор напротив сгиба: [b середины, верх, плоское, радиус
// вдоль, поперёк]; GULLY — овраг поперёк прямой, по самому сгибу: глубина, полуширина, докуда
export const LAND = { LV: 23.4, FLAT: 13, EDGE: 44, HILL: { B: -128, TOP: 106, CAP: 15, RA: 152, RB: 122 }, GULLY: { D: 12.5, W: 12, A: sideAt(0) + 4 } };
const cl = v => Math.max(0, Math.min(1, v)), smooth = k => { k = cl(k); return k * k * (3 - 2 * k); };
// сколько от точки до земли, занятой путём и полем (внутри — ноль)
export function offPad(a, b) {
  const A = Math.abs(a); let d = A > CX - J.BEND ? Math.hypot(b, Math.max(0, CX - A)) : 1e9; if (b < -60) return d;                       // прямая
  if (A >= CX - J.BEND && A <= CX && b >= 0 && b <= J.BEND * 1.3) d = Math.min(d, Math.abs(Math.hypot(CX - A, J.BEND - b) - J.BEND));      // сход с прямой
  const bb = Math.max(b, 2), v = vOf(bb), s = sideAt(bb), pad = v < J.BC ? Math.hypot(Math.max(0, A - s), Math.max(0, 6 - b)) : (((A / s) ** J.POW + ((v - J.BC) / J.TIP) ** J.POW) ** (1 / J.POW) - 1) * Math.min(s, 110);
  return Math.min(d, Math.max(0, pad));
}
// высота бугра над полем в точке: доля 0…1
export const hillAt = (a, b) => { const H = LAND.HILL, dx = a, dy = b - H.B, f = Math.atan2(dy, dx), R = Math.hypot(dx, dy), w = 1 + 0.07 * Math.sin(2 * f + 0.7) + 0.05 * Math.sin(3 * f + 2.1) + 0.03 * Math.sin(7 * f), r = Math.hypot(dx / H.RA, dy / H.RB) / mix(1, w, smooth(R / 60)); if (r >= 1) return 0; const cap = R < 1e-6 ? 0 : r * H.CAP / R, t = cl((r - cap) / (1 - cap)); return 1 - (0.42 * t + 0.58 * smooth(t)); };
export const gullyAt = (a, b) => { const q = LAND.GULLY, c = 4.5 * Math.sin(a * 0.045 + 0.6) + 2.2 * Math.sin(a * 0.11), w = q.W * (0.82 + 0.25 * Math.sin(a * 0.07 + 2)), k = 1 - ((b - c) / w) ** 2; return k <= 0 ? 0 : k ** 0.8 * smooth((q.A - Math.abs(a)) / 46); };
export const fingerBed = base => {
  // прямая: средняя высота по ходу на 150 единиц в обе стороны — линейка и по высоте
  const M = new Map(), node = i => { let h = M.get(i); if (h === undefined) { let s = 0, n = 0; for (let e = -150; e <= 150; e += 15) { const w = 1 - Math.abs(e) / 165; s += base(...toMap(i * 40 + e, 0)) * w; n += w; } M.set(i, h = s / n); } return h; };
  const grade = a => { const u = a / 40, i = Math.floor(u), h = node(i) + (node(i + 1) - node(i)) * (u - i); return h + (LAND.LV - h) * (1 - smooth((Math.abs(a) - CX - 30) / 240)); };
  return (x, y) => {
    const h = base(x, y), u = x - P0[0], v = y - P0[1], b = u * N[0] + v * N[1]; if (b < -260 || b > 420) return h; const a = u * U[0] + v * U[1]; if (a < ENDS[0] || a > ENDS[1] || (Math.abs(a) > CX + 60 && Math.abs(b) > LAND.FLAT + LAND.EDGE)) return h;
    const d = offPad(a, b), k = (1 - smooth((d - LAND.FLAT) / LAND.EDGE)) * smooth((a - ENDS[0]) / 90) * smooth((ENDS[1] - a) / 90); let out = k > 0 ? h + (grade(a) - h) * k : h;
    const t = hillAt(a, b); if (t > 0) out = Math.max(out, out + (LAND.HILL.TOP - out) * t); const r = gullyAt(a, b); return r > 0 ? out - LAND.GULLY.D * r : out;
  };
};
