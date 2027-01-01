// «На полях» — печать листа (proto3d/marginprint.js; weave/MARGIN_ROT_2026-12-31.md §4.2). Шейдер здесь не рисует — его разбирают: короткие функции переводятся в JS строками как есть,
// порядок печати — по тексту; счёт кадра (сдвиг рисунка, калька прежнего кадра, построения вещей) гоняется на поддельной видеокарте
import { readFileSync } from 'node:fs';
export default async function (T) {
  const { test, ok, eq, near } = T, MP = await import('../proto3d/marginprint.js'), M = await import('../proto3d/margin.js'), { C } = await import('../proto3d/mesh.js'), read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
  const FS = MP.MARGIN_FS, MAIN = FS.slice(FS.indexOf('void main()')), G = M.MG, P = MP.PRINT;
  // функция шейдера без векторов — тем же текстом в JS
  const js = name => { const m = new RegExp(`(?:float|bool) ${name}\\(([^)]*)\\) \\{ (.*) \\}`).exec(FS); if (!m) throw new Error('нет функции ' + name); return new Function(...m[1].split(',').map(s => s.trim().split(' ')[1]), m[2].replace(/\b(float|bool|int) /g, 'let ')); };
  const num = name => +new RegExp(`${name} = ([\\d.]+)`).exec(FS)[1];

  test('поле читается по кругу: место на листе — та же клетка, что в счёте, где бы ни стояло окно; за окном — чистый лист', () => {
    ok(/float drawn\(vec2 w\) \{ vec2 c = floor\(w \/ uFld\.y\) - uFld\.zw; if \(min\(c\.x, c\.y\) < 0\.0 \|\| max\(c\.x, c\.y\) >= uFld\.x\) return 0\.0; return textureLod\(uField, w \/ \(uFld\.y \* uFld\.x\), 0\.0\)\.r; \}/.test(FS), 'поле читается иначе');
    const f = M.makeField(), n = f.n, k = f.cell; let x = 12673, y = 22590; M.fieldTo(f, x, y);
    const look = (X, Y) => { const i = Math.floor(X / k) - f.i0, j = Math.floor(Y / k) - f.j0; if (Math.min(i, j) < 0 || Math.max(i, j) >= n) return 0; const fr = v => v - Math.floor(v); return f.data[Math.floor(fr(Y / (k * n)) * n) * n + Math.floor(fr(X / (k * n)) * n)]; };      // текстура повторяется: доля оборота — точка
    for (let s = 0; s < 60; s++) { x += (s % 7 - 3) * 41; y += 67; M.fieldTo(f, x, y); M.fieldAdd(f, x + 30, y + 80, 34, 90 + s * 2); }
    for (let s = 0; s < 4000; s++) { const X = x + (s * 7919 % 2600) - 1300 + 0.5, Y = y + (s * 104729 % 2600) - 1300 + 0.5; eq(look(X, Y), M.fieldAt(f, X, Y), `в точке ${X}, ${Y}`); }
  });

  test('ступени на местах: построения, линия, штрих — числа из счёта, и одна кончается там, где начинается другая', () => {
    near(num('MARK'), G.MARK / G.DONE, 1e-3); near(num('LINE'), G.LINE / G.DONE, 1e-3); ok(num('MARK') > 0 && num('LINE') > num('MARK') && num('LINE') < 1);
    const step = s => { const m = new RegExp(`${s} = clamp\\((.+?), 0\\.0, 1\\.0\\)`).exec(MAIN); if (!m) throw new Error('нет ступени ' + s); return f => Math.min(1, Math.max(0, new Function('f1', 'f0', 'MARK', 'LINE', 'return ' + m[1])(f, f, num('MARK'), num('LINE')))); }, line = step('float g2'), hatch = step('g3');
    eq([line(0), line(num('MARK')), line(num('LINE')), line(1)], [0, 0, 1, 1], 'линия:'); eq([hatch(0), hatch(num('LINE')), hatch(1)], [0, 0, 1], 'штрих:');
    ok(/if \(g3 > 0\.0 && !plan && !solid\) \{/.test(MAIN), 'штрих не ждёт своей ступени'); ok(/if \(g2 \* 1\.25 > gate \+ 0\.1\) lead/.test(MAIN), 'линия проступает разом, а не местами');
    ok(/blue \*= mix\(1\.0, 0\.42, g2\);/.test(MAIN), 'голубое под графитом не бледнеет'); ok(/if \(u < 0\.0 \|\| u > min\(1\.0, \(g \* 1\.3 - /.test(FS), 'штрих не проводится, а появляется');
  });

  test('W, карандаш и огонь — готовая печать: сплошные краски, без листа, клетки, штриха и дрожи; лист их не касается', () => {
    const keep = js('isKeep'), warm = js('isWarm'); eq([1, 0.75, 0.25, 0].map(keep), [false, true, true, false]); eq([C.CANDLE, C.CINNABAR, 0.62, 0.82, C.DAY, C.NIGHT, C.BONE, C.SHADE, 0].map(warm), [true, true, true, true, false, false, false, false, false]);
    const a = MAIN.indexOf('if (!sky && (keep || warm)) {'), b = MAIN.indexOf('return;', a); ok(a > 0 && b > a, 'нет ветки готовой печати'); const own = MAIN.slice(a, b);
    for (const w of ['sheet(', 'hatch(', 'mix(', 'lead', 'blue', 'BLUE', 'PENCIL', 'LEAD', 'PAPER']) ok(!own.includes(w), 'в готовой печати — ' + w);
    ok(MAIN.indexOf('hatch(') > b && MAIN.indexOf('sheet(') > b, 'лист считается раньше готовой печати'); ok(/if \(warm && s\.b < 0\.0015 && dot\(uEdge\.xy, uEdge\.xy\) > 0\.5 && dot\(at, uEdge\.xy\) > uEdge\.z - 1010\.0 && drawn\(at\) < LINE\) \{ warm = false;/.test(MAIN), 'тёплое на необведённой вещи печатается краской'); ok(/vec2 w1 = keep \|\| warm \? vec2\(0\.0\) :/.test(MAIN), 'кромка готовой печати гуляет');
    ok(/if \(min\(sa\.x, sa\.y\) > 0\.95 && la < 420\.0\)/.test(MAIN), 'за угол проскакивает и линия W');
    ok(/bool halo = isKeep\(s0\.a\)/.test(MAIN) && /if \(!halo\) \{/.test(MAIN), 'вокруг готовой печати лист не расступается'); ok(/isKeep\(sa\.a\)/.test(MAIN), 'голубой очерк идёт вокруг W');
  });

  test('земля: клетка и рябь песка лежат в мере мира, клетка неба — в точках кадра; вдали клетка тает, а не рябит', () => {
    ok(/g = \(\(land \? w\.xz : under\) \+ uAt \+ 0\.35 \* uSlip\.xy\) \/ 11\.0/.test(MAIN), 'клетка земли не от мира'); ok(/vec2 k = mod\(floor\(fc\) \+ uSlip\.xy, C\)/.test(MAIN), 'клетка листа не от кадра'); ok(/ripple\(at, wx\.xz, wy\.xz,/.test(MAIN) && /floor\(at \/ 19\.0\)/.test(FS), 'рябь не от мира');
    const v = /vis = smoothstep\(vec2\(([\d.]+)\), vec2\(([\d.]+)\), 1\.0 \/ l\)/.exec(MAIN); ok(v && +v[1] >= 2 && +v[2] > +v[1], 'клетка мельче двух точек ещё печатается линиями');
  });

  test('тон вещи читается сквозь штрих гравюры: светлая краска, тёмная, земля', () => {
    const tone = js('toneOf'), id = 7 / 255;
    for (const l of [0.02, 0.2, 0.5, 0.9]) for (const g of [0.2, 0.4]) near(tone({ r: 0.3 + 0.7 * l, g, b: id }), l, 1e-9, 'светлая краска:');      // render.js MODEL_FS: tone = 0,3 + 0,7·lum
    for (const l of [0, 0.1, 0.3]) for (const g of [0.2, 0.4]) near(tone({ r: 0.4 * l, g, b: id }), l, 1e-9, 'тёмная:'); eq([tone({ r: 1, g: C.BONE, b: id }), tone({ r: 0, g: C.NIGHT, b: id })], [1, 0]);
    near(tone({ r: 0.63, g: 0.2, b: 0 }), 0.63, 1e-9, 'горизонталь земли:'); near(tone({ r: 0.63, g: 0, b: 0 }), 0.63, 1e-9, 'земля:');
    const md = read('../proto3d/render.js'); ok(md.includes('tone = D > 0.94 ? 0.0 : 0.3 + 0.7 * lum;') && md.includes('tone = lum * 0.4;'), 'формы пишут тон иначе — печать листа его не поймёт');
  });

  test('бумага: волокно едва видно, чистого белого нет, зерно одно и то же', () => {
    const a = MP.makeGrain(), b = MP.makeGrain(); eq(a.length, 256 * 256 * 4); let lo = 255, hi = 0, sum = 0; for (let i = 0; i < a.length; i += 4) { lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); sum += a[i]; if (a[i] !== b[i] || a[i + 1] !== b[i + 1]) throw new Error('зерно меняется от раза к разу'); }
    const k = v => 0.94 + 0.12 * v / 255; near(sum / 65536 / 255, 0.5, 0.02); ok(k(lo) > 0.96 && k(hi) < 1.03, `волокно видно: ${k(lo)} … ${k(hi)}`);
    const cols = [...FS.matchAll(/\b([A-Z]{4,}) = vec3\(([\d., ]+)\)/g)].map(m => m[2].split(',').map(Number)); eq(cols.length, 8); for (const c of cols) ok(Math.max(...c) * 1.05 < 0.98, 'почти белая краска: ' + c);
  });

  // ── поддельная видеокарта: помнит числа последнего кадра и счёт вызовов ──
  const rig = () => { const U = {}, N = {}, wrapS = []; let unit = 0; const gl = new Proxy({}, { get: (o, k) => (k in o ? o[k] : /^[A-Z0-9_]+$/.test(k) ? k : (o[k] = (...a) => { N[k] = (N[k] || 0) + 1; if (/^uniform/.test(k)) U[a[0]] = k.includes('v') ? Array.from(a.at(-1)) : a.slice(1); if (k === 'activeTexture') unit = a[0]; if (k === 'texParameteri' && a[1] === 'TEXTURE_WRAP_S') wrapS.push([unit, a[2]]); return {}; })) });
    const L = MP.makeMarginPrint(gl, () => ({ p: {}, u: new Proxy({}, { get: (o, k) => k }) })), field = M.makeField(); M.fieldTo(field, 0, 0);
    const frame = (o = {}) => { const a = o.yaw || 0, b = o.pitch || 0, c = Math.cos(b), F = { eye: [0, 21, 0], right: [-Math.cos(a), 0, -Math.sin(a)], up: [Math.sin(a) * Math.sin(b), c, -Math.cos(a) * Math.sin(b)], fwd: [-Math.sin(a) * c, Math.sin(b), Math.cos(a) * c], tanX: 0.985, tanY: 0.554, near: 2, far: 220000,
      margin: { field, at: [0, 0], tk: o.tk || 0, calm: !!o.calm, jump: o.jump ?? 9, from: null, k: 1, haste: o.haste || 0, things: o.things || [] } }; L.draw(F, { scene: {}, depth: {}, noise: {}, w: 960, h: 540 }); return U; };
    return { U, N, L, frame, wrapS }; };

  test('один проход: за кадр — один треугольник во весь лист; поле лежит по кругу', () => { const g = rig(); g.frame(); g.frame({ tk: 1 }); eq(g.N.drawArrays, 2); eq(g.N.blitFramebuffer || 0, 0, 'шагом кадр копировать незачем:'); ok(g.wrapS.some(([u, w]) => u === 'TEXTURE7' && w === 'REPEAT'), 'текстура поля не повторяется'); ok(!/\bfor \(;;\)|while/.test(FS)); });

  test('линия дышит восемь раз в секунду тремя рисунками; в «меньше движения» стоит', () => {
    const g = rig(), L = []; for (let i = 0; i < 60; i++) L.push(g.frame({ tk: i / 60 }).uPen[2]); const turns = L.filter((v, i) => i && v !== L[i - 1]).length; ok(turns >= 7 && turns <= 8, 'перемен за секунду: ' + turns); eq([...new Set(L)].sort(), [0, 1, 2]);
    eq([0, 0.2, 0.4, 0.6].map(t => g.frame({ tk: t, calm: true }).uPen[2]), [0, 0, 0, 0]); const wob = /\+ ([\d.]+) \* sin\([^;]*v \* vec2/.exec(MAIN); ok(wob && +wob[1] <= 0.5, 'линия прыгает дальше точки');
  });

  test('рисунок едет за взглядом целыми точками и через север не перескакивает', () => {
    const g = rig(); let was = null; for (let d = 160; d <= 200; d += 1) { const [x, y] = g.frame({ yaw: d * Math.PI / 180 }).uPen; ok(Number.isInteger(x) && Number.isInteger(y), 'сдвиг не целый'); if (was !== null) near(x - was, 487.4 * Math.PI / 180, 1.01, `на ${d}°`); was = x; }
    const up = g.frame({ yaw: 0.3, pitch: 0.1 }).uPen[1]; near(up, 48.7, 1); const far = rig(); for (let i = 0; i < 900; i++) far.frame({ yaw: i * 0.2 }); ok(Math.abs(far.U.uPen[0]) < 45000, 'сдвиг растёт без края: ' + far.U.uPen[0]);
  });

  test('калька: после рывка прежний кадр держится до полутора десятых секунды и тает; копия — только на спешке, пока следа нет; в «меньше движения» её нет', () => {
    for (const haste of [0.35, 0.55, 0.75, 1]) {
      const fps = G.STEPS.find(q => haste <= q[0])[1], g = rig(), seen = []; let jump = 0; for (let i = 0; i < 120; i++) { jump += 1 / 60; if (jump >= 1 / fps) jump = 0; const n = g.N.blitFramebuffer || 0, k = g.frame({ tk: i / 60, haste, jump }).uSlip[2], copied = (g.N.blitFramebuffer || 0) > n; if (k > 0 && copied) throw new Error('копия легла поверх кальки'); if (i > 60) seen.push([jump, k]); }
      const on = seen.filter(q => q[1] > 0), off = seen.filter(q => q[1] === 0); ok(on.length > 0, fps + ' в секунду: следа нет'); ok(on.every(q => q[0] <= 0.15), 'след держится дольше'); ok(off.length > 0, fps + ' в секунду: след не сходит, прежний кадр не обновится'); const [a, b] = [on.find(q => q[0] < 0.02), on.findLast(q => q[0] > 0.02)]; if (a && b) ok(a[1] >= b[1], 'след не тает');
    }
    const c = rig(); let j = 0; for (let i = 0; i < 60; i++) { j = i % 10 / 60; const U = c.frame({ tk: i / 60, haste: 1, jump: j, calm: true }); eq(U.uSlip.slice(0, 3), [0, 0, 0]); } eq(c.N.blitFramebuffer || 0, 0);
  });

  test('спешка: клетка съезжает с рывком — на целые точки и недалеко', () => { const g = rig(); let jump = 0; const S = new Set(); for (let i = 0; i < 400; i++) { jump += 1 / 60; if (jump >= 0.4) jump = 0; const [x, y] = g.frame({ tk: i / 60, haste: 1, jump }).uSlip; ok(Number.isInteger(x) && Math.abs(x) <= 4 && Math.abs(y) <= 4); S.add(x + ':' + y); } ok(S.size > 5, 'клетка стоит на месте'); eq(g.frame({ tk: 9, haste: 0 }).uSlip.slice(0, 2).map(Math.abs), [0, 0]); });

  test('построения: у вещи впереди — середина, верх и бока на своих местах; что за спиной и вдали, не размечается', () => {
    const box = [0, 0, 200, 40, 60, 0], g = rig(); g.frame({ things: [box, [0, 0, -200, 40, 60, 0], [0, 0, 1300, 40, 60, 0]] }); eq(g.U.uThN[0], 1); const [x, y0, y1, r] = g.U.uThA; near(x, 480, 0.5); near(r, 40 / 200 * 487.4, 0.5); ok(y0 < 270 && y1 > 270, 'горизонт не между низом и верхом'); near(y1 - y0, 60 / 200 * 487.4, 0.5);
    const k = f => { g.frame({ things: [[...box.slice(0, 5), f]] }); return g.U.uThB[0]; }; ok(k(0) > 0.8, 'ненарисованная вещь не размечена'); near(k(0), k(0.3), 1e-9); ok(k(1) < 0.6 * k(0), 'под графитом построения не бледнеют');
    const many = rig(); many.frame({ things: Array.from({ length: 14 }, (_, i) => [i * 20 - 140, 0, 400, 20, 30, 0]) }); eq(many.U.uThN[0], P.THINGS);
  });

  test('правка: красным обводят одну брошенную вещь и не сразу; нетронутую, готовую и ту, что рисуют, — нет', () => {
    const g = rig(), A = f => [0, 0, 200, 40, 60, f], B = f => [60, 0, 400, 40, 60, f], red = () => [3, 7].map(i => g.U.uThB[i]); g.frame({ things: [A(0.4), B(0.5)] }); eq(red(), [0, 0]); g.frame({ tk: 1.5, things: [A(0.4), B(0.5)] }); eq(red(), [0, 0], 'рано:');
    g.frame({ tk: 5, things: [A(0.4), B(0.5)] }); eq(red(), [1, 0], 'обведена не ближняя:'); g.frame({ tk: 5.1, things: [A(0.45), B(0.5)] }); eq(red(), [0, 1], 'рисуют — а обведена:'); g.frame({ tk: 20, things: [A(1), B(0)] }); g.frame({ tk: 30, things: [A(1), B(0)] }); eq(red(), [0, 0], 'обведена готовая или нетронутая:');
  });

  test('лист проступает сквозь ночную гравюру: под пятнами — прежний оттиск, у полного листа его нет', () => { const rd = read('../proto3d/render.js'); ok(/if \(F\.margin && F\.margin\.k > 0 && !margin\.bad && margin\.warm\(\)\) \{ if \(F\.margin\.k < 1\) print\(F\); return margin\.draw\(F,/.test(rd), 'под листом не напечатана гравюра, или без шейдера листа нет прежней печати'); ok(/if \(uMg\.x < 1\.0\) \{[^}]*if \(n > k\) discard;/.test(MAIN), 'пятна не пропускают гравюру'); });
}
