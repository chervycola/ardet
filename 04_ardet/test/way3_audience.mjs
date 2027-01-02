// ═══════════════════════════════════════
// ГОСУДАРЬ ПРИНИМАЕТ — дощечку берут и отдают с печатью, а внутри темно (proto3d/way3_audience.js). Чистым счётом: ни браузера, ни часов.
// Запуск — в общем наборе (test/proto3d.mjs)
// ═══════════════════════════════════════
export default async function (T) {
  const { test, ok, eq, near } = T, P = f => import(new URL('../' + f, import.meta.url)), { Mesh, C } = await P('proto3d/mesh.js'), Q = await P('proto3d/way3_audience.js'), W = await P('proto3d/world.js'), B = await P('proto3d/burn.js'), { AIR, _air } = await P('proto3d/skyair.js'), { AU, ACT, PILE, DESK } = Q;
  const h0 = W.heightAt(...AU.AT), g = Object.assign((x, z) => W.heightAt(AU.AT[0] + x, AU.AT[1] + z) - h0, { tone: 0.8 }), row = id => Q.ROWS.find(r => r[0] === id), form = (f, ...a) => { const m = new Mesh(); f(m, g, ...a); ok(m.p.every(Number.isFinite) && !m.st.length, 'не число или лишний pop'); return m; };
  const own = m => Array.from({ length: m.p.length / 3 }, (_, i) => { const [x, z] = Q.into(m.p[i * 3], m.p[i * 3 + 2]); return { x, y: m.p[i * 3 + 1], z, code: m.a[i * 4 + 1], tone: m.a[i * 4] }; }), front = u => B.burnFlags(new URLSearchParams(u === null ? '' : 'front=' + (B.burnAt(...AU.AT) + u)), true), burnt = (u, f) => { front(u); try { return f(); } finally { front(null); } };
  const run = (K, sec, press = () => false) => { const ev = []; for (let i = 0; i < sec * 60; i++) for (const e of Q.courtStep(K, 1 / 60, press(i))) ev.push([e, +(i / 60).toFixed(2), K.n]); return ev; };

  test('приём · подал — взяли, ударили, отдали, легла к принятым; тридцать нажатий подряд — не тридцать дощечек разом', () => {
    const K = Q.courtNew(), ev = run(K, 4.2, i => i === 0); eq(ev.map(q => q[0]), ['take', 'stamp', 'back', 'land'], 'порядок:'); eq([K.n, K.tau], [1, null], 'не дошла до конца:'); ok(ev[1][1] - ev[0][1] > 0.6 && ev[2][1] - ev[1][1] > 0.6, 'внутри и не подумали: ' + JSON.stringify(ev));
    const M = Q.courtNew(), e2 = run(M, 20, i => i < 30), took = e2.filter(q => q[0] === 'take').map(q => q[1]); ok(took.length >= 3 && took.length <= 6, 'взяли ' + took.length); for (let i = 1; i < took.length; i++) ok(took[i] - took[i - 1] >= ACT.END - 0.1, 'две дощечки в щели разом');
  });
  test('приём · идёт и без тебя: за минуту сами собой принимаются три-шесть; своя — только та, что подал ты', () => {
    const K = Q.courtNew(); let mine = 0; for (let i = 0; i < 60 * 60; i++) { Q.courtStep(K, 1 / 60); if (K.tau !== null && K.mine) mine++; } ok(K.n >= 3 && K.n <= 6, 'за минуту ' + K.n); eq(mine, 0, 'чужую сочли своей:'); run(K, 0.1, i => i === 0); while (K.tau === null) Q.courtStep(K, 1 / 60); ok(K.mine || K.ask > 0, 'поданную сочли чужой');
  });
  test('приём · путь дощечки: без рывков; в кузове её нет на виду; выходит тем же концом вниз и встаёт в корзину печатью вверх', () => {
    let was = null; for (let i = 0; i <= 1000; i++) { const q = i / 1000 * ACT.LAND, p = Q.pathOf(q); ok(!p || p.every(Number.isFinite), 'NaN'); if (p && was) ok(Math.hypot(p[0] - was[0], p[1] - was[1], p[2] - was[2]) < 0.35 && Math.abs(p[4] - was[4]) < 0.12, `рывок на ${q.toFixed(2)}`); was = p; }
    ok(Q.pathOf(ACT.STAMP) === null, 'печать ставят на глазах'); const e = Q.pathOf(ACT.LAND - 1e-6); near(Math.hypot(e[0] - AU.DROP[0], e[2] - AU.DROP[1]), 0, 1.5, 'мимо корзины:'); near(e[4], 0.16, 0.05, 'не стоймя:');
    // перед окном: щель уже полуоткрытая, дощечка проходит, рука — нет
    const gap = AU.WIN[2] + 1.1 - (AU.SILL + 0.9); ok(gap > 0.8 && gap < 2, 'щель ' + gap.toFixed(1));
  });
  test('приём · у колеса тридцать спиц; внутри кузова — ночь и больше ничего; сзади щель, и с дороги её не видно', () => {
    const m = new Mesh(); Q.wheel(m, AU.WHEEL[2], AU.SPOKES); eq(AU.SPOKES, 30); const seen = new Set(); for (let t = 0; t < m.i.length; t += 3) { const L = [0, 1, 2].map(j => m.i[t + j] * 3), c = L.reduce((s, i) => s.map((v, k) => v + m.p[i + k] / 3), [0, 0, 0]), r = Math.hypot(c[0], c[1]); if (r > 5 && r < 9) seen.add(Math.round((Math.atan2(c[0], c[1]) / (Math.PI * 2) * 30 + 30) % 30) % 30); } eq(seen.size, 30, 'спиц:');
    const V = own(form(Q.buildCart)), [x0, x1, w, y0, y1] = AU.BODY, inside = V.filter(p => p.x > x0 + 1.5 && p.x < x1 - 1.5 && Math.abs(p.z) < w - 1.5 && p.y > y0 + 1 && p.y < y1 - 1.2 && Math.abs(p.code - C.NIGHT) > 1e-6); eq(inside.length, 0, 'в кузове что-то есть, точек:');
    // дверь: петли к дороге, свободный край — в поле
    const end = [x1 + 0.3 + Math.sin(AU.AJAR) * 17.5, -9 + Math.cos(AU.AJAR) * 17.5]; ok(end[0] > x1 + 6 && end[1] < w - 6 && end[1] > -2, 'дверь не отошла: ' + end.map(v => v.toFixed(1)));
    const sees = (ex, ez) => { const tx = x1 - 0.4, tz = 6, k = (ex, ez, a, b) => { const d = (b[0] - a[0]) * (tz - ez) - (b[1] - a[1]) * (tx - ex); if (Math.abs(d) < 1e-9) return false; const s = ((ex - a[0]) * (tz - ez) - (ez - a[1]) * (tx - ex)) / d, u = ((ex - a[0]) * (b[1] - a[1]) - (ez - a[1]) * (b[0] - a[0])) / d; return s > 0 && s < 1 && u > 0 && u < 1; }; return ex > x1 && !k(ex, ez, [x1 + 0.3, -9], end) && !k(ex, ez, [x1, -w], [x1, -9]) && !k(ex, ez, [x1 - 0.8, -w], [x1 + 0.8, -w]) && !k(ex, ez, [x1, 9], [x1, w]); }; const road = W.arteryLines.find(l => l.id === 'road:east').pts.map(p => Q.into(p.x - AU.AT[0], p.y - AU.AT[1])).filter(p => Math.hypot(...p) < 260); ok(road.length > 10 && road.every(p => !sees(...p)), 'щель видно с дороги: ' + road.filter(p => sees(...p)).slice(0, 3).map(p => p.map(Math.round))); ok(sees(44, 16) && sees(36, 20), 'щель не видно и сзади');
  });
  test('приём · живое в числах: ни NaN, ни лишних граней; под бумагой и на шве стоит; далеко — не собирается', () => {
    const E = { x: 0, y: 21, z: -60, deed: Infinity, sky: {}, yaw: 0, calm: false }, mem = {}, m = new Mesh(); let top = 0; for (let i = 0; i < 60 * 40; i++) { m.clear(); Q.liveCourt(m, 600 + i, { ...E, deed: i > 300 ? (i - 300) / 60 : Infinity }, g, mem); top = Math.max(top, m.count); if (i % 60 === 0) ok(m.p.every(Number.isFinite) && !m.st.length, 'NaN'); } ok(top > 150 && top < 2600, 'граней ' + top); ok(mem.K.n >= 3, 'дело стоит');
    const n = mem.K.n, tau = mem.K.tau; for (let i = 0; i < 900; i++) { m.clear(); Q.liveCourt(m, 5000 + i, { ...E, paper: true }, g, mem); } eq([mem.K.n, mem.K.tau], [n, tau], 'под бумагой принимает:');
    const far = new Mesh(); Q.liveCourt(far, 600, { ...E, z: -1500 }, g, {}); eq(far.count, 0, 'издали собирается:');
    // мухи: в рост носа не лезут рывком, в дождь их нет
    const q = [58, 21, -9, 13, 7, 9, 3]; for (let t = 0; t < 60; t += 1 / 60) { const a = Q.flyAt(q, t), b = Q.flyAt(q, t + 1 / 60); ok(Math.hypot(...a.map((v, i) => v - b[i])) < 1.3, 'муха скачет'); } const count = o => { const k = new Mesh(); Q.liveFlies(k, 600, { ...E, ...o }, g, { b: 99 }); return k.count / 3; }; ok(count({}) > 16 && count({ sky: { night: true } }) < 8, 'ночью мух столько же'); try { AIR.rain = 0.8; eq(count({}), 0, 'в дождь летают:'); } finally { Object.assign(AIR, _air); }
  });
  test('приём · огонь: дощечки сгорели — печати лежат на земле, все, сколько принято, и твои среди них; до огня их на земле нет', () => {
    const seals = n => burnt(300, () => own(form((m, h) => Q.flowSeals(m, h, undefined, n)))); const one = (() => { const m = new Mesh(); Q.seal(m); return m.p.length / 3; })(); eq(seals(PILE.N).length, PILE.N * one, 'печатей:'); eq(seals(PILE.N + 7).length, (PILE.N + 7) * one, 'твоих нет:'); for (const p of seals(PILE.N + 40)) { const [X, Z] = Q.out(p.x, p.z); ok(p.y - g(X, Z) > -1.2 && p.y - g(X, Z) < 2.4, 'печать в воздухе или в земле: ' + (p.y - g(X, Z)).toFixed(1)); }
    eq(form((m, h) => Q.flowSeals(m, h, 10)).count, 0, 'печати на земле раньше огня:'); ok(row('path_audience_stones')[2].stone && Q.ROWS.filter(r => r[2].stone).length === 1, 'каменная строка');
    // счёт своих помнится и ограничен
    const LS = globalThis.localStorage, M = new Map(); globalThis.localStorage = { getItem: k => M.get(k) ?? null, setItem: (k, v) => M.set(k, String(v)), removeItem: k => M.delete(k) }; try { eq(Q.KEYS, ['ardet3d_audience']); } finally { globalThis.localStorage = LS; }
  });
  test('приём · место: дело F достаётся от окна и не достаётся сзади; мимо повозки с воза на корзину пройти можно', () => {
    const o = row('path_audience'), at = (x, z) => o[8].press.some(q => { const [X, Z] = Q.out(x, z); return Math.hypot(q.x - X, q.z - Z) < q.reach; }); ok(at(-8, -34) && at(-20, -30), 'у окна не подать'); ok(!at(34, 14) && !at(0, 40), 'подаёт сквозь кузов'); void DESK;
  });
  test('приём · с дороги видно, что повозка закрыта: стены — доски, а не небо; у них рамы, внутри и сзади по-прежнему темно; идущему домой её не закрывает бамбук', () => {
    const m = form(Q.buildCart), [x0, x1, w, y0, y1] = AU.BODY, L = own(m); let wall = 0, frame = 0; for (let t = 0; t < m.i.length; t += 3) { const q = [0, 1, 2].map(j => L[m.i[t + j]]); if (!q.every(p => Math.abs(p.z + w) < 0.1 && p.y > y0 - 0.1 && p.y < y1 + 0.1 && p.x > x0 - 0.1 && p.x < x1 + 0.1)) continue; const s = Math.abs((q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[2].x - q[0].x) * (q[1].y - q[0].y)) / 2, e = m.a[m.i[t] * 4 + 3]; if (Math.abs(q[0].code - C.BONE) < 1e-6) frame += s; else if (q[0].tone >= 0.4 && e > 0.05) wall += s; } const win = (AU.WIN[1] - AU.WIN[0]) * (AU.WIN[3] - AU.WIN[2]); near(wall, (x1 - x0) * (y1 - y0) - win, 2, 'стена к дороге чёрная или дырявая:'); ok(frame > 8 && frame < 40, 'рам нет: ' + frame.toFixed(1));
    const r = row('path_audience'), G = [r[7], ...r[8].clears], in_ = t => G.some(c => t.x - AU.AT[0] > c[0] && t.x - AU.AT[0] < c[1] && t.gy - AU.AT[1] > c[2] && t.gy - AU.AT[1] < c[3]); for (const t of W.treesIn(AU.AT[0] - 60, AU.AT[1] - 80, AU.AT[0] + 150, AU.AT[1] + 80)) { if (in_(t) || t.sp !== 'bamboo') continue; const [x, z] = Q.into(t.x - AU.AT[0], t.gy - AU.AT[1]); ok(!(x > 20 && x < 120 && Math.abs(Math.abs(z) - AU.WHEEL[1]) < 7), `бамбук на колее: ${x.toFixed(0)}, ${z.toFixed(0)}`); }
  });
  const { sculpt } = await P('proto3d/soundgrain.js');
  test('приём · звуки: лепятся, конечны, не пусты и не бьют в потолок', () => {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const [k, [sec, make]] of Object.entries(Q.SND)) { const d = sculpt(sec, 22050, make, rnd); ok(d.every(Number.isFinite), `${k}: не число`); const top = d.reduce((q, v) => Math.max(q, Math.abs(v)), 0), e = Math.sqrt(d.reduce((q, v) => q + v * v, 0) / d.length); ok(top > 0.2 && top <= 1.0001 && e > 0.004, `${k}: вершина ${top.toFixed(2)}, сила ${e.toFixed(4)}`); ok(Math.abs(d[d.length - 1]) < 0.06, `${k}: обрывается на ${d[d.length - 1].toFixed(2)}`); }
  });
}
