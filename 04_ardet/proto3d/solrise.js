// ═══════════════════════════════════════
// СОЛ ВОСХОДИТ — огонь городка дошёл до него, и непобедимое солнце берёт от огня силу. Слово автора 27.12: «когда огонь дойдёт до сола,
// то сол, как архетипное божество должен стать больше-сильнее и с крутыми эффектами».
//   Мера — rise, 0…1, по пути огня: ноль, пока фронт (burn.js burnNow) не дошёл до Сола (main.js bAt), единица — через WAY единиц пути. Растёт он
//   вдохами: пока вдох (раз в шестнадцать секунд, как и прежде дышали рёбра), тело догоняет огонь, на выдохе стоит (growStep).
//   Что меняется: он вырастает до крыши сгоревшего дома и висит над землёй — ступни носками вниз; руки раскрыты, рукава — крыльями, подол жар раздувает на языки;
//   четырнадцать лучей (число несущее) вытягиваются, между ними встаёт пламя, нимб двоится, за головой — сияние старой гравюры, костью, навстречу
//   лучам; с изнанки маска — чёрный круг в короне, затмение; под рёбрами бьётся уголь, накидка трескается, и трещины светятся; слёзы плавятся и
//   капают в золу; ветка горит лентой. По земле от его ног идут четырнадцать лучей света — на вдох городок поворачивается на один: солнечные часы; и на каждом
//   вдохе по ним уходит кольцо — где был свет, там тень, и наоборот. Вокруг него — вихрь искр.
//   Веки сомкнуты всегда, к идущему он не поворачивается. rise = 0 — фигура прежняя, до точки: отсюда она берёт только прежние же числа позы (REST).
//   Краски: тёплое — одна свеча, сплошным; сияние, кости и ткань — кость, пепел, ночь. Ткань — как гравюра на дереве: свет клиньями сплошной кости по сплошной ночи.
// Меры — точки рисунка, как в buildSol (figures.js): на земле они множатся на рост (K). Чистый модуль: ни страницы, ни холста — проверки зовут прямо.
// ═══════════════════════════════════════
import { T, hh, TAU, CANDLE } from './inks.js';
import { C } from './mesh.js';

const clamp01 = v => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k;
export const smooth = k => { k = clamp01(k); return k * k * (3 - 2 * k); };
const mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const NIGHT_S = { tone: 0, code: C.NIGHT, emis: 0 }, BONE_S = { tone: 1, code: C.BONE, emis: 0 }, GOLD = { ...CANDLE, emis: 2 };

// WAY — за сколько пути огня он встаёт в полный рост; K — во сколько раз вырастает; LIFT — на сколько поднято основание: носки смотрят вниз, и до земли от них — 11–14 единиц; CROWN — корона растёт сверх тела;
// TURN — восходя, он медленно поворачивается лицом к южным воротам городка: оттуда приходят, а костру и W остаётся его спина — затмение. Повернулся — и стоит
// так всегда; за идущим не поворачивается; LIGHT — охват света (у пламени ветки — 92); BREATH — вдох и выдох, шагов мира; HY, R — середина и радиус маски (figures.js SOL)
export const RISE = { WAY: 170, K: 3.65, LIFT: 21.5, CROWN: 1.2, TURN: 0.46, LIGHT: 680, BREATH: 960, BEAMS: 14, HY: 50, R: 5.4 };
const { HY, R, BREATH, BEAMS } = RISE;

export const TURN = TAU / BEAMS / BREATH;                                                    // поворот лучей за шаг мира: луч на вдох — и у короны, и на земле

// ── мера ──
export const riseAt = (F, b) => (F > b ? smooth((F - b) / RISE.WAY) : 0);
export const breathOf = tk => 0.5 + 0.5 * Math.sin(tk * TAU / BREATH);
// рост вдохами: на вдохе тело догоняет огонь и к верху вдоха стоит вровень с ним, на выдохе — не растёт. Первый кадр и скачок шага — сразу на месте
export function growStep(mem, rise, tk) {
  const d = mem.tkG === undefined || tk < mem.tkG || tk - mem.tkG > 120 ? null : tk - mem.tkG; mem.tkG = tk;
  if (d === null || mem.grow === undefined || rise <= 0) { mem.grow = rise; return rise; }
  const s1 = Math.sin(tk * TAU / BREATH), s0 = Math.sin((tk - d) * TAU / BREATH);                       // вдох — пока синус растёт; пройденная доля пути до его верха
  if (s1 > s0 && rise > mem.grow) mem.grow += (rise - mem.grow) * clamp01((s1 - s0) / Math.max(1e-6, 1 - s0));
  else if (rise < mem.grow) mem.grow = rise;
  return mem.grow;
}
// сердце: четыре удара на вдох и выдох — «один вдох на четыре твоих»; удар двойной, без рывка
const bump = (p, c, w) => { const q = (p - c) / w; return Math.exp(-q * q); };
export const beatOf = tk => { const p = ((tk / (BREATH / 4)) % 1 + 1) % 1; return bump(p, 0.2, 0.09) + 0.5 * bump(p, 0.46, 0.1); };

// ── поза ── REST — нынешняя (buildSol без восхождения берёт её же числа)
const ARM = [[10.2, 33.0, 1.4], [11.4, 39.8, 2.8]], ARM_UP = [[13.4, 34.4, 2.4], [21.4, 37.4, 6.4]];
const PALM = [[-8.4, 31.4, 1.0], [-11.6, 30.2, 5.4]], PALM_UP = [[-13.4, 34.0, 1.2], [-20.4, 36.2, 5.2]];
// rags, skirt — сколько осталось от прежних лохмотьев рукавов и от прежних подола и накидки: они втягиваются под мантию; bare — втянулись, больше не строятся
export const REST = { g: 0, hang: 0, tilt: 0, rags: 1, skirt: 1, bare: false, arm: ARM, palm: PALM, crown: 1, ground: true, back: 0 };
export const poseOf = g => { const k = smooth(g * 1.15); return { g, hang: smooth(g * 1.6), tilt: 0.62 * k, rags: 1 - smooth((g - 0.12) / 0.28), skirt: 1 - smooth((g - 0.2) / 0.2), bare: g > 0.4, arm: ARM.map((p, i) => mix3(p, ARM_UP[i], k)), palm: PALM.map((p, i) => mix3(p, PALM_UP[i], k)), crown: mix(1, RISE.CROWN, k), ground: false, back: smooth(g * 3) }; };
// рост и высота над землёй сейчас
export const sizeOf = (g, tk) => ({ K: mix(1, RISE.K, g), lift: g * (RISE.LIFT + 1.6 * (breathOf(tk) - 0.5)) });
// упор: по подолу. Пока он растёт, край ткани идёт на уровне глаз — и упор держит странника за ним; взошёл — край выше головы, под него можно зайти
export const footOf = (g, r = 9) => mix(r, 58, 1 - Math.pow(1 - clamp01(g), 1.6));

