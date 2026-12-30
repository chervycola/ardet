// письма · камень и пингвин (proto3d/post_stone.js): свои проверки. T — помощники набора (test/proto3d.mjs): test, ok, eq, near, Mesh, read, POSTMEN, Q
import { K, GO, ACT, WORDS, EDGE, stage, feetOf, onSlab } from '../proto3d/post_stone.js';
import { GLYPH } from '../proto3d/wallfont.js';
export default function (T) {
  const { test, ok, eq, near, Mesh, POSTMEN, W, fireGame } = T, hyp = Math.hypot, turn = a => Math.atan2(Math.sin(a), Math.cos(a)), slope = (x, z) => 0.05 * x + 0.03 * z + 0.4 * Math.sin(x * 0.09) - 0.4 * Math.sin(0);
  // прогон с шагом dt: где странник (e: t => [x, z]), когда поднял плиту и прочёл; each(миг, Q, прежний миг)
  const film = ({ to = 16, dt = 1 / 60, from = 0, e = () => [0, 64], open = Infinity, read = Infinity, each = () => {}, ...more } = {}) => {
    const mem = {}; let was = null; const n = Math.round((to - from) / dt); for (let i = 0; i <= n; i++) { const t = from + i * dt, [ex, ez] = e(t), Q = T.Q(t, { mem, ex, ez, open: t >= open ? t - open : -1, read: t >= read ? t - read : -1, ...more }), S = stage(Q); each(S, Q, was); was = { S, Q }; } return was;
  };
  const top = up => { const m = new Mesh(); onSlab(m, up); return (x, v, n = 0) => m.V(x, v, n); };

  test('камень · слова на нём подлинные и других нет; под каждую букву есть пропись', () => {
    eq(WORDS.lee, 'HIER ONDER LEGGEN BRIEVEN VAN D COMAND D V LEE EN VICE COMD P CROOCK MET DE SCHEPEN NASSAU FRE HENDRIK NIMMEGEN WESEL EN DE GALIAS ALHIER DEN 9 APRIL 1632 VAN BATTAVIA GEARIVEERT VTROCKEN DEN 15 DITTO');
    eq(WORDS.arnutt, 'RICHARD ARNVTT COM OF LONDON ARRIVED JULY 4 AN 1631 DEP XXI'); eq([...new Set((WORDS.lee + WORDS.arnutt).replace(/ /g, ''))].filter(c => !GLYPH[c]), []); eq(POSTMEN[3], K);
  });
  test('камень · буквы лежат на лице и не выходят за его край; видна одна сторона — собирается одна', () => {
    const cut = (ez, ey = 21) => { const m = new Mesh(); K.build(m, T.Q(20, { ez, ey, fz: ez > 0 ? -1 : 1 })); const f = top(0), o = f(0, 0, 0), ax = [1, 0, 0].map((_, i) => f(1, 0, 0)[i] - o[i]), av = o.map((v, i) => f(0, 1, 0)[i] - v), an = o.map((v, i) => f(0, 0, 1)[i] - v), P = []; for (let i = 0; i < m.p.length / 3; i++) { const id = Math.round(m.a[i * 4 + 2] * 255); if ((id === 200 || id === 201) && m.a[i * 4] === 0) { const d = [0, 1, 2].map(k => m.p[i * 3 + k] - o[k]), dot = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]; P.push([dot(ax), dot(av), dot(an), id]); } } return P; };
    const inside = (x, v) => { let r = false; for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) { const [a, b] = EDGE[i], [c, d] = EDGE[j]; if ((b > v) !== (d > v) && x < (c - a) * (v - b) / (d - b) + a) r = !r; } return r; };
    const F = cut(30), R = cut(-30); ok(F.length > 2000 && F.every(q => q[3] === 200 && Math.abs(q[2] - 1.33) < 1e-6), 'лицо: ' + F.length); ok(R.length > 400 && R.every(q => q[3] === 201 && Math.abs(q[2] + 1.33) < 1e-6), 'оборот: ' + R.length); eq([...F, ...R].filter(q => !inside(q[0], q[1])).length, 0, 'за краем камня:');
    const low = Math.min(...F.map(q => q[1])); ok(low * Math.cos(0.3) > 0.7, 'последняя строка ушла в насыпь: ' + low.toFixed(2));
  });
  test('камень · пингвин выходит издали и мелким, проходит мимо странника шагах в двух, где бы тот ни стоял, и к сроку на камне; скорость — своя, без скачков', () => {
    for (const [x, z] of [[0, 44], [0, 64], [0, 98], [6, 70], [-9, 58]]) for (const calm of [false, true]) {
      let close = 1e9, jump = 0; const S = film({ to: ACT.ON + 0.05, e: () => [x, z], calm, each: ({ pen: { p } }, Q, w) => { if (Q.t < GO.AT) close = Math.min(close, hyp(p.x - x, p.z - z)); if (w) jump = Math.max(jump, hyp(p.x - w.S.pen.p.x, p.z - w.S.pen.p.z)); } }).S;
      ok(close > 13 && close < 27, `странник в ${x}, ${z}: прошёл в ${close.toFixed(1)}`); ok(jump < 1.1, 'скачок ' + jump.toFixed(2)); near(S.pen.p.x, S.top[0], 1e-6, 'не на камне:'); near(S.pen.p.y, S.top[1], 1e-6, 'не на камне, высота:');
    }
    for (const [x, z] of [[1, 20], [5, 22], [-3, 18], [0, 30]]) { let close = 1e9, jump = 0; const w = film({ to: ACT.ON + 0.05, e: t => [x, Math.max(z, 64 - t * 20)], each: ({ pen: { p } }, Q, was) => { if (Q.t > 3 && Q.t < GO.AT) close = Math.min(close, hyp(p.x - Q.ex, p.z - Q.ez)); if (was) jump = Math.max(jump, hyp(p.x - was.S.pen.p.x, p.z - was.S.pen.p.z)); } }); ok(close > 7, `читает у камня в ${x}, ${z}: прошёл сквозь — ${close.toFixed(1)}`); ok(jump < 1.1, 'скачок ' + jump.toFixed(2)); near(w.S.pen.p.x, w.S.top[0], 1e-6, 'не влез:'); }
    const p0 = film({ to: 0 }).S.pen.p; ok(hyp(p0.x, p0.z) > 240 && Math.abs(p0.y) < 0.6, 'возник рядом или торчит из земли: ' + p0.y); eq([K.sift(T.Q(0)), K.sift(T.Q(0.9)) > 0.3, K.sift(T.Q(0.9)) < 0.7, K.sift(T.Q(2))], [0, true, true, 1], 'возник на виду, а не проступил:'); ok(ACT.ON > 9 && ACT.ON < 10.2, 'на камне к ' + ACT.ON); ok(hyp(...['x', 'z'].map(k => film({ to: 0, calm: true }).S.pen.p[k])) > 170, 'спокойный выходит из-под ног');
  });
  test('камень · идёт сам: лапа, что стоит, не скользит и стоит на земле; вторая не ниже земли; одна из двух — всегда на ней; за странником, что ходит рядом, след не ездит', () => {
    for (const e of [() => [0, 64], t => [0, 64 + t * 30], t => [0, 64 - Math.min(48, t * 9)], t => [t * 6 - 20, 70]]) {
      let slide = 0, down = 0, off = 0; film({ from: 1, to: GO.AT - 0.05, e, ground: slope, each: ({ pen: { p, f } }, Q, w) => { const F = feetOf(p).map(q => ({ x: q[0], z: q[2], h: q[1] - slope(q[0], q[2]) })), s = Math.floor(f) & 1; down = Math.min(down, F[0].h, F[1].h); off = Math.max(off, Math.abs(F[s].h)); if (w && Math.floor(w.S.pen.f) === Math.floor(f)) { const G = feetOf(w.S.pen.p)[s]; slide = Math.max(slide, hyp(G[0] - F[s].x, G[2] - F[s].z)); } } });
      ok(slide < 1e-6, 'скользит: ' + slide); ok(down > -1e-6, 'под землёй: ' + down); ok(off < 1e-6, 'висит: ' + off);
    }
  });
  test('камень · шлёпает столько раз, сколько шагов, и попадает в шаг; кричит в срок, повторяет через ' + ACT.AGAIN + ' с; подошли — молчит', () => {
    const count = (name, o) => { const L = K.loops.find(q => q.name === name), at = []; let b = 1e3; film({ ...o, each: (S, Q) => { const e = L.every(Q); ok(Number.isFinite(e) && e >= 0); if (!e) { b = 1e3; return; } b += 1 / 60; if (b < e) return; b = 0; at.push([Q.t, S.pen.f]); } }); return at; };
    const F = count('flop', { from: 1, to: GO.AT }); ok(F.length > 26 && F.length < 45, 'шлепков ' + F.length); ok(F.slice(1).every(([, f]) => f - Math.floor(f) < 0.12), 'мимо шага'); const gap = F.slice(1).map((q, i) => q[0] - F[i][0]).slice(-12, -2); ok(gap.every(v => v > 0.2 && v < 0.42), 'шаг: ' + gap.map(v => v.toFixed(2)));
    const B = count('bray', { from: 9, to: 40 }).map(q => q[0]); eq(B.length, 3, 'криков за сорок секунд:'); near(B[0], ACT.BRAY + 0.18, 0.05); near(B[1] - B[0], ACT.AGAIN, 0.05); eq(count('bray', { from: 9, to: 40, e: t => [2, t < 13 ? 64 : 14] }).length, 1, 'кричит и подошедшему:');
    let up = 0; film({ from: ACT.BRAY, to: ACT.BRAY + 2, each: ({ pen: { p } }) => { up = Math.max(up, p.st + p.hp); ok(p.wing.every(w => w[1] < 1.3)); } }); ok(up > 1.9, 'кричит, не вытянув шеи');
  });
  test('камень · подошёл ближе ' + ACT.SHY + ' — спрыгнул, отошёл и стоит боком: клюв мимо, глаз на странника, ближний глаз выше; ни рывка, ни под землёй; вплотную — переступит ещё', () => {
    for (const [x, z] of [[2, 13], [9, 11], [13, 4], [-10, 9], [1, -13]]) {
      let jump = 0, low = 0; const w = film({ from: 12, to: 20, e: t => (t < 13 ? [x * 4, z * 4] : [x, z]), ground: slope, each: ({ pen: { p } }, Q, was) => { if (was) jump = Math.max(jump, hyp(p.x - was.S.pen.p.x, p.z - was.S.pen.p.z), Math.abs(p.y - was.S.pen.p.y) * 0.7); low = Math.min(low, ...feetOf(p).map(q => q[1] - slope(q[0], q[2]))); } }), { p } = w.S.pen;
      const d = hyp(p.x - x, p.z - z), side = Math.abs(turn(Math.atan2(x - p.x, z - p.z) - p.yaw)), eye = Math.abs(turn(Math.atan2(x - p.x, z - p.z) - p.yaw - p.hy)); ok(d > ACT.NEAR && hyp(p.x, p.z) > 11 && hyp(p.x, p.z) < 18, `странник в ${x}, ${z}: стоит в ${d.toFixed(1)}`); ok(side > 0.9 && side < 2.3, 'не боком: ' + side.toFixed(2)); ok(eye > 0.7 && eye < 1.8, 'смотрит не глазом: ' + eye.toFixed(2)); ok(jump < 0.6, 'рывок ' + jump.toFixed(2)); ok(low > -0.3, 'под землёй ' + low.toFixed(2)); near(p.y, slope(p.x, p.z), 0.01, 'висит:');
    }
    const w = film({ from: 12, to: 26, e: t => (t < 13 ? [0, 60] : t < 18 ? [3, 13] : [13, 6]) }), { p } = w.S.pen; ok(hyp(p.x - 13, p.z - 6) > ACT.NEAR, 'дал на себя наступить');
  });
  test('камень · E издали, пока он сидит, — слетает раньше, чем плита пошла; пришёл, а у камня уже стоят, — наверх не лезет', () => {
    let worst = 0; film({ from: 13, to: 17, open: 14, e: () => [0, 50], each: ({ pen: { p }, up }) => { if (up > 0.3) worst = Math.max(worst, hyp(p.x, p.z) < 7.5 ? 1 : 0, p.y); } }); ok(worst < 0.05, 'плита поднялась вместе с ним');
    let high = 0; const w = film({ from: 0, to: 13, e: t => [2, Math.max(13, 64 - t * 30)], each: ({ pen: { p } }) => { high = Math.max(high, p.y); } }); ok(high < 0.4, 'полез к занятому камню'); ok(hyp(w.S.pen.p.x, w.S.pen.p.z) > 11, 'стоит на письме');
  });
  test('камень · плита: до E лежит; поднялась за правый край, левый угол в земле, под краем — подпорка, зазор меньше пальца; прочли — так и стоит', () => {
    eq([stage(T.Q(20)).up, stage(T.Q(20, { open: K.before })).up > 0.99, stage(T.Q(20, { open: 40 })).up, stage(T.Q(20, { open: -1, read: 2 })).up], [0, true, 1, 1]); let was = -1; for (let o = 0; o < 1; o += 0.02) { const u = stage(T.Q(20, { open: o })).up; ok(u >= was - 1e-9 && u < 1.07, 'дёргается'); was = u; }
    const a = top(0), b = top(1); ok(b(-5.7, -0.95)[1] < 0.1, 'левый угол вышел из земли'); ok(b(6, -0.95)[1] > 2.4, 'приподняли на палец'); ok(a(0, -0.95)[1] < 0 && a(6, -0.95)[1] < 0.1, 'лежит над землёй'); const m = new Mesh(); K.build(m, T.Q(20, { read: 3, open: 9 })); const under = b(0.4, -0.95, 0); let stoneTop = -1; for (let i = 0; i < m.p.length; i += 3) if (Math.round(m.a[i / 3 * 4 + 2] * 255) < 200 && hyp(m.p[i] - 0.4, m.p[i + 2] - 0.1) < 0.7) stoneTop = Math.max(stoneTop, m.p[i + 1]); near(stoneTop, under[1], 0.35, 'подпорка не достаёт или торчит сквозь:');
  });
  test('камень · пакет: до E его не видно, под плитой он в ямке, прочли — развёрнут перед камнем, ни один слой не под землёй и не в воздухе; красного — чуть, белое — уголком', () => {
    const area = Q => { const m = new Mesh(); K.build(m, T.Q(20, Q)); const s = { red: 0, all: 0, y0: 9, y1: -9 }; for (let i = 0; i < m.i.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => m.i[i + k]), P = [a, b, c].map(k => [m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2]]), S = Math.abs((P[1][0] - P[0][0]) * (P[2][2] - P[0][2]) - (P[2][0] - P[0][0]) * (P[1][2] - P[0][2])) / 2; if (Math.abs(m.a[a * 4 + 1] - 0.8) < 1e-6) { s.red += S; for (const q of P) { s.y0 = Math.min(s.y0, q[1]); s.y1 = Math.max(s.y1, q[1]); s.z = Math.max(s.z ?? -9, q[2]); } } } return { ...s, n: m.i.length / 3 }; };
    const shut = area({}), open = area({ open: 1.2 }), read = area({ open: 9, read: 3 }); eq([shut.red, open.red], [0, 0], 'красное видно раньше времени:'); ok(open.n > shut.n + 80, 'под плитой пусто'); ok(read.red > 3 && read.y0 > 0.1 && read.y1 < 1.6 && read.z > 6, 'красное: ' + JSON.stringify(read)); ok(read.n < 6600, 'граней ' + read.n);
  });
  test('камень · стоп-кадр и любой шаг: миг, взятый сразу, — тот же, что и пройденный; тяжёлым не бывает; спокойный — ровнее', () => {
    for (const t of [3.3, 6.1, 8.9, 9.8, 10.6, 12.1, 17.7]) { const a = film({ to: t }).S.pen.p, b = stage(T.Q(t, { ez: 64 })).pen.p; for (const k of ['x', 'y', 'z', 'yaw', 'roll', 'hy', 'st']) near(a[k] ?? 0, b[k] ?? 0, 1e-4, `${t} с, ${k}:`); }
    const marks = Q => { const m = new Mesh(); K.build(m, Q); let n = 0; for (let i = 0; i < m.a.length; i += 4) if (m.a[i] === 0 && Math.abs(m.a[i + 3] - 0.003) < 1e-9) n++; return n; }, w = film({ to: 10.8 }); ok(marks(w.Q) > 60, 'следов нет'); eq(marks(T.Q(10.8, { ez: 64 })), marks(w.Q), 'на стоп-кадре следов не столько же:');
    let most = 0; film({ to: 15, dt: 0.21, open: 13, each: (S, Q) => { const m = new Mesh(); K.build(m, Q); most = Math.max(most, m.i.length / 3); ok(m.p.every(Number.isFinite), 'число не число'); } }); ok(most < 6400, 'граней в движении ' + most);
    const swing = calm => { let s = 0; film({ from: 5, to: 8, calm, each: ({ pen: { p } }) => { s = Math.max(s, Math.abs(p.roll)); } }); return s; }; ok(swing(true) < swing(false) * 0.6, 'спокойный качается так же');
  });
  test('камень · место и дорога пингвину находятся на всех дорогах кольца', () => {
    for (const [x, y] of [[12757, 16286], [18082, 11718], [7378, 11752]]) { const g = fireGame(`scene=xy:${x},${y}&phase=0.3`, { game: true }), r = g.at('POSTAL').probe(3, x, y); ok(r && r.way, `в ${x}, ${y}: ${JSON.stringify(r)}`); } void W;
  });
}
