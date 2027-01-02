// ═══════════════════════════════════════
// МХОВЫЙ АЛТАРЬ — место городка altar (src/world/locations.js:70), перелеплен 02.01.2027 (weave/QUALITY_2027-01-02.md).
//   В осмотре: «Поляна в мёртвом лесу. В центре — низкий плоский камень, метра полтора в поперечнике. Мох покрыл его полностью и тихо дышит… Тонкие нити тянутся… к твоим ботинкам… На поверхности мха — узор.
//   Спирали, точки, стрелки. Если стоять долго, он смещается. Ты стоишь дольше, чем собирался».
//   Что было не так: камень лежал во рву за старым валом городка, и с дороги вместо алтаря стоял голый бугор.
//   Что видно: камень лежит на внутреннем склоне вала, лицом к городку, полого; мох переваливает через край языками, между языками по фаске — слова. За ним на гребне пять мёртвых стволов полукругом, средний выше всех: апсида, которую никто не строил.
//   Узор — ТВОЙ ПУТЬ: середина камня — дом, где ты проснулся, там спираль; вверх — север; от спирали тянется нить — всюду, где ты прошёл; стрелка на кромке — сторона, где тебя ещё не было. Встал — и нить медленно съезжает с твоих петель на прямые:
//   мох показывает, как можно было дойти. Отошёл — ложится обратно, как ты ходил на самом деле. Никто этого не объясняет.
//   Настоящее: в 2010 году слизевику разложили хлопья овса там, где на карте города вокруг Токио, и за сутки он соединил их сетью, похожей на тамошние железные дороги (Tero A. et al., Science 327, 439). Гнилушки светятся сами: мицелий опёнка,
//   «лисий огонь»; им в 1775 году подсвечивали компас подводной лодки «Черепаха». Ночью узор светится так же.
//   Рядом — фотоаппарат на треноге: кто-то хотел снять, как мох смещается. Снимает до сих пор, раз в десять секунд, не по часам; мох дошёл до объектива.
//   Огонь камень и мох обходит, а дерево нет (ruins.js RUIN_KEEP, q_ash.js): стволы стоят короткими головнями, по-прежнему апсидой. Тренога сгорела, аппарат лежит объективом в мох — снимает его вплотную, только уже не щёлкает.
//   Чистый модуль; проверка — test/q_altar.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { T, hh, BONE_D, NIGHT, TAU } from './inks.js';
import { dice, mossPad, MOSSY } from './ruinkit.js';
import { cl, mix, smooth, roll, sound } from './roadkit.js';
import { woodOrAsh, fell, stub, CHAR } from './q_ash.js';

const MOSS = tone => ({ tone, code: 0, emis: 0.03 });
// аппарат на треноге — справа от камня
export const CAM = { X: 15.5, Z: 20.5 };
// камень: задом лежит на плече вала, передом — над самой землёй; середина (ось места), наклон к городку, на сколько поднята над землёй под ней; R — радиус, M — радиус мха, P — радиус узора
export const STONE = { X: 0.5, Z: 14, TILT: 0.6, UP: 7.4, R: 11.5, M: 10, P: 8.5 };
const lay = (m, g) => m.push().move(STONE.X, g(STONE.X, STONE.Z) + STONE.UP, STONE.Z).rotX(STONE.TILT);
// мох лежит подушками: [вправо, вниз по камню, радиус, рост, тон]. Верх — высшая из подушек над точкой; узор ложится на него
const CUSH = [[0, 0, 12.5, 1.5, 0.1], [-3.6, -3.4, 5.4, 2.5, 0.2], [3.9, -2.2, 5, 2.3, 0.14], [-1.2, 4.2, 5.6, 2.4, 0.18], [5, 3.9, 3.9, 2, 0.22], [-6.1, 1.9, 3.5, 2.1, 0.13], [0.6, -7, 3.3, 1.9, 0.16], [0.9, 0.2, 3.1, 3, 0.24]];      // все тёмные: светлое на камне — только узор
const over = (x, z) => { let h = -1, w = 0; CUSH.forEach(([a, b, r, H], i) => { const q = ((x - a) ** 2 + (z - b) ** 2) / (r * r); if (q < 1) { const v = H * Math.sqrt(1 - q) ** 0.8; if (v > h) { h = v; w = i; } } }); return [Math.max(0, h) * Math.min(1, Math.max(0, STONE.M + 0.35 - Math.hypot(x, z)) / 1.5) ** 0.6 + 0.45, w]; };
export const mossTop = (x, z) => over(x, z)[0];
// мох — как и в развалинах: крапом земли, без очерка по подушкам (с очерком он был зеркалом в трещинах). Край гуляет; языки — куда он перевалил через фаску: углы от вершины по ходу солнца. Между ними — слова
const PELT = (m, tone) => ({ ...MOSSY, tone, id: m.id() }), edge = a => STONE.M * (1 + 0.035 * Math.sin(a * 9) + 0.03 * Math.sin(a * 23 + 1));
export const TONGUES = [0, 1.07, 2.65, 4.22, 5.36];