// ── кадр ── q — всё, что частям надо знать о сейчас: g — рост, br — вдох, beat — удар сердца, rot — поворот лучей, px — точка кадра в единицах на единицу
// дали, eye — глаз в мерах фигуры, at — он же от его ног в мерах мира, dist — сколько до него. lw — полуширина линии не тоньше точки кадра: издали нимб и сияние не рвутся, вблизи — тонки, как резцом
// far — издали: меньше граней; dim — с горизонта: одна мантия и солнце; calm — «меньше движения»: ни вихря, ни кольца
export function stateOf(g, tk, { rot = 0, eye = null, px = 0.002, calm = false, mus = 0, hit = 0 } = {}) {
  const { K, lift } = sizeOf(g, tk), turn = RISE.TURN * smooth(g), c = Math.cos(turn), s = Math.sin(turn), w = eye || [0, 21, 230], dist = Math.hypot(w[0], w[2]), e = [(c * w[0] - s * w[2]) / K, (w[1] - lift) / K, (s * w[0] + c * w[2]) / K];
  return { g, tk, br: breathOf(tk), beat: Math.max(beatOf(tk), hit), mus, rot, px, K, lift, turn, eye: e, at: w, dist, calm, far: dist > 620, dim: dist > 2500, lw: (x, y, z, w, s = 1) => Math.max(w, 0.52 * px * Math.hypot(e[0] - x, e[1] - y, e[2] - z) / s) };
}
const strip = (m, A, B, ink) => { for (let k = 0; k < A.length - 1; k++) m.quad(A[k], A[k + 1], B[k + 1], B[k], ink); };
// язык пламени: гранёная труба вдоль изогнутой оси. ax(u) — точка оси, rad(u) — радиус
function flame(m, ax, rad, J, N, ink, ph = 0) {
  let was = null;
  for (let j = 0; j <= J; j++) {
    const u = j / J, p = ax(u), r = Math.max(0.02, rad(u)), ring = [];
    for (let k = 0; k < N; k++) { const a = k / N * TAU + ph; ring.push([p[0] + Math.sin(a) * r, p[1], p[2] + Math.cos(a) * r * 0.8]); }
    if (was) for (let k = 0; k < N; k++) { const n = (k + 1) % N; m.quad(was[k], was[n], ring[n], ring[k], ink); }
    was = ring;
  }
}

// ── корона ── в осях головы (buildSol: поворот и наклон — его). Четырнадцать лучей: из полосы — в иглу; через один отогнуты вперёд и назад, поэтому
// и сбоку солнце остаётся солнцем, а не чертой. Между ними — пламя, за ним — мелкие языки. При g = 0 — та же корона, что в buildSol
const OLD_R = [0.92, 1.2, 1.48, 1.8], OLD_O = [0, 0.075, -0.06, 0], OLD_W = [0.085, 0.07, 0.045, 0.01 / R], at3 = (L, s) => { const f = Math.min(2.9999, s * 3), i = Math.floor(f); return mix(L[i], L[i + 1], f - i); };
export function crownOf(m, q) {
  const { g, tk, br, rot } = q, zr = -0.5, ink = { ...GOLD, id: m.id() }, lw = q.lw(0, HY, 4, 0, mix(1, RISE.CROWN, g));
  for (let i = 0; i < BEAMS; i++) {
    const a = i / BEAMS * TAU + rot + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), up = smooth((s + 0.3) / 0.8), lean = (i & 1 ? 1 : -1) * 0.36 * g * up;
    // те, что смотрят вниз, уходят за ворот: корона вынесена вперёд, и сквозь грудь лучи не идут
    const dn = g * smooth((-s - 0.3) / 0.5), r0 = R * 0.9, r1 = R * mix(2.6 + g * (1.35 + 0.22 * br), 2.3, dn), w = R * (0.1 + 0.075 * g), ln = mix(lean, -0.8, dn), P = (r, o) => [c * r - s * o, HY + s * r + c * o, zr + (r - r0) * ln];
    const rm = mix(r0, r1, 0.42), wm = mix(w * 0.58, w * 0.6, g), wt = g > 0 ? Math.min(w * 0.4, lw * 0.7) : 0;
    m.quad(P(r0, -w), P(r0, w), P(rm, wm), P(rm, -wm), ink); m.quad(P(rm, -wm), P(rm, wm), P(r1, wt), P(r1, -wt), ink);
    // пламя между лучами: прежний короткий язык, выросший и ожививший
    const b = a + TAU / (2 * BEAMS), cb = Math.cos(b), sb = Math.sin(b), ph = i * 2.4, upb = smooth((sb + 0.3) / 0.8), dnb = g * smooth((-sb - 0.3) / 0.5), len = mix(1.62 + 0.3 * hh(i, 3, 5) + 0.16 * br, 0.8, dnb), A = [], B = [], n = 9;
    for (let k = 0; k <= n; k++) {
      const u = k / n, r = R * mix(at3(OLD_R, u), 0.92 + len * u, g), o = R * (at3(OLD_O, u) + g * (0.17 * u * Math.sin(u * 5.2 - tk * 0.034 + ph) + 0.05 * u * Math.sin(u * 11 - tk * 0.061 + ph * 1.7)));
      const ww = R * mix(at3(OLD_W, u), 0.2 * Math.pow(1 - u, 0.85) * (0.75 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.7 + 0.12))), g), z = zr - 0.12 * g + g * upb * (r - r0) * 0.22 * (hh(i, 7, 5) - 0.5) - dnb * (r - r0) * 0.8, W = Math.max(ww, k < n ? Math.min(lw * 0.6 * g, ww + 0.05) : 0);
      A.push([cb * r - sb * (o - W), HY + sb * r + cb * (o - W), z]); B.push([cb * r - sb * (o + W), HY + sb * r + cb * (o + W), z]);
    }
    strip(m, A, B, ink);
    // мелкие языки у самой маски: корона без щелей
    if (g > 0.02) for (const sd of [-1, 1]) {
      const d = b + sd * TAU / 56, cd = Math.cos(d), sn = Math.sin(d), hq = hh(i, sd + 3, 11), l2 = g * (0.34 + 0.42 * hq + 0.1 * br), A2 = [], B2 = [];
      for (let k = 0; k <= 5; k++) { const u = k / 5, r = R * (0.92 + l2 * u), o = R * 0.09 * u * Math.sin(u * 4.4 - tk * 0.045 + ph + sd * 2), W = R * 0.13 * Math.pow(1 - u, 0.8) * g; A2.push([cd * r - sn * (o - W), HY + sn * r + cd * (o - W), zr - 0.2 - dnb * (r - R) * 0.8]); B2.push([cd * r - sn * (o + W), HY + sn * r + cd * (o + W), zr - 0.2 - dnb * (r - R) * 0.8]); }
      strip(m, A2, B2, ink);
    }
  }
  // нимб: тонкое кольцо; второе выходит из него и встаёт рядом. Низ — за воротом
  const rn = R * mix(2.02, 2.72, g), N = g > 0 ? 72 : 36, low = mix(-1.01, -0.88, smooth(g * 2)), ring = (r, w) => { for (let k = 0; k < N; k++) { const a = k / N * TAU, b = (k + 1) / N * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); if (sa < low) continue; m.quad([ca * (r - w), HY + sa * (r - w), zr], [cb * (r - w), HY + sb * (r - w), zr], [cb * (r + w), HY + sb * (r + w), zr], [ca * (r + w), HY + sa * (r + w), zr], ink); } };
  ring(rn, g > 0 ? Math.max(R * 0.035, lw) : R * 0.035); if (g > 0.03) ring(rn + R * 0.2 * smooth(g * 2), Math.max(R * 0.016, lw * 0.9));
  // край маски — резцом, кругом ровно: от самого лица назад, чтобы и вкось диск был отделён от пламени
  if (g > 0.03) { const id = m.id(), r1 = R + Math.max(R * 0.085, lw * 1.5) * smooth(g * 2); for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, b = (k + 1) / 40 * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); m.quad([ca * R, HY + sa * R, 0.35], [cb * R, HY + sb * R, 0.35], [cb * r1, HY + sb * r1, -0.3], [ca * r1, HY + sa * r1, -0.3], { ...NIGHT_S, id }); } }
}
// ── сияние ── веер костяных линий за головой, как на старой гравюре: у нимба линия толста, к концу сходит в волос; пучки между лучами, в пучке длинные через
// короткую — вместе они складываются в звезду. Растёт прямо из нимба и чуть отогнуто назад, поэтому и с тыла оно — его, а сбоку — не черта. Идёт навстречу лучам.
// К земле линий нет: у края веера они сходят на нет, как солнце у горизонта. Издали короткие линии пучка втягиваются, остаются три: семь слились бы в пятно
const GLORY = [1, 0.5, 0.74, 0.36];
export function gloryOf(m, q) {
  const { g, br, rot } = q, cs = mix(1, RISE.CROWN, g), k0 = smooth((g - 0.04) / 0.8); if (k0 <= 0) return;
  const ink = { ...BONE_S, id: m.id() }, z = -0.62 - 0.5 * g, R0 = R * mix(2.3, 3.08, g), near = smooth((840 - q.dist) / 280);
  for (let i = 0; i < BEAMS; i++) for (let j = -3; j <= 3; j++) {
    const a = (i + 0.5) / BEAMS * TAU - rot * 0.8 + Math.PI / 2 + j * 0.052, c = Math.cos(a), s = Math.sin(a), up = smooth((s + 0.22) / 0.55), h = hh(i * 7 + j, 2, 9);
    const L = R * k0 * up * (4.9 * GLORY[Math.abs(j)] + 0.5 * h + 0.3 * br) * (j & 1 ? near : 1); if (L < 0.5) continue;
    const r1 = R0 + L, zb = z - L * (0.2 + 0.12 * (hh(i, j + 4, 13) - 0.5)) * g, lw = q.lw(c * R0, HY + s * R0, z, 0, cs), w0 = Math.max(0.17 + 0.06 * (j === 0), lw), w1 = Math.max(0.03, lw * 0.75);
    m.quad([c * R0 + s * w0, HY + s * R0 - c * w0, z], [c * r1 + s * w1, HY + s * r1 - c * w1, zb], [c * r1 - s * w1, HY + s * r1 + c * w1, zb], [c * R0 - s * w0, HY + s * R0 + c * w0, z], ink);
  }
}

