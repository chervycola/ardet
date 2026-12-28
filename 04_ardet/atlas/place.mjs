// ═══════════════════════════════════════
// АТЛАС МИРА · куда поставить вещь. Ничего не пишет. Запуск из 04_ardet:
//   node atlas/place.mjs                       — где у пяти дорог пусто: сколько вещей рядом и самый длинный пустой отрезок, кольцо за кольцом
//   node atlas/place.mjs east 6                — дорога стороны в кольце и всё, что вдоль неё стоит (доля пути, далеко ли от дороги)
//   node atlas/place.mjs near ar_0 400         — соседи места или точки x,y и ближняя дорога
// ═══════════════════════════════════════
import { ROOT } from './collect.mjs';
process.env.NODE_NO_WARNINGS = '1'; await import(ROOT + '/hunt/sheet/env.mjs');
const W = await import(ROOT + '/proto3d/world.js'), { PATH_THINGS } = await import(ROOT + '/proto3d/pathways.js'), D = W.D, SIDES = ['south', 'north', 'east', 'west', 'plain'], R0 = Math.round;
const [, , a, b, far] = process.argv, L = [...W.locations, ...PATH_THINGS].filter(l => Number.isFinite(l.x)), pt = l => [l.x + l.w / 2, l.y + l.h], road = s => W.arteryLines.find(l => l.id === 'road:' + s).pts, name = l => (l.name || '(молчит)').slice(0, 60) + (l.archDraw ? ` · ПОСТРОЙКА ${l.w}×${l.h}` : '');
if (a === 'near') {
  const l = L.find(q => q.id === b || q.streetKey === b), [x, y] = l ? pt(l) : String(b).split(',').map(Number); if (!Number.isFinite(x) || !Number.isFinite(y)) { console.log('нет такого места: ' + b); process.exit(1); }
  console.log((l ? l.id + ' · ' + name(l) + ' · ' : '') + `${R0(x)},${R0(y)} · кольцо ${D.ringAt(x, y)}`); for (const [d, q] of L.filter(q => q !== l).map(q => [Math.hypot(pt(q)[0] - x, pt(q)[1] - y), q]).filter(q => q[0] < +(far || 420)).sort((p, q) => p[0] - q[0]).slice(0, 18)) console.log(`   ${R0(d)}  ${q.id} · ${name(q)} · ${pt(q).map(R0).join(',')}`);
  let best = [1e9]; for (const r of W.arteryLines) for (const p of r.pts) { const d = Math.hypot(p.x - x, p.y - y); if (d < best[0]) best = [d, r.id, p.x, p.y]; } console.log(`ближняя дорога: ${best[1]}, ${R0(best[0])} до ${R0(best[2])},${R0(best[3])}`);
} else if (SIDES.includes(a) && b) {
  const P = road(a).filter(p => D.ringAt(p.x, p.y) === +b); if (!P.length) { console.log('дорога сюда не заходит'); process.exit(1); } console.log(`дорога ${a} в кольце ${b}: от ${R0(P[0].x)},${R0(P[0].y)} до ${R0(P[P.length - 1].x)},${R0(P[P.length - 1].y)}`);
  const near = L.map(l => { const [x, y] = pt(l); if (D.ringAt(x, y) !== +b) return null; let d = 1e9, i = 0; P.forEach((p, k) => { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; i = k; } }); return d < 700 ? [i / P.length, d, l, x, y] : null; }).filter(Boolean).sort((p, q) => p[0] - q[0]); for (const [f, d, l, x, y] of near) console.log(`   ${f.toFixed(2)} пути · ${R0(d)} от дороги · ${l.id} · ${name(l)} · ${R0(x)},${R0(y)}`);
} else {
  const T = [...W.thingsIn(-1000, -1000, 26000, 24000).filter(t => t.kind !== 'дерево' && t.kind !== 'ткань' && t.kind !== 'линия неба').map(t => [t.ax, t.gy]), ...PATH_THINGS.map(pt)];
  for (const s of SIDES.filter(q => !a || q === a)) { console.log(s); for (let r = 1; r <= 9; r++) { const Q = road(s).filter(p => D.ringAt(p.x, p.y) === r); if (!Q.length) continue; const N = T.filter(([x, y]) => D.ringAt(x, y) === r && Q.some(p => Math.hypot(p.x - x, p.y - y) < 260)); let best = 0, at = null, len = 0, from = null; for (let i = 1; i < Q.length; i++) { if (N.some(([x, y]) => Math.hypot(Q[i].x - x, Q[i].y - y) < 170)) { len = 0; from = null; continue; } if (!from) from = Q[i]; len += Math.hypot(Q[i].x - Q[i - 1].x, Q[i].y - Q[i - 1].y); if (len > best) { best = len; at = [from, Q[i]]; } } console.log(`   кольцо ${r}: вещей ${N.length}, пусто ${R0(best)}` + (best > 300 && at ? ` от ${R0(at[0].x)},${R0(at[0].y)} до ${R0(at[1].x)},${R0(at[1].y)}` : '')); } }
}
process.exit(0);
