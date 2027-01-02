// ПОГОДА · ГОРОДОК — вещи делают обещанное (proto3d/sky_town.js, townfar.js, town.js). Чистый счёт, без браузера: node …/sky/t.mjs $PWD sky_town
export default async function (T) {
  const { test, ok, eq, near } = T;
  const { AIR, _air } = await import('../proto3d/skyair.js'), { Mesh, C } = await import('../proto3d/mesh.js'), { SAID } = await import('../proto3d/ink.js');
  const ST = await import('../proto3d/sky_town.js'), FR = await import('../proto3d/townfar.js'), TW = await import('../proto3d/town.js'), MD = await import('../proto3d/models.js'), QP = await import('../proto3d/q_pithos.js'), QW = await import('../proto3d/q_well.js'), SK = await import('../proto3d/skythings.js'), TI = await import('../proto3d/townink.js');
  const W = await import('../proto3d/world.js'), { shadowAt } = await import('../src/world/sky.js'), { world_folk } = await import('../src/content/world_folk.js').then(m => ({ world_folk: JSON.stringify(Object.values(m)) }));
  const loc = id => W.locations.find(l => l.id === id), flat = () => Object.assign(() => 0, { tone: 0.3 });
  const air = q => Object.assign(AIR, _air, q), back = f => async () => { try { await f(); } finally { air({}); SAID.on = null; } };
  // вершины с краской: [x, y, z, код, свой свет, номер грани]
  const verts = (m, f = () => true) => { const L = []; for (let i = 0; i < m.p.length / 3; i++) { const v = [m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2], m.a[i * 4 + 1], m.a[i * 4 + 3], Math.round(m.a[i * 4 + 2] * 255)]; if (f(v)) L.push(v); } return L; };
  const code = c => v => Math.abs(v[3] - c) < 0.005, sound = m => ok(!m.p.some(v => v !== v), 'в форме не число');
  const area = (m, f) => { let s = 0; for (let i = 0; i < m.i.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => { const v = m.i[i + k]; return [m.p[v * 3], m.p[v * 3 + 1], m.p[v * 3 + 2], m.a[v * 4 + 1], m.a[v * 4 + 3]]; }); if (f(a)) s += Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])) / 2; } return s; };
  const sunOf = p => { const h = shadowAt(p), d = [-h.dx, 1, -h.dy], l = Math.hypot(...d); return d.map(v => v / l); };
  const spot = (id, q, o = {}, E = {}, mem = {}, tk = 0) => { air(q); const m = new Mesh(); ST.default.SPOTS[id](m, tk, AIR, { l: loc(id), g: () => 0, x: 0, y: 21, z: 60, ...o }, mem, { fx: 0, fz: -1, wx: 0, ...E }); sound(m); return m; };

  test('погода · русло: кромка лужи одна и та же в сушь, в ливень и после — «те же четыре»', back(() => {
    const g = flat(), wet = q => { air(q); const m = new Mesh(); FR.liveRiverbed(m, 0, { x: 0, z: 10 }, g, {}); sound(m); return m; }, water = m => verts(m, v => (code(C.WATER)(v) || code(C.DAY)(v)) && Math.abs(v[1] + 3.4 - FR.PUDDLE.Y) < 0.0101).map(v => v.slice(0, 3).map(q => q.toFixed(4)).join());
    const dry = water(wet({})); ok(dry.length > 300, 'воды нет'); for (const [n, q] of [['морось', { rain: 0.2, drops: 0.01, wet: 0.1, t: 7 }], ['ливень', { rain: 1, drops: 1, wet: 1, full: 0.99, t: 400 }], ['после подлинника', { done: true }], ['ливень после подлинника', { done: true, rain: 1, drops: 1, wet: 1, t: 31 }], ['полдень', { noon: 1, clear: 0 }]]) eq(water(wet(q)), dry, n + ', кромка сдвинулась');
    // больше прежней (овал 9,2 × 3,4: двадцать пять единиц), но в дне русла
    const s = area(wet({}), v => code(C.WATER)(v)); ok(s > 70 && s < 110, 'площадь лужи: ' + s.toFixed(0)); ok(verts(wet({}), code(C.WATER)).every(v => Math.hypot(v[0] / 27, (v[2] + 15) / 10) < 0.6), 'вода вышла на берег');
  }));

  test('погода · русло: до подлинника вода тёмная; в подлинник небо приходит по капле и не уходит; после — голубая вся и навсегда', back(() => {
    const g = flat(), sky = q => { air(q); const m = new Mesh(); FR.liveRiverbed(m, 0, { x: 0, z: 10 }, g, {}); return area(m, v => code(C.DAY)(v)); }, all = sky({ done: true });
    eq([sky({}), sky({ rain: 1, drops: 1, wet: 1 }), sky({ wet: 1 })], [0, 0, 0], 'голубое без подлинника:'); ok(all > 70, 'после подлинника неба нет');
    let was = 0; for (let f = 0; f <= 1.0001; f += 0.05) { const s = sky({ line: true, rain: 0.8, drops: 0.8, wet: 0.5, full: Math.min(1, f), t: f * 40 }); ok(s >= was - 0.5, 'пришедшее небо ушло: ' + was.toFixed(1) + ' → ' + s.toFixed(1)); was = s; } near(was, all, all * 0.02, 'к концу подлинника небо не во всей луже');
    eq(FR.skyIn({ done: true }), 1); eq(FR.skyIn({ line: false, full: 0.9 }), 0, 'оттиск неба не приносит:'); near(sky({ done: true, rain: 1, drops: 1, wet: 1, t: 3 }), all, all * 0.02, 'в чужой дождь небо пропало');
  }));

  test('погода · русло: круги — только в дождь и только по воде; глина блестит, пока мокрая; буквы лежат на дне, а не висят над ним', back(() => {
    const g = flat(), at = q => { air(q); const m = new Mesh(); FR.liveRiverbed(m, 0, { x: 0, z: 10 }, g, {}); return m; }, rings = m => verts(m, v => code(C.BONE)(v) && v[5] === 61);
    eq(rings(at({ wet: 1, t: 5 })).length, 0, 'дождя нет, а круги идут:'); let n = 0; for (let t = 0; t < 12; t += 0.7) { const R = rings(at({ rain: 1, drops: 1, wet: 1, t })); n += R.length; for (const v of R) ok(FR.inPuddle(v[0], v[2] + 15, -0.12), 'круг вышел на глину: ' + v.slice(0, 3).map(q => q.toFixed(2))); } ok(n > 1500, 'кругов мало: ' + n);
    const shine = wet => verts(at({ wet }), v => code(C.BONE)(v) && v[5] === 62).length; ok(shine(0) === 0 && shine(0.3) > 40 && shine(1) > shine(0.3) * 1.5, 'блеск глины: ' + [shine(0), shine(0.3), shine(1)]);
    const said = []; SAID.on = q => said.push(q); FR.buildRiverbed(new Mesh(), g); SAID.on = null; for (const s of ['вы здесь', 'река не согласилась', 'войти дважды']) { const q = said.find(w => w.text === s); ok(q, 'нет строки «' + s + '»'); const y = FR.riverY(q.p[0], q.p[2], g); ok(y !== undefined && Math.abs(q.p[1] - y) < 0.35, `«${s}» висит: ${q.p[1].toFixed(2)} над дном ${y}`); }
  }));

  test('погода · озеро: капли ложатся шариками и копятся; кончился дождь — скатываются к корке и сохнут; кругов нет', back(() => {
    const g = flat(), run = (q, mem) => { air(q); const m = new Mesh(); FR.liveLake(m, 300, { x: 0, y: 10, z: 0 }, g, mem); sound(m); return m; }, mem = {};
    eq(run({}, {}).count, 0, 'в сушь на глади лежат капли:'); const n = [0.05, 0.2, 0.4, 0.7].map(full => run({ rain: 1, drops: 1, wet: 1, full, t: full * 500 }, mem).count); ok(n[0] > 0 && n.every((v, i) => !i || v >= n[i - 1]) && n[3] > n[0] * 4, 'не копятся: ' + n);
    for (const b of FR.BEADS) { let e = 0; for (let d = 0; d < 60; d += 2) { const v = FR.beadAt(b, d); ok(v >= e - 1e-9 && v < 1, 'шарик покатился от берега'); e = v; } near(e, b.end, 1e-6, 'не докатился'); near(FR.beadAt(b, -1), b.e, 1e-9, 'покатился в дождь:'); }
    // кто застал дождь и кто пришёл после — видят одно и то же
    run({ rain: 1, drops: 1, wet: 1, full: 1, t: 1000 }, mem); run({ wet: 1, t: 1000 }, mem); const here = FR.beadsNow({ rain: 0, wet: 1 - 30 / 210, t: 1030 }, mem), late = FR.beadsNow({ rain: 0, wet: 1 - 30 / 210, t: 5030 }, {}); near(here.dry, 30, 1e-6); near(late.dry, 30, 1e-6); eq([here.lay, late.lay], [1, 1]);
    ok(run({ wet: 0.02, t: 1206 }, mem).count === 0, 'сухо, а шарики лежат'); ok(run({ rain: 1, drops: 1, wet: 1, full: 1, t: 5 }, {}).count < 2600, 'граней больше двух с половиной тысяч');
  }));

  test('погода · канцелярия: в рамке — ходатайство дословно; погашено, когда подлинник прошёл, и не на глазах; акты — по одному на полдень, слов на них нет', back(() => {
    const said = []; SAID.on = q => said.push([q.text, q.miss.join('')]); TI.TOWN_INK.permit(new Mesh()); SAID.on = null; const text = said.map(q => q[0]).join(' '); eq(text, 'Испрашивается: дождь, один. Разрешено: один. Графа повторного ходатайства бланком не предусмотрена.'); ok(world_folk.includes(text), 'таких слов в пуле нет'); eq(said.map(q => q[1]).join(''), '', 'не хватает букв:');
    const red = m => verts(m, code(C.CINNABAR)).length, look = { fx: 0, fz: -1 }, away = { fx: 0, fz: 1 }, o = { x: 48, z: 70 }, mem = {};
    eq(spot('office', {}, o, look, mem).count, 0, 'до подлинника печати и актов нет:'); eq(spot('office', { done: true }, o, look, mem).count, 0, 'печать легла на глазах:'); ok(red(spot('office', { done: true }, o, away, mem)) > 150, 'отвернулся, а печати нет'); ok(red(spot('office', { done: true }, o, look, mem)) > 150, 'печать пропала'); ok(red(spot('office', { done: true }, o, look, {})) > 150, 'к началу захода не погашено');
    SAID.on = q => said.push([q.text, q.miss.join('')]); said.length = 0; spot('office', { done: true, acts: [2, 5, 9] }, o, look, {}); eq(said.map(q => q[0]), ['ПОГАШЕНО'], 'слова, что появились:'); eq(said[0][1], '', 'не хватает букв:'); SAID.on = null;
    const n = [[], [4], [4, 7], [4, 7, 12]].map(acts => spot('office', { acts }, o, look, {}).count); ok(n[0] === 0 && n[1] > 50 && n[2] > n[1] * 1.7 && n[3] > n[1] * 2.6, 'листов не по числу полудней: ' + n);
    const M2 = {}; spot('office', { acts: [4] }, o, look, M2); const a = spot('office', { acts: [4, 7] }, o, look, M2).count, b = spot('office', { acts: [4, 7] }, o, away, M2).count; ok(b > a * 1.5, 'акт повесили на глазах: ' + [a, b]);
    // свежий — поверх прежних: его лицо ближе к смотрящему
    { const m = new Mesh(); ST.actSheets(m, [4, 7, 12]); const Z = [0.95, 0.62, 0.44].map(t => { let z = -1e9; for (let i = 0; i < m.p.length / 3; i++) if (Math.abs(m.a[i * 4] - t) < 1e-6 && m.a[i * 4 + 1] === 0) z = Math.max(z, m.p[i * 3 + 2]); return z; }); ok(Z[0] > Z[1] && Z[1] > Z[2], 'порядок листов: ' + Z); }
  }));

  test('погода · костёр: нитки пара — только в дождь, одна-две, над камнями и ниже, чем кончаются капли', back(() => {
    eq(spot('campfire', { t: 5 }).count + spot('campfire', { wet: 1, t: 5 }).count, 0, 'пар без дождя:'); let sum = 0, most = 0, none = 0; const N = 600; for (let i = 0; i < N; i++) { let n = 0; for (let k = 0; k < ST.WISPS; k++) { const w = ST.wisp(k, i * 0.1); if (w) { n++; ok(w.r >= 15.5 && w.r <= 20.5, 'нитка не над камнями: ' + w.r); } } sum += n; most = Math.max(most, n); if (!n) none++; }
    ok(sum / N > 0.8 && sum / N < 2 && most <= 3, 'ниток разом: в среднем ' + (sum / N).toFixed(2) + ', не больше ' + most); ok(none > N * 0.03, 'пар стоит без перерыва');
    for (const t of [1, 4, 9.3, 14, 22]) for (const v of verts(spot('campfire', { rain: 1, drops: 1, wet: 1, t }))) ok(v[1] > 4.5 && v[1] < 26, 'нитка на высоте ' + v[1]); ok(ST.default.SPOTS.campfire.length >= 4 && !verts(spot('campfire', { rain: 1, drops: 1, t: 4 })).some(v => v[3] > 0.5), 'в паре тёплое');
  }));

  test('погода · колодец: дощечка над воротом — всегда, на гвоздях; с цепи капает и в ясный день; потёки — пока мокро', back(() => {
    const m = QW.buildWell(new Mesh()), over = verts(m, v => v[1] > 28 && v[1] < 31 && Math.abs(v[0]) < 11.5); ok(over.length >= 20 && Math.min(...over.map(v => v[0])) < -10 && Math.max(...over.map(v => v[0])) > 10, 'дощечки над воротом нет'); ok(over.every(v => v[1] > 27.75), 'дощечка в вороте'); for (const [x, y] of QW.WELL.NAILS) ok(Math.abs(Math.abs(x) - 8.6) < 0.8, 'гвоздь мимо стойки: ' + x + ',' + y);
    let fell = 0, hung = 0, was = null; for (let t = 0; t < 60; t += 0.05) { const q = ST.drip(t); if (q.y !== null) { hung++; if (was && was.n === q.n && was.y !== null) ok(q.y <= was.y + 1e-9, 'капля идёт вверх'); } else if (was && was.y !== null) fell++; was = q; } ok(fell >= 9 && fell <= 13, 'за минуту упало капель: ' + fell); ok(hung > 300, 'капли не видно');
    const lines = q => verts(spot('town_well', q), v => Math.abs(Math.abs(v[0]) - 8.6) < 1.2).length; eq(lines({}), 0, 'в сушь по стойкам течёт:'); ok(lines({ wet: 1, rain: 1, t: 4 }) > 40 && lines({ wet: 0.6, t: 4 }) > 30, 'гвозди не пускают потёка');
    const low = wet => Math.min(...verts(spot('town_well', { wet }), v => Math.abs(Math.abs(v[0]) - 8.6) < 1.2).map(v => v[1])); ok(low(1) < low(0.3) - 1, 'потёк не растёт: ' + [low(0.3), low(1)]);
    // капель со свеса: только в дождь; на венце — кончается, сквозь камень не летит; под крышей пусто
    const fall = q => [1, 2.3, 3.1, 4.7, 5.2].flatMap(t => verts(spot('town_well', { t, ...q }), v => Math.abs(v[2]) > 6.5)); eq(fall({ wet: 1 }).length, 0, 'дождя нет, а капает:'); const D = fall({ wet: 1, rain: 1 }); ok(D.length > 60, 'со щепы не капает: ' + D.length); ok(D.every(v => v[1] > (Math.hypot(v[0], v[2]) < 10.2 ? 13.6 : -0.3) && v[1] < 36.5), 'капля сквозь камень');
  }));

  test('погода · церковь: узор гаснет вместе с ясной погодой, в красный полдень его нет', back(() => {
    const noon = [0.05, 0.99, 0.1], draw = (q, sun = noon) => { air(q); const m = new Mesh(); TW.liveChurch(m, 0, { az: 1.5, el: 1, sun }); sound(m); return m; }, lit = m => area(m, v => code(C.BONE)(v) || (code(C.GROUND)(v) && v[4] > 1));
    const full = lit(draw({})); ok(full > 90, 'в ясный день узора нет'); let was = full; for (const clear of [0.9, 0.8, 0.7, 0.6, 0.5, 0.4]) { const s = lit(draw({ clear })); ok(s <= was + 1e-9, 'узор разгорелся'); was = s; } ok(was < full * 0.1, 'почти затянуло, а узор ярок'); eq([draw({ clear: 0.2, rain: 1 }).count, draw({ clear: 0, noon: 1 }).count], [0, 0], 'в дождь и в полдень:');
    const light = clear => Math.max(...verts(draw({ clear }, [-0.9, 0.3, 0.3]), code(C.GROUND)).map(v => v[4]), 0); ok(light(1) > 0.4 && light(0.6) < light(1) * 0.7 && light(0.6) > 0, 'в тени стен узор не редеет: ' + [light(1), light(0.6)]);
  }));

  test('погода · транспарант: подтёки подрастают в дождь и остаются, пока мокро; буквы читаются', back(() => {
    ok(ST.RUNS.length >= 8, 'подтёков: ' + ST.RUNS.length); for (const q of ST.RUNS) { eq([ST.runLen(q, 0), ST.runLen(q, 1)], [0, q.L]); let was = 0; for (let w = 0; w <= 1; w += 0.05) { const L = ST.runLen(q, w); ok(L >= was - 1e-9, 'подтёк втянулся'); was = L; } near(ST.runLen(q, 0.6), q.L, 1e-6, 'ещё мокро, а подтёк короче:'); }
    eq(spot('banner', {}).count, 0, 'в сушь новых подтёков нет:'); const V = verts(spot('banner', { wet: 1, rain: 1 })); ok(V.length > 60, 'не течёт'); ok(V.every(v => v[1] / 1.2 > 33 && v[1] / 1.2 < 45), 'подтёк ушёл с полотнища или полез на буквы'); ok(ST.RUNS.every(q => q.w < 0.4), 'подтёк шире мазка: слов не прочесть');
  }));

  test('погода · пифос: в ясный день в горле свет, и он идёт за солнцем; встал между солнцем и горлом — темно, отошёл — светло', back(() => {
    const at = (p, x, z, q = {}) => spot('pithos', q, { x, z }, { sun: p === null ? null : sunOf(p) }), lit = m => area2(m), area2 = m => { let s = 0; for (let i = 0; i < m.i.length; i += 3) { const P = [0, 1, 2].map(k => m.p.slice(m.i[i + k] * 3, m.i[i + k] * 3 + 3)), a = P[1].map((v, k) => v - P[0][k]), b = P[2].map((v, k) => v - P[0][k]); s += Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2; } return s; };
    const mean = (m, k) => { const V = verts(m); return V.reduce((a, v) => a + v[k], 0) / (V.length || 1); };
    for (const p of [0.08, 0.14, 0.2, 0.26, 0.3, 0.38]) ok(lit(at(p, 0, 200)) > 12, 'в ясный день в горле темно, фаза ' + p); const side = m => { const e = ST.pithAxes()[2], A = QP.PITH.AT, V = verts(m); return -V.reduce((a, v) => a + (v[0] - A[0]) * e[0] + (v[1] - A[1]) * e[1] + (v[2] - A[2]) * e[2], 0) / (V.length || 1); }, X = [0.1, 0.16, 0.22, 0.28, 0.33].map(p => side(at(p, 0, 200))); ok(X.every((v, i) => !i || v > X[i - 1] - 0.3) && X[4] - X[0] > 4 && X[2] > X[0] + 2 && X[4] > X[2] + 2, 'пятно не идёт за солнцем: ' + X.map(v => v.toFixed(1)));                // вбок от оси пифоса: утром — на западной стенке, к вечеру — на восточной
    const deep = p => { const G = ST.sunIn(ST.lowSun(sunOf(p))); return 10.4 - Math.min(...G.map(q => q.h[1])); }; ok(deep(0.21) > 10 && deep(0.21) > deep(0.1) * 2, 'в полдень свет не у дна: ' + deep(0.21));
    // странник: на линии солнца — темно; шаг в сторону или далеко — светло
    const s = ST.lowSun(sunOf(0.2)), h = Math.hypot(s[0], s[2]), M = QP.PITH, ax = ST.pithAxes()[1], mouth = [0, 1, 2].map(i => M.AT[i] + ax[i] * 10.4), on = (d, side = 0) => at(0.2, mouth[0] + s[0] / h * d - s[2] / h * side, mouth[2] + s[2] / h * d + s[0] / h * side), all = lit(at(0.2, 0, 200));
    ok(lit(on(9)) < all * 0.12, 'заслонил, а внутри светло: ' + (lit(on(9)) / all).toFixed(2)); ok(lit(on(9, 12)) > all * 0.95 && lit(on(60)) > all * 0.95, 'отошёл, а внутри темно'); ok(lit(on(9, 4)) > all * 0.08 && lit(on(9, 4)) < all * 0.95, 'край тени не идёт по пятну: ' + (lit(on(9, 4)) / all).toFixed(2));
    eq([at(null, 0, 40).count, at(0.2, 0, 40, { rain: 1, clear: 0.2 }).count, at(0.2, 0, 40, { noon: 1, clear: 0 }).count], [0, 0, 0], 'ночью, в дождь, в красный полдень:');
    // пятно видно: стенка полости его не прячет — оно внутри полости, а не за ней
    const m = QP.buildPithos(new Mesh()); ok(verts(m, v => v[1] > 2 && v[1] < 11 && v[2] > 6).length > 20, 'зев не на юг');
  }));

  test('погода · ЛЭП: ударила молния — секунду провод гудит по-настоящему и смолкает, потом гудит опять, без тока', back(async () => {
    const RA = await import('../proto3d/townroad_a.js'), swing = b => { let lo = 9, hi = -9; for (let t = 0; t < 60; t++) { const v = RA.plHum(t, b); lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; }; ok(swing(0.4) > swing(1e9) * 3, 'в удар дрожит не сильнее: ' + [swing(0.4), swing(1e9)]); eq([swing(2), swing(6.5)], [0, 0], 'не смолк:'); near(swing(8), swing(1e9), 1e-9, 'не загудел опять');
    const n = bolt => spot('powerline', { bolt, rain: 1, drops: 1 }).count; ok([0.1, 0.3, 0.5].some(b => n(b) > 0) && n(1.5) === 0 && n(1e9) === 0, 'искра не в свой срок');
  }));

  test('погода · остановка солнца: слова канона дословно; стоит в черте городка у южной тропы, не на ней, и соседям не мешает', back(async () => {
    const said = []; SAID.on = q => said.push([q.text, q.miss.join(''), q.n]); const m = ST.buildSkyPost(new Mesh(), () => 0); SAID.on = null; sound(m); eq(said.map(q => q[1]).join(''), '', 'не хватает букв:');
    const words = said.map(q => q[0]).join(' '); eq(words, 'ПРОГНОЗ ПОГОДЫ ВЕЧЕР ПРОГНОЗ ПОГОДЫ ВЕЧЕР ВОСХОД отменён — ЗАКАТ по расписанию — КРАСНЫЙ ПОЛДЕНЬ — доп. рейс'); ok(!m.a.some((v, k) => k % 4 === 1 && v === C.CANDLE), 'на столбе тёплое');
    const [x, y] = ST.POST.AT, B = W.D.TOWN; ok(x > B.x0 && x < B.x1 && y > B.y0 && y < B.y1, 'столб за чертой'); eq(W.D.ringAt(x, y), 0); const road = W.arteryLines.find(l => l.id === 'road:town-p-south'), d = Math.min(...road.pts.map(p => Math.hypot(p.x - x, p.y - y))); ok(d > 14 && d < 40, 'до тропы ' + d.toFixed(0)); for (const l of W.arteryLines) ok(Math.min(...l.pts.map(p => Math.hypot(p.x - x, p.y - y))) > 14, 'стоит на ' + l.id);
    for (const l of W.locations) if (Number.isFinite(l.x)) ok(Math.hypot(l.x + l.w / 2 - x, l.y + l.h - y) > 60, 'вплотную к ' + l.id); ok(SK.SKY_THINGS.some(t => t.id === 'sky_post') && SK.SKY_ROWS.some(r => r[0] === 'sky_post'), 'в своде вещей погоды столба нет');
    // прогноз смотрит на идущего из городка: лицо — к северу
    const n = said.find(q => q[0] === 'ВЕЧЕР')[2]; ok(n[2] < -0.85, 'прогноз отвернулся от идущего: ' + n.map(v => v.toFixed(2)));
  }));

  test('погода · городок: живое без погоды молчит, кроме того, что обещано всегда; дальше четырёхсот единиц — почти ничего', back(() => {
    eq(Object.entries(ST.default.SPOTS).filter(([, f]) => f.always).map(([id]) => id).sort(), ['office', 'pithos', 'town_well'], 'кого зовут всегда:'); for (const id of Object.keys(ST.default.SPOTS)) ok(loc(id), id + ': такого места нет');
    let sum = 0; for (const id of Object.keys(ST.default.SPOTS)) sum += spot(id, { rain: 1, drops: 1, wet: 1, t: 9, clear: 0.2 }, { x: 640, z: 640 }).count; ok(sum < 60, 'вдали граней: ' + sum); for (const id of Object.keys(ST.default.SPOTS)) ok(spot(id, { rain: 1, drops: 1, wet: 1, t: 9, clear: 0.2, done: true, acts: [1, 2, 3] }).count < 900, id + ': граней тысяча');
  }));
}