// ── сердце ── уголь во всю клетку рёбер: грудь светится, как фонарь, рёбра и грудина — чёрными прутьями поверх жара; в середине — раскалённое добела, на ударе оно
// раздаётся. Донце клетки остыло и черно: снизу, от подола, жар виден только между прутьев
export function heartOf(m, q) {
  const { g, beat, br } = q, s = smooth(g * 1.8) * (0.95 + 0.03 * beat + 0.03 * br); if (s < 0.03) return;
  const N = 12, J = 8, at = (j, k) => { const v = j / J * Math.PI, a = (k + (j & 1) * 0.5) / N * TAU, h = 0.95 + 0.09 * hh(j, ((k % N) + N) % N, 17), r = Math.sin(v) ** 0.8 * h * s; return [Math.sin(a) * r * 3.55, 34.9 - Math.cos(v) * 4.5 * h * s, 0.2 + Math.cos(a) * r * 2.3]; };
  const cold = { ...NIGHT_S, id: m.id() }, ink = (j, k, t) => (j < 2 || (j === 2 && hh(j, k, 19 + t) < 0.4) || hh(j, k, 19 + t) < 0.06 ? cold : GOLD);
  for (let j = 0; j < J; j++) for (let k = 0; k < N; k++) { const A = at(j, k), B = at(j, k + 1), D = at(j + 1, k), E = at(j + 1, k + 1); if (j) m.tri(A, B, E, ink(j, k, 0)); if (j < J - 1) m.tri(A, E, D, ink(j, k, 1)); }
  if (q.far) return; const c = s * (0.5 + 0.4 * beat), n = 9, P = (k, r, z) => { const a = k / n * TAU, w = c * r * (0.8 + 0.45 * hh(k % n, 3, 23)); return [Math.sin(a) * w * 2.5, 35.2 + Math.cos(a) * w * 2.7, z]; };
  for (let k = 0; k < n; k++) m.tri([0, 35.2, 2.62 * s], P(k + 1, 1, 2.44 * s), P(k, 1, 2.44 * s), BONE_S);
}

