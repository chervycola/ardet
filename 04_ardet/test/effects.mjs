// ═══════════════════════════════════════
// EFFECTS TESTS — screenMoss/dyingPixels/crackedGlass evolution,
// web audio (audio + zoneAmbient), ending sequence, zone transitions.
// Run: node test/effects.mjs
// ═══════════════════════════════════════
const noop = () => {};
globalThis.window = {
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  addEventListener: noop, removeEventListener: noop, visualViewport: null,
};
const els = new Map();
globalThis.document = {
  getElementById: id => els.get(id) || (els.set(id, fakeEl()), els.get(id)),
  createElement: () => fakeEl(), addEventListener: noop,
  querySelectorAll: () => [], title: 'x', hidden: false, body: fakeEl(),
};
function fakeEl() {
  return { style: {}, classList: { add: noop, remove: noop, contains: () => false },
    appendChild: noop, removeChild: noop, addEventListener: noop, remove: noop,
    set innerHTML(v){}, get innerHTML(){return ''}, set textContent(v){}, focus: noop };
}
globalThis.requestAnimationFrame = noop;
globalThis.setInterval = () => 0;
globalThis.clearInterval = noop;
globalThis.setTimeout = (fn) => { try { fn(); } catch {} return 0; };
const storage = new Map();
globalThis.localStorage = {
  getItem: k => storage.has(k) ? storage.get(k) : null,
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: k => storage.delete(k),
};

// ── Web Audio API stub with call counters ──
const audioCounts = {
  contexts: 0, oscillators: 0, gains: 0, filters: 0,
  oscStarts: 0, oscStops: 0, resumes: 0,
};
function fakeAudioParam() {
  return {
    value: 0,
    setValueAtTime: noop, linearRampToValueAtTime: noop,
    exponentialRampToValueAtTime: noop, setTargetAtTime: noop,
  };
}
function fakeOsc() {
  audioCounts.oscillators++;
  return {
    type: 'sine', frequency: fakeAudioParam(), detune: fakeAudioParam(),
    connect: noop, disconnect: noop,
    start() { audioCounts.oscStarts++; },
    stop() { audioCounts.oscStops++; },
  };
}
function fakeGain() {
  audioCounts.gains++;
  return { gain: fakeAudioParam(), connect: noop, disconnect: noop };
}
function fakeFilter() {
  audioCounts.filters++;
  return {
    type: 'lowpass', frequency: fakeAudioParam(), Q: fakeAudioParam(),
    connect: noop, disconnect: noop,
  };
}
function fakeBuffer() { return { getChannelData: () => new Float32Array(1024) }; }
function fakeAudioContext() {
  audioCounts.contexts++;
  const c = {
    state: 'running',
    currentTime: 0,
    destination: { connect: noop },
    createOscillator: fakeOsc,
    createGain: fakeGain,
    createBiquadFilter: fakeFilter,
    createBuffer: () => fakeBuffer(),
    sampleRate: 8000,
    createConvolver: () => { audioCounts.convolvers = (audioCounts.convolvers || 0) + 1; return { buffer: null, connect: noop, disconnect: noop }; },
    createBufferSource: () => ({ buffer: null, connect: noop, start: noop, stop: noop }),
    resume() { this.state = 'running'; audioCounts.resumes++; },
    suspend() { this.state = 'suspended'; },
  };
  return c;
}
window.AudioContext = fakeAudioContext;

const grad = () => ({ addColorStop: noop });
function fakeCtx() {
  return { globalAlpha:1, fillStyle:'#000', strokeStyle:'#000', lineWidth:1,
    font:'', textAlign:'left', globalCompositeOperation:'source-over',
    imageSmoothingEnabled:false, fillRect:noop, strokeRect:noop, clearRect:noop,
    beginPath:noop, closePath:noop, moveTo:noop, lineTo:noop, arc:noop, ellipse:noop,
    rect:noop, quadraticCurveTo:noop, bezierCurveTo:noop, stroke:noop, fill:noop,
    save:noop, restore:noop, fillText:noop, strokeText:noop, translate:noop,
    setTransform:noop, drawImage:noop, scale:noop, rotate:noop,
    createLinearGradient:grad, createRadialGradient:grad, measureText:()=>({width:10}) };
}

const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, status: 'pass' }); }
  catch (e) { results.push({ name, status: 'fail', msg: e.message, stack: e.stack }); }
}
function assert(c, m) { if (!c) throw new Error(m || 'assertion failed'); }
function eq(a, b, m) { if (a !== b) throw new Error((m||'eq')+`: ${a} !== ${b}`); }

const base = new URL('../src/', import.meta.url);
const imp = p => import(new URL(p, base));

const { setCtx } = await imp('render/context.js');
const { tick } = await imp('core/time.js');
setCtx(fakeCtx());

// ═══ SCREEN MOSS EVOLUTION ═══
{
  const { screenMoss } = await imp('render/metaFx.js');

  test('screenMoss: stays empty during constant movement', () => {
    screenMoss.cells = []; screenMoss.idleGrowth = 0;
    for (let i = 0; i < 5000; i++) { tick(); screenMoss.update(/*isMoving*/ true); }
    assert(screenMoss.cells.length === 0, `expected empty, got ${screenMoss.cells.length} cells`);
    assert(screenMoss.idleGrowth <= 0.01, `growth should hit floor, got ${screenMoss.idleGrowth}`);
  });

  test('screenMoss: idle long enough → growth crosses 0.08 → cells spawn', () => {
    screenMoss.cells = []; screenMoss.idleGrowth = 0;
    // Need at least 0.08 / 0.0002 = 400 frames to start spawning
    for (let i = 0; i < 800; i++) { tick(); screenMoss.update(false); }
    assert(screenMoss.idleGrowth > 0.08, `growth should pass 0.08, got ${screenMoss.idleGrowth}`);
    assert(screenMoss.cells.length > 0, 'expected cells after long idle');
  });

  test('screenMoss: cell count never exceeds maxCells (800)', () => {
    screenMoss.cells = []; screenMoss.idleGrowth = 0; screenMoss.still = 0;
    for (let i = 0; i < 50_000; i++) { tick(); screenMoss.update(false); }
    assert(screenMoss.cells.length <= 800, `overgrew: ${screenMoss.cells.length}`);
  });

  test('screenMoss: movement after growth retreats cells back toward 0', () => {
    // Build up cells
    screenMoss.cells = []; screenMoss.idleGrowth = 0; screenMoss.still = 0;
    for (let i = 0; i < 5000; i++) { tick(); screenMoss.update(false); }
    const peak = screenMoss.cells.length;
    assert(peak > 0, `precondition: cells should exist, got ${peak}`);
    // Now move long enough — should drain
    for (let i = 0; i < 20_000; i++) { tick(); screenMoss.update(true); }
    assert(screenMoss.cells.length === 0, `expected empty after retreat, got ${screenMoss.cells.length}`);
  });

  test('screenMoss: за бумагой (разговор, осмотр, карта) мох не растёт и не отступает', () => {
    screenMoss.cells = []; screenMoss.idleGrowth = 0; screenMoss.still = 0;
    for (let i = 0; i < 1800; i++) { tick(); screenMoss.update(false, true); }
    eq(screenMoss.cells.length, 0, 'мох вырос, пока читали');
    eq(screenMoss.still, 0, 'покой копился за бумагой');
    for (let i = 0; i < 1500; i++) { tick(); screenMoss.update(false); }
    const n = screenMoss.cells.length, g = screenMoss.idleGrowth;
    assert(n > 0, 'стоящему мох не вырос');
    for (let i = 0; i < 600; i++) { tick(); screenMoss.update(false, true); }
    eq(screenMoss.cells.length, n, 'за бумагой мох прибавил или убавил');
    eq(screenMoss.idleGrowth, g, 'за бумагой мох отступил');
  });
  test('screenMoss: таблица покоя — после 30 с покоя клеток не прибавляется; краски без неона', () => {
    screenMoss.cells = []; screenMoss.idleGrowth = 0; screenMoss.still = 0;
    for (let i = 0; i < 1800; i++) { tick(); screenMoss.update(false); }
    const at30 = screenMoss.cells.length;
    assert(at30 > 0, `к 30 с мох должен проявиться, клеток ${at30}`);
    for (let i = 0; i < 9000; i++) { tick(); screenMoss.update(false); }
    eq(screenMoss.cells.length, at30, 'после 30 с покоя мох прибавил клетки');
    for (const c of screenMoss.palette) {
      const n = parseInt(c.slice(1), 16), g = (n >> 8) & 255, r = n >> 16, b = n & 255;
      assert(g - Math.max(r, b) < 40 && g < 120, `неоновый зелёный в мхе: ${c}`);
    }
  });
}

