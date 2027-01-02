// ═══════════════════════════════════════
// ПОЧТОВЫЙ ЯЩИК (proto3d/q_mailbox.js) — чугунный, уличный; створка лежит на извещении; после огня марка тлеет. Чистым счётом: ни браузера, ни часов.
// Запуск — в общем наборе (test/proto3d.mjs)
// ═══════════════════════════════════════
import { readFileSync } from 'node:fs';
export default async function (T) {
  const { test, ok, eq, near } = T, P = f => import(new URL('../' + f, import.meta.url)), { Mesh, C } = await P('proto3d/mesh.js'), Q = await P('proto3d/q_mailbox.js'), PO = await P('proto3d/post.js'), TW = await P('proto3d/town.js'), RH = await P('proto3d/ruin_home.js'), flat = () => 0, SRC = readFileSync(new URL('../proto3d/q_mailbox.js', import.meta.url), 'utf8');
  const make = (f, ...a) => { const m = new Mesh(); f(m, ...a); ok(m.p.every(Number.isFinite) && m.n.every(Number.isFinite) && !m.st.length, 'не число или лишний push'); return m; }, pts = m => { const L = []; for (let i = 0; i < m.p.length; i += 3) L.push([m.p[i], m.p[i + 1], m.p[i + 2], m.a[i / 3 * 4 + 1], m.a[i / 3 * 4 + 3]]); return L; }, row = TW.TOWN_BUILDS.find(r => r[0] === 'house_mailbox'), home = (h, got, f) => { const was = { got: [...PO.postMem.got], home: [...PO.postMem.home] }; PO.loadPost({ home: h, got }); try { return f(); } finally { PO.loadPost(was); } };
  const E0 = { x: 0, z: 60, vel: 0, still: 9, yaw: 3.1, wind: 0, wx: 0, phase: 0.3, sky: {}, calm: false }, run = (mem, n, f) => { for (let i = 0; i < n; i++) make(Q.liveMailbox, (mem.tk = (mem.tk || 1000) + 2), { ...E0, ...f(i) }, flat, mem); return mem; };

  test('ящик · чугун тянет: столб покосился под горку и стоит с подпоркой; крышка ровная — на ней лежат письма', () => home([], [], () => {
    const m = make(row[1], flat, { live: true }), L = pts(m); ok(Q.BOX.LEAN < -0.03 && Q.BOX.LEAN > -0.12, 'не покосился'); ok(L.some(p => p[0] > 7.5 && p[1] < 0.5), 'подпорки нет'); ok(m.count < 1200 && m.count > 400, 'граней ' + m.count); const t = new Mesh(); Q.casting(t); const top = pts(t).filter(p => p[1] > Q.BOX.LID - 0.01); eq([Math.min(...top.map(p => p[0])) < -5, Math.max(...top.map(p => p[0])) > 5, top.every(p => Math.abs(p[1] - Q.BOX.LID) < 1e-6)], [true, true, true], 'крышка:');
  }));
  test('ящик · створка лежит на извещении: закрыться не даёт его толщина; в штиль стоит, на ветру хлопает; листовка в щели держит её дальше', () => {
    home([], [], () => { const r = Q.restOf(), m = run({}, 400, () => ({})); near(m.flap.a, r, 1e-6, 'в штиль ходит:'); let low = 9, top = 0, n = 0; const S = { a: r, v: 0 }; for (let i = 0; i < 9000; i++) { if (Q.flapStep(S, 0.02, 0.9, r, i * 0.02) > 0) n++; low = Math.min(low, S.a); top = Math.max(top, S.a); } ok(low >= r - 1e-9 && top > r + 0.25 && top <= 1.25, `ходит от ${low.toFixed(2)} до ${top.toFixed(2)}`); ok(n > 8 && n < 900, 'хлопков за три минуты: ' + n); });
    eq(home([6], [6], () => Q.restOf()) > home([5], [5], () => Q.restOf()), true, 'листовка створке не мешает:');
  });
  test('ящик · на гостя не отвечает: в штиль створка лежит, подойди хоть вплотную; хлопает только от ветра', () => home([], [], () => {
    const mem = run({}, 30, () => ({ z: 200 })), claps = z => { let n = 0, was = mem.flap.v; run(mem, 400, () => { if (was > -1 && mem.flap.v > was + 4) n++; was = mem.flap.v; return { z }; }); return n; }; eq([claps(24), claps(60), claps(200), claps(20)], [0, 0, 0, 0]);
  }));
  test('ящик · дома ждёт непрочитанное — дверцу распирает; прочёл — села на место; прочитанное её не держит', () => {
    const open = (h, got) => home(h, got, () => run({}, 300, () => ({})).door); eq([open([], []), open([2, 3], [2, 3])], [0, 0], 'пусто или прочитано:'); ok(open([2], []) > 0.1 && open([1, 2, 3, 4], []) > open([2], []) && open([1, 2, 3, 4, 5, 6, 7, 8, 9], []) < 0.5, 'распирает не по числу писем'); home([2], [], () => { const m = run({}, 300, () => ({})); PO.postMem.got.add(2); const a = m.door; run(m, 20, () => ({})); ok(m.door < a && m.door > 0, 'захлопнулась рывком'); run(m, 400, () => ({})); ok(m.door < 0.01, 'не села'); });
  });
  test('ящик · марка: чистая, киноварью; после пожара — та же, в прожжённом, и дымит; огня на ней нет — ни в вещи, ни в живом', () => {
    const reds = m => pts(m).filter(p => p[3] === C.CINNABAR), r = RH.RUIN_HOME.find(q => q[0] === 'house_mailbox'); home([], [], () => { const was = reds(make(Q.notice)), now = reds(make(r[1], flat, { live: true })), L = pts(make(r[6].live, 500, E0, flat, {})); ok(was.length && now.length && [...was, ...now].every(p => p[4] === 0), 'марки нет или светится'); ok(L.length > 20 && L.every(p => p[3] === C.GROUND && p[4] > 0 && p[4] < 1), 'дымка нет, или он не дымок'); const red = now.reduce((s, p) => [s[0] + p[0] / now.length, s[1] + p[1] / now.length, s[2] + p[2] / now.length], [0, 0, 0]); ok(Math.min(...L.map(p => Math.hypot(p[0] - red[0], p[1] - red[1], p[2] - red[2]))) < 0.6, 'дымит не марка'); });
    let turns = 0, up = null; for (let t = 0; t < 60; t += 0.05) { const d = Q.smokeAt(t + 0.05) > Q.smokeAt(t); if (up !== null && d !== up) turns++; up = d; ok(Q.smokeAt(t) >= 0 && Q.smokeAt(t) <= 1, 'сила ' + Q.smokeAt(t)); } ok(turns / 2 / 60 < 0.5 && turns > 10, 'мигает: ' + turns);
  });
  test('ящик · огонь: столба нет, чугун ушёл углом в землю; извещение торчит из той же щели; на земле — ничего в воздухе', () => home([], [], () => {
    const r = RH.RUIN_HOME.find(q => q[0] === 'house_mailbox'), m = make(r[1], flat, { live: true }), box = make(n => { const [p, a, b] = Q.FELL; n.push().move(...p).rotZ(a).rotX(b).move(0, -15, 0); Q.casting(n, { burnt: true }); n.pop(); }), Y = pts(box).map(p => p[1]); ok(Math.min(...Y) < -1.5 && Math.max(...Y) < 12 && Math.max(...Y) > 6, `стоит от ${Math.min(...Y).toFixed(1)} до ${Math.max(...Y).toFixed(1)}`); ok(!pts(m).some(p => Math.hypot(p[0], p[2]) < 1 && p[1] > 11), 'столб цел'); const w = r[6].whole, note = pts(m).filter(p => p[3] === C.BONE), d = Math.min(...note.map(p => Math.hypot(p[0] - w.at[0], p[1] - w.at[1], p[2] - w.at[2]))); ok(d < 4, 'смотрят мимо извещения: ' + d.toFixed(1));
  }));
  test('ящик · вес и чистота: граней в меру, ни случая, ни слов', () => { ok(make(Q.mailNear, flat).count < 600, 'вблизи'); ok(make(Q.liveMailbox, 500, E0, flat, {}).count < 250, 'живое'); ok(!/Math\.random|Date\.now|setType|write\(/.test(SRC), 'случай или слова'); });
}