// ── мантия ── от ворота через плечи до самого низа: складок четырнадцать, глубокие, как каннелюры разбитой колонны; спереди распахнута — рёбра, пояс, лента, ноги.
// Плечи широкие и гладкие — там корка (crustOf), складки идут из-под неё. Низ жар раздувает: он расходится колоколом и рвётся на языки — ткань тянет в стороны и вверх.
// Сходит с плеч поверх прежней накидки, как восходит он сам; к трети роста закрыла её всю — прежние клинья под ней больше не строятся (P.bare в buildSol)
// строка: доля от ворота вниз, высота, полуось поперёк, полуось вперёд, на сколько распахнута (угол от лица), глубина складок
const PROF = [[0, 41.8, 2.9, 2.5, 0.05, 0], [0.07, 41.0, 6.0, 4.2, 0.12, 0.008], [0.14, 39.7, 8.7, 5.6, 0.26, 0.012], [0.26, 35.4, 9.8, 6.3, 0.6, 0.014], [0.38, 30.0, 9.3, 6.2, 0.68, 0.02], [0.47, 25.9, 8.9, 6.1, 0.62, 0.12], [0.58, 21.0, 9.0, 6.3, 0.54, 0.17], [0.74, 15.0, 9.8, 7.0, 0.55, 0.21], [0.88, 10.2, 10.8, 7.8, 0.62, 0.2], [1, 6.9, 11.8, 8.7, 0.72, 0.2]];
const profAt = t => { let i = 0; while (i < PROF.length - 2 && t > PROF[i + 1][0]) i++; const A = PROF[i], B = PROF[i + 1], k = clamp01((t - A[0]) / (B[0] - A[0])), e = k * k * (3 - 2 * k) * 0.35 + k * 0.65; return A.map((v, c) => mix(v, B[c], e)); };
const FOLDS = 14, foldOf = (i, t) => 0.62 + 0.7 * hh(i, 1, 61) + 0.3 * Math.sin(t * 5 + i * 2.3);
const swayOf = (tk, k) => Math.sin(tk * 0.0165 + k * 1.3) * 0.62 + Math.sin(tk * 0.037 + k * 2.1) * 0.2;
// точка мантии: a — угол от лица (0 … 2π), t — доля вниз, e — на сколько над тканью (складки не в счёт); tk — ветер от жара, без него ткань стоит
export function cloakAt(a, t, e = 0, tk = null) {
  const [, y, rx, rz] = profAt(t), d = tk === null ? 0 : swayOf(tk, a * 3) * t * t, up = t < 0.16 ? 0.9 - 4 * t : 0.2, out = Math.sqrt(1 - up * up);
  return [Math.sin(a) * (rx + e * out) + Math.cos(a) * d, y + e * up, Math.cos(a) * (rz + e * out) - Math.sin(a) * d * 0.6];
}
// свет на складке — клин, вырезанный резцом: снизу, от золота на земле, гребни светлы во всю ширину и кверху сходят в остриё; сверху, от короны, — у́же. Между
// клиньями — ночь. lit — половина ширины клина в долях складки
const litOf = (f, t) => { const h = hh(f, 5, 61), h2 = hh(f, 6, 61), dn = Math.pow(clamp01((t - 0.36 - 0.34 * h) / (0.64 - 0.34 * h)), 0.85), up = Math.pow(clamp01((0.6 + 0.12 * h2 - t) / 0.3), 1.2); return 0.035 + (0.15 + 0.1 * h2) * dn + 0.1 * up * (0.4 + 0.6 * h); };
// вторая половина клина — в полутени: вблизи по ней идёт штрих вдоль складки, дальше ста шагов он сходит, и клин сплошной
const halfOf = q => { const k = smooth((q.dist - 90) / 110); return k >= 1 ? BONE_S : { tone: 0.8, emis: mix(0.16, 0.7, k) }; };
export function cloakOf(m, q) {
  const { g, tk } = q, s = smooth(g / 0.34); if (s <= 0.02) return;
  const KN = FOLDS * 4, K1 = KN + 1, J = q.dim ? 7 : q.far ? 11 : 14, deep = mix(0.3, 1, clamp01(g * 3)), A = new Float64Array((J + 1) * K1 * 3), B = new Float64Array((J + 1) * (FOLDS + 1) * 3), sw = Array.from({ length: K1 }, (_, k) => swayOf(tk, k * 0.26));
  for (let j = 0, i = 0; j <= J; j++) {
    const t = j / J * s, [, y, rx, rz, op, dp] = profAt(t), last = j === J, blow = Math.pow(clamp01((j / J - 0.7) / 0.3), 2) * s;
    for (let k = 0; k <= KN; k++) {
      // складка: гребень (c = 0), край клина (1, 3), впадина (2)
      const f = k >> 2, c = k & 3, w4 = Math.max(0.035, litOf(f, t)), off = c === 0 ? 0 : c === 1 ? w4 : c === 2 ? 0.5 : 1 - Math.max(0.035, litOf(f + 1, t)), a = op + (TAU - 2 * op) * (f + off) / FOLDS + 0.03 * Math.sin(f * 4.1 + t * 6) * t, sa = Math.sin(a), ca = Math.cos(a), ridge = c === 0 ? 1 : c === 2 ? -1 : 0.55;
      const tip = c === 0 ? 1 : c === 2 ? 0.25 : 0.7, w = (1 + dp * ridge * foldOf(f, t) * deep) * (1 + blow * tip * (0.04 + 0.2 * hh(f, 2, 61))), d = sw[k] * t * t * (1 + blow);
      // край: гребень вытянут языком, впадина вырвана вверх; языки жар поднимает — каждый на свою меру; ниже глаз странника не свисает ни один
      const Y = y + (last ? (c === 0 ? -0.8 - 3.2 * hh(f, 3, 61) : c === 2 ? 2.4 + 4.6 * hh(f, 4, 61) : 0.4 + 2.6 * hh(k, 4, 61)) * s : 0) + blow * tip * (5.6 * hh(f + (c === 3 ? 1 : 0), 7, 61) ** 1.4 + 1.1 * Math.sin(tk * 0.0165 + f * 2.4));
      A[i++] = sa * rx * w + ca * d; A[i++] = Y; A[i++] = ca * rz * w - sa * d * 0.6;
      if (c === 0) { const z = (j * (FOLDS + 1) + FOLDS - f) * 3; B[z] = sa * rx * 0.7 + ca * d; B[z + 1] = last ? y + 1.5 + 5.5 * hh(f, 9, 61) : Y; B[z + 2] = ca * rz * 0.7 - sa * d * 0.6; }
    }
  }
  // складка видна, если к глазу смотрит её место на обводе — хоть на одной высоте (с запасом: тело собирается не каждый кадр); прочие закрыты передними и подкладкой
  const [ex, , ez] = q.eye, id = m.id(), rows = [0.3, 0.62, 1].map(t => profAt(t * s)), seen = Array.from({ length: FOLDS }, (_, f) => [0, 0.5, 1].some(h => rows.some(([, , rx, rz, op]) => { const a = op + (TAU - 2 * op) * (f + h) / FOLDS, sa = Math.sin(a), ca = Math.cos(a), nx = sa / rx, nz = ca / rz, dx = ex - sa * rx, dz = ez - ca * rz; return nx * dx + nz * dz > -0.3 * Math.hypot(nx, nz) * Math.hypot(dx, dz); })));
  // тень — сплошная ночь; у самого подола, где над головой изнанка края, по ней тонкие линии вдоль складки: складки берут их по одной, каждая со своего расстояния
  const LIT = BONE_S, HALF = halfOf(q), FINE = { tone: 0.24, emis: 0 }, fine = Array.from({ length: FOLDS + 1 }, (_, f) => q.dist < 62 + 14 * hh(f, 8, 61)), low = J - 5;
  for (let f = 0; f < FOLDS; f++) {
    if (!seen[f]) continue; let e = f; while (e + 1 < FOLDS && seen[e + 1]) e++;
    const k0 = f * 4, W = (e - f + 1) * 4 + 1, P = new Float64Array((J + 1) * W * 3); for (let j = 0; j <= J; j++) P.set(A.subarray((j * K1 + k0) * 3, (j * K1 + k0 + W) * 3), j * W * 3);
    m.loft({ J: J + 1, K: W, p: P }, { open: true, hatch: 'along', tone: 0.5, id, inks: (k, j) => { const c = (k + k0) & 3; return c === 3 ? LIT : c === 0 ? HALF : j >= low && fine[(k + k0) >> 2] ? FINE : NIGHT_S; } }); f = e;
  }
  m.loft({ J: J + 1, K: FOLDS + 1, p: B }, q.dist < 70 ? { open: true, hatch: 'along', inks: (k, j) => (j >= low ? FINE : NIGHT_S) } : { open: true, ...NIGHT_S });
}

