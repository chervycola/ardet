// мир глазами того, кто съел спорынью (proto3d/grainprint.js, threads3.js; проба ?eat=0…1): нити стоят на земле мира и держатся за вещи, мир рассыпается от дальнего к ближнему, без флага этой печати нет.
// Чистый счёт; игра — на стенде fireGame, без кадра. Сам кадр — глазами: ?eat=1
import { readFileSync } from 'node:fs';
export default async function (T) {
  const { test, ok, eq, near, fireGame, W } = T, { THREADS } = await import('../proto3d/threads3.js'), G = await import('../proto3d/grainprint.js'), TOOL = await import('../tools/threads3.mjs'), { ZS } = await import('../proto3d/terrain.js');
  const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ends = THREADS.flatMap(([id, lift, L]) => L.map(q => [id, lift, ...q]));

  test('нити: вещи существуют, оба конца стоят на земле мира и внутри огня; у пути не меньше двух вещей, высота — от четырнадцати до двадцати', () => {
    eq(THREADS.length, 8, 'путей:'); for (const [id, lift, L] of THREADS) { ok(L.length > 3, 'путь «' + id + '» — ' + L.length + ' вещи'); ok(lift >= 14 && lift <= 20, id + ': нить на высоте ' + lift); }
    for (const [path, , id, x, y, h] of ends) { ok(TOOL.footAt(id), path + ': вещи ' + id + ' в мире нет'); near(h, W.heightAt(x, y), 0.06, path + ' · ' + id + ': земля под концом нити:'); const r = W.D.ringAt(x, y); ok(r >= 0 && r <= W.D.RINGS, id + ' — за огнём'); }
    for (const [id, , L] of THREADS) for (let i = 1; i < L.length; i++) ok(Math.hypot(L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2]) > 30, id + ': отрезок ' + L[i - 1][0] + ' → ' + L[i][0] + ' в точку');
  });
  test('нити: таблица не отстала от путей атласа и от мира (node tools/threads3.mjs)', () => { eq(JSON.parse(JSON.stringify(TOOL.weave())), JSON.parse(JSON.stringify(THREADS))); });
  test('нити рисовальщику: по шесть вершин на отрезок, места — в осях мира; вещь, у которой сошлись пути, светится один раз', () => {
    const S = G.strands(), n = THREADS.reduce((a, [, , L]) => a + L.length - 1, 0), K = G.knots(); eq(S.length, n * 6 * 14); ok([...S, ...K].every(Number.isFinite), 'не числа');
    const [, x, y, h] = THREADS[0][2][0]; eq([...S.slice(0, 3)], [...new Float32Array([x, h, y * ZS])], 'первый конец:'); eq([...S.slice(6, 9)], [0, -1, THREADS[0][1]]); eq([...S.slice(10, 14)], [0, 0, 0, 0], 'сама нить — не волокно:');
    const at = new Set(ends.map(([, , id]) => id)); ok(K.length / 8 <= at.size && K.length / 8 > at.size * 0.8, 'сияний ' + K.length / 8 + ' на ' + at.size + ' вещей');
  });
  test('веер: раскрывается та нить, на которой стоишь и вдоль которой смотришь; волокна — от вещи к вещи, у странника не ниже восьми единиц над землёй и не ближе двенадцати к глазу; колено — напротив него; поперёк и поодаль закрыта', () => {
    const { data, spans, per } = G.fans(), S = G.strands(), n = THREADS.reduce((a, [, , L]) => a + L.length - 1, 0), v = data.length / 14, low = 21 + Math.min(...Array.from({ length: v }, (_, i) => data[i * 14 + 11])), close = Math.min(...Array.from({ length: v }, (_, i) => Math.hypot(data[i * 14 + 10], data[i * 14 + 11]))); eq([spans.length, per, v], [n, G.GRAIN.FAN.OFF.length * 12, n * per]); ok([...data].every(Number.isFinite), 'не числа'); ok(low >= 8, 'волокно ложится на землю: ' + low); ok(close >= 12, 'волокно задевает глаз: ' + close);
    spans.forEach((q, i) => { const [x, z, dx, dz, len] = q; near(Math.hypot(dx, dz), 1, 1e-9); eq([...data.slice(i * per * 14, i * per * 14 + 6)], [...S.slice(i * 6 * 14, i * 6 * 14 + 6)], 'веер не у своей нити:'); const t = len / 2, pos = (t, side) => [x + dx * t - dz * side, 20, z + dz * t + dx * side], at = (side, turn) => G.fanOf([q], pos(t, side), [dx * Math.cos(turn) - dz * Math.sin(turn), 0.1, dz * Math.cos(turn) + dx * Math.sin(turn)]);
      eq([at(0, 0), at(0, Math.PI), at(30, 0)], [[0, 1], [0, 1], [0, 1]], 'на нити, а она закрыта:'); eq([at(0, Math.PI / 2), at(110, 0)], [[-1, 0], [-1, 0]], 'поперёк или поодаль, а раскрылась:');
      near(G.kneeOf(q, pos(t, 25)), 0.5, 1e-6); const k = Math.min(G.GRAIN.FAN.KNEE, len / 3); near(G.kneeOf(q, pos(-500, 0)) * len, k, 1e-6); near(G.kneeOf(q, pos(len + 500, 0)) * len, len - k, 1e-6); });
  });
  test('ход: сперва сияние у огней, потом встают нити, потом рассыпается мир; при нуле нет ничего, при единице — всё', () => {
    eq(G.stagesOf(0), { glow: 0, beam: 0, rise: 0, eaten: 0 }); const a = G.stagesOf(1); ok(a.glow === 1 && a.rise === 1 && a.eaten > 2); let was = G.stagesOf(0); for (let k = 0.02; k <= 1; k += 0.02) { const q = G.stagesOf(k); for (const n of ['glow', 'rise', 'eaten']) ok(q[n] >= was[n], n + ' убывает при k = ' + k.toFixed(2)); ok(q.glow >= q.rise, 'нить раньше сияния'); was = q; }
  });
  test('весь ход (?eat=go): сперва ничего, потом наступает без рывков, держится три минуты и отпускает до нуля; вдали от краёв — ровно ноль и ровно единица', () => {
    const { WAIT, IN, HOLD, OUT } = G.TRIP, all = WAIT + IN + HOLD + OUT; eq([G.tripOf(-5), G.tripOf(0), G.tripOf(WAIT), G.tripOf(WAIT + IN), G.tripOf(WAIT + IN + HOLD - 1), G.tripOf(all), G.tripOf(1e5)], [0, 0, 0, 1, 1, 0, 0]); eq(HOLD, 180);
    let was = 0; for (let t = 0; t <= all + 5; t += 1 / 30) { const k = G.tripOf(t); ok(k >= 0 && k <= 1 && Math.abs(k - was) < 0.001, 'рывок на ' + t.toFixed(1) + '-й секунде'); was = k; }
    const g = fireGame('scene=fire&eat=go'), F = g.frame(); eq([F.grain.k, g.got.opts.w.keep], [0, true], 'только съел, а уже видно:'); g.S.t = WAIT + IN / 2; near(g.frame().grain.k, 0.5, 0.02);
  });
  test('мир рассыпается от дальнего к ближнему, последней — земля под ногами: счёт шейдера', () => {
    const g = G.GRAIN_SRC.SEED_FS, one = n => new RegExp('float ' + n + '\\(([^)]*)\\) \\{ return ([^;]+); \\}').exec(g), smoothstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), { log, max } = Math;
    const turn = one('turnOf'), gone = one('gone'); ok(turn && gone, 'в шейдере нет счёта'); const turnOf = new Function('z', 'clamp', 'log', 'max', 'smoothstep', 'return ' + turn[2]), goneOf = (k, z, j = 0) => new Function('uEaten', 'z', 'j', 'turnOf', 'smoothstep', 'return ' + gone[2])(G.stagesOf(k).eaten, z, j, z => turnOf(z, clamp, log, max, smoothstep), smoothstep);
    const Z = [1, 5, 12, 21, 40, 100, 300, 1000, 4000, 1e6]; for (const z of Z) for (const j of [-0.5, 0, 0.5]) { eq(goneOf(1, z, j), 1, 'съел до конца, а на ' + z + ' ещё печать:'); eq(goneOf(0.01, z, j), 0, 'ещё ничего, а на ' + z + ' уже точки:'); }
    for (let k = 0.05; k < 1; k += 0.05) for (let i = 1; i < Z.length; i++) ok(goneOf(k, Z[i]) >= goneOf(k, Z[i - 1]) - 1e-9, `при k = ${k.toFixed(2)} ближнее (${Z[i - 1]}) рассыпалось раньше дальнего (${Z[i]})`);
    ok(goneOf(0.2, 1e6) > 0.9 && goneOf(0.2, 1000) === 0, 'при 0,2 небо цело или рассыпалось уже всё'); ok(goneOf(0.5, 1000) > 0.9 && goneOf(0.5, 100) === 0, 'при 0,5'); ok(goneOf(0.8, 120) > 0.9 && goneOf(0.8, 40) < 0.1 && goneOf(0.9, 21) < 0.25, 'при 0,8 земли под ногами уже нет');
  });
  test('память точек: по кадру — стол и телефон; не меньше восьми рядов и не больше предела', () => {
    const [w, h] = G.cellsOf(960, 540), [a, b] = G.cellsOf(375, 667); eq([w, a], [128, 128]); near(w * h, 960 * 540 / G.GRAIN.PER, 128); near(a * b, 375 * 667 / G.GRAIN.PER, 128); ok(G.cellsOf(4000, 3000)[1] * 128 <= G.GRAIN.MOST + 128); eq(G.cellsOf(8, 8), [128, 8]);
  });
  test('часов и жребиев у печати своих нет; точка мерцает медленно: вдох — не чаще раза в пять секунд', () => {
    for (const f of ['proto3d/grainprint.js', 'proto3d/threads3.js']) ok(!/Math\.random|Date\.now|performance\./.test(src(f)), f + ': свои часы или свой жребий');
    const m = /sin\(uLens\.z \* \(([\d.]+) \+ ([\d.]+) \* a\)/.exec(G.GRAIN_SRC.DOT_VS); ok(m, 'мерцание не нашлось'); ok(2 * Math.PI / (+m[1] + +m[2]) >= 5, 'мерцает раз в ' + (2 * Math.PI / (+m[1] + +m[2])).toFixed(1) + ' с'); ok(G.GRAIN.LIFE[0] >= 4, 'точка живёт меньше четырёх секунд');
  });
  test('без флага F.grain пуст и W ничем не помечен; ?eat=1 — кадр знает, насколько съел, W печатается целиком, рисовка кольца молчит; в чужой вставке ноль', () => {
    const a = fireGame('scene=fire&phase=0.75'), F = a.frame(); eq(F.grain, null, 'печать спорыньи без спорыньи:'); eq(!!a.got.opts.w.keep, false); eq(!!F.plain, false);
    const b = fireGame('scene=fire&phase=0.75&eat=1'), Q = b.frame(); eq([Q.grain.k, Q.grain.calm, Q.plain], [1, false, true]); ok(Q.grain.warm.length <= 8 && Q.grain.warm[0] === 1, 'у костра, а ближний огонь не греет: ' + Q.grain.warm); ok(Number.isFinite(Q.tick), 'часов кадра нет'); eq(b.got.opts.w.keep, true, 'W рассыпался вместе с миром:');
    for (const [q, k] of [['eat=0.5', 0.5], ['eat=7', 1], ['eat=-1', null], ['eat=да', null], ['eat=', null]]) { const g = fireGame('scene=fire&' + q, { boot: false }); eq(g.at('EAT_Q'), k ?? 0, '?' + q + ':'); }
  });
  test('в рисовальщике — ввоз и строка: печать спорыньи берёт кадр, только когда съели, и прежнюю печать зовёт без неё', () => {
    const r = src('proto3d/render.js'); ok(/if \(F\.grain && F\.grain\.k > 0 && !\(K && K\.trial\) && grainUp\(\)\) \{ grain\.draw\(F,/.test(r), 'строки в postPass нет'); ok(/const grainUp = \(\) => \{ if \(grainBad\) return false; try \{ grain \|\|= makeGrain\([\s\S]{0,120}catch \(e\) \{ grainBad = true; grain = null; return false; \} \};/.test(r), 'видеокарта не взяла программ — картинка встанет'); ok(/was: \(\) => postPass\(\{ \.\.\.F, grain: null \}, K\)/.test(r), 'прежняя печать зовёт сама себя');
  });
}
