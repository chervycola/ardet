// ЛЁД ДЛЯ КРИПТЫ (proto3d/q_ice.js, weave/QUALITY_2027-01-02.md): две глыбы на пороге, вода — вниз по ступеням; после огня — мокрое место
export default async function ({ test, ok, eq, near }) {
  const { Mesh } = await import('../proto3d/mesh.js'), F = await import('../proto3d/townfar.js'), Q = await import('../proto3d/q_ice.js'), B = await import('../proto3d/burn.js');
  const row = F.FAR_BUILDS.find(r => r[0] === 'crypt'), o = row[6], g = Object.assign(() => 0, { tone: 0.3 }), tris = m => m.i.length / 3, V = m => Array.from({ length: m.p.length / 3 }, (_, i) => m.p.slice(i * 3, i * 3 + 3)), mk = fn => { const m = new Mesh(); fn(m, g); ok(m.p.every(Number.isFinite) && !m.st.length, 'не число или лишний push'); return m; };
  const burning = (q, f) => () => { B.burnFlags(new URLSearchParams(q), true); try { f(); } finally { B.burnFlags(new URLSearchParams(''), true); } };

  test('лёд · глыбы на пороге, с краю: вход свободен, угольных слов не закрывают, тропы мимо портала не занимают; вес в мере', () => {
    const m = mk(Q.buildIce), A = V(m); ok(A.every(p => p[0] < -6.8), 'глыбы в проёме: ' + Math.max(...A.map(p => p[0])).toFixed(1)); const high = A.filter(p => p[0] > -18 && p[2] > 0); ok(Math.max(...high.map(p => p[1])) < 11, 'глыбы выше слов'); ok(A.every(p => p[2] < 4), 'на тропе'); ok(tris(m) < 900, 'граней ' + tris(m)); ok(Q.ICE_FEET[0][1] <= -8 && Q.ICE_FEET[0][3] < 4, 'упор в проёме или на тропе');
  });
  test('лёд · глыба светлая, рёбра тёмные: чёрный ящик льдом не читался; клещи держат верхнюю за бока', () => {
    const m = mk(Q.buildIce), at = (x0, x1, y0, y1) => { let s = 0, n = 0; for (let i = 0; i < m.i.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => m.p.slice(m.i[i + k] * 3, m.i[i + k] * 3 + 3)), x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3; if (x < x0 || x > x1 || y < y0 || y > y1) continue; const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), S = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; s += S * m.a[m.i[i] * 4]; n += S; } return s / n; }; for (const b of [Q.LOW, Q.TOP]) ok(at(b[0], b[1], b[4], b[5]) > 0.75, 'глыба тёмная: ' + at(b[0], b[1], b[4], b[5]).toFixed(2));
    const t = V(m).filter(p => p[1] > Q.TOP[5] + 0.6 && p[0] > -14); ok(t.length > 20 && Math.max(...t.map(p => p[1])) < 11, 'клещей над глыбой нет'); ok(V(m).some(p => p[0] < Q.TOP[0] - 0.1 && p[1] > 7 && p[1] < 9) && V(m).some(p => p[0] > Q.TOP[1] + 0.1 && p[1] > 7 && p[1] < 9), 'клещи не обняли глыбу');
  });
  test('лёд · вода идёт только вниз: с порога на пол проёма и по ступеням; кончается льдом', () => {
    for (let i = 1; i < Q.STREAM.length; i++) ok(Q.STREAM[i][1] < Q.STREAM[i - 1][1], 'ручей повернул назад'); ok(Q.STREAM.every(([x]) => Math.abs(x) < 10)); const A = V(mk(Q.buildWater)), at = z => Math.max(...A.filter(p => Math.abs(p[2] - z) < 1.6).map(p => p[1])); ok(at(1.4) > at(-2) && at(-2) > at(-13) && at(-13) > at(-19), 'вода не вниз');
  });
  test('лёд · капля срывается на толчке снизу — раз в шесть секунд, как дышит крипта; бирки качнутся и станут', () => {
    eq(Q.BEAT * 60, 360); eq(F.cryptBreath(0), 0); const tags = (t, E) => { const m = new Mesh(); Q.liveIce(m, t, { x: 0, z: 20, ...E }, g, {}); ok(m.p.every(Number.isFinite) && !m.st.length); return m; }, a = tags(360 * 5 + 20), b = tags(360 * 5 + 300); ok(tris(a) < 160); const d = V(a).slice(0, 40).reduce((s, p, i) => s + Math.hypot(p[0] - V(b)[i][0], p[1] - V(b)[i][1], p[2] - V(b)[i][2]), 0) / 40; ok(d > 0.08, 'бирки стоят: ' + d); eq(tags(0, { x: 400 }).count, 0);
  });
  test('лёд · после огня: на пороге мокро, клещи и бирки лежат; весь лёд внизу, на ступенях; капать нечему, упора нет', burning('burn=4', () => {
    const a = V(mk(Q.ashIce)), up = a.filter(p => p[0] > -18 && p[2] > 0); ok(up.length > 20 && Math.max(...up.map(p => p[1])) < 1.6, 'на пороге что-то стоит: ' + Math.max(...up.map(p => p[1]))); const low = a.filter(p => p[2] < -18); ok(low.length > 60 && low.every(p => p[1] < -7), 'льда внизу нет'); const G = Object.assign(() => 0, { tone: 0.3 }); row[1](new Mesh(), G, { live: true }); eq(G.ash, true); const m = new Mesh(); Q.liveIce(m, 900, { x: 0, z: 20 }, G, {}); eq(m.count, 0, 'капает:'); eq(o.feetOn(row[4].length - 1), false); eq(o.feetOn(0), true);
  }));
}
