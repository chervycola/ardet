// ═══════════════════════════════════════
// ВИНО БЕЗ КУВШИНА — кольцо 2, равнина, Томы, около 10 года н. э. Слово автора 01.01: «под линейку нельзя натягивать сову»; «метафоры в нашем устройстве очень важны и двойное дно».
//   Овидий пишет из ссылки: «nudaque consistunt, formam servantia testae, vina, nec hausta meri, sed data frusta bibunt» — вино стоит голое, храня форму кувшина, и его не пьют, а подают кусками («Скорбные элегии», III.10, 23–24).
//   Рубленое вино он читал ещё дома, у Вергилия («Георгики», III.364): приехал и нашёл то, что знал по книге. «Варвар здесь я: меня не понимает никто» (V.10, 37). Потом сочинил книжку по-гетски — «и чужие слова сложены
//   нашим размером» («Письма с Понта», IV.13, 20).
//   Здесь: у дороги пятно зимы, и снег идёт только над ним. Стоит вино — ни ручек, ни донца: таким кувшин был изнутри. Глина отбита и лежит вокруг, горло с обеими ручками — в стороне. Рядом колода, на ней куски, в колоде топорик.
//   F — отколоть. Скол чёрный, красная только кромка. Удар, и кусок два раза подпрыгивает на доске: долгий, короткий, короткий. Бей хоть как попало — счёт держит топор: пять таких стоп, шестая — два тяжёлых. Вышла строка, которой он писал.
//   После шестого открылась середина, а она не замёрзла: вся крепость ушла туда (у Баренца на Новой Земле так встало пиво, октябрь 1596-го). Тонкая струя протапливает снег до земли. Потом внутри пусто, а форма стоит.
//   Подошёл огонь — оседает и она: на земле тёмная лужа, вокруг неё черепки. Был бы кувшин — нет вина; было вино — не было кувшина.
// Наше: снег пятном; мера удара; что середина открывается с шестого; струя. Размером кувшина взят лёгкий винный (таким возили и на Понт), крупнее на четверть.
// Оси мира: +x — восток, +z — юг, к дороге; ноль — подошва вина. Чистый модуль (test/way3_wine.mjs).
// ═══════════════════════════════════════
import { C, spline } from './mesh.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { burnNow, burnAt } from './burn.js';
const TAU = Math.PI * 2, T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), NIGHT = { tone: 0, code: C.NIGHT, emis: 0 }, BONE = { tone: 1, code: C.BONE, emis: 0 }, RED = { tone: 0.9, code: C.CINNABAR, emis: 0 };
const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = v => Math.hypot(...v) || 1, unit = v => { const l = len(v); return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

// AT — у обочины, за спиной — акведук; FOOT — долгий слог, секунд; снег — неровный круг SNOW
export const WINE = { AT: [16052, 10003], H: 20.6, SNOW: [37, 27], REACH: 36, FOOT: 0.36, RUN: 24 };
// изнутри кувшина: остриё, тулово, плечо, горло; сверху лёд выперло шапочкой — вода, замерзая, растёт
export const PROF = [[1.3, -2], [2.3, 0.2], [3.5, 2], [4.5, 4.2], [5.1, 6.6], [5.35, 9], [5.25, 11.2], [4.75, 12.9], [3.7, 14.2], [2.7, 15], [2.15, 16], [1.9, 17.6], [1.85, 19.2], [1.7, 19.9], [1.1, 20.4], [0, 20.6]];
export const rad = y => { if (y <= PROF[0][1]) return PROF[0][0]; for (let i = 1; i < PROF.length; i++) if (y <= PROF[i][1]) { const [a, p] = PROF[i - 1], [b, q] = PROF[i], u = (y - p) / (q - p); return mix(a, b, u); } return 0; };

// ── СКОЛЫ ── шесть граней: [куда смотрит, сколько оставлено от оси, на какой высоте, сколько вверх и вниз, наклон]. Бьют спереди и с боков, горла не трогают; шестая открывает середину
export const CUTS = [[0.84, 3.2, 10.4, 4.8, -0.16], [-0.78, 3, 8.2, 5.2, 0.14], [0.14, 3.2, 4, 3.6, 0.3], [1.66, 3.3, 5.8, 4.2, 0.1], [-0.2, 3, 12.5, 3.4, -0.34], [0.03, 1.9, 8.6, 5.8, 0]].map(([a, c, y, h, k]) => ({ a, c, y, h, k, n: [Math.sin(a), 0, Math.cos(a)] }));
const chipAt = (q, y, w) => { const u = (y - q.y) / q.h; return (q.c + q.k * (y - q.y) + 3.6 * u ** 4) / w; };
// точка на теле: луч от оси на высоте y в сторону a; n — сколько раз ударили. Отдаёт [радиус, каким сколом срезан, насколько скол глубже кожи]
export function hull(y, a, n) { const r0 = rad(y); let r = r0, by = -1, deep = -9; for (let i = 0; i < n; i++) { const q = CUTS[i], w = Math.cos(a - q.a); if (w < 0.05 || Math.abs(y - q.y) > q.h * 1.25) continue; const v = chipAt(q, y, w); if (r0 - v > deep) { deep = r0 - v; } if (v < r - 1e-6) { r = v; by = i; } } return [r, by, deep]; }
const HOLE = { Y: 9, R: [1.7, 2.6] };

// ── ЛЁД ── красный в тонком, чёрный в толще: толщу меряем взглядом. e — глаз; melt — сколько оплыло
const M = 34, K = 44;
// разрезать многоугольник по уровню поля k (точка — [x, y, z, скол, толща]): [ниже, выше] — край выходит ровным, а не лесенкой
const NONE = []; function slice(P, k, L) { let u0 = 9e9, u1 = -9e9; for (const p of P) { if (p[k] < u0) u0 = p[k]; if (p[k] > u1) u1 = p[k]; } if (u1 < L) return [P, NONE]; if (u0 >= L) return [NONE, P]; const A = [], B = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = p[k] - L, v = q[k] - L; (u < 0 ? A : B).push(p); if ((u < 0) !== (v < 0)) { const t = u / (u - v), c = p.map((w, j) => w + (q[j] - w) * t); A.push(c); B.push(c); } }); return [A, B]; }
// кусок сколотого — по граням: где сошлись две, режем точно по ребру. Третьим доводом put — ребро ли это: полоса в RIDGE по обе стороны от него
const RIDGE = 0.17, EDGE = 0.2, NEAR = 32;
// подошёл ближе — кромка в кадре не толще: красное осталось бы кромкой, а не залило глаз. d — сколько до глаза
const thin = d => Math.min(1, d / NEAR);
function facet(P, n, put, w = 1) {
  const win = P.map(p => hull(p[5], p[6], n)[1]), a = win.find(v => v >= 0) ?? n - 1, b = win.find(v => v >= 0 && v !== a), edge = (L, by) => { if (L.length < 3) return; const [A, B] = slice(L, 3, EDGE * w); put(A, by, true); put(B, by, false); };
  if (b === undefined) return near2(P, a, n, edge, put, w); const dif = P.map(p => { const f = i => { const q = CUTS[i], w = Math.cos(p[6] - q.a); return w < 0.05 || Math.abs(p[5] - q.y) > q.h * 1.25 ? 20 : Math.min(20, chipAt(q, p[5], w)); }; return [...p, f(a) - f(b)]; }), [A, B] = slice(dif, 7, 0), [A1, A2] = slice(A, 7, -RIDGE * w), [B1, B2] = slice(B, 7, RIDGE * w); edge(A1, a); put(A2, a, true); put(B1, b, true); edge(B2, b);
}
// одна грань, но ребро рядом: вторая снизу плоскость в том же луче — ближе RIDGE
function near2(P, a, n, edge, put, k) { let R = P; const f = (i, p) => { const q = CUTS[i], w = Math.cos(p[6] - q.a); return w < 0.05 || Math.abs(p[5] - q.y) > q.h * 1.25 ? 20 : chipAt(q, p[5], w); }; for (let i = 0; i < n && R.length > 2; i++) { if (i === a || !R.some(p => f(i, p) - f(a, p) < RIDGE * k)) continue; const [A, B] = slice(R.map(p => [...p.slice(0, 7), f(i, p) - f(a, p)]), 7, RIDGE * k); put(A, a, true); R = B; } edge(R, a); }
export function drawForm(m, e, n, melt = 0) {
  const view = unit([e[0], 0, e[2]]), yaw = Math.atan2(view[0], view[2]), hi = WINE.H, lo = -1, sagR = 1 + 0.5 * melt, sagY = 1 - 0.93 * melt ** 1.3, ids = Array.from({ length: 9 }, () => m.id()), P = [];
  for (let j = 0; j <= M; j++) { const y = mix(lo, hi, j / M), R = []; for (let k = 0; k < K; k++) { const a = yaw + k / K * TAU, [r, , deep] = hull(y, a, n), w = r * sagR * (1 + 0.16 * melt * Math.sin(a * 3 + y)) + 1.6 * melt * (1 - j / M); R.push([Math.sin(a) * w, y * sagY + 0.1 * melt, Math.cos(a) * w, deep, 2 * r * Math.abs(Math.cos(a - yaw)), y, a]); } P.push(R); }
  // кожа: тонкое — красное, толстое — чёрное. Скол так же: толща чёрная, красная только кромка — у кожи и по рёбрам. Красный целиком, он был не вином, а мясом
  // вплотную штрих по горлу гуще и кромка тоньше, чтобы красного в кадре было немного; с дороги частый штрих слился бы в черноту, и тон там светлее
  const D = Math.hypot(e[0], e[2]), near = thin(D), far = smooth((D - 36) / 44), skin = [{ ...RED, id: ids[0] }, { tone: mix(0.44, 0.8, far) * near, code: C.CINNABAR_RASTER, emis: 0, id: ids[0] }, { tone: mix(0.3, 0.42, far) * near, code: C.CINNABAR_RASTER, emis: 0, id: ids[0] }, { ...NIGHT, id: ids[0] }], LEV = [mix(2.9, 3.3, far) * near, mix(4.7, 4.9, far) * near, 6.8 * near], chip = (by, rim) => ({ ...(rim ? RED : NIGHT), id: ids[3 + by] }), put = (L, o) => { if (L.length > 2) m.poly(L, o); };
  for (let j = 0; j < M; j++) for (let k = 0; k < K; k++) { const l = (k + 1) % K, F = [P[j][k], P[j][l], P[j + 1][l], P[j + 1][k]]; if (Math.hypot(F[0][0], F[0][2]) + Math.hypot(F[3][0], F[3][2]) < 0.02) continue; let body = F, cutP = null; if (k === K - 1) for (const p of [1, 2]) F[p] = [...F[p].slice(0, 6), yaw + TAU]; if (n) { const [A, D] = slice(F, 3, 0); body = A; cutP = D; } if (cutP && cutP.length > 2) facet(cutP, n, (L, by, rim) => put(L, chip(by, rim)), near); if (body.length < 3) continue; let rest = body; for (let i = 0; i < 3 && rest.length; i++) { const [A, D] = slice(rest, 4, LEV[i]); put(A, skin[i]); rest = D; } put(rest, skin[3]); }
  // блик: две полосы по стеклу льда, со стороны света — всегда слева от глаза; где скололи — прерваны
  if (melt < 0.5) { const o = { ...BONE, id: ids[2] }; for (const [ph, w, y0, y1] of [[-0.72, 0.2, 2.6, 12.6], [-0.5, 0.1, 5, 11.6], [-0.6, 0.12, 15.6, 19]]) for (let i = 0; i < 9; i++) { const y = v => mix(y0, Math.min(y1, hi - 0.4), v), p = (v, s) => { const a = yaw + ph + s * w / 5, [r, by, deep] = hull(y(v), a, n); return by >= 0 || (n && deep > -0.25) ? null : [Math.sin(a) * (r * sagR + 0.05), y(v) * sagY, Math.cos(a) * (r * sagR + 0.05)]; }, q = [p(i / 9, -1), p(i / 9, 1), p((i + 1) / 9, 1), p((i + 1) / 9, -1)]; if (y1 <= hi && q.every(Boolean)) m.poly(q, o); } }
}
// середина: дыра в последнем сколе и то, что из неё течёт. s — секунд с шестого удара
const faceAt = (x, y) => { const q = CUTS[5]; return [x, y, (chipAt(q, y, 1) - q.n[0] * x) / q.n[2]]; };
export const pouring = s => (s < 0 ? 0 : s < WINE.RUN ? smooth(s / 0.5) * mix(1, 0.34, smooth(s / WINE.RUN)) : Math.max(0, 1 - (s - WINE.RUN) / 1.4) * 0.34);
function heart(m, g, s) {
  const [rx, ry] = HOLE.R, id = m.id(), O = arc(12, u => { const a = u * TAU, k = 0.86 + 0.2 * roll(Math.round(u * 12) % 12, 31); return faceAt(Math.cos(a) * rx * k, HOLE.Y + Math.sin(a) * ry * k).map((v, i) => v + CUTS[5].n[i] * 0.06); }).slice(0, -1); m.poly(O, { ...NIGHT, id });
  m.poly(arc(8, u => { const a = Math.PI + u * Math.PI, p = faceAt(Math.cos(a) * rx * 0.72, HOLE.Y - 0.4 + Math.sin(a) * ry * 0.55); return p.map((v, i) => v + CUTS[5].n[i] * 0.1); }), { tone: 0.3, code: C.WATER, emis: 0, id: m.id() });
  const k = pouring(s); if (k <= 0) return; const a = faceAt(0.1, HOLE.Y - ry * 0.8), zf = 8.2, yg = g(0.3, zf) + 0.7, run = cl(s / 0.55), L = spline([[a[0], a[1], a[2] + 0.1], [0.14, a[1] - 1.5, a[2] + 1.1], [0.2, a[1] - 3.8, a[2] + 2.9], [0.3, mix(a[1], yg, 0.72), zf - 0.9], [0.3, yg, zf]], 5), n = Math.max(2, Math.ceil(L.length * run)); m.tube(L.slice(0, n), u => (0.46 - 0.16 * u) * (0.5 + 0.5 * k) * (1 + 0.12 * Math.sin(u * 14 - s * 15)), 6, { ...NIGHT, id: m.id() }); const q = L.slice(0, n).map(p => [p[0] - 0.2, p[1] + 0.06, p[2] + 0.28]); if (n > 3) m.tube(q, 0.1 + 0.05 * k, 3, { ...RED, id: m.id() });
}
// проталина: снег сошёл до земли, в ней — вино
export const thawR = s => (s < 0.5 ? 0 : 6.4 * smooth((s - 0.5) / 20) + 0.8);
function thaw(m, g, s) { const r = thawR(s); if (!r) return; const at = (u, k) => { const a = u * TAU, w = r * k * (0.84 + 0.18 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5)), x = 0.4 + Math.cos(a) * w * 1.15, z = 8.8 + Math.sin(a) * w * 0.8; return [x, g(x, z) + 0.78, z]; }, ring = k => arc(18, u => at(-u, k)).slice(0, -1).reverse(), lay = k => ring(k).reverse(); m.poly(lay(1), { tone: 0.16, code: C.GROUND, emis: 0, id: m.id() }); m.poly(lay(0.72).map(p => [p[0], p[1] + 0.03, p[2]]), { tone: 0.1, code: C.WATER, emis: 0, id: m.id() }); }