// ── УЗОР ── путь странника → точки на камне; середина — дом. Корень из расстояния: городок не слипается в точку, а девятое кольцо ложится у кромки; мера — по самому дальнему шагу. Серединой был городок, и дом ложился на край:
// спираль стояла там, где гость не бывал (проверка 02.01.2027)
export const HOME = [11171, 11846], TOWNC = [12679, 11829], FEW = 6;                                       // HOME — дверь дома пробуждения: отсюда выходят, здесь спираль; TOWNC — середина городка
export const reachOf = pts => pts.reduce((a, [x, y]) => Math.max(a, Math.hypot(x - HOME[0], y - HOME[1])), 1500);
export const onStone = ([x, y], far) => { const dx = x - HOME[0], dy = y - HOME[1], r = Math.hypot(dx, dy) || 1, q = STONE.P * Math.sqrt(Math.min(1, r / far)); return [dx / r * q, dy / r * q]; };      // [вправо — восток, вниз — юг]
// выпрямить: вершины пути, без которых его не узнать (Дуглас — Пекер); между ними точки разложены по прямой
export function keysOf(L, eps = 1.1) { const keep = new Set([0, L.length - 1]), go = (a, b) => { let w = -1, d = eps; for (let i = a + 1; i < b; i++) { const ux = L[b][0] - L[a][0], uy = L[b][1] - L[a][1], n = Math.hypot(ux, uy), q = n < 1e-6 ? Math.hypot(L[i][0] - L[a][0], L[i][1] - L[a][1]) : Math.abs((L[i][0] - L[a][0]) * uy - (L[i][1] - L[a][1]) * ux) / n; if (q > d) { d = q; w = i; } } if (w > 0) { keep.add(w); go(a, w); go(w, b); } }; if (L.length > 2) go(0, L.length - 1); return [...keep].sort((a, b) => a - b); }
export const MAXT = 190;
export function patternOf(pts) {
  const n = Math.min(MAXT, pts.length), far = reachOf(pts), was = Array.from({ length: n }, (_, i) => onStone(pts[n < 2 ? 0 : Math.round(i * (pts.length - 1) / (n - 1))], far)), K = keysOf(was), now = was.map(p => [...p]);
  for (let k = 1; k < K.length; k++) { const a = K[k - 1], b = K[k]; for (let i = a; i <= b; i++) { const f = (i - a) / (b - a || 1); now[i] = [mix(was[a][0], was[b][0], f), mix(was[a][1], was[b][1], f)]; } }
  const step = n < 2 ? 1 : (pts.length - 1) / (n - 1), cut = new Set(); for (let i = 1; i < n; i++) { const a = Math.round((i - 1) * step), b = Math.round(i * step); for (let q = a + 1; q <= b; q++) if (Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]) > 520) cut.add(i); }      // по хоженому второй раз шаг не пишется: там нить рвётся, а не тянется через весь камень
  // стрелка — в середину самой широкой стороны, где не был: углы шагов за городком
  const A = pts.filter(([x, y]) => Math.hypot(x - TOWNC[0], y - TOWNC[1]) > 1500).map(([x, y]) => Math.atan2(y - HOME[1], x - HOME[0])).sort((a, b) => a - b); let gap = 0, to = null; A.forEach((a, i) => { const b = i + 1 < A.length ? A[i + 1] : A[0] + TAU; if (b - a > gap) { gap = b - a; to = (a + b) / 2; } });
  return { was, now, cut, keys: new Set(K), to: gap > 0.5 ? to : null };
}
// затвор: раз в десять секунд, да не по часам — ровный стук слышен метрономом. Который раз; со щелчком сдвигаются и прежние знаки
export const SHUTTER = 10, shutAt = n => SHUTTER * (n + 0.35 * roll(n, 67)), shutOf = t => { const n = Math.floor(t / SHUTTER); return t < shutAt(n) ? n - 1 : n; };
// прежние знаки — пока пути нет
const MARKS = [[[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [2, -1]], [[0, 0]], [[0, 0], [1, 0], [2, 0], [1, -1], [1, 1]]];
const tuft = (m, x, z, s, h, o) => { const y = mossTop(x, z), a = hh(Math.round(x * 7), Math.round(z * 7), 3) * TAU, P = [0, 1, 2].map(k => [x + Math.cos(a + k * TAU / 3) * s, y - 0.1, z + Math.sin(a + k * TAU / 3) * s]), t = [x, y + h, z]; for (let k = 0; k < 3; k++) m.tri(P[(k + 1) % 3], P[k], t, o); };
// нить по мху: лента от точки к точке, по самому верху
const strand = (m, a, b, w, o) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return; const n = Math.max(1, Math.round(L / 1.1)), nx = -dz / L * w, nz = dx / L * w, at = i => { const f = i / n, x = a[0] + dx * f, z = a[1] + dz * f, y = mossTop(x, z) + 0.13; return [[x - nx, y, z - nz], [x + nx, y, z + nz]]; }; for (let i = 0; i < n; i++) { const [p, q] = at(i), [r, s] = at(i + 1); m.quad(q, s, r, p, o); } };
// узор: q — насколько пучки съехали на прямые; grow — дорос ли последний
export function pattern(m, pts, q, tk, night) {
  const o = night ? { tone: 0.9, code: C.LIT, emis: 0, id: m.id() } : { ...BONE_D, tone: 0.86, id: m.id() }, sh = shutOf(Math.max(0, tk) / 60) + 1;
  if (!pts || pts.length < FEW) { for (let k = 0; k < 7; k++) { const mk = MARKS[(k + sh) % 3], X = (-9 + ((k * 5 + sh * 2) % 19)) * 0.62, Z = (-3 + ((k * 3 + sh) % 6)) * 1.5; for (const [dx, dz] of mk) { const x = X + dx * 0.72, z = Z + dz * 0.72; if (Math.hypot(x, z) < 9) tuft(m, x, z, 0.34, 0.5, o); } } return null; }
  const S = patternOf(pts), k = smooth(q), at = i => [mix(S.was[i][0], S.now[i][0], k), mix(S.was[i][1], S.now[i][1], k)]; for (let i = 0; i < S.was.length; i++) { if (i && !S.cut.has(i)) strand(m, at(i - 1), at(i), 0.15, o); if (S.keys.has(i) || S.cut.has(i)) tuft(m, ...at(i), 0.42, 0.6, o); }
  { const at2 = i => { const a = i * 0.7 + 0.4, r = 0.1 + i * 0.075; return [Math.cos(a) * r, Math.sin(a) * r]; }; for (let i = 1; i < 19; i++) strand(m, at2(i - 1), at2(i), 0.1, o); }                       // спираль — дом
  if (S.to !== null) { const c = Math.cos(S.to), s = Math.sin(S.to), at = (r, w) => [c * r - s * w, s * r + c * w]; for (const [r, w] of [[7.4, 0], [8, 0], [8.6, 0], [9.2, 0], [8.7, 0.55], [8.7, -0.55], [8.2, 1.05], [8.2, -1.05]]) { const [x, z] = at(r, w); tuft(m, x, z, 0.32, 0.55, o); } }
  return S;
}

