// письма · крокодил (письмо 1) и железный крокодил (самолёт к письму 6): свои проверки. T — помощники набора (test/proto3d.mjs): test, ok, eq, near, Mesh, read, POSTMEN, Q
import { CROC, wader } from '../proto3d/post_croc.js';
import { PLANE, planeAt, planePoint, buildPlane } from '../proto3d/post_plane.js';

import * as FONT from '../proto3d/wallfont.js';
import * as KIT_ from '../proto3d/epochkit.js';
export default function (T) {
  const { test, ok, eq, near, Mesh, POSTMEN, Q, fireGame, W } = T, K = POSTMEN[1], dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), HEAD = [Math.sin(CROC.YAW) * 19.5, Math.cos(CROC.YAW) * 19.5];
  const hills = (x, z) => 1.1 * Math.sin(x * 0.07 + 1) + 0.9 * Math.cos(z * 0.09) + 0.05 * x, build = q => { const m = new Mesh(); K.build(m, q); return m; }, pts = (m, f = () => true) => { const L = []; for (let i = 0; i < m.p.length; i += 3) { const p = [m.p[i], m.p[i + 1], m.p[i + 2]]; if (f(p, i / 3)) L.push(p); } return L; };
  // точка — в мерах крокодила: вдоль тела и поперёк
  const own = ([x, , z]) => [x * Math.cos(CROC.YAW) - z * Math.sin(CROC.YAW), x * Math.sin(CROC.YAW) + z * Math.cos(CROC.YAW)];

  test('крокодил · длинный и низкий, головой к страннику, поперёк его пути; лежит на любой земле: не висит и не проваливается', () => {
    for (const g of [() => 0, hills]) {
      const q = Q(6, { ground: g, mem: {} }), m = build(q), B = pts(m).filter(p => { const [u, v] = own(p); return Math.abs(u) < 3.6 && v > -21 && v < 21.5; }), V = B.map(p => own(p)[1]), L = Math.max(...V) - Math.min(...V); ok(L > 38 && L < 42, 'длина ' + L.toFixed(1));
      ok(HEAD[1] > 10 && Math.abs(HEAD[0]) > 10, 'лежит не поперёк или не головой к нему'); const top = Math.max(...B.map(p => p[1] - g(p[0], p[2]))); ok(top < 8, 'высок: ' + top.toFixed(1));
      // под телом: в каждом поясе что-то касается земли, и ничто не ушло в неё глубже, чем на полторы единицы
      for (let v = -17; v <= 17; v += 3.4) { const S = B.filter(p => Math.abs(own(p)[1] - v) < 1.7).map(p => p[1] - g(p[0], p[2])), low = Math.min(...S); ok(low < 0.75 && low > -1.5, `пояс ${v.toFixed(0)}: от земли ${low.toFixed(2)}`); }
    }
  });
  test('крокодил · след — от самых пяток странника, где бы он ни стоял, по земле, без разрывов, и кончается под хвостом', () => {
    for (const ez of [44, 64, 98]) for (const g of [() => 0, hills]) {
      const mem = {}; build(Q(0.02, { ez, ground: g, mem })); const t = mem.track, P = pts(t); ok(P.every(([x, y, z]) => { const h = y - g(x, z); return h > 0 && h < 0.3; }), 'след висит или утонул');
      near(Math.max(...P.map(p => p[2])), ez - 4, 2.2, `странник в ${ez}, след начат:`); const id = Math.min(...Array.from({ length: t.a.length / 4 }, (_, i) => t.a[i * 4 + 2])), line = pts(t, (_, i) => t.a[i * 4 + 2] === id); let gap = 0; for (let i = 4; i < line.length; i += 4) gap = Math.max(gap, dist(line[i], line[i - 4])); ok(gap < 2.6, 'борозда рвётся: ' + gap.toFixed(1));
      const [u, v] = own(line.at(-1)); ok(Math.abs(u) < 1.6 && v > -14 && v < -5, `борозда кончается не под телом: ${u.toFixed(1)}, ${v.toFixed(1)}`);
    }
  });
  test('кулик · начинает издалека и мелким, идёт ровно, у плеча, а не сквозь голову — стоит странник, идёт дальше или вернулся; к сроку стоит на нижней челюсти', () => {
    for (const [go, side] of [[0, 0], [46, 0], [-46, 0], [30, 24], [104, -8]]) {
      const mem = {}; let was = null, close = 1e9; for (let t = 1 / 60; t < 3.05; t += 1 / 60) { const q = Q(t, { ex: side * t / 3, ez: Math.max(30, 64 + go * t), mem }), w = wader(q), eye = [q.ex, q.ey, q.ez]; if (!was) ok(dist(w.p, eye) > 380, 'начинает с ' + dist(w.p, eye).toFixed(0)); else ok(dist(w.p, was) < 6, `рывок ${dist(w.p, was).toFixed(1)} на ${t.toFixed(2)} с`); was = w.p; close = Math.min(close, dist(w.p, eye)); ok(!w.gone, 'вспугнут без причины'); }
      ok(close > 5, `прошёл сквозь голову: ${close.toFixed(1)}`); ok(close < 24, `прошёл далеко: ${close.toFixed(1)}`); ok(dist([was[0], was[2]], HEAD) < 2.5 && was[1] > 0.2 && was[1] < 1.6, 'сел не на челюсть: ' + was.map(v => v.toFixed(1)));
    }
  });
  test('кулик · хозяйничает в пасти: прыгает, тянет полоску, как червяка, и не бросает её в воздухе; у кого «меньше движения» — без рывков', () => {
    for (const calm of [false, true]) { const mem = {}; let was = null, held = 0, all = 0, fast = 0; for (let t = 3; t < 34; t += 1 / 60) { const w = wader(Q(t, { calm, mem })); ok(dist([w.p[0], w.p[2]], HEAD) < 3.6 && w.p[1] < 1.9, 'ушла из пасти на ' + t.toFixed(1)); if (was) { for (const i of [0, 1, 2, 3, 4]) { const d = dist(w.slip[i], was.slip[i]); fast = Math.max(fast, d); } ok(dist(w.p, was.p) < 0.45, 'рывок птицы'); } if (w.beak) { held++; const tip = w.slip[2]; ok(!w.aim || dist(mem.F.V(...tip), w.beak) < 0.01, 'полоска не в клюве'); } all++; ok(dist(w.slip[0], [0.45, 1.5, 12.9]) < 1e-6, 'полоска вышла из горла'); was = w; }
      ok(held > all * 0.25, 'не тянет'); ok(fast < (calm ? 0.12 : 0.75), `полоска скачет: ${fast.toFixed(2)}`); }
  });
  test('кулик · подойдёшь ближе четырнадцати — улетит к городку, вверх, живой: не задев странника, не упав и не вернувшись; спугнутый на подлёте не дёргается', () => {
    for (const [at, ex, ez] of [[8, -7, 23], [6.9, -8, 22], [5.2, -20, 3], [4, -14, 24], [2.6, -6, 20], [9, -14, -1]]) {                   // подходит две секунды и стоит
      const mem = {}; let was = null, slip = null, up = 0; for (let t = Math.max(1 / 60, at - 2); t < at + 11; t += 1 / 60) { const k = Math.min(1, Math.max(0, 1 - (at - t) / Math.min(2, at))), q = Q(t, { ex: ex * k, ez: 64 + (ez - 64) * k, mem }), w = wader(q), eye = [q.ex, 21, q.ez]; ok(!was || dist(w.p, was) < 6, `рывок ${was && dist(w.p, was).toFixed(1)} на ${t.toFixed(2)} с из ${at}`); if (mem.fly) { up ||= t; if (t > up + 0.7) ok(dist(w.p, eye) > 5, 'задел странника'); } ok(w.p[1] > 0.2, 'упал'); if (slip) for (const i of [2, 3, 4]) ok(dist(slip[i], w.slip[i]) < 0.8, `полоска перескочила на ${t.toFixed(2)} с`); was = w.p; slip = w.slip; }
      ok(up && up <= at, `ближе четырнадцати, а сидит: ${up}`); ok(was[2] < -900 && was[1] > 40, 'не улетел: ' + was.map(v => v.toFixed(0))); const m = build(Q(at + 40, { mem })), n = build(Q(at + 41, { mem })); eq(m.i.length, n.i.length); ok(K.still(Q(at + 40, { ez: 90, mem })), 'лежит, а собирается каждый кадр');
    }
    const mem = {}; wader(Q(6, { mem })); ok(!mem.fly); wader(Q(6, { mem, open: 0 })); ok(mem.fly, 'за письмо взялись, а он сидит');
  });
  test('письмо 1 · взять — у пасти; прочли — в зубах его больше нет, крокодил на месте; издали на теле ни линии, вблизи проступают бинты и светлеет бумага', () => {
    const mem = {}, q = Q(6, { mem }), p = K.take(q); ok(dist([p[0], p[2]], HEAD) < 4 && p[1] > 0.4 && p[1] < 2.5, 'место: ' + p); const a = build(Q(20, { mem: {}, ez: 40 })).i.length, b = build(Q(20, { mem: {}, ez: 40, read: 1, open: 1.4 })).i.length; ok(b < a && b > a * 0.8, `граней ${a / 3} → ${b / 3}`);
    const ids = ez => { const m = build(Q(6, { ez, mem: {} })), S = new Set(); let light = 0; for (let i = 0; i < m.a.length; i += 4) { const k = Math.round(m.a[i + 2] * 255); if (k < 110) S.add(k); if (Math.abs(m.a[i + 1] - 0.4) < 0.01) light++; } return [S.size, light]; }, [far, dark] = ids(90), [mid] = ids(56), [close, lit] = ids(30); ok(far < mid && mid < close, `линий: ${far}, ${mid}, ${close}`); ok(lit > dark * 1.25, `светлого: ${dark} → ${lit}`);
    for (const [t, ez, lim] of [[2, 64, 6600], [6, 64, 6600], [6, 30, 7600]]) { const n = build(Q(t, { ez, mem: {} })).i.length / 3; ok(n < lim, `граней ${n} с ${ez}`); }
  });
  test('письмо 1 · звуки: брюхо сразу, писк с подлёта, потом раз в пять — восемь секунд, пока птица в пасти; слышно оттуда, где она', () => {
    eq([K.cues.map(q => q[1]), K.onRead, K.loops.map(q => q.name)], [['croc', 'bird'], 'papyrus', ['bird']]); ok(K.cues[0][0] <= 0.15 && K.cues[1][0] < K.lands); const [L] = K.loops, mem = {}; eq(L.every(Q(2, { mem })), 0); for (const calm of [false, true]) ok(L.every(Q(9, { mem, calm })) >= 5 && L.every(Q(9, { mem, calm })) <= 8);
    ok(dist(K.voice(Q(9, { mem })), K.take(Q(9, { mem }))) < 5); wader(Q(10, { mem, ex: -14, ez: 20 })); ok(L.every(Q(11, { mem })) > 0); eq(L.every(Q(16, { mem })), 0, 'улетел, а пищит:');
  });
  test('письмо 1 · место находится: по южной дороге первого кольца и в поле', () => {
    const g = fireGame('scene=xy:12674,13400&phase=0.3', { game: true }), P = g.at('POSTAL'), R = W.arteryLines.find(l => l.id === 'road:south').pts.filter(p => p.y > 13050 && p.y < 13950); let yes = 0, all = 0; ok(R.length > 3, 'дороги нет');
    for (let k = 0; k < 24; k++) { const p = R[k % R.length], off = [0, 40, -40, 90][k % 4], tr = Array.from({ length: 20 }, (_, i) => [p.x + off, p.y - 120 + i * 6]); all++; const at = P.probe(1, p.x + off, p.y, tr); if (at) yes++; } ok(yes >= all * 0.6, `место есть ${yes} раз из ${all}`);
  });

  test('письмо 1 · в самой игре: задержался в первом кольце — крокодил уже лежит за спиной, и он сам, и след вне кадра; подошёл — кулик улетел; взял — в пасти пусто, листок открыт; упоры не держат; отошёл и не смотрит — ничего нет', () => {
    const g = fireGame('scene=xy:12674,13400&phase=0.3', { game: true }), { at, S, R } = g, P = at('POSTAL'), keys = at('keys'); R.w = 960; R.h = 540; S.yaw = 0; keys.add('KeyW'); g.step(4); keys.clear(); for (let i = 0; i < 900 && !P.info(); i++) g.step(0.1);
    const a = P.info(); ok(a && a.n === 1, 'не пришло'); const to = (x, z) => [a.x + x * Math.cos(a.yaw) + z * Math.sin(a.yaw), a.y - x * Math.sin(a.yaw) + z * Math.cos(a.yaw)], look = (x, y) => Math.abs(Math.atan2(Math.sin(Math.atan2(S.x - x, y - S.y) - S.yaw), Math.cos(Math.atan2(S.x - x, y - S.y) - S.yaw)));
    for (const [x, z] of [...K.body, ...K.see]) ok(look(...to(x, z)) > 0.85, `встал на глазах: ${look(...to(x, z)).toFixed(2)}`); g.frame(); ok(g.got.post && g.got.post.pos.length > 9000, 'формы в кадре нет'); g.step(4); ok(P.info().lies);
    g.stand(...to(-15, 23), ...to(-12.4, 12.6)); g.step(0.3); g.frame(); g.step(0.5); const T1 = at('targets').find(t => t.id === 'post'); ok(T1 && Math.hypot(T1.X + g.CX - to(-12.4, 12.6)[0], T1.Z + g.CY - to(-12.4, 12.6)[1]) < 1.5, 'взять негде'); eq(at('blockers').filter(b => b.post).length, K.feet.length, 'упоров:');
    S.focus = T1; at('openLook')(); for (let i = 0; i < 20 && !S.lookOpen; i++) { S.focus = T1; g.step(0.1); } ok(S.lookOpen, 'листок не открылся'); eq([...T.PO.postMem.got], [1]); at('closeLook')(); g.step(0.5); const x0 = S.x, y0 = S.y; S.yaw = Math.atan2(a.x - S.x, S.y - a.y); keys.add('KeyW'); for (let i = 0; i < 40 && P.info(); i++) g.step(1); keys.clear(); ok(Math.hypot(S.x - x0, S.y - y0) > 60, 'упоры держат'); eq(P.info(), null, 'не ушло:'); ok(!at('blockers').some(b => b.post), 'упоры остались');
  });

  test('железный крокодил · с шести тысяч единиц, над головой на шестой секунде, на высоте 380–420, к четырнадцатой — точка; летит ровно, качая крыльями', () => {
    near(planeAt(0).pos[2], 6000, 1, 'начало:'); near(planeAt(6).pos[2], 0, 120, 'над головой:'); let was = null, sway = 0; for (let t = 0; t <= 15; t += 1 / 30) { const { pos, pitch, roll } = planeAt(t); ok([...pos, pitch, roll].every(Number.isFinite)); if (t > 3 && t < 8) ok(pos[1] >= 380 && pos[1] <= 420, `высота ${pos[1].toFixed(0)} на ${t.toFixed(1)} с`); ok(pos[1] > 370); if (was) { const d = dist(pos, was); ok(d > 28 && d < 48, 'шаг ' + d.toFixed(0)); } ok(Math.abs(roll) < 0.2 && Math.abs(pitch) < 0.12, 'крен или тангаж'); sway = Math.max(sway, Math.abs(roll)); was = pos; } ok(sway > 0.08, 'не качает'); ok(planeAt(14).pos[2] < -8000, 'не ушёл');
  });
  test('железный крокодил · меры настоящего: длина 243, размах 341; носом туда, куда летит; снизу — пасть с красной десной, лапы, крыло; ни букв, ни звёзд; вдали проще и без контура', () => {
    const m = buildPlane(new Mesh(), 6), { pos } = planeAt(6), P = pts(m).map(p => p.map((v, i) => v - pos[i])), X = P.map(p => p[0]), Z = P.map(p => p[2]), Y = P.map(p => p[1]); ok(m.p.every(Number.isFinite) && m.n.every(Number.isFinite), 'число не число'); near(Math.max(...X) - Math.min(...X), PLANE.SPAN, 8, 'размах:'); near(Math.max(...Z) - Math.min(...Z), PLANE.LONG, 8, 'длина:'); ok(Math.min(...Y) > -60 && Math.max(...Y) < 60);
    const red = pts(m, (_, i) => Math.abs(m.a[i * 4 + 1] - 0.8) < 0.01).map(p => p.map((v, i) => v - pos[i])); ok(red.length > 20 && red.every(([x, , z]) => z < -45 || Math.abs(x) > 140), 'красное — только пасть и концы крыла'); const nose = planePoint(6, [0, 0, 130]); ok(nose[2] < pos[2] - 120, 'летит хвостом вперёд');
    ok(m.i.length / 3 < 3000, 'граней ' + m.i.length / 3); for (const t of [0, 2, 9, 14]) { const f = buildPlane(new Mesh(), t); ok(f.i.length / 3 < 400 && f.p.every(Number.isFinite), 'вдали граней ' + f.i.length / 3); } const f0 = buildPlane(new Mesh(), 0.5), a = f0.a; for (let i = 1; i < a.length; i += 4) ok(a[i] !== 0, 'в шести тысячах виден контур');
    const src = T.read('../proto3d/post_plane.js'); ok(!/setType|handLines|write\(/.test(src), 'на самолёте написано');
  });
  T.test('письмо 1 · греческие слова целы: под каждую букву есть пропись, и слова — те, что в списке автора (Н138, Н139)', () => {
    const src = T.read('../proto3d/post_croc.js'), said = [...src.matchAll(/words\([^']*'([Α-Ω]+)'/g)].map(q => q[1]), list = T.read('../weave/WRITING_2026-12-29.md'); T.eq(said, ['ΚΑΙΤΟΙΣΚΡΟ', 'ΚΟΔΕΙΛΟΙΣ', 'ΨΩΜΙΟΝ', 'ΑΠΟΔΟΣ']);
    for (const w of said) for (const c of w) T.ok(FONT.GLYPH[c] || KIT_.LUNATE[c], `нет прописи: ${c}`); const row = n => (new RegExp('\\| ' + n + ' \\| ([^|]+) \\|').exec(list) || [])[1]; T.eq([row('Н138').replace(/ /g, ''), row('Н139')], [said.slice(0, 3).join('').replace(/Σ/g, 'Ϲ'), 'ΑΠΟΔΟϹ']);
  });
}