// ── КУСОК ── осколок: неправильный многогранник; seed — какой. Чёрный, как и то, от чего отколот; красные — фаски по верхнему краю, где лёд тонок
function lumpOf(m, r, seed, w = 1) { const V = arc(7, u => { const a = u * TAU; return [Math.sin(a), Math.cos(a)]; }).slice(0, -1), R = (k, h, j) => V.map(([s, c], i) => { const w = r * k * (0.75 + 0.5 * roll(seed + i, j)); return [s * w * 1.25, h * r + 0.3 * r * (roll(seed + i, j + 5) - 0.5), c * w]; }), A = [R(0.55, -0.55, 1), R(1, -0.1, 2), R(0.72, 0.5, 3)], mid = A[2].reduce((q, p) => q.map((v, k) => v + p[k] / 7), [0, 0, 0]), top = A[2].map(p => p.map((v, k) => mix(v, mid[k], 0.2 * w) + (k === 1 ? 0.06 * r * w : 0))), ids = [m.id(), m.id(), m.id()], red = { ...RED, id: m.id() };
  for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) { const l = (i + 1) % 7; m.poly([A[j][i], A[j][l], A[j + 1][l], A[j + 1][i]], { ...NIGHT, id: ids[(i + j) % 3] }); } for (let i = 0; i < 7; i++) { const l = (i + 1) % 7; m.poly([A[2][i], A[2][l], top[l], top[i]], red); } m.poly(top, { ...NIGHT, id: ids[0] }); m.poly([...A[0]].reverse(), { ...NIGHT, id: ids[1] }); }
