// ПОД УПАВШИМ БИЛБОРДОМ (proto3d/q_billboard.js, weave/QUALITY_2027-01-02.md): с дороги — реклама, с изнанки — дом
export default async function ({ test, ok, eq, near }) {
  const { Mesh } = await import('../proto3d/mesh.js'), F = await import('../proto3d/townroad_a.js'), Q = await import('../proto3d/q_billboard.js');
  const row = Object.values(F).find(v => Array.isArray(v) && Array.isArray(v[0]) && v.some(r => r[0] === 'billboard')).find(r => r[0] === 'billboard'), o = row[6], g = Object.assign(() => 0, { tone: 0.3 }), tris = m => m.i.length / 3, V = m => Array.from({ length: m.p.length / 3 }, (_, i) => m.p.slice(i * 3, i * 3 + 3)), P = (u, v, n = 0) => [-50.5 + u, 1.5 + (34 - v) * 0.188 + n, -8 - (34 - v) * 0.982], mk = fn => { const m = new Mesh(); fn(m, g); ok(m.p.every(Number.isFinite) && !m.st.length, 'не число или лишний push'); return m; };

  test('билборд · жильё — под щитом, у поднятой кромки: выше щита ничего не торчит, дальше кромки — только крыльцо; вес в мере', () => {
    const m = mk((q, h) => Q.buildShelter(q, h, P)), A = V(m), back = P(40, 0)[2]; ok(tris(m) < 1400, 'граней ' + tris(m)); ok(A.every(p => p[2] > back - 3.2 && p[2] < back + 16), 'вещи разбежались: ' + [Math.min(...A.map(p => p[2])), Math.max(...A.map(p => p[2]))]); ok(Math.max(...A.map(p => p[1])) < P(40, 0)[1] + 2.2, 'торчит над щитом'); ok(tris(mk((q, h) => row[1](q, h))) < 8200);
  });
  test('билборд · с дороги жилья не видно; сзади ночью горит фонарик, днём ничто не движется', () => {
    const at = E => { const m = new Mesh(); o.live(m, 900, { x: 0, y: 10, wx: 0.2, ...E }, g, {}); ok(m.p.every(Number.isFinite) && !m.st.length); return m; }, warm = m => Array.from({ length: m.a.length / 4 }, (_, i) => i).filter(i => m.a[i * 4 + 1] > 0.5 && m.a[i * 4 + 1] < 0.64).length; eq(at({ z: 60 }).count, 0, 'с дороги:'); const day = at({ z: -70, sky: { night: false } }), night = at({ z: -70, sky: { night: true } }); eq(day.count, 0, 'днём:'); ok(tris(night) < 60); ok(warm(night) > 0, 'ночью темно'); ok(warm(at({ z: 40, rest: true, sky: { night: true } })) > 0, 'съевшему хлеб фонарика не видно');
  });
}