// ── трещины ── на плечах мантия спеклась коркой: пластины кости и пепла, под ними — раскалённое; оно и видно в щелях, шире на вдохе. Идут от ворота вниз.
// Пластины — клетки Вороного по развёртке плеч (угол × вниз по ткани), нарезаны раз; каждая вырастает из своей середины. Щель у каждой вершины своя — одна на
// всех, кто в ней сходится: трещина то шире, то сходит на нет
let CELLS = null;
const CW = 46, CH = 15.5, CT = 0.0275, cells = () => {                                             // развёртка плеч: 46 точек вокруг, 15 вниз; CT — точка вниз в долях мантии
  if (CELLS) return CELLS;
  const NA = 30, NV = 8, S = [], out = [], at = (p, e) => cloakAt(p[0] / CW * TAU, p[1] * CT, e);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) S.push([((i + 0.5 * (j & 1) + 0.95 * (hh(i, j, 71) - 0.5)) / NA) * CW, (j + 0.5 + 0.9 * (hh(i, j, 73) - 0.5)) * CH / NV, i, j]);
  for (const c of S) {
    let P = [[c[0] - 4, c[1] - 3.4], [c[0] + 4, c[1] - 3.4], [c[0] + 4, c[1] + 3.4], [c[0] - 4, c[1] + 3.4]];
    const cut = (nx, ny, d) => { const Q = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], fa = a[0] * nx + a[1] * ny - d, fb = b[0] * nx + b[1] * ny - d; if (fa <= 0) Q.push(a); if (fa * fb < 0) { const t = fa / (fa - fb); Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } P = Q; };
    for (const o of S) for (const sh of [-CW, 0, CW]) { if (o === c && !sh) continue; const x = o[0] + sh, y = o[1], nx = x - c[0], ny = y - c[1]; if (Math.hypot(nx, ny) > 9) continue; cut(nx, ny, (x * x + y * y - c[0] * c[0] - c[1] * c[1]) / 2); }
    cut(0, -1, -0.9); if (P.length < 3) continue;
    const mx = P.reduce((s, p) => s + p[0], 0) / P.length, my = P.reduce((s, p) => s + p[1], 0) / P.length, a = Math.abs(Math.atan2(Math.sin(mx / CW * TAU), Math.cos(mx / CW * TAU)));
    if (a < profAt(my * CT)[4] + 0.1 || c[3] === NV - 1 || (c[3] === NV - 2 && hh(c[2], 6, 75) < 0.45) || (c[3] === NV - 3 && hh(c[2], 7, 75) < 0.12)) continue;             // до самого распаха: там рёбра и сердце; нижние ряды осыпаются, последний — весь: под ним уже складки
    out.push({ P, mx, my, h: hh(c[2], c[3], 77), h2: hh(c[2], c[3], 81) });
  }
  // вершина, где сходятся трое, — щель; у края корки (соседа нет) щели нет: каймы не светится
  const key = p => Math.round(((p[0] % CW) + CW) % CW * 6) % Math.round(CW * 6) + ':' + Math.round(p[1] * 6), met = new Map(); for (const o of out) for (const p of o.P) met.set(key(p), (met.get(key(p)) || 0) + 1);
  return (CELLS = out.map(({ P, mx, my, h, h2 }) => ({ n: at([mx, my], 1).map((v, i) => v - at([mx, my], 0)[i]), c: at([mx, my], 0.26), C: at([mx, my], 0.36 + 0.26 * h), low: my / CH, h: h2, P: P.map(p => at(p, 0.26)), Q: P.map(p => at(p, 0.34 + 0.26 * h)),
    gap: P.map(p => { const [x, y] = key(p).split(':').map(Number); return met.get(key(p)) < 3 ? 0 : (0.06 + 0.36 * hh(x, y, 79) ** 2) / Math.max(1, Math.hypot(p[0] - mx, p[1] - my)); }) })));
};
export const crustCells = () => cells().length;
const PLATE = [0.3, 0.44, 0.58, 0.74];
export function crustOf(m, q) {
  const { g, br, beat } = q, off = smooth((900 - q.dist) / 220); if (g <= 0.05 || off <= 0) return; const wide = 0.8 + 0.3 * br + 0.16 * beat, [ex, ey, ez] = q.eye;
  for (const o of cells()) {
    const s = smooth((g * 1.6 - 0.12 - o.low * 0.6 - o.h * 0.25) / 0.4) * off; if (s <= 0.02) continue;
    const dx = ex - o.C[0], dy = ey - o.C[1], dz = ez - o.C[2]; if (o.n[0] * dx + o.n[1] * dy + o.n[2] * dz < -0.25 * Math.sqrt(dx * dx + dy * dy + dz * dz)) continue;      // от глаза отвёрнута
    m.poly(s < 1 ? o.P.map(p => mix3(o.c, p, s)) : o.P, GOLD); m.poly(o.Q.map((p, i) => mix3(o.C, p, s * (1 - o.gap[i] * wide))), { ...T(PLATE[Math.floor(o.h * 3.99)]), id: m.id() });
  }
}