// колода и доска на ней; куда ложатся куски
export const BLOCK = { X: 13.4, Z: 6.2, R: 4.3, H: 5.4 }; const SEAT = i => [BLOCK.X + [-3.1, 1.2, -0.6, 3.4, -2.2, 1.9][i], BLOCK.Z + [1.5, 2.5, -1.5, 0.9, -1.9, -2.3][i]], SIZE = [1.15, 1, 1.2, 0.95, 1.9, 1.35];
const blockY = g => g(BLOCK.X, BLOCK.Z) + BLOCK.H;

// ── ТОПОРИК ── вдоль +y: рукоять; лезвие — в +z. Ставят его две точки: где рука (B) и куда лезвием (H)
const HAFT = 9.2;
function axe(m, B, H, face, bare = false) { const y = unit(sub(H, B)); let z = sub(face, y.map(v => v * dot(face, y))); z = unit(z); const x = cross(y, z); m.push().move(...H).mul([...x, ...y, ...z]).move(0, 0, -2.7);
  if (!bare) m.loft([[-HAFT, 0.34, 0.5], [-HAFT + 0.9, 0.3, 0.42], [-4, 0.27, 0.36], [0.9, 0.3, 0.46]].map(([h, a, b]) => Array.from({ length: 7 }, (_, i) => { const u = i / 7 * TAU; return [Math.sin(u) * a, h, Math.cos(u) * b]; })), { ...T(0.62), id: m.id(), cap: 'ab' });
  const iron = T(bare ? 0.3 : 0.5, { emis: 0.04, id: m.id() }), edge = bare ? iron : { ...BONE, id: m.id() }, S = [[-1, 0.75, 0.52], [0.7, 0.8, 0.52], [1.5, 1.25, 0.34], [2.35, 1.9, 0.12]].map(([d, h, w]) => [[w, -h, d], [w, h, d], [-w, h, d], [-w, -h, d]]); m.loft(S, { ...iron, cap: 'a' }); m.loft([S[3], [[0.01, -2.25, 2.75], [0.01, 2.2, 2.75], [-0.01, 2.2, 2.75], [-0.01, -2.25, 2.75]]], { ...edge, cap: 'b' }); m.pop(); }
