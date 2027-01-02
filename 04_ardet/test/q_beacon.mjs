// ═══════════════════════════════════════
// КАЛАНЧА — ворота, сквозь которые идёт тропа, знаки по числу горящих частей, колокольчик (proto3d/q_beacon.js, q_signals.js). Чистым счётом: ни браузера, ни часов.
// Запуск — в общем наборе (test/proto3d.mjs)
// ═══════════════════════════════════════
export default async function (T) {
  const { test, ok, eq, near } = T, P = f => import(new URL('../' + f, import.meta.url)), { Mesh, C } = await P('proto3d/mesh.js'), Q = { ...await P('proto3d/q_signals.js'), ...await P('proto3d/q_beacon.js') }, W = await P('proto3d/world.js'), B = await P('proto3d/burn.js'), { BUILDS } = await P('proto3d/models.js'), { AIR, _air } = await P('proto3d/skyair.js'), { K, TW } = Q;
  const row = BUILDS.find(r => r[0] === 'folk_beacon'), l = W.locations.find(q => q.id === 'folk_beacon'), AT = [l.x + l.w / 2 + row[3][0], l.y + l.h + row[3][1]], h0 = W.heightAt(...AT), g = Object.assign((x, z) => (W.heightAt(AT[0] + x * K, AT[1] + z * K) - h0) / K, { tone: 0.3 });
  const fire = F => B.burnFlags(new URLSearchParams(F === null ? 'burn=0' : 'front=' + F), true), calm = f => () => { fire(null); Q.forget(); try { f(); } finally { B.burnFlags(new URLSearchParams(''), true); Q.forget(); } };
  const fine = m => { ok(m.p.every(Number.isFinite) && !m.st.length, 'не число или лишний pop'); return m; }, pts = m => { const L = []; for (let i = 0; i < m.p.length; i += 3) L.push([m.p[i] * K, m.p[i + 1] * K, m.p[i + 2] * K]); return L; };
  // странник в (x, z) от середины места, в мерах мира; fx, fz — куда смотрит
  const E = (x, z, o = {}) => ({ x: x / K, y: 21 / K, z: z / K, fx: -x, fz: TW.Z - z, vel: 0, wind: 0.2, wx: 0.2, phase: 0.3, sky: {}, calm: false, due: Infinity, ...o });

  test('каланча · тропа к кресту идёт сквозь башню: в воротах на высоте человека пусто, упоры — по сторонам', calm(() => {
    const p = pts(fine(Q.buildBeacon(new Mesh(), g, { live: true }))); ok(!p.some(([x, y, z]) => Math.abs(x) < 11 && y > 1.5 && y < 28 && z < 2 && z > -44), 'в проходе что-то стоит'); ok(p.some(([x, y]) => Math.abs(x) > 15 && Math.abs(x) < 21 && y > 10 && y < 20), 'стен нет');
    const road = W.arteryLines.find(q => q.id === 'road:town-cross').pts.map(q => [(q.x - AT[0]) / K, (q.y - AT[1]) / K]), inside = []; for (let i = 0; i + 1 < road.length; i++) for (let u = 0; u < 1; u += 0.05) inside.push([0, 1].map(j => road[i][j] * (1 - u) + road[i + 1][j] * u)); const through = inside.filter(([x, z]) => z < 0.5 && z > -12.5 && Math.abs(x) < 8);
    ok(through.length > 3, 'тропа идёт мимо'); for (const [x, z] of through) for (const [x0, x1, z0, z1] of Q.WALLS) ok(x < x0 - 0.5 || x > x1 + 0.5 || z < z0 || z > z1, `тропа упёрлась: ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }));
  test('каланча · знаки: первые четыре части — как у Гиляровского, дальше крест за четыре; у каждой части свой; сбор всех — только когда горит всё', () => {
    eq([1, 2, 3, 4].map(n => Q.code(n)).map(c => [c.balls, c.crosses]), [[1, 0], [2, 0], [3, 0], [4, 0]]); eq([5, 6].map(n => Q.code(n)).map(c => [c.balls, c.crosses]), [[1, 1], [2, 1]], 'шар и крест, два шара и крест:'); const all = Array.from({ length: 10 }, (_, i) => Q.code(i + 1)); eq(new Set(all.map(c => c.balls + '/' + c.crosses)).size, 10, 'одинаковые знаки:'); eq(all.map(c => c.all).indexOf(true), 9); eq([Q.code(0).balls, Q.code(0).crosses, Q.code(0).all], [0, 0, false]);
    eq(Q.partsAt(B.F_MIN - 1), 0, 'горит костёр, а знак поднят:'); let was = 0; for (let F = B.F_MIN + 40; F < 9600; F += 40) { const n = Q.partsAt(F); ok(n >= was && n - was <= 1, `через знак: ${was} → ${n}`); was = n; } eq(was, 10, 'до конца не дошли:');
  });
  test('каланча · горит один костёр — мачта пуста; огонь вышел — шар поднимается на глазах, а под сводом крюк пуст', calm(() => {
    const top = (F, e, n = 1) => { fire(F); let m; for (let i = 0; i < n; i++) { m = new Mesh(); Q.liveSign(m, 600 + i * 6, e, g, {}); } return fine(m); }, hook = (F, e) => { fire(F); const m = new Mesh(); Q.liveStore(m, 600, e, g); return m.count; }, e = E(60, 150, { due: 100 });
    eq(top(null, E(60, 150)).count, 0, 'без пожара на мачте что-то висит:'); ok(hook(null, E(60, 150)) > 20, 'крюк пуст до пожара'); Q.forget(); eq(Q.hoist(0, 0, false), 1); const F = B.F_MIN + 60; eq(hook(F, e), 0, 'шар и на крюке, и на мачте:');
    const y = m => Math.max(...pts(m).map(p => p[1])); fire(null); Q.liveSign(new Mesh(), 0, E(60, 150), g, {}); fire(F); eq([Q.hoist(1, 10, false), Q.hoist(1, 10, true), Q.hoist(1, 30, true)], [0, 0, 1], 'поднялся без зрителя или не поднялся:'); ok(y(top(F, e)) > TW.YARD - 20, 'не на мачте');
    ok(Q.looksAt({ x: 0, z: 100, fx: 0, fz: -1 }, 0, 0) && !Q.looksAt({ x: 0, z: 100, fx: 0, fz: 1 }, 0, 0), 'смотрит не туда');
  }));
  test('каланча · прожектор, наклон башни и Маячник: свет — к костру, он спиной к тропе, рукоять — в руке', calm(() => {
    const fx = 11775.5 - AT[0], fz = 11642 - AT[1], r = Math.hypot(fx, fz), d = [Math.sin(Q.IN), Math.cos(Q.IN)]; ok((d[0] * fx + d[1] * fz) / r > 0.99, 'светит не внутрь'); ok((TW.LEAN[0] * fx + TW.LEAN[1] * fz) / r / Math.hypot(...TW.LEAN) > 0.95, 'башня подалась не туда');
    const at = Q.KEEPER.at.map(v => v * K), ax = [TW.LEAN[0] * TW.DECK, TW.Z + TW.LEAN[1] * TW.DECK], from = Math.hypot(at[0] - ax[0], at[2] - ax[1]); ok(from > TW.CAB + 4 && from < TW.A3 - 2, 'он не на балконе: ' + from.toFixed(1)); near(at[1], TW.DECK, 0.5); const m = new Mesh(); Q.liveLamp(m, 0, E(60, 150), g, {}); const hand = Math.min(...pts(fine(m)).map(p => Math.hypot(p[0] - at[0], p[2] - at[2]))); ok(hand > 1.5 && hand < 5, 'рукоять от него в ' + hand.toFixed(1)); const look = [Math.sin(Q.KEEPER.yaw), Math.cos(Q.KEEPER.yaw)]; ok(look[1] < 0.2, 'обернулся к тропе');
  }));
  test('каланча · колокольчик звенит от ветра и капли, а не на приход: в штиль молчит, сколько ни ходи мимо; сильнее дует — чаще; не по сетке', calm(() => {
    const run = (sec, wind, rain = 0, z = () => 30) => { const mem = {}, L = []; Object.assign(AIR, _air, { rain }); try { for (let t = 1; t < sec; t += 0.1) { const was = mem.ring; Q.liveBell(new Mesh(), t * 60, E(0, z(t), { seam: true, wind }), g, mem); if (mem.ring !== was) L.push([mem.ring, !!mem.pull]); } } finally { Object.assign(AIR, _air); } return L; };
    eq(run(400, 0.1, 0, t => (Math.floor(t / 9) % 2 ? 24 : 120)).length, 0, 'подошёл — и звякнул:'); const a = run(900, 0.24), b = run(900, 0.7), c = run(900, 0.1, 0.8); ok(a.length > 8 && b.length > 1.4 * a.length && b.length < 900 / 12, `ветер: ${a.length} и ${b.length}`); ok(b.every(q => q[1]), 'ветер, а проволока стоит'); ok(c.length > 8 && c.every(q => !q[1]), 'капля: ' + c.length);
    const gaps = b.slice(1).map((q, i) => (q[0] - b[i][0]).toFixed(1)); ok(new Set(gaps).size > 0.8 * gaps.length, 'метроном: ' + gaps.slice(0, 8));
  }));
  test('каланча · шары под сводом: блик — на нижней половине, её не закрывает арка, и к тем воротам, у которых шар висит', calm(() => {
    const serp = z0 => { const m = new Mesh(); Q.buildBeacon(m, g, { live: true }); const L = pts(m).filter((p, i) => Math.abs(m.a[i * 4 + 1] - C.BONE) < 0.01 && p[1] > 30 && p[1] < 46 && Math.abs(p[2] - TW.Z - z0) < 6.5 && Math.abs(p[0]) < 16); return L; };
    Q.liveStore(new Mesh(), 0, E(0, 90), g); for (const [z0, s, n] of [[12, 1, 2], [-12, -1, 1]]) { const L = serp(z0); ok(L.length >= 24 * n, `у ворот ${z0}: точек блика ${L.length}`); for (const p of L) { ok(p[1] < 41, 'блик под самой аркой: ' + p[1].toFixed(1)); ok((p[2] - TW.Z - z0) * s > 0.5, 'блик отвернулся от ворот: ' + ((p[2] - TW.Z - z0) * s).toFixed(1)); } }
    const m = new Mesh(); Q.liveStore(m, 0, E(0, 90), g); ok(pts(m).some((p, i) => Math.abs(m.a[i * 4 + 1] - C.BONE) < 0.01 && p[1] < 39 && p[2] > TW.Z + 14), 'первый шар — без блика');
  }));
  test('каланча · в огне проволока и фалы уходят по своему верху, а не по середине: над сгоревшим балконом ничего не висит', () => { for (const f of [Q.liveRopes, Q.liveBell, Q.liveSign]) eq(f.top, true, f.name + ':'); eq(Q.liveLamp.top, undefined, 'прожектор стоит на балконе:'); });
  test('каланча · встал под сводом, поднял голову — окна идут вверх по лестнице, одно выше другого', calm(() => {
    const m = new Mesh(); Q.liveShaft(m, 0, E(0, TW.Z)); fine(m); const by = new Map(); for (const p of pts(m)) { const a = Math.round(Math.atan2(p[0] - TW.LEAN[0] * p[1], p[2] - TW.Z - TW.LEAN[1] * p[1]) / (Math.PI / 4)); void a; by.set(Math.round(p[1]), 1); } const ys = [...by.keys()].sort((a, b) => a - b); ok(m.count > 40 && ys[0] < 90 && ys[ys.length - 1] > 170, 'окна не по всей башне'); const out = new Mesh(); Q.liveShaft(out, 0, E(0, 200)); eq(out.count, 0, 'снаружи окна белые:'); const n = new Mesh(); Q.liveShaft(n, 0, E(0, TW.Z, { phase: 0.75 })); eq(n.count, 0, 'ночью светло:');
  }));
  test('каланча · в числах: неподвижное, близкое и живое — в мере, без дыр; снаружи ни свечи', calm(() => {
    const m = fine(Q.buildBeacon(new Mesh(), g, { live: true })), c = fine(Q.closeBeacon(new Mesh(), g)); ok(m.count < 5000 && c.count < 3000, `стоит ${m.count}, вблизи ${c.count}`); for (let i = 1; i < m.a.length; i += 4) ok(Math.abs(m.a[i] - C.CANDLE) > 0.02, 'свеча в неподвижном');
    for (const [x, z, top, o] of [[10, 40, 900], [0, TW.Z, 900], [60, 140, 900, { phase: 0.75 }], [100, 230, 250], [200, 560, 250], [200, 560, 330, { phase: 0.75 }]]) { const v = new Mesh(), mem = {}; let most = 0; for (let t = 0; t < 900; t += 37) { v.clear(); Q.liveBeacon(v, t, E(x, z, { seam: true, ...o }), g, mem); most = Math.max(most, v.count); } fine(v); ok(most <= top, `живое в ${Math.hypot(x, z).toFixed(0)}: ${most}`); }
  }));
}
