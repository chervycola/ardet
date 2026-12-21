// ═══════════════════════════════════════
// НАБРОСОК СЕТИ v2 — только для пробы рисовки карты (слово автора 21.12: «сейчас слишком простая дорога, усложни, добавь
// пасхалок. возможно, можно попробовать изменить рисовку / добавь развилок и неровное кольцо между крайними пунктами»).
// Это не сеть, а грубый набросок, чтобы рисовать варианты на одном и том же: звезда этапа 0 (cart.js) плюс
//   кольцо  — неровное, через пять дальних станций по пеленгу (запад → север → равнина → восток → юг → запад): в полярной
//             мере от узла, радиус от станции к станции с выгибом и мелкой волной; огня не касается;
//   отводы  — три, каждый со стрелкой на развилке: с западной трубы — к гауптвахте под Пропастью (план §4.2, «Позже»), с северной —
//             к островной обсерватории 4·С (там же, «средние места»), с кольца — к Останкинской башне 8·Р (там же).
// Ездить по наброску нельзя: вагонетка ходит по звезде. Точную сеть даёт другой исполнитель — заменить одной функцией: карта
// (cartmap.js) берёт отсюда только { lines, forks, stations } в мерах карты мира. Чистый модуль.
// ═══════════════════════════════════════
import { townDist, RINGS_D } from '../src/world/disc.js';
import { footOf } from './cart.js';

const fr = x => x - Math.floor(x);
const h2 = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
// выгиб отрезков кольца (доля радиуса; плюс — наружу): кольцо неровное — у каждого перегона свой
const BULGE = { WN: 0.07, NP: -0.06, PE: 0.03, ES: -0.09, SW: 0.05 };
// отводы: откуда (труба и ед. от узла или кольцо и пеленг), куда (место мира)
const BRANCHES = [
  { id: 'pit', from: { tube: 'W', s: 2550 } },              // гауптвахта под Пропастью: в 1048 ед. от западной трубы
  { id: 'ar_56', from: { tube: 'N', s: 5200 } },            // островная обсерватория, 4·С
  { id: 'ar_141', from: { ring: -63 } },                     // Останкинская башня, 8·Р — с кольца, между мачтой и срезом U4
];

export function sketchNet(net, locs) {
  const hub = net.hub, ends = net.mouths.map(k => ({ k, tb: net.tubes[k] })).sort((a, b) => a.tb.bearing - b.tb.bearing);
  const lines = [], forks = [], stations = [], ringPts = [];
  const polar = (a, r) => ({ x: hub.x + Math.cos(a) * r, y: hub.y + Math.sin(a) * r });
  // кольцо: перегон за перегоном по пеленгу; в огонь не заходит (радиус поджат, пока точка в 300 ед. от огня)
  for (let i = 0; i < ends.length; i++) {
    const A = ends[i], B = ends[(i + 1) % ends.length], key = A.k + B.k, bulge = BULGE[key] || 0;
    let a0 = A.tb.bearing * Math.PI / 180, a1 = B.tb.bearing * Math.PI / 180; if (a1 <= a0) a1 += 2 * Math.PI;
    const r0 = A.tb.L, r1 = B.tb.L, n = 40, pts = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n, s = t * t * (3 - 2 * t), a = a0 + (a1 - a0) * t;
      let r = r0 + (r1 - r0) * s;
      r *= 1 + bulge * Math.sin(Math.PI * t) + 0.012 * Math.sin(Math.PI * t) * Math.sin(t * 17 + i * 2.3) + 0.008 * Math.sin(Math.PI * t) * Math.sin(t * 41 + i);
      let p = polar(a, r);
      for (let k = 0; k < 40 && townDist(p.x, p.y) > RINGS_D - 300; k++) { r -= 60; p = polar(a, r); }
      pts.push(p);
    }
    lines.push({ id: 'ring:' + key, kind: 'ring', pts, need: [A.tb.stations[A.tb.stations.length - 1].id, B.tb.stations[B.tb.stations.length - 1].id] });
    ringPts.push(...pts);
  }
  // отводы: от развилки к месту — дугой (выгиб наружу от прямой), стрелка — на развилке
  for (const B of BRANCHES) {
    const l = locs.find(q => q.id === B.id); if (!l) continue;
    const to = footOf(l);
    let at;
    if (B.from.tube) { const tb = net.tubes[B.from.tube]; at = { x: tb.a.x + tb.ux * B.from.s, y: tb.a.y + tb.uy * B.from.s, on: 'tube:' + B.from.tube }; }
    else {
      const want = B.from.ring * Math.PI / 180;
      let best = null, bd = Infinity;
      for (const p of ringPts) { const d = Math.abs(Math.atan2(Math.sin(Math.atan2(p.y - hub.y, p.x - hub.x) - want), Math.cos(Math.atan2(p.y - hub.y, p.x - hub.x) - want))); if (d < bd) { bd = d; best = p; } }
      at = { x: best.x, y: best.y, on: 'ring' };
    }
    const dx = to.x - at.x, dy = to.y - at.y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, side = h2(L, 7) < 0.5 ? 1 : -1, pts = [];
    for (let j = 0; j <= 24; j++) { const t = j / 24, b = side * 0.12 * L * Math.sin(Math.PI * t) * (0.8 + 0.2 * Math.sin(t * 9)); pts.push({ x: at.x + dx * t + nx * b, y: at.y + dy * t + ny * b }); }
    lines.push({ id: 'branch:' + B.id, kind: 'branch', pts, need: [B.id] });
    forks.push({ x: at.x, y: at.y, on: at.on, line: 'branch:' + B.id });
    stations.push({ id: l.id, x: to.x, y: to.y, place: to, end: true, line: 'branch:' + B.id, name: l.name || '' });
  }
  return { lines, forks, stations };
}
