// СМОТРОВАЯ ВЫШКА после обхода «на качество» (proto3d/q_watch.js, weave/QUALITY_2027-01-02.md): бинокль — в твоё окно, шаги — над твоей головой
import { readFileSync } from 'node:fs';
export default async function ({ test, ok, eq, near }) {
  const Q = await import('../proto3d/q_watch.js'), { Mesh } = await import('../proto3d/mesh.js'), F = await import('../proto3d/townfar.js'), W = await import('../proto3d/world.js');
  const row = F.FAR_BUILDS.find(r => r[0] === 'watchtower'), o = row[6], g = Object.assign(() => 0, { tone: 0.3 }), tris = m => m.i.length / 3, V = m => Array.from({ length: m.p.length / 3 }, (_, i) => m.p.slice(i * 3, i * 3 + 3)), mk = fn => { const m = new Mesh(); fn(m, g); ok(m.p.every(Number.isFinite) && !m.st.length, 'не число или лишний push'); return m; };

  test('вышка · бинокль смотрит ровно в дом, где просыпаются; навес выше перил, доска сорвана', () => {
    const at = id => { const l = W.locations.find(q => q.id === id); return [l.x + l.w / 2, l.y + l.h]; }, [ax, ay] = at('watchtower'), [bx, by] = at('wake_house'), yaw = +/HOME_YAW = (-?[\d.]+);/.exec(readFileSync(new URL('../proto3d/townfar.js', import.meta.url), 'utf8'))[1]; near(yaw, Math.atan2(bx - ax, by - ay), 0.02, 'мимо дома:');
    const m = mk((q, h) => row[1](q, h)); ok(tris(m) < 5200, 'граней ' + tris(m)); const P = V(mk(q => Q.buildTop(q, yaw))); ok(Math.max(...P.map(p => p[1])) > 62); ok(P.some(p => p[1] < 47 && p[2] < -14), 'сорванной доски нет'); ok(tris(mk(o.close.build)) < 900);
  });
  const walk = () => { const mem = {}, log = []; let T = 600, x = -30, z = 0; const go = (sec, v, to) => { for (let i = 0; i < sec * 30; i++) { T += 2; if (v) x += v / 30; const n = mem.n || 0, m = new Mesh(); o.live(m, T, { x: to ?? x, y: 10, z, wx: 0 }, g, mem); ok(m.p.every(Number.isFinite) && !m.st.length); if ((mem.n || 0) > n) log.push({ T, x: mem.list.at(-1).x, at: x, tris: m.i.length / 3 }); } }; return { mem, log, go, get x() { return x; } }; };
  test('вышка · идёшь под ней — наверху шагают в ногу и точно над тобой; остановился — один лишний шаг, и тихо', () => {
    const w = walk(); w.go(1.9, 23); const on = w.log.length; ok(on >= 2 && on <= 4, 'шагов над головой: ' + on); for (const s of w.log) ok(Math.abs(s.x - Math.max(-13, Math.min(13, s.at))) < 1.2, 'шаг не над тобой'); w.go(6, 0); eq(w.log.length, on + 1, 'лишний шаг:'); ok(w.log.at(-1).T - w.log.at(-2).T > 40, 'лишний шаг не опоздал'); w.go(20, 0); eq(w.log.length, on + 1, 'стоишь, а ходят:');
  });
  test('вышка · издали и просто стоя под ней шагов нет; пыль падает сквозь настил вниз и ложится за секунду', () => {
    const a = walk(); a.go(5, 0); eq(a.log.length, 0); const b = {}; for (let i = 0; i < 90; i++) o.live(new Mesh(), 600 + i * 2, { x: 60 + i * 0.5, y: 10, z: 60 }, g, b); eq(b.n || 0, 0, 'издали:');
    const mem = { t: 10, list: [{ x: 0, z: 0, t: 10, n: 1 }], x: 99, z: 99 }, ys = []; for (const dt of [0.1, 0.5, 0.9]) { const m = new Mesh(); Q.liveSteps(m, (10 + dt) * 60, { x: 99, z: 99 }, g, { ...mem, list: [...mem.list] }); ys.push(Math.min(...V(m).map(p => p[1]))); ok(V(m).every(p => p[1] < Q.DECK.LOW + 3), 'пыль выше настила'); } ok(ys[0] > ys[1] && ys[1] > ys[2] && ys[2] < 14, 'не падает: ' + ys); const end = new Mesh(); Q.liveSteps(end, 11.6 * 60, { x: 99, z: 99 }, g, { ...mem, list: [...mem.list] }); eq(end.count, 0);
  });
}