// ── МЁРТВЫЙ ЛЕС ── пять стволов на гребне, по росту от середины; у подножия мох чулком, выше — нить
const TRUNKS = [[-20, -2.5, 29, 1.9, 1], [-11, -4, 41, 2.3, 2], [-0.6, -5, 53, 2.9, 3], [10.2, -4, 44, 2.4, 4], [19.4, -2, 33, 2, 5]];
export const TRUNK_FEET = TRUNKS.map(([x, z, , r]) => [x, z, r + 0.3]);
function trunk(m, g, [x, z, full, r, s], burnt) {
  const d = dice(s * 7 + 1), h = burnt ? full * (0.5 + 0.06 * (s % 3)) : full, y0 = g(x, z) - 1.5, lean = d(-0.06, 0.06), P = [0, 0.22, 0.5, 0.8, 1].map((f, i) => [x + lean * h * f + (i ? d(-0.9, 0.9) : 0), y0 + h * f, z + (i ? d(-0.6, 0.6) : 0)]), bark = burnt ? CHAR(m) : { ...T(0.2 + 0.05 * (s % 3)), hatch: 'along', id: m.id() }, R = f => r * (1.35 - 0.95 * f * h / full);      // обгорелый — тот же ствол, сломленный на половине: наверху он толстый
  m.tube(burnt ? P.slice(0, 4) : P, u => R(burnt ? u * 0.8 : u), 7, { ...bark, fine: 2 });
  const top = P[4], rt = R(1); if (burnt) stub(m, P[3], [top[0], top[1] + 1, top[2]], R(0.8) / 1.08, s + 60, 7, bark);      // сломлен наискось, в середине выгорел
  else for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, b = (k + 1) / 5 * TAU, t = [top[0] + Math.cos((a + b) / 2) * rt * 0.5, top[1] + d(0.8, 4.6), top[2] + Math.sin((a + b) / 2) * rt * 0.5]; m.tri([top[0] + Math.cos(b) * rt, top[1] - 0.3, top[2] + Math.sin(b) * rt], [top[0] + Math.cos(a) * rt, top[1] - 0.3, top[2] + Math.sin(a) * rt], t, T(0.5)); m.tri([top[0] + Math.cos(a) * rt, top[1] - 0.3, top[2] + Math.sin(a) * rt], [top[0] + Math.cos(b) * rt, top[1] - 0.3, top[2] + Math.sin(b) * rt], t, T(0.16)); }      // слом: щепа
  for (let k = 0; k < (burnt ? 2 : 5); k++) { const f = d(0.34, 0.9), i = Math.min(3, Math.floor(f * 4)), q = f * 4 - i, B = [mix(P[i][0], P[i + 1][0], q), mix(P[i][1], P[i + 1][1], q), mix(P[i][2], P[i + 1][2], q)], a = d(0, TAU), L = d(3, 10) * (1.1 - f * 0.5) * (burnt ? 0.4 : 1), e = [B[0] + Math.cos(a) * L, B[1] + d(0.5, 3.4), B[2] + Math.sin(a) * L * 0.7]; m.tube([B, [mix(B[0], e[0], 0.55), mix(B[1], e[1], 0.3), mix(B[2], e[2], 0.55)], e], u => 0.62 - 0.42 * u, 4, { ...bark, cap: true }); }      // сучья, обломаны
  if (burnt) return;
  const sock = { ...MOSS(0.3), id: m.id() }, n = 9, lo = Array.from({ length: n }, (_, k) => { const a = k / n * TAU, rr = r * 1.6; return [x + Math.cos(a) * rr, g(x + Math.cos(a) * rr, z + Math.sin(a) * rr) - 0.6, z + Math.sin(a) * rr]; }), hi = lo.map((_, k) => { const a = k / n * TAU, rr = r * 1.34; return [x + Math.cos(a) * rr, y0 + 2 + (k % 2 ? d(2, 5) : d(6, 13)), z + Math.sin(a) * rr]; }); for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.quad(lo[j], lo[k], hi[k], hi[j], sock); }
  m.tube(Array.from({ length: 15 }, (_, k) => { const f = 0.14 + 0.05 * k, i = Math.min(3, Math.floor(f * 4)), q = f * 4 - i, a = k * 0.85 + s, rr = R(f) + 0.2; return [mix(P[i][0], P[i + 1][0], q) + Math.cos(a) * rr, y0 + h * f, mix(P[i][2], P[i + 1][2], q) + Math.sin(a) * rr]; }), 0.24, 3, MOSS(0.62));      // нить взбирается
}

