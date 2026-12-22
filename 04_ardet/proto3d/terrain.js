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

// ── ночная дорога (проба Г7 прогонов UX 21.12, ?nightroad=): днём дорога — тёмная полоса в тоне земли, а ночью от неё
// оставались одни горизонтали. Под флагом у яруса есть полотно дорог, три слоя: r — полотно: доля дороги в точке (1 — полотно,
// 0 — земля); g — дневная полоса: где дорога легла в тон этого яруса; land — земля без дорог, в узлах яруса.
// Рисовальщик ночью снимает дневную полосу (под ней — земля) и кладёт полотно: печатает по нему
// кромки линией горизонталей (edges), даёт ему свою светлоту (surface) или то и другое (both); днём полотно не читается
// (render.js TERRAIN_FS, NIGHT_ROAD). Без флага полотна нет — тон земли тот же до точки. Дорога здесь — то, по чему
// идут: дороги сторон, кольцевые дуги и тропы городка; вода, линия неба, улицы квартала, брошенная трасса и рельсы городка — нет
export const NIGHT_ROADS = ['edges', 'surface', 'both'];
export const nightRoadOf = q => (NIGHT_ROADS.includes(q) ? q : null);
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

// ── улицы квартала ночью (проба к открытому вопросу (2) пункта Г7, ?nightstreet=): первый поход всегда начинается ночью у двери
// дома пробуждения, а дом стоит на углу двух главных улиц квартала (world/town.js STREETS: street — главные, lane — переулки;
// world/house.js) — их ночная дорога не печатает, и от двери не видно ни одной дороги. Три пробы; все живут внутри полотна ночной
// дороги: без ?nightroad= их нет, без флага полотно то же до точки, днём кадр тот же.
//   curb — две главные улицы бордюром: кромка по краю их полотна — той же линией, тем же пером, что кромки дорог и горизонтали;
//          камень между бордюрами остаётся тёмным, каким был (тон дня), горизонтали на нём сходят, как на дороге: без среза две
//          линии бордюра читаются ещё двумя горизонталями, а улица — та же вещь, что дорога: легла поверх рельефа;
//   both — те же две улицы как дороги: полотно и кромки;
//   trod — улицы не печатаются; по главной идёт утоптанная стёжка шириной с тропу («где мостовую разобрали — утоптано»,
//          render/etchPaths.js): от конца тропы запада у ворот — по оси улицы — до начала тропы к костру, с порога дома — отвод
//          на неё. Главная по канону и есть сквозной ход — «от западных ворот, где кончается тропа запада, мимо крипты — к посёлку».
// Переулки, трасса, рельсы, эстакада и русло не печатаются ни в одной. Дорога и улица — одно полотно: кромка идёт по их общему
// краю (на перекрёстке улицу не перечёркивает, на стыке с тропой не двоится). Дом стоит у самого бордюра: под его порогом
// полотна нет (cuts) — кромка обходит ступень, а не идёт сквозь неё; под стенами земли не видно и так
export const NIGHT_STREETS = ['curb', 'both', 'trod'];
export const nightStreetOf = q => (NIGHT_STREETS.includes(q) ? q : null);
export const nightStreetLine = line => !!line.town && line.kind === 'road' && !!line.pts[0] && line.pts[0].st === 'street';
// что печатать: mode — проба; cuts — прямоугольники мира [x0, y0, x1, y1], где полотна нет (step — порог дома); trod — линии
// стёжки (в мире их нет: проба живёт здесь; ход по ним считается раз, как у дорог)
export function nightStreet(mode, lines, step = null) {
  return { mode, cuts: step ? [step] : [], trod: mode === 'trod' ? nightStreetTrod(lines, step) : [] };
}
// стёжка: главная улица квартала, тропа запада и тропа к костру — по именам мира (world/town.js, world/arteries.js). Ось улицы —
// без точек у самых концов троп (ближе ширины улицы): стёжка входит в ось полого, а не углом. Ширина — тропы
export const NS_TROD_ID = 'road:night-trod';
function nightStreetTrod(lines, step) {
  const by = id => lines.find(l => l.id === id), main = by('road:q-main'), west = by('road:west'), east = by('road:town-p-quarter');
  if (!main || !west || !east || main.pts.length < 2) return [];
  const end = (L, to) => { const a = L.pts[0], b = L.pts[L.pts.length - 1]; return Math.hypot(a.x - to.x, a.y - to.y) <= Math.hypot(b.x - to.x, b.y - to.y) ? a : b; };
  const M = main.pts, a = end(west, M[0]), b = end(east, M[M.length - 1]), hw = a.hw || 2.5, far = 2 * (M[0].hw || 5);
  const pt = p => ({ x: p.x, y: p.y, st: 'trail', hw });
  const trunk = [pt(a), ...M.filter(p => Math.hypot(p.x - a.x, p.y - a.y) > far && Math.hypot(p.x - b.x, p.y - b.y) > far).map(pt), pt(b)];
  const out = [{ kind: 'road', id: NS_TROD_ID, town: true, pts: trunk }];
  if (step) {                                               // с порога — на стёжку: от середины его переднего края к ближней точке оси
    const d = { x: (step[0] + step[2]) / 2, y: step[3] };
    let n = trunk[0]; for (const p of trunk) if (Math.hypot(p.x - d.x, p.y - d.y) < Math.hypot(n.x - d.x, n.y - d.y)) n = p;
    out.push({ kind: 'road', id: NS_TROD_ID + '-door', town: true, pts: [pt(d), pt(n)] });
  }
  return out;
}
// куски линии внутри яруса (то же окно, что у мазков тона: ±40 ед.): fn(i0, i1) на каждый
function nightStreetRuns(line, L, fn) {
  const P = line.pts; let i0 = -1;
  for (let i = 0; i <= P.length; i++) {
    const p = P[i], ok = !!p && p.x > L.x0 - 40 && p.x < L.x1 + 40 && p.y > L.y0 - 40 && p.y < L.y1 + 40;
    if (ok) { if (i0 < 0) i0 = i; } else if (i0 >= 0) { fn(i0, i - 1); i0 = -1; }
  }
}
// слой света полотна (curb): 1 — полотно ночью светлеет (дорога), 0 — остаётся камнем улицы. Полотно улицы лежит в общем слое r
// (кромка и срез горизонталей — тем же пером, по общему краю с дорогами), а светлоту ему возвращает этот слой: улица — чёрным
// мазком на NS_GROW точек холста шире своего полотна с каждого края (край полотна в слое r размыт выборкой — без запаса у бордюра
// светилась бы кайма), поверх — дороги своим ходом: тропа, что вошла в улицу, светлеет и на ней. Холст — в меру тона яруса;
// он нужен только ярусу, по которому прошла улица
export const NS_GROW = 1.5;
function nightStreetLit(w, h, stone, lit, L, kx, ky) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const kc = cv.getContext('2d'); kc.fillStyle = 'rgb(255,255,255)'; kc.fillRect(0, 0, w, h); kc.lineCap = 'round'; kc.lineJoin = 'round';
  kc.strokeStyle = 'rgb(0,0,0)';
  for (const [run, i0, i1] of stone) {
    let hw = 0; kc.beginPath();
    for (let i = i0; i <= i1; i++) { hw = Math.max(hw, run.hw[i]); const X = (run.x[i] - L.x0) * kx, Y = (run.y[i] - L.y0) * ky; if (i === i0) kc.moveTo(X, Y); else kc.lineTo(X, Y); }
    kc.lineWidth = Math.max(1, 2 * hw * kx) + 2 * NS_GROW; kc.stroke();
  }
  for (const [run, i0, i1] of lit) nightRoadStroke(kc, run, i0, i1, L, kx, ky);
  return cv;
}

