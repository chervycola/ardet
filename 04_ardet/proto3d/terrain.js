// ═══════════════════════════════════════
// ЗЕМЛЯ В ОБЪЁМЕ — сетка по высоте игры (world/relief.js: heightAt). Три яруса вокруг пробы:
// ближний — мелкой клеткой, средний и дальний — крупнее; у каждого на месте более мелкого — проём.
// По краям ярусов — юбка вниз: стык мелкой и крупной клетки не просвечивает.
// Мера: одна точка мира — одна единица, и по ширине, и по глубине: карта переносится как есть,
// диск остаётся диском. ZS — множитель глубины (ось север—юг). Плоская картинка игры глубину сжимает
// вдвое (так записано в рельефе и в тенях: «по глубине экран сжат вдвое»), и при ZS = 2 земля в объёме
// «честнее»: склоны положе, круглое на земле круглое. Но мир тогда вытянут вдвое и вдвое реже;
// выбрано ZS = 1 (решение помощника, на слово автора): плотнее, ближе к карте, склоны круче.
// Тон земли в одной краске назначен по смыслу материала (песок светлый, отрава тёмная):
// краски игры по яркости почти равны и в растре слились бы.
// ═══════════════════════════════════════
export const ZS = 1;

const SKIRT = 60;

// ярус: узлы (nx+1)×(ny+1) с шагом sx, sy от (x0, y0); hole — прямоугольник мира, где клеток нет
export function makeLevel(heightAt, cx, cy, { x0, y0, nx, ny, sx, sy, hole = null, apron = 0 }) {
  const W1 = nx + 1, H1 = ny + 1, H = new Float32Array(W1 * H1);
  for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) H[j * W1 + i] = heightAt(x0 + i * sx, y0 + j * sy);
  const inHole = (i, j) => {
    if (i < 0 || j < 0 || i >= nx || j >= ny) return true;
    if (!hole) return false;
    const ax = x0 + i * sx, ay = y0 + j * sy;
    return ax >= hole.x0 - 1e-6 && ax + sx <= hole.x1 + 1e-6 && ay >= hole.y0 - 1e-6 && ay + sy <= hole.y1 + 1e-6;
  };
  const pos = [], nrm = [], idx = [];
  const hAt = (i, j) => H[Math.max(0, Math.min(ny, j)) * W1 + Math.max(0, Math.min(nx, i))];
  for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) {
    pos.push(x0 + i * sx - cx, H[j * W1 + i], (y0 + j * sy - cy) * ZS);
    const dx = (hAt(i + 1, j) - hAt(i - 1, j)) / ((Math.min(nx, i + 1) - Math.max(0, i - 1)) * sx);
    const dz = (hAt(i, j + 1) - hAt(i, j - 1)) / ((Math.min(ny, j + 1) - Math.max(0, j - 1)) * sy * ZS);
    const l = Math.hypot(dx, 1, dz);
    nrm.push(-dx / l, 1 / l, -dz / l);
  }
  let nv = W1 * H1;
  const skirt = (a, b) => {                       // юбка под ребром a–b
    for (const v of [a, b]) { pos.push(pos[v * 3], pos[v * 3 + 1] - SKIRT, pos[v * 3 + 2]); nrm.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]); }
    idx.push(a, b, nv, b, nv + 1, nv); nv += 2;
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (inHole(i, j)) continue;
    const A = j * W1 + i, B = A + 1, C = A + W1, Dv = C + 1;
    idx.push(A, C, B, B, C, Dv);
    if (inHole(i, j - 1)) skirt(A, B);
    if (inHole(i, j + 1)) skirt(C, Dv);
    if (inHole(i - 1, j)) skirt(A, C);
    if (inHole(i + 1, j)) skirt(B, Dv);
  }
  // дальний ярус: за краем сетки — поле до горизонта, на средней высоте кромки
  if (apron > 0) {
    let s = 0, n = 0;
    for (let i = 0; i < W1; i++) { s += H[i] + H[ny * W1 + i]; n += 2; }
    const hb = s / n, X0 = x0 - cx, X1 = x0 + nx * sx - cx, Z0 = (y0 - cy) * ZS, Z1 = (y0 + ny * sy - cy) * ZS, a = apron;
    const base = nv;
    for (const [x, z] of [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1], [X0 - a, Z0 - a], [X1 + a, Z0 - a], [X1 + a, Z1 + a], [X0 - a, Z1 + a]]) { pos.push(x, hb - 2, z); nrm.push(0, 1, 0); nv++; }
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(base + k, base + 4 + k, base + k2, base + k2, base + 4 + k, base + 4 + k2); }
  }
  return { x0, y0, x1: x0 + nx * sx, y1: y0 + ny * sy, nx, ny, sx, sy, H, hole,
    pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint32Array(idx) };
}