export function buildAltar(m, g, opt = {}) {
  lay(m, g); const { R } = STONE;
  m.lathe([[10.2, -11], [R, -2.2], [R, -0.5]], 20, { smooth: true, ...T(0.44) }); m.lathe([[R, -0.5], [10.9, 0.3], [9.8, 0.5]], 20, { smooth: true, ...T(0.16) });                     // камень: бок; фаска тёмная — по ней выбиты слова, а светлое живёт только на тёмном
  { const id = m.id(), N = 30, K = 9, P = (i, k) => { const a = k / N * TAU, r = edge(a) * (i / K), x = Math.sin(a) * r, z = -Math.cos(a) * r; return [x, i === K ? 0.15 : mossTop(x, z), z]; };      // мох: сеть по кругу, тон — подушки, что над ней
    for (let i = 0; i < K; i++) for (let k = 0; k < N; k++) { const a = P(i, k), b = P(i, k + 1), c = P(i + 1, k + 1), d = P(i + 1, k), o = { ...PELT(m, CUSH[over((a[0] + c[0]) / 2, (a[2] + c[2]) / 2)[1]][4]), id }; if (i) m.quad(a, b, c, d, o); else m.tri(a, c, d, o); }
    const drape = (x, z) => { const r = Math.hypot(x, z); return r < 10.7 ? 0.4 : r < R + 0.2 ? 0.4 - (r - 10.7) * 0.9 : -0.5 - (r - R - 0.2) * 2.6; };
    TONGUES.forEach((a, i) => { const q = -a; m.push().rotY(q); mossPad(m, 0.3 * Math.sin(i * 5), -10.9, 2.3, { g: (x, z) => drape(x, z), h: 0.9, seed: 180 + i, sx: 0.78, sz: 1.35 + 0.25 * (i % 2), n: 9, tufts: 7 }); m.pop(); });
    const r = dice(53); for (let k = 0; k < 46; k++) { const a = r(0, TAU), q = 9.4 * Math.sqrt(r(0, 1)), x = Math.sin(a) * q, z = Math.cos(a) * q, w = r(0.25, 0.5), y = mossTop(x, z); m.tri([x - w, y - 0.1, z], [x + w, y - 0.1, z], [x + r(-0.2, 0.2), y + r(0.5, 1), z], { ...MOSSY, tone: 0.36, id }); } }
  if (!opt.live) pattern(m, null, 0, 0, false);
  m.pop();
  // мох сошёл с нижней кромки на землю — тем же мхом, что и в развалинах; дальше — нити в стороны, и от них усы
  [[-8.5, 21.6, 4.2], [-2.6, 24.6, 3.6], [4.6, 24, 4], [9.6, 19.4, 3], [-13.5, 18, 2.6], [0.8, 29, 2.3], [-7.4, 28, 2]].forEach(([x, z, r], k) => mossPad(m, x, z, r, { g, h: 1.5, seed: 160 + k, tufts: 6 }));
  { const r = dice(43), id = m.id(), vine = (x0, z0, a, L, rad, o) => { const pts = [], n = Math.max(4, Math.round(L / 2.6)); let x = x0, z = z0, q = a; for (let s = 0; s <= n; s++) { pts.push([x, g(x, z) + (s === n ? -0.3 : 0.2), z]); q += r(-0.42, 0.42); q = mix(q, a, 0.3); x += Math.sin(q) * L / n; z += Math.cos(q) * L / n; } m.tube(pts, rad, 3, o); return pts; };
    for (let k = 0; k < 11; k++) { const a = -1.45 + k * 0.29 + r(-0.07, 0.07), o = { ...MOSS(k % 3 ? 0.4 : 0.56), id }, pts = vine(STONE.X + Math.sin(a) * 9, STONE.Z + Math.cos(a) * 8, a, r(13, 33), 0.19, o); if (k % 2) { const q = pts[Math.floor(pts.length * 0.45)]; vine(q[0], q[2], a + (k % 4 ? 0.7 : -0.7), r(6, 12), 0.13, o); } } }
  return woodOrAsh(m, g, 'altar', altarWood, altarAsh);
}
// фотоаппарат: корпус, видоискатель, объектив вперёд (+z); mossy — мох дошёл до него
function camera(m, mossy) {
  const r = dice(29), body = T(mossy ? 0.2 : 0.44, { id: m.id() }); m.box(-2.5, 0.6, -1.1, 2.5, 3.8, 1, body); m.box(-0.9, 3.8, -0.8, 0.9, 4.7, 0.7, body); m.box(1.3, 3.8, -0.4, 2, 4.1, 0.3, T(0.8)); m.push().move(0, 2.1, 1).rotX(Math.PI / 2).lathe([[1.35, 0], [1.35, 1.7], [1.1, 1.8], [1, 1.5]], 12, { smooth: true, ...T(0.34) }); m.pop(); m.poly(m.ring(10, 0, 0.98).map(([a, , b]) => [a, 2.1 + b, 2.5]), { ...NIGHT, id: m.id() }); if (!mossy) return;
  const id = m.id(), mo = { ...MOSS(0.42), id }; for (const [x0, y0, z0, x1, y1, z1] of [[-2.7, 0.5, -1.2, -0.6, 2.2, 1.12], [-2.6, 3.5, -1, 0.4, 4.2, 0.9]]) m.box(x0, y0, z0, x1, y1, z1, mo); for (let k = 0; k < 9; k++) { const x = r(-2.6, 0.8), y1 = r(1.6, 4.2), z = r(0.7, 1.3); m.tri([x - 0.5, y1, z], [x + 0.5, y1, z], [x + r(-0.2, 0.2), y1 - r(0.7, 1.9), z + 0.25], { ...MOSS(0.56), id }); }
  for (let k = 0; k < 5; k++) { const a = 2.4 + k * 0.5; m.tri([Math.cos(a) * 1.35, 2.1 + Math.sin(a) * 1.35, 2.72], [Math.cos(a + 0.5) * 1.35, 2.1 + Math.sin(a + 0.5) * 1.35, 2.72], [Math.cos(a + 0.25) * r(0.1, 0.7), 2.1 + Math.sin(a + 0.25) * r(0.1, 0.7), 2.76], { ...MOSS(0.5), id }); }
}
const CAM_LEGS = [0.5, 2.6, 4.7].map(a => [Math.cos(a) * 4.6, Math.sin(a) * 4.6]), toStone = Math.atan2(STONE.X - 15.5, STONE.Z - 20.5);
// дерево: мёртвый лес и тренога с аппаратом. Тренога — здесь, а не среди подробностей вблизи: на ста семидесяти единицах она вставала на глазах
export function altarWood(m, g) {
  TRUNKS.forEach(t => trunk(m, g, t));
  const { X, Z } = CAM, y = g(X, Z), ht = 13.4, leg = T(0.24), head = [X, y + ht, Z]; for (const [a, b] of CAM_LEGS) { const fx = X + a, fz = Z + b; m.tube([[fx, g(fx, fz) - 0.3, fz], [mix(fx, X, 0.5), mix(g(fx, fz), head[1], 0.5), mix(fz, Z, 0.5)], head], u => 0.34 + 0.14 * (u > 0.5 ? 1 : 0), 5, leg); }
  m.push().move(...head).rotY(toStone).rotX(0.3); m.box(-0.7, -0.2, -0.7, 0.7, 0.6, 0.7, T(0.5)); camera(m, true); m.pop();
  m.tube([[X - 1.6, y + ht + 0.8, Z - 0.6], [X - 2.9, y + ht - 2.6, Z + 0.2], [X - 2.4, y + ht - 5.4, Z + 0.6], [X - 0.9, y + ht - 2.2, Z + 0.4]], 0.16, 3, { ...T(0.5), fine: 2 });      // ремень висит
}
// после огня: короткие головни той же апсидой; на месте треноги три пенька, аппарат упал объективом в мох
export function altarAsh(m, g) {
  TRUNKS.forEach(t => trunk(m, g, t, true)); const { X, Z } = CAM; CAM_LEGS.forEach(([a, b], i) => { const x = X + a, z = Z + b; stub(m, [x, g(x, z) - 0.4, z], [x - a * 0.16, g(x, z) + 1.5 + 0.9 * (i % 2), z - b * 0.16], 0.42, i + 40, 5); });
  const cx = X - 2.2, cz = Z - 1.4; mossPad(m, cx, cz, 3.6, { g, h: 1.1, seed: 191, tufts: 8 }); m.push().move(cx, g(cx, cz) + 3.9, cz).rotY(toStone + 0.9).rotX(1.02).rotZ(0.22).move(0, -2.1, 0); camera(m, false); m.pop();
}

