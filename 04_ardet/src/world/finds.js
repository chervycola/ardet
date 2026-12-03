// ═══════════════════════════════════════
// НАХОДКИ — редкие вещи поля. Как у примет (world/landmarks.js), у каждой причина
// стоять там, где стоит; границ они не метят (слово автора 2.12: «эпохи не выделяй
// границами, пусть это будет заметно другими средствами»).
//   Следы жизни: кострище — под одиноким деревом вдали от дорог и жилья; колея —
//     там, где кольцевая дуга пришла к дороге и кончилась, а след ещё идёт; рыбная
//     сушилка — у замёрзшего ручья севера; пень с топором — у края рощи запада.
//   Вещи эпох: капитель — у своей колонны (ткань портиков); огарок минарета — на
//     пригорке двух очагов; бюст без головы — в ряду тополиной аллеи, посреди
//     кольца (не у шва); вентшахта — над ходом изнанки; серверный блок — у подножия
//     вышки «сейчас».
//   Нечаянности — по одной на весь мир, каждая в своём кольце (1 … 7), в самом
//     пустом его месте, вдали от дорог.
// Немного и нарочно: два десятка на диск. Без надписей и осмотра — читаются по месту.
// Рисунок — sprites/finds.js, вещь в земле — render/findProps.js.
// ═══════════════════════════════════════
import { RING_EDGE, RING_WS, WORLD_W, WORLD_H, warpedDist, ringOfD, ringAt } from './disc.js';
import { sideAt, heightAt } from './relief.js';
import { lines, onArtery, nearRoad, rimAt } from './arteries.js';
import { flora, floraIn } from './flora.js';
import { fieldAt, fields } from './fields.js';
import { landmarks, landmarkBoxes } from './landmarks.js';
import { locations } from './locations.js';
import { groundBlocked, tissueIn } from '../render/ground.js';
import { ODD } from '../sprites/finds.js';

export const finds = [];          // { kind, why, x, gy, ring, side, seed, … } (у колеи x, gy — начало, ux, uy — ход)
export const TALL = new Set(['oak', 'birch', 'spruce', 'pine', 'cypress', 'palm', 'olive', 'bamboo', 'willow', 'poplar', 'fruit', 'dead']);
export const RUT_LEN = 58;

