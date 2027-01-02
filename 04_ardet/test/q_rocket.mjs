// РАКЕТА, ОБРАТНАЯ СТОРОНА (proto3d/q_rocket.js, weave/QUALITY_2027-01-02.md): спереди — ракета, сзади — живут
export default async function ({ test, ok, eq, near }) {
  const Q = await import('../proto3d/q_rocket.js'), { Mesh } = await import('../proto3d/mesh.js'), F = await import('../proto3d/townroad_b.js'), W = await import('../proto3d/world.js');
  const row = Object.values(F).find(v => Array.isArray(v) && Array.isArray(v[0]) && v.some(r => r[0] === 'rocket')).find(r => r[0] === 'rocket'), o = row[6], g = Object.assign(() => 0, { tone: 0.3 }), tris = m => m.i.length / 3, V = m => Array.from({ length: m.p.length / 3 }, (_, i) => m.p.slice(i * 3, i * 3 + 3)), mk = fn => { const m = new Mesh(); fn(m, g); ok(m.p.every(Number.isFinite) && !m.st.length, 'не число или лишний push'); return m; };

  test('ракета · фанера обнимает только лицо: спереди корпус цел, сзади открыто; вес в мере', () => {
    const m = mk(q => Q.shield(q, [[5, 8], [5, 42]], 10, { tone: 0.3, code: 0, emis: 0 }, { tone: 0.6, code: 0, emis: 0 })), P = V(m); ok(Math.max(...P.map(p => p[2])) > 4.9 && Math.min(...P.map(p => p[2])) > -1.2, 'фанера зашла за спину'); ok(Math.min(...P.map(p => Math.hypot(p[0], p[2]))) < 4.8 && Math.max(...P.map(p => Math.hypot(p[0], p[2]))) > 4.95, 'лист без толщины'); const all = mk((q, h) => row[1](q, h, { live: true })); ok(tris(all) < 4600, 'граней ' + tris(all));
  });
  test('ракета · по списку сорок один: столько звонков, у каждого бумажка с чёрточками, слов нет', () => {
    eq(Q.BELLS, 41); ok(W.locations.find(l => l.id === 'rocket').look.includes('сорок один')); const n = mk(o.close.build); ok(tris(n) < 2600, 'вблизи ' + tris(n)); eq(Q.FLOORS.length, 5); ok(Q.FLOORS.every((y, i) => !i || y - Q.FLOORS[i - 1] > 6.5), 'ярус ниже человека'); eq(row[4].length, 5, 'упоры: ракета, табличка, подпорки, доска:');
  });
  test('ракета · издали сзади — крупное, мелочь ярусов — вблизи: в неподвижном нет граней мельче двух ладоней', () => {
    const far = mk(Q.buildHome), near_ = mk(o.close.build), P = V(far), size = m => { const B = new Map(); for (let i = 0; i < m.p.length / 3; i++) { const k = m.a[i * 4 + 2], b = B.get(k) || [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (let c = 0; c < 3; c++) { b[c * 2] = Math.min(b[c * 2], m.p[i * 3 + c]); b[c * 2 + 1] = Math.max(b[c * 2 + 1], m.p[i * 3 + c]); } B.set(k, b); } return [...B.values()].map(b => Math.max(b[1] - b[0], b[3] - b[2], b[5] - b[4])); }; ok(tris(far) < 900, 'ярусы издали: ' + tris(far)); ok(tris(near_) > tris(far), 'вблизи пусто'); ok(size(far).every(d => d > 0.65), 'мелочь издали: ' + Math.min(...size(far)).toFixed(2)); ok(o.close.r <= 125 && o.close.r >= 100, 'мелочь появляется за ' + o.close.r); ok(P.some(p => p[1] > 29.8 && p[0] > 6.5), 'труба ушла');
  });
  test('ракета · ложка не метроном: в среднем раз в четырнадцать секунд; съевшему хлеб бельё собирают и с дороги', () => {
    const t = Array.from({ length: 60 }, (_, n) => Q.spoonAt(n)), d = t.slice(1).map((v, i) => v - t[i]); ok(d.every(v => v > 9 && v < 19), 'промежуток: ' + Math.min(...d)); near((t[59] - t[0]) / 59, 14, 0.15); ok(Math.max(...d) - Math.min(...d) > 4, 'ровно');
    const at = E => { const m = new Mesh(); o.live(m, 905, { x: 0, y: 7, z: 27, wx: 0.1, wind: 0.2, ...E }, g, {}); return tris(m); }; ok(at({ rest: true }) > at({}) + 60, 'призрак без белья: ' + at({ rest: true }));
  });
  test('ракета · бельё днём белое, на просвет неба, ночью своего света у него нет', () => {
    const lit = E => { const m = new Mesh(); Q.liveHome(m, 905, { x: 0, y: 7, z: -24, wx: 0.1, wind: 0.2, ...E }, {}); return Math.max(...Array.from({ length: m.a.length / 4 }, (_, i) => i).filter(i => m.a[i * 4 + 1] === 0 && m.p[i * 3 + 1] < 24).map(i => m.a[i * 4 + 3])); }; ok(lit({ az: 2.2, el: 0.8 }) > 0.2, 'днём бельё в тени: ' + lit({ az: 2.2, el: 0.8 })); eq(lit({ az: null, el: 0 }), 0, 'ночью светится:');
  });
  test('ракета · свеча одна: с дороги — в иллюминаторе, с изнанки — на ящике; бельё и ложка — только сзади', () => {
    const at = E => { const m = new Mesh(); o.live(m, 905, { y: 7, wx: 0.3, wind: 0.3, still: 5, ...E }, g, {}); ok(m.p.every(Number.isFinite) && !m.st.length); return m; }, front = at({ x: 0, z: 30 }), back = at({ x: 0, z: -24 }), warm = m => Array.from({ length: m.a.length / 4 }, (_, i) => i).filter(i => m.a[i * 4 + 1] > 0.5 && m.a[i * 4 + 1] < 0.64).length; ok(warm(front) > 0 && warm(back) > warm(front), 'свеча не там'); ok(tris(back) > tris(front) + 60 && tris(back) < 900, `сзади ${tris(back)}, спереди ${tris(front)}`); const P = V(back); ok(P.some(p => p[1] < 20 && p[1] > 13 && p[2] < -9), 'белья нет');
  });
}