// высота по сетке яруса (как её видит глаз: между узлами — ровно), либо null вне яруса
export function levelHeight(L, x, y) {
  if (x < L.x0 || y < L.y0 || x > L.x1 || y > L.y1) return null;
  const fi = Math.min(L.nx - 1e-6, (x - L.x0) / L.sx), fj = Math.min(L.ny - 1e-6, (y - L.y0) / L.sy);
  const i = fi | 0, j = fj | 0, u = fi - i, v = fj - j, W1 = L.nx + 1;
  const a = L.H[j * W1 + i], b = L.H[j * W1 + i + 1], c = L.H[(j + 1) * W1 + i], d = L.H[(j + 1) * W1 + i + 1];
  // клетка разрезана по диагонали B–C (как в сетке): высота — по своему треугольнику
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

// ── тон земли ──
// town: 0 лес, 1 отрава, 2 квартал, 3 шоссе, 4 посёлок; стороны: 0 север, 1 юг, 2 запад, 3 восток, 4 равнина
const TOWN_TONE = [0.20, 0.27, 0.44, 0.38, 0.34];
const SIDE_TONE = [0.50, 0.72, 0.46, 0.52, 0.40];
const EDGE_TONE = [0.86, 0.62, 0.16, 0.30, 0.40];       // за краем: лёд, песок, токсичное озеро, мусор
export function makeToneAt(D, R) {
  return (x, y, h) => {
    const d = D.warpedDist(x, y);
    if (d <= 0) { const z = R.townWarp(x, y); return TOWN_TONE[R.townZoneOf(x + z[0], y + z[1])]; }
    const ring = R.landRing(R.landDist(d, h));
    if (ring === 10) return 0.07;                        // гарь кольца огня
    const o = R.sideWarp(x, y), s = R.sideOf(x + o[0], y + o[1]);
    if (ring >= 11) return EDGE_TONE[s];
    if (s === 0 && ring >= 3) return 0.84;               // север с третьего кольца — снег
    return SIDE_TONE[s] * (1 - 0.018 * (ring - 1));      // к краю земля чуть глуше
  };
}

// ── ночная дорога (Г7 прогонов UX 21.12; слово автора 22.12 — «Полотно и кромки»): днём дорога — тёмная полоса в тоне земли,
// а ночью от неё оставались одни горизонтали. У яруса есть полотно дорог, три слоя: r — полотно: доля дороги в точке (1 — полотно,
// 0 — земля); g — дневная полоса: где дорога легла в тон этого яруса; land — земля без дорог, в узлах яруса.
// Рисовальщик ночью снимает дневную полосу (под ней — земля) и кладёт полотно: печатает по нему
// кромки линией горизонталей (edges), даёт ему свою светлоту (surface) или то и другое (both); днём полотно не читается
// (render.js TERRAIN_FS, NIGHT_ROAD). По умолчанию — both: решение автора. Флаг ?nightroad= оставлен для сравнения: edges
// и surface — варианты поодиночке; 0, off и none — прежний кадр без ночной дороги: полотна нет, тон земли тот же до точки,
// шейдер земли без ветки; both и любое другое слово — как без флага. Дорога здесь — то, по чему
// идут: дороги сторон, кольцевые дуги и тропы городка; вода, линия неба, улицы квартала, брошенная трасса и рельсы городка — нет
export const NIGHT_ROADS = ['edges', 'surface', 'both'];
export const NIGHT_ROAD_DEFAULT = 'both', NIGHT_ROAD_OFF = ['0', 'off', 'none'];
// вариант по слову адреса: адрес читает main.js, сюда приходит слово (флага нет — null). Слова — как есть, без подмен
// регистра и пробелов; ответ null — ночной дороги нет
export const nightRoadOf = q => (NIGHT_ROAD_OFF.includes(q) ? null : NIGHT_ROADS.includes(q) ? q : NIGHT_ROAD_DEFAULT);
const PATH_ST = new Set(['trail', 'path']);
export const nightRoadLine = line => (line.kind === 'road' || line.kind === 'arc') && (!line.town || (line.kind === 'road' && PATH_ST.has(line.pts[0] && line.pts[0].st)));

// Полотно кладётся от мира, а не от яруса (круг правок 22.12 по проверке): в тоне ширина мазка — по первой точке дороги в ярусе,
// и на стыке ярусов полоса шагала ступенькой (юг, s 1600: ближний ярус — 4, средний — 2,5). У полотна ширина — в каждой точке,
// переходы мягкие: средняя по ±NR_TAPER точкам (шаг дороги 6 ед. — переход за 48 ед.). Рука пера тоже в полотне: середина
// дороги гуляет поперёк хода до ±NR_HAND_AMP ед., волной по клеткам мира в NR_HAND ед. — линия не по линейке. Кромка, срез
// горизонталей и светлота полотна берутся в шейдере одной выборкой — в приводке. Дневная полоса (g) — точь-в-точь мазки тона:
// её ночью снимают, и прежняя ширина по ярусу не выглядывает ни ступенькой, ни краем из-под сдвинутого рукой полотна
export const NR_TAPER = 4, NR_HAND = 19, NR_HAND_AMP = 1.2;
const nrCell = (i, j) => { let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
// рука пера: гладкий шум 0…1 по точке мира
export function nightRoadHand(x, y) {
  const u = x / NR_HAND, v = y / NR_HAND, i = Math.floor(u), j = Math.floor(v);
  let fx = u - i, fy = v - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = nrCell(i, j), b = nrCell(i + 1, j), c = nrCell(i, j + 1), d = nrCell(i + 1, j + 1), t = a + (b - a) * fx;
  return t + (c + (d - c) * fx - t) * fy;
}
// ход полотна по линии: полуширина hw и середина (x, y) в каждой точке. Считается раз на линию — ярусы берут одно и то же
const NR_RUN = new WeakMap();
export function nightRoadRun(line) {
  let r = NR_RUN.get(line);
  if (r) return r;
  const P = line.pts, n = P.length;
  r = { hw: new Float64Array(n), x: new Float64Array(n), y: new Float64Array(n) };
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0;
    for (let k = Math.max(0, i - NR_TAPER); k <= Math.min(n - 1, i + NR_TAPER); k++) if (P[k].st) { s += P[k].hw || 3; c++; }
    r.hw[i] = c ? s / c : P[i].hw || 3;
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1;
    const d = (nightRoadHand(P[i].x, P[i].y) - 0.5) * 2 * NR_HAND_AMP;
    r.x[i] = P[i].x - ty / l * d; r.y[i] = P[i].y + tx / l * d;
  }
  NR_RUN.set(line, r);
  return r;
}
// полотно прогона i0…i1 (точки подряд в ярусе): куски одной ширины — одним мазком, на переходах — свой мазок на каждый шаг;
// круглые концы — стык без шва. Одна точка — мазка нет, как в тоне
function nightRoadStroke(rc, run, i0, i1, L, kx, ky) {
  const X = i => (run.x[i] - L.x0) * kx, Y = i => (run.y[i] - L.y0) * ky, wd = i => Math.max(1, (run.hw[i] + run.hw[i + 1]) * kx);
  rc.strokeStyle = 'rgb(255,255,255)';
  for (let j = i0; j < i1;) {
    const w = wd(j);
    rc.beginPath(); rc.moveTo(X(j), Y(j));
    let k = j;
    do { k++; rc.lineTo(X(k), Y(k)); } while (k < i1 && Math.abs(wd(k) - w) < 0.05);
    rc.lineWidth = w; rc.stroke();
    j = k;
  }
}
// полотно лентой (точки i0…i1): ширина меняется от точки к точке ровно, без ступенек (у дорог переход ширины — десятые доли единицы
// на шаг, там хватает мазка на шаг; здесь — до единицы с лишним). Звено — четырёхугольник между точками, в каждой точке — круг её
// ширины: стык звеньев без шва, концы круглые, как у мазков дорог. Так ложатся сходящие торцы дорог, улица дома и стёжка пробы.
// Перо не тоньше точки холста, с запасом (NR_NIB — его полуширина): тонкий хвост торца попадал то в одну точку, то в две пополам,
// и полотно рвалось на отдельные кольца кромки. Заметнее всего это во втором ярусе, где точка полотна — 2 ед. (NR_FINE ниже): он
// бывает и под ногами. Поднимается перо (run.pen) там, где мазок сузился до половины его ширины. Одна точка — полотна нет,
// как в тоне
export const NR_NIB = 0.6;
function nightRoadRibbon(rc, run, i0, i1, L, kx, ky) {
  if (i1 <= i0) return;
  const X = i => (run.x[i] - L.x0) * kx, Y = i => (run.y[i] - L.y0) * ky, H = i => run.hw[i] * kx * (run.pen ? run.pen[i] : 1);
  const up = i => !!run.pen && run.pen[i] < 1 && H(i) < NR_NIB / 2;
  const N = [];                                                              // узлы ленты в точках холста: x, y, полуширина
  for (let i = i0; i <= i1; i++) {
    let x = X(i), y = Y(i);
    if (up(i)) {                                                             // последний узел — на звене, где перо поднялось
      const j = i > i0 && !up(i - 1) ? i - 1 : i < i1 && !up(i + 1) ? i + 1 : -1;
      if (j < 0) continue;
      const t = Math.max(0, (H(j) - NR_NIB / 2) / (H(j) - H(i)));
      x = X(j) + (x - X(j)) * t; y = Y(j) + (y - Y(j)) * t;
    }
    N.push([x, y, Math.max(NR_NIB, H(i))]);
  }
  rc.fillStyle = 'rgb(255,255,255)';
  for (let i = 0; i < N.length; i++) {
    const [x, y, a] = N[i];
    rc.beginPath(); rc.arc(x, y, a, 0, 2 * Math.PI); rc.fill();
    if (i + 1 === N.length) break;
    const [u, v, b] = N[i + 1], l = Math.hypot(u - x, v - y);
    if (l < 1e-9) continue;
    const nx = (y - v) / l, ny = (u - x) / l;
    rc.beginPath(); rc.moveTo(x + nx * a, y + ny * a); rc.lineTo(u + nx * b, v + ny * b); rc.lineTo(u - nx * b, v - ny * b); rc.lineTo(x - nx * a, y - ny * a); rc.closePath(); rc.fill();
  }
}

// торцы (круг правок 23.12 по проверке): тропа, что выходит на улицу, переулок или трассу, кончалась обрубком — улиц ночная дорога
// не печатает, и полотно обрывалось круглым торцом посреди поля (у начала тропы к костру, у троп к трассе; видно без флагов).
// Теперь оно сходит на нет, как мазок, когда поднимают перо: за NR_END точек (24 ед.) ширина сужается до острия — сперва полого,
// к концу круче; остриё — в ширину пера ленты. Вдвое длиннее (48 ед.) сход съедал само начало тропы: от двери дома входа на неё
// было не видно, а тропа к фонтану вся уходила в сужение (проверка 23.12). Сходят только тропы городка. Дороги сторон начинаются
// у ворот на подъёме: полная ширина там читается издали как вход в кольцо, а сход и вдвое короче его прятал. Сужается форма, а не
// светлота: кромка печатается там, где доля полотна — половина, и по полутону она легла бы поперёк дороги лишней линией. Где торец
// сходит, решает место, а не список: он стоит у полосы непечатаемой дороги (ближе суммы полуширин и NR_TOUCH ед. — тропы подходят к
// улице, а не заходят на неё), и никакая печатаемая его так же близко не подхватывает. Под флагом ?nightstreet= подхватывают улица
// дома (both) и стёжка (trod) — там торец полной ширины: стык без шва. Торец у вещи, у другой тропы и у огня на краю диска прежний;
// рельсы — не дорога: тропа к поезду кончается у поезда
export const NR_END = NR_TAPER, NR_TOUCH = 4;
const NR_TIPS = new WeakMap();
// линии, у которых торец сходит на нет: линия → её ход и перо по точкам (pen: 1 — полная ширина, 0 — остриё; body — ровная часть
// хода, номера точек). Общий ход (nightRoadRun) не тронут: по нему к тропе сходится улица пробы. Считается раз на мир и пробу
export function nightRoadTips(lines, street = null) {
  let C = NR_TIPS.get(lines), M = C && C.get(street || lines);
  if (M) return M;
  if (!C) NR_TIPS.set(lines, C = new WeakMap());
  const prints = l => nightRoadLine(l) || !!street && street.paved.has(l), trod = street ? street.trod.map(t => t.line) : [];
  const near = (l, p) => l.pts.some(q => { const r = (p.hw || 3) + (q.hw || 3) + NR_TOUCH, dx = q.x - p.x, dy = q.y - p.y; return !!q.st && dx * dx + dy * dy <= r * r; });
  M = new Map();
  for (const line of lines) {
    if (!line.town || !nightRoadLine(line)) continue;
    const n = line.pts.length, T = Math.min(NR_END, n - 1);
    const [a, b] = [line.pts[0], line.pts[n - 1]].map(p => lines.some(l => l.kind === 'road' && !prints(l) && near(l, p)) && !lines.some(l => l !== line && prints(l) && near(l, p)) && !trod.some(l => near(l, p)));
    if (!a && !b) continue;
    const pen = new Float64Array(n).fill(1);
    for (let s = 0; s < T; s++) { const t = 1 - s / T; if (a) pen[s] *= 1 - t * t; if (b) pen[n - 1 - s] *= 1 - t * t; }
    M.set(line, { ...nightRoadRun(line), pen, body: [a ? T : 0, b ? n - 1 - T : n - 1] });
  }
  C.set(street || lines, M);
  return M;
}
// полотно линии: ровная часть — мазками, как всегда, сходящий торец — лентой
function nightRoadLay(rc, run, i0, i1, L, kx, ky) {
  const [a, b] = run.body || [i0, i1];
  nightRoadRibbon(rc, run, i0, Math.min(i1, a), L, kx, ky);
  nightRoadStroke(rc, run, Math.max(i0, a), Math.min(i1, b), L, kx, ky);
  nightRoadRibbon(rc, run, Math.max(i0, b), i1, L, kx, ky);
}

// ── улица дома ночью (проба к открытому вопросу (2) пункта Г7, ?nightstreet=): первый поход всегда начинается ночью у двери
// дома пробуждения, а дом стоит на главной улице квартала (world/town.js STREETS: street — главные, lane — переулки;
// world/house.js) — улиц ночная дорога не печатает, и от двери не видно ни одной дороги. Две пробы — два ответа из вопроса автора:
// «печатать улицу дома» и «провести тропу от двери до ближней тропы». Обе живут внутри полотна ночной дороги: с ?nightroad=0
// их нет, без флага полотно то же до точки, днём кадр тот же.
//   both — улица дома печатается как дорога: полотно и кромки — как выбрала ночная дорога (при ?nightroad=edges — одни кромки);
//   trod — улица не печатается; по земле идёт утоптанная стёжка шириной с тропу («где мостовую разобрали — утоптано»,
//          render/etchPaths.js): из двери — вперёд и дугой влево, к началу тропы к костру, и с запада — от конца тропы у ворот
//          по оси улицы к той же двери (nightStreetTrod). Главная по канону и есть сквозной ход — «от западных ворот, где
//          кончается тропа запада, мимо крипты — к посёлку».
// Улица дома — главная улица квартала: на неё выходит дверь. Улица у церкви не печатается ни в одной пробе: дом в объёме вдвое
// крупнее рисунка и стоит на ней западной стеной — её полотно ушло бы под стену и упёрлось в северную (вопрос мира — на слово
// автора). Переулки, трасса, рельсы, эстакада и русло не печатаются тоже. Улица и дороги — одно полотно: кромка идёт по их
// общему краю. Ход улицы и стёжки — свой (в линиях мира его нет: проба живёт здесь), считается раз:
//   у концов улица сходит к тропе, что её продолжает: за NS_TAPER точек её середина приходит в конец тропы, а ширина — к ширине
//   тропы (без схода широкая улица кончалась круглым торцом сбоку от тропы — «бутылка» с ухом);
//   у порога полотно подходит к ступени: край улицы со стороны дома уходит под неё (nightStreetDoor), стёжка из-под неё выходит
export const NIGHT_STREETS = ['both', 'trod'];
export const nightStreetOf = q => (NIGHT_STREETS.includes(q) ? q : null);
// улица дома и тропы, что её продолжают, — по именам мира (world/town.js, world/arteries.js)
export const NS_STREET = 'road:q-main', NS_WEST = 'road:west', NS_EAST = 'road:town-p-quarter', NS_TROD_ID = 'road:night-trod';
export const NS_TAPER = 2 * NR_TAPER, NS_UNDER = 2, NS_DOOR = 24, NS_REACH = 8;
// что печатать: mode — проба; paved — ход улицы дома (both): линия мира → её ход; trod — ходы стёжки: [{ line, run }] (с запада и
// из двери). step — порог дома, прямоугольник мира [x0, y0, x1, y1]: передний край — южный (дверь выходит на улицу); без порога
// выходить неоткуда — стёжки нет
export function nightStreet(mode, lines, step = null) {
  const by = id => lines.find(l => l.id === id), main = by(NS_STREET), west = by(NS_WEST), east = by(NS_EAST);
  const S = { mode, paved: new Map(), trod: [] };
  if (!main || !west || !east || main.pts.length < 2 * NS_TAPER + 2) return S;   // в мире нет улицы дома или её троп — пробе нечего класть
  if (mode === 'both') S.paved.set(main, nightStreetPave(main, west, east, step));
  if (mode === 'trod' && step) S.trod.push(...nightStreetTrod(main, west, east, step));
  return S;
}
// конец линии, ближний к точке to: номер её точки
const nsEnd = (L, to) => { const a = L.pts[0], b = L.pts[L.pts.length - 1]; return Math.hypot(a.x - to.x, a.y - to.y) <= Math.hypot(b.x - to.x, b.y - to.y) ? 0 : L.pts.length - 1; };
// ход улицы дома: тот же, что у дорог (ширина и рука пера — от мира), а у концов — сход к тропе: последняя точка встаёт в конец
// хода тропы, точки до неё — по прямой от первой точки полной ширины; ширина сходит ровно, у двух крайних точек она — тропы
// (последний мазок и его круглый торец — не шире тропы). Точек столько же, сколько у линии: ярусы режут ход теми же номерами
function nightStreetPave(main, west, east, step) {
  const base = nightRoadRun(main), n = main.pts.length;
  const run = { hw: Float64Array.from(base.hw), x: Float64Array.from(base.x), y: Float64Array.from(base.y) };
  for (const [i0, dir, trail] of [[0, 1, west], [n - 1, -1, east]]) {
    const t = nightRoadRun(trail), k = nsEnd(trail, main.pts[i0]), j = i0 + dir * NS_TAPER;
    for (let s = 0; s < NS_TAPER; s++) {
      const i = i0 + dir * s, u = s / NS_TAPER, v = Math.max(0, (s - 1) / (NS_TAPER - 1));
      run.x[i] = t.x[k] + (base.x[j] - t.x[k]) * u; run.y[i] = t.y[k] + (base.y[j] - t.y[k]) * u; run.hw[i] = t.hw[k] + (base.hw[j] - t.hw[k]) * v;
    }
  }
  return nightStreetDoor(run, step);
}
// стёжка: ею ходят люди, и ходят они к двери и от двери. Кто выходит, смотрит прямо на юг, и землю первый кадр видит с тридцати
// с лишним единиц (глаз — 21 ед., вниз от взгляда — 29°), а на телефоне стоя — ещё и по 14° в стороны: стёжка вдоль улицы лежала
// у самой ступени, под кадром, и куда идти, было не видно (проверка 23.12: первый кадр со стёжкой и без неё совпадал до точки).
// Ходов два, и сходятся они у дома:
//   из двери — шагнули вперёд, обогнули стороной угол дома с почтовым ящиком и пошли к огню: от ступени на юг и дугой влево,
//     в начало тропы к костру. Прямой участок длиннее, чем просит ящик: свернуть ближе — стёжка ушла бы под кадр телефона;
//   с запада — от конца тропы запада по оси улицы, а у дома полого к югу, в тот же выход из двери: дальше к костру идут одной
//     стёжкой. Напрямик вдоль дома, по оси до самой тропы, она легла бы второй рядом с первой; в обход двора, в вершину дуги, —
//     развилкой поперёк первого кадра, и «налево» пропадало (пробы 23.12, глазами).
// Опорные точки хода — в ед. мира от середины переднего края ступени: [к востоку, к югу]; сняты с руки и нарочно неровны. NS_JOIN —
// номер точки NS_OUT, в которую приходит путь с запада: ближе нижнего края первого кадра, в кадре стёжка одна
export const NS_OUT = [[-1, 16], [-3, 34], [-2, 52], [1, 68], [11, 83], [31, 88], [57, 73], [90, 38]];
export const NS_IN = [[-84, 8], [-56, 12], [-31, 23], [-13, 37]], NS_JOIN = 2;
const nsDir = (a, b) => { const l = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / l, y: (b.y - a.y) / l }; };
// плавная кривая через точки Q: направление в точке — по соседям (ближнее звено весит больше), у концов — t0 и t1. Точки хода —
// примерно через 3 ед., вдвое чаще, чем у линий мира: дугу видно у самых ног, и звенья в 6 ед. читались на ней гранями
function nsCurve(Q, t0, t1) {
  const n = Q.length, d = [], m = [], out = [];
  for (let i = 0; i + 1 < n; i++) d.push(Math.hypot(Q[i + 1].x - Q[i].x, Q[i + 1].y - Q[i].y));
  const v = (i, k) => (Q[i + 1][k] - Q[i][k]) / d[i], mid = (i, k) => (v(i - 1, k) * d[i] + v(i, k) * d[i - 1]) / (d[i - 1] + d[i]);
  for (let i = 0; i < n; i++) m.push(i === 0 ? t0 : i === n - 1 ? t1 : { x: mid(i, 'x'), y: mid(i, 'y') });
  for (let i = 0; i + 1 < n; i++) for (let s = 0, c = Math.max(1, Math.round(d[i] / 3)); s < c; s++) {
    const t = s / c, r = 1 - t, at = k => Q[i][k] * (1 + 2 * t) * r * r + m[i][k] * d[i] * t * r * r + Q[i + 1][k] * t * t * (3 - 2 * t) - m[i + 1][k] * d[i] * t * t * r;
    out.push({ x: at('x'), y: at('y') });
  }
  return [...out, Q[n - 1]];
}
// оба хода: ширина — тропы, рука пера — как у дорог; у троп концы ходов стоят в концах хода самих троп (рука пера у тропы запада
// отведена в другую сторону: она идёт навстречу — без этого стык шагал бы на полторы единицы). Начало у двери — под ступенью:
// круглый торец прячется под ней на NS_UNDER ед. Ось — без точек у самого конца тропы запада (ближе ширины улицы): стёжка входит
// в ось полого, а не углом. Улица короче подхода к дому — стёжке негде лечь
function nightStreetTrod(main, west, east, step) {
  const M = main.pts, kw = nsEnd(west, M[0]), ke = nsEnd(east, M[M.length - 1]), a = west.pts[kw], b = east.pts[ke], hw = a.hw || 2.5, far = 2 * (M[0].hw || 5);
  const at = ([x, y]) => ({ x: (step[0] + step[2]) / 2 + x, y: step[3] + y }), I = NS_IN.map(at), O = NS_OUT.map(at), door = at([0, hw - NS_UNDER]);
  const axis = [a, ...M.filter(p => Math.hypot(p.x - a.x, p.y - a.y) > far && p.x < I[0].x)], k = axis.length - 1;
  if (k < 2) return [];
  const out = nsCurve([door, ...O, b], nsDir(door, O[0]), nsDir(b, east.pts[ke ? ke - 1 : 1]));
  const way = [...axis.slice(0, k), ...nsCurve([axis[k], ...I, O[NS_JOIN]], nsDir(axis[k - 1], axis[k]), nsDir(O[NS_JOIN - 1], O[NS_JOIN + 1]))];
  return [[NS_TROD_ID, way, 0, west, kw], [NS_TROD_ID + '-door', out, out.length - 1, east, ke]].map(([id, pts, i, trail, j]) => {
    const line = { kind: 'road', id, town: true, pts: pts.map(p => ({ x: p.x, y: p.y, st: 'trail', hw })) }, base = nightRoadRun(line), t = nightRoadRun(trail);
    const run = { hw: base.hw, x: Float64Array.from(base.x), y: Float64Array.from(base.y) };
    run.x[i] = t.x[j]; run.y[i] = t.y[j];
    return { line, run };
  });
}
// у порога полотно подходит к ступени: край хода со стороны дома уходит под неё на NS_UNDER ед. — ступень его закрывает
// (вдоль её переднего края кромка шла второй линией, а отдельный отвод печатался выступом); по сторонам ступени подход
// сходит на нет за NS_DOOR ед. Ход у порога шире — в сторону дома, дальний его край на месте: у порога утоптано шире.
// Подходит только ход, что идёт у самой ступени (край не дальше NS_REACH ед. от её переднего края)
function nightStreetDoor(run, step) {
  if (!step) return run;
  const [x0, , x1, y1] = step, smooth = t => t * t * (3 - 2 * t);
  for (let i = 0; i < run.x.length; i++) {
    const dx = Math.max(x0 - run.x[i], run.x[i] - x1, 0), gap = run.y[i] - run.hw[i] - (y1 - NS_UNDER);
    if (dx >= NS_DOOR || gap <= 0 || gap > NS_REACH + NS_UNDER) continue;
    const d = gap * (1 - smooth(dx / NS_DOOR));
    run.hw[i] += d / 2; run.y[i] -= d / 2;
  }
  return run;
}
// куски линии внутри яруса (то же окно, что у мазков тона: ±40 ед.): fn(i0, i1) на каждый
function nightStreetRuns(line, L, fn) {
  const P = line.pts; let i0 = -1;
  for (let i = 0; i <= P.length; i++) {
    const p = P[i], ok = !!p && p.x > L.x0 - 40 && p.x < L.x1 + 40 && p.y > L.y0 - 40 && p.y < L.y1 + 40;
    if (ok) { if (i0 < 0) i0 = i; } else if (i0 >= 0) { fn(i0, i - 1); i0 = -1; }
  }
}

