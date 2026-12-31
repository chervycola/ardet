// «На полях» (proto3d/margin.js; weave/MARGIN_ROT_2026-12-31.md): карандаш рисует впереди идущего и не поспевает за бегущим, пропущенное остаётся и догоняет, запись помнит страницы. Чистый счёт
export default async function (T) {
  const { test, ok, eq, near } = T, M = await import('../proto3d/margin.js'), G = M.MG;
  const THINGS = [[0, 220, 44, 60], [70, 420, 26, 40], [-90, 560, 30, 50]];
  // пройти: way(t) → [vx, vy]; отдаёт состояние и что было
  const live = (sec, way, o = {}) => { const st = o.st || M.makeMargin({ seed: 5, x: 0, y: 0 }), P = o.P || { x: 0, y: 0 }, ev = {}, log = []; for (let t = 0; t < sec; t += 1 / 30) { const [vx, vy] = way(t); P.x += vx / 30; P.y += vy / 30;
    const E = { dt: 1 / 30, x: P.x, y: P.y, vx, vy, look: 0, going: Math.hypot(vx, vy) > 1, depth: P.y / 1086, calm: !!o.calm, w: o.w || null, things: o.things || [], home: [0, -200], doodleAt: d => ({ x: d.x + 4 * Math.cos(d.u * 9), y: d.y, h: 10 + 8 * Math.sin(d.u * 9), down: true }) };
    for (const e of M.marginStep(st, E)) ev[e] = (ev[e] || 0) + 1; if (o.on) o.on(st, P, t); } return { st, P, ev, log }; };

  test('первое падение — своей стороны, дальше через раз — тетрадь; адрес сильнее', () => { eq([0, 1, 2, 3, 7].map(n => M.marginKind(n)), [null, 'margin', null, 'margin', 'margin']); eq([M.marginKind(0, 'margin'), M.marginKind(1, 'side')], ['margin', null]); });

  test('поле ходит за странником: нарисованное в окне цело, ушедшее из окна — чистый лист', () => {
    const f = M.makeField(); M.fieldTo(f, 0, 0); M.fieldAdd(f, 100, 60, 30, 200, 255, true); eq(M.fieldAt(f, 100, 60), 200); M.fieldTo(f, 700, -500); eq(M.fieldAt(f, 100, 60), 200, 'в окне стёрлось:'); M.fieldTo(f, 1500, 0); eq(M.fieldAt(f, 100, 60), 0, 'вне окна помнится:'); M.fieldTo(f, 0, 0); eq(M.fieldAt(f, 100, 60), 0, 'вернулся — а лист не чист:');
    M.fieldTo(f, 5000, 5000); eq(f.data.reduce((a, b) => a + b, 0), 0, 'перенесли — на листе старое:'); M.fieldAdd(f, 5000, 5000, 20, 500, 85); ok(M.fieldAt(f, 5000, 5000) <= 85, 'выше предела');
  });

  test('за чертой лист пуст: клетки помечены, штрих там не берётся, и окно, уйдя и вернувшись, помнит черту', () => {
    const f = M.makeField((x, y, slack) => y > 300 - slack * 1100); M.fieldTo(f, 0, 0); eq([M.fieldAt(f, 40, 260), M.fieldAt(f, 40, 340), M.fieldAt(f, -700, 900)], [0, M.BLANK, M.BLANK]); M.fieldAdd(f, 40, 300, 60, 200, 255, true); ok(M.fieldAt(f, 40, 280) >= 200 && M.fieldAt(f, 40, 320) === M.BLANK, 'нарисовал за чертой'); for (const [x, y] of [[0, 700], [900, 700], [900, -900], [0, 0]]) M.fieldTo(f, x, y); eq([M.fieldAt(f, 40, 260), M.fieldAt(f, 40, 340)], [0, M.BLANK]); const g = M.makeField(); M.fieldTo(g, 0, 0); M.fieldAdd(g, 0, 0, 20, 1, 255, true); ok(M.fieldAt(g, 0, 0) !== M.BLANK, 'слабый штрих принят за пустоту');
  });

  test('шагом мир рисуется впереди: под ногами он нарисован; бегом — обгоняешь, под ногами клетка', () => {
    const under = v => { let s = 0, n = 0; live(16, () => [0, v], { on: (st, P, t) => { if (t > 4) { s += M.fieldAt(st.field, P.x, P.y) > 60 ? 1 : 0; n++; } } }); return s / n; };
    const walk = under(40), run = under(104); ok(walk > 0.7, 'шагом под ногами пусто: ' + walk.toFixed(2)); ok(run < 0.35, 'бегом мир всё равно готов: ' + run.toFixed(2));
    let front = 0, back = 0; live(12, () => [0, 40], { on: (st, P, t) => { if (t > 4) front += st.c.y > P.y ? 1 : -1; } }); live(12, () => [0, 104], { on: (st, P, t) => { if (t > 5) back += st.c.y < P.y ? 1 : -1; } }); ok(front > 0 && back > 0, 'карандаш не там: ' + [front, back]);
  });

  test('вещь впереди проступает слоями: построения, линия, штрих; бегущему — не дальше построений', () => {
    const seen = new Set(); let full = 0; live(14, () => [0, 14], { things: THINGS, on: (st, P, t) => { const v = M.fieldAt(st.field, 0, 220); if (v > 0 && v < 85) seen.add('a'); if (v >= 85 && v < 170) seen.add('b'); if (v >= 170 && v < 250) seen.add('c'); if (v >= 250 && !full) full = t; } }); eq([...seen].sort(), ['a', 'b', 'c']); ok(full > 1 && full < 12, 'нарисовал за ' + full);
    const r = live(9, () => [0, 104], { things: [[0, 800, 40, 50]] }); ok(M.fieldAt(r.st.field, 0, 800) <= 175, 'бежал, а вещь готова: ' + M.fieldAt(r.st.field, 0, 800));
  });

  test('спешка: бег её набирает, шаг сбавляет, покой снимает за три секунды; кадры редеют ступенями; «меньше движения» — без рывков', () => {
    const r = live(5, () => [0, 104]); ok(r.st.haste > 0.95 && r.st.fps === 2.5, 'не разогнался: ' + [r.st.haste, r.st.fps]); ok(r.ev.jump >= 5, 'рывков нет'); ok(Math.hypot(r.st.eye.x - r.P.x, r.st.eye.y - r.P.y) < 104 / 2.5 + 8, 'глаз отстал');
    const q = live(3.5, () => [0, 0], { st: r.st, P: r.P }); eq([q.st.haste, q.st.fps], [0, 0]); near(q.st.eye.y, q.P.y, 1e-6, 'постоял, а глаз не на месте');
    const w = live(10, () => [0, 46]); eq([w.st.haste, w.ev.jump || 0, w.st.men.length], [0, 0, 0], 'шагом — а рвётся:'); const c = live(6, () => [0, 104], { calm: true }); eq([c.ev.jump || 0, c.st.fps], [0, 0], 'меньше движения, а рвётся:'); ok(c.st.men.length > 0, 'пропущенных нет и в спокойном');
  });

  test('пропущенное остаётся за спиной; постоял — догнало, ближние первыми, и страницы снова прожиты', () => {
    const r = live(7, () => [0, 104]), n = r.st.men.length; ok(n > 6 && n <= G.MEN, 'фигур: ' + n); ok(r.st.men.every(m => m.y < r.P.y && Math.abs(Math.abs(m.x) - G.LANE) < 1), 'не за спиной, соседней дорожкой'); eq(r.st.log.filter(q => q).length, n, 'страниц и фигур не поровну:'); near(r.st.men[0].yaw, 0, 1e-6, 'лицом не туда, куда бежал');
    let first = null; const d0 = Math.max(...r.st.men.map(m => m.y)); const q = live(12, () => [0, 0], { st: r.st, P: r.P, on: (st, P, t) => { if (first === null && st.men.length < n) first = t; } }); ok(first > G.WAIT - 0.1 && first < 2.5, 'первая вошла в ' + first + ' с ' + d0); eq([q.st.men.length, q.st.log.filter(v => v).length], [0, 0], 'догнали не все:'); eq(q.ev.join, n);
    const s = live(7, () => [0, 104]); live(1.6, () => [0, 0], { st: s.st, P: s.P }); const stay = s.st.men.length, at = s.st.men.map(m => m.y); live(0.5, () => [0, 40], { st: s.st, P: s.P }); eq(s.st.men.slice(0, stay).map(m => Math.round(m.y)), at.map(Math.round), 'пошёл — а они всё идут:');
  });

  test('перед глазами пропущенного не бывает: фигура проступает, когда глаз уже впереди', () => { let bad = 0, seen = 0; live(9, () => [0, 104], { on: st => { for (const m of st.men) if (!m.wait) { seen++; if (st.eye.y - m.y < 12) bad++; } } }); ok(seen > 200 && !bad, 'перед глазами: ' + [bad, seen]); });

  test('фигуры поворачивают голову за W, когда он рядом', () => { const r = live(6, () => [0, 104]), m = r.st.men.at(-1); live(0.5, () => [0, 104], { st: r.st, P: r.P, w: { x: m.x + 40, y: m.y } }); ok(m.head < -0.8, 'на восток — налево, голова: ' + m.head); live(1.5, () => [0, 104], { st: r.st, P: r.P }); near(m.head, 0, 0.05, 'W убежал, а она смотрит'); });

  test('от скуки рисует на полях: сперва рука, и показывает домой; рисует до конца, не чаще срока; ушёл — бросил', () => {
    const r = live(26, () => [0, 0]), D = r.st.doodles; ok(D.length === 2 && D[0].kind === 'hand' && D[0].u === 1, 'рисунки: ' + JSON.stringify(D.map(d => [d.kind, d.u]))); ok(D[1].t - D[0].t > G.DRAW.hand + G.AGAIN - 0.2, 'частит'); near(Math.hypot(D[0].x - r.P.x, D[0].y - r.P.y), G.FAR, 6, 'не перед глазами');
    const s = live(8, () => [0, 0]); ok(s.st.doodles.length === 1 && s.st.doodles[0].u < 1); live(6, () => [0, 60], { st: s.st, P: s.P }); ok(s.st.doodles[0].u < 1 && s.st.job.kind !== 'doodle', 'ушёл, а он всё рисует');
    eq(live(90, () => [0, 0]).st.doodles.map(d => d.kind), G.KINDS); const Q = live(90, () => [0, 0]).st.doodles; for (const a of Q) for (const b of Q) ok(a === b || Math.hypot(a.x - b.x, a.y - b.y) > 31, 'рисунок поверх рисунка'); for (const [look, right] of [[1.7, true], [-1.7, false]]) { const st = M.makeMargin({ seed: 5 }); for (let t = 0; t < 9; t += 1 / 30) M.marginStep(st, { dt: 1 / 30, x: 0, y: 0, vx: 0, vy: 0, look, going: false, depth: 0.3, things: [], home: [0, -1000] }); eq(st.doodles[0].flip, right, 'рука не к дому; взгляд ' + look); }
  });

  test('падение: карандаш встал; запись коротка и верна', () => {
    const r = live(9, () => [0, 104]), L = M.marginEnd(r.st); eq(L.n, L.skip.length); ok(/^0*1+$/.test(L.skip), 'сперва прожито, потом пропущено: ' + L.skip); ok(JSON.stringify(L).length < 200); const x = { ...r.st.tip }; live(1, () => [0, 0], { st: r.st, P: r.P }); eq([r.st.tip.x, r.st.tip.y, r.st.tip.mode], [x.x, x.y, 'stop']);
    const w = live(30, () => [0, 46]); eq(M.marginEnd(w.st).skip.includes('1'), false, 'шёл шагом, а страницы вырваны:'); ok(live(60, t => [104 * Math.cos(t / 3), 104 * Math.sin(t / 3)]).st.log.length <= G.PAGES);
  });

  test('ход от частоты кадров не зависит, чисел-ошибок нет', () => { const run = f => { const st = M.makeMargin({ seed: 3 }), P = { x: 0, y: 0 }; for (let t = 0; t < 8 - 1e-9; t += 1 / f) { const v = t < 5 ? 104 : 0; P.y += v / f; M.marginStep(st, { dt: 1 / f, x: P.x, y: P.y, vx: 0, vy: v, look: 0, going: v > 0, depth: 0.2, things: THINGS }); } return st; }; const a = run(30), b = run(120); near(a.haste, b.haste, 0.05); ok(Math.abs(a.men.length - b.men.length) <= 1, 'фигур: ' + [a.men.length, b.men.length]); for (const s of [a, b]) ok(Object.values(s.tip).every(v => typeof v === 'string' || Number.isFinite(v)) && s.men.every(m => [m.x, m.y, m.yaw, m.ph, m.head].every(Number.isFinite))); });
}
