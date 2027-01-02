// КРАТЕР после обхода «на качество» (proto3d/q_crater.js, weave/QUALITY_2027-01-02.md): козлы, цепь, корона из стекла — монета не шевелится
export default async function ({ test, ok, eq, near }) {
  const Q = await import('../proto3d/q_crater.js'), { Mesh } = await import('../proto3d/mesh.js'), F = await import('../proto3d/townfar.js'), B = await import('../proto3d/burn.js'), W = await import('../proto3d/world.js');
  const row = F.FAR_BUILDS.find(r => r[0] === 'crater'), o = row[6], g = Object.assign(() => 0, { tone: 0.3 }), tris = m => m.i.length / 3, mk = fn => { const m = new Mesh(); fn(m, g); ok(m.p.every(Number.isFinite) && !m.st.length, 'не число или лишний push'); return m; }, V = m => Array.from({ length: m.p.length / 3 }, (_, i) => m.p.slice(i * 3, i * 3 + 3));
  const burning = (q, f) => () => { B.burnFlags(new URLSearchParams(q), true); try { f(); } finally { B.burnFlags(new URLSearchParams(''), true); } };
  const live = (E, t, mem = {}) => { const m = new Mesh(); o.live(m, t, { x: 0, y: 10, z: 20, ...E }, g, mem); ok(m.p.every(Number.isFinite) && !m.st.length); return m; };

  test('кратер · козлы стоят над монетой: три ноги за валом, с юга — проход; вес в мере', () => {
    const m = mk((q, h) => row[1](q, h)); ok(tris(m) < 3600, 'граней ' + tris(m)); eq(row[4], Q.HOIST_FEET); for (const [x, z] of Q.HOIST_FEET) ok(Math.hypot(x, z - Q.PIT0.Z) > 14.5, 'упор в яме'); ok(Q.HOIST.A.every(a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 0.45), 'нога поперёк спуска'); const top = Math.max(...V(m).map(p => p[1])); ok(top > 33 && top < 39, 'верх козел: ' + top); ok(tris(mk(o.close.build)) < 900);
  });
  test('кратер · корона: зубцы выше человеческого колена, к югу обломаны — там сходят; ни одного ровного ряда', () => {
    const whole = Q.PRONGS.filter(p => !p.cut), cut = Q.PRONGS.filter(p => p.cut); ok(whole.length >= 13 && cut.length >= 3, `${whole.length} целых, ${cut.length} обломано`); ok(whole.every(p => p.h > 3.5)); ok(Math.max(...whole.map(p => p.h)) - Math.min(...whole.map(p => p.h)) > 2, 'зубцы ровные'); for (const p of Q.PRONGS) if (Math.abs(Math.atan2(Math.sin(p.a), Math.cos(p.a))) < 0.5) ok(p.h < 1.4, 'у спуска зубец цел');
  });
  test('кратер · сквозь стекло и брёвна не проходят; с юга вход свободен, и тропы через яму идут: стекла на них нет, бревно задето одно, и обойти его — шаг', () => {
    const k = row[2], l = W.locations.find(q => q.id === 'crater'), X = l.x + l.w / 2, Y = l.y + l.h, HOIST = Q.HOIST.A.map(a => [Math.sin(a) * Q.HOIST.R * 0.8, Q.PIT0.Z + Math.cos(a) * Q.HOIST.R * 0.8]), hit = (x, z) => Q.HOIST_FEET.find(f => Math.hypot(x - f[0], z - f[1]) < f[2]); for (const p of Q.PRONGS.filter(p => !p.cut)) ok(hit(Math.sin(p.a) * (Q.PIT0.R + 1.5), Q.PIT0.Z + Math.cos(p.a) * (Q.PIT0.R + 1.5)), 'зубец не держит'); for (const a of Q.HOIST.A) ok(hit(Math.sin(a) * Q.HOIST.R * 0.8, Q.PIT0.Z + Math.cos(a) * Q.HOIST.R * 0.8), 'бревно не держит');
    for (let i = -14; i <= 6; i++) for (let z = 4; z > Q.PIT0.Z + 3; z -= 0.3) ok(!hit(i * 0.4, z), `южный вход закрыт у ${(i * 0.4).toFixed(1)}, ${z.toFixed(1)}`);
    const on = ['road:town-p-highway', 'road:town-p-office', 'road:town-p-crater'].flatMap(id => W.arteryLines.find(q => q.id === id).pts.map(p => [((p.x ?? p[0]) - X) / k, ((p.y ?? p[1]) - Y) / k, id])).filter(p => hit(p[0], p[1])); ok(on.length <= 1 && on.every(p => hit(p[0], p[1])[2] <= 1 && HOIST.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1)), 'упоры на тропах: ' + on.map(p => p[2] + ' ' + Math.round(p[0] * k + X) + ',' + Math.round(p[1] * k + Y)));
  });
  test('кратер · цепь: висит дугой; взялся за монету — натянулась, держит почти две секунды, сорвалась с отдачей; монета стоит где стояла', () => {
    eq([Q.strain(-1), Q.strain(99)], [0, 0]); near(Q.strain(Q.PULL.UP), 1, 1e-9); eq(Q.strain(Q.PULL.UP + 1), 1); ok([...Array(20)].some((_, i) => Q.strain(Q.PULL.UP + Q.PULL.HOLD + i * 0.1) < -0.05), 'отдачи нет'); const mem = {}, side = E => { const m = live(E, (mem.T = (mem.T || 300) + 3), mem), L = V(m).filter(p => p[1] > 5 && p[1] < 22); return Math.max(...L.map(p => Math.abs(p[0]))); }; for (let i = 0; i < 30; i++) side({ z: 20, deed: -1 }); const loose = side({ z: 20, deed: -1 }); ok(loose > 1.2, 'подошёл — и уже натянута: ' + loose); const tight = side({ deed: Q.PULL.UP + 0.6 }); ok(tight < 0.7, `висит ${loose}, натянута ${tight}`); for (let i = 0; i < 200; i++) side({ deed: 99 }); ok(side({ deed: 99 }) > 1.2, 'не повисла снова');
    const at = (F.craterY(0, -20, Object.assign(() => 0, { tone: 0.3 }))); ok(live({}, 900).p.every((v, i) => i % 3 !== 1 || v > at - 0.01), 'клещи ушли в стекло');
  });
  test('кратер · ночью в стекле звёзды, днём нет; издали — одна цепь', () => {
    ok(tris(live({ sky: { night: true } }, 300)) >= tris(live({ sky: { night: false } }, 300)) + 30, 'звёзд нет'); ok(tris(live({ sky: { night: true } }, 300)) < 900); ok(tris(live({ z: 220 }, 300)) < 250, 'издали ' + tris(live({ z: 220 }, 300)));
  });
  test('кратер · после огня: козлы стоят чёрные и тоньше, концов над вязкой нет; взялся за монету — цепь не отвечает', burning('burn=4', () => {
    const G = Object.assign(() => 0, { tone: 0.3 }), m = new Mesh(); row[1](m, G, { live: true }); eq(G.ash, true); const top = Math.max(...V(m).map(p => p[1])); ok(top > 30 && top < 34.5, 'верх козел: ' + top); const a = mk(Q.ashHoist), w = mk(Q.woodHoist); ok(a.a.every((v, i) => i % 4 || v < 0.15), 'не обуглились'); ok(tris(a) < 400 && tris(w) < 400);
    const mem = {}, side = E => { const q = new Mesh(); o.live(q, (mem.T = (mem.T || 300) + 3), { x: 0, y: 10, z: 20, ...E }, G, mem); return Math.max(...V(q).filter(p => p[1] > 5 && p[1] < 22).map(p => Math.abs(p[0]))); }; for (let i = 0; i < 30; i++) side({ deed: -1 }); ok(side({ deed: Q.PULL.UP + 0.6 }) > 1.2, 'цепь натянулась');
  }));
}
