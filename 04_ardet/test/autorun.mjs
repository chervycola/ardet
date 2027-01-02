import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
// автобегалка (?auto=1): странник идёт сам, автор бросает треки в окно (слово автора 01.01.2027; proto3d/autorun.js, autopath.js, autogaze.js, autotracks.js, autoui.js, autoearly.js; weave/AUTORUN_2027-01-01.md)
export default async function (T0) {
  const { test, ok, eq, near, fireGame, W, BURN = () => {} } = T0, [AR, AP, AG, AT, AU, D, BN] = await Promise.all(['../proto3d/autorun.js', '../proto3d/autopath.js', '../proto3d/autogaze.js', '../proto3d/autotracks.js', '../proto3d/autoui.js', '../src/world/disc.js', '../proto3d/burn.js'].map(f => import(f)));
  const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), B = createRequire(import.meta.url)('../build.js'), DEG = 180 / Math.PI;

  // ── БЕЗ КЛЮЧА ──
  test('без ключа её нет: странника ведёт гость, оболочка не строит описи, в общих файлах каждая строка — за ключом', () => {
    for (const q of ['', 'auto=0', 'auto', 'auto=11', 'ui=0']) eq(AR.autoOn(new URLSearchParams(q)), false, q + ':'); eq(AR.autoOn(new URLSearchParams('ui=0&auto=1')), true);
    const g = fireGame('scene=fire&phase=0.3', { game: true }); eq([g.at('AUTO'), g.at('HOOKS').auto], [null, null]);
    for (const l of src('proto3d/main.js').split('\n').filter(l => /\bAUTO\b/.test(l))) ok(/^\s*if \(AUTO[ )]/.test(l) || /^const AUTO = GAME && autoOn\(Q\) \? .*/.test(l) || /^const STAGE = GAME && stageOn\(Q\) \? /.test(l) || /^ {2}W, auto: AUTO, stage: STAGE,$/.test(l) || /\(AUTO \? 30 : 2\) \? 0 : stoodFor|S\.seated \? 2 : AUTO \? 3 : 9\)/.test(l), 'строка автобегалки не за ключом: ' + l.slice(0, 90));
    eq(src('proto3d/shell.js').split('\n').filter(l => /initAutoUi/.test(l)).map(l => l.trim().replace(/^if \(h\.stage\) initStageUi\(h, \{ entered: \(\) => entered \}\); else /, '').slice(0, 24)), ['import { initAutoUi } fr', 'if (h.auto) initAutoUi(h']);      // на сцене (?stage=1) опись своя — stageui.js
    const pl = src('src/audio/ardet-tracks.js'); for (const l of pl.split('\n').filter(l => /\bAUTO\b/.test(l) && !/^\s*\/\//.test(l))) ok(/AUTO=!!window\.ARDET_AUTO|if\(AUTO[|)]|\|\|AUTO\b|&&AUTO\b/.test(l), 'в проигрывателе не за ключом: ' + l.slice(0, 90)); ok(/if\(AUTO\) window\.ArdetAudio\.auto=\{/.test(pl));
    ok(!/Digit/.test(src('proto3d/shell.js')) && /if \(!dbgOn\(\) && \/\^Digit\[1-9\]\$\/\.test\(e\.code\)\) return;/.test(src('proto3d/main.js')), 'цифры в игре уже кем-то заняты');
  });

  // ── ПАМЯТЬ ── самый ранний скрипт страницы — в подставном окне
  const store = m => { class Storage { getItem(k) { return m.has(String(k)) ? m.get(String(k)) : null; } setItem(k, v) { m.set(String(k), String(v)); } removeItem(k) { m.delete(String(k)); } clear() { m.clear(); } key(i) { return [...m.keys()][i] ?? null; } get length() { return m.size; } } return Storage; };
  const early = (search, { real = new Map(), ses = new Map(), stiff = false, hard = false } = {}) => {
    const S1 = store(real), ls = new S1(), ss = Object.assign(Object.create(S1.prototype), {}); const P = S1.prototype, of = o => (o === ls ? real : ses); for (const [n, f] of Object.entries({ getItem: (m, k) => (m.has(String(k)) ? m.get(String(k)) : null), setItem: (m, k, v) => { m.set(String(k), String(v)); }, removeItem: (m, k) => { m.delete(String(k)); }, clear: m => m.clear(), key: (m, i) => [...m.keys()][i] ?? null })) P[n] = function (...a) { return f(of(this), ...a); }; Object.defineProperty(P, 'length', { get() { return of(this).size; } });
    class El { requestPointerLock() { return 'взяли'; } } const on = {}, win = { location: { search }, sessionStorage: ss, Element: El, Storage: S1, addEventListener: (n, f) => { on[n] = f; } }; Object.defineProperty(win, 'localStorage', { value: ls, configurable: !stiff, writable: false }); if (hard) Object.freeze(P);
    new Function('window', 'localStorage', 'sessionStorage', 'URLSearchParams', B.EARLY_AUTO)(win, ls, ss, URLSearchParams); return { win, real, ses, ls, El, on };
  };
  test('память гостя цела: всё, что пишет автобегалка, — в памяти вкладки, под своей приставкой; громкости в первый раз берутся у гостя; обновилась страница — та же игра, другая вкладка — новая', () => {
    const real = new Map([['ardet3d_burn', 'огонь гостя'], ['ardet_vol_music', '0.4'], ['чужое', 'да']]), { win, ses } = early('?auto=1', { real }), L = win.localStorage, was = JSON.stringify([...real]);
    eq([win.ARDET_AUTO, win.ARDET_AUTO_MEM], [1, 'own']); eq([L.getItem('ardet3d_burn'), L.getItem('чужое'), L.getItem('ardet_vol_music'), L.length], [null, null, '0.4', 1]);
    L.setItem('ardet3d_burn', 7); L.setItem('ardet_vol_music', '1'); eq([L.getItem('ardet3d_burn'), L.getItem('ardet_vol_music'), L.key(0) !== null, L.length], ['7', '1', true, 2]); L.removeItem('ardet3d_burn'); eq(L.getItem('ardet3d_burn'), null); L.setItem('run', 'x'); ses.set('ardet3d_black', 'страницы'); L.clear(); eq([...ses], [['ardet3d_black', 'страницы']], 'чистит не своё:');
    L.setItem('run', '3'); eq(JSON.stringify([...real]), was, 'память гостя тронута:'); eq(early('?auto=1', { real, ses }).win.localStorage.getItem('run'), '3', 'обновилась — и забыла:'); eq(early('?auto=1', { real }).win.localStorage.getItem('run'), null, 'новая вкладка помнит чужой поход:');
  });
  test('бросили файл раньше, чем страница ожила, — браузер его не откроет, а опись получит; ожила — хозяйка она', () => {
    const a = early('?auto=1'), e = L => { const q = { stop: 0, preventDefault() { q.stop++; }, dataTransfer: { files: L } }; return q; }, x = e(['a.mp3', 'b.wav']), y = e(['c.mp3']); a.on.dragover(x); a.on.drop(x); eq([x.stop, a.win.ARDET_DROP], [2, ['a.mp3', 'b.wav']]); a.win.__auto = {}; a.on.drop(y); eq([y.stop, a.win.ARDET_DROP.length], [1, 2]);
    eq(early('').on, {}, 'без ключа окно не слушает:'); ok(/ARDET_DROP \|\| \[\]\)\.length\) take\(/.test(src('proto3d/autoui.js')), 'опись о них не спросит');
  });
  test('подменить память не дали — те же пути переводятся на самом хранилище; не дали и этого — не падает и говорит; мышь не захватывается', () => {
    const a = early('?auto=1', { real: new Map([['ardet3d_burn', 'огонь']]), stiff: true }); eq([a.win.ARDET_AUTO_MEM, a.win.localStorage.getItem('ardet3d_burn')], ['own', null]); a.win.localStorage.setItem('run', '5'); eq([a.win.localStorage.getItem('run'), a.real.has('run'), [...a.ses.keys()]], ['5', false, ['ardet-auto:run']]);
    const b = early('?auto=1', { stiff: true, hard: true }); eq(b.win.ARDET_AUTO_MEM, 'real'); ok(/ARDET_AUTO_MEM === 'real'\) say\('/.test(src('proto3d/autoui.js')), 'и никто не скажет'); ok(new a.El().requestPointerLock() !== 'взяли');
    const c = early('?auto=1', { ses: new Map([['ardet-auto:again', '1']]) }); eq([c.win.__fallIn, c.ses.size], [true, 0], 'обновилась сама — войти без нажатия, один раз:'); eq(early('?auto=1').win.__fallIn, undefined);
  });
  test('без ключа самый ранний скрипт не трогает ничего; в странице он раньше треков и один; тегов от него не прибавилось', () => {
    for (const q of ['', '?auto=0', '?auto', '?x=auto=1']) { const a = early(q, { real: new Map([['run', '9']]) }); eq(Object.keys(a.win).filter(k => /ARDET|__/.test(k)), [], q + ':'); ok(a.win.localStorage === a.ls && a.ses.size === 0 && new a.El().requestPointerLock() === 'взяли', q); }
    const bj = src('build.js'); ok(bj.includes("const audio = EARLY_AUTO + '\\n' + fs.readFileSync('src/audio/ardet-tracks.js', 'utf8')")); ok(!/<\/?script/i.test(B.EARLY_AUTO) && !/\/\* __MUSIC__/.test(B.EARLY_AUTO)); ok(/ARDET_MUSIC = \[[^\]]*"title\.mp3"/.test(B.EARLY_AUTO), 'какие треки уже лежат — не вписано');
    ok(/q\.set\("auto","1"\);location\.replace\("index\.html\?"\+q\)/.test(B.AUTO_DOOR) && /href="index\.html\?auto=1"/.test(B.AUTO_DOOR)); ok(/const DOORS = \['auto\.html', 'stage\.html'\];/.test(src('site.js')) && /!build\/auto\.html/.test(src('.gitignore')));
  });

  // ── ФАЙЛЫ ──
  const f = (name, type = '') => ({ name, type }), got = r => r.set.map(([id, q]) => id + ' ← ' + q.name);
  test('мест тринадцать, в порядке дороги, и зовутся они именами файлов игры', () => {
    eq(AT.PLACES.map(p => p.id), ['title', 'townlet', 'axial', 'porticoes', 'lightgarden', 'twohearths', 'enlightenment', 'steamshadows', 'catastrophes', 'neon', 'now', 'edge', 'brainrot']); const T = src('src/audio/ardet-tracks.js'); for (const p of AT.PLACES) ok(T.includes(`file:'${p.id}.mp3'`), p.id + ' — в игре такого файла нет');
  });
  test('один файл — за место, где странник, или за строку, на которую бросили; пачка — сперва по именам, остальные по порядку от нынешнего места к краю', () => {
    eq(got(AT.deal([f('axial.mp3')], 'neon')), ['neon ← axial.mp3'], 'один файл имени не слушает:'); eq(got(AT.deal([f('моё.wav')], 'neon', 'edge')), ['edge ← моё.wav']);
    eq(got(AT.deal([f('b.flac'), f('neon.wav'), f('a10.mp3'), f('03 Axial final.m4a'), f('a2.ogg')], 'porticoes')), ['axial ← 03 Axial final.m4a', 'porticoes ← a2.ogg', 'lightgarden ← a10.mp3', 'twohearths ← b.flac', 'neon ← neon.wav']);
    eq(got(AT.deal([f('x.mp3'), f('y.mp3'), f('z.mp3')], 'edge')), ['title ← z.mp3', 'edge ← x.mp3', 'brainrot ← y.mp3'], 'дошли до края — с начала описи:'); const many = AT.deal(Array.from({ length: 15 }, (_, k) => f(`t${k}.mp3`)), 'townlet'); eq([many.set.length, many.odd.length, many.left.length], [13, 0, 2], 'не легли — названы:');
    const pinned = AT.deal(Array.from({ length: 7 }, (_, k) => f(`${k}.mp3`)), 'neon', null, id => ['townlet', 'axial'].includes(id)); eq(pinned.set.map(q => q[0]), ['title', 'porticoes', 'lightgarden', 'neon', 'now', 'edge', 'brainrot'], 'дошли до края — только на свободные, закреплённое цело:');
    eq(['неон.mp3', 'Пар и тени (мастер).wav', 'кольцо 3.wav', 'Ring8 final.mp3', 'light garden.mp3', 'two_hearths v2.aif', 'городок.wav', 'край.mp3', 'на краю.mp3', '3.mp3', 'трек 12.mp3'].map(AT.placeIn), ['neon', 'steamshadows', 'lightgarden', 'neon', 'lightgarden', 'twohearths', 'townlet', 'edge', null, null, null], 'имена, какие видны в описи:');
    eq(['axial.mp3', 'neon_v2.aif', 'now.mp3', 'right now.mp3', 'the edge of town.mp3', 'edge.wav', 'neonlight.mp3', 'axial vs neon.mp3'].map(AT.placeIn), ['axial', 'neon', 'now', null, null, 'edge', null, null]);
  });
  test('не звук не берём; звук узнаём и по имени, и по типу; список для папки — под именами игры', () => {
    eq([f('a.MP3'), f('b.aiff'), f('c', 'audio/mpeg'), f('d.png', 'image/png'), f('e.txt')].map(AT.isSound), [true, true, true, false, false]); const r = AT.deal([f('обложка.jpg'), f('песня.mp3')], 'axial'); eq([got(r), r.odd.length], [['axial ← песня.mp3'], 1]);
    eq(AT.listText({ neon: 'ночь.wav', axial: 'камни.mp3' }), 'assets/music\naxial.mp3 ← камни.mp3\nneon.mp3 ← ночь.wav  (перевести в mp3)'); eq(AT.listText({}), ''); eq([0, 65, 599.6, -3].map(AT.clockOf), ['0:00', '1:05', '10:00', '0:00']);
  });
  test('AIFF — тот же звук, записанный другим концом: заголовок WAV, отсчёты целы; сжатый — не наш', () => {
    const make = (kind, comp) => { const data = [1, 2, 3, 4, 5, 6, 7, 8], head = [...'FORM'].map(c => c.charCodeAt(0)), u32 = v => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255], tag = s => [...s].map(c => c.charCodeAt(0)), comm = [0, 2, ...u32(2), 0, 16, 0x40, 0x0e, 0xac, 0x44, 0, 0, 0, 0, 0, 0, ...(comp ? [...tag(comp), 0, 0] : [])], body = [...tag(kind), ...tag('COMM'), ...u32(comm.length), ...comm, ...tag('SSND'), ...u32(8 + data.length), ...u32(0), ...u32(0), ...data]; return new Uint8Array([...head, ...u32(body.length), ...body]).buffer; };
    const w = AT.aiffToWav(make('AIFF')), v = new DataView(w), u = new Uint8Array(w), str = (o, n = 4) => String.fromCharCode(...u.slice(o, o + n)); eq([str(0), str(8), v.getUint16(22, true), v.getUint32(24, true), v.getUint16(34, true)], ['RIFF', 'WAVE', 2, 44100, 16]); const at = w.byteLength - 8; eq([...u.slice(at)], [2, 1, 4, 3, 6, 5, 8, 7]);
    eq([...new Uint8Array(AT.aiffToWav(make('AIFC', 'sowt'))).slice(-8)], [1, 2, 3, 4, 5, 6, 7, 8]); eq(AT.aiffToWav(make('AIFC', 'ima4')), null); eq(AT.aiffToWav(new ArrayBuffer(99)), null);
  });

  // ── СТРОКА И КЛАВИШИ ──
  test('строка говорит место, файл и сколько осталось; клавиши — только свои', () => {
    const L = o => { const q = AU.lineOf({ id: 'neon', side: 'north', name: null, t: 65, len: 200, left: 135, play: true, ...o }); return [q.place, q.file, q.time]; };
    eq(L({ name: 'ночь.wav' }), ['кольцо 8 · неон · север', 'ночь.wav', '1:05 · осталось 2:15']); eq(L({ play: false, left: 90 }), ['кольцо 8 · неон · север', AU.HINT, 'осталось 1:30']); eq(L({ id: 'townlet', hands: true })[2], 'ведёшь ты'); eq(L({ id: 'edge' })[0], 'край'); eq(L({ more: true, t: 12 })[2], '0:12 · ещё раз: путь длиннее трека');
    eq(['Digit1', 'Digit9', 'Numpad3', 'Digit0'].map(c => AU.keyOf(c).go), ['axial', 'now', 'lightgarden', 'townlet']); eq(['KeyW', 'ArrowDown', 'ArrowLeft', 'Space', 'KeyE', 'KeyQ', 'Escape', 'F5', 'Tab', 'ShiftLeft'].map(c => AU.keyOf(c)), ['walk', 'walk', 'gaze', 'stand', 'paper', null, null, null, null, null]); eq(AU.keyOf('Space', { paper: true }), null, 'бумагу листают пробелом:');
  });

  // ── ЛЕНТА ── место длится столько, сколько его трек
  const deck = len => { let now = 0; const a = { cur: null, t0: 0, log: [], end: null }; const api = { unlocked: true, get nowPlaying() { return a.cur; }, get time() { return a.cur ? now - a.t0 : null; }, auto: { play(id) { a.log.push('▶ ' + id); a.cur = id; a.t0 = now; }, stop() { a.log.push('■'); a.cur = null; }, next(id) { a.log.push('… ' + id); }, own() {}, get len() { return a.cur ? len(a.cur) : null; }, set onend(q) { a.end = q; } } }; return { api, a, go(dt) { now += dt; if (a.cur && now - a.t0 >= len(a.cur)) { const id = a.cur; a.cur = null; a.end(id); } } }; };
  test('место длится столько, сколько его трек; трека нет — полторы минуты тишины; трек не читается — то же и слово об этом', () => {
    const q = deck(() => 300), lost = [], T = AR.makeTape({ audio: () => q.api, has: id => id !== 'porticoes', lost: id => lost.push(id) }), run = s => { for (let k = 0; k < s * 10; k++) { q.go(0.1); T.step(0.1); } };
    T.enter('axial'); run(1); eq(T.st, 'play'); near(T.left, 299, 0.5); run(298); ok(T.left > 0 && T.left < 2, 'осталось ' + T.left); run(2); eq([T.st, T.left], ['over', 0]);
    T.enter('porticoes'); eq([T.st, q.a.cur], ['none', null], 'гул или чужой трек:'); run(60); near(T.left, AR.AUTO.NONE - 60, 0.3); T.enter('neon'); run(5); eq(q.a.cur, 'neon'); q.a.cur = null; q.a.end('neon', true); run(1); eq([T.st, lost], ['none', ['neon']]); ok(T.left > 80);
    T.enter('axial'); run(301); eq(T.st, 'over'); ok(T.encore() && q.a.cur === 'axial', 'путь длиннее трека, а играть нечего'); eq(T.left, 0, 'второй раз — а место стало дольше:'); run(302); eq([T.more, q.a.cur], [false, null]); T.enter('porticoes'); eq(T.encore(), false);
    q.api.unlocked = false; T.enter('now'); run(3); eq([q.a.cur, q.a.log.filter(l => l === '▶ now').length], [null, 0], 'звук ещё не разрешён:'); q.api.unlocked = true; run(1); eq(q.a.cur, 'now', 'разрешили, а трек не вступил:');
  });

  // ── ДОРОГА ── поле на своих упорах
  const wallWorld = (boxes, o = {}) => AP.makeField({ blockers: boxes, solids: [], holds: () => true, inSlab: () => false, blocked: () => false, mid: [0, 0], foot: () => 0, ...o });
  test('путь обходит стены и не режет углов; из тупика, куда не войти, отдаёт, докуда дошёл; в огонь и воду не ведёт', () => {
    const wall = { x0: -200, x1: 120, y0: 90, y1: 110 }, F = wallWorld([wall, { x: 60, y: 30, r: 9 }]), go1 = (F0, a, b, o) => { const j = AP.route(F0, a, b, o); let r; do r = j.next(); while (!r.done); return r.value; }, clear = (F0, P, pad = 4) => P.every((p, i) => !i || F0.sees(P[i - 1][0], P[i - 1][1], p[0], p[1], pad)), r = go1(F, [0, 0], [0, 200]);
    ok(r.whole && clear(F, r.pts), 'путь сквозь стену'); ok(AP.lenOf(r.pts) < 420, 'крюк ' + AP.lenOf(r.pts)); const box = [[-60, 60, -60, -50], [-60, 60, 50, 60], [-60, -50, -60, 60], [50, 60, -60, 60]].map(([x0, x1, y0, y1]) => ({ x0, x1, y0, y1 })), shut = go1(wallWorld(box), [-200, 0], [0, 0]); ok(!shut.whole && Math.hypot(shut.pts.at(-1)[0], shut.pts.at(-1)[1]) < 90, 'вошёл в запертое');
    const fire = wallWorld([], { shut: (x, y) => y > 90 && y < 110 && Math.abs(x) < 150 }), q = go1(fire, [0, 0], [0, 200]); ok(q.whole && clear(fire, q.pts)); const hill = wallWorld([], { foot: (x, y) => (Math.abs(x) < 80 && y > 60 && y < 120 ? 60 : 0) }), h = go1(hill, [0, 0], [0, 200]); ok(h.whole && h.pts.every(p => !(Math.abs(p[0]) < 76 && p[1] > 64 && p[1] < 116)), 'лезет на обрыв');
    eq([F.veil(0, 0, 0, 200), F.veil(0, 0, -100, 40)], [2, 0], 'стены между глазом и вещью не видит:');
  });

  // ── ВЗГЛЯД ──
  test('голова поворачивается плавно: не быстрее шестидесяти градусов в секунду, разгон — без ступеньки; доходит и не качается', () => {
    for (const dt of [1 / 60, 1 / 30, 1 / 15]) {
      const G = AG.makeGazer(), S = { yaw: 0, pitch: 0 }; let w0 = 0, top = 0, push = 0, over = 0; for (let t = 0; t < 12; t += dt) { const y0 = S.yaw; AG.gazeTurn(G, S, { yaw: t < 0.5 ? 0 : 2.6, pitch: t < 0.5 ? 0 : 0.5 }, dt); const w = (S.yaw - y0) / dt; top = Math.max(top, Math.abs(w)); push = Math.max(push, Math.abs(w - w0) / dt); w0 = w; over = Math.max(over, S.yaw - 2.6); }
      ok(top * DEG <= 60 && push * DEG <= 120, `шаг ${dt.toFixed(3)}: ${(top * DEG).toFixed(0)}°/с, разгон ${(push * DEG).toFixed(0)}`); near(S.yaw, 2.6, 0.02); near(S.pitch, 0.5, 0.02); ok(over < 0.05, 'проскочил на ' + over);
    }
    const G = AG.makeGazer(), S = { yaw: 3, pitch: 0 }; for (let t = 0; t < 5; t += 1 / 60) AG.gazeTurn(G, S, { yaw: -3, pitch: 0 }, 1 / 60); near(AG.wrap(S.yaw + 3), 0, 0.03, 'пошёл длинным кругом:'); ok(S.yaw > 3);
    const big = AG.fitDist(300, 90), low = AG.tiltFor(60, -21, 20), high = AG.tiltFor(120, -21, 500); ok(big > 300 && big < 620, 'даль ' + big); ok(low < -0.05 && high > 0.5 && high <= AG.GAZE.UP, 'наклон ' + low + ' ' + high);
  });

  // ── ПОХОД ── настоящая игра на стенде: те же упоры, швы, разговор
  const LS = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
  const walk = (scene, sec, { until = () => false, deck: dk = null, on = () => {}, side = 'south', start = true } = {}) => {
    const g = fireGame(`auto=1&scene=${scene}&phase=0.3&first=done&rain=off`, { game: true, ls: LS() }), { at, S } = g, A = at('AUTO'), DT = 1 / 30, out = { g, A, S, top: 0, push: 0, tilt: 0, talked: 0, places: [], stood: 0 }; g.R.w = 960; g.R.h = 540; A.me.side = side; if (dk) { at('window').ArdetAudio = dk.api; A.has = () => true; } at('HOOKS').enter({ quiet: scene !== 'wake' });
    let y0 = S.yaw, p0 = S.pitch, w0 = 0, led = 2, was = [S.x, S.y], still = 0, talk0 = false; for (let t = 0; t < sec; t += DT) {
      out.t = t; if (dk) dk.go(DT); const sm = at('seam'); if (sm && sm.stage === 'under') { at('seamUnder')(DT); continue; } on(t, out); at('step')(DT); const i = A.info(), w = AG.wrap(S.yaw - y0) / DT; led = S.ride || S.wake || S.fall || Math.hypot(S.x - was[0], S.y - was[1]) > 30 ? 2 : led - 1;
      if (led <= 0) { out.top = Math.max(out.top, Math.abs(w)); out.push = Math.max(out.push, Math.abs(w - w0) / DT); out.tilt = Math.max(out.tilt, Math.abs(S.pitch - p0) / DT); } still = i.run.on && i.run.v > 12 && !at('talk') && Math.hypot(S.x - was[0], S.y - was[1]) < 0.05 ? still + DT : 0; out.stood = Math.max(out.stood, still);
      if (S.seated && !S.wake && i.way > 100) out.sat = (out.sat || 0) + DT; if (at('talk') && !talk0) out.talked++; talk0 = !!at('talk'); y0 = S.yaw; p0 = S.pitch; w0 = w; was = [S.x, S.y]; if (out.places.at(-1)?.[0] !== i.place) out.places.push([i.place, +t.toFixed(1)]); if (until(i, t, S)) break;
    } out.i = A.info(); return out;
  };
  let tour = null; const TOUR = () => { if (!tour) { BURN(); tour = walk('wake', 260, { until: i => i.life === 'ring2:south' }); } return tour; };
  test('просыпается, выходит в дверь, говорит с W и своими ногами доходит до второго кольца: ни разу не упёрся, не перенесён, ничего не потерял', () => {
    const q = TOUR(); eq(q.places.map(p => p[0]), ['townlet', 'axial', 'porticoes'], `дошёл до ${Math.round(q.S.x)},${Math.round(q.S.y)}:`); eq([q.i.stuck, q.i.lids, q.i.lost], [0, 0, 0], 'упёрся, перенесён, потерял:'); ok(q.stood < 1, 'стоял на месте, хотя шёл, ' + q.stood); eq(q.talked, 1, 'разговоров с W:'); ok(q.i.way > 2600 && D.ringAt(q.S.x, q.S.y) === 2);
  });
  test('по дороге гуляет: вещей в кольце не одна, у каждой стоит; место без трека длится полторы минуты', () => {
    const q = TOUR(), seen = q.i.visits.filter(v => v[1] === 1); ok(seen.length >= 2 && new Set(seen.map(v => v[2])).size >= 2, 'видел: ' + seen.map(v => v[2])); const at = id => q.places.find(p => p[0] === id)[1]; near(at('porticoes') - at('axial'), AR.AUTO.NONE, 14, 'кольцо:'); near(at('axial'), AR.AUTO.NONE + 24, 22, 'городок с пробуждением:');
  });
  test('взгляд на походе ровный: быстрее шестидесяти градусов в секунду головой не водит и не дёргает', () => { const q = TOUR(); ok(q.top * DEG <= 60, 'быстро: ' + q.top * DEG); ok(q.push * DEG <= 130, 'рывок: ' + q.push * DEG); ok(q.tilt * DEG <= 40, 'наклон: ' + q.tilt * DEG); });
  test('кольцо ждёт трек: играет сорок пять секунд — столько и гуляет; переступил — трек следующего кольца с первой же секунды', () => {
    const dk = deck(id => (id === 'axial' ? 45 : 70)), R = W.arteryLines.find(l => l.id === 'road:south').pts.find(p => D.ringAt(p.x, p.y) === 1 && D.warpedDist(p.x, p.y) > 300), q = walk(`xy:${Math.round(R.x)},${Math.round(R.y)}`, 110, { deck: dk, until: i => i.place === 'porticoes' && i.left < 69 });
    const end = q.places.find(p => p[0] === 'porticoes'); ok(end, 'не переступил: ' + JSON.stringify(q.places)); ok(end[1] >= 45 && end[1] < 47.5, 'кольцо длилось ' + end[1]); eq(dk.a.log.filter(l => l[0] === '▶'), ['▶ axial', '▶ porticoes']); ok(dk.a.log.includes('… porticoes'), 'следующий трек загодя не открыт'); eq(q.i.stuck + q.i.lids, 0);
    const d2 = deck(() => 60), x = walk(`xy:${Math.round(R.x)},${Math.round(R.y)}`, 16, { deck: d2, on: (t, o) => { if (Math.abs(t - 12) < 1 / 60 + 1e-3 && !o.did) { o.did = true; o.A.changed('neon'); o.A.changed('axial'); } } }); eq(d2.a.log.filter(l => l[0] === '▶'), ['▶ axial', '▶ axial'], 'бросил новый трек на нынешнее место — играет не сразу:'); near(x.i.left, 56, 1.5, 'и место от него заново:');
  });
  test('руки: повёл автор — странник молчит, отпустил — через шесть секунд идёт сам оттуда, где стоит; пробел — стоит; цифра — шов, и он в том кольце', () => {
    let held = null, back = null, stood = 0, x0 = null; const q = walk('xy:12674,13300', 150, { on: (t, o) => {
      const A = o.A, S = o.S; if (t > 4 && t < 6) { A.held = true; A.touch(); } else A.held = false; if (t > 6 && t < 11.5) { held = Math.max(held || 0, Math.hypot(S.vx, S.vz) * (t > 7 ? 1 : 0)); } if (t > 12 && back === null && o.A.info().run.v > 10) back = t;
      if (Math.abs(t - 20) < 1e-3 + 1 / 60) { A.stand(); x0 = null; } if (t > 24 && t < 27) { x0 ||= [S.x, S.y]; stood = Math.max(stood, Math.hypot(S.x - x0[0], S.y - x0[1])); } if (Math.abs(t - 28) < 1 / 60 + 1e-3) { if (A.standing) A.stand(); A.goTo('neon'); } }, until: (i, t) => t > 30 && i.place === 'neon' && i.run.v > 20 });
    ok(held !== null && held < 1, 'рука ведёт, а он идёт сам: ' + held); ok(back !== null && back < 14, 'не пошёл: ' + back); ok(stood < 1, 'стоит, а сдвинулся на ' + stood); eq(q.i.place, 'neon'); eq(D.ringAt(q.S.x, q.S.y), 8); eq(q.i.lids, 0);
  });

  test('с востока к проходу не бежит вдоль огня: посмотрел последнее кольцо, постоял у своего огня — и швом к W; трек не прерван, поход — по-прежнему восточный, а следующий — северный', () => {
    BURN(); const R = W.arteryLines.find(l => l.id === 'road:east').pts.find(p => D.ringAt(p.x, p.y) === 9 && D.warpedDist(p.x, p.y) > D.RING_EDGE[8] + 330), dk = deck(id => (id === 'now' ? 110 : 60)), sides = new Set();
    const q = walk(`xy:${Math.round(R.x)},${Math.round(R.y)}`, 260, { side: 'east', deck: dk, on: (t, o) => sides.add(o.A.side), until: i => i.loop > 0 }), ring9 = q.places.find(p => p[0] === 'edge');
    ok(ring9, 'за огонь не вышел: ' + JSON.stringify(q.places)); ok(ring9[1] >= 110 && ring9[1] < 113, 'кольцо длилось ' + ring9[1]); eq([...sides, q.A.side], ['east', 'north'], 'стороны похода:'); eq(q.i.rings.map(r => r[0] + r[1]).slice(0, 2), ['east9', 'south9']); ok(q.i.way < 5200, 'пробежал ' + q.i.way); eq(q.talked, 1, 'партий с W:'); eq([q.i.stuck, q.i.lids], [0, 0]);
    eq(dk.a.log.filter(l => l[0] === '▶'), ['▶ now', '▶ edge', '▶ brainrot'], 'трек прерван:');
  });
  test('хлеб под бородой ест, только если в первых пяти кольцах нет треков, брошенных автором: за точками мест не увидеть', () => {
    const go = mine => { BURN(); const q = walk('xy:15380,10404', 75, { side: 'plain', on: (t, o) => { o.A.mine = id => mine.includes(id); o.ate ||= o.g.at('TRIP').on; }, until: (i, t) => i.visits.some(v => v[2] === 'path_beard') && t > 60 }); return [q.ate, q.i.visits.some(v => v[2] === 'path_beard')]; };
    eq(go([]), [true, true], 'без треков:'); eq(go(['neon', 'brainrot']), [true, true], 'треки дальше пятого кольца:'); eq(go(['twohearths']), [false, true], 'трек в четвёртом кольце:');
  });

  test('пробел — стоит, второй пробел — идёт дальше; то же и кнопкой «идти»', () => {
    let x0 = null, stood = 0, after = null; const q = walk('xy:12674,13300', 30, { on: (t, o) => { const S = o.S; if (t > 6 && !o.a) { o.a = true; o.A.stand(); } if (t > 9 && t < 12) { x0 ||= [S.x, S.y]; stood = Math.max(stood, Math.hypot(S.x - x0[0], S.y - x0[1])); } if (t > 12 && !o.b) { o.b = true; o.A.stand(); } if (t > 12 && after === null && o.A.info().run.v > 10) after = t; } });
    ok(stood < 1, 'стоит, а сдвинулся на ' + stood); ok(after !== null && after < 15, 'второй пробел его не отпустил: ' + after); eq(q.A.standing, false);
  });
  test('упал и проснулся: до двери доигрывает брейнрот, за дверью — трек городка; брошенное дома — городку; сторона, выбранная за огнём, — для следующего похода', () => {
    BURN(); const dk = deck(id => (id === 'brainrot' ? 500 : 60)), spots = new Set(), say = []; const q = walk('xy:12674,22600', 190, { deck: dk, on: (t, o) => { if (t > 3 && !o.side) { o.side = true; o.A.setSide('west'); say.push(o.A.side, o.A.me.side); } if (o.A.place === 'brainrot' && !o.S.fall && o.A.info().life.startsWith('town')) spots.add(o.A.spot); }, until: i => i.place === 'townlet' });
    eq(say, ['west', 'south'], 'выбрал запад за огнём:'); eq(q.A.side, 'west', 'а пошёл на'); eq([...spots], ['townlet'], 'дома файл лёг бы за'); eq(dk.a.log.filter(l => l[0] === '▶').slice(-2), ['▶ brainrot', '▶ townlet']); const home = q.places.at(-1)[1] - q.places.at(-2)[1]; ok(home < 60, 'в городке доигрывал брейнрот ' + home);
  });
  test('трек городка короче сборов — он же ещё раз, а не тишина; длиннее — садится у огня; в бедном кольце вокруг одной вещи не топчется', () => {
    BURN(); const dk = deck(id => (id === 'townlet' ? 24 : 60)); walk('wake', 150, { deck: dk, until: i => i.place === 'axial' }); ok(dk.a.log.filter(l => l === '▶ townlet').length >= 2, 'сыграл один раз: ' + dk.a.log);
    BURN(); const s = walk('wake', 130, { deck: deck(() => 190), until: (i, t, S) => S.seated && !S.wake && i.way > 100 }); ok(s.sat > 0, 'к огню не сел');
    BURN(); const R = W.arteryLines.find(l => l.id === 'road:plain').pts.find(p => D.ringAt(p.x, p.y) === 6 && D.warpedDist(p.x, p.y) > D.RING_EDGE[5] + 330), q = walk(`xy:${Math.round(R.x)},${Math.round(R.y)}`, 250, { side: 'plain', deck: deck(() => 240), until: i => i.place === 'catastrophes' }), n = {}; for (const v of q.i.visits) n[v[2]] = (n[v[2]] || 0) + 1;
    ok(Math.max(...Object.values(n)) <= 4, 'ходит кругами: ' + JSON.stringify(n)); ok(q.i.way > 2600, 'почти не гулял: ' + Math.round(q.i.way)); eq([q.i.stuck, q.i.lids], [0, 0]);
  });

  test('городок горит по своим правилам, а мир не кончается: за первое кольцо огонь не выходит; обойдены пять сторон — один поход среди развалин, и всё снова целое', () => {
    BURN(); try {
      const g = fireGame('auto=1&scene=xy:12674,13300&phase=0.3&first=done&rain=off', { game: true, ls: LS() }), A = g.at('AUTO'), M = BN.burnMem, tick = () => A.tick(1 / 30), fall = () => { g.S.fall = { t: 0, elem: 'sand', done: true }; tick(); g.S.fall = null; tick(); }; g.R.w = 960; g.R.h = 540; g.at('HOOKS').enter({ quiet: true });
      M.cells = new Set(BN.CELLS.slice(1)); M.trips = 4; M.t = BN.TOWN_S * 0.8; fall(); eq([M.cells.size, M.t, A.me.ashes], [44, BN.TOWN_S * 0.8, false], 'карта не обойдена, а пожар тронут:');
      M.cells = new Set(BN.CELLS); M.t = BN.TOWN_S + 9000; tick(); const F = BN.burnNow(); ok(F > 300 && F < D.RING_EDGE[1], 'огонь ушёл на ' + F); fall(); eq([A.me.ashes, M.cells.size], [true, 45], 'развалин не показал:'); fall(); eq([A.me.ashes, M.cells.size, M.t, M.trips], [false, 0, 0, 0], 'мир не поднялся:');
      M.out = 1; BN.burnLay(true); eq([M.trips, BN.burnNow()], [0, BN.F_MIN], 'проснулся в новом мире, а он уже горит:');
    } finally { BURN(); }
  });

  // ── ПРОИГРЫВАТЕЛЬ ── файл автора идёт тем же путём, что музыка игры: кусками из самого файла, без сети; нет файла — тишина, а не гул
  const air = async () => {
    const log = { osc: 0, fetch: 0, cut: [], ends: [] }, timers = []; let now = 0; const param = () => ({ value: 0, linearRampToValueAtTime() {}, setValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} }), node = () => ({ gain: param(), frequency: param(), detune: param(), delayTime: param(), Q: param(), connect() {}, disconnect() {}, start() {}, stop() {} });
    const ctx = { state: 'running', get currentTime() { return now; }, sampleRate: 48000, destination: {}, createGain: node, createDelay: node, createBiquadFilter: node, createOscillator() { log.osc++; return node(); }, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(Math.min(n, 99)) }), createBufferSource: node, resume: () => Promise.resolve(), suspend: () => Promise.resolve(),
      decodeAudioData(ab, yes) { const sec = new Uint8Array(ab)[0] === 255 ? ab.byteLength / 40000 : 7, x = new Float32Array(Math.round(sec * 48000)).fill(0.1), q = { duration: sec, length: x.length, sampleRate: 48000, getChannelData: () => x }; if (yes) yes(q); return Promise.resolve(q); } };
    const win = { ARDET_AUTO: 1, AudioContext: function () { return ctx; }, addEventListener() {} }, doc = { readyState: 'complete', body: null, head: null, addEventListener() {}, createElement: () => ({ style: {}, appendChild() {}, addEventListener() {} }) };
    new Function('window', 'document', 'localStorage', 'setTimeout', 'clearTimeout', 'fetch', 'screen', src('src/audio/ardet-tracks.js'))(win, doc, LS(), (fn, ms) => timers.push([now + ms / 1000, fn]), () => {}, () => { log.fetch++; return Promise.resolve({ ok: false, status: 404 }); }, {});
    const A = win.ArdetAudio, rest = async (n = 30) => { for (let i = 0; i < n; i++) await new Promise(r => setImmediate(r)); }; A.unlock(); A.auto.onend = (id, gone) => log.ends.push(id + (gone ? ' нет' : ''));
    // настоящие кадры mp3: MPEG-1, 320 кбит/с, 48 кГц — 960 байт, 24 мс
    const mp3 = sec => { const n = Math.round(sec / 0.024), u = new Uint8Array(n * 960); for (let k = 0; k < n; k++) u.set([255, 251, 0xe4, 192], k * 960); const f0 = { size: u.length, name: 'x.mp3', slice: (a, b) => { log.cut.push([a, b]); return { arrayBuffer: async () => u.slice(a, b).buffer }; }, arrayBuffer: async () => { log.cut.push('целиком'); return u.slice().buffer; } }; return f0; };
    return { A, log, rest, mp3, wav: () => ({ size: 99, slice: (a, b) => ({ arrayBuffer: async () => new Uint8Array([82, 73, 70, 70, ...new Array(95).fill(0)]).slice(a, b).buffer }), arrayBuffer: async () => { log.cut.push('целиком'); return new Uint8Array(99).buffer; } }) };
  };
  const P = await air(); let heard = {}; { const { A, log, rest, mp3, wav } = P; A.playOnce('title'); A.setLocation('townlet'); await rest(); heard.quiet = [A.nowPlaying, log.fetch, log.osc]; A.auto.own('axial', mp3(300)); A.auto.play('axial'); await rest(); heard.mp3 = [A.nowPlaying, Math.round(A.auto.len), log.cut.includes('целиком'), log.fetch, Math.max(...log.cut.filter(Array.isArray).map(c => c[1] - c[0]))];
    log.cut.length = 0; A.auto.own('neon', wav()); A.auto.play('neon'); await rest(); heard.wav = [A.nowPlaying, A.auto.len, log.cut.includes('целиком')]; A.auto.play('porticoes'); await rest(); heard.none = [A.nowPlaying, log.osc, log.ends.at(-1)]; A.auto.own('edge', { size: 9, slice: () => ({ arrayBuffer: async () => { throw new Error('битый'); } }), arrayBuffer: async () => { throw new Error('битый'); } }); { const n = log.fetch; A.auto.play('edge'); await rest(); heard.bad = [A.nowPlaying, log.ends.at(-1), log.fetch - n]; } A.auto.play('axial'); await rest(); A.auto.own('axial', null); A.auto.play('axial'); await rest(); heard.off = [A.nowPlaying, log.ends.at(-1)]; }
  test('файл автора играет тем же проигрывателем: mp3 — кусками из самого файла и без сети, прочее — целиком; нет файла — тишина, а не гул; сам эфир ничего не заводит', () => {
    eq(heard.quiet, [null, 0, 0], 'по нажатию или по месту что-то заиграло:'); eq(heard.mp3.slice(0, 4), ['axial', 300, false, 0]); ok(heard.mp3[4] <= 1 << 22, 'кусок ' + heard.mp3[4]); eq(heard.wav, ['neon', 7, true]); eq(heard.none, [null, 0, 'porticoes нет']); eq(heard.off, [null, 'axial нет'], 'сняли — а играет:'); eq(heard.bad, [null, 'edge нет', 0], 'файл не читается, а об этом ни слова:');
  });
}