const rest = g => { const y = blockY(g); return { B: [BLOCK.X + 6.6, y + 7.6, BLOCK.Z + 2.4], H: [BLOCK.X + 0.7, y - 0.35, BLOCK.Z + 0.2], f: [-0.55, -0.8, -0.2] }; };
export const mark = i => { const q = CUTS[i], r = Math.min(rad(q.y), q.c + 0.4); return [q.n[0] * r, q.y + 1, q.n[2] * r]; };
// u — секунд до удара (меньше нуля) или после; рука — у правого плеча странника
function swing(E, g, i, u, next) {
  const R0 = rest(g), f = [E.fx || 0, 0, E.fz || 0], fl = Math.hypot(f[0], f[2]) || 1, F = [f[0] / fl, 0, f[2] / fl], R = [-F[2], 0, F[0]], eye = [E.x, E.y, E.z], P = (a, b, c) => eye.map((v, k) => v + F[k] * a + R[k] * b + (k === 1 ? c : 0)), hit = mark(Math.min(i, 5)), Hi = { B: P(8.5, 5.2, -6.2), H: hit, f: unit(sub(hit, P(0, -2, 6))) }, Up = { B: P(7.5, 6.4, -4.4), H: P(8.2, 8.2, 4.6), f: [F[0], -0.5, F[2]] };
  const go = (a, b, k) => ({ B: lerp(a.B, b.B, k), H: lerp(a.H, b.H, k), f: unit(lerp(a.f, b.f, k)) }); if (u < 0) return go(Up, Hi, cl(1 + u / 0.13) ** 2); if (u < 0.07) return Hi; if (next) return go(Hi, Up, smooth((u - 0.07) / 0.26)); return go(go(Hi, Up, smooth((u - 0.07) / 0.22)), R0, smooth((u - 0.3) / 0.34));
}