// ── рукава ── ткань свисает с раскрытой руки одним полотнищем, как крыло; складки и свет — как у мантии, край рван на языки: к середине руки длиннее. Жар снизу
// отводит их наружу. Полотнищ два — перед рукой и за ней
export function sleeveOf(m, q, S, E, Wr, k0) {
  const s = smooth((q.g - 0.06) / 0.4); if (s <= 0.02) return; const sd = Math.sign(E[0]), F = q.dim ? 4 : 7, KN = F * 4, J = q.far ? 4 : 6, ax = u => (u < 0.42 ? mix3(S, E, mix(-0.12, 1, u / 0.42)) : mix3(E, Wr, 0.86 * (u - 0.42) / 0.58));
  const LIT = BONE_S, DIM = NIGHT_S, HALF = halfOf(q);
  for (const lay of [-1, 1]) {
    const rings = [], lenAt = u => (5.5 + 11.5 * Math.pow(Math.sin(Math.PI * (0.1 + 0.74 * u)), 1.3)) * (lay < 0 ? 1.12 : 0.92);
    for (let j = 0; j <= J; j++) {
      const v = j / J, ring = [];
      for (let k = 0; k <= KN; k++) {
        const f = k >> 2, c = k & 3, h = hh(f, lay + 2, k0), lit = (n, r) => 0.05 + (0.1 + 0.16 * r) * Math.pow(clamp01((v - 0.15 - 0.3 * hh(n, lay + 5, k0)) / 0.6), 0.8), off = c === 0 ? 0 : c === 1 ? lit(f, h) : c === 2 ? 0.5 : 1 - lit(f + 1, hh(f + 1, lay + 2, k0)), u = Math.min(1, (f + off) / F), p = ax(u);
        const L = lenAt(u) + (c === 0 ? 1.5 + 5 * h : c === 2 ? -1.6 - 2.6 * hh(f, lay + 7, k0) : -0.4), dn = L * v * s, dz = c === 0 ? 0.6 : c === 2 ? -0.6 : 0.2, sw = swayOf(q.tk, f * 0.7 + lay + k0) * v * v;
        ring.push([p[0] + sd * (v * v * L * (0.2 + 0.34 * u) * s + sw * 0.5), p[1] + 1.25 * s * (1 - v) - dn, p[2] + lay * (0.75 + 0.9 * v) * s + dz * (0.25 + v) * s + sw * 0.7]);
      }
      rings.push(ring);
    }
    if (sd * lay < 0) for (const r of rings) r.reverse();
    m.loft(rings, { open: true, hatch: 'along', tone: 0.5, inks: k => { const c = (sd * lay < 0 ? KN - 1 - k : k) & 3; return c === 3 ? LIT : c === 0 ? HALF : DIM; } });
  }
  // верх рукава — ткань поверх руки
  { const n = q.dim ? 4 : 8; m.sweep(Array.from({ length: n + 1 }, (_, i) => { const p = ax(i / n); return [p[0], p[1] + 0.35 * s, p[2]]; }), u => (1.0 + 0.35 * Math.sin(Math.PI * u) + 0.18 * hh(Math.round(u * n), k0, 95)) * s, 6, { hatch: 'ring', tone: 0.34 }); }
}

// ── пламя ветки ── одно тело: языки встают из сучьев почти от одного корня, выше человека, и вершины расходятся; внутри у корня — светлое. at — точка ветки в осях фигуры
// (ветка наклонена, пламя идёт вверх). Прежнее пламя (figures.js solFlames) уходит, как вытягивается это
const TONGUES = [[-2.4, -3.6, 10, 1.5, 0], [2.3, -2.8, 11, 1.5, 1.7], [-1.0, -1.4, 17, 2.1, 3.1], [1.4, -0.4, 21, 2.0, 4.4], [-2.7, 0.6, 12, 1.2, 5.2], [3.2, 1.2, 13, 1.2, 2.6]];
export function torchOf(m, q, at) {
  const { g, tk } = q, s = smooth((g - 0.05) / 0.6); if (s <= 0.02) return; const id = m.id(), lean = Math.sin(tk * 0.006) * 0.5;
  for (const [dx, dy, H, r, ph] of TONGUES) {
    const [x, y, z] = at(12.4 + dx, 54.5 + dy, 1.5), h = H * s * (0.92 + 0.08 * Math.sin(tk * 0.031 + ph * 2.3)) * (1 + 0.16 * q.mus);
    flame(m, u => [x + u * (0.9 * Math.sin(u * 4.6 - tk * 0.052 + ph) + lean * u * 1.6), y + u * h, z + 0.6 * u * Math.sin(u * 3.4 - tk * 0.041 + ph * 1.7)], u => r * s * (u < 0.24 ? 0.62 + 1.58 * u : Math.pow(1 - (u - 0.24) / 0.76, 1.15)) * (1 + 0.1 * Math.sin(u * 9 - tk * 0.09 + ph)), q.far ? 5 : 9, 5, { ...GOLD, id }, ph);
  }
  if (q.far) return; const [x, y, z] = at(12.8, 53.6, 3.0); flame(m, u => [x + 0.5 * u * Math.sin(u * 4 - tk * 0.05), y + u * 8.5 * s, z + 0.5], u => 0.62 * s * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.15)), 7, 4, { ...BONE_S, id: m.id() });
}
// ── лента ── над пламенем — высокая тонкая лента: идёт изломами кверху, в нитку
export function ribbonOf(m, q, x, y, z) {
  const { g, tk, br } = q, s = smooth(g * 1.1); if (s <= 0.02) return;
  // излом: треугольная волна бежит вверх и к нитке успокаивается — резаная бумага, а не дым
  const H = s * (47 + 3 * br), tri = v => Math.asin(Math.sin(v)) * 2 / Math.PI, ax = u => { const v = u * 13 - tk * 0.021, A = 0.5 + 4.2 * u * Math.pow(1 - u, 0.7); return [x + A * (0.75 * tri(v) + 0.3 * Math.sin(v * 0.41 + 1.3)) + 1.6 * u, y + u * H, z + 0.8 * u * Math.sin(v * 0.6 + 2)]; };
  const rad = u => { const p = ax(u); return Math.max((1.5 * Math.pow(1 - u, 2.2) + 0.75 * (1 - u)) * (0.82 + 0.34 * Math.sin(u * 37 - tk * 0.06)) * Math.min(1, 0.35 + u * 9), q.lw(p[0], p[1], p[2], 0.08)); };
  flame(m, ax, rad, q.dim ? 14 : 40, 4, GOLD);
}