// холст тона яруса: узлы → картинка, поверх — дороги и вода (артерии игры). road — полотно дорог (ночная дорога, флаг): пустой
// объект, в него кладутся r — холст полотна от мира (вода режет его там же, где легла в тон), g — холст дневной полосы, как
// в тоне, land — картинка узлов (земля без дорог); без него тон тот же, что был. street — улицы квартала ночью (проба
// ?nightstreet=, nightStreet выше): что из них ложится в полотно; при curb ярусу, по которому прошла улица, в road кладётся
// ещё lit — слой света полотна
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
  // полотно (флаг): r — холст полотна, g — холст дневной полосы (оба в меру тона), land — картинка узлов: земля без дорог,
  // та же, что легла под тон. Слои — отдельными холстами, без чтения картинок назад: сборка места дорожает мало
  let rc = null, gc = null;
  const curb = !!road && !!street && street.mode === 'curb', stone = [], lit = [];   // мазки улиц и дорог — слою света полотна (curb)
  if (road) {
    const layer = () => { const x = document.createElement('canvas'); x.width = w; x.height = h; const k = x.getContext('2d'); k.fillStyle = 'rgb(0,0,0)'; k.fillRect(0, 0, w, h); k.lineCap = 'round'; k.lineJoin = 'round'; return [x, k]; };
    [road.r, rc] = layer(); [road.g, gc] = layer(); road.land = small;
  }
  for (const line of lines) {
    if (line.kind === 'sky') continue;
    let open = false, hw = 3, water = false, i0 = 0;
    // главная улица квартала под флагом: both — дорога, как все; curb — только в полотно (дневная полоса улицы ночью остаётся: камень)
    const isStreet = !!rc && !!street && street.mode !== 'trod' && nightStreetLine(line);
    const isRoad = rc && (nightRoadLine(line) || (isStreet && street.mode === 'both')), run = isRoad || isStreet ? nightRoadRun(line) : null;
    const flush = i1 => {
      if (!open) return;
      c.strokeStyle = water ? 'rgb(26,26,26)' : 'rgb(128,128,128)';
      c.lineWidth = Math.max(1, 2 * hw * kx); c.stroke(); open = false;
      if (!rc) return;
      // дневная полоса — теми же мазками, что тон: дорога ночи — светом, всё, что легло поверх неё (вода, улицы, рельсы), — режет
      gc.strokeStyle = isRoad ? 'rgb(255,255,255)' : 'rgb(0,0,0)'; gc.lineWidth = c.lineWidth; gc.stroke();
      // полотно: дорога — по своему ходу (ширина и рука — от мира), вода режет его тем же мазком, что легла в тон
      if (water) { rc.strokeStyle = 'rgb(0,0,0)'; rc.lineWidth = c.lineWidth; rc.stroke(); }
      else if (isRoad || isStreet) { nightRoadStroke(rc, run, i0, i1, L, kx, ky); if (curb) (isRoad ? lit : stone).push([run, i0, i1]); }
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
  if (rc && street) {
    for (const line of street.trod) nightStreetRuns(line, L, (i0, i1) => nightRoadStroke(rc, nightRoadRun(line), i0, i1, L, kx, ky));
    if (stone.length) road.lit = nightStreetLit(w, h, stone, lit, L, kx, ky);
    rc.fillStyle = 'rgb(0,0,0)';                             // под порогом дома полотна нет
    for (const [x0, y0, x1, y1] of street.cuts) rc.fillRect((x0 - L.x0) * kx, (y0 - L.y0) * ky, (x1 - x0) * kx, (y1 - y0) * ky);
  }
  return cv;
}
