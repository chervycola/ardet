// «На полях», звук (proto3d/marginsound.js; weave/MARGIN_ROT_2026-12-31.md §4.5): вместо звука — запись узлов (test/proto3d.mjs tapeAudio): кто поставлен, когда, с какой силой и куда идёт.
// Счёт листа настоящий (margin.js), странник ходит по записи; зёрна и дорожку меряем отсчётами
export default async function (T0) {
  const { test, ok, eq, near, tapeAudio } = T0, S = await import('../proto3d/marginsound.js'), M = await import('../proto3d/margin.js'), U = await import('../proto3d/undersound.js'), O = await import('../proto3d/oversound.js'), SG = await import('../proto3d/soundgrain.js'), { loudOf } = await import('../proto3d/postsound.js'), { readFileSync } = await import('node:fs');
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), DB = v => 20 * Math.log10(Math.max(1e-9, v)), dice = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // странник на листе: way(t) → ход, ед/с (прямо на юг); шаг за шагом — как margingame.js step; sound: false — счёт идёт, а звука не зовут
  const walker = (o = {}) => { const st = M.makeMargin({ seed: o.seed || 5, x: 0, y: 0 }), P = { x: 0, y: 0, yaw: o.yaw || 0 }, ev = []; return { st, P, ev, step(dt, v, sound = true) {
    P.y += v * dt; const E = { dt, x: P.x, y: P.y, vx: 0, vy: v, look: P.yaw, going: v > 0, depth: 0.5, calm: !!o.calm, w: null, things: o.things || [], home: [0, -200], doodleAt: d => { const k = (d.u * 5) % 1; return { x: d.x + 8 * Math.cos(d.u * 20), y: d.y, h: 12 + 9 * Math.sin(d.u * 20), down: k > 0.12 }; } };
    for (const e of M.marginStep(st, E)) { ev.push([e, st.t]); if (sound) S.event(e, st, P); } if (sound) S.tick(st, P, dt); } }; };
  const play = (T, w, sec, v, fps = 60, see) => T.go(sec, t => { w.step(1 / fps, typeof v === 'function' ? v(w.st.t) : v); if (see) see(t); }, fps);
  const ones = T => T.nodes.filter(n => n.kind === 'BufferSource' && !n.loop && n.on !== undefined).sort((a, b) => a.on - b.on), loops = T => T.live().filter(n => n.loop || n.kind === 'Oscillator');
  const down = n => { const L = []; for (let q = n.to[0]; q; q = q.to && q.to[0]) L.push(q); return L; }, loud = n => { const g = down(n).find(q => q.kind === 'Gain').gain; return g.v0; }, side = n => down(n).find(q => q.kind === 'StereoPanner').pan.v0, lids = n => down(n).filter(q => q.kind === 'BiquadFilter' && q.type === 'lowpass').map(q => q.frequency.v0);
  const ear = n => loudOf(n.buffer.getChannelData(0), n.buffer.sampleRate) + DB(loud(n));                // не вершина, а как громко: у двух зёрен одного имени вершины разные
  const name = n => { for (const k in S.GRAIN) if (Math.abs(n.buffer.length - Math.ceil(S.GRAIN[k][0] * 48000)) < 1) return k; return '?'; };                // чьё зерно: у каждого имени своя длина
  // ручка грифеля: та, куда приходит дорожка, помноженная на дрожь руки
  const pencil = T => { const src = T.nodes.find(n => n.kind === 'BufferSource' && n.loop && n.buffer.length > 48000 * 2 && n.buffer.sampleRate === 48000 && n.to[0] && n.to[0].kind === 'Gain'), hand = src.to[0]; return { src, lead: hand.to[0], wood: hand.to[1] }; };

  test('до жеста, без звука в браузере и во сне — ни узла, что бы ни звали; проснулся — накопленного не слышно', () => {
    const all = w => { play({ go: (sec, f) => { for (let i = 0; i < sec * 60; i++) f(i / 60); } }, w, 7, t => (t < 6 ? 104 : 0)); S.pull(1); S.riffle(5); S.shut(); S.hush(); };
    tapeAudio(T => { all(walker()); eq([T.ctx, T.nodes.length], [0, 0], 'до жеста — контекстов и узлов:'); }, { nav: { userActivation: { hasBeenActive: false } } });
    tapeAudio(T => { all(walker()); eq(T.nodes.length, 0, 'браузер без звука:'); }, { win: false });
    for (const state of ['suspended', 'interrupted']) tapeAudio(T => { const w = walker(); play(T, w, 5, 104); eq([T.ctx, T.nodes.length], [1, 1], state + ' — а узлы есть:'); T.state = 'running'; T.go(0.2); eq(T.nodes.length, 1, 'проснулся — и грянуло накопленное:'); play(T, w, 0.1, 104); ok(T.nodes.length > 20, 'проснулся и молчит'); }, { state });
  });

  test('пока лист не позвали, он не тратит случая: ряд Math.random один на весь мир, и у чужих проверок с зерном он бы сдвинулся', () => tapeAudio(T => {
    const real = Math.random; let n = 0; Math.random = () => { n++; return real(); }; try { ok(U.anew.length > 5, 'памяти звука нет'); for (const f of U.anew) f(); S.hush(); } finally { Math.random = real; } eq(n, 0, 'взято случайных чисел:');
  }));

  test('ушёл с листа или упал — смолкает всё до последнего узла, и снова зовут — встаёт заново', () => {
    for (const fell of [false, true]) for (const v of [46, 104, 0]) tapeAudio(T => {
      const w = walker(); play(T, w, 7, 104); play(T, w, 3, v); ok(loops(T).length >= 4, 'листа не слышно'); if (fell) M.marginEnd(w.st); if (!v) S.riffle(40); S.hush(); const n = T.nodes.length; for (const q of ones(T)) if (q.on + q.buffer.length / q.buffer.sampleRate > T.t + 0.6) ok(q.end <= T.t + 0.25, name(q) + ' звучит после тишины'); T.go(0.7); eq(T.live().length, 0, `${fell ? 'упал' : 'ушёл'}, ${v}: ещё живёт:`); eq(T.nodes.length, n, 'после тишины ставят узлы:');
      eq(T.bus().length ? T.bus()[0].from.filter(q => !q.off && q.from.length).length : 0, 0, 'ручки не сняты:'); play(T, walker(), 1, 46); ok(loops(T).length >= 4, 'второй раз — тихо'); S.hush(); T.go(0.7); });
    tapeAudio(T => { S.hush(); S.hush(); T.go(0.5); eq(T.nodes.length, 0, 'тишина до первого звука ставит узлы:'); });
  });

  test('перестали звать (шов, вкладка, бумага) — за четыре секунды сходит само', () => tapeAudio(T => { const w = walker(); play(T, w, 5, 60); T.go(4.2); eq(T.live().length, 0, 'живёт без хозяина:'); play(T, w, 1, 60); ok(loops(T).length >= 4, 'позвали — молчит'); }));

  test('минута бега: узлов не копится — петель столько же, что в первые секунды, разовых разом — горсть; всё идёт через общий выход', () => tapeAudio(T => {
    const w = walker(); play(T, w, 6, 104); const a = loops(T).length, flt = () => T.nodes.filter(n => n.kind === 'Delay').length, d0 = flt(); ok(a >= 4 && a <= 9, 'петель ' + a); let top = 0; const made = T.nodes.length;
    play(T, w, 60, 104, 60, () => { top = Math.max(top, T.live().length); }); eq([loops(T).length, flt()], [a, d0], 'связка выросла:'); ok(top < a + 14, `источников разом до ${top} при ${a} петлях`); const per = (T.nodes.length - made) / 60; ok(per > 15 && per < 75, `узлов в секунду ${per.toFixed(0)}`);
    eq(T.out().length, 1, 'мимо общей громкости:'); eq(T.bus().length, 1, 'мимо общего выхода:');
  }));

  test('рывки: не чаще двенадцати в секунду при любых кадрах; чем реже, тем крупнее лист; каждый удар — в свой рывок, взмах — перед ним', () => {
    const flips = (haste, fps) => tapeAudio(T => { const w = walker(); play(T, w, 0.1, 104, fps); const L = []; T.go(10, () => { w.st.haste = haste; w.step(1 / fps, 104); }, fps); for (const n of ones(T)) L.push([name(n), n.on]); return { L, jumps: w.ev.filter(e => e[0] === 'jump').length }; }), kinds = ['card', 'leaf', 'page', 'slap'], seen = [];
    for (const [i, h] of [[0, 0.4], [1, 0.6], [2, 0.75], [3, 0.95]]) for (const fps of [20, 30, 60, 120]) { const { L, jumps } = flips(h, fps), F = L.filter(q => kinds.includes(q[0])), gap = F.slice(1).map((q, k) => q[1] - F[k][1]); eq([...new Set(F.map(q => q[0]))], [kinds[i]], `спешка ${h}: листы не те:`); ok(F.length >= jumps * 0.7 && F.length <= jumps, `спешка ${h}, кадров ${fps}: рывков ${jumps}, листов ${F.length}`);
      ok(F.length <= 10 * 12.2 + 1 && Math.min(...gap) > 1 / 12.4, `спешка ${h}, кадров ${fps}: листов ${F.length} за десять секунд, ближе всего ${Math.min(...gap).toFixed(3)}`); if (fps === 60) { seen.push(F.length); if (i > 1) { const W = L.filter(q => q[0] === 'waft').map(q => q[1]); ok(W.length >= F.length - 2, 'взмаха нет'); ok(F.slice(2).every(f => W.some(t => f[1] - t > 0.03 && f[1] - t < 0.2)), 'взмах не перед ударом'); } } }
    ok(seen[0] > seen[1] && seen[1] > seen[2] && seen[2] > seen[3], 'листов: ' + seen);
    tapeAudio(T => { const w = walker(); w.st.fps = 12; for (let k = 0; k < 3000; k++) { T.go(0.004); S.event('jump', w.st, w.P); } ok(ones(T).length <= 12 * 12.2 + 1, 'зовут двести пятьдесят раз в секунду — листов за двенадцать секунд: ' + ones(T).length); });
    tapeAudio(T => { const w = walker({ calm: true }); play(T, w, 8, 104); eq(ones(T).filter(n => [...kinds, 'waft'].includes(name(n))).length, 0, '«меньше движения»: кадр не рвётся, а листы хлопают:'); });
  });

  test('общая сила листов ровная: чаще — тише, и в секунду выходит поровну; ни один не громче шага и ни один не резок', () => {
    const PS = [['card', 12], ['leaf', 8], ['page', 4], ['slap', 2.5]].map(([n, f]) => S.LOUD[n] + 10 * Math.log10(f)); ok(Math.max(...PS) - Math.min(...PS) < 2, 'в секунду, дБ: ' + PS.map(v => v.toFixed(1)));
    for (const k in S.LOUD) ok(S.LOUD[k] <= -50 && S.LOUD[k] >= -62, k + ': ' + S.LOUD[k]); ok(Object.keys(S.GRAIN).every(k => k in S.LOUD), 'громкость не у всех');
    tapeAudio(T => { const w = walker(); play(T, w, 12, 104); play(T, w, 14, 0); S.riffle(20); S.shut(); const v = ones(T).map(n => DB(loud(n) * 0.5 * Math.SQRT1_2)); ok(v.length > 60 && Math.max(...v) <= -26.9, 'вершина на выходе, дБ: ' + Math.max(...v).toFixed(1)); });
  });

  test('штрих начинается там, где его проводит карандаш, — при любой частоте кадров; доля пути по бумаге та же, что в счёте', () => {
    { const st = M.makeMargin({ seed: 5 }); let dn = 0, n = 0; for (let t = 0; t < 40; t += 1 / 480) { M.marginStep(st, { dt: 1 / 480, x: 0, y: 40 * t, vx: 0, vy: 40, look: 0, going: true, depth: 0.5, things: [], home: [0, 0] }); const u = st.ph % 1; if (!st.arm) { n++; if (st.tip.press > 0 !== u < S.MSN.DOWN) dn++; } } ok(n > 9000 && dn < n * 0.002, `доля разошлась: ${dn} из ${n}`); }
    for (const fps of [60, 120]) tapeAudio(T => { const w = walker(), tru = []; let was = -1; play(T, w, 14, 40, fps, t => { const n = Math.floor(w.st.ph); if (n !== was && w.st.tip.press > 0) { tru.push(t - (w.st.ph - n) / w.st.rate); was = n; } }); const L = pencil(T).lead.gain.ev.filter(e => e.k === 'set' && e.v === 0).map(e => e.t), off = tru.slice(1).map(t => Math.min(...L.filter(q => q > t - 0.002).map(q => q - t))); ok(off.length > 40 && Math.max(...off) - Math.min(...off) < 0.003, `при ${fps} кадрах штрихи дрожат: от ${(1000 * Math.min(...off)).toFixed(0)} до ${(1000 * Math.max(...off)).toFixed(0)} мс`); });      // между кадрами, а не по кадрам
    const starts = fps => tapeAudio(T => { const w = walker(), t0 = T.t, L = []; play(T, w, 14, 40, fps); for (const e of pencil(T).lead.gain.ev) if (e.k === 'set' && e.v === 0) L.push(e.t - t0); return L; });      // каждый штрих встаёт с нуля
    const a = starts(120), b = starts(30), c = starts(60); ok(a.length > 45 && a.length < 90, 'штрихов за 14 с: ' + a.length); for (const [q, f] of [[b, 30], [c, 60]]) { ok(Math.abs(q.length - a.length) <= 2, `при ${f} кадрах штрихов ${q.length}, при 120 — ${a.length}`); let far = 0; for (let i = 0; i < Math.min(12, q.length); i++) far = Math.max(far, Math.min(...a.map(t => Math.abs(t - q[i])))); ok(far < 0.045, `при ${f} кадрах штрих сбит на ${(far * 1000).toFixed(0)} мс`); }
  });

  test('ход живой: рука не стучит ровно — штрихи разной длины, силы и с передышками', () => tapeAudio(T => {
    const w = walker(); play(T, w, 20, 40); const g = pencil(T).lead.gain.ev, L = g.filter(e => e.k === 'set' && e.v === 0).map(e => e.t), gap = L.slice(1).map((t, i) => t - L[i]).filter(v => v < 1.2), mean = gap.reduce((p, q) => p + q) / gap.length, dev = Math.sqrt(gap.reduce((p, q) => p + (q - mean) ** 2, 0) / gap.length) / mean; ok(dev > 0.15, 'ровно, как станок: разброс ' + dev.toFixed(2)); ok(gap.some(v => v > mean * 1.5), 'передышек нет');
    const top = L.slice(0, -1).map((t, i) => Math.max(...g.filter(e => e.t >= t && e.t < L[i + 1]).map(e => e.v))); ok(Math.max(...top) / Math.min(...top) > 1.5 && Math.max(...top) / Math.min(...top) < 4, 'сила: ' + (Math.max(...top) / Math.min(...top)).toFixed(2));
  }));

  test('щелчков нет: ручки карандаша едут, а не прыгают, — и на ходу, и на бегу, и когда рисует, и когда его бросили на полуслове', () => tapeAudio(T => {
    const w = walker(); let was = null, top = 0, jump = 0; const look = () => { const q = pencil(T); for (let t = T.t; t < T.t + 1 / 60; t += 0.0005) { const v = q.lead.gain.at(t); if (was !== null) jump = Math.max(jump, Math.abs(v - was)); was = v; top = Math.max(top, v); } }; play(T, w, 4, 40, 60, look); play(T, w, 4, 104, 60, look); play(T, w, 14, 0, 60, look); play(T, w, 2, 60, 60, look);
    ok(top > 0.02 && jump < top * 0.35, `за полмиллисекунды ${(jump / top).toFixed(2)} всей силы`);
  }));

  test('сторона и даль: справа — справа, слева — слева; дальше — тише, а доска почти та же; за спиной глуше, но карандаш остаётся карандашом', () => {
    const at = (x, y) => tapeAudio(T => { const st = M.makeMargin({ seed: 5 }), P = { x: 0, y: 0, yaw: 0 }; Object.assign(st.tip, { x, y, press: 0.8, mode: 'lead' }); T.go(1, () => { st.ph += 5 / 60; st.tip.press = st.ph % 1 < 0.62 ? 0.8 : 0; S.tick(st, P, 1 / 60); }); const q = pencil(T), ear = T.nodes.filter(n => n.kind === 'StereoPanner' && Math.abs(n.pan.v0) === 1).map(p => [p.pan.v0, p.from[0].gain.at(T.t), p.from[0].from[0].frequency.at(T.t), p.from[0].from[0].from[0].delayTime.at(T.t)]).sort((a, b) => a[0] - b[0]), lid = T.nodes.filter(n => n.kind === 'Delay')[0].from[0], inn = lid.from[0], desk = q.wood.to.map(b => b.to[0].to[0]).filter(g => g !== q.wood.to[0].to[0].to[0])[0]; return { L: ear[0], R: ear[1], lid: lid.frequency.at(T.t), v: inn.gain.at(T.t), desk: desk.gain.at(T.t) }; });
    // взгляд на юг (yaw 0): запад — справа, x — восток
    const r = at(-80, 0), l = at(80, 0), f = at(0, 80), far = at(0, 400), b = at(0, -80); ok(r.R[1] > r.L[1] * 2 && r.L[3] > r.R[3] + 0.0002 && r.L[2] < r.R[2], 'справа не справа: ' + JSON.stringify([r.L, r.R])); ok(l.L[1] > l.R[1] * 2 && l.R[3] > l.L[3] + 0.0002, 'слева не слева'); near(f.L[1], f.R[1], 0.02, 'прямо — а набок:');
    ok(far.v < f.v * 0.6 && far.v > 0.3, `вдали: ${far.v.toFixed(2)} из ${f.v.toFixed(2)}`); ok(far.desk > f.desk * 0.6, `доска вдали: ${far.desk.toFixed(2)} из ${f.desk.toFixed(2)}`); ok(b.lid < f.lid * 0.7 && b.lid > 4000, 'за спиной крышка ' + b.lid.toFixed(0)); ok(b.v < f.v, 'за спиной не тише');
  });

  test('вдогонку грифель крошится раз в несколько секунд, шагом — никогда', () => { const snaps = v => tapeAudio(T => { const w = walker(); play(T, w, 40, v); return ones(T).filter(n => name(n) === 'snap').map(n => n.on); }), L = snaps(104), g = L.slice(1).map((t, i) => t - L[i]); ok(L.length >= 5 && L.length <= 15, 'за сорок секунд бега: ' + L.length); ok(Math.min(...g) > 2.4, 'подряд: ' + Math.min(...g)); eq(snaps(40).length, 0, 'шагом крошится:'); });

  test('фигуры: осталась — почти ничего, тише всех; вошла — лист на лист, и каждый чуть выше; сошлись все — стопку подровняли, один раз', () => tapeAudio(T => {
    const w = walker(); play(T, w, 7, 104); const n0 = w.st.men.length, left = ones(T).filter(n => name(n) === 'crumb'); eq(left.length, w.ev.filter(e => e[0] === 'men').length, 'крошек и фигур:'); play(T, w, 14, 0); const L = ones(T).filter(n => name(n) === 'sheet'); eq(L.length, n0, 'листов и вошедших:'); const r = L.map(n => n.playbackRate.v0); ok(r.every((v, i) => !i || v > r[i - 1]), 'не выше прежней: ' + r.map(v => v.toFixed(2))); ok(r[r.length - 1] / r[0] > 1.5 && r[r.length - 1] / r[0] < 2.1, 'от первой до последней: ' + (r[r.length - 1] / r[0]).toFixed(2));
    const st = ones(T).filter(n => name(n) === 'stack'); eq(st.length, 1, 'стопку ровняли:'); ok(st[0].on > L[L.length - 1].on + 0.2, 'раньше последнего листа'); eq(Math.min(...Object.values(S.LOUD)), S.LOUD.crumb, 'осталась — не тише всех:');
  }));

  test('дыхание: только стоящему, раз в несколько секунд; пошёл — не слышно; пока рука ведёт рисунок, его держат, довела — выдох', () => tapeAudio(T => {
    const w = walker(), nose = () => T.nodes.filter(n => n.kind === 'BufferSource' && !n.loop && n.on !== undefined && n.buffer.sampleRate === 24000); play(T, w, 20, 46); eq(nose().length, 0, 'дышит идущему:');
    const t0 = T.t, D = []; let on = false; play(T, w, 45, 0, 60, t => { const d = w.st.tip.mode === 'doodle' && !(w.st.doodles.at(-1).u >= 1); if (d !== on) { D.push(t); on = d; } }); const L = nose().map(n => n.on), g = L.slice(1).map((t, i) => t - L[i]); ok(L[0] > t0 + 2.2, 'задышал сразу'); ok(L.length >= 8 && L.length <= 24, 'вздохов за 45 с: ' + L.length); ok(Math.min(...g) > 1.1, 'частит: ' + Math.min(...g)); ok(D.length >= 4, 'рисунков не было'); for (let i = 0; i + 1 < D.length; i += 2) { ok(!L.some(t => t > D[i] + 0.05 && t < D[i + 1]), 'дышит, пока рисует'); const out = nose().find(n => n.on >= D[i + 1]); ok(out && out.on < D[i + 1] + 1.2 && out.buffer.length > 24000 * 1.3, 'довёл — и не выдохнул'); }
    const live = nose().at(-1); ok(DB(loud(live) * 0.5 * Math.SQRT1_2) < -46, 'дышит громко'); const G = down(live).find((q, i) => i > 0 && q.kind === 'Gain'); play(T, w, 1, 60); ok(G.gain.at(T.t) < 0.01, 'пошёл — а дышит');
  }));

  test('рисунок на полях: длинную черту тянут в несколько движений, а не одним ровным шумом; точка перед ней тише её самой', () => tapeAudio(T => {
    const w = walker(), D = []; let on = false; play(T, w, 18, 0, 60, t => { const d = w.st.tip.mode === 'doodle' && w.st.tip.press > 0; if (d && !on) D.push([t, t]); if (d) D[D.length - 1][1] = t; on = d; }); const long = D.filter(q => q[1] - q[0] > 1), G = pencil(T).lead.gain.ev.filter(e => e.k === 'to'); ok(long.length >= 3, 'длинных черт: ' + long.length);
    for (const [a, b] of long) { const v = G.filter(e => e.t > a + 0.15 && e.t < b).map(e => e.v), top = Math.max(...v); let dips = 0, low = false; for (const x of v) { if (!low && x < 0.45 * top) dips++; low = x < 0.45 * top; } ok(dips >= 1 && dips / (b - a) < 9, `черта в ${(b - a).toFixed(1)} с: заминок ${dips}`); }
    const dots = ones(T).filter(n => name(n) === 'dot' && D.some(q => Math.abs(q[0] - n.on) < 0.05)); ok(dots.length >= D.length - 1, 'черта без касания'); ok(Math.max(...dots.map(ear)) < S.LOUD.dot + 9.03 - 8, 'точка громче черты: ' + Math.max(...dots.map(ear)).toFixed(1));
  }));

  test('думает — стучит о стол дважды, в тот миг, когда остриё внизу; второй раз слабее', () => tapeAudio(T => { const w = walker(); let low = 9; play(T, w, 24, 0, 60, () => { if (w.ev.length && w.ev[w.ev.length - 1][0] === 'tap' && w.st.t - w.ev[w.ev.length - 1][1] < 1e-6) low = Math.min(low, 1) && Math.max(0, w.st.tip.h); }); const L = ones(T).filter(n => name(n) === 'tuk'); eq(L.length, w.ev.filter(e => e[0] === 'tap').length, 'стуков:'); ok(L.length >= 6 && L.length % 2 === 0, 'парами: ' + L.length); for (let i = 0; i < L.length; i += 2) { ok(L[i + 1].on - L[i].on < 0.25, 'не парой'); ok(ear(L[i + 1]) < ear(L[i]) - 1, 'второй не слабее'); } ok(low < 0.8, 'остриё над столом: ' + low); }));

  test('упал: половина штриха — и нет её. Мимо общего выхода: его падение гасит плавно; потом — ничего, и из тишины встаёт воздух комнаты', () => {
    for (const v of [46, 104]) for (const more of [0, 0.05, 0.1, 0.15]) tapeAudio(T => {
      const w = walker(); play(T, w, 5 + more, v); const q = pencil(T), t = T.t; M.marginEnd(w.st); S.hush(); U.fallHush(); const g = T.nodes.find(n => n.kind === 'Gain' && n.to.includes(T.out()[0]) && n.from.some(p => p.kind === 'StereoPanner')); ok(g, 'обрыв идёт через общий выход'); let top = 0; for (let x = t; x < t + 0.06; x += 0.001) top = Math.max(top, q.lead.gain.at(x)); ok(top > 0.008, `штриха не слышно: ${top.toFixed(4)}`); ok(g.gain.at(t + 0.06) > 0.99 && g.gain.at(t + 0.066) < 0.01, 'не обрыв, а спад'); T.go(0.5); eq(T.live().length, 0, 'после обрыва живёт:');
      const n = T.nodes.length; let f = 0.5; T.go(4.4, () => { f += 1 / 60; S.pull(f); }); const air = T.live().filter(q => q.loop); ok(air.length >= 2 && T.nodes.length - n < 24, 'комнаты не слышно'); T.go(4); eq(T.live().length, 0, 'комната осталась в игре:'); });
  });

  test('журнал: листают хоть по одной, хоть пачкой; вырванное — провал; закрыли — шлепок сразу', () => {
    tapeAudio(T => { eq(S.riffle(1) > 0, true); eq(ones(T).map(name), ['waft', 'page'], 'лист, взятый рукой:'); T.go(0.07); S.riffle(1); T.go(0.07); S.riffle(1, true); eq(ones(T).map(name).sort(), ['gap', 'leaf', 'page', 'waft'], 'подряд — края, вырванное — провал:'); eq([S.riffle(0), S.riffle(-3)], [0, 0], 'ничего не листали:'); T.go(1); S.shut(); const c = ones(T).at(-1); eq([name(c), c.on <= T.t + 1e-9], ['cover', true], 'обложка:'); });
    tapeAudio(T => { const L = '0'.repeat(20) + '1111' + '0'.repeat(12), sec = S.riffle(L), F = ones(T); eq(F.map(n => (name(n) === 'gap' ? 1 : 0)).join(''), L, 'провал не там:'); ok(sec > 0.9 && sec < 2.6, 'пачка за ' + sec.toFixed(2)); const g = F.slice(1).map((n, i) => n.on - F[i].on); ok(g[1] > g[16], 'не разгоняется'); S.riffle(999); ok(ones(T).length <= 36 + 96, 'листает без конца'); });
    tapeAudio(T => { S.shut(); T.go(1); U.fallHush(); T.go(1); S.shut(); ok(down(ones(T).at(-1)).includes(T.out()[0]), 'после падения журнал звучит в снятый выход'); });
    tapeAudio(T => { const sec = S.riffle(12, false, 0.95), F = ones(T); eq(F.length, 12); ok(sec > 0.8 && sec < 1.1 && F.at(-1).on < 1, 'двенадцать листов за ' + sec.toFixed(2)); });
  });

  test('на листе — бумага под ногой: материал свой, той же силы, что прочие; ветра пустыни и зова края нет', () => {
    ok(SG.FEET.page && O.FOOT_LV.page > 0.04 && O.FOOT_LV.page < 0.12, 'шага по бумаге нет'); tapeAudio(T => { O.step('page', 0); eq(ones(T).length, 2, 'пятка и носок:'); });
    const mn = read('proto3d/main.js'); for (const [re, what] of [[/const underFoot = \(\) => MGAME\.on \? 'page' : OSND\.footing\(/, 'под ногой — песок'], [/OSND\.wind\(MGAME\.on \? 0 : W\.wind\.at/, 'на листе дует'], [/USND\.edgeCall\(on && !MGAME\.on \?/, 'на листе поёт зов края'], [/if \(F\.elem === PAGE && FALL_Q === null\) MSND\.pull\(F\.t\);/, 'в падении комнаты не слышно']]) ok(re.test(mn), what);
  });

  test('из чего слеплено: края в ноль, постоянной нет, вершина — единица; выше девяти тысяч герц на выходе — ничего; дорожка сходится в петлю', () => {
    const sr = 48000, part = (d, lo, hi) => { let a = 0, b = 0, e = 0, all = 0; const N = 2048; for (let i = 0; i + N <= Math.min(d.length, N * 12); i += N) for (let k = 4; k < N / 2; k += 7) { const w = 2 * Math.PI * k / N; a = b = 0; for (let j = 0; j < N; j += 1) { const h = d[i + j] * (0.5 - 0.5 * Math.cos(2 * Math.PI * j / N)); a += h * Math.cos(w * j); b += h * Math.sin(w * j); } const p = a * a + b * b, f = k * sr / N; all += p; if (f >= lo && f < hi) e += p; } return e / Math.max(1e-12, all); };
    for (const k in S.GRAIN) { const d = SG.sculpt(S.GRAIN[k][0], sr, S.GRAIN[k][1], dice(k.length * 97)); let top = 0, sum = 0; for (const v of d) { top = Math.max(top, Math.abs(v)); sum += v; } near(top, 1, 1e-6, k + ': вершина'); ok(Math.abs(d[d.length - 1]) < 0.02 && Math.abs(sum / d.length) < 0.004 && d.every(Number.isFinite), k + ': край или постоянная'); }
    const p = S.pulpOf(sr, 1, dice(3)), jump = Math.abs(p[0] - p[p.length - 1]), step = p.reduce((m, v, i) => (i ? Math.max(m, Math.abs(v - p[i - 1])) : 0), 0); ok(jump <= step, 'петля щёлкает'); ok(part(p, 2000, 7000) > 0.2, 'в дорожке нет шороха: ' + part(p, 2000, 7000).toFixed(2));
    for (const inn of [true, false]) { const b = S.breathOf(sr, inn, dice(9)); ok(part(b, 0, 350) < 0.03, 'дышит низом: прибой'); ok(b[0] === 0 && Math.abs(b[b.length - 1]) < 0.01, 'край вдоха'); }
    tapeAudio(T => { const w = walker(); play(T, w, 8, 104); play(T, w, 4, 0); for (const n of ones(T)) ok(lids(n).filter(f => f <= 8300).length >= 2, name(n) + ': крышек ' + lids(n)); const q = pencil(T); ok(down(q.src).filter(b => b.kind === 'BiquadFilter' && b.type === 'lowpass' && b.frequency.v0 <= 8300).length >= 2, 'карандаш без крышки'); });
  });
}