// ═══ НА ЗЕМЛЕ ═══ меры — единицы мира, начало — земля под ним; gr(x, z) — высота земли там
// подбородок: где слеза срывается (маска наклонена, корона выросла, голова вынесена вперёд — те же повороты, что в buildSol)
export const HEAD = { Y: 44.6, OUT: 4.6, UP: 2.6 };                                                    // OUT, UP — голова вынесена вперёд и приподнята, когда взошёл
export function chinAt(q, sd, face = 0, bow = 0) {
  const cs = mix(1, RISE.CROWN, q.g), x = sd * 0.8 * cs, y = HY + HEAD.UP * q.g - 5.4 * cs - HEAD.Y, z = 1.2 * cs + HEAD.OUT * q.g, y1 = Math.cos(bow) * y - Math.sin(bow) * z, z1 = Math.sin(bow) * y + Math.cos(bow) * z;
  const w = face + q.turn; return [(Math.cos(w) * x + Math.sin(w) * z1) * q.K, (y1 + HEAD.Y) * q.K + q.lift, (-Math.sin(w) * x + Math.cos(w) * z1) * q.K];
}
// слёзы: нитка тянется с подбородка, капля срывается и падает — секунду и две трети, как падало бы с такой высоты настоящее золото
const FALL = 134 / 3600, DROP = [[-1, 214, 0], [1, 262, 97]];
export function tearsOf(q, face, bow, gr = () => 0) {
  if (q.g < 0.12) return [];
  return DROP.map(([sd, P, off]) => {
    const c = chinAt(q, sd, face, bow), T0 = Math.sqrt(2 * Math.max(1, c[1] - gr(c[0], c[2])) / FALL), hang = P - T0 - 24, t = (((q.tk + off) % P) + P) % P;
    return { sd, c, hangs: clamp01(t / hang), fell: t - hang, T0, since: (t - hang - T0 + P) % P, y: c[1] - (t > hang ? 0.5 * FALL * (t - hang) ** 2 : 0) };   // since — шагов с последнего всплеска
  });
}
// край лужицы: четырнадцать лучей, как у короны, — золото разбежалось от первого же удара; у каждого своя длина, и они чуть ходят
const poolR = (a, tk) => { const v = ((a / TAU * BEAMS) % BEAMS + BEAMS) % BEAMS, i = Math.floor(v), f = Math.abs(v - i - 0.5) * 2; return 0.8 + 0.1 * Math.sin(3 * a + 1.1) + 0.06 * Math.sin(5 * a + 2.4 + 0.0016 * tk) + (0.24 + 0.55 * hh(i, 4, 95) + 0.03 * Math.sin(tk * 0.0065 + i * 2)) * Math.pow(1 - f, 1.7); };
export function groundOf(m, q, face, bow, gr = () => 0) {
  const { g, tk, br } = q, S = tearsOf(q, face, bow, gr), px = q.px, eye = q.at;
  const lw = (x, z, w) => Math.max(w, 0.52 * px * Math.hypot(eye[0] - x, eye[1], eye[2] - z));
  // лужица: светлая, живая по краю; брызги рядом застыли. По ней от каждой капли идёт круг
  const cz = chinAt(q, 0, face, bow), X = cz[0] * 0.8, Z = cz[2] * 0.9, r0 = 20 * smooth((g - 0.12) / 0.7) * (1 + 0.03 * br);
  if (r0 > 0.5) {
    const N = BEAMS * 6, at = (a, k, e) => { const r = r0 * k * poolR(a, tk), x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r * 0.86; return [x, gr(x, z) + e, z]; }, rim = Array.from({ length: N }, (_, k) => at(k / N * TAU, 1, 0.45));
    for (let k = 0; k < N; k++) m.tri([X, gr(X, Z) + 0.7, Z], rim[(k + 1) % N], rim[k], GOLD);
    for (let i = 0; i < 9; i++) { const a = i * 2.399 + 0.6, d = r0 * (1.5 + 0.75 * hh(i, 1, 95)), x = X + Math.cos(a) * d, z = Z + Math.sin(a) * d * 0.86, r = r0 * (0.05 + 0.08 * hh(i, 2, 95)); m.poly(Array.from({ length: 6 }, (_, k) => { const b = -k / 6 * TAU; return [x + Math.cos(b) * r * 1.3, gr(x, z) + 0.4, z + Math.sin(b) * r]; }), GOLD); }
    const id = m.id(); for (const d of S) { const u = d.since / 110; if (u > 1 || u < 0) continue; const x0 = (d.c[0] - X) / r0, z0 = (d.c[2] - Z) / r0, R1 = 0.06 + 0.8 * u, w = lw(X, Z, 0.5) * (1 - 0.55 * u) / r0, n = 26;
      for (let k = 0; k < n; k++) { const P = (v, r) => { const x = x0 + Math.cos(v) * r, y = z0 + Math.sin(v) * r * 0.86, f = Math.min(1, 0.93 * poolR(Math.atan2(y / 0.86, x), tk) / (Math.hypot(x, y / 0.86) || 1)); return [X + x * f * r0, gr(X + x * r0, Z + y * r0) + 0.85, Z + y * f * r0]; }, a = k / n * TAU, b = (k + 1) / n * TAU; m.quad(P(a, R1 - w), P(b, R1 - w), P(b, R1 + w), P(a, R1 + w), { ...NIGHT_S, id }); } }
  }
  // капли: нитка с подбородка, падение, всплеск
  for (const d of S) {
    const [x, y, z] = d.c, k = Math.min(1, g * 1.6);
    if (d.fell < 0) { const L = (2.5 + 9 * d.hangs * d.hangs) * k; m.tube([[x, y + 1.5, z], [x, y - L * 0.6, z], [x, y - L, z]], u => (0.95 - 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.1)) + 0.35 * u * d.hangs) * k, 5, { ...GOLD, cap: true }); }
    else if (d.fell < d.T0) { const v = FALL * d.fell, L = Math.min(9, 2.2 + v * 1.7); m.tube([[x, d.y + L * 0.5, z], [x, d.y - L * 0.1, z], [x, d.y - L * 0.38, z], [x, d.y - L * 0.5, z]], u => [0.08, 0.75, 1.15, 0.2][Math.round(u * 3)] * k, 5, GOLD); }
    if (d.since < 34) for (let i = 0; i < 6; i++) { const t = d.since, a = i / 6 * TAU + d.sd, vr = 0.16 + 0.12 * hh(i, 1, 97), vy = 0.42 + 0.22 * hh(i, 2, 97), h = vy * t - 0.5 * 0.031 * t * t; if (h < 0) continue; const X1 = x + Math.cos(a) * vr * t, Z1 = z + Math.sin(a) * vr * t, Y = gr(X1, Z1) + 0.6 + h, r = 0.6 * (1 - t / 40); m.quad([X1 - r, Y, Z1], [X1, Y - r, Z1], [X1 + r, Y, Z1], [X1, Y + r * 1.4, Z1], GOLD); m.quad([X1, Y, Z1 - r], [X1, Y - r, Z1], [X1, Y, Z1 + r], [X1, Y + r * 1.4, Z1], GOLD); }
  }
}
// ветка у ног: сгорела, не заметив, — и занялась снова. При g = 0 — та же, что в buildSol
export function branchOf(m, q, gr = () => 0) {
  const { g, tk } = q, S = mix(1, 2.7, smooth(g * 1.3)), on = smooth((g - 0.05) / 0.5), EM = T(0.1), P = (x, y, z) => [x * S, gr(x * S, z * S) + y * S, z * S];
  m.tube([P(-15, 0.5, 4.5), P(-11, 0.7, 5.2), P(-6.5, 0.5, 5.6)], 0.5 * S, 5, { ...EM, cap: true });
  m.tube([P(-10.5, 0.7, 5.2), P(-10, 2.6, 5.0)], 0.3 * S, 3, EM); m.tube([P(-12.2, 0.6, 5.0), P(-12.6, 1.8, 4.6)], 0.28 * S, 3, EM);
  { const id = m.id(); for (const [x, z] of [[-14, 6.2], [-11, 6.6], [-9, 4.2], [-7.4, 6.8]]) { const [X, Y, Z] = P(x, 0.05, z); m.box(X, Y, Z, X + 0.7 * S, Y + 0.25 * S, Z + 0.6 * S, T(0.55, { id })); } }
  if (on > 0.02) for (const [x, z, h, w, ph] of [[-14.2, 4.7, 2.6, 0.55, 0], [-12.9, 5.0, 4.4, 0.8, 1.9], [-11.2, 5.2, 3.6, 0.9, 3.4], [-10.1, 5.1, 5.6, 0.85, 4.7], [-8.6, 5.4, 3.2, 0.7, 5.9], [-7.2, 5.5, 2.2, 0.5, 2.6]]) {
    const [X, Y, Z] = P(x, 0.6, z), H = h * S * on * (0.86 + 0.14 * Math.sin(tk * 0.05 + ph * 2)); flame(m, u => [X + H * 0.16 * u * Math.sin(u * 4 - tk * 0.06 + ph), Y + u * H, Z + H * 0.08 * u * Math.sin(u * 3 - tk * 0.05 + ph * 2)], u => w * S * on * (u < 0.22 ? 0.5 + 2.2 * u : Math.pow(1 - (u - 0.22) / 0.78, 0.9)), 6, 5, GOLD, ph);
  }
}