// ── ГЛИНА ── черепки: кривизна кувшина; лежат, где упали. Горло с ручками — одним куском, на боку
const CLAY = (e, k) => T(mix(0.62, 0.24, e) * k, { emis: 0.03 * (1 - e) });
function shard(m, r, a0, a1, h0, h1, seed, soot) { const n = 5, id = m.id(), up = { ...CLAY(soot, 1), id }, in2 = { ...CLAY(soot, 0.62), id: m.id() }, rim = { ...CLAY(soot, 1.25), id: m.id() }, th = 0.55, P = (k, j, d) => { const u = k / n, a = mix(a0, a1, u), w = (roll(seed + k, j) - 0.5) * 1.5, h = (j ? h1 : h0) + w; return [Math.sin(a) * (r - d), h, Math.cos(a) * (r - d)]; }; for (let k = 0; k < n; k++) { m.quad(P(k, 0, 0), P(k + 1, 0, 0), P(k + 1, 1, 0), P(k, 1, 0), up); m.quad(P(k + 1, 0, th), P(k, 0, th), P(k, 1, th), P(k + 1, 1, th), in2); m.quad(P(k, 1, 0), P(k + 1, 1, 0), P(k + 1, 1, th), P(k, 1, th), rim); m.quad(P(k, 0, th), P(k + 1, 0, th), P(k + 1, 0, 0), P(k, 0, 0), rim); } m.quad(P(0, 0, 0), P(0, 1, 0), P(0, 1, th), P(0, 0, th), rim); m.quad(P(n, 0, th), P(n, 1, th), P(n, 1, 0), P(n, 0, 0), rim); }
// [x, z, поворот, наклон, радиус, дуга, рост, лицом вниз ли]
const SHARDS = [[-7.6, 6.4, 0.5, 0.2, 5.8, 1.1, 6, 0], [6.6, 10.8, 2.2, -0.1, 5.8, 0.8, 4.4, 1], [-3.4, 11.6, 1.1, 0.15, 5.6, 0.9, 5, 0], [-12.6, -1.6, 2.9, 0.1, 5.8, 1.2, 5.4, 1], [9.2, -4.6, 0.2, 0.3, 5.4, 0.7, 4, 0], [-6.4, -8.2, 1.7, -0.2, 5.8, 1, 6.2, 0], [3.2, -9.6, 2.6, 0.1, 5.2, 0.8, 3.6, 1], [17.6, -1.2, 0.9, 0, 5.4, 0.6, 3.4, 0], [-16.8, 8.4, 1.9, 0.1, 5.6, 0.7, 3.8, 1], [-1.8, 15.4, 0.3, 0.1, 5, 0.5, 2.8, 0]];
export function buildClay(m, g, o = {}) {
  const e = o.hot ? 1 : 0; SHARDS.forEach(([x, z, yaw, tilt, r, da, h, down], i) => { m.push().move(x, g(x, z) + 0.7 + (down ? 0.2 : r * (1 - Math.cos(da / 2)) * 0.35), z).rotY(yaw).rotX(-Math.PI / 2 + (down ? Math.PI : 0) + tilt).move(0, 0, down ? r * Math.cos(da / 2) - 0.1 : -r * Math.cos(da / 2)).move(0, -h / 2, 0); shard(m, r, -da / 2, da / 2, 0, h, i * 13, e); m.pop(); });
  // горло, две ручки и плечо с рваным краем
  m.push().move(-14.2, g(-14.2, 13) + 3.1, 13).rotY(0.66).rotZ(1.42).rotY(0.5); const a = { ...CLAY(e, 1), id: m.id() }, rag = Array.from({ length: 16 }, (_, k) => [Math.sin(k / 16 * TAU) * (4.3 + 0.5 * roll(k, 3)), -1.6 - 1.8 * roll(k, 4), Math.cos(k / 16 * TAU) * (4.3 + 0.5 * roll(k, 3))]), ring = (r, h) => Array.from({ length: 16 }, (_, k) => [Math.sin(k / 16 * TAU) * r, h, Math.cos(k / 16 * TAU) * r]);
  m.loft([rag, ring(3.3, 0.2), ring(2.7, 1.2), ring(2.45, 3), ring(2.35, 6), ring(3, 6.5), ring(3.1, 7.4), ring(2.7, 7.6)], a); m.poly(ring(2.5, 7.5), { ...NIGHT, id: m.id() }); m.loft([ring(3, 0), rag.map(p => [p[0] * 0.9, p[1] + 0.05, p[2] * 0.9])], { ...CLAY(e, 0.5), id: m.id() }); for (const s of [-1, 1]) m.tube(spline([[s * 2.3, 6, 0], [s * 4.4, 6.3, 0], [s * 5, 4.4, 0], [s * 4.5, 1.2, 0], [s * 3.5, -0.7, 0]], 4), 0.62, 7, { ...a, id: m.id(), flat: 0.75, cap: true }); m.pop();
  // донце — шишкой
  m.push().move(9.8, g(9.8, 14.6) + 0.9, 14.6).rotY(2).rotZ(1.3).lathe([[0, -3.4], [0.8, -3], [0.9, -1.4], [2, 0.2], [2.9, 1.3], [2.4, 1.2]], 12, { ...CLAY(e, 1), id: m.id(), smooth: true }).pop();
  if (o.hot) { axe(m, [BLOCK.X + 7, g(BLOCK.X + 7, BLOCK.Z + 1) + 0.6, BLOCK.Z + 1], [BLOCK.X - 1, g(BLOCK.X - 1, BLOCK.Z) + 0.6, BLOCK.Z], [0, 0.05, 1], true); } return m;
}
// ── СНЕГ, КОЛОДА ── сгорает вместе с травой: белое стало чёрным
const edge = a => 0.86 + 0.1 * Math.sin(a * 3 + 0.7) + 0.07 * Math.sin(a * 5 + 2) + 0.05 * Math.sin(a * 9);
export const snowAt = (x, z) => { const [rx, rz] = WINE.SNOW, u = x / rx, v = (z + 5) / rz; return Math.hypot(u, v) / edge(Math.atan2(v, u)); };                                     // 1 — кромка
export function buildSnow(m, g, o = {}) {
  const [rx, rz] = WINE.SNOW, N = 46, J = [1, 0.95, 0.84, 0.66, 0.44, 0.2], id = m.id(), ink = { ...T(1, { emis: 0.08 }), id }, H = [0, 0.45, 0.66, 0.7, 0.72, 0.74], P = (j, k) => { const a = k / N * TAU, w = J[j] * edge(a), x = Math.cos(a) * rx * w, z = -5 + Math.sin(a) * rz * w; return [x, g(x, z) + H[j] - (j ? 0 : 0.3) + (j > 1 ? 0.28 * Math.sin(x * 0.3) * Math.sin(z * 0.36 + 1) : 0), z]; };
  for (let j = 0; j < 5; j++) for (let k = 0; k < N; k++) m.quad(P(j, (k + 1) % N), P(j, k), P(j + 1, k), P(j + 1, (k + 1) % N), ink); m.poly(Array.from({ length: N }, (_, k) => P(5, N - 1 - k)), ink);
  // намело к подошве вина
  m.lathe([[8.2, 0.5], [6.6, 1], [5, 1.9], [3.4, 2.5]], 18, { ...ink, smooth: true });
  const { X, Z, R, H: h } = BLOCK, y = g(X, Z); m.push().move(X, y, Z).lathe([[R * 1.08, -1.5], [R, 1], [R * 0.98, h]], 11, { ...T(0.4), cap: '' }); m.poly(m.ring(11, h, R * 0.98), T(0.78, { id: m.id() })); for (const k of [0.66, 0.34]) { const c = { ...NIGHT, id: m.id() }; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, b = (i + 0.8) / 11 * TAU, q = (t, r) => [Math.sin(t) * R * r, h + 0.04, Math.cos(t) * R * r]; m.quad(q(a, k), q(b, k), q(b, k + 0.03), q(a, k + 0.03), c); } } m.pop(); return m;
}