// холст тона яруса: узлы → картинка, поверх — дороги и вода (артерии игры). road — полотно дорог (ночная дорога): пустой
// объект, в него кладутся r — холст полотна от мира (вода режет его там же, где легла в тон), g — холст дневной полосы, как
// в тоне, land — картинка узлов (земля без дорог); без него (?nightroad=0) полотна нет. Тон с ним и без него — тот же до точки.
// road.fine — во сколько раз холст полотна (только r) мельче холста тона (NR_FINE — по ярусам: ближний к дому, второй, весь мир,
// двор). Во втором ярусе точка тона — 4 ед., сами тропы — 4–5, а ярус этот бывает и под ногами: от дома до трассы мир не
// дособирается. В его меру торцы кончались обрубком, а узкие тропы рвались на кольца кромки (проверка 23.12)
// street — улица дома ночью (проба ?nightstreet=, nightStreet выше): что ложится в полотно сверх дорог
export const NR_FINE = [1, 2, 1, 1];
export function toneCanvas(L, toneAt, lines, RAISED, pxPerPoint, road = null, street = null) {
  const W1 = L.nx + 1, H1 = L.ny + 1;
  const small = document.createElement('canvas'); small.width = W1; small.height = H1;
  const sc = small.getContext('2d'), im = sc.createImageData(W1, H1);
  for (let j = 0; j < H1; j++) for (let i = 0; i < W1; i++) {
    const v = Math.round(255 * toneAt(L.x0 + i * L.sx, L.y0 + j * L.sy, L.H[j * W1 + i])), k = (j * W1 + i) * 4;
    im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255;
  }
  sc.putImageData(im, 0, 0);
  const w = Math.min(4096, Math.round((L.x1 - L.x0) * pxPerPoint)), h = Math.min(4096, Math.round((L.y1 - L.y0) * pxPerPoint));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = true;
  // узлы стоят на углах клеток: картинка узлов ложится со сдвигом на полклетки
  c.drawImage(small, 0.5, 0.5, W1 - 1, H1 - 1, 0, 0, w, h);
  const kx = w / (L.x1 - L.x0), ky = h / (L.y1 - L.y0);
  c.lineCap = 'round'; c.lineJoin = 'round';
  // полотно (ночная дорога): r — холст полотна (в road.fine раз мельче тона, но не больше 4096 точек по стороне), g — холст дневной
  // полосы (в меру тона), land — картинка узлов: земля без дорог, та же, что легла под тон. Слои — отдельными холстами, без чтения картинок назад: сборка места дорожает мало
  let rc = null, gc = null;
  const f = Math.min(road && road.fine || 1, Math.floor(4096 / Math.max(w, h))), rx = kx * f, ry = ky * f;
  if (road) {
    const layer = m => { const x = document.createElement('canvas'); x.width = w * m; x.height = h * m; const k = x.getContext('2d'); k.fillStyle = 'rgb(0,0,0)'; k.fillRect(0, 0, w * m, h * m); k.lineCap = 'round'; k.lineJoin = 'round'; return [x, k]; };
    [road.r, rc] = layer(f); [road.g, gc] = layer(1); road.land = small;
  }
  const tips = rc ? nightRoadTips(lines, street) : null;                     // торцы, что сходят на нет у непечатаемых улиц
  for (const line of lines) {
    if (line.kind === 'sky') continue;
    let open = false, hw = 3, water = false, i0 = 0;
    // улица дома под флагом (both) — дорога, как все, но своим ходом: со сходом к тропам и подходом к порогу (nightStreet)
    const pave = rc && street ? street.paved.get(line) : null;
    const isRoad = rc && (nightRoadLine(line) || !!pave), run = pave || (isRoad ? tips.get(line) || nightRoadRun(line) : null);
    const flush = i1 => {
      if (!open) return;
      c.strokeStyle = water ? 'rgb(26,26,26)' : 'rgb(128,128,128)';
      c.lineWidth = Math.max(1, 2 * hw * kx); c.stroke(); open = false;
      if (!rc) return;
      // дневная полоса — теми же мазками, что тон: дорога ночи — светом, всё, что легло поверх неё (вода, улицы, рельсы), — режет
      gc.strokeStyle = isRoad ? 'rgb(255,255,255)' : 'rgb(0,0,0)'; gc.lineWidth = c.lineWidth; gc.stroke();
      // полотно: дорога — по своему ходу (ширина и рука — от мира), вода режет его тем же мазком, что легла в тон
      if (water) { rc.strokeStyle = 'rgb(0,0,0)'; rc.lineWidth = c.lineWidth * f; rc.stroke(); }
      else if (isRoad) (pave ? nightRoadRibbon : nightRoadLay)(rc, run, i0, i1, L, rx, ry);
    };
    for (let i = 0; i < line.pts.length; i++) {
      const p = line.pts[i];
      const ok = p.st && !RAISED.has(p.st) && p.x > L.x0 - 40 && p.x < L.x1 + 40 && p.y > L.y0 - 40 && p.y < L.y1 + 40;
      if (!ok) { flush(i - 1); continue; }
      const X = (p.x - L.x0) * kx, Y = (p.y - L.y0) * ky;
      if (!open) {
        c.beginPath(); c.moveTo(X, Y); open = true; hw = p.hw || 3; water = line.kind === 'river'; i0 = i;
        if (rc) { gc.beginPath(); gc.moveTo(X, Y); if (water) { rc.beginPath(); rc.moveTo(X * f, Y * f); } }
      } else { c.lineTo(X, Y); if (rc) { gc.lineTo(X, Y); if (water) rc.lineTo(X * f, Y * f); } }
    }
    flush(line.pts.length - 1);
  }
  // стёжка (trod) — в то же полотно, своим ходом: в линиях мира её нет
  if (rc && street) for (const { line, run } of street.trod) nightStreetRuns(line, L, (i0, i1) => nightRoadRibbon(rc, run, i0, i1, L, rx, ry));
  return cv;
}
