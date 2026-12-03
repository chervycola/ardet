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
    new Function('window', 'document', 'localStorage', 'setTimeout', 'clearTimeout', 'fetch', 'screen', code)(win, doc, ls, setT, clearT, () => Promise.resolve({ ok: false }), {});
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