// ── ЧТО СЛУЧАЕТСЯ ── n — сколько сколото; wait — ударов в запасе (нажали быстрее, чем бьёт топор); at — когда последний удар; open — когда открылась середина
const START = { n: 0, wait: 0, at: -1e9, cut: 0, idle: 0, open: null, busy: false, raise: null, was: null, e: [0, 21, 60] }; export const S = { ...START }, forget = () => Object.assign(S, START);
const { FOOT } = WINE, FOOTS = FOOT * 2;                                                     // стопа — два долгих
// стопы строки: удар — долгий; отскоки — [через сколько, тяжёлый ли]
// стопы — той самой строки, в которой это вино и стоит: «nudaque consistunt, formam servantia testae» (Tristia III.10.23): дактиль, три спондея, дактиль и последняя, из двух долгих
const DACTYL = i => i === 0 || i === 4; export const feet = i => (i < 5 && DACTYL(i) ? [[FOOT, 0], [FOOT * 1.5, 0]] : [[FOOT, i === 5 ? 1 : 0]]);
// нажали — встаёт в счёт; отдаёт [что, которым ударом]. Замах — LIFT; нажатия про запас идут стопа в стопу
const LIFT = 0.16; export function chopStep(t, press) {
  if (press && S.wait < 6) S.wait++; const first = S.was === null || t - S.at > FOOTS + 0.2; S.was = t; if (!S.wait) { S.raise = null; return []; } if (first) { S.raise ??= t; if (t < S.raise + LIFT) return []; } else if (t < S.at + FOOTS) return [];
  S.at = first ? t : S.at + FOOTS; S.raise = null; S.wait--; if (S.n >= 6) { S.cut = 0; return [['empty', 5]]; } S.cut = ++S.n; if (S.n === 6) S.open = S.at; return [['chop', S.n - 1]];
}
const CHOP = [0.5, b => b.hit(1, [[236, 0.9, 0.034], [612, 0.8, 0.026], [1390, 0.7, 0.018], [2880, 0.6, 0.011], [4700, 0.35, 0.006]], 0.9).grit(0.55, 16, 2300, 7200, 2.4, 0.16, 0.012).hiss(0.14, 900, 5200, 0.07)], HOP = [0.3, b => b.hit(1, [[520, 0.8, 0.02], [1260, 0.8, 0.014], [2700, 0.55, 0.009]], 0.8).hit(0.55, [[210, 1, 0.026], [395, 0.6, 0.018]], 1.6).grit(0.2, 4, 2600, 6800, 2, 0.06, 0.02)],
  HEAVY = [0.6, b => b.hit(1, [[124, 1, 0.05], [236, 0.8, 0.036], [610, 0.7, 0.022], [1380, 0.5, 0.014]], 1.4).grit(0.5, 20, 1900, 6400, 2.6, 0.22, 0.02)], HOLLOW = [0.5, b => b.hit(1, [[174, 1, 0.08], [342, 0.7, 0.05], [660, 0.4, 0.03]], 2)], RILL = [1.9, b => b.drops(1, 34, u => 420 + 260 * u, u => 1100 + 500 * u, 1.75).hiss(0.1, 500, 2600, 1.8, 0, 0.3, 1)];