function h01(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
let LMB = [], HOMES = [];             // рамки примет; подножия мест [x, y]
// свободно ли под вещь w×h: не двор, не место, не вода, не дорога и не река, не пашня, не примета
function free(x, gy, w, h) {
  if (groundBlocked(x - w / 2 - 2, gy - h, x + w / 2 + 2, gy + 3)) return false;
  if (onArtery(x - w / 2, gy, 6) || onArtery(x + w / 2, gy, 6)) return false;
  const f = fieldAt(x, gy);
  if (f && f.kind !== 'fallow') return false;
  for (const b of LMB) if (x + w / 2 + 4 > b.x0 && x - w / 2 - 4 < b.x1 && gy + 4 > b.y0 && gy - h - 4 < b.y1) return false;
  return true;
}
const noTree = (x, gy, r = 10) => !floraIn(x - r, gy - 6, x + r, gy + 6).length;
const apart = (x, gy, dx, dy) => !finds.some(f => Math.abs(f.x - x) < dx && Math.abs(f.gy - gy) < dy);
function nearHome(x, gy, dx, dy) {
  for (let i = 0; i < HOMES.length; i += 2) if (Math.abs(HOMES[i] - x) < dx && Math.abs(HOMES[i + 1] - gy) < dy) return true;
  return false;
}
function put(kind, why, x, gy, seed, extra) {
  x = Math.round(x); gy = Math.round(gy);
  finds.push({ kind, why, x, gy, ring: ringOfD(warpedDist(x, gy)), side: sideAt(x, gy), seed: seed | 0, ...extra });
}
// наружу от городка в этой точке
function outward(x, y) {
  const gx = warpedDist(x + 6, y) - warpedDist(x - 6, y), gy = warpedDist(x, y + 6) - warpedDist(x, y - 6), l = Math.hypot(gx, gy) || 1;
  return [gx / l, gy / l];
}

// кострище: под одиноким деревом (рядом ни дерева, ни дороги, ни жилья) — по одному на клетку, не больше пяти
function campfires() {
  const tall = flora.filter(t => TALL.has(t.sp) && t.ring >= 1 && t.ring <= 8), cand = [];
  for (const t of tall) {
    if (nearRoad(t.x, t.gy, 230) || nearHome(t.x, t.gy, 220, 130)) continue;
    if (tall.some(o => o !== t && Math.abs(o.x - t.x) < 140 && Math.abs(o.gy - t.gy) < 80)) continue;
    const x = t.x + (h01(t.x, t.gy, 41) < 0.5 ? -9 : 9), gy = t.gy + 7;
    if (free(x, gy, 15, 6)) cand.push({ t, x, gy, k: h01(t.x, t.gy, 43) });
  }
  cand.sort((a, b) => a.k - b.k);
  const cells = new Set();
  let n = 0;
  for (const c of cand) {
    const cell = c.t.ring + ':' + c.t.side;
    if (cells.has(cell) || !apart(c.x, c.gy, 1280, 720)) continue;
    cells.add(cell);
    put('fireRing', 'под одиноким деревом', c.x, c.gy, c.t.x * 31 + c.t.gy, { tree: { x: c.t.x, gy: c.t.gy } });
    if (++n >= 5) break;
  }
}
// колея: дуга пришла к дороге и кончилась — за дорогой след ещё идёт и редеет
function rutsAtArcEnds() {
  let n = 0;
  for (const L of lines) {
    if (L.kind !== 'arc' || L.id === 'arc:net' || L.pts.length < 12) continue;      // сеть — круг, концов нет
    for (const end of [1, 0]) {
      const P = L.pts, e = end ? P[P.length - 1] : P[0], b = end ? P[P.length - 7] : P[6];
      let ux = e.x - b.x, uy = e.y - b.y;
      const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l;
      for (let off = 26; off <= 124; off += 14) {
        const sx = e.x + ux * off, sy = e.y + uy * off;
        let ok = apart(sx, sy, 400, 300);
        for (let t = 0; t <= RUT_LEN && ok; t += 8) {
          const x = sx + ux * t, y = sy + uy * t;
          ok = !onArtery(x, y, 8) && free(x, y, 10, 6) && noTree(x, y, 8);
        }
        if (!ok) continue;
        put('ruts', 'на продолжении дуги', sx, sy, sx * 7 + sy * 3, { ux, uy, arc: L.id });
        n++; break;
      }
      if (n >= 4) return;
    }
  }
}
// рыбная сушилка: на берегу замёрзшего ручья (север, кольцо «свет и сад»)
function fishRacks() {
  const river = lines.find(l => l.kind === 'river');
  if (!river) return;
  const P = river.pts, run = [];
  P.forEach((p, i) => { if (p.st === 'stream' && p.ice) run.push(i); });
  let n = 0;
  for (const f of [0.3, 0.72, 0.5, 0.15, 0.88]) {
    if (!run.length || n >= 2) break;
    const i = run[Math.floor(run.length * f)], p = P[i], a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)];
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    for (const k of [1, -1]) {
      const x = p.x - dy / l * (p.hw + 16) * k, gy = p.y + dx / l * (p.hw + 16) * k;
      if (!free(x, gy, 14, 11) || !apart(x, gy, 500, 320) || landmarks.some(m => Math.hypot(m.x - x, m.gy - gy) < 160)) continue;
      put('fishRack', 'у замёрзшего ручья', x, gy, i * 13 + 5, { at: i });
      n++; break;
    }
  }
}
// пень с топором: у края рощи запада — все соседние деревья по одну сторону
function stumps() {
  const tall = flora.filter(t => TALL.has(t.sp) && t.side === 'west' && t.ring >= 2 && t.ring <= 6), cand = [];
  for (const t of tall) {
    const nb = tall.filter(o => o !== t && Math.abs(o.x - t.x) < 110 && Math.abs(o.gy - t.gy) < 70);
    if (nb.length < 5) continue;
    let cx = 0, cy = 0;
    for (const o of nb) { cx += o.x; cy += o.gy; }
    let ox = t.x - cx / nb.length, oy = (t.gy - cy / nb.length) * 1.6;
    const l = Math.hypot(ox, oy);
    if (l < 20) continue;
    ox /= l; oy /= l;
    if (nb.some(o => (o.x - t.x) * ox + (o.gy - t.gy) * 1.6 * oy > 8)) continue;
    const x = t.x + ox * 24, gy = t.gy + oy * 14 + 4;
    if (free(x, gy, 12, 11) && noTree(x, gy) && !nearHome(x, gy, 160, 100)) cand.push({ x, gy, k: h01(t.x, t.gy, 47) });
  }
  cand.sort((a, b) => a.k - b.k);
  let n = 0;
  for (const c of cand) {
    if (!apart(c.x, c.gy, 1280, 720)) continue;
    put('stumpAxe', 'у края рощи', c.x, c.gy, c.x * 17 + c.gy);
    if (++n >= 2) break;
  }
}
// капитель: рядом с лежащей в поле колонной без капители — её и есть
function capitals() {
  const cols = tissueIn(0, 0, WORLD_W, WORLD_H).filter(it => it.kind === 'колонна без капители').sort((a, b) => h01(a.wx, a.wy, 53) - h01(b.wx, b.wy, 53));
  let n = 0;
  for (const it of cols) {
    const cx = it.thing.x, cy = it.wy;
    for (const s of [1, -1]) {
      const x = cx + s * 16, gy = cy + 4;
      if (!free(x, gy, 13, 8) || !noTree(x, gy) || !apart(x, gy, 900, 540) || tissueIn(x - 12, gy - 12, x + 12, gy + 8).some(o => o !== it)) continue;
      put('capital', 'у своей колонны', x, gy, cx * 5 + cy, { column: { x: cx, gy: cy } });
      n++; break;
    }
    if (n >= 2) break;
  }
}
// точки кольца n по обходу, в средней его полосе (не у шва эпох)
function* ringPoints(n, count, salt) {
  for (let k = 0; k < count; k++) {
    const p = rimAt((k + h01(k, n, salt)) / count, RING_EDGE[n - 1] + RING_WS[n - 1] * (0.3 + 0.4 * h01(k, n, salt + 2)));
    if (ringAt(p.x, p.y) === n) yield p;
  }
}
// огарок минарета: два очага, юг или восток, на пригорке — выше всего вокруг
function minaret() {
  let best = null;
  for (const p of ringPoints(4, 300, 59)) {
    const side = sideAt(p.x, p.y);
    if ((side !== 'south' && side !== 'east') || nearRoad(p.x, p.y, 160) || nearHome(p.x, p.y, 260, 160)) continue;
    if (!free(p.x, p.y, 9, 17) || !noTree(p.x, p.y, 14)) continue;
    const h = heightAt(p.x, p.y);
    let sum = 0;
    for (let k = 0; k < 8; k++) sum += heightAt(p.x + Math.cos(k * Math.PI / 4) * 50, p.y + Math.sin(k * Math.PI / 4) * 25);
    const prom = h - sum / 8;
    if (!best || prom > best.prom) best = { x: p.x, y: p.y, prom };
  }
  if (best && best.prom > 0) put('minaretStub', 'на пригорке', best.x, best.y, 401, { prom: best.prom });
}
// бюст без головы: в ряду тополиной аллеи «мелкого шрифта», посреди кольца — между двумя тополями
function bust() {
  const mid = RING_EDGE[4] + RING_WS[4] / 2;
  for (const side of ['west', 'plain']) {
    const row = flora.filter(t => t.sp === 'poplar' && t.ring === 5 && t.side === side && nearRoad(t.x, t.gy, 46))
      .map(t => ({ t, d: warpedDist(t.x, t.gy) })).sort((p, q) => Math.abs(p.d - mid) - Math.abs(q.d - mid));
    if (row.length < 4) continue;
    for (const { t } of row.slice(0, 6)) {
      const [ux, uy] = outward(t.x, t.gy);
      for (const off of [13, -13]) {                                     // полшага аллеи вдоль дороги
        const x = t.x + ux * off, gy = t.gy + uy * off;
        if (!free(x, gy, 9, 16) || !noTree(x, gy, 6)) continue;
        put('headlessBust', 'в ряду аллеи', x, gy, 501, { tree: { x: t.x, gy: t.gy } });
        return;
      }
    }
  }
}
// вентшахта: над ходом изнанки — у вагона 89 6 и у подсобки парка
function vents() {
  let n = 0;
  for (const id of ['carriage_89', 'park_freezer']) {
    const l = locations.find(q => q.id === id);
    if (!l) continue;
    const cx = l.x + l.w / 2, cy = l.y + l.h;
    for (let k = 0; k < 10; k++) {
      const a = (h01(cx | 0, cy | 0, 61 + k) * 2 - 1) * Math.PI, R = 72 + 34 * h01(k, cy | 0, 67);
      const x = cx + Math.cos(a) * R, gy = cy + Math.sin(a) * R * 0.6;
      if (!free(x, gy, 11, 12) || !noTree(x, gy)) continue;
      put('ventShaft', 'над ходом изнанки', x, gy, 601 + n, { over: id });
      n++; break;
    }
  }
}
// серверный блок: у подножия вышки связи «сейчас»
function servers() {
  let n = 0;
  for (const m of landmarks) {
    if (m.kind !== 'celltower' || m.ring !== 9) continue;
    for (const s of [1, -1]) {
      const x = m.x + s * 21, gy = m.gy + 3;
      if (!free(x, gy, 9, 17) || !noTree(x, gy, 8)) continue;
      put('serverRack', 'у подножия вышки', x, gy, 701 + n, { tower: { x: m.x, gy: m.gy } });
      n++; break;
    }
    if (n >= 2) break;
  }
}
// нечаянности: по одной на мир; кольцо своё, место — самое пустое в нём: дальше всего от жилья,
// примет, ткани, рощ, пашни, реки и линии неба, и вдали от дорог
function oddities() {
  const things = [...HOMES];
  for (const l of landmarks) things.push(l.x, l.gy);
  for (const it of tissueIn(0, 0, WORLD_W, WORLD_H)) things.push(it.thing.x, it.wy);
  for (const t of flora) if (TALL.has(t.sp)) things.push(t.x, t.gy);                               // и от рощ
  for (const f of fields) { things.push(f.cx, f.cy); for (const p of f.P) things.push(p.x, p.y); }   // и от пашни
  for (const L of lines) if (L.kind === 'river' || L.kind === 'sky') for (let k = 0; k < L.pts.length; k += 6) things.push(L.pts[k].x, L.pts[k].y);   // и от реки с линией неба
  ODD.forEach((kind, i) => {
    let best = null;
    for (const p of ringPoints(i + 1, 240, 71)) {
      if (nearRoad(p.x, p.y, 320) || !free(p.x, p.y, 16, 22) || !noTree(p.x, p.y, 18)) continue;
      let d = Infinity;                                                  // квадрат расстояния до ближайшей вещи (кадр шире, чем выше)
      for (let k = 0; k < things.length; k += 2) { const dx = things[k] - p.x, dy = (things[k + 1] - p.y) * 1.78, v = dx * dx + dy * dy; if (v < d) d = v; }
      for (const f of finds) { const dx = f.x - p.x, dy = (f.gy - p.y) * 1.78, v = (dx * dx + dy * dy) / 4; if (v < d) d = v; }   // от других находок — вдвое дальше
      if (!best || d > best.d) best = { x: p.x, y: p.y, d };
    }
    if (best) put(kind, 'нечаянность', best.x, best.y, 801 + i, { empty: Math.round(Math.sqrt(best.d)) });
  });
}

// ── сборка: после ткани поля (её колонны нужны капителям) ──
export function buildFinds() {
  finds.length = 0;
  LMB = landmarkBoxes();
  HOMES = [];
  for (const l of locations) if (Number.isFinite(l.x)) HOMES.push(l.x + l.w / 2, l.y + l.h);
  campfires(); rutsAtArcEnds(); fishRacks(); stumps(); capitals(); minaret(); bust(); vents(); servers(); oddities();
  return finds;
}
