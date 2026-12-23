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

// ── улица дома ночью (проба к открытому вопросу (2) пункта Г7, ?nightstreet=): первый поход всегда начинается ночью у двери
// дома пробуждения, а дом стоит на главной улице квартала (world/town.js STREETS: street — главные, lane — переулки;
// world/house.js) — улиц ночная дорога не печатает, и от двери не видно ни одной дороги. Две пробы — два ответа из вопроса автора:
// «печатать улицу дома» и «провести тропу от двери до ближней тропы». Обе живут внутри полотна ночной дороги: с ?nightroad=0
// их нет, без флага полотно то же до точки, днём кадр тот же.
//   both — улица дома печатается как дорога: полотно и кромки — как выбрала ночная дорога (при ?nightroad=edges — одни кромки);
//   trod — улица не печатается; по ней идёт утоптанная стёжка шириной с тропу («где мостовую разобрали — утоптано»,
//          render/etchPaths.js): от конца тропы запада у ворот — по оси улицы — до начала тропы к костру. Главная по канону
//          и есть сквозной ход — «от западных ворот, где кончается тропа запада, мимо крипты — к посёлку».
// Улица дома — главная улица квартала: на неё выходит дверь. Улица у церкви не печатается ни в одной пробе: дом в объёме вдвое
// крупнее рисунка и стоит на ней западной стеной — её полотно ушло бы под стену и упёрлось в северную (вопрос мира — на слово
// автора). Переулки, трасса, рельсы, эстакада и русло не печатаются тоже. Улица и дороги — одно полотно: кромка идёт по их
// общему краю. Ход улицы и стёжки — свой (в линиях мира его нет: проба живёт здесь), считается раз:
//   у концов улица сходит к тропе, что её продолжает: за NS_TAPER точек её середина приходит в конец тропы, а ширина — к ширине
//   тропы (без схода широкая улица кончалась круглым торцом сбоку от тропы — «бутылка» с ухом);
//   у порога полотно подходит к ступени: край со стороны дома уходит под неё (nightStreetDoor)
export const NIGHT_STREETS = ['both', 'trod'];
export const nightStreetOf = q => (NIGHT_STREETS.includes(q) ? q : null);
// улица дома и тропы, что её продолжают, — по именам мира (world/town.js, world/arteries.js)
export const NS_STREET = 'road:q-main', NS_WEST = 'road:west', NS_EAST = 'road:town-p-quarter', NS_TROD_ID = 'road:night-trod';
export const NS_TAPER = 2 * NR_TAPER, NS_UNDER = 2, NS_DOOR = 24, NS_REACH = 8;
// что печатать: mode — проба; paved — ход улицы дома (both): линия мира → её ход; trod — стёжка: [{ line, run }].
// step — порог дома, прямоугольник мира [x0, y0, x1, y1]: передний край — южный (дверь выходит на улицу)
export function nightStreet(mode, lines, step = null) {
  const by = id => lines.find(l => l.id === id), main = by(NS_STREET), west = by(NS_WEST), east = by(NS_EAST);
  const S = { mode, paved: new Map(), trod: [] };
  if (!main || !west || !east || main.pts.length < 2 * NS_TAPER + 2) return S;   // в мире нет улицы дома или её троп — пробе нечего класть
  if (mode === 'both') S.paved.set(main, nightStreetPave(main, west, east, step));
  if (mode === 'trod') S.trod.push(nightStreetTrod(main, west, east, step));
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
// стёжка: от конца тропы запада — по оси улицы дома — до начала тропы к костру. Ось — без точек у самых концов троп (ближе
// ширины улицы): стёжка входит в ось полого, а не углом. Ширина — тропы; ход — как у дорог, а концы его стоят в концах хода
// троп (рука пера у тропы запада отведена в другую сторону: она идёт навстречу — без этого стык шагал бы на полторы единицы)
function nightStreetTrod(main, west, east, step) {
  const M = main.pts, kw = nsEnd(west, M[0]), ke = nsEnd(east, M[M.length - 1]), a = west.pts[kw], b = east.pts[ke], hw = a.hw || 2.5, far = 2 * (M[0].hw || 5);
  const pt = p => ({ x: p.x, y: p.y, st: 'trail', hw });
  const line = { kind: 'road', id: NS_TROD_ID, town: true, pts: [pt(a), ...M.filter(p => Math.hypot(p.x - a.x, p.y - a.y) > far && Math.hypot(p.x - b.x, p.y - b.y) > far).map(pt), pt(b)] };
  const base = nightRoadRun(line), run = { hw: Float64Array.from(base.hw), x: Float64Array.from(base.x), y: Float64Array.from(base.y) }, n = line.pts.length;
  for (const [i, t, k] of [[0, nightRoadRun(west), kw], [n - 1, nightRoadRun(east), ke]]) { run.x[i] = t.x[k]; run.y[i] = t.y[k]; }
  return { line, run: nightStreetDoor(run, step) };
}
// у порога полотно подходит к ступени: край хода со стороны дома уходит под неё на NS_UNDER ед. — ступень его закрывает
// (вдоль её переднего края кромка шла второй линией, а отдельный отвод стёжки печатался выступом); по сторонам ступени подход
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
// полотно своего хода (точки i0…i1): лентой — ширина меняется от точки к точке ровно, без ступенек (у дорог переход ширины —
// десятые доли единицы на шаг, там хватает мазка на шаг; здесь — до единицы с лишним). Звено — четырёхугольник между точками,
// в каждой точке — круг её ширины: стык звеньев без шва, концы круглые, как у мазков дорог. Одна точка — полотна нет, как в тоне
function nightStreetStroke(rc, run, i0, i1, L, kx, ky) {
  if (i1 <= i0) return;
  const X = i => (run.x[i] - L.x0) * kx, Y = i => (run.y[i] - L.y0) * ky, R = i => Math.max(0.5, run.hw[i] * kx);
  rc.fillStyle = 'rgb(255,255,255)';
  for (let i = i0; i <= i1; i++) {
    rc.beginPath(); rc.arc(X(i), Y(i), R(i), 0, 2 * Math.PI); rc.fill();
    if (i === i1) break;
    const dx = X(i + 1) - X(i), dy = Y(i + 1) - Y(i), l = Math.hypot(dx, dy);
    if (l < 1e-9) continue;
    const nx = -dy / l, ny = dx / l, a = R(i), b = R(i + 1);
    rc.beginPath(); rc.moveTo(X(i) + nx * a, Y(i) + ny * a); rc.lineTo(X(i + 1) + nx * b, Y(i + 1) + ny * b); rc.lineTo(X(i + 1) - nx * b, Y(i + 1) - ny * b); rc.lineTo(X(i) - nx * a, Y(i) - ny * a); rc.closePath(); rc.fill();
  }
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
// street — улица дома ночью (проба ?nightstreet=, nightStreet выше): что ложится в полотно сверх дорог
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
  // полотно (ночная дорога): r — холст полотна, g — холст дневной полосы (оба в меру тона), land — картинка узлов: земля без дорог,
  // та же, что легла под тон. Слои — отдельными холстами, без чтения картинок назад: сборка места дорожает мало
  let rc = null, gc = null;
  if (road) {
    const layer = () => { const x = document.createElement('canvas'); x.width = w; x.height = h; const k = x.getContext('2d'); k.fillStyle = 'rgb(0,0,0)'; k.fillRect(0, 0, w, h); k.lineCap = 'round'; k.lineJoin = 'round'; return [x, k]; };
    [road.r, rc] = layer(); [road.g, gc] = layer(); road.land = small;
  }
  for (const line of lines) {
    if (line.kind === 'sky') continue;
    let open = false, hw = 3, water = false, i0 = 0;
    // улица дома под флагом (both) — дорога, как все, но своим ходом: со сходом к тропам и подходом к порогу (nightStreet)
    const pave = rc && street ? street.paved.get(line) : null;
    const isRoad = rc && (nightRoadLine(line) || !!pave), run = pave || (isRoad ? nightRoadRun(line) : null);
    const flush = i1 => {
      if (!open) return;
      c.strokeStyle = water ? 'rgb(26,26,26)' : 'rgb(128,128,128)';
      c.lineWidth = Math.max(1, 2 * hw * kx); c.stroke(); open = false;
      if (!rc) return;
      // дневная полоса — теми же мазками, что тон: дорога ночи — светом, всё, что легло поверх неё (вода, улицы, рельсы), — режет
      gc.strokeStyle = isRoad ? 'rgb(255,255,255)' : 'rgb(0,0,0)'; gc.lineWidth = c.lineWidth; gc.stroke();
      // полотно: дорога — по своему ходу (ширина и рука — от мира), вода режет его тем же мазком, что легла в тон
      if (water) { rc.strokeStyle = 'rgb(0,0,0)'; rc.lineWidth = c.lineWidth; rc.stroke(); }
      else if (isRoad) (pave ? nightStreetStroke : nightRoadStroke)(rc, run, i0, i1, L, kx, ky);
    };
    for (let i = 0; i < line.pts.length; i++) {
      const p = line.pts[i];
      const ok = p.st && !RAISED.has(p.st) && p.x > L.x0 - 40 && p.x < L.x1 + 40 && p.y > L.y0 - 40 && p.y < L.y1 + 40;
      if (!ok) { flush(i - 1); continue; }
      const X = (p.x - L.x0) * kx, Y = (p.y - L.y0) * ky;
      if (!open) {
        c.beginPath(); c.moveTo(X, Y); open = true; hw = p.hw || 3; water = line.kind === 'river'; i0 = i;
        if (rc) { gc.beginPath(); gc.moveTo(X, Y); if (water) { rc.beginPath(); rc.moveTo(X, Y); } }
      } else { c.lineTo(X, Y); if (rc) { gc.lineTo(X, Y); if (water) rc.lineTo(X, Y); } }
    }
    flush(line.pts.length - 1);
  }
  // стёжка (trod) — в то же полотно, своим ходом: в линиях мира её нет
  if (rc && street) for (const { line, run } of street.trod) nightStreetRuns(line, L, (i0, i1) => nightStreetStroke(rc, run, i0, i1, L, kx, ky));
  return cv;
}
