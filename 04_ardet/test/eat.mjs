import { readFileSync } from 'node:fs';
// ход спорыньи (proto3d/eattrip.js): пусто, наступает, держится, отпускает с третьими петухами; глаз моргает ровно дважды; W смотрит один раз
export default async function (T0) {
  const { test, ok, eq, near, fireGame } = T0, E = await import('../proto3d/eattrip.js'), J = await import('../proto3d/jester.js'), { Mesh, C } = await import('../proto3d/mesh.js'), { EAT, END, LONG, kOf, gazeOf, makeTrip } = E;
  const run = (T, sec, env = {}, dt = 1 / 30) => { const ev = []; for (let t = 0; t < sec; t += dt) for (const e of T.step(dt, typeof env === 'function' ? env(T) : env)) ev.push([e, +T.t.toFixed(1)]); return ev; };
  test('ход: почти минуту ничего, потом за минуту с небольшим — точки, три минуты держится, отпускает до нуля; без рывков', () => {
    eq([kOf(-1), kOf(0), kOf(EAT.WAIT), kOf(EAT.WAIT + EAT.IN), kOf(END), kOf(LONG)], [0, 0, 0, 1, 1, 0]); ok(EAT.WAIT >= 45 && EAT.WAIT <= 60 && EAT.HOLD === 180, 'не тот счёт'); let w = 0; for (let t = 0; t < LONG + 3; t += 1 / 30) { const k = kOf(t); ok(Math.abs(k - w) < 0.001, 'рывок на ' + t.toFixed(1)); w = k; }
    const T = makeTrip(); eq([T.on, run(T, 5)], [false, []], 'не ел, а ход идёт:'); T.eat(); ok(T.on); const ev = run(T, LONG + 2); eq(ev.map(e => e[0]), ['crow1', 'crow2', 'crow3', 'over']); eq([T.on, T.k, T.shut, T.ghost], [false, 0, 0, false]);
  });
  test('петухи: первые, вторые, третьи — за полминуты и больше до конца, третьи — ровно когда отпускает; каждый один раз', () => {
    const T = makeTrip(); T.eat(); const at = Object.fromEntries(run(T, LONG).map(e => e)); near(at.crow3, END, 0.2); ok(at.crow2 < END - 20 && at.crow1 < at.crow2 - 20, JSON.stringify(at));
  });
  test('глаз моргает дважды: целое встаёт за закрытым веком и уходит с третьим петухом; отпускает только после', () => {
    const T = makeTrip(), log = []; T.eat(); let top = 0, was = T.shut; for (let t = 0; t < LONG + 4; t += 1 / 60) { const g0 = T.ghost; for (const e of T.step(1 / 60, { ghosts: 2 })) { log.push(e); if (e === 'ghostOn' || e === 'ghostOff') ok(T.shut > 0.99, e + ': веко открыто — ' + T.shut); } if (g0 !== T.ghost) ok(T.shut > 0.99, 'подмена на глазах'); ok(Math.abs(T.shut - was) < 0.08, 'веко дёрнулось'); was = T.shut; top = Math.max(top, T.shut); if (T.ghost) eq(T.k, 1, 'целое видно не в точках:'); }
    eq(log, ['ghostOn', 'crow1', 'crow2', 'crow3', 'ghostOff', 'over']); eq(top, 1);
  });
  test('нечего показать или не готово — не моргает; готово поздно, за полминуты до конца, — уже тоже нет', () => {
    for (const g of [0, 1]) { const T = makeTrip(); T.eat(); ok(!run(T, LONG, { ghosts: g }).some(e => /ghost/.test(e[0])), 'моргнул при ghosts = ' + g); } const T = makeTrip(); T.eat(); ok(!run(T, LONG, T => ({ ghosts: T.t > END - 20 ? 2 : 1 })).some(e => /ghost/.test(e[0])), 'моргнул под самый конец');
  });
  test('полдень идёт — хлеб ждёт, но только пока пусто; наступило — не держит', () => {
    const T = makeTrip(); T.eat(); run(T, 30, { wait: true }); ok(T.t < 0.1, 'время шло: ' + T.t); run(T, EAT.WAIT + 1); ok(T.k > 0); const t = T.t; run(T, 5, { wait: true }); ok(T.t > t + 4, 'встал на полпути');
  });
  test('у огня края отпускает само, отошёл — снова; W смотрит один раз, пока ход полон, и голову поворачивает плавно', () => {
    const T = makeTrip(); T.eat(); run(T, EAT.WAIT + EAT.IN + 1); eq(T.k, 1); run(T, 0.1, { rim: 1 }); eq(T.k, 0); run(T, 0.1, { rim: 0.5 }); ok(T.k > 0.3 && T.k < 0.7); run(T, 0.1); eq(T.k, 1);
    const ev = run(T, 1, { see: true }); eq(ev, [], 'посмотрел сразу:'); ok(run(T, 1, { see: true }).some(e => e[0] === 'gaze')); let w = 0; for (let s = 0; s < 8; s += 1 / 60) { const g = gazeOf(s); ok(Math.abs(g - w) < 0.04, 'голова дёрнулась'); w = g; } eq(gazeOf(EAT.GAZE.UP + 1), 1); eq(gazeOf(20), 0);
    ok(!run(T, 30, { see: true, met: true }).some(e => e[0] === 'gaze'), 'смотрит второй раз');
  });
  test('упал, проснулся, обновил страницу — отпустило сразу; новый хлеб — с начала', () => { const T = makeTrip(); T.eat(); run(T, 130, { ghosts: 2 }); eq([T.k, T.ghost], [1, true]); eq(T.cut(), true); eq([T.on, T.k, T.ghost, T.shut, T.cut()], [false, 0, false, 0, false]); T.eat(); eq([T.t, T.k], [0, 0]); });

  // ── в игре ── (на стенде, без кадра)
  const game = (q = '') => { const g = fireGame('scene=fire&phase=0.3&first=done&rain=off' + q, { game: true, ls: globalThis.localStorage }); g.R.w = 960; g.R.h = 540; return g; };
  test('игра: откусил — хлеба сегодня больше нет, ход пошёл, день помнится; назавтра хлеб лежит снова, но не на глазах', () => {
    const g = game(), { at, S } = g, MEAL = at('MEAL'), D = at('DEEDS').deedMem; eq([MEAL.fresh(), at('TRIP').on, at('eatNow')()], [true, false, 0]); MEAL.bite(); eq([MEAL.fresh(), at('TRIP').on, at('eatMem').n, at('eatMem').day], [false, true, 1, D.day]);
    const m = JSON.parse(globalThis.localStorage.getItem('ardet3d_eat')); eq([m.day, m.n], [D.day, 1], 'не записано:'); at('eatCut')(); D.day++; const [bx, by] = at('BEARD').AT; S.x = bx - 80; S.y = by; S.yaw = -Math.PI / 2; at('eatStep')(0.1); eq(MEAL.fresh(), false, 'появился на глазах:'); S.yaw = Math.PI / 2; at('eatStep')(0.1); eq(MEAL.fresh(), true, 'отвернулся, а хлеба нет:');
  });
  test('игра: пока ходит съевшим, ни письма, ни нового дождя, ни полдня; упал — отпустило сразу', () => {
    const g = game(), { at } = g; at('MEAL').bite(); at('TRIP').t = EAT.WAIT + EAT.IN + 5; g.step(0.2); eq(at('eatNow')(), 1);
    const F = g.frame(); eq([F.grain.k, F.grain.nit, F.plain], [1, 1, true]); eq(g.got.opts.w.keep, true, 'W рассыпался:'); at('fallStart')(); eq([at('TRIP').on, at('eatNow')()], [false, 0], 'упал, а не отпустило:');
  });
  test('игра: не ел — печати точек нет, W ничем не помечен, шаг ничего не считает', () => { const g = game(); g.step(1); const F = g.frame(); eq([F.grain, !!g.got.opts.w.keep, g.at('eatMem').n], [null, false, 0]); });
  test('игра: W поднимает голову к глазам, когда он перед странником, один раз за игру; руки заняты своим', () => {
    const g = game(), { at, S } = g; at('MEAL').bite(); const T = at('TRIP'); T.t = EAT.WAIT + EAT.IN + 1; const w = at('live').w, yaw = at('live').yaw, a = yaw + 0.95, d = 70; S.x = w[0] + Math.sin(a) * d + at('CX'); S.y = (w[2] + Math.cos(a) * d) / at('ZS') + at('CY'); S.yaw = Math.atan2(Math.sin(a), -Math.cos(a)); S.pitch = 0; S.vx = S.vz = 0;
    ok(at('facesW')(), 'W не перед глазами'); g.step(EAT.GAZE.NEED + EAT.GAZE.UP + 1.4); near(S.wHead, Math.atan2(Math.sin(Math.atan2(S.x - at('CX') - w[0], (S.y - at('CY')) * at('ZS') - w[2]) - at('live').yaw), Math.cos(Math.atan2(S.x - at('CX') - w[0], (S.y - at('CY')) * at('ZS') - w[2]) - at('live').yaw)), 0.08, 'смотрит мимо глаз:'); eq(at('eatMem').met, 1); g.step(8); ok(T.gaze < 0, 'так и смотрит'); g.step(6); ok(T.gaze < 0, 'посмотрел второй раз');
  });
  test('игра: городок сгорел — глаз моргнул раз, и дома стоят; на третьем крике моргнул снова, и опять пепел; отпустило — памяти призраков нет', () => {
    const g = game('&burn=4'), { at } = g, T = at('TRIP'), G = at('GHOST'); eq([G.any(), G.on, G.info().mb], [true, false, 0], 'не ел, а уже собрано:'); at('MEAL').bite(); g.step(1); g.frame(); eq(G.info().mb, 0, 'собирает, пока пусто:');
    T.t = EAT.WAIT + EAT.IN - 2; for (let i = 0; i < 4000 && !G.ready(); i++) g.frame(); ok(G.ready(), 'не собралось: ' + JSON.stringify(G.info().work)); ok(G.info().made.length > 20, 'собрано всего ' + G.info().made.length); eq([G.on, G.info().bad.length], [false, 0], 'показаны до моргания или не собрались:');
    let lid = 0; for (let i = 0; i < 400 && !G.on; i++) { g.step(0.05); lid = Math.max(lid, T.shut); } ok(G.on, 'не моргнул'); ok(lid > 0.99, 'дома встали при открытом глазе: ' + lid); eq(g.frame().grain.ghost, true);
    g.step(3); eq([T.shut, G.on], [0, true]); T.t = EAT.WAIT + EAT.IN + EAT.HOLD - 0.2; for (let i = 0; i < 400 && G.on; i++) g.step(0.05); eq(G.on, false, 'третий крик, а дома стоят:'); ok(T.shut > 0.99, 'пропали на глазах'); eq(g.frame().grain.ghost, false);
    g.step(EAT.OUT + 4); eq([T.on, at('eatNow')(), G.info().mb], [false, 0, 0], 'не отпустило:'); eq(g.frame().grain, null);
  });
  test('игра: упал со сгоревшим перед глазами — ни призраков, ни хода; мир собран заново — чужих призраков нет', () => {
    const g = game('&burn=4'), { at } = g, T = at('TRIP'), G = at('GHOST'); at('MEAL').bite(); T.t = EAT.WAIT + EAT.IN + 1; for (let i = 0; i < 4000 && !G.ready(); i++) g.frame(); for (let i = 0; i < 400 && !G.on; i++) g.step(0.05); ok(G.on, 'не моргнул');
    at('fallStart')(); eq([T.on, G.on, G.info().mb, G.info().lamps], [false, false, 0, 0], 'упал, а городок стоит:');
  });
  test('игра: идёт полдень или первый дождь — хлеб ждёт; отпустило — почти минуту ни погоды, ни письма; упал, не евши, — ждать нечего', () => {
    const g = game(), { at } = g, now = at('SKYG').WX.skyNow, T = at('TRIP'); eq(at('eatBusy')(), false); at('MEAL').bite(); const keep = now.noon; now.noon = 0.4; at('eatStep')(1); eq(T.t, 0, 'полдень идёт, а хлеб действует:'); now.noon = -1; at('eatStep')(1); eq(T.t, 1); now.noon = keep;
    eq(at('eatBusy')(), true); T.t = LONG - 0.05; at('eatStep')(0.1); eq([T.on, at('eatBusy')()], [false, true], 'отпустило — и сразу дождь:'); at('S').t += 49; eq(at('eatBusy')(), true); at('S').t += 2; eq(at('eatBusy')(), false); at('eatCut')(); eq(at('eatBusy')(), false, 'упал, не евши, а мир ждёт:');
  });
  test('игра: у огня края точки отпускают сами, отошёл — вернулись; под землёй край ни при чём', () => {
    const g = game(), { at, S } = g, W = at('W'), T = at('TRIP'); at('MEAL').bite(); T.t = EAT.WAIT + EAT.IN + 2; const go = d => { let lo = 0, hi = 14000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (W.D.warpedDist(12679, 11829 + m) < at('RINGS_D') + d) lo = m; else hi = m; } S.x = 12679; S.y = 11829 + lo; at('eatStep')(0.02); return T.k; };
    eq(go(-900), 1, 'далеко от края, а отпускает:'); ok(go(-20) < 0.05, 'у самого огня мир рассыпан: ' + T.k); const mid = go(-270); ok(mid > 0.1 && mid < 0.9, 'отпускает рывком: ' + mid); eq(go(-900), 1, 'отошёл, а точек нет:');
  });
  test('«меньше движения»: веко вдвое медленнее, и игра говорит ходу о нём', () => {
    const lid = calm => { const T = makeTrip(); T.eat(); T.t = EAT.WAIT + EAT.IN; let n = 0; for (let i = 0; i < 2000; i++) { T.step(0.01, { ghosts: 2, calm }); if (T.lid) n++; } return n * 0.01; }; const a = lid(false), c = lid(true); ok(c > a * 1.5, `обычно ${a}, с «меньше движения» ${c}`);
    ok(/TRIP\.step\(dt, \{[^\n]{0,400}calm: CALM \}\)/.test(readFileSync(new URL('../proto3d/main.js', import.meta.url), 'utf8')), 'ход о «меньше движения» не знает');
  });
  test('лбом о камень, которого не видно: глаз моргнул, две секунды видит пепелище и моргает снова; дави хоть сто раз — чаще чем раз в двенадцать секунд не моргнёт, а увиденное пропускает; петух важнее', () => {
    const up = () => { const T = makeTrip(); T.eat(); T.t = EAT.WAIT + EAT.IN; for (let t = 0; t < 12 && !(T.ghost && !T.lid); t += 1 / 60) T.step(1 / 60, { ghosts: 2 }); ok(T.ghost && !T.lid); return T; }, K = EAT.KNOCK;
    const T = up(), log = []; ok(T.knock(), 'не моргнул'); ok(!T.knock(), 'моргает поверх'); let bare = 0, blinks = 1; for (let t = 0; t < 30; t += 1 / 60) { for (const e of T.step(1 / 60, { ghosts: 2 })) log.push([+t.toFixed(2), e]); if (!T.ghost && T.shut < 0.1) bare += 1 / 60; if (T.knock()) blinks++; }
    const g = log.filter(e => /ghost/.test(e[1])); eq(g.slice(0, 2).map(e => e[1]), ['ghostOff', 'ghostOn']); ok(g[0][0] < 0.15, 'веко медленное: ' + g[0][0]); near(g[1][0] - g[0][0], K.LID[1] + K.LID[2] + K.SEE + K.LID[0], 0.1); ok(blinks >= 3 && blinks <= 30 / K.REST + 1, 'за полминуты моргнул ' + blinks);
    { const F = up(), seen = []; eq(F.firm, true, 'первый камень не держит:'); F.knock(); for (let t = 0; t < 14; t += 1 / 60) { F.step(1 / 60, { ghosts: 2 }); if (!F.ghost || (F.lid && F.lid.fast)) ok(F.firm, 'видит камень, а проходит сквозь'); else seen.push(F.firm); } ok(seen.filter(v => !v).length > 60 * 8, 'увидел — и снова упирается в пустоту'); eq(seen.at(-1), true, 'следующий камень не держит:'); const N = makeTrip(); eq(N.firm, true, 'не ел, а камни пропускают:'); } ok(bare > blinks * 1.5, 'пепелища почти не видно: ' + bare);
    const Q = up(); Q.t = END - 3; ok(!Q.knock(), 'перед третьим петухом моргать поздно'); Q.t = END - 4.5; ok(Q.knock()); let off = 0, on = 0; for (let t = 0; t < 12; t += 1 / 60) for (const e of Q.step(1 / 60, { ghosts: 2 })) { if (e === 'ghostOff') off++; if (e === 'ghostOn') on++; } ok(on <= 1 && off === on + 1 && !Q.ghost, 'после петуха целое осталось: ' + [off, on]);
    const N = makeTrip(); ok(!N.knock()); N.eat(); N.t = EAT.WAIT + EAT.IN + 1; ok(!N.knock(), 'целого ещё не видно, а моргает');
  });
  test('игра: ударился лбом — глаз сам опустился к камню у ног и вернулся, а взгляд странника не сбит; пока глаз моргает, мир не пересобирается; остов сгоревшей постройки — тоже камень', () => {
    const g = game('&burn=4'), { at, S } = g, T = at('TRIP'), step = at('step'), M = readFileSync(new URL('../proto3d/main.js', import.meta.url), 'utf8'); at('MEAL').bite(); T.t = 130; T.k = 1; T.ghost = true; S.pitch = 0; const look = () => g.frame().fwd[1], was = look(); ok(T.knock(), 'не ударился'); let low = 9; for (let i = 0; i < 90; i++) { step(1 / 60); if (i % 9 === 8) low = Math.min(low, look()); } ok(low < -0.3, 'камень у ног остался под кадром: ' + low); for (let i = 0; i < 200; i++) step(1 / 60); near(look(), was, 0.03, 'голова не поднялась:'); eq(S.pitch, 0, 'взгляд странника сбит:');
    ok(/hand\.t < 0 && !TRIP\.lid\) \{/.test(M), 'веко застынет на шве'); ok(/blockers\.push\(\{ \.\.\.slab, cols: after, on: null, ruin: true \}\)/.test(M), 'остов постройки держит без ответа');
  });
  test('игра: камень развалины помечен — о него и бьются; целое, что стоит само, метки не несёт', () => {
    const g = game('&burn=4'), B = g.at('blockers'), M = readFileSync(new URL('../proto3d/main.js', import.meta.url), 'utf8'), ruin = B.filter(b => b.ruin); ok(ruin.length > 30, 'камней ' + ruin.length); ok(B.some(b => !b.ruin), 'всё развалина'); eq(ruin.filter(b => b.door || b.sol || b.tree).length, 0);
    ok(/if \(b\.ruin && GHOST\.on && x === nx && y === ny\) lbom = true;/.test(M) && /if \(lbom && going[^\n]*TRIP\.knock\(\)\) USND\.thud\(\);/.test(M), 'ход о камне не знает'); eq(game('&burn=0').at('blockers').filter(b => b.ruin).length, 0, 'городок цел, а развалины держат:');
  });
  test('игра: пора первому дождю — съевший его не начнёт, и почти минуту после тоже; потом пошёл', () => {
    const g = fireGame('scene=xy:12674,14260&phase=0.3', { game: true, ls: globalThis.localStorage }), { at, S } = g, WX = at('SKYG').WX, was = { ...WX.skyMem }, now = { ...WX.skyNow };
    try { WX._resetSky({ play: 1e4, road: 1e4 }); WX.skyNow.fix = null; Object.assign(WX.skyMem, { first: false, play: 1e4, road: 1e4 }); S.wake = null; at('MEAL').bite(); at('TRIP').t = 120; const go = s => { for (let t = 0; t < s; t += 0.1) at('weatherStep')(0.1); };
      go(20); eq(WX.isFirst(), false, 'съел, а подлинник пошёл:'); at('eatCut')(); go(5); eq(WX.isFirst(), false, 'отпустило — и дождь в ту же секунду:'); S.t += 60; go(3); eq(WX.isFirst(), true, 'покой кончился, а дождя нет — проверка ни о чём:'); }
    finally { WX._resetSky(); Object.assign(WX.skyMem, was); Object.assign(WX.skyNow, now); }
  });
  test('игра: нити — только под небом; шаг при полной печати — один щелчок, без прежнего; свет на верху щеглы гасит точки; хлеб сегодня один; «отпустило» глушит всё', () => {
    const g = game(), { at, S } = g, T = at('TRIP'), E = at('eatSound'), H = at('HST'), keep = { step: E.step, stop: E.stop }, got = []; let stops = 0;
    at('MEAL').bite(); T.t = EAT.WAIT + EAT.IN + 2; T.step(0.01, {}); eq(at('eatFrame')([]).nit, 1); const ins = H.inside, gone = H.gone; H.inside = true; H.gone = false; eq(at('eatFrame')([]).nit, 0, 'в доме нити:'); eq(at('eatFrame')([]).rain, 0); H.inside = ins; H.gone = gone;
    const M = readFileSync(new URL('../proto3d/main.js', import.meta.url), 'utf8'), RD = at('RIDE'), old = Object.getOwnPropertyDescriptor(RD, 'glare'); Object.defineProperty(RD, 'glare', { configurable: true, get: () => 1 }); eq(at('eatEye')(), 0, 'на верху щеглы — точки:'); Object.defineProperty(RD, 'glare', { configurable: true, get: () => 0 }); eq(at('eatEye')(), 1); if (old) Object.defineProperty(RD, 'glare', old);
    try { E.step = (dt, o) => got.push(o); E.stop = () => stops++; const w = at('live').w, CX = at('CX'), CY = at('CY'), ZS = at('ZS'); S.x = w[0] + CX + 40; S.y = w[2] / ZS + CY; at('soundStep')(false); S.x += 900; at('soundStep')(false); ok(got.length >= 2 && got[0].w > 0.95 && got.at(-1).w === 0, 'у W не смолкает: ' + got.map(o => o.w)); eq([got[0].k, got[0].on, got[0].house, got[0].under], [1, true, false, false]);
      T.t = LONG - 0.01; at('eatStep')(0.1); eq([T.on, stops > 0], [false, true], 'отпустило, а нити поют:'); }
    finally { E.step = keep.step; E.stop = keep.stop; }
    E.step(1 / 60, { k: 1 }); ok(E.foot < 0.02, 'прежний шаг слышен: ' + E.foot); E.stop(); ok(/if \(eatSound\.foot > 0\.02\) OSND\.step\(tread\.mat, tread\.run, eatSound\.foot,/.test(M) && /quiet: \(\) => quietNow\(\) && !skyHush\(\) && !eatBusy\(\) &&/.test(M) && /hold: eatBusy\(\) \}/.test(M));
    const act = at('BEARD') && at('MEAL'); eq(act.fresh(), false, 'съел, а хлеб лежит:');
  });
  test('игра: W не смотрит сквозь стену и издали — взгляд один за игру', () => {
    const g = game(), { at, S } = g, w = at('live').w, yaw = at('live').yaw, CX = at('CX'), CY = at('CY'), ZS = at('ZS'), put = (a, d) => { S.x = w[0] + Math.sin(a) * d + CX; S.y = (w[2] + Math.cos(a) * d) / ZS + CY; S.yaw = Math.atan2(Math.sin(a), -Math.cos(a)); }; let open = null; S.wHead = 0; for (const q of [0.7, 0.9, -0.7, -0.9, 1.1]) { put(yaw + q, 120); if (at('facesW')()) { open = yaw + q; break; } } ok(open !== null, 'ни с одного места не видно');
    put(open, 200); eq(at('facesW')(), false, 'с двухсот единиц взгляда не разобрать, а он потрачен:'); put(open, 120); const B = at('blockers'), mx = (S.x + w[0] + CX) / 2, my = (S.y + w[2] / ZS + CY) / 2; B.push({ x: mx, y: my, r: 12 }); eq(at('facesW')(), false, 'смотрит сквозь стену:'); B.pop(); eq(at('facesW')(), true);
    const p = S.pitch, y = S.yaw; S.pitch = -0.9; eq(at('facesW')(), false, 'смотрит в землю, а взгляд потрачен:'); S.pitch = p; S.yaw = y + 0.75; eq(at('facesW')(), false, 'W за краем кадра:'); S.yaw = y; g.R.w = 390; g.R.h = 844; S.yaw = y + 0.3; eq(at('facesW')(), false, 'за краем узкого кадра телефона:'); g.R.w = 960; g.R.h = 540; eq(at('facesW')(), true); S.yaw = y; S.lookOpen = true; eq(at('facesW')(), false); S.lookOpen = false;
    S.wHead = open - yaw; eq(at('facesW')(), false, 'голова уже смотрит сюда — поворота не увидишь:'); eq(at('seesW')(), true); S.wHead = 0;
    const T = at('TRIP'), M = at('eatMem'); M.met = 0; at('MEAL').bite(); T.t = 130; T.k = 1; T.gaze = EAT.GAZE.UP + 0.1; at('metStep')(0.5); eq(M.met, 0); S.yaw = y + Math.PI; at('metStep')(5); eq(M.met, 0, 'отвернулся, а записано, что встретились:'); S.yaw = y; at('metStep')(0.6); eq(M.met, 1, 'смотрели друг на друга, а не записано:');
    M.met = 0; T.gaze = -1; S.wHead = 0.12; put(yaw + 0.3, 60); M.met = 0; T.t = 130; T.k = 1; if (at('seesW')()) { eq(at('facesW')(), false, 'стоит прямо перед ним — поворота нет, а взгляд уже потрачен:'); for (let i = 0; i < 17; i++) at('metStep')(1); eq(at('facesW')(), true, 'стоит прямо перед ним, ждёт — а W так и не посмотрел:'); } else ok(false, 'стенд: W не видно спереди');
  });
  test('W смотрит вниз, к глазам, и в правом глазу у него — дневное небо; отвёл взгляд — глазница чёрная, как была', () => {
    const M = readFileSync(new URL('../proto3d/main.js', import.meta.url), 'utf8'), R = readFileSync(new URL('../proto3d/render.js', import.meta.url), 'utf8'), build = (sky, nod) => { const sim = J.settleWSim(J.makeWSim(), 100, 0); sim.sky = sky; sim.jug.nod = nod; return J.buildW(new Mesh(), 100, 0, sim); };
    const day = m => { const P = []; for (let i = 0; i < m.a.length; i += 4) if (Math.abs(m.a[i + 1] - C.DAY) < 1e-6) P.push([m.p[i / 4 * 3], m.p[i / 4 * 3 + 1], m.p[i / 4 * 3 + 2]]); return P; }, wide = P => Math.max(...P.map(p => p[0])) - Math.min(...P.map(p => p[0]));
    const a = build(0, 0), b = build(1, 0), c = build(0.4, 0), n = build(1, 0.3); eq(day(a).length, 0, 'небо в глазу всегда:'); const near1 = P => P.reduce((s, p) => s + p[0], 0) / P.length, cross = []; for (let i = 0; i < b.a.length; i += 4) { const q = i / 4 * 3; if (Math.abs(b.a[i + 1] - C.CINNABAR) < 1e-6 && b.p[q + 1] > 36.6 && b.p[q + 1] < 39.6 && b.p[q + 2] > 5.2) cross.push([b.p[q], 0]); } ok(day(b).length >= 8 && day(b).every(p => p[1] > 35 && p[1] < 42 && p[2] > 5), 'небо не на лице'); ok(cross.length && near1(day(b)) > near1(cross) + 0.5, 'небо не в правом глазу: ' + [near1(day(b)), near1(cross)]); ok(wide(day(c)) < 0.6 * wide(day(b)) && wide(day(b)) < 2.4, 'не раскрывается от середины'); const y = P => P.reduce((s, p) => s + p[1], 0) / P.length; ok(y(day(n)) < y(day(b)) - 0.8, 'голову не наклонил');
    ok(/J\.nod = gz > 0 \? gz \* clamp\(/.test(M) && /live\.sim\.sky = smooth\(/.test(M)); ok(/0\.66, id, uKeep > 0\.5 \? 0\.25 : 0\.0\)/.test(R), 'точками небо в глазу рассыплется');
  });
  test('у огня края целое уходит под веком, пока мир ещё рассыпан весь, — и в этот раз больше не встаёт', () => {
    const T = makeTrip(); T.eat(); T.t = EAT.WAIT + EAT.IN; for (let t = 0; t < 12 && !(T.ghost && !T.lid); t += 1 / 60) T.step(1 / 60, { ghosts: 2 }); let shut = 0, k = 1, ev = []; for (let t = 0; t < 2 && T.ghost; t += 1 / 60) { ev.push(...T.step(1 / 60, { ghosts: 2, brink: true })); shut = T.shut; k = Math.min(k, T.k); } eq(ev, ['ghostOff']); ok(shut > 0.99, 'пропало на глазах'); eq(k, 1, 'мир уже не весь в точках:');
    for (let t = 0; t < 40; t += 1 / 60) ev.push(...T.step(1 / 60, { ghosts: 2 })); eq(ev.filter(e => /ghost/.test(e)).length, 1, 'отошёл — и снова моргает:'); ok(!T.knock()); T.eat(); eq(T.spent, false);
    const g = game('&burn=4'), { at, S } = g, W = at('W'), R = at('RINGS_D'), dist = d => { let lo = 0, hi = 14000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (W.D.warpedDist(12679, 11829 + m) < R + d) lo = m; else hi = m; } S.x = 12679; S.y = 11829 + lo; }, Q = at('TRIP'), step = Q.step; let env = null; Q.step = (dt, e) => { env = e; return []; }; at('MEAL').bite(); dist(-900); at('eatStep')(0.1); eq([env.brink, env.rim], [false, 0]); dist(-500); at('eatStep')(0.1); eq([env.brink, env.rim], [true, 0], 'край уже гасит точки, а веко ещё не закрыто:'); dist(-100); at('eatStep')(0.1); ok(env.brink && env.rim > 0.9); Q.step = step;
  });
  test('игра: печать точками собирается загодя — по программе за раз, пока пусто; не ел — не собирается', () => {
    const g = game(), { at } = g; let n = 0; g.R.warmGrain = () => ++n >= 8; g.step(2); eq(n, 0, 'не ел, а собирает:'); at('MEAL').bite(); const was = []; for (let i = 0; i < 100; i++) { const m = n; g.step(0.1); was.push(n - m); } eq(n, 8, 'собрано:'); ok(Math.max(...was) === 1, 'разом несколько');
  });
  test('игра: городок цел — моргать нечему', () => { const g = game(), { at } = g, T = at('TRIP'); at('MEAL').bite(); T.t = EAT.WAIT + EAT.IN + 1; for (let i = 0; i < 40; i++) g.frame(); let lid = 0; for (let i = 0; i < 300; i++) { g.step(0.05); lid = Math.max(lid, T.shut); } eq([lid, at('GHOST').on], [0, false]); });
}