// ── ЖИВОЕ ── узор, дыхание кромки, нить к ботинкам, щелчок затвора
export const altarBreath = tk => Math.max(0, (Math.sin(Math.max(0, tk) * 0.012) - 0.2) / 0.8);             // вдох мха: 0 — кайма лежит, 1 — поднята
// нить к ботинкам: растёт, пока идущий стоит ближе восьмидесяти точек (за одиннадцать секунд — до ног); ушёл или пошёл — втягивается, быстрее, чем росла. reach — доля пути 0…1; dt — шагов с прошлого кадра
export const altarReach = (reach, near, still, dt) => Math.max(0, Math.min(1, reach + (near && still ? 0.0015 : -0.004) * dt));
export const SLIDE = { IN: 26, OUT: 7, R: 62 };                                                            // за сколько секунд пучки съезжают на прямые и возвращаются; с какой дали мох знает, что стоят
const SHUT = [0.07, b => b.hit(1, [[2100, 0.5, 0.004], [880, 0.6, 0.007]], 1.2).hit(0.7, [[1500, 0.5, 0.005], [640, 0.5, 0.008]], 1, 0.038)];
export function liveAltar(m, tk, E, g, mem) {
  const t = Math.max(0, tk), dt = mem.tk === undefined ? 0 : cl(tk - mem.tk, 0, 30), dx = E.x - STONE.X, dz = E.z - STONE.Z, d = Math.hypot(dx, dz) || 1, still = mem.x !== undefined && Math.hypot(E.x - mem.x, E.z - mem.z) < 0.02 * Math.max(1, dt);
  mem.q = cl((mem.q || 0) + (d < SLIDE.R && still ? dt / 60 / SLIDE.IN : -dt / 60 / SLIDE.OUT)); mem.reach = altarReach(mem.reach || 0, d < 80, still, dt); mem.tk = tk; mem.x = E.x; mem.z = E.z;
  const night = E.sky ? !!E.sky.night : false;
  lay(m, g); if (d < 420) pattern(m, E.trail, mem.q, t, night);
  { const up = altarBreath(t); if (up > 0) { const N = 30, o = PELT(m, 0.2), row = (q, y) => Array.from({ length: N }, (_, k) => { const a = k / N * TAU, r = edge(a) * q, x = Math.sin(a) * r, z = -Math.cos(a) * r; return [x, y ?? mossTop(x, z) + 0.02, z]; }), L = [row(1.01, 0.3), row(1.02, 0.5 + up * 0.35), row(0.94, 1.05 + up * 0.5), row(0.8)]; for (let j = 0; j < 3; j++) for (let k = 0; k < N; k++) { const l = (k + 1) % N; m.quad(L[j][l], L[j][k], L[j + 1][k], L[j + 1][l], o); } } }                 // мох дышит: край набухает и опадает
  m.pop();
  if (mem.reach > 0 && d > 13) { const ux = dx / d, uz = dz / d, Ln = (d - 10.4) * mem.reach, n = Math.max(2, Math.ceil(Ln / 2)), pts = []; for (let i = 0; i <= n; i++) { const sv = Ln * i / n, w = Math.sin(sv * 0.6) * 0.8 * Math.min(1, sv / 3), x = STONE.X + ux * (10.4 + sv) - uz * w, z = STONE.Z + uz * (10.4 + sv) + ux * w; pts.push([x, g(x, z) + 0.26, z]); } m.tube(pts, 0.24, 3, { ...MOSS(0.66), id: m.id() }); }
  const n = shutOf(t / 60); if (mem.n !== undefined && n !== mem.n && d < 90 && !E.seam && !E.paper && !fell(g, 'altar')) sound(E, 'алтарь: затвор', SHUT, CAM.X, CAM.Z, { R: 90, lv: 0.03 }); mem.n = n;
}

