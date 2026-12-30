// ═══════════════════════════════════════
// ОБЪЁМ ПОСТРОЙКИ ИЗ ПЛАНА НАБОРА — способ Б плана моделирования (weave/MODEL_PLAN_2026-12-11.md).
// В игре постройка эпохи — список шагов плана (src/sprites/arch/kit.js): брус, клин, трапеция, валун, проём,
// многоугольник; у шага есть материал и признак круглого. Здесь по тем же шагам встаёт объём:
//   брус → блок с глубиной; узкий высокий брус → столб; круглая часть → тело вращения;
//   клин → щипец на длинном доме, шатёр на башне, пирамида на земле; трапеция → башня с откосом;
//   валун → купол; проём в стене-брусе → ниша; тёмный проём без стены под ним (за колоннами) → отступившая стена;
//   мелочь поверх стены → накладка.
// Глубина — по правилам от ширины и высоты (AV); лицо красится рисунком игры (проекцией на лист),
// бока — краской его крайних точек: кладка идёт за угол. Что нарисовано мимо плана (вещь у стены, трава у подошвы),
// встаёт тонким листом по лицу. Меш — в том же виде, что у выдавленного рисунка (solid.js): pos, nrm, uv, idx;
// у спины объёма к u прибавлено 4 (та же краска, без сплошных красок и чуть темнее: спина дома — стена, а не изнанка листа),
// у изнанки тонкого листа — 2, как у выдавленного рисунка.
// Чистый модуль: DOM не нужен. Проверки — test/proto3d.mjs.
// ═══════════════════════════════════════
import { MAT } from '../src/sprites/arch/kit.js';

// материал части — в вершину (mat): как на ней лежит штрих (вопрос 2, слово автора 20.12; render.js SOLID_FS).
// 0 — лёжа, по рядам: камень, кирпич, тёс, брёвна, железо по поясам; 1 — стоймя: доска и стойки, кровля — по скату;
// 2 — стекло: на нём штриха нет, только полоса неба (weave/EPOCH_DRAWING_2026-12-19.md, кольцо 6)
const STAND = new Set([MAT.BOARD, MAT.TIMBER, MAT.FALU, MAT.TARRED, MAT.THATCH, MAT.TILE, MAT.SLATE, MAT.KAWARA, MAT.ROOFIRON, MAT.LEMEKH, MAT.SPON]);
const GLASSY = new Set([MAT.GLASS, MAT.CURTAIN, MAT.TINT, MAT.DIAGRID, MAT.MIRROR]);
export const matClass = m => (GLASSY.has(m) ? 2 : STAND.has(m) ? 1 : 0);
// в вершину идёт и сам материал — дробью, двухсотыми: штриху она не видна (он сверяет с половинами), а веществу эпохи говорит, из чего часть (matter.js PART)
export const matMark = m => matClass(m) + m / 200, LOOSE = 99;         // LOOSE — нарисовано мимо плана и ни за что не держится: пар над градирней, дым, птица

// правила глубины, в долях ширины и высоты
export const AV = {
  BODY: 0.62,      // глубина тела постройки — столько её ширины,
  MAX_H: 1.0,      // но не больше высоты (за спиной рисунка на карте — ровно столько земли)
  TOWER: 0.8,      // высокая часть (выше 1,2 своей ширины) — почти квадратная в плане
  PILLAR: 0.3,     // уже этой доли ширины тела и выше полутора своих ширин — столб
  TALL: 1.5,
  RELIEF: 0.25,    // накладка выступает на долю своего меньшего размера: от 0,6 до 3 точек
  NICHE: 0.35,     // ниша проёма — на долю его меньшего размера: от 1 до 5 точек
  SEG: 8,          // граней у тела вращения
  SKIRT: 8,        // стоящее на земле уходит в неё на столько точек: на склоне не висит
  MIN: 2,
};
const KIT_CYL = 1, KIT_FLUTE = 2;
export const REAR = 4, SHEET_BACK = 2;      // прибавка к u: спина объёма · изнанка тонкого листа
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ── шаг плана → часть: многоугольник на листе плана (x вправо, y вниз), по часовой на экране ──
function roundRows(cx, yT, yB, ww) {
  const hgt = Math.max(1, yB - yT + 1), cap = Math.max(1, Math.min(hgt, ww) * 0.6), rows = [];
  const half = y => { const k = Math.min(1, (y - yT + 0.5) / cap); return ww / 2 * Math.sqrt(1 - (1 - k) * (1 - k)); };
  const n = Math.max(2, Math.min(6, Math.round(cap / 2)));
  for (let i = 0; i <= n; i++) { const y = yT + (Math.min(cap, hgt) * i) / n; rows.push({ y, xl: cx - half(Math.min(y, yB)), xr: cx + half(Math.min(y, yB)) }); }
  if (rows[rows.length - 1].y < yB + 1 - 1e-6) rows.push({ y: yB + 1, xl: cx - ww / 2, xr: cx + ww / 2 });
  return rows;
}
const area2 = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
export function partsOf(log) {
  const parts = [];
  for (const [op, a] of log) {
    if (op === 'shade') { const last = parts[parts.length - 1]; if (last) last.dim = a[0] ?? 1; continue; }
    const p = { op, form: 0, mat: 0, i: parts.length };
    if (op === 'box' || op === 'cut' || op === 'clear') { const [x, y, w, h] = a; p.poly = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; p.mat = a[4] || 0; p.form = op === 'box' ? (a[5] || 0) : 0; p.rect = true; }
    else if (op === 'wedge') { const [cx, yT, yB, wT, wB] = a; p.poly = [[cx - wT / 2, yT], [cx + wT / 2, yT], [cx + wB / 2, yB + 1], [cx - wB / 2, yB + 1]]; p.mat = a[5] || 0; p.quad = true; }
    else if (op === 'trap') { const [xl0, xr0, xl1, xr1, yT, yB] = a; p.poly = [[xl1, yT], [xr1 + 1, yT], [xr0 + 1, yB + 1], [xl0, yB + 1]]; p.mat = a[6] || 0; p.form = a[7] || 0; p.quad = true; }
    else if (op === 'round') { const [cx, yT, yB, ww] = a; p.rows = roundRows(cx, yT, yB, ww); p.poly = [...p.rows.map(r => [r.xr, r.y]), ...p.rows.slice().reverse().map(r => [r.xl, r.y])]; p.mat = a[4] || 0; p.form = KIT_CYL; }
    else if (op === 'poly') { p.poly = a[0].map(q => [q[0], q[1]]); if (area2(p.poly) < 0) p.poly.reverse(); p.mat = a[1] || 0; p.form = a[2] || 0; }
    else continue;
    const xs = p.poly.map(q => q[0]), ys = p.poly.map(q => q[1]);
    p.x0 = Math.min(...xs); p.x1 = Math.max(...xs); p.y0 = Math.min(...ys); p.y1 = Math.max(...ys); p.w = p.x1 - p.x0; p.h = p.y1 - p.y0;
    if (p.w <= 0 || p.h <= 0) continue;
    p.i = parts.length; parts.push(p);
  }
  return parts;
}
// точка в многоугольнике (чёт-нечет)
export function inPoly(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
  return c;
}
// края многоугольника на строке y: [слева, справа] (выпуклый — один отрезок)
function span(poly, y) {
  const xs = [];
  for (let i = 0; i < poly.length; i++) { const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length]; if ((ay <= y) !== (by <= y)) xs.push(ax + (y - ay) / (by - ay) * (bx - ax)); }
  return xs.length >= 2 ? [Math.min(...xs), Math.max(...xs)] : null;
}