// ═══ ИСКРЫ И КОЛЬЦО ═══
// кольцо: на каждом вдохе от его ног по золе уходит волна — сперва скоро, дальше выдыхается; живёт и на выдохе. r — радиус, k — сколько ей осталось (0 — нет)
export const waveOf = (g, tk) => { const u = (((tk / BREATH + 0.25) % 1 + 1) % 1) / 0.7; return u < 1 && g > 0.1 ? { r: 14 + (RISE.LIGHT * 0.49 * mix(0.35, 1, g) - 14) * (1 - Math.pow(1 - u, 1.9)), k: 1 - u } : { r: 1e5, k: 0 }; };
// вихрь: искры росчерками — двумя витыми рукавами с золы к ногам, вокруг тела и вверх, расходясь; у плеч гаснут: лица и короны не задевают. Росчерк летит по
// своему рукаву остриём вперёд, у каждого своё место поперёк; рукав медленно поворачивается. swirlAt(i, u) — точка рукава i на доле пути u
export const SWIRL = { N: 40, WINDS: 1.35, TOP: 168 };
export function swirlAt(q, i, u, gr = () => 0, off = 0) {
  const v = clamp01((u - 0.16) / 0.84), k = q.K / RISE.K, r = (mix(142, 64, smooth(u / 0.3)) + 32 * v * v) * k * (1 + 0.2 * off), a = i * Math.PI + (u + 0.045 * off) * TAU * SWIRL.WINDS + q.tk * TURN * 1.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
  return [x, gr(x, z) * (1 - smooth(v * 5)) + 2.2 + SWIRL.TOP * k * Math.pow(v, 1.12) * (1 + 0.1 * off), z];
}
export function swirlOf(m, q, gr = () => 0) {
  const s = smooth(q.g * 1.6 - 0.25); if (s <= 0.02 || q.calm || q.dist > 1500) return; const id = m.id(), [ex, ey, ez] = q.at, n = q.far ? SWIRL.N >> 1 : SWIRL.N;
  for (let i = 0; i < 2; i++) for (let j = 0; j < n; j++) {
    const h = hh(j, i, 51), off = 2 * hh(j, i, 57) - 1, u = (((q.tk / (BREATH * 1.5) + (j + 0.8 * h) / n) % 1) + 1) % 1, on = smooth(u / 0.1) * smooth((1 - u) / 0.28) * s; if (on < 0.05) continue;
    const O = swirlAt(q, i, u, gr, off), vx = ex - O[0], vy = ey - O[1], vz = ez - O[2], far = Math.hypot(vx, vy, vz), L = (0.003 + 0.009 * hh(j, i, 53) ** 2) * on * Math.min(1, far / 110), A = swirlAt(q, i, u + L, gr, off), B = swirlAt(q, i, u - L * 2, gr, off), dx = A[0] - B[0], dy = A[1] - B[1], dz = A[2] - B[2];
    let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const l = Math.hypot(nx, ny, nz) || 1, w = Math.min(Math.max(0.45 + 0.5 * h, 0.7 * q.px * far), 3 * q.px * far) * on / l;      // в точках кадра: издали не тоньше полутора, у самых глаз не толще шести
    nx *= w; ny *= w; nz *= w;
    m.tri([O[0] - nx, O[1] - ny, O[2] - nz], A, [O[0] + nx, O[1] + ny, O[2] + nz], { ...GOLD, id }); m.tri([O[0] + nx, O[1] + ny, O[2] + nz], B, [O[0] - nx, O[1] - ny, O[2] - nz], { ...GOLD, id });
  }
}
// искры — по четыре числа: x, y, z, величина (render.js R.setSparks): пыль вокруг тех же нитей и по гребню кольца; к краю мельчают и гаснут
export const SPARKS = { N: 44, RING: 84 };
export function sparksOf(g, tk, gr = () => 0, calm = false) {
  const out = []; if (g <= 0.03) return out; const q = { g, tk, ...sizeOf(g, tk) }, n = calm ? 24 : SPARKS.N;
  for (let i = 0; i < n; i++) {
    const h = hh(i, 1, 51), u = (((tk / 1300 + i / n) % 1) + 1) % 1, on = smooth(u / 0.08) * smooth((1 - u) / 0.25) * smooth(g * 2.4 - 0.7 * hh(i, 3, 51)); if (on < 0.05) continue;
    const p = swirlAt(q, i & 1, u, gr), e = 1 + 0.16 * (h - 0.5) + 0.05 * Math.sin(u * 23 + i); out.push(p[0] * e, p[1] + 5 * (hh(i, 2, 51) - 0.3) * Math.min(1, u * 5), p[2] * e, (0.8 + 0.7 * hh(i, 5, 51)) * on);
  }
  const w = waveOf(g, tk); if (w.k > 0 && !calm) for (let i = 0; i < SPARKS.RING; i++) {
    const a = (i + 0.6 * hh(i, 6, 53)) / SPARKS.RING * TAU, r = w.r * (1 + 0.02 * (hh(i, 7, 53) - 0.5)), x = Math.cos(a) * r, z = Math.sin(a) * r;
    out.push(x, gr(x, z) + 0.8 + 6 * hh(i, 8, 53) ** 2 * Math.sin(Math.PI * w.k), z, (0.7 + 0.8 * hh(i, 9, 53)) * Math.pow(w.k, 0.7) * smooth((1 - w.k) / 0.12) * smooth(g * 3));
  }
  return out;
}

// ═══ СВЕТ ═══ числа шейдеру (render.js LIGHT_GLSL uSolAt, uSolK). p — его место в осях сцены; gain — сила ламп под этим небом (life.js lampGain): днём он светит
// слабее, но не как лампа. Луч на вдох: за шестнадцать секунд лучи на земле проходят ровно на луч вперёд
export const beamTurn = tk => ((tk / BREATH) % BEAMS + BEAMS) % BEAMS;
export function lightOf(g, tk, p, gain = 1, calm = false) {
  const { K, lift } = sizeOf(g, tk), s = smooth(g * 1.4), turn = beamTurn(tk) * TAU;
  return { at: new Float32Array([p[0], p[1] + HY * K + lift, p[2], mix(92, RISE.LIGHT, g) * (0.96 + 0.04 * breathOf(tk))]), k: new Float32Array([1.15 * s * mix(1, gain, 0.4) * (0.84 + 0.16 * breathOf(tk)), Math.cos(turn), Math.sin(turn), calm ? 1e5 : waveOf(g, tk).r]) };
}