// ── ВБЛИЗИ ── слова по фаске — по ходу солнца, как легенда на монете (townink.js); коробочки мха на ножках; грибы
const brim = r => (r < 10.9 ? mix(0.5, 0.3, cl((r - 10) / 0.9)) : mix(0.3, -0.5, cl((r - 10.9) / 0.6)));
export const legend = (R, a0) => Object.assign((u, v, n) => { const q = a0 + u / R; return [Math.sin(q) * (R + v), brim(R + v) + n, -Math.cos(q) * (R + v)]; }, { fine: 1.2 });      // ряд по фаске лицом вверх: u — по ходу солнца, v — наружу
export { lay };
export function nearAltar(m, g) {
  const r = dice(17); lay(m, g);
  { const a = m.id(), b = m.id(); for (let k = 0; k < 52; k++) { const q = r(0, TAU), R = 9.6 - 2 * r(0, 1) ** 2, x = Math.sin(q) * R, z = Math.cos(q) * R, y = mossTop(x, z), h = r(0.5, 1.25), lx = r(-0.2, 0.2), lz = r(-0.2, 0.2); m.tri([x - 0.05, y, z], [x + 0.05, y, z], [x + lx, y + h, z + lz], { ...T(0.66), id: a }); m.box(x + lx - 0.08, y + h, z + lz - 0.08, x + lx + 0.08, y + h + 0.26, z + lz + 0.08, { ...T(k % 4 ? 0.8 : 0.3), id: b, skip: 'd' }); } }
  m.pop();
  // грибы у нижней кромки
  if (!fell(g, 'altar')) for (const [x, z, s] of [[-7.6, 24.9, 1.3], [-5.9, 25.8, 0.9], [-8.9, 26.3, 0.7], [6.8, 25.4, 1]]) { const y = g(x, z); m.push().move(x, y, z).scale(s); m.tube([[0, -0.3, 0], [0.12, 1, 0], [0, 1.9, 0]], u => 0.3 - 0.08 * u, 5, T(0.8)); m.lathe([[0.1, 1.7], [1.15, 1.72], [0.95, 2.3], [0.4, 2.7], [0, 2.78]], 9, { smooth: true, ...T(0.5) }); m.pop(); }
}
export const ALTAR_FEET = [[STONE.X, STONE.Z + 1, 9.5], ...TRUNK_FEET, [CAM.X, CAM.Z, 3.4]];