// ── расклад: массы (что касается друг друга), глубина массы, роль и глубина каждой части ──
// Оси: z = 0 — лицо постройки (линия земли рисунка), назад — в минус. Возвращает { parts, D } — D: глубина самой глубокой массы
export function layoutOf(log, planH) {
  const parts = partsOf(log), live = parts.filter(p => p.op !== 'clear');
  // массы: части, чьи рамки касаются или перекрываются
  const root = live.map((_, i) => i), find = i => (root[i] === i ? i : (root[i] = find(root[i])));
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j];
    if (a.x0 < b.x1 + 0.5 && b.x0 < a.x1 + 0.5 && a.y0 < b.y1 + 0.5 && b.y0 < a.y1 + 0.5) root[find(i)] = find(j);
  }
  const masses = new Map();
  live.forEach((p, i) => { const r = find(i); let m = masses.get(r); if (!m) masses.set(r, m = { parts: [], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }); m.parts.push(p); p.mass = m; m.x0 = Math.min(m.x0, p.x0); m.x1 = Math.max(m.x1, p.x1); m.y0 = Math.min(m.y0, p.y0); m.y1 = Math.max(m.y1, p.y1); });
  let D = 0;
  for (const m of masses.values()) {
    m.W = m.x1 - m.x0; m.H = m.y1 - m.y0;
    m.D = m.H > 1.2 * m.W ? Math.max(AV.MIN, m.W * AV.TOWER) : clamp(m.W * AV.BODY, AV.MIN, Math.max(AV.MIN, m.H * AV.MAX_H));
    m.zc = -m.D / 2; D = Math.max(D, m.D);
  }
  const touchV = (a, b) => a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && (Math.abs(a.y1 - b.y0) <= 1.5 || Math.abs(b.y1 - a.y0) <= 1.5);   // стоит на b или под b
  const under = p => { const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2; for (let i = p.i - 1; i >= 0; i--) { const q = parts[i]; if (q.op !== 'clear' && q.kind && q.kind !== 'skip' && q.mass === p.mass && inPoly(q.poly, cx, cy)) return q; } return null; };
  const lathe = p => p.form === KIT_CYL || p.form === KIT_FLUTE;
  // круглая кровля (конус, купол) на брусе почти той же ширины — дом круглый: брус под ней тоже тело вращения
  for (const r of live) {
    if (!lathe(r) || (r.op !== 'poly' && r.op !== 'round' && r.op !== 'wedge')) continue;
    for (const q of live) if (q.op === 'box' && !q.form && q.mass === r.mass && q.y1 > r.y1 && q.y0 >= r.y1 - 0.35 * r.h && q.y0 <= r.y1 + 1.5 && q.w >= 0.5 * r.w && q.w <= 1.1 * r.w && Math.min(q.x1, r.x1) - Math.max(q.x0, r.x0) >= 0.8 * q.w) { q.form = KIT_CYL; q.rect = false; }
  }
  const set = (p, kind, zf, zb, more) => Object.assign(p, { kind, zf, zb, d: zf - zb, zc: (zf + zb) / 2 }, more);
  const small = (p, m) => p.w < AV.PILLAR * m.W && p.h < AV.TALL * p.w && p.w * p.h < 0.06 * m.W * m.H;
  const pillarLike = (p, m) => p.w <= AV.PILLAR * m.W && p.h >= AV.TALL * p.w;
  // плоская плита на башне, столбе или колонне (карниз, капитель, база): её место — у хозяина, а не среди тел
  const capOf = p => (p.op === 'box' && !lathe(p) && p.h <= 0.75 * p.w ? live.find(q => q !== p && q.op !== 'cut' && q.op !== 'wedge' && (q.op === 'trap' || lathe(q) || pillarLike(q, q.mass)) && q.h > q.w * 0.9 && touchV(p, q) && Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) >= 0.5 * Math.min(p.w, q.w) && p.w <= 2.2 * q.w) : null);
  // 1 — тела и башни: глубина по ширине, середина — середина массы
  for (const p of live) {
    const m = p.mass;
    if (p.op === 'cut' || p.op === 'wedge') continue;
    if (p.op === 'trap' && !lathe(p)) {
      const wB = p.poly[2][0] - p.poly[3][0], wT = p.poly[1][0] - p.poly[0][0], tall = p.h > 1.2 * Math.max(wB, wT);
      const dB = tall ? Math.min(m.D, Math.max(wB, wT) * AV.TOWER) : Math.max(AV.MIN, m.D * Math.max(wB, wT) / m.W);
      set(p, 'tower', m.zc + dB / 2, m.zc - dB / 2, { dB: wB >= wT ? dB : dB * wB / wT, dT: wB >= wT ? dB * wT / Math.max(wB, 1e-6) : dB });
    } else if (!lathe(p) && !pillarLike(p, m) && !small(p, m) && !capOf(p)) { const d = Math.max(AV.MIN, m.D * p.w / m.W); set(p, 'body', m.zc + d / 2, m.zc - d / 2); }
  }
  // 2 — столбы и тела вращения: квадратные (круглые) в плане; под широким телом или на нём — вровень с его лицом
  for (const p of live) {
    if (p.kind || p.op === 'cut' || p.op === 'wedge') continue;
    const m = p.mass;
    if (!(lathe(p) || pillarLike(p, m))) continue;
    const d = Math.min(m.D, Math.max(1, p.w) * (p.op === 'round' ? 0.8 : 1)), hosts = live.filter(q => (q.kind === 'body' || q.kind === 'tower') && q.w >= 2 * p.w && touchV(p, q));
    let zf = m.zc + d / 2;
    if (hosts.length && !(p.op === 'round' && p.w > 0.5 * m.W)) zf = Math.min(...hosts.map(q => q.zf));
    else if (!lathe(p)) { const u = under(p); if (u && u.zf !== undefined) { const r = clamp(Math.min(p.w, p.h) * AV.RELIEF, 0.6, 3); set(p, 'relief', u.zf + r, u.zf - 0.2); continue; } }
    set(p, lathe(p) ? 'lathe' : 'pillar', zf, zf - d);
  }
  // 3 — мелочь у столба или башни (капитель, база, карниз) — по его середине, чуть шире; прочая мелочь — позже, накладкой
  for (const p of live) {
    if (p.kind || p.op === 'cut' || p.op === 'wedge') continue;
    const host = live.find(q => (q.kind === 'pillar' || q.kind === 'lathe' || q.kind === 'tower') && touchV(p, q) && Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) >= 0.5 * Math.min(p.w, q.w));
    if (!host || p.w > 2.2 * host.w) continue;
    const above = p.y1 <= host.y0 + 1.5, wTop = host.quad ? host.poly[1][0] - host.poly[0][0] : host.w, wBot = host.quad ? host.poly[2][0] - host.poly[3][0] : host.w;
    const hw = Math.max(above ? wTop : wBot, 1), hd = above ? (host.dT ?? host.d) : (host.dB ?? host.d), d = Math.max(1, hd * Math.min(p.w / hw, 1.6));
    set(p, 'cap', host.zc + d / 2, host.zc - d / 2, { host });
  }
  // 4 — клинья: что под клином, тем он и становится
  for (const p of live) {
    if (p.op !== 'wedge') continue;
    const m = p.mass, wB = p.poly[2][0] - p.poly[3][0], wT = p.poly[1][0] - p.poly[0][0];
    const sup = live.filter(q => q !== p && q.kind && Math.abs(q.y0 - p.y1) <= 1.5 && Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) >= 0.6 * Math.min(wB, q.w)).sort((a, b) => b.w - a.w)[0];
    const stand = sup && sup.kind === 'cap' && sup.host ? sup.host : sup;                          // на карнизе башни — значит, на башне
    if (sup && stand.kind === 'lathe') { set(p, 'lathe', sup.zc + sup.d / 2 * wB / Math.max(sup.w, 1e-6), sup.zc - sup.d / 2 * wB / Math.max(sup.w, 1e-6)); continue; }
    if (sup) {
      const dB = Math.max(AV.MIN, sup.d * wB / Math.max(sup.w, 1e-6)), towerish = stand.h > 1.2 * stand.w || stand.kind === 'pillar' || stand.kind === 'tower';
      const dT = towerish ? dB * wT / Math.max(wB, 1e-6) : wT > 0.25 * wB ? dB * 0.12 : dB;      // шатёр · вальма (конёк вдоль лица) · щипец
      set(p, 'roof', sup.zc + dB / 2, sup.zc - dB / 2, { dB, dT });
    } else if (p.y1 >= planH - 1.5) { const dB = Math.min(m.D, wB * AV.TOWER); set(p, 'roof', m.zc + dB / 2, m.zc - dB / 2, { dB, dT: dB * wT / Math.max(wB, 1e-6) }); }   // пирамида на земле
    else { const dB = Math.max(AV.MIN, m.D * wB / m.W); set(p, 'roof', m.zc + dB / 2, m.zc - dB / 2, { dB, dT: dB }); }
  }
  // 5 — проёмы: в стене-брусе — ниша; без стены под ним — отступившая стена (за колоннами)
  for (const p of live) {
    if (p.op !== 'cut') continue;
    const m = p.mass, u = under(p);
    if (u && u.kind !== 'recess') {
      const r = clamp(Math.min(p.w, p.h) * AV.NICHE, 1, 5);
      if (u.rect && (u.kind === 'body' || u.kind === 'pillar') && u.d > r + 1) { set(p, 'niche', u.zf - r, u.zf - r - 0.01, { wall: u }); (u.niches ||= []).push(p); }
      else set(p, 'skip', u.zf, u.zf);                                                         // на косой или круглой стене проём остаётся нарисованным
    } else {
      const front = live.filter(q => (q.kind === 'pillar' || q.kind === 'lathe') && q.i > p.i && q.x0 >= p.x0 - 1 && q.x1 <= p.x1 + 1 && q.y1 > p.y0 && q.y0 < p.y1);
      const col = front.length ? Math.max(...front.map(q => q.d)) : 0, lead = front.length ? Math.min(...front.map(q => q.zb)) - Math.max(2, col * 0.5) : -Math.max(1.5, Math.min(p.w, p.h) * 0.2);
      const zf = Math.max(lead, m.zc - 0.01 + Math.min(0, m.zc * 0.2)), zb = Math.min(zf - AV.MIN, -m.D - zf);
      set(p, 'recess', Math.min(zf, -1), Math.min(zb, zf - 1));
    }
  }
  // 6 — остальное: накладка на то, что под ней; без опоры — малое тело по середине массы или вровень с лицом того, на чём стоит
  for (const p of live) {
    if (p.kind) continue;
    const m = p.mass, u = under(p);
    if (u && u.zf !== undefined) { const r = clamp(Math.min(p.w, p.h) * AV.RELIEF, 0.6, 3); set(p, 'relief', u.zf + r, u.zf - 0.2); continue; }
    const base = live.find(q => q.kind && q.kind !== 'relief' && q.zf !== undefined && touchV(p, q) && q.w >= p.w);
    const d = Math.max(1, Math.min(p.w, m.D));
    if (base) set(p, 'body', base.zf, Math.max(base.zb, base.zf - d)); else set(p, 'body', m.zc + d / 2, m.zc - d / 2);
  }
  // 7 — круглое стоит на том, что под ним: разошлись по глубине (низ — вровень с лицом хозяина, верх — по середине массы) — верхнее переезжает на ось нижнего, и всё, что на нём, — с ним.
  // Так висели в воздухе голова каменной бабы, верхушки минаретов, маковка ставкирки
  for (const p of [...live].sort((a, b) => b.y1 - a.y1)) {
    if (p.kind === 'cap' && p.host && p.host.dz) { p.dz = p.host.dz; for (const k of ['zf', 'zb', 'zc']) p[k] += p.dz; continue; }
    if (p.kind !== 'lathe' && p.kind !== 'pillar') continue;
    const Q = live.filter(q => q !== p && (q.kind === 'lathe' || q.kind === 'pillar' || q.kind === 'cap') && Math.abs(p.y1 - q.y0) <= 1.5 && Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) >= 0.5 * Math.min(p.w, q.w) && p.w <= 1.8 * q.w);
    if (!Q.length || Q.some(q => Math.min(p.zf, q.zf) - Math.max(p.zb, q.zb) > -0.5)) continue;                       // под ним есть хоть одна опора на его глубине — стоит
    const q = p.kind === 'lathe' ? Q[0] : Q.find(q => q.dz); if (!q) continue;                                         // шпиль едет только за тем, на чём стоит
    p.dz = q.zc - p.zc; for (const k of ['zf', 'zb', 'zc']) p[k] += p.dz;
  }
  // 8 — прочее, что по рисунку стоит на соседе, а по глубине оторвано от всех соседей дальше шести точек: острия частокола, главки беседок, фонарь на столбе. Переезжает на середину
  // того, на чём стоит; снизу вверх, поэтому и стоящее на нём едет следом
  const solid = q => q.kind && !['skip', 'relief', 'niche', 'recess'].includes(q.kind) && q.op !== 'cut' && q.zf !== undefined;
  for (const p of [...live].sort((a, b) => b.y1 - a.y1)) {
    if (!solid(p) || p.y1 >= planH - 2) continue;
    const Q = live.filter(q => q !== p && solid(q) && !(q.y1 <= p.y0 + 1.5 && q.w <= p.w) && (Math.abs(p.y1 - q.y0) <= 3 || (q.y0 < p.y1 && q.y1 > p.y0)) && Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0) >= 0.5 * Math.min(p.w, q.w));
    if (!Q.length || Q.some(q => Math.min(p.zf, q.zf) - Math.max(p.zb, q.zb) > -6)) continue;
    const q = Q.filter(q => q.y1 > p.y1).sort((a, b) => Math.abs(p.y1 - a.y0) - Math.abs(p.y1 - b.y0))[0]; if (!q) continue;
    const dz = q.kind === 'body' && p.w > 0.5 * q.w && p.d < q.d ? q.zf - p.zf : q.zc - p.zc;           // перила и парапет во весь фасад — по его краю, а не посреди крыши
    p.dz = (p.dz || 0) + dz; for (const k of ['zf', 'zb', 'zc']) p[k] += dz;
  }
  // 9 — терраса во всю ширину, под ней по рисунку сад и вода до самой черты земли, а в плане — ничего, кроме полоски у черты: под террасой насыпь, иначе с дороги она висела (Тадж-Махал)
  for (const p of live) {
    if (p.kind !== 'body' || planH - p.y1 < 0.15 * planH) continue; const W1 = Math.max(...live.map(q => q.x1)) - Math.min(...live.map(q => q.x0)); if (p.w < 0.98 * W1 || live.some(q => q !== p && solid(q) && q.y1 > p.y1 + 2 && q.y0 < planH - 8)) continue;
    const q = live.find(q => q.kind === 'body' && q.rect && q.w >= 0.98 * W1 && q.y1 >= planH - 1 && q.y0 >= planH - 8); if (!q) continue;
    for (const v of q.poly) if (v[1] < (q.y0 + q.y1) / 2) v[1] = p.y1; q.y0 = p.y1; q.h = q.y1 - q.y0; Object.assign(q, { zf: p.zf, zb: p.zb, zc: p.zc, d: p.d });
  }
  return { parts, D, masses: [...masses.values()] };
}