const FLAKES = 54, SKY = 52;
export function liveWine(m, tk, E, g, mem) {
  const t = tk / 60, e = [E.x, E.y ?? 21, E.z], D = Math.hypot(E.x, E.z); S.e = e; if (t < (S.was ?? -1e9) - 1) Object.assign(S, { at: -1e9, was: null, raise: null, open: S.open === null ? null : -1e9 }); const age = E.deed ?? Infinity, press = age < 0.6 && age < (mem.age ?? Infinity) - 1e-4; mem.age = age;
  const ev = chopStep(t, press && D < WINE.REACH * 1.6), s = S.open === null ? -1 : t - S.open; drawForm(m, e, S.n);
  // куски: летят, подпрыгивают и лежат
  const top = blockY(g), flying = t - S.at; for (let i = 0; i < S.n; i++) { const [x, z] = SEAT(i), u = i === S.cut - 1 ? flying : 9, r = SIZE[i], a = mark(i), L = [x, top + r * 0.45, z], F = feet(i), t1 = F[0][0], t2 = F[1] ? F[1][0] : t1; let p = L, spin = roll(i, 3) * TAU, tip = 0; if (u < t1) { const k = u / t1; p = [mix(a[0], L[0], k), mix(a[1], L[1], k) + 15 * k * (1 - k), mix(a[2], L[2], k)]; spin += 7 * (1 - k); tip = 5 * (1 - k); } else if (u < t2) { const k = (u - t1) / (t2 - t1); p = [L[0], L[1] + 5.6 * k * (1 - k), L[2]]; spin += 0.9 * (1 - k); tip = 0.5 * Math.sin(k * Math.PI); } m.push().move(...p).rotY(spin).rotX(tip); lumpOf(m, r, i * 17, thin(Math.hypot(e[0] - p[0], e[2] - p[2]))); m.pop(); }
  // топорик: в колоде или в руке
  { const busy = S.busy = S.wait > 0 || (S.at > 0 && flying < 0.9), up = S.raise !== null ? t - S.raise - LIFT : null, q = !busy ? rest(g) : up !== null && flying > FOOTS ? (() => { const a = rest(g), b = swing({ ...E, y: e[1] }, g, S.n, -0.13, true), k = smooth((up + 0.16) / 0.09); return { B: lerp(a.B, b.B, k), H: lerp(a.H, b.H, k), f: unit(lerp(a.f, b.f, k)) }; })() : S.wait > 0 && flying > FOOTS - 0.13 ? swing({ ...E, y: e[1] }, g, S.n, flying - FOOTS, true) : swing({ ...E, y: e[1] }, g, Math.max(0, S.cut - 1), flying, S.wait > 0); axe(m, q.B, q.H, q.f); }
  if (E.seam || D > 240) return; for (const [k, i] of ev) { sound(E, 'wn-' + k, k === 'chop' ? CHOP : HOLLOW, 0, 2, { R: 240, lv: k === 'chop' ? 0.17 : 0.1, rate: 0.97 + 0.03 * (i % 3) }); if (k === 'chop') feet(i).forEach(([d, big], j) => sound(E, big ? 'wn-heavy' : 'wn-hop', big ? HEAVY : HOP, BLOCK.X, BLOCK.Z, { R: 240, lv: big ? 0.2 : 0.08 - 0.02 * j, rate: big ? 1 : 1.04 + 0.12 * j, at: d })); }
  if (s > 0.5 && s < WINE.RUN && !(t < mem.r && t > mem.r - 9)) { mem.r = t + 1.7;      /* по часам мира, а не по кадрам */ sound(E, 'wn-rill', RILL, 0, 8, { R: 120, lv: 0.035 * pouring(s) + 0.01 }); }
}