// ═══ СОН В ХОДЕ МХА — путешествие по границам рассудка (render/mindfx.js, слово автора 23.11) ═══
{
  const MF = await imp('render/mindfx.js');
  test('сон в ходе мха: по бокам темнее, посередине — свет; этапы по ходу: пятна → соты → тоннель → гиперкубы, у норы сходит', () => {
    assert(MF.sideAlpha(0, 640, 1) > 0.85 && MF.sideAlpha(320, 640, 1) === 0 && MF.sideAlpha(200, 640, 1) < MF.sideAlpha(60, 640, 1), 'бока темнее середины');
    eq(MF.sideAlpha(0, 640, 0), 0, 'не во сне — не темнеет');
    const at = p => MF.stagesAt(p, 1);
    assert(at(0.05).specks > 0.9 && at(0.05).lattice < 0.05 && at(0.05).cubes === 0, 'вначале — пятна');
    assert(at(0.35).lattice > 0.9, 'потом — соты');
    assert(at(0.6).tunnel > 0.9, 'потом — тоннель');
    assert(at(0.8).cubes > 0.9, 'потом — гиперкубы');
    const end = at(0.99);
    assert(end.specks + end.lattice + end.tunnel + end.cubes < 0.02, 'у норы — проснулся');
    eq(MF.TESS_V.length, 16); eq(MF.TESS_E.length, 32, 'тридцать два ребра');
    for (const [i, j] of MF.TESS_E) { let d = 0; for (let k = 0; k < 4; k++) if (MF.TESS_V[i][k] !== MF.TESS_V[j][k]) d++; eq(d, 1, 'ребро — по одной оси'); }
    const P = MF.tesseract(0.3, 0.7, 1.1, 200, 320, 180);
    assert(P.every(([x, y]) => isFinite(x) && isFinite(y) && Math.abs(x - 320) < 200 && Math.abs(y - 180) < 200), 'гиперкуб в кадре');
    const sp = MF.specksAt(100, 640, 360);
    assert(sp.length > 20 && sp.every(s => s.a >= 0 && s.a <= 1), 'фосфены');
  });
  test('сон в ходе мха: краски — кость, пепел, бледный мох, редкая киноварь; без неона; рисуется без ошибок и в «меньше движения»', () => {
    const cols = new Set();
    const g = new Proxy({}, { get(t, k) {
      if (k === 'createRadialGradient') return () => ({ addColorStop: (o, c) => cols.add(c) });
      return () => {};
    }, set(t, k, v) { if ((k === 'fillStyle' || k === 'strokeStyle') && typeof v === 'string') cols.add(v); return true; } });
    for (const p of [0.05, 0.3, 0.6, 0.8]) { MF.drawMossDream(g, 640, 360, 500, p, 1, 0.5, false); MF.drawMossDream(g, 640, 360, 500, p, 1, 0.5, true); }
    assert(cols.size > 3, 'ничего не нарисовано');
    for (const c of cols) {
      const m = /rgba\((\d+),(\d+),(\d+)/.exec(c);
      if (!m) continue;
      const [r, gg, b] = [+m[1], +m[2], +m[3]];
      assert(gg - Math.max(r, b) < 40 && !(b > r + 30 && b > gg + 30), 'неон или синий во сне: ' + c);
    }
  });
}

// ═══ DYING PIXELS EVOLUTION ═══
{
  const { dyingPixels } = await imp('render/metaFx.js');
  const { scaler } = await imp('render/scaler.js');

  test('dyingPixels: monotonic — pool only grows, never shrinks', () => {
    dyingPixels.dead.length = 0; dyingPixels.lastDeath = 0;
    let prev = 0;
    // Tick more than 1 interval to force a death
    for (let i = 0; i < 12 * 3600; i++) {
      tick();
      dyingPixels.update();
      const n = dyingPixels.dead.length;
      assert(n >= prev, `pool shrank: ${prev} → ${n}`);
      prev = n;
    }
    assert(prev > 0, 'expected at least one death in 12 intervals');
  });

  test('dyingPixels: pool capped at 200', () => {
    dyingPixels.dead.length = 0; dyingPixels.lastDeath = 0;
    dyingPixels.interval = 1;  // accelerate
    for (let i = 0; i < 1000; i++) { tick(); dyingPixels.update(); }
    dyingPixels.interval = 3600;  // restore
    assert(dyingPixels.dead.length === 200, `expected 200, got ${dyingPixels.dead.length}`);
  });

  test('dyingPixels: all coordinates inside the viewport', () => {
    for (const p of dyingPixels.dead) {
      assert(p.x >= 0 && p.x < scaler.vw, `bad x ${p.x}`);
      assert(p.y >= 0 && p.y < scaler.vh, `bad y ${p.y}`);
    }
  });
}

// ═══ CRACKED GLASS ═══
{
  const { crackedGlass } = await imp('render/metaFx.js');

  test('crackedGlass: add accumulates up to maxCracks then ignores further adds', () => {
    crackedGlass.clear();
    for (let i = 0; i < 20; i++) crackedGlass.add(i * 30, i * 20);
    eq(crackedGlass.cracks.length, crackedGlass.maxCracks,
      `expected cap ${crackedGlass.maxCracks}, got ${crackedGlass.cracks.length}`);
  });

  test('crackedGlass: each crack has at least one line with finite numbers', () => {
    for (const c of crackedGlass.cracks) {
      assert(c.lines.length > 0, 'no lines');
      for (const line of c.lines) {
        assert(Number.isFinite(line.angle), 'bad angle');
        assert(Number.isFinite(line.len) && line.len > 0, 'bad len');
      }
      assert(Number.isFinite(c.origin.x) && Number.isFinite(c.origin.y), 'bad origin');
    }
  });

  test('crackedGlass: clear removes everything', () => {
    crackedGlass.clear();
    eq(crackedGlass.cracks.length, 0);
  });

  test('crackedGlass: draw with no cracks is a no-op', () => {
    crackedGlass.clear();
    crackedGlass.draw(fakeCtx());
  });
}

// ═══ AUDIO MODULE ═══
{
  // Reset counters for this section
  Object.keys(audioCounts).forEach(k => audioCounts[k] = 0);
  const audio = await imp('audio/audio.js');

  test('audio: initAudio idempotent (single AudioContext)', () => {
    audio.initAudio(); audio.initAudio(); audio.initAudio();
    eq(audioCounts.contexts, 1, 'should create context exactly once');
    assert(audio.getCtx() !== null, 'ctx should be available');
  });

  test('audio: resumeAudio resumes a suspended context', () => {
    audio.getCtx().suspend();
    eq(audio.getCtx().state, 'suspended');
    const before = audioCounts.resumes;
    audio.resumeAudio();
    assert(audioCounts.resumes === before + 1, 'resume call should have fired');
    eq(audio.getCtx().state, 'running');
  });

  test('audio: convenience players (tone/pickup/click/distant) do not throw', () => {
    audio.playTone(440, 0.1);
    audio.playPickup();
    audio.playClick();
    audio.playDistantSound();
    // Each created at least one oscillator
    assert(audioCounts.oscillators > 0, 'no oscillators created');
    assert(audioCounts.oscStarts > 0, 'no oscillators started');
  });

  test('audio: start/stopAmbient creates and drains nodes', () => {
    const oscBefore = audioCounts.oscillators;
    audio.startAmbient();
    assert(audioCounts.oscillators === oscBefore + 2, 'expected 2 new oscillators (osc+osc2)');
    // Second start should be a no-op (already running)
    const oscMid = audioCounts.oscillators;
    audio.startAmbient();
    eq(audioCounts.oscillators, oscMid, 'second startAmbient must not re-create');
    audio.stopAmbient();
    // Our fake setTimeout fires synchronously, so the stops should have run
    assert(audioCounts.oscStops >= 2, `expected ≥2 stops, got ${audioCounts.oscStops}`);
  });
}

// ═══ ZONE AMBIENT TRANSITIONS ═══
{
  // Need audio initialized — share context. Reset counters first.
  Object.keys(audioCounts).forEach(k => audioCounts[k] = 0);
  const audio = await imp('audio/audio.js');
  audio.initAudio();  // already initialized but idempotent
  const zone = await imp('audio/zoneAmbient.js');

  test('zoneAmbient: first updateZone creates a new node set', () => {
    Object.keys(audioCounts).forEach(k => audioCounts[k] = 0);
    zone.updateZone('forest');
    assert(audioCounts.oscillators === 2, `expected 2 oscillators, got ${audioCounts.oscillators}`);
    assert(audioCounts.oscStarts === 2, 'oscs should have started');
  });

  test('zoneAmbient: same zone again is a no-op (no re-create)', () => {
    const before = audioCounts.oscillators;
    zone.updateZone('forest');
    eq(audioCounts.oscillators, before, 'must not re-create on same zone');
  });

  test('zoneAmbient: switching zones stops old and starts new', () => {
    const oscBefore = audioCounts.oscillators;
    const stopBefore = audioCounts.oscStops;
    zone.updateZone('toxic');
    assert(audioCounts.oscillators === oscBefore + 2, 'two new oscs for new zone');
    // Old nodes' stop() scheduled via setTimeout — our shim runs it sync
    assert(audioCounts.oscStops >= stopBefore + 2, 'old oscs should be stopped');
  });

  test('zoneAmbient: unknown zone falls back to settlement (no crash)', () => {
    zone.updateZone('nonexistent_zone');  // must not throw
  });

  test('zoneAmbient: rapid transitions across many zones do not throw', () => {
    const zones = ['settlement','forest','toxic','highway','quarter'];
    for (let i = 0; i < 30; i++) zone.updateZone(zones[i % zones.length]);
  });
}

// ═══ ENDING SEQUENCE ═══
{
  const ending = await imp('world/ending.js');
  const ctx = fakeCtx();

  test('ending: inactive by default; draw is a no-op', () => {
    assert(!ending.isActive(), 'should be inactive');
    ending.draw(ctx);  // no-op
  });

  test('ending: trigger activates and draw runs through all text phases', () => {
    ending.trigger();
    assert(ending.isActive(), 'should be active');
    // 9 TEXTS × 180 frames each + 60 frame intro = 1680 frames; run past
    for (let i = 0; i < 2500; i++) ending.draw(ctx);
    // Still active (no auto-deactivation), but didn't crash past the last text
    assert(ending.isActive(), 'no auto-deactivation');
  });

  test('ending: trigger resets timer (re-trigger restarts sequence)', () => {
    // Just check trigger() called again doesn't throw
    ending.trigger();
    ending.draw(ctx);
    assert(ending.isActive());
  });
}

// ═══ ЭХО МЕСТА: изнанка звучит со стенами (audio/audio.js setRoom, world/underside.js echoAt; разбор KRZ) ═══
{
  const A = await imp('audio/audio.js');
  const U = await imp('world/underside.js');
  test('эхо места: импульс — затухающий шум: к концу тысячная доля начала, убывает ровно; камень глуше металла', () => {
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const d = A.impulseData(48000, 48000, 3200, rnd);
    const rms = (a, b) => { let q = 0; for (let i = a; i < b; i++) q += d[i] * d[i]; return Math.sqrt(q / (b - a)); };
    assert(rms(0, 4800) > 0 && rms(43200, 48000) < rms(0, 4800) * 0.01, 'хвост не затухает');
    for (let k = 1; k < 10; k++) assert(rms(k * 4800, (k + 1) * 4800) < rms((k - 1) * 4800, k * 4800), `хвост не убывает на доле ${k}`);
    const zc = tone => { seed = 5; const q = A.impulseData(24000, 48000, tone, rnd); let n = 0; for (let i = 1; i < q.length; i++) if ((q[i] > 0) !== (q[i - 1] > 0)) n++; return n; };
    assert(zc(3200) > zc(1400) * 1.2, `камень звенит как металл: ${zc(1400)} и ${zc(3200)} перемен знака`);
  });
  test('эхо места: по материалу — труба ≈1,2 с, гранит дольше всех, сухой бетон короток, криосклеп почти ноль, в ходе мха хвоста нет; жила к криосклепу глохнет', () => {
    for (const R of U.ROOMS) assert(U.ECHO[R.mat], `у материала «${R.mat}» (${R.name}) нет эха`);
    assert(Math.abs(U.ECHO.tube.t - 1.2) < 0.01 && U.ECHO.tube.tone > U.ECHO.granite.tone, 'труба — не металл в 1,2 с');
    const longest = Object.entries(U.ECHO).sort((a, b) => b[1].t - a[1].t)[0];
    eq(longest[0], 'granite', 'самый долгий хвост — не у гранита'); assert(longest[1].t >= 3.5, 'Онкало держит звук меньше трёх с половиной секунд');
    assert(U.ECHO.frost.t <= 0.15 && U.ECHO.frost.wet <= 0.1, 'криосклеп отвечает');
    assert(U.ECHO.u4.t <= 0.6 && U.ECHO.condo.t <= 0.6, 'сухой бетон гулок');
    for (const [k, e] of Object.entries(U.ECHO)) assert(e.t > 0 && e.t <= 4 && e.wet > 0 && e.wet <= 0.6 && e.tone >= 1000 && e.tone <= 4000, `${k}: эхо вне меры`);
    const on = U.ROOMS.find(R => R.id === 'onkalo'), wd = U.ROOMS.find(R => R.id === 'wd');
    eq(U.echoAt((on.x0 + on.x1) / 2, (on.y0 + on.y1) / 2), U.ECHO.granite, 'в Онкало — не гранит');
    eq(U.echoAt((wd.x0 + wd.x1) / 2, (wd.y0 + wd.y1) / 2), U.ECHO.frost, 'в криосклепе — не иней');
    eq(U.echoAt(1000, 465), U.ECHO.tube, 'в трубе линии — не труба');
    eq(U.echoAt(800, U.mossY(800) + 10), null, 'в ходе мха есть хвост');
    const west = U.echoAt(U.VEIN.x0 + 10, U.VEIN.y0 + 10), east = U.echoAt(U.KAPT.x0 - 12, U.VEIN.y0 + 10);
    assert(west && east && east.t < west.t && east.wet < west.wet, 'жила к криосклепу не глохнет');
  });
  test('эхо места: один узел свёртки на посыле с мастера; наверху разомкнут; то же место — без пересборки', () => {
    A.initAudio();
    const c0 = audioCounts.convolvers || 0;
    A.setRoom(null); eq(A._roomState().key, '', 'наверху есть эхо');
    A.setRoom(U.ECHO.tube);
    let st = A._roomState();
    assert(st.has && st.linked && st.key === '1.2|3200|0.5', 'в трубе эхо не включилось: ' + JSON.stringify(st));
    const cached = st.cached;
    A.setRoom(U.ECHO.tube); A.setRoom({ ...U.ECHO.tube });
    eq(A._roomState().cached, cached, 'то же место — импульс собран заново');
    A.setRoom(U.ECHO.granite); st = A._roomState();
    assert(st.linked && st.key === '4|1400|0.6' && st.cached === cached + 1, 'смена места не сменила хвост');
    A.setRoom(null); st = A._roomState();
    assert(!st.linked && st.key === '', 'наверху посыл не разомкнут');
    A.setRoom({ t: 0.02, tone: 3000, wet: 0.5 }); eq(A._roomState().key, '', 'хвост короче слышимого включил эхо');
    eq((audioCounts.convolvers || 0) - c0, 1, 'узлов свёртки больше одного');
  });
}

// ═══ ЭФИР: тишина по расписанию (audio/ardet-tracks.js; слово автора 3.12, разбор KRZ) ═══
{
  const fsA = await import('node:fs');
  const code = fsA.readFileSync(new URL('audio/ardet-tracks.js', base), 'utf8');
  // свой мир для эфира: часы в руках проверки, звук — заглушками, файлов треков нет (играют заглушки по 90 с)
  function air() {
    let now = 0, seq = 0; const timers = new Map();
    const setT = (fn, ms) => { const id = ++seq; timers.set(id, { at: now + (ms || 0), fn }); return id; };
    const clearT = id => { timers.delete(id); };
    const param = () => ({ value: 0, linearRampToValueAtTime() {}, setValueAtTime() {} });
    const node = () => ({ gain: param(), frequency: param(), detune: param(), connect() {}, disconnect() {}, start() {}, stop() {}, type: '', buffer: null, loop: false });
    const AC = function () { return { state: 'running', currentTime: 0, sampleRate: 50, destination: {}, createGain: node, createOscillator: node, createBiquadFilter: node,
      createBufferSource: node, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }), resume() { this.state = 'running'; return Promise.resolve(); },
      suspend() { this.state = 'suspended'; return Promise.resolve(); }, decodeAudioData: () => Promise.reject(new Error('нет')) }; };
    const store = new Map();
    const win = { AudioContext: AC }, doc = { readyState: 'complete', body: null, head: null, addEventListener() {}, createElement: () => ({ style: {}, appendChild() {}, addEventListener() {}, querySelectorAll: () => [] }) };
    const ls = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
    new Function('window', 'document', 'localStorage', 'setTimeout', 'clearTimeout', 'fetch', 'screen', code)(win, doc, ls, setT, clearT, () => Promise.resolve({ ok: false, status: 404 }), {});
    // время идёт: сек; между шагами — дать дойти обещаниям (загрузка трека — через await)
    const run = async sec => {
      const end = now + sec * 1000;
      for (let i = 0; i < 20; i++) await Promise.resolve();
      for (;;) {
        let next = null; for (const [id, T] of timers) if (T.at <= end && (!next || T.at < next.at)) next = { id, ...T };
        if (!next) break;
        now = next.at; timers.delete(next.id); next.fn();
        for (let i = 0; i < 20; i++) await Promise.resolve();
      }
      now = end;
    };
    return { A: win.ArdetAudio, run };
  }
  const tAsync = async (name, fn) => { try { await fn(); results.push({ name, status: 'pass' }); } catch (e) { results.push({ name, status: 'fail', msg: e.message, stack: e.stack }); } };

  await tAsync('эфир: между треками — тишина по расписанию (полторы — три с половиной минуты); трек сменой места не обрывается', async () => {
    const { A, run } = air();
    A.unlock(); A.setLocation('settlement'); await run(1);
    eq(A.nowPlaying, 'settlement', 'эфир локации не начался');
    A.setLocation('forest'); await run(60);
    eq(A.nowPlaying, 'settlement', 'смена места оборвала трек');
    await run(35);                                            // заглушка — 90 с и «конец» (плюс затухание)
    eq(A.nowPlaying, null, 'трек не кончился'); assert(A.resting, 'после трека нет тишины');
    await run(80);
    eq(A.nowPlaying, null, 'тишина между треками короче полутора минут');
    let waited = 84; while (!A.nowPlaying && waited < 230) { await run(5); waited += 5; }   // трек кончился за 3,4 с до этого счёта
    eq(A.nowPlaying, 'forest', 'после тишины эфир не вернулся (ждали не дольше трёх с половиной минут)');
    // пауза — не одна и та же
    const lens = new Set();
    for (let k = 0; k < 6; k++) { const B = air(); B.A.unlock(); B.A.setLocation('toxic'); await B.run(95); let s = 0; while (!B.A.nowPlaying && s < 400) { await B.run(5); s += 5; } lens.add(s); assert(s >= 85 && s <= 215, `тишина ${s} с`); }
    assert(lens.size >= 3, 'тишина по часам: ' + [...lens]);
  });
  await tAsync('эфир: в доме и изнанке новый трек не начинается, играющий доигрывает; вышел — эфир возвращается через полминуты', async () => {
    const { A, run } = air();
    A.unlock(); A.playOnce('title'); await run(1);
    A.setQuiet(true); A.setLocation('house');
    eq(A.nowPlaying, 'title', 'тихое место оборвало трек');
    await run(95); eq(A.nowPlaying, null, 'трек не кончился');
    await run(400); eq(A.nowPlaying, null, 'в тихом месте эфир начал трек');
    A.setQuiet(false); A.setLocation('quarter'); await run(20);
    eq(A.nowPlaying, null, 'вышел — эфир вернулся сразу');
    await run(15); eq(A.nowPlaying, 'quarter', 'через полминуты после выхода эфир не вернулся');
    // вошёл и вышел, пока тишина между треками ещё идёт, — она идёт своим сроком
    await run(95); eq(A.nowPlaying, null, 'трек не кончился');
    A.setQuiet(true); await run(10); A.setQuiet(false); await run(40);
    eq(A.nowPlaying, null, 'тишина между треками сократилась выходом из дома');
    let waited = 50; while (!A.nowPlaying && waited < 230) { await run(5); waited += 5; }
    eq(A.nowPlaying, 'quarter', 'эфир не вернулся'); assert(waited >= 80, `тишина между треками — около ${waited + 7} с`);   // счёт начат на 57-й секунде тишины с 50
  });
  await tAsync('эфир: выбор на радио и трек, открытый событием, — сразу, и в тишине, и в тихом месте; заглушка не громче звуков мира', async () => {
    const { A, run } = air();
    A.unlock(); A.setLocation('settlement'); await run(95);
    eq(A.nowPlaying, null, 'трек не кончился');
    A.open('brainrot'); await run(1);
    eq(A.nowPlaying, 'brainrot', 'открытое событием ждёт тишину');
    await run(95); eq(A.nowPlaying, null, 'трек не кончился');
    A.setQuiet(true); A.playOnce('title'); await run(1);
    eq(A.nowPlaying, 'title', 'выбранное в тихом месте не играет');
    // открытое событием, пока играет другой, — следом, без паузы
    A.open('brainrot'); await run(95);
    eq(A.nowPlaying, 'brainrot', 'открытое событием не сыграно следом');
    const m = /const DRONE_GAIN=([\d.]+)/.exec(code);
    assert(m && +m[1] <= 0.12 && /linearRampToValueAtTime\(DRONE_GAIN/.test(code), 'заглушка громче звуков мира');
    const z = fsA.readFileSync(new URL('audio/zoneAmbient.js', base), 'utf8');
    assert(/setQuiet\(QUIET_ZONES\.has\(zone\)\)/.test(z) && /QUIET_ZONES = new Set\(\['house', 'under'\]\)/.test(z), 'дом и изнанка эфиру не названы тихими');
  });

  // ── поток (28.12): трек звучит по мере загрузки, кусками встык ──
  // свой мир: часы, сеть и разборщик — заглушки. Файл — настоящие заголовки кадров mp3, в кадре записан его номер;
  // разборщик отдаёт отсчёты «музыки», которую можно посчитать для любого мига, поэтому собранное из кусков сверяется с целым. raw — сколько первых кадров куска он глотает
  // (у настоящего так при скромном битрейте), cut — сколько отсчётов срезает в начале, picky — куска короче стольких байт не разбирает
  const is = (a, b, m) => { const [x, y] = [a, b].map(v => JSON.stringify(v)); if (x !== y) throw new Error(`${m} ждали ${y}, вышло ${x}`); }, near = (a, b, e, m) => { if (!(Math.abs(a - b) <= e)) throw new Error(`${m}: ждали ${b}, вышло ${a}`); };
  const SONG = t => (t < 0 ? 0 : 0.4 * Math.sin(t * 311) + 0.3 * Math.sin(t * 733.7 + 1) + 0.2 * Math.sin(t * 57.3) * Math.sin(t * 1301));
  // виды кадров: LOW — MPEG-2.5, 8 кГц, 160 кбит/с (считать быстро); HI — MPEG-1, 320 кбит/с, 48 или 44,1 кГц, как треки автора: у 44,1 в большинстве кадров добавочный байт
  const LOW = { hz: 8000, per: 576, len: () => 1440, head: () => [255, 227, 232, 192] }, HI = hz => { const L = 144 * 320000 / hz, len = k => Math.floor((k + 1) * L) - Math.floor(k * L); return { hz, per: 1152, len, head: k => [255, 251, 14 << 4 | (hz === 48000 ? 4 : 0) | (len(k) > Math.floor(L) ? 2 : 0), 192] }; };
  const mp3 = (sec, { tag = 0, toc = false, kind = LOW, song = 0 } = {}) => { const n = Math.ceil(sec * kind.hz / kind.per), L = []; if (tag) { const z = new Uint8Array(tag); z.set([73, 68, 51, 3, 0, 0, 0, (tag - 10) >> 14 & 127, (tag - 10) >> 7 & 127, (tag - 10) & 127]); z.fill(255, 40, 60); L.push(z); } if (toc) { const z = new Uint8Array(kind.len(0)); z.set(kind.head(0)); z.set([...'Info'].map(c => c.charCodeAt(0)), 13); L.push(z); } for (let k = 0; k < n; k++) { const z = new Uint8Array(kind.len(k)); z.set([...kind.head(k), song, k >> 16, (k >> 8) & 255, k & 255]); L.push(z); } const f = new Uint8Array(L.reduce((q, z) => q + z.length, 0)); let o = 0; for (const z of L) { f.set(z, o); o += z.length; } return f; };
  // разборщик меряет кадры своим счётом: [номер, отсчётов, частота, песня]; рваный кусок — null
  const walk = z => { const L = []; let o = 0; while (o < z.length) { if (z[o] !== 255 || (z[o + 1] !== 227 && z[o + 1] !== 251)) return null; const hi = z[o + 1] === 251, hz = hi ? (z[o + 2] & 4 ? 48000 : 44100) : 8000, len = hi ? (hz === 48000 ? 960 : 1044) + (z[o + 2] >> 1 & 1) : 1440; if (o + len > z.length) return null; L.push([z[o + 5] << 16 | z[o + 6] << 8 | z[o + 7], hi ? 1152 : 576, hz, z[o + 4]]); o += len; } return L.length ? L : null; };
  function tape({ files = { 'assets/music/title.mp3': mp3(120) }, rate = 8000, base = null, whole = false, stream = false, gz = false, capB = Infinity, flip = Infinity, raw = 0, cut = 0, picky = 0, part = 1, noSize = false, lag = 100, dlag = 5 } = {}) {
    let now = 0, ct = 0, seq = 0; const timers = new Map(), docL = {}, W = { asks: [], took: 0, srcs: [], drones: 0, decoded: [], net: true, down: false, mute: false, hang: false, wait: false, delays: [], gates: [], aborts: 0 };
    const setT = (fn, ms) => { const id = ++seq; timers.set(id, { at: now + (ms || 0), fn }); return id; }, clearT = id => { timers.delete(id); };
    const param = v => { const P = { ev: [], get value() { return P.v; }, set value(x) { P.v = x; P.base = x; }, setValueAtTime(x, t) { P.ev.push([t, x, '=']); return P; }, linearRampToValueAtTime(x, t) { P.ev.push([t, x, '~']); P.ev.sort((a, b) => a[0] - b[0]); return P; }, cancelScheduledValues(t) { P.ev = P.ev.filter(e => e[0] < t); }, setTargetAtTime() {},
      at(t) { let v = P.base; if (!P.ev.length) return v; let t0 = -1; for (const [te, x, k] of P.ev) { if (te <= t + 1e-9) { v = x; t0 = te; } else { if (k === '~') v += (x - v) * (t - t0) / (te - t0); break; } } return v; } }; P.value = v; return P; };
    // узлы помнят, кто к кому подключён: слышно только то, что дошло до выхода
    const node = (kind = '') => { const n = { kind, ins: new Set(), outs: new Set(), gain: param(1), frequency: param(0), detune: param(0), Q: param(0), delayTime: param(0), connect(x) { if (kind === 'src') n.g = x; if (x.ins) { x.ins.add(n); n.outs.add(x); } return x; }, disconnect() { for (const x of n.outs) x.ins.delete(n); n.outs.clear(); }, start() {}, stop() {}, type: '' }; return n; };
    const ctx = { state: 'running', sampleRate: rate, destination: node('out'), get currentTime() { return ct; }, createGain() { const n = node('gain'); W.gates.push(n); return n; }, createDelay() { const n = node('delay'); W.delays.push(n); return n; }, createOscillator() { W.drones++; return node(); }, createBiquadFilter: () => node(), createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
      createBufferSource() { const n = node('src'); n.start = (when, off = 0) => { if (!n.buffer || !n.buffer.song) return; n.when = when; n.off = off; n.till = when + n.buffer.duration - off; W.srcs.push(n); n.tm = setT(() => n.onended && n.onended(), (n.till - ct) * 1000); }; n.stop = (t = ct) => { if (n.when === undefined) throw new Error('не начат'); n.till = Math.min(n.till, t); }; return n; },
      decodeAudioData(ab, ok, no) { const z = new Uint8Array(ab); if (z[0] === 77 && z[1] === 52) { const x = new Float32Array(rate * 50).fill(0.1); setT(() => ok({ song: true, sampleRate: rate, length: x.length, duration: 50, getChannelData: () => x }), 5); return; } W.decoded.push(z.length); const L = walk(z); if (z.length < picky || !L) { const e = new Error('не разобрать'); no(e); return Promise.reject(e); } const [k0, per, hz, song] = L[0]; L.forEach((q, k) => { if (q[0] !== k0 + k) throw new Error('в куске рваные кадры'); });
        const c = k0 ? cut : 0, x = new Float32Array(Math.round(L.length * per * rate / hz / (L.length < 200 ? part : 1)) - c), mute = k0 ? raw * per * rate / hz : 0; for (let i = 0; i < x.length; i++) x[i] = i + c < mute ? 0 : (song ? -1 : 1) * SONG(k0 * per / hz + (i + c) / rate); const B = { song: true, sampleRate: rate, length: x.length, duration: x.length / rate, getChannelData: () => x }; setT(() => ok(B), dlag); },
      resume() { this.state = 'running'; if (W.slept) W.stuck = false; return Promise.resolve(); }, suspend() { this.state = 'suspended'; W.slept = true; return Promise.resolve(); } };
    const flow = (q, sig) => { let at = 0; return { getReader: () => ({ read: () => new Promise((ok, no) => { if (sig) { if (sig.aborted) return no(new Error('снято')); sig.addEventListener('abort', () => no(new Error('снято'))); } if (W.hang) return; if (at >= q.length) return ok({ done: true }); const p = q.slice(at, at + 16384); at += p.length; W.took += p.length; if (W.slow) setT(() => ok({ done: false, value: p }), p.length / W.slow * 1000); else ok({ done: false, value: p }); }) }) }; };
    const fetch_ = (url, o) => new Promise((ok, no) => { let got = false; const ranged = o.headers && o.headers.Range, m = /bytes=(\d+)-(\d+)/.exec(ranged || 'bytes=0-999999999'), a = +m[1], f = files[url]; W.asks.push([url, a, +m[2], o.cache, !ranged]); if (o.signal) { if (o.signal.aborted) return no(new Error('снято')); o.signal.addEventListener('abort', () => { if (!got) W.aborts++; no(new Error('снято')); }); } if (W.mute) return; setT(function go() { if (W.wait) return setT(go, 5); got = true; if (!W.net || (gz && ranged)) return no(new TypeError('сети нет')); if (W.down) return ok({ ok: false, status: 503 }); if (!f) return ok({ ok: false, status: 404 }); if (f.html) return ok({ ok: true, status: 200, headers: { get: () => null }, body: null, arrayBuffer: async () => new Uint8Array(9e4).fill(60).buffer });
      if (whole || !ranged || W.asks.length >= flip) return ok({ ok: true, status: 200, headers: { get: () => null }, body: flow(f, o.signal), arrayBuffer: async () => f.slice().buffer });
      if (a >= f.length) return ok({ ok: false, status: 416 }); const q = f.slice(a, Math.min(+m[2] + 1, a + capB)), head = { get: () => `bytes ${a}-${a + q.length - 1}/${noSize ? '*' : f.length}` }; if (stream) return ok({ ok: true, status: 206, headers: head, body: flow(q, o.signal) }); W.took += q.length; ok({ ok: true, status: 206, headers: head, arrayBuffer: async () => q.buffer }); }, lag); });
    const store = new Map(), win = { AudioContext: function () { return ctx; }, ARDET_MUSIC_BASE: base, addEventListener(t, f) { (docL['окно ' + t] = docL['окно ' + t] || []).push(f); } }, doc = { readyState: 'complete', body: null, head: null, addEventListener(t, f, c) { (docL[t] = docL[t] || []).push(Object.assign(f, { early: c === true })); }, createElement: () => ({ style: {}, appendChild() {}, addEventListener() {}, querySelectorAll: () => [] }) }, ls = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
    new Function('window', 'document', 'localStorage', 'setTimeout', 'clearTimeout', 'fetch', 'screen', 'Date', code)(win, doc, ls, setT, clearT, fetch_, {}, { now: () => now });
    const flush = () => new Promise(ok => setImmediate(ok)), step = ms => { if (ctx.state === 'running' && !W.stuck) ct += ms / 1000; now += ms; };
    const run = async sec => { const end = now + sec * 1000; await flush(); for (;;) { let next = null; for (const [id, T] of timers) if (T.at <= end && (!next || T.at < next.at)) next = { id, ...T }; if (!next) break; step(Math.max(0, next.at - now)); timers.delete(next.id); next.fn(); await flush(); } step(end - now); };
    // что слышно в миг t: от выхода назад по узлам — громкости, плёнка (читает то, что вошло раньше), куски. Громкость самой игры (мастер, 0,5) вынесена: ровно «песня» — это единица
    const sound = (n, t) => { if (n.kind === 'src') return n.when === undefined || t < n.when - 1e-9 || t >= n.till ? 0 : n.buffer.getChannelData()[Math.round((t - n.when + n.off) * rate)] || 0; const at = n.kind === 'delay' ? t - n.delayTime.at(t) : t; let q = 0; for (const x of n.ins) q += sound(x, at); return q && n.kind === 'gain' ? q * n.gain.at(t) : q; }, hear = t => sound(ctx.destination, t) / 0.5;
    return { ...W, W, store, A: win.ArdetAudio, run, ctx, hear, docL, press: (t = 'pointerup') => { for (const f of docL[t] || []) f({}); }, get left() { return Math.max(...W.srcs.map(n => n.till)) - ct; }, begin: (k = 0) => W.srcs[k].when };
  }
  // худшее расхождение собранного из кусков с целым на отрезке
  const seam = (d, from, to) => { const R = d.ctx.sampleRate, t0 = d.begin(); let bad = 0; for (let i = Math.round(from * R); i < to * R; i++) bad = Math.max(bad, Math.abs(d.hear(t0 + i / R) - SONG(i / R))); return bad; };
  await tAsync('поток: куски сходятся без шва — и когда разборщик глотает первые кадры, и когда срезает начало, и когда частоты разные; оглавление и тег файла мимо', async () => {
    for (const [name, o] of Object.entries({ ровный: {}, 'глотает кадры': { raw: 2 }, 'срезает начало': { cut: 529 }, 'другая частота': { rate: 11025 }, 'с тегом и оглавлением': { files: { 'assets/music/title.mp3': mp3(120, { tag: 700, toc: true }) } } })) { const d = tape(o); d.A.unlock(); d.A.playOnce('title'); await d.run(2); assert(d.srcs.length > 4, name + ': кусков ' + d.srcs.length); const q = seam(d, 0.02, 38); assert(q < 2e-4, `${name}: на стыке расходится на ${q.toFixed(4)}`); await d.run(60); assert(seam(d, 40, 75) < 2e-4, name + ': дальше разошлось'); near(d.A.time, d.ctx.currentTime - d.begin(), 0.07, name + ': игла'); }
    { const d = tape({ files: { 'assets/music/title.mp3': mp3(60, { tag: 900000 }) } }); d.A.unlock(); d.A.playOnce('title'); await d.run(2); assert(d.srcs.length > 1 && seam(d, 0.02, 20) < 2e-4, 'обложка в теге — и трека нет'); assert(d.asks[1][1] === 900000, 'обложку качает целиком: ' + d.asks[1]); }
  });
  await tAsync('поток: первая нота — после первого же куска; впереди держит сорок секунд, а пока страница грузится — двадцать четыре, и первый кусок длинный; лишнего не просит и сыгранного не хранит; сервер без кусков — один запрос, и читает не забегая', async () => {
    const d = tape(); d.A.unlock(); d.A.playOnce('title', true); await d.run(0.4); is([d.A.nowPlaying, d.srcs[0].when < 0.4], ['title', true], 'после первого же куска:'); assert(d.srcs[0].buffer.duration > 11.5 && d.srcs[0].buffer.duration < 13, 'страница грузится — первый кусок не с запасом: ' + d.srcs[0].buffer.duration); { const q = tape(); q.A.unlock(); q.A.playOnce('title'); await q.run(0.12); is([q.A.nowPlaying, q.srcs[0].when < 0.2, q.srcs[0].buffer.duration < 5], ['title', true, true], 'мир готов — первая нота после короткого куска:'); await q.run(1); assert(q.srcs[1].buffer.duration < 6, 'второй кусок длиннее запаса: ' + q.srcs[1].buffer.duration); } await d.run(3); assert(d.left > 23 && d.left < 36, 'пока страница грузится, запас: ' + d.left); d.A.playOnce('title'); await d.run(3); is(d.asks.filter(a => a[1] === 0).length, 1, 'вход завёл заставку заново:'); assert(d.left > 39 && d.left < 51, 'вошёл — запас: ' + d.left);
    for (let k = 1; k < d.srcs.length; k++) assert(d.srcs[k].buffer.duration < 11.3, 'кусок длиннее десяти секунд: ' + d.srcs[k].buffer.duration); await d.run(80); for (const [, a, b] of d.asks.slice(1)) assert(b < mp3(120).length, 'просит за концом файла: ' + [a, b]); assert(d.asks.length > 6, 'проверка ни о чём');
    const e = tape({ whole: true, files: { 'assets/music/title.mp3': mp3(900) } }); e.A.unlock(); e.A.playOnce('title'); await e.run(3); is([e.asks.length, e.A.nowPlaying], [1, 'title'], 'сервер без кусков:'); assert(e.W.took < 1.3e6, 'читает всё сразу: ' + e.W.took); assert(seam(e, 0.02, 30) < 2e-4, 'сервер без кусков — шов');
  });
  await tAsync('поток: доиграл — тишина по расписанию, потом трек места; смена места не обрывает; файла нет в папке — следующая, нет нигде — гул, и десять минут не спрашивают; страница вместо файла — тоже гул', async () => {
    const F = { '../assets/music/title.mp3': mp3(30), '../assets/music/townlet.mp3': mp3(30) }, d = tape({ files: F, base: 'assets/music/' }); d.A.unlock(); d.A.playOnce('title'); await d.run(2); is(d.asks.slice(0, 2).map(a => a[0]), ['assets/music/title.mp3', '../assets/music/title.mp3'], 'папки:'); d.A.setLocation('townlet'); await d.run(20); is(d.A.nowPlaying, 'title', 'смена места оборвала:'); await d.run(10); is([d.A.nowPlaying, d.A.resting], [null, true], 'доиграл:'); for (let k = 0; k < 44 && !d.A.nowPlaying; k++) await d.run(5); is(d.A.nowPlaying, 'townlet', 'эфир не вернулся:');
    d.A.open('axial'); await d.run(32); const n = d.asks.length; is([d.A.nowPlaying, d.W.drones > 0], ['axial', true], 'вместо файла нет гула:'); is(d.asks[n - 1][0], '../assets/music/axial.mp3', 'папка известна, а ищет заново:'); const ax = () => d.asks.filter(a => /axial/.test(a[0])).length; await d.run(95); d.A.open('axial'); await d.run(1); is(ax(), 1, 'спрашивает снова сразу:'); await d.run(700); d.A.halt(); d.A.open('axial'); await d.run(1); is(ax(), 2, 'и через десять минут не спросил:');
    const h = tape({ files: { 'assets/music/title.mp3': { html: 1 } } }); h.A.unlock(); h.A.playOnce('title'); await h.run(2); is([h.A.nowPlaying, h.srcs.length, h.W.drones > 0], ['title', 0, true], 'страница вместо файла:');
    const o = tape({ files: { 'assets/music/title.mp3': new Uint8Array(3e5).fill(7).map((v, i) => (i === 0 ? 77 : i === 1 ? 52 : i === 900 ? 255 : i === 901 ? 251 : i === 902 ? 228 : v)) } }); o.A.unlock(); o.A.playOnce('title'); await o.run(2); is([o.A.nowPlaying, o.srcs.length, o.W.drones, o.srcs[0] && o.srcs[0].buffer.duration], ['title', 1, 0, 50], 'другой формат — не целиком:'); await o.run(50); is([o.A.nowPlaying, o.A.resting], [null, true], 'другой формат не кончается:');
  });
  await tAsync('поток: сеть пропала на полминуты — не слышно; надолго — помолчали и дальше с того же места; совсем — трек кончился; куска не разобрать — берёт целиком', async () => {
    const d = tape(); d.A.unlock(); d.A.playOnce('title'); await d.run(3); d.W.net = false; await d.run(30); d.W.net = true; await d.run(20); assert(seam(d, 1, 60) < 2e-4, 'полминуты без сети слышны');
    { const q = tape({ files: { 'assets/music/title.mp3': mp3(400) } }); q.A.unlock(); q.A.playOnce('title'); await q.run(3); for (let k = 0; k < 14; k++) { q.W.net = false; await q.run(9); q.W.net = true; await q.run(17); } is(q.A.nowPlaying, 'title', 'сеть мигает — сбои копятся, и трек брошен:'); assert(seam(q, 200, 300) < 2e-4, 'сеть мигает — слышно'); }
    const e = tape(); e.A.unlock(); e.A.playOnce('title'); await e.run(3); e.W.net = false; await e.run(57); is(e.hear(e.ctx.currentTime), 0, 'запас вышел, а звучит:'); const t = e.A.time; e.W.net = true; await e.run(20); assert(e.hear(e.ctx.currentTime) !== 0 || e.hear(e.ctx.currentTime + 0.003) !== 0, 'сеть вернулась, а молчит'); const late = e.srcs.find(n => n.when > 45), k = Math.round(t * 10) / 10; near(e.A.time, t + (e.ctx.currentTime - late.when), 0.7, 'продолжил не с того места, где смолк (' + k + ')');
    const g = tape(); g.A.unlock(); g.A.setLocation('townlet'); g.A.playOnce('title'); await g.run(3); g.W.net = false; await g.run(200); is(g.A.nowPlaying, 'title', 'две минуты без сети — и трек брошен:'); await g.run(260); is(g.A.nowPlaying === 'title', false, 'сети нет совсем, а трек всё «играет»:');
    const w = tape({ picky: 1e5 }); w.A.unlock(); w.A.playOnce('title'); await w.run(2); is([w.A.nowPlaying, w.srcs.length], ['title', 1], 'куска не разобрать:'); near(w.srcs[0].buffer.duration, 120, 0.1, 'целиком');
  });
  await tAsync('поток: пауза рукой держится, что ни нажимай; звонок — любое нажатие возвращает; раннее нажатие и вход — одна заставка; мир не собрался — молчит; выбрал другой — прежний сходит на нет', async () => {
    const d = tape({ files: { 'assets/music/title.mp3': mp3(120), 'assets/music/brainrot.mp3': mp3(60) } }); d.A.unlock(); d.A.playOnce('title', true); await d.run(5); await d.A.hold(true); d.press(); d.press('keydown'); is([d.ctx.state, d.A.held], ['suspended', true], 'нажатие сняло паузу:'); await d.A.hold(false); is(d.ctx.state, 'running', 'пауза не снимается:'); d.ctx.state = 'interrupted'; d.press(); is(d.ctx.state, 'running', 'после звонка молчит:');
    d.W.slept = false; d.W.stuck = true; d.press(); await d.run(1); d.press(); is(d.ctx.state, 'suspended', 'звук числится идущим, а часы стоят — нажатие не усыпило:'); await d.run(0.4); is([d.ctx.state, d.W.stuck], ['running', false], 'усыпил и не разбудил:'); { const t = d.ctx.currentTime; for (let k = 0; k < 20; k++) { d.press('keydown'); await d.run(0.05); } near(d.ctx.currentTime - t, 1, 0.01, 'частые нажатия усыпляют живой звук'); }
    const g = d.gates.find(x => x !== d.gates[0] && x.gain.ev.length === 0 && d.srcs.every(n => n.g !== x)), t = d.ctx.currentTime; d.A.open('brainrot'); await d.run(1); is(d.A.nowPlaying, 'title', 'открытое событием оборвало:'); d.A.halt(); is(d.A.nowPlaying, null, 'не смолк:'); assert(d.gates.some(x => x.gain.ev.some(e => e[2] === '~' && e[1] === 0 && e[0] - d.ctx.currentTime > 0.03 && e[0] - d.ctx.currentTime < 0.1)), 'обрывает на полуслове'); await d.run(0.2); assert(d.srcs.every(n => n.till <= d.ctx.currentTime), 'смолк, а куски ещё идут'); const n = d.asks.length; await d.run(30); is(d.asks.length, n, 'смолк, а качает дальше:');
    const h = tape({ lag: 3000 }); h.A.unlock(); h.A.playOnce('title', true); await h.run(1); h.A.playOnce('title'); is(h.asks.length, 1, 'ещё грузится — заведена второй раз:'); h.A.halt(); await h.run(9); is([h.A.nowPlaying, h.srcs.length], [null, 0], 'мир не собрался, а музыка пошла:');
    const f = tape({ lag: 2000 }); f.A.unlock(); f.A.playOnce('title'); await f.run(3); const k = f.asks.length, n0 = f.srcs.length; f.A.halt(); is(f.W.aborts, 1, 'сняли посреди закачки — она идёт дальше:'); await f.run(30); is([f.asks.length, f.srcs.length], [k, n0], 'сняли посреди закачки — а он качает и кладёт куски:');
  });
  await tAsync('поток: слышно ровно то, что дошло до колонок: ползунок и громкость мира, второй трек гасит первый; снял или доиграл — ни одного подключённого узла; сыгранное забыто', async () => {
    const F = { 'assets/music/title.mp3': mp3(400), 'assets/music/brainrot.mp3': mp3(30, { song: 1 }) }, d = tape({ files: F }), M = d.gates[0], at = () => d.ctx.currentTime, song = (d, from, k) => { let bad = 0; for (let x = 0; x < 0.2; x += 1 / 8000) bad = Math.max(bad, Math.abs(d.hear(at() + x) - k * SONG(at() + x - from))); return bad; };
    d.A.unlock(); const m = d.gates[0]; d.A.playOnce('title'); await d.run(5); assert(song(d, d.begin(), 1) < 2e-4, 'заставка звучит не так'); d.A.setMusic(0.5); assert(song(d, d.begin(), 0.5) < 2e-4, 'ползунок «музыка» трек не трогает'); d.A.setVolume(0); is(d.hear(at()), 0, 'громкость мира трек не трогает:'); d.A.setVolume(1); d.A.setMusic(1);
    await d.run(100); { const L = []; d.A.onpart = p => L.push(p); assert(L.length >= 4 && L.length <= 7, 'через сто секунд помнит кусков: ' + L.length); } is(m.ins.size, 1, 'к выходу подключено:');
    const n = d.srcs.length; d.A.playOnce('brainrot'); await d.run(1); assert(song(d, d.srcs[n].when, -1) < 2e-4, 'второй трек звучит вместе с первым'); is(m.ins.size, 1, 'первый снят, а узлы остались:'); await d.run(32); is([d.A.nowPlaying, m.ins.size], [null, 0], 'доиграл, а узлы остались:');
    d.A.playOnce('title'); await d.run(3); d.A.halt(); await d.run(0.4); is(m.ins.size, 0, 'замолчал, а узлы остались:'); assert(/if\(i>262144\)\{ b=b\.slice\(i\); i=0; \}/.test(code), 'прочитанное начало файла копится в памяти'); d.A.setMusic(0.75); is(d.store.get('ardet_vol_music'), '0.75', 'ползунок не помнится:'); assert(/if\(paused\(\)&&ctx\)\{ held=false; ctx\.resume\(\); \}/.test(code), 'выбрал трек на паузе — опись по-прежнему на паузе');
    { const q = tape({ files: F, lag: 1500 }); q.A.unlock(); const g = q.gates[0]; q.A.playOnce('title'); await q.run(1); q.A.playOnce('brainrot'); await q.run(8); is([q.A.nowPlaying, g.ins.size], ['brainrot', 1], 'передумал, пока грузился первый:'); }
    { const q = tape({ dlag: 400 }); q.A.unlock(); q.A.playOnce('title'); await q.run(0.7); const n = q.srcs.length; q.A.halt(); await q.run(3); is(q.srcs.length, n, 'замолчал, а кусок, что разбирался, всё равно лёг:'); }
    { const q = tape({ files: { ...F, 'assets/music/townlet.mp3': mp3(30) }, lag: 1500 }); q.A.unlock(); q.A.playOnce('title'); await q.run(1); q.A.open('brainrot'); q.A.halt(); q.A.setLocation('townlet'); await q.run(8); is(q.A.nowPlaying, 'townlet', 'замолчал, а выбранное событием помнит:'); }
  });
  await tAsync('поток: треки автора — MPEG-1, 320 кбит/с: 48 кГц и 44,1 кГц с добавочным байтом сходятся встык, первая нота — после короткого куска', async () => {
    for (const hz of [48000, 44100]) { const d = tape({ files: { 'assets/music/title.mp3': mp3(60, { kind: HI(hz), tag: 700, toc: true }) } }); d.A.unlock(); d.A.playOnce('title'); await d.run(3); assert(d.srcs.length > 4, `${hz}: кусков ${d.srcs.length}`); assert(d.decoded[0] < 240000 && Math.max(...d.decoded) < 520000, `${hz}: кусок в ${Math.max(...d.decoded)} байт`); assert(d.srcs[0].buffer.duration > 3.9 && d.srcs[0].buffer.duration < 5.3, hz + ': первый кусок, с: ' + d.srcs[0].buffer.duration); const q = seam(d, 0.02, 38); assert(q < 2e-4, `${hz}: на стыке ${q}`); await d.run(60); is([d.A.nowPlaying, d.srcs.reduce((q, n) => Math.max(q, n.till), 0) - d.begin() > 59.9], [null, true], hz + ': доиграл до конца:'); }
  });
  await tAsync('поток: сайт перезалили — браузер помнит начало прежнего файла, а на просьбу о куске приходит файл целиком: играет подряд, а не сначала; первый кусок всегда сверен с сервером', async () => {
    for (const flip of [2, 3, 5]) { const d = tape({ flip }); d.A.unlock(); d.A.playOnce('title'); await d.run(30); const q = seam(d, 0.02, 60); assert(q < 2e-4, `с ${flip}-го запроса — целиком, и трек пошёл сначала: ${q}`); is([d.asks[0][3], d.asks[1][3]], ['no-cache', 'default'], 'сверка с сервером:'); }
  });
  await tAsync('поток: сервер замолчал посреди ответа — бросил и спросил заново, не слышно; сеть моргнула на старте — трек, а не гул; отдаёт понемногу или сжимает — играет; рукой — спрашивает всегда', async () => {
    for (const [name, o] of [['не ответил', {}], ['затих на полуслове', { stream: true }]]) { const d = tape(o); d.A.unlock(); d.A.playOnce('title'); await d.run(3); d.W[o.stream ? 'hang' : 'mute'] = true; await d.run(22); d.W.hang = d.W.mute = false; await d.run(30); assert(o.stream || d.W.aborts > 0, name + ': прежний запрос висит'); assert(d.A.nowPlaying === 'title' && seam(d, 0.02, 80) < 2e-4, name + ' — и трек замер'); }
    for (const bad of ['net', 'down']) { const d = tape(); d.W[bad] = bad !== 'net'; d.A.unlock(); d.A.playOnce('title'); await d.run(0.5); d.W[bad] = bad === 'net'; await d.run(4); is([d.A.nowPlaying, d.srcs.length > 0, d.W.drones], ['title', true, 0], bad + ': сеть моргнула на старте:'); }
    { const d = tape(); d.W.net = false; d.A.unlock(); d.A.playOnce('title'); await d.run(8); assert(d.W.drones > 0 && !d.srcs.length, 'сети нет — и гула нет'); d.W.net = true; d.A.halt(); d.A.playOnce('title'); await d.run(1); assert(d.srcs.length > 0, 'сеть вернулась, выбрал снова — а трек не берётся'); }
    { const F = {}, d = tape({ files: F }); d.A.unlock(); d.A.playOnce('title'); await d.run(1); assert(d.W.drones > 0, 'файла нет — и гула нет'); F['assets/music/title.mp3'] = mp3(30); d.A.halt(); d.A.playOnce('title'); await d.run(1); assert(d.srcs.length > 0, 'файл залили, выбрал рукой — а сервер не спрошен'); }
    { const d = tape({ files: { 'assets/music/title.mp3': mp3(30) }, noSize: true }); d.A.unlock(); d.A.playOnce('title'); await d.run(29); is(d.A.nowPlaying, 'title', 'сервер размера не назвал — кончился раньше:'); await d.run(2.5); is(d.A.nowPlaying, null, 'сервер размера не назвал — не кончается:'); }
    { const f = mp3(30), z = new Uint8Array(f.length + 1500); z.set(f, 1500); const d = tape({ files: { 'assets/music/title.mp3': z } }); d.A.unlock(); d.A.playOnce('title'); await d.run(3); assert(d.srcs.length > 1 && !d.W.drones, 'перед первым кадром пустое место — и трека нет'); }
    { const d = tape({ part: 4 }); d.A.unlock(); d.A.playOnce('title'); await d.run(3); is(d.srcs.length, 1, 'разборщик вернул четверть куска, и так сошло:'); near(d.srcs[0].buffer.duration, 120, 0.1, 'целиком'); }
    // кусок пришёл в последний миг: стык уже позади, а прежний ещё звучит — вместе не звучат, и дыры нет
    { const d = tape({ files: { 'assets/music/title.mp3': mp3(200) } }); d.A.unlock(); d.A.playOnce('title'); await d.run(4); d.W.wait = true; while (d.left > 0.16) await d.run(0.02); d.W.wait = false; const t0 = d.ctx.currentTime; let back = 0, prev = d.A.time; for (let k = 0; k < 100; k++) { await d.run(0.01); back = Math.max(back, 0.01 - (d.A.time - prev)); prev = d.A.time; } assert(back < 0.002, 'опоздавший кусок отбросил музыку назад на ' + (back * 1000).toFixed(0) + ' мс'); let top = 0, hole = 0, z = 0; for (let t = t0; t < t0 + 0.9; t += 1 / 8000) { const v = Math.abs(d.hear(t)); top = Math.max(top, v); z = v < 1e-9 ? z + 1 : 0; hole = Math.max(hole, z); } const b = d.srcs.find(n => n.when > t0), x = b.buffer.getChannelData(); let two = 0; for (let t = b.when + 0.02; t < b.when + 0.25; t += 1 / 8000) two = Math.max(two, Math.abs(d.hear(t) - (x[Math.round((t - b.when + b.off) * 8000)] || 0))); assert(top < 0.92 && two < 2e-4, 'опоздавший кусок звучит вместе с прежним: ' + [top, two].map(v => v.toFixed(2))); assert(hole < 240, 'опоздавший кусок — и дыра в ' + (hole / 8).toFixed(0) + ' мс'); }
    for (const [name, o] of [['по 64 КБ', { capB: 65536 }], ['сжимает', { gz: true }]]) { const d = tape(o); d.A.unlock(); d.A.playOnce('title'); await d.run(6); assert(d.srcs.length > 3 && !d.W.drones && seam(d, 0.02, 30) < 2e-4, name + ' — и трека нет'); }
  });
  await tAsync('поток: после швов трек доигрывает до последней ноты; шов начинается и кончается без щелчка; выправилась — плёнка стоит на целом отсчёте: верх не глохнет', async () => {
    const d = tape({ files: { 'assets/music/title.mp3': mp3(60) } }), m = d.gates; d.A.unlock(); d.A.playOnce('title'); await d.run(3); const D = d.delays[0].delayTime, t0 = d.begin(); for (let k = 0; k < 4; k++) { d.A.seam('ring'); assert(D.ev.every(e => e[2] === '~'), 'шов начинается рывком плёнки'); await d.run(5); d.A.seamEnd(); assert(D.ev.every(e => e[2] === '~'), 'шов кончается рывком плёнки'); await d.run(4); const x = D.at(d.ctx.currentTime) * 8000; near(x, Math.round(x), 1e-6, 'плёнка стоит между отсчётами:'); }
    const lag = D.at(d.ctx.currentTime), len = 60.048; assert(lag > 1.5, 'проверка ни о чём: ' + lag); await d.run(t0 + len + lag - 0.3 - d.ctx.currentTime); is(d.A.nowPlaying, 'title', 'кончился раньше последней ноты:'); let bad = 0; for (let x = 0; x < 0.25; x += 1 / 8000) { const t = d.ctx.currentTime + x; bad = Math.max(bad, Math.abs(d.hear(t) - SONG(t - t0 - lag))); } assert(bad < 2e-4, 'хвост после швов не дозвучал: ' + bad); is([d.delays[0].channelCount, d.delays[0].channelCountMode], [2, 'explicit'], 'хвост сворачивается в моно:'); await d.run(1.5); is([d.A.nowPlaying, m[0].ins.size], [null, 0], 'хвост дозвучал — а трек числится:');
  });
  await tAsync('поток: пауза рукой — эфир не начинает нового и не будится ничем; снял — начинает; будит любое касание, и раньше, чем его съест кнопка', async () => {
    const d = tape({ files: { 'assets/music/townlet.mp3': mp3(60) } }); d.A.unlock(); await d.A.hold(true); d.A.setLocation('townlet'); await d.run(3); is([d.A.nowPlaying, d.asks.length], [null, 0], 'на паузе эфир начал трек:'); d.A.unlock(); is(d.ctx.state, 'suspended', 'вход снял паузу рукой:'); await d.A.hold(false); await d.run(1); is(d.A.nowPlaying, 'townlet', 'пауза снята, а эфир молчит:');
    for (const t of ['pointerup', 'touchend', 'click', 'keydown']) { d.ctx.state = 'interrupted'; d.press(t); is([t, d.ctx.state, d.docL[t].every(f => f.early)], [t, 'running', true], 'после звонка:'); }
    d.W.stuck = true; d.press(); await d.run(1); d.press(); d.press('touchend'); d.press('click'); is(d.ctx.state, 'suspended', 'застывшие часы — то же касание разбудило сразу:'); await d.run(0.4); is(d.ctx.state, 'running', 'усыпил и не разбудил:'); d.W.stuck = true; d.press(); await d.run(1); d.press(); d.A.hold(true); await d.run(0.5); is(d.ctx.state, 'suspended', 'разбудил поверх паузы рукой:');
  });
  await tAsync('поток: сети нет полторы минуты — смолк мягко и ждёт; вернулась — играет в тот же миг, с того же места и сразу с запасом; на сети медленнее трека рвётся редко', async () => {
    const d = tape({ files: { 'assets/music/title.mp3': mp3(400) } }); d.A.unlock(); d.A.playOnce('title'); await d.run(12); d.W.net = false; const asked = d.asks.length; await d.run(100); assert(d.asks.length - asked > 3 && d.asks.length - asked < 14, 'за полторы минуты без сети спросил раз: ' + (d.asks.length - asked)); is([d.A.nowPlaying, d.hear(d.ctx.currentTime)], ['title', 0], 'полторы минуты без сети:'); const n = d.srcs.length, L = d.srcs[n - 1], stop = L.till, t = d.A.time; assert(L.g.gain.at(stop - 1e-4) < 0.05 && L.g.gain.at(stop - 0.02) === 1, 'смолк на полуволне: ' + L.g.gain.at(stop - 1e-4));
    d.W.net = true; for (const f of d.docL['окно online'] || []) f(); await d.run(0.6); assert(d.srcs.length > n, 'сеть вернулась, а он ждёт очередной попытки'); assert(d.srcs[n].buffer.duration > 11, 'после тишины начал с короткого куска: ' + d.srcs[n].buffer.duration); await d.run(3); near(d.A.time, t + (d.ctx.currentTime - d.srcs[n].when), 0.3, 'с того же места');
    const e = tape({ files: { 'assets/music/title.mp3': mp3(400) }, stream: true }); e.A.unlock(); e.A.playOnce('title'); await e.run(3); let holes = 0, was = true; e.W.slow = 12000; for (let k = 0; k < 600; k++) { await e.run(0.2); const on = Math.abs(e.hear(e.ctx.currentTime)) + Math.abs(e.hear(e.ctx.currentTime + 0.0031)) > 1e-9; if (was && !on) holes++; was = on; } assert(holes > 1 && holes < 9, 'за две минуты на медленной сети провалов ' + holes);
  });
  await tAsync('поток: кому нужен звук загодя, получает каждый кусок — и уложенные раньше; секунда трека у куска верна; слышно — с задержкой устройства; пауза, гул и ползунок на нуле — тишина', async () => {
    const d = tape({ files: { 'assets/music/title.mp3': mp3(120, { toc: true }) }, raw: 2 }), P = []; d.A.unlock(); is(d.A.hearing, null, 'ничего не играет:'); d.A.playOnce('title'); await d.run(3); d.A.onpart = p => P.push(p); const n = P.length; assert(n > 3, 'уложенные раньше не отданы: ' + n); await d.run(20); assert(P.length > n && P[0].id === 'title' && P[0].bpm === 103, 'новые не отданы'); for (const p of P) { const k = Math.ceil((p.from + 0.3) * 8000), v = p.B.getChannelData()[k]; near(v, SONG(p.t + k / 8000), 2e-4, 'секунда трека у куска'); }
    d.ctx.outputLatency = 0.2; near(d.A.time - d.A.hearing.t, 0.2, 1e-6, 'задержка наушников'); is([d.A.hearing.id, d.A.hearing.bpm], ['title', 103], 'что слышно:'); d.A.setMusic(0); is(d.A.hearing, null, 'ползунок на нуле:'); d.A.setMusic(1); await d.A.hold(true); is(d.A.hearing, null, 'пауза:'); await d.A.hold(false); d.A.onpart = () => { throw new Error('слушатель сломан'); }; await d.run(30); is(d.A.nowPlaying, 'title', 'сломался слушатель — и музыка с ним:'); d.A.halt(); d.A.open('axial'); await d.run(1); is([d.A.nowPlaying, d.A.hearing], ['axial', null], 'гул принят за музыку:');
  });
  await tAsync('поток: плёнка тянется на сто восемьдесят центов и выправляется; прочитанное медленнее так и остаётся позади, и игла это знает; дальше запаса не тянется', async () => {
    const d = tape({ files: { 'assets/music/title.mp3': mp3(600) } }); d.A.unlock(); d.A.playOnce('title'); await d.run(5); const D = d.delays[0].delayTime, slope = t => (D.at(t + 0.05) - D.at(t)) / 0.05, low = 1 - 2 ** (-180 / 1200); is(D.at(d.ctx.currentTime), 0, 'плёнка отстаёт сама:'); d.A.seam('ring'); await d.run(3); near(slope(d.ctx.currentTime), low, 1e-3, 'натянута'); const t = d.ctx.currentTime; near(d.A.time, t - d.begin() - D.at(t), 0.01, 'игла'); d.A.seamEnd(); await d.run(0.8); const mid = slope(d.ctx.currentTime); assert(mid > 0.02 && mid < low - 0.02, 'выправляется рывком: ' + mid); await d.run(2); near(slope(d.ctx.currentTime), 0, 1e-6, 'выправилась'); assert(D.at(d.ctx.currentTime) > 0.2 && D.at(d.ctx.currentTime) < 0.6, 'отставание: ' + D.at(d.ctx.currentTime));
    for (let k = 0; k < 30; k++) { d.A.seam('ring'); for (let x = 0, w = 0; x < 8; x += 0.05) { const v = D.at(d.ctx.currentTime + x); assert(v > w - 1e-6, 'плёнка вдруг побежала быстрее: ' + [w, v]); w = v; } await d.run(8); d.A.seamEnd(); await d.run(3); } assert(D.at(d.ctx.currentTime) < 10, 'плёнка отстала дальше, чем помнит узел: ' + D.at(d.ctx.currentTime));
  });
}

// ═══ REPORT ═══
const passed = results.filter(r => r.status === 'pass').length;
const failed = results.filter(r => r.status === 'fail');
console.log('\n── EFFECTS TESTS ──');
for (const r of results) {
  console.log(`${r.status === 'pass' ? '✓' : '✗'} ${r.name}`);
  if (r.status === 'fail') console.log(`  ${r.msg}`);
}
console.log(`\n${passed}/${results.length} passed`);
if (failed.length) { console.log(`\nFirst failure stack:\n${failed[0].stack}`); process.exit(1); }
process.exit(0);
