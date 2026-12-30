// письма · шар и зонд: свои проверки. T — помощники набора (test/proto3d.mjs): test, ok, eq, near, Mesh, read, POSTMEN, Q
const B = await import('../proto3d/post_balloon.js'), Z = await import('../proto3d/post_sonde.js'), { C } = await import('../proto3d/mesh.js');
export default function (T) {
  const { test, ok, eq, near, Mesh, Q } = T;
  const flat = () => 0, hills = (x, z) => 0.1 * x - 0.07 * z + 1.6 * Math.sin(x * 0.06 + 1) * Math.cos(z * 0.05) - 1.6 * Math.sin(1), run = (from, to, step, fn) => { for (let t = from; t <= to + 1e-9; t += step) fn(t); };
  const form = (K, t, more) => { const m = new Mesh(); K.build(m, Q(t, more)); return m; }, codes = m => { const s = new Set(); for (let i = 1; i < m.a.length; i += 4) s.add(+m.a[i].toFixed(3)); return s; };

  // ── ПИСЬМО 4 · КАИРСКИЙ ШАР ──
  const K = B.K, { AT, M, _balloon: b } = B, N3 = b.N * 3;
  const shell = (t, more) => { const q = Q(t, more); b.envelope(q, q.ground); return Float64Array.from(b.X); }, low = (t, G) => { const q = b.rim(t, G, false); let y = 1e9; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, p = b.on(q, Math.sin(a) * M.RIM, 0, Math.cos(a) * M.RIM); y = Math.min(y, p[1] - G(p[0], p[2])); } return y; };
  test('шар: выходит издалека и точками, над головой странника уже низко, решетом вниз, и нигде не прыгает', () => {
    const [, y0, z0] = b.rim(0.05, flat).p; ok(z0 > 880 && y0 > 150, `вышел в ${z0.toFixed(0)}, на высоте ${y0.toFixed(0)}`); eq([K.sift(Q(0)), K.sift(Q(AT.SEE)) >= 1, AT.SEE <= 3], [0, true, true], 'проступает:');
    let over = 0; run(0.1, AT.OFF - 0.05, 0.02, t => { const p = b.rim(t, flat).p; if (p[2] >= 44 && p[2] <= 98) { over++; ok(p[1] >= 44 && p[1] <= 62, `над головой решето на ${p[1].toFixed(1)}`); ok(Math.abs(p[0]) < 14, 'мимо головы'); } }); ok(over > 20, 'над странником не прошёл');
    let was = null, most = 0; run(0.5, AT.LIE + 1, 1 / 60, t => { const X = shell(t); if (was) for (let k = 0; k < N3; k += 3) most = Math.max(most, Math.hypot(X[k] - was[k], X[k + 1] - was[k + 1], X[k + 2] - was[k + 2])); was = X; }); ok(most < 2.6, `за кадр точка ткани ушла на ${most.toFixed(2)}`);
    const a = shell(AT.OFF - 1e-4), c = shell(AT.OFF + 1e-4); let gap = 0; for (let k = 0; k < N3; k++) gap = Math.max(gap, Math.abs(a[k] - c[k])); ok(gap < 0.05, `на стыке полёта и ткани скачок ${gap.toFixed(3)}`);
  });
  test('шар: обод срывается, падает как всякое тело, не проваливается, ложится у нуля; огонёк гаснет о землю и больше не светит', () => {
    for (const G of [flat, hills]) { run(AT.DROP, AT.LIE + 2, 0.02, t => ok(low(t, G) > -0.45, `${t.toFixed(2)} с: обод в земле на ${low(t, G).toFixed(2)}`)); near(low(AT.HIT, G), 0, 0.9, 'в миг удара до земли:'); ok(low(AT.HIT - 0.2, G) > 5, 'лёг раньше удара'); ok(low(AT.LIE, G) < 0.9, 'висит'); }
    const p = b.rim(AT.LIE, flat); ok(Math.hypot(p.p[0], p.p[2]) < 9 && p.a > 0.7 && p.a < 1.3, 'не на боку у нуля'); near(p.p[1], M.RIM * Math.sin(p.a), 0.9, 'середина:');
    eq([K.lamps(Q(5)).length, K.lamps(Q(AT.HIT + 0.1)).length, K.lamps(Q(AT.LIE)).length], [1, 0, 0], 'огней:'); ok(codes(form(K, 8)).has(C.CANDLE) && !codes(form(K, AT.HIT + 0.1)).has(C.CANDLE), 'пламя не погасло'); eq(K.cues.map(q => q.slice(0, 2)), [[AT.OFF + 0.3, 'sag'], [AT.HIT, 'bump']], 'звук удара — не в миг удара:');
  });
  test('шар: ткань — настоящая: не тянется, не проходит сквозь землю, за три-пять секунд ложится низким ворохом; счёт всегда один и тот же', () => {
    const S = b.sagTo(1e3), id = (i, j) => (j * b.NU + i % b.NU) * 3, len = (X, a, c) => Math.hypot(X[a] - X[c], X[a + 1] - X[c + 1], X[a + 2] - X[c + 2]); const X = new Float64Array(b.ALL * 3), step = b.rowS(1) - b.rowS(0); let long = 0, n = 0, over = 0, top = [];
    run(AT.OFF, AT.LIE + 1, 0.1, t => { S.at(t, X); let y = 0; for (let j = 0; j < M.NV - 1; j++) for (let i = 0; i < b.NU; i++) { const l = len(X, id(i, j), id(i, j + 1)) / step; long = Math.max(long, l); n++; if (l > 1.12) over++; y = Math.max(y, X[id(i, j) + 1]); } top.push(y); for (let k = 0; k < b.ALL * 3; k += 3) ok(X[k + 1] > 0.05, 'ткань под землёй'); });
    ok(long < 1.7 && over / n < 0.02, `нить растянута в ${long.toFixed(2)} раза, длиннее своей меры ${(over / n * 100).toFixed(1)} %`); ok(top[0] > 100 && Math.max(...top) > top[0] + 2.5, 'без груза не вздулась'); const at = t => top[Math.round((t - AT.OFF) / 0.1)], full = at(AT.LIE); ok(full > 7 && full < 20, `ворох высотой ${full.toFixed(1)}`); ok(at(AT.OFF + 2) > 45 && at(AT.OFF + 4.6) < full + 4, `ложится не за три-пять секунд: ${at(AT.OFF + 2).toFixed(0)}, ${at(AT.OFF + 4.6).toFixed(0)}`);
    S.at(1e3, X); let far = 0; for (let k = 0; k < N3; k += 3) far = Math.max(far, Math.hypot(X[k] + 8, X[k + 2] + 21)); ok(far < 32, `ворох разлёгся на ${far.toFixed(0)}`); const last = X.slice(); S.at(AT.LIE, X); let run_ = 0; for (let k = 0; k < N3; k++) run_ = Math.max(run_, Math.abs(X[k] - last[k])); ok(run_ < 1.2, `легла, а ползёт: ${run_.toFixed(2)}`);
    const one = b.make(), two = b.make(); while (one.f < one.last) one.step(); while (two.f < two.last) two.step(); const p = new Float64Array(b.ALL * 3); one.at(1e3, X); two.at(1e3, p); eq(X.join(), p.join(), 'ворох каждый раз другой:');
  });
  // счёт падения чуткий: сдвинь у шара хоть горло — ворох выйдет другой. Нынешний выбран глазами из полусотни; этот счёт скажет, если полосы в нём пропали
  test('шар: в ворохе видны все три полосы — спереди, слева и справа', () => {
    const X = new Float64Array(b.ALL * 3); b.sagTo(1e3).at(1e3, X);
    for (const [name, a] of [['спереди', 0], ['слева', -1], ['справа', 1]]) { const c = Math.cos(a), s = Math.sin(a), see = new Map(); for (let j = 0; j < M.NV - 1; j++) for (let i = 0; i < b.NU; i++) for (const [u, v] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { const A = (j * b.NU + i) * 3, D = (j * b.NU + (i + 1) % b.NU) * 3, p = [0, 1, 2].map(k => (X[A + k] * (1 - u) + X[D + k] * u) * (1 - v) + (X[A + b.NU * 3 + k] * (1 - u) + X[D + b.NU * 3 + k] * u) * v), x = p[0] * c - p[2] * s, z = p[0] * s + p[2] * c, key = Math.floor(x / 1.6) * 64 + Math.floor(p[1] / 1.6), q = see.get(key); if (!q || z > q[0]) see.set(key, [z, Math.floor(i / M.GU) % 3]); }
      const n = [0, 0, 0]; for (const [, k] of see.values()) n[k]++; const all = n[0] + n[1] + n[2]; ok(n.every(q => q / all > 0.14), `${name}: киноварь, кость, ночь — ${n.map(q => Math.round(q / all * 100)).join(' / ')} %`); }
  });
  test('шар: стоп-кадр — тот же, что на ходу; «меньше движения» не меняет, где что лежит; граней в меру', () => {
    K.bye(); const still = form(K, 15.2, { mem: {} }), mem = {}; K.bye(); let live = null; for (let t = 0.3; t < 15.2; t += 0.7) form(K, t, { mem }); live = form(K, 15.2, { mem }); eq([live.p.length, live.p.every((v, i) => Math.abs(v - still.p[i]) < 1e-9)], [still.p.length, true], 'стоп-кадр другой:');
    const a = shell(AT.LIE + 3, { wind: 0 }), c = shell(AT.LIE + 3, { wind: 0, calm: true }); let d = 0; for (let k = 0; k < N3; k++) d = Math.max(d, Math.abs(a[k] - c[k])); ok(d < 0.5, 'в «меньше движения» ворох другой'); const p = b.rim(AT.LIE, flat, true).p, q = b.rim(AT.LIE, flat, false).p; near(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), 0, 0.2, 'обод:');
    let go = 0, rest = 0; run(0.2, AT.LIE + 4, 0.31, t => { const m = form(K, t); if (t < AT.LIE) go = Math.max(go, m.count); else rest = Math.max(rest, m.count); }); ok(go <= 6000 && rest <= 9000, `граней ${go} на ходу, ${rest} в покое`);
  });
  test('шар: сыплются листки — афиша самого полёта; все ложатся рядом, на землю, а не в неё; письмо под сургучом — в нуле', () => {
    ok(B.LEAVES >= 15 && B.LEAVES <= 20, 'листков ' + B.LEAVES);
    for (const G of [flat, hills]) for (let i = 0; i < B.LEAVES; i++) {
      let born = null, was = null; run(AT.OFF, AT.LIE + 0.5, 1 / 30, t => { const L = b.leafAt(i, t, G); if (!L) { ok(!was, 'листок пропал'); return; } if (!born) { born = L; const X = shell(t, { ground: G }); let d = 1e9; for (let k = 0; k < N3; k += 3) d = Math.min(d, Math.hypot(X[k] - L.x, X[k + 1] - L.y, X[k + 2] - L.z)); ok(d < 6, `листок ${i} взялся из воздуха: до ткани ${d.toFixed(1)}`); } if (was) ok(Math.hypot(L.x - was.x, L.y - was.y, L.z - was.z) < 3.2, `листок ${i} прыгнул`); ok(L.y >= G(L.x, L.z) + 0.05, 'листок под землёй'); was = L; });
      const L = b.leafAt(i, AT.LIE, G); eq(L.live, 0, `листок ${i} ещё летит:`); near(L.y, G(L.x, L.z), 0.3, `листок ${i} висит:`); ok(Math.hypot(L.x, L.z) <= 30 && Math.hypot(L.x, L.z) > 6 && K.see.some(([x, z, r]) => Math.hypot(L.x - x, L.z - z) < r), `листок ${i} в ${Math.hypot(L.x, L.z).toFixed(0)} от письма`);
    }
    const seal = m => { let n = 0, x = 0, z = 0; for (let i = 0; i < m.a.length / 4; i++) if (Math.abs(m.a[i * 4 + 1] - C.CINNABAR) < 1e-6) { n++; x += m.p[i * 3]; z += m.p[i * 3 + 2]; } return [n, x / n, z / n]; }, [n, x, z] = seal(form(K, AT.LIE + 1)), t = K.take(Q(AT.LIE + 1)); ok(n > 6 && Math.hypot(x - t[0], z - t[2]) < 1.6 && Math.hypot(x, z) < 1.6, `сургуч в ${x.toFixed(1)}, ${z.toFixed(1)}`); ok(form(K, AT.LIE + 3, { read: 2 }).count !== form(K, AT.LIE + 3).count, 'прочитано, а сургуч цел');
    for (const [fx, fz, r] of K.feet) ok(Math.hypot(fx, fz) > r + 3, 'к письму не подойти');
  });
  test('шар: краски — киноварь, кость и ночь; пламя — свечой, сплошное; других тёплых нет', () => {
    const all = new Set(); for (const t of [3, 9, 12.8, 14.5, 16, AT.LIE + 2]) for (const c of codes(form(K, t))) all.add(c); eq([...all].filter(c => ![C.RASTER, C.NIGHT, C.BONE, C.CANDLE, C.CINNABAR, C.CINNABAR_RASTER].some(q => Math.abs(q - c) < 1e-3)), [], 'чужая краска:');
  });

  // ── ПИСЬМО 7 · РАДИОЗОНД ──
  const S = Z.K, { AT: A, M: H, _sonde: s } = Z, at = (t, G, mem, more) => { s.tape(Q(t, { ground: G, mem, ...more })); return s.P; };
  test('зонд: тесьма не короче и не длиннее себя — ни в воздухе, ни на склоне; лежит на земле и нигде не проходит сквозь неё', () => {
    eq(H.LEN, 285, 'двадцать метров:');
    for (const G of [flat, hills]) for (const calm of [false, true]) { const mem = {}; run(0.05, A.LIE + 2, 0.05, t => {
      const P = at(t, G, mem, { calm }); let L = 0; for (let i = 1; i <= H.N; i++) { const a = i * 3, d = Math.hypot(P[a] - P[a - 3], P[a + 1] - P[a - 2], P[a + 2] - P[a - 1]); L += d; near(d, s.STEP, s.STEP * 0.012, `${t.toFixed(2)} с, звено ${i}:`); ok(P[a + 1] > G(P[a], P[a + 2]) + 0.02, `${t.toFixed(2)} с, звено ${i}: под землёй на ${(G(P[a], P[a + 2]) - P[a + 1]).toFixed(2)}`); } near(L, H.LEN, 0.6, `${t.toFixed(2)} с, длина:`); });
      const P = at(A.LIE, G, mem); for (let i = 5; i <= H.N; i++) ok(P[i * 3 + 1] < G(P[i * 3], P[i * 3 + 2]) + 0.35, `легла, а звено ${i} висит`); }
  });
  test('зонд: ложится петлями поперёк дороги, вся — в кругах, по которым судят, видно ли её; не прыгает', () => {
    const mem = {}, P = Float64Array.from(at(A.LIE, flat, mem)); let x0 = 0, x1 = 0, cross = 0; for (let i = 0; i <= H.N; i++) { const x = P[i * 3], z = P[i * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); ok(S.see.some(([a, b2, r]) => Math.hypot(x - a, z - b2) <= r), `звено ${i} вне кругов: ${x.toFixed(0)}, ${z.toFixed(0)}`); }
    for (let i = 0; i < H.N; i++) for (let j = i + 2; j < H.N; j++) { const o = (a, b2, c) => (P[b2 * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]) - (P[b2 * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]); if (o(i, i + 1, j) * o(i, i + 1, j + 1) < 0 && o(j, j + 1, i) * o(j, j + 1, i + 1) < 0) cross++; } ok(x1 - x0 > 60, `поперёк дороги всего ${(x1 - x0).toFixed(0)}`); ok(cross >= 2, `петель ${cross}`);
    let was = null, most = 0, when = 0; const mem2 = {}; run(0.4, A.LIE + 0.5, 1 / 60, t => { const q = at(t, hills, mem2); if (was) for (let k = 0; k < q.length; k += 3) { const d = Math.hypot(q[k] - was[k], q[k + 1] - was[k + 1], q[k + 2] - was[k + 2]); if (d > most) { most = d; when = t; } } was = Float64Array.from(q); }); ok(most < 4.2, `за кадр тесьма ушла на ${most.toFixed(1)} (${when.toFixed(2)} с)`);
  });
  test('зонд: коробка проходит над головой, тычется в землю, подпрыгивает и ложится на бок в нуле; клочья резины — последними; сам не пищит', () => {
    const ends = (t, G) => { const q = s.box(t, G, false); let y = 1e9; for (const u of [-1, 1]) for (const v of [-1, 1]) for (const w of [-1, 1]) { const p = s.inBox(q, u * H.BW / 2, v * H.BH / 2, w * H.BD / 2); y = Math.min(y, p[1] - G(p[0], p[2])); } return y; };
    for (const G of [flat, hills]) { run(8, A.LIE, 0.02, t => ok(ends(t, G) > -0.75, `${t.toFixed(2)} с: коробка в земле на ${ends(t, G).toFixed(2)}`)); let hop = 0; run(A.HIT + 0.05, A.HIT + 0.5, 0.02, t => { hop = Math.max(hop, ends(t, G)); }); ok(hop > 2, 'не подпрыгнула'); near(ends(A.LIE, G), 0, 0.75, 'лежит:'); }
    const q = s.box(A.LIE, flat, false); ok(Math.hypot(q.p[0], q.p[2]) < 0.6 && Math.abs(Math.abs(q.tilt) - Math.PI / 2) < 0.02, 'не на боку в нуле'); let head = 0; run(2, A.HIT, 0.02, t => { const p = s.box(t, flat, false).p; if (p[2] > 44 && p[2] < 98) { head++; ok(p[1] > 32, `над головой на ${p[1].toFixed(0)}`); } }); ok(head > 20, 'над головой не прошла');
    const rag = S.loops[0]; eq([S.loops.length, rag.name, rag.every(Q(5)) > 0, rag.every(Q(A.LIE + 1)), rag.every(Q(A.LIE + 30))], [1, 'silk', true, 0, 0], 'лёг — и молчит: белая коробка у дороги не пищит');
    const P = at(A.END - 0.4, flat, {}), end = P[H.N * 3 + 1]; ok(end > 8, 'клочья легли раньше тесьмы'); ok(S.cues.find(c => c[1] === 'chute')[0] >= A.END && S.cues.find(c => c[1] === 'foam')[0] === A.HIT, 'звук не вовремя'); eq([!!S.lamps, [...codes(form(S, A.LIE + 1))].filter(c => c > C.CANDLE - 0.01)], [false, []], 'у зонда ни лампочек, ни красного:');
  });
  test('зонд: стоп-кадр — тот же, что на ходу; граней в меру; издали и вблизи на месте', () => {
    const mem = {}; for (let t = 0.3; t < 14; t += 0.9) form(S, t, { mem }); const a = form(S, 14, { mem }), c = form(S, 14, { mem: {} }); eq([a.p.length, a.p.every((v, i) => Math.abs(v - c.p[i]) < 1e-9)], [c.p.length, true], 'стоп-кадр другой:'); let most = 0; for (const ez of [20, 60, 140]) run(0.2, A.LIE + 3, 0.41, t => { most = Math.max(most, form(S, t, { ez }).count); }); ok(most <= 6000, `граней ${most}`);
  });
  T.test('радиозонд · на тесьме — само письмо азбукой Морзе, слово в слово; точка втрое короче тире; слова начинаются за поворотом и бегут слева направо от подошедшего', () => {
    const { morse, _sonde: { MARKS } } = Z, back = Object.fromEntries('АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('').map(c => [morse(c)[0][0], c])); T.eq(Object.keys(back).length, 32, 'два знака одинаковы:');
    const u = Math.min(...MARKS.map(q => q[1])); let word = '', code = '', out = []; MARKS.forEach(([s, l], i) => { code += l > 2 * u ? '-' : '.'; const gap = i + 1 < MARKS.length ? (MARKS[i + 1][0] - s - l) / u : 9; if (gap > 2) { word += back[code]; code = ''; } if (gap > 5) { out.push(word); word = ''; } });
    T.eq(out.join(' '), T.read('../src/content/thread_notes.js').match(/7: \{[^\n]*text: '([^']+)'/)[1].replace(/\\n/g, ' ').replace(/[^А-ЯЁ]+/g, ' ').trim().replace(/Ё/g, 'Е'), 'на тесьме не то:'); T.ok(MARKS[0][0] > 1 && MARKS[MARKS.length - 1][0] + MARKS[MARKS.length - 1][1] < 284, 'не поместилось'); { const { pen, LEAD } = Z._sonde; let right = 0; for (let s = LEAD; s < 280; s += 7) if (pen(s + 7)[0] > pen(s)[0]) right++; T.ok(pen(280)[0] - pen(LEAD)[0] > 80 && pen(LEAD)[0] < pen(2)[0] - 35 && right > 16, `слева направо: ${right} из 32`); } T.ok(u > 0.2, 'мельче глаза: ' + u.toFixed(2));
  });
}