// снег идёт только здесь; и то, что течёт из середины. Своей моделью: тени от них нет, а пересобирать — каждый кадр
export function fallWine(m, tk, calm, g, E) {
  const t = tk / 60, e = [E.x, E.y ?? 21, E.z], D = Math.hypot(E.x, E.z); if (D > 320 || E.hot) return; if (S.n === 6 && S.open !== null) { thaw(m, g, t - S.open); heart(m, g, t - S.open); }
  const o = { tone: 0, code: C.GROUND, emis: 0.95, id: 0 }, v = calm ? 2.4 : 4.6, w = (E.wind || 0) * 6; for (let i = 0; i < FLAKES; i++) { const a = roll(i, 51) * TAU, r = Math.sqrt(roll(i, 52)) * 0.86, y = ((roll(i, 53) * SKY - t * v * (0.8 + 0.4 * roll(i, 54))) % SKY + SKY) % SKY, x = Math.cos(a) * r * WINE.SNOW[0] + 1.6 * Math.sin(t * 0.7 + i) + w * (1 - y / SKY), z = -5 + Math.sin(a) * r * WINE.SNOW[1] + 1.4 * Math.cos(t * 0.6 + i * 2), dx = x - e[0], dz = z - e[2], l = Math.hypot(dx, dz) || 1, h = Math.max(0.2, l * 0.0019) * (0.8 + 0.5 * roll(i, 55)), nx = -dz / l * h, nz = dx / l * h, Y = g(x, z) + y + 0.7; m.quad([x - nx, Y, z - nz], [x, Y - h, z], [x + nx, Y, z + nz], [x, Y + h, z], o); }
}
// ── ОГОНЬ ── в кольце огня вино ведёт он: осело, расползлось, и на золе — лужа без берегов
let b0 = null; const passed = () => burnNow() - (b0 ??= burnAt(...WINE.AT)); export const MELT = [-6, 34], meltOf = F => cl((F - MELT[0]) / (MELT[1] - MELT[0]));
export function flowWine(m, g) { const k = meltOf(passed()); if (k < 1) drawForm(m, S.e, S.n, k); const r = 12.5 * smooth(k * 1.2); if (r > 0.5) { const at = (u, q) => { const a = u * TAU, w = r * q * (0.8 + 0.2 * Math.sin(a * 2 + 0.6) + 0.13 * Math.sin(a * 5 + 1) + 0.07 * Math.sin(a * 9)), x = Math.cos(a) * w * 1.1, z = 2.4 + Math.sin(a) * w * 0.82; return [x, g(x, z) + 0.28, z]; }, n = 30; m.poly(arc(n, u => at(1 - u, 1)).slice(0, -1), { tone: 0.05, code: C.WATER, emis: 0, id: m.id() }); } return m; }

// строки — как у put в pathways.js: [id, [x, y], ещё, сборщик, мера, сдвиг, упоры, поляна, { … }]
export const ROWS = [
  ['path_wine', WINE.AT, { stone: true }, buildClay, 1, [0, 0], [[0, 0, 7.4], [BLOCK.X, BLOCK.Z, 5.4]], [-44, 44, -36, 20], { live: liveWine, lives: [], own: d => (meltOf(passed()) >= 1 ? 1e9 : S.wait > 0 || S.busy || passed() > MELT[0] ? 0 : d < 150 ? 2 : d < 400 ? 8 : 30), flow: flowWine, glow: { build: fallWine, every: d => (d < 320 ? 0 : 30) }, feetOn: i => i > 0 ? passed() < 0 : meltOf(passed()) < 0.5, view: [110, 4], press: [{ x: 0, y: 12, z: 0, r: 9, size: 9, reach: WINE.REACH }] }],
  ['path_wine_snow', WINE.AT, { of: 'path_wine' }, buildSnow, 1, [0, 0], [], null, {}],
];
export const KEYS = [];
