// ГНЕЗДО ВОРОНА после обхода «на качество» (proto3d/q_raven.js, weave/QUALITY_2027-01-02.md): сложено из шипов от птиц
export default async function ({ test, ok, eq, near }) {
  const Q = await import('../proto3d/q_raven.js'), { Mesh } = await import('../proto3d/mesh.js'), F = await import('../proto3d/townfar.js'), RW = await import('../proto3d/ruin_west.js');
  const row = F.FAR_BUILDS.find(r => r[0] === 'raven'), o = row[6], g = Object.assign(() => 0, { tone: 0.3 }), tris = m => m.i.length / 3, V = m => Array.from({ length: m.p.length / 3 }, (_, i) => m.p.slice(i * 3, i * 3 + 3)), mk = fn => { const m = new Mesh(); fn(m, g); ok(m.p.every(Number.isFinite) && !m.st.length, 'не число или лишний push'); return m; };

  const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), az = p => Math.atan2(p[0], p[2]);
  test('гнездо · шипы наружу со всех сторон, а вокруг птицы над кромкой чисто: стоит силуэтом; вес в мере', () => {
    const n = mk(Q.buildNest), P = V(n), high = a => P.some(p => p[1] > 37.4 && Math.hypot(p[0], p[2]) > 15 && off(az(p), a) < 0.2); ok(tris(n) < 3400, 'граней ' + tris(n)); const bare = [], sharp = []; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, d = off(a, Q.PERCH.A); if (d < Q.PERCH.HALF - 0.2) bare.push(high(a)); else if (d > Q.PERCH.HALF + 0.2) sharp.push(high(a)); } ok(bare.length >= 2 && bare.every(q => !q), 'птица в иглах: ' + bare); ok(sharp.length >= 10 && sharp.every(Boolean), 'сторона без игл: ' + sharp);
    const bird = mk((m, h) => row[6].live(m, 100, { x: 0, z: 60, wind: 0, wx: 0 }, h, {})), B = V(bird).filter(p => p[1] > 40); ok(B.length > 20 && B.every(p => off(az(p), Q.PERCH.A) < Q.PERCH.HALF - 0.2), 'птица сидит не там, где выдраны иглы'); ok(Math.max(...P.map(p => p[1])) > 40, 'над кромкой игл нет'); ok(tris(mk((m, h) => row[1](m, h, { live: true }))) < 5600);
  });
  test('гнездо · игла не сходит на нет: тоньше точки она рассыпалась бы крапом на ходу; у корней лежит одна целая полоса, иглами вверх', () => {
    const n = mk(Q.buildNest), P = V(n); let min = 1e9, all = 0; for (let i = 0; i + 5 < n.i.length; i += 3) { const [a, b, c, a2, c2, d] = n.i.slice(i, i + 6); if (a !== a2 || c !== c2 || b !== a + 1 || d !== a + 3 || n.a[a * 4] < 0.85) continue; const L = (p, q) => Math.hypot(...P[p].map((v, k) => v - P[q][k])), w = Math.min(L(a, b), L(c, d)), h = Math.max(L(b, c), L(d, a)); if (h > 2.4) { all++; min = Math.min(min, w); } } ok(all > 120 && all < 260, 'игл ' + all); ok(min > 0.07, 'остриё ' + min.toFixed(3));
    const q = mk(o.close.build), S = Q.SPARE, c = Math.cos(S.YAW), s = Math.sin(S.YAW), own = V(q).map(([x, y, z]) => [(x - S.X) * c - (z - S.Z) * s, y, (x - S.X) * s + (z - S.Z) * c]), up = own.filter(p => p[1] > 1.6 && Math.abs(p[0]) < S.L / 2 + 0.3 && Math.abs(p[2]) < 2.2); ok(up.length >= 42, 'игл вверх: ' + up.length / 2); ok(own.filter(p => p[1] < 0.4 && Math.abs(Math.abs(p[0]) - S.L / 2) < 0.01 && Math.abs(p[2]) < 0.51).length >= 8, 'планка не цела'); ok(tris(q) < 300);
  });
  test('гнездо · лента шуршит не по метроному: в среднем раз в девять секунд, а промежутки разные', () => {
    const t = Array.from({ length: 60 }, (_, n) => Q.rustleAt(n)), d = t.slice(1).map((v, i) => v - t[i]); ok(d.every(v => v > 0.6 * Q.TAPE.EVERY && v < 1.4 * Q.TAPE.EVERY), 'промежуток: ' + Math.min(...d)); near((t[59] - t[0]) / 59, Q.TAPE.EVERY, 0.1); ok(Math.max(...d) - Math.min(...d) > 3, 'ровно');
  });
  test('гнездо · планки лежат на боку чаши, а не внутри: видны и снизу', () => {
    const n = mk(Q.buildNest), P = V(n), low = P.filter(p => p[1] > 28 && p[1] < 30 && Math.hypot(p[0], p[2]) > 11.4); ok(low.length > 120, 'внизу пусто: ' + low.length);
  });
  test('гнездо · лента: в штиль свисает, на ветру тянется в его сторону, перед чашей, а не сквозь неё', () => {
    const at = E => { const m = new Mesh(); Q.liveTape(m, 900, { x: 0, z: 40, ...E }, g, {}); return V(m); }, calm = at({ wx: 0, wind: 0 }), east = at({ wx: 0.4, wind: 0.5 }), west = at({ wx: -0.4, wind: 0.5 }); ok(Math.min(...calm.map(p => p[1])) < 20, 'в штиль не свисает'); ok(Math.max(...east.map(p => p[0])) > 20 && Math.min(...west.map(p => p[0])) < -18, 'не по ветру'); for (const L of [calm, east, west]) ok(L.every(p => Math.hypot(p[0], p[2]) > 14.5 || p[1] < 27.5), 'лента внутри чаши');
  });
  test('гнездо · огонь: ветки сгорели, шипы целы — на упавшем гнезде те же иглы', () => {
    const r = RW.RUIN_WEST.find(q => q[0] === 'raven'), a = mk(r[1]), b = mk((m, h) => Q.fallenSpikes(m, () => 17, 17, 0, 10)); ok(tris(b) > 400 && tris(b) < 1000, 'шипов ' + tris(b)); ok(tris(a) > tris(b) + 500 && tris(a) < 5200, 'развалина ' + tris(a));
  });
}