// глубина постройки в точках рисунка: самая глубокая масса всех её планов
export const archDepth = plans => Math.max(0, ...plans.map(pl => layoutOf(pl.log, pl.h).D));

// ── меш ──
// card: { u0, v0, w, h } — рамка рисунка на листе; at: { X, Y (низ рисунка), Z (лицо до поворота), scale, rot };
// plans: [{ ox, oy (угол плана в точках рисунка), w, h, log }]; data, AS — точки листа (RGBA) и его сторона: по ним
// бока берут краску только из закрашенных точек (data можно не давать — тогда верят плану)
export function archVolume(data, AS, card, at, plans, minA = 102) {
  const lay = plans.map(pl => ({ pl, ...layoutOf(pl.log, pl.h) })), D = Math.max(0, ...lay.map(l => l.D));
  if (!D) return null;
  const pos = [], nrm = [], uv = [], idx = [], mat = [], part = [];                // part — какая часть плана: номер плана · 4096 + номер части; у нарисованного мимо плана — часть, что стоит прямо над ним, −1 — над ним ничего (огонь: burnrings.js)
  let pk = -1;
  let mk = 0;                                                                     // как лежит штрих у части, которая строится (matClass)
  const sc = at.scale ?? 1, rot = at.rot ?? 0, cr = Math.cos(rot), sr = Math.sin(rot), pz = at.Z - D * sc / 2;
  const opaque = (x, y) => { if (!data) return true; x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < card.w && y < card.h && data[((card.v0 + y) * AS + card.u0 + x) * 4 + 3] >= minA; };
  // вершина: x, y — точки рисунка (y вниз), z — точки от лица; n — нормаль в тех же осях; t — точка рисунка, чья краска
  const vert = (x, y, z, n, t, back) => {
    const wx = (x - card.w / 2) * sc, wz = at.Z + z * sc - pz, ny = -n[1];
    pos.push(at.X + wx * cr + wz * sr, at.Y + (card.h - y) * sc, pz - wx * sr + wz * cr);
    nrm.push(n[0] * cr + n[2] * sr, ny, -n[0] * sr + n[2] * cr);
    uv.push((card.u0 + clamp(t[0], 0.01, card.w - 0.01)) / AS + (back === true ? REAR : back || 0), (card.v0 + clamp(t[1], 0.01, card.h - 0.01)) / AS);
    mat.push(mk); part.push(pk);
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c) => idx.push(a, b, c);
  const nOf = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
  // четырёхугольник a→b→c→d в точках (x, y, z); краска каждой вершины — t[i]; нормаль — наружу (out — точка снаружи не нужна: знак по подсказке)
  const quad = (P, T, hint, back = false) => {
    let n = nOf(P[0], P[1], P[2]); if (!Number.isFinite(n[0]) || Math.hypot(...n) < 0.5) n = nOf(P[0], P[2], P[3]);
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = [-n[0], -n[1], -n[2]];
    const i = P.map((p, k) => vert(p[0], p[1], p[2], n, T[k], back)); tri(i[0], i[1], i[2]); tri(i[0], i[2], i[3]);
  };
  // краска торца: вдоль края a→b, отступив внутрь; ищем отступ, при котором точки закрашены. Координата, постоянная по торцу
  // (у края лёжа — y, стоймя — x), встаёт в середину той точки листа, которую проверили (floor + 0,5): на границе точек листа
  // увеличение без сглаживания (NEAREST) каждый кадр заново выбирало бы одну из двух соседних — и торец «кипел» на ходу
  const mid = x => Math.floor(x) + 0.5;
  const edgeInk = (a, b, inx, iny, fill) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, tx = dx / L * Math.min(0.5, L / 2), ty = dy / L * Math.min(0.5, L / 2);
    for (const k of [1, 1.8, 2.8, 4]) {
      const A = [a[0] + inx * k + tx, a[1] + iny * k + ty], B = [b[0] + inx * k - tx, b[1] + iny * k - ty];
      let ok = 0; for (let s = 0; s <= 4; s++) if (opaque(A[0] + (B[0] - A[0]) * s / 4, A[1] + (B[1] - A[1]) * s / 4)) ok++;
      if (ok >= 4) {
        if (Math.abs(A[0] - B[0]) < 1e-3) A[0] = B[0] = mid((A[0] + B[0]) / 2);
        if (Math.abs(A[1] - B[1]) < 1e-3) A[1] = B[1] = mid((A[1] + B[1]) / 2);
        return [A, B];
      }
    }
    return fill ? [fill, fill] : null;
  };
  // закрашенная точка внутри части — запасная краска её торцов (в середине точки листа: по торцу она постоянна по обеим осям)
  const inkOf = (p, ox, oy) => { const cx = (p.x0 + p.x1) / 2 + ox, cy = (p.y0 + p.y1) / 2 + oy; for (let r = 0; r <= Math.max(p.w, p.h) / 2; r += 1) for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) if (inPoly(p.poly, cx + dx - ox, cy + dy - oy) && opaque(cx + dx, cy + dy)) return [mid(cx + dx), mid(cy + dy)]; return null; };
  // треугольники многоугольника (отрезанием ушей)
  const earcut = poly => {
    const P = poly.filter((q, i) => { const r = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > 1e-6; }), out = [], V = P.map((_, i) => i);
    let guard = 0;
    while (V.length > 3 && guard++ < 500) {
      let cut = false;
      for (let i = 0; i < V.length; i++) {
        const a = P[V[(i + V.length - 1) % V.length]], b = P[V[i]], c = P[V[(i + 1) % V.length]];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-9) continue;       // вогнутый или вырожденный угол
        if (V.some(v => { const q = P[v]; return q !== a && q !== b && q !== c && inPoly([a, b, c], q[0], q[1]); })) continue;
        out.push([a, b, c]); V.splice(i, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (V.length === 3) out.push([P[V[0]], P[V[1]], P[V[2]]]);
    return out;
  };
  let quads = 0;
  for (const [li, { pl, parts }] of lay.entries()) {
    const ox = pl.ox, oy = pl.oy, ground = pl.h - 1.5;
    const T = q => [q[0] + ox, q[1] + oy];                                       // точка плана → точка рисунка
    // призма: многоугольник poly (точки плана) от zf до zb; holes — прямоугольные ниши в лице (только у бруса)
    const prism = (p, poly, zf, zb) => {
      const fill = inkOf(p, ox, oy), skirt = p.y1 >= ground ? AV.SKIRT : 0;
      const Y = y => (skirt && y >= p.y1 - 1e-6 ? y + skirt : y);
      // лицо и изнанка
      const whole = earcut(poly), holed = p.niches && p.rect ? gridMinus(p, p.niches) : whole;
      for (const [z, back, faces] of [[zf, false, holed], [zb, true, whole]]) for (const f of faces) {
        const i = f.map(q => vert(q[0] + ox, q[1] + oy, z, [0, 0, back ? -1 : 1], T(q), back));
        if (i.length === 3) tri(i[0], i[1], i[2]); else { tri(i[0], i[1], i[2]); tri(i[0], i[2], i[3]); }
        quads++;
      }
      // торцы
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k], b = poly[(k + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
        if (L < 1e-6) continue;
        const nx = dy / L, ny = -dx / L;                                           // наружу (по часовой на экране)
        if (skirt && ny > 0.99) continue;                                          // подошва в земле не видна
        const ink = edgeInk(T(a), T(b), -nx, -ny, fill); if (!ink) continue;
        const A = [a[0] + ox, Y(a[1]) + oy], B = [b[0] + ox, Y(b[1]) + oy];
        quad([[A[0], A[1], zf], [B[0], B[1], zf], [B[0], B[1], zb], [A[0], A[1], zb]], [ink[0], ink[1], ink[1], ink[0]], [nx, ny, 0]); quads++;
      }
    };
    // лицо бруса без ниш: сетка по краям ниш
    const gridMinus = (p, niches) => {
      const xs = [...new Set([p.x0, p.x1, ...niches.flatMap(n => [clamp(n.x0, p.x0, p.x1), clamp(n.x1, p.x0, p.x1)])])].sort((a, b) => a - b);
      const ys = [...new Set([p.y0, p.y1, ...niches.flatMap(n => [clamp(n.y0, p.y0, p.y1), clamp(n.y1, p.y0, p.y1)])])].sort((a, b) => a - b), out = [];
      for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
        const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
        if (niches.some(n => cx > n.x0 && cx < n.x1 && cy > n.y0 && cy < n.y1)) continue;
        out.push([[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]]);
      }
      return out;
    };
    // ниша: дно — краской проёма, откосы — краской стены у края проёма
    const niche = p => {
      const w = p.wall, x0 = Math.max(p.x0, w.x0), x1 = Math.min(p.x1, w.x1), y0 = Math.max(p.y0, w.y0), y1 = Math.min(p.y1, w.y1), zf = w.zf, zn = p.zf;
      if (x1 - x0 < 0.5 || y1 - y0 < 0.5) return;
      const q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      quad(q.map(v => [v[0] + ox, v[1] + oy, zn]), q.map(T), [0, 0, 1]); quads++;
      mk = matMark(w.mat);                                                       // откосы — стена
      for (let k = 0; k < 4; k++) {
        const a = q[k], b = q[(k + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = dy / L, ny = -dx / L;   // наружу проёма — в стену
        const ink = edgeInk(T(a), T(b), nx, ny, null) || edgeInk(T(a), T(b), -nx, -ny, null); if (!ink) continue;
        quad([[a[0] + ox, a[1] + oy, zf], [b[0] + ox, b[1] + oy, zf], [b[0] + ox, b[1] + oy, zn], [a[0] + ox, a[1] + oy, zn]], [ink[0], ink[1], ink[1], ink[0]], [-nx, -ny, 0]); quads++;
      }
    };
    // усечённая пирамида по четырём углам лица (клин, трапеция): глубина у подошвы dB, у верха dT, середина zc
    const frustum = (p, zc, dB, dT) => {
      const [tl, tr, br, bl] = p.poly, fill = inkOf(p, ox, oy), skirt = p.y1 >= ground ? AV.SKIRT : 0;
      const F = (q, d, s) => [q[0] + ox, q[1] + oy + s, zc + d / 2], Bk = (q, d, s) => [q[0] + ox, q[1] + oy + s, zc - d / 2];
      const tlf = F(tl, dT, 0), trf = F(tr, dT, 0), brf = F(br, dB, skirt), blf = F(bl, dB, skirt), tlb = Bk(tl, dT, 0), trb = Bk(tr, dT, 0), brb = Bk(br, dB, skirt), blb = Bk(bl, dB, skirt);
      quad([tlf, trf, brf, blf], [T(tl), T(tr), T(br), T(bl)], [0, 0, 1]); quad([tlb, trb, brb, blb], [T(tl), T(tr), T(br), T(bl)], [0, 0, -1], true); quads += 2;
      const side = (a, b, af, bf, ab, bb, hint) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) return; const nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L, ink = edgeInk(T(a), T(b), -nx, -ny, fill); if (!ink) return; quad([af, bf, bb, ab], [ink[0], ink[1], ink[1], ink[0]], hint || [nx, ny, 0]); quads++; };
      side(tr, br, trf, brf, trb, brb); side(bl, tl, blf, tlf, blb, tlb);
      if (tr[0] - tl[0] > 0.5 && dT > 0.2) side(tl, tr, tlf, trf, tlb, trb, [0, -1, 0]);
      if (!skirt) side(br, bl, brf, blf, brb, blb, [0, 1, 0]);
    };
    // тело вращения: строки { y, xl, xr }; сечение — эллипс (по глубине — доля zk ширины)
    const latheOf = (p, rows, zc, zk) => {
      const N = AV.SEG, skirt = p.y1 >= ground ? AV.SKIRT : 0, R = rows.slice();
      if (skirt) { const l = R[R.length - 1]; R.push({ y: l.y + skirt, xl: l.xl, xr: l.xr, v: l.y - 0.5 }); }
      for (let i = 0; i + 1 < R.length; i++) {
        const a = R[i], b = R[i + 1], ca = (a.xl + a.xr) / 2, cb = (b.xl + b.xr) / 2, ra = (a.xr - a.xl) / 2, rb = (b.xr - b.xl) / 2;
        if (ra < 0.05 && rb < 0.05) continue;
        const slope = (rb - ra) / Math.max(b.y - a.y, 1e-6), va = clamp(a.v ?? a.y, p.y0 + 0.5, p.y1 - 0.5), vb = clamp(b.v ?? b.y, p.y0 + 0.5, p.y1 - 0.5);
        for (let j = 0; j < N; j++) {
          const t0 = (j / N) * 2 * Math.PI - Math.PI, t1 = ((j + 1) / N) * 2 * Math.PI - Math.PI, back = Math.cos((t0 + t1) / 2) < 0;
          const P = [[a, ca, ra, t0, va], [a, ca, ra, t1, va], [b, cb, rb, t1, vb], [b, cb, rb, t0, vb]].map(([r, c, rad, t, v]) => ({ p: [c + rad * Math.sin(t) + ox, r.y + oy, zc + rad * zk * Math.cos(t)], t: [c + (back ? -1 : 1) * rad * 0.92 * Math.sin(t) + ox, v + oy], n: [Math.sin(t), -slope, Math.cos(t)] }));
          const ids = P.map(q => { const l = Math.hypot(...q.n) || 1; return vert(q.p[0], q.p[1], q.p[2], [q.n[0] / l, q.n[1] / l, q.n[2] / l], q.t, back); });
          tri(ids[0], ids[1], ids[2]); tri(ids[0], ids[2], ids[3]); quads++;
        }
      }
      const top = R[0], rt = (top.xr - top.xl) / 2, ct = (top.xl + top.xr) / 2;                    // крышка сверху
      if (rt > 0.6) { const v = clamp(top.y + 0.7, p.y0 + 0.5, p.y1 - 0.5), c0 = vert(ct + ox, top.y + oy, zc, [0, -1, 0], [ct + ox, v + oy], false); for (let j = 0; j < N; j++) { const t0 = (j / N) * 2 * Math.PI, t1 = ((j + 1) / N) * 2 * Math.PI, mk = t => vert(ct + rt * Math.sin(t) + ox, top.y + oy, zc + rt * zk * Math.cos(t), [0, -1, 0], [ct + rt * 0.9 * Math.sin(t) + ox, v + oy], false); tri(c0, mk(t0), mk(t1)); } quads += N / 2; }
    };
    const rowsOf = p => {
      if (p.rows) return p.rows;
      const ys = [...new Set(p.poly.map(q => q[1]))].sort((a, b) => a - b), rows = [];
      for (const y of ys) { const s = span(p.poly, y === p.y1 ? y - 1e-4 : y === p.y0 ? y + 1e-4 : y); if (s) rows.push({ y, xl: s[0], xr: s[1] }); }
      return rows.length >= 2 ? rows : [{ y: p.y0, xl: p.x0, xr: p.x1 }, { y: p.y1, xl: p.x0, xr: p.x1 }];
    };
    for (const p of parts) {
      if (!p.kind || p.kind === 'skip' || p.op === 'clear') continue;
      mk = matMark(p.mat); pk = li * 4096 + p.i;
      if (p.kind === 'niche') { niche(p); continue; }
      if (p.kind === 'lathe') { latheOf(p, rowsOf(p), p.zc, p.op === 'round' ? 0.8 : 1); continue; }
      if ((p.kind === 'roof' || p.kind === 'tower') && p.quad && Math.abs(p.dB - p.dT) > 0.05) { frustum(p, p.zc, p.dB, p.dT); continue; }
      if (p.kind === 'recess') {                                                                    // отступившая стена: бока — краской того, что над проёмом
        const q = { ...p, poly: p.poly }; prism(q, p.poly, p.zf, p.zb); continue;
      }
      prism(p, p.poly, p.zf, p.zb);
    }
  }
  // что нарисовано мимо плана — тонким листом, строками закрашенных точек: на глубине той части, у которой нарисовано
  // (факел на уступе — у стены уступа, а не в воздухе перед подошвой). Лицо части — на той высоте, где рисунок её касается: башня кверху тоньше, труба по бокам дальше, чем посередине
  const faceZ = (q, px, py) => {
    if (q.kind === 'niche') return q.wall.zf;
    if ((q.kind === 'roof' || q.kind === 'tower') && q.quad && Math.abs(q.dB - q.dT) > 0.05) return q.zc + (q.dT + (q.dB - q.dT) * clamp((py - q.y0) / Math.max(q.y1 - q.y0, 1e-6), 0, 1)) / 2;
    if (q.kind === 'lathe') { const s = span(q.poly, clamp(py, q.y0 + 1e-3, q.y1 - 1e-3)); if (s) { const R = (s[1] - s[0]) / 2, dx = px - (s[0] + s[1]) / 2; return q.zc + (q.op === 'round' ? 0.8 : 1) * Math.sqrt(Math.max(0, R * R - dx * dx)); } }
    return q.zf;
  };
  const surfaceZ = (cx, cy, len) => {
    for (const r of [1.5, 3, 5]) for (const [dx, dy] of [[0, r], [-len / 2 - r, 0], [len / 2 + r, 0], [0, -r]]) for (const { pl, parts } of lay) {
      const px = cx + dx - pl.ox, py = cy + dy - pl.oy;
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; if (q.zf !== undefined && q.kind && q.kind !== 'skip' && q.op !== 'clear' && inPoly(q.poly, px, py)) return faceZ(q, px, py); }
    }
    return null;
  };
  // что стоит над точкой рисунка: самая низкая часть плана выше неё — её оно и держит
  // тонкая перекладина (траверса опоры, карниз в две точки) над нарисованным — не опора: провода под ней сгорают, а не висят чёрточками над пепелищем
  const over = (x, y) => { let best = -1, bot = -Infinity; lay.forEach(({ pl, parts }, li) => { for (const p of parts) if (p.kind && p.kind !== 'skip' && p.op !== 'clear' && p.op !== 'cut' && p.y1 - p.y0 > 3 && x >= p.x0 + pl.ox && x <= p.x1 + pl.ox && p.y1 + pl.oy <= y + 2 && p.y1 + pl.oy > bot) { bot = p.y1 + pl.oy; best = li * 4096 + p.i; } }); return best; };
  if (data) {
    mk = 0;
    const mask = new Uint8Array(card.w * card.h);
    for (const { pl, parts } of lay) for (const p of parts) {
      if (p.op === 'clear') continue;
      for (let y = Math.max(0, Math.floor(p.y0 + pl.oy)); y < Math.min(card.h, Math.ceil(p.y1 + pl.oy)); y++) { const s = span(p.poly, y + 0.5 - pl.oy); if (!s) continue; for (let x = Math.max(0, Math.round(s[0] + pl.ox)); x < Math.min(card.w, Math.round(s[1] + pl.ox)); x++) mask[y * card.w + x] = 1; }
    }
    // строки рисунка мимо плана; кто за что держится: рядом ничего нет — глубина та же, что у соседней строки, и так до самой опоры (провод — весь на глубине своей мачты,
    // обод колеса — на глубине спиц). Ни за что не держится и на земле не стоит — островок (LOOSE): висит сам, как пар
    const runs = [], at_ = new Int32Array(card.w * card.h).fill(-1); let low = 0; for (const { pl, parts } of lay) for (const p of parts) if (p.op !== 'clear') low = Math.max(low, p.y1 + pl.oy);
    for (let y = 0; y < card.h; y++) for (let x = 0; x < card.w;) {
      if (mask[y * card.w + x] || !opaque(x, y)) { x++; continue; }
      let e = x; while (e < card.w && !mask[y * card.w + e] && opaque(e, y)) e++;
      for (let i = x; i < e; i++) at_[y * card.w + i] = runs.length;
      runs.push({ x, e, y, z: surfaceZ((x + e) / 2, y + 0.5, e - x), held: y >= low - 4, air: lay.some(({ pl }) => pl.air && x >= pl.ox + pl.air[0] && e <= pl.ox + pl.air[2] && y >= pl.oy + pl.air[1] && y < pl.oy + pl.air[3]) }); x = e;
    }
    const near = (r, f) => { for (let y = Math.max(0, r.y - 1); y <= Math.min(card.h - 1, r.y + 1); y++) for (let x = Math.max(0, r.x - 1); x < Math.min(card.w, r.e + 1); x++) f(y * card.w + x); };
    const spread = (has, give) => { const Q = runs.filter(has); for (let j = 0; j < Q.length; j++) near(Q[j], n => { const r = runs[at_[n]]; if (r && !has(r)) { give(r, Q[j]); Q.push(r); } }); };
    for (const r of runs) near(r, n => { if (mask[n]) r.held = true; });
    spread(r => r.held, r => { r.held = true; }); spread(r => r.z !== null, (r, q) => { r.z = q.z; });
    for (const { x, e, y, z: zr, held, air } of runs) {
      const z0 = zr ?? 0; mk = held && !air ? 0 : LOOSE / 200; pk = over((x + e) / 2, y);
      for (const [z, back] of [[z0 + 0.35, 0], [z0 - 0.35, SHEET_BACK]]) quad([[x, y, z], [e, y, z], [e, y + 1, z], [x, y + 1, z]], [[x, y], [e, y], [e, y + 1], [x, y + 1]], [0, 0, back ? -1 : 1], back);
      quads++;
    }
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), uv: new Float32Array(uv), mat: new Float32Array(mat), part: new Int32Array(part), idx: new Uint32Array(idx), quads, depth: D * sc, D };
}
