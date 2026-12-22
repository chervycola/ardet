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
// оставались одни горизонтали. Под флагом у яруса есть второй холст — полотно дорог: доля дороги в точке (1 — полотно,
// 0 — земля), теми же мазками, что дорога в тоне. Рисовальщик ночью печатает по нему кромки линией горизонталей (edges),
// полотну даёт свою светлоту (surface) или то и другое (both); днём полотно не читается (render.js TERRAIN_FS, NIGHT_ROAD).
// Без флага второго холста нет — тон земли тот же до точки. Дорога здесь — то, по чему идут: дороги сторон, кольцевые дуги
// и тропы городка; вода, линия неба, улицы квартала, брошенная трасса и рельсы городка — нет
export const NIGHT_ROADS = ['edges', 'surface', 'both'];
export const nightRoadOf = q => (NIGHT_ROADS.includes(q) ? q : null);
const PATH_ST = new Set(['trail', 'path']);
export const nightRoadLine = line => (line.kind === 'road' || line.kind === 'arc') && (!line.town || (line.kind === 'road' && PATH_ST.has(line.pts[0] && line.pts[0].st)));

// холст тона яруса: узлы → картинка, поверх — дороги и вода (артерии игры). road — холст полотна дорог (ночная дорога, флаг):
// он ложится по тем же мазкам, что дорога в тоне, а вода его режет; без него тон тот же, что был
export function toneCanvas(L, toneAt, lines, RAISED, pxPerPoint, road = null) {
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
  let rc = null;
  if (road) {
    road.width = w; road.height = h; rc = road.getContext('2d');
    rc.fillStyle = 'rgb(0,0,0)'; rc.fillRect(0, 0, w, h); rc.lineCap = 'round'; rc.lineJoin = 'round';
  }
  for (const line of lines) {
    if (line.kind === 'sky') continue;
    let open = false, hw = 3, water = false;
    const mark = rc && (line.kind === 'river' || nightRoadLine(line));            // полотно: дорога — светом, вода — режет
    const flush = () => {
      if (!open) return;
      c.strokeStyle = water ? 'rgb(26,26,26)' : 'rgb(128,128,128)';
      c.lineWidth = Math.max(1, 2 * hw * kx); c.stroke(); open = false;
      if (mark) { rc.strokeStyle = water ? 'rgb(0,0,0)' : 'rgb(255,255,255)'; rc.lineWidth = c.lineWidth; rc.stroke(); }
    };
    for (let i = 0; i < line.pts.length; i++) {
      const p = line.pts[i];
      const ok = p.st && !RAISED.has(p.st) && p.x > L.x0 - 40 && p.x < L.x1 + 40 && p.y > L.y0 - 40 && p.y < L.y1 + 40;
      if (!ok) { flush(); continue; }
      const X = (p.x - L.x0) * kx, Y = (p.y - L.y0) * ky;
      if (!open) { c.beginPath(); c.moveTo(X, Y); open = true; hw = p.hw || 3; water = line.kind === 'river'; if (mark) { rc.beginPath(); rc.moveTo(X, Y); } }
      else { c.lineTo(X, Y); if (mark) rc.lineTo(X, Y); }
    }
    flush();
  }
  return cv;
}
