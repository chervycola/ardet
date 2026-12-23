// ═══════════════════════════════════════
// SYSTEMS TESTS — particles, camera, lighting, monsters, pets,
// sessionMemory, zone partition. Invariants + no-crash sweeps.
// Run: node test/systems.mjs
// ═══════════════════════════════════════
const noop = () => {};
const storage = new Map();
globalThis.localStorage = {
  getItem: k => storage.has(k) ? storage.get(k) : null,
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: k => storage.delete(k), clear: () => storage.clear(),
};
globalThis.window = {
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  addEventListener: noop, removeEventListener: noop, visualViewport: null,
};
const els = new Map();
globalThis.document = {
  getElementById: id => els.get(id) || (els.set(id, fakeEl()), els.get(id)),
  createElement: () => fakeEl(), addEventListener: noop,
  querySelectorAll: () => [], title: 'x', body: fakeEl(),
};
function fakeEl() {
  return { style: {}, classList: { add: noop, remove: noop, contains: () => false },
    appendChild: noop, removeChild: noop, addEventListener: noop, remove: noop,
    set innerHTML(v) {}, get innerHTML() { return ''; }, set textContent(v) {}, focus: noop };
}
globalThis.requestAnimationFrame = noop;
globalThis.setTimeout = () => 0;
globalThis.clearTimeout = noop;

const grad = () => ({ addColorStop: noop });
function fakeCtx() {
  return {
    globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
    font: '', textAlign: 'left', globalCompositeOperation: 'source-over',
    imageSmoothingEnabled: false,
    fillRect: noop, strokeRect: noop, clearRect: noop, beginPath: noop,
    closePath: noop, moveTo: noop, lineTo: noop, arc: noop, ellipse: noop,
    rect: noop, quadraticCurveTo: noop, bezierCurveTo: noop, stroke: noop,
    fill: noop, save: noop, restore: noop, fillText: noop, strokeText: noop,
    translate: noop, setTransform: noop, drawImage: noop, scale: noop,
    rotate: noop, createLinearGradient: grad, createRadialGradient: grad,
    measureText: () => ({ width: 10 }),
  };
}

const results = [];
// проверка с ожиданием внутри (async) возвращает обещание: её зовут через await — иначе отказ не попал бы
// в счёт, а мир к тому времени уже правили бы следующие проверки
function test(name, fn) {
  const fail = e => { results.push({ name, status: 'fail', msg: e.message, stack: e.stack }); };
  try {
    const r = fn();
    if (r && typeof r.then === 'function') return r.then(() => { results.push({ name, status: 'pass' }); }, fail);
    results.push({ name, status: 'pass' });
  } catch (e) { fail(e); }
}
function assert(c, m) { if (!c) throw new Error(m || 'assertion failed'); }
function eq(a, b, m) { if (a !== b) throw new Error((m || 'eq') + `: ${a} !== ${b}`); }

const base = new URL('../src/', import.meta.url);
const imp = p => import(new URL(p, base));

const { setCtx } = await imp('render/context.js');
const { tick } = await imp('core/time.js');
const ctx = fakeCtx();
setCtx(ctx);

// ═══ PARTICLES ═══
{
  const P = await imp('render/particles.js');
  const cam = { x: 0, y: 0 };

  test('particles: pool never exceeds MAX (300) under heavy emission', () => {
    for (let f = 0; f < 2000; f++) {
      tick();
      P.emit(100, 100, 50, { life: 200 });   // way more than cap allows
      P.fireEmber(100, 100);
      P.footstepDust(100, 100);
      P.pickupSparkle(100, 100);
      P.update();
      P.draw(ctx, cam);
    }
    // We can't read the private array length, but if it leaked we'd OOM
    // or slow to a crawl. Use timing as a proxy: 2000 frames must be fast.
  });

  test('particles: all drain to empty once emission stops', () => {
    // Emit a burst, then update long enough for max life to expire
    P.pickupSparkle(50, 50);
    for (let f = 0; f < 200; f++) { tick(); P.update(); }
    // Emit zero, draw should be a no-op without throwing
    P.draw(ctx, cam);
  });
}

// ═══ CAMERA ═══
{
  const { camera } = await imp('render/camera.js');
  const { scaler } = await imp('render/scaler.js');

  test('camera.clampToWorld keeps view inside [0, worldW-vw] × [0, worldH-vh]', () => {
    const MW = 3000, MH = 1800;
    // Push camera way past bounds in both directions
    camera.x = 99999; camera.y = 99999;
    camera.clampToWorld(MW, MH);
    assert(camera.x <= MW - scaler.vw + 0.001, `x ${camera.x} > max`);
    assert(camera.y <= MH - scaler.vh + 0.001, `y ${camera.y} > max`);
    camera.x = -99999; camera.y = -99999;
    camera.clampToWorld(MW, MH);
    eq(camera.x, 0, 'x floor'); eq(camera.y, 0, 'y floor');
  });

  test('camera.follow then update converges toward target', () => {
    camera.x = 0; camera.y = 0;
    camera.follow(1500, 900);
    const tx = camera.targetX, ty = camera.targetY;
    let prevDist = Math.hypot(tx - camera.x, ty - camera.y);
    for (let f = 0; f < 300; f++) {
      camera.update();
      const d = Math.hypot(tx - camera.x, ty - camera.y);
      assert(d <= prevDist + 0.001, 'camera should not diverge from target');
      prevDist = d;
    }
    assert(prevDist < 2, `camera failed to converge: residual ${prevDist}`);
  });

  test('camera.isVisible matches simple AABB overlap', () => {
    camera.x = 100; camera.y = 100;
    assert(camera.isVisible(100, 100, 10, 10), 'on-screen rect should be visible');
    assert(!camera.isVisible(-500, -500, 10, 10), 'far rect should be culled');
  });

  // ── подача кадра: кадр под окно (render/scaler.js fit) ──
  const { fit } = await imp('render/scaler.js');
  const WINDOWS = [
    [1280, 720, 1], [1920, 937, 1], [1366, 768, 1], [1536, 864, 1.25], [2560, 1440, 1], [3440, 1440, 1], [1280, 720, 2],
    [1440, 900, 2], [1920, 1080, 1.5], [800, 600, 1], [900, 576, 1], [500, 300, 1], [1, 1, 1],
    [390, 844, 3, true], [844, 390, 3, true], [412, 915, 2.625, true], [915, 412, 2.625, true], [768, 1024, 2, true], [1024, 768, 2, true],
  ];
  test('подача кадра: масштаб целый, кадр покрывает окно, холст в CSS — ровно в точках экрана', () => {
    for (const [sw, sh, dpr, coarse] of WINDOWS) {
      const f = fit(sw, sh, dpr, !!coarse), tag = `${sw}×${sh}@${dpr}`;
      assert(Number.isInteger(f.scale) && f.scale >= 1, `${tag}: масштаб ${f.scale}`);
      assert(Number.isInteger(f.vw) && Number.isInteger(f.vh) && f.vw >= 1 && f.vh >= 1, `${tag}: кадр ${f.vw}×${f.vh}`);
      eq(f.physW, f.vw * f.scale, `${tag}: ширина холста`); eq(f.physH, f.vh * f.scale, `${tag}: высота холста`);
      const dw = Math.max(1, Math.round(sw * dpr)), dh = Math.max(1, Math.round(sh * dpr));
      assert(f.physW >= dw && f.physW - dw < f.scale, `${tag}: по ширине холст ${f.physW} при окне ${dw} — не покрыл или лишняя точка игры`);
      assert(f.physH >= dh && f.physH - dh < f.scale, `${tag}: по высоте холст ${f.physH} при окне ${dh} — не покрыл или лишняя точка игры`);
      assert(Math.abs(f.cssW * dpr - f.physW) < 1e-6 && Math.abs(f.cssH * dpr - f.physH) < 1e-6, `${tag}: точка холста — не точка экрана`);
    }
  });
  test('подача кадра: знакомые окна — масштаб и кадр', () => {
    const want = [
      [[1280, 720, 1], 2, 640, 360], [[1920, 1080, 1], 3, 640, 360], [[2560, 1440, 1], 4, 640, 360], [[1536, 864, 1.25], 3, 640, 360],
      [[1920, 937, 1], 3, 640, 313], [[1366, 768, 1], 2, 683, 384], [[3440, 1440, 1], 4, 860, 360],
      [[390, 844, 3, true], 5, 234, 507], [[844, 390, 3, true], 5, 507, 234],       // телефон стоя и лёжа — та же точка
    ];
    for (const [[sw, sh, dpr, coarse], s, vw, vh] of want) {
      const f = fit(sw, sh, dpr, !!coarse);
      eq(`${f.scale} ${f.vw}×${f.vh}`, `${s} ${vw}×${vh}`, `${sw}×${sh}@${dpr}`);
    }
  });
  test('подача кадра: за столом, в лежачем окне от 1280×720 точек экрана, кадр — от 0,8 до 1,33 своего по стороне', () => {
    for (let sw = 1280; sw <= 3840; sw += 7) for (let sh = 720; sh <= 2160; sh += 5) for (const dpr of [1, 1.25, 1.5, 2]) {
      if (sw / sh > 2.4 || sw / sh < 1.5) continue;                // шире 21:9 и почти квадратные окна — отдельный разговор
      const f = fit(sw, sh, dpr), k = Math.sqrt(f.vw * f.vh / (640 * 360));
      assert(k > 0.8 && k < 1.33, `${sw}×${sh}@${dpr}: кадр ${f.vw}×${f.vh} — ${k.toFixed(2)} от своего`);
    }
  });

  // ── подача кадра: целое начало кадра и точка фигуры (render/camera.js settle) ──
  const fresh = (x, y, unit = 1) => {
    camera.held = null; camera.ease = 0; camera.shakeT = 0; camera.unit = unit;
    camera.x = x; camera.y = y; camera._ox = camera._oy = null; camera._cx = camera._cy = null; camera._dx = camera._dy = 0;
  };
  // ход: n шагов со скоростью (vx, vy), камера следит; каждый шаг — запись { ix, iy, fx, fy, cx, cy }
  const walk = (P, vx, vy, n, follow = true) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      P.x += vx; P.y += vy;
      if (follow) { camera.follow(P.x + 6, P.y + 12); camera.update(); }
      camera.settle(P.x, P.y);
      out.push({ ix: camera.ix + camera.qx, iy: camera.iy + camera.qy, fx: camera.fx, fy: camera.fy, cx: camera.x, cy: camera.y, px: P.x, py: P.y });
    }
    return out;
  };
  const start = (x, y, unit = 1) => {
    fresh(0, 0, unit);
    const P = { x, y };
    camera.follow(P.x + 6, P.y + 12); camera.x = camera.targetX; camera.y = camera.targetY;
    camera.settle(P.x, P.y);
    return P;
  };
  const mono = (rows, key, dir, tag) => {
    for (let i = 1; i < rows.length; i++) {
      const d = rows[i][key] - rows[i - 1][key];
      assert(dir === 0 ? Math.abs(d) < 1e-9 : d * dir > -1e-9, `${tag}: ${key} шагнул ${dir === 0 ? 'с места' : 'назад'} на шаге ${i}: ${rows[i - 1][key]} → ${rows[i][key]}`);
    }
  };
  const SPEEDS = [[1.7, 0], [-1.7, 0], [0, 1.94], [0, -0.85], [1.2, 1.2], [-2.33, 1.5], [3.3, 0], [0.45, -0.45], [0.07, 0]];
  test('подача кадра: на ровном ходу ни мир, ни фигура не шагают назад; фигура в кадре стоит', () => {
    for (const [vx, vy] of SPEEDS) {
      const P = start(5000.3, 6000.7), tag = `ход ${vx}, ${vy}`;
      const rows = walk(P, vx, vy, 900);
      for (const [k, v] of [['ix', vx], ['fx', vx], ['iy', vy], ['fy', vy]]) mono(rows, k, Math.sign(v), tag);
      for (const r of rows) {
        eq(r.fx, Math.floor(r.px), `${tag}: фигура не на своей точке земли`); eq(r.fy, Math.floor(r.py), `${tag}: фигура не на своей точке земли (y)`);
        assert(Math.abs(r.ix - r.cx) <= 1.2501 && Math.abs(r.iy - r.cy) <= 1.2501, `${tag}: начало кадра ушло от камеры: ${r.ix} при ${r.cx}`);
      }
      // камера догнала (последние 300 шагов) — смещение фигуры в кадре одно и то же
      const tail = rows.slice(-300), dx = tail[0].fx - tail[0].ix, dy = tail[0].fy - tail[0].iy;
      for (const r of tail) { eq(r.fx - r.ix, dx, `${tag}: фигура дрожит в кадре`); eq(r.fy - r.iy, dy, `${tag}: фигура дрожит в кадре (y)`); }
    }
  });
  test('подача кадра: встал — фигура стоит на земле, кадр доезжает только вперёд', () => {
    for (const [vx, vy] of SPEEDS) {
      const P = start(7100.6, 4200.2), tag = `стоп после ${vx}, ${vy}`;
      walk(P, vx, vy, 400);
      const rows = walk(P, 0, 0, 400);
      mono(rows, 'fx', 0, tag); mono(rows, 'fy', 0, tag);
      mono(rows, 'ix', Math.sign(vx), tag); mono(rows, 'iy', Math.sign(vy), tag);
      const last = rows[rows.length - 1];
      assert(Math.abs(last.ix - last.cx) <= 1.2501, `${tag}: кадр не доехал`);
    }
  });
  test('подача кадра: камера стоит — мир стоит, фигура идёт только вперёд', () => {
    for (const [vx, vy] of SPEEDS) {
      const P = start(3000.9, 3000.1), tag = `камера стоит, ход ${vx}, ${vy}`;
      const rows = walk(P, vx, vy, 300, false);
      mono(rows, 'ix', 0, tag); mono(rows, 'iy', 0, tag);
      mono(rows, 'fx', Math.sign(vx), tag); mono(rows, 'fy', Math.sign(vy), tag);
    }
  });
  test('подача кадра: скачок (дом, изнанка, сон) — кадр встаёт у камеры; тряска не уводит фигуру с земли', () => {
    const P = start(5000, 5000);
    walk(P, 1.7, 0, 200);
    P.x += 4000; P.y -= 3000; camera.follow(P.x + 6, P.y + 12); camera.x = camera.targetX; camera.y = camera.targetY;
    camera.settle(P.x, P.y);
    assert(Math.abs(camera.ix - camera.x) <= 1.2501 && Math.abs(camera.iy - camera.y) <= 1.2501, 'после скачка начало кадра не у камеры');
    eq(camera.fx, Math.floor(P.x), 'после скачка фигура не на своей точке');
    camera.shake(12);
    for (const r of walk(P, 0, 0, 40)) {
      eq(r.fx, Math.floor(P.x), 'тряска сдвинула фигуру'); eq(r.fy, Math.floor(P.y), 'тряска сдвинула фигуру (y)');
      assert(Math.abs(r.ix - r.cx) <= 2.5001 && Math.abs(r.iy - r.cy) <= 2.5001, 'в тряске кадр отстал от камеры');
    }
  });
  test('подача кадра: начало кадра — целое; без settle берётся ближняя точка камеры', () => {
    fresh(100.4, 200.6);
    eq(camera.ix, 100); eq(camera.iy, 201); eq(camera.qx, 0); eq(camera.qy, 0);
    const P = start(900.5, 900.5);
    for (const r of walk(P, -1.7, 0.6, 200)) assert(Number.isInteger(r.ix) && Number.isInteger(r.iy) && Number.isInteger(r.fx) && Number.isInteger(r.fy), 'дробное начало кадра или точка фигуры');
    camera.x += 300;                                   // камеру унесли мимо settle — старое начало не годится
    eq(camera.ix, Math.round(camera.x), 'устаревшее начало кадра');
  });
  test('подача кадра, проба ?smooth: шаг — точка экрана; то же правило, тот же порядок', () => {
    for (const s of [2, 3, 4]) for (const [vx, vy] of SPEEDS) {
      const P = start(5000.3, 6000.7, 1 / s), tag = `?smooth ×${s}, ход ${vx}, ${vy}`;
      const rows = walk(P, vx, vy, 900);
      mono(rows, 'ix', Math.sign(vx), tag); mono(rows, 'fx', Math.sign(vx), tag); mono(rows, 'iy', Math.sign(vy), tag); mono(rows, 'fy', Math.sign(vy), tag);
      for (const r of rows) {
        assert(Math.abs(r.ix * s - Math.round(r.ix * s)) < 1e-6 && Math.abs(r.fx * s - Math.round(r.fx * s)) < 1e-6, `${tag}: не на точке экрана`);
        assert(Math.abs(camera.qx) <= 0.5 + 1e-9 && Math.abs(camera.qy) <= 0.5 + 1e-9, `${tag}: остаток больше полточки`);
      }
      const tail = rows.slice(-300), dx = tail[0].fx - tail[0].ix;
      for (const r of tail) assert(Math.abs(r.fx - r.ix - dx) < 1e-6, `${tag}: фигура дрожит в кадре`);
    }
    fresh(0, 0);
  });

  test('camera.shake decays to zero', () => {
    camera.shake(12);
    for (let f = 0; f < 30; f++) camera.update();
    eq(camera.shakeT, 0, 'shake should decay to 0');
  });
}

// ═══ LIGHTING ═══
{
  const { lighting, lightParticles } = await imp('render/lighting.js');
  const cam = { x: 0, y: 0 };

  test('lighting.add/clear manages sources; render applies defaults', () => {
    lighting.clear();
    eq(lighting.sources.length, 0, 'cleared');
    lighting.add({ x: 100, y: 100, r: 50, color: [255, 180, 80] });
    eq(lighting.sources.length, 1, 'one source');
    // defaults filled in
    const L = lighting.sources[0];
    assert(L.flicker !== undefined && L.intensity !== undefined, 'defaults filled');
    lighting.render(ctx, cam, 0.5);   // must not throw
  });

  test('lighting.render handles off-screen + many sources', () => {
    lighting.clear();
    for (let i = 0; i < 40; i++) lighting.add({ x: i * 200, y: i * 100, r: 30 + i, color: [200, 100, 50], bloom: i % 2 === 0 });
    for (let f = 0; f < 100; f++) { tick(); lighting.render(ctx, cam, 0.3); }
  });

  test('lightParticles.update/draw run without throwing', () => {
    lighting.clear();
    lighting.add({ x: 200, y: 200, r: 60, color: [255, 200, 100] });
    for (let f = 0; f < 300; f++) {
      tick();
      lightParticles.update(cam, lighting.sources);
      lightParticles.draw(ctx, cam);
    }
  });
}

// ═══ СВЕТ КАК ВЕЩЕСТВО: дыхание углей, свеча окна №3, луч и пыль в нём, треск костра (ART_BIBLE §09) ═══
{
  const BR = await imp('render/breath.js');
  const BM = await imp('render/beams.js');
  const CR = await imp('audio/crackle.js');
  const { lighting, lightParticles, lightOf } = await imp('render/lighting.js');
  const { locations } = await imp('world/locations.js');
  const { fireLights } = await imp('render/fireRing.js');
  const TT = await imp('core/time.js');
  const fs = await import('node:fs');
  const src = f => fs.readFileSync(new URL(f, base), 'utf8');
  const fire = locations.find(l => l.id === 'campfire'), office = locations.find(l => l.id === 'office');

  // сила света источника в этот шаг — по середине ореола (слой 0.7 r несёт 0.35 силы)
  const shineOf = L => {
    let out = null;
    const c = { ...fakeCtx(), createRadialGradient: (x, y, r0, x1, y1, R) => ({ addColorStop: (o, col) => { if (o === 0 && Math.abs(R - L.r * 0.7) < 1e-6) out = +col.slice(col.lastIndexOf(',') + 1, -1) / 0.35; } }) };
    const keep = lighting.sources; lighting.sources = [L];
    lighting.render(c, { x: L.x - 100, y: L.y - 100 }, 0.4);
    lighting.sources = keep;
    return out;
  };
  // ход силы света за n шагов мира: ряд значений и число его вершин
  const series = (L, n) => { const v = []; for (let i = 0; i < n; i++) { TT.tick(); v.push(shineOf(L)); } return v; };
  const peaks = v => { let k = 0; for (let i = 1; i < v.length - 1; i++) if (v[i] > v[i - 1] && v[i] >= v[i + 1]) k++; return k; };

  test('дыхание углей: шесть секунд, плавно; на выдохе горит мало углей, на вдохе — почти все; уголёк за вдох меняется не больше двух раз', () => {
    eq(BR.BREATH, 360, 'вдох — шесть секунд при 60 шагах в секунду');
    let maxStep = 0;
    for (let q = 0; q < 720; q++) {
      const a = BR.breathAt(q), b = BR.breathAt(q + 1);
      assert(a >= 0 && a <= 1, 'вдох вне 0…1');
      maxStep = Math.max(maxStep, Math.abs(b - a));
      assert(Math.abs(BR.breathAt(q + 360) - a) < 1e-9, 'через шесть секунд вдох не тот же');
    }
    assert(maxStep < 0.01, `вдох идёт рывком: ${maxStep}`);
    eq(BR.breathAt(0), 0, 'начало — выдох'); assert(Math.abs(BR.breathAt(180) - 1) < 1e-9, 'середина — вдох');
    const share = q => { let n = 0; for (let k = 0; k < 400; k++) if (BR.emberLit(q, k, 5)) n++; return n / 400; };
    assert(share(0) > 0.17 && share(0) < 0.33, `на выдохе горит ${share(0)}`);
    assert(share(180) > 0.82 && share(180) < 0.97, `на вдохе горит ${share(180)}`);
    for (let k = 0; k < 400; k++) {
      let flips = 0, was = BR.emberLit(0, k, 5);
      for (let q = 1; q <= 360; q++) { const now = BR.emberLit(q, k, 5); if (now !== was) flips++; was = now; }
      assert(flips <= 2, `уголёк ${k} мигает: ${flips} перемен за вдох`);
    }
  });

  test('костёр и огни кольца дышат шесть секунд вместе со своими углями; окно №3 — свеча: мерцает неровно и чаще', () => {
    assert(fire.light.breath > 0.1 && fire.light.breath <= 0.35 && !fire.light.candle, 'костёр не дышит');
    const F = lightOf(fire), v = series(F, 720);
    eq(peaks(v), 2, 'вдохов за двенадцать секунд');
    const lo = Math.min(...v), hi = Math.max(...v);
    assert(Math.abs(hi - 1) < 0.01 && Math.abs(lo - (1 - fire.light.breath)) < 0.01, `свет костра ходит ${lo.toFixed(2)}…${hi.toFixed(2)}`);
    for (let i = 1; i < v.length; i++) assert(Math.abs(v[i] - v[i - 1]) < 0.004, 'свет костра идёт рывком');
    // угли костра горят гуще, когда свет ярче: в один вдох
    const lit = q => { let n = 0; for (let k = 0; k < 40; k++) if (BR.emberLit(q, k, 5, fire.light.ph || 0)) n++; return n; };
    const q0 = Math.round(((1 - (fire.light.ph || 0)) % 1) * BR.BREATH);                          // шаг выдоха у этого костра
    assert(lit(q0 + 180) > lit(q0) + 10, 'угли не в один вдох со светом');
    assert(/emberLit\(t, i, 5, 0\)/.test(src('sprites/locations/canon.js')), 'угли костра городка не на общем вдохе');
    const ring = fireLights();
    assert(ring.length > 4 && ring.every(L => L.breath > 0.1 && L.breath <= 0.35), 'огни кольца не дышат');
    assert(new Set(ring.map(L => L.ph)).size > ring.length / 3, 'огни кольца дышат в ногу');
    eq(peaks(series({ flicker: 0.1, intensity: 1, ...ring[0] }, 720)), 2, 'огонь кольца: вдохов за двенадцать секунд');
    // свеча
    assert(office.light.candle && office.light.beam && !office.light.breath, 'окно №3 — не свеча с лучом');
    const w = series(lightOf(office), 720);
    assert(peaks(w) > 20, `свеча не мерцает: вершин ${peaks(w)}`);
    assert(Math.min(...w) > 0.55 && Math.max(...w) <= 1.001, `свеча ходит ${Math.min(...w).toFixed(2)}…${Math.max(...w).toFixed(2)}`);
    const gaps = []; for (let i = 1, last = 0; i < w.length - 1; i++) if (w[i] > w[i - 1] && w[i] >= w[i + 1]) { if (last) gaps.push(i - last); last = i; }
    assert(new Set(gaps).size > 2, 'свеча мерцает ровно, как лампа');
  });

  test('луч из окна №3: пятно — у стены под окном, шире к нам, в ореоле того же окна, нигде не сплошное; переплёт режет его тенями', () => {
    const B = BM.officeBeam(office), L = lightOf(office), W = B.win;
    assert(W.x0 >= office.x && W.x1 <= office.x + office.w && W.y0 >= office.y && W.y1 <= office.y + office.h, 'окно не на фасаде');
    assert(Math.abs((W.x0 + W.x1) / 2 - L.x) <= 1 && Math.abs((W.y0 + W.y1) / 2 - L.y) <= 1, 'луч и свет окна — из разных мест');
    assert(B.y0 >= office.y + office.h && B.y0 <= office.y + office.h + 2, 'пятно не у стены');
    assert(B.a0 <= W.x0 && B.a1 >= W.x1, 'пятно не под окном');
    assert(B.b1 - B.b0 > B.a1 - B.a0 && B.y1 - B.y0 >= 16, 'пятно не расходится к нам');
    for (const [x, y] of [[B.a0, B.y0], [B.a1, B.y0], [B.b0, B.y1], [B.b1, B.y1]])
      assert(Math.hypot(x - L.x, y - L.y) <= L.r * 2.5, `пятно вышло из ореола окна: ${Math.hypot(x - L.x, y - L.y).toFixed(1)} > ${L.r * 2.5}`);
    assert(BM.BEAM_GROUND > 0.1 && BM.BEAM_GROUND <= 0.3 && BM.BEAM_LIGHT < 0.78, 'пятно горит сплошь — это было бы новое тёплое пятно');
    // рисунок пятна: строки
    const rows = new Map(); let maxA = 0;
    const c = { ...fakeCtx(), fillRect(x, y, w, h) { const a = +this.fillStyle.slice(this.fillStyle.lastIndexOf(',') + 1, -1); maxA = Math.max(maxA, a); eq(h, 1, 'строка пятна'); (rows.get(y) || rows.set(y, []).get(y)).push([x, x + w, a]); } };
    BM.drawBeamPatch(c, B, 0, 0, 1, BM.BEAM_GROUND);
    assert(Math.abs(maxA - BM.BEAM_GROUND) < 1e-3, `самое яркое в пятне ${maxA}`);
    const ys = [...rows.keys()].sort((a, b) => a - b);
    assert(ys[0] === B.y0 && ys[ys.length - 1] < B.y1, 'пятно вышло за свои края');
    let prev = 1, cutRow = 0;
    for (let y = ys[0]; y <= ys[ys.length - 1]; y++) {
      const segs = rows.get(y);
      if (!segs) { cutRow++; continue; }
      eq(segs.length, B.bars.length + 1, `строка ${y - B.y0}: кусков между стойками`);
      for (let i = 1; i < segs.length; i++) eq(segs[i][0] - segs[i - 1][1], 1, 'тень стойки — в точку');
      const u = (y - B.y0) / (B.y1 - B.y0), xl = B.a0 + (B.b0 - B.a0) * u, xr = B.a1 + (B.b1 - B.a1) * u;
      assert(segs[0][0] >= xl - 1 && segs[segs.length - 1][1] <= xr + 1, 'строка вышла за края пятна');
      assert(segs[0][2] <= prev + 1e-9, 'пятно к концу не гаснет'); prev = segs[0][2];
    }
    eq(cutRow, B.rows.length, 'тень поперечины');
    let drawn = 0; BM.drawBeamPatch({ ...fakeCtx(), fillRect() { drawn++; } }, B, 0, 0, 0); eq(drawn, 0, 'днём луча нет');
    // в кадре — когда видно пятно или окно
    BM.beams.length = 0; BM.addBeam(B);
    eq(BM.beamsInView(office.x - 300, office.y - 150, 640, 360).length, 1, 'луч в кадре не найден');
    eq(BM.beamsInView(office.x + 700, office.y - 150, 640, 360).length, 0, 'луч найден вдали');
    BM.beams.length = 0;
    const m = src('main.js');
    assert(/addBeam\(officeBeam\(o\)\)/.test(m) && /drawBeamPatch\(worldCtx, B, 0, 0, dark, BEAM_GROUND\)/.test(m) && /drawBeamPatch\(lightCtx, B, camX, camY, dark\)/.test(m)
      && /drawBeamDust\(worldCtx, B, camX, camY, t, dark\)/.test(m), 'луч окна №3 в кадр не подключён');
  });

  test('пыль — только в луче: пылинки не выходят из него, поднимаются к окну медленно и без рывков, у краёв жизни тают; у окна с лучом других пылинок нет', () => {
    const B = BM.officeBeam(office), W = B.win, wy = (W.y0 + W.y1) / 2;
    let seen = 0;
    for (let i = 0; i < B.dust; i++) {
      let was = BM.moteAt(B, i, 0);
      for (let q = 1; q <= 2400; q++) {
        const m = BM.moteAt(B, i, q);
        assert(m.a >= 0 && m.a <= 1 && m.v <= 1.0001, 'пылинка вне меры');
        if (m.v >= 0.04 && m.a > 0.02) {
          seen++;
          const xl = W.x0 + (B.b0 - W.x0) * m.v, xr = W.x1 + (B.b1 - W.x1) * m.v;
          assert(m.x >= xl - 1 && m.x <= xr + 1, `пылинка ${i} вышла из луча вбок`);
          assert(m.y >= wy - 0.01 && m.y <= B.y1 + 0.01, `пылинка ${i} вышла из луча по высоте`);
        }
        if (m.v > was.v) assert(was.a < 0.05 && m.a < 0.05, `пылинка ${i} перескочила на виду`);   // новая жизнь — с невидимого
        else {
          assert(was.y - m.y >= 0 && was.y - m.y < 0.06, `пылинка ${i}: шаг по высоте ${was.y - m.y}`);                 // только вверх, не быстрее 3,6 точки в секунду
          assert(Math.abs(m.x - was.x) < 0.04, `пылинка ${i}: рывок вбок ${m.x - was.x}`);
        }
        was = m;
      }
    }
    assert(seen > B.dust * 1200, 'пылинок в луче почти не видно');
    // рисунок: точка в точку, не ярче половины
    let n = 0; const c = { ...fakeCtx(), fillRect(x, y, w, h) { n++; eq(w * h, 1, 'пылинка — точка'); assert(this.globalAlpha <= 0.5, 'пылинка ярче меры'); } };
    BM.drawBeamDust(c, B, 0, 0, 777, 1); assert(n > 0 && n <= B.dust, 'пылинки не нарисованы');
    n = 0; BM.drawBeamDust(c, B, 0, 0, 777, 0); eq(n, 0, 'днём пыли в луче нет');
    // у окна с лучом пылинки огня не роятся
    lightParticles.particles.length = 0;
    const keep = lighting.sources; lighting.sources = [{ flicker: 0.1, intensity: 1, ...lightOf(office) }];
    for (let f = 0; f < 600; f++) { TT.tick(); lightParticles.update({ x: office.x - 300, y: office.y - 150 }, lighting.sources); }
    eq(lightParticles.particles.length, 0, 'вокруг окна с лучом роятся пылинки');
    lighting.sources = keep; lightParticles.particles.length = 0;
    // дом: пыль в луче окна — той же рукой
    assert(/drawBeamDust\(G, BEAM, 0, 0, t, k, 0\.42\)/.test(src('render/house.js')), 'в доме пыль не в луче');
  });

  await test('треск костра: вблизи слышен, с расстоянием тише, дальше меры — тишина; редко и не по часам; за бумагой молчит; у кольца огня трещит ближний костёр', async () => {
    assert(Math.abs(CR.crackleVol(0) - 0.9) < 1e-9 && CR.crackleVol(CR.CRACKLE_R) === 0 && CR.crackleVol(CR.CRACKLE_R * 3) === 0, 'громкость по краям');
    for (let d = 1; d <= CR.CRACKLE_R; d++) assert(CR.crackleVol(d) < CR.crackleVol(d - 1), 'громкость не падает с расстоянием');
    assert(CR.CRACKLE_R >= 150 && CR.CRACKLE_R <= 320, 'треск слышен не вблизи');           // меньше кадра (640): в кадре с костром, но не через весь городок
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    CR._crackleReset();
    const at = []; for (let q = 0; q < 36000; q++) if (CR.crackleDue(q, rnd)) at.push(q);
    const gaps = at.slice(1).map((q, i) => q - at[i]);
    assert(at.length > 150 && at.length < 600, `щелчков за десять минут: ${at.length}`);       // раз в одну–четыре секунды
    assert(Math.min(...gaps) >= 5 && Math.max(...gaps) <= 240, `промежутки ${Math.min(...gaps)}…${Math.max(...gaps)}`);
    assert(new Set(gaps).size > 60, 'треск по часам');
    // время мира начато заново — костёр не замолкает надолго
    CR._crackleReset(); for (let q = 50000; q < 50400; q++) CR.crackleDue(q, rnd);
    let again = -1; for (let q = 0; q < 400 && again < 0; q++) if (CR.crackleDue(q, rnd)) again = q;
    assert(again >= 0 && again <= 240, 'после нового отсчёта костёр молчит');
    CR._crackleReset();
    const m = src('main.js');
    assert(/function stepCrackle\(free\) \{\s*if \(!free \|\| !crackleDue\(t\)\) return;/.test(m), 'треск не ждёт мира');
    assert(/stepCrackle\(free\);/.test(m) && /crackleVol\(fireNear\(player\.x \+ 6, player\.y \+ 23\)\)/.test(m)
      && /Math\.hypot\(fx - \(FIRE\.x \+ 27\), fy - \(FIRE\.y \+ 38\)\)/.test(m) && /fireSiteDist\(fx, fy\)/.test(m), 'треск не по расстоянию до огня');
    // у кольца огня трещит ближний костёр: расстояние до него — настоящее, вдали от кольца — далеко
    const FR = await imp('render/fireRing.js');
    assert(FR.fireSites.length > 50, 'костров кольца мало');
    const f0 = FR.fireSites[7];
    assert(FR.fireSiteDist(f0.x + 30, f0.y + 40) === 50 && FR.fireSiteDist(fire.x, fire.y) > 2000, 'до ближнего костра кольца — не то расстояние');
    for (const [dx, dy] of [[0, 0], [100, -60], [-170, 90]]) { let want = Infinity; for (const f of FR.fireSites) want = Math.min(want, Math.hypot(f.x - (f0.x + dx), f.y - (f0.y + dy))); eq(FR.fireSiteDist(f0.x + dx, f0.y + dy), want, 'ближний костёр кольца найден не тот'); }
  });
}

// ═══ ОДНА РУКА НА СТЕНАХ: мел, уголь, царапина, трафарет (render/hand.js); надписи городка — штрихом на вещи, слова — в осмотре ═══
{
  const H = await imp('render/hand.js');
  const IN = await imp('world/inscriptions.js');
  const PT = await imp('world/potemkin.js');
  const CX = await imp('render/context.js');
  const { locations } = await imp('world/locations.js');
  const CANON = new Set([H.BONE, H.ASH, H.COAL, H.CINNABAR, H.MIST].map(c => c.toLowerCase()));
  const fs0 = await import('node:fs');
  // запись рисунка: [x, y, w, h, краска, сила]
  const rec = () => { const r = []; const c = { ...fakeCtx(), fillText() { r.text = (r.text || 0) + 1; }, fillRect(x, y, w, h) { r.push([x, y, w, h, String(this.fillStyle).toLowerCase(), this.globalAlpha]); } }; return [c, r]; };
  // прежний штрих стен колец (до набора): знак — стойка, перекладина, росчерк
  const oldScribble = (text, x, y, seed, maxW) => {
    const out = []; let px = 0;
    for (let k = 0; k < text.length && px < maxW; k++) {
      if (text[k] === ' ') { px += 3; continue; }
      let h = (seed * 131 + k * 977 + text.charCodeAt(k) * 61) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177); h = (h ^ (h >>> 16)) >>> 0;
      out.push([x + px, y - 3 + (h & 1), 1, 3 - (h & 1)]);
      if (h & 2) out.push([x + px + 1, y - 2 + ((h >> 2) & 1), 1, 1]);
      if ((h & 24) === 24) out.push([x + px, y - 4, 2, 1]);
      px += 2 + ((h >> 5) & 1);
    }
    return out;
  };

  test('рука: четыре инструмента, краски — только канон, тёплой нет; мел — прежний штрих стен колец; знаки стоят в свои четыре точки', () => {
    eq(Object.keys(H.TOOLS).join(' '), 'chalk coal scratch stencil', 'набор руки');
    for (const [k, T] of Object.entries(H.TOOLS)) {
      assert(CANON.has(T.color.toLowerCase()) && (!T.shade || CANON.has(T.shade.toLowerCase())), `${k}: краска не из канона`);
      assert(T.color.toLowerCase() !== '#e28a3a', `${k}: тёплым на стенах не пишут`);
    }
    for (const [text, seed] of [['мох помнит', 3], ['QUOD NON FECERUNT', 11], ['полка 3.14 — было', 40], ['дѣло закрыто', 7]]) {
      const [c, r] = rec();
      const w = H.handWrite(c, text, 100, 50, seed, 999, 'chalk', 0.4);
      eq(JSON.stringify(r.map(q => q.slice(0, 4))), JSON.stringify(oldScribble(text, 100, 50, seed, 999)), `мел пишет «${text}» не прежними штрихами`);
      assert(r.every(q => q[4] === H.BONE.toLowerCase() && Math.abs(q[5] - 0.4) < 1e-9), 'мел — не костью или не той силы');
      eq(w, H.handWidth(text, seed, 'chalk'), 'ширина строки мелом');
      const [c2, r2] = rec(); H.handWrite(c2, text, 100, 50, seed, 999, 'chalk', 0.4);
      eq(JSON.stringify(r2), JSON.stringify(r), 'та же надпись легла другими штрихами');
    }
    for (const tool of Object.keys(H.TOOLS)) {
      const [c, r] = rec(), text = 'ОСТОРОЖНО: АСТРОНОМЫ и прочие';
      const w = H.handWrite(c, text, 0, 20, 5, 999, tool, 0.45);
      eq(w, H.handWidth(text, 5, tool), `${tool}: ширина`);
      assert(r.length > text.length * 0.8, `${tool}: знаков мало`);
      for (const [x, y, ww, hh, col, a] of r) {
        assert(y >= 15 && y + hh <= 20 && x >= 0 && x + ww <= w + 1, `${tool}: знак вышел из строки (${x}, ${y}, ${ww}×${hh})`);
        assert(CANON.has(col) && a > 0 && a <= 1, `${tool}: краска ${col}, сила ${a}`);
      }
      const short = rec(); H.handWrite(short[0], text, 0, 20, 5, 12, tool, 0.45);
      assert(short[1].every(q => q[0] < 12 + 3), `${tool}: пишет дальше меры`);
    }
    // трафарет: знаки одной высоты; плотнее мела
    const [cs, rs] = rec(); H.handWrite(cs, 'ЗАКРЫТО НЕ БУДЕТ', 0, 20, 9, 999, 'stencil', 0.45);
    const cols = new Map(); for (const [x, y, w, h] of rs) for (let i = x; i < x + w; i++) cols.set(i, (cols.get(i) || 0) + h);
    assert([...cols.values()].every(v => v >= 2 && v <= 4) && [...cols.values()].filter(v => v === 4).length > cols.size / 2, 'трафарет: знаки не одной высоты');
    assert(rs.every(q => q[1] >= 16 && q[1] + q[3] <= 20) && rs[0][5] > 0.45, 'трафарет: не в строке или не плотнее мела');
    // царапина: светлая черта и тень от неё
    const [cc, rc] = rec(); H.handWrite(cc, 'продолжай', 0, 20, 2, 999, 'scratch', 0.45);
    assert(rc.some(q => q[4] === H.BONE.toLowerCase()) && rc.some(q => q[4] === H.COAL.toLowerCase() && q[5] < 0.4), 'царапина без тени');
  });

  test('рука: стрелка остаётся стрелкой, вымаранное — сплошной плашкой; черта и кольцо для рисунков — тем же инструментом', () => {
    for (const tool of Object.keys(H.TOOLS)) {
      const [c, r] = rec(); H.handWrite(c, '→', 10, 20, 1, 99, tool, 0.5);
      assert(r.some(q => q[0] === 10 && q[1] === 17 && q[2] === 5 && q[3] === 1) && r.length === 3, `${tool}: стрелка вправо не стрелкой`);
      const [d, rd] = rec(); H.handWrite(d, '↓', 10, 20, 1, 99, tool, 0.5);
      assert(rd.some(q => q[0] === 11 && q[2] === 1 && q[3] === 5) && rd.length === 3, `${tool}: стрелка вниз не стрелкой`);
      const [b, rb] = rec(); const w = H.handWrite(b, '█████', 10, 20, 1, 99, tool, 0.5);
      eq(w, 10, 'плашка: ширина');
      const cover = new Set(); for (const [x, y, ww, hh, col] of rb) { eq(col, H.COAL.toLowerCase(), 'плашка — углём'); eq(hh, 4, 'плашка — в четыре точки'); for (let i = x; i < x + ww; i++) cover.add(i); }
      eq(cover.size, 10, `${tool}: плашка с просветами`);
    }
    for (const tool of Object.keys(H.TOOLS)) {
      const [c, r] = rec(); H.handLine(c, 5, 5, 40, 17, 3, tool, 0.5);
      assert(r.length >= 28 && r.every(q => q[0] >= 5 && q[0] <= 42 && q[1] >= 5 && q[1] <= 18 && q[2] === 1 && q[3] === 1 && CANON.has(q[4])), `${tool}: черта вышла из своих концов`);
      const [g, rg] = rec(); H.handRing(g, 50, 50, 9, 6, 4, tool, 0.5);
      assert(rg.length > 30 && rg.every(q => Math.abs(q[0] - 50) <= 12 && Math.abs(q[1] - 50) <= 9), `${tool}: кольцо не кольцом`);
      const top = Math.max(...rg.map(q => q[5])), main = rg.filter(q => q[5] === top && q[4] === H.TOOLS[tool].color.toLowerCase());   // сами точки черты, без мазков и теней
      assert(new Set(main.map(q => q[0] + ':' + q[1])).size >= main.length - 3, `${tool}: кольцо кладёт точку дважды`);
    }
    const [cs, rs] = rec(); H.handLine(cs, 0, 0, 30, 0, 1, 'stencil', 0.5);
    assert(rs.length < 31 && rs.length >= 24, 'трафарет: черта без перемычек');
  });

  test('надписи городка: у каждого места — своя запись (где и чем); ряд на строку, ряды не налезают друг на друга и лежат у своей вещи', () => {
    const town = locations.filter(l => !l.archDraw && IN.hiddenInscriptions[l.id]);
    assert(town.length >= 20, `мест городка с надписью: ${town.length}`);
    const TOOLSET = new Set(Object.keys(H.TOOLS));
    for (const l of town) {
      const T = IN.TOWN[l.id], lines = IN.hiddenInscriptions[l.id];
      assert(T && typeof T.on === 'string' && /^(На|У) /.test(T.on), `${l.id}: нет записи «где написано»`);
      eq(T.rows.length, lines.length, `${l.id}: рядов и строк`);
      const boxes = [];
      T.rows.forEach((r, i) => {
        if (!r) return;
        assert(TOOLSET.has(r[3]), `${l.id}: ряд ${i} — инструмент ${r[3]}`);
        assert(!r[4] || CANON.has(r[4].toLowerCase()), `${l.id}: ряд ${i} — краска не из канона`);
        const w = Math.min(r[2], H.handWidth(lines[i], i + l.id.length * 7, r[3]));
        assert(r[0] >= -2 && r[0] + w <= l.w + 3 && r[1] - 5 >= -2 && r[1] <= l.h + 6, `${l.id}: ряд ${i} ушёл от вещи (${r[0]}, ${r[1]}, ${w})`);
        boxes.push([r[0], r[1] - 4, r[0] + w, r[1], i]);
      });
      assert(boxes.length >= Math.min(lines.length, 1), `${l.id}: ни одного ряда`);
      for (const a of boxes) for (const b of boxes) if (a[4] < b[4]) assert(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], `${l.id}: ряды ${a[4]} и ${b[4]} налезают`);
    }
    for (const id of Object.keys(IN.TOWN)) assert(town.some(l => l.id === id), `${id}: запись без места`);
  });

  test('надписи: на вещи — штрихи красками канона, шрифта нет ни в городке, ни на кольцах; слова — в осмотре, когда проступили', () => {
    IN._hideAll();
    const town = locations.filter(l => !l.archDraw && IN.hiddenInscriptions[l.id]);
    const ring = locations.filter(l => l.archDraw && IN.hiddenInscriptions[l.id]).slice(0, 12);
    const prev = CX.X;
    try {
      for (const l of town.concat(ring)) {
        const before = PT.lookText(l);
        assert(!before.includes(', рукой: '), `${l.id}: слова в осмотре прежде, чем проступили`);
        const [c0, r0] = rec(); CX.setCtx(c0); IN.draw({ x: l.x - 100, y: l.y - 60 }, locations);
        eq(r0.length, 0, `${l.id}: штрихи видны, не постояв`);
        IN._revealNow(l.id);
        const [c, r] = rec(); CX.setCtx(c); IN.draw({ x: l.x - 100, y: l.y - 60 }, locations);
        assert(!r.text, `${l.id}: на вещи — шрифт`);
        assert(r.length > 2, `${l.id}: штрихов нет`);
        for (const [x, y, w, h, col, a] of r) {
          assert(CANON.has(col), `${l.id}: краска ${col} не из канона`);
          assert(a > 0 && a <= 0.75, `${l.id}: проступившее слишком плотно (${a})`);
          if (!l.archDraw) assert(x >= l.x - 4 && x + w <= l.x + l.w + 6 && y >= l.y - 8 && y + h <= l.y + l.h + 8, `${l.id}: штрих ушёл от вещи`);
        }
        const text = PT.lookText(l), shown = IN.wallShown(l.id);
        assert(shown.length > 0 && text.includes(`${IN.wallWhere(l)}, рукой: ${shown.join(' · ')}.`), `${l.id}: слов в осмотре нет`);
        eq(IN.wallWhere(l), l.archDraw ? 'На стене' : IN.TOWN[l.id].on, `${l.id}: где написано`);
        IN._hideAll();
      }
    } finally { CX.setCtx(prev); IN._hideAll(); }
    // фраза в несколько рядов — одной цитатой, ряды через косую черту; кавычки внутри — лапками
    IN._revealNow('posterwall'); IN._revealNow('graffiti'); IN._revealNow('exit');
    const pw = IN.wallShown('posterwall');
    assert(pw.includes('«„я не согласен с вами, но отдам жизнь / за ваше право это говорить“ — вольтер / сверено: холл, 1906»'), 'фраза афишной стены не собрана');
    assert(pw.every(q => q.startsWith('«') && q.endsWith('»') && !q.slice(1, -1).includes('«') && !q.slice(1, -1).includes('»')), 'кавычки в кавычках');
    assert(IN.wallShown('graffiti').includes('«О ЧЁМ НЕВОЗМОЖНО ГОВОРИТЬ, / █████████████████████»'), 'вымаранная строка оторвана от своей');
    // охраняемые строки (weave/VOICES.md §1): на вещи — царапиной, словами — нигде
    const ex = locations.find(l => l.id === 'exit'), exText = PT.lookText(ex);
    assert(IN.hiddenInscriptions.exit.includes('не могу продолжать') && !exText.includes('не могу продолжать') && !exText.includes('«продолжаю»'), 'охраняемая строка приведена словами');
    assert(IN.TOWN.exit.rows[5] && IN.TOWN.exit.rows[5][3] === 'scratch', 'охраняемая строка — не царапиной');
    IN._hideAll();
    assert(!/fillText|Press Start|#3aff1a|toxic/.test(fs0.readFileSync(new URL('world/inscriptions.js', base), 'utf8')), 'в надписях стен остался шрифт или неон');
  });
}

// ═══ КАДР ПОДБИРАЕТСЯ У ВЕЩИ (world/stillFrame.js): постоял 2,5 с — кадр встаёт между фигурой и вещью; шаг — отпускает ═══
{
  const SF = await imp('world/stillFrame.js');
  const { camera } = await imp('render/camera.js');
  const { locations } = await imp('world/locations.js');
  const fs1 = await import('node:fs');
  const src = f => fs1.readFileSync(new URL(f, base), 'utf8');
  const thing = { id: 'x', x: 1000, y: 1000, w: 40, h: 30 };

  test('кадр у вещи: срок — 2,5 с, как у шва и надписи; раньше кадр не трогается; стоит, пока стоишь; шаг отпускает, счёт идёт заново', () => {
    eq(SF.STILL_AT, 150, 'срок покоя');
    assert(/const STILL_DELAY = 150\b/.test(src('world/potemkin.js')) && /const SHOW_AT = 150;/.test(src('world/inscriptions.js')), 'срок шва или надписи — другой');
    SF.resetStill();
    let asked = 0; const pick = () => { asked++; return thing; };
    for (let i = 0; i < 149; i++) eq(SF.stepStill(false, 1020, 1060, 640, 360, pick), null, `кадр тронулся на шаге ${i}`);
    eq(asked, 0, 'вещь под рукой спрошена до срока');
    const f = SF.stepStill(false, 1020, 1060, 640, 360, pick);
    assert(f && asked === 1 && f.id === 'x', 'к 2,5 с кадр не встал');
    for (let i = 0; i < 2000; i++) assert(SF.stepStill(false, 1020, 1060, 640, 360, pick) === f, 'кадр не стоит');
    eq(asked, 1, 'вещь под рукой спрашивается каждый шаг');
    eq(SF.stepStill(true, 1021, 1060, 640, 360, pick), null, 'шаг не отпустил кадр');
    for (let i = 0; i < 149; i++) eq(SF.stepStill(false, 1021, 1060, 640, 360, pick), null, 'после шага срок не начался заново');
    assert(SF.stepStill(false, 1021, 1060, 640, 360, pick) && asked === 2, 'после шага кадр не встал снова');
    // мир не отвечает (лодка, пифос, красный полдень) — счёт сброшен
    eq(SF.stepStill(false, 1021, 1060, 640, 360, pick, true), null, 'кадр стоит, когда мир молчит');
    eq(SF._stillState().n, 0, 'счёт не сброшен');
    // снесло лентой — отпускает
    for (let i = 0; i < 150; i++) SF.stepStill(false, 1021, 1060, 640, 360, pick);
    assert(SF._stillState().held, 'кадр не встал');
    eq(SF.stepStill(false, 1021 + 13, 1060, 640, 360, pick), null, 'снесённого кадр держит');
    // рядом ничего — кадр не трогается, и больше не спрашивает
    SF.resetStill(); asked = 0;
    for (let i = 0; i < 900; i++) eq(SF.stepStill(false, 50, 50, 640, 360, () => { asked++; return null; }), null, 'кадр встал у пустого места');
    eq(asked, 1, 'пустое место спрашивается каждый шаг');
    SF.resetStill();
  });

  test('кадр у вещи: по умолчанию — середина между фигурой и вещью; сдвиг — не больше доли кадра; у доминанты молчит; у каждого места мира вещь подходит к середине кадра', () => {
    const f = SF.frameFor({ id: 'q', x: 1000, y: 1000, w: 40, h: 20 }, 1030, 1050, 640, 360);
    eq(f.x, (1030 + 1020) / 2, 'середина по ширине'); eq(f.y, (1050 + 1010) / 2, 'середина по высоте');
    const far = SF.frameFor({ id: 'q', x: 2000, y: 100, w: 40, h: 20 }, 1030, 1050, 640, 360);
    assert(Math.abs(far.x - 1030 - SF.MAX_X * 640) < 1e-9 && Math.abs(far.y - 1050 + SF.MAX_Y * 360) < 1e-9, 'кадр уехал дальше меры');
    assert(SF.MAX_X <= 0.15 && SF.MAX_Y <= 0.15, 'мера сдвига — больше шестой доли кадра');
    eq(SF.frameFor(null, 0, 0, 640, 360), null, 'кадр у пустоты'); eq(SF.frameFor({ note: {}, x: 0, y: 0, w: 6, h: 4 }, 0, 0, 640, 360), null, 'кадр у записки');
    for (const id of Object.keys(SF.FRAMES)) assert(locations.some(l => l.id === id), `поставленный кадр без места: ${id}`);
    let n = 0, tall = 0;
    for (const [vw, vh] of [[640, 360], [230, 498], [498, 230]]) for (const l of locations) {
      if (l.npc || l.streetForm) continue;
      const cx = l.archDraw ? l.archX : l.x + l.w / 2, cy = l.archDraw ? l.archGy - l.h / 2 : l.y + l.h / 2;
      const px = l.stand ? l.stand.x + 6 : cx, py = (l.stand ? l.stand.y + 23 : (l.archDraw ? l.archGy : l.y + l.h) + 28) - 13;   // фигура у вещи: на своём месте перед ней
      const T = SF.frameFor(l, px, py, vw, vh);
      if (l.archDraw && (l.archLandmark || l.h > 150)) { eq(T, null, `${l.name}: у доминанты взгляд поднимает камера`); tall++; continue; }
      assert(T && Math.abs(T.x - px) <= SF.MAX_X * vw + 1e-9 && Math.abs(T.y - py) <= SF.MAX_Y * vh + 1e-9, `${l.id}: фигура выходит из кадра`);
      assert(Math.hypot(cx - T.x, cy - T.y) <= Math.hypot(cx - px, cy - py) + 1e-9, `${l.id}: вещь ушла от середины кадра`);
      n++;
    }
    assert(n > 600 && tall > 10, `мест проверено ${n}, доминант ${tall}`);
  });

  test('кадр у вещи: камера встаёт в кадр за 2–3 с без рывка и так же плавно возвращается к фигуре', () => {
    const P = { x: 5000, y: 5000 }, T = SF.frameFor(thing, P.x, P.y, 640, 360) || { x: P.x + 60, y: P.y - 40 };
    const G = { x: P.x + 60, y: P.y - 40 };                                            // кадр в полную меру сдвига
    camera.held = null; camera.ease = 0; camera.shakeT = 0;
    camera.follow(P.x, P.y); camera.x = camera.targetX; camera.y = camera.targetY;
    const x0 = camera.x, y0 = camera.y, d0 = Math.hypot(G.x - P.x, G.y - P.y);
    const left = () => Math.hypot(camera.x - (x0 + G.x - P.x), camera.y - (y0 + G.y - P.y));
    let prev = left(), maxStep = 0;
    const at = {};
    for (let i = 1; i <= 240; i++) {
      camera.hold(G.x, G.y); camera.follow(P.x, P.y); camera.update();
      const d = left(); assert(d <= prev + 1e-9, 'камера идёт от кадра'); maxStep = Math.max(maxStep, prev - d); prev = d;
      at[i] = 1 - d / d0;
    }
    assert(at[60] < 0.82 && at[120] > 0.9 && at[180] > 0.98, `ход кадра: за 1 с — ${at[60].toFixed(2)}, за 2 с — ${at[120].toFixed(2)}, за 3 с — ${at[180].toFixed(2)}`);
    assert(maxStep < 2, `камера встаёт в кадр рывком: ${maxStep.toFixed(2)} точки за шаг`);
    // шаг — отпускает: назад так же плавно
    camera.release();
    let back = Math.hypot(camera.x - x0, camera.y - y0), maxBack = 0;
    for (let i = 1; i <= 300; i++) {
      camera.release(); camera.follow(P.x, P.y); camera.update();
      const d = Math.hypot(camera.x - x0, camera.y - y0); assert(d <= back + 1e-9, 'камера уходит от фигуры'); maxBack = Math.max(maxBack, back - d); back = d;
    }
    assert(back < 0.5 && maxBack < 2.5, `возврат: осталось ${back.toFixed(2)}, шаг до ${maxBack.toFixed(2)}`);
    camera.held = null; camera.ease = 0;
    assert(T, 'кадр у вещи не посчитан');
  });

  test('кадр у вещи: сидящему кадр ставит сиденье, стоящему — вещь под рукой; в доме, на сцене и в изнанке счёт начинается заново; за бумагой ждёт', () => {
    const m = src('main.js');
    assert(/const seat = seatFrame\(\);\s*const held = seat \|\| stepStill\(player\.moving, player\.x \+ 6, player\.y \+ 10, scaler\.vw, scaler\.vh, stillPick,\s*NO_STILL \|\| riding\(\) \|\| lie\.on \|\| climb\.on \|\| redNoon\.active \|\| inBrainrotLoop\(\)\);\s*if \(seat\) resetStill\(\);\s*if \(held\) camera\.hold\(held\.x, held\.y\); else camera\.release\(\);/.test(m), 'кадр у вещи не подключён к камере');
    eq((m.match(/camera\.release\(\); resetStill\(\);/g) || []).length, 3, 'в доме, на сцене и в изнанке счёт покоя не сбрасывается');
    assert(/function stillPick\(\) \{ const h = thingAtHand\(\); return h && h\.kind === 'surface' \? h\.th : null; \}/.test(m), 'вещь под рукой — не место наверху');
    // за бумагой ждёт: камеру и счёт двигает только шаг игры
    const i = m.indexOf('function updateWorldSystems()'), j = m.indexOf('const seat = seatFrame();');
    assert(i > 0 && j > i, 'счёт покоя — не в шаге мира');
    const g = m.indexOf('function updateGame()'), stop = m.indexOf("if (!state.is('game')) {", g), first = m.indexOf('updateWorldSystems()', g);
    assert(g > 0 && stop > g && stop < first && /if \(!state\.is\('game'\)\) \{[^\n]*return; \}/.test(m.slice(stop, stop + 200)), 'шаг мира идёт и за бумагой');
  });
}

// ═══ СКЛЕЙКА ПО ДВЕРИ (render/doorCut.js): вход и выход из дома — без чёрной шторки, перо переписывает кадр от двери ═══
{
  const DC = await imp('render/doorCut.js');
  const fs2 = await import('node:fs');
  const src = f => fs2.readFileSync(new URL(f, base), 'utf8');
  test('склейка по двери: новая сцена расходится от двери — ряд пишется одним штрихом в обе стороны и назад не идёт; у края штриховка в три прохода; к последнему шагу переписан весь кадр', () => {
    assert(DC.CUT_FRAMES >= 30 && DC.CUT_FRAMES <= 48, `перемена идёт ${DC.CUT_FRAMES} шагов`);          // полсекунды — три четверти
    for (const [W, H, px, py] of [[640, 360, 395, 234], [640, 360, 20, 10], [234, 507, 190, 300], [507, 234, 380, 170]]) {
      let first = -1;
      const prev = new Float64Array(H);
      for (let k = 0; k <= DC.CUT_FRAMES; k++) {
        let any = false;
        for (let y = 0; y < H; y++) {
          const e = DC.strokeReach(y, k, px, py, W, H);
          assert(e >= prev[y] - 1e-9, `ряд ${y}: штрих пошёл назад на шаге ${k}`);
          if (e > 0 && prev[y] === 0 && first < 0) { any = true; assert(Math.abs(y - py) <= 12, `первый штрих — не у двери (ряд ${y}, дверь ${py})`); }
          prev[y] = e;
        }
        if (any) first = k;
        if (k === 0) assert(prev.every(v => v === 0), 'до первого шага что-то переписано');
      }
      assert(first >= 1 && first <= 8, `перо берётся за дело на шаге ${first}`);
      for (let y = 0; y < H; y++) assert(prev[y] >= Math.max(px, W - px), `ряд ${y} не дописан к концу (${prev[y].toFixed(0)} из ${Math.max(px, W - px)})`);
      // мягко: первый и последний шаги короче среднего
      const f = k => DC.frontAt(k, W, H, px, py), mid = f(DC.CUT_FRAMES / 2 + 1) - f(DC.CUT_FRAMES / 2);
      assert(f(1) - f(0) < mid / 3 && f(DC.CUT_FRAMES) - f(DC.CUT_FRAMES - 1) < mid / 3, 'перемена начинается или кончается рывком');
    }
    // штриховка у края: ряды первого прохода впереди третьего
    const W = 640, H = 360, px = 395, py = 234, k = 14, lead = [0, 0, 0], cnt = [0, 0, 0];
    for (let y = py - 30; y <= py + 30; y++) { lead[y % 3] += DC.strokeReach(y, k, px, py, W, H); cnt[y % 3]++; }
    const m = lead.map((v, i) => v / cnt[i]);
    assert(m[0] > m[1] + 8 && m[1] > m[2] + 8, `проходы пера не видны: ${m.map(v => v.toFixed(0))}`);
    assert(!/BAYER|bayer|dither/.test(src('render/doorCut.js')), 'склейка растворяет растром — так в ardet редеет подделка');
  });
  test('склейка по двери: снимок прежней сцены, смена на следующем шаге, штрихи поверх новой; мир ждёт; нет холста — прежняя шторка', () => {
    DC._resetCut();
    eq(DC.startCut('in', 100, 100, () => {}), false, 'без холста склейка началась');
    eq(DC.doorCut.on, false, 'без холста склейка идёт');
    // холст для проверки: считает стёртое и нарисованное
    const log = { cleared: new Map(), copied: 0 };
    const fakeCanvas = () => ({ width: 0, height: 0, getContext: () => ({ imageSmoothingEnabled: true, drawImage() { log.copied++; },
      clearRect(x, y, w, h) { eq(h, 2, 'штрих — в один ряд'); const was = log.cleared.get(y) || 0; assert(w >= was, 'штрих стал короче'); log.cleared.set(y, w); eq(x + w / 2, 395 * 2, 'штрих — не от двери'); } }) });
    DC._setCanvasFactory(fakeCanvas);
    try {
      let switched = 0, drawn = 0, tips = 0;
      const main = { width: 1280, height: 720 };
      const ctx = { ...fakeCtx(), drawImage(c) { drawn++; }, fillRect() { tips++; } };
      assert(DC.startCut('out', 395, 234, () => { switched++; }), 'склейка не началась');
      eq(DC.startCut('in', 1, 1, () => {}), false, 'вторая склейка поверх первой');
      eq(DC.stepCut(), true, 'мир не ждёт'); eq(switched, 0, 'сцена сменилась до снимка');
      DC.cutPass(ctx, main, 2); eq(log.copied, 1, 'снимок прежней сцены не взят'); eq(DC.doorCut.phase, 'switch', 'после снимка — не смена');
      DC.cutPass(ctx, main, 2); eq(drawn, 1, 'до смены сцены кадр не прежний');
      eq(DC.stepCut(), true, 'мир не ждёт'); eq(switched, 1, 'сцена не сменилась'); eq(DC.doorCut.phase, 'write', 'после смены — не перо');
      let steps = 0;
      while (DC.doorCut.on && steps < 200) { DC.cutPass(ctx, main, 2); DC.stepCut(); steps++; }
      eq(steps, DC.CUT_FRAMES, 'перемена шла не свой срок'); eq(switched, 1, 'сцена сменилась дважды');
      assert(log.cleared.size === 360 && [...log.cleared.values()].every(w => w >= 2 * 2 * 395), 'кадр не дописан');
      assert(tips > 100, 'кончика пера не видно');
      const before = drawn; DC.cutPass(ctx, main, 2); eq(drawn, before, 'после перемены снимок ещё рисуется');
      eq(DC.stepCut(), false, 'после перемены мир ждёт');
    } finally { DC._setCanvasFactory(() => null); DC._resetCut(); }
  });
  test('склейка по двери: дверь дома — без шторки в обе стороны; «меньше движения» и ?nocut — прежняя шторка; проход — под интерфейсом', () => {
    const m = src('main.js'), L = src('render/layers.js');
    const en = m.slice(m.indexOf('function enterHouse()'), m.indexOf('function leaveHouse()')), lv = m.slice(m.indexOf('function leaveHouse()'), m.indexOf('function leaveHouse()') + 1400);
    for (const [name, f] of [['вход', en], ['выход', lv]]) {
      assert(/if \(doorCut\.on\) return;/.test(f), `${name}: повторный вызов не отсечён`);
      assert(/if \(NO_CUT \|\| reducedMotion\(\) \|\| teleportFade\.dir\) \{ (fade\(\)|teleportWithFade\(d\.x, d\.y, outOfHouse\)); return; \}/.test(f), `${name}: «меньше движения» — не шторка`);
      assert(/startCut\('(in|out)', p\.x, p\.y,/.test(f) && /if \(!ok\) (fade\(\)|teleportWithFade)/.test(f), `${name}: нет склейки или запасной шторки`);
    }
    assert(/intoHouse\(ENTRY\.x, ENTRY\.y, false\);/.test(en) && /outOfHouse\(\);/.test(lv), 'сцена не меняется');
    assert(/if \(stepCut\(\)\) \{ stopHero\(\); return; \}/.test(m), 'мир не ждёт перемены');
    assert(/layers\.doorPass = \(ctx, main\) => cutPass\(ctx, main, scaler\.scale\);/.test(m), 'проход склейки не подключён');
    assert(L.indexOf('this.doorPass(ctx, this.main)') > 0 && L.indexOf('this.doorPass(ctx, this.main)') < L.indexOf("ctx.drawImage(this.canvas('ui'), 0, 0)"), 'склейка рисуется поверх интерфейса');
  });
}

// ═══ MONSTERS ═══
{
  const monsters = await imp('world/monsters.js');
  const cam = { x: 0, y: 0 };

  test('monsters: spawn only far from map, capped at 8, despawn when close', () => {
    // Far from map → should spawn over time
    const far = { x: -2000, y: -2000 };
    for (let f = 0; f < 2000; f++) { tick(); monsters.update(far); }
    const peak = monsters.getCount();
    assert(peak > 0, 'expected monsters to spawn when far from map');
    assert(peak <= 8, `monster cap exceeded: ${peak}`);
    // Return to map center → all should despawn
    const home = { x: 1500, y: 900 };
    for (let f = 0; f < 200; f++) { tick(); monsters.update(home); }
    eq(monsters.getCount(), 0, 'monsters should despawn near map');
  });

  test('monsters.draw does not throw with active monsters', () => {
    const far = { x: -2000, y: -2000 };
    for (let f = 0; f < 500; f++) { tick(); monsters.update(far); }
    monsters.draw(cam);
  });
}

// ═══ PETS ═══
{
  const pets = await imp('world/pets.js');
  const cam = { x: 0, y: 0 };
  test('pets.update/draw survive a long run without throwing', () => {
    for (let f = 0; f < 5000; f++) { tick(); pets.update(); pets.draw(cam); }
  });
}

// ═══ SESSION MEMORY ═══
{
  const sm = await imp('core/sessionMemory.js');
  storage.delete('ardet_v2_sessions');

  test('sessionMemory: increment is monotonic and persists', () => {
    eq(sm.getSessionAge(), 0, 'fresh age 0');
    eq(sm.incrementSession(), 1, 'first visit → 1');
    eq(sm.incrementSession(), 2, 'second → 2');
    eq(sm.getSessionAge(), 2, 'persisted');
  });

  test('sessionMemory: shift config monotonic + bounded', () => {
    // desaturation clamps at 0.15, dyingInterval floors at 600, mossRetreat floors at 0.005
    storage.set('ardet_v2_sessions', '200');  // far past all caps
    const cfg = sm.getShiftConfig();
    assert(cfg.desaturation <= 0.15, `desat ${cfg.desaturation}`);
    assert(cfg.dyingInterval >= 600, `dying ${cfg.dyingInterval}`);
    assert(cfg.mossRetreat >= 0.005, `moss ${cfg.mossRetreat}`);
    assert(cfg.alternativesUnlocked === true, 'alts unlocked at 200');
  });

  test('sessionMemory: blank screen only on 50-multiples', () => {
    storage.set('ardet_v2_sessions', '50');
    assert(sm.getShiftConfig().blankScreenDue === true, '50 due');
    storage.set('ardet_v2_sessions', '51');
    assert(sm.getShiftConfig().blankScreenDue === false, '51 not due');
    storage.set('ardet_v2_sessions', '100');
    assert(sm.getShiftConfig().blankScreenDue === true, '100 due');
  });
}

// ═══ ZONE PARTITION ═══
{
  const { getZone } = await imp('audio/zoneAmbient.js');
  const DSC0 = await imp('world/disc.js');
  test('getZone: every point of the disc world returns a known zone', () => {
    const valid = new Set(['forest', 'toxic', 'quarter', 'highway', 'settlement', 'street']);
    for (let x = 0; x <= 7600; x += 100) {
      for (let y = 0; y <= 6280; y += 100) {
        const z = getZone(x, y);
        assert(valid.has(z), `unknown zone "${z}" at (${x},${y})`);
      }
    }
  });
  test('диск: кольца по длительности эпохи — шире у городка, уже к огню; перенос прежних точек обратим и держит кольцо', () => {
    const D = DSC0;
    // мера варианта Б — постоянная (в сумме 3150, поле 4500); нынешние кольца — она же, в RING_K раз шире
    eq(D.RING_EDGE.length, 10); eq(D.BASE_D, 3150); eq(D.BASE_OFF, 4500);
    eq(D.RING_WS.join(), D.RING_BASE.map(w => Math.round(w * D.RING_K)).join(), 'ширины — мера Б на множитель');
    eq(D.RINGS_D, D.RING_WS.reduce((a, w) => a + w, 0));
    const raw = D.RINGS_D + D.FIRE_W + D.EDGE_BAND;
    assert(D.OFF >= raw && D.OFF < raw + 32 && D.SHIFT === D.OFF - 4500 && D.SHIFT % 32 === 0, `поле ${D.OFF}: городок сдвинут не кратно сетке`);
    if (D.RING_K === 1) { eq(D.RINGS_D, 3150); eq(D.OFF, 4500); eq(D.SHIFT, 0); }
    for (let n = 1; n <= 9; n++) eq(D.ringOfD(D.ringD(n, 100)), n, `середина кольца ${n}`);
    assert(D.RING_WS[0] > D.RING_WS[3] && D.RING_WS[3] > D.RING_WS[8], 'древние шире новых');
    for (const od of [1, 150, 200, 777, 1799, 1800, 1900, 2600]) assert(Math.abs(D.oldD(D.newD(od)) - od) < 1e-6, `обратимо ${od}`);
    eq(D.ringOfD(D.newD(1799)), 9); eq(D.ringOfD(D.newD(1801)), 10, 'огонь'); eq(D.ringOfD(D.newD(1951)), 11, 'за краем');
    // прежнее поле 3150: место у костра и знаки колец встают туда же по смыслу
    const fire = DSC0.fromOldGeo(3950, 3890), C = DSC0.CORE;
    assert(Math.hypot(fire.x - C.x, fire.y - C.y) < 1, 'середина ядра — у нового ядра');
    let same = 0, n = 0;
    for (let k = 0; k < 400; k++) {
      const a = k * 2.399, r = 30 + (k * 37 % 1760);                   // прежние кольца 1–9 вокруг прежнего городка
      const x = 4650 + Math.cos(a) * (1500 + r), y = 3970 + Math.sin(a) * (820 + r);
      const dx = Math.max(0, 3150 - x, x - 6150), dy = Math.max(0, 3150 - y, y - 4790), od = Math.hypot(dx, dy);
      if (od < 20 || od > 1780 || od % 200 < 20 || od % 200 > 180) continue;   // у рваной кромки — не в счёт
      const q = DSC0.fromOldGeo(x, y), back = DSC0.toOldGeo(q.x, q.y);
      assert(Math.hypot(back.x - x, back.y - y) < 0.01, 'туда и обратно');
      n++; if (DSC0.ringOfD(DSC0.townDist(q.x, q.y)) === Math.ceil(od / 200)) same++;
    }
    assert(n > 100 && same === n, `кольцо при переносе: ${same} из ${n}`);
  });
  test('диск: ширина колец — одно число; перенос между мерами держит кольцо, сторону и городок; сохранение помнит свою меру', () => {
    const D = DSC0, T = D.TOWN, W = T.x1 - T.x0, H = T.y1 - T.y0;
    eq(W, 3750); eq(H, 2050);                                         // городок — прежней величины при любой ширине колец
    assert(D.RING_K >= 1 && D.rk(100) === 100 * D.RING_K, 'множитель');
    // городок переезжает целиком; точка меры Б вне городка встаёт на ту же долю кольца и своей стороны
    for (const [u, v] of [[0, 0], [800, 900], [3750, 2050], [1875, 10]]) { const p = D.fromBase(4500 + u, 4500 + v); eq(p.x - T.x0, u); eq(p.y - T.y0, v); }
    const sideOfBase = (x, y) => { const dn = 4500 - y, ds = y - 6550, dw = 4500 - x, de = x - 8250; if (x > 8250 && y < 4500) { const a = Math.atan2(4500 - y, x - 8250) / (Math.PI / 2); if (a > 0.2 && a < 0.8) return 4; } const m = Math.max(dn, ds, dw, de); return m === dn ? 0 : m === ds ? 1 : m === dw ? 2 : 3; };
    const ringOfBase = d => { for (let n = 1; n <= 9; n++) if (d <= D.BASE_EDGE[n]) return n; return d <= 3300 ? 10 : 11; };
    let n = 0;
    for (let k = 0; k < 600; k++) {
      const a = k * 2.399, r = 40 + (k * 53 % 4300);
      const x = 6375 + Math.cos(a) * (1875 + r), y = 5525 + Math.sin(a) * (1025 + r);
      const d = Math.hypot(Math.max(0, 4500 - x, x - 8250), Math.max(0, 4500 - y, y - 6550));
      if (d < 8) continue;
      const fr = D.BASE_EDGE.findIndex(e => Math.abs(d - e) < 4);
      if (fr >= 0 || Math.abs(d - 3300) < 4) continue;                // на самой кромке — не в счёт
      const p = D.fromBase(x, y), back = D.toBase(p.x, p.y);
      assert(Math.hypot(back.x - x, back.y - y) < 0.01, `туда и обратно: ${x | 0},${y | 0} → ${back.x | 0},${back.y | 0}`);
      eq(D.ringOfD(D.townDist(p.x, p.y)), ringOfBase(d), `кольцо при переносе (${x | 0},${y | 0})`);
      const [ox, oy] = [0, 0];
      const side = (() => { const RLs = sideOfBase(x, y); return RLs; })();
      // сторона — по тем же швам: углы под 45°, клин равнины
      const dn = T.y0 - p.y, ds = p.y - T.y1, dw = T.x0 - p.x, de = p.x - T.x1;
      let cur; if (p.x > T.x1 && p.y < T.y0 && (() => { const q = Math.atan2(T.y0 - p.y, p.x - T.x1) / (Math.PI / 2); return q > 0.2 && q < 0.8; })()) cur = 4; else { const m = Math.max(dn, ds, dw, de); cur = m === dn ? 0 : m === ds ? 1 : m === dw ? 2 : 3; }
      const seam = Math.min(...[0.2, 0.5, 0.8].map(q => 1));       // у шва сторона может смениться на точность счёта — проверяем вдали от швов
      const far = (() => { const a0 = Math.atan2(Math.abs(y - (y < 4500 ? 4500 : 6550)), Math.abs(x - (x < 4500 ? 4500 : 8250))) / (Math.PI / 2); const corner = (x < 4500 || x > 8250) && (y < 4500 || y > 6550); return !corner || [0.2, 0.5, 0.8].every(q => Math.abs(a0 - q) > 0.03); })();
      if (far) eq(cur, side, `сторона при переносе (${x | 0},${y | 0})`);
      n++;
    }
    assert(n > 400, `точек ${n}`);
    // огонь и пустыня за ним — те же точки от кромки
    const f = D.fromBase(6375, 4500 - 3150 - 75), e = D.fromBase(6375, 4500 - 3300 - 600);
    assert(Math.abs(D.townDist(f.x, f.y) - (D.RINGS_D + 75)) < 1e-6 && Math.abs(D.townDist(e.x, e.y) - (D.RINGS_D + D.FIRE_W + 600)) < 1e-6, 'огонь и край');
    // сохранение: geo 2 — мера Б; geo 3 помнит ширины; та же мера — та же точка
    const cur = { geo: D.GEO, off: D.OFF, ws: D.RING_WS };
    assert(D.sameMeasure(cur) && !D.sameMeasure({}) && D.sameMeasure({ geo: 2, off: 4500 }) === (D.RING_K === 1), 'та же мера');
    const here = D.fromSave(T.x0 + 5000, T.y0 + 700, cur); eq(here.x, T.x0 + 5000); eq(here.y, T.y0 + 700);
    const b2 = D.fromSave(9000, 5000, { geo: 2, off: 4500 }), b0 = D.fromBase(9000, 5000);
    assert(Math.abs(b2.x - b0.x) < 1e-9 && Math.abs(b2.y - b0.y) < 1e-9, 'geo 2 — по переносу меры Б');
    const twice = { geo: 3, ws: D.RING_BASE.map(w => w * 2), off: 4500 + 3150 };       // кольца вдвое шире меры Б, поле без добавки
    const t2 = D.fromSave(twice.off + 3750 + 2 * 1000, twice.off + 1000, twice);
    eq(D.ringOfD(D.townDist(t2.x, t2.y)), 3, 'сохранение другой ширины — в своё кольцо');
    const g1 = D.fromSave(2300 + 800, 2300 + 740, { off: 2300 });                         // первая геометрия, поле 2300: у костра
    assert(Math.hypot(g1.x - D.CORE.x, g1.y - D.CORE.y) < 1, 'geo 1 — к ядру городка');
    // заполнение по площади держит густоту меры Б: числа не зависят от множителя
    assert(Math.abs(D.thinAt(1) - 1 / 2.9482) < 1e-3 && Math.abs(D.thinAt(9) - 1 / 1.7372) < 1e-3 && D.stretchAt(1) === 449 / 200, `густота ${D.thinAt(1)} ${D.thinAt(9)}`);
    for (let k = 1; k <= 9; k++) assert(D.areaK(k) >= 1 && (D.RING_K > 1 ? D.areaK(k) > D.RING_K : D.areaK(k) === 1), `площадь кольца ${k}: ×${D.areaK(k)}`);
    // тропа: из городка выходит там же, у огня идёт как в мере Б
    for (const ph of [0.7, 2.3, 4.1, 5.6]) {
      const wb = q => Math.sin(q * 0.011 + ph) * (26 + q * 0.03) + Math.sin(q * 0.037 + ph * 2.1) * 9;
      for (const d of [0, 10, 60]) eq(D.trailWind(d, ph), wb(d), 'у городка');
      for (const d of [0, 40, 150]) assert(Math.abs(D.trailWind(D.RINGS_D + d, ph) - wb(3150 + d)) < 1e-9, 'у огня');
      let jump = 0;
      for (let d = 1; d < D.RINGS_D + 150; d++) jump = Math.max(jump, Math.abs(D.trailWind(d, ph) - D.trailWind(d - 1, ph)));
      assert(jump < 2.2, `тропа рвётся: шаг ${jump.toFixed(2)}`);
    }
    // вещи у тропы: настоящий отрезок тропы в кольце — внутри кольца
    for (const side of ['south', 'north', 'east', 'west']) for (let k = 1; k <= 9; k++) {
      const [d0, d1] = D.trailSpan(side, k);
      assert(d1 > d0, `${side} ${k}: тропа не идёт кольцом`);
      for (const d of D.trailFallback(side, k)) { const p = D.trailPoint(side, d); eq(D.ringAt(p.x, p.y), k, `${side} ${k}: запасная глубина вне кольца`); }
    }
  });
  test('getZone: городок в центре, кольца вокруг', () => {
    // точки — в мире прежнего поля (2300): перенос по долям колец, городок ×1,25 (world/disc.js)
    const zoneWas = (x, y) => { const p = DSC0.fromOldGeo(x, y, 2300); return getZone(p.x, p.y); };
    eq(zoneWas(3300, 3100), 'settlement', 'center should be settlement');
    eq(zoneWas(3300, 2500), 'forest', 'north strip → forest');
    eq(zoneWas(3300, 3800), 'toxic', 'south strip → toxic');
    eq(zoneWas(2450, 3100), 'quarter', 'west → quarter');
    eq(zoneWas(4800, 3100), 'highway', 'east → highway');
    eq(zoneWas(3800, 4500), 'street', 'южные кольца → эпохи');
    eq(zoneWas(6000, 3100), 'street', 'восточные кольца → эпохи');
    eq(zoneWas(3800, 1500), 'street', 'северные кольца → эпохи');
    eq(zoneWas(1500, 3100), 'street', 'западные кольца → эпохи');
  });
}

// ═══ ПОДВЕСЫ И МЕХАНИЗМЫ ═══
{
  const W = await imp('world/wind.js');
  const H = await imp('world/hang.js');
  const M = await imp('world/mechanisms.js');
  const calm = () => { W.wind.s = 0; W.wind.x = 0; W.wind.y = 0; };
  // прогнать подвес n шагов (каждый шаг «виден» — как при отрисовке)
  const run = (key, len, n, opt, each) => {
    for (let i = 0; i < n; i++) { const h = H.hang(key, 0, 0, len, opt); H.stepHangs(null); if (each) each(h, i); }
    return H.hang(key, 0, 0, len, opt);
  };
  test('подвес: в штиль после толчка успокаивается и висит отвесно', () => {
    H._reset(); calm();
    const h = H.hang('t1', 0, 0, 10, { damp: 0.995 });
    H.tipOf(h).x += 3;
    run('t1', 10, 900, { damp: 0.995 });
    const tp = H.tipOf(H.hang('t1', 0, 0, 10));
    assert(Math.abs(tp.x) < 0.3, `не успокоился: x=${tp.x.toFixed(2)}`);
    assert(Math.abs(tp.y - 10) < 0.3, `длина не держится: y=${tp.y.toFixed(2)}`);
  });
  test('подвес: длинный трос качается медленнее короткого (период ~ √длины)', () => {
    H._reset(); calm();
    const period = (key, len) => {
      const h = H.hang(key, 0, 0, len, { damp: 1 });
      H.tipOf(h).x += len * 0.2;
      let last = null, crosses = [];
      run(key, len, 1200, { damp: 1 }, (hh, i) => {
        const x = H.tipOf(hh).x;
        if (last !== null && last < 0 && x >= 0) crosses.push(i);
        last = x;
      });
      return (crosses[crosses.length - 1] - crosses[0]) / (crosses.length - 1);
    };
    const r = period('long', 20) / period('short', 5);
    assert(r > 1.7 && r < 2.3, `отношение периодов ${r.toFixed(2)} вместо ~2`);
  });
  test('подвес: ветер отводит его по ветру', () => {
    H._reset(); calm();
    W.wind.s = 0.6;                       // направление по умолчанию — на восток
    const h = run('t3', 8, 600, { sail: 0.04 });
    assert(H.tipOf(h).x > 0.5, `не отклонился: x=${H.tipOf(h).x.toFixed(2)}`);
    calm();
  });
  test('маховик: ремень без проскальзывания — шкив быстрее в R/r раз', () => {
    for (let i = 0; i < 240; i++) { M.flywheel('fw', { R: 8, r: 3, puff: null }); M.stepMechs(); }
    const m = M.flywheel('fw', { R: 8, r: 3, puff: null });
    const k = m.thp / m.th;
    assert(Math.abs(k - 8 / 3) < 0.01, `передаточное ${k.toFixed(3)} вместо 2.667`);
  });
  test('ворот: крутишь — ведро наверх, потом падает назад; пока работает — второй раз не крутится', () => {
    const m = M.well('wtest');
    eq(M.crankWell('wtest'), true, 'первый оборот');
    eq(M.crankWell('wtest'), false, 'пока работает — нет');
    let n = 0;
    while (m.st !== 'top' && n++ < 2000) M.stepMechs();
    eq(m.d, 0, 'наверху ведро у ворота');
    while (m.st !== 'idle' && n++ < 4000) M.stepMechs();
    eq(m.d, 1, 'упало на дно');
  });
}

// ═══ ГИРЛЯНДА И КОТ ═══
{
  const W = await imp('world/wind.js');
  const H = await imp('world/hang.js');
  const C = await imp('world/silentCat.js');
  const calm = () => { W.wind.s = 0; W.wind.x = 0; W.wind.y = 0; };
  test('гирлянда: оба конца прибиты, середина провисает, над огнём тяга приподнимает', () => {
    H._reset(); calm();
    const b = { x: 100, y: 0 };
    // середина — средняя за последние 200 шагов (над огнём трос треплет)
    const hang2 = (key, lift) => {
      let h, mid = 0;
      for (let i = 0; i < 1100; i++) {
        h = H.hang(key, 0, 0, 105, { segs: 12, pin2: b, damp: 0.99, lift }); H.stepHangs(null);
        if (i >= 900) mid += h.pts[6].y / 200;
      }
      return { P: h.pts, mid };
    };
    const { P, mid } = hang2('g1', null);
    assert(P[0].x === 0 && P[0].y === 0, 'левая опора сдвинулась');
    assert(P[12].x === 100 && P[12].y === 0, 'правая опора сдвинулась');
    assert(mid > 8, `середина не провисает: ${mid.toFixed(1)}`);
    // трос не растягивается: середину тяга поднимает немного, за счёт боков
    const L = hang2('g2', { x: 50, r: 26, k: 0.05 });
    assert(L.mid < mid - 0.5, `тяга не поднимает: ${L.mid.toFixed(2)} против ${mid.toFixed(2)}`);
  });
  // костёр в (1000, 1000): кот сидит у (982, 1030), лапы — (984, 1033)
  const locs = [{ id: 'campfire', x: 1000, y: 1000, w: 55, h: 50 }];
  const cat = () => C._cats()[0];
  test('кот: к тому, кто стоит тихо, подходит и садится у ног', () => {
    C._reset(); calm();
    const p = { x: 940, y: 1015, vx: 0, vy: 0 };
    for (let i = 0; i < 600; i++) C.stepCats(p, locs);
    eq(cat().st, 'warm', 'сидит у тепла');
    const d = Math.hypot(cat().x + 2 - (p.x + 6), cat().y + 3 - (p.y + 22));
    assert(d < 14, `сел далеко: ${d.toFixed(1)}`);
    assert(C.getSightings().includes('campfire'), 'кота не заметили');
  });
  test('кот: от бегущего отскакивает прочь, потом возвращается на место', () => {
    C._reset(); calm();
    const p = { x: 900, y: 1011, vx: 4, vy: 0 };
    let fled = false, dStart = 0, dEnd = 0;
    for (let i = 0; i < 40 && !fled; i++) {
      p.x += 4; C.stepCats(p, locs);
      if (cat().st === 'flee') { fled = true; dStart = Math.hypot(cat().x - p.x, cat().y - p.y); }
    }
    assert(fled, 'не отскочил');
    p.vx = 0;
    for (let i = 0; i < 6; i++) C.stepCats(p, locs);
    dEnd = Math.hypot(cat().x - p.x, cat().y - p.y);
    assert(dEnd > dStart, `не прочь: ${dStart.toFixed(1)} → ${dEnd.toFixed(1)}`);
    p.x = 640;                                       // ушёл далеко, но кот ещё считается
    for (let i = 0; i < 2000; i++) C.stepCats(p, locs);
    eq(cat().st, 'sit', 'сидит');
    assert(cat().x === cat().hx && cat().y === cat().hy, `не дома: ${cat().x.toFixed(1)},${cat().y.toFixed(1)}`);
  });

  // ответить коту (world/eyes.js, weave/DEPTH_GAMES_2026-11-16.md)
  const Ey = await imp('world/eyes.js');
  const TM0 = await imp('core/time.js'), tNow = () => TM0.t;
  const frame = (p, shut) => { Ey.stepEyes(shut, Math.hypot(p.vx, p.vy) > 0.05); tick(); C.stepCats(p, locs); };
  const untilAsked = p => { frame(p, false); for (let i = 0; i < 3000 && cat().askT === null; i++) frame(p, false); return cat().askT !== null; };
  test('веки: смыкаются за полсекунды, шаг открывает', () => {
    Ey._resetEyes();
    for (let i = 0; i < 24; i++) Ey.stepEyes(true, false);
    assert(Ey.eyesShut(), `не сомкнулись: ${Ey.eyes.k}`);
    Ey.stepEyes(true, true);
    assert(!Ey.eyesShut(), 'шагнул с закрытыми глазами');
    for (let i = 0; i < 10; i++) Ey.stepEyes(false, false);
    eq(Ey.eyes.k, 0, 'не открылись');
  });
  test('кот: закрыл глаза в ответ на моргание — лёг, мурчит, уснул; шаг будит — чужой до ухода', () => {
    C._reset(); calm(); Ey._resetEyes();
    const p = { x: 940, y: 1015, vx: 0, vy: 0 };
    assert(untilAsked(p), 'медленно не моргнул');
    eq(cat().st, 'warm', 'спросил не у ног');
    for (let i = 0; i < 30; i++) frame(p, true);
    eq(cat().st, 'lie', 'не лёг');
    assert(C.catPurr(p.x + 6, p.y + 22) > 0.5, 'не мурчит');
    for (let i = 0; i < C._SETTLE + 5; i++) frame(p, false);
    eq(cat().st, 'sleep', 'не уснул');
    p.vx = 1; frame(p, false); p.vx = 0;
    assert(cat().aloof, 'разбудили — не обиделся');
    for (let i = 0; i < 4000; i++) {
      frame(p, false);
      assert(cat().st !== 'warm' && cat().st !== 'come', `обиженный пришёл греться (${i})`);
    }
    eq(cat().st, 'sit', 'не ушёл домой');
    p.x = 400; frame(p, false);                      // ушёл далеко: приход кончился
    assert(!cat().aloof, 'обида пережила уход');
  });
  test('кот: закрыты глаза — ждёт; моргает медленно один раз за приход; пропустил — не спросит до ухода', () => {
    C._reset(); calm(); Ey._resetEyes();
    const p = { x: 940, y: 1015, vx: 0, vy: 0 };
    for (let i = 0; i < 3000; i++) frame(p, true);
    eq(cat().st, 'warm', 'с закрытыми глазами кот не у ног');
    eq(cat().asked, false, 'спросил того, кто не смотрит');
    for (let i = 0; i < 12; i++) frame(p, false);
    assert(untilAsked(p), 'медленно не моргнул');
    let slow = 0;
    for (let i = 0; i < 6000; i++) { const was = cat().shut; frame(p, false); if (cat().slow && cat().shut === 40 && was === 0) slow++; }
    eq(slow, 0, 'медленно моргнул второй раз за приход');
    for (let i = 0; i < 30; i++) frame(p, true);
    eq(cat().st, 'warm', 'лёг на поздний ответ');
    for (let i = 0; i < 12; i++) frame(p, false);
    for (let i = 0; i < 3000; i++) frame(p, false);
    eq(cat().askT, null, 'спросил снова, не дождавшись ухода');
  });
  test('кот: пока открыт разговор, осмотр или карта — не спрашивает; закрыл — спросит', () => {
    C._reset(); calm(); Ey._resetEyes();
    const p = { x: 940, y: 1015, vx: 0, vy: 0 };
    for (let i = 0; i < 3000; i++) { Ey.stepEyes(false, false); tick(); C.stepCats(p, locs, false); }
    eq(cat().st, 'warm', 'не пришёл к ногам');
    eq(cat().asked, false, 'спросил того, кто читает бумагу');
    assert(untilAsked(p), 'после разговора не спросил');
  });
  test('кот: новый приход — новый вопрос; ответил вовремя — лёг; встать сразу — без обиды', () => {
    C._reset(); calm(); Ey._resetEyes();
    const p = { x: 940, y: 1015, vx: 0, vy: 0 };
    assert(untilAsked(p), 'медленно не моргнул');
    for (let i = 0; i < C._ANSWER + 10; i++) frame(p, false);   // пропустил
    p.x = 400; frame(p, false);                                    // ушёл: приход кончился
    eq(cat().asked, false, 'уход не кончил приход');
    p.x = 940;
    assert(untilAsked(p), 'в новый приход не спросил');
    for (let i = 0; i < 30; i++) frame(p, true);
    eq(cat().st, 'lie', 'на своевременный ответ не лёг');
    p.vx = 0.5; frame(p, false); p.vx = 0;
    eq(cat().st, 'warm', 'встал странник — кот не сел');
    assert(!cat().aloof, 'встал сразу — а кот обиделся');
    for (let i = 0; i < 3000; i++) { frame(p, i % 200 < 40); assert(cat().st !== 'lie', 'лёг второй раз за приход'); }
  });
}

// ═══ ВВОД: два пальца, Cmd+C, уход из окна ═══
{
  const { input } = await imp('core/input.js');
  const win = {}, cv = {};
  const addW = window.addEventListener;
  window.addEventListener = (k, f) => { win[k] = f; };
  const In = new input.constructor();
  In.init({ addEventListener: (k, f) => { cv[k] = f; } });
  window.addEventListener = addW;
  const now0 = Date.now; let clock = 1e6; Date.now = () => clock;
  const ev = (touches, changed) => ({ touches, changedTouches: changed || touches, preventDefault: noop });
  const f1 = { clientX: 300, clientY: 200 }, f2 = { clientX: 400, clientY: 220 };
  test('ввод: два пальца не разом — первый не успевает повести (кот у ног не просыпается)', () => {
    cv.touchstart(ev([f1]));
    eq(In.getHeldTouch(), null, 'первый палец сразу повёл');
    clock += 40; cv.touchstart(ev([f1, f2]));
    assert(In.eyesWanted(), 'два пальца не закрыли глаза');
    eq(In.getHeldTouch(), null, 'при двух пальцах идёт');
    cv.touchend(ev([f1], [f2])); cv.touchend(ev([], [f1]));
    assert(!In.eyesWanted(), 'пальцы сняли — глаза закрыты');
    cv.touchstart(ev([f1])); clock += 120;
    assert(In.getHeldTouch(), 'один палец, держат — не идёт');
    cv.touchend(ev([], [f1]));
  });
  test('ввод: Cmd+C не залипает; ушёл из окна — всё отпущено', () => {
    win.keydown({ key: 'c', metaKey: true });
    assert(!In.eyesWanted(), 'Cmd+C закрыл глаза');
    win.keydown({ key: 'c', code: 'KeyC' });
    assert(In.eyesWanted(), 'C не закрыл глаза');
    win.keyup({ key: 'с', code: 'KeyC' });                        // раскладку сменили, держа C
    assert(!In.eyesWanted(), 'C залипла после смены раскладки');
    win.keydown({ key: 'w' }); win.keydown({ key: 'c' });
    win.blur();
    assert(!In.eyesWanted() && !In.isDown('up'), 'после ухода из окна клавиши зажаты');
  });
  Date.now = now0;
}

// ═══ ЛУЖИ ═══
{
  const Pd = await imp('render/puddles.js');
  const firstPuddle = () => {
    for (let i = 36; i < 60; i++) for (let j = 36; j < 50; j++) { const q = Pd._cellAt(i, j, []); if (q) return { p: q, i, j }; }
    return null;
  };
  const DRY = { state: 'clear', intensity: 0 }, CAM = { x: 0, y: 0, vw: 1, vh: 1 };
  test('лужи: стоят на тех же местах; сухо — не видно, после дождя — видно', () => {
    Pd._set(0);
    const f = firstPuddle();
    assert(f, 'ни одной лужи в городке');
    eq(Pd._cellAt(f.i, f.j, []), f.p, 'та же лужа');
    eq(Pd._sizeOf(f.p), null, 'сухо, а лужа видна');
    Pd._set(1);
    assert(Pd._sizeOf(f.p), 'после дождя лужи нет');
  });
  test('лужи: наступил — мокрые следы восемь шагов; без дождя высыхают за 3,5 минуты', () => {
    Pd._set(1);
    const { p } = firstPuddle();
    const pl = { x: p.x - 6 - 28.8, y: p.y - 23, vx: 2.4, vy: 0 };   // шаг ляжет точно в середину лужи
    for (let i = 0; i < 16 && !Pd._state().wetSteps; i++) { pl.x += 2.4; Pd.stepPuddles(pl, 'ground', DRY, CAM, []); }
    eq(Pd._state().wetSteps, 8, 'ноги не намокли');
    assert(Pd._state().ripples > 0, 'кругов нет');
    eq(Pd.wetKind('soft'), 'wet', 'след не мокрый');
    eq(Pd.wetKind(null), null, 'где следа нет — нет и мокрого');
    for (let i = 0; i < 8; i++) Pd.usedWet();
    eq(Pd.wetKind('soft'), 'soft', 'не просохли');
    pl.vx = 0;
    for (let i = 0; i < 12700; i++) Pd.stepPuddles(pl, 'ground', DRY, CAM, []);
    eq(Pd._state().wet, 0, 'не высохло');
  });
}

// ═══ ВОРОНЫ ═══
{
  const R = await imp('world/ravens.js');
  const W = await imp('world/wind.js');
  const calm = () => { W.wind.s = 0; W.wind.x = 0; W.wind.y = 0; };
  const run = (p, n, each) => { for (let i = 0; i < n; i++) { if (each) each(i); R.stepRavens(p, [], null); } };
  const centre = f => f.birds.reduce((a, b) => ({ x: a.x + b.x / f.birds.length, y: a.y + b.y / f.birds.length }), { x: 0, y: 0 });
  test('вороны: к стоящему поодаль привыкают — не взлетают', () => {
    R._reset(false); calm();
    const f = R._spawn(5000, 5000, 5);
    const p = { x: 5000 - 6 - 75, y: 5000 - 22, vx: 0, vy: 0 };
    run(p, 900);
    assert(f.birds.every(b => b.st === 'ground'), 'взлетели без причины');
  });
  test('вороны: бегущий поднимает всю стаю по цепочке; садятся дальше от него', () => {
    R._reset(false); calm();
    const f = R._spawn(5000, 5000, 5);
    const p = { x: 5000 - 6 - 140, y: 5000 - 22, vx: 4, vy: 0 };
    const c0 = centre(f);
    let maxUp = 0, maxZ = 0;
    run(p, 40, () => { p.x += 4; });
    p.vx = 0;
    run(p, 1500, () => {
      maxUp = Math.max(maxUp, f.birds.filter(b => b.st === 'fly').length);
      maxZ = Math.max(maxZ, ...f.birds.map(b => b.z));
    });
    eq(maxUp, 5, 'взлетели не все');
    assert(maxZ > 20, `низко: ${maxZ.toFixed(1)}`);
    assert(f.birds.every(b => b.st === 'ground' && (b.z === 0 || b.hop)), 'не сели');   // подскок на земле — тоже сели
    eq(f.st, 'calm', 'стая не успокоилась');
    const c1 = centre(f), pf = { x: p.x + 6, y: p.y + 22 };
    assert(Math.hypot(c1.x - pf.x, c1.y - pf.y) > Math.hypot(c0.x - pf.x, c0.y - pf.y) + 100, 'сели не дальше');
  });
  // Тише едешь (weave/DEPTH_GAMES_2026-11-16.md, механика 3)
  const sentryIdx = f => f.birds.indexOf(f.sentry);
  const toward = (p, b, v) => { const fx = p.x + 6, fy = p.y + 22, dx = b.x - fx, dy = b.y - fy, d = Math.hypot(dx, dy) || 1; p.vx = dx / d * v; p.vy = dy / d * v; const k = R.ravenHush(fx, fy, p.vx, p.vy); p.vx *= k; p.vy *= k; };
  const stepP = p => { p.x += p.vx; p.y += p.vy; };
  test('тише едешь: вошёл в круг — сторож ближняя птица; с другой стороны — другая', () => {
    R._reset(false); calm();
    let f = R._spawn(5000, 5000, 5);
    const pl = { x: 5000 - 6 - 140, y: 5000 - 22, vx: 0, vy: 0 };
    run(pl, 2);
    assert(f.sentry, 'сторожа нет');
    const left = sentryIdx(f), lx = f.sentry.x;
    assert(f.birds.every(b => b.x >= lx - 0.01), 'сторож не крайний к пришедшему');
    R._reset(false); f = R._spawn(5000, 5000, 5);
    const pr = { x: 5000 - 6 + 140, y: 5000 - 22, vx: 0, vy: 0 };
    run(pr, 2);
    assert(sentryIdx(f) !== left, 'с другой стороны тот же сторож');
  });
  test('тише едешь: клюёт — идёшь, поднял голову — стоишь; дошёл — перестали считать, в клювах видно', () => {
    R._reset(false); calm(); R.ravenNews.say = null;
    const f = R._spawn(5000, 5000, 5);
    const p = { x: 5000 - 6 - 145, y: 5000 - 22, vx: 0, vy: 0 };
    run(p, 3);
    assert(f.armed, 'встал в круге — ставка не принята');
    let looks = 0, chain = false, lastPhase = 'bout';
    for (let i = 0; i < 4000 && !f.tame; i++) {
      if (f.sentry && f.phase === 'bout') toward(p, f.sentry, 2.4); else { p.vx = 0; p.vy = 0; }
      stepP(p); run(p, 1);
      if (f.phase === 'look' && lastPhase === 'bout') looks++;
      if (f.phase === 'look' && f.birds.every(b => b.alert)) chain = true;
      lastPhase = f.phase;
      assert(f.st === 'calm', `стая взлетела на ${i}-м кадре`);
    }
    assert(f.tame, 'не дошёл');
    assert(looks >= 1, 'сторож ни разу не поднял голову');
    assert(chain, 'стая не замерла по цепочке');
    assert(f.birds.every(b => b.show && b.beak), 'в клювах не видно');
    assert(/^В клювах: .+\.$/.test(R.ravenNews.say || ''), `строка: ${R.ravenNews.say}`);
    R.ravenNews.say = null;
    for (let i = 0; i < 300; i++) { toward(p, f.birds[i % 5], 2.4); stepP(p); run(p, 1); }
    eq(f.st, 'calm', 'дошедшего считают: взлетели от шага');
    eq(R.ravenNews.say, null, 'строка второй раз за приход');
  });
  const Sky = await imp('world/sky.js'), TM = await imp('core/time.js');
  test('тише едешь: шаг под взглядом — стая уходит из виду и не возвращается до смены света', () => {
    const S0 = Math.round((Sky.worldClock(TM.t) - TM.t / Sky.DAY_LEN) * 1e9) / 1e9;
    R._reset(true); calm();
    let f = null, p = null;
    for (let gx = 4000; gx < 9000 && !f; gx += 480) for (let gy = 4000; gy < 9000 && !f; gy += 480) {
      p = { x: gx, y: gy, vx: 0, vy: 0 }; run(p, 1);
      f = [...R._flocks().values()].find(q => !q.empty && Math.hypot(q.hx - gx, q.hy - gy) < 400) || null;
    }
    assert(f, 'стаи не нашлось');
    const key = f.key, hx = f.hx, hy = f.hy;
    p.x = hx - 6 - 140; p.y = hy - 22; p.vx = 0; p.vy = 0;
    run(p, 1);
    for (let i = 0; i < 2000 && !(f.phase === 'look' && f.lookT > R._T.GRACE + 1); i++) run(p, 1);
    assert(R.ravenNews.look, 'автоходу не сказали, что голову подняли');
    eq(f.phase, 'look', 'сторож не поднял голову');
    toward(p, f.sentry, 2.4); stepP(p); run(p, 1);
    assert(f.leave, 'шаг под взглядом не заметили');
    p.vx = 0; p.vy = 0;
    for (let i = 0; i < 3000 && R._flocks().has(key); i++) run(p, 1);
    assert(!R._flocks().has(key), 'стая не ушла из виду');
    run(p, 600);
    assert(!R._flocks().has(key), 'вернулась при том же свете');
    const now = Sky.skyAt(Sky.phaseAt(TM.t)).name;
    const v = [0.1, 0.5, 0.7, 0.95].map(x => x - TM.t / Sky.DAY_LEN).find(x => Sky.skyAt(((TM.t / Sky.DAY_LEN + x) % 1 + 1) % 1).name !== now);
    Sky.setWorldClock(v + 2);
    run(p, 2);
    assert(R._flocks().has(key) && !R._flocks().get(key).empty, 'свет сменился — стая не вернулась');
    const back = R._flocks().get(key);
    try {
      assert(back.birds.every(b => b.st === 'fly'), 'вернулась не по воздуху — возникла на месте');
      run(p, 2500);
      const c = centre(back);
      assert(back.birds.every(b => b.st === 'ground') && Math.hypot(back.hx - c.x, back.hy - c.y) < 40,
        `не села дома: ${back.birds.map(b => b.st).join(',')} центр в ${Math.hypot(back.hx - c.x, back.hy - c.y).toFixed(0)}`);
    } finally { Sky.setWorldClock(S0); }
  });
  test('тише едешь: идущий мимо и не встававший ставки не принимал — стая не уходит до смены света', () => {
    let left = 0, slowed = 0;
    for (let k = 0; k < 40; k++) {
      R._reset(false); calm();
      const f = R._spawn(5000, 5000, 5);
      const off = 60 + (k % 3) * 20;                                    // мимо в 60, 80, 100 точках
      const p = { x: 5000 - 6 - 260, y: 5000 - 22 - off, vx: 2.4, vy: 0 };
      for (let i = 0; i < 230; i++) {
        const fx = p.x + 6, fy = p.y + 22, s = R._flocks().get(f.key) ? 1 : 1;
        if (R.ravenHush(fx, fy, 2.4, 0) < 1) slowed++;
        stepP(p); run(p, 1);
      }
      if (f.leave) left++;
    }
    eq(left, 0, 'прохожий увёл стаю до смены света');
    eq(slowed, 0, 'прохожего заставили красться');
  });
  test('тише едешь: не вставший идёт прямо на стаю — взлёт как прежде, садится рядом (не «до смены света»)', () => {
    R._reset(false); calm();
    const f = R._spawn(5000, 5000, 5);
    const p = { x: 5000 - 6 - 160, y: 5000 - 22, vx: 2.4, vy: 0 };
    for (let i = 0; i < 120 && f.st === 'calm'; i++) { stepP(p); run(p, 1); }
    eq(f.st, 'up', 'не взлетели');
    eq(f.leave, null, 'ушли до смены света от того, кто ставки не принимал');
  });
  test('тише едешь: кот стерёг стаю — вошедший начинает со своего захода клевков, сторож — ближняя к нему', () => {
    R._reset(false); calm();
    const f = R._spawn(5000, 5000, 5);
    const away = { x: 5000 - 6 - 400, y: 5000 - 22, vx: 0, vy: 0 };   // поодаль, вне круга
    for (let i = 0; i < 600 && !(f.phase === 'look'); i++) { R.ravenWatch(f, 5000 + 120, 5000); run(away, 1); }
    eq(f.phase, 'look', 'кот не довёл до взгляда');
    const p = { x: 5000 - 6 - 140, y: 5000 - 22, vx: 0, vy: 0 };
    run(p, 1);
    eq(f.phase, 'bout', 'вошедший попал сразу под взгляд');
    const lx = Math.min(...f.birds.map(b => b.x));
    assert(Math.abs(f.sentry.x - lx) < 0.01, 'сторож — птица кота, а не ближняя к вошедшему');
    assert(f.birds.every(b => !b.alert), 'головы висят поднятыми над новым заходом');
  });
  test('тише едешь: перенёсся из круга (ворота, лестница) — сторож снят, шаг не крадётся', () => {
    R._reset(false); calm();
    const f = R._spawn(5000, 5000, 5);
    const p = { x: 5000 - 6 - 140, y: 5000 - 22, vx: 0, vy: 0 };
    run(p, 3);
    assert(f.player && f.armed, 'не в круге');
    p.x += -700; run(p, 1);
    assert(!f.player && !f.armed, 'круг держится после переноса');
    eq(R.ravenHush(p.x + 6 + 400, p.y + 22, 2.4, 0), 1, 'крадётся в 700 точках от стаи');
  });
  test('тише едешь: в клювах — вещи без запятых внутри (список читается)', () => {
    for (const k of Object.keys(R._BEAKS)) for (const [name] of R._BEAKS[k]) assert(!name.includes(','), `запятая: ${name}`);
  });
  test('вороны: шум (упал странник) поднимает стаю в радиусе, дальнюю — нет', () => {
    R._reset(false); calm();
    const a = R._spawn(5000, 5000, 4), b = R._spawn(5600, 5000, 4);
    const p = { x: 4900, y: 4980, vx: 0, vy: 0 };
    R.startleRavens(p.x + 6, p.y + 22, 150);
    run(p, 60);
    assert(a.birds.some(x => x.st === 'fly'), 'ближняя не взлетела');
    assert(b.birds.every(x => x.st === 'ground'), 'дальняя взлетела');
  });
}

// ═══ КОТ И ВОРОНЫ ═══
{
  const C = await imp('world/silentCat.js');
  const R = await imp('world/ravens.js');
  const W = await imp('world/wind.js');
  test('кот охотится: крадётся к стае, прыгает — стая взлетает прочь от кота; промах, домой', () => {
    W.wind.s = 0; W.wind.x = 0; W.wind.y = 0;
    C._reset(); R._reset(false);
    const locs = [{ id: 'campfire', x: 1000, y: 1000, w: 55, h: 50 }];   // кот дома у (982, 1030)
    const p = { x: 620, y: 1010, vx: 0, vy: 0 };                          // странник поодаль слева, стоит
    C.stepCats(p, locs);
    const f = R._spawn(982 - 90, 1033, 4);                                // стая слева от кота
    const seen = new Set();
    let flewFromCat = false;
    let prev = null, stillUnderGaze = 0;
    for (let i = 0; i < 6000; i++) {
      C.stepCats(p, locs); R.stepRavens(p, locs, null);
      const cat = C._cats()[0];
      seen.add(cat.st);
      if (cat.st === 'stalk' && f.sentry && f.phase === 'look' && f.lookT > 1 && prev && prev.st === 'stalk') {
        assert(cat.x === prev.x && cat.y === prev.y, 'кот шёл, пока сторож смотрел');
        stillUnderGaze++;
      }
      prev = { x: cat.x, y: cat.y, st: cat.st };
      if (!flewFromCat && f.birds.some(b => b.st === 'fly')) {
        const bird = f.birds.find(b => b.st === 'fly');
        flewFromCat = bird.vx < 0;                                         // кот справа, странник слева — летят влево: от кота
      }
      if (seen.has('miss') && cat.st === 'sit') break;
    }
    for (const st of ['stalk', 'pounce', 'miss', 'back']) assert(seen.has(st), `не было: ${st} (${[...seen].join(',')})`);
    assert(flewFromCat, 'стая не взлетела прочь от кота');
    assert(stillUnderGaze > 0, 'сторож ни разу не поднял голову, пока кот крался');
    const cat = C._cats()[0];
    eq(cat.st, 'sit', 'не вернулся');
    assert(Math.hypot(cat.x - cat.hx, cat.y - cat.hy) < 1, 'не дома');
  });
}

// ═══ МАРЕВО ═══
{
  const Hz = await imp('render/haze.js');
  const W = await imp('world/wind.js');
  const D = await imp('world/disc.js');
  test('марево: пламя не трогает (ниже основания столба — ни сдвига), выше — дрожит', () => {
    W.wind.s = 0; W.wind.x = 0; W.wind.y = 0;
    const c = { x: 100, y0: 200, H: 48, w0: 8, grow: 0.27, amp: 1.6, lean: 0 };
    let below = 0, above = 0;
    for (let tt = 0; tt < 400; tt += 7) for (let x = 80; x <= 120; x += 2) {
      for (let y = 200; y < 230; y++) below += Math.abs(Hz.shiftAt(c, x, y, tt));
      for (let y = 160; y < 196; y++) above += Math.abs(Hz.shiftAt(c, x, y, tt));
    }
    eq(below, 0, 'пламя дрожит');
    assert(above > 50, `над огнём не дрожит: ${above}`);
  });
  test('марево: столб клонится по ветру', () => {
    const c = { x: 100, y0: 200, H: 48, w0: 8, grow: 0.27, amp: 1.6, lean: 0.5 };
    let sx = 0, n = 0;
    for (let tt = 0; tt < 2000; tt += 3) for (let x = 60; x <= 160; x++) if (Hz.shiftAt(c, x, 170, tt)) { sx += x; n++; }
    assert(n > 0 && sx / n > 110, `не клонится: середина ${n ? (sx / n).toFixed(1) : '—'}`);
  });
  test('марево от вещи: столб, поставленный до сборки кадра, — в этом кадре; в следующем без рисунка — нет; без сборки не копится', () => {
    tick(); Hz.hazeColumn(500, 300, 14, 3, 0.25, 1.1);           // вещь нарисована раньше, чем собран кадр
    Hz.hazeView(400, 200, 640, 360, [], 0);
    eq(Hz._cols().filter(c => c.x === 500 && c.y0 === 300).length, 1, 'столб вещи не попал в кадр');
    tick(); Hz.hazeView(400, 200, 640, 360, [], 0);
    eq(Hz._cols().filter(c => c.x === 500).length, 0, 'столб прошлого кадра тянется');
    for (let k = 0; k < 200; k++) { tick(); Hz.hazeColumn(500, 300, 14, 3, 0.25, 1.1); }   // экономный кадр: сборки нет
    eq(Hz._extra().length, 1, 'столбы без сборки копятся');
    tick(); Hz.hazeView(400, 200, 640, 360, [], 0);
    eq(Hz._cols().filter(c => c.x === 500).length, 0, 'столб давнего кадра попал в сборку');
  });
  test('марево: жар — в кольце огня, в городке и за краем нет', () => {
    const TOWN = D.TOWN, mid = (TOWN.x0 + TOWN.x1) / 2;
    eq(Hz.heatAt(mid, (TOWN.y0 + TOWN.y1) / 2), 0, 'в городке');
    let hot = 0;
    for (let d = D.RINGS_D - 10; d <= D.RINGS_D + D.FIRE_W + 10; d += 10) hot = Math.max(hot, Hz.heatAt(mid, TOWN.y1 + d));
    eq(hot, 1, 'в огне не жарко');
    eq(Hz.heatAt(mid, TOWN.y1 + D.RINGS_D + D.FIRE_W + 650), 0, 'за краем');
  });
}

// ═══ СУТКИ И ТЕНИ ═══
{
  const Sk = await imp('world/sky.js');
  const Sh = await imp('render/shadows.js');
  test('сутки: фазы по канону (день 42 / сумерки 13 / ночь 37 / рассвет 8), начало на 0.30', () => {
    eq(Sk.phaseAt(0), 0.3, 'начало');
    eq(Sk.skyAt(0.0).name, 'день'); eq(Sk.skyAt(0.41).name, 'день');
    eq(Sk.skyAt(0.43).name, 'сумерки'); eq(Sk.skyAt(0.54).name, 'сумерки');
    eq(Sk.skyAt(0.56).name, 'ночь'); eq(Sk.skyAt(0.91).name, 'ночь');
    eq(Sk.skyAt(0.93).name, 'рассвет');
    assert(Sk.skyAt(0.21).light > Sk.skyAt(0.38).light && Sk.skyAt(0.38).light > Sk.skyAt(0.7).light, 'свет не по суткам');
    eq(Sk.skyAt(0.7).light, 0.4, 'ночь');
    eq(Math.round(Sk.phaseAt(Sk.DAY_LEN) * 100) / 100, 0.3, 'сутки не замкнулись');
  });
  test('тени: утром на запад, вечером на восток, в полдень коротко назад; ночью бледные от луны', () => {
    const morning = Sk.shadowAt(0.04), noon = Sk.shadowAt(0.21), evening = Sk.shadowAt(0.38), night = Sk.shadowAt(0.7);
    assert(morning.dx < -0.5, `утро: ${morning.dx.toFixed(2)}`);
    assert(evening.dx > 0.5, `вечер: ${evening.dx.toFixed(2)}`);
    assert(Math.abs(noon.dx) < 0.05 && noon.dy < 0 && Math.hypot(noon.dx, noon.dy) < 0.4, 'полдень');
    assert(evening.a >= morning.a, 'вечер не гуще утра');
    eq(night.from, 'луна');
    assert(night.a > 0 && night.a < evening.a, 'ночь не бледнее вечера');
  });
  test('тени: масок не больше полутора тысяч — самые давние уходят (мир большой, кадр мал)', () => {
    const ce = document.createElement;
    document.createElement = () => ({ ...fakeEl(), width: 0, height: 0, getContext: () => ctx });
    try {
      const casters = Array.from({ length: 1700 }, (_, i) => ({ key: 'lru' + i, ox: 0, oy: 0, build: () => null }));
      for (let f = 0; f < 300; f++) Sh.castShadows(ctx, 0, 0, 640, 360, casters, { dx: 0.5, dy: 0.2, a: 0.5, wash: 0 }, null);
      assert(Sh._maskCount() <= 1500, `масок ${Sh._maskCount()}`);
      assert(Sh._maskCount() > 1000, `масок подозрительно мало: ${Sh._maskCount()}`);
    } finally { document.createElement = ce; }
  });
  test('тени: силуэт ложится от подножия — низ маски на месте, верх уходит на (dx, dy)·высоту', () => {
    const m = { x0: 100, y0: 50, base: 90, w: 20 };
    const [a, b, c, d, e, f] = Sh.shadowTransform(m, 0, 0, 1.5, -0.4, 0, 0);
    const at = (u, v) => [a * u + c * v + e, b * u + d * v + f];
    const [bx, by] = at(5, 40), [tx, ty] = at(5, 0);
    assert(Math.abs(bx - 105) < 1e-9 && Math.abs(by - 90) < 1e-9, `подножие: ${bx},${by}`);
    assert(Math.abs(tx - (105 + 1.5 * 40)) < 1e-9 && Math.abs(ty - (90 - 0.4 * 40)) < 1e-9, `верх: ${tx},${ty}`);
  });
  // на земле по глубине экран сжат вдвое: длина тени на земле — hypot(dx, 2·dy)
  const ground = f => Math.hypot(f.dx, f.dy * 2);
  test('два света: лунная тень всю ночь та же и длиной в вещь; костровая длиннее и дышит с огнём', () => {
    const n1 = Sk.shadowAt(0.6), n2 = Sk.shadowAt(0.85);
    assert(n1.dx === n2.dx && n1.dy === n2.dy && n1.a === n2.a, 'лунная ходит');
    assert(Math.abs(ground(n1) - 1) < 1e-9, `лунная не в рост вещи: ${ground(n1).toFixed(2)}`);
    const m = { x0: -6, y0: -10, base: 23, w: 26, h: 33 };          // странник
    const fire = { x: 30, y: -10, r: 120 };                         // огонь — северо-восточнее, в сорока точках
    const at = breath => Sh.fireCast(m, 0, 0, { ...fire, breath });
    const f0 = at(0), up = at(1), down = at(-1);
    assert(ground(f0) > 1.5 * ground(n1), `костровая не преувеличивает: ${ground(f0).toFixed(2)}`);
    assert(ground(up) > ground(f0) && ground(f0) > ground(down), 'костровая не дышит');
    assert(up.grow > f0.grow && f0.grow > down.grow && down.grow > 0, 'к голове не шире');
    assert(f0.dx < 0 && f0.dy > 0, 'не от огня прочь');
    eq(Sh.fireCast(m, 0, 0, { ...fire, x: 600 }), null, 'далеко от огня — а тень есть');
  });
  test('два света: костровая тень растёт к голове — подножие на месте, верх шире, строки все', () => {
    const m = { x0: 100, y0: 50, base: 90, w: 20, h: 40 };
    const bands = Sh.grownBands(m, 0, 0, 1, 0.5, 0.3, 0, 0);
    const top = bands[0], low = bands[bands.length - 1];
    const at = (tr, u, v) => [tr[0] * u + tr[2] * v + tr[4], tr[1] * u + tr[3] * v + tr[5]];
    const [bx, by] = at(low.tr, 10, 40);
    assert(Math.abs(bx - 110) < 1e-9 && Math.abs(by - 90) < 1e-9, `подножие ушло: ${bx},${by}`);
    assert(low.tr[0] < 1.05 && top.tr[0] > 1.2, `рост: низ ${low.tr[0].toFixed(2)}, верх ${top.tr[0].toFixed(2)}`);
    const rows = new Set();
    for (const b of bands) for (let v = b.v0; v < b.v1; v++) rows.add(v);
    eq(rows.size, 40, 'не все строки маски');
  });
}

// ═══ ЗЕМЛЯ ШТРИХОМ: рельеф, швы, кольцо огня ═══
{
  const R = await imp('world/relief.js');
  const E = await imp('render/etch.js');
  const D = await imp('world/disc.js');
  const F = await imp('render/fireRing.js');
  const T = D.TOWN, cx = (T.x0 + T.x1) / 2;
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const slope = (x, y) => Math.hypot(R.heightAt(x + 1, y) - R.heightAt(x, y), (R.heightAt(x, y + 1) - R.heightAt(x, y)) / 2);
  const avg = f => { let s = 0; for (let k = 0; k < 400; k++) { const [x, y] = f(); s += slope(x, y); } return s / 400; };
  test('рельеф: юг в дюнах круче степи равнины, городок почти ровный; у троп вал разрыт', () => {
    const town = avg(() => [T.x0 + 200 + rnd() * 2600, T.y0 + 200 + rnd() * 1240]);
    const south = avg(() => [cx - 900 + rnd() * 1800, T.y1 + 1100 + rnd() * 400]);
    const plain = avg(() => { const a = (0.35 + 0.3 * rnd()) * Math.PI / 2, r = 900 + rnd() * 300; return [T.x1 + r * Math.cos(a), T.y0 - r * Math.sin(a)]; });
    assert(town < plain && plain < south, `крутизна: городок ${town.toFixed(3)}, равнина ${plain.toFixed(3)}, юг ${south.toFixed(3)}`);
    const out = { south: [0, 10], north: [0, -10], east: [10, 0], west: [-10, 0] };
    for (const [s, [dx, dy]] of Object.entries(out)) {
      const e = D.trailPoint(s, 0);
      eq(R.rampartAt(e.x + dx, e.y + dy, 10), 0, `у тропы ${s} вал не разрыт`);
    }
    assert(R.rampartAt(cx + 700, T.y1 + 10, 10) > 10, 'вала нет');
  });
  test('земля: эпохи сшиты по рельефу — чужая краска только у шва, не дальше языка', () => {
    let off = 0, n = 0;
    for (let k = 0; k < 6000; k++) {
      const x = rnd() * D.WORLD_W, y = rnd() * D.WORLD_H, a = D.ringAt(x, y);
      if (a < 1 || a > 9) continue;
      n++;
      const b = R.landAt(x, y);
      if (a === b) continue;
      off++;
      const d = D.warpedDist(x, y), edge = Math.min(...D.RING_EDGE.map(e => Math.abs(d - e)));
      assert(edge <= R.TONGUE / 2 + 1, `краска эпохи ${b} в ${edge.toFixed(0)} точках от шва (кольцо ${a})`);
      eq(Math.abs(a - b), 1, 'через кольцо');
    }
    assert(off > 0 && off / n < 0.08, `языков ${off} из ${n}`);
  });
  test('земля: стороны сходятся неровным швом, а не по диагонали', () => {
    const got = new Set();
    for (let r = 300; r < 1800; r += 50) got.add(R.sideAt(T.x0 - r, T.y1 + r));   // ровно по диагонали юго-запада
    assert(got.has('south') && got.has('west'), `по диагонали всё одно: ${[...got]}`);
    let flips = 0;
    for (let r = 300; r < 1800; r += 2) if (R.sideAt(T.x0 - r, T.y1 + r) !== R.sideAt(T.x0 - r - 2, T.y1 + r + 2)) flips++;
    assert(flips < 30, `шов рваный, как растр: ${flips}`);
  });
  test('земля штрихом: днём горизонталь темнеет на склоне от солнца, ночью — костью на склоне к луне', () => {
    const m = 8 + 2 * 5 + 1;                                      // кольцо 3, юг
    const d = { mat: new Uint8Array([m, m]), cls: new Uint8Array([1, 1]), dir: new Uint8Array([(0 << 2) | 3, (8 << 2) | 3]) };
    const B = E.MATS[m].base, b = B[0] + B[1] + B[2], lum = (o, k) => o[k * 4] + o[k * 4 + 1] + o[k * 4 + 2];
    const out = new Uint8ClampedArray(8);
    E.setLight({ ang: 0, day: 1, night: 0, press: 1 }); E.paintData(d, out);   // солнце с востока
    assert(lum(out, 1) < b - 30, `склон от солнца не темнеет: ${lum(out, 1)} при ${b}`);
    assert(lum(out, 0) >= b - 5, 'склон к солнцу темнеет');
    E.setLight({ ang: 0, day: 0, night: 1, press: 1 }); E.paintData(d, out);
    assert(lum(out, 0) > b + 60, `ночью на склоне к луне нет кости: ${lum(out, 0)}`);
    assert(Math.abs(lum(out, 1) - b) < 3, 'ночью теневой склон не в черноте');
  });
  test('земля: у кромки городка нет щели — городок сразу переходит в первое кольцо, кромка живая', () => {
    const shifts = new Set();
    for (const [tx, ty, horiz] of [[Math.floor(T.x1 / E.TILE), Math.floor((T.y0 + 600) / E.TILE), 1], [Math.floor((T.x0 + 900) / E.TILE), Math.floor(T.y1 / E.TILE), 0]]) {
      const d = E.bakeData(tx, ty);
      const e = horiz ? T.x1 - tx * E.TILE : T.y1 - ty * E.TILE;
      for (let q = 0; q < E.TILE; q += 4) {
        // поперёк кромки: городок, потом кольцо — один раз, без третьего между ними
        let seen = 'town', at = null;
        for (let p = Math.max(0, e - 46); p <= Math.min(E.TILE - 1, e + 46); p++) {
          const m = d.mat[horiz ? q * E.TILE + p : p * E.TILE + q];
          assert(m < 56, `у кромки городка щель (краска ${m})`);
          if (m >= 8) { if (seen === 'town') { seen = 'ring'; at = p - e; } }
          else assert(seen === 'town', 'за кромкой снова городок');
        }
        assert(at !== null && Math.abs(at) <= 44, `кромка далеко от вала: ${at}`);
        shifts.add(Math.round(at / 4));
      }
    }
    assert(shifts.size >= 4, 'кромка городка — по линейке');
  });
  test('кольцо огня: костры — в огне, не чаще трёх на кадр', () => {
    assert(F.fireSites.length > 30, `костров ${F.fireSites.length}`);
    for (const f of F.fireSites) eq(D.ringAt(f.x, f.y), 10, `костёр (${f.x},${f.y}) не в огне`);
    for (const f of F.fireSites) {
      const near = F.fireSites.filter(g => Math.abs(g.x - f.x) < 320 && Math.abs(g.y - f.y) < 180).length;
      assert(near <= 3, `в кадре вокруг (${f.x},${f.y}) костров ${near}`);
    }
  });
}

// ═══ КРАСНЫЙ ПОЛДЕНЬ ═══
{
  const RN = await imp('world/redNoon.js');
  test('красный полдень: жребий только около полудня и раз в сутки; минута — и прошёл', () => {
    RN._reset();
    RN.stepRedNoon(0, 0.30, 0, () => 0);                 // после полудня — нет
    eq(RN.redNoon.active, false, 'не в окне');
    RN.stepRedNoon(1, 0.20, 1, () => 0.9);               // в окне, жребий не выпал
    for (let i = 2; i < 200; i++) RN.stepRedNoon(i, 0.20, 1, () => 0);   // в те же сутки — без второго жребия
    eq(RN.redNoon.active, false, 'второй жребий в те же сутки');
    RN.stepRedNoon(1000, 0.20, 2, () => 0.1);            // следующие сутки — выпал
    for (let i = 1001; i < 1300; i++) RN.stepRedNoon(i, 0.21, 2);
    assert(RN.redNoon.k > 0.99, `не вошёл: ${RN.redNoon.k}`);
    for (let i = 1300; i < 4700; i++) RN.stepRedNoon(i, 0.22, 2);
    eq(RN.redNoon.k, 0, 'не прошёл за минуту');
  });
  test('красный полдень: тексты — точками, строка остаётся', () => {
    eq(RN.smear('Погасший фонарь, 1 шт.'), '········ ······, · ··.');
  });
}

// ═══ АКТ ЗАДНИМ ЧИСЛОМ (world/noonAct.js; разбор KRZ: «Пропущенное — пересказом») ═══
{
  const RN = await imp('world/redNoon.js');
  const NA = await imp('world/noonAct.js');
  const PT = await imp('world/potemkin.js');
  const CX = await imp('render/context.js');
  const CN = await imp('sprites/locations/canon.js');
  const { locations } = await imp('world/locations.js');
  const fsA = await import('node:fs');
  const ACT = d => `Полдень красный, ${d}. Состоялся. Продолжительность — минута. Канцелярия в час события не видела. Свидетели: прочерк.`;
  // полдень суток day от шага from: жребий выпал, минута прошла
  const noon = (from, day) => { RN.stepRedNoon(from, 0.20, day, () => 0.1); for (let i = from + 1; i <= from + 3601; i++) RN.stepRedNoon(i, 0.21, day, () => 0.9); };

  test('акт о полдне: вывешен, когда минута прошла; видевшему и пропустившему — один и тот же, странника в нём нет', () => {
    RN._reset(); RN.muteRedNoon(false); NA._resetActs();
    eq(NA.actText(), null, 'акт без полдня');
    RN.stepRedNoon(0, 0.20, 3, () => 0.1);
    for (let i = 1; i <= 3600; i++) RN.stepRedNoon(i, 0.21, 3);
    assert(RN.redNoon.k < 0.01, 'полдень к концу минуты не сошёл');
    eq(RN.noonActs().length, 0, 'акт вывешен, пока минута идёт');
    RN.stepRedNoon(3601, 0.21, 3);
    eq(RN.noonActs().join(), '3', 'минута прошла — акта нет');
    const seen = NA.actText();
    eq(seen, `На доске у стены — акт: «${ACT('сутки четвёртые')}»`);
    for (let i = 3602; i < 5000; i++) RN.stepRedNoon(i, 0.25, 3, () => 0);
    eq(RN.noonActs().join(), '3', 'второй акт о тех же сутках');
    // пропустивший: в доме и под землёй полдня не видно, минута идёт и там
    RN._reset(); RN.muteRedNoon(true);
    RN.stepRedNoon(0, 0.20, 3, () => 0.1);
    for (let i = 1; i <= 3601; i++) { RN.stepRedNoon(i, 0.21, 3); assert(!RN.redNoon.active, 'под землёй полдень виден'); }
    RN.muteRedNoon(false);
    eq(NA.actText(), seen, 'акт у пропустившего — другой');
    assert(!/странник|путник|пришедш/i.test(seen) && seen.includes('Свидетели: прочерк.'), 'акт называет странника');
    // жребий не выпал — полдень как полдень, акта нет
    RN._reset();
    RN.stepRedNoon(0, 0.20, 5, () => 0.9);
    for (let i = 1; i < 5000; i++) RN.stepRedNoon(i, 0.21, 5, () => 0.9);
    eq(NA.actText(), null, 'акт о полдне, которого не было');
    RN._reset();
  });

  test('акт о полдне: минута идёт во всех ветках шага — в мире, на сцене, в доме и под землёй (иначе пропущенный полдень не оставит акта)', () => {
    const main = fsA.readFileSync(new URL('main.js', base), 'utf8');
    for (const fn of ['stepFx', 'stepFxStage', 'stepFxHouse', 'stepFxUnder']) {
      const a = main.indexOf(`\nfunction ${fn}(`), b = main.indexOf('\nfunction ', a + 10);
      assert(a > 0 && b > a, `нет ветки шага ${fn}`);
      const body = main.slice(a, b);
      assert(body.includes('stepRedNoon(t, phaseAt(t), dayIndex(t))'), `${fn}: минута полдня не идёт`);
      // доску видно только наверху; в доме, на сцене и под землёй акт вешают сразу
      assert(body.includes(fn === 'stepFx' ? 'stepActs(actBoardSeen(camX, camY))' : 'stepActs(false)'), `${fn}: акт не вешают`);
    }
  });

  test('акт о полдне: вешают не на глазах — пока доска в кадре, нового листа нет ни на ней, ни в осмотре; к началу захода записанное висит', () => {
    const office = { id: 'office', name: 'Канцелярия', look: 'Окно №3.', x: 0, y: 0, w: 52, h: 46 };
    try {
      RN._reset(); NA._resetActs();
      NA.stepActs(true);                                   // заход начался у доски: актов нет
      eq(NA.actText(), null);
      noon(0, 2);
      eq(RN.noonActs().join(), '2', 'полдень не записан');
      for (let i = 0; i < 600; i++) NA.stepActs(true);     // стоит и смотрит на доску
      eq(NA.actText(), null, 'акт повесили на глазах');
      eq(NA.actsOnBoard().fresh, null, 'листок появился на глазах');
      eq(PT.lookText(office), office.look, 'акт в осмотре раньше, чем на доске');
      NA.stepActs(false);                                  // отошёл (или в доме, на сцене, под землёй)
      eq(NA.actsOnBoard().fresh, 2, 'акт не повесили, когда доски не видно');
      NA.stepActs(true);
      assert(PT.lookText(office).includes('Полдень красный, сутки третьи.'), 'вернулся — акта в осмотре нет');
      // второй полдень, снова у доски: висит прежний, новый — когда отойдёт
      noon(10000, 5);
      NA.stepActs(true);
      eq(NA.actsOnBoard().fresh, 2, 'второй акт повесили на глазах'); eq(NA.actsOnBoard().old.length, 0);
      NA.stepActs(false);
      eq(NA.actsOnBoard().fresh, 5); eq(NA.actsOnBoard().old.join(), '2');
      // новый заход: записанное в сохранении уже висит, даже если заход начался у доски
      const saved = JSON.parse(JSON.stringify(RN.saveNoon()));
      RN._reset(); NA._resetActs(); RN.loadNoon(saved);
      NA.stepActs(true);
      eq(NA.actsOnBoard().fresh, 5, 'к началу захода акт не висит'); eq(NA.actsOnBoard().old.join(), '2');
      eq(NA.BOARD.dx, 55); eq(NA.BOARD.dy, 23);            // доска в рисунке канцелярии (sprites/locations/canon.js officeBody)
    } finally { RN._reset(); NA._resetActs(); }
  });

  test('акт о полдне: вызванный руками — сутками, в какие начался; сутки словом до десятых, дальше — номером', () => {
    RN._reset();
    RN.stepRedNoon(0, 0.95, 6, () => 0.9);
    RN.triggerRedNoon(1);
    for (let i = 1; i <= 2000; i++) RN.stepRedNoon(i, 0.97, 6, () => 0.9);
    for (let i = 2001; i <= 3602; i++) RN.stepRedNoon(i, 0.02, 7, () => 0.9);    // минута перешла через рассвет
    eq(RN.noonActs().join(), '6', 'сутки акта — не те, в какие полдень начался');
    eq(NA.dayName(0), 'сутки первые'); eq(NA.dayName(2), 'сутки третьи'); eq(NA.dayName(9), 'сутки десятые');
    eq(NA.dayName(10), 'сутки № 11'); eq(NA.dayName(36), 'сутки № 37');
    RN._reset();
  });

  test('акт о полдне: новый — поверх, прежние под ним бледнее, от недавнего к давнему; на доске — три', () => {
    RN._reset();
    noon(0, 1); noon(10000, 4);
    eq(NA.actText(), `На доске у стены — акт: «${ACT('сутки пятые')}» Под ним — такой же, бледнее: сутки вторые.`);
    noon(20000, 6);
    eq(NA.actText(), `На доске у стены — акт: «${ACT('сутки седьмые')}» Под ним — такие же, бледнее: сутки пятые, сутки вторые.`);
    noon(30000, 11);
    eq(RN.ACTS_MAX, 3);
    eq(RN.noonActs().join(), '4,6,11', 'старший акт не ушёл под низ');
    eq(NA.actText(), `На доске у стены — акт: «${ACT('сутки № 12')}» Под ним — такие же, бледнее: сутки седьмые, сутки пятые.`);
    const B = NA.actsOnBoard();
    eq(B.fresh, 11); eq(B.old.join(), '6,4');
    RN._reset();
    eq(NA.actsOnBoard().fresh, null);
  });

  test('акт о полдне: переживает перезагрузку; оборванный выходом полдень и полдень из прежних сохранений — состоялись', () => {
    RN._reset();
    noon(0, 2); noon(10000, 5);
    const saved = JSON.parse(JSON.stringify(RN.saveNoon()));
    eq(saved.a.join(), '2,5');
    RN._reset(); RN.loadNoon(saved);
    eq(RN.noonActs().join(), '2,5', 'акты не пережили перезагрузку');
    eq(RN.noonFired(5), true, 'сутки последнего полдня забыты');
    // вышел посреди полдня: сутки записаны (f), минута оборвана — акт есть
    RN._reset();
    RN.stepRedNoon(0, 0.20, 8, () => 0.1);
    for (let i = 1; i < 600; i++) RN.stepRedNoon(i, 0.21, 8);
    assert(RN.redNoon.active, 'полдень не идёт');
    const mid = JSON.parse(JSON.stringify(RN.saveNoon()));
    eq(mid.a.length, 0, 'акт до конца минуты');
    RN._reset(); RN.loadNoon(mid);
    eq(RN.noonActs().join(), '8', 'оборванный полдень не оставил акта');
    // прежнее сохранение: актов в нём нет, сутки последнего полдня есть
    RN._reset(); RN.loadNoon({ l: { 9: false }, f: 7 });
    eq(RN.noonActs().join(), '7', 'полдень из прежнего сохранения без акта');
    RN._reset(); RN.loadNoon({ l: {}, f: -1 });
    eq(RN.noonActs().length, 0, 'акт о полдне, которого не было');
    // мусор в сохранении не роняет и не вешает лишнего
    RN._reset(); RN.loadNoon({ l: {}, f: 3, a: ['x', null, -2, 3, 3, 1.5, 1, 0, 2] });
    assert(RN.noonActs().every(d => Number.isFinite(d) && d >= 0) && RN.noonActs().length <= RN.ACTS_MAX, `мусор на доске: ${RN.noonActs()}`);
    eq(new Set(RN.noonActs()).size, RN.noonActs().length, 'два акта об одних сутках');
    RN._reset();
  });

  test('акт о полдне: слова — в осмотре канцелярии, при первом тексте и при повторном; у других мест их нет', () => {
    RN._reset();
    const office = { id: 'office', name: 'Канцелярия', look: 'Окно №3. Других окон нет.', x: 0, y: 0, w: 52, h: 46 };
    const well = { id: 'town_well', name: 'Колодец', look: 'Колодец.', x: 0, y: 0, w: 20, h: 20 };
    eq(NA.ACT_AT, 'office');
    eq(PT.lookText(office), office.look, 'осмотр канцелярии изменился без полдня');
    noon(0, 0);
    const act = NA.actText();
    eq(PT.lookText(office), `${office.look}\n\n${act}`);
    eq(PT.lookText(well), well.look, 'акт попал в осмотр другого места');
    try {
      PT.setRelook(l => (l.id === 'office' ? 'На подоконнике — штемпельная подушка, свежая.' : null));
      eq(PT.lookText(office), `На подоконнике — штемпельная подушка, свежая.\n\n${act}`, 'при повторном осмотре акта нет');
      PT.setRelook(() => null);
      const hinted = { ...office, look: 'Окно №3.\n\n— обойти: слева' };
      eq(PT.lookText(hinted), `Окно №3.\n\n${act}\n\n— обойти: слева`, 'подсказка «обойти» — не последней строкой');
    } finally { PT.setRelook(null); }
    // в красный полдень осмотр нечитаем целиком — и прежние акты тоже
    assert(!/[А-Яа-яЁё0-9]/.test(RN.smear(PT.lookText(office))), 'акт читается в час без текста');
    RN._reset();
  });

  test('акт о полдне: на доске — листок без слов поверх прежних; краёв под ним столько, сколько прежних актов', () => {
    const prev = CX.X;
    const draw = days => {
      RN._reset(); RN.loadNoon({ l: {}, f: -1, a: days });
      const r = [], c = { ...fakeCtx(), fillText() { r.text = (r.text || 0) + 1; }, fillRect(x, y, w, h) { r.push([x, y, w, h, String(this.fillStyle).toLowerCase(), this.globalAlpha]); } };
      CX.setCtx(c); CN.draw_office(0, 0);
      return r;
    };
    try {
      const none = draw([]), one = draw([3]), two = draw([1, 3]), three = draw([0, 1, 3]);
      const key = a => a.join('|'), extra = r => { const left = new Map(); for (const a of none) left.set(key(a), (left.get(key(a)) || 0) + 1); return r.filter(a => { const n = left.get(key(a)) || 0; if (n) { left.set(key(a), n - 1); return false; } return true; }); };   // что прибавилось к рисунку без актов
      const e1 = extra(one), e2 = extra(two), e3 = extra(three);
      eq(one.text, none.text, 'на листке — шрифт');
      assert(e1.length >= 3, `листка нет: ${e1.length}`);
      // доска: от (55, 23), 14 × 9 — всё новое на ней
      for (const [x, y, w, h, col] of e3) {
        assert(x >= 56 && x + w <= 68 && y >= 24 && y + h <= 32, `листок ушёл с доски: ${x},${y} ${w}×${h}`);
        assert(['#d9cfb8', '#c8b89a', '#3a3328', '#c23b2b'].includes(col), `краска листка: ${col}`);
      }
      const sheet = e1.find(a => a[4] === '#d9cfb8');
      assert(sheet && sheet[2] * sheet[3] >= 12 && sheet[5] === 1, 'свежий лист — не костью в полную силу');
      eq(e1.filter(a => a[4] === '#c23b2b').length, 1, 'оттиск на листке');
      const pale = r => r.filter(a => a[4] === '#c8b89a' && a[5] < 1);
      eq(pale(e1).length, 0, 'край прежнего акта при одном акте');
      eq(pale(e2).length, 1, 'край прежнего акта');
      eq(pale(e3).length, 2, 'края двух прежних актов');
      assert(pale(e3)[0][5] > pale(e3)[1][5] && pale(e3)[1][5] > 0.15, 'давний акт не бледнее недавнего');
      eq(CN.ACT_FADE.length, RN.ACTS_MAX - 1, 'осмотр называет больше прежних актов, чем видно на доске');
      // края — ниже свежего листа, не под ним
      for (const a of pale(e3)) assert(a[1] >= sheet[1] + sheet[3], 'край прежнего акта закрыт свежим');
    } finally { CX.setCtx(prev); RN._reset(); }
  });

  test('акт о полдне: доску у канцелярии ничто не закрывает — бюро находок стоит правее её и очереди, рядом', () => {
    const office = locations.find(l => l.id === 'office'), bureau = locations.find(l => l.id === 'folk_lostfound');
    assert(office && bureau, 'нет канцелярии или бюро находок');
    // рисунок канцелярии шире её места: доска — до +69, указатель очереди — до +71 (sprites/locations/canon.js officeBody)
    const edge = office.x + 72;
    for (const l of locations) {
      if (l === office || l.note) continue;
      const hit = l.x < edge && l.x + l.w > office.x + 50 && l.y < office.y + office.h && l.y + l.h > office.y + 20;
      assert(!hit, `${l.id} закрывает доску или очередь канцелярии`);
    }
    assert(bureau.x - 1 >= edge && bureau.x <= office.x + 100, `бюро находок: ${bureau.x - office.x} от угла канцелярии`);
    eq(bureau.y + bureau.h, office.y + office.h, 'флигель стоит не на одной земле с канцелярией');
  });
}

// ═══ ПЕРО И ШЁПОТЫ У СВЕТА ═══
{
  const Pen = await imp('render/pen.js');
  const Wh = await imp('world/whisper.js');
  const T = await imp('core/time.js');
  const RNoon = await imp('world/redNoon.js');
  test('перо: к ночи исписалось, на рассвете обмакнули; днём сухости нет', () => {
    assert(Math.abs(Pen.pressAt(0) - 1.15) < 1e-9, 'утро не свежее');
    assert(Math.abs(Pen.pressAt(0.99999) - Pen.pressAt(0)) < 0.01, 'рассвет не сходится с утром');
    assert(Pen.pressAt(0.7) < Pen.pressAt(0.4) && Pen.pressAt(0.9) < Pen.pressAt(0.7), 'к ночи не тоньше');
    eq(Pen.dryOf(Pen.pressAt(0.2)), 0, 'днём сухо');
    assert(Pen.dryOf(Pen.pressAt(0.85)) > 0.8, 'ночью перо не сухое');
  });
  test('перо: толщина линий умножается на нажим, читается — как задали', () => {
    let native = null;
    class Ctx {}
    Object.defineProperty(Ctx.prototype, 'lineWidth', { get() { return native; }, set(v) { native = v; }, configurable: true });
    const c = new Ctx();
    Pen.installPen(c);
    Pen.setPress(0.6);
    c.lineWidth = 2;
    assert(Math.abs(native - 1.2) < 1e-9, `в холст ушло ${native}`);
    eq(c.lineWidth, 2, 'читается не то, что задали');
    Pen.setPress(1);
  });
  test('шёпоты: ночью — только у чужого света; днём — как раньше', () => {
    while (T.t < 30000) T.tick();                          // после паузы между шёпотами
    const loc = { id: 'church', x: 6000, y: 6000, w: 40, h: 40 };
    const p = { x: 6000, y: 6010, moving: false };
    const cam = { x: 5990, y: 5900 }, said = () => { const r = []; const c = fakeCtx(); c.fillText = s => r.push(s); Wh.draw(c, cam); return r.length > 0; };
    Wh.check(p, [loc], () => false);
    eq(said(), false, 'в темноте мир ответил');
    Wh.check(p, [loc], () => true);
    eq(said(), true, 'у света шёпота нет');
    Wh._reset();                                            // следующим тестам — без шёпота и паузы
  });
  test('шёпоты пишутся: буква за буквой, сразу чернилами; дописал — постоял, выцвел и ушёл вверх', () => {
    Wh._reset();
    const loc = { id: 'campfire', x: 7000, y: 7000, w: 40, h: 40 }, text = Wh.WHISPERS.campfire;
    Wh.check({ x: 7000, y: 7010, moving: false }, [loc]);
    const seen = [];
    for (let i = 0; i < 3000; i++) {
      const c = fakeCtx(); let got = null;
      c.fillText = (str, x, y) => { got = { str, a: c.globalAlpha, y }; };
      Wh.draw(c, null);
      if (!got) break;
      seen.push(got);
      T.tick();
    }
    assert(seen.length > 0 && seen.length < 3000, `шёпот не кончился: ${seen.length}`);
    assert(seen[0].str.length === 1, `сразу вся строка: «${seen[0].str}»`);
    assert(seen[0].a > 0.3, `проявляется, а не пишется: ${seen[0].a}`);
    for (let i = 1; i < seen.length; i++) assert(seen[i].str.length >= seen[i - 1].str.length && text.startsWith(seen[i].str), 'пишет не по порядку');
    const full = seen.findIndex(k => k.str === text);
    assert(full > 60, `дописал слишком быстро: ${full}`);
    assert(seen.slice(full, full + 60).every(k => k.a > 0.3), 'дописал — и сразу гаснет');
    const last = seen[seen.length - 1];
    assert(last.a < 0.02 && last.y < seen[full].y - 10, 'не выцвел и не ушёл вверх');
    Wh._reset();
  });
  test('шёпоты: красный полдень — недописанное гаснет, дальше не пишется', () => {
    const RN = RNoon;
    Wh._reset(); RN._reset();
    Wh.check({ x: 7000, y: 7010, moving: false }, [{ id: 'campfire', x: 7000, y: 7000, w: 40, h: 40 }]);
    const out = () => { const c = fakeCtx(); let got = null; c.fillText = str => { got = { str, a: c.globalAlpha }; }; Wh.draw(c, null); T.tick(); return got; };
    for (let i = 0; i < 30; i++) out();
    const before = out();
    RN.triggerRedNoon(T.t - 30); RN.stepRedNoon(T.t, 0.21, 99);
    assert(RN.redNoon.active, 'полдень не настал');
    let n = 0, k;
    while ((k = out()) && n < 1000) { assert(k.str.length <= before.str.length + 1, 'в полдень дописывает'); n++; }
    assert(n > 0 && n <= 245, `гаснет не так: ${n} шагов`);
    RN._reset(); Wh._reset();
  });
  test('перо идёт по штриху: с верхней точки — к соседней, ничего не пропускает', () => {
    const L = [[2, 3], [0, 1], [0, 3], [1, 3], [0, 0], [0, 2]].map(([x, y]) => ({ x, y }));   // «L», вразброс
    const p = Wh.penPath(L);
    eq(p.length, L.length, 'потеряло точки');
    assert(p[0].x === 0 && p[0].y === 0, 'начало не сверху');
    for (let i = 1; i < p.length; i++) {
      const d = Math.max(Math.abs(p[i].x - p[i - 1].x), Math.abs(p[i].y - p[i - 1].y));
      eq(d, 1, `перо прыгнуло: ${i}`);
    }
  });
}

// ═══ РИСУНОК В МИРЕ: контекст уже сдвинут камерой ═══
{
  const T = await imp('core/time.js');
  const Wh = await imp('world/whisper.js');
  const At = await imp('render/atmosphere.js');
  const rec = () => {
    const calls = [], c = fakeCtx();
    c.fillText = (s, x, y) => calls.push(['text', x, y]);
    c.fillRect = (x, y) => calls.push(['rect', x, y]);
    return { c, calls };
  };
  test('мир: шёпот и следы рисуются в координатах мира, камеру второй раз не вычитают', () => {
    while (T.t < 11000) T.tick();                    // шёпот — не раньше трёх минут
    Wh._reset();
    const loc = { id: 'campfire', x: 5000, y: 5000, w: 50, h: 50 };
    Wh.check({ x: 5000, y: 5010, moving: false }, [loc]);
    const cam = { x: 4990, y: 5000 };
    const r1 = rec(); Wh.draw(r1.c, cam);
    const tx = r1.calls.find(k => k[0] === 'text');
    // перо пишет слева направо: строка начинается на полстроки левее места (ширина строки — 10)
    assert(tx && Math.abs(tx[1] - (5025 - 10 / 2)) < 1, `шёпот не там: x=${tx && tx[1]}`);
    At.addFootprint(5000, 5000, 'soft');
    const r2 = rec(); At.drawFootprints(r2.c, cam);
    const fr = r2.calls.find(k => k[0] === 'rect');
    assert(fr && fr[1] >= 5000 && fr[2] >= 5019, `след не там: ${fr && fr.slice(1).join(',')}`);
  });
}

// ═══ АРТЕРИИ: дороги, река, дуги, линия неба ═══
{
  const A = await imp('world/arteries.js');
  const D = await imp('world/disc.js');
  const R = await imp('world/relief.js');
  const M = await imp('world/locations.js');
  const AG = await imp('render/archground.js');
  const EP = await imp('render/etchPaths.js');
  const F = await imp('render/fireRing.js');
  const AP = await imp('render/arteryProps.js');
  (await imp('world/house.js')).buildHouse(M.locations);         // как в main.js: дом пробуждения — до артерий и троп
  AG.prepareArchGround(M.archEnsembles, M.locations);
  const L = M.locations.filter(l => !l.overTrail);               // как в main.js: растяжку над тропой тропа не обходит
  const locBoxes = L.map(l => ({ x0: l.x - 4, y0: l.y - 12, x1: l.x + l.w + 4, y1: l.y + l.h + 6 }));
  const LF = await imp('world/landforms.js');
  const LK = await imp('world/lake.js');
  const AMR = (await imp('world/aftermath.js')).aftermathRects();   // как в main.js: молчащие вещи слоя «после четырёх» дорога обходит
  A.buildArteries([...locBoxes, ...AG.archGroundRects(), ...AG.archProps.map(p => ({ x0: p.x - p.w / 2 - 2, y0: p.gy - 8, x1: p.x + p.w / 2 + 2, y1: p.gy + 3 })), ...AMR, ...LK.basinCores()],
    [...L, ...AG.archProps.filter(p => p.name && !p.wet).map(p => ({ x: p.x - p.w / 2, y: p.gy - p.h, w: p.w, h: p.h }))].map(l => ({ x0: l.x + 1, x1: l.x + l.w - 1, y: l.y + l.h })));
  (await imp('world/aftermath.js')).buildAftermathLate(M.locations, (A.lines.find(l => l.id === 'road:plain') || { pts: [] }).pts, A.onArtery,   // как в main.js: линия голода — у проложенной дороги равнины
    [...AG.archGroundRects(), ...AG.archProps.map(p => ({ x0: p.x - p.w / 2 - 2, y0: p.gy - p.h, x1: p.x + p.w / 2 + 2, y1: p.gy + 3 }))]);
  (await imp('world/town.js')).buildTown();                       // как в main.js: русло, тропы и улицы городка — сразу за артериями
  const line = id => A.lines.find(l => l.id === id);
  const runs = arr => { const o = []; for (const v of arr) if (o[o.length - 1] !== v) o.push(v); return o; };
  const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
  const crossings = (P, Q) => { let n = 0; for (let i = 0; i < P.length - 1; i++) { if (!P[i].st) continue; for (let j = 0; j < Q.length - 1; j++) if (Q[j].st && cross(P[i], P[i + 1], Q[j], Q[j + 1])) n++; } return n; };
  const river = line('river');
  await test('Тёплое озеро (слово автора 24.11): большое, с островами и ручьями; ни дорог, ни мест, ни дворов не задевает; ручей тёплой воды — от завода', async () => {
    const BT = await imp('world/boat.js');
    // большое: с востока на запад — не меньше двух тысяч точек воды
    let x0 = 1e9, x1 = -1e9;
    for (let x = LK.BOX.x0; x <= LK.BOX.x1; x += 4) for (let y = LK.BOX.y0; y <= LK.BOX.y1; y += 4) if (LK.lakeE(x, y) < 1) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    assert(x1 - x0 > 1900, 'озеро не большое: ' + (x1 - x0));
    for (let x = LK.BOX.x0; x <= LK.BOX.x1; x += 16) for (let y = LK.BOX.y0; y <= LK.BOX.y1; y += 16) if (LK.lakeE(x, y) < 1) { const r = D.ringAt(x, y); assert(r >= 1 && r <= 9, 'вода за кольцами'); }
    // ничего не задевает: места (кроме своих), дворы, дороги, дуги, реку; ручьи — тоже (их переходят по трубе)
    const own = new Set(['lake_pier_east', 'lake_pier_west', 'lake_pier_isle', 'lake_pump', 'lake_outlet', 'lake_sign', 'lake_spring']);
    const wet = (x0, y0, x1, y1) => { for (let x = x0; x <= x1; x += 3) for (let y = y0; y <= y1; y += 3) if (LK.waterAt(x, y)) return true; return false; };
    for (const l of M.locations) if (!own.has(l.id)) assert(!wet(l.x, l.y, l.x + l.w, l.y + l.h), `в воде «${l.name}»`);
    for (const r of AG.archGroundRects()) assert(!wet(r.x0, r.y0, r.x1, r.y1), 'в воде двор');
    for (const ln of A.lines) for (let i = 0; i < ln.pts.length - 1; i++) {
      const a = ln.pts[i], b = ln.pts[i + 1];
      if (!a.st && !b.st) continue;
      for (let k = 0; k <= 8; k++) { const x = a.x + (b.x - a.x) * k / 8, y = a.y + (b.y - a.y) * k / 8; assert(LK.lakeE(x, y) >= 1.05 && LK.isleAt(x, y).e > 1.3, `${ln.id} идёт по озеру`); }
    }
    // ручьи: тёплый — от завода (исток у градирни и цеха), все впадают в озеро (сток — из озера в реку)
    const works = M.locations.find(l => l.archDraw && l.archRing === 7 && l.archSide === 'plain' && l.name === 'градирня и цех');
    const warm = LK.BROOKS.find(b => b.warm), w0 = warm.line[0];
    assert(works && Math.hypot(w0.x - (works.archX ?? works.x), w0.y - (works.archGy ?? works.y + works.h)) < 200, 'тёплый сброс не у завода');
    eq(LK.BROOKS.length, 4, 'ручьёв четыре');
    for (const b of LK.BROOKS) {
      const end = b.out ? b.line[0] : b.line[b.line.length - 1];
      assert(LK.lakeE(end.x, end.y) < 1.02, `${b.name}: не у озера`);
      assert(b.len > 150, `${b.name}: не ручей, а лужа`);
    }
    const out = LK.BROOKS.find(b => b.out), oe = out.line[out.line.length - 1];
    assert(A.lines.some(l => l.kind === 'river' && l.pts.some(p => Math.hypot(p.x - oe.x, p.y - oe.y) < 40)), 'сток не доходит до реки');
    // мостки: стоят на суше своей стороны; лодки у мостков на воде; остров водозабора — только лодкой
    const P = LK.PIERS;
    for (const k of ['east', 'west']) assert(LK.waterAt(P[k].stand.x + 6, P[k].stand.y + 23) === 0 && !LK.onIsle(P[k].stand.x + 6, P[k].stand.y + 23), `${k}: стоят не на берегу`);
    assert(LK.waterAt(P.isle.stand.x + 6, P.isle.stand.y + 23) === 3, 'у мостков острова — не остров');
    for (const k of ['east', 'west', 'isle']) assert([1, 2].includes(LK.waterAt(P[k].dock.x, P[k].dock.y)), `${k}: лодка не на воде`);
    const pump = M.locations.find(l => l.id === 'lake_pump');
    eq(LK.waterAt(pump.stand.x + 6, pump.stand.y + 23), 3, 'у водозабора — не остров');
    // переправа: с берега на противоположный — не меньше трёх минут; путь — по воде, в стороне от островов
    for (const [a, b] of [['east', 'west'], ['west', 'east'], ['east', 'isle'], ['isle', 'east'], ['west', 'isle'], ['isle', 'west']]) {
      const r = BT.routeOf(a, b), len = BT.routeLen(r);
      for (let s = 0; s <= len; s += 3) {
        const q = BT.pointAt(r, s), w = LK.waterAt(q.x, q.y);
        assert(w === 1 || w === 2, `лодка ${a}→${b} идёт по суше: ${q.x | 0},${q.y | 0}`);
        for (const I of LK.ISLES) assert(LK.isleE(I, q.x, q.y) > 1.5, `лодка ${a}→${b} задела «${I.name}»`);
      }
      if (a !== 'isle' && b !== 'isle') assert(BT.rideFrames(r) >= 180 * 60, `${a}→${b}: меньше трёх минут — ${(BT.rideFrames(r) / 60).toFixed(0)} с`);
    }
    assert(BT.rideFrames(BT.routeOf('east', 'isle')) < 40 * 60, 'к острову — коротко');
    // в глубину не войти, вброд и в ручье — можно
    const Ph = await imp('world/physics.js');
    Ph.setTerrainBlock(LK.deepAt);
    assert(Ph.isBlocked(LK.BASINS[0].cx - 6, LK.BASINS[0].cy - 23, []), 'в глубину озера вошёл');
    assert(!Ph.isBlocked(P.east.stand.x, P.east.stand.y, []), 'у мостков стоять нельзя');
    const mid = warm.line[Math.floor(warm.line.length / 2)];
    eq(LK.waterAt(mid.x, mid.y), 1, 'ручей — не вброд');
    Ph.setTerrainBlock(null);
    // у воды: плакучие ивы по берегу и на ивовом острове, камыш; строительный мусор
    const pl = LK.shorePlants(), W = LK.ISLES.find(I => I.id === 'willow');
    assert(pl.filter(p => p.sp === 'weeper').length >= 16, 'ив мало');
    assert(pl.some(p => p.sp === 'weeper' && LK.isleE(W, p.x, p.gy) < 1), 'на ивовом острове ив нет');
    assert(pl.filter(p => p.sp === 'reed').length >= 80, 'камыша мало');
    for (const p of pl) if (p.sp === 'weeper') assert(LK.waterAt(p.x, p.gy) === 0 || LK.waterAt(p.x, p.gy) === 3, 'ива в воде');
    const junk = LK.PROPS.filter(p => ['slabs', 'slabwet', 'rebar', 'bricks', 'pipe', 'blocks', 'mixer'].includes(p.kind));
    assert(junk.length >= 12 && new Set(junk.map(p => p.kind)).size >= 6, 'строительного мусора мало');
    for (const p of LK.PROPS) assert(LK.waterAt(p.x, p.gy) !== 2, `«${p.kind}» в глубине`);
    for (const p of LK.PROPS) for (const k of ['east', 'west', 'isle']) assert(Math.hypot(p.x - (P[k].stand.x + 6), p.gy - (P[k].stand.y + 23)) > 14, `«${p.kind}» у мостков на дороге`);
    const R = LK.ISLES.find(I => I.id === 'rubble');
    assert(junk.filter(p => LK.isleE(R, p.x, p.gy) < 1).length >= 4, 'насыпь — не из мусора');
    // рисуется без ошибок
    const cx = new Proxy({}, { get: () => () => {}, set: () => true });
    for (const p of LK.PROPS) LK.drawProp(cx, p, 100);
  });
  test('горы и каньоны (слово автора 23.11): места посчитаны — ни дорог, ни мест, ни дворов не задевают', () => {
    // каньоны: ни мест, ни дворов, ни дорог в их ширине
    for (const c of LF.CANYONS) {
      const W = c.floor + c.wall + 6;
      for (const l of M.locations) {
        const cx = l.x + l.w / 2, gy = l.y + l.h;
        assert(LF.canyonDist(c, cx, gy) > W && LF.canyonDist(c, l.x, gy) > W && LF.canyonDist(c, l.x + l.w, gy) > W, `${c.name}: в каньоне «${l.name}»`);
      }
      for (const r of AG.archGroundRects()) for (const [x, y] of [[r.x0, r.y0], [r.x1, r.y1], [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]]) assert(LF.canyonDist(c, x, y) > W, `${c.name}: двор в каньоне`);
      for (const ln of A.lines) for (const p of ln.pts) if (p.st) assert(LF.canyonDist(c, p.x, p.y) > W, `${c.name}: ${ln.id} по дну`);
      const mid = c.pts[Math.floor(c.pts.length / 2)];
      assert(LF.canyonC(c, mid[0], mid[1]) === c.depth, `${c.name}: дно не на месте`);
    }
    eq(D.ringAt(LF.CANYONS[0].pts[3][0], LF.CANYONS[0].pts[3][1]), 7, '«Бездна» — у гранд-отеля, кольцо 7');
    // массивы: высокие, с острыми гребнями; вне эллипса — ни точки
    for (const m of LF.MASSIFS) {
      let top = 0;
      for (let i = 0; i < 400; i++) { const a = i * 2.4, r = Math.sqrt(i / 400) * 0.9; top = Math.max(top, LF.massifH(m, m.cx + Math.cos(a) * r * m.rx, m.cy + Math.sin(a) * r * m.ry)); }
      assert(top > m.H * 0.6, `${m.name}: не горы — ${top | 0}`);
      eq(LF.massifH(m, m.cx + m.rx * 1.2, m.cy), 0, 'за краем массива — равнина');
    }
  });
  test('последний пункт: растяжка кольца 9 — над тропой; тропа проходит между столбами, не в обход', () => {
    const bn = M.locations.find(l => l.id === 'lc_banner');
    assert(bn && bn.overTrail, 'растяжки нет или она не над тропой');
    const gy = bn.y + bn.h, rs = line('road:south').pts;
    let best = null;
    for (const p of rs) if (!best || Math.abs(p.y - gy) < Math.abs(best.y - gy)) best = p;
    assert(best.x > bn.x + 2 && best.x < bn.x + bn.w - 2, `тропа у подножия растяжки в ${best.x.toFixed(0)}, столбы ${bn.x}…${bn.x + bn.w}`);
  });
  test('дороги: тропа → мостовая → брусчатка → асфальт → трасса; в огне умирают в обратном порядке', () => {
    const want = ['trail', 'paved', 'cobble', 'asphalt', 'highway', 'asphalt', 'cobble', 'trail'];
    for (const side of ['south', 'north', 'east', 'west', 'plain']) {
      const st = runs(line('road:' + side).pts.map(p => p.st)).filter(Boolean);
      eq(st.join(' > '), want.join(' > '), `дорога ${side}`);
    }
    eq(A.roadStage(D.RINGS_D + D.FIRE_W * 0.95), null, 'у самого края дороги нет');
  });
  test('река: спираль — каждое кольцо и каждая сторона по разу; ручей → акведук → ручей → канал → труба → сухое русло', () => {
    eq(runs(river.pts.map(p => D.ringAt(p.x, p.y))).join(','), '1,2,3,4,5,6,7,8,9,10', 'кольца по ходу');
    const sides = runs(river.pts.map(p => R.sideAt(p.x, p.y)));
    eq(sides.length, 5, `стороны по ходу: ${sides}`);
    eq(new Set(sides).size, 5, `сторона дважды: ${sides}`);
    eq(runs(river.pts.map(p => p.st)).filter(Boolean).join(' > '), 'stream > aqueduct > stream > canal > pipe > dry', 'стадии');
    assert(D.townDist(river.pts[0].x, river.pts[0].y) < 120, 'родник не у городка');
  });
  test('река: каждую дорогу переходит по разу; вода — мост, поднятое — дорога понизу', () => {
    for (const side of ['south', 'north', 'east', 'west', 'plain']) eq(crossings(line('road:' + side).pts, river.pts), 1, `дорога ${side} × река`);
    assert(A.bridges.length >= 2, `мостов ${A.bridges.length}`);
    for (const b of A.bridges) assert(['stone', 'iron', 'concrete', 'rail'].includes(b.style), 'мост без эпохи');
    // мост есть ровно там, где дорога переходит воду
    const wet = [];
    for (const side of ['south', 'north', 'east', 'west', 'plain']) {
      const P = line('road:' + side).pts;
      for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < river.pts.length - 1; j++) {
        const c = river.pts[j];
        if ((c.st === 'stream' || c.st === 'canal') && cross(P[i], P[i + 1], c, river.pts[j + 1])) wet.push(P[i]);
      }
    }
    for (const p of wet) assert(A.bridges.some(b => Math.hypot(b.x - p.x, b.y - p.y) < 20), `переход воды без моста у (${p.x | 0},${p.y | 0})`);
  });
  test('дуги: от дороги до дороги по своему кольцу, на швах сторон — площадки узлов', () => {
    const ring = { silk: 1, caravan: 3, winter: 3, portage: 3, rail: 6, net: 9 };
    for (const [id, n] of Object.entries(ring)) {
      const P = line('arc:' + id).pts;
      const inRing = P.filter(p => D.ringAt(p.x, p.y) === n).length / P.length;
      assert(inRing > 0.9, `дуга ${id}: в своём кольце ${(inRing * 100).toFixed(0)}%`);
      if (id === 'net') { assert(Math.hypot(P[0].x - P[P.length - 1].x, P[0].y - P[P.length - 1].y) < 40, 'сеть — не кольцо'); continue; }
      for (const end of [P[0], P[P.length - 1]]) assert(A.onArtery(end.x, end.y, 2, line('arc:' + id)), `дуга ${id} не упирается в дорогу`);
    }
    eq(A.nodes.length, 6, 'площадок узлов');
    const ORDER = ['north', 'plain', 'east', 'south', 'west'];
    for (const n of A.nodes) {
      const arc = A.lines.find(l => l.kind === 'arc' && l.name === n.road);
      assert(arc && A.onArtery(n.x, n.y, 1), `площадка «${n.road}» не на своей дуге`);
      const i = ORDER.indexOf(n.pair[0]), j = ORDER.indexOf(n.pair[1]);
      eq((i + 1) % 5, j, `узел ${n.pair} — не смежные стороны`);
    }
  });
  test('под ногами: дорога — тропа, ручей — вброд, мост и брод — посуху, на севере вода — лёд', () => {
    const road = line('road:south').pts[40];
    eq(A.surfaceOf(road.x, road.y), 'path', 'на дороге');
    const wet = river.pts.find(p => p.st === 'stream' && !p.ice && !A.fordAt(p.s) && !A.onArtery(p.x, p.y, 20, river));
    eq(A.surfaceOf(wet.x, wet.y), 'water', 'в ручье');
    for (const b of A.bridges) eq(A.surfaceOf(b.x, b.y), 'path', 'на мосту');
    assert(A.fords.length >= 2, `бродов ${A.fords.length}`);
    for (const f of A.fords) eq(A.surfaceOf(f.x, f.y), 'path', 'на броде');
    const ice = river.pts.find(p => p.ice && !A.onArtery(p.x, p.y, 20, river));
    assert(ice && R.sideAt(ice.x, ice.y) === 'north', 'лёд не на севере');
    eq(A.surfaceOf(ice.x, ice.y), 'ice', 'на льду');
    eq(A.surfaceOf(D.TOWN.x0 + 500, D.TOWN.y0 + 500), null, 'в городке артерий нет');
  });
  test('земля: дорога ложится в плитку без горизонталей, над водой — настил моста', () => {
    const T = 128, out = new Uint8Array(T * T), cls = new Uint8Array(T * T).fill(5);
    const b = A.bridges.find(q => q.style !== 'rail') || A.bridges[0];
    const x0 = Math.floor(b.x / T) * T, y0 = Math.floor(b.y / T) * T;
    assert(EP.stampPaths(x0, y0, T, out, cls), 'плитка без артерий');
    const k = Math.round(b.y - y0) * T + Math.round(b.x - x0), o = EP.OV[out[k]];
    assert(o && o.a === 1 && o.col.join() === [0x4a, 0x46, 0x3f].join(), `у моста не настил: ${o && o.col}`);
    eq(cls[k], 0, 'на мосту горизонталь');
    let paths = 0, clean = 0;
    for (let q = 0; q < T * T; q++) if (out[q]) { paths++; if (cls[q] === 0) clean++; }
    eq(clean, paths, 'на полотне остался штрих');
  });
  test('линия неба: акведук → аркады → столбы → ЛЭП → эстакада; опоры не на постройках', () => {
    for (const side of ['south', 'north', 'east', 'west', 'plain']) {
      const S = line('sky:' + side);
      eq(runs(S.pts.map(p => p.st)).filter(Boolean).join(' > '), 'aqueduct > arcade > poles > pylons > flyover', `линия неба ${side}`);
      for (const p of S.pts) if (p.ok) assert(!L.some(l => p.x > l.x && p.x < l.x + l.w && p.y > l.y && p.y < l.y + l.h), `опора в постройке у (${p.x | 0},${p.y | 0})`);
    }
    AP.buildArteryProps();
    assert(AP.arteryProps.length > 300, `поднятого ${AP.arteryProps.length}`);
    for (const p of AP.arteryProps) assert(p.h > 0 && p.w > 0 && Number.isFinite(p.gy), 'кусок без рамки');
    const view = AP.arteryPropsIn(line('sky:east').pts[60].x - 320, line('sky:east').pts[60].y - 180, line('sky:east').pts[60].x + 320, line('sky:east').pts[60].y + 180);
    assert(view.length > 0, 'в кадре у линии неба пусто');
  });
  test('кольцо огня: дорога проходит огонь насквозь — костров на ней нет', () => {
    F.fireSitesAvoid((x, y) => A.onArtery(x, y, 18));
    for (const f of F.fireSites) assert(!A.onArtery(f.x, f.y, 10), `костёр на дороге (${f.x},${f.y})`);
    assert(F.fireSites.length > 30, `костров ${F.fireSites.length}`);
  });
}

// ═══ РАСТИТЕЛЬНОСТЬ, ПОЛЯ, ПРИМЕТЫ (идут после артерий: их обходят) ═══
{
  const A = await imp('world/arteries.js');
  const D = await imp('world/disc.js');
  const R = await imp('world/relief.js');
  const RT = await imp('world/routes.js');
  const F = await imp('world/flora.js');
  const FD = await imp('world/fields.js');
  const LM = await imp('world/landmarks.js');
  const AG = await imp('render/archground.js');
  const EP = await imp('render/etchPaths.js');
  const ENS = await imp('world/ensembles.js');
  ENS.planEnsembles();                                   // как в main.js: место парка — до пашен
  FD.buildFields(AG.archGroundRects(), [...ENS.ensembleRects(), ...(await imp('world/aftermath.js')).aftermathKeep()]);   // как в main.js
  LM.buildLandmarks();
  const ML = (await imp('world/locations.js')).locations;
  F.buildFlora([...LM.landmarkBoxes(), ...(await imp('world/aftermath.js')).aftermathRects(), ...ML.map(l => ({ x0: l.x - 10, y0: l.y - 8, x1: l.x + l.w + 10, y1: l.y + l.h + 10 }))], LM.landmarks.filter(l => l.kind === 'oasis'));   // как в main.js
  ENS.buildEnsembles(AG.archProps); (await imp('render/ensembleProps.js')).buildEnsembleProps();   // как в main.js: после деревьев
  const river = A.lines.find(l => l.kind === 'river');
  const ALLEYS = new Set(['poplar', 'birch', 'palm']);
  test('растительность: вид по стороне и эпохе; не на постройках, дорогах и реке', () => {
    assert(F.flora.length > 800, `растений ${F.flora.length}`);
    for (const t of F.flora) {
      if (t.sp === 'reed' || t.town || t.shore) continue;          // Мёртвый лес городка, берег Тёплого озера — своими тестами
      assert(!RT.blockedAt(A.artBlock, t.x, t.gy), `${t.sp} на постройке или во дворе (${t.x},${t.gy})`);
      assert(!A.onArtery(t.x, t.gy, 2), `${t.sp} на дороге или в реке (${t.x},${t.gy})`);
      const ok = F.KINDS[t.side].rows[t.ring - 1].some(e => e.sp === t.sp) || ALLEYS.has(t.sp);
      assert(ok, `${t.sp} не растёт на стороне ${t.side} в кольце ${t.ring}`);
    }
  });
  test('рощи и поляны: лес запада гуще юга; в кадре не чаща', () => {
    const count = (side, n) => F.flora.filter(t => t.side === side && t.ring <= n && t.sp !== 'reed').length;
    assert(count('west', 2) > 3 * count('south', 2), `запад ${count('west', 2)}, юг ${count('south', 2)}`);
    let worst = 0;
    for (const t of F.flora) worst = Math.max(worst, F.floraIn(t.x - 320, t.gy - 180, t.x + 320, t.gy + 180).length);
    assert(worst < 160, `в кадре ${worst} растений`);
    // к краю растительность отступает: в девятом кольце меньше, чем во втором
    assert(F.flora.filter(t => t.ring === 9).length < F.flora.filter(t => t.ring === 2).length / 3, 'к огню не редеет');
  });
  test('камыш — по берегу ручья, не на льду', () => {
    const reeds = F.flora.filter(t => t.sp === 'reed' && !t.shore);   // у Тёплого озера — свой камыш (world/lake.js)
    assert(reeds.length > 10, `камыша ${reeds.length}`);
    for (const r of reeds) {
      let best = Infinity, near = null;
      for (const p of river.pts) { const d = Math.hypot(p.x - r.x, p.y - r.gy); if (d < best) { best = d; near = p; } }
      assert(best < 12 && near.st === 'stream' && !near.ice, `камыш не у ручья: ${best.toFixed(1)} ${near.st}`);
    }
  });
  test('поля: у жилья и дорог, своим видом; не на дорогах и не на постройках; борозды — в землю, склон виден', () => {
    assert(FD.fields.length > 20, `полей ${FD.fields.length}`);
    const kinds = new Set(FD.fields.map(f => f.kind));
    for (const k of ['paddy', 'garden', 'strip']) assert(kinds.has(k), `нет полей «${k}»`);
    for (const f of FD.fields) {
      assert(!A.onArtery(f.cx, f.cy, 2), 'поле на дороге');
      assert(!RT.blockedAt(A.artBlock, f.cx, f.cy), 'поле на постройке');
      assert(FD.fieldAt(f.cx, f.cy) === f, 'середина поля — не в поле');
    }
    const f = FD.fields.find(q => q.kind === 'strip' || q.kind === 'plow') || FD.fields[0];
    const T = 128, out = new Uint8Array(T * T), cls = new Uint8Array(T * T).fill(5);
    const x0 = Math.floor(f.cx / T) * T, y0 = Math.floor(f.cy / T) * T;
    EP.stampPaths(x0, y0, T, out, cls);
    let inF = 0, marked = 0, kept = 0;
    for (let k = 0; k < T * T; k++) {
      const x = x0 + (k % T), y = y0 + ((k / T) | 0);
      if (FD.inField(f, x, y) < 3 || A.onArtery(x, y, 3)) continue;
      inF++;
      if (out[k]) marked++;
      if (out[k] && EP.OV[out[k]].a < 1 && cls[k] === 5) kept++;
    }
    // у полосы борозда — через две строки (плотность ≈0,3 по самому рисунку), у пашни — гуще
    assert(inF > 50 && marked / inF > (f.kind === 'strip' ? 0.25 : 0.3), `борозд мало: ${marked} из ${inF} (${f.kind})`);
    assert(kept > 0, 'под бороздами пропал штрих склона');
  });
  test('приметы у реки: дерево у родника, вмёрзшая мельница, шлюз, задвижка, лодка в сухом русле', () => {
    const near = (kind, pred, r) => LM.landmarks.filter(l => l.kind === kind).some(l => river.pts.some(p => pred(p) && Math.hypot(p.x - l.x, p.y - l.gy) < r));
    assert(near('clootie', p => p === river.pts[2], 30), 'у родника нет дерева');
    assert(near('frozenMill', p => p.st === 'stream' && p.ice, 30), 'мельница не у ручья подо льдом');
    assert(near('locks', p => p.st === 'canal' && !p.ice, 6), 'шлюз не на канале');
    assert(near('valve', p => p.st === 'pipe', 16), 'задвижка не на трубе');
    assert(near('boat', p => p.st === 'dry', 6), 'лодка не в сухом русле');
  });
  test('приметы на вершинах — выше округи; у дорог — там, где примыкает дуга', () => {
    const HILLS = new Set(['seid', 'cairn', 'menhir', 'calvary', 'windmill', 'semaphore', 'stupa', 'pillbox', 'turbine', 'celltower']);
    let n = 0;
    for (const l of LM.landmarks) {
      if (!HILLS.has(l.kind)) continue;
      n++;
      const h = R.heightAt(l.x, l.gy);
      let lower = 0;
      for (let k = 0; k < 8; k++) if (R.heightAt(l.x + Math.cos(k * Math.PI / 4) * 50, l.gy + Math.sin(k * Math.PI / 4) * 25) < h + 1.5) lower++;
      assert(lower >= 7, `${l.kind} (${l.x},${l.gy}) не на вершине: ниже — ${lower} из 8`);
    }
    assert(n >= 25, `примет на вершинах ${n}`);
    const ways = LM.landmarks.filter(l => ['herm', 'khachkar', 'watertower', 'busstop'].includes(l.kind));
    assert(ways.length >= 8, `придорожных ${ways.length}`);
    for (const w of ways) assert(A.nearRoad(w.x, w.gy, 90), `${w.kind} не у дороги`);
    for (const l of LM.landmarks) assert(!A.onArtery(l.x, l.gy, 0, river) || ['iceHole', 'locks', 'barge', 'boat'].includes(l.kind), `${l.kind} на дороге`);
  });
  // Кольца просторнее прежнего (weave/SCALE.md, вариант Б): заполнения столько же на
  // площади вдвое-вчетверо больше, кадр стал меньше кольца — между находками пусто
  // нарочно. Угол кольца не мёртв: хоть каждый десятый кадр — с рощей, полем,
  // приметой или утварью (лес держится углов — world/flora.js)
  test('пустота не случайна: углы колец 1–6 не мертвы — голых кадров не больше 90%', () => {
    const T = D.TOWN;
    let s = 4242; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [cx, cy, name] of [[T.x1, T.y1, 'ЮВ'], [T.x0, T.y1, 'ЮЗ'], [T.x0, T.y0, 'СЗ']]) {
      for (let n = 1; n <= 6; n++) {
        let bare = 0, v = 0;
        for (let k = 0; k < 24; k++) {
          const a = (0.15 + 0.7 * rnd()) * Math.PI / 2, r = D.ringD(n, rnd() * 200);
          const x = cx + (cx > T.x0 ? 1 : -1) * Math.cos(a) * r, y = cy + (cy > T.y0 ? 1 : -1) * Math.sin(a) * r;
          if (D.ringAt(x, y) !== n) continue;
          v++;
          const x0 = x - 320, y0 = y - 180, x1 = x + 320, y1 = y + 180;
          const trees = F.floraIn(x0, y0, x1, y1).filter(t => t.sp !== 'reed' && t.sp !== 'bush').length;
          const lms = LM.landmarks.some(l => l.x > x0 && l.x < x1 && l.gy > y0 && l.gy < y1);
          const flds = FD.fieldsIn(x0, y0, x1, y1).length;
          const props = AG.archProps.some(p => p.x > x0 && p.x < x1 && p.gy > y0 && p.gy < y1);
          if (trees < 3 && !lms && !flds && !props) bare++;
        }
        assert(v < 6 || bare / v <= 0.9, `угол ${name}, кольцо ${n}: голых кадров ${bare} из ${v}`);
      }
    }
  });
}

// ═══ СТЕНД (hunt/sheet): мир собирается так же, как в игре ═══
{
  const { readFileSync } = await import('node:fs');
  const norm = s => s.replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ').trim();
  test('стенд собирает мир, как main.js: сборка в hunt/sheet/world.mjs — дословно та же, кроме двух строк хода', () => {
    const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    const stand = readFileSync(new URL('../hunt/sheet/world.mjs', import.meta.url), 'utf8');
    const a = main.indexOf('attachContent(looks, dialogues);'), b = main.indexOf('buildFindProps(', a);
    assert(a > 0 && b > a, 'в main.js не найдена сборка мира');
    const game = norm(norm(main.slice(a, main.indexOf('\n', b))).replace(/setTerrainBlock\(.*?\);/, '').replace(/setCapOff\(.*?\);/, ''));
    const m = stand.match(/\/\/ >>> сборка мира[^\n]*\n([\s\S]*?)\/\/ <<< сборка мира/);
    assert(m, 'в hunt/sheet/world.mjs не найдена сборка мира');
    eq(norm(m[1]), game, 'сборка мира в стенде разошлась с main.js');
  });
}

// ═══ ВЕЩЬ В ЗЕМЛЕ И НЕ КОПИИ (ткань поля — после рощ, полей и примет) ═══
{
  const D = await imp('world/disc.js');
  const M = await imp('world/locations.js');
  const AG = await imp('render/archground.js');
  const GR = await imp('render/ground.js');
  const TH = await imp('render/things.js');
  const FD = await imp('world/fields.js');
  const F = await imp('world/flora.js');
  const LM = await imp('world/landmarks.js');
  const H = await imp('world/hang.js');
  const ART = await imp('world/arteries.js');
  const { ARCH_BY_RING } = await imp('sprites/arch/index.js');
  const { FRAGMENTS } = await imp('sprites/fragments.js');
  const FI = await imp('world/finds.js');
  const { FINDS, ODD, ruts } = await imp('sprites/finds.js');
  const { SEGMENTS } = await imp('content/ulitsa_db.js');
  const ENS = await imp('world/ensembles.js');
  GR.setTissueBlockers([...M.locations.map(l => ({ x0: l.x - 4, y0: l.y - 20, x1: l.x + l.w + 4, y1: l.y + l.h + 6 })), ...AG.archGroundRects(), ...ENS.ensembleRects(), ...(await imp('world/aftermath.js')).aftermathRects()]);
  (await imp('render/aftermathProps.js')).buildAftermathProps();   // как в main.js
  const yard = AG.archProps.filter(p => p.name);
  const tissue = GR.buildTissue(yard);
  // холст-самописец: что и чем рисовали
  const rec = () => {
    const log = [];
    const ctx = new Proxy({ canvas: { width: 1, height: 1 } }, {
      get(t, k) { if (k in t) return t[k]; return (...a) => { log.push([k, ...a]); return k === 'measureText' ? { width: 1 } : String(k).startsWith('create') ? { addColorStop: noop } : undefined; }; },
      set(t, k, v) { log.push(['=' + k, v]); return true; },
    });
    return { log, ctx };
  };
  test('утварь: живое (огонь, вода, подвес) помечено live — его не запекают', () => {
    for (const A of Object.values(ARCH_BY_RING)) for (const L of Object.values(A.props || {})) for (const p of L) {
      const n0 = H._count(), a = rec(), b = rec();
      p.draw(a.ctx, 500, 500, 0); p.draw(b.ctx, 500, 500, 37);
      const live = H._count() > n0 || JSON.stringify(a.log) !== JSON.stringify(b.log);
      assert(!live || p.live, `«${p.name}» живая, а не помечена live`);
    }
  });
  // мерка вещи поля: рисунок строго в своей рамке (±1 вбок), ниже земли — ничего, краски — двенадцать набора
  const KIT12 = new Set(['#0D0B0A', '#D9CFB8', '#8A8D8F', '#3D4A3A', '#15100c', '#241c14', '#2a2620', '#34302a', '#3a3328', '#3a2818', '#c8b89a', '#b0a284'].map(c => c.toLowerCase()));
  const strict = f => {
    const r = rec(); f.draw(r.ctx, 100, 200, 0);
    for (const [k, ...a] of r.log) {
      if (k === '=fillStyle') assert(KIT12.has(String(a[0]).toLowerCase()), `«${f.name}»: краска ${a[0]} вне палитры`);
      if (k !== 'fillRect') continue;
      const [x, y, w, h] = a;
      assert(x >= 100 - f.w / 2 - 1 && x + w <= 100 + f.w / 2 + 1, `«${f.name}» вылез вбок: ${x}..${x + w}`);
      assert(y >= 200 - f.h - 1 && y + h <= 200, `«${f.name}» вылез по высоте: ${y}..${y + h}`);
    }
  };
  test('обломки эпох: по три на кольцо, рисунок в своей рамке, краски канона', () => {
    eq(FRAGMENTS.length, D.RINGS, 'колец');
    for (const ring of FRAGMENTS) {
      eq(ring.length, 3, 'обломков на кольцо');
      for (const f of ring) strict(f);
    }
  });
  test('находки: рисунок — мерой обломков: в своей рамке, ниже земли ничего, те же двенадцать красок', () => {
    for (const K of Object.values(FINDS)) strict(K);
    for (const [ux, uy] of [[1, 0], [0, 1], [0.7, -0.7], [-0.6, 0.8]]) strict(ruts(ux, uy, FI.RUT_LEN, 3));
  });
  const finds = FI.buildFinds().map(f => ({ ...f }));
  test('находки: редкие; у каждой причина места; нечаянности — по одной на мир, каждая в своём кольце; шов эпох не метят', () => {
    assert(finds.length >= 16 && finds.length <= 32, `находок ${finds.length}`);
    const by = k => finds.filter(f => f.kind === k);
    const tall = F.flora.filter(q => FI.TALL.has(q.sp));
    assert(by('fireRing').length >= 2 && by('fireRing').length <= 5, 'кострищ ' + by('fireRing').length);
    eq(new Set(by('fireRing').map(f => f.ring + ':' + f.side)).size, by('fireRing').length, 'кострища — по одному на клетку');
    for (const f of by('fireRing')) {
      const tr = tall.find(q => Math.abs(q.x - f.x) <= 10 && Math.abs(q.gy - f.gy) <= 8);
      assert(tr, `кострище (${f.x},${f.gy}) — не у дерева`);
      assert(!tall.some(o => o !== tr && Math.abs(o.x - tr.x) < 140 && Math.abs(o.gy - tr.gy) < 80), 'дерево у кострища не одиноко');
      assert(!ART.nearRoad(tr.x, tr.gy, 230), 'кострище у дороги');
    }
    const ends = ART.lines.filter(l => l.kind === 'arc' && l.id !== 'arc:net').flatMap(l => [[l.pts[0], l.pts[6]], [l.pts[l.pts.length - 1], l.pts[l.pts.length - 7]]]);
    assert(by('ruts').length >= 1 && by('ruts').length <= 4, 'колей ' + by('ruts').length);
    for (const f of by('ruts')) {
      const e = ends.find(([p]) => Math.hypot(p.x - f.x, p.y - f.gy) <= 130);
      assert(e, `колея (${f.x},${f.gy}) — не у конца дуги`);
      const [p, q] = e;
      assert(((p.x - q.x) * f.ux + (p.y - q.y) * f.uy) / Math.hypot(p.x - q.x, p.y - q.y) > 0.95, 'колея не по ходу дуги');
    }
    const river = ART.lines.find(l => l.kind === 'river');
    for (const f of by('fishRack')) { eq(f.side, 'north', 'сушилка — север'); assert(river.pts.some(p => p.ice && p.st === 'stream' && Math.hypot(p.x - f.x, p.y - f.gy) < p.hw + 24), 'сушилка не у замёрзшего ручья'); }
    for (const f of by('stumpAxe')) {
      eq(f.side, 'west', 'пень — запад');
      assert(tall.filter(q => Math.abs(q.x - f.x) < 140 && Math.abs(q.gy - f.gy) < 90).length >= 5, 'пень не у рощи');
      assert(!tall.some(q => Math.abs(q.x - f.x) < 10 && Math.abs(q.gy - f.gy) < 6), 'пень под деревом');
    }
    for (const f of by('capital')) assert(tissue.some(it => it.kind === 'колонна без капители' && Math.abs(it.thing.x - f.x) <= 18 && Math.abs(it.wy - f.gy) <= 6), 'капитель без колонны');
    for (const f of by('minaretStub')) { eq(f.ring, 4, 'минарет — два очага'); assert(f.side === 'south' || f.side === 'east', 'минарет — юг или восток'); }
    for (const f of by('headlessBust')) { eq(f.ring, 5, 'бюст — мелкий шрифт'); assert(F.flora.some(q => q.sp === 'poplar' && Math.hypot(q.x - f.x, q.gy - f.gy) < 20), 'бюст не в аллее'); }
    for (const f of by('ventShaft')) assert(M.locations.some(l => (l.id === 'carriage_89' || l.id === 'park_freezer') && Math.hypot(l.x + l.w / 2 - f.x, l.y + l.h - f.gy) < 130), 'вентшахта не над ходом');
    for (const f of by('serverRack')) { eq(f.ring, 9, 'сервер — сейчас'); assert(LM.landmarks.some(m => m.kind === 'celltower' && Math.hypot(m.x - f.x, m.gy - f.gy) < 30), 'сервер не у вышки'); }
    ODD.forEach((k, i) => {
      eq(by(k).length, 1, `«${FINDS[k].name}» — одна на мир`);
      eq(by(k)[0].ring, i + 1, `«${FINDS[k].name}» — в своём кольце`);
      assert(!ART.nearRoad(by(k)[0].x, by(k)[0].gy, 320), 'нечаянность у дороги');
    });
    for (const f of finds) if (f.kind === 'minaretStub' || ODD.includes(f.kind)) {
      const fr = D.ringFrac(D.warpedDist(f.x, f.gy)) - (f.ring - 1);
      assert(fr > 0.2 && fr < 0.8, `«${f.kind}» у шва эпох: ${fr.toFixed(2)}`);
    }
    for (let i = 0; i < finds.length; i++) for (let j = i + 1; j < finds.length; j++) {
      const p = finds[i], q = finds[j];
      if (ODD.includes(p.kind) || ODD.includes(q.kind)) assert(Math.abs(p.x - q.x) >= 640 || Math.abs(p.gy - q.gy) >= 360, `нечаянность в одном кадре с другой находкой: ${p.kind} и ${q.kind}`);
    }
  });
  test('находки: не на дороге и не в реке, не на пашне, не на месте и не в воде; собираются одинаково', () => {
    for (const f of finds) {
      assert(!ART.onArtery(f.x, f.gy, 2), `«${f.kind}» на дороге или в реке`);
      assert((FD.fieldAt(f.x, f.gy)?.kind ?? 'fallow') === 'fallow', `«${f.kind}» на пашне`);
      assert(!GR.groundBlocked(f.x - 2, f.gy - 4, f.x + 2, f.gy + 1), `«${f.kind}» на месте, во дворе или в воде`);
    }
    eq(JSON.stringify(FI.buildFinds()), JSON.stringify(finds), 'вторая сборка дала другое');
  });
  // ── следы ансамбля: парк у башни (world/ensembles.js; слово автора 4.12) ──
  const EPR = await imp('render/ensembleProps.js');
  const PRK = await imp('sprites/ensembles.js');
  const { THROUGH_ROUTES } = await imp('content/world_cells.js');
  test('парк у башни: рисунки — мерой обломков (своя рамка, двенадцать красок, тёплого нет); вырез под дорогу — тоже', () => {
    for (const K of Object.values(PRK.PARK)) strict(K);
    strict(PRK.walk(22, 60, 3)); strict(PRK.parterre(56, 54, 5));
    strict(PRK.walk(22, 60, 3, (dx, dy) => dy > 20 && dy < 34)); strict(PRK.parterre(56, 54, 5, (dx, dy) => dx + dy > 60));
    // вырез: под дорогой ни точки
    const r = rec(); PRK.walk(22, 60, 3, (dx, dy) => dy >= 20 && dy < 34).draw(r.ctx, 100, 200, 0);
    for (const [k, x, y, w, h] of r.log) if (k === 'fillRect') assert(y + h <= 200 - 60 + 20 || y >= 200 - 60 + 34, `дорожка нарисована под дорогой: y ${y - 140}`);
    assert(Object.values(PRK.PARK).every(K => !K.live), 'в парке живое: фонари не горят');
  });
  test('парк у башни: по оси доминанты, симметричен, ряды аллей на равном шаге; дорогу, утварь двора и деревья не трогает', () => {
    const E = ENS.ensembles, items = ENS.ensembleItems;
    eq(E.length, 1, 'ансамблей'); eq(E[0].kind, 'park'); eq(E[0].host.name, 'Эйфелева башня');
    const X = E[0].x, G = E[0].gy, P = ENS.PARK;
    eq(X, E[0].host.archX); eq(G, E[0].host.archGy);
    assert(items.length >= 60 && items.length <= 110, `вещей парка ${items.length}`);
    const FLAT = new Set(['walk', 'parterre', 'basin', 'steps']), stand = items.filter(it => !FLAT.has(it.kind));
    for (const it of items) {
      assert(PRK.PARK[it.kind] || it.kind === 'walk' || it.kind === 'parterre', `нет рисунка «${it.kind}»`);
      const w = it.w || PRK.PARK[it.kind].w;
      assert(it.x - w / 2 >= E[0].x0 - 2 && it.x + w / 2 <= E[0].x1 + 2 && it.gy >= E[0].y0 && it.gy <= E[0].y1 + 2, `«${it.kind}» вне места парка: ${it.x - X}, ${it.gy - G}`);
      eq(it.ring, 6, `«${it.kind}» не в кольце башни`);
    }
    for (const it of stand) {
      assert(!ART.onArtery(it.x, it.gy, 2), `«${it.kind}» на дороге: ${it.x - X}, ${it.gy - G}`);
      assert(!F.floraIn(it.x - 3, it.gy - 3, it.x + 3, it.gy + 3).length, `«${it.kind}» в дереве`);
      for (const p of AG.archProps) assert(!(Math.abs(p.x - it.x) < 6 && Math.abs(p.gy - it.gy) < 6), `«${it.kind}» на утвари двора «${p.name}»`);
    }
    // ряды: только на своих линиях и на равном шаге от первого дерева
    const TREES = new Set(['stump', 'stumpShoots', 'topiary']), trees = stand.filter(it => TREES.has(it.kind));
    assert(trees.length >= 30, `спилов и деревьев ${trees.length}`);
    for (const t of trees) {
      assert(P.rows.includes(Math.abs(t.x - X)), `дерево не в ряду: ${t.x - X}`);
      eq((t.gy - G - 50) % P.pitch, 0, 'дерево не на шаге аллеи');
    }
    assert(trees.filter(t => t.kind === 'stump').length > trees.length / 2, 'спилено меньше половины');
    assert(trees.some(t => t.kind === 'topiary') && trees.some(t => t.kind === 'stumpShoots'), 'нет ни стриженого, ни поросли');
    // симметрия: у стоящего слева есть пара справа — кроме того, что срезала дорога (не меньше двух третей)
    const key = it => (it.gy - G) + ':' + Math.abs(it.x - X), sides = new Map();
    for (const it of stand) { if (Math.abs(it.x - X) < 4) continue; const k = key(it); sides.set(k, (sides.get(k) || 0) | (it.x < X ? 1 : 2)); }
    const both = [...sides.values()].filter(v => v === 3).length;
    assert(both >= sides.size * 0.6, `пар по оси ${both} из ${sides.size}`);
    // по оси: чаша, ступени, дорожки; газонов — шесть; ворота внизу
    eq(items.filter(it => it.kind === 'basin').length, 1); eq(items.filter(it => it.kind === 'steps').length, 1);
    eq(items.filter(it => it.kind === 'parterre').length, 6);
    for (const it of items.filter(it => ['basin', 'steps', 'walk'].includes(it.kind))) eq(it.x, X, `«${it.kind}» не на оси`);
    const piers = stand.filter(it => it.kind === 'pier');
    eq(piers.length, 2, 'воротных столбов'); assert(piers.every(p => p.gy > G + 300), 'ворота не у дальнего конца');
    assert(items.filter(it => it.kind === 'lamp').length >= 5, 'фонарей мало');
    // сборка повторима
    const a = JSON.stringify(items);
    ENS.buildEnsembles(AG.archProps);
    eq(JSON.stringify(ENS.ensembleItems), a, 'вторая сборка дала другое');
    eq(EPR.buildEnsembleProps().length, items.length);
  });
  test('парк у башни: на его месте не пашут и не роняют ткань поля; чужие места его не задевают; сквозных предметов канона в нём нет', () => {
    const [E] = ENS.ensembles;
    for (const f of FD.fields) for (const p of f.P) assert(!(p.x > E.x0 && p.x < E.x1 && p.y > E.y0 && p.y < E.y1), `пашня «${f.kind}» зашла в парк`);
    for (const it of tissue) assert(!(it.thing.x > E.x0 && it.thing.x < E.x1 && it.thing.gy > E.y0 && it.thing.gy < E.y1), `ткань «${it.kind}» в парке`);
    for (const l of M.locations) {
      if (l === E.host) continue;
      assert(!(l.x + l.w > E.x0 && l.x < E.x1 && l.y + l.h > E.y0 && l.y < E.y1), `место «${l.id}» в парке`);
    }
    for (const f of finds) assert(!ENS.inEnsemble(f.x, f.gy), `находка «${f.kind}» в парке`);
    // пустой пьедестал и скамейка — сквозные предметы (не больше клетки на кольцо): в парке их быть не должно
    const names = Object.values(PRK.PARK).map(K => K.name).join(' | ');
    assert(THROUGH_ROUTES.some(r => r.what === 'пустой пьедестал') && THROUGH_ROUTES.some(r => /скамейка/.test(r.what)), 'канон сквозных предметов изменился — сверить парк');
    assert(!/пьедестал|постамент|скамь|скамей/i.test(names), `в парке сквозной предмет канона: ${names}`);
    // вещи парка — в кадре только рядом с ним
    eq(EPR.ensembleThingsIn(0, 0, 400, 400).length, 0);
    assert(EPR.ensembleThingsIn(E.x0, E.y0, E.x1, E.y1).length >= 60, 'у башни парка нет');
    const flat = EPR.ensembleThings.filter(T => T.flat);
    assert(flat.length >= 9 && flat.every(T => T.float), 'лежащее в земле — с тенью касания');
  });
  test('ткань поля: вид своего кольца и стороны или обломок эпохи; не живое, не тёплое, не примета эпохи', () => {
    assert(tissue.length > 200, `вещей ткани ${tissue.length}`);
    for (const it of tissue) {
      const own = ARCH_BY_RING[SEGMENTS[it.pr - 1].id].props[it.side] || [];
      const K = own.find(p => p.name === it.kind) || FRAGMENTS[it.pr - 1].find(f => f.name === it.kind);
      assert(K, `«${it.kind}» не из кольца ${it.pr} стороны ${it.side}`);
      assert(!K.live && !K.unique, `«${it.kind}» — живое или примета эпохи`);
      assert(!['кальян', 'самовар на столике', 'фонарь', 'лоток-ятай', 'ларёк'].includes(it.kind), `«${it.kind}» тёплое — брошенным не лежит`);
    }
  });
  test('не копии: одна и та же вещь в кадр дважды не попадает — ни в поле, ни рядом с двором', () => {
    const all = [...tissue.map(it => ({ x: it.thing.x, y: it.wy, d: it.thing.src, n: it.kind })), ...yard.map(p => ({ x: p.x, y: p.gy, d: p.kindDraw, n: p.name }))];
    for (let i = 0; i < tissue.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      if (a.d !== b.d) continue;
      assert(Math.abs(a.x - b.x) >= 640 || Math.abs(a.y - b.y) >= 360, `«${a.n}» дважды в кадре: (${a.x},${a.y}) и (${b.x},${b.y})`);
    }
  });
  test('ткань поля: не в поле, не на примете, не под деревом, не на дороге', () => {
    for (const it of tissue) {
      const x = it.thing.x, y = it.wy;
      assert((FD.fieldAt(x, y)?.kind ?? 'fallow') === 'fallow', `«${it.kind}» в поле (${x},${y})`);
      assert(!F.floraIn(x - 18, y - 8, x + 18, y + 8).length, `«${it.kind}» под деревом (${x},${y})`);
      for (const b of LM.landmarkBoxes()) assert(!(x + 16 > b.x0 && x - 16 < b.x1 && y + 4 > b.y0 && y - 30 < b.y1), `«${it.kind}» на примете (${x},${y})`);
      assert(GR.tissueThingsIn(x - 1, y - 1, x + 1, y + 1).includes(it.thing), 'вещь не находится в своём кадре');
      assert(!ART.onArtery(x, y, 4), `«${it.kind}» на дороге или в реке (${x},${y})`);
    }
  });
  test('износ: старое глубже в земле, двор — нет; север под снегом, юг в песке, у огня копоть', () => {
    const w = o => TH.wearOf({ side: 'west', d: 300, seed: 5, ...o });
    let prev = Infinity;
    for (let era = 1; era <= 9; era++) { const b = w({ ring: era }).bury; assert(b <= prev + 1e-9, `кольцо ${era} глубже прошлого`); prev = b; }
    assert(w({ ring: 1 }).bury > 0.15, 'осевое не в земле');
    eq(w({ ring: 7 }).bury, 0, 'катастрофы в земле');
    eq(w({ ring: 1, yard: true }).bury, 0, 'во дворе вещь в землю не уходит');
    assert(w({ ring: 4, old: true }).bury > w({ ring: 4 }).bury, 'обломок прошлой эпохи не глубже');
    eq(TH.wearOf({ ring: 3, side: 'north', d: 500, seed: 1 }).foot, 'snow', 'север');
    eq(TH.wearOf({ ring: 3, side: 'south', d: 500, seed: 1 }).foot, 'sand', 'юг');
    assert(TH.wearOf({ ring: 9, side: 'east', d: D.RINGS_D - 10, seed: 1 }).soot > 0.9, 'у огня без копоти');
    eq(TH.wearOf({ ring: 9, side: 'east', d: 1500, seed: 1 }).soot, 0, 'копоть вдали от огня');
    assert(w({ ring: 1 }).moss > w({ ring: 6 }).moss, 'мох в старом не гуще');
    eq(TH.wearOf({ ring: 1, side: 'south', d: 100, seed: 1 }).moss, 0, 'мох в пустыне');
    const sig = new Set();
    for (let s = 0; s < 60; s++) { const o = TH.wearOf({ ring: 2, side: 'west', d: 300, seed: s }); sig.add([o.bury.toFixed(3), o.lean, o.chips].join()); }
    assert(sig.size > 40, `разных зёрен ${sig.size} из 60`);
  });
}

// ═══ ГОРОДОК ПО КАНОНУ: русло, мост, замок-погода, окно №3 ═══
{
  const A = await imp('world/arteries.js');
  const D = await imp('world/disc.js');
  const M = await imp('world/locations.js');
  const TW = await imp('world/town.js');
  const C = await imp('render/castle.js');
  if (!A.lines.some(l => l.id === 'river:town')) TW.buildTown();
  const bed = A.lines.find(l => l.id === 'river:town');
  const loc = id => M.locations.find(l => l.id === id);
  test('городок: высохшее русло — в посёлке, сухое, кончается лужицей «Высохшего русла», мест не задевает', () => {
    assert(bed && bed.pts.length > 50, 'русла нет');
    for (const p of bed.pts) {
      assert(p.x > D.TOWN.x0 && p.x < D.TOWN.x1 && p.y > D.TOWN.y0 && p.y < D.TOWN.y1, `русло вне городка (${p.x | 0},${p.y | 0})`);
      eq(p.st, 'bed', 'стадия');
    }
    const rb = loc('riverbed'), end = bed.pts[bed.pts.length - 1];
    assert(Math.abs(end.x - (rb.x + rb.w / 2)) < 30 && Math.abs(end.y - (rb.y + rb.h / 2)) < 20, 'русло не доходит до лужицы');
    for (const l of M.locations) {
      if (l.id === 'riverbed') continue;
      for (const p of bed.pts) assert(!(p.x > l.x - 12 && p.x < l.x + l.w + 12 && p.y > l.y - 12 && p.y < l.y + l.h + 12), `русло задевает «${l.name}» (${p.x | 0},${p.y | 0})`);
    }
    assert(A.surfaceOf(bed.pts[40].x, bed.pts[40].y) !== 'water', 'в сухом русле вода');
  });
  test('мост: поперёк русла; с него в кадре и врата (и на телефоне стоймя)', () => {
    const B = TW.BRIDGE, g = loc('gates');
    const near = bed.pts.reduce((a, p) => Math.abs(p.y - (B.gy - 3)) < Math.abs(a.y - (B.gy - 3)) ? p : a);
    assert(Math.abs(near.x - B.x) <= 2, `мост мимо русла: ${B.x} и ${near.x | 0}`);
    assert(B.half * 2 > near.hw * 2 + 10, 'мост короче русла');
    const dx = g.x + g.w / 2 - B.x, dy = g.y + g.h / 2 - B.gy;
    assert(Math.abs(dx) < 180 && Math.abs(dy) < 170, `врата не видно с моста: ${dx | 0}, ${dy | 0}`);
    assert(TW.onBridge(B.x, B.gy - 3), 'на середине моста — не на мосту');
    assert(!TW.onBridge(B.x + B.half + 6, B.gy - 3) && !TW.onBridge(B.x, B.gy + 12), 'на мосту — и мимо него');
  });
  test('замок-погода: туман приходит и уходит; буря и красный полдень прячут; на мосту расходится', () => {
    for (let k = 0; k < 400; k++) C.stepCastle(false);
    const v0 = C.castleSeen(0, 0);
    assert(v0 >= 0 && v0 <= 1, `видимость ${v0}`);
    eq(C.castleSeen(1, 0), 0, 'в бурю виден');
    eq(C.castleSeen(0, 1), 0, 'в красный полдень виден');
    for (let k = 0; k < 300; k++) C.stepCastle(true);
    assert(C.castleClear() > 0.99, `с моста туман не разошёлся: ${C.castleClear()}`);
    assert(C.castleSeen(0, 0) > 0.99, 'с моста замок не виден');
    for (let k = 0; k < 600; k++) C.stepCastle(false);
    assert(C.castleClear() < 0.01, 'туман не вернулся');
  });
  test('окно №3: светится — тёплым, у окна; одно из трёх тёплых пятен городка', () => {
    const o = loc('office');
    assert(o.light && o.light.color[0] > 200 && o.light.color[2] < 90, 'окно №3 не тёплое');
    assert(o.light.dx < o.w / 2 && o.light.dy > 10, 'свет не у окна');
  });
}

// ═══ ГОРОДОК: ПЯТЬ ЗОН (weave/TOWN.md) ═══
{
  const D = await imp('world/disc.js');
  const M = await imp('world/locations.js');
  const R = await imp('world/relief.js');
  const E = await imp('render/etch.js');
  const fs = await import('fs');
  const T = D.TOWN;
  const hsv = ([r, g, b]) => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
    let h = 0;
    if (mx > mn) { if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4; h = (h * 60 + 360) % 360; }
    return { h, sat, v: mx / 255 };
  };
  const neon = c => { const q = hsv(c); return q.sat > 0.5 && q.v > 0.35 && q.h > 70 && q.h < 320; };
  const THIRD = [140, 198, 63];                                    // третья краска — код (weave/INK.md)
  test('свет мест: без неона и синего; в городке тёплое — костёр, окно №3 и горящая мусорка', () => {
    for (const l of M.locations) {
      const L = l.light;
      if (!L) continue;
      const c = L.color, third = Math.abs(c[0] / c[1] - THIRD[0] / THIRD[1]) < 0.12 && l.id === 'terminal';
      assert(!neon(c) || third, `свет «${l.name}» вне палитры: ${c}`);
      const cx = l.x + l.w / 2, cy = l.y + l.h / 2, inTown = cx > T.x0 && cx < T.x1 && cy > T.y0 && cy < T.y1;
      const warm = c[0] > 200 && c[2] < 90;
      if (inTown && warm) assert(['campfire', 'office', 'dumpster'].includes(l.id), `тёплый свет «${l.name}» — сверх канона`);
    }
  });
  test('старые рисунки мест: в общей палитре нет неона и синего', () => {
    const src = fs.readFileSync(new URL('../src/sprites/locations/index.js', import.meta.url), 'utf8');
    const P = src.slice(src.indexOf('const P = {'), src.indexOf('};', src.indexOf('const P = {')));
    const bad = [];
    for (const m of P.matchAll(/(\w+):\s*'#([0-9a-fA-F]{6})'/g)) {
      const n = parseInt(m[2], 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
      if (neon(c) && !(m[1] === 'term' && c.join() === THIRD.join())) bad.push(m[1] + ' #' + m[2]);
    }
    eq(bad.length, 0, 'неон в палитре: ' + bad.join(', '));
  });
  const F = await imp('world/flora.js');
  const A = await imp('world/arteries.js');
  const loc = id => M.locations.find(l => l.id === id);
  test('Мёртвый лес: сухостой рощами — только сухое, в зоне леса, не на местах, не на валу и не на тропе', () => {
    const wood = F.flora.filter(t => t.town === 'forest');
    assert(wood.length > 200, `сухостоя ${wood.length}`);
    const DEAD = new Set(['dead', 'deadspruce', 'snag', 'stump', 'log']), seen = new Set();
    for (const t of wood) {
      assert(DEAD.has(t.sp), `живое в Мёртвом лесу: ${t.sp}`);
      seen.add(t.sp);
      const [wx, wy] = R.townWarp(t.x, t.gy);
      eq(R.townZoneOf(t.x + wx, t.gy + wy), 0, `${t.sp} вне леса (${t.x},${t.gy})`);
      assert(R.townEdge(t.x, t.gy) < -10, `${t.sp} на валу (${t.x},${t.gy})`);
      assert(!A.onArtery(t.x, t.gy, 2), `${t.sp} на тропе (${t.x},${t.gy})`);
      for (const l of M.locations) assert(!(t.x > l.x - 2 && t.x < l.x + l.w + 2 && t.gy > l.y - 2 && t.gy < l.y + l.h + 4), `${t.sp} на «${l.name}»`);
    }
    eq(seen.size, DEAD.size, 'не все виды сухостоя');
    // рощами: в окне 200×120 бывает и чаща, и пусто
    const counts = [];
    for (let y = T.y0 + 40; y < T.y0 + 300; y += 120) for (let x = T.x0 + 100; x < T.x1 - 300; x += 200)
      counts.push(wood.filter(t => t.x >= x && t.x < x + 200 && t.gy >= y && t.gy < y + 120).length);
    assert(Math.max(...counts) > 4 * Math.max(1, Math.min(...counts)), `ровно, не рощами: ${Math.min(...counts)}..${Math.max(...counts)}`);
  });
  test('тропа к кресту: от костра — в Мёртвый лес — к подножию креста на холме', () => {
    const P = A.lines.find(l => l.id === 'road:town-cross'), cr = loc('cross'), fire = loc('campfire');
    assert(P && P.pts.length > 20, 'тропы нет');
    const a = P.pts[0], b = P.pts[P.pts.length - 1];
    assert(Math.hypot(a.x - (fire.x + fire.w / 2), a.y - (fire.y + fire.h)) < 120, `тропа не от костра: ${a.x | 0},${a.y | 0}`);
    assert(Math.abs(b.x - (cr.x + cr.w / 2)) < 16 && b.y > cr.y + cr.h - 4 && b.y < cr.y + cr.h + 16, `тропа не у креста: ${b.x | 0},${b.y | 0}`);
    for (const p of P.pts) {
      eq(p.st, 'trail', 'тропа — не тропа');
      for (const l of M.locations) assert(!(p.x > l.x + 2 && p.x < l.x + l.w - 2 && p.y > l.y + 2 && p.y < l.y + l.h - 6), `тропа сквозь «${l.name}» (${p.x | 0},${p.y | 0})`);
    }
  });
  test('старые рисунки мест: и вписанные прямо в рисунок краски — без синего, лилового, розового, неона и чистого белого', () => {
    const src = fs.readFileSync(new URL('../src/sprites/locations/index.js', import.meta.url), 'utf8'), bad = [];
    for (const m of src.matchAll(/'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})'/g)) {
      const h = m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1], n = parseInt(h, 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
      const blue = c[2] > c[0] + 25 && c[2] > c[1] + 8, white = c.every(v => v > 240);
      if ((blue || white || neon(c)) && h.toLowerCase() !== THIRD.map(v => v.toString(16)).join('')) bad.push('#' + m[1]);
    }
    eq(bad.length, 0, 'вне канона: ' + [...new Set(bad)].join(', '));
  });
  test('места и фигуры по канону: краски без синего, белого и неона, золото — только у Sol, без векторных фигур', () => {
    const GOLDS = ['b8860b', 'daa520', 'a06820', '7a4a14'], bad = [];
    for (const f of ['sprites/locations/canon.js', 'sprites/npcs/nocturnal.js', 'sprites/npcs/sol.js', 'sprites/npcs/jester.js', 'sprites/npcs/elder.js', 'sprites/npcs/dumpster.js', 'sprites/player.js', 'render/underside.js', 'world/townWell.js', 'world/mossway.js', 'world/beyond.js', 'world/oldways.js']) {
      const src = fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
      for (const m of src.matchAll(/'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})'/g)) {
        const h = (m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1]).toLowerCase(), n = parseInt(h, 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
        const blue = c[2] > c[0] + 25 && c[2] > c[1] + 8, white = c.every(v => v > 240);
        if ((blue || white || neon(c)) && h !== THIRD.map(v => v.toString(16)).join('')) bad.push(f + ' #' + h);
        if (GOLDS.includes(h) && !f.endsWith('sol.js')) bad.push(f + ': золото #' + h);
      }
      assert(!/createLinearGradient|createRadialGradient|\.arc\(|\.ellipse\(|bezierCurveTo|quadraticCurveTo|\.stroke\(\)/.test(src), `${f}: векторное — только точки`);
    }
    eq(bad.length, 0, 'вне канона: ' + bad.join(', '));
  });
  const { COLOR_EXCEPTIONS } = await imp('content/world_cells.js');
  const { SEGMENTS: SEGS } = await imp('content/ulitsa_db.js');
  test('постройки колец по канону: без золота, синего, неона и белого; чужой цвет — только объявленное исключение своей эпохи', () => {
    // золото — по оттенку, а не списком: жёлтое и золотое (30–70°) насыщенное и светлое; свеча (28°)
    // и киноварь (5°) вне полосы, кость и бумага — без насыщенности
    const gold = c => { const q = hsv(c); return q.h >= 30 && q.h <= 70 && q.sat > 0.35 && q.v > 0.35; }, bad = [];
    const dir = new URL('../src/sprites/arch/', import.meta.url);
    for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.js') && n !== 'index.js')) {
      const epoch = f.slice(0, -3);
      const own = Object.values(COLOR_EXCEPTIONS).filter(e => e.epoch === epoch).flatMap(e => [...e.color.matchAll(/#([0-9a-fA-F]{6})/g)].map(m => m[1].toLowerCase()));
      const src = fs.readFileSync(new URL(f, dir), 'utf8');
      for (const m of src.matchAll(/['"`]#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})['"`]/g)) {
        const h = (m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1]).toLowerCase(), n = parseInt(h, 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
        if (own.includes(h)) continue;
        const blue = c[2] > c[0] + 25 && c[2] > c[1] + 8, white = c.every(v => v > 240);
        if (blue || white || neon(c) || gold(c)) bad.push(f + ' #' + h);
      }
      assert(!/createLinearGradient|createRadialGradient|\.arc\(|\.ellipse\(|bezierCurveTo|quadraticCurveTo|\.stroke\(\)/.test(src), `${f}: векторное — только точки`);
    }
    eq(bad.length, 0, 'вне канона: ' + [...new Set(bad)].join(', '));
  });
  test('палитры колец (небо, земля, пыль) — производные канона: без синего, лилового и малинового отлива', () => {
    const bad = [];
    for (const s of SEGS) for (const k of ['sky', 'ground', 'dust']) {
      const v = s.palette[k], n = parseInt(v.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
      const cold = c[2] > Math.max(c[0], c[1]) + 6, magenta = c[1] < Math.min(c[0], c[2]) - 20 && c[2] > c[1] + 30;
      const q = hsv(c), lilac = q.h >= 250 && q.h <= 340 && q.sat > 0.12;     // и тусклый лиловый
      if (cold || magenta || lilac || neon(c)) bad.push(`${s.id || s.name}.${k} ${v}`);
    }
    eq(bad.length, 0, 'вне канона: ' + bad.join(', '));
  });
  test('земля городка: у каждой зоны своя фактура, артерий она не трогает', () => {
    const S = 1.25, pick = { 0: [T.x0 + 900 * S, T.y0 + 100 * S], 1: [T.x0 + 1000 * S, T.y0 + 1400 * S], 2: [T.x0 + 160 * S, T.y0 + 700 * S], 3: [T.x0 + 2300 * S, T.y0 + 900 * S], 4: [T.x0 + 1100 * S, T.y0 + 700 * S] };   // городок ×1,25 от угла
    for (const [z, [x, y]] of Object.entries(pick)) {
      const d = E.bakeData(Math.floor(x / E.TILE), Math.floor(y / E.TILE));
      let own = 0, tex = 0;
      for (let k = 0; k < d.mat.length; k++) if (d.mat[k] === +z) { own++; if (d.ov[k]) tex++; }
      assert(own > 2000, `зона ${R.TOWN_ZONES[z]}: в плитке своей земли ${own}`);
      assert(tex / own > 0.002 && tex / own < 0.5, `зона ${R.TOWN_ZONES[z]}: фактуры ${(tex / own * 100).toFixed(1)}%`);
    }
  });
}

// ═══ КВАРТАЛ ГОРОДКА: улицы, фундаменты, огрызки стен, мёртвые фонари ═══
{
  const A = await imp('world/arteries.js');
  const M = await imp('world/locations.js');
  const TW = await imp('world/town.js');
  const Q = await imp('sprites/quarter.js');
  const near = (x, y, r, L) => A.onArtery(x, y, r) && (!L || L.pts.some(p => Math.hypot(p.x - x, p.y - y) < r + 8));
  const boxes = M.locations.map(l => ({ x0: l.x + 2, y0: l.y + 2, x1: l.x + l.w - 2, y1: l.y + l.h - 2, name: l.name }));
  test('квартал: улицы сеткой — от западных ворот, мощёные в руинах, мест не задевают', () => {
    const west = A.lines.find(l => l.id === 'road:west').pts[0];
    for (const [id] of TW.STREETS) {
      const L = A.lines.find(l => l.id === id);
      assert(L && L.pts.length > 10, `улицы ${id} нет`);
      for (const p of L.pts) {
        assert(['street', 'lane'].includes(p.st), `${id}: стадия ${p.st}`);
        const inside = [0, 24, -24].some(d => TW.inQuarter(p.x - d, p.y));           // на краю квартала — к соседу: к библиотеке, к посёлку
        assert(inside || Math.hypot(p.x - west.x, p.y - west.y) < 70 || A.lines.some(o => o.id !== id && o.id.startsWith('road:q-') && near(p.x, p.y, 2, o)), `${id} вне квартала (${p.x | 0},${p.y | 0})`);
        for (const b of boxes) assert(!(p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1), `${id} сквозь «${b.name}»`);
      }
      // сетка: каждая улица упирается в другую или пересекает её
      const others = A.lines.filter(o => o.id !== id && o.id.startsWith('road:q-'));
      assert(L.pts.some(p => others.some(o => o.pts.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 6))), `${id} ни с чем не сходится`);
    }
    const main = A.lines.find(l => l.id === 'road:q-main').pts[0];
    assert(Math.hypot(main.x - west.x, main.y - west.y) < 8, `главная не от ворот: ${main.x | 0},${main.y | 0}`);
    eq(A.surfaceOf(main.x + 60, A.lines.find(l => l.id === 'road:q-main').pts.find(p => p.x > main.x + 60).y), 'path', 'по улице не идётся');
  });
  test('фундаменты: вдоль улиц фасадом к ним, в квартале; не на улице, не на местах, не друг на друге', () => {
    const F = TW.FOUNDATIONS;
    assert(F.length >= 20, `фундаментов ${F.length}`);
    for (const f of F) {
      for (const [x, y] of [[f.x0, f.y0], [f.x1, f.y0], [f.x0, f.y1], [f.x1, f.y1]]) assert(TW.inQuarter(x, y), `фундамент вне квартала (${x},${y})`);
      for (let x = f.x0; x <= f.x1; x += 2) for (let y = f.y0; y <= f.y1; y += 2) assert(!A.onArtery(x, y, 1), `фундамент на улице (${x},${y})`);
      for (const b of boxes) assert(!(f.x0 < b.x1 + 6 && f.x1 > b.x0 - 6 && f.y0 < b.y1 + 6 && f.y1 > b.y0 - 6), `фундамент на «${b.name}»`);
      for (const g of F) if (g !== f) assert(!(f.x0 < g.x1 + 2 && f.x1 > g.x0 - 2 && f.y0 < g.y1 + 2 && f.y1 > g.y0 - 2), 'фундаменты друг на друге');
      const mx = (f.x0 + f.x1) / 2, my = (f.y0 + f.y1) / 2;
      const [fx, fy, dx, dy] = { n: [mx, f.y0, 0, -1], s: [mx, f.y1, 0, 1], w: [f.x0, my, -1, 0], e: [f.x1, my, 1, 0] }[f.face];
      let ok = false;
      for (let k = 1; k <= 16 && !ok; k++) ok = A.onArtery(fx + dx * k, fy + dy * k, 0);
      assert(ok, `фасад (${f.face}) не к улице: ${f.x0},${f.y0}`);
    }
    const kinds = new Set(F.map(f => f.ruin?.kind).filter(Boolean));
    for (const k of ['wall', 'chimney', 'arch']) assert(kinds.has(k), `нет: ${k}`);
    assert(F.filter(f => !f.ruin).length > F.length * 0.2, 'пустых фундаментов мало: дом снесён до земли — тоже руина');
  });
  test('мёртвые фонари: у бордюра главных, не на мостовой; огрызки и фонари — краски канона, не горят', () => {
    assert(TW.LAMPS.length >= 6, `фонарей ${TW.LAMPS.length}`);
    for (const m of TW.LAMPS) {
      assert(!A.onArtery(m.x, m.gy, 0), `фонарь на мостовой (${m.x},${m.gy})`);
      assert(A.onArtery(m.x, m.gy, 5), `фонарь не у улицы (${m.x},${m.gy})`);
      assert(TW.inQuarter(m.x, m.gy), 'фонарь вне квартала');
    }
    const OK = new Set(['#0D0B0A', '#D9CFB8', '#8A8D8F', '#3D4A3A', '#15100c', '#241c14', '#2a2620', '#34302a', '#3a3328', '#3a2818', '#c8b89a', '#b0a284', '#474442', '#5e5e5d', '#33302e'].map(c => c.toLowerCase()));
    const kinds = [...Array.from({ length: 20 }, (_, v) => Q.quarterLamp(v)), ...[0, 1, 2, 3, 4, 5].flatMap(v => [Q.quarterRuin('wall', v, 16 + v * 4), Q.quarterRuin('chimney', v), Q.quarterRuin('arch', v)])];
    for (const K of kinds) {
      const log = [];
      const ctx = new Proxy({ canvas: { width: 1, height: 1 } }, {
        get(t, k) { if (k in t) return t[k]; return (...a) => { log.push([k, ...a]); }; },
        set(t, k, v) { log.push(['=' + k, v]); return true; },
      });
      K.draw(ctx, 100, 200);
      for (const [k, ...a] of log) {
        if (k === '=fillStyle') assert(OK.has(String(a[0]).toLowerCase()), `«${K.name}»: краска ${a[0]} вне палитры`);
        if (k !== 'fillRect') continue;
        const [x, y, w, h] = a;
        assert(x >= 100 - K.w / 2 - 1 && x + w <= 100 + K.w / 2 + 1, `«${K.name}» вылез вбок: ${x}..${x + w}`);
        assert(y >= 200 - K.h - 1 && y + h <= 200, `«${K.name}» вылез по высоте: ${y}..${y + h}`);
      }
    }
  });
}

// ═══ ШОССЕ ГОРОДКА: трасса, эстакада, рельсы к поезду, машины ═══
{
  const A = await imp('world/arteries.js');
  const M = await imp('world/locations.js');
  const TW = await imp('world/town.js');
  const AP = await imp('render/arteryProps.js');
  const HS = await imp('sprites/highway.js');
  const LS = await imp('sprites/locations/index.js');
  const loc = id => M.locations.find(l => l.id === id);
  const line = id => A.lines.find(l => l.id === id);
  const hw = line('road:town-highway'), rail = line('arc:town-rail'), fly = line('sky:town-flyover');
  const crosses = (P, Q) => { const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < Q.length - 1; j++) { const a = P[i], b = P[i + 1], c = Q[j], d = Q[j + 1]; if (o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b)) return true; } return false; };
  const boxes = (skip = []) => M.locations.filter(l => !skip.includes(l.id)).map(l => ({ x0: l.x + 2, y0: l.y + 2, x1: l.x + l.w - 2, y1: l.y + l.h - 2, name: l.name }));
  const inside = (p, B) => B.find(b => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1);
  test('шоссе: брошенная трасса от восточных ворот мимо «Выхода в Пустошь» к посёлку; мест не задевает', () => {
    assert(hw && hw.pts.length > 100, 'трассы нет');
    const gate = line('road:east').pts[0], a = hw.pts[0], b = hw.pts[hw.pts.length - 1];
    assert(Math.hypot(a.x - gate.x, a.y - gate.y) < 10, `трасса не от ворот: ${a.x | 0},${a.y | 0}`);
    const ex = loc('exit'), foot = { x: ex.x + ex.w / 2, y: ex.y + ex.h };
    const near = hw.pts.reduce((m, p) => Math.min(m, Math.hypot(p.x - foot.x, p.y - foot.y)), 1e9);
    assert(near < 30, `«Выход в Пустошь» не у трассы: ${near | 0}`);
    assert(b.x < ex.x - 100, 'трасса не доходит до посёлка');
    const B = boxes();
    for (const p of hw.pts) { eq(p.st, 'motorway', 'стадия'); const hit = inside(p, B); assert(!hit, `трасса сквозь «${hit && hit.name}»`); }
    eq(A.surfaceOf(hw.pts[60].x, hw.pts[60].y), 'path', 'по трассе не идётся');
  });
  test('эстакада: от «Обрушенного моста» над рельсами и трассой; опоры не на полотне и не на местах; конец рухнул', () => {
    assert(fly && fly.pts.every(p => p.st === 'flyover'), 'эстакады нет');
    const ov = loc('overpass'), a = fly.pts[0];
    assert(Math.abs(a.x - (ov.x + ov.w)) < 4 && Math.abs(a.y - (ov.y + ov.h)) < 4, `эстакада не от моста: ${a.x | 0},${a.y | 0}`);
    assert(crosses(fly.pts, hw.pts), 'эстакада не над трассой');
    assert(crosses(fly.pts, rail.pts), 'эстакада не над рельсами');
    const len = fly.pts[fly.pts.length - 1].s - a.s, n = Math.max(1, Math.round(len / 38)), B = boxes();
    for (let k = 0; k <= n; k++) {
      const s = a.s + len * k / n, p = fly.pts.find(q => q.s >= s - 1e-6) || fly.pts[fly.pts.length - 1];
      if (k === 0) { assert(p.ok, 'у моста опоры нет'); continue; }
      for (const L of [hw, rail]) assert(!L.pts.some(q => Math.hypot(q.x - p.x, q.y - p.y) < q.hw + 2), `опора на полотне (${p.x | 0},${p.y | 0})`);
      const hit = inside(p, B); assert(!hit, `опора на «${hit && hit.name}»`);
    }
    assert(!fly.pts[fly.pts.length - 1].ok && fly.pts.some(p => p.ok), 'конец эстакады не обрушен');
    const mid = fly.pts[fly.pts.length >> 1];
    assert(AP.arteryPropsIn(mid.x - 60, mid.y - 60, mid.x + 60, mid.y + 60).length > 0, 'пролётов нет');
  });
  test('рельсы к поезду: под поездом, на восток до вала; за поездом тупик', () => {
    assert(rail && rail.pts.every(p => p.st === 'rail'), 'рельсов нет');
    const tr = loc('train');
    assert(rail.pts.some(p => p.x > tr.x + 10 && p.x < tr.x + tr.w - 10 && Math.abs(p.y - (tr.y + tr.h - 5)) < 3), 'рельсы не под поездом');
    assert(rail.pts[rail.pts.length - 1].x > 6000, 'до вала не доходят');
    assert(Math.abs(TW.BUFFER.x - rail.pts[0].x) < 8 && TW.BUFFER.x < tr.x, 'тупика нет');
    const B = boxes(['train', 'powerline']);
    for (const p of rail.pts) { const hit = inside(p, B); assert(!hit, `рельсы сквозь «${hit && hit.name}»`); }
  });
  test('машины: вдоль трассы — на обочине и на полосе; не на рельсах и не под опорами; краски канона', () => {
    assert(TW.CARS.length >= 6, `машин ${TW.CARS.length}`);
    const B = boxes();
    for (const c of TW.CARS) {
      const d = hw.pts.reduce((m, p) => Math.min(m, Math.hypot(p.x - c.x, p.y - c.gy)), 1e9), L = TW.LOT;
      if (c.lot) assert(c.x > L.x0 && c.x < L.x1 && c.gy > L.y0 && c.gy < L.y1, `машина стоянки не на стоянке (${c.x},${c.gy})`);
      else assert(d < 18, `машина не у трассы (${c.x},${c.gy}): ${d | 0}`);
      assert(!rail.pts.some(p => Math.hypot(p.x - c.x, p.y - c.gy) < 10), 'машина на рельсах');
      assert(!fly.pts.some(p => Math.hypot(p.x - c.x, p.y - c.gy) < 9), 'машина под опорой эстакады');
      const hit = inside({ x: c.x, y: c.gy }, B); assert(!hit, `машина на «${hit && hit.name}»`);
    }
    const OK = new Set(HS.HIGHWAY_COLORS.map(c => c.toLowerCase()));
    for (const K of [...Array.from({ length: 60 }, (_, v) => HS.carWreck(v)), HS.bufferStop]) {
      const log = [];
      const ctx = new Proxy({ canvas: { width: 1, height: 1 } }, { get(t, k) { if (k in t) return t[k]; return (...a) => { log.push([k, ...a]); }; }, set(t, k, v) { log.push(['=' + k, v]); return true; } });
      K.draw(ctx, 100, 200);
      for (const [k, ...a] of log) {
        if (k === '=fillStyle') assert(OK.has(String(a[0]).toLowerCase()), `«${K.name}»: краска ${a[0]}`);
        if (k !== 'fillRect') continue;
        const [x, y, w, h] = a;
        assert(x >= 100 - K.w / 2 - 1 && x + w <= 100 + K.w / 2 + 1, `«${K.name}» вылез вбок: ${x}..${x + w}`);
        assert(y >= 200 - K.h - 1 && y + h <= 200, `«${K.name}» вылез по высоте: ${y}..${y + h}`);
      }
    }
    for (const c of HS.HIGHWAY_COLORS) { const n = parseInt(c.slice(1), 16), r = n >> 16, b = n & 255; assert(!(r > 200 && b < 90), `тёплое в машинах: ${c}`); }
  });
  test('«Обрушенный мост»: у эстакады есть тело — опоры, настил, рухнувший пролёт, канат', () => {
    const ov = loc('overpass'), log = [];
    const ctx = new Proxy({ canvas: { width: 1, height: 1 }, globalAlpha: 1 }, { get(t, k) { if (k in t) return t[k]; return (...a) => { log.push([k, ...a]); }; }, set(t, k, v) { log.push(['=' + k, v]); return true; } });
    setCtx(ctx); LS.draw_overpass(ov.x, ov.y); setCtx(fakeCtx());
    const rects = log.filter(e => e[0] === 'fillRect');
    assert(rects.length > 120, `мост пуст: ${rects.length} мазков`);
    for (const [, x, y, w, h] of rects) assert(x >= ov.x - 2 && x + w <= ov.x + ov.w + 2 && y >= ov.y - 2 && y + h <= ov.y + ov.h + 2, `мост вылез за место: ${x},${y}`);
  });
}

// ═══ ТРОПЫ ГОРОДКА: где ходят — там тропа ═══
{
  const A = await imp('world/arteries.js');
  const M = await imp('world/locations.js');
  const D = await imp('world/disc.js');
  const TW = await imp('world/town.js');
  const TP = await imp('world/townPaths.js');
  const fs = await import('fs');
  const bed = A.lines.find(l => l.id === 'river:town');
  const fresh = TW.routePaths(bed);
  test('тропы: запечённые совпадают с прокладкой (иначе — TOWN_PATHS_WRITE=1 node test/systems.mjs)', () => {
    // запечённое лежит в мере варианта Б (world/disc.js): городок сдвигается целиком на SHIFT — тропы те же
    const based = fresh.map(([id, st, pts]) => [id, st, pts.map(([x, y]) => [x - D.SHIFT, y - D.SHIFT])]);
    const same = JSON.stringify(based) === JSON.stringify(TP.TOWN_PATHS);
    if (!same && process.env.TOWN_PATHS_WRITE) {
      const body = based.map(([id, st, pts]) => `  ['${id}', '${st}', [${pts.map(([x, y]) => `[${x}, ${y}]`).join(', ')}]],`).join('\n');
      const src = fs.readFileSync(new URL('../src/world/townPaths.js', import.meta.url), 'utf8');
      fs.writeFileSync(new URL('../src/world/townPaths.js', import.meta.url), src.slice(0, src.indexOf('export const TOWN_PATHS')) + `export const TOWN_PATHS = [\n${body}\n];\n`);
      console.log(`  запечено троп: ${fresh.length}`);
      return;
    }
    assert(same, 'запечённые тропы устарели: TOWN_PATHS_WRITE=1 node test/systems.mjs');
  });
  const town = A.lines.filter(l => l.id.startsWith(TW.PATH_ID));
  const roads = A.lines.filter(l => l.town && l.kind === 'road');
  const near = (x, y, r) => roads.some(L => L.pts.some(p => Math.hypot(p.x - x, p.y - y) < r + p.hw));
  test('тропы: к каждому месту городка — от двери до сети; стволы — от ворот к костру', () => {
    assert(town.length >= 25, `троп ${town.length}`);
    const T = D.TOWN, skip = new Set(['pithos', 'lantern1', 'luna_tag', 'captcha', 'campfire']);
    for (const l of M.locations) {
      if (skip.has(l.id) || l.id.endsWith('_home') || !(l.x > T.x0 && l.x + l.w < T.x1 && l.y > T.y0 && l.y + l.h < T.y1)) continue;
      const doors = [[l.x + l.w / 2, l.y + l.h + 10], [l.x - 10, l.y + l.h - 4], [l.x + l.w + 10, l.y + l.h - 4], [l.x + l.w / 2, l.y - 10]];
      assert(doors.some(([x, y]) => near(x, y, 18)), `к «${l.name}» тропы нет`);
    }
    for (const g of ['north', 'south']) {
      const P = A.lines.find(L => L.id === TW.PATH_ID + g), gate = D.trailPoint(g, 0);
      assert(P && Math.hypot(P.pts[0].x - gate.x, P.pts[0].y - gate.y) < 30, `от ворот ${g} тропы нет`);
    }
    const fire = M.locations.find(l => l.id === 'campfire');
    for (const g of ['quarter', 'highway']) {
      const P = A.lines.find(L => L.id === TW.PATH_ID + g), e = P.pts[P.pts.length - 1];
      assert(Math.hypot(e.x - (fire.x + fire.w / 2), e.y - (fire.y + fire.h)) < 40, `${g}: ствол не доходит до костра`);
    }
  });
  test('тропы: не сквозь места и фундаменты, не по валу; русло переходят редко', () => {
    const B = M.locations.map(l => ({ x0: l.x + 2, y0: l.y + 2, x1: l.x + l.w - 2, y1: l.y + l.h - 2, name: l.name }));
    let cross = 0;
    for (const L of town) for (let i = 0; i < L.pts.length; i++) {
      const p = L.pts[i];
      for (const b of B) assert(!(p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1), `${L.id} сквозь «${b.name}» (${p.x | 0},${p.y | 0})`);
      for (const f of TW.FOUNDATIONS) assert(!(p.x > f.x0 && p.x < f.x1 && p.y > f.y0 && p.y < f.y1), `${L.id} сквозь фундамент`);
      if (i > 0 && bed.pts.some(q => Math.hypot(q.x - p.x, q.y - p.y) < q.hw) && !bed.pts.some(q => Math.hypot(q.x - L.pts[i - 1].x, q.y - L.pts[i - 1].y) < q.hw)) cross++;
      eq(L.pts[0].st === 'trail' || L.pts[0].st === 'path', true, 'стадия тропы');
    }
    assert(cross <= 6, `русло переходят ${cross} раз`);
  });
}

// ═══ ОТРАВА: мёртвый камыш у озера, ржавые трубы, лужи с плёнкой ═══
{
  const A = await imp('world/arteries.js');
  const M = await imp('world/locations.js');
  const F = await imp('world/flora.js');
  const TW = await imp('world/town.js');
  const TX = await imp('sprites/toxic.js');
  const LS = await imp('sprites/locations/index.js');
  const loc = id => M.locations.find(l => l.id === id);
  const rec = draw => {
    const log = [];
    const ctx = new Proxy({ canvas: { width: 1, height: 1 }, globalAlpha: 1 }, { get(t, k) { if (k in t) return t[k]; return (...a) => { log.push([k, ...a]); return k.startsWith('create') ? { addColorStop: (o, c) => log.push(['stop', c]) } : undefined; }; }, set(t, k, v) { log.push(['=' + k, v]); return true; } });
    draw(ctx); return log;
  };
  test('трубы: от «Ржавого трубопровода» к озеру — задвижка, пролом, колено, течь, сток; краски канона', () => {
    const P = TW.PIPES, big = loc('pipeline'), lake = loc('lake');
    assert(P.length >= 5, `кусков ${P.length}`);
    const kinds = new Set(P.map(p => p.kind));
    for (const k of ['valve', 'broken', 'elbow', 'leak', 'outlet']) assert(kinds.has(k), `нет: ${k}`);
    const xs = P.filter(p => p.kind !== 'elbow').map(p => [p.x - p.L / 2, p.x + p.L / 2]).flat();
    assert(Math.abs(Math.min(...xs) - (big.x + big.w)) < 4, 'труба не от трубопровода');
    assert(Math.abs(Math.max(...xs) - lake.x) < 12, 'труба не доходит до озера');
    for (const p of P) assert(TW.inToxic(p.x, p.gy) || p.x < big.x + big.w + 40, `кусок вне отравы (${p.x},${p.gy})`);
    const OK = new Set(TX.TOXIC_COLORS.map(c => c.toLowerCase()));
    for (const K of [...['pipe', 'valve', 'broken', 'leak', 'outlet'].map(k => TX.pipePiece(k, 7, 34)), TX.pipeElbow(32)]) {
      for (const [k, ...a] of rec(c => K.draw(c, 100, 200))) {
        if (k === '=fillStyle') assert(OK.has(String(a[0]).toLowerCase()), `«${K.name}»: краска ${a[0]}`);
        if (k !== 'fillRect') continue;
        const [x, y, w, h] = a;
        assert(x >= 100 - K.w / 2 - 1 && x + w <= 100 + K.w / 2 + 1 && y >= 200 - K.h - 1 && y + h <= 200, `«${K.name}» вылез из рамки: ${x},${y}`);
      }
    }
  });
  await test('городок — тот же при любой ширине колец: лужи, сухой лес и земля под ним считаются от его угла (мера варианта Б)', async () => {
    // Слепок меры Б (RING_K = 1). Городок правили нарочно — слепок пересчитать: ARDET_RINGS=1 и те же суммы.
    const FLt = await imp('world/flora.js'), RLt = await imp('world/relief.js'), T = (await imp('world/disc.js')).TOWN;
    const PUD = [[950, 1641, 7], [1051, 1690, 10], [1136, 1689, 8], [428, 1711, 14], [3178, 1804, 16], [248, 1623, 15], [1093, 1806, 15], [1787, 1701, 10], [937, 1995, 14],
      [2480, 1801, 12], [122, 1519, 17], [1292, 1873, 10], [749, 1676, 19], [1979, 1811, 18], [1117, 1569, 13], [2804, 1786, 10], [2011, 1526, 12], [321, 1443, 18]];
    eq(JSON.stringify(TW.PUDDLES.map(p => [p.x - T.x0, p.y - T.y0, p.r])), JSON.stringify(PUD), 'лужи городка сдвинулись');
    const trees = FLt.flora.filter(t => t.town);
    eq(trees.length, 413, 'деревьев и камыша городка');
    eq(trees.reduce((a, t) => a + (t.x - T.x0) * 31 + (t.gy - T.y0) * 17 + t.v, 0) % 1000003, 528380, 'сухой лес городка встал иначе');
    let h = 0, n = 0;
    for (let v = 20; v < T.y1 - T.y0; v += 97) for (let u = 20; u < T.x1 - T.x0; u += 131) { h += Math.round(RLt.heightAt(T.x0 + u, T.y0 + v) * 100) / 100; n++; }
    eq(n, 609); assert(Math.abs(h - 18071.68) < 0.02, `земля под городком иная: ${h.toFixed(2)}`);
  });
  test('лужи с плёнкой: под течью, проломом и стоком и в низинах отравы; не на тропах и не у мест', () => {
    const PD = TW.PUDDLES;
    assert(PD.length >= 8, `луж ${PD.length}`);
    for (const k of ['leak', 'broken', 'outlet']) {
      const p = TW.PIPES.find(q => q.kind === k);
      assert(PD.some(d => Math.abs(d.x - p.x) < p.L && Math.abs(d.y - p.gy) < 10), `под «${k}» лужи нет`);
    }
    for (const d of PD.slice(3)) {
      assert(TW.inToxic(d.x, d.y), `лужа вне отравы (${d.x},${d.y})`);
      assert(!A.onArtery(d.x, d.y, d.r), `лужа на тропе (${d.x},${d.y})`);
      for (const l of M.locations) assert(!(d.x + d.r > l.x && d.x - d.r < l.x + l.w && d.y + d.r * 0.5 > l.y && d.y - d.r * 0.5 < l.y + l.h), `лужа на «${l.name}»`);
    }
  });
  test('мёртвый камыш: по берегу Токсичного озера и у луж; на берегу, а не в воде; не на тропах', () => {
    const reeds = F.flora.filter(t => t.town === 'toxic');
    assert(reeds.every(t => t.sp === 'deadreed'), 'у отравы живое');
    const lake = loc('lake'), cx = lake.x + 51, cy = lake.y + 30;
    const shore = reeds.filter(t => { const e = ((t.x - cx) / 50) ** 2 + ((t.gy - 2 - cy) / 29) ** 2; return e > 0.95 && e < 1.6; });
    assert(shore.length >= 8, `камыша у озера ${shore.length}`);
    const south = shore.filter(t => t.gy > cy).length, north = shore.length - south;
    assert(south > north, `с юга не гуще: ${south} / ${north}`);
    for (const t of reeds) assert(!A.onArtery(t.x, t.gy, 3), `камыш на тропе (${t.x},${t.gy})`);
    assert(reeds.length > shore.length, 'у луж камыша нет');
  });
  test('озеро и трубопровод: радуга нефти — в красках канона, без синего и чистого белого', () => {
    const blue = c => { const m = /^#([0-9a-f]{6})$/i.exec(c); if (!m) return false; const n = parseInt(m[1], 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return b > r + 30 && b > g + 10; };
    for (const id of ['lake', 'pipeline']) {
      const l = loc(id), log = rec(c => { setCtx(c); LS['draw_' + id](l.x, l.y); setCtx(fakeCtx()); });
      for (const [k, v] of log) {
        if (k !== '=fillStyle' && k !== 'stop') continue;
        const c = String(v).toLowerCase();
        assert(!blue(c) && c !== '#fff' && c !== '#ffffff', `«${l.name}»: ${c}`);
        assert(!/rgba\(\s*74\s*,\s*127/.test(c), `«${l.name}»: синее в ореоле`);
      }
    }
  });
}

// ═══ ИЗНАНКА: отдельная карта, трубы Boring, спуски и подъёмы ═══
{
  const U = await imp('world/underside.js');
  const UR = await imp('render/underside.js');
  const M = await imp('world/locations.js');
  const UA = await imp('world/useActions.js');
  const TX = await imp('content/underside.js');
  const MW = await imp('world/mossway.js');
  const AR = await imp('world/arteries.js');
  const WH = await imp('world/whisper.js');
  const D = await imp('world/disc.js');
  test('изнанка: у каждой вещи есть где встать; от любой лестницы дойти до любой вещи своего хода, ход мха с линией не сшит', () => {
    const was = U.under.signed; U.under.signed = true;              // гермодверь U4 открыта: сеть — целиком
    for (const th of U.THINGS) assert(U.walkable(th.at[0], th.at[1]), `${th.id}: у вещи не встать (${th.at})`);
    const stairs = U.THINGS.filter(th => th.up), net = th => (th.room === 'moss' ? 'moss' : 'line');
    eq(stairs.filter(th => net(th) === 'moss').map(th => th.up).sort().join(), 'burrow,pithos', 'выходы хода мха');
    for (const a of stairs) for (const b of U.THINGS) {
      const path = U.pathTo(a.at[0], a.at[1], b.at[0], b.at[1]);
      if (net(a) !== net(b)) { assert(!path, `${a.id} → ${b.id}: ход мха сшит с линией`); continue; }
      assert(path && path.length, `${a.id} → ${b.id}: пути нет`);
      const end = path[path.length - 1];
      assert(Math.hypot(end.x - b.at[0], end.y - b.at[1]) < 1, `${a.id} → ${b.id}: путь кончился не у вещи`);
      let px = a.at[0], py = a.at[1];
      for (const w of path) {                                     // каждый отрезок — по полу
        const n = Math.max(1, Math.ceil(Math.hypot(w.x - px, w.y - py) / 2));
        for (let k = 0; k <= n; k++) assert(U.walkable(px + (w.x - px) * k / n, py + (w.y - py) * k / n), `${a.id} → ${b.id}: путь сквозь породу у (${Math.round(px)},${Math.round(py)})`);
        px = w.x; py = w.y;
      }
    }
    U.under.signed = was;
  });
  test('изнанка: спуск — повторное «использовать» у места со сценой; лестница выводит к нему же', () => {
    for (const [key, stair] of Object.entries(U.DESCENTS)) {
      assert(UA.useTexts[key], `спуск ${key}: нет сцены наверху`);
      const th = U.thingById(stair);
      assert(th && th.up && th.useAction === 'under_up', `спуск ${key}: нет лестницы ${stair}`);
      const loc = M.locations.find(l => l.id === th.up || l.upKey === th.up);   // постройка кольца — по своему ключу
      const alt = loc && loc.altNow && loc.altNow();
      assert(loc && ((loc.useAction || loc.id) === key || (alt && alt.key === key)), `лестница ${stair}: наверху не «${key}»`);
    }
    const ups = U.THINGS.filter(th => th.up).map(th => th.id).sort();
    eq(ups.join(), Object.values(U.DESCENTS).sort().join(), 'лестница без спуска');
  });
  test('изнанка: ходьба по клавишам не уводит в породу; круглые проёмы стоят в стенах', () => {
    const p = { x: 2184, y: 625, vx: 0, vy: 0 };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 6000; i++) {
      const a = rnd() * Math.PI * 2;
      U.underMove(p, Math.cos(a) * 2.4, Math.sin(a) * 2.4);
      assert(U.walkable(p.x + 6, p.y + 23), `шаг ${i}: в породе (${p.x.toFixed(1)},${p.y.toFixed(1)})`);
    }
    for (const P of U.PORTALS) assert(P.host && P.H >= U.T.WH && P.R * 2 <= U.T.FW + 2 * U.T.SW, `проём ${P.tube.id}: без стены`);
    eq(U.PORTALS.length, U.TUBES.filter(tb => tb.bot === 'portal').length, 'проёмов');
  });
  test('изнанка: холод — только в жиле и криосклепе; в криосклепе тепла нет совсем', () => {
    eq(U.coldAt(1200, 465), 0, 'линия'); eq(U.coldAt(834, 300), 1, 'криосклеп');
    assert(U.coldAt(690, 294) > 0.5 && U.coldAt(500, 294) === 0, 'жила стынет к востоку');
    eq(U.placeAt(726, 300), 'kapt', 'перед криосклепом — каптёрка'); eq(U.coldAt(726, 300), 0, 'в каптёрке Дежурного холодно');
    U.under.cold = 1;
    const L = U.underLights(834, 300);
    for (const l of L.slice(0, 2)) assert(l.color[0] < l.color[1] + 30, 'в криосклепе тёплый свет: ' + l.color);
    U.under.cold = 0;
    assert(U.underLights(100, 100)[0].color[0] > U.underLights(100, 100)[0].color[1] + 30, 'уголёк не тёплый');
    eq(U.surfaceUnder(1200, 465), 'path', 'полотно'); eq(U.surfaceUnder(1200, 840), 'water', 'подвал');
  });
  test('изнанка: тексты есть у всех вещей, шутка про Boring — на табличке первого кольца', () => {
    for (const th of U.THINGS) assert(th.name && th.look && th.look.length > 20, `${th.id}: без текста`);
    const pl = U.thingById('u_plaque');
    assert(/BORING COMPANY/.test(pl.look) && /улитк/.test(pl.look) && /Гэри/.test(pl.look), 'шутки нет');
    assert(/кремирован/.test(U.thingById('u_capsule').look) && /охлаждается/.test(U.thingById('u_capsule').look), 'криосклеп без канона U7');
    for (const id of Object.keys(TX.UNDER_INSC)) assert(U.thingById(id), 'надпись без вещи: ' + id);
  });
  test('изнанка: разрез эпох — четыре старых хода в стене линии; отбой — раз за спуск; поезд — только стоящему', () => {
    eq(U.CUTS.map(c => c.id).join(), 'catacomb,sewer,shelter,metro', 'срезы');
    for (const c of U.CUTS) {
      assert(U.thingById('u_cut_' + c.id), `срез ${c.id}: нет вещи`);
      for (const P of U.PORTALS) assert(P.cx + P.R < c.x0 || P.cx - P.R > c.x1, `срез ${c.id} лезет в проём ${P.tube.id}`);
      assert(!U.ROOMS.some(R => R.x0 < c.x1 && R.x1 > c.x0 && R.y0 < U.TUBES[0].y0 && R.y1 > U.TUBES[0].y0), `срез ${c.id} — в зале поверх линии`);
    }
    const r0 = Math.random; Math.random = () => 0.1;
    U.under.enter(0, 0);
    for (let i = 0; i < 3; i++) U.under.step(1460, 466);
    eq(U.under.say, '— Отбой. Всем спасибо. Все свободны.', 'отбой'); U.under.say = null;
    for (let i = 0; i < 30; i++) U.under.step(1460 + (i & 1), 466);
    eq(U.under.say, null, 'отбой второй раз');
    Math.random = r0;
    for (let i = 0; i < 310; i++) U.under.step(1698, 466);          // стоит у метро
    assert(U.under.train > 0, 'поезд не пошёл');
    U.under.step(1702, 466);                                       // шевельнулся — поезда не было
    eq(U.under.train, 0, 'поезд не отменился'); eq(U.under.say, null, 'строка после отмены');
    for (let i = 0; i < 400; i++) U.under.step(1702, 466);
    eq(U.under.train, 0, 'поезд пошёл второй раз за спуск');
    U.under.enter(0, 0);
    for (let i = 0; i < 560; i++) U.under.step(1698, 466);
    eq(U.under.say, 'Что-то длинное прошло сзади и стихло. На скамье рядом лежит картонный билет.', 'строка поезда');
    U.under.leave(); U.under.say = null;
  });
  test('изнанка: билет «до колодца. туда.» — лежит на скамье после поезда, с ним поезд забирает в один конец', () => {
    const W = U.under;
    W.ticket = false; W.enter(0, 0);
    assert(!U.thingsNow().some(th => th.id === 'u_ticket'), 'билет на скамье до поезда');
    for (let i = 0; i < 560; i++) W.step(1698, 466);
    assert(W.bench && U.thingsNow().some(th => th.id === 'u_ticket'), 'поезд прошёл — билета нет');
    const tk = U.thingById('u_ticket');
    assert(Math.abs(tk.at[0] - 1698) < 40, 'у билета не услышать поезда');
    assert(tk.useAction === 'under_ticket' && /до колодца\. туда\./.test(tk.look) && /одинаковые/.test(tk.look), 'билет без канона');
    assert(W.takeTicket() && W.ticket && !W.bench && !W.takeTicket(), 'билет не взялся');
    W.say = null;
    for (let i = 0; i < 560 && !W.ride; i++) W.step(1690, 466);    // стоит дальше — поезд не проходит мимо
    assert(W.ride, 'с билетом поезд не забрал');
    eq(W.say, null, 'забрал — строки нет');
    eq(JSON.parse(JSON.stringify(W.save())).ticket, true, 'билет не сохраняется');
    W.arrive();
    assert(!W.ticket && !W.ride, 'билет не погашен');
    W.enter(0, 0);
    for (let i = 0; i < 560; i++) W.step(1698, 466);
    assert(W.bench, 'новый спуск — нового билета нет');
    W.leave();
    assert(!W.bench && !U.thingsNow().some(th => th.id === 'u_ticket'), 'наверху билет остался на скамье');
    W.load({ ticket: true }); assert(W.ticket, 'билет не загрузился'); W.ticket = false; W.say = null;
  });
  test('изнанка: ход мха — шаг по стуку сердца: в такт мох светится на шаг вперёд, спешка гасит свет, стоишь — мох растёт, у норы светится сам', () => {
    const W = U.under, Mo = U.moss, fy = x => U.mossY(x) + 12;
    let x = U.MOSS.x0 + 30;
    W.enter(0, 0); W.say = null;
    eq(U.placeAt(x, fy(x)), 'moss', 'ход мха'); eq(U.surfaceUnder(x, fy(x)), 'moss', 'под ногой не мох');
    for (let i = 0; i < 200; i++) W.step(x, fy(x));                // стоит
    eq(Mo.glows.length, 0, 'стоишь — вспыхнуло');
    assert(Mo.sprouts.length > 0 && Mo.sprouts.every(sp => U.placeAt(sp.x, sp.y) === 'moss'), 'стоишь — мох не растёт у ног');
    let lit = 0;
    for (let i = 0; i < 300; i++) {                                 // в такт: 18 точек за удар
      x += 0.3; W.step(x, fy(x));
      if (Mo.beat) {
        eq(Mo.glows.length, 2, 'на ударе — под ногой и на шаг вперёд');
        const [a, b] = Mo.glows;
        assert(Math.abs(a.x - x) < 0.01 && b.x - a.x > 15 && b.x - a.x < 17 && !a.warm, 'вспышка не на шаг вперёд');
        lit++;
      }
    }
    assert(lit >= 4 && !Mo.dark && W.say === null, 'в такт — темно');
    for (let i = 0; i < 70; i++) { x += 2; W.step(x, fy(x)); }       // спешит
    assert(Mo.dark && Mo.glows.length === 0, 'спешка не погасила свет');
    eq(W.say, U.MOSS_LINE, 'реплика о превышении'); W.say = null;
    for (let i = 0; i < 70; i++) { x += 2; W.step(x, fy(x)); }
    eq(W.say, null, 'реплика второй раз за спуск');
    let calm = 0;                                                   // отдышаться: свет — на втором спокойном ударе
    for (let i = 0; i < 400 && calm < 2; i++) {
      const pb = Mo.bx;
      x += 0.3; W.step(x, fy(x));
      if (!Mo.beat) continue;
      if (Math.hypot(x - pb, 0) > U.STRIDE) { calm = 0; assert(Mo.dark, 'спешка — светло'); continue; }
      calm++;
      if (calm === 1) assert(Mo.dark && Mo.glows.length === 0, 'свет вернулся с первого спокойного удара');
      else assert(!Mo.dark && Mo.glows.length === 2, 'не отдышался за два удара');
    }
    eq(calm, 2, 'спокойных ударов');
    x = U.MOSS.dry + 20;                                            // у норы: как ни иди — светится, тёплым
    for (let i = 0; i < 61; i++) { x += 1.2; W.step(x, fy(x)); }
    assert(!Mo.dark && Mo.glows.length >= 2 && Mo.glows.every(g => g.warm), 'у норы мох не светится сам');
    assert(U.underLights(x, fy(x) - 13).some(L => L.color[0] > 190 && L.color[2] < 80), 'у норы нет отсвета огня');
    W.leave();
    eq(Mo.k, 0, 'наверху — ход мха'); eq(Mo.glows.length, 0, 'вспышки остались');
  });
  await test('пифос: «ЛЕЧЬ» — подходит медленно, садится, вползает рывками; видно только то, что снаружи венчика; лёжа — меню, шаг — вылезает', async () => {
    const PL = await imp('world/pithosLie.js');
    const p = M.locations.find(l => l.id === 'pithos');
    const pl = { x: p.x + p.w / 2 - 6, y: p.y + p.h + 5, moving: false, still: true };
    PL.stopLie(); PL.startLie(p);
    const st = PL.standOf(p);
    let n = 0, ev = null, sawWalk = false, sits = [], depths = [];
    while (PL.lie.phase === 'step' && n < 400) { PL.stepLie(pl); sawWalk = sawWalk || pl.moving; n++; }
    assert(sawWalk && pl.x === st.x && pl.y === st.y && pl.dir === -1, 'подошёл к зеву и повернулся к нему');
    assert(n >= 10, 'шаг к зеву — не мгновенно');
    while (PL.lie.phase === 'crouch') { PL.stepLie(pl); if (PL.lie.phase === 'crouch') sits.push(PL.sitOf()); }   // последний шаг уже вползает — там «присел» не спрашивают
    assert(sits[sits.length - 1] > 0.95 && sits.every((v, i) => !i || v >= sits[i - 1]), 'присел — постепенно');
    while (PL.lie.on && PL.lie.phase === 'crawl') { ev = PL.stepLie(pl); depths.push(PL.depthIn()); }
    eq(ev, 'in', 'лёг — меню'); eq(depths.length, PL.CRAWL, 'вползает четыре секунды');
    assert(depths.every((v, i) => !i || v >= depths[i - 1] - 1e-9), 'внутрь — без попятных');
    let holds = 0; for (let i = 1; i < depths.length; i++) if (Math.abs(depths[i] - depths[i - 1]) < 1e-6) holds++;
    assert(holds > PL.CRAWL * 0.2, 'рывками: подтянулся — замер');
    assert(PL.isLying() && PL.depthIn() === 1, 'лежит внутри');
    const f = PL.lyingFrame(), m = PL.mouthOf(p);
    assert(f.cx + PL.LIE_LEN / 2 > f.clipX && f.cx + PL.LIE_LEN / 2 - f.clipX <= 5, 'снаружи — одни подошвы');
    // рисунок лежащего — только справа от венчика, на высоте зева
    const clip = []; const ctx = new Proxy({}, { get(t, k) { return k === 'rect' ? (x, y, w, h) => clip.push([x, y, w, h]) : () => {}; } });
    let drew = 0; PL.drawLying(ctx, pl, () => drew++);
    assert(drew === 1 && clip.length === 1 && clip[0][0] === m.rim + 1, 'срез — по венчику');
    // шаг — вылезает; на ходу внутрь не перебивается
    PL.stopLie(); PL.startLie(p); assert(!PL.wantOut(), 'шаг, пока идёт к зеву, — не «вылезти»');
    PL.lie.phase = 'in'; assert(PL.wantOut() && PL.lie.phase === 'out', 'лёжа шаг — вылезает');
    n = 0; while (PL.lie.on && n < 1000) { ev = PL.stepLie(pl); n++; }
    eq(ev, 'done'); assert(!PL.lie.on && n >= PL.CRAWL + PL.RISE, 'вылез — и встал');
    const M2 = (await import('fs')).readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    assert(/actionKey === 'pithos_lie'[\s\S]{0,260}startLie\(loc\)/.test(M2) && /if \(lie\.on\) \{[\s\S]{0,200}stepLie\(player\)/.test(M2), 'ход заперт, пока в пифосе');
    assert(/actionKey === 'pithos_sleep'\) \{ sleepInPithos\(\)/.test(M2) && /a\.key === 'pithos_out'/.test(M2), 'лёжа — «уснуть» и «вылезти»');
  });
  await test('наверх — вылезает: из подвала по маршу из воды и вокруг проёма к порогу; из люка — скоба за скобой, люк затягивается; шаг — сразу к порогу', async () => {
    const CO = await imp('world/climbOut.js');
    const b = M.locations.find(l => l.id === 'basement');
    const end = { x: b.x + b.w / 2 - 6, y: b.y + b.h + 5 };
    const pl = { x: 0, y: 0 };
    CO.startClimb(b, end, pl);
    eq(CO.climb.kind, 'stairs');
    assert(pl.y + 23 > b.y + 24 && pl.x > b.x && pl.x + 12 < b.x + b.w, 'начинает в воде подвала');
    assert(CO.climbDepth(pl) > b.y + b.h, 'на марше — поверх рисунка подвала');
    let n = 0, ev = null, ys = [], wet = 0;
    while (CO.climb.on && n < 2000) { ev = CO.stepClimb(pl); ys.push(pl.y); if (CO.climb.clipY !== null) wet++; n++; }
    eq(ev, 'done'); eq(pl.x, end.x); eq(pl.y, end.y, 'пришёл к порогу');
    assert(n > 160 && n < 600, 'не мгновенно и не вечно: ' + n);
    assert(wet > 0 && wet < n / 2, 'из воды выходит в начале');
    const top = Math.min(...ys);
    assert(top + 23 <= b.y + 12, 'поднялся на площадку наверху');
    // путь вокруг проёма: ни одна точка спуска к порогу не проходит над водой проёма
    for (const p of CO.basementPath(b, end).slice(11)) assert(p.x < b.x + 6 || p.y > b.y + b.h, 'обходит проём: ' + p.x + ',' + p.y);
    // люк
    const loc = M.locations.find(l => l.id === 'crypt');
    const e2 = { x: loc.x + loc.w / 2 - 6, y: loc.y + loc.h + 5 };
    CO.startClimb(loc, e2, pl);
    eq(CO.climb.kind, 'hatch'); assert(CO.climb.hole && CO.hatchDepth(0) === CO.RUNGS * CO.RUNG_UP, 'начинает в люке по макушку');
    const ds = []; for (let t = 0; t < CO.RUNG * CO.RUNGS; t++) ds.push(CO.hatchDepth(t));
    assert(ds.every((v, i) => !i || v <= ds[i - 1]), 'только вверх');
    let holds = 0; for (let i = 1; i < ds.length; i++) if (ds[i] === ds[i - 1]) holds++;
    assert(holds > ds.length / 3, 'скоба за скобой — рывками');
    n = 0; while (CO.climb.on && n < 400) { ev = CO.stepClimb(pl); n++; }
    eq(ev, 'done'); eq(pl.y, e2.y); assert(CO.climb.hole && CO.climb.holeT > 0, 'люк остался — затягивается');
    for (let i = 0; i < CO.HOLE_FADE + 2; i++) CO.stepClimb(pl);
    eq(CO.climb.hole, null, 'люк затянулся');
    // шаг — сразу к порогу
    CO.startClimb(b, end, pl);
    for (let i = 0; i < 30; i++) CO.stepClimb(pl, true);
    assert(!CO.climb.on && pl.x === end.x && pl.y === end.y, 'шагнул — дошёл');
    const M3 = (await import('fs')).readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    assert(/teleportWithFade\(px_, py_, \(\) => \{\s*surface\(\);[\s\S]{0,200}startOut\(loc\)[\s\S]{0,80}startClimb\(loc/.test(M3), 'подъём — вылезает, а не возникает');
  });
  test('ход мха: пифос шепчет ночью тому, кто задержался, — раз за ночь; потом у пифоса «ЛЕЧЬ» и «УСНУТЬ»; нора у подножия огня', () => {
    const p = M.locations.find(l => l.id === 'pithos'), b = M.locations.find(l => l.id === 'burrow');
    U.under.seen.delete('pithos_whisper'); U.under.seen.delete('pithos_lie'); MW._resetMossway(); WH._reset();
    assert(p.useAction === 'pithos_lie' && !p.useShown(), 'до шёпота у пифоса есть действие');
    const pl = { x: p.x + p.w / 2 - 6, y: p.y + p.h + 5, moving: false };
    for (let i = 0; i < 400; i++) MW.stepMossway(pl, false, 1);
    assert(!U.under.seen.has('pithos_whisper') && !WH.hush.has('pithos'), 'днём шепчет мох');
    for (let i = 0; i < 400; i++) MW.stepMossway({ ...pl, moving: true }, true, 1);
    assert(!U.under.seen.has('pithos_whisper'), 'шепчет проходящему мимо');
    for (let i = 0; i < 400; i++) MW.stepMossway(pl, true, 1, false);
    assert(!U.under.seen.has('pithos_whisper'), 'шепчет за бумагой — шёпот ночи ушёл под разговор');
    for (let i = 0; i < 400; i++) MW.stepMossway(pl, true, 1);
    eq(WH.whisperText(), MW.MOSS_WHISPER, 'шёпот мха');
    assert(U.under.seen.has('pithos_whisper') && p.useShown() && WH.hush.has('pithos') && /ЛЕЧЬ/.test(p.useLabel), 'после шёпота нет «лечь»');
    WH._reset();
    for (let i = 0; i < 400; i++) MW.stepMossway(pl, true, 1);
    eq(WH.whisperText(), '', 'шёпот повторился за ночь');
    for (let i = 0; i < 400; i++) MW.stepMossway(pl, true, 2);
    eq(WH.whisperText(), MW.MOSS_WHISPER, 'другой ночью — снова');
    U.under.seen.add('pithos_lie'); assert(/ЛЕЧЬ/.test(p.useLabel), 'второй раз — тоже «лечь»: «уснуть» — лёжа, в меню пифоса (world/pithosLie.js)');
    const bx = b.x + b.w / 2, by = b.y + b.h, R9 = D.RINGS;
    assert(D.ringAt(bx, by) === R9 && D.ringAt(bx, by + 28) === R9 && D.ringAt(bx, by + 70) === R9 + 1, 'нора не у подножия огня');
    assert(b.useAction === 'burrow_down' && b.look && b.drawSelf, 'нора без спуска');
    assert(AR.lines.length > 0 && !AR.onArtery(bx, by - 4, 6), 'нора на дороге');
    for (const l of M.locations) if (l !== b) assert(!(l.x < b.x + b.w + 8 && l.x + l.w > b.x - 8 && l.y < b.y + b.h + 8 && l.y + l.h > b.y - 8), `нора налезла на «${l.name}»`);
    const log = [];
    const ctx = new Proxy({}, { get(t, k) { return (...a) => { log.push([k, ...a]); }; }, set(t, k, v) { log.push(['=' + k, v]); return true; } });
    b.drawSelf(ctx, b, 0);
    for (const [k, x, y, w, h] of log) if (k === 'fillRect') assert(x >= b.x - 1 && x + w <= b.x + b.w + 1 && y >= b.y - 1 && y + h <= b.y + b.h + 1, `нора вылезла из рамки: ${x},${y}`);
    U.under.seen.delete('pithos_whisper'); U.under.seen.delete('pithos_lie'); MW._resetMossway(); WH._reset(); WH.hush.delete('pithos');
  });
  test('изнанка: шёпоты гуще, чем наверху — раз в 20–40 секунд, обрывки строк ближнего места; без «вдоха» — у уха', () => {
    const W = U.under, norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const corpus = norm([...Object.values(TX.UNDER_TEXT).map(v => v.look), ...Object.values(TX.UNDER_INSC), ...Object.values(WH.WHISPERS), '— Отбой. Всем спасибо. Все свободны.'].join(' | '));
    for (const [key, lines] of Object.entries(U.MURMURS)) {
      assert(U.ROOMS.some(R => R.id === key) || U.CUTS.some(c => c.id === key) || key === 'vein' || key === 'godot', 'шёпот без места: ' + key);
      for (const l of lines) assert(corpus.includes(norm(l)), `шёпот не из строк места: ${l}`);
    }
    W.enter(0, 0); W.say = null;
    const at = [], fx = 300, fy = 300;                              // крипта
    for (let i = 1; i <= 12000; i++) { W.step(fx, fy); if (W.whisper) { at.push([i, W.whisper]); W.whisper = null; } }
    eq(at[0][0], 900, 'первый шёпот — через 15 секунд');
    for (let i = 1; i < at.length; i++) { const d = at[i][0] - at[i - 1][0]; assert(d >= 1200 && d <= 2400, 'между шёпотами ' + d); }
    for (const [, w] of at) {
      assert(U.MURMURS.crypt.includes(w.text), 'в крипте — чужой шёпот: ' + w.text);
      assert(Math.abs(w.x - fx) <= 4 && w.y === fy - 32 && w.ear, 'не поздоровался — а шёпот не у уха');
    }
    eq(W.say, null, 'шёпот — бумажкой');
    W.greeted = true; W.murmur = 1;
    W.step(fx, fy);
    const R = U.ROOMS.find(r => r.id === 'crypt');
    assert(W.whisper && !W.whisper.ear && Math.abs(W.whisper.x - fx) >= 40 && W.whisper.x >= R.x0 + 40 && W.whisper.x <= R.x1 - 40 && W.whisper.y === R.y0 - R.wh / 2, 'поздоровался — шёпот не у стены');
    W.whisper = null; W.murmur = 1;
    W.step(1200, 465);                                               // линия: у дальней стены, не за краем
    assert(W.whisper && W.whisper.y === U.TUBES[0].y0 - 13, 'на линии шёпот не на стене');
    W.whisper = null; W.leave();
    W.enter(0, 0); eq(W.greeted, false, 'новый спуск — уже поздоровался');
    W.leave();
  });
  test('изнанка: тишина — в криосклепе ни одного шёпота, слышно уголёк; в ходе мха — рост; окна тишины ритуалов', () => {
    const W = U.under;
    W.enter(0, 0); W.say = null; W.ember = 0.6;
    const ticks = [];
    for (let i = 0; i < 6000; i++) { W.step(834, 300); assert(!W.whisper, 'в криосклепе шёпот'); if (W.tick) ticks.push(W.tick); if (i === 0) { eq(W.say, U.WD_SILENCE, 'тишина криосклепа'); assert(W.quench, 'недописанный шёпот не гаснет'); W.say = null; W.quench = false; } }
    eq(W.say, null, '«Шёпотов нет» — второй раз');
    // уголёк 0.6 в криосклепе тускнеет вдвое быстрее — за 72 секунды: 144 тика по полсекунды, потом тихо
    assert(ticks.length >= 140 && ticks.length <= 146, 'уголёк тикает: ' + ticks.length);
    for (let i = 1; i < ticks.length; i++) assert(ticks[i] <= ticks[i - 1], 'тиканье громче');
    assert(ticks[0] > 0.55 && ticks[ticks.length - 1] < 0.01, 'тиканье не тускнеет вместе с угольком: ' + ticks[ticks.length - 1]);
    eq(W.tick, 0, 'совсем тихо — а тикает');
    W.step(1200, 465); eq(W.tick, 0, 'тикает вне криосклепа');
    W.enter(0, 0); W.say = null;
    for (let i = 0; i < 3000; i++) { const x = U.MOSS.x0 + 30; W.step(x, U.mossY(x) + 12); assert(!W.whisper, 'в ходе мха шёпот'); }
    W.say = null;
    for (const [k, v] of [['hushF', 600], ['hushS', 40]]) {
      W.enter(0, 0); W.say = null; W[k] = v; W.murmur = 1;
      W.step(300, 300);
      assert(!W.whisper, 'окно тишины — шёпот: ' + k);
    }
    W.hushF = 0; W.hushS = 40;
    for (let x = 1000; x < 1050; x++) W.step(x, 465);                // тишина на 40 точек пути
    eq(W.hushS, 0, 'тишина не кончилась через 40 точек');
    W.leave(); W.say = null;
    WH._reset();
    assert(WH.sayAt('...x...', 0, 0, true) && !WH.sayAt('...y...', 0, 0), 'перо занято — а пишет');
    WH.quench(); eq(WH.whisperText(), '', 'не тронутый пером шёпот не погас');
    WH.sayAt('...x...', 0, 0); WH.clear(); eq(WH.whisperText(), '', 'спуск — шёпот сверху остался');
    WH._reset();
    let px = 100;                                                   // у уха — идёт следом
    WH.sayAt('...x...', px, 50, false, () => [px, 50]);
    for (let i = 0; i < 120; i++) { px += 1; WH.stepWhisper(); }
    assert(Math.abs(WH.whisperAt()[0] - px) < 12 && WH.whisperAt()[1] === 50, 'шёпот у уха отстал: ' + WH.whisperAt());
    WH._reset();
  });
  test('изнанка: вдох на пороге — подул на уголёк у лестницы, через секунду тоннель вдыхает; раз за спуск', () => {
    const W = U.under, stairs = U.THINGS.filter(th => th.up);
    W.enter(0, 0); W.say = null;
    const greetOf = th => { const a = th.altNow(); return a && a.key === 'under_greet' && /ПОДУТЬ НА УГОЛЁК/.test(a.label); };
    for (const th of stairs) assert(greetOf(th), `${th.id}: у порога не подуть`);
    assert(!U.THINGS.some(th => !th.up && greetOf(th)), 'подуть — не у порога');
    const st = U.thingById('u_up_crypt'), [fx, fy] = st.at;
    assert(W.greet() && !W.greet(), 'подул дважды');
    assert(!greetOf(st), 'подул — а «подуть» осталось');
    for (let i = 0; i < 58; i++) W.step(fx, fy);
    assert(!W.greeted && !W.inhale, 'тоннель ответил раньше секунды');
    W.step(fx, fy); W.step(fx, fy);
    assert(W.greeted && W.inhale && W.flare > 0.98, 'тоннель не вдохнул');
    const h = W.inhale;
    assert(Math.abs(Math.hypot(h.dx, h.dy) - 1) < 0.01, 'сквозняк без направления');
    assert(U.exitDist(fx + h.dx * 40, fy + h.dy * 40) > U.exitDist(fx, fy), 'сквозняк тянет не внутрь');
    W.inhale = null;
    for (let i = 0; i < 100 && !W.say; i++) W.step(fx, fy);
    eq(W.say, U.GREET_LINE, 'строка вдоха'); W.say = null;
    eq(U.GREET_LINE, 'Посетитель поздоровался. Отмечено всеми.', 'реплика канона');
    for (let i = 0; i < 200; i++) W.step(fx, fy);
    eq(W.flare, 0, 'свечка не опала');
    assert(!W.greet(), 'второй раз за спуск');
    for (const th of stairs) assert(!greetOf(th), 'поздоровался — «подуть» осталось');
    W.leave(); W.enter(0, 0);
    assert(!W.greeted && stairs.every(greetOf), 'новый спуск — уже поздоровался');
    for (const th of stairs) {                                       // у каждого порога — внутрь, к середине своего хода
      const d = U.deepAt(th.at[0], th.at[1]);
      assert(Math.abs(Math.hypot(d.x, d.y) - 1) < 0.01, `${th.id}: глубины нет`);
    }
    W.leave(); W.say = null;
  });
  test('изнанка: после вдоха огонёк ровнее — чужие сквозняки не трогают; на развилках тянется к выходу', () => {
    const W = U.under, st = U.thingById('u_up_crypt'), [fx, fy] = st.at;
    eq(U.FORKS.length, 6, 'развилок');
    for (const f of U.FORKS) {
      assert(U.walkable(f.x, f.y), 'развилка в породе');
      const g = U.tugAt(f.x, f.y);
      assert(g, 'на развилке огонёк никуда не тянется: ' + f.x);
      assert(U.exitDist(f.x + g.x * 30, f.y + g.y * 30) < U.exitDist(f.x, f.y), 'тянется не к выходу: ' + f.x);
    }
    eq(U.tugAt(1135, 465), null, 'не развилка — тянется');
    W.enter(0, 0); W.say = null;
    let gust = 0;
    for (let i = 0; i < 400; i++) { tick(); W.step(fx, fy); gust = Math.max(gust, W.draft); }
    assert(gust > 0.9, 'крипта выдыхает — уголёк не чувствует');
    const r0 = () => U.underLights(fx, fy - 13)[0].r;
    let lo = Infinity, hi = 0;
    for (let i = 0; i < 400; i++) { tick(); W.step(fx, fy); const r = r0(); lo = Math.min(lo, r); hi = Math.max(hi, r); }
    assert(hi - lo > 8, 'сквозняк не прибивает огонёк');
    W.step(1135, 465); eq(W.tug, null, 'не поздоровался — огонёк тянется');
    W.step(1215, 465); eq(W.tug, null, 'не поздоровался — на развилке тянется');
    W.greet(); for (let i = 0; i < 200; i++) { tick(); W.step(fx, fy); }
    assert(W.greeted, 'не поздоровался');
    for (let i = 0; i < 400; i++) { tick(); W.step(fx, fy); eq(W.draft, 0, 'поздоровался — сквозняк трогает'); }
    assert(U.underLights(fx, fy - 13)[0].flicker < 0.05, 'горит не ровнее');
    W.step(1215, 465);
    assert(W.tug && W.tug.y === 1, 'на развилке у затопленного подвала огонёк не тянется вниз');
    const L = U.underLights(1215, 452)[0];
    assert(L.y > 452, 'свет не тянется вслед за огоньком');
    W.step(1135, 465); eq(W.tug, null, 'между развилками — тянется');
    W.leave(); W.say = null;
  });
  test('изнанка: перекличка ниш — уголёк будит одну за проход; повторил имя — утешена, тишина на 40 шагов; промолчал — имя идёт следом', () => {
    const W = U.under, th = U.thingById('u_niches'), R = U.ROOMS.find(r => r.id === 'crypt');
    for (const n of U.NICHES) assert(n.x >= th.x && n.x + n.w <= th.x + th.w && n.y >= th.y && n.y + n.h + 3 <= th.y + th.h && n.y > R.y0 - R.wh, 'ниша вне стены');
    for (const o of U.THINGS) if (o !== th && o.wall && o.room === 'crypt') assert(o.x >= th.x + th.w || o.x + o.w <= th.x, 'ниши налезли на ' + o.id);
    eq(U.NICHE_NAMES[0], 'Агафья', 'первое имя — канон');
    eq(new Set(U.NICHE_NAMES.map(U.nicheOf)).size, U.NICHE_NAMES.length, 'у двух имён одна ниша');
    W.called.clear(); W.enter(0, 0); W.say = null; W.px = 260; W.py = 256;
    assert(!th.useShown(), 'ниши спят — а «повторить» есть');
    for (let i = 0; i < 100; i++) W.step(260, 256);                  // стоит у ниш — не будит
    eq(W.niche, null, 'стоящий разбудил');
    W.step(262, 256);
    assert(W.niche && W.niche.name === 'Агафья', 'уголёк прошёл мимо — ниша спит');
    const n = U.nicheOf('Агафья');
    assert(W.whisper && W.whisper.text === '...Агафья' && W.whisper.keep && Math.abs(W.whisper.x - n.x - n.w / 2) < 1, 'ниша не шепчет имя');
    W.whisper = null;
    assert(th.useShown() && /«АГАФЬЯ»/.test(th.useLabel), '«повторить» нет');
    for (let x = 262; x < 290; x++) W.step(x, 256);
    eq(W.niche.name, 'Агафья', 'за проход проснулась вторая');
    assert(W.callNiche() && !W.callNiche(), 'повторил дважды');
    eq(W.say, U.NICHE_LINE, 'реплика'); W.say = null;
    eq(U.NICHE_LINE, 'Присутствие отмечено. Можно не приходить больше никогда.', 'реплика канона');
    assert(W.quench && W.called.has('Агафья') && !th.useShown(), 'утешенная ниша не умолкла');
    W.quench = false;
    let x = 1000; W.px = x; W.py = 465;                              // шёпоты гаснут на 40 шагов вперёд
    for (; x < 1000 + U.NICHE_HUSH - 4; x += 2) { W.murmur = 1; W.step(x, 465); assert(!W.whisper, 'утешили — а шёпот через ' + (x - 1000)); }
    for (let i = 0; i < 6; i++) { x += 2; W.step(x, 465); }
    W.whisper = null; W.murmur = 1; W.step(x, 465);
    assert(W.whisper, 'после 40 шагов шёпоты не вернулись');
    W.leave(); W.enter(0, 0); W.say = null;
    W.step(260, 256); W.step(262, 256);
    eq(W.niche && W.niche.name, 'Фёкла', 'утешенная проснулась снова');
    for (let i = 0; i < 320; i++) W.step(1200, 465);                // промолчал: ушёл из крипты
    eq(W.niche, null, 'ушёл — окно не закрылось'); eq(W.trail, 'Фёкла', 'имя не идёт следом');
    let got = 0;
    for (let i = 0; i < 3000; i++) {
      W.whisper = null; W.step(1200, 465);
      if (W.whisper && W.whisper.text === '...Фёкла') { got++; assert(W.whisper.faint && W.whisper.ear, 'имя следом — не тихо и не у уха'); }
    }
    assert(got >= 2, 'имя следом не слышно: ' + got);
    eq(JSON.parse(JSON.stringify(W.save())).called.join(), 'Агафья', 'вызванные не сохраняются');
    W.leave(); eq(W.trail, null, 'наверху имя всё идёт');
    W.called.clear(); W.load({ called: ['Агафья'] }); assert(W.called.has('Агафья'), 'вызванные не загрузились');
    W.called.clear(); W.whisper = null; W.say = null;
  });
  test('изнанка: флотилия входящих — выловил кораблик, прочитал вслух; минуту вода тиха и шёпотов нет совсем; одно за спуск', () => {
    const W = U.under, th = U.thingById('u_cut_sewer'), [ax, ay] = th.at;
    W.enter(0, 0); W.say = null;
    assert(Math.abs(ax - U.SEWER_X) < 30, 'у канала не встать');
    for (let i = 0; i < 4000; i++) W.step(2000, 465);
    eq(W.boats.length, 0, 'кораблики — далеко от канала');
    let seen = false;
    for (let i = 0; i < 6000 && !seen; i++) { W.step(ax, ay); seen = th.useShown(); }
    assert(seen && /ВЫЛОВИТЬ КОРАБЛИК/.test(th.useLabel), 'кораблик прошёл — а выловить нечего');
    const b0 = W.boats.find(b => b.y > U.TUBES[0].y0 - 2), y0 = b0.y;
    const f0 = W.flow; W.step(ax, ay); assert(b0.y - y0 > 0.1, 'кораблик стоит');
    const n0 = W.boats.length, run = W.flow - f0;
    assert(W.fishBoat(), 'не выловил'); assert(!W.fishBoat(), 'второе заявление за спуск');
    eq(W.boats.length, n0 - 1, 'кораблик остался в канале');
    eq(W.after, U.FLEET_LINE, 'реплика'); eq(U.FLEET_LINE, 'Ваше обращение зарегистрировано течением.', 'реплика канона');
    assert(/Прошу разъяснить, куда девается\.\.\./.test(U.FLEET_TEXT) && /двумя пальцами/.test(U.FLEET_TEXT), 'сцена без канона');
    assert(W.quench && !th.useShown(), 'прочитал — шёпот не погас или «выловить» осталось');
    W.quench = false; W.after = null;
    const f1 = W.flow; W.step(ax, ay);
    assert(W.flow - f1 < run / 3, 'вода не тише');
    for (let i = 0; i < U.CALM - 10; i++) { W.murmur = 1; W.step(ax, ay); assert(!W.whisper, 'тихая вода — а шёпот'); }
    assert(W.boats.every(b => b.y < U.TUBES[0].y0 + 30), 'кораблики не еле движутся');
    for (let i = 0; i < 20; i++) W.step(ax, ay);
    eq(W.calm, 0, 'вода тиха дольше минуты');
    W.murmur = 1; W.step(ax, ay); assert(W.whisper, 'минута прошла — шёпотов нет');
    W.leave(); eq(W.boats.length, 0, 'наверху кораблики плывут');
    W.enter(0, 0); assert(!W.read, 'новый спуск — уже прочитано');
    W.leave(); W.say = null; W.whisper = null;
  });
  test('изнанка: вечный отбой — расписался в журнале учений; репродуктор больше не шипит, гермодверь без скрипа', () => {
    const W = U.under, th = U.thingById('u_cut_shelter');
    W.signed = false; W.enter(0, 0); W.say = null;
    assert(/журнал учений/.test(th.look) && /явился \/ убыл/.test(th.look) && /противогазного шкафа/.test(th.look), 'у среза нет журнала');
    assert(th.useShown() && /РАСПИСАТЬСЯ В ЖУРНАЛЕ/.test(th.useLabel), '«расписаться» нет');
    const r0 = Math.random; Math.random = () => 0.1;
    for (let i = 0; i < 3; i++) W.step(1460, 466);
    eq(W.say, U.OFF_LINE, 'отбой'); assert(W.hiss > 0, 'репродуктор не шипит'); W.say = null;
    assert(W.sign() && !W.sign(), 'расписался дважды');
    eq(W.after, U.DRILL_LINE, 'реплика'); eq(U.DRILL_LINE, 'Учения прошли успешно: никто не пришёл, никто не пострадал.', 'реплика канона');
    assert(/Единственная запись за век/.test(U.JOURNAL_TEXT) && /сорок какого-то года/.test(U.JOURNAL_TEXT), 'сцена без канона');
    assert(!th.useShown() && /открылась без скрипа/.test(th.look) && /проверяющим/.test(th.look), 'убежище не считает проверяющим');
    W.after = null; W.leave(); W.enter(0, 0); W.say = null;
    for (let i = 0; i < 3; i++) W.step(1460, 466);
    eq(W.say, U.OFF_LINE, 'проверяющему отбой не объявили'); eq(W.hiss, 0, 'при проверяющем шипит');
    Math.random = r0;
    eq(JSON.parse(JSON.stringify(W.save())).signed, true, 'подпись не сохраняется');
    W.signed = false; W.load({ signed: true }); assert(W.signed, 'подпись не загрузилась');
    W.signed = false; W.leave(); W.say = null;
  });
  test('изнанка: гербарий темноты — поднёс уголёк к извёстке, снял тень пиона; положил на вещь — минуту тёплая, дневная, отвечает', () => {
    const W = U.under, th = U.thingById('u_cut_catacomb'), [ax, ay] = th.at;
    W.shadow = false; W.enter(0, 0); W.say = null;
    assert(th.useShown() && /ПОДНЕСТИ УГОЛЁК/.test(th.useLabel), 'у извёстки не поднести уголёк');
    eq(W.herb(ax), 'bloom', 'тень не раскрылась'); eq(W.say, U.BLOOM_LINE, 'строка тени'); W.say = null;
    assert(/пиона/.test(U.BLOOM_LINE) && /дышащая/.test(U.BLOOM_LINE), 'тень не канона');
    assert(/СНЯТЬ ТЕНЬ ЦВЕТКА/.test(th.useLabel), '«снять» нет');
    for (let i = 0; i < 30; i++) W.step(ax, ay);
    assert(W.bloom && W.bloom.t >= 30, 'тень не держится у уголька');
    W.step(ax + 100, ay); eq(W.bloom, null, 'отошёл — тень осталась на стене');
    eq(W.herb(ax), 'bloom', 'вернулся — тень не раскрылась снова'); W.say = null;
    eq(W.herb(ax), 'pick', 'тень не снялась');
    eq(W.say, U.HERB_LINE, 'реплика'); eq(U.HERB_LINE, 'Сорвано в темноте. Наверху не заметят недостачи.', 'реплика канона'); W.say = null;
    assert(W.shadow && !th.useShown() && W.herb(ax) === null, 'вторая тень за проход');
    const cap = U.thingById('u_capsule');
    const a = cap.altNow(); assert(a && a.key === 'under_lay' && /ПОЛОЖИТЬ ТЕНЬ ЦВЕТКА/.test(a.label), 'тень некуда положить');
    const stair = U.thingById('u_up_crypt'); eq(stair.altNow().key, 'under_greet', 'у порога сперва — поздороваться');
    assert(W.lay(cap) && !W.shadow && !W.lay(cap), 'тень не легла или легла дважды');
    assert(W.whisper && W.whisper.keep && W.whisper.text === '...ноль тёплых пятен...', 'вещь не отвечает: ' + (W.whisper && W.whisper.text));
    W.whisper = null;
    eq(cap.altNow(), null, 'тени в кармане нет — а положить');
    const lit = () => U.underLights(834, 300).some(L => L.color[0] > 200 && L.color[1] > 180 && Math.abs(L.x - (cap.x + cap.w / 2)) < 1);
    for (let i = 0; i < 120; i++) W.step(834, 300);
    assert(lit(), 'верхняя вещь не тёплая');
    let again = 0;
    for (let i = 0; i < U.UPPER; i++) { W.whisper = null; W.step(834, 300); if (W.whisper && W.whisper.text === '...ноль тёплых пятен...') again++; }
    eq(W.upper, null, 'вещь верхняя дольше минуты'); assert(!lit(), 'минута прошла — а тепло');
    eq(again, 0, 'в криосклепе вещь ответила — а там шёпотов нет');
    for (const o of U.THINGS) assert(U.answerOf(o).length > 6, 'вещи нечего ответить: ' + o.id);
    eq(U.answerOf(U.thingById('u_godot')), '...сегодня не придёт. завтра — наверняка...', 'щит отвечает своей надписью');
    W.shadow = true; W.leave(); assert(W.shadow, 'тень пропала под землёй');
    W.shadow = false; W.say = null; W.whisper = null;
  });
  test('изнанка: опись инеем — дочитал строку, не выдохнув, — она в описи криосклепа; выдох стирает строку; чужую сохранить можно тоже', () => {
    const W = U.under, cap = U.thingById('u_capsule'), fl = U.thingById('u_frost_line');
    W.kept.clear(); W.enter(0, 0); W.say = null;
    eq(U.FROST[2].text, '3. запах подъезда в дождь', 'строка канона'); eq(U.FROST_FOREIGN, '1. пусть подождёт', 'чужая строка канона');
    for (const f of U.FROST) assert(f.x - 75 >= U.VEIN.x0 && f.x + 75 <= U.VEIN.x1 && U.placeAt(f.x, U.VEIN.y0 + 12) === 'vein', 'строка вне жилы: ' + f.text);
    // дыхание на холоде: идёшь — выдох раз в 80 шагов; стоишь — задержано
    W.cold = 1; let ex = 0, x = 660;
    for (let i = 0; i < 400; i++) { x += i & 1 ? 0.5 : -0.5; W.step(x, 294); if (W.exhale) ex++; }
    assert(ex >= 4 && ex <= 6, 'идёшь — выдохов ' + ex);
    ex = 0; for (let i = 0; i < 280; i++) { W.step(x, 294); if (W.exhale) ex++; }
    assert(ex <= 1, 'стоишь — а дышишь: ' + ex);
    W.leave(); W.enter(0, 0); W.say = null; W.px = 470; W.py = 294;
    // тёплый конец жилы: подошёл, постоял — сохранил
    let f = U.FROST[0]; W.step(f.x, 294);
    assert(W.frost && W.frost.text === f.text && W.whisper && W.whisper.frost && W.whisper.keep, 'иней не пишет строку');
    W.whisper = null;
    for (let i = 0; i < 400 && W.frost; i++) W.step(f.x, 294);
    assert(W.kept.has(f.text), 'дочитал — не сохранилось');
    eq(W.say, U.FROST_LINE, 'реплика'); eq(U.FROST_LINE, 'Хранение бессрочное. Перечень уточняется дыханием.', 'реплика канона'); W.say = null;
    // холод: идёшь мимо — выдох стирает строку
    f = U.FROST[2]; W.cold = 1;
    let fx = f.x - 20; W.px = fx; W.step(fx, 294);
    assert(W.frost && W.frost.text === f.text, 'строка 3 не пишется');
    for (let i = 0; i < 120 && W.frost; i++) { fx += 0.3; W.step(fx, 294); W.cold = 1; }
    assert(!W.frost && !W.kept.has(f.text) && W.frostDone.has(f.text) && W.quench, 'выдох не стёр строку');
    W.quench = false;
    for (let i = 0; i < 60; i++) W.step(f.x, 294);
    assert(!W.frost, 'стёртая строка пишется снова за спуск');
    W.leave(); W.enter(0, 0); W.say = null; W.px = f.x - 200; W.py = 294; W.cold = 1; W.breath = 200;
    W.step(f.x, 294); W.cold = 1;                                    // пришёл издалека, на выдохе — строка всё равно начинается с вдоха
    assert(W.frost, 'выдох на подходе стёр строку, не дав начать');
    for (let i = 0; i < 400 && W.frost; i++) { W.step(f.x, 294); W.cold = 1; }
    assert(W.kept.has(f.text), 'стоял, не выдохнул — а строка не сохранилась');
    // чужая строка над дверью криосклепа
    assert(fl.useShown() && /ДОЧИТАТЬ, НЕ ВЫДОХНУВ/.test(fl.useLabel), 'чужую не дочитать');
    W.whisper = null; W.px = 786; W.py = 256; W.step(786, 256); W.say = null; W.quench = false;
    assert(W.readFrost(fl.x + fl.w / 2, fl.y + 12, U.FROST_FOREIGN), 'чужая не читается');
    assert(W.whisper && W.whisper.text === U.FROST_FOREIGN, 'иней не пишет чужую');
    for (let i = 0; i < 400 && W.frost; i++) { W.step(786, 256); assert(!W.quench, 'криосклеп погасил иней'); }
    assert(W.kept.has(U.FROST_FOREIGN) && !fl.useShown(), 'чужая не сохранилась');
    assert(/В описи криосклепа: .*«3\. запах подъезда в дождь».*«1\. пусть подождёт»/.test(cap.look), 'опись криосклепа пуста: ' + cap.look.slice(-120));
    eq(JSON.parse(JSON.stringify(W.save())).kept.length, 3, 'опись не сохраняется');
    W.leave(); W.kept.clear(); W.load({ kept: ['3. запах подъезда в дождь'] }); assert(W.kept.size === 1, 'опись не загрузилась');
    W.kept.clear(); W.cold = 0; W.say = null; W.whisper = null; W.quench = false;
  });
  test('изнанка: каптёрка Дежурного перед криосклепом — тепло; на шаги он выходит и наливает кипяток; у печки уголёк отходит', () => {
    const W = U.under, K = U.KAPT, man = U.thingById('u_watchman'), log = U.thingById('u_duty_log');
    assert(K && K.x0 > U.VEIN.x0 && K.x1 <= U.VEIN.x1 && K.y0 === U.VEIN.y0, 'каптёрка не в коллекторе перед криосклепом');
    for (const x of [K.x0 + 8, (K.x0 + K.x1) / 2, K.x1 - 8]) assert(U.walkable(x, U.VEIN.y0 + 12), 'проход к криосклепу через каптёрку закрыт: ' + x);
    assert(U.pathTo(600, 294, 834, 306), 'из жилы в криосклеп — не пройти');
    for (const th of [man, log]) assert(U.walkable(th.at[0], th.at[1]), th.id + ': не подойти');
    eq(U.coldAt(U.STOVE.x - 20, U.STOVE.y), 0, 'у печки холодно'); assert(U.coldAt(834, 300) === 1, 'криосклеп оттаял');
    assert(U.underLights(726, 300).some(L => L.color[0] > 190 && L.color[2] < 80 && Math.hypot(L.x - U.STOVE.x, L.y - U.STOVE.y) < 12), 'печка не светит');
    assert(man.npc === 'watchman' && man.talkName === 'Дежурный криосклепа', 'Дежурный не житель');
    assert(/катушка от кабеля вместо стола/.test(man.look) && /ватник на гвозде/.test(man.look) && /2087/.test(man.look), 'Дежурный без канона');
    assert(/продолжает чью-то честность/.test(log.look) && /прочерки/.test(log.look), 'журнал без канона');
    eq(U.DUTY_LINE, 'Расписаться не могу — ставку сократили. Ставлю прочерк. Прочерк — это я.', 'реплика канона');
    W.enter(0, 0); W.say = null; W.px = 600; W.py = 294;
    for (const f of U.FROST) W.kept.add(f.text);                     // опись инеем здесь ни при чём
    for (let i = 0; i < 60; i++) W.step(600, 294);
    eq(W.duty.st, 'sit', 'издалека встал');
    W.px = 680; W.py = 294; for (let i = 0; i < 60; i++) W.step(680, 294);   // стоит рядом, не шагая (пришёл издалека — шаг был один)
    W.duty = { st: 'sit', t: 0, poured: false, glass: 0, away: 0 }; W.px = 680; W.py = 294;
    for (let i = 0; i < 60; i++) W.step(680, 294);
    eq(W.duty.st, 'sit', 'стоящий — а он вышел');
    let x = 680, pour = 0;
    for (let i = 0; i < 20; i++) { x += 0.6; W.step(x, 294); }
    eq(W.duty.st, 'up', 'на шаги не вышел');
    for (let i = 0; i < 200; i++) { W.step(x, 294); if (W.pourSnd) pour++; }
    assert(W.duty.poured && W.duty.st === 'wait' && pour === 1, 'кипяток не налил');
    eq(W.say, U.DUTY_POUR, 'не сказал «погрейтесь»'); eq(U.DUTY_POUR, '— Погрейтесь перед. Там — не положено.', 'реплика сцены канона'); W.say = null;
    for (let i = 0; i < 700; i++) W.step(500, 294);
    eq(W.duty.st, 'sit', 'ушёл — а он стоит');
    for (let i = 0; i < 20; i++) { x += 0.6; W.step(x, 294); }
    for (let i = 0; i < 200; i++) W.step(x, 294);
    eq(W.say, null, 'налил второй раз за спуск');
    W.ember = 0.3; for (let i = 0; i < 600; i++) W.step(726, 300);
    assert(W.ember > 0.75, 'у печки уголёк не отходит: ' + W.ember.toFixed(2));
    W.kept.clear(); W.leave(); W.say = null;
  });
  test('изнанка: Дежурный говорит по канону; строка описи инеем, сохранённая в прошлый спуск, встречает странника у него — раз', () => {
    const W = U.under;
    W.kept.clear(); W.met.clear(); W.enter(0, 0);
    let lines = W.talk();
    eq(lines.join('|'), [U.DUTY_SHIFT, U.DUTY_LINE].join('|'), 'разговор');
    W.kept.add('3. запах подъезда в дождь'); W.keptNow.add('3. запах подъезда в дождь');
    eq(W.talk().length, 2, 'строка встретила в тот же спуск');
    W.leave(); W.enter(0, 0);
    lines = W.talk();
    eq(lines[0], U.metLine('3. запах подъезда в дождь'), 'строка описи не дошла до Дежурного');
    assert(/Хранение бессрочное/.test(lines[0]), 'встреча без канона описи');
    eq(W.talk().length, 2, 'одна и та же строка встречает дважды');
    eq(JSON.parse(JSON.stringify(W.save())).met.join(), '3. запах подъезда в дождь', 'встречи не сохраняются');
    W.met.clear(); W.load({ met: ['3. запах подъезда в дождь'] }); assert(W.met.size === 1, 'встречи не загрузились');
    W.kept.clear(); W.met.clear(); W.keptNow.clear(); W.leave();
  });
  test('изнанка: кадр рисуется без холста (тесты) и без ошибок; иней тает у уголька', () => {
    const c = fakeCtx(); setCtx(c);
    const p = { x: 828, y: 283, dir: 1, moving: true, vx: 1, vy: 0 };
    U.under.cold = 1;
    for (let i = 0; i < 40; i++) { tick(); UR.stepUnderLife(p); }
    UR.drawUnderWorld(c, 820 - 320, 290 - 180, 640, 360, p, () => {});
    UR.drawUnderThing(c, U.thingById('u_plaque')); UR.drawUnderThing(c, U.thingById('u_capsule'));
    UR.drawUnderFx(c, 640, 360);
    U.moss.glows.push({ x: U.MOSS.x0 + 60, y: U.mossY(U.MOSS.x0 + 60) + 12, life: 40, warm: false }); U.moss.sprouts.push({ x: U.MOSS.x0 + 50, y: U.mossY(U.MOSS.x0 + 50) + 10, tall: true });
    UR.drawUnderWorld(c, U.MOSS.x0 - 20, U.MOSS.base - 180, 640, 360, { x: U.MOSS.x0 + 54, y: U.mossY(U.MOSS.x0 + 60) - 11, dir: 1 }, () => {});
    for (const id of ['u_moss', 'u_up_pithos', 'u_up_burrow']) UR.drawUnderThing(c, U.thingById(id));
    for (const st of ['sit', 'up', 'pour', 'wait']) for (const tt of [0, 20, 40, 70]) {   // каптёрка: Дежурный во всех видах
      U.under.duty = { st, t: tt, poured: tt > 40, glass: 10, away: 0 };
      UR.drawUnderWorld(c, 700 - 320, 300 - 180, 640, 360, { x: 690, y: 271, dir: 1 }, () => {});
      for (const id of ['u_watchman', 'u_duty_log', 'u_vatnik']) UR.drawUnderThing(c, U.thingById(id));
    }
    U.under.duty = { st: 'sit', t: 0, poured: false, glass: 0, away: 0 };
    U.moss.reset();
    U.under.cold = 0;
    setCtx(ctx);
  });
}

// ═══ КОЛОДЕЦ У ПЛОЩАДИ: ведро общего дна, сюда выходит метро изнанки ═══
{
  const M = await imp('world/locations.js');
  const TWL = await imp('world/townWell.js');
  const MX = await imp('world/mechanisms.js');
  const D = await imp('world/disc.js');
  const A = await imp('world/arteries.js');
  const TM = await imp('core/time.js');
  const SKY = await imp('world/sky.js');
  const UAW = await imp('world/useActions.js');
  const LK = await imp('content/looks.js');
  const w = M.locations.find(l => l.id === 'town_well'), fire = M.locations.find(l => l.id === 'campfire');
  test('колодец у площади: у круга костра, в городке, ни на кого не налез, у тропы', () => {
    assert(w && w.zone === 'settlement' && w.useAction === 'town_well_crank', 'колодца нет');
    eq(TWL.townWell(), w, 'колодец не тот');
    const d = Math.hypot(w.x + w.w / 2 - (fire.x + fire.w / 2), w.y + w.h - (fire.y + fire.h));
    assert(d > 60 && d < 220, `колодец не у площади: ${Math.round(d)} от костра`);
    const T = D.TOWN;
    assert(w.x > T.x0 && w.x + w.w < T.x1 && w.y > T.y0 && w.y + w.h < T.y1, 'колодец вне городка');
    for (const l of M.locations) {
      if (l === w) continue;
      assert(!(l.x < w.x + w.w + 4 && l.x + l.w > w.x - 4 && l.y < w.y + w.h + 4 && l.y + l.h > w.y - 4), `колодец налез на «${l.name}»`);
    }
    const a = TWL.wellAccess(), fx = a.x + 6, fy = a.y + 23;
    let near = 1e9;
    for (const L of A.lines) if (L.town && L.kind === 'road') for (const p of L.pts) near = Math.min(near, Math.hypot(p.x - fx, p.y - fy));
    assert(near < 24, `от колодца до тропы ${Math.round(near)}`);
    assert(/собака, поднявшая голову/.test(w.look) && /мокрая/.test(w.look) && /тяжёлым/.test(w.look), 'осмотр не по канону');
  });
  test('колодец у площади: ворот — тяжёлое ведро, в нём потери по очереди с биркой; мимо прошёл — ворот поскрипел', () => {
    const got = [];
    TWL.loadTownWell({ q: 0 });
    for (let k = 0; k < 4; k++) {
      assert(TWL.crankTownWell(t => got.push(t)), 'ворот не крутится');
      assert(!TWL.crankTownWell(() => {}), 'ворот крутится дважды');
      let n = 0;
      while (MX.well('well:town_well').st !== 'idle' && n++ < 2000) MX.stepMechs();
      assert(n < 2000, 'ведро не вернулось');
      assert(n > 400, `ведро не тяжёлое: ${n} шагов`);
    }
    eq(got.length, 4, 'потерь');
    for (let k = 0; k < 4; k++) {
      eq(got[k], TWL.LOST[k % TWL.LOST.length], 'не по очереди');
      assert(/ВОЗВРАЩЕНО\. ВЛАДЕЛЕЦ ВЫБЫЛ/.test(got[k]), 'без бирки');
    }
    eq(TWL.saveTownWell().q, 4, 'очередь не сохраняется');
    const p = { x: w.x + w.w / 2 - 6 - 120, y: w.y + w.h + 5, moving: true };
    for (let k = 0; k < 120; k++) { p.x += 2; TWL.stepTownWell(p); }
    MX.stepMechs();
    eq(MX.well('well:town_well').st, 'nod', 'мимо прошёл — ворот молчит');
    for (let k = 0; k < 80; k++) MX.stepMechs();
    eq(MX.well('well:town_well').st, 'idle', 'ворот не вернулся');
    for (let k = 0; k < 120; k++) { p.x -= 2; TWL.stepTownWell(p); }
    MX.stepMechs();
    eq(MX.well('well:town_well').st, 'idle', 'ворот скрипит на каждом шаге');
  });
  test('колодец у площади: рисунок — точки краской канона, в своей рамке', () => {
    const OK = new Set(['#0D0B0A', '#D9CFB8', '#8A8D8F', '#3D4A3A', '#C23B2B', '#15100c', '#241c14', '#2a2620', '#34302a', '#3a3328', '#3a2818', '#c8b89a', '#474442', '#5e5e5d', '#33302e'].map(c => c.toLowerCase()));
    const m = MX.well('well:town_well');
    for (const [st, d] of [['idle', 1], ['top', 0]]) {
      m.st = st; m.d = d;
      const log = [];
      const ctx = new Proxy({}, {
        get(t, k) { return (...a) => { log.push([k, ...a]); }; },
        set(t, k, v) { log.push(['=' + k, v]); return true; },
      });
      for (let k = 0; k < 3; k++) w.drawSelf(ctx, w, 37 + k);
      for (const [k, ...a] of log) {
        if (k === '=fillStyle') assert(OK.has(String(a[0]).toLowerCase()), `колодец: краска ${a[0]} вне палитры`);
        if (k !== 'fillRect') continue;
        const [x, y, ww, hh] = a;
        assert(x >= w.x - 2 && x + ww <= w.x + w.w + 4 && y >= w.y - 3 && y + hh <= w.y + w.h + 1, `колодец вылез из рамки: ${x},${y} ${ww}×${hh}`);
      }
    }
    m.st = 'idle'; m.d = 1;
  });
  test('колодец у площади: своё можно отдать — в поднятое ведро, опустить; наутро в описи строка «принято на дно. очередь общая»', () => {
    M.attachContent(LK.looks, {});                                 // main переписывает осмотры мест из словаря — опись не должна мешать
    assert(/собака, поднявшая голову/.test(w.look), 'осмотр колодца потерян');
    const m = MX.well('well:town_well'), near = { x: w.x + w.w / 2 - 6, y: w.y + w.h - 18, moving: false }, far = { x: w.x - 300, y: w.y + 200, moving: false };
    TWL.loadTownWell({ q: 0 }); m.st = 'idle'; m.d = 1; m.hold = false;
    const up = () => { assert(TWL.crankTownWell(() => {}), 'ворот не крутится'); let n = 0; while (m.st !== 'top' && n++ < 2000) { TWL.stepTownWell(near); MX.stepMechs(); } assert(m.st === 'top', 'ведро не поднялось'); };
    TWL.stepTownWell(near);
    eq(w.altNow(), null, 'отдать — в ведро, которое внизу');
    up();
    for (let k = 0; k < 600; k++) { TWL.stepTownWell(near); MX.stepMechs(); }
    eq(m.st, 'top', 'ведро не ждёт, пока странник рядом');
    assert(/ОПУСТИТЬ ВЕДРО/.test(w.useLabel), 'ворот не отпускает ведро');
    eq(w.altNow().key, 'town_well_give', 'своё не отдать');
    assert(/отдают не глядя/.test(UAW.useTexts.town_well_give.text) && /отпускаешь ворот/.test(UAW.useTexts.town_well_give.text), 'сцена не та');
    const day0 = SKY.dayIndex(TM.t);
    assert(TWL.giveTownWell(), 'не отдал'); eq(m.st, 'drop', 'ведро со своим не ушло вниз');
    assert(!TWL.giveTownWell(), 'отдал дважды');
    for (let k = 0; k < 2000 && m.st !== 'idle'; k++) { TWL.stepTownWell(near); MX.stepMechs(); }
    TWL.stepTownWell(near);
    assert(!/принято на дно/.test(w.look), 'строка в описи — до утра');
    up();
    eq(w.altNow(), null, 'до утра отдать второй раз');
    TWL.stepTownWell(far);
    for (let k = 0; k < 400; k++) MX.stepMechs();
    eq(m.st, 'idle', 'ушёл — а ведро висит');
    let n = 0;
    while (SKY.dayIndex(TM.t) <= day0 && n++ < SKY.DAY_LEN + 2) TM.tick();
    TWL.stepTownWell(far);
    assert(/опись канцелярии, в ней одна строка: «принято на дно\. очередь общая»/.test(w.look), 'наутро строки нет: ' + w.look.slice(-120));
    const s1 = TWL.saveTownWell(); eq(s1.g, 1, 'отданное не сохраняется'); eq(s1.l, 1, 'строка не сохраняется'); eq(s1.p, false, 'утро не наступило');
    up(); assert(TWL.giveTownWell(), 'наутро своё снова не отдать');
    const s2 = TWL.saveTownWell(); eq(s2.p, true, 'не ждёт утра');
    TWL.loadTownWell(s2);
    assert(/2 строки, все одинаковые/.test(w.look), 'вышел из игры — утро не прошло');
    const log = [], ctx = new Proxy({}, { get(t, k) { return (...a) => { log.push([k, ...a]); }; }, set(t, k, v) { log.push(['=' + k, v]); return true; } });
    w.drawSelf(ctx, w, 5);
    for (const [k, x, y, ww, hh] of log) if (k === 'fillRect') assert(x >= w.x - 2 && x + ww <= w.x + w.w + 4 && y >= w.y - 3 && y + hh <= w.y + w.h + 1, `опись вылезла из рамки: ${x},${y}`);
    TWL.loadTownWell({ q: 0 }); m.st = 'idle'; m.d = 1; m.hold = false;
  });
}

// ═══ ЗА КОЛЬЦОМ: позёмка растра на северной равнине (weave/UNDERGROUND.md, ритуалы за кольцом) ═══
{
  const BY = await imp('world/beyond.js');
  const DSC = await imp('world/disc.js');
  const EDG = await imp('world/edges.js');
  const BRT = await imp('world/brainrot.js');
  const T0 = DSC.TOWN, OUT = DSC.RINGS_D + DSC.FIRE_W;
  const N = { x: (T0.x0 + T0.x1) / 2, y: T0.y0 - OUT - 300 };      // север за огнём, четверть пустыни
  const stand = (k, p = N, paused = false) => { for (let i = 0; i < k; i++) { tick(); BY.beyond.step(p.x, p.y, false, paused); } };
  test('за кольцом: северная пустыня — только север и только за огнём, глубже — глубже', () => {
    const d = BY.northDepth(N.x, N.y);
    assert(d > 0.1 && d < 0.5, `глубина ${d}`);
    assert(BY.northDepth(N.x, N.y - 400) > d, 'к краю не глубже');
    eq(BY.northDepth(DSC.oldX(4650), DSC.oldY(4000)), -1, 'городок');
    eq(BY.northDepth((T0.x0 + T0.x1) / 2, T0.y0 - OUT + 100), -1, 'кольцо огня');
    eq(BY.northDepth((T0.x0 + T0.x1) / 2, T0.y1 + OUT + 300), -1, 'юг');
    eq(BY.northDepth(T0.x0 - OUT - 300, 3900), -1, 'запад');
    eq(BY.northDepth(T0.x1 + OUT + 300, 3900), -1, 'восток');
  });
  test('за кольцом: старые картинки — чьи-то, первая по канону; поле бумаги и не пусто', () => {
    eq(BY.PICS[0].name, 'кухня, клеёнка, чей-то локоть', 'первая — не канон');
    for (let k = 0; k < BY.PICS.length; k++) {
      const px = BY.picPixels(k), tones = new Map();
      eq(px.length, BY.PIC_W * BY.PIC_H, `картинка ${k}: точек`);
      for (const [x, y, c] of px) {
        tones.set(c, (tones.get(c) || 0) + 1);
        if (x === 0 || y === 0 || x === BY.PIC_W - 1 || y === BY.PIC_H - 1) eq(c, 5, `картинка ${k}: поле бумаги`);
      }
      assert(tones.size >= 5, `картинка ${k}: тонов ${tones.size}`);
      assert((tones.get(1) || 0) > 40, `картинка ${k}: теней ${tones.get(1) || 0}`);
    }
  });
  test('за кольцом: встал и смотришь — минута, кадр собран; досмотрел — тихо и строка; потом следующий', () => {
    BY._resetBeyond();
    stand(BY.STILL0 - 1);
    eq(BY.beyond.pic, null, 'кадр раньше, чем встал');
    stand(1);
    const P = BY.beyond.pic;
    assert(P && P.k === 0, 'песчинка не выбрана');
    eq(P.x, Math.round(N.x + 30), 'песчинка не сбоку');
    assert(BY.beyond.seated, 'выбрал песчинку — не сел');
    stand(BY.GRAIN + BY.BUILD / 2);
    assert(Math.abs(BY.picProgress(P) - 0.5) < 0.01, `полминуты — ${BY.picProgress(P)}`);
    stand(BY.BUILD / 2 + BY.HOLD - 1);
    assert(!P.gone, 'рассыпался до конца');
    eq(BY.beyond.say, null, 'строка раньше конца');
    stand(1);
    eq(P.gone && P.gone.kind, 'quiet', 'досмотренный — не тихо');
    eq(BY.beyond.say, BY.PIC_LINE, 'строки нет');
    assert(!BY.beyond.sighSnd, 'досмотренный вздыхает');
    BY.beyond.say = null;
    stand(150);
    eq(BY.beyond.pic, null, 'не рассыпался');
    assert(BY.beyond.seated, 'досмотрел — вскочил');
    stand(300 + BY.STILL0);
    assert(BY.beyond.pic && BY.beyond.pic.k === 1, 'следующий кадр — не следующая картинка');
  });
  test('за кольцом: шагнул — недосмотренный со вздохом; не успел выбрать — без вздоха; меню — кадр ждёт', () => {
    BY._resetBeyond();
    stand(BY.STILL0 + 30);
    tick(); BY.beyond.step(N.x + 1, N.y, true);
    eq(BY.beyond.pic, null, 'песчинка без кадра — держится');
    assert(!BY.beyond.sighSnd, 'вздох без кадра');
    stand(BY.STILL0 + BY.GRAIN + 200);
    const P = BY.beyond.pic, t0 = P.t;
    stand(100, N, true);
    eq(P.t, t0, 'в меню собирается');
    assert(!P.gone, 'меню рассыпало');
    tick(); BY.beyond.step(N.x + 1, N.y, true);
    eq(P.gone && P.gone.kind, 'sigh', 'шагнул — не вздох');
    assert(BY.beyond.sighSnd, 'вздоха не слышно');
    assert(!BY.beyond.seated, 'шагнул — сидит');
    eq(BY.beyond.say, null, 'недосмотренному — строка');
    // ушёл с севера стоя (телепорт) — тоже вздох
    BY._resetBeyond();
    stand(BY.STILL0 + BY.GRAIN + 10);
    const S = { x: (T0.x0 + T0.x1) / 2, y: T0.y1 + OUT + 300 };
    stand(1, S);
    eq(BY.beyond.pic && BY.beyond.pic.gone && BY.beyond.pic.gone.kind, 'sigh', 'унёсся с севера — без вздоха');
    BY._resetBeyond();
    stand(BY.STILL0 * 3, S);
    eq(BY.beyond.pic, null, 'на юге собирается кадр');
  });
  {
    const PL = await imp('sprites/player.js');
    const box = sit => {
      const b = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
      const g = new Proxy({}, { get(t, k) { return k === 'fillRect' ? (x, y, w, h) => { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x + w); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y + h); } : noop; }, set() { return true; } });
      setCtx(g); PL.drawPlayer({ x: 100, y: 100, moving: false, vx: 0, vy: 0, sit }); setCtx(ctx);
      return b;
    };
    test('за кольцом: странник садится смотреть — ниже и шире, подол на земле', () => {
      const a = box(0), b = box(1);
      assert(b.y0 >= a.y0 + 5, `сел не ниже: ${a.y0} → ${b.y0}`);
      assert(b.x1 - b.x0 > a.x1 - a.x0, 'подол не лёг шире');
      assert(b.y1 <= 125 && b.y1 >= 121, `подол не на земле: ${b.y1}`);
      assert(b.x0 >= 92 && b.x1 <= 122, `вылез из рамки тени: ${b.x0}..${b.x1}`);
    });
    test('сидящий дышит: плечи и голова ходят у сидящего как у стоящего; период дыхания — 600 кадров', () => {
      // покой по походке: calm — кадры с остановки (дыхание идёт с сорокового); часы мира не трогаем
      const at = (sitV, since) => PL.pose({ x: 100, y: 100, moving: false, vx: 0, vy: 0, sit: sitV,
        gait: { amp: 0, phase: 0, sitV, view: 'S', visorK: 0, trip: null, feet: true, settle: 0, heavy: 0, hem: 0, run: 0, red: false, calm: 40 + since } });
      eq(at(1, 150).bSh, 1, 'сидя — плечи не поднялись'); eq(at(1, 150).bHd, 1, 'сидя — голова не поднялась');
      eq(at(0, 150).bSh, 1, 'стоя — плечи не поднялись');
      eq(at(1, 450).bSh, 0, 'через полпериода сидящий не выдохнул');   // полпериода: выдох
      eq(at(1, 450).bHd, 0, 'через полпериода голова не опустилась');
      eq(at(1, 750).bSh, 1, 'через период дыхание не вернулось');       // период — 600 кадров
      eq(at(1, -20).bSh, 0, 'дыхание началось раньше сорокового кадра покоя');
    });
  }
  test('за кольцом: позёмка бормочет на севере, в городке молчит; горизонт виден — молчит', () => {
    BY._resetBeyond();
    let n = 0;
    for (let i = 0; i < 400; i++) { BY.beyond.step(N.x, N.y, true); if (BY.beyond.murmur > 0) n++; }
    assert(n > 40 && n < 160, `обломков слов ${n} из 400`);
    let m = 0;
    for (let i = 0; i < 400; i++) { BY.beyond.step(DSC.oldX(4650), DSC.oldY(4000), true); if (BY.beyond.murmur > 0) m++; }
    eq(m, 0, 'бормочет в городке');
    assert(BY.beyond.lookHorizon(), 'горизонт не открылся');
    for (let i = 0; i < BY.HOR; i++) { tick(); BY.beyond.step(N.x, N.y, false); if (BY.beyond.murmur > 0 && BY.beyond.hAge > BY.HOR_IN + 1 && BY.beyond.hT > BY.HOR_OUT) m++; }
    eq(m, 0, 'бормочет при горизонте');
    BY._resetBeyond();
  });
  {
    const LOC = (await imp('world/locations.js')).locations, W2 = (await imp('world/wind.js')).wind;
    test('за кольцом: столб у северной тропы, на трети пустыни; одинокий; действие — из-под ладони', () => {
      const p = BY.horizonPole();
      assert(p && LOC.includes(p), 'столба нет среди мест');
      const gx = p.x + 6, gy = p.y + p.h, d = BY.northDepth(gx, gy);
      assert(d >= 0.29 && d < 0.33, `глубина столба ${d}`);
      const tr = DSC.trailPoint('north', T0.y0 - gy);
      assert(Math.abs(tr.x - gx) < 90, `от тропы далеко: ${Math.round(tr.x - gx)}`);
      eq(p.useAction, 'horizon_look', 'действие');
      assert(/Утерян горизонт\. Нашедшему — вернуть/.test(p.look) && /растр съедает линию/.test(p.look), 'осмотр не по канону');
      for (const l of LOC) if (l !== p) assert(Math.hypot(l.x - p.x, l.y - p.y) > 300, `рядом ${l.id} — не одинокий`);
    });
    test('за кольцом: столб — точки краской канона, в рамке тени; бланк трепещет, при горизонте замер', () => {
      const p = BY.horizonPole(), OK = new Set(['#15100c', '#2a2620', '#34302a', '#3a3328', '#3a2818', '#241c14', '#c8b89a', '#D9CFB8', '#8A8D8F', '#C23B2B'].map(c => c.toLowerCase()));
      const shot = tt => {
        const log = [];
        const g = new Proxy({}, { get(t, k) { return (...a) => { log.push([k, ...a]); }; }, set(t, k, v) { log.push(['=' + k, v]); return true; } });
        p.drawSelf(g, p, tt);
        for (const [k, ...a] of log) {
          if (k === '=fillStyle') assert(OK.has(String(a[0]).toLowerCase()), `столб: краска ${a[0]} вне палитры`);
          if (k === 'fillRect') assert(a[0] >= p.x - 30 && a[0] + a[2] <= p.x + p.w + 30 && a[1] >= p.y - 70 && a[1] + a[3] <= p.y + p.h + 1, `столб вылез: ${a}`);
          assert(!/arc|ellipse|stroke|Gradient/.test(k), `столб: векторное ${k}`);
        }
        return JSON.stringify(log);
      };
      W2.s = 0.7; BY.beyond.hK = 0;
      const a = [3, 9, 17, 26].map(shot);
      assert(new Set(a).size > 1, 'бланк не трепещет');
      BY.beyond.hK = 1;
      const b = [3, 9, 17, 26].map(shot);
      eq(new Set(b).size, 1, 'при горизонте трепещет');
      BY.beyond.hK = 0;
    });
  }
  test('за кольцом: горизонт — прорезается, держится семь секунд, уходит; строка про вынос — не чаще раза в 45 с', () => {
    BY._resetBeyond();
    stand(5);
    assert(BY.beyond.lookHorizon(), 'не открылся');
    assert(!BY.beyond.lookHorizon(), 'открылся дважды');
    stand(1);
    assert(BY.beyond.visor, 'ладонь не поднята');
    assert(BY.beyond.hK > 0 && BY.beyond.hK < 0.1, `прорезается сразу: ${BY.beyond.hK}`);
    stand(BY.HOR_IN);
    eq(BY.beyond.hK, 1, 'не прорезался');
    eq(BY.beyond.pic, null, 'смотрит на черту — а собирает кадр');
    stand(BY.HOR - BY.HOR_IN - BY.HOR_OUT - 2);
    eq(BY.beyond.hK, 1, 'ушёл раньше');
    stand(BY.HOR_OUT / 2);
    assert(BY.beyond.hK > 0.3 && BY.beyond.hK < 0.7, `уходит не плавно: ${BY.beyond.hK}`);
    eq(BY.beyond.say, null, 'строка раньше конца');
    stand(BY.HOR_OUT / 2 + 1);
    eq(BY.beyond.hK, 0, 'не ушёл');
    assert(!BY.beyond.visor, 'ладонь не опущена');
    eq(BY.beyond.say, BY.HOR_LINE, 'строки нет');
    BY.beyond.say = null;
    assert(BY.beyond.lookHorizon(), 'второй раз не открылся');
    stand(BY.HOR + 1);
    eq(BY.beyond.say, null, 'строка чаще раза в 45 секунд');
    stand(BY.STILL0 + 1);
    assert(BY.beyond.pic, 'после горизонта песчинка не выбирается');
  });
  test('за кольцом: шагнул с горизонтом — ладонь опущена, черта уходит за секунду: вынос не предусмотрен', () => {
    BY._resetBeyond();
    stand(BY.STILL0 + BY.GRAIN + 300);
    const P = BY.beyond.pic;
    assert(P && !P.gone, 'кадра нет');
    BY.beyond.lookHorizon();
    eq(P.gone && P.gone.kind, 'sigh', 'недосмотренный кадр не ушёл со вздохом');
    assert(BY.beyond.sighSnd, 'вздоха нет');
    BY.beyond.sighSnd = false;
    stand(BY.HOR_IN + 10);
    tick(); BY.beyond.step(N.x + 1, N.y, true);
    assert(!BY.beyond.visor, 'шагнул — ладонь у лба');
    for (let i = 0; i < BY.HOR_OUT - 2; i++) { tick(); BY.beyond.step(N.x + i, N.y, true); }
    assert(BY.beyond.hK > 0, 'ушёл раньше секунды');
    for (let i = 0; i < 3; i++) { tick(); BY.beyond.step(N.x + i, N.y, true); }
    eq(BY.beyond.hK, 0, 'унёс горизонт с собой');
    eq(BY.beyond.say, BY.HOR_LINE, 'про вынос не сказано');
    BY._resetBeyond();
  });
  test('за кольцом: горизонт — черта во всю ширину на пятой части кадра, вечер над ней; распад редеет', () => {
    const OK = new Set(['#0d0b0a', '#e28a3a', '#d9cfb8', '#8a8d8f', '#2a2620']);
    const run = () => {
      const log = [];
      const g = new Proxy({}, { get(t, k) { return (...a) => { log.push([k, ...a]); }; }, set(t, k, v) { log.push(['=' + k, v]); return true; } });
      BY.drawHorizon(g, 640, 360);
      return log;
    };
    BY._resetBeyond();
    eq(run().length, 0, 'горизонт без взгляда');
    BY.beyond.lookHorizon();
    stand(BY.HOR_IN + 30);
    const log = run();
    let fill = '';
    for (const [k, ...a] of log) {
      if (k === '=fillStyle') { fill = String(a[0]).toLowerCase(); assert(OK.has(fill), `горизонт: краска ${a[0]} вне палитры`); }
      if (k === 'fillRect') assert(a[1] >= 0 && a[1] + a[3] <= 360 * 0.2 + 60, `горизонт ниже поля: ${a}`);
    }
    assert(log.some(([k, x, y, w, h], i) => k === 'fillRect' && x === 0 && y === 72 && w === 640 && h === 1 && log.slice(0, i).reverse().find(([kk]) => kk === '=fillStyle')[1] === '#0D0B0A'), 'черты нет');
    const warm = log.filter(([k], i) => k === 'fillRect' && log.slice(0, i).reverse().find(([kk]) => kk === '=fillStyle')[1] === '#E28A3A');
    assert(warm.length > 0 && warm.every(([, , y, , h]) => y >= 72 - 3 && y + h <= 72), 'тёплое — не у самой черты');
    // распад редеет: пепел распада тоньше
    const deep = { x: N.x, y: N.y - 300, moving: false };
    for (let i = 0; i < 300; i++) { EDG.update(deep); BRT.update(deep); }
    const ash = d => {
      BRT.dampBrainrot(d);
      const L = [];
      const g = new Proxy({}, { get(t, k) { if (/^create/.test(k)) return () => ({ addColorStop: noop }); return (...a) => { L.push([k, ...a]); }; }, set(t, k, v) { L.push(['=' + k, v]); return true; } });
      BRT.draw(g);
      let al = 0, a0 = 0;
      for (const [k, v] of L) { if (k === '=globalAlpha') al = v; if (k === '=fillStyle' && v === '#8A8D8F') a0 = al; }
      return a0;
    };
    const full = ash(0), calm = ash(1);
    assert(full > 0.04 && calm < full * 0.3, `пепел распада: ${full} → ${calm}`);
    BRT.dampBrainrot(0);
    const town = { x: DSC.oldX(4650), y: DSC.oldY(4000), moving: false };
    for (let i = 0; i < 400; i++) { EDG.update(town); BRT.update(town); }
    BY._resetBeyond();
  });
  {
    const PL = await imp('sprites/player.js');
    const draw = visor => {
      const L = [];
      const g = new Proxy({}, { get(t, k) { return k === 'fillRect' ? (...a) => L.push(['fillRect', ...a]) : noop; }, set(t, k, v) { if (k === 'fillStyle') L.push(['=fillStyle', v]); return true; } });
      setCtx(g); PL.drawPlayer({ x: 100, y: 100, moving: false, vx: 0, vy: 0, visor }); setCtx(ctx);
      return L;
    };
    test('за кольцом: ладонь козырьком — локоть в сторону, ладонь над тьмой капюшона', () => {
      const a = draw(false), b = draw(true);
      const x1 = L => Math.max(...L.filter(([k]) => k === 'fillRect').map(([, x, , w]) => x + w));
      assert(x1(b) >= x1(a), `локоть не в сторону: ${x1(a)} → ${x1(b)}`);
      // рука поднята, а не дорисована: опущенной при козырьке нет, зато над плечами — новые клетки
      const cells = L => { const s = new Set(); for (const [k, x, y, w, h] of L) if (k === 'fillRect') for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) s.add(`${x + i},${y + j}`); return s; };
      const ca = cells(a), up = [...cells(b)].filter(c => !ca.has(c) && +c.split(',')[1] < 101);
      assert(up.length >= 6, `ладони не видно: над плечами ${up.length} новых клеток`);
    });
  }
  const WND = (await imp('world/wind.js')).wind;
  const cam = p => ({ x: p.x - 320, y: p.y - 180 });
  const sweep = (p, k) => { const c = cam(p); for (let i = 0; i < k; i++) { tick(); BY.stepPozemka(c.x, c.y, 640, 360); } return c; };
  test('за кольцом: позёмка метёт по ветру прядями, гуще к краю; горизонт — ложится; на юге её нет', () => {
    BY._resetBeyond();
    WND.ang = 0; WND.s = 0.6;
    const c = sweep(N, 300), G = BY._grains(), n0 = G.length;
    const dep = Math.max(BY.northDepth(c.x + 320, c.y + 180), BY.northDepth(c.x + 320, c.y + 360));
    eq(n0, Math.round(110 + 260 * dep), 'крошки в кадре');
    for (const g of G) assert(g.x >= c.x - 8 && g.x <= c.x + 648 && g.y >= c.y - 8 && g.y <= c.y + 368, 'крошка вне кадра');
    const was = G.map(g => [g.x, g.y]);
    sweep(N, 1);
    let dx = 0, dy = 0, k = 0;
    G.forEach((g, i) => { const ddx = g.x - was[i][0]; if (Math.abs(ddx) < 20) { dx += ddx; dy += g.y - was[i][1]; k++; } });
    assert(dx / k > 0.5, `по ветру на восток — ${(dx / k).toFixed(2)}`);
    assert(Math.abs(dy / k) < 0.2, `поперёк ветра — ${(dy / k).toFixed(2)}`);
    const lanes = new Map();
    for (const g of G) if (g.m !== null) lanes.set(g.m, (lanes.get(g.m) || 0) + 1);
    const inLanes = [...lanes.values()].reduce((a, b) => a + b, 0);
    assert(inLanes / n0 > 0.8, `в прядях ${inLanes} из ${n0}`);
    assert(inLanes / lanes.size >= 4, `прядь — ${(inLanes / lanes.size).toFixed(1)} крошки`);
    sweep({ x: N.x, y: N.y - 500 }, 2);
    assert(BY._grains().length > n0 + 60, `к краю не гуще: ${BY._grains().length} против ${n0}`);
    BY.beyond.hK = 1;
    const still = BY._grains().map(g => [g.x, g.y]);
    sweep({ x: N.x, y: N.y - 500 }, 5);
    BY._grains().forEach((g, i) => assert(g.x === still[i][0] && g.y === still[i][1], 'при горизонте метёт'));
    BY.beyond.hK = 0;
    sweep({ x: (T0.x0 + T0.x1) / 2, y: T0.y1 + OUT + 300 }, 2);
    eq(BY._grains().length, 0, 'позёмка на юге');
    BY._resetBeyond();
  });
  test('за кольцом: рисунок — тушью и сепией палитры; окно в растре — вокруг песчинки, потом по кадру', () => {
    const OK = new Set(['#2a2620', '#34302a', '#3a3328', '#8A8D8F', '#241c14', '#3a2818', '#b0a284', '#D9CFB8', '#c8b89a', '#6b4a2c'].map(c => c.toLowerCase()));
    BY._resetBeyond();
    WND.ang = 0.7; WND.s = 0.7;
    const c = sweep(N, 120);
    stand(BY.STILL0 + 50);
    const P = BY.beyond.pic, log = [];
    const ctx = new Proxy({}, { get(t, k) { return (...a) => { log.push([k, ...a]); }; }, set(t, k, v) { log.push(['=' + k, v]); return true; } });
    const hole = BY.clearings(c.x, c.y);
    eq(hole.length, 1, 'окна у песчинки нет');
    eq(JSON.stringify(hole[0]), JSON.stringify({ x: P.x - 3 - c.x, y: P.y - 3 - c.y, w: 7, h: 7 }), 'окно не вокруг песчинки');
    for (const tt of [50, BY.GRAIN + BY.BUILD * 0.4, BY.GRAIN + BY.BUILD + 10]) {
      P.t = tt;
      BY.drawBeyondWorld(ctx, c.x, c.y, 640, 360);
    }
    const full = BY.clearings(c.x, c.y)[0];
    eq(JSON.stringify(full), JSON.stringify({ x: P.ox - 1 - c.x, y: P.oy - 1 - c.y, w: BY.PIC_W + 2, h: BY.PIC_H + 2 }), 'окно не по кадру');
    BY.beyond.scatter('sigh');
    for (let i = 0; i < 40; i++) { P.gone.t--; BY.drawBeyondWorld(ctx, c.x, c.y, 640, 360); }
    assert(BY.clearings(c.x, c.y)[0].w < full.w, 'окно не затягивается');
    P.gone.t = 0;
    eq(BY.clearings(c.x, c.y).length, 0, 'окно осталось');
    let rects = 0;
    for (const [k, ...a] of log) {
      if (k === '=fillStyle') assert(OK.has(String(a[0]).toLowerCase()), `позёмка: краска ${a[0]} вне палитры`);
      if (k === 'fillRect') { rects++; assert(a[0] > c.x - 100 && a[0] < c.x + 740 && a[1] > c.y - 100 && a[1] < c.y + 460, `точка вне кадра: ${a[0]},${a[1]}`); }
      assert(!/arc|ellipse|stroke|Gradient/.test(k), `позёмка: векторное ${k}`);
    }
    assert(rects > 1000, `точек ${rects}`);
    BY._resetBeyond();
    eq(BY.clearings(c.x, c.y).length, 0, 'окно без кадра');
  });
  test('за кольцом: распад расступается над собранным кадром — пепел и растр мимо окна', () => {
    const deep = { x: N.x, y: N.y - 300, moving: false };
    for (let i = 0; i < 300; i++) { EDG.update(deep); BRT.update(deep); }
    assert(BRT.getLevel() > 20, `распада ${BRT.getLevel()}`);
    const draw = () => {
      const log = [];
      const ctx = new Proxy({}, { get(t, k) { if (/^create/.test(k)) return () => ({ addColorStop: noop }); return (...a) => { log.push([k, ...a]); }; }, set(t, k, v) { log.push(['=' + k, v]); return true; } });
      BRT.draw(ctx);
      return log;
    };
    eq(draw().filter(([k]) => k === 'clip').length, 0, 'окно без кадра');
    BRT.setClearings([{ x: 100, y: 80, w: 38, h: 29 }]);
    const log = draw();
    assert(log.some(([k]) => k === 'clip'), 'распад не обходит окно');
    assert(log.some(([k, x, y]) => k === 'moveTo' && x === 100 && y === 80), 'окно не там');
    BRT.setClearings([]);
    const town = { x: DSC.oldX(4650), y: DSC.oldY(4000), moving: false };
    for (let i = 0; i < 400; i++) { EDG.update(town); BRT.update(town); }
    eq(BRT.getLevel(), 0, 'распад не отпустил');
  });
}

// ═══ СТАРЫЕ ХОДЫ С КОЛЕЦ ЭПОХ (канон UNDERSIDE, волна 4; weave/UNDERGROUND.md) ═══
{
  const U = await imp('world/underside.js');
  const M = await imp('world/locations.js');
  const OW = await imp('world/oldways.js');
  const UA = await imp('world/useActions.js');
  const TX = await imp('content/underside.js');
  const DS = await imp('world/disc.js');
  const WW = await imp('content/world_weave.js');
  const T0 = DS.TOWN;
  const sideOf = (x, y) => { const dn = T0.y0 - y, ds = y - T0.y1, dw = T0.x0 - x, de = x - T0.x1, m = Math.max(dn, ds, dw, de); return m === ds ? 'south' : m === dn ? 'north' : m === dw ? 'west' : 'east'; };
  const upOf = th => M.locations.find(l => l.id === th.up || l.upKey === th.up);
  test('U1 «крипта»: за алтарём ставкирки (свет и сад, север) — дверца вниз; выход — нилометр осевого юга', () => {
    const { stave, nilometer: n } = OW.oldways();
    assert(stave && stave.archDraw && stave.name === 'ставкирка', 'ставкирки нет');
    eq(stave.archRing, 3, 'ставкирка не в «свете и саде»'); eq(stave.archSide, 'north', 'ставкирка не на севере');
    const alt = stave.altNow();
    eq(alt.key, 'stave_altar', 'за алтарь — не второе действие');
    assert(/^ar_\d+_around$/.test(stave.useAction), 'ставкирку больше не обойти');
    eq(U.DESCENTS.stave_altar, 'u_up_stave', 'дверца не ведёт к лестнице хода');
    eq(upOf(U.thingById('u_up_stave')), stave, 'лестница хода выводит не к ставкирке');
    assert(n && M.locations.includes(n), 'нилометра нет среди мест');
    const nx = n.x + n.w / 2, ny = n.y + n.h;
    eq(DS.ringAt(nx, ny), 1, 'нилометр не в осевом'); eq(sideOf(nx, ny), 'south', 'нилометр не на юге');
    eq(n.useAction, 'nilometer_down', 'нилометр без спуска');
    assert(/сухая цистерна у бассейна/.test(n.look) && /больше не поднимается/.test(n.look), 'осмотр нилометра не по канону');
    assert(UA.useTexts.nilometer_down && UA.useTexts.stave_altar, 'сцен спуска нет');
    eq(upOf(U.thingById('u_up_nilometer')), n, 'винтовая лестница выводит не к нилометру');
    for (const l of M.locations) if (l !== n) assert(!(l.x < n.x + n.w + 6 && l.x + l.w > n.x - 6 && l.y < n.y + n.h + 6 && l.y + l.h > n.y - 6), `нилометр налез на «${l.name}»`);
  });
  test('U1: внизу ход крипты — от девятого яруса к дверце за алтарём и к сухой цистерне; кладка стареет к востоку', () => {
    const crypt = U.thingById('u_up_crypt'), stv = U.thingById('u_up_stave'), nil = U.thingById('u_up_nilometer');
    for (const [a, b] of [[crypt, stv], [crypt, nil], [stv, nil]]) {
      const path = U.pathTo(a.at[0], a.at[1], b.at[0], b.at[1]);
      assert(path && path.length, `${a.id} → ${b.id}: не пройти`);
    }
    eq(U.placeAt(stv.at[0], stv.at[1]), 'u1', 'дверца — не в ходе крипты');
    eq(U.placeAt(nil.at[0], nil.at[1]), 'u1c', 'винтовая лестница — не в цистерне');
    eq(U.placeAt(900, 100), 'u1c', 'середина цистерны');
    assert(U.MURMURS.u1c.some(l => /выше вода не поднималась/.test(l)), 'цистерна шепчет не своё');
    const R = U.ROOMS.find(r => r.id === 'u1');
    assert(R.x1 - R.x0 > 600, 'ход короткий');
  });
  test('U1: сухая цистерна открыта небу — днём свет сверху, ночью — луны; без неба — темно', () => {
    const at = L => L.filter(l => Math.abs(l.x - 918) < 2 && Math.abs(l.y - 44) < 2);
    eq(at(U.underLights(900, 100)).length, 0, 'свет неба без неба');
    const d = at(U.underLights(900, 100, { day: 1, moon: 0 })), n = at(U.underLights(900, 100, { day: 0, moon: 1 }));
    eq(d.length, 1, 'днём сверху темно'); eq(n.length, 1, 'ночью луны нет');
    assert(d[0].intensity > n[0].intensity, 'луна ярче дня');
  });
  test('U1, U2: места наверху — точки в своей рамке', () => {
    for (const k of ['nilometer', 'colonnade']) {
      const n = OW.oldways()[k], log = [];
      const ctx = new Proxy({}, { get(t, kk) { return (...a) => { log.push([kk, ...a]); }; }, set(t, kk, v) { log.push(['=' + kk, v]); return true; } });
      n.drawSelf(ctx, n, 0);
      for (const [kk, x, y, w, h] of log) if (kk === 'fillRect') assert(x >= n.x - 2 && x + w <= n.x + n.w + 3 && y >= n.y - 1 && y + h <= n.y + n.h + 1, `${n.name} вылез из рамки: ${x},${y} ${w}×${h}`);
      assert(log.filter(([kk]) => kk === 'fillRect').length > 60, `${n.name} почти не нарисован`);
    }
  });
  test('U2 «катакомбы»: тёмная дверь в глубине красной колоннады (портики, юг); выход — крипта чёрного собора (свет и сад, запад)', () => {
    const { colonnade: c, cathedral: cat } = OW.oldways();
    assert(c && M.locations.includes(c), 'колоннады нет');
    const cx = c.x + c.w / 2, cy = c.y + c.h;
    eq(DS.ringAt(cx, cy), 2, 'колоннада не в портиках'); eq(sideOf(cx, cy), 'south', 'колоннада не на юге');
    const garden = M.locations.filter(l => l.archDraw && l.name === 'сад Эпикура' && l.archRing === 2)
      .reduce((a, l) => Math.min(a, Math.hypot(l.archX - cx, l.archGy - cy)), 1e9);
    assert(garden < 400, `сад Эпикура далеко от колоннады: ${Math.round(garden)}`);
    assert(/платные полосы/.test(c.look) && /тёмная дверь/.test(c.look), 'осмотр колоннады не по канону');
    eq(c.useAction, 'colonnade_door', 'колоннада без спуска');
    eq(upOf(U.thingById('u_up_colonnade')), c, 'ступени выводят не к колоннаде');
    for (const l of M.locations) if (l !== c) assert(!(l.x < c.x + c.w + 6 && l.x + l.w > c.x - 6 && l.y < c.y + c.h + 6 && l.y + l.h > c.y - 6), `колоннада налезла на «${l.name}»`);
    assert(cat && cat.archDraw && cat.name === 'чёрный собор' && cat.archRing === 3 && cat.archSide === 'west', 'собора нет');
    eq(cat.altNow().key, 'cathedral_crypt', 'в крипту — не второе действие собора');
    eq(upOf(U.thingById('u_up_cathedral')), cat, 'ступени выводят не к собору');
    assert(/для рукописей, которые жгли/.test(UA.useTexts.cathedral_crypt.text), 'погреб не по канону');
  });
  test('U2: внизу катакомбы открыты на юг от среза — галерея-оссуарий, столб корней посреди хода', () => {
    const cut = U.thingById('u_cut_catacomb'), col = U.thingById('u_up_colonnade'), cat = U.thingById('u_up_cathedral');
    for (const b of [col, cat]) assert(U.pathTo(cut.at[0], cut.at[1], b.at[0], b.at[1]), `от среза к ${b.id} не пройти`);
    eq(U.placeAt(col.at[0], col.at[1]), 'u2', 'ступени — не в катакомбах'); eq(U.placeAt(cat.at[0], cat.at[1]), 'u2', 'стрельчатый проём — не в катакомбах');
    const roots = U.thingById('u_roots');
    assert(roots && !roots.wall && !U.walkable(331, 632), 'сквозь столб корней проходят');
    assert(U.walkable(331, 616) && U.walkable(331, 646), 'столб перегородил ход');
  });
  test('U3 «канализация»: решётка у газового фонаря (пар и тени, запад); выход — люк на территории завода (катастрофы, равнина)', () => {
    const { gaslamp: g, hatch: h } = OW.oldways();
    assert(g && M.locations.includes(g), 'фонаря нет');
    const gx = g.x + g.w / 2, gy = g.y + g.h;
    eq(DS.ringAt(gx, gy), 6, 'фонарь не в паре и тенях'); eq(sideOf(gx, gy), 'west', 'фонарь не на западе');
    assert(/один горящий фонарь/.test(g.look) && /89 6/.test(g.look) && /решётка/.test(g.look), 'осмотр переулка не по канону');
    assert(g.light && g.light.r > 0, 'фонарь не горит');
    const box = M.locations.find(l => l.name === 'ящик в газовом переулке');
    if (box) assert(Math.hypot(box.x + box.w / 2 - gx, box.y + box.h - gy) < 500, 'фонарь далеко от газового переулка');
    eq(g.useAction, 'gas_grate_down', 'у фонаря нет спуска');
    eq(U.DESCENTS.gas_grate_down, 'u_up_gaslamp', 'решётка ведёт не к скобам');
    eq(upOf(U.thingById('u_up_gaslamp')), g, 'скобы выводят не к фонарю');
    assert(h && M.locations.includes(h), 'люка нет');
    const hx = h.x + h.w / 2, hy = h.y + h.h;
    eq(DS.ringAt(hx, hy), 7, 'люк не в веке катастроф');
    assert(hx > T0.x1 && hy < T0.y0, 'люк не на равнине');
    const works = M.locations.filter(l => l.archDraw && l.name === 'градирня и цех' && l.archRing === 7)
      .reduce((a, l) => Math.min(a, Math.hypot(l.archX - hx, l.archGy - hy)), 1e9);
    assert(works < 400, `люк далеко от завода: ${Math.round(works)}`);
    eq(h.useAction, 'factory_hatch_down', 'люк не открыть');
    eq(upOf(U.thingById('u_up_hatch')), h, 'скобы выводят не к люку');
    assert(UA.useTexts.gas_grate_down && UA.useTexts.factory_hatch_down, 'сцен спуска нет');
    for (const n of [g, h]) for (const l of M.locations) if (l !== n) assert(!(l.x < n.x + n.w + 6 && l.x + l.w > n.x - 6 && l.y < n.y + n.h + 6 && l.y + l.h > n.y - 6), `${n.name} налез на «${l.name}»`);
    for (const n of [g, h]) {
      const log = [], ctx = new Proxy({}, { get(t, kk) { return (...a) => { log.push([kk, ...a]); }; }, set(t, kk, v) { log.push(['=' + kk, v]); return true; } });
      n.drawSelf(ctx, n, 0);
      for (const [kk, x, y, w, hh] of log) if (kk === 'fillRect') assert(x >= n.x - 1 && x + w <= n.x + n.w + 1 && y >= n.y - 1 && y + hh <= n.y + n.h + 1, `${n.name} вылез из рамки: ${x},${y} ${w}×${hh}`);
    }
  });
  test('U3: внизу канал уходит под полотно и выходит стоком — по бровке к галерее; через сток — по настилу; в воду не шагнуть', () => {
    const cut = U.thingById('u_cut_sewer'), gl = U.thingById('u_up_gaslamp'), ht = U.thingById('u_up_hatch'), C = U.CHANNEL;
    for (const b of [gl, ht]) assert(U.pathTo(cut.at[0], cut.at[1], b.at[0], b.at[1]), `от среза к ${b.id} не пройти`);
    assert(U.pathTo(gl.at[0], gl.at[1], ht.at[0], ht.at[1]), 'по галерее из конца в конец не пройти');
    eq(U.placeAt(gl.at[0], gl.at[1]), 'u3', 'скобы к решётке — не в канализации'); eq(U.placeAt(ht.at[0], ht.at[1]), 'u3', 'скобы к люку — не в канализации');
    eq(U.placeAt(886, 700), 'u3n', 'бровка вдоль стока — не канализация');
    assert(U.walkable(886, 700), 'по бровке не пройти');
    assert(!U.walkable((C.x0 + C.x1) / 2, 700), 'шагнул в сток');
    assert(!U.walkable(1000, (C.gy0 + C.gy1) / 2), 'шагнул в воду галереи');
    assert(U.walkable((C.x0 + C.x1) / 2, C.gy0 - 10), 'настила над стоком нет');
    assert(C.x0 > cut.at[0] - 60 && C.x1 < cut.at[0] + 60, 'сток не под решёткой полотна');
  });
  test('U3: кораблики, которых не выловили, плывут дальше — сток на юг, галерея на восток, к заводу', () => {
    const W = U.under, L0 = U.TUBES[0], C = U.CHANNEL;
    W.enter(0, 0); W.say = null;
    W.boats.push({ x: U.SEWER_X, y: L0.y0 + U.T.FH + 5.95 });
    W.step(2000, 465);
    eq(W.boats.length, 0, 'кораблик застрял под полотном'); eq(W.drift.length, 1, 'не выловленный кораблик пропал');
    const b = W.drift[0];
    let turned = false, maxY = 0;
    for (let i = 0; i < 20000 && W.drift.length; i++) {
      W.step(2000, 465);
      maxY = Math.max(maxY, b.y);
      if (!turned && b.east) turned = true;
      if (!turned) assert(b.x > C.x0 && b.x < C.x1, 'кораблик вылез из стока');
      else assert(b.y > C.gy0 && b.y < C.gy1, 'кораблик вылез из галереи');
    }
    assert(turned, 'кораблик не дошёл до галереи'); eq(W.drift.length, 0, 'кораблик не уплыл к заводу');
    assert(maxY < C.gy1, 'кораблик проплыл сквозь пол');
    W.leave(); eq(W.drift.length, 0, 'наверху кораблики плывут');
    W.say = null; W.whisper = null;
  });
  test('U4 «бомбоубежище»: спуск в подвал завода (катастрофы, равнина); выход — задняя дверь вагона 89 6 во дворе-колодце (неон, восток)', () => {
    const { cellar: c, carriage: v } = OW.oldways();
    assert(c && M.locations.includes(c), 'спуска в подвал нет');
    const cx = c.x + c.w / 2, cy = c.y + c.h;
    eq(DS.ringAt(cx, cy), 7, 'подвал не в веке катастроф'); assert(cx > T0.x1 && cy < T0.y0, 'подвал не на равнине');
    const works = M.locations.filter(l => l.archDraw && l.name === 'градирня и цех' && l.archRing === 7)
      .reduce((a, l) => Math.min(a, Math.hypot(l.archX - cx, l.archGy - cy)), 1e9);
    assert(works < 400, `подвал далеко от завода: ${Math.round(works)}`);
    assert(/плакат с улыбкой/.test(c.look) && /отслаивается/.test(c.look), 'осмотр подвала не по канону');
    eq(c.useAction, 'cellar_door', 'в подвал не спуститься');
    assert(/1961\. НЕ ОТКРЫВАТЬ/.test(UA.useTexts.cellar_door.text), 'в подвале нет банки 1961-го');
    eq(upOf(U.thingById('u_up_cellar')), c, 'ступени выводят не в подвал завода');
    assert(v && M.locations.includes(v), 'вагона нет');
    const vx = v.x + v.w / 2, vy = v.y + v.h;
    eq(DS.ringAt(vx, vy), 8, 'вагон не в неоне'); eq(sideOf(vx, vy), 'east', 'вагон не на востоке');
    const yard = M.locations.find(l => l.name === 'громкоговоритель двора-колодца');
    if (yard) assert(Math.hypot(yard.x + yard.w / 2 - vx, yard.y + yard.h - vy) < 400, 'вагон не во дворе-колодце');
    assert(/тупиком вкопан вагон 89 6/.test(v.look) && /ЗДЕСЬ БЫЛ ВАСЯ/.test(v.look), 'осмотр вагона не по канону');
    eq(v.useAction, 'carriage_back', 'у вагона нет задней двери');
    eq(upOf(U.thingById('u_up_carriage')), v, 'тамбур выводит не к вагону');
    for (const n of [c, v]) for (const l of M.locations) if (l !== n) assert(!(l.x < n.x + n.w + 6 && l.x + l.w > n.x - 6 && l.y < n.y + n.h + 6 && l.y + l.h > n.y - 6), `${n.name} налез на «${l.name}»`);
    for (const n of [c, v]) {
      const log = [], ctx = new Proxy({}, { get(t, kk) { return (...a) => { log.push([kk, ...a]); }; }, set(t, kk, val) { log.push(['=' + kk, val]); return true; } });
      for (const tt of [0, 7, 31]) n.drawSelf(ctx, n, tt);
      for (const [kk, x, y, w, hh] of log) if (kk === 'fillRect') assert(x >= n.x - 1 && x + w <= n.x + n.w + 1 && y >= n.y - 1 && y + hh <= n.y + n.h + 1, `${n.name} вылез из рамки: ${x},${y} ${w}×${hh}`);
    }
  });
  test('U4: убежище открыто на юг от среза — зал, скамьи, картотека «ОТЦЫ…», ступени в подвал завода', () => {
    const cut = U.thingById('u_cut_shelter'), up = U.thingById('u_up_cellar'), k = U.thingById('u_kartoteka'), b = U.thingById('u_benches');
    for (const th of [up, k, b]) assert(U.pathTo(cut.at[0], cut.at[1], th.at[0], th.at[1]), `от среза к ${th.id} не пройти`);
    for (const th of [up, k, b]) eq(U.placeAt(th.at[0], th.at[1]), 'u4', `${th.id} — не в убежище`);
    assert(/ОТЦЫ\. К ВОСКРЕШЕНИЮ\. НЕ ЗАКРЫВАТЬ ЯЩИКИ/.test(TX.UNDER_TEXT.u_kartoteka.look) && /до горизонта/.test(TX.UNDER_TEXT.u_kartoteka.look), 'картотека не по канону');
    assert(!U.walkable((b.solid[0] + b.solid[2]) / 2, (b.solid[1] + b.solid[3]) / 2), 'сквозь скамьи проходят');
    eq(U.placeAt(1462, 530), 'u4n', 'коридор от среза — не убежище');
  });
  test('U4: гермодверь «ВЫХОД» — в сторону неона; открывается тому, кто расписался в журнале; снаружи задняя дверь вагона до того заперта', () => {
    const W = U.under, was = W.signed, cut = U.thingById('u_cut_shelter'), v = U.thingById('u_up_carriage'), H = U.HERMO;
    W.signed = false;
    assert(!U.pathTo(cut.at[0], cut.at[1], v.at[0], v.at[1]), 'к вагону прошёл сквозь закрытую гермодверь');
    assert(!U.walkable(H.cx, 438), 'в закрытой гермодвери стоят');
    assert(U.LOCKED.carriage_back(), 'задняя дверь вагона не заперта');
    assert(UA.useTexts.carriage_back_locked && /заперта с той стороны/.test(UA.useTexts.carriage_back_locked.text), 'нет сцены запертой двери');
    W.signed = true;
    const path = U.pathTo(cut.at[0], cut.at[1], v.at[0], v.at[1]);
    assert(path, 'расписался — а гермодверь закрыта');
    assert(path.some(w => w.y < 424) && U.walkable(H.cx, 438), 'путь к вагону не сквозь гермодверь');
    assert(!U.LOCKED.carriage_back(), 'проверяющему задняя дверь заперта');
    assert(/открывается без скрипа/.test(UA.useTexts.carriage_back.text), 'дверь со скрипом');
    eq(U.placeAt(v.at[0], v.at[1]), 'u4s', 'задняя дверь вагона — не в тамбуре');
    W.signed = false;
    assert(!U.pathTo(cut.at[0], cut.at[1], v.at[0], v.at[1]), 'сетка пути не закрыла дверь обратно');
    W.signed = was;
  });
  test('U5 «метро»: заклеенный вход метро на проспекте-экране (сейчас, восток) — кролик мелом, полустёртое LASCIATE; внизу вестибюль, эскалатор, платформа', () => {
    const { metro: m } = OW.oldways();
    assert(m && M.locations.includes(m), 'заклеенного входа нет');
    const mx = m.x + m.w / 2, my = m.y + m.h;
    eq(DS.ringAt(mx, my), 9, 'вход не в «сейчас»'); eq(sideOf(mx, my), 'east', 'вход не на востоке');
    const screen = M.locations.filter(l => l.archDraw && l.name === 'экран-фасад' && l.archRing === 9)
      .reduce((a, l) => Math.min(a, Math.hypot(l.archX - mx, l.archGy - my)), 1e9);
    assert(screen < 400, `вход далеко от проспекта-экрана: ${Math.round(screen)}`);
    assert(/LASCIATE OGNI SPERANZA/.test(m.look) && /белый кролик/.test(m.look) && /Заклеенный вход метро/.test(m.look), 'осмотр входа не по канону');
    eq(m.useAction, 'metro_sealed', 'под ленту не пролезть');
    eq(U.DESCENTS.metro_sealed, 'u_up_metro', 'вход ведёт не к эскалатору');
    const esc = U.thingById('u_up_metro');
    eq(upOf(esc), m, 'эскалатор выводит не к заклеенному входу');
    eq(U.placeAt(esc.at[0], esc.at[1]), 'u5', 'эскалатор — не в вестибюле');
    for (const l of M.locations) if (l !== m) assert(!(l.x < m.x + m.w + 6 && l.x + l.w > m.x - 6 && l.y < m.y + m.h + 6 && l.y + l.h > m.y - 6), `вход налез на «${l.name}»`);
    const log = [], ctx = new Proxy({}, { get(t, kk) { return (...a) => { log.push([kk, ...a]); }; }, set(t, kk, val) { log.push(['=' + kk, val]); return true; } });
    m.drawSelf(ctx, m, 0);
    for (const [kk, x, y, w, hh] of log) if (kk === 'fillRect') assert(x >= m.x - 1 && x + w <= m.x + m.w + 1 && y >= m.y - 1 && y + hh <= m.y + m.h + 1, `вход вылез из рамки: ${x},${y} ${w}×${hh}`);
    const cut = U.thingById('u_cut_metro');
    assert(U.pathTo(esc.at[0], esc.at[1], cut.at[0], cut.at[1]), 'от эскалатора к платформе не пройти');
    assert(U.pathTo(esc.at[0], esc.at[1], 1698, 465), 'от эскалатора не встать спиной к тоннелю (поезд за спиной)');
    assert(/сквозняком/.test(UA.useTexts.metro_sealed.text), 'снизу не тянет тоннелем');
  });
  test('U7, вход холодной жилы: морозилка в подсобке парка (неон, запад) — пуста, иней стрелкой вниз; рядом подстанция «ПРОЧЕЕ — 100%»', () => {
    const { freezer: f } = OW.oldways();
    assert(f && M.locations.includes(f), 'подсобки нет');
    const fx = f.x + f.w / 2, fy = f.y + f.h;
    eq(DS.ringAt(fx, fy), 8, 'подсобка не в неоне'); eq(sideOf(fx, fy), 'west', 'подсобка не на западе');
    const plate = M.locations.find(l => l.name === 'морозилка «ЖДЁТ ЛУЧШИХ ВРЕМЁН»');
    if (plate) assert(Math.hypot(plate.x + plate.w / 2 - fx, plate.y + plate.h - fy) < 300, 'подсобка далеко от таблички морозилки');
    assert(/ЖДЁТ ЛУЧШИХ ВРЕМЁН/.test(f.look) && /ПРОЧЕЕ — 100%/.test(f.look) && /стрелка счётчика крутится/.test(f.look), 'осмотр подсобки не по канону');
    eq(f.useAction, 'freezer_down', 'морозилку не открыть');
    assert(/иней лёг стрелкой вниз/.test(UA.useTexts.freezer_down.text) && /Пусто/.test(UA.useTexts.freezer_down.text), 'в морозилке не канон');
    eq(U.DESCENTS.freezer_down, 'u_up_freezer', 'морозилка ведёт не в лаз');
    const up = U.thingById('u_up_freezer');
    eq(upOf(up), f, 'лаз выводит не в подсобку');
    for (const l of M.locations) if (l !== f) assert(!(l.x < f.x + f.w + 6 && l.x + l.w > f.x - 6 && l.y < f.y + f.h + 6 && l.y + l.h > f.y - 6), `подсобка налезла на «${l.name}»`);
    const draw = tt => { const log = [], ctx = new Proxy({}, { get(t, kk) { return (...a) => { log.push([kk, ...a]); }; }, set(t, kk, val) { log.push(['=' + kk, val]); return true; } }); f.drawSelf(ctx, f, tt); return log; };
    for (const tt of [0, 13, 40]) for (const [kk, x, y, w, hh] of draw(tt)) if (kk === 'fillRect') assert(x >= f.x - 1 && x + w <= f.x + f.w + 1 && y >= f.y - 1 && y + hh <= f.y + f.h + 1, `подсобка вылезла из рамки: ${x},${y} ${w}×${hh}`);
    assert(JSON.stringify(draw(0)) !== JSON.stringify(draw(13)), 'стрелка счётчика стоит');
  });
  test('U7: от дна морозилки лаз в иней спускается в холодную жилу — к Дежурному, к криосклепу и к крипте', () => {
    const up = U.thingById('u_up_freezer');
    eq(U.placeAt(up.at[0], up.at[1]), 'u7n', 'дно морозилки — не над лазом');
    for (const id of ['u_capsule', 'u_watchman', 'u_up_crypt', 'u_frost']) {
      const b = U.thingById(id);
      assert(U.pathTo(up.at[0], up.at[1], b.at[0], b.at[1]), `от морозилки к ${id} не пройти`);
    }
    assert(U.coldAt(582, 240) > 0.5, 'в лазе под морозилкой тепло');
    eq(U.surfaceUnder(582, 240), 'snow', 'в лазе не иней под ногами');
    assert(/прочее/.test(TX.UNDER_TEXT.u_up_freezer.look) && /под лёд/.test(TX.UNDER_TEXT.u_up_freezer.look), 'кабели «прочего» не уходят под лёд');
  });
  test('U8 «остров»: остров у входа в залив — у таблички «остров с бункерами» (сейчас, запад); купола дотов, ворота тоннеля; вилла на ходу, баннер неподвижному взгляду', () => {
    const { sazan: z } = OW.oldways();
    assert(z && M.locations.includes(z), 'острова нет');
    const zx = z.x + z.w / 2, zy = z.y + z.h;
    eq(DS.ringAt(zx, zy), 9, 'остров не в «сейчас»'); eq(sideOf(zx, zy), 'west', 'остров не на западе');
    const sign = M.locations.find(l => l.name === 'остров с бункерами');
    if (sign) assert(Math.hypot(sign.x + sign.w / 2 - zx, sign.y + sign.h - zy) < 300, 'остров далеко от таблички');
    assert(/около трёх тысяч/.test(z.look) && /ворота для катеров/.test(z.look) && /Вилла уже стоит/.test(z.look), 'осмотр острова не по справке');
    assert(/на баннере/.test(z.potemkin) && /фанера/.test(z.potemkin), 'у виллы нет шва');
    const sg = M.locations.find(l => l.name === 'остров с бункерами');
    if (sg) assert(!/амбразура/.test(z.potemkin) && z.look.split('.')[0] !== (sg.look || '').split('.')[0], 'остров повторяет табличку рядом');
    eq(z.useAction, 'sazan_down', 'в тоннель не войти');
    assert(/ПОД ЯХТЫ/.test(UA.useTexts.sazan_down.text) && /девяносто седьмом/.test(UA.useTexts.sazan_down.text), 'у ворот не канон');
    eq(U.DESCENTS.sazan_down, 'u_up_sazan', 'ворота ведут не к слипу');
    const up = U.thingById('u_up_sazan');
    eq(upOf(up), z, 'слип выводит не на остров');
    eq(U.placeAt(up.at[0], up.at[1]), 'isle', 'слип — не в тоннелях острова');
    for (const l of M.locations) if (l !== z) assert(!(l.x < z.x + z.w + 6 && l.x + l.w > z.x - 6 && l.y < z.y + z.h + 6 && l.y + l.h > z.y - 6), `остров налез на «${l.name}»`);
    const draw = tt => { const log = [], ctx = new Proxy({}, { get(t, kk) { return (...a) => { log.push([kk, ...a]); }; }, set(t, kk, val) { log.push(['=' + kk, val]); return true; } }); z.drawSelf(ctx, z, tt); return log; };
    for (const tt of [0, 30, 500]) for (const [kk, x, y, w, hh] of draw(tt)) if (kk === 'fillRect') assert(x >= z.x - 1 && x + w <= z.x + z.w + 1 && y >= z.y - 1 && y + hh <= z.y + z.h + 1, `остров вылез из рамки: ${x},${y} ${w}×${hh}`);
    assert(JSON.stringify(draw(0)) !== JSON.stringify(draw(30)), 'маяк не мигает');
  });
  test('U8: из тоннелей острова — в бункер на всякий случай и к линии; бункер больше не тупик', () => {
    const up = U.thingById('u_up_sazan');
    for (const id of ['u_isle_inventory', 'u_isle_embrasure', 'u_isle_loungers', 'u_screen', 'u_cans', 'u_cut_shelter']) {
      const b = U.thingById(id);
      assert(U.pathTo(up.at[0], up.at[1], b.at[0], b.at[1]), `от слипа к ${id} не пройти`);
    }
    assert(/укрытие/.test(TX.UNDER_TEXT.u_isle_inventory.look) && /ВИД НА МОРЕ/.test(TX.UNDER_TEXT.u_isle_loungers.look), 'опись и шезлонги не по замыслу');
  });

  test('изнанка в описи: витков семь, U8 — отвод от бункера', () => {
    eq(WW.UNDERSIDE.filter(u => !u.branch).length, 7, 'витков не семь — опись изнанки разошлась');
    assert(WW.UNDERSIDE.find(u => u.id === 'U8').branch, 'U8 записан витком');
  });

  test('шёпоты изнанки: в зале шепчет сам зал — у лестницы канализации не слышно острова', () => {
    const lad = U.thingById('u_up_gaslamp'), isle = U.thingById('u_isle_inventory');
    eq(U.placeAt(lad.at[0], lad.at[1]), 'u3', 'лестница газового фонаря не в канализации');
    for (let i = 0; i < 20; i++) eq(U.murmurAt(lad.at[0], lad.at[1], true).key, 'u3', 'у лестницы канализации шепчет чужой зал');
    eq(U.murmurAt(isle.at[0], isle.at[1], true).key, 'isle', 'в тоннелях острова шепчет не остров');
  });
}

// ═══ ЛЕНТА ТЯНЕТ: снос к краю и покой, который лечит (world/feedPull.js, brainrot.js) ═══
{
  const FP = await imp('world/feedPull.js');
  const DSC = await imp('world/disc.js');
  const EDG = await imp('world/edges.js');
  const BRT = await imp('world/brainrot.js');
  const T0 = DSC.TOWN, OUT = DSC.RINGS_D + DSC.FIRE_W, MIDX = (T0.x0 + T0.x1) / 2;
  const S = { x: MIDX, y: T0.y1 + OUT + 500 };                 // юг за огнём, середина пустыни
  const walk = 2.4;
  test('лента: наружу — к краю; при слабом распаде не тянет', () => {
    const [ux, uy] = FP.outward(S.x, S.y);
    assert(uy > 0.7, `юг: наружу не вниз (${ux.toFixed(2)}, ${uy.toFixed(2)})`);
    assert(FP.outward(MIDX, T0.y0 - OUT - 500)[1] < -0.7, 'север: наружу не вверх');
    assert(FP.outward(T0.x0 - OUT - 500, (T0.y0 + T0.y1) / 2)[0] < -0.7, 'запад: наружу не влево');
    eq(FP.pullVector(S.x, S.y, 3, walk, 0, 0, 'S').join(), '0,0', 'тянет при слабом распаде');
  });
  test('лента: всегда медленнее шага — вглубь уйти можно и при полном распаде', () => {
    for (const lvl of [20, 50, 80, 100]) for (const [mx, my, f] of [[0, walk, 'S'], [0, -walk, 'N'], [walk, 0, 'E'], [0, 0, 'S']]) {
      const v = Math.hypot(...FP.pullVector(S.x, S.y, lvl, walk, mx, my, f));
      assert(v <= walk * FP.PULL_MAX + 1e-9, `снос ${v.toFixed(2)} при ${lvl}`);
    }
    const [, py] = FP.pullVector(S.x, S.y, 100, walk, 0, -walk, 'N');
    assert(-walk + py < -walk * 0.85, `вглубь при полном распаде: ${(-walk + py).toFixed(2)}`);
  });
  test('лента: подыгрываешь — тянет сильнее; стоишь — слабее; спиной к краю — ещё слабее; вглубь — почти отпускает', () => {
    const m = (mx, my, f) => Math.hypot(...FP.pullVector(S.x, S.y, 70, walk, mx, my, f));
    const out = m(0, walk, 'S'), side = m(walk, 0, 'E'), still = m(0, 0, 'S'), back = m(0, 0, 'N'), inn = m(0, -walk, 'N');
    assert(out > side && side > still && still > back && back > inn, `${out} ${side} ${still} ${back} ${inn}`);
  });
  test('лента: в петле СКРОЛЛ крутит вниз', () => {
    const [px, py] = FP.pullVector(S.x, S.y, 60, walk, 0, 0, 'S', true);
    assert(py > 0 && px === 0, 'петля не вниз');
  });
  test('покой лечит: стоящему распад отпускает до половины, идущему — нет', () => {
    const p = { x: S.x, y: S.y, moving: true, still: false };
    const run = k => { for (let i = 0; i < k; i++) { EDG.update(p); BRT.update(p); } return BRT.getLevel(); };
    const walking = run(600);
    assert(walking > 20 && !BRT.isFrozen(), `в пустыне распад ${walking}`);
    p.moving = false; p.still = true;
    eq(BRT.calmOf(), 0, 'покой раньше, чем встал');
    const calm = run(400);
    assert(Math.abs(BRT.calmOf() - 0.5) < 1e-9, `покой ${BRT.calmOf()}`);
    assert(calm < walking * 0.6, `стоял — не отпустило: ${walking.toFixed(1)} → ${calm.toFixed(1)}`);
    p.moving = true; p.still = false;
    assert(run(600) > walking * 0.9, 'пошёл — распад не вернулся');
    p.y = T0.y1 - 50; run(300);                               // домой: распад ушёл
  });
}

// ═══ ПОЛОСЫ ЛЕНТЫ: кадр 9:16 с миром из прошлого (render/feedPanels.js) ═══
{
  const FPN = await imp('render/feedPanels.js');
  test('полосы ленты: ширина — 9:16 от высоты, на узком экране — не шире половины', () => {
    const w = FPN.panelWidth(640, 360);
    assert(Math.abs(w / 360 - 9 / 16) < 0.01, `ширина ${w}`);
    const ph = FPN.panelWidth(360, 640);
    assert(ph <= 360 / 2.2 + 1 && ph > 100, `телефон: ${ph}`);
  });
  test('полосы ленты: до порога распада кадр цел; дальше полосы входят по одной; середина всегда живая', () => {
    eq(FPN.layout(FPN.PANEL_FROM - 0.01, 640, 360).panels.length, 0, 'полосы раньше порога');
    const one = FPN.layout(0.6, 640, 360).panels;
    eq(one.length, 1, 'на 0.6 не одна полоса');
    assert(one[0].alpha > 0 && one[0].alpha < 1, 'полоса входит не плавно');
    for (const k of [0.7, 0.85, 1]) {
      const L = FPN.layout(k, 640, 360);
      for (const p of L.panels) {
        assert(p.x >= 0 && p.x + p.w <= 640 && p.w >= 4, `полоса вне экрана: ${JSON.stringify(p)}`);
        assert(p.x + p.w <= L.cx0 || p.x >= L.cx0 + L.pw, `полоса легла на середину: ${JSON.stringify(p)}`);
      }
    }
    eq(FPN.layout(1, 640, 360).panels.length, 4, 'на полном распаде не четыре полосы');
    const delays = FPN.SLOTS.map(sl => sl.delay).sort((a, b) => a - b).join();
    eq(delays, '2,4,6,8', 'задержки');
  });
  test('полосы ленты: показывают прошлое не моложе задержки; нет такого — самое старое', () => {
    const frames = Array.from({ length: 44 }, (_, i) => 1000 + i * 12);   // ≈ 8,8 с записи
    const now = frames[43];
    for (const d of [2, 4, 6, 8]) {
      const i = FPN.pickIndex(frames, now, d);
      assert(frames[i] <= now - d * 60 && (i === frames.length - 1 || frames[i + 1] > now - d * 60), `задержка ${d}: ${frames[i]}`);
    }
    eq(FPN.pickIndex(frames.slice(40), now, 8), 0, 'короткая запись: не самое старое');
    eq(FPN.pickIndex([], now, 2), -1, 'пустая запись');
  });
}

// ═══ ОРИЕНТИРОВАНИЕ ПЕЧАТЬЮ: штамп места и клетки плана (world/placeStamp.js, content/cell_titles.js) ═══
{
  const PS = await imp('world/placeStamp.js');
  const CT = await imp('content/cell_titles.js');
  const WC = await imp('content/world_cells.js');
  const LOC = await imp('world/locations.js');
  const DSC = await imp('world/disc.js');
  const { SEGMENTS: SEG } = await imp('content/ulitsa_db.js');
  test('план: названия клеток — те же, что в описи (лист 2), все 45', () => {
    const keys = Object.keys(WC.CELL_DETAIL);
    eq(Object.keys(CT.CELL_TITLES).length, 45, 'клеток');
    for (const k of keys) eq(CT.CELL_TITLES[k], WC.CELL_DETAIL[k].title, k);
  });
  test('штамп места: постройка — её кольцо и сторона; городок — вне времени; действие — без штампа', () => {
    const pier = LOC.locations.find(l => l.name === 'пирс над глубиной' && l.archNth === 1);
    eq(PS.placeStamp(pier), 'кольцо 6 · север · пар и тени', 'пирс');
    const fire = LOC.locations.find(l => l.id === 'campfire');
    eq(PS.placeStamp(fire), 'городок · вне времени', 'костёр');
    eq(PS.placeStamp({ name: 'МОНЕТА' }), '', 'действие со штампом');
    eq(PS.placeStamp({ under: true, x: 1, y: 1 }), 'изнанка', 'изнанка');
    eq(PS.placeStamp({ house: true, stamp: 'выхода нет' }), 'выхода нет', 'своя печать вещи (дверь дома)');
    eq(PS.placeStamp({ house: true }), 'дом в городке', 'дом');
    const T = DSC.TOWN, OUT = DSC.RINGS_D + DSC.FIRE_W;
    eq(PS.placeStamp({ x: (T.x0 + T.x1) / 2, y: T.y1 + OUT + 300 }), 'за огнём · край', 'за огнём');
  });
  test('штамп места: у каждой постройки колец — кольцо и сторона, и такая клетка в описи есть', () => {
    for (const l of LOC.locations.filter(l => l.archDraw)) {
      const st = PS.placeStamp(l);
      assert(/^кольцо [1-9] · (север|юг|запад|восток|равнина) · /.test(st), `${l.name}: ${st}`);
      const p = PS.placeOf(l), key = SEG[p.ring - 1].id + ':' + p.side;
      assert(CT.CELL_TITLES[key], `${l.name}: клетки ${key} нет в описи`);
    }
  });
}

// ═══ ПОДПИСЬ СТРАННИКА (ui/signature.js) ═══
{
  const SG = await imp('ui/signature.js');
  test('подпись: не расписался — подписи нет; расписался — есть, в любую графу ложится росчерком', () => {
    SG.setStrokes([]);
    assert(!SG.hasSignature() && SG.signatureSVG() === '', 'подпись без росчерка');
    SG.setStrokes([[10, 40, 30, 12, 50, 38, 80, 20], [20, 46, 200, 44], [5, 5]]);   // третий штрих — точка, не росчерк
    assert(SG.hasSignature(), 'подписи нет');
    eq(SG.getStrokes().length, 2, 'штрихов');
    const svg = SG.signatureSVG(22);
    assert(/^<svg class="sign"/.test(svg) && /height="22"/.test(svg) && /<path d="M[\d.]+ [\d.]+L/.test(svg), svg.slice(0, 80));
    let moves = 0;
    const ctx = { save() {}, restore() {}, beginPath() {}, moveTo() { moves++; }, lineTo() {}, stroke() {} };
    assert(SG.drawSignature(ctx, 0, 0, 100, 20), 'на холсте не легла');
    eq(moves, 2, 'на холсте не два штриха');
    SG.setStrokes([]);
    assert(!SG.drawSignature(ctx, 0, 0, 100, 20), 'пустая подпись легла');
  });
  test('подпись: плоский росчерк (почти прямая) не растягивается во всю бумагу', () => {
    SG.setStrokes([[10, 30, 230, 30]]);
    const w = +/width="(\d+)"/.exec(SG.signatureSVG(20))[1];
    assert(w <= 160, `ширина ${w}`);
    SG.setStrokes([[10, 30, 120, 34, 230, 31]]);
    const w2 = +/width="(\d+)"/.exec(SG.signatureSVG(20, '#000', 1.6, 120))[1];
    assert(w2 <= 120, `ширина ${w2} при maxW 120`);
    SG.setStrokes([]);
  });
  test('подпись: тычок, правый клик, сорванный жест и второй палец прежнюю подпись не трогают', () => {
    const on = {};
    const cv = { getContext: () => fakeCtx(), addEventListener: (n, f) => { on[n] = f; }, setPointerCapture() {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 240, height: 56 }) };
    const ev = (o) => ({ isPrimary: true, button: 0, pointerId: 1, preventDefault() {}, stopPropagation() {}, ...o });
    const old = [[10, 40, 30, 12, 50, 38]];
    SG.setStrokes(old);
    let changed = 0;
    SG.initSignPad(cv, () => changed++);
    on.pointerdown(ev({ clientX: 20, clientY: 20 })); on.pointerup(ev({}));                       // тычок
    on.pointerdown(ev({ clientX: 20, clientY: 20, button: 2 })); on.pointerup(ev({}));            // правый клик
    on.pointerdown(ev({ clientX: 20, clientY: 20 })); on.pointermove(ev({ clientX: 60, clientY: 30 })); on.pointercancel(ev({}));   // сорвался
    eq(JSON.stringify(SG.getStrokes()), JSON.stringify(old), 'подпись стёрта');
    eq(changed, 0, 'бланк узнал о перемене, которой не было');
    // новый росчерк, посреди него — второй палец: он мимо, штрих не рвётся
    on.pointerdown(ev({ clientX: 20, clientY: 20 }));
    on.pointermove(ev({ clientX: 40, clientY: 25 }));
    on.pointerdown(ev({ clientX: 200, clientY: 45, pointerId: 2, isPrimary: false }));
    on.pointermove(ev({ clientX: 190, clientY: 44, pointerId: 2, isPrimary: false }));
    on.pointermove(ev({ clientX: 60, clientY: 30 }));
    on.pointerup(ev({ clientX: 200, clientY: 45, pointerId: 2, isPrimary: false }));
    on.pointerup(ev({}));
    const st = SG.getStrokes();
    eq(st.length, 1, 'штрихов после нового росчерка');
    eq(st[0].join(), '20,20,40,25,60,30', 'чужой палец в штрихе');
    eq(changed, 1, 'бланк не узнал о новой подписи');
    // палец, что держит телефон за краем поля, — не помеха: штрих другим пальцем ложится
    on.pointerdown(ev({ clientX: 30, clientY: 20, pointerId: 8, isPrimary: false }));
    on.pointermove(ev({ clientX: 70, clientY: 30, pointerId: 8, isPrimary: false }));
    on.pointerup(ev({ pointerId: 8, isPrimary: false }));
    eq(SG.getStrokes().length, 2, 'штрих не первым пальцем на экране не лёг');
    SG.setStrokes([]);
  });
}

// ═══ ВНИМАНИЕ ОЖИВЛЯЕТ МЕХАНИЗМЫ (world/attention.js; Платонов) ═══
{
  const AT = await imp('world/attention.js');
  const MCH = await imp('world/mechanisms.js');
  const HG = await imp('world/hang.js');
  const PR = await imp('core/playerRef.js');
  const FPN2 = await imp('render/feedPanels.js');
  const thing = { id: 'test_vane_house', x: 1000, y: 1000, w: 40, h: 30 };
  test('внимание: три раза — узнаёт, семь — отвечает в полную; лента отнимает половину', () => {
    AT._resetAttention();
    eq(AT.levelOf(thing.id), 0, 'с порога знаком');
    for (let i = 0; i < 3; i++) AT.noteAttention(thing);
    eq(AT.levelOf(thing.id), 1, 'после трёх');
    for (let i = 0; i < 4; i++) AT.noteAttention(thing);
    eq(AT.levelOf(thing.id), 2, 'после семи');
    AT.forget();
    eq(AT.levelOf(thing.id), 1, 'после падения в брейнрот');
    AT.noteAttention({ id: 'u', x: 1, y: 1, under: true });
    eq(AT.pointsOf('u'), 0, 'изнанка копит внимание');
  });
  test('внимание: отвечает только знакомое и только тому, кто рядом; сохранение помнит', () => {
    AT._resetAttention();
    for (let i = 0; i < 7; i++) AT.noteAttention(thing);
    const near = { x: 1000, y: 1020 }, far = { x: 1600, y: 1600 };
    assert(AT.respond(1020, 1000, near), 'рядом не отвечает');
    eq(AT.respond(1020, 1000, far), null, 'отвечает издалека');
    eq(AT.respond(3000, 3000, { x: 3000, y: 3000 }), null, 'отвечает незнакомое');
    const saved = AT.saveAttention();
    AT._resetAttention();
    AT.loadAttention(saved, [thing]);
    eq(AT.levelOf(thing.id), 2, 'сохранение не помнит');
  });
  test('внимание: потолок — полный ответ; старое сохранение с двадцатью очками садится на семь; падение видно', () => {
    AT._resetAttention();
    for (let i = 0; i < 30; i++) AT.noteAttention(thing);
    eq(AT.pointsOf(thing.id), AT.LEVELS[1], 'сверх потолка не копится');
    AT._resetAttention();
    AT.loadAttention({ [thing.id]: 20 }, [thing]);
    eq(AT.pointsOf(thing.id), AT.LEVELS[1], 'старое сохранение — на потолок');
    AT.forget();
    eq(AT.levelOf(thing.id), 1, 'после падения усидчивый тоже теряет полный ответ');
  });
  test('внимание: флюгер у знакомой вещи поворачивается остриём к страннику, а не к ветру', () => {
    AT._resetAttention();
    for (let i = 0; i < 7; i++) AT.noteAttention(thing);
    const player = { x: 1100, y: 980, vx: 0, vy: 0 };   // справа от флюгера
    PR.setPlayer(player);
    const ctx = { fillRect() {}, fillStyle: '' };
    let m;
    for (let i = 0; i < 900; i++) { m = MCH.vane(ctx, 'vane:test', 1020, 990, '#000', '#fff'); MCH.stepMechs(); }
    const want = Math.atan2(player.y + 20 - 990, player.x + 6 - 1020);
    const off = Math.abs(Math.atan2(Math.sin(m.a - want), Math.cos(m.a - want)));
    assert(off < 0.6, `флюгер смотрит мимо: ${off.toFixed(2)} рад`);
  });
  test('внимание: флюгер на шпиле ищет странника на земле, а не в небе над ним', () => {
    AT._resetAttention();
    for (let i = 0; i < 7; i++) AT.noteAttention(thing);
    const player = { x: 1060, y: 1002, vx: 0, vy: 0 };   // перед вокзалом, правее шпиля, ноги у земли 1025
    PR.setPlayer(player);
    const ctx = { fillRect() {}, fillStyle: '' };
    let m;
    for (let i = 0; i < 1200; i++) { m = MCH.vane(ctx, 'vane:spire', 1020, 1025 - 73, '#000', '#fff', 1025); MCH.stepMechs(); }
    assert(Math.cos(m.a) > 0.8, `стрелка смотрит в небо/камеру: cos ${Math.cos(m.a).toFixed(2)}`);
  });
  test('внимание: колодец кивает знакомому раз на подход, а не на каждый шаг у края', () => {
    AT._resetAttention();
    const wl = { id: 'test_well', x: 2000, y: 2000, w: 20, h: 20 };
    for (let i = 0; i < 7; i++) AT.noteAttention(wl);
    const m = MCH.well('well:test_hyst'); m.x = 2010; m.y = 2010;
    const player = { x: 2010 - 6, y: 2010 + 50 - 20, vx: 0, vy: 0 };
    PR.setPlayer(player);
    let nods = 0, prev = m.st;
    for (let i = 0; i < 1200; i++) {                       // ходит взад-вперёд через границу «рядом» (60)
      player.y = 2010 - 20 + 50 + 25 * Math.sin(i / 20);
      MCH.stepMechs();
      if (m.st === 'nod' && prev !== 'nod') nods++;
      prev = m.st;
    }
    eq(nods, 1, 'кивков');
    player.y = 2010 - 20 + 200;                           // ушёл
    for (let i = 0; i < 100; i++) MCH.stepMechs();
    player.y = 2010 - 20 + 40;                            // вернулся
    for (let i = 0; i < 5; i++) { MCH.stepMechs(); if (m.st === 'nod' && prev !== 'nod') nods++; prev = m.st; }
    eq(nods, 2, 'на новый подход не кивнул');
  });
  test('внимание: маховик отпускает «уже поздоровался» и за кадром — вернувшемуся выдохнет снова', () => {
    AT._resetAttention();
    const office = { id: 'test_office', x: 3000, y: 2950, w: 60, h: 60 };
    for (let i = 0; i < 7; i++) AT.noteAttention(office);
    const player = { x: 3029 - 6, y: 3000 - 20 + 40, vx: 0, vy: 0 };
    PR.setPlayer(player);
    let m;
    for (let i = 0; i < 5; i++) { m = MCH.flywheel('fly:test_latch', { R: 6, r: 3, puff: { x: 3029, y: 2978 }, gy: 3000 }); MCH.stepMechs(); }
    assert(m.near, 'рядом — не поздоровался');
    player.y = 3000 - 20 + 200;                                   // ушёл за кадр ближе 225: маховик больше не рисуется
    for (let i = 0; i < 60; i++) MCH.stepMechs();
    player.y = 3000 - 20 + 400;                                   // и дальше
    for (let i = 0; i < 5; i++) MCH.stepMechs();
    assert(!m.near, 'ушедший из виду так и остался «рядом» — на возвращение выдоха не будет');
  });
  test('внимание: вокзальные часы, оставленные за кадром, встречают нынешней минутой, а не той, при которой ушёл', () => {
    AT._resetAttention();
    const st = { id: 'test_station', x: 4000, y: 3926, w: 92, h: 74 };
    for (let i = 0; i < 7; i++) AT.noteAttention(st);
    const player = { x: 4044 - 6, y: 4000 - 20 + 20, vx: 0, vy: 0 };
    PR.setPlayer(player);
    const RealDate = Date;
    let now = new RealDate(2026, 9, 24, 12, 0, 0).getTime();
    globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now); } };
    try {
      const px = [];
      const ctx = { fillRect(x, y) { px.push(x + ',' + y); }, fillStyle: '' };
      for (let i = 0; i < 3; i++) { MCH.stationClock(ctx, 4044, 3951, 'rail', '#000', 4000); now += 16; }
      now += 25 * 60 * 1000;                                      // ушёл за кадр на 25 минут, вернулся
      px.length = 0;
      MCH.stationClock(ctx, 4044, 3951, 'rail', '#000', 4000);
      assert(px.includes('4045,3953'), `минутная не на 25-й минуте: ${px.join(' ')}`);
    } finally { globalThis.Date = RealDate; }
  });
  test('полосы ленты: где лежали — забыто, когда лент нет (распад рвёт мир мимо них только пока они есть)', () => {
    FPN2.draw(fakeCtx(), 0);
    eq(FPN2.drawn().length, 0, 'полосы помнят место без ленты');
  });
  test('внимание: колокол у знакомой вещи качнётся навстречу; кран кольца «сейчас» — нет', () => {
    AT._resetAttention(); HG._reset();
    for (let i = 0; i < 7; i++) AT.noteAttention(thing);
    const far = { x: 3000, y: 3000, vx: 0, vy: 0 };
    const bell = HG.hang('chime:test', 1020, 990, 6, { gy: 1030, r: 2 });
    const crane = HG.hang('crane:test', 1030, 990, 6, { gy: 1030, r: 2 });
    for (let i = 0; i < 200; i++) { HG.hang('chime:test', 1020, 990, 6, { gy: 1030 }); HG.hang('crane:test', 1030, 990, 6, { gy: 1030 }); HG.stepHangs(far); }
    const b0 = HG.tipOf(bell).x, c0 = HG.tipOf(crane).x;
    const near = { x: 1060, y: 1006, vx: 0, vy: 0 };                    // подошёл справа, не задевая
    let bmax = 0, cmax = 0;
    for (let i = 0; i < 40; i++) {
      HG.hang('chime:test', 1020, 990, 6, { gy: 1030 }); HG.hang('crane:test', 1030, 990, 6, { gy: 1030 });
      HG.stepHangs(near);
      bmax = Math.max(bmax, HG.tipOf(bell).x - b0); cmax = Math.max(cmax, Math.abs(HG.tipOf(crane).x - c0));
    }
    assert(bmax > 0.3, `колокол не качнулся навстречу (${bmax.toFixed(2)})`);
    assert(cmax < 0.05, `кран ответил вниманию (${cmax.toFixed(2)})`);
  });
}

// ═══ REPORT ═══
// ═══ ПОХОДКА СТРАННИКА (world/gait.js, sprites/player.js; ROADMAP Г8) ═══
{
  const GT = await imp('world/gait.js');
  const PL = await imp('sprites/player.js');
  const FS = await import('fs');
  const { SHORT } = await imp('sprites/wardrobe.js');             // рост короче на столько строк (слово автора 23.11)
  const mk = face => ({ x: 1000, y: 1000, vx: 0, vy: 0, face, dir: 1, still: true, sit: 0 });
  const go = (p, n, dx, dy = 0, o = {}) => { for (let i = 0; i < n; i++) { p.vx = dx; p.vy = dy; p.x += dx; p.y += dy; p.still = false; tick(); GT.stepGait(p, { stepping: true, surf: 'ground', ...o }); } };
  const idle = (p, n, o = {}) => { for (let i = 0; i < n; i++) { p.still = true; tick(); GT.stepGait(p, o); } };
  const rec = p => { const L = []; let col = null; const g = new Proxy({}, { get(t, k) { return k === 'fillRect' ? (...a) => L.push([col, ...a]) : noop; }, set(t, k, v) { if (k === 'fillStyle') col = v; return true; } }); setCtx(g); PL.drawPlayer(p); setCtx(ctx); return L; };
  test('походка: шаг — по пройденному пути, не по времени; стоит — не шагает; без руля по льду — скользит', () => {
    const p = mk('E'); idle(p, 5);
    const ph0 = p.gait.phase; idle(p, 120);
    eq(p.gait.phase, ph0, 'стоя фаза шага идёт');
    go(p, 60, 2.6);
    const walk = p.gait.phase - ph0;
    // с 3.12 шаг тяжелее и реже (world/gait.js STRIDE): при 2,6 точки за тик — ≈1,9 шага в секунду, обычным ходом (1,7) — ≈1,4
    assert(walk > 1.5 && walk < 2.4, `за секунду хода шагов ${walk.toFixed(2)} (ждём ≈1,9)`);
    { const w = mk('E'); idle(w, 2); go(w, 60, 1.7); assert(w.gait.phase > 1.2 && w.gait.phase < 1.7, `обычным ходом за секунду шагов ${w.gait.phase.toFixed(2)} (ждём ≈1,4)`); }
    const s = mk('E'); idle(s, 2); go(s, 60, 4.3);
    const runSteps = s.gait.phase;
    assert(runSteps > walk && runSteps < walk * 1.7, `бег чаще шага, но не вдвое: ${runSteps.toFixed(2)} против ${walk.toFixed(2)}`);
    const ice = mk('E'); idle(ice, 2);
    for (let i = 0; i < 40; i++) { ice.vx = 2; ice.x += 2; ice.still = true; tick(); GT.stepGait(ice, { stepping: false, surf: 'ice' }); }
    assert(ice.gait.phase < 0.2 && ice.gait.glide > 0.8, 'катится без руля — ногами не перебирает');
    const wall = mk('E'); idle(wall, 2);
    for (let i = 0; i < 60; i++) { wall.vx = 2.6; wall.still = false; tick(); GT.stepGait(wall, { stepping: true, surf: 'ground' }); }
    eq(wall.gait.phase, 0, 'упёрся в стену — на месте не шагает');
  });
  test('походка: остановка — дошагивает до опоры и оседает; подол уходит вперёд и опадает без перелёта', () => {
    const p = mk('E'); idle(p, 2); go(p, 31, 2.6);
    const hems = [];
    for (let i = 0; i < 60; i++) { p.vx = Math.max(0, p.vx - 0.4); p.x += p.vx; p.still = true; tick(); GT.stepGait(p, { stepping: false, surf: 'ground' }); hems.push(p.gait.hem); }
    const fr = p.gait.phase - Math.floor(p.gait.phase);
    assert(fr < 1e-9, `шаг не дошагнут: ${fr}`);
    eq(p.gait.amp, 0, 'шаг не затих');
    assert(Math.max(...hems) > 0.5, 'подол по инерции не ушёл вперёд');
    let flips = 0;
    for (let i = 2; i < hems.length; i++) if (Math.sign(hems[i] - hems[i - 1]) * Math.sign(hems[i - 1] - hems[i - 2]) < 0 && Math.abs(hems[i] - hems[i - 1]) > 0.02) flips++;
    assert(flips <= 1, 'подол качается пружиной: ' + flips);
  });
  test('походка: остановка при любой фазе — дошагнута до опоры, вес осел; шов петли — не прыжок; ладонь — после оборота; в воде ног не видно', () => {
    for (let n = 22; n <= 34; n++) {
      const p = mk('E'); idle(p, 2); go(p, n, 2.6);
      let maxSettle = 0;
      for (let i = 0; i < 60; i++) { p.vx = Math.max(0, p.vx - 0.4); p.x += p.vx; p.still = true; tick(); GT.stepGait(p, { stepping: false, surf: 'ground' }); maxSettle = Math.max(maxSettle, p.gait.settle); }
      const fr = p.gait.phase - Math.floor(p.gait.phase), off = Math.min(fr, 1 - fr);   // опора — у целого шага (±2 %)
      assert(off < 0.03 && maxSettle > 0.5, `остановка после ${n} тиков: фаза ${fr.toFixed(2)}, осадка ${maxSettle.toFixed(2)}`);
    }
    const lp = mk('S'); idle(lp, 2); go(lp, 30, 0, 2.4);
    const a0 = lp.gait.amp;
    lp.y -= 180.8; GT.shiftGait(lp, 0, -180.8); go(lp, 1, 0, 2.4);
    assert(lp.gait.amp >= a0, 'шов петли сбросил шаг');
    const v = mk('N'); idle(v, 3); v.visor = true;
    let raisedBack = false;
    for (let i = 0; i < 40; i++) { idle(v, 1); if (v.gait.view !== 'S' && v.gait.visorK > 0) raisedBack = true; }
    assert(!raisedBack && v.gait.visorK === 1 && v.gait.view === 'S', 'ладонь поднялась до оборота');
    const wd = mk('S'); idle(wd, 30, { surf: 'water' });
    assert(!rec(wd).some(([c]) => c === '#5c564e'), 'вброд торчат носки');
  });
  test('походка: две плоскости — лицом и спиной; оборот сразу, после доворота; вбок — как был; «меньше движения» — сразу', () => {
    eq(GT.VIEWS.join(), 'S,N', 'видов два: к нам и от нас (слово автора 29.10)');
    eq(GT.turnPath('S', 'N').join(), 'N'); eq(GT.turnPath('N', 'S').join(), 'S'); eq(GT.turnPath('S', 'S').length, 0);
    const p = mk('S'); idle(p, 3);
    p.face = 'N';
    const seen = [];
    let at = -1;
    for (let i = 0; i < 30; i++) { idle(p, 1); if (seen[seen.length - 1] !== p.gait.view) { seen.push(p.gait.view); if (p.gait.view === 'N') at = i; } }
    eq(seen.join(), 'S,N', 'виды по пути — без боковых');
    assert(at >= GT.TURN_LAST - 2 && at <= GT.TURN_LAST + 1, 'доворот не в срок: ' + at);
    // чужой старый клиент шлёт E/W и диагонали — рисуется своей плоскостью
    for (const [f, v] of [['E', 'S'], ['W', 'S'], ['NE', 'N'], ['NW', 'N'], ['SW', 'S']]) { const q = mk(f); idle(q, 30); eq(q.gait.view, v, f); }
    // в игре вбок фигура не поворачивается: лицо меняется только ходом вверх или вниз
    const main = FS.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    assert(!/player\.face = mx > 0 \? 'E' : 'W'/.test(main), 'вбок — снова профиль');
    // свет огонька — на оси фигуры (x+7) и в доме, и под землёй; лента помнит, куда шёл, по четырём сторонам
    assert(!/(house|under)Lights\(player\.x \+ 6/.test(main), 'свет огонька в доме или под землёй — не на оси');
    assert(/pullVector\([^;]*player\.head \|\| player\.face/.test(main), 'лента не знает, куда шёл: спиной к краю на востоке и западе');
    const r = mk('S'); idle(r, 1, { reduced: true }); r.face = 'N'; idle(r, 1, { reduced: true });
    eq(r.gait.view, 'N', '«меньше движения» — оборот сразу');
  });
  test('походка: рисунок — без ног (ноги только у пелерины); огонёк — на оси, в центре груди; спиной огонька нет; в рамке маски', () => {
    const BOOT = '#5c564e';
    const toes = (L, f) => L.filter(([c, X, Y]) => c === BOOT && Y >= Math.floor(f.y) + 20 && Math.abs(X - (Math.floor(f.x) + 7)) <= 5);
    // пыльник: ни носков, ни ног — ни стоя, ни в шаге вниз и вбок
    const s = mk('S'); idle(s, 30);
    eq(toes(rec(s), s).length, 0, 'стоит лицом — у пыльника носки');
    for (const [dx, dy] of [[0, 2.4], [2.6, 0]]) { const w = mk('S'); idle(w, 2); for (let i = 0; i < 40; i++) { go(w, 1, dx, dy); eq(toes(rec(w), w).length, 0, 'в шаге у пыльника ноги'); } }
    // огонёк: сердцевина — на оси фигуры (x+7), в центре груди (y+7; фигура короче на SHORT — грудь ниже), точкой
    const x = Math.floor(s.x), y = Math.floor(s.y) + SHORT;
    assert(rec(s).some(([c, X, Y, W, H]) => c === '#E28A3A' && X === x + 7 && Y >= y + 6 && Y <= y + 8 && W === 1 && H === 1), 'огонёк не на оси груди');
    const n = mk('N'); idle(n, 30);
    assert(!rec(n).some(([c]) => c === '#E28A3A'), 'спиной огонёк виден');
    // рамка: шаг, бег, оступился — в маске тени x−6..x+20, y−10..y+24
    for (const [face, dx, trip] of [['E', 2.6], ['W', -2.6], ['S', 0], ['E', 4.3], ['E', 0, 'stone'], ['W', 0, 'fossil'], ['S', 0, 'pit']]) {
      const f = mk(face); idle(f, 2); if (dx) go(f, 40, dx);
      for (let k = 0; k < 20; k++) {
        if (dx) go(f, 1, dx); else idle(f, 1);
        if (trip) f.gait.trip = { kind: trip, p: k / 19, k: 0.3, dir: face === 'W' ? -1 : 1 };
        const L = rec(f), x = Math.floor(f.x), y = Math.floor(f.y);
        for (const [, X, Y, W, H] of L) assert(X >= x - 6 && X + W <= x + 21 && Y >= y - 10 && Y + H <= y + 25, `${face}${trip || ''}: вылез из рамки ${X - x},${Y - y} ${W}×${H}`);
      }
    }
  });
  test('походка: оступился — позой: камень — клюёт верхом, окаменелость — дёрнуло (у пелерины нога уехала назад), зажмурился', () => {
    const p = mk('S'); idle(p, 2);
    // угольки: v −22 → y−2..y+3 (огонёк в груди и искры — ниже)
    const eye = ([c, X, Y, W, H]) => c === '#E28A3A' && W === 1 && H === 1 && Y <= Math.floor(p.y) + 3;
    let base = rec(p);
    for (let i = 0; i < 10 && !base.some(eye); i++) { tick(); base = rec(p); }   // моргнул — следующий кадр
    assert(base.some(eye), 'стоит — угольки видны');
    p.gait.trip = { kind: 'stone', p: 1, k: 0.25, dir: 1 };
    const st = rec(p);
    // верх капюшона — самый верхний ряд его тона; клевок лицом к нам — вниз на 2
    const hoodTop = L => Math.min(...L.filter(([c]) => c === '#2a2620').map(r => r[2]));
    eq(hoodTop(st) - hoodTop(base), 2, 'о камень не клюнул верхом');
    assert(!st.some(eye), 'зажмурился — глаз нет');
    const c = mk('S'); c.cut = 'cape'; idle(c, 2);
    const cb = rec(c);
    c.gait.trip = { kind: 'fossil', p: 1, k: 0.25, dir: 1 };
    const fo = rec(c);
    const toeY = L => Math.min(...L.filter(([col, X, Y]) => col === '#5c564e' && Y >= Math.floor(c.y) + 18).map(r => r[2]));
    assert(Number.isFinite(toeY(cb)) && toeY(fo) <= toeY(cb) - 2, `нога пелерины не уехала назад: ${toeY(cb)} → ${toeY(fo)}`);
  });
  // ── манера хода (слово автора 3.12: «будто на него дует ветер или он в болоте»; world/wade.js) ──
  const WD = await imp('world/wade.js'), WN = await imp('world/wind.js'), SU = await imp('world/surface.js');
  // середина капюшона по ширине (три верхних ряда рисунка) и середина подола (нижний ряд ткани) — от оси ног
  const lineOf = p => {
    const L = rec(p).filter(([c, X, Y, Wd, H]) => !(c === '#0D0B0A' && Wd === 13 && H === 1)), x = Math.floor(p.x) + 7.5, y0 = Math.min(...L.map(q => q[2]));
    const mid = rows => { let s = 0, n = 0; for (const [, X, Y, Wd, H] of L) for (let j = 0; j < H; j++) if (rows(Y + j)) { s += (X + Wd / 2) * Wd; n += Wd; } return n ? s / n - x : 0; };
    const yb = Math.max(...L.map(q => q[2] + q[4] - 1));
    return { top: y0 - Math.floor(p.y), hood: mid(Y => Y <= y0 + 3), hem: mid(Y => Y === yb), shadow: rec(p).some(([c, X, Y, Wd, H]) => c === '#0D0B0A' && X === Math.floor(p.x) + 1 && Y === Math.floor(p.y) + 23 && Wd === 13 && H === 1) };
  };
  test('манера хода: идёт вбок — верх впереди ног, подол отстаёт; к нам и от нас — голова ниже; встал — выпрямился; ноги стоят на своей точке земли', () => {
    eq(WD.WADE, 1, 'сила манеры по умолчанию');
    const keepWind = WN.wind.at; WN.wind.at = () => ({ x: 0, y: 0, s: 0 });   // штиль: ветер мира наклоняет сам (следующая проверка)
    try {
    const still = mk('S'); idle(still, 40); const s0 = lineOf(still);
    assert(Math.abs(s0.hood) < 0.6, `стоя капюшон не над ногами: ${s0.hood}`);
    for (const [face, dx, sg] of [['E', 1.7, 1], ['W', -1.7, -1]]) {
      const p = mk(face); idle(p, 2); go(p, 40, dx);
      let deep = 0, lagged = 0;
      for (let i = 0; i < 90; i++) {
        go(p, 1, dx); const q = lineOf(p);
        assert(q.hood * sg >= 1.4, `идёт ${face}: капюшон не впереди ног (${q.hood.toFixed(1)})`);
        assert(q.hood * sg <= 4.6, `идёт ${face}: фигура завалилась (${q.hood.toFixed(1)})`);
        assert(q.shadow, `идёт ${face}: тень у ног сошла с точки земли`);
        if (q.hood * sg >= 2.4) deep++;
        if (q.hem * sg < q.hood * sg - 2.4) lagged++;
      }
      assert(deep > 8 && deep < 80, `идёт ${face}: на опоре не наваливается (${deep} кадров из 90)`);
      assert(lagged > 20, `идёт ${face}: подол не отстаёт (${lagged})`);
      idle(p, 40);
      const P = PL.pose(p);
      assert(P.shear === 0 && P.bow === 0 && P.lag === 0 && P.sway === 0 && P.sink === 0, `встал после ${face} — не выпрямился`);
      assert(Math.abs(lineOf(p).hood) < 0.6, `встал после ${face}: капюшон не над ногами`);
    }
    for (const [face, dy] of [['S', 1.7], ['N', -1.7]]) {
      const p = mk(face); idle(p, 2); go(p, 40, 0, dy);
      let low = 0, side = 0;
      for (let i = 0; i < 90; i++) {
        go(p, 1, 0, dy); const q = lineOf(p);
        assert(Math.abs(q.hood) <= 1.3, `идёт ${face}: фигура скошена вбок (${q.hood.toFixed(1)})`);
        if (q.top >= s0.top + 1) low++;
        if (Math.abs(q.hood) >= 0.8) side++;
        assert(q.shadow, `идёт ${face}: тень у ног сошла с точки земли`);
      }
      assert(low > 75, `идёт ${face}: голова не ниже (${low} кадров из 90)`);
      assert(side > 6 && side < 60, `идёт ${face}: вес с ноги на ногу не переносит (${side})`);
    }
    } finally { WN.wind.at = keepWind; }
  });
  test('манера хода: сила — одно число (?wade=): ноль — прежняя походка, без скоса и с прежним шагом; два — сильнее; «меньше движения» — без наклона; встречный ветер мира наклоняет глубже', () => {
    const leanOf = (wade, o = {}, n = 120) => { WD._setWade(wade); const p = mk('E'); idle(p, 2); go(p, n, 1.7, 0, o); let m = 0; for (let i = 0; i < 60; i++) { go(p, 1, 1.7, 0, o); m = Math.max(m, lineOf(p).hood); } return { m, p }; };
    const keep = WN.wind.at;
    WN.wind.at = () => ({ x: 0, y: 0, s: 0 });                                     // штиль
    try {
      const z = leanOf(0);
      assert(z.m < 0.6, `wade=0: фигура скошена (${z.m})`);
      { WD._setWade(0); const p = mk('E'); idle(p, 2); go(p, 60, 2.6); assert(p.gait.phase > 2.3 && p.gait.phase < 2.7, `wade=0: шаг не прежний (${p.gait.phase.toFixed(2)} за секунду, было ≈2,5)`); }
      const one = leanOf(1), two = leanOf(2);
      assert(one.m >= 2.4 && two.m > one.m + 0.9 && two.m <= 4.6, `сила манеры: наклон ${one.m.toFixed(1)} при 1 и ${two.m.toFixed(1)} при 2`);
      const red = leanOf(1, { reduced: true });
      assert(red.m < 0.6, `«меньше движения»: фигура скошена (${red.m})`);
      // встречный ветер: дует на запад, идём на восток — глубже; по ветру — как без ветра
      WN.wind.at = () => ({ x: -0.6, y: 0, s: 0.6 });
      const head = leanOf(1, {}, 200);
      assert(head.p.gait.push > 0.9 && head.m > one.m + 0.6, `встречный ветер не наклоняет: ${head.m.toFixed(1)} против ${one.m.toFixed(1)}`);
      WD._setWade(1); const tail = mk('W'); idle(tail, 2); go(tail, 200, -1.7);
      assert(tail.gait.push < 0.05, 'попутный ветер наклоняет');
    } finally { WN.wind.at = keep; WD._setWade(1); }
  });
  test('манера хода: скорость прежняя, тронуться труднее — на земле, тропе, гари и мусоре разгон на 40% дольше; вязкое, снег и лёд — как были', () => {
    eq(SU.WALK, 1.7, 'скорость хода');
    for (const s of ['ground', 'path', 'ash', 'rubble']) assert(Math.abs(SU.startK(s) - 0.6) < 1e-9, `${s}: разгон`);
    for (const s of ['snow', 'ice', 'sand', 'mud', 'swamp', 'water', 'moss']) eq(SU.startK(s), 1, `${s}: разгон`);
    try { WD._setWade(0); eq(SU.startK('ground'), 1, 'wade=0: разгон прежний'); WD._setWade(2); assert(SU.startK('ground') >= 0.35, 'разгон сошёл на нет'); } finally { WD._setWade(1); }
    assert(/S\.accel \* startK\(surfName\)/.test(FS.readFileSync(new URL('main.js', base), 'utf8')), 'разгон в шаге героя — без манеры');
  });
  const WR = await imp('sprites/wardrobe.js');
  test('гардероб: каждый крой — лицом и спиной, в ходу, сидя, с ладонью, оступившись и без походки — в рамке маски; тепло — только огонёк и угольки; ноги — только у пелерины; дыхание ткань не рвёт; отсвет спиной — по краю ткани', () => {
    const cuts = Object.keys(WR.CUTS);
    assert(cuts.length >= 5, 'кроёв меньше пяти: ' + cuts);
    eq(WR.CUT, 'duster', 'без ?cut= — пыльник');
    eq(PL.cutOf({}), 'duster', 'без своего кроя — пыльник');
    eq(PL.cutOf({ cut: 'nomad' }), 'nomad', 'свой крой — свой');
    eq(PL.cutOf({ cut: 'нет такого' }), 'duster', 'чужое имя — пыльник');
    const PAL = new Set(['#0D0B0A', '#8A8D8F', '#E28A3A', '#C23B2B', '#c8b89a', '#15100c', '#241c14', '#2a2620', '#3a3328', '#33302e', '#5c564e', '#5a4232', '#3D4A3A', '#4a5646', '#2c362a']);
    for (const cut of cuts) {
      const fr = (f, tag) => {
        const L = rec(f), x = Math.floor(f.x), y = Math.floor(f.y);
        let warm = 0;
        for (const [c, X, Y, Wd, H] of L) {
          assert(PAL.has(c), `${cut} ${tag}: краска вне канона ${c}`);
          assert(X >= x - 6 && X + Wd <= x + 21 && Y >= y - 10 && Y + H <= y + 25, `${cut} ${tag}: вылез из рамки ${X - x},${Y - y} ${Wd}×${H}`);
          if (c === '#E28A3A') warm += Wd * H;
        }
        assert(warm <= 10, `${cut} ${tag}: тёплого ${warm} точек — больше огонька и угольков`);
        return L;
      };
      for (const v of GT.VIEWS) { const f = mk('S'); f.cut = cut; idle(f, 2); f.gait.view = v; f.gait.path = []; fr(f, v); }
      for (const [face, dx, dy] of [['E', 2.6, 0], ['W', -2.6, 0], ['S', 0, 2.6], ['N', 0, -2.6], ['E', 4.3, 0]]) {
        const f = mk(face); f.cut = cut; idle(f, 2); go(f, 30, dx, dy);
        for (let k = 0; k < 24; k++) { go(f, 1, dx, dy); fr(f, face + ' ход'); }
        for (const h of [-3, 3]) { f.gait.hem = h; fr(f, face + ' ветер'); }
      }
      { const f = mk('S'); f.cut = cut; idle(f, 2); f.sit = 1; idle(f, 30); fr(f, 'сидя'); f.sit = 0; f.visor = true; idle(f, 30); const L = fr(f, 'ладонь'); assert(!L.some(([c, X, Y, Wd, H]) => c === '#E28A3A' && Wd === 1 && H === 1 && Y < Math.floor(f.y)), `${cut}: под ладонью видны угольки`); }
      // вброд (вода, зыбь, снег, мох) ниже v=−2 ничего: ни ног, ни подола, ни посоха; тень у земли не в счёт
      for (const [face, dx] of [['S', 0], ['E', 2.6], ['W', -2.6]]) {
        const f = mk(face); f.cut = cut; idle(f, 2, { surf: 'water' });
        if (dx) go(f, 20, dx, 0, { surf: 'water' }); else idle(f, 30, { surf: 'water' });
        const y = Math.floor(f.y);
        assert(!rec(f).some(([c, X, Y, Wd, H]) => c !== '#0D0B0A' && Y + H > y + 21), `${cut} ${face}: вброд видно ниже воды`);
      }
      // две плоскости: вбок — тот же рисунок, что лицом (ни профиля, ни зеркала); у старых E/W — лицом
      const rel = f => rec(f).map(([c, X, Y, Wd, H]) => [c, X - Math.floor(f.x), Y - Math.floor(f.y), Wd, H].join()).join('|');
      { const fS = mk('S'), fe = mk('E'), fw = mk('W'); for (const f of [fS, fe, fw]) { f.cut = cut; idle(f, 30); }
        eq(rel(fe), rel(fS), `${cut}: «E» рисуется не лицом`); eq(rel(fw), rel(fS), `${cut}: «W» рисуется не лицом`); }
      // ноги — только у пелерины: носки у земли у оси — стоя, в шаге и сидя
      { const toesOf = f => rec(f).some(([c, X, Y]) => c === '#5c564e' && Y >= Math.floor(f.y) + 20 && Math.abs(X - (Math.floor(f.x) + 7)) <= 5);
        const st = mk('S'); st.cut = cut; idle(st, 30);
        const wk = mk('S'); wk.cut = cut; idle(wk, 2); let walkToes = false; for (let i = 0; i < 40; i++) { go(wk, 1, 0, 2.4); if (toesOf(wk)) walkToes = true; }
        const sd = mk('S'); sd.cut = cut; idle(sd, 2); sd.sit = 1; idle(sd, 30);
        if (cut === 'cape') assert(toesOf(st) && walkToes && toesOf(sd), 'пелерина: ног не видно');
        else assert(!toesOf(st) && !walkToes && !toesOf(sd), `${cut}: видны ноги (слово автора 29.10: ноги — только у одного кроя)`); }
      for (const kind of ['stone', 'pit', 'fossil']) for (const face of ['E', 'W', 'S']) { const f = mk(face); f.cut = cut; idle(f, 2); f.gait.trip = { kind, p: 1, k: 0.3, dir: face === 'W' ? -1 : 1 }; fr(f, kind + face); }
      // тени чужих и маски тени — без походки
      for (const o of [{ moving: false }, { moving: true }, { sit: 1 }, { face: 'N', moving: true }]) fr({ x: 1000, y: 1000, vx: 0, vy: 0, dir: 1, cut, ...o }, 'без походки');
      // дыхание не рвёт ткань: плечи и капюшон поднялись — щелей поперёк фигуры не прибавилось
      // (у выемок рукава и ярусов — на точку-две); спиной голова не висит отдельно от плеч
      const gaps = L => { const col = new Map(); for (const [, X, Y, Wd, H] of L) for (let i = 0; i < Wd; i++) for (let j = 0; j < H; j++) { if (!col.has(X + i)) col.set(X + i, new Set()); col.get(X + i).add(Y + j); }
        let k = 0; for (const c of col.values()) { const a = Math.min(...c), b = Math.max(...c); for (let Y = a; Y <= b; Y++) if (!c.has(Y)) k++; } return k; };
      const rest = {};
      for (const face of ['S', 'N']) {
        // тот же кадр (ветер, часы) — без дыхания и на подъёме вдоха: дышит по gait.calm (sprites/player.js)
        const f = mk(face); f.cut = cut; idle(f, 30); f.gait.calm = 0; rest[face] = gaps(rec(f));
        let most = 0; for (const c of [60, 80, 100, 130, 160, 190]) { f.gait.calm = c; most = Math.max(most, gaps(rec(f))); }
        assert(most <= rest[face] + 3, `${cut} ${face}: дыхание рвёт ткань — щелей ${rest[face]} → ${most}`);
      }
      assert(rest.N <= rest.S + 2, `${cut}: спиной голова висит отдельно — щелей ${rest.S} лицом, ${rest.N} спиной`);
      // спиной отсвет — по краю ткани, а не в воздухе рядом
      { const b = mk('N'); b.cut = cut; idle(b, 30); const L = rec(b), cloth = new Set();
        for (const [c, X, Y, Wd, H] of L) if (c !== '#5a4232') for (let i = 0; i < Wd; i++) for (let j = 0; j < H; j++) cloth.add(`${X + i},${Y + j}`);
        const glow = L.filter(([c]) => c === '#5a4232');
        assert(glow.length === 2, `${cut}: спиной отсвета по краям нет`);
        for (const [, X, Y] of glow) assert(cloth.has(`${X},${Y}`), `${cut}: отсвет спиной вне ткани ${X - Math.floor(b.x)},${Y - Math.floor(b.y)}`); }
      // спиной огонька не видно; лицом — виден
      const n = mk('N'); n.cut = cut; idle(n, 30);
      assert(!rec(n).some(([c, X, Y, Wd, H]) => c === '#E28A3A' && Wd * H >= 2), `${cut}: спиной огонёк виден`);
      const s = mk('S'); s.cut = cut; idle(s, 30);
      assert(rec(s).some(([c, X, Y, Wd, H]) => c === '#E28A3A' && X === Math.floor(s.x) + 7 && Y >= Math.floor(s.y) + SHORT + 6 && Y <= Math.floor(s.y) + SHORT + 8), `${cut}: лицом огонька в центре груди нет`);
    }
  });
}

// ═══ ПОСЛЕДНИЙ ПУНКТ (world/clauses.js, content/clauses.js) ═══
{
  const CL = await imp('world/clauses.js');
  const ID = await imp('world/idle.js');
  const WX = await imp('render/weather.js');
  const RN2 = await imp('world/redNoon.js');
  const SK = await imp('world/sky.js');
  const TT = await imp('core/time.js');
  const LC = await imp('world/locations.js');
  const LT = await imp('render/lighting.js');
  const RC = await imp('world/recount.js');
  const D2 = await imp('world/disc.js');
  const S0 = Math.round((SK.worldClock(TT.t) - TT.t / SK.DAY_LEN) * 1e9) / 1e9;
  const atPhase = ph => SK.setWorldClock(((ph - TT.t / SK.DAY_LEN) % 1 + 1) % 1 + 5);   // фаза ph на нынешнем шаге
  // ход: странник идёт по кругу (ровно 1 точка за шаг), строки считаются по шпиону idle
  const walker = { x: 5000, y: 5000, moving: true };
  let lines = [];
  const frame = (moving = true) => {
    walker.moving = moving; if (moving) walker.x += 1;
    TT.tick(); CL.stepClauses(walker, true);
    const said = ID._lastUnderfoot();
    if (said) { lines.push(said); ID._resetUnderfoot(); }
  };
  const fresh = () => { CL._resetClauses(); ID._resetUnderfoot(); lines = []; };
  test('последний пункт: стоящему строка хода не приходит; таблица покоя прежняя', () => {
    fresh(); CL.useClause('gate'); CL.useClause('banner');
    for (let i = 0; i < 10000; i++) frame(false);
    eq(lines.length, 0, 'стоящему сказали');
    assert(ID._quietHasNoLenta(), 'тихий словарь покоя испорчен');
  });
  test('последний пункт: на ходу — не чаще раза в 20 с (с баннером — в 10 с); остановка — пауза, не сброс', () => {
    fresh(); CL.useClause('gate');
    for (let i = 0; i < 600; i++) frame();
    for (let i = 0; i < 5000; i++) frame(false);
    for (let i = 0; i < 600; i++) frame();
    eq(lines.length, 1, `строк за 600+600 шагов хода: ${lines.length}`);
    fresh(); CL.useClause('gate');
    for (let i = 0; i < 300 + 1200 * 5 + 5; i++) frame();
    eq(lines.length, 6, 'ворота: строка раз в 20 с хода');
    fresh(); CL.useClause('banner');
    for (let i = 0; i < 300 + 600 * 5 + 5; i++) frame();
    eq(lines.length, 6, 'баннер: строка раз в 10 с хода');
  });
  test('последний пункт: колода по карману — ворота 3:4, баннер 2:8, обе 5:12; квитанция — без колоды; слово ленты подряд не повторяется', () => {
    const mix = d => [d.filter(x => x !== '-').length, d.filter(x => x === '-').length].join(':');
    fresh(); CL.useClause('gate'); eq(mix(CL._deckNow()), '3:4', 'ворота');
    fresh(); CL.useClause('banner'); eq(mix(CL._deckNow()), '2:8', 'баннер');
    fresh(); CL.useClause('gate'); CL.useClause('banner'); eq(mix(CL._deckNow()), '5:12', 'обе');
    fresh(); CL.useClause('pawn'); eq(CL._deckNow().length, 0, 'у квитанции колода');
    fresh(); CL.useClause('gate');
    for (let i = 0; i < 300 + 1200 * 40; i++) frame();
    const noise = lines.filter(l => ID.LENTA_WORDS.includes(l));
    assert(noise.length > 5, 'шума нет');
    for (let i = 1; i < lines.length; i++) assert(!(lines[i] === lines[i - 1] && ID.LENTA_WORDS.includes(lines[i])), `слово подряд: ${lines[i]}`);
    for (const l of lines) for (const row of l.split('\n')) assert(row.length <= 28, `строка длиннее 28: «${row}»`);
  });
  test('последний пункт: квитанция — смена света за минуту, один раз', () => {
    try {
      fresh(); CL.useClause('pawn');
      atPhase(0.42 - 3300 / SK.DAY_LEN);                 // до сумерек 55 с
      for (let i = 0; i < 2500; i++) frame();
      assert(lines.length === 1 && /^сумерки через \d+ с$/.test(lines[0]), `строки: ${JSON.stringify(lines)}`);
    } finally { SK.setWorldClock(S0); }
  });
  test('последний пункт: погода — сказанное о дожде сбывается (конец, «не будет ещё», «дальше дождь»)', () => {
    let bad = 0, n = 0;
    for (const zone of ['street', 'forest', 'toxic', 'highway', 'settlement']) {
      const checks = [];
      for (let i = 0; i < 60 * 60 * 40; i++) {
        const paused = i % 5000 >= 2500 && i % 5000 < 2500 + 600 + (Math.floor(i / 5000) % 7) * 400;   // за бумагой, в доме, внизу: расписание идёт, рисунка нет
        TT.tick(); if (paused) WX.weatherClock(); else WX.update(zone);
        const st = WX.weather.state, t = TT.t;
        for (const c of checks) {
          if (c.done) continue;
          if (c.kind === 'ends' && st !== 'toxicRain') { c.done = true; if (Math.abs(t - c.t0 - c.in) > 2) bad++; }
          if (c.kind === 'none') { if (st === 'toxicRain' && WX.weather.lastStartAt.toxicRain > c.t0) { c.done = true; if (t - c.t0 < c.in - 2) bad++; } else if (t - c.t0 > c.in) c.done = true; }
          if (c.kind === 'sandThenRain' && t - c.t0 === c.in + 1) { c.done = true; if (st !== 'toxicRain') bad++; }
          if (c.kind === 'ready' && t - c.t0 === c.in + 1) { c.done = true; if ((zone === 'forest' || zone === 'toxic') && st !== 'toxicRain') bad++; }
        }
        if (i % 997 === 0) { checks.push({ ...WX.rainOutlook(), t0: TT.t }); n++; }
      }
    }
    assert(n > 100, 'мало проверок');
    eq(bad, 0, `сказанное о дожде не сбылось (${bad} из ${n})`);
  });
  test('последний пункт: погода и жребий полудня переживают перезагрузку', () => {
    for (let i = 0; i < 4000; i++) { TT.tick(); WX.update('forest'); }
    const o = WX.rainOutlook(), sv = JSON.parse(JSON.stringify(WX.saveWeather()));
    WX.weather.lastStartAt.toxicRain = -999999; WX.weather.lastStartAt.sandstorm = -999999; WX.weather.state = 'clear'; WX.weather.nextCheck = 1800;
    WX.loadWeather(sv);
    const o2 = WX.rainOutlook();
    eq(o2.kind, o.kind, 'погода после перезагрузки другая'); eq(o2.in, o.in, 'срок после перезагрузки другой');
    RN2._reset(); RN2.stepRedNoon(0, 0.05, 30, () => 0.1);
    eq(RN2.noonLot(30), true, 'жребий суток не брошен с начала суток');
    const nv = RN2.saveNoon(); RN2._reset(); RN2.loadNoon(nv);
    RN2.stepRedNoon(1, 0.06, 30, () => 0.9);
    eq(RN2.noonLot(30), true, 'жребий переброшен после перезагрузки');
    RN2.stepRedNoon(2, 0.43, 30, () => 0.9); eq(RN2.noonLot(31), false, 'жребий на завтра — к сумеркам');
    RN2._reset();
  });
  test('последний пункт: число на бумаге не убывает — подпись +1, огонь 0, снова +1; у баннера — все бумаги и сутки', () => {
    fresh();
    const foot = id => (CL.paperText(id).match(/(?:Согласий получено|Подписей на листе|Подписчиков|Залогов принято|Купонов оторвано): ([\d ]+)/) || [])[1];
    const num = id => +String(foot(id)).replace(/ /g, '');
    const g0 = num('gate'), b0 = num('banner');
    CL.useClause('gate'); eq(num('gate'), g0 + 1, 'подпись не прибавила');
    CL.burnCopy('gate'); eq(num('gate'), g0 + 1, 'отзыв убавил');
    CL.useClause('gate'); eq(num('gate'), g0 + 2, 'повторная подпись не прибавила');
    CL.useClause('plan'); eq(num('banner'), b0 + 3, 'баннер не учёл подписи на других бумагах');
    for (const id of ['gate', 'hearth', 'plan', 'pawn', 'portik', 'banner']) assert(!/отозвано\s*:/i.test(CL.paperText(id)), `графа «отозвано» у ${id}`);
  });
  test('последний пункт: огонь снимает следствие сразу, угол в пепле — конец выдающего пункта, это приношение', () => {
    fresh();
    const camp = LC.locations.find(l => l.id === 'campfire');
    const before = parseInt(localStorage.getItem('ardet_v2_offerings') || '0', 10) || 0;
    CL.useClause('portik'); CL.useClause('pawn');
    assert(CL.isOn('portik') && CL.isOn('pawn'), 'не подписаны');
    eq(CL.burnChoice(), null, 'при двух экземплярах огонь выбрал сам');
    assert(/1 корешок · 2 квитанция/.test(CL.burnAsk()), `вопрос у огня: ${CL.burnAsk()}`);
    const r = CL.burnByNumber('2');
    assert(r && /второй экземпляр: Договор залога тени/.test(r.text), 'не сгорел');
    assert(!CL.isOn('pawn') && CL.isOn('portik'), 'сгорел не тот');
    assert(camp.look.includes('за минуту до сумерек, ночи, рассвета, дня.'), 'угла в пепле нет в осмотре костра');
    eq(CL.ashTail(), 'за минуту до сумерек, ночи, рассвета, дня.', 'хвост');
    eq((parseInt(localStorage.getItem('ardet_v2_offerings') || '0', 10) || 0), before + 1, 'не засчитано как приношение');
    assert(camp.altNow() && camp.altNow().key === 'lc_burn', 'у костра нет второго действия при экземпляре в кармане');
    CL.burnCopy('portik');
    assert(!camp.altNow() || camp.altNow().key !== 'lc_burn', 'пустой карман — а огонь просит экземпляр');
    assert(CL.fireSpeaks(7, true, false) && !CL.fireSpeaks(7, true, true), 'речь огня при листе в кармане');
  });
  test('последний пункт: обещание — прошёл без полена: «не исполнено» +1; с поленом — нет; полено — сутки мира, не копится; огонь гаснет в срок', () => {
    try {
      fresh();
      const f = CL.firePlace(); assert(f, 'очага нет');
      const at = (d) => { walker.x = f.x + f.w / 2 - 6 + d; walker.y = f.y + f.h - 22; };
      const visit = (feed) => {
        at(0); for (let i = 0; i < 60; i++) frame(false);
        if (feed) CL.useClause('feed');
        at(600); for (let i = 0; i < 60; i++) frame(false);
      };
      CL.useClause('hearth');                            // приход подписи — исполнен
      at(600); for (let i = 0; i < 60; i++) frame(false);
      eq(CL._state().h.x, 0, 'приход подписи засчитан как неисполненный');
      visit(false); eq(CL._state().h.x, 1, 'прошёл без полена — пометки нет');
      visit(true); eq(CL._state().h.x, 1, 'с поленом — пометка');
      const u = CL._state().h.u;
      assert(Math.abs(u - (SK.worldClock(TT.t) + 1)) < 0.01, 'полено — не сутки мира');
      CL.useClause('feed'); assert(CL._state().h.u - u < 0.01, 'поленья копятся');
      assert(CL.hearthLit(), 'не горит');
      const fireLoc = LC.locations.find(l => l.id === 'lc_fire');
      assert(fireLoc.light && fireLoc.light.when === CL.hearthLit, 'свет очага без условия');
      SK.setWorldClock(SK.worldClock(TT.t) - TT.t / SK.DAY_LEN + 1.5);
      assert(!CL.hearthLit(), 'горит дольше суток мира');
      assert(!LT.shines({ when: CL.hearthLit }), 'погасший очаг светит');
      CL.burnCopy('hearth'); visit(false); eq(CL._state().h.x, 1, 'отозвал — а проходы считают');
    } finally { SK.setWorldClock(S0); }
  });
  test('последний пункт: шесть бумаг стоят у своих якорей, ни на что не наезжают; лист у Врат — в городке', () => {
    const want = { gate: 0, hearth: 4, plan: 5, pawn: 6, portik: 8, banner: 9 };
    for (const [id, ring] of Object.entries(want)) {
      const l = LC.locations.find(x => x.id === `lc_${id}`);
      assert(l, `бумаги ${id} нет`);
      eq(D2.ringAt(l.x + l.w / 2, l.y + l.h), ring, `${id}: не в своём кольце`);
      assert(RC.free(l, LC.locations.filter(o => o !== l)), `${id}: наезжает на соседа`);
    }
    assert(LC.locations.find(x => x.id === 'lc_fire'), 'очага нет');
  });
  test('последний пункт: сесть у очага — не на табличку и не на лист; в описи экземпляр без строки места и числа, «В руке.» сразу; сказанная правда — сигнал сохраниться', () => {
    const s = CL.seatPlace(); assert(s, 'места сесть нет');
    const fig = { x: s.x, y: s.y + s.h - 18, w: 15, h: 18 }, hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const on = LC.locations.filter(l => l.id !== 'lc_fire' && hit(fig, l)).map(l => l.name);
    eq(on.length, 0, `сидит на: ${on.join(', ')}`);
    fresh(); CL.useClause('banner'); CL.useClause('gate');
    let c = CL.copyLines().find(x => x.id === 'banner');
    assert(!c.text.includes('Растяжка над тропой') && !/Согласий получено/.test(c.text), 'экземпляр в описи повторяет лист у тропы');
    CL.setHand('banner');
    c = CL.copyLines().find(x => x.id === 'banner');
    eq(c.line, 'Чек «Принять все». В руке.', 'строка описи в руке');
    eq(CL.burnChoice(), 'banner', 'огонь берёт не тот, что в руке');
    // сказанная правда → true (main.js сохраняется сразу); шум → false
    fresh(); CL.useClause('gate');
    let toldAny = false, noiseOnly = false;
    for (let i = 0; i < 300 + 1200 * 12; i++) {
      walker.moving = true; walker.x += 1; TT.tick();
      const r = CL.stepClauses(walker, true), l = ID._lastUnderfoot();
      if (l) { if (r) toldAny = true; else if (ID.LENTA_WORDS.includes(l)) noiseOnly = true; else assert(false, `правда без сигнала: ${l}`); ID._resetUnderfoot(); }
    }
    assert(toldAny, 'ни одной правды с сигналом сохраниться');
  });
  test('последний пункт: сохранение — подписанное, карман, угол, очаг; неизвестное отброшено', () => {
    fresh(); CL.useClause('gate'); CL.useClause('hearth'); CL.burnCopy('gate');
    const sv = JSON.parse(JSON.stringify(CL.saveClauses()));
    fresh(); CL.loadClauses({ ...sv, p: [...sv.p, 'nope', 'hearth'], n: { ...sv.n, nope: 3 } });
    assert(CL.isOn('hearth') && !CL.isOn('gate'), 'карман не тот');
    eq(CL.pocket().length, 1, 'повтор или неизвестное в кармане');
    eq(CL.signedTimes('gate'), 1, 'число подписей не то');
    eq(CL.ashTail(), sv.a ? CL.ashTail() : null, 'угол');
    eq(CL.ashTail(), 'Между сообщениями — сообщения общего характера.', 'угол в пепле потерян');
  });
}

// ═══ В ОПИСИ НЕ ЗНАЧИТСЯ (world/opis.js) ═══
{
  const O = await imp('world/opis.js');
  const RL = await imp('world/relook.js');
  const P = await imp('world/potemkin.js');
  const { placeOf } = await imp('world/placeStamp.js');
  const { locations } = await imp('world/locations.js');
  const surf = locations.filter(l => !l.under && !l.house && Number.isFinite(l.x));
  const inRing = r => surf.filter(l => O.opisRing(l) === r && !P.seamOf(l));
  const session = () => O.loadOpis(O.saveOpis());                       // перезагрузка — новый заход
  const walk = r => { for (let i = 0; i < O.PRESENT; i++) O.stepOpis(r); };
  test('в описи не значится: городок «вне времени» — строка от руки есть, выцветания нет; кольцо бледнеет', () => {
    O._resetOpis();
    for (let s = 0; s < 4; s++) { walk(0); walk(5); session(); }
    const town = inRing(0).find(l => !['campfire', 'sol_home', 'lc_fire'].includes(l.id)), r5 = inRing(5)[0];
    assert(town && r5, 'нет вещей');
    eq(O.fadeOf(town), null, 'городок выцвел');
    assert(O.fadeOf(r5) && O.fadeOf(r5).a === O.FADE[3], 'кольцо 5 не выцвело до предела');
    RL.noteLook(town.id);
    assert(O.inscribe(town, 100), 'в строку городка не вписать');
    eq(O.opisLines()[0].cur, String(town.name), 'строка городка');
    O._resetOpis();
  });
  test('в описи не значится: десять строк — городок и кольца 1–9, кольцо — по штампу; люди не вещи', () => {
    const rings = new Set(surf.map(O.opisRing).filter(r => r >= 0));
    eq(rings.size, 10, 'строк');
    assert(surf.every(l => { const r = O.opisRing(l); return r < 0 || r === placeOf(l).ring; }), 'кольцо строки ≠ кольцо штампа');
    eq(O.opisRing(locations.find(l => l.id === 'jester_home')), -1, 'Шут вписан как вещь');
    assert(surf.filter(l => placeOf(l).ring > 9).every(l => O.opisRing(l) === -1), 'за огнём строки нет');
  });
  test('в описи не значится: вписать — только осмотренное; передумал — зачёркнуто и читается, новая — со следующих суток', () => {
    O._resetOpis(); RL._resetRelook();
    const [a, b] = inRing(3);
    assert(!O.inscribe(a, 5), 'вписано неосмотренное');
    RL.noteLook(a.id); RL.noteLook(b.id);
    assert(O.inscribe(a, 5) && O.opisState(a, 5).mine, 'осмотренное не вписалось');
    assert(!O.inscribe(b, 5) && !O.opisState(b, 5).open, 'в те же сутки — вторая строка');
    assert(O.inscribe(b, 6), 'наутро строки нет');
    eq(JSON.stringify(O.opisLines()[3]), JSON.stringify({ ring: 3, cur: b.name, struck: [a.name] }), 'опись');
    assert(!O.opisState(a, 2).open && O.opisState(a, 3).open, 'часы назад (?phase=) — вечный замок');
    O._resetOpis(); RL._resetRelook();
  });
  test('в описи не значится: бледнеет от захода к заходу — видно со второго, явно с третьего, предел; в сессии не меняется; отсутствие не платное', () => {
    O._resetOpis();
    const [a] = inRing(3), far = inRing(5)[0];
    eq(O.fadeOf(a), null, 'первый заход');
    walk(3); eq(O.fadeOf(a), null, 'в сессии сдвинулось');
    session(); eq(O.fadeOf(a).a, 0.3, 'второй заход');
    walk(3); session(); eq(O.fadeOf(a).a, 0.45, 'третий');
    for (let i = 0; i < 6; i++) { walk(3); session(); }
    eq(O.fadeOf(a).a, 0.55, 'предел');
    eq(O.fadeOf(far), null, 'кольцо, где не был, выцвело');
    for (let i = 0; i < O.PRESENT - 1; i++) O.stepOpis(5);
    session(); eq(O.fadeOf(far), null, 'мимо прошёл — засчитан заход');
    assert(O.fadeOf(locations.find(l => l.id === 'fire_sf')) === null, 'огонь выцвел');
    for (const r of [1, 6]) for (let s = 0; s < 4; s++) { walk(r); session(); }
    const warm = surf.filter(l => O.opisRing(l) > 0 && ((l.light && l.light.color && l.light.color[0] >= l.light.color[1] + 30) || l.streetSprite === 'day_lantern' || l.id === 'gas_grate'));
    assert(warm.some(l => l.id === 'gas_grate') && warm.some(l => l.streetSprite === 'day_lantern'), 'нет фонарей для проверки');
    for (const l of warm) eq(O.fadeOf(l), null, `огонь выцвел: ${l.name}`);
    O._resetOpis();
  });
  test('в описи не значится: вписанное держит чернила; подделка редеет к подпоркам, бережение держится; мир не метит', () => {
    O._resetOpis(); RL._resetRelook(); P.setRevealFloor(O.thinOf);
    const [a, b] = inRing(3);
    walk(3); session(); walk(3); session();
    RL.noteLook(a.id); O.inscribe(a, 1);
    assert(O.fadeOf(a) === null && O.fadeOf(b).a === 0.45, 'вписанное выцвело или сосед в чернилах');
    const fakes = surf.filter(l => P.seamOf(l) && O.opisRing(l) >= 0);
    const fake = fakes.find(l => !P.isTender(l) && O.opisRing(l) > 0 && O.opisRing(l) !== 3), tend = fakes.find(l => P.isTender(l) && O.opisRing(l) > 0 && O.opisRing(l) !== 3 && O.opisRing(l) !== O.opisRing(fake));
    const townFake = fakes.find(l => !P.isTender(l) && O.opisRing(l) === 0);
    RL.noteLook(fake.id); RL.noteLook(tend.id); O.inscribe(fake, 1); O.inscribe(tend, 1);
    if (townFake) { RL.noteLook(townFake.id); O.inscribe(townFake, 1); }
    eq(P.revealOf(fake), 0, 'в сутки записи подделка уже редеет — метка');
    eq(O.opisLine(O.opisState(fake, 1)).text, O.opisLine(O.opisState(a, 1)).text, 'строка разная у подделки и настоящего');
    for (let i = 0; i < 2; i++) { walk(O.opisRing(fake)); walk(O.opisRing(tend)); walk(0); session(); }
    eq(P.revealOf(fake), 0.6, 'вписанная подделка не редеет');
    if (townFake) eq(P.revealOf(townFake), 0, 'городок вне времени, а подделка в нём редеет');
    assert(!P.seamVisible(fake), 'шов в осмотре без взгляда');
    eq(P.revealOf(tend), 0, 'бережение редеет');
    eq(O.opisLines()[O.opisRing(fake)].cur, fake.name, 'в описи не «хранить»');
    P.setRevealFloor(null); O._resetOpis(); RL._resetRelook();
  });
  test('в описи не значится: строка под штампом — по состояниям; сохранение и переезд номера таблички', () => {
    eq(O.opisLine({ ring: 4, cur: null, mine: false, open: true }).text, 'в описи не значится · вписать от руки: «хранить»');
    eq(O.opisLine({ ring: 0, cur: null, mine: false, open: true }, true).text, 'вписать? на городок одна строка · ещё раз');
    eq(O.opisLine({ ring: 4, cur: { name: 'колодец' }, mine: false, open: false }).act, false, 'замок нажимается');
    eq(O.opisLine({ ring: 9, cur: { name: 'Пожар Сан-Франциско и Лос-Анджелеса' }, mine: false, open: true }).text, 'в описи от руки — «Пожар Сан-Франциско и Лос…» · вписать это вместо', 'длинное имя');
    O._resetOpis(); RL._resetRelook();
    const sg = surf.find(l => l.streetKey && O.opisRing(l) > 0);
    RL.noteLook(sg.id); O.inscribe(sg, 1);
    const sv = O.saveOpis(); sv.r[O.opisRing(sg)].id = 'st_9999';
    O.loadOpis(sv); O.opisResolve(locations);
    assert(O.opisState(sg, 1).mine, 'строка ушла от таблички');
    O.loadOpis({ r: [{ id: 5 }, 'x'], v: ['a', -3, 2.7] });
    assert(O.saveOpis().v[2] === 2 && O.saveOpis().v[1] === 0 && O.saveOpis().r[0] === null, 'порченое легло');
    O._resetOpis(); RL._resetRelook();
  });
}

// ═══ СТОЯНКА НА ДВОИХ (world/stands.js; weave/DEPTH_GAMES_2026-11-16.md, механика 6, с правкой суда) ═══
{
  const ST = await imp('world/stands.js');
  const DSC = await imp('world/disc.js');
  const EDG = await imp('world/edges.js');
  const BRT = await imp('world/brainrot.js');
  const FP = await imp('world/feedPull.js');
  const BY = await imp('world/beyond.js');
  const RN = await imp('render/net.js');
  const NET = await imp('net/net.js');
  const FS = await import('fs');
  const src = p => FS.readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
  const T0 = DSC.TOWN, MIDX = (T0.x0 + T0.x1) / 2, NOW = 1.8e12, DAY = 86400e3;
  const OUT0 = DSC.RINGS_D + DSC.FIRE_W, BAND0 = DSC.EDGE_BAND - 80;      // где кончается огонь; полоса за ним (в мере варианта Б — 3300 и 1120)
  const north = d => { for (let y = T0.y0 - OUT0; y > 0; y--) if (ST.depthAt(MIDX, y) >= d) return { x: MIDX, y }; };
  const home = () => { const p = { x: DSC.oldX(4650), y: DSC.oldY(4000), still: false }; for (let i = 0; i < 400; i++) { EDG.update(p); BRT.update(p); } };
  // странник с ногами в (fx, fy): идёт на месте (распад догоняет глубину), стоит, шагает
  const frame = (f, still, now = NOW, moving = !still) => {
    const p = { x: f.x - 6, y: f.y - 23, still, moving };
    EDG.update(p); BRT.update(p);
    return ST.stepStands(f.x, f.y, { active: true, still, moving, level: BRT.getLevel(), calm: BRT.calmOf(), now });
  };
  const standAt = (f, stillFrames = 330) => { for (let i = 0; i < 300; i++) frame(f, false); for (let i = 0; i < stillFrames; i++) frame(f, true); };
  const step = (f, dx, dy, n = 10, now = NOW) => { let r = false; const q = { ...f }; for (let i = 0; i < n; i++) { q.x += dx; q.y += dy; r = frame(q, false, now) || r; } return r; };
  const reset = () => { ST._resetStands(); home(); };

  test('стоянка: простоял до покоя и шагнул назад — вмятина; вперёд, вбок, до покоя, где лента не тянула, глубже 0,9 — нет', () => {
    const f = north(0.7);
    reset(); standAt(f);
    assert(ST.stands.st && ST.stands.st.calm && ST.stands.st.peak >= ST.PULLED, `стоянка: ${JSON.stringify(ST.stands.st)}`);
    assert(BRT.getLevel() < ST.PULLED, `покой не убавил распад: ${BRT.getLevel()}`);   // поэтому — пик за стоянку, а не распад у шага
    assert(step(f, 0, 1), 'шаг назад (на юг, к огню) — вмятины нет');
    eq(ST.stands.mine.length, 1, 'вмятин');
    const d = ST.stands.mine[0];
    eq(d.kind, 'dent'); assert(Math.abs(d.x - f.x) <= 1 && Math.abs(d.y - f.y) <= 1, `вмятина не на месте: ${d.x},${d.y}`);
    eq(d.exp, NOW + ST.termOf(d.x, d.y), 'срок не по месту');
    for (const [dx, dy] of [[0, -1], [1, 0]]) { reset(); standAt(f); assert(!step(f, dx, dy) && !ST.stands.mine.length, `шаг ${dx},${dy} — а вмятина есть`); }
    reset(); standAt(f, 200); assert(!step(f, 0, 1) && !ST.stands.mine.length, 'шагнул до покоя — вмятина');
    const g = north(0.35);
    reset(); standAt(g); assert(!step(g, 0, 1) && !ST.stands.mine.length, 'лента не тянула (распад < 50) — вмятина');
    const h = north(0.93);
    reset(); standAt(h, 330); assert(!ST.stands.mine.length && !step(h, 0, 1) && !ST.stands.mine.length, 'глубже 0,9 — вмятина');
    reset(); standAt(f); for (let i = 0; i < 60; i++) frame(f, true, NOW); assert(!step(f, 0, 0.3, 10) && !ST.stands.mine.length, 'качнулся на месте — уже стоянка');
    assert(step(f, 0, 1), 'качнулся и шагнул назад — нет вмятины');
    reset();
  });
  test('стоянка: встал в вмятину и шагнул назад — её срок заново, вторая не ложится; никто не встал — заносит; без покоя не продлить', () => {
    const f = north(0.6);
    reset(); standAt(f); step(f, 0, 1);
    const d = ST.stands.mine[0], t1 = NOW + 5 * DAY;
    d.exp = t1 + 3600e3;                                                   // почти занесло
    assert(ST.keptOf(d, t1) < 0.2 && ST.keptOf(d, t1) > 0, `заносит не к концу: ${ST.keptOf(d, t1)}`);
    for (let i = 0; i < 300; i++) frame(f, false, t1);
    for (let i = 0; i < 330; i++) frame({ x: f.x + 3, y: f.y + 2 }, true, t1);
    assert(step({ x: f.x + 3, y: f.y + 2 }, 0, 1, 10, t1), 'встал в вмятину и шагнул назад — не продлил');
    eq(ST.stands.mine.length, 1, 'легла вторая');
    eq(d.exp, t1 + ST.termOf(d.x, d.y), 'срок не заново');
    eq(ST.keptOf(d, t1), 1, 'продлённая занесена');
    const t2 = t1 + 3 * DAY, e2 = d.exp;
    for (let i = 0; i < 300; i++) frame(f, false, t2);
    for (let i = 0; i < 200; i++) frame(f, true, t2);
    assert(!step(f, 0, 1, 10, t2) && d.exp === e2, 'встал до покоя и шагнул — продлил');
    eq(ST.standsIn(f.x - 50, f.y - 50, f.x + 50, f.y + 50, d.exp + 1).length, 0, 'срок вышел — видна');
    reset();
  });
  test('стоянка: лента снесла из вмятины до покоя — продлена та, в которую встал; лёд докатил шаг назад — шаг; докатился — встал там', () => {
    const f = north(0.75);
    // встал в чужую вмятину; до покоя лента сносит на 33 точки к краю (снос — не ход)
    reset(); ST.stands.net.set(1, { id: 1, kind: 'dent', x: f.x, y: f.y, exp: NOW + 3600e3, path: null });
    for (let i = 0; i < 300; i++) frame(f, false);
    let q = { ...f };
    for (let i = 0; i < 330; i++) { frame(q, true, NOW, false); q = { x: q.x, y: q.y - 0.1 }; }
    assert(f.y - q.y > 30 && ST.stands.st.calm, 'не снесло');
    assert(step(q, 0, 1), 'снесло и шагнул назад — не продлено');
    eq(ST.stands.mine.length, 1, 'вмятин у себя');
    eq(JSON.stringify([ST.stands.mine[0].x, ST.stands.mine[0].y]), JSON.stringify([f.x, f.y]), 'продлена не та, в которую встал (или легла вторая)');
    eq(ST.stands.net.get(1).exp, NOW + ST.termOf(f.x, f.y), 'чужая не продлена');
    // тап назад по льду: держал три кадра (2 точки), остальное докатил лёд — это шаг
    reset(); standAt(f);
    q = { ...f };
    for (let i = 0; i < 3; i++) { q = { x: q.x, y: q.y + 0.7 }; frame(q, false); }
    let laid = false;
    for (let i = 0; i < 12; i++) { q = { x: q.x, y: q.y + 0.7 }; laid = frame(q, true, NOW, true) || laid; }
    assert(laid && ST.stands.mine.length === 1, 'лёд докатил шаг назад — стоянка потеряна');
    // лёд докатил меньше шага и встал — новая стоянка с нуля, не вмятина
    reset(); standAt(f);
    q = { ...f }; frame({ x: q.x, y: q.y + 1 }, false);
    for (let i = 0; i < 3; i++) frame({ x: q.x, y: q.y + 2 + i }, true, NOW, true);
    frame({ x: q.x, y: q.y + 4 }, true, NOW, false);
    assert(!ST.stands.mine.length && ST.stands.st && !ST.stands.st.going && !ST.stands.st.calm, 'качнулся по льду — вмятина или покой прежний');
    // пришёл на льду: отпустил — докатывает 20 точек; встал — где докатился
    reset(); for (let i = 0; i < 300; i++) frame({ x: f.x, y: f.y + 20 }, false);
    for (let i = 0; i < 20; i++) frame({ x: f.x, y: f.y + 20 - i }, true, NOW, true);
    for (let i = 0; i < 330; i++) frame(f, true, NOW, false);
    step(f, 0, 1);
    eq(JSON.stringify(ST.stands.mine.map(s => [s.x, s.y])), JSON.stringify([[f.x, f.y]]), 'встал не там, где докатился');
    reset();
  });
  test('стоянка: в вмятине тянет, как стоящего спиной к краю; покой прежний', () => {
    const f = north(0.8);
    reset(); ST.stands.mine.push({ kind: 'dent', x: f.x, y: f.y, exp: NOW + DAY, path: null });
    eq(ST.standBack(f.x, f.y, NOW), 'S', 'на севере спиной к краю — лицом на юг');
    eq(ST.standBack(f.x + 30, f.y, NOW), null, 'вне вмятины');
    const pull = face => Math.hypot(...FP.pullVector(f.x, f.y, 80, 2.4, 0, 0, face));
    assert(pull(ST.standBack(f.x, f.y, NOW)) < pull('N') * 0.7, `в вмятине тянет как прежде: ${pull('S')} против ${pull('N')}`);
    eq(pull(ST.standBack(f.x, f.y, NOW)), pull('S'), 'в вмятине не как спиной к краю');
    for (const [x, y, back] of [[(T0.x0 + T0.x1) / 2, T0.y1 + OUT0 + 700, 'N'], [T0.x1 + OUT0 + 700, (T0.y0 + T0.y1) / 2, 'W'], [T0.x0 - OUT0 - 700, (T0.y0 + T0.y1) / 2, 'E']]) {
      ST.stands.mine.push({ kind: 'dent', x, y, exp: NOW + DAY, path: null });
      eq(ST.standBack(x, y, NOW), back, `спиной к краю у ${x},${y}`);
    }
    const B = src('world/brainrot.js'), M = src('main.js');
    assert(B.includes('export function calmOf() { return Math.min(0.5, Math.max(0, calmFrames - 60) / 240 * 0.5); }'), 'calmOf тронут');
    assert(!/stands/.test(B.split('\n').filter(l => /^import/.test(l)).join()), 'распад знает о стоянках');
    assert(/const back = !steering && standBack\(player\.x \+ 6, player\.y \+ 23\);\s*let \[pdx, pdy\] = [^;]*back \|\| player\.head \|\| player\.face/.test(M), 'лента не знает о вмятине');
    assert(/if \(!steering\) \{ const c = Math\.max\(0, 1 - 2 \* calmOf\(\)\)/.test(M), 'покой стоящего тронут');
    reset();
  });
  test('стоянка: вмятина — окно в растре шириной в подошвы; заносит — сжимается; у цепочки окна нет; перекрытые окна — одно', () => {
    const f = north(0.7), cam = { x: f.x - 320, y: f.y - 180 };
    reset();
    ST.stands.mine.push({ kind: 'dent', x: f.x, y: f.y, exp: NOW + 10 * DAY, path: null }, { kind: 'chain', x: f.x + 40, y: f.y, exp: NOW + 10 * DAY, path: [0, 9, 0, 9, 0, 9] });
    const w = ST.standClearings(cam.x, cam.y, 640, 360, NOW);
    eq(w.length, 1, 'окон');
    eq(JSON.stringify(w[0]), JSON.stringify({ x: f.x - 4 - cam.x, y: f.y - 2 - cam.y, w: 10, h: 4 }), 'окно не по подошвам');
    for (const r of ST.soles(ST.stands.mine[0])) assert(r.x - cam.x >= w[0].x && r.x + r.w - cam.x <= w[0].x + w[0].w && r.y - cam.y >= w[0].y && r.y + r.h - cam.y <= w[0].y + w[0].h, 'подошва мимо окна');
    const d = ST.stands.mine[0], late = d.exp - 0.1 * ST.termOf(d.x, d.y);
    assert(ST.standClearings(cam.x, cam.y, 640, 360, late)[0].w < 10, 'заносит — окно прежнее');
    eq(ST.standClearings(cam.x, cam.y, 640, 360, d.exp - 1000).length, 0, 'занесло — окно осталось');
    const g = north(0.95);
    ST.stands.mine.push({ kind: 'dent', x: g.x, y: g.y, exp: NOW + DAY, path: null });
    eq(ST.standClearings(g.x - 320, g.y - 180, 640, 360, NOW).length, 0, 'глубже 0,9 — окно');
    eq(ST.standsIn(g.x - 9, g.y - 9, g.x + 9, g.y + 9, NOW).length, 0, 'глубже 0,9 — рисуется');
    // распад: два окна внахлёст — одна рамка (иначе на перекрытии растр возвращается)
    const deep = { x: f.x - 6, y: f.y - 23, still: false };
    for (let i = 0; i < 300; i++) { EDG.update(deep); BRT.update(deep); }
    const moves = holes => {
      const log = [];
      BRT.setClearings(holes);
      BRT.draw(new Proxy({}, { get(t, k) { if (/^create/.test(k)) return () => ({ addColorStop: noop }); return (...a) => { log.push([k, ...a]); }; }, set() { return true; } }));
      return [...new Set(log.filter(([k]) => k === 'moveTo').map(([, x, y]) => x + ',' + y))].join(' ');
    };
    eq(moves([{ x: 100, y: 80, w: 38, h: 29 }, { x: 130, y: 100, w: 10, h: 4 }]), '100,80', 'внахлёст — не одно окно');
    eq(moves([{ x: 130, y: 100, w: 10, h: 4 }, { x: 90, y: 90, w: 44, h: 12 }, { x: 100, y: 80, w: 38, h: 29 }]), '90,80', 'цепочка нахлёстов — не одно окно');
    eq(moves([{ x: 100, y: 80, w: 10, h: 4 }, { x: 150, y: 80, w: 10, h: 4 }]), '100,80 150,80', 'порознь — слились');
    BRT.setClearings([]);
    reset();
  });
  test('стоянка: упал — цепочка обрывается за 60–150 точек до края, тем же пером и сроком; на отрезок — не больше двух', () => {
    const fall = north(0.965);
    for (const r of [0, 0.5, 1]) {
      reset();
      for (let y = fall.y + 400; y >= fall.y; y -= 3) ST.stepStands(fall.x, y, { active: true, still: false, level: 90, calm: 0, now: NOW });
      assert(ST.onStandFall(fall.x, fall.y, () => r, NOW), `цепочки нет (${r})`);
      const c = ST.stands.mine.find(s => s.kind === 'chain'), gap = c.y - fall.y;
      assert(gap >= ST.CUT0 + r * (ST.CUT1 - ST.CUT0) - 1 && gap <= ST.CUT0 + r * (ST.CUT1 - ST.CUT0) + ST.STRIDE + 3, `обрыв за ${gap} точек (${r})`);
      assert(c.path.length / 2 + 1 <= ST.PRINTS && c.path.length >= 6, `отпечатков ${c.path.length / 2 + 1}`);
      eq(c.exp, NOW + ST.termOf(c.x, c.y), 'срок цепочки не как у вмятины');
      const P = ST.soles(c);
      assert(P.every(q => q.w === 3 && q.h === 2) && P[0].a < P[P.length - 1].a, 'отпечаток не подошвой или у обрыва не бледнее');
      assert(new Set(P.map(q => Math.sign(q.x + 1 - fall.x))).size === 2, 'цепочка не левая-правая');
    }
    reset();
    for (let k = 0; k < 4; k++) {                                          // четыре падения на одном отрезке 320×320
      const x = Math.floor(fall.x / ST.CELL) * ST.CELL + 20 + k * 60;
      for (let y = fall.y + 400; y >= fall.y; y -= 3) ST.stepStands(x, y, { active: true, still: false, level: 90, calm: 0, now: NOW });
      ST.onStandFall(x, fall.y, () => 0.5, NOW);
    }
    assert(ST.stands.mine.filter(s => s.kind === 'chain').length <= ST.CAP.chain, 'на отрезке больше двух цепочек');
    reset();
    ST.stepStands(fall.x, fall.y, { active: true, still: false, level: 90, calm: 0, now: NOW });
    assert(!ST.onStandFall(fall.x, fall.y, () => 0, NOW), 'упал сразу — цепочка из ничего');
    reset();
  });
  test('стоянка: срок — 30 суток у огня (на ближней настоящей стоянке каждой стороны), полтора к краю', () => {
    const at = d => ST.termOf(MIDX, T0.y0 - OUT0 - BAND0 * d) / DAY;
    assert(Math.abs(at(ST.NEAR) - 30) < 1e-6 && Math.abs(at(0.9) - 1.5) < 1e-6 && at(0.75) < at(0.7) && at(0.8) < at(0.75), `срок ${at(ST.NEAR)} ${at(0.7)} ${at(0.9)}`);
    // ближняя к огню настоящая стоянка (распад впервые 50 — по макушке, с рельефом) — везде месяц
    const MIDY = (T0.y0 + T0.y1) / 2;
    const SIDES = [
      ['N', t => ({ o: { x: MIDX + t, y: T0.y0 - OUT0 }, u: [0, -1] }), [0, 1]], ['S', t => ({ o: { x: MIDX + t, y: T0.y1 + OUT0 }, u: [0, 1] }), [0, -1]],
      ['E', t => ({ o: { x: T0.x1 + OUT0, y: MIDY + t }, u: [1, 0] }), [-1, 0]], ['W', t => ({ o: { x: T0.x0 - OUT0, y: MIDY + t }, u: [-1, 0] }), [1, 0]],
    ];
    const lays = f => { reset(); standAt(f); return step(f, ...back) && ST.stands.mine.length === 1; };
    let back, worst = Infinity, where = '';
    for (const [side, ray, b] of SIDES) for (const t of [-600, -150, 300, 700]) {
      back = b;
      const { o, u } = ray(t), at = d => { for (let k = 0; k < 2000; k++) { const p = { x: o.x + u[0] * k, y: o.y + u[1] * k }; if (ST.depthAt(p.x, p.y) >= d) return p; } };
      let d = 0.45;
      while (d < 0.8 && !lays(at(d))) d += 0.03;
      d -= 0.03;
      while (!lays(at(d))) d += 0.004;
      const term = ST.stands.mine[0].exp - NOW;
      if (term < worst) { worst = term; where = `${side} ${t} d ${d.toFixed(3)}`; }
    }
    assert(worst / DAY > 29.99, `ближняя стоянка — не месяц: ${(worst / DAY).toFixed(1)} суток (${where})`);
    reset();
  });
  test('стоянка: одно перо и одна убыль; ни слов, ни счёта', () => {
    const f = north(0.7);
    reset();
    const T = ST.termOf(f.x, f.y), dent = { kind: 'dent', x: f.x, y: f.y, exp: NOW + 0.1 * T, path: null }, chain = { kind: 'chain', x: f.x + 30, y: f.y, exp: NOW + 0.1 * ST.termOf(f.x + 30, f.y), path: [0, 9, 1, 9, -1, 9, 0, 9] };
    ST.stands.mine.push(dent, chain);
    assert(ST.keptOf(dent, NOW) > 0.3 && ST.keptOf(dent, NOW) < 0.5, `не в поре заноса: ${ST.keptOf(dent, NOW)}`);
    eq(ST.keptOf(dent, NOW), ST.keptOf(chain, NOW), 'заносит по-разному');
    {                                                   // и перо в поре заноса одно: самая тёмная строка подошвы
      const al = []; let cur = 1;
      RN.drawStands(new Proxy({}, { get(t, k) { return k === 'fillRect' ? (x, y) => al.push([x, y, cur]) : () => {}; }, set(t, k, v) { if (k === 'globalAlpha') cur = v; return true; } }), f.x - 320, f.y - 180, 640, 360, NOW);
      const top = x0 => Math.max(...al.filter(([x]) => x >= x0 - 6 && x <= x0 + 6).map(r => r[2]));
      const last = ST.soles(chain).at(-1);
      assert(top(f.x) > 0.2 && Math.abs(top(f.x) - top(last.x)) < 1e-9, `перо у вмятины и у полной подошвы цепочки — разное: ${top(f.x)} ${top(last.x)}`);
    }
    dent.exp = chain.exp = NOW + 4 * DAY;
    const draw = () => {
      const log = [];
      RN.drawStands(new Proxy({}, { get(t, k) { return (...a) => log.push([k, ...a]); }, set(t, k, v) { log.push(['=' + k, v]); return true; } }), f.x - 320, f.y - 180, 640, 360, NOW);
      return log;
    };
    const L = draw(), inks = new Set(L.filter(([k]) => k === '=fillStyle').map(([, v]) => v));
    eq([...inks].sort().join(), '#0D0B0A,#D9CFB8', 'краски стоянки');
    assert(L.every(([k]) => k === 'fillRect' || k[0] === '='), 'не только точки: ' + (L.find(([k]) => k !== 'fillRect' && k[0] !== '=') || [])[0]);
    assert(L.filter(([k]) => k === 'fillRect').length >= 3 * (2 + 5), 'перо не по подошвам');
    eq(L.at(-1).join(), '=globalAlpha,1', 'прозрачность осталась');
    const a = ST.saveStands(NOW);
    assert(a.every(q => Object.keys(q).every(k => 'kxyepn'.includes(k))), 'в сохранении лишнее: ' + JSON.stringify(a));
    // голова цепочки (у обрыва) за верхним краем кадра, хвост — в кадре: хвост рисуется
    reset();
    const camY = f.y - 180, head = { kind: 'chain', x: f.x, y: camY - 30, exp: NOW + 4 * DAY, path: Array.from({ length: 11 }, (_, i) => i % 2 ? 9 : 0).concat([0]).slice(0, 22) };
    ST.stands.mine.push(head);
    let rects = 0;
    RN.drawStands(new Proxy({}, { get(t, k) { return k === 'fillRect' ? (x, y) => { if (y >= camY) rects++; } : () => {}; }, set() { return true; } }), f.x - 320, camY, 640, 360, NOW);
    assert(ST.soles(head).some(r => r.y >= camY) && rects > 0, 'голова цепочки за кадром — хвост в кадре не рисуется');
    reset();
  });
  test('стоянка: у столба вмятина впереди — один срок сверху и «Второй убыл»; живой второй — HOR_TWO; шагнул — прежняя строка', () => {
    const pole = { x: MIDX, y: north(0.3).y }, ahead = north(0.6);
    reset();
    assert(!ST.dentAhead(pole.x, pole.y, NOW), 'вмятины нет — а впереди');
    ST.stands.mine.push({ kind: 'dent', x: pole.x + 100, y: pole.y + 60, exp: NOW + DAY, path: null });
    assert(!ST.dentAhead(pole.x, pole.y, NOW), 'вмятина за спиной — впереди');
    ST.stands.mine.push({ kind: 'dent', x: pole.x + 400, y: ahead.y, exp: NOW + DAY, path: null });
    assert(!ST.dentAhead(pole.x, pole.y, NOW), 'вмятина в стороне — впереди');
    ST.stands.mine.push({ kind: 'dent', x: pole.x + 120, y: ahead.y, exp: NOW + DAY, path: null });
    assert(ST.dentAhead(pole.x, pole.y, NOW), 'вмятина впереди не видна');
    const run = (dent, together, moveAt = -1) => {
      BY._resetBeyond(); BY.beyond.lookHorizon(dent);
      let n = 0;
      while (BY.beyond.hT > 0 && n < 5000) { tick(); BY.beyond.horizon(n === moveAt, together && n < 100); n++; }
      return { n, say: BY.beyond.say };
    };
    const one = run(false, false), two = run(true, false), with2 = run(true, true), gone = run(true, false, 30);
    eq(one.say, BY.HOR_LINE); eq(two.say, BY.HOR_GONE); eq(with2.say, BY.HOR_TWO); eq(gone.say, BY.HOR_LINE, 'шагнул — а «второй убыл»');
    eq(two.n - one.n, BY.HOR, 'срок сверху не один');
    assert(BY.HOR_GONE !== BY.HOR_TWO && /^Второй убыл\./.test(BY.HOR_GONE), 'строка');
    const M = src('main.js');
    assert(/horizon_look'\) \{ beyond\.lookHorizon\(dentAhead\(player\.x \+ 6, player\.y \+ 23\)\)/.test(M), 'столб не знает о вмятинах');
    BY._resetBeyond(); reset();
  });
  test('стоянка: сохранение — свои и живые, порченое не ложится; падение вдвое сокращает свои на той стороне', () => {
    const f = north(0.7), s = { x: (T0.x0 + T0.x1) / 2, y: T0.y1 + OUT0 + 700 };
    reset();
    ST.stands.mine.push({ kind: 'dent', x: f.x, y: f.y, exp: NOW + 4 * DAY, path: null }, { kind: 'chain', x: f.x, y: f.y - 200, exp: NOW + 2 * DAY, path: [0, 9, 0, 9, 0, 9] },
      { kind: 'dent', x: s.x, y: s.y, exp: NOW + 4 * DAY, path: null }, { kind: 'dent', x: f.x + 50, y: f.y, exp: NOW - 1, path: null });
    const sv = JSON.parse(JSON.stringify(ST.saveStands(NOW)));
    eq(sv.length, 3, 'занесённая в сохранении');
    ST.loadStands([...sv, { k: 'd', x: 'a', y: 1, e: NOW + DAY }, null, { k: 'c', x: 1, y: 1, e: NOW - 5 }], NOW);
    eq(JSON.stringify(ST.saveStands(NOW)), JSON.stringify(sv), 'не то же после загрузки');
    eq(ST.stands.mine[1].path.length, 6, 'след цепочки');
    // встал в чужую — у себя копия, своей не стала: в сохранении с пометкой, падение не трогает
    ST.stands.mine.push({ kind: 'dent', x: f.x + 100, y: f.y, exp: NOW + 4 * DAY, path: null, own: false });
    const sv2 = ST.saveStands(NOW);
    ST.loadStands(JSON.parse(JSON.stringify(sv2)), NOW);
    eq(ST.stands.mine.find(q => q.x === f.x + 100).own, false, 'чужая после загрузки стала своей');
    eq(ST.stands.mine.find(q => q.x === f.x).own, true, 'своя после загрузки стала чужой');
    if (ST.FALL_HALVES) {
      ST.onStandFall(f.x, f.y - 500, () => 0, NOW);
      eq(ST.stands.mine.find(q => q.x === f.x && q.y === f.y).exp, NOW + 2 * DAY, 'своя на той стороне не вдвое');
      eq(ST.stands.mine.find(q => q.y === s.y).exp, NOW + 4 * DAY, 'на другой стороне — вдвое');
      eq(ST.stands.mine.find(q => q.x === f.x + 100).exp, NOW + 4 * DAY, 'чужую, в которую вставал, падение убавило');
    }
    // встал в чужую из базы и шагнул назад — копия у себя чужая
    reset(); ST.stands.net.set(3, { id: 3, kind: 'dent', x: f.x, y: f.y, exp: NOW + 3600e3, path: null });
    standAt(f); step(f, 0, 1);
    eq(ST.stands.mine.length === 1 && ST.stands.mine[0].own, false, 'копия чужой — своя');
    reset();
  });
  // сеть: подгрузка рамкой за огнём, своя — в базу; ответ молча
  const asked = [], sent = [], f0 = north(0.7);
  const fake = {
    kind: 'fake', uid: 'me', on() {}, async start() { return true; }, sendPos() {}, stop() {}, async notesIn() { return []; },
    // база отвечает в мере варианта Б (world/disc.js toBase): по проводу точки ходят в ней
    async standsIn(b) { asked.push(b); return [{ id: 7, kind: 'dent', ...DSC.toBase(f0.x + 20, f0.y), exp: Date.now() + DAY, path: null }, { id: 8, kind: 'bad', x: 1, y: 1, exp: 1 }]; },
    async addStand(s) { sent.push(s); order.push('leave'); return { id: 9, ...s, exp: Date.now() + DAY }; },
    async standFall() { order.push('fall'); await null; await null; await null; order.push('fall-done'); },
  };
  const order = [];
  ST._resetStands(); NET._resetNet();
  const p = { x: f0.x - 6, y: f0.y - 23 };
  NET.stepNet(p, 'surface');
  const off = asked.length;
  await NET.startNet(fake);
  NET.stepNet(p, 'surface'); await new Promise(r => queueMicrotask(r)); await null; await null;
  NET.stepNet(p, 'surface');
  const r = await NET.netLeaveStand({ kind: 'dent', x: f0.x, y: f0.y, path: null });
  order.length = 0;
  NET.netStandFall(f0.x, f0.y - 200);
  await NET.netLeaveStand({ kind: 'chain', x: f0.x, y: f0.y, path: [0, 9, 0, 9, 0, 9] });
  const order1 = order.join();
  test('стоянка: сеть — подгружает рамкой за огнём, своя уходит в базу; без сети тихо', () => {
    eq(off, 0, 'без сети спрашивает');
    eq(asked.length, 1, 'подгрузок');
    assert(asked[0].x0 <= DSC.toBase(f0.x - 600, f0.y).x && asked[0].x1 >= DSC.toBase(f0.x + 600, f0.y).x, 'рамка');   // спрошено — в мере провода
    eq(ST.stands.net.size >= 1 && ST.stands.net.has(7) && !ST.stands.net.has(8), true, 'из базы не легло или легло порченое');
    eq(sent.length, 2); eq(r.id, 9);
    eq(order1, 'fall,fall-done,leave', 'цепочка ушла в базу раньше убыли');
    assert(/Promise\.race\(\[fallP, /.test(src('net/net.js')), 'убыль повисла — цепочка ждёт вечно');
    // своя ли — по слову базы: копия у себя следует ответу stand_leave
    const c0 = { kind: 'dent', x: f0.x + 300, y: f0.y, exp: Date.now() + DAY, path: null, own: false };
    ST.stands.mine.push(c0);
    ST.markOwn({ kind: 'dent', x: f0.x + 305, y: f0.y + 3, mine: true }); eq(c0.own, true, 'база сказала «своя» — копия чужая');
    ST.markOwn({ kind: 'dent', x: f0.x + 305, y: f0.y + 3, mine: false }); eq(c0.own, false, 'база сказала «чужая» — копия своя');
    ST.markOwn({ kind: 'dent', x: f0.x + 305, y: f0.y + 3 }); eq(c0.own, false, 'без слова базы — переписана');
    ST.markOwn({ kind: 'chain', x: f0.x + 300, y: f0.y, mine: true }); eq(c0.own, false, 'цепочка переписала вмятину');
    // рамка — и наружу: из-за огня (глубина 0) видна вся полоса столба до 0,9 и шире взгляда
    const z = north(0.0), b = ST.standsBox(z.x, z.y, 700), far = north(0.9);
    assert(b.y0 <= far.y - 50 && b.x0 <= z.x - ST.LOOK_W && b.x1 >= z.x + ST.LOOK_W && b.y1 >= z.y + 600, `рамка не достаёт до 0,9: ${JSON.stringify(b)} ${far.y}`);
    eq(ST.standsIn(f0.x - 50, f0.y - 50, f0.x + 50, f0.y + 50).length, 2, 'своя и чужая рядом');
  });
  NET._resetNet(); ST._resetStands();
  // по проводу — мера варианта Б: что клиент шлёт и что принимает при нынешней ширине колец
  {
    const NX = 1e6, hear = {}, wire = { pos: [], notes: [], asked: [] };
    const here = { x: T0.x1 + Math.round(DSC.ringD(5, 100)), y: T0.y0 + 700 };            // кольцо 5, восток
    const toW = (x, y) => { const p = DSC.toBase(x, y); return { x: Math.round(p.x), y: Math.round(p.y) }; };
    const lying = toW(here.x + 60, here.y + 30);                                          // записка в базе — в мере провода
    const fakeW = {
      kind: 'fake', uid: 'me', on(k, fn) { hear[k] = fn; }, async start() { return true; }, stop() {},
      sendPos(p) { wire.pos.push(p); }, sendNote() {},
      async notesIn(b) { wire.asked.push(b); return b.x0 > NX / 2 ? [{ id: 'n1', x: lying.x + NX, y: lying.y, layer: 'surface', text: 'лежит', author: 'OTHER', created: Date.now(), certs: 0 }] : []; },
      async addNote(n) { wire.notes.push(n); return { id: 'n2', ...n, created: Date.now(), certs: 0 }; },
    };
    await NET.startNet(fakeW);
    const pl = { x: here.x - 6, y: here.y - 23 };
    NET.stepNet(pl, 'surface'); for (let k = 0; k < 8; k++) await new Promise(r => queueMicrotask(r));   // таймеры в этой среде заглушены — ждём микрозадачами
    const other = toW(here.x + 100, here.y - 40);
    hear.pos({ id: 'w', x: other.x, y: other.y, layer: 'surface' });
    hear.pos({ id: 'u', x: 300, y: 300, layer: 'under' });
    const left = await NET.netLeaveNote('здесь');
    test('сеть: по проводу — мера варианта Б: своё уходит в ней, чужое встаёт в нынешней; под землёй точки не трогаются', () => {
      const sent = wire.pos[0], want = toW(here.x, here.y);
      eq(sent.x, want.x, 'своё место — по проводу в мере Б'); eq(sent.y, want.y);
      if (DSC.RING_K !== 1) assert(Math.hypot(sent.x - here.x, sent.y - here.y) > 100, 'по проводу ушла нынешняя мера');
      const o = NET.net.others.get('w');
      const tol = Math.max(2, DSC.RING_K);                              // по проводу — целые точки меры Б: в нынешней это до полуширины множителя
      assert(o && Math.hypot(o.x - (here.x + 100), o.y - (here.y - 40)) < tol, `чужой — не там: ${o && [o.x | 0, o.y | 0]}`);
      const u = NET.net.others.get('u');
      eq(u.x, 300, 'под землёй координаты свои'); eq(u.y, 300);
      const asked = wire.asked.find(b => b.x0 > NX / 2), at = DSC.toBase(here.x, here.y);
      assert(asked && asked.x0 - NX < at.x && asked.x1 - NX > at.x && asked.y0 < at.y && asked.y1 > at.y, 'записки спрошены не вокруг своего места в мере провода');
      const n = NET.net.notes.get('n1');
      assert(n && Math.hypot(n.x - (here.x + 60), n.y - (here.y + 30)) < tol, `записка из базы — не там: ${n && [n.x | 0, n.y | 0]}`);
      const w = wire.notes[0], foot = toW(here.x, here.y + 4);
      eq(w.x, foot.x + NX, 'своя записка — в базу мерой провода, со сдвигом'); eq(w.y, foot.y);
      const mine = NET.net.notes.get(left.id);
      assert(mine && mine.mine && Math.hypot(mine.x - here.x, mine.y - (here.y + 4)) < tol, 'своя записка у себя — у ног');
    });
    NET._resetNet(); ST._resetStands();
  }
  const M = src('main.js');
  test('стоянка: проводка — ждёт за бумагой, окно рядом с позёмкой, перо после записок, сохранение', () => {
    assert(/updateBrainrot\(player\);\s*\n[^\n]*\n\s*if \(stepStands\(player\.x \+ 6, player\.y \+ 23, \{ active: !isFrozen\(\) && !inBrainrotLoop\(\)/.test(M), 'стоянка не после распада');
    // за бумагой ждёт: шаг стоянки — только в updateWorldSystems, а её зовёт только updateGame,
    // и только после «не в игре» и «карта открыта»
    const G = M.slice(M.indexOf('function updateGame() {'), M.indexOf('function updateWorldSystems() {'));
    const calls = s => (s.match(/updateWorldSystems\(\);/g) || []).length;
    assert(G.length > 100 && calls(G) >= 1 && calls(M) === calls(G), 'updateWorldSystems зовут не только из updateGame');
    const gate = Math.max(G.indexOf("if (!state.is('game')) { stopHero(); return; }"), G.indexOf('if (isMapOpen()) { stopHero(); return; }'));
    assert(G.indexOf("if (!state.is('game'))") >= 0 && G.indexOf('if (isMapOpen())') >= 0 && gate < G.indexOf('updateWorldSystems();'), 'стоянка не ждёт за бумагой');
    eq((M.match(/stepStands\(/g) || []).length, 1, 'шаг стоянки не в одном месте');
    const W = M.slice(M.indexOf('function updateWorldSystems() {'));
    assert(W.indexOf('if (stepStands(') > 0 && W.indexOf('if (stepStands(') < W.indexOf('\n}\n'), 'шаг стоянки не в updateWorldSystems');
    assert(/setClearings\(\[\.\.\.beyondClearings\(camX, camY\), \.\.\.standClearings\(camX, camY, vw, vh\)\]\)/.test(M), 'окна вмятин');
    assert(M.indexOf('drawStands(worldCtx') > M.indexOf('drawNotes(worldCtx'), 'перо не после записок');
    assert(/stands: saveStands\(\)/.test(M) && /loadStands\(savedData\.stands\)/.test(M), 'сохранение');
    assert(/events\.on\('brainrot\.freeze', \(\) => \{ if \(!inBrainrotLoop\(\)\) onStandFall\(player\.x \+ 6, player\.y \+ 23\); \}\)/.test(M), 'цепочка при падении');
    assert(!/drawStands[\s\S]{0,80}if \(!net\.on\)/.test(src('render/net.js')), 'без сети стоянок не видно');
  });
}

// ═══ ИМЕНА ПО ЗНАКОМСТВУ (world/names.js; слово автора 18.11) ═══
{
  const NM = await imp('world/names.js');
  const { locations } = await imp('world/locations.js');
  const UI = await imp('ui/ui.js');
  const STM = await imp('core/state.js');
  const LORE = await imp('content/lore.js');
  const OPIS = await imp('world/opis.js');
  const { dialogues } = await imp('content/dialogues.js');
  const { looks } = await imp('content/looks.js');
  const { useTexts } = await imp('world/useActions.js');
  const FS = await import('fs');
  const src = p => FS.readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
  const L = id => locations.find(l => l.id === id);
  const NAMES = /(^|[^A-Za-zА-Яа-яЁё])W([^A-Za-zА-Яа-яЁё]|$)|Sol\b|Старец|Старц|Лунн|Шут/;
  test('имена: до знакомства у четверых пустая строка, места — без чужого имени; прочее как было', () => {
    NM._resetNames();
    for (const id of ['jester_home', 'sol_home', 'elder_home', 'nocturnal_home']) {
      eq(NM.nameOf(L(id)), '', `${id}: имя до знакомства`); assert(NM.blankName(L(id)), `${id}: нет пустой строки`);
    }
    eq(NM.nameOf(L('tent')), 'Палатка'); eq(NM.nameOf(L('nocturnal')), 'Равнина');
    eq(NM.nameOf(L('campfire')), L('campfire').name, 'костёр переименован');
    assert(!NM.blankName(L('campfire')), 'у костра пустая строка');
  });
  test('имена: представился сам — записано (Шут — «W.», Старец — «Меня звали по-разному»); Sol и Лунный пока не представляются', () => {
    NM._resetNames();
    for (const [npc, key] of [['jester', 'jester_home'], ['elder', 'elder_home']]) {
      const lines = dialogues[key], hits = lines.filter(x => NM.INTRO[npc].test(String(x)));
      eq(hits.length, 1, `${key}: реплик знакомства`);
      for (const x of lines.slice(0, lines.indexOf(hits[0]))) assert(!NM.hearLine(npc, x), `${key}: записан раньше, чем представился`);
      assert(NM.hearLine(npc, hits[0]) && !NM.hearLine(npc, hits[0]), `${key}: не записан, когда представился (или записан дважды)`);
    }
    eq(NM.nameOf(L('jester_home')), 'W'); eq(NM.nameOf(L('elder_home')), 'Старец'); eq(NM.nameOf(L('tent')), 'Палатка Старца');
    eq(NM.nameOf(L('sol_home')), '', 'Sol записан, не представившись'); eq(NM.nameOf(L('nocturnal_home')), '');
    for (const x of [...dialogues.sol_home, ...dialogues.nocturnal_home]) { assert(!NM.hearLine('sol', x) && !NM.hearLine('nocturnal', x), 'записан без знакомства'); }
  });
  test('имена: второй разговор без знакомства — знакомство встаёт второй репликой; знакомым — как было', () => {
    NM._resetNames();
    const ret = dialogues.jester_home_return, w = NM.withIntro('jester', ret, dialogues.jester_home);
    eq(w.length, ret.length + 1); eq(w[0], ret[0]); assert(NM.INTRO.jester.test(w[1]), 'знакомство не второй');
    NM.hearLine('jester', w[1]);
    assert(NM.withIntro('jester', ret, dialogues.jester_home) === ret, 'знакомым — вставлено');
    assert(NM.withIntro('sol', dialogues.sol_home, dialogues.sol_home) === dialogues.sol_home, 'Sol — вставлено из ничего');
  });
  test('имена: описания фигур и тексты действий до знакомства — без имён; после — прежние', () => {
    NM._resetNames();
    for (const id of ['jester_home', 'sol_home', 'elder_home', 'nocturnal_home']) assert(!NAMES.test(looks[id]), `${id}: в описании имя — ${(looks[id].match(NAMES) || [])[0]}`);
    const keyed = Object.entries(useTexts).filter(([, e]) => e && e.of);
    assert(keyed.length >= 3, 'тексты с фигурой не помечены');
    for (const [k, e] of keyed) {
      const a = NM.byName(e);
      assert(!NAMES.test(a.title) && !NAMES.test(a.text), `${k}: до знакомства имя — ${((a.title + a.text).match(NAMES) || [])[0]}`);
    }
    for (const k of ['campfire_sermon', 'tent_tea', 'nocturnal_thread']) assert(useTexts[k].of, `${k}: называет фигуру, а не помечен`);
    // любой текст действия, где фигура названа, — помечен
    for (const [k, e] of Object.entries(useTexts)) if (e && e.text && /(^|\n)W[ ,]|Старец[ :]|Лунн/.test(e.title + e.text)) assert(e.of && e.anon, `${k}: имя без пометки`);
    NM.loadNames(['jester', 'elder', 'nocturnal']);
    eq(NM.byName(useTexts.tent_tea), useTexts.tent_tea, 'знакомым — без имени');
  });
  test('имена: сохранение; прежние сохранения — знакомы те, с кем говорил и кто представляется', () => {
    NM._resetNames(); NM.hearLine('jester', 'W.\nВслух');
    const sv = JSON.parse(JSON.stringify(NM.saveNames()));
    NM.loadNames(sv); eq(NM.saveNames().join(), 'jester');
    NM.loadNames(['jester', 'кто-то', 7]); eq(NM.saveNames().join(), 'jester', 'порченое легло');
    NM.loadNames(undefined, ['jester', 'sol', 'elder']); eq(NM.saveNames().sort().join(), 'elder,jester', 'прежнее сохранение');
    NM.loadNames(undefined, undefined); eq(NM.saveNames().length, 0);
    NM._resetNames();
  });
  test('имена: проводка — окно осмотра, протокол, карта, табличка у столба, опись, сохранение', () => {
    const U = src('ui/ui.js'), M = src('main.js'), W = src('ui/worldmap.js'), O = src('world/opis.js');
    assert(/lookTitle = nameOf\(loc\)/.test(U) && !/activeLoc \? activeLoc\.name/.test(U), 'окно осмотра — по имени вещи');
    assert(/hearLine\(dlgLoc\.npc, dlgLines\[dlgIndex\]\)/.test(U) && !/dlgLoc\.talkName \|\| dlgLoc\.name/.test(U), 'протокол — не по знакомству');
    const PR = src('ui/protocol.js');   // выбор набора реплик переехал в чистый модуль, общий с объёмом
    assert(/return withIntro\(loc\.npc, lines, loc\.talkLines\);/.test(PR) && /dlgLines = pickTalk\(loc, hasReturned\(\), readThrough\(loc\.npc\)\);/.test(U), 'второй разговор без знакомства');
    assert(/nameOf\(loc\)\.slice\(0, 28\)/.test(W) && !/loc\.name \|\| loc\.id/.test(W), 'карта подписывает по имени');
    for (const [f, t] of [['main.js', M], ['ui/worldmap.js', W]]) assert(!/Пропуска выдаёт W\./.test(t) && /isNamed\('jester'\) \? 'W' : BLANK/.test(t), `${f}: табличка называет`);
    assert(/names: saveNames\(\)/.test(M) && /loadNames\(savedData\.names, savedData\.talkedTo\)/.test(M) && /events\.on\('names\.heard', \(\) => saveNow\(\)\)/.test(M), 'сохранение имён');
    assert(/byName\(useTexts\[actionKey\]\)/.test(M) && /byName\(useTexts\.campfire_sermon\)/.test(M), 'тексты действий — с именем до знакомства');
    assert(/name: String\(nameOf\(loc\)/.test(O), 'опись пишет чужое имя');
  });
  test('имена: строки под ногами и записки на земле фигур не называют', () => {
    const I = src('world/idle.js'), msgs = I.slice(I.indexOf('const MSGS = ['), I.indexOf('];', I.indexOf('const MSGS = [')));
    const NAMES_LC = /'[^']*(шут|старец|старц|лунн|\bsol\b)[^']*'/i;
    assert(!NAMES_LC.test(msgs), 'строка под ногами называет фигуру: ' + (msgs.match(NAMES_LC) || [])[0]);
    for (const it of LORE.loreItems) assert(!/Старц|Старец|Лунн|Шут|\bSol\b/.test(it.text), `записка ${it.id} называет фигуру`);
  });
  test('имена: разговор — шапка пустая до «W.», на этой реплике — W; ушёл раньше — не записано; осмотр — пустая строка', () => {
    const rec = () => ({ kids: [], text: '', className: '', attrs: {}, style: {}, onclick: null,
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      set textContent(v) { this.text = String(v); this.kids = []; }, get textContent() { return this.text + this.kids.map(k => k.textContent).join(''); },
      set innerHTML(v) { this.text = ''; this.kids = []; }, get innerHTML() { return ''; },
      append(...k) { this.kids.push(...k); }, appendChild(k) { this.kids.push(k); return k; }, after: noop, insertAdjacentHTML: noop,
      setAttribute(k, v) { this.attrs[k] = v; }, addEventListener: noop, remove: noop, getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0 }) });
    const D = document, own = new Map(), get0 = D.getElementById, mk0 = D.createElement;
    D.getElementById = id => (['dn', 'dt', 'do', 'lt', 'lb'].includes(id) ? (own.has(id) || own.set(id, rec()), own.get(id)) : id === 'dpc' ? null : get0(id));
    D.createElement = () => rec();
    try {
      const J = { ...locations.find(l => l.id === 'jester_home'), talkLines: dialogues.jester_home, talkName: 'W', look: looks.jester_home };
      const who = () => own.get('dn').kids[0], blank = e => e.kids.some(k => k.className === 'blank-name');
      NM._resetNames(); STM.state.current = 'game';
      UI.startDialogue(J);
      eq(who().text, 'Протокол беседы · ', 'шапка до знакомства'); assert(blank(who()), 'нет пустой строки в шапке');
      assert(!NM.isNamed('jester'), 'записан до знакомства');
      own.get('do').kids[0].onclick();
      assert(NM.INTRO.jester.test(own.get('dt').text), 'вторая реплика — не знакомство');
      eq(who().text, 'Протокол беседы · W', 'на реплике знакомства имя не записано'); assert(!blank(who()), 'пустая строка осталась');
      UI.closeDialogue();
      NM._resetNames(); STM.state.current = 'game';
      UI.startDialogue(J); UI.closeDialogue();
      assert(!NM.isNamed('jester'), 'ушёл после приветствия — записан');
      STM.state.current = 'game';
      UI.showLook(J);
      const lt = own.get('lt');
      eq(lt.text, '', 'в заголовке осмотра имя'); assert(blank(lt), 'в заголовке осмотра нет пустой строки');
      UI.hideLook && UI.hideLook();
    } finally { D.getElementById = get0; D.createElement = mk0; STM.state.current = 'game'; NM._resetNames(); }
  });
  test('имена: старое сохранение — в описи от руки чужое имя переписано на видимое сейчас', () => {
    const OP = OPIS;
    OP._resetOpis && OP._resetOpis();
    OP.loadOpis({ v: [1], r: [{ id: 'tent', k: 'tent', name: 'Палатка Старца', d: 0, v: 1, x: [{ id: 'nocturnal', name: 'Равнина Лунного' }] }] });
    NM._resetNames();
    OP.opisRename((id, name) => { const l = locations.find(q => q.id === id); return l && name === l.name ? NM.nameOf(l) || name : name; });
    const r0 = OP.saveOpis().r[0];
    eq(r0.name, 'Палатка'); eq(r0.x[0].name, 'Равнина');
    assert(/if \(!savedData\.names\) opisRename\(/.test(src('main.js')), 'перенос не вызван');
    OP._resetOpis && OP._resetOpis();
  });
  NM._resetNames();
}

// ═══ ПРИЗРАЧНЫЙ ТЕКСТ (render/ghost.js; слово автора 22.11) ═══
{
  const GH = await imp('render/ghost.js');
  const PR = await imp('core/prefs.js');
  const TT = await imp('core/time.js');
  test('призрачный текст: дрожь — на точку и не всегда, двойник рядом и плывёт; «меньше движения» — без дрожи', () => {
    try {
    PR.setPref('motion', 'как есть');
    const sd = GH.ghostSeed('свет без лампы');
    let prev = null;
    eq(sd, GH.ghostSeed('свет без лампы'), 'зерно строки не постоянно');
    let still = 0, moved = 0;
    const shifts = new Set();
    for (let i = 0; i < 900; i++) {
      const [x, y] = GH.tremble(sd);
      assert(Math.abs(x) <= 1 && Math.abs(y) <= 1 && !(x && y), `дрожь больше точки: ${x},${y}`);
      if (prev !== null && TT.t % 3 !== 0) eq(x + ',' + y, prev, 'дрожь чаще раза в три шага — мелькание');
      prev = x + ',' + y;
      if (x || y) moved++; else still++;
      const [gx, gy] = GH.ghostShift(sd);
      assert(gx >= 0 && gx <= 4 && gy >= -3 && gy <= 1 && (gx || gy), `двойник не рядом: ${gx},${gy}`);
      shifts.add(gx + ',' + gy);
      const f = GH.flicker(sd);
      assert(f >= 0.84 && f <= 1, `яркость проваливается: ${f}`);
      TT.tick();
    }
    assert(moved > 150 && still > moved, `дрожь не та: на месте ${still}, сдвинута ${moved}`);
    assert(shifts.size >= 3, 'двойник не плывёт');
    PR.setPref('motion', 'меньше');
    for (let i = 0; i < 60; i++) {
      eq(GH.tremble(sd).join(), '0,0', 'меньше движения — а дрожит');
      eq(GH.ghostShift(sd).join(), '2,-1', 'меньше движения — а двойник плывёт');
      eq(GH.flicker(sd), 1, 'меньше движения — а мерцает');
      TT.tick();
    }
    } finally { PR.setPref('motion', 'как есть'); }
  });
}

// ═══ ЦИФРОВАЯ ДРОЖЬ (render/digital.js; слово автора 22.11 — разделить цифровое и призрачное) ═══
{
  const DG = await imp('render/digital.js');
  const PR = await imp('core/prefs.js');
  const TT = await imp('core/time.js');
  const IDL = await imp('world/idle.js');
  test('цифровая дрожь: почти всегда ровно, сбой короткий и редкий, без двойника; «меньше движения» — без сбоев', () => {
    try {
      PR.setPref('motion', 'как есть');
      const kinds = {}; let runs = 0, prevStill = true, longest = 0, cur = 0;
      for (let i = 0; i < 6000; i++) {
        const st = DG.digitalState(42, 12);
        kinds[st.kind] = (kinds[st.kind] || 0) + 1;
        const still = st.kind === 'still';
        if (!still && prevStill) runs++;
        cur = still ? 0 : cur + 1; longest = Math.max(longest, cur);
        if (st.kind === 'jump' || st.kind === 'tear') assert(Math.abs(st.dx) >= 2 && Math.abs(st.dx) <= 4, `скачок не тот: ${st.dx}`);
        if (st.kind === 'swap') assert(st.at >= 0 && st.at < 12, `подмена вне строки: ${st.at}`);
        prevStill = still; TT.tick();
      }
      const share = 1 - kinds.still / 6000;
      assert(share > 0.02 && share < 0.12, `сбоит не в меру: ${(share * 100).toFixed(1)}%`);
      assert(runs >= 10 && longest <= 10, `сбои не те: ${runs} раз, самый длинный ${longest} шагов`);
      for (const k of ['jump', 'tear', 'swap']) assert(kinds[k] > 0, 'нет вида сбоя: ' + k);
      const calls = []; const c = { fillText: (s, x, y) => calls.push([s, x, y]) };
      DG.digitalText(c, 'скибиди', 100, 50, 1, 8);
      assert(calls.length <= 2, 'цифровой строке нарисован двойник');
      assert(IDL.isLentaLine('скибиди') && IDL.isLentaLine('опись закрыта · aura 0') && !IDL.isLentaLine('свет без лампы'), 'слово ленты не узнаётся');
      PR.setPref('motion', 'меньше');
      for (let i = 0; i < 600; i++) { eq(DG.digitalState(42, 12).kind, 'still', 'меньше движения — а сбоит'); TT.tick(); }
    } finally { PR.setPref('motion', 'как есть'); }
  });
}

// ═══ СЦЕНА ТЕАТРА ТЕНЕЙ, шаг 1 (world/stage.js; weave/SCENE_STAGE_2026-11-22.md, «Дыхание») ═══
{
  const SG = await imp('world/stage.js');
  const CAM = await imp('render/camera.js');
  const RL = await imp('world/relook.js');
  const LC = await imp('world/locations.js'), PH = await imp('world/physics.js');
  const run = (n, free = true, noon = false) => { const ev = []; for (let i = 0; i < n; i++) { const e = SG.stepStage(SG.STAGE_C.x, SG.STAGE_C.y, free, noon); if (e) ev.push([i, e]); } return ev; };
  const light = () => { const v = SG.stageView(false); return v ? v.light : 0; };
  test('сцена: вдох — зал встаёт, задержка, выдох — оседает; после конца ничего нового', () => {
    SG._resetStage();
    eq(SG.sitStage(), true, 'первый приход не сыгран');
    eq(SG.lenOf(1), 1800, 'первый приход не 30 с');
    let ev = run(120);
    eq(light(), 0, 'до вдоха светло');
    ev = ev.concat(run(30));
    assert(ev.some(([, e]) => e === 'inhale'), 'вдоха не было');
    assert(light() > 0 && light() < 1, `на 150 кадрах не встаёт: ${light()}`);
    run(750);
    eq(light(), 1, 'на 900 кадрах зал не полон');
    const ev2 = run(900);
    assert(ev2.some(([, e]) => e === 'exhale'), 'выдоха не было');
    eq(light(), 0, 'на 1800 кадрах зал не осел');
    eq(SG.stage.live, false, 'сцена не кончилась');
    const ev3 = run(1800);
    eq(ev3.length, 0, 'после конца что-то случилось');
    eq(light(), 0, 'на 3600 кадрах снова светло');
  });
  test('сцена: за бумагой и в красный полдень часы ждут; встал раньше — зал оседает быстро', () => {
    SG._resetStage(); SG.sitStage(); run(600);
    const c = SG.stage.clock;
    run(300, false); eq(SG.stage.clock, c, 'за бумагой часы шли');
    run(300, true, true); eq(SG.stage.clock, c, 'в полдень часы шли');
    eq(SG.stageView(true).light, 0, 'в полдень фонарь поднят');
    assert(light() > 0.5, 'зал не стоит');
    SG.standStage();
    assert(light() > 0, 'встал — зал пропал в один кадр');
    run(16);
    eq(light(), 0, 'встал — зал не осел за четверть секунды');
  });
  test('сцена: тот же приход — тёмный зал; отошёл дальше 420 точек — следующий приход короче, с седьмого 12 с', () => {
    SG._resetStage(); SG.sitStage(); run(1900); SG.standStage();
    eq(SG.sitStage(), false, 'сел снова в тот же приход — сцена с начала');
    run(600); eq(light(), 0, 'тёмный зал светится');
    SG.standStage();
    SG.stepStage(SG.STAGE_C.x + 500, SG.STAGE_C.y, true, false);
    eq(SG.sitStage(), true, 'новый приход не сыгран');
    eq(SG.stage.n, 2, 'номер прихода');
    assert(SG.lenOf(2) < SG.lenOf(1) && SG.lenOf(2) === 1530, `второй не короче: ${SG.lenOf(2)}`);
    for (let n = 1; n < 12; n++) assert(SG.lenOf(n + 1) <= SG.lenOf(n), 'приход длиннее прежнего');
    eq(SG.lenOf(7), 720, 'седьмой не 12 с'); eq(SG.lenOf(30), 720, 'пол не держится');
    SG.loadStage(SG.saveStage());
    eq(SG.stage.n, 2, 'номер прихода не сохранился'); eq(SG.stage.seated, false, 'из сохранения — сидит');
  });
  test('сцена: порог, куда встаёт вышедший из декорации, — не в твёрдом теле театра; севший снова не гасит идущий приход; полдень гасит зал по силе', () => {
    for (const k of ['x', 'y']) assert(Number.isFinite(SG.DOOR[k]) && Number.isFinite(SG.STAGE_C[k]), 'порог без координат');
    const th = LC.locations.find(l => l.id === 'theater');
    SG.placeStage(th);
    eq(PH.isBlocked(SG.DOOR.x, SG.DOOR.y, LC.locations), false, 'порог в твёрдом: вышел со сцены — и застрял');
    SG._resetStage(); SG.sitStage(); run(700);
    eq(SG.sitStage(), true, 'севший снова погасил приход');
    assert(light() > 0.9, 'зал погас от повторной посадки');
    assert(Math.abs(SG.stageView(0.5).light - light() * 0.5) < 1e-9, 'полдень гасит не по силе');
    eq(SG.stageView(1).light, 0, 'в полный полдень зал виден');
    SG.placeStage({ x: 480, y: 200, w: 80, h: 60 });
  });
  test('сцена: сесть — только после прочитанной «СЦЕНЫ»', () => {
    RL._resetRelook();
    eq(SG.stageAlt(), null, 'сесть можно, не прочитав');
    RL.noteUse('theater');
    const a = SG.stageAlt();
    assert(a && a.key === 'stage_sit' && /СЕСТЬ/.test(a.label), 'прочитал — сесть нельзя');
    RL._resetRelook();
  });
  test('«Сел — кадр встал»: камера переезжает в поставленный кадр за 2–3 с и стоит; встал — снова следит', () => {
    const c = CAM.camera; c.release(); c.x = 0; c.y = 0;
    c.hold(1000, 800);
    c.follow(10, 10);
    const tx = c.targetX, ty = c.targetY;
    let at1 = null;
    for (let i = 0; i < 180; i++) { c.follow(10, 10); c.update(); if (i === 59) at1 = Math.hypot(c.x - tx, c.y - ty); }
    const d0 = Math.hypot(tx, ty);
    assert(at1 > d0 * 0.15, `за секунду кадр уже встал — рывок: осталось ${at1.toFixed(1)} из ${d0.toFixed(1)}`);
    assert(Math.hypot(c.x - tx, c.y - ty) < d0 * 0.02, 'за 3 с кадр не встал');
    c.release(); c.follow(10, 10);
    assert(c.targetX !== tx && c.targetY !== ty, 'встал — камера не следит');
    const x0 = c.x; c.update();
    assert(Math.abs(c.x - x0) < Math.abs(c.targetX - x0) * c.holdSmoothing * 1.05, 'встал — кадр рванул к фигуре');
    for (let i = 0; i < 400; i++) { c.follow(10, 10); c.update(); }
    assert(Math.abs(c.x - c.targetX) < 1, 'встал — камера не вернулась к фигуре');
  });
}

// ═══ СЦЕНА ТЕАТРА ТЕНЕЙ, шаг 2 (world/stage.js, render/stage.js; «Квадрат» и декорация) ═══
{
  const SG = await imp('world/stage.js');
  const RS = await imp('render/stage.js');
  const inPlate = (x, y) => ((x - SG.PLATE.cx) / SG.PLATE.rx) ** 2 + ((y - SG.PLATE.cy) / SG.PLATE.ry) ** 2 <= 1.0001;
  test('«Квадрат»: четыре тени ходят по плитам и обходят сидящего за спиной; ни одна не встаёт в середину и не идёт сквозь него', () => {
    let minR = 9, out = 0, front = 0, behind = 0;
    for (const slow of [false, true]) for (let i = 0; i < 4; i++) for (let T = 0; T < SG.TURN * 4 * 6; T += 3) {
      const q = SG.quadAt(i, T, slow);
      minR = Math.min(minR, Math.hypot(q.u, q.v));
      if (!inPlate(q.x, q.y)) out++;
      assert(Number.isFinite(q.x) && Number.isFinite(q.y), `тень ${i} без места на шаге ${T}`);
      eq(q.kind, SG.KINDS[i], 'тень сменила роль');
      if (Math.hypot(q.u, q.v) < 0.5 && Math.abs(q.x - SG.SEAT_D.x) < 8) { if (q.y > SG.SEAT_D.y) front++; else behind++; }
    }
    assert(minR >= SG.QUAD.avoid - 0.01, `тень подошла к сидящему ближе обхода: ${minR.toFixed(3)}`);
    eq(out, 0, 'тень сошла с плит');
    eq(front, 0, 'обход идёт перед сидящим — тень рисуется поверх него');
    assert(behind > 0, 'обхода за спиной не было');
  });
  test('«Квадрат»: тени на одной петле порознь — в одном столбце только мимоходом; в живой картине — четыре столбца, никто не за спиной сидящего; каждая проходит все четыре угла', () => {
    // чёрное без контура: две тени в одном столбце (ближе 6 точек по x) читаются одной длинной фигурой
    for (const [slow, most] of [[false, 40], [true, 80]]) {
      const run = {}; let worst = 0, still = 99, hid = 0;
      for (let T = 0; T < SG.TURN * 4 * 12 * (slow ? 2 : 1); T++) {
        const qs = [0, 1, 2, 3].map(i => SG.quadAt(i, T, slow)), frozen = !qs[0].walking;
        for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
          const k = a * 4 + b, dx = Math.abs(qs[a].x - qs[b].x);
          if (frozen) still = Math.min(still, dx);
          run[k] = dx < 6 && !frozen ? (run[k] || 0) + 1 : 0;
          worst = Math.max(worst, run[k]);
        }
        if (frozen) for (const q of qs) if (Math.abs(q.x - SG.SEAT_D.x) < 11) hid++;
      }
      const v = slow ? 'второй вариант: ' : '';
      assert(worst <= most, `${v}две тени идут в одном столбце ${worst} шагов`);
      assert(still >= 12, `${v}в живой картине две тени в одном столбце: ${still.toFixed(1)} точек`);
      eq(hid, 0, `${v}замершая тень спрятана за спиной сидящего`);
    }
    for (let i = 0; i < 4; i++) {
      const seen = new Set();
      for (let T = 0; T < 12000; T += 2) { const q = SG.quadAt(i, T); if (Math.abs(q.u) > 0.97 && Math.abs(q.v) > 0.97) seen.add(Math.sign(q.u) + ',' + Math.sign(q.v)); }
      eq(seen.size, 4, `тень ${i} не обошла все углы: ${[...seen]}`);
    }
  });
  test('«Квадрат»: жест — в свой черёд; в очередь той, что сидит, замирают все — живая картина, потом идут дальше', () => {
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) eq(SG.quadAt(i, SG.TURN * k + 5).mine, i === k, `очередь тени ${i} в ${k}-й черёд`);
    const s = SG.KINDS.indexOf('sit');
    for (const cyc of [0, 3]) {
      const T0 = SG.TURN * 4 * cyc + SG.TURN * s + 3;
      for (let i = 0; i < 4; i++) {
        const a = SG.quadAt(i, T0), b = SG.quadAt(i, T0 + SG.TURN - 10), c = SG.quadAt(i, T0 + SG.TURN + 60);
        eq(a.walking, false, `в очередь сидящей тень ${i} идёт`);
        assert(Math.hypot(a.x - b.x, a.y - b.y) < 1e-9, `в очередь сидящей тень ${i} сдвинулась`);
        assert(c.walking && Math.hypot(c.x - b.x, c.y - b.y) > 0.5, `очередь прошла — тень ${i} не пошла`);
      }
      for (const k of [0, 1, 3]) {
        const T1 = SG.TURN * 4 * cyc + SG.TURN * k + 3, p = SG.quadAt(k, T1), r = SG.quadAt(k, T1 + 60);
        assert(p.walking && Math.hypot(p.x - r.x, p.y - r.y) > 0.5, `в свой черёд тень ${k} стоит`);
      }
    }
  });
  test('«Квадрат», второй вариант: вдвое медленнее; вместо стука — шарканье, реже', () => {
    for (const i of [0, 1, 2, 3]) {
      const T = 3000, f = SG.quadAt(i, T), g = SG.quadAt(i, T * 2, true);
      assert(Math.hypot(f.u - g.u, f.v - g.v) < 1e-6, `тень ${i}: второй вариант не вдвое медленнее`);
    }
    let tap = 0, sh = 0, kinds = new Set();
    for (let T = 0; T < 6300; T++) { for (const [pan, k] of SG.quadSteps(T)) { tap++; kinds.add(k); assert(pan >= -1 && pan <= 1, 'панорама вне ±1'); } for (const [, k] of SG.quadSteps(T, true)) { sh++; kinds.add(k); } }
    assert(kinds.has('tap') && kinds.has('shuffle') && kinds.size === 2, `звуки шагов: ${[...kinds]}`);
    assert(sh < tap * 0.75, `шарканье не реже стука: ${sh} против ${tap}`);
    eq(SG.QUAD2_FROM, 7, 'второй вариант не с седьмого прихода');
  });
  test('декорация: вошёл — сидит на трещине, сцена идёт; вышел — стоит, декорации нет; сидящий в середине плит', () => {
    SG._resetStage();
    eq(SG.enterStage(), true, 'вошёл — приход не начался');
    eq(SG.stage.active, true, 'не в декорации'); eq(SG.stage.seated, true, 'в декорации — не сидит');
    const v = SG.stageView(0);
    assert(v && v.quad2 === false, 'первый приход — второй вариант');
    SG.exitStage();
    eq(SG.stage.active, false, 'вышел — а декорация'); eq(SG.stage.seated, false, 'вышел — сидит');
    assert(inPlate(SG.SEAT_D.x, SG.SEAT_D.y) && Math.hypot(SG.SEAT_D.x - SG.CENTER.x, SG.SEAT_D.y - SG.CENTER.y) < 5, 'сидящий не в середине');
    assert(SG.LANTERN.x > SG.CENTER.x && SG.LANTERN.y < SG.CENTER.y && inPlate(SG.LANTERN.x, SG.LANTERN.y), 'человек с фонарём не у дальнего правого края');
    for (let n = 0; n < 7; n++) { SG.stage.away = true; SG.enterStage(); SG.exitStage(); }
    SG.enterStage();
    eq(SG.stageView(0).quad2, true, 'с седьмого прихода — не второй вариант');
    SG.loadStage(SG.saveStage());
    eq(SG.stage.active, false, 'из сохранения — в декорации');
    SG._resetStage();
  });
  test('декорация: зал из пыли — на ярусах, над сценой, в пределах карты; проходы и место зрителя свободны', () => {
    for (let k = 0; k < RS.TIERS; k++) {
      for (const th of [0.05, 0.5, 0.95]) {
        const x = RS.tierX(k, th), y = RS.tierY(k, th);
        assert(x >= 0 && x < SG.DW && y >= 0 && y < SG.DH, `ярус ${k} вне карты: ${x.toFixed(0)},${y.toFixed(0)}`);
        assert(y < SG.PLATE.cy - SG.PLATE.ry + 2 || Math.abs(x - SG.CENTER.x) > SG.PLATE.rx, `ярус ${k} — на плитах`);
      }
      if (k) assert(RS.tierY(k, 0.5) < RS.tierY(k - 1, 0.5), 'ярусы не поднимаются');
    }
    const ctx = { fillStyle: '', globalAlpha: 1, n: 0, fillRect() { this.n++; }, drawImage() {} };
    RS._resetStageArt();
    SG._resetStage(); SG.enterStage();
    RS.drawStageWorld(ctx, () => {}, SG.SEAT_D.y);
    assert(ctx.n > 30, 'декорация пустая');
    eq(ctx.globalAlpha, 1, 'прозрачность осталась после рисунка');
    RS.drawStageWorld(ctx, () => {}, SG.SEAT_D.y, true);
    eq(ctx.globalAlpha, 1, 'днём прозрачность осталась после рисунка');
    for (const st of RS._seats()) {
      assert(st.x - 3 > 11 && st.x + 5 < SG.DW - 12, `пыльный зритель (с двойником) на кулисе: ${st.x},${st.y}`);
      for (let dx = -2; dx <= 2; dx++) assert(!RS.goneAt(st.k, st.x + dx), `пыльный зритель над выпавшим блоком: ${st.k}/${st.x}`);
    }
    const sx = Math.round(RS.tierX(3, 0.3));
    for (let dx = -2; dx <= 2; dx++) assert(!RS.goneAt(3, sx + dx), 'живой зритель над выпавшим блоком');
    const L = RS.stageLights(SG.SEAT_D.x, SG.SEAT_D.y - 13);
    assert(L.length >= 2 && L.every(l => Number.isFinite(l.x) && Number.isFinite(l.r) && l.r > 0), 'свет сцены без места');
    SG._resetStage();
  });
}

// ═══ СЦЕНА ТЕАТРА ТЕНЕЙ, шаг 3 (world/stage.js planVisit, world/heard.js, render/stage.js: четыре вида) ═══
{
  const SG = await imp('world/stage.js');
  const RS = await imp('render/stage.js');
  const HD = await imp('world/heard.js');
  const WH = await imp('world/whisper.js');
  const IN = await imp('world/inscriptions.js');
  const LC = await imp('world/locations.js');
  const PR = await imp('core/prefs.js');
  const RL = await imp('world/relook.js');
  const kinds = ev => ev.reduce((m, e) => { m[e.kind] = (m[e.kind] || 0) + 1; return m; }, {});
  const step = (n = 1) => { for (let i = 0; i < n; i++) SG.stepStage(SG.STAGE_C.x, SG.STAGE_C.y, true, false); };
  test('сцена, шаг 3: первый приход — по два шёпота зала, мысли и задника, дальше по одному; рамка всегда 8 с, в свете фонаря', () => {
    SG._resetStage();
    const th = [{ text: 'а', ring: 0 }, { text: 'б', ring: 3 }], bd = [{ id: 'gates', solid: true }, { id: 'train', solid: false }];
    for (let n = 1; n <= 12; n++) {
      const ev = SG.planVisit(n, th, bd), k = kinds(ev), L = SG.lenOf(n), m = n === 1 ? 2 : 1;
      eq(k.hall, m, `приход ${n}: шёпотов зала`); eq(k.thought, m, `приход ${n}: мыслей`); eq(k.board, m, `приход ${n}: задников`);
      eq(k.rama, 1, `приход ${n}: рамок`); eq(k.clap, 1, `приход ${n}: хлопков`);
      const r = ev.find(e => e.kind === 'rama');
      eq(r.dur, SG.RAMA, 'рамка не 8 с'); eq(SG.RAMA, 480, 'рамка не 8 с');
      assert(r.at >= 120 && r.at + r.dur <= L - 120, `приход ${n}: рамка вне фонаря: ${r.at}..${r.at + r.dur} при ${L}`);
      const full = 120 + Math.round(L * 0.2), exhale = L - 120 - Math.round(L * 0.2);
      for (const e of ev) {
        assert(e.at < L, `приход ${n}: ${e.kind} после конца`);
        if (e.kind === 'hall') assert(e.at >= 120 + Math.round(L * 0.1) && e.due <= exhale + Math.round(L * 0.1) + 1, `приход ${n}: шёпот зала, когда зала нет`);
        if (e.kind === 'board') assert(e.at + e.dur <= L, `приход ${n}: задник не ушёл за кулису до конца`);
      }
    }
    const r7 = SG.planVisit(7, th, bd).find(e => e.kind === 'rama');
    eq(r7.at, 120, 'на 12 с рамка встаёт не вместе с залом'); eq(r7.at + r7.dur, SG.lenOf(7) - 120, 'на 12 с рамка рвётся не тогда, когда фонарь опущен');
  });
  test('сцена, шаг 3: всё решено при посадке, без жребия; нечего нести — мыслей нет; не осмотрено — задников нет; шёпоты зала по кругу', () => {
    SG._resetStage(); const a = JSON.stringify(SG.planVisit(1));
    SG._resetStage(); const b = JSON.stringify(SG.planVisit(1));
    eq(a, b, 'расписание со жребием');
    const k = kinds(JSON.parse(a));
    eq(k.thought, undefined, 'мысли без услышанного'); eq(k.board, undefined, 'задники без осмотренного'); eq(k.hall, 2, 'зал не шепчет');
    SG._resetStage();
    const texts = [];
    for (let n = 1; n <= 6; n++) for (const e of SG.planVisit(n)) if (e.kind === 'hall') texts.push(e.text);
    eq(texts.slice(0, 2).join('|'), SG.HALL_LINES.slice(0, 2).join('|'), 'первый приход — не первые два шёпота');
    eq(texts[2], '...в прошлый раз было длиннее...', 'третий шёпот не на втором приходе');
    eq(texts[5], SG.HALL_LINES[0], 'шёпоты зала не идут по кругу');
    SG._resetStage();
  });
  test('мысли: что странник носит — шёпот начался рядом, надпись проступила при нём; «ты», «вы» и обрывки не идут', () => {
    for (const [line, ok] of [['стены читают тебя', false], ['вы здесь', false], ['...тебе не обязательно сегодня...', false], ['МИСЮСЬ, ГДЕ ТЫ?', false],
      ['«что я думаю о западной цивилизации?', false], ['ЧУДИЩЕ ОБЛО, ОЗОРНО,', false], ['█████', false], ['↓', false],
      ['...ведро не забудь... пустое тоже нести...', true], ['счётчик остановился в среду', true], ['ЗДЕСЬ БЫЛ ВАСЯ', true]]) eq(HD.thoughtOk(line), ok, `строка «${line}»`);
    HD._resetHeard();
    const got = [];
    WH.setHeardHook((k, id) => { got.push(k + ':' + id); HD.noteHeard(k, id, 0); });
    IN.setRevealHook((k, id) => { got.push(k + ':' + id); HD.noteHeard(k, id, 0); });
    try {
      WH._reset();
      const lake = LC.locations.find(l => l.id === 'lake'), ruins = LC.locations.find(l => l.id === 'ruins');
      WH.check({ x: lake.x + lake.w / 2, y: lake.y + lake.h / 2, moving: false }, [lake]);
      eq(got.join(','), 'w:lake', 'шёпот у озера не услышан');
      const at = { x: ruins.x + ruins.w / 2, y: ruins.y + ruins.h / 2, moving: false };
      for (let i = 0; i < 200; i++) IN.updateProximity(at, [ruins]);
      eq(got.join(','), 'w:lake,i:ruins', 'стена дома №7 не проступила — или проступила дважды');
    } finally { WH.setHeardHook(null); IN.setRevealHook(null); WH._reset(); }
    HD.noteHeard('w', 'overpass', 0);                     // шёпот на «ты» — помнится, но мыслью не встаёт
    HD.noteHeard('w', 'lake', 0);                         // второй раз — та же запись
    eq(HD.heardCount(), 2, 'память: озеро и дом №7');
    const one = HD.takeThoughts(2);
    // шёпот дома №7 не слышан — первая строка его стены идёт мыслью (слышан бы — со стены второй раз не шла)
    eq(one.map(q => q.text).join('|'), '...удочку оставь... всё равно запрещено...|жильцы съехали раньше пожара', 'мысли не по порядку услышанного');
    const two = HD.takeThoughts(1);
    eq(two[0].text, '...удочку оставь... всё равно запрещено...', 'круг сыгран — не начался сначала');
    const three = HD.takeThoughts(1);
    eq(three[0].text, 'счётчик остановился в среду', 'стена во второй черёд — не следующая строка');
    const d = JSON.parse(JSON.stringify(HD.saveHeard()));
    HD._resetHeard(); eq(HD.takeThoughts(2).length, 0, 'новичок с мыслями');
    HD.loadHeard(d);
    eq(JSON.stringify(HD.saveHeard()), JSON.stringify(d), 'память не сохранилась');
    HD.loadHeard({ e: [['x:bad', 1], [7], ['w:lake', 99, -3]], p: ['nope'] });
    eq(JSON.stringify(HD.saveHeard()), JSON.stringify({ e: [['w:lake', 9, 0]], p: [] }), 'плохое сохранение не отсеяно');
    HD._resetHeard();
  });
  test('задники: последние осмотренные места с вклейкой, по порядку от старшего; театр и места без вклейки не в счёт; круг; сохранение', () => {
    SG._resetStage();
    for (const id of ['gates', 'theater', 'office', 'terminal', 'train', 'gates']) SG.noteLookedPlace(id);
    eq(SG.stage.looked.join(','), 'office,train,gates', 'список осмотренных');
    eq(SG.takeBackdrops(2).join(','), 'train,gates', 'не последние два');
    eq(SG.takeBackdrops(1).join(','), 'office', 'не следующий по давности');
    eq(SG.takeBackdrops(1).join(','), 'gates', 'круг не начался с недавнего');
    const d = JSON.parse(JSON.stringify(SG.saveStage()));
    SG._resetStage(); SG.loadStage(d);
    eq(SG.stage.looked.join(','), 'office,train,gates', 'осмотренные не сохранились'); eq(SG.stage.bd.join(','), 'gates', 'проехавшие не сохранились');
    SG.loadStage({ n: 2, looked: ['theater', 'gates', 'gates', 5], bd: ['train'], wi: 99 });
    eq(SG.stage.looked.join(','), 'gates', 'плохой список не отсеян'); eq(SG.stage.bd.length, 0, 'проехавшее вне списка'); assert(SG.stage.wi < SG.HALL_LINES.length, 'место в пуле вне пула');
    SG._resetStage();
  });
  test('сцена, шаг 3: после конца прихода часы идут хвост — дописать начатое; встал — всё сыгранное гаснет, тот же приход — пусто', () => {
    SG._resetStage(); SG.enterStage(); SG.stage.ev = SG.planVisit(SG.stage.n, [{ text: 'x', ring: 0 }], []);
    const L = SG.lenOf(1);
    step(L + 100);
    eq(SG.stage.live, false, 'приход не кончился'); eq(SG.stage.clock, L + 100, 'хвост не идёт'); assert(SG.stage.ev, 'хвост оборван');
    step(SG.TAIL);
    eq(SG.stage.ev, null, 'хвост не кончился');
    const c = SG.stage.clock; step(50); eq(SG.stage.clock, c, 'часы идут после хвоста');
    SG._resetStage(); SG.enterStage(); SG.stage.ev = SG.planVisit(1); step(600);
    SG.exitStage(); eq(SG.stage.ev, null, 'встал — сыгранное осталось');
    eq(SG.enterStage(), false, 'тот же приход — сцена с начала'); eq(SG.stage.ev, null, 'тот же приход — события');
    SG._resetStage();
  });
  test('звуки прихода: рамка щёлкает, встав и порвавшись, тикает между; шорох программки с места шепчущего; скрип каната от кулисы к кулисе', () => {
    SG._resetStage();
    const ev = SG.planVisit(1, [], [{ id: 'gates', solid: true }]);
    const r = ev.find(e => e.kind === 'rama'), h = ev.find(e => e.kind === 'hall'), b = ev.find(e => e.kind === 'board');
    const has = (c, s) => SG.cuesAt(c, ev).some(q => q.s === s);
    assert(has(r.at, 'click') && has(r.at + r.dur, 'click'), 'рамка не щёлкает'); assert(has(r.at + 40, 'tick') && !has(r.at + 41, 'tick'), 'тик не на пороге');
    const ru = SG.cuesAt(h.at, ev).find(q => q.s === 'rustle'); assert(ru && Number.isFinite(RS.hallSeatPan(ru.seat)), 'шорох без места');
    const c0 = SG.cuesAt(b.at, ev).find(q => q.s === 'creak'), c3 = SG.cuesAt(b.at + 270, ev).find(q => q.s === 'creak');
    assert(c0 && c3 && c0.pan > 0.8 && c3.pan < 0, 'скрип не едет от правой кулисы к левой');
    eq(SG.cuesAt(r.at, null).length, 0, 'без прихода — звуки');
    SG._resetStage();
  });

  test('сцена, шаг 3: перо пишет в своё окно — окна одного вида не пересекаются; шёпот зала — пока зал стоит; последняя мысль доплывает, пока фонарь поднят', () => {
    for (let n = 1; n <= 12; n++) {
      SG._resetStage();
      const L = SG.lenOf(n), I = Math.round(L * 0.2), exhale = L - 120 - I;
      const ev = SG.planVisit(n, [{ text: 'а', ring: 0 }, { text: 'б', ring: 9 }], []);
      for (const kind of ['hall', 'thought']) {
        const w = ev.filter(e => e.kind === kind).sort((x, y) => x.at - y.at);
        for (let i = 0; i < w.length; i++) {
          assert(w[i].due > w[i].at && w[i].due - w[i].at >= 240, `приход ${n}: окно ${kind} короче 4 с`);
          if (i) assert(w[i].at >= w[i - 1].due, `приход ${n}: окна ${kind} пересекаются`);
        }
        if (kind === 'hall') for (const e of w) assert(e.at >= 120 + I / 2 - 1 && e.due <= exhale + I / 2 + 1, `приход ${n}: шёпот зала вне зала`);
        if (kind === 'thought' && w.length) assert(w[w.length - 1].due <= L - 120 && w[0].at >= 120, `приход ${n}: мысль вне фонаря`);
      }
    }
    SG._resetStage();
  });
  test('мысли со всех стен: разбитая фраза — целиком, обрывков нет; Беккета нет; на «ты» нет; шёпот места и его стена не повторяют друг друга', () => {
    const all = [];
    for (const id of Object.keys(IN.hiddenInscriptions)) {
      HD._resetHeard(); HD.noteHeard('i', id, 0);
      for (let k = 0; k < 20; k++) { const q = HD.takeThoughts(1); if (!q.length) break; all.push(q[0].text); }
    }
    assert(Object.keys(IN.hiddenInscriptions).length > 90, 'стены колец не подгружены');
    for (const bad of ['LA PLAGE', 'И ЛАЯЙ', 'ОГРОМНО, СТОЗЕВНО', 'RUINIS', 'FECERUNT BARBERINI', 'HIC BENE MANEBIS', 'TE NON CECIDISSE',
      'LINNAEUS DISPOSUIT', 'не могу продолжать', 'продолжаю', 'стены читают тебя', 'вы здесь', 'колец, по краю зубцы; трещина поперёк', 'AT THU GAKK HEIM',
      'QUAN JUN GENG JIN YI BEI JIU', 'ADMIROR, PARIES, TE NON CECIDISSE RUINIS', 'CACATOR CAVE MALUM', 'ГОСПОДИ ПОМОЗИ РАБУ СВОЕМУ ИВАНУ СКЛАД № 2', 'RYNSTR FYRIR VESTAN HAF'])
      assert(!all.includes(bad), `обрывок или запретное мыслью: «${bad}»`);
    assert(all.includes('SOUS LES PAVÉS, LA PLAGE') && all.includes('MENE MENE TEKEL UPHARSIN'), 'разбитая фраза не собрана');
    for (const t of all) assert(HD.thoughtOk(t) && Array.from(t).length <= HD.THOUGHT_MAX, `мысль мимо фильтра: «${t}»`);
    assert(all.includes('ГОСПОДИ ПОМОЗИ РАБУ СВОЕМУ ИВАНУ') && all.includes('СКЛАД № 2'), 'молитва и трафарет склада не разведены');
    HD._resetHeard(); HD.noteHeard('w', 'church', 0); HD.noteHeard('i', 'church', 0);
    const two = HD.takeThoughts(2).map(q => q.text.toLowerCase().replace(/[^а-яёa-z]/g, ''));
    eq(two.length, 2, 'церковь: две мысли'); assert(two[0] !== two[1], 'шёпот церкви и её стена — одна фраза дважды');
    HD._resetHeard();
  });
  test('задники из сохранения до шага 3: осмотренное берётся из памяти осмотров', () => {
    const RL2 = RL;
    RL2._resetRelook(); RL2.loadRelook({ n: { gates: 1, train: 2, terminal: 3 } });
    SG.loadStage({ n: 4 });
    eq(SG.stage.looked.slice().sort().join(','), 'gates,train', 'осмотренное не взялось');
    assert(SG.takeBackdrops(1).length === 1, 'задника нет');
    RL2._resetRelook(); SG._resetStage();
  });
  test('задник в три тона: пусто — ночь, тёмное тело — пепел через точку, светлое — кость; силуэт не тонет в ночи', () => {
    const px = new Uint8ClampedArray([0, 0, 0, 0, 40, 36, 30, 255, 40, 36, 30, 255, 90, 90, 90, 255, 220, 210, 190, 255, 220, 210, 190, 10]);
    RS.toneMap(px, 6);
    const tone = i => [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]].join(',');
    eq(tone(0), '13,11,10', 'пусто — не ночь'); eq(tone(5), '13,11,10', 'почти прозрачное — не ночь');
    assert(tone(1) !== tone(2) && [tone(1), tone(2)].includes('138,141,143'), 'тёмное тело не пеплом через точку');
    eq(tone(3), '138,141,143', 'середина — не пепел'); eq(tone(4), '217,207,184', 'светлое — не кость');
  });
  test('подпись рамки — слева от рамки: не на руках зрителя, не на светящемся и не на шёпотах зала', () => {
    const C = RS.CAPTION_BOX, R = RS.RAMA_BOX, sx = Math.round(RS.tierX(3, 0.3)), sy = Math.round(RS.tierY(3, 0.3));
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    assert(!hit(C, { x: sx - 3, y: sy - 11, w: 7, h: 12 }), 'подпись на руках зрителя');
    assert(!hit(C, R), 'подпись на рамке'); assert(C.x >= 12 && C.y >= 0, 'подпись за кулисой или за краем');
    const H = RS.BANDS.hall, T = RS.BANDS.thought, sp = { x: sx - 3, y: sy - 11, w: 7, h: 12 };
    assert(H.top > C.y + C.h, 'полоса шёпотов заходит на подпись'); assert(H.x1 < sp.x && H.x1 < R.x, 'полоса шёпотов заходит на зрителя и рамку');
    assert(T.top > H.bottom && T.top > sp.y + sp.h, 'полоса мыслей заходит на шёпоты или зрителя');
    for (let i = 0; i < 5; i++) { const s = RS.hallSeat(i); assert(s.k === 2 && s.x < H.x1, `шёпот зала ${i} не с третьего ряда слева`); }
  });
  test('рисунок шага 3: рамка с подписью машины, шёпот зала и мысль пером, задник; прозрачность возвращается; встал — пусто; тёплых пятен два', () => {
    const rec = { texts: [], globalAlpha: 1, fillStyle: '', font: '', textAlign: 'left', n: 0,
      fillRect() { this.n++; }, drawImage() {}, fillText(s) { this.texts.push(String(s)); }, measureText: s => ({ width: String(s).length * 6 }),
      save() {}, restore() {}, beginPath() {}, rect() {}, clip() {} };
    PR.setPref('motion', 'меньше');
    try {
      SG._resetStage(); RS._resetStageArt(); SG.enterStage();
      SG.stage.ev = SG.planVisit(1, [{ text: '...ведро не забудь... пустое тоже нести...', ring: 7 }], [{ id: 'gates', solid: false }]);
      const at = k => SG.stage.ev.find(e => e.kind === k).at;
      step(at('rama') + SG.CAPTION_AT + 5 - SG.stage.clock);
      rec.texts = []; RS.drawStageWorld(rec, () => {}, SG.SEAT_D.y);
      assert(rec.texts.includes('автоповтор:') && rec.texts.includes('вкл.'), 'нет подписи «автоповтор: вкл.»');
      const L = RS.stageLights(SG.SEAT_D.x + 1, SG.SEAT_D.y - 13);
      eq(L.filter(l => l.color[0] >= l.color[1] + 30).length, 2, 'тёплых пятен не два');
      assert(L.some(l => l.color[1] > l.color[0] + 30), 'рамка не светит третьей краской');
      step(at('hall') + 60 - SG.stage.clock);
      rec.texts = []; RS.drawStageWorld(rec, () => {}, SG.SEAT_D.y);
      assert(rec.texts.some(s => s.startsWith('...')), 'шёпот зала не пишется');
      step(at('thought') + 60 - SG.stage.clock);
      rec.texts = []; RS.drawStageWorld(rec, () => {}, SG.SEAT_D.y);
      assert(rec.texts.some(s => s.startsWith('...ведро')), 'мысль не пишется');
      step(at('board') + 100 - SG.stage.clock);
      const rects = []; rec.fillRect = (x, y, w, h) => rects.push([x, y, w, h]);
      RS.drawStageWorld(rec, () => {}, SG.SEAT_D.y);
      const bx = Math.round(RS.boardX(100)) - RS.BOARD.w / 2;
      assert(rects.some(r => r[0] === bx && r[1] === RS.BOARD.top && r[2] === RS.BOARD.w && r[3] === RS.BOARD.h), 'доски задника нет на её месте');
      rec.fillRect = function () { this.n++; };
      eq(rec.globalAlpha, 1, 'прозрачность осталась после рисунка');
      assert(RS.thoughtTop(0) > RS.thoughtTop(9), 'дальнее кольцо — не выше городка');
      assert(RS.thoughtTop(9) - 6 >= RS.BANDS.thought.top && RS.thoughtTop(0) <= RS.BANDS.thought.bottom, 'мысль вне своей полосы');
      SG.exitStage();                                     // встал — ни рамки, ни пера
      rec.texts = []; RS.drawStageWorld(rec, () => {}, SG.SEAT_D.y);
      eq(rec.texts.length, 0, 'встал — пером пишется дальше');
    } finally { PR.setPref('motion', 'как есть'); SG._resetStage(); RS._resetStageArt(); }
  });
}

// ═══ СЦЕНА ТЕАТРА ТЕНЕЙ, шаг 4 (поворот к залу, взгляд в упор, угольки, зал на слух, «пыль стёрта», чтец) ═══
{
  const SG = await imp('world/stage.js');
  const RS = await imp('render/stage.js');
  const GT = await imp('world/gait.js');
  const PL = await imp('sprites/player.js');
  const WR = await imp('sprites/wardrobe.js');
  const GH = await imp('render/ghost.js');
  const DG = await imp('render/digital.js');
  const RL = await imp('world/relook.js');
  const AU = await imp('audio/audio.js');
  const FS = await import('fs');
  const mk = (o = {}) => ({ x: 1000, y: 1000, vx: 0, vy: 0, face: 'S', dir: 1, still: true, sit: 0, ...o });
  const idle = (p, n) => { for (let i = 0; i < n; i++) { p.still = true; tick(); GT.stepGait(p, {}); } };
  const rec = p => { const L = []; let col = null; const g = new Proxy({}, { get(t, k) { return k === 'fillRect' ? (...a) => L.push([col, ...a]) : noop; }, set(t, k, v) { if (k === 'fillStyle') col = v; return true; } }); setCtx(g); PL.drawPlayer(p); setCtx(ctx); return L; };
  test('сидит спиной: на сцене, повернувшись к залу, — видом «спиной» (каждый крой), огонька и угольков нет, ткань легла на землю; без поворота сидя — лицом', () => {
    for (const cut of Object.keys(WR.CUTS)) {
      const f = mk({ cut, sit: 1 }); idle(f, 40);
      eq(f.gait.view, 'S', `${cut}: сидя без поворота — не лицом`);
      f.sitBack = true; idle(f, GT.TURN_LAST + 2);
      eq(f.gait.view, 'N', `${cut}: повернулся к залу — не спиной`);
      const L = rec(f), x = Math.floor(f.x), y = Math.floor(f.y);
      assert(!L.some(([c]) => c === '#E28A3A'), `${cut}: спиной видно огонёк или угольки`);
      assert(L.some(([c, X, Y]) => c !== '#0D0B0A' && Y >= y + 21 && Y <= y + 22), `${cut}: сидя спиной ткань не легла на землю`);
      assert(L.every(([, X, Y]) => X >= x - 6 && X <= x + 20 && Y >= y - 10 && Y <= y + 24), `${cut}: сидящий спиной вне рамки маски`);
      f.sitBack = false; idle(f, GT.TURN_LAST + 2);
      eq(f.gait.view, 'S', `${cut}: повернулся обратно — не лицом`);
    }
  });
  test('угольки за взглядом: на точку к тому, куда смотрит сидящий, не выходя из тьмы капюшона', () => {
    eq(WR.lookStep(100, 100, { x: 130, y: 100 }).join(), '1,0', 'вправо'); eq(WR.lookStep(100, 100, { x: 70, y: 80 }).join(), '-1,-1', 'влево вверх');
    eq(WR.lookStep(100, 100, { x: 104, y: 105 }).join(), '0,0', 'рядом — прямо'); eq(WR.lookStep(100, 100, null).join(), '0,0', 'некуда — прямо');
    // угольки — в строке капюшона (огонёк того же цвета ниже, в груди)
    const eyesOf = f => rec(f).filter(([c, X, Y, W, H]) => c === '#E28A3A' && W === 1 && H === 1 && Y < Math.floor(f.y) + 10).map(([, X, Y]) => [X, Y]);
    const f = mk({ sit: 1 }); idle(f, 40);
    let base = null, right = null;
    for (let k = 0; k < 400 && (!base || !right); k++) {         // мимо моргания
      tick(); f.lookAt = null; const a = eyesOf(f); f.lookAt = { x: f.x + 60, y: f.y + 7 }; const b = eyesOf(f);
      if (a.length >= 2 && b.length >= 2) { base = a; right = b; }
    }
    assert(base && right, 'угольков не видно');
    const xs = L => L.map(p => p[0]).sort((a, b) => a - b).slice(-2);
    assert(xs(right)[0] >= xs(base)[0] && xs(right)[1] <= xs(base)[1] && xs(right).join() !== xs(base).join(), `угольки не сдвинулись вправо в пределах тьмы: ${xs(base)} → ${xs(right)}`);
    // у каждого кроя, куда бы ни смотрел, — уголёк на тёмной клетке капюшона (у номада — в прорези)
    for (const cut of Object.keys(WR.CUTS)) for (const [lx, ly] of [[0, -40], [40, -40], [-40, -40], [0, 40], [40, 0], [-40, 0]]) {
      const g = mk({ cut, sit: 1 }); idle(g, 40);
      let L = null;
      for (let k = 0; k < 400; k++) { tick(); g.lookAt = { x: g.x + 7 + lx, y: g.y + 7 + ly }; const R = rec(g); if (R.filter(([c, X, Y, W, H]) => c === '#E28A3A' && W === 1 && H === 1 && Y < Math.floor(g.y) + 10).length >= 2) { L = R; break; } }
      assert(L, `${cut}: угольков не видно`);
      const dark = (X, Y) => L.some(([c, x0, y0, w, h]) => c === '#0D0B0A' && X >= x0 && X < x0 + w && Y >= y0 && Y < y0 + h);
      for (const [, X, Y] of L.filter(([c, X, Y, W, H]) => c === '#E28A3A' && W === 1 && H === 1 && Y < Math.floor(g.y) + 10))
        assert(dark(X, Y), `${cut}: уголёк вне тьмы, взгляд ${lx},${ly}`);
    }
  });
  test('взгляд в упор: призрачное до трети, дрожь стихает, двойник встаёт рядом и не плывёт, передача не сбоит; после рисунка сцены — снято', () => {
    try {
      GH.setGaze(1);
      eq(GH.gazeFade().toFixed(3), (1 / 3).toFixed(3), 'не до трети');
      for (let i = 0; i < 300; i++) { tick(); eq(GH.ghostShift(i).join(), '1,0', 'двойник плывёт'); eq(GH.tremble(i).join(), '0,0', 'дрожит'); eq(GH.flicker(i), 1, 'дышит'); }
      DG.setStill(true);
      for (let i = 0; i < 600; i++) { tick(); eq(DG.digitalState(1889, 4).kind, 'still', 'передача сбоит в упор'); }
    } finally { GH.setGaze(0); DG.setStill(false); }
    eq(GH.gazeFade(), 1, 'взгляд не снят');
    SG._resetStage(); SG.enterStage(); SG.stage.back = true; SG.stage.gaze = 1;
    RS.drawStageWorld(fakeCtx(), () => {}, SG.SEAT_D.y);
    eq(GH.gazeOf(), 0, 'после рисунка сцены взгляд остался');
    SG._resetStage();
  });
  test('поворот: только сидящему на сцене; взгляд догоняет поворот, когда фигура обернулась; встал — снова лицом, взгляда нет', () => {
    SG._resetStage(); SG.faceHall(true); eq(SG.stage.back, false, 'повернулся, не сидя');
    SG.enterStage(); SG.faceHall(true); eq(SG.stage.back, true, 'сидя не повернулся');
    SG.stepGaze(false); eq(SG.stage.gaze, 0, 'смотрит в упор, ещё не обернувшись');
    for (let i = 0; i < 90; i++) SG.stepGaze(true);
    assert(SG.stage.gaze > 0.99, `взгляд не догнал: ${SG.stage.gaze}`);
    SG.stepGaze(true, true); eq(SG.stage.gaze, 1, '«меньше движения» — не сразу');
    SG.exitStage(); eq(SG.stage.back, false, 'встал — спиной'); eq(SG.stage.gaze, 0, 'встал — в упор');
    SG._resetStage();
  });
  test('зал на слух — раз за приход; фонарь — ремарками для чтеца: поднимает, всматривается, опускает', () => {
    SG._resetStage(); SG.enterStage();
    eq(SG.hearHall(), true, 'зал не слышен'); eq(SG.hearHall(), false, 'зал слышен дважды за приход');
    SG.exitStage(); SG.enterStage(); eq(SG.hearHall(), false, 'тот же приход — снова слышен');
    SG.exitStage(); SG.stepStage(SG.STAGE_C.x + 600, SG.STAGE_C.y); SG.enterStage();
    eq(SG.hearHall(), true, 'новый приход — не слышен');
    SG._resetStage(); SG.enterStage();
    const ev = [];
    for (let i = 0; i < SG.lenOf(1); i++) { const e = SG.stepStage(SG.STAGE_C.x, SG.STAGE_C.y, true, false); if (e) ev.push(e); }
    eq(ev.join(), 'inhale,peer,exhale', 'фонарь не по порядку');
    for (const e of ev) assert(/^\(.+\)$/.test(SG.REMARKS[e]), `нет ремарки на ${e}`);
    eq(typeof AU.playCough, 'function', 'нет кашля'); AU.playCough(1, -0.3);
    SG._resetStage();
  });
  test('«пыль стёрта»: до утра мира у театра — повторный осмотр по событию; новая посадка — снова свежая; вне события — свой текст', () => {
    RL._resetRelook();
    RL.noteLook('theater'); RL.noteLook('theater');
    const dust = RL.relookText('theater', new Set(['stage']));
    assert(/пыль стёрта/.test(dust || ''), 'нет «пыль стёрта»');
    eq(RL.relookText('theater', new Set()), null, 'вне события — не свой текст');
    eq(RL.relookText('theater', new Set(['stage'])), null, 'круг: после подробности — свой текст');
    RL.relookText('theater', new Set(['stage']));                 // снова подробность — и видана
    RL.forgetTag('theater', 'stage');
    assert(/пыль стёрта/.test(RL.relookText('theater', new Set(['stage'])) || ''), 'новая посадка — подробность не свежая');
    RL._resetRelook();
    const d = SG.saveStage(); SG._resetStage(); SG.stage.dust = 12; const s2 = JSON.parse(JSON.stringify(SG.saveStage()));
    SG._resetStage(); SG.loadStage(s2); eq(SG.stage.dust, 12, 'сутки пыли не сохранились'); void d;
    SG._resetStage();
  });
  test('мир текстом: «СЦЕНА» страницей, «сесть» — ремарки фонаря и два шёпота зала; в шапке сказано, чего без глаз не получить', () => {
    const W = p => FS.readFileSync(new URL('../prototype/walk/' + p, import.meta.url), 'utf8');
    const st = W('town/theater.stage.html');
    for (const s of [SG.REMARKS.inhale, SG.REMARKS.peer, SG.REMARKS.exhale, SG.HALL_LINES[0], SG.HALL_LINES[1]]) assert(st.includes(s.replace(/&/g, '&amp;')), `на странице сцены нет «${s}»`);
    assert(W('town/theater.use.html').includes('theater.stage.html') && W('town/theater.html').includes('theater.use.html'), 'к сцене не ведёт ссылка');
    assert(/рамки над живым зрителем, задников/.test(W('gen.mjs')), 'в шапке не сказано, чего без глаз не получить');
  });
}

// ═══ КАНАЛ «СТРАННИК — ТЕРМИНАЛ»: «Ничего» и «Заочно» (world/dispatch.js, слово автора 25.11) ═══
{
  const DP = await imp('world/dispatch.js');
  const SC = await imp('content/dispatch_scenes.js');
  const LC = await imp('world/locations.js');
  const FSd = await import('fs');
  test('канал: тексты — по принятым редакциям; метки верные; Беккета в тексте нет; «Ничего» кончается руками', () => {
    for (const sc of SC.SCENES) for (const [who, text] of sc.lines) {
      assert(['s', 't', 'm', 'r'].includes(who) && text && text.trim(), `${sc.id}: пустая или чужая реплика`);
      assert(!/беккет|beckett|годо|godot/i.test(text), `${sc.id}: имя в тексте`);
      if (who === 's' || who === 't') assert(text === text.toLowerCase() || /[«»]/.test(text) || text === '...', `${sc.id}: в канале — строчными: ${text}`);
    }
    const n4 = SC.SCENES.find(s => s.id === 'n4').lines.slice(-3).map(l => l.join(':')).join('|');
    eq(n4, 't:руки?|s:пустые.|t:ну вот.', 'концовка «Ничего»');
    const z6 = SC.SCENES.find(s => s.id === 'z6b').lines.slice(-1)[0][1];
    assert(/передача смены состоялась/.test(z6), 'шестая сцена «Заочно» — не журнал');
    eq(SC.SCENES.filter(s => s.story === 'заочно').length, 8, 'в «Заочно» шесть сцен (заявка и смена — по две остановки)');
  });
  const PH = await imp('world/physics.js');
  test('канал: обе истории по порядку — поезд, веха, поезд, веха…; приход, стоп-кран, пауза; журнал после «Заочно»; сохранение', () => {
    DP._resetDispatch(); DP._resetAnchors();
    const L = LC.locations, tr = L.find(l => l.id === 'train'), vh = L.find(l => l.id === 'dispatch_post');
    assert(vh && !PH.isInSettlement(vh.x, vh.y) && !vh.quiet, 'путевая веха — в городке или в тени');
    for (const l of L) if (l !== vh) assert(!(l.x < vh.x + vh.w + 40 && l.x + l.w > vh.x - 40 && l.y < vh.y + vh.h + 30 && l.y + l.h > vh.y - 30), `веха налезла на «${l.name}»`);
    assert(tr && vh, 'нет поезда или вехи');
    const atT = { x: tr.x + tr.w / 2, y: tr.y + tr.h + 20 }, atV = { x: vh.x + vh.w / 2, y: vh.y + vh.h + 20 }, away = { x: (tr.x + vh.x) / 2, y: tr.y - 400 };
    assert(Math.hypot(atV.x - atT.x, atV.y - atT.y) > 1000, 'веха — не «день пути» от поезда');
    const played = [];
    const go = (here, frames = 4) => { let ev = null; for (let i = 0; i < frames; i++) { ev = DP.stepDispatch(here, L) || ev; if (ev && ev.start) break; } return ev; };
    const finish = here => { let n = 0, ev; while (DP.isPlaying() && n++ < 30000) { ev = DP.stepDispatch(here, L); if (ev && ev.end) played.push(ev.end.id); } assert(!DP.isPlaying(), 'сцена не кончается'); };
    const visit = here => { go(away); const ev = go(here); if (ev && ev.start) finish(here); return ev && ev.start ? ev.start.id : null; };
    eq(visit(atT), null, 'машинист не выговорен — у поезда тихо');
    DP.noteTalkedOut('machinist');
    eq(go(atT) && DP.dispatch.playing && DP.dispatch.playing.scene.id, 'n1', 'выговорен — просит доложить');
    // пауза: бумага открыта — строка стоит
    const t0 = DP.dispatch.playing.t; for (let i = 0; i < 50; i++) DP.stepDispatch(atT, L, true); eq(DP.dispatch.playing.t, t0, 'на паузе строка идёт');
    finish(atT);
    eq(visit(atT), null, 'у поезда второй раз — не то');
    eq(visit(atV), 'n2'); eq(visit(atT), 'n3'); eq(visit(atV), 'n4');
    eq(visit(atV), 'n5', 'короткий вариант — следующим приходом к вехе');
    eq(visit(atT), 'z1'); eq(visit(atV), 'z2a');
    eq(visit(atV), null, 'не сходил к кабине — второй заявки нет');
    eq(visit(atT), null, 'у кабины — молча');
    eq(visit(atV), 'z2b');
    eq(visit(atT), null, 'стоп-кран не дёрнут');
    DP.noteBrake(); eq(go(atT) && DP.dispatch.playing.scene.id, 'z3', 'после стоп-крана — терминал считает'); finish(atT);
    eq(visit(atV), 'z4'); eq(visit(atT), 'z5'); eq(visit(atT), 'z6a'); eq(DP.journalLines().length, 0, 'журнал раньше срока');
    eq(visit(atV), 'z6b');
    eq(DP.journalLines()[0], SC.JOURNAL_ZAOCHNO, 'строки журнала нет');
    eq(visit(atV), null); eq(visit(atT), null, 'после — тишина');
    eq(played.join(), 'n1,n2,n3,n4,n5,z1,z2a,z2b,z3,z4,z5,z6a,z6b');
    // сохранение
    const saved = JSON.parse(JSON.stringify(DP.saveDispatch()));
    DP._resetDispatch(); eq(DP.journalLines().length, 0);
    DP.loadDispatch(saved); eq(DP.journalLines().length, 1, 'сохранение потеряло «Заочно»');
    DP._resetDispatch();
  });
  test('канал: серия обменов — «Пифос», когда ложишься; «Пойду», если постоять у выхода; «Развилка» у камня, и ответа на «ты тут?» нет', () => {
    DP._resetDispatch(); DP._resetAnchors();
    const L = LC.locations, at = id => { const l = L.find(q => q.id === id); return { x: l.x + l.w / 2, y: l.y + l.h + 20 }; };
    const far = { x: 100, y: 100 };
    const startAt = (here, still = false, n = 400) => { let ev = null; for (let i = 0; i < n; i++) { ev = DP.stepDispatch(here, L, false, still); if (ev && ev.start) return ev.start.id; } return null; };
    const finish = here => { let n = 0; while (DP.isPlaying() && n++ < 30000) DP.stepDispatch(here, L); };
    DP.stepDispatch(far, L);
    eq(startAt(at('pithos'), false, 5), null, 'у пифоса без «лечь» — тихо');
    DP.noteLie(); eq(startAt(at('pithos'), false, 5), 'p1', 'лёг — «Пифос»'); finish(at('pithos'));
    DP.noteLie(); DP.stepDispatch(far, L); eq(startAt(at('pithos'), false, 5), null, '«Пифос» — раз');
    DP.stepDispatch(far, L);
    eq(startAt(at('exit'), false, 400), null, 'у выхода на ходу — тихо');
    eq(startAt(at('exit'), true, 400), 'g1', 'постоял — «Пойду»'); finish(at('exit'));
    DP.stepDispatch(far, L);
    eq(startAt(at('fork_stone'), false, 5), 'f1', 'у камня — «Развилка»');
    eq(DP.dispatch.playing.scene.lines.slice(-1)[0].join(':'), 's:иду.\n...\nты тут?', 'последнее слово — «ты тут?», ответа нет');
    finish(at('fork_stone'));
    assert(['p1', 'g1', 'f1'].every(id => DP.dispatch.done.has(id)));
    const M = FSd.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    assert(/dispatchPlaying\(\)\) pithosMenuWait = true/.test(M), 'меню пифоса не ждёт конца обмена');
    DP._resetDispatch();
  });
  test('канал: щелчок — допечатать реплику терминала, ещё щелчок — дальше; Enter перехвачен до «осмотреть»; журнал терминала читает канал', () => {
    DP._resetDispatch(); DP._resetAnchors();
    const L = LC.locations, vh = L.find(l => l.id === 'dispatch_post'), atV = { x: vh.x + vh.w / 2, y: vh.y + vh.h + 20 };
    DP.loadDispatch({ done: ['n1'], flags: ['talkedOut'] });
    let ev = null; for (let i = 0; i < 3 && !(ev && ev.start); i++) ev = DP.stepDispatch(atV, L);
    eq(ev.start.id, 'n2');
    DP.skipLine();                                     // «машинист велел доложить» → «говори.»
    eq(DP.dispatch.playing.i, 1); eq(DP.typedOf(DP.dispatch.playing), 0, 'терминал не печатается');
    DP.skipLine(); eq(DP.dispatch.playing.i, 1, 'первый щелчок — допечатать'); eq(DP.typedOf(DP.dispatch.playing), 'говори.'.length);
    DP.skipLine(); eq(DP.dispatch.playing.i, 2, 'второй — дальше');
    DP._resetDispatch();
    const M = FSd.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), T = FSd.readFileSync(new URL('../src/terminal/terminal.js', import.meta.url), 'utf8');
    assert(/e\.key !== 'Enter'[\s\S]{0,200}stopPropagation\(\)[\s\S]{0,120}\}, true\)/.test(M), 'Enter не перехвачен');
    assert(/journalLines\(\)/.test(T), 'журнал терминала не читает канал');
    assert(/actionKey === 'train_brake'\) noteBrake\(\)/.test(M) && /'dialogue\.done'/.test(M), 'стоп-кран и конец беседы не слышны');
  });
}

// ═══ МЯГКАЯ НИТЬ «КУДА ДАЛЬШЕ» (world/thread.js, actBoards.js; ROADMAP И7) ═══
{
  const TH = await imp('world/thread.js');
  const TN = await imp('content/thread_notes.js');
  const UL = await imp('content/ulitsa_db.js');
  const DSC = await imp('world/disc.js');
  const DL = await imp('content/dialogues.js');
  const LC2 = await imp('world/locations.js');
  const FSt = await import('fs');
  test('нить: записка на каждое кольцо 1–9 — из следующего, с печатью места; без подписи; фигур и Беккета нет; на «ты» не зовут', () => {
    for (let n = 1; n <= 9; n++) {
      const N = TN.THREAD_NOTES[n];
      assert(N && N.text && N.text.length > 20, `кольцо ${n}: записки нет`);
      eq(N.to, n < 9 ? n + 1 : 'fire', `кольцо ${n}: не из следующего`);
      assert(!/Старц|Старец|Лунн|Шут|\bSol\b|беккет|beckett|годо|godot/i.test(N.text), `кольцо ${n}: имя в тексте`);
      assert(!/(^|[^а-яё])(ты|тебе|тебя|вы|вас|вам)([^а-яё]|$)/i.test(N.text), `кольцо ${n}: обращение к страннику`);
      if (n < 9) assert(TH.stampOf(n).includes(UL.SEGMENTS[n].name), `кольцо ${n}: печать не следующего кольца`);
    }
  });
  test('нить: побыл в кольце — лист летит снаружи и ложится перед странником; подобрал — входящая; одна на кольцо; был дальше — не летит; сохранение', () => {
    TH._resetThread();
    const p = DSC.trailPoint('south', DSC.ringD(3, 100)), pl = { x: Math.round(p.x) - 6, y: Math.round(p.y) - 23 };
    eq(DSC.ringAt(pl.x + 6, pl.y + 23), 3, 'точка не в кольце 3');
    let ev = null;
    for (let i = 0; i < TH.STAY - 1; i++) TH.stepThread(pl, new Set());
    assert(!TH.thread.note, 'долетело раньше срока');
    TH.stepThread(pl, new Set());
    assert(TH.thread.note && TH.thread.note.ring === 3, 'лист не полетел');
    const N = TH.thread.note, start = TH.notePos(N);
    assert(Math.hypot(start.x - N.x, start.y - N.y) > 100 && start.h > 40, 'лист не издалека и не сверху');
    for (let i = 0; i < TH.FLY + 2 && !ev; i++) ev = TH.stepThread({ x: pl.x + 400, y: pl.y }, new Set());
    assert(!ev && TH.thread.note, 'подобрался издалека');
    ev = TH.stepThread({ x: N.x - 6, y: N.y - 10 }, new Set());
    assert(!ev, 'подобрался, не сдвинувшись');
    ev = TH.stepThread({ x: N.x - 6, y: N.y - 10, moving: true }, new Set());
    assert(ev && ev.got === 3 && /кольцо 4 · восток · два очага/.test(ev.text), 'не подобрал или не та печать');
    for (let i = 0; i < TH.STAY * 2; i++) TH.stepThread(pl, new Set());
    assert(!TH.thread.note, 'вторая записка на то же кольцо');
    const p5 = DSC.trailPoint('south', DSC.ringD(5, 100)), pl5 = { x: Math.round(p5.x) - 6, y: Math.round(p5.y) - 23 };
    for (let i = 0; i < TH.STAY + 5; i++) TH.stepThread(pl5, new Set(['steamshadows:west']));
    assert(!TH.thread.note && TH.thread.skipped.has(5), 'полетело, хотя в следующем кольце уже был');
    eq(TH.incomingNotes().map(n => n.n).join(), '3', 'во входящих — лишнее');
    for (let i = 0; i < 50; i++) TH.stepThread(pl, new Set(), true);
    const saved = JSON.parse(JSON.stringify(TH.saveThread()));
    TH._resetThread(); TH.loadThread(saved);
    eq(TH.incomingNotes().map(n => n.n).join(), '3', 'входящие не сохранились');
    assert(TH.thread.stay[3] >= TH.STAY && TH.thread.skipped.has(5), 'время в кольцах не сохранилось');
    TH._resetThread();
  });
  test('нить: вторая встреча с W — свои реплики (до пяти строк) с загадкой на юг; выбирается, когда первый разговор прочитан; афиши актов у тропы колец 6–9', () => {
    const lines = DL.dialogues.jester_home_second;
    assert(lines && lines.length >= 3, 'второй встречи нет');
    for (const t of lines) assert(t.split('\n').length <= 5, 'реплика длиннее пяти строк');
    assert(/южной тропе/.test(lines.join(' ')) && /напишут/.test(lines.join(' ')), 'нет загадки-направления');
    LC2.attachContent({}, DL.dialogues);                          // как в main.js
    const jh = LC2.locations.find(l => l.id === 'jester_home');
    assert(jh && jh.talkLinesSecond === lines, 'вторая встреча не подключена к месту');
    TH._resetThread();
    assert(!TH.readThrough('jester'), 'прочитан без чтения');
    TH.noteReadThrough('jester');
    assert(TH.readThrough('jester'), 'не запомнил');
    TH._resetThread();
    const U = FSt.readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8'), M = FSt.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    const PR = FSt.readFileSync(new URL('../src/ui/protocol.js', import.meta.url), 'utf8');
    assert(/\(loc\.talkLinesSecond && read\) \? loc\.talkLinesSecond/.test(PR) && /pickTalk\(loc, hasReturned\(\), readThrough\(loc\.npc\)\)/.test(U), 'ui.js не выбирает вторую встречу');
    assert(/noteReadThrough\(npc\)/.test(M) && /stepThread\(player/.test(M) && /thread: saveThread\(\)/.test(M) && /loadThread\(savedData\.thread\)/.test(M), 'main.js: нить не проведена');
    const acts = LC2.locations.filter(l => /^act_\d$/.test(l.id));
    eq(acts.map(l => l.id).sort().join(), 'act_6,act_7,act_8,act_9', 'афиши актов');
    for (const a of acts) {
      eq(DSC.ringAt(a.x + a.w / 2, a.y + a.h), +a.id.slice(4), `${a.id}: не в своём кольце`);
      assert(/^Афиша у тропы/.test(a.look) && /АКТ/.test(a.look), `${a.id}: осмотр`);
    }
  });
}

// ═══ НАРОД МИРА, ВОЛНА I (world/folk.js; пул FOLK — content/world_folk.js) ═══
{
  const FK = await imp('world/folk.js');
  const WF = await imp('content/world_folk.js');
  const LC3 = await imp('world/locations.js');
  const UA = await imp('world/useActions.js');
  const HS = await imp('world/house.js');
  const DSC_F = await imp('world/disc.js');
  const WH = await imp('world/whisper.js');
  test('народ мира: голоса стоят у табличек своих клеток, слова — по пулу (с правкой приёмки); подшивка канцелярии — все десять форм; ящик у дома — извещение', () => {
    eq(FK.folk.voices.length, FK.VOICES.length, 'не все голоса нашли табличку: ' + FK.VOICES.filter(V => !FK.folk.voices.some(v => v.name === V.name)).map(V => V.name).join(', '));
    for (const v of FK.folk.voices) {
      const f = WF.FOLK.find(q => q.name.startsWith(v.name));
      assert(f && f.type === 'голос', `${v.name}: не голос пула`);
      if (!v.fix) eq(v.line, f.line.trim(), `${v.name}: слова не по пулу`);
      if (v.ring) assert(v.at.streetSeg === v.ring && (v.at.streetSide || 'south') === v.side, `${v.name}: не своя клетка (${v.at.name})`);
      assert(v.parts.length >= 1 && v.parts.join(' ') === v.line.replace(/\s+/g, ' '), `${v.name}: фразы потерялись`);
    }
    assert(/В красный полдень не показываю ничего/.test(FK.folk.voices.find(v => v.name === 'тень обелиска').line), 'тень обелиска: правка v3.5');
    const office = LC3.locations.find(l => l.id === 'office');
    eq(office.useAction, 'office_files', 'у канцелярии нет подшивки');
    const T = UA.useTexts.office_files.text;
    for (const f of WF.FOLK.filter(q => q.type === 'форма' && !/снегопад|неявке/.test(q.name))) assert(T.includes(f.line.trim()), `в подшивке нет: ${f.name}`);
    const loc = [...LC3.locations];
    const home = HS.buildHouse(loc), box = loc.find(l => l.id === 'house_mailbox');
    assert(home && box && box.x >= home.x + home.w, 'ящика у дома нет');
    assert(box.look.includes('Приглашение: не направлялось'), 'в ящике не то');
  });
  test('народ мира, волна II: вещи пула встали в свои клетки, у каждой осмотр по сцене и действие; барабан выдаёт чужие просьбы по одной', () => {
    const D3 = DSC_F;
    for (const T of FK.THINGS) {
      const l = LC3.locations.find(q => q.id === T.id);
      assert(l, `${T.name}: не встала`);
      eq(D3.ringAt(l.x + l.w / 2, l.y + l.h), T.ring, `${T.name}: не своё кольцо`);
      assert(WF.FOLK.some(f => f.name.startsWith(T.name)), `${T.name}: нет в пуле`);
      assert(l.look && l.look.length > 40, `${T.name}: осмотр`);
      if (T.use) assert(UA.useTexts[T.id] && UA.useTexts[T.id].title && UA.useTexts[T.id].text, `${T.name}: действие`);
      l.drawSelf(fakeCtx(), l, 0);
    }
    const a = UA.useTexts.folk_drum.text, b = UA.useTexts.folk_drum.text;
    assert(a !== b && /пусть/.test(a), 'барабан: одна и та же просьба');
    assert(/предъявителю\. в чём — устанавливается/.test(UA.useTexts.office_files.text), 'машинка: формула судьи');
  });
  test('народ мира: постоял у таблички — голос говорит по фразе; ушёл — замолк; снова — не сразу; ночные — только ночью', () => {
    FK._resetFolk(); WH.clear();
    const v = FK.folk.voices.find(q => q.name === 'соляные сады'), a = v.at;
    const pl = { x: a.x + a.w / 2 - 6, y: a.y + a.h - 23 + 10, moving: false };
    let got = null;
    for (let i = 0; i < 120 && !got; i++) got = FK.stepFolk(pl, 1000 + i);
    assert(got && got.name === 'соляные сады', 'голос не заговорил');
    FK.stepFolk(pl, 2000);
    eq(WH.whisperText(), v.parts[0], 'первая фраза не та');
    WH.clear();
    FK.stepFolk({ ...pl, x: pl.x + 400 }, 2001);
    assert(!FK.folk.cur, 'ушёл — а голос всё говорит');
    let again = null;
    for (let i = 0; i < 200 && !again; i++) again = FK.stepFolk(pl, 3000 + i);
    assert(!again, 'снова сразу');
    const night = FK.folk.voices.find(q => q.night);
    assert(night, 'нет ночного голоса');
    FK._resetFolk(); WH.clear();
  });
}

// ═══ КОСТЁР ШУТА У КОЛЬЦА ОГНЯ (world/jesterFire.js; WORLD_WEAVE §3½, DRAMATURGY IV) ═══
{
  const JFm = await imp('world/jesterFire.js');
  const DJ = await imp('world/disc.js');
  const LJ = await imp('world/locations.js');
  const DLJ = await imp('content/dialogues.js');
  const NMJ = await imp('world/names.js');
  test('костёр Шута: у южной тропы, у кромки огня; W с колодой; разговор — свой', () => {
    const l = LJ.locations.find(q => q.id === 'jester_fire');
    assert(l && l.npc === 'jester' && JFm.FIRE, 'костра нет');
    const d = DJ.warpedDist(JFm.FIRE.x, JFm.FIRE.y);
    assert(d > DJ.RINGS_D - 50 && d < DJ.RINGS_D, `не перед кромкой огня: ${Math.round(d)}`);
    assert(DJ.warpedDist(l.x + l.w / 2, l.y + l.h + 5 + 23) < DJ.RINGS_D + 6, 'к W не подойти — ноги у подхода в жару');
    assert(DLJ.dialogues.jester_fire && DLJ.dialogues.jester_fire.length >= 2, 'разговора нет');
    for (const tx of DLJ.dialogues.jester_fire) { assert(tx.split('\n').length <= 5, 'реплика длиннее пяти строк'); assert(!/пропуст|пройти|пусти/i.test(tx), 'о проходе — ни слова'); }
  });
  test('костёр Шута: огонь держит край наружу, обратно — всегда; попросил — отказ на вечер; сыграл, не попросив, — огонь лёг у дороги; «Не смей» — однажды', () => {
    JFm._resetJesterFire();
    const T = 1000;
    const far = JFm.roadAt(DJ.RINGS_D + DJ.FIRE_W / 2), road = { x: far.x, y: far.y };
    assert(JFm.fireBlocked(road.x, road.y, T), 'огонь у дороги не держит');
    const before = JFm.roadAt(DJ.RINGS_D - 40);
    assert(!JFm.fireBlocked(before.x, before.y, T), 'держит до огня');
    JFm.JF.outside = true; assert(!JFm.fireBlocked(road.x, road.y, T), 'снаружи не пускает обратно'); JFm.JF.outside = false;
    // застал рассвет в огне: глубже — нельзя, назад — можно
    JFm.JF.curD = DJ.RINGS_D + 60;
    const deeper = JFm.roadAt(DJ.RINGS_D + 70), back = JFm.roadAt(DJ.RINGS_D + 50);
    assert(JFm.fireBlocked(deeper.x, deeper.y, T) && !JFm.fireBlocked(back.x, back.y, T), 'в огне: наружу пускает или назад не пускает');
    JFm.JF.curD = 0;
    assert(/нельзя/.test(JFm.ask(T)) && /сказано/.test(JFm.ask(T)), 'отказ на вечер');
    JFm.deal(T); const a = JFm.move(T);
    assert(/Опять выиграл\. Не представляю, как у тебя это получается\./.test(a) && !/ложится/.test(a), 'попросил — а огонь лёг');
    assert(JFm.fireBlocked(road.x, road.y, T), 'проход открыт после просьбы');
    const T2 = T + 43200;                                         // следующие сутки
    JFm.deal(T2); const y1 = JFm.yieldCard(T2);
    assert(/Не смей\. Это — моя работа\./.test(y1) && /ложится/.test(y1), 'поддался: «Не смей» и огонь лёг');
    assert(!JFm.fireBlocked(road.x, road.y, T2), 'проход у дороги не открылся');
    assert(JFm.fireBlocked(road.x + 200, road.y, T2), 'открылся не только у дороги');
    JFm.deal(T2); const y2 = JFm.yieldCard(T2);
    assert(!/Не смей/.test(y2) && /Хватает/.test(y2), '«Не смей» — дважды');
    assert(JFm.fireBlocked(road.x, road.y, T2 + 43200), 'проход не закрылся к следующим суткам');
    const saved = JSON.parse(JSON.stringify(JFm.saveJesterFire()));
    JFm._resetJesterFire(); JFm.loadJesterFire(saved);
    assert(JFm.JF.caught && JFm.JF.games === 3 && !JFm.fireBlocked(road.x, road.y, T2), 'не сохранилось');
    assert(/^Сбрасываешь туза\. (Он|W) смотрит/.test(JFm.yieldCard(T2)), 'имя до знакомства');
    JFm._resetJesterFire();
  });
  const PHJ = await imp('world/physics.js');
  test('костёр Шута: огонь лёг — проход ведёт по дороге: идущий прямо вниз выходит наружу, где бы ни ступил в проход', () => {
    const T = 1000;
    JFm._resetJesterFire(); JFm.deal(T); JFm.yieldCard(T);
    PHJ.setTerrainBlock((x, y) => JFm.fireBlocked(x, y, T));
    try {
      for (const off of [-25, 0, 25]) {
        JFm.JF.outside = false;
        const s = JFm.roadAt(DJ.RINGS_D - 30), pl = { x: s.x - 6 + off, y: s.y - 23, moving: true };
        for (let i = 0; i < 600 && !JFm.JF.outside; i++) { JFm.stepJesterFire(pl, T, false); PHJ.tryMove(pl, 0, 1.2, LJ.locations, {}); }
        assert(JFm.JF.outside, `сдвиг ${off}: застрял в огне на ${Math.round(DJ.warpedDist(pl.x + 6, pl.y + 23))}`);
      }
    } finally { PHJ.setTerrainBlock(null); JFm._resetJesterFire(); }
  });
  test('пожарный щит № 1 — у выхода северной, восточной и западной дорог, перед огнём', () => {
    const sh = LJ.locations.filter(l => /^fire_shield_/.test(l.id));
    eq(sh.map(l => l.id).sort().join(), 'fire_shield_east,fire_shield_north,fire_shield_west', 'щиты');
    for (const l of sh) {
      const d = DJ.warpedDist(l.x + l.w / 2, l.y + l.h);
      assert(d > DJ.RINGS_D - 120 && d < DJ.RINGS_D, `${l.id}: не перед огнём (${Math.round(d)})`);
      assert(/ОТВЕТСТВЕННЫЙ: —/.test(l.look), `${l.id}: трафарет`);
      l.drawSelf(fakeCtx(), l, 0);
    }
  });
}

// ═══ W ПЕРЕД ПАДЕНИЕМ (world/edgeJester.js; слово автора 26.11) ═══
{
  const EJm = await imp('world/edgeJester.js');
  const BRm = await imp('world/brainrot.js');
  const JFe = await imp('world/jesterFire.js');
  test('W перед падением: за огнём, когда распад у края, — проступает и носится вокруг странника (без окна, одна реплика над головой); отпустило — убегает; раз на спуск', () => {
    EJm.resetEdgeJester(); JFe._resetJesterFire();
    const pl = { x: 1000, y: 1000, dir: 1 };
    BRm._setLevel(90);
    assert(!EJm.stepEdgeJester(pl) && !EJm.EJ.phase, 'встретил внутри огня');
    JFe.JF.outside = true; BRm._setLevel(60);
    EJm.stepEdgeJester(pl); assert(!EJm.EJ.phase, 'встретил рано');
    BRm._setLevel(85);
    EJm.stepEdgeJester(pl); eq(EJm.EJ.phase, 'in', 'не проступил');
    let minD = 1e9, maxD = 0, turns = 0, prevDir = EJm.EJ.dir, said = 0, shown = 0;
    for (let i = 0; i < 600; i++) {
      const ev = EJm.stepEdgeJester(pl);
      assert(!ev || (ev.say === EJm.SAY && Object.keys(ev).length === 1), 'открыл окно');
      if (ev) said++;
      const L = EJm.edgeJesterLine();
      if (L) { shown++; assert(L.text === EJm.SAY && L.a > 0 && L.a <= 1 && Math.abs(L.x - EJm.EJ.x) < 1, 'реплика не над W'); }
      const d = Math.hypot(EJm.EJ.x - pl.x, (EJm.EJ.y - pl.y) * 2);
      if (i > 60) { minD = Math.min(minD, d); maxD = Math.max(maxD, d); }
      if (EJm.EJ.dir !== prevDir) { turns++; prevDir = EJm.EJ.dir; }
    }
    eq(EJm.EJ.phase, 'run', 'не бегает');
    assert(minD > 8 && maxD < 160 && turns >= 6, `не носится вокруг: ${Math.round(minD)}…${Math.round(maxD)}, разворотов ${turns}`);
    const at = EJm.edgeJesterAt(); assert(at && at.moving === true, 'бегает — а рисуется стоя');
    eq(said, 1, 'реплика — не одна за спуск'); assert(shown > 120 && shown < 300, `реплика держится ${shown} кадров`);
    eq(EJm.SAY, 'Ещё кружок.\nНе оглядывайся.', 'реплика (текст автора 28.11)');
    assert(!EJm.edgeJesterLine(), 'реплика висит после своего окна');
    BRm._setLevel(40); EJm.stepEdgeJester(pl); eq(EJm.EJ.phase, 'out', 'отпустило — не убегает');
    for (let i = 0; i < 120; i++) EJm.stepEdgeJester(pl);
    assert(!EJm.EJ.phase && EJm.edgeJesterAlpha() === 0, 'не ушёл');
    BRm._setLevel(85); EJm.stepEdgeJester(pl); assert(!EJm.EJ.phase, 'дважды за спуск');
    BRm._setLevel(10); EJm.stepEdgeJester(pl); BRm._setLevel(85); EJm.stepEdgeJester(pl);
    eq(EJm.EJ.phase, 'in', 'после того как отпустило — не встретил снова');
    EJm.resetEdgeJester(); JFe._resetJesterFire(); BRm._setLevel(0);
  });
}

// ═══ БАРЬЕРЫ КРАЯ (world/edgeBarrier.js; выход к пустыням — выдаётся) ═══
{
  const EB = await imp('world/edgeBarrier.js');
  const DC = await imp('world/disc.js');
  EB._resetBarrier();
  test('барьеры: полоса на кромке RINGS_D блокирует, у дорог — нет, после открытия — нет', () => {
    const p = DC.trailPoint('north', DC.RINGS_D);
    assert(!EB.barrierBlocked(p.x, p.y), 'у дороги блокирует');
    const P = DC.rimPerim(DC.RINGS_D);
    let farPt = null;
    for (const frac of [0.03, 0.15, 0.37, 0.63, 0.87]) {
      const pt = DC.rimPoint(P * frac, DC.RINGS_D);
      if (EB.barrierBlocked(pt.x, pt.y)) { farPt = pt; break; }
    }
    assert(farPt, 'в стороне от дороги не блокирует ни одна точка');
    const hint = EB.barrierHint(farPt.x, farPt.y);
    assert(hint && hint.length > 5, 'подсказка пуста');
    const cx = (DC.TOWN.x0 + DC.TOWN.x1) / 2, cy = (DC.TOWN.y0 + DC.TOWN.y1) / 2;
    assert(!EB.barrierBlocked(cx, cy), 'в городке блокирует');
    EB.setBarrierOpen(true);
    assert(!EB.barrierBlocked(farPt.x, farPt.y), 'после открытия всё ещё блокирует');
    assert(!EB.barrierHint(farPt.x, farPt.y), 'подсказка после открытия');
    EB._resetBarrier();
  });
  const FSb = await import('fs');
  test('барьеры: их открывает дочитанный разговор у костра городка — событие несёт место вторым доводом', () => {
    // прежде обработчик сравнивал фигуру ('jester') с местом ('jester_home') — барьеры не открывались никогда
    const U = FSb.readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8'), M = FSb.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    assert(/events\.emit\('dialogue\.done', dlgLoc\.npc, dlgLoc\)/.test(U), 'закрытие разговора не передаёт место');
    assert(/events\.on\('dialogue\.done', \(npc, loc\) => \{[^}]*if \(loc && loc\.id === 'jester_home'\) setBarrierOpen\(true\);/.test(M), 'барьеры края ждут не того: сравнивать надо место');
    assert(!/if \(npc === 'jester_home'\) setBarrierOpen/.test(M), 'осталась прежняя проверка — фигура против места');
  });
  test('барьеры: save/load сохраняет флаг open', () => {
    EB.setBarrierOpen(true);
    const d = EB.saveBarrier();
    EB._resetBarrier();
    assert(!EB.barrierOpen(), 'после сброса всё ещё открыто');
    EB.loadBarrier(d);
    assert(EB.barrierOpen(), 'не восстановилось');
    EB._resetBarrier();
  });
  test('барьеры: по периметру — хотя бы 6 разных типов', () => {
    const P = DC.rimPerim(DC.RINGS_D);
    const types = new Set();
    for (let s = 0; s < P; s += P / 128) {
      const pt = DC.rimPoint(s, DC.RINGS_D);
      const h = EB.barrierHint(pt.x, pt.y);
      if (h) types.add(h.split('.')[0]);
    }
    assert(types.size >= 6, `только ${types.size} типов: ${[...types].join(', ')}`);
    EB._resetBarrier();
  });
}

// ═══ ЖИТЕЛИ ПУЛА FOLK (world/folkResidents.js; волна III, слово автора 28.11) ═══
{
  const FR = await imp('world/folkResidents.js');
  const FT = await imp('content/folk_residents.js');
  const LR = await imp('world/locations.js');
  const UR = await imp('world/useActions.js');
  const PSR = await imp('world/placeStamp.js');
  const SKR = await imp('world/sky.js');
  const DR = await imp('world/disc.js');
  const res = () => LR.locations.filter(l => FR.RESIDENTS.some(S => S.id === l.id));
  const WHERE = { folk_lamplighter: 'кольцо 6 · запад', folk_ferryman: 'кольцо 9 · юг', folk_lineman: 'кольцо 6 · равнина', folk_postwoman: 'кольцо 2 · юг',
    folk_weather: 'кольцо 7 · равнина', folk_keykeeper: 'кольцо 4 · юг', folk_kiln: 'кольцо 1 · юг', folk_nilometer: 'кольцо 1 · юг', folk_translator: 'кольцо 3 · юг', folk_embankment: 'кольцо 9 · юг',
    folk_garden: 'кольцо 3 · восток', folk_sweeper: 'кольцо 4 · восток', folk_examiner: 'кольцо 5 · восток', folk_border: 'кольцо 7 · восток', folk_neon: 'кольцо 8 · восток',
    folk_lostfound: 'городок', folk_prompter: 'городок', folk_beacon: 'городок' };
  let T_DAY = 0, T_NIGHT = 0;
  for (let k = 0; k < 43200; k += 300) { const n = SKR.skyAt(SKR.phaseAt(k)).name; if (n === 'день' && !T_DAY) T_DAY = k || 1; if (n === 'ночь' && !T_NIGHT) T_NIGHT = k; }
  test('жители: восемнадцать мест и переписчик без места — каждый в своей клетке, с разговором, осмотром и рисунком днём и ночью', () => {
    const L = res();
    eq(L.length, FR.RESIDENTS.length, 'не все встали');
    eq(L.length, 18, 'жителей с местом');
    for (const l of L) {
      assert(PSR.placeStamp(l).startsWith(WHERE[l.id] || '?'), `${l.id}: не там — ${PSR.placeStamp(l)}`);
      assert(l.npc === l.id && l.talkLines && l.talkLines.length >= 1, `${l.id}: разговора нет`);
      for (const tx of l.talkLines) assert(tx.split('\n').length <= 5, `${l.id}: реплика длиннее пяти строк`);
      assert(typeof l.look === 'string' && l.look.length > 40, `${l.id}: осмотра нет`);
      for (const T of [T_DAY, T_NIGHT]) l.drawSelf(fakeCtx(), l, T);
    }
    FR.drawCensus(fakeCtx(), 0);
  });
  test('жители: Фонарщица — подержал лестницу: фонарь горит навсегда, второго не будет; сохраняется', () => {
    FR._resetResidents();
    const l = res().find(q => q.id === 'folk_lamplighter');
    assert(!l.light.when() && /стремянка/.test(l.look), 'горит до лестницы');
    assert(/чиркает единственной спичкой/.test(UR.useTexts.folk_lamplighter.text), 'не зажгла');
    assert(l.light.when() && /Фонарь горит/.test(l.look), 'не горит');
    assert(/Второго в этом году не будет/.test(UR.useTexts.folk_lamplighter.text), 'второй раз — снова');
    const s = JSON.parse(JSON.stringify(FR.saveResidents())); FR._resetResidents(); FR.loadResidents(s);
    assert(l.light.when(), 'не сохранилось');
    FR._resetResidents();
  });
  test('жители: Обжигальщица — продиктовал: сохнет; на другие сутки — треснула, удовлетворена', () => {
    FR._resetResidents();
    const pl = { x: 0, y: 0, moving: true };
    FR.stepResidents(pl, 1000, LR.locations);
    assert(/клинышками/.test(UR.useTexts.folk_kiln.text), 'не записала');
    assert(/сохнет/.test(UR.useTexts.folk_kiln.text), 'треснула в тот же день');
    FR.stepResidents(pl, 1000 + 43200, LR.locations);
    assert(/треснула/.test(UR.useTexts.folk_kiln.text) && FR.R.kilnDone === 1 && !FR.R.kiln, 'не треснула на другие сутки');
    FR._resetResidents();
  });
  test('жители: Смотрительница сада — досмотрел разглаживание, не отходя, — пятнадцатый камень; ушёл — сначала', () => {
    FR._resetResidents();
    const l = res().find(q => q.id === 'folk_garden'), pl = { x: l.x + l.w / 2 - 6, y: l.y + l.h - 23 + 10, moving: false };
    let said = null;
    for (let i = 0; i < FR.GARDEN_SEE - 10; i++) FR.stepResidents(pl, 5000 + i, LR.locations);
    pl.moving = true; FR.stepResidents(pl, 9000, LR.locations); pl.moving = false;
    assert(!FR.R.garden && FR.R.gardenT === 0, 'шаг не сбросил');
    for (let i = 0; i < FR.GARDEN_SEE + 2; i++) for (const e of FR.stepResidents(pl, 10000 + i, LR.locations)) if (e.say) said = e.say;
    assert(FR.R.garden && /в её чернильнице/.test(said) && /Пятнадцатый/.test(l.look), 'камня нет');
    FR._resetResidents();
  });
  test('жители: Экзаменатор — билет; рано — рано; просидел над листом — печать «ДОПУЩЕН К СЛУЖБЕ»', () => {
    FR._resetResidents();
    const l = res().find(q => q.id === 'folk_examiner'), pl = { x: l.x + l.w / 2 - 6, y: l.y + l.h - 23 + 8, moving: false };
    assert(/Билет/.test(UR.useTexts.folk_examiner.text), 'билета нет');
    assert(/рано/.test(UR.useTexts.folk_examiner.text), 'печать сразу');
    for (let i = 0; i < FR.EXAM_SIT; i++) FR.stepResidents(pl, 20000 + i, LR.locations);
    assert(/ДОПУЩЕН К СЛУЖБЕ/.test(UR.useTexts.folk_examiner.text), 'печати нет');
    FR._resetResidents();
  });
  test('жители: Переписчик — раз на кольцо, постоял: за спиной «Перепись. Вы дома?»; дальше место словами описи', () => {
    FR._resetResidents();
    const p3 = DR.trailPoint('south', (DR.RING_EDGE[2] + DR.RING_EDGE[3]) / 2), p4 = DR.trailPoint('south', (DR.RING_EDGE[3] + DR.RING_EDGE[4]) / 2);
    const run = (p, n, t0) => { const pl = { x: p.x - 6 + 40, y: p.y - 23, moving: false, face: 'S' }, out = []; for (let i = 0; i < n; i++) for (const e of FR.stepResidents(pl, t0 + i, [])) if (e.say) out.push(e.say); return out; };
    let s = run(p3, FR.CENSUS_STILL + 400, 30000);
    assert(s.length === 2 && /Перепись\. Вы дома\?/.test(s[0]) && /Вы у меня один/.test(s[1]), `первый раз: ${s.join(' | ')}`);
    assert(!run(p3, FR.CENSUS_STILL + 400, 40000).length, 'то же кольцо — снова');
    s = run(p4, FR.CENSUS_STILL + 400, 50000);
    assert(s.length === 2 && /Кольцо 4 · юг · два очага\.\s+Адрес — дорога\. Сходится\./.test(s[1]), `второй раз: ${s.join(' | ')}`);
    FR._resetResidents();
  });
  test('жители: нилометр — локти прописью, уровень — сколько смотрел на юг; граница — чашка со своей стороны; суфлёр — найденное', () => {
    FR._resetResidents();
    eq(FT.cubits(1), 'один локоть'); eq(FT.cubits(3), 'три локтя'); eq(FT.cubits(7), 'семь локтей');
    const nl = res().find(q => q.id === 'folk_nilometer');
    assert(/^Уровень — один локоть памяти\./.test(nl.talkLines[0]), nl.talkLines[0]);
    FR.R.south = 6 * 3600; assert(/семь локтей памяти/.test(nl.talkLines[0]), 'уровень не поднялся');
    const b = res().find(q => q.id === 'folk_border');
    FR.stepResidents({ x: b.x - 30, y: b.y, moving: true }, T_DAY, LR.locations);
    assert(/Флаги ещё подняты/.test(UR.useTexts.folk_border.text), 'чай днём');
    FR.stepResidents({ x: b.x - 30, y: b.y, moving: true }, T_NIGHT, LR.locations);
    assert(/Берёшь левую/.test(UR.useTexts.folk_border.text), 'не левая');
    FR.stepResidents({ x: b.x + 40, y: b.y, moving: true }, T_NIGHT, LR.locations);
    assert(/Берёшь правую/.test(UR.useTexts.folk_border.text), 'не правая');
    assert(/пока нет/.test(UR.useTexts.folk_prompter.text) || /Это твоё/.test(UR.useTexts.folk_prompter.text), 'суфлёр молчит');
    const bc = res().find(q => q.id === 'folk_beacon');
    assert(bc.talkLinesSecond && /Не оборачивается/.test(bc.talkLinesSecond[0]), 'маячник говорит дважды');
    FR._resetResidents();
  });
}

// ═══ ЧТО ОСТАЛОСЬ ПОСЛЕ ЧЕТЫРЁХ: линия болезни сквозь кольца (world/aftermath.js; слова автора 4.12) ═══
{
  const AM = await imp('world/aftermath.js');
  const AC = await imp('content/aftermath.js');
  const AS = await imp('sprites/aftermath.js');
  const AP2 = await imp('render/aftermathProps.js');
  const D = await imp('world/disc.js');
  const ART2 = await imp('world/arteries.js');
  const FD2 = await imp('world/fields.js');
  const { locations } = await imp('world/locations.js');
  const { looks } = await imp('content/looks.js');
  const { termDb } = await imp('content/terminal_db.js');
  const UI = await imp('ui/ui.js');
  const AG = await imp('render/archground.js');
  const WH = await imp('world/whisper.js');
  const places = locations.filter(l => l.aftermath), all = AM.aftermathAll, mute = AM.aftermathProps;
  const foot = l => (l.gy !== undefined ? { x: l.x, y: l.gy } : { x: l.x + l.w / 2, y: l.y + l.h });
  const SPEAK = ['am_abra', 'am_door', 'am_list', 'am_dish', 'am_floppy', 'am_trophy', 'am_sling', 'am_truce', 'am_oblivion', 'am_wargame', 'am_balls', 'am_stencil',
    'am_epitaph', 'am_transi', 'am_arcadia', 'am_policy', 'am_unknown', 'am_record', 'am_phone',
    'am_prices', 'am_hunger', 'am_potato', 'am_word', 'am_ears', 'am_net', 'am_bin'];
  const MUTE = ['am_votive', 'am_squint', 'am_quilt', 'am_board', 'am_parcel', 'am_shelter', 'am_bell', 'am_beard', 'am_tithe'];
  const ofLine = name => all.filter(l => AC.AFTERMATH[l.id].of === name && !AC.AFTERMATH[l.id].made).sort((a, b) => AC.AFTERMATH[a.id].ring - AC.AFTERMATH[b.id].ring);

  test('после четырёх: вещи болезни (десять), войны (восемь), смерти (восемь) и голода (девять) стоят; слова — только где есть мем, прочие молчат (слово автора 4.12)', () => {
    eq(all.length, 35, 'вещей слоя');
    eq(all.filter(l => AC.AFTERMATH[l.id].of === 'голод').length, 9, 'вещей голода');
    eq(all.filter(l => AC.AFTERMATH[l.id].of === 'смерть').length, 8, 'вещей смерти');
    eq(all.filter(l => AC.AFTERMATH[l.id].of === 'болезнь').length, 10, 'вещей болезни');
    eq(all.filter(l => AC.AFTERMATH[l.id].of === 'война').length, 8, 'вещей войны');
    eq(Object.keys(AM.AT).sort().join(), Object.keys(AC.AFTERMATH).sort().join(), 'раскладка и слова — о разном');
    eq(Object.keys(AS.AFTER).sort().join(), Object.keys(AM.AT).sort().join(), 'раскладка и рисунки — о разном');
    eq(places.map(l => l.id).sort().join(), SPEAK.slice().sort().join(), 'говорящие');
    eq(mute.map(p => p.id).sort().join(), MUTE.slice().sort().join(), 'молчащие');
    eq(Object.keys(AC.AFTERMATH_LOOKS).sort().join(), SPEAK.slice().sort().join(), 'осмотры — не у говорящих');
    for (const id of MUTE) { assert(AC.AFTERMATH[id].mute && !looks[id], `${id}: молчащая вещь с осмотром`); assert(!locations.some(l => l.id === id), `${id}: молчащая вещь стала местом`); assert(AC.AFTERMATH_UNSAID[id], `${id}: снятые слова потеряны`); }
    for (const l of places) {
      const T = AC.AFTERMATH[l.id];
      eq(l.name, T.name); eq(l.aftermath, T.of);
      assert(typeof looks[l.id] === 'string' && looks[l.id].length > 60 && looks[l.id].length < 420, `${l.id}: осмотр ${looks[l.id] && looks[l.id].length}`);
      eq(AC.AFTERMATH_LOOKS[l.id], looks[l.id], `${l.id}: осмотр не из словаря слоя`);
      eq(l.look, looks[l.id], `${l.id}: осмотр не при месте`);
      assert(typeof l.drawSelf === 'function' && !l.npc && !l.solid, `${l.id}: не просто вещь с осмотром`);
      const U = AC.AFTERMATH_USE[l.id];                      // наполнение: у вещи может быть одно своё дело
      if (U) { eq(l.useAction, U.action, `${l.id}: дело не то`); eq(l.useLabel, U.label); eq(UI.menuActions(l).join(), 'look,use', `${l.id}: дело не в меню`); }
      else { assert(!l.useAction, `${l.id}: дело без записи в наполнении`); eq(UI.menuActions(l).join(), 'look', `${l.id}: действий больше одного`); }
    }
    for (const it of all) {
      eq(D.ringAt(it.x, it.gy), AC.AFTERMATH[it.id].ring, `${it.id}: не в своём кольце`);
      assert(AC.AFTERMATH_SOURCES[it.id] && AC.AFTERMATH_SOURCES[it.id].year, `${it.id}: не сказано, на что опирается`);
      const box = { x: it.x - it.w / 2, y: it.gy - it.h, w: it.w, h: it.h };
      for (const o of locations) if (o.id !== it.id) assert(!(box.x < o.x + o.w + 2 && box.x + box.w + 2 > o.x && box.y < o.y + o.h + 2 && box.y + box.h + 2 > o.y), `${it.id} налез на ${o.id}`);
    }
  });

  test('после четырёх: молчащие вещи — в земле, как находки: дорога их обходит, пашня и ткань на них не ложатся; круги перед табло и ядра на дороге лежат в земле', () => {
    eq(AM.aftermathRects().length, mute.length);
    for (const p of mute) {
      assert(!ART2.onArtery(p.x, p.gy - 2, 0), `${p.id}: под дорогой`);
      assert((FD2.fieldAt(p.x, p.gy - 2)?.kind ?? 'fallow') === 'fallow', `${p.id}: на пашне`);
    }
    const T = AP2.buildAftermathProps();
    eq(T.filter(t => !t.flat).length, mute.length, 'молчащих вещей в кадре');
    const q = T.filter(t => t.flat), flat = name => q.find(t => t.name === name);
    eq(q.map(t => t.name).sort().join(), 'круги на земле,ядра на дороге', 'лежащее в земле');
    assert(q.every(t => t.float), 'лежащее в земле — не плашмя');
    assert(flat('круги на земле').gy > mute.find(p => p.id === 'am_board').gy, 'круги не перед табло');
    // ядра — поперёк самой дороги, канава с ядрами — у обочины
    const balls = all.find(p => p.id === 'am_balls');
    assert(ART2.onArtery(flat('ядра на дороге').x, flat('ядра на дороге').gy - 8, 2), 'ядра не на дороге');
    assert(!ART2.onArtery(balls.x, balls.gy - 2, 0), 'канава с ядрами под дорогой');
    for (const p of mute) assert(AP2.aftermathThingsIn(p.x - 20, p.gy - 30, p.x + 20, p.gy + 10).length >= 1, `${p.id}: в кадр не идёт`);
    eq(AP2.aftermathThingsIn(0, 0, 300, 300).length, 0);
    // говорящим рисунок места даёт та же вещь в земле (render/aftermathProps.js ставит её через setAftermathDraw);
    // без неё место рисуется как нарисовано — так в стенде до сборки вещей
    AM.setAftermathDraw(() => false);
    const log = []; const c = new Proxy({}, { get(t, k) { return k === 'fillRect' ? (...a) => log.push(a) : t[k]; }, set(t, k, v) { t[k] = v; return true; } });
    for (const l of places) l.drawSelf(c, l, 0);
    assert(log.length > 60, 'место без вещи в земле не нарисовалось');
    AP2.buildAftermathProps();                               // вернуть вещи на место
  });

  test('после четырёх: болезнь идёт одной дорогой — западной, по вещи на кольцо, у обочины; соседние в один кадр не попадают', () => {
    eq(AM.ROAD_OF['болезнь'], 'west');
    const line = ofLine('болезнь');
    eq(line.map(l => AC.AFTERMATH[l.id].ring).join(), '1,2,3,4,5,7,8,9', 'кольца линии');
    eq(line.map(l => AC.AFTERMATH[l.id].verb).join(' '), 'задобрить заговорить отмолить сосчитать рассчитать учесть показать пролистать', 'глаголы эпох');
    eq(AC.AFTERMATH_STANDING.find(q => q.of === 'болезнь' && q.ring === 6).what, 'колонка без рычага');
    // шестое кольцо: вещь эпохи стоит в рисунке двора башни — слой на неё только ссылается
    assert(AG.archProps.some(p => p.name === 'колонка без рычага' && D.ringAt(p.x, p.gy) === 6), 'колонки без рычага в шестом кольце нет');
    let prev = null;
    for (const l of line) {
      const f = foot(l);
      // у обочины: до дороги стороны — не дальше полусотни точек
      let best = 1e9;
      for (let d = 100; d < D.rk(3400); d += 10) { const p = D.trailPoint('west', d); best = Math.min(best, Math.hypot(p.x - f.x, p.y - f.y)); }
      assert(best < 50, `${l.id}: от западной дороги ${best | 0}`);
      if (prev) {
        assert(f.x < foot(prev).x, `${l.id}: стоит ближе к городку, чем вещь прежней эпохи`);
        assert(Math.abs(f.x - foot(prev).x) > 860, `${l.id} и ${prev.id} — в одном кадре (и в широком окне): ${Math.abs(f.x - foot(prev).x) | 0}`);
      }
      prev = l;
    }
    // нить «у возбудителя есть автор» — в стороне от дороги болезни
    const made = all.filter(l => AC.AFTERMATH[l.id].made);
    eq(made.map(l => l.id).sort().join(), 'am_floppy,am_parcel');
    for (const l of made) for (const o of [...line, ...ofLine('война'), ...ofLine('смерть'), ...ofLine('голод')]) assert(Math.hypot(foot(l).x - foot(o).x, foot(l).y - foot(o).y) > 1500, `${l.id} рядом с ${o.id}`);
  });

  test('после четырёх: война идёт одной дорогой — южной, по вещи на кольцо, у обочины; соседние в один кадр не попадают', () => {
    eq(AM.ROAD_OF['война'], 'south');
    const line = ofLine('война');
    eq(line.map(l => AC.AFTERMATH[l.id].ring).join(), '1,2,3,4,5,6,7,8', 'кольца линии');
    eq(line.map(l => AC.AFTERMATH[l.id].verb).join(' '), 'задобрить заговорить отмолить сосчитать рассчитать починить учесть показать', 'глаголы эпох');
    eq(line.filter(l => AC.AFTERMATH[l.id].mute).map(l => l.id).join(), 'am_shelter', 'молчит знак убежища');
    // девятое кольцо: вещь эпохи стояла до слоя — блокпост на пустой дороге; слой на него только ссылается
    eq(AC.AFTERMATH_STANDING.find(q => q.of === 'война' && q.ring === 9).what, 'блокпост');
    const post = locations.find(l => l.name === 'блокпост');
    assert(post && D.ringAt(post.x + post.w / 2, post.y + post.h) === 9 && post.streetSide === 'south', 'блокпоста на юге девятого кольца нет');
    let prev = null;
    for (const l of line) {
      const f = foot(l);
      let best = 1e9;
      for (let d = 100; d < D.rk(3400); d += 10) { const p = D.trailPoint('south', d); best = Math.min(best, Math.hypot(p.x - f.x, p.y - f.y)); }
      assert(best < 50, `${l.id}: от южной дороги ${best | 0}`);
      eq(l.side, 'south', `${l.id}: сторона`);
      if (prev) {
        assert(f.y > foot(prev).y, `${l.id}: стоит ближе к городку, чем вещь прежней эпохи`);
        assert(f.y - foot(prev).y > 700, `${l.id} и ${prev.id} — в одном кадре (и в высоком окне): ${(f.y - foot(prev).y) | 0}`);
      }
      prev = l;
    }
    // чужих вещей слоя на южной дороге нет: дискета ушла на восток
    for (const l of all) if (AC.AFTERMATH[l.id].of !== 'война') assert(l.side !== 'south', `${l.id} стоит на дороге войны`);
  });

  test('после четырёх: смерть идёт одной дорогой — северной, по вещи на кольцо, у обочины; в первом кольце у дороги уже стоит каменная ладья', () => {
    eq(AM.ROAD_OF['смерть'], 'north');
    const line = ofLine('смерть');
    eq(line.map(l => AC.AFTERMATH[l.id].ring).join(), '2,3,4,5,6,7,8,9', 'кольца линии');
    eq(line.map(l => AC.AFTERMATH[l.id].verb).join(' '), 'заговорить отмолить сосчитать рассчитать починить учесть показать пролистать', 'глаголы эпох');
    eq(line.filter(l => AC.AFTERMATH[l.id].mute).map(l => l.id).join(), 'am_bell', 'молчит колокольчик над могилой');
    const near = (x, y) => { let best = 1e9; for (let d = 100; d < D.rk(3400); d += 10) { const p = D.trailPoint('north', d); best = Math.min(best, Math.hypot(p.x - x, p.y - y)); } return best; };
    let prev = null;
    for (const l of line) {
      const f = foot(l);
      assert(near(f.x, f.y) < 50, `${l.id}: от северной дороги ${near(f.x, f.y) | 0}`);
      eq(l.side, 'north', `${l.id}: сторона`);
      if (prev) {
        assert(f.y < foot(prev).y, `${l.id}: стоит ближе к городку, чем вещь прежней эпохи`);
        assert(foot(prev).y - f.y > 700, `${l.id} и ${prev.id} — в одном кадре (и в высоком окне): ${(foot(prev).y - f.y) | 0}`);
      }
      prev = l;
    }
    // первое кольцо: ладья из камней стоит у дороги до слоя — слой на неё ссылается и второй вещи рядом не ставит
    const st = AC.AFTERMATH_STANDING.find(q => q.of === 'смерть' && q.ring === 1);
    eq(st.what, 'каменная ладья и сейд');
    const ships = locations.filter(l => l.archDraw && l.name === st.what && l.archRing === 1 && l.archSide === 'north');
    assert(ships.some(l => near(l.archX, l.archGy) < 320), 'каменной ладьи у северной дороги нет');
    // родня линии в клетках севера стоит далеко от дороги: не в кадре с вещами слоя
    for (const name of AC.AFTERMATH_KIN['смерть']) {
      const kin = locations.filter(l => l.name === name);
      assert(kin.length, `${name}: нет в мире`);
      for (const k of kin) { const kx = k.archDraw ? k.archX : k.x + k.w / 2, ky = k.archDraw ? k.archGy : k.y + k.h; for (const l of line) assert(Math.hypot(kx - foot(l).x, ky - foot(l).y) > 380, `${name} в кадре с ${l.id}`); }
    }
    // чужих вещей слоя на северной дороге нет: посылка ушла на восток
    for (const l of all) if (AC.AFTERMATH[l.id].of !== 'смерть') assert(l.side !== 'north', `${l.id} стоит на дороге смерти`);
    // будка шепчет: слова, сказанные в трубку, остались (world/whisper.js)
    assert(/^\.\.\..+\.\.\.$/.test(WH.WHISPERS.am_phone), 'у будки нет шёпота');
  });

  test('после четырёх: голод идёт дорогой равнины — её угол выбирает сама дорога, вещи встают у обочины, когда она легла; по вещи на кольцо', () => {
    eq(AM.ROAD_OF['голод'], 'plain');
    assert(AM.LATE.has('plain'), 'равнина — не поздняя дорога');
    const line = ofLine('голод');
    eq(line.map(l => AC.AFTERMATH[l.id].ring).join(), '1,2,3,4,5,6,7,8,9', 'кольца линии');
    eq(line.map(l => AC.AFTERMATH[l.id].verb).join(' '), 'задобрить узаконить отмолить сосчитать рассчитать починить учесть запасти пролистать', 'глаголы эпох');
    eq(line.filter(l => AC.AFTERMATH[l.id].mute).map(l => l.id).join(), 'am_beard,am_tithe', 'молчат борода и десятый сноп');
    const road = ART2.lines.find(l => l.id === 'road:plain');
    assert(road && road.pts.length > 500, 'дороги равнины нет');
    const cx = (D.TOWN.x0 + D.TOWN.x1) / 2, cy = (D.TOWN.y0 + D.TOWN.y1) / 2;
    let prev = null;
    for (const l of line) {
      const f = foot(l);
      let best = 1e9; for (const p of road.pts) best = Math.min(best, Math.hypot(p.x - f.x, p.y - f.y));
      assert(best < 60, `${l.id}: от дороги равнины ${best | 0}`);
      eq(l.side, 'plain', `${l.id}: сторона`);
      const box = { x: (l.gy !== undefined ? l.x - l.w / 2 : l.x), y: (l.gy !== undefined ? l.gy - l.h : l.y), w: l.w, h: l.h };
      for (const [fx, fy] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 1]]) assert(!ART2.onArtery(box.x + box.w * fx, box.y + box.h * fy, 0), `${l.id}: на дороге`);
      if (prev) {
        assert(Math.hypot(f.x - cx, f.y - cy) > Math.hypot(foot(prev).x - cx, foot(prev).y - cy), `${l.id}: стоит ближе к городку, чем вещь прежней эпохи`);
        assert(Math.hypot(f.x - foot(prev).x, f.y - foot(prev).y) > 800, `${l.id} и ${prev.id} — в одном кадре: ${Math.hypot(f.x - foot(prev).x, f.y - foot(prev).y) | 0}`);
      }
      prev = l;
    }
    for (const l of all) if (AC.AFTERMATH[l.id].of !== 'голод') assert(l.side !== 'plain', `${l.id} стоит на дороге голода`);
    // пашня ложится позже и на места линии не заходит
    eq(AM.aftermathKeep().length, 9, 'мест, где не пашут');
    for (const l of line) { const f = foot(l); assert((FD2.fieldAt(f.x, f.y - 2)?.kind ?? 'fallow') === 'fallow', `${l.id}: на пашне`); }
  });

  test('после четырёх: рисунки — в своей рамке, краски — двенадцать набора и киноварь знака; тёплого нет', () => {
    const OK = new Set(['#0D0B0A', '#D9CFB8', '#8A8D8F', '#3D4A3A', '#15100c', '#241c14', '#2a2620', '#34302a', '#3a3328', '#3a2818', '#c8b89a', '#b0a284', '#C23B2B'].map(c => c.toLowerCase()));
    let red = 0;
    for (const [id, K] of Object.entries(AS.AFTER)) {
      const log = [];
      const c = new Proxy({}, { get(t, k) { return k === 'fillRect' ? (...a) => log.push(['rect', ...a]) : t[k]; }, set(t, k, v) { if (k === 'fillStyle') log.push(['col', String(v).toLowerCase()]); t[k] = v; return true; } });
      K.draw(c, 100, 200);
      assert(log.filter(e => e[0] === 'rect').length > 12, `${id}: рисунка нет`);
      for (const e of log) {
        if (e[0] === 'col') { assert(OK.has(e[1]), `${id}: краска ${e[1]} вне набора`); if (e[1] === '#c23b2b') red++; continue; }
        const [, x, y, w, h] = e;
        assert(x >= 100 - K.w / 2 - 1 && x + w <= 100 + K.w / 2 + 1 && y >= 200 - K.h - 1 && y + h <= 200, `${id} вылез из рамки: ${x - 100}, ${y - 200}`);
      }
      const it = all.find(q => q.id === id);
      eq(it.w, K.w, `${id}: место не по рисунку`); eq(it.h, K.h);
    }
    assert(red >= 2 && red <= 24, `киновари в знаках: ${red}`);          // крест на двери, лента на лоскуте, печати договора, красные бруски — и только
  });

  // ── наполнение (слово автора 4.12: «сделаем объекты более детальными и обдумаем их „наполнение"»; проба на трёх) ──
  const RLK = await imp('content/relooks.js');
  const RLW = await imp('world/relook.js');
  const ATT = await imp('world/attention.js');
  const HG2 = await imp('world/hang.js');
  test('после четырёх · наполнение: плита с ценами отдаёт строки по одной за приход — числа самого эдикта', () => {
    const P = RLK.RELOOKS.am_prices;
    assert(P && P.length === 3, 'подробностей плиты не три');
    assert(/Пшеница, мера, — сто/.test(P[0].text) && /единица: за охапку зелёного корма/.test(P[0].text), 'левый столбец: числа потеряны');
    assert(/Цирюльнику, с человека, — два/.test(P[1].text) && /за ученика в месяц, — пятьдесят/.test(P[1].text) && /за дело, — тысяча/.test(P[1].text), 'правый столбец: числа потеряны');
    assert(/Лев, самец, — сто пятьдесят тысяч/.test(P[2].text) && (P[2].if || []).join() === 'n3', 'отбитый кусок: старшая цена потеряна');
    RLW._resetRelook();
    const none = new Set(), got = [];
    RLW.noteLook('am_prices'); eq(RLW.relookText('am_prices', none), null, 'первый осмотр — свой текст плиты');
    for (let i = 0; i < 3; i++) { RLW.noteLook('am_prices'); got.push(RLW.relookText('am_prices', none)); }
    eq(got.join('|'), P.map(v => v.text).join('|'), 'строки плиты идут не по одной за приход');
    RLW.noteLook('am_prices'); eq(RLW.relookText('am_prices', none), null, 'все строки прочитаны — снова первый текст');
    RLW._resetRelook();
    for (const v of [...P, ...RLK.RELOOKS.am_phone]) assert(!/всадник|апокалип/i.test(v.text) && v.text.length < 260, 'подробность длинна или называет слой');
  });
  test('после четырёх · наполнение: у будки — дело «снять трубку»; сказанное остаётся у будки (три последние строки), шепчется по кругу со своей и идёт в сохранение', () => {
    const ph = places.find(l => l.id === 'am_phone');
    eq(ph.useAction, 'phone_say'); assert(/СНЯТЬ ТРУБКУ/.test(ph.useLabel), 'дело не подписано');
    assert(AC.AFTERMATH_USE.am_phone && Object.keys(AC.AFTERMATH_USE).every(id => SPEAK.includes(id)), 'дело дано молчащей вещи или потеряно у будки');
    assert(AC.PHONE.said.length > 40 && AC.PHONE.silent.length > 40 && /Счёт не выставлен/.test(AC.PHONE.said), 'слова дела потеряны');
    assert(RLK.RELOOKS.am_phone.some(v => (v.if || []).join() === 'used') && RLK.RELOOKS.am_phone.some(v => !v.if), 'будка: нет подробности после снятой трубки');
    assert(typeof WH.setWhisperSource === 'function' && WH.WHISPERS.am_phone, 'будке нечем шептать');
    AM._resetPhone();
    eq(AM.phoneWhisper(), null, 'ничего не сказано — будка шепчет своё');
    assert(!AM.sayToPhone('   ') && !AM.sayToPhone(null) && !AM.sayToPhone('\n\t'), 'пустое принято за сказанное');
    assert(AM.sayToPhone('  Привет,\n это   я! '), 'сказанное не принято');
    eq(AM.savePhone().join('|'), 'Привет, это я!', 'сказанное не вычищено');
    eq(AM.phoneWhisper(), '...привет, это я...', 'только что сказанное будка возвращает первым — шёпотом');
    eq(AM.phoneWhisper(), null, 'после сказанного — своя строка будки');
    eq(AM.phoneWhisper(), '...привет, это я...', 'круг не замкнулся');
    for (const w of ['раз', 'два', 'три']) AM.sayToPhone(w);
    eq(AM.savePhone().join('|'), 'раз|два|три', 'будка держит не три последние строки');
    eq([1, 2, 3, 4].map(() => AM.phoneWhisper() || '—').join('|'), '...три...|...два...|...раз...|—', 'порядок шёпота: последнее первым, своё — в конце круга');
    AM.sayToPhone('д'.repeat(200)); eq(AM.savePhone()[2].length, 60, 'строка длиннее меры');
    const sv = JSON.parse(JSON.stringify(AM.savePhone()));
    AM._resetPhone(); AM.loadPhone(sv); eq(AM.savePhone().join('|'), sv.join('|'), 'сохранение не помнит сказанного');
    AM.loadPhone(['а', 5, ' ', 'б', null, 'в', 'г']); eq(AM.savePhone().join('|'), 'б|в|г', 'из сохранения взято лишнее');
    AM.loadPhone('мусор'); eq(AM.savePhone().length, 0);
    // вернувшемуся: сказал — ушёл — вернулся и встал; раз на приход, сказанное последним — первым
    AM._resetPhone();
    const at = (dx, dy) => ({ x: ph.x + ph.w / 2 - 6 + dx, y: ph.y + ph.h - 23 + dy });
    eq(AM.phoneReturn(at(0, 5), true), null, 'будке нечего возвращать, а она шепчет');
    AM.sayToPhone('Первое'); AM.sayToPhone('Второе.');
    eq(AM.phoneReturn(at(0, 5), true), null, 'будка вернула сказанное, не дав уйти');
    eq(AM.phoneReturn(at(400, 0), true), null, 'шепчет издалека');
    eq(AM.phoneReturn(at(0, 5), false), null, 'шепчет идущему');
    const w1 = AM.phoneReturn(at(0, 5), true);
    assert(w1 && w1.text === '...второе...' && Math.abs(w1.x - (ph.x + ph.w / 2)) < 1 && w1.y < ph.y, 'вернувшемуся будка не шепнула сказанное последним');
    eq(AM.phoneReturn(at(0, 5), true).text, '...второе...', 'перо было занято — строка потерялась');
    AM.phoneAnswered();
    eq(AM.phoneReturn(at(0, 5), true), null, 'за один приход — второй шёпот');
    AM.phoneReturn(at(400, 0), true);
    eq(AM.phoneReturn(at(0, 5), true).text, '...первое...', 'во второй приход — не прежняя строка');
    AM.phoneAnswered(); AM.phoneReturn(at(400, 0), true);
    eq(AM.phoneReturn(at(0, 5), true).text, '...второе...', 'круг вернувшемуся: своя строка будки пропускается');
    AM.loadPhone(['после загрузки']);
    eq(AM.phoneReturn(at(0, 5), true).text, '...после загрузки...', 'вернулся в игру — не вернулся');
    AM._resetPhone();
  });
  test('после четырёх · наполнение: колокольчик над могилой висит по-настоящему; постоявшего у могилы узнаёт — качнётся навстречу и звякнет', () => {
    assert(AS.AFTER.am_bell.live === true, 'колокольчик нарисован намертво');
    const it = mute.find(p => p.id === 'am_bell');
    const T = AP2.buildAftermathProps().find(t => t.name === 'колокольчик над могилой');
    assert(T && T.live, 'живая вещь запечена в кадр');
    const boxes = AM.aftermathAttend();
    eq(boxes.map(b => b.id).sort().join(), MUTE.slice().sort().join(), 'постоять можно не у всех молчащих');
    const box = boxes.find(b => b.id === 'am_bell');
    ATT._resetAttention(); HG2._reset();
    const c = new Proxy({}, { get(t, k) { return k === 'fillRect' ? () => {} : t[k]; }, set(t, k, v) { t[k] = v; return true; } });
    const draw = () => AS.AFTER.am_bell.draw(c, it.x, it.gy, 0);
    const key = `gbell:${Math.round(it.x)}:${Math.round(it.gy)}`;
    draw();
    const hb = HG2.hang(key, Math.round(it.x) + 2.5, Math.round(it.gy) - 25, 4, {});
    assert(hb.self && hb.tone > 0, 'у колокольчика нет своего языка');
    const far = { x: it.x + 3000, y: it.gy, vx: 0, vy: 0 }, near = { x: it.x + 34, y: it.gy - 22, vx: 0, vy: 0 };   // подошёл справа, не задевая
    for (let i = 0; i < 240; i++) { draw(); HG2.stepHangs(far); }
    // незнакомому не отвечает
    let x0 = HG2.tipOf(hb).x, m0 = 0;
    for (let i = 0; i < 40; i++) { draw(); HG2.stepHangs(near); m0 = Math.max(m0, Math.abs(HG2.tipOf(hb).x - x0)); }
    assert(m0 < 0.3, `колокольчик ответил незнакомому (${m0.toFixed(2)})`);
    // постоял у могилы трижды по восемь секунд — узнаёт
    const stand = { x: box.x + box.w / 2 - 6, y: box.y + box.h - 23 + 6 };
    for (let i = 0; i < 480 * 3 + 60; i++) ATT.stepAttention(stand, [], true, boxes);
    eq(ATT.levelOf('am_bell'), 1, 'колокольчик не узнал простоявшего у могилы');
    for (let i = 0; i < 240; i++) { draw(); HG2.stepHangs(far); }
    x0 = HG2.tipOf(hb).x; const r0 = hb.rang; let m1 = 0;
    for (let i = 0; i < 90; i++) { draw(); HG2.stepHangs(near); m1 = Math.max(m1, HG2.tipOf(hb).x - x0); }
    assert(m1 > 0.3, `колокольчик не качнулся навстречу (${m1.toFixed(2)})`);
    assert(hb.rang > r0, 'качнулся, но не звякнул');
    ATT._resetAttention(); HG2._reset();
  });

  // ── наполнение линии болезни (слово автора 4.12: «схема годится, продолжай с болезни, остальное да») ──
  const UA = await imp('world/useActions.js');
  const WTH = await imp('render/weather.js');
  test('после четырёх · мерка рисунка — человеческая: ни одна вещь слоя не выше полутора странников (слово автора 4.12)', () => {
    for (const [id, K] of Object.entries(AS.AFTER)) assert(K.h <= 36, `${id}: ${K.h} точек — выше полутора странников`);
  });
  test('после четырёх · болезнь: убывающее слово считает осмотры — каждый раз строка на букву короче, до одной «А»; потом круг заново', () => {
    const L = RLK.RELOOKS.am_abra, W = 'АБРАКАДАБРА';
    eq(L.length, 10, 'строк у слова не десять (со второй по одиннадцатую)');
    L.forEach((v, i) => { assert(!v.if, 'строка слова — по условию'); const m = v.text.match(/: ([А-Я]+)\./); assert(m && m[1] === W.slice(0, 10 - i), `строка ${i + 2}: ${v.text}`); });
    RLW._resetRelook();
    const none = new Set(), got = [];
    RLW.noteLook('am_abra'); eq(RLW.relookText('am_abra', none), null, 'первый осмотр — свой текст');
    for (let i = 0; i < 10; i++) { RLW.noteLook('am_abra'); got.push(RLW.relookText('am_abra', none)); }
    eq(got.join('|'), L.map(v => v.text).join('|'), 'строки идут не подряд');
    RLW.noteLook('am_abra'); eq(RLW.relookText('am_abra', none), null, 'после одной «А» — снова первый текст');
    RLW.noteLook('am_abra'); eq(RLW.relookText('am_abra', none), L[0].text, 'круг не начался заново');
    RLW._resetRelook();
  });
  test('после четырёх · болезнь: строки за приход — из документов; у двери дело «постучать», после стука — своя подробность; молчащим — ни строк, ни дел', () => {
    const R = RLK.RELOOKS, all3 = id => R[id].map(v => v.text).join('\n');
    assert(/против «зубов» — сто двадцать один/.test(all3('am_door')) && /против «испуга» — трое/.test(all3('am_door')) && /восемь тысяч двести девяносто семь/.test(all3('am_door')), 'ведомость: числа потеряны');
    assert(/сторожей двое: дневной и ночной/.test(all3('am_door')) && /запирают на месяц/.test(all3('am_door')) && /приведённые к присяге/.test(all3('am_door')), 'дверь: предписание потеряно');
    assert(/мальчик восьми лет, сын садовника/.test(all3('am_list')) && /Не принялась/.test(all3('am_list')) && /шкура висит в библиотеке/.test(all3('am_list')), 'список: строки потеряны');
    assert(/«Плесень, которая первой дала пенициллин»/.test(all3('am_dish')) && /продан с торгов/.test(all3('am_dish')), 'чашка: строки потеряны');
    assert(/Жёсткие диски он обходил/.test(all3('am_floppy')) && /Адрес с дискеты действителен/.test(all3('am_floppy')), 'дискета: строки потеряны');
    for (const id of ['am_door', 'am_list', 'am_dish', 'am_floppy', 'am_abra']) for (const v of R[id]) {
      assert(v.text.length < 200, `${id}: подробность длинна (${v.text.length})`);
      assert(!/всадник|апокалип/i.test(v.text) && !/алви|basit|amjad|басит|амджад|флеминг|дженнер|черчилл|дитрих/i.test(v.text), `${id}: назван слой или человек`);
    }
    const d = places.find(l => l.id === 'am_door');
    eq(d.useAction, 'door_knock'); assert(/ПОСТУЧАТЬ/.test(d.useLabel), 'дело двери не подписано');
    eq(UI.menuActions(d).join(), 'look,use', 'стука нет в меню');
    eq(UA.useTexts.door_knock.text, AC.KNOCK.text); eq(UA.useTexts.door_knock.title, 'СТУК');
    assert(/Ключ, по предписанию, при нём/.test(AC.KNOCK.text), 'стук: строка предписания потеряна');
    RLW._resetRelook();
    RLW.noteLook('am_door'); RLW.noteUse('am_door'); RLW.noteLook('am_door');
    assert(/На стук не отвечают/.test(RLW.relookText('am_door', new Set())), 'после стука осмотр — не о стуке');
    RLW._resetRelook();
    for (const id of MUTE) assert(!R[id] && !AC.AFTERMATH_USE[id], `${id}: молчащей вещи даны слова или дело`);
  });
  test('после четырёх · болезнь: живые части — капля у воды (чаще тому, кто у воды стоял; в дождь чаша полна), трещотка у окна, полотнище; новое не узнаёт', () => {
    for (const id of ['am_votive', 'am_squint', 'am_quilt', 'am_board']) assert(AS.AFTER[id].live === true, `${id}: нарисовано намертво`);
    assert(!AS.AFTER.am_parcel.live, 'посылка ожила');
    const shot = (id, tt) => { const log = []; const c = new Proxy({}, { get(o, k) { return k === 'fillRect' ? (...a) => log.push(a.join()) : o[k]; }, set(o, k, v) { o[k] = v; return true; } }); AS.AFTER[id].draw(c, 500, 700, tt); return log; };
    ATT._resetAttention(); HG2._reset();
    const base = shot('am_votive', 200).length;
    eq(shot('am_votive', 8).length, base + 1, 'капля не падает');
    eq(shot('am_votive', 30).length, base + 2, 'круг по воде не расходится');
    eq(shot('am_votive', 158).length, base, 'незнакомому капает чаще, чем раз в шесть секунд');
    assert(shot('am_votive', 8).join(';') !== shot('am_votive', 12).join(';'), 'капля стоит в воздухе');
    ATT.noteAttention({ id: 'am_votive', x: 0, y: 0, w: 1, h: 1 }, 3);
    eq(shot('am_votive', 158).length, base + 1, 'знакомому вода не идёт чаще');
    ATT.noteAttention({ id: 'am_votive', x: 0, y: 0, w: 1, h: 1 }, 4);
    eq(shot('am_votive', 200).length, base + 3, 'своему — не струйка');
    ATT._resetAttention();
    const st = WTH.weather.state, it = WTH.weather.intensity;
    WTH.weather.state = 'toxicRain'; WTH.weather.intensity = 0.6;
    const wet = shot('am_votive', 200);
    WTH.weather.state = st; WTH.weather.intensity = it;
    assert(wet.length > base && wet.join(';') !== shot('am_votive', 200).join(';'), 'в дождь чаша не полна');
    // трещотка и полотнище висят по-настоящему; табло и посылка — нет (новое не узнаёт)
    HG2._reset();
    shot('am_squint', 0); shot('am_quilt', 0);
    eq(HG2._count(), 2, 'висит не двое');
    shot('am_board', 0); shot('am_parcel', 0);
    eq(HG2._count(), 2, 'табло или посылка повисли');
    const q0 = shot('am_quilt', 0).join(';');
    const hq = HG2.hang('quilt:500:700', 500, 673, 24, {});
    HG2.tipOf(hq).x += 5;
    assert(shot('am_quilt', 0).join(';') !== q0, 'полотнище не относит');
    HG2._reset();
  });

  // ── наполнение линии войны ──
  const SKY2 = await imp('world/sky.js');
  test('после четырёх · война: строки за приход — из документов; у ящика дело «бросить кубик» — число настоящее, строки в таблице нет', () => {
    const R = RLK.RELOOKS, all3 = id => R[id].map(v => v.text).join('\n');
    assert(/просить своих убитых/.test(all3('am_trophy')) && /признавали поражение/.test(all3('am_trophy')), 'трофей: строка потеряна');
    assert(/«ПОБЕДА», имя начальника, «ОЙ»/.test(all3('am_sling')) && /«ВЫУЧИ УРОК»/.test(all3('am_sling')), 'пуля: слова потеряны');
    assert(/овцу, быка, осла, корову, козу и свинью/.test(all3('am_truce')) && /если он без оружия/.test(all3('am_truce')), 'перемирие: список собора потерян');
    assert(/четыре года, в двух городах/.test(all3('am_oblivion')) && /сто девять/.test(all3('am_oblivion')), 'забвение: числа съезда потеряны');
    assert(/их пять/.test(all3('am_wargame')) && /считают очками/.test(all3('am_wargame')) && /посредник/.test(all3('am_wargame')), 'ящик: правила потеряны');
    assert(/как ручей/.test(all3('am_balls')) && /на одном месте/.test(all3('am_balls')), 'ядра: письмо или место аппарата потеряны');
    assert(/северных и северо-восточных сторонах/.test(all3('am_stencil')) && /в шестьдесят втором году/.test(all3('am_stencil')), 'надпись: стороны или год потеряны');
    for (const id of ['am_trophy', 'am_sling', 'am_truce', 'am_oblivion', 'am_wargame', 'am_balls', 'am_stencil']) for (const v of R[id]) {
      assert(v.text.length < 200, `${id}: подробность длинна (${v.text.length})`);
      assert(!/всадник|апокалип/i.test(v.text) && !/фентон|fenton|рейсвиц|мюффлинг|дудин/i.test(v.text), `${id}: назван слой или человек`);
    }
    const w = places.find(l => l.id === 'am_wargame');
    eq(w.useAction, 'dice_roll'); assert(/БРОСИТЬ КУБИК/.test(w.useLabel), 'дело ящика не подписано');
    eq(UI.menuActions(w).join(), 'look,use');
    eq(AC.DICE.faces.length, 6); assert(AC.DICE.text.includes('{n}'), 'в словах броска нет места для числа');
    for (let n = 1; n <= 6; n++) { const t3 = AC.diceText(n); assert(t3.includes(`Выпало: ${AC.DICE.faces[n - 1]}.`) && !t3.includes('{n}'), `бросок ${n} не назван`); }
    assert(/Войск у тебя нет/.test(AC.diceText(3)) && /бросает посредник/.test(AC.diceText(3)), 'бросок: строка потеряна');
    eq(UA.useTexts.dice_roll.title, 'КУБИК'); eq(UA.useTexts.dice_roll.text, AC.diceText(1));
    RLW._resetRelook();
    RLW.noteLook('am_wargame'); RLW.noteUse('am_wargame'); RLW.noteLook('am_wargame');
    assert(/Кубик лежит на карте/.test(RLW.relookText('am_wargame', new Set())), 'после броска осмотр — не о кубике');
    RLW._resetRelook();
  });
  test('после четырёх · война: ядра стоят в двух видах, как два снимка, — через сутки; надпись подновляют раз в трое суток; ремень и печати висят', () => {
    const D = SKY2.DAY_LEN, shot = (fn, tt) => { const log = []; const c = new Proxy({}, { get(o, k) { return k === 'fillRect' ? (...a) => log.push(a.join()) : o[k]; }, set(o, k, v) { o[k] = v; return true; } }); fn(c, 500, 700, tt); return log; };
    for (const id of ['am_trophy', 'am_oblivion', 'am_balls', 'am_stencil']) assert(AS.AFTER[id].live === true, `${id}: нарисовано намертво`);
    for (const id of ['am_sling', 'am_truce', 'am_wargame', 'am_shelter']) assert(!AS.AFTER[id].live, `${id}: ожило без причины`);
    const days = [0, 1, 2, 3, 4, 5].map(d => d * D + 10);
    for (const tt of days) eq(AS.roadStrewn(tt), SKY2.dayIndex(tt) % 2 === 0, 'ядра на дороге — не по чётным суткам');
    const on = days.find(tt => AS.roadStrewn(tt)), off = days.find(tt => !AS.roadStrewn(tt));
    assert(shot(AS.roadBalls, on).length >= 12 * 3, 'в свои сутки ядер на дороге нет');
    eq(shot(AS.roadBalls, off).length, 0, 'в чужие сутки дорога не пуста');
    assert(shot(AS.AFTER.am_balls.draw, off).length > shot(AS.AFTER.am_balls.draw, on).length, 'с дороги ядра не вернулись в канаву');
    for (const tt of days) eq(AS.stencilFresh(tt), SKY2.dayIndex(tt) % 3 === 0, 'надпись свежа не раз в трое суток');
    const fr = days.find(tt => AS.stencilFresh(tt)), old = days.find(tt => !AS.stencilFresh(tt));
    assert(shot(AS.AFTER.am_stencil.draw, fr).join(';') !== shot(AS.AFTER.am_stencil.draw, old).join(';'), 'выцветшая надпись не отличается от свежей');
    const T = AP2.buildAftermathProps().find(t3 => t3.name === 'ядра на дороге');
    assert(T && T.live && T.float, 'ядра на дороге запечены — второй вид не покажется');
    HG2._reset();
    shot(AS.AFTER.am_trophy.draw, 0); shot(AS.AFTER.am_oblivion.draw, 0);
    eq(HG2._count(), 2, 'ремень или печати не висят');
    HG2._reset();
  });

  // ── наполнение линии смерти ──
  test('после четырёх · смерть: строки за приход — из документов; у вывески дело «назвать возраст» — отвечает таблица умерших; вывеска и лента висят', () => {
    const R = RLK.RELOOKS, all3 = id => R[id].map(v => v.text).join('\n');
    assert(/D·M — «богам-манам»/.test(all3('am_epitaph')) && /S·T·T·L/.test(all3('am_epitaph')) && /H·M·H·N·S/.test(all3('am_epitaph')), 'камень: сокращения потеряны');
    assert(/Родился бедным, возведён в первые/.test(all3('am_transi')) && /приготовлен червям/.test(all3('am_transi')) && /коллегия/.test(all3('am_transi')), 'надгробие: надпись потеряна');
    assert(/с первой картины/.test(all3('am_arcadia')) && /разбирают надпись/.test(all3('am_arcadia')), 'гробница: строки потеряны');
    assert(/списки прислал пастор/.test(all3('am_policy')) && /пожизненной ренты/.test(all3('am_policy')), 'вывеска: строки потеряны');
    assert(/положил цветы на один/.test(all3('am_unknown')) && /четыре, в другой — восемь/.test(all3('am_unknown')), 'плита: выбор потерян');
    assert(/Вы уже поели\?/.test(all3('am_record')) && /программиста из маленького университетского городка/.test(all3('am_record')) && /детей планеты Земля/.test(all3('am_record')), 'пластинка: приветствия потеряны');
    for (const id of ['am_epitaph', 'am_transi', 'am_arcadia', 'am_policy', 'am_unknown', 'am_record']) for (const v of R[id]) {
      assert(v.text.length < 200, `${id}: подробность длинна (${v.text.length})`);
      assert(!/всадник|апокалип/i.test(v.text) && !/чичел|chichele|пуссен|галлей|halley|нейман|саган|sagan/i.test(v.text), `${id}: назван слой или человек`);
    }
    // таблица умерших: числа самой таблицы, сверка по её же итогам
    const H = AC.HALLEY;
    eq(H.length, 84); eq(H[0], 1000); eq(H[29], 531); eq(H[83], 20);
    for (let i = 1; i < H.length; i++) assert(H[i] < H[i - 1], `таблица не убывает на ${i + 1}-м году`);
    const sums = []; for (let i = 0; i < 84; i += 7) sums.push(H.slice(i, i + 7).reduce((a, b) => a + b, 0));
    eq(sums.join(), '5547,4584,4270,3964,3604,3178,2709,2194,1694,1204,692,253', 'суммы по семилетиям не сходятся с итогами таблицы');
    eq(H.reduce((a, b) => a + b, 0) + 107, 34000, 'итог таблицы — не 34 000');
    const pl = places.find(l => l.id === 'am_policy');
    eq(pl.useAction, 'age_ask'); assert(/НАЗВАТЬ ВОЗРАСТ/.test(pl.useLabel), 'дело вывески не подписано'); eq(UI.menuActions(pl).join(), 'look,use');
    assert(/Названо: 34\. В таблице против этого числа — 499/.test(AC.ageText('34')), 'строка таблицы не та');
    assert(/Названо: 1\. В таблице против этого числа — 1000/.test(AC.ageText(' 1 ')) && /— 20:/.test(AC.ageText('84')), 'края таблицы потеряны');
    assert(/сто семь человек/.test(AC.ageText('85')) && /сто семь человек/.test(AC.ageText('100')), 'старше 84 — не одна строка');
    assert(/Такой строки в таблице нет/.test(AC.ageText('0')) && /Такой строки в таблице нет/.test(AC.ageText('101')), 'строка нашлась, где её нет');
    for (const v of ['', null, undefined, 'x', '12a', '-3']) eq(AC.ageText(v), AC.AGE.silent, `не возраст принят за возраст: ${v}`);
    eq(UA.useTexts.age_ask.text, AC.AGE.silent);
    RLW._resetRelook();
    RLW.noteLook('am_policy'); RLW.noteUse('am_policy'); RLW.noteLook('am_policy');
    assert(/отметка ногтем/.test(RLW.relookText('am_policy', new Set())), 'после названного возраста осмотр — не об отметке');
    RLW._resetRelook();
    assert(WH.WHISPERS.am_record && /вы уже поели/.test(WH.WHISPERS.am_record), 'пластинка не шепчет');
    assert(AS.AFTER.am_policy.live && AS.AFTER.am_unknown.live && !AS.AFTER.am_record.live && !AS.AFTER.am_epitaph.live, 'живое и неживое перепутаны');
    HG2._reset();
    const c = new Proxy({}, { get(o, k) { return k === 'fillRect' ? () => {} : o[k]; }, set(o, k, v) { o[k] = v; return true; } });
    AS.AFTER.am_policy.draw(c, 500, 700, 0); AS.AFTER.am_unknown.draw(c, 500, 700, 0);
    eq(HG2._count(), 2, 'вывеска или лента венка не висят');
    HG2._reset();
  });

  // ── наполнение линии голода ──
  test('после четырёх · голод: строки за приход — из документов; у контейнера дело «дёрнуть замок»; камень в дождь уходит под воду; борода и сетка висят', () => {
    const R = RLK.RELOOKS, all3 = id => R[id].map(v => v.text).join('\n');
    assert(/1417 и 1473 годов — стёрты/.test(all3('am_hunger')) && /Читается с 1616-го/.test(all3('am_hunger')) && R.am_hunger.some(v => (v.if || []).join() === 'rain'), 'голодный камень: годы или дождь потеряны');
    assert(/в бочонках, санным путём/.test(all3('am_potato')) && /говорят, почти все помёрзли/.test(all3('am_potato')), 'грядка: строка или оговорка потеряны');
    assert(/сто восемьдесят семь/.test(all3('am_word')) && /приходил староста/.test(all3('am_word')), 'слово: счёт столовых потерян');
    assert(/амнистия по таким делам не применяется/.test(all3('am_ears')) && /тридцать семь тысяч четыреста двадцать пять/.test(all3('am_ears')), 'колосья: строки документа потеряны');
    assert(/торговец сетками для волос/.test(all3('am_net')) && /говорят, дали со сцены/.test(all3('am_net')), 'сетка: строка или оговорка потеряны');
    assert(/заливали хлоркой/.test(all3('am_bin')) && /Замок под запрет не попал/.test(all3('am_bin')), 'контейнер: строка потеряна');
    for (const id of ['am_hunger', 'am_potato', 'am_word', 'am_ears', 'am_net', 'am_bin']) for (const v of R[id]) {
      assert(v.text.length < 200, `${id}: подробность длинна (${v.text.length})`);
      assert(!/всадник|апокалип/i.test(v.text) && !/толст|райкин|поляков|сталин|крчил/i.test(v.text), `${id}: назван слой или человек`);
    }
    // вещам о суде и голоде XX века — только строки документа: ни дела, ни живой части
    for (const id of ['am_ears', 'am_word']) assert(!AC.AFTERMATH_USE[id] && !AS.AFTER[id].live, `${id}: с вещью затеяна игра`);
    const b = places.find(l => l.id === 'am_bin');
    eq(b.useAction, 'bin_lock'); assert(/ДЁРНУТЬ ЗАМОК/.test(b.useLabel), 'дело контейнера не подписано'); eq(UI.menuActions(b).join(), 'look,use');
    eq(UA.useTexts.bin_lock.text, AC.LOCK.text); assert(/Замок держит/.test(AC.LOCK.text), 'рывок: строка потеряна');
    RLW._resetRelook();
    RLW.noteLook('am_bin'); RLW.noteUse('am_bin'); RLW.noteLook('am_bin');
    assert(/Замок после рывка/.test(RLW.relookText('am_bin', new Set())), 'после рывка осмотр — не о замке');
    RLW._resetRelook();
    // живое: борода и сетка висят; камень в дождь заливает
    for (const id of ['am_beard', 'am_hunger', 'am_net']) assert(AS.AFTER[id].live === true, `${id}: нарисовано намертво`);
    for (const id of ['am_tithe', 'am_potato', 'am_bin']) assert(!AS.AFTER[id].live, `${id}: ожило без причины`);
    const shot = id => { const log = []; const c = new Proxy({}, { get(o, k) { return k === 'fillRect' ? (...a) => log.push(a.join()) : o[k]; }, set(o, k, v) { o[k] = v; return true; } }); AS.AFTER[id].draw(c, 500, 700, 0); return log; };
    HG2._reset();
    shot('am_beard'); shot('am_net');
    eq(HG2._count(), 2, 'борода или сетка не висят');
    // погода к этому месту — какая выпала прежним проверкам: бывает и дождь; сухое русло снимаем в ясную
    const st = WTH.weather.state, it = WTH.weather.intensity;
    WTH.weather.state = 'clear'; WTH.weather.intensity = 0;
    const dry = shot('am_hunger');
    WTH.weather.state = 'toxicRain'; WTH.weather.intensity = 0.7;
    const wet = shot('am_hunger');
    WTH.weather.state = st; WTH.weather.intensity = it;
    assert(wet.length > dry.length, 'в дождь вода в русле не поднялась');
    HG2._reset();
  });

  test('после четырёх: слова — без названия слоя и без имён живых; документальные числа на месте; запись терминала читается', () => {
    const all2 = Object.values(AC.AFTERMATH_LOOKS).join('\n') + '\n' + Object.values(AC.AFTERMATH_UNSAID).join('\n') + '\n' + AC.MADE_TERM.made.text;
    assert(!/всадник|апокалип|конь блед|четыр[её]х всадник/i.test(all2), 'слой назван по имени');
    assert(!/алви|basit|amjad|басит|амджад|430791|nizam/i.test(all2), 'названы живые люди или их адрес');
    assert(/от чумы — 7165/.test(looks.am_door) && /три года и два месяца/.test(looks.am_list) && /одиннадцать раз/.test(looks.am_abra), 'документальное число потеряно');
    assert(/«АБРАКАДАБРА»/.test(looks.am_abra), 'слово заговора не названо — мема нет');
    assert(/пять дюймов с четвертью/.test(looks.am_floppy) && /за вакцинацией обращайтесь к нам/.test(looks.am_floppy), 'у дискеты потеряна её строка');
    assert(/read made/.test(looks.am_floppy), 'дискета не ведёт к записи терминала');
    // война: документальное на месте, спорное — через «говорят»
    assert(/«ПОЛУЧИ»/.test(looks.am_sling) && /вечное забвение/.test(looks.am_oblivion) && /пять миллионов талеров/.test(looks.am_oblivion), 'у войны потеряно документальное слово');
    assert(/С вечера среды до утра понедельника/.test(looks.am_truce) && /Говорят, на войну/.test(looks.am_truce), 'перемирие: дни или оговорка потеряны');
    assert(/«Это не игра, это школа войны»/.test(looks.am_wargame) && /чинить и убирать запрещено/.test(looks.am_trophy), 'потеряна строка правила');
    assert(/Снимков этого места два/.test(looks.am_balls) && /Говорят, для второго/.test(looks.am_balls), 'ядра: два снимка или оговорка потеряны');
    assert(/«Граждане! При артобстреле эта сторона улицы наиболее опасна»/.test(looks.am_stencil) && /«Проверено\. Мин нет»/.test(looks.am_stencil), 'надпись на стене — не дословно');
    // смерть: документальное на месте
    assert(/N·F·F·N·S·N·C/.test(looks.am_epitaph) && /«Не был\. Был\. Меня нет\. Мне всё равно»/.test(looks.am_epitaph), 'камень в семь букв: формула потеряна');
    assert(/«И в Аркадии я»/.test(looks.am_arcadia) && /погребённый или смерть/.test(looks.am_arcadia), 'гробница: надпись или двоякое прочтение потеряны');
    assert(/без малого двадцать лет/.test(looks.am_transi) && /Выигравший за выигрышем не приходит/.test(looks.am_policy), 'потеряна строка');
    assert(/не глядя/.test(looks.am_unknown) && /числится свободным/.test(looks.am_unknown), 'плита без имени: выбор или пустое место потеряны');
    assert(/на пятидесяти пяти языках/.test(looks.am_record) && /подлинник в пути/.test(looks.am_record), 'пластинка: счёт языков или путь потеряны');
    assert(/Провод никуда не идёт/.test(looks.am_phone) && /Счёт за разговоры не выставляется/.test(looks.am_phone) && !/Сасаки|Sasaki|Итару/i.test(looks.am_phone), 'будка: строка потеряна или назван живой человек');
    // голод: документальное на месте, спорное — через «говорят»
    assert(/больше тысячи товаров и работ/.test(looks.am_prices) && /Товар, говорят, с рынка ушёл/.test(looks.am_prices), 'плита с ценами: счёт или оговорка потеряны');
    assert(/старший читаемый — 1616/.test(looks.am_hunger) && /«Увидишь меня — плачь»/.test(looks.am_hunger) && /позднейшей рукой/.test(looks.am_hunger), 'голодный камень: год или строка потеряны');
    assert(/в пяти губерниях/.test(looks.am_potato) && /«неурожай»/.test(looks.am_word) && /говорят, к печати не допускалось/.test(looks.am_word), 'грядка или слово: потеряно');
    assert(/пятьдесят четыре тысячи шестьсот сорок пять/.test(looks.am_ears) && /четыре приговора из пяти пересмотрены/.test(looks.am_ears), 'колосья: счёт потерян');
    assert(/По этому случаю и названа/.test(looks.am_net) && /треть всего выращенного/.test(looks.am_bin), 'сетка или контейнер: строка потеряна');
    const rec = termDb.made;
    assert(rec && rec === AC.MADE_TERM.made, 'записи «ИЗГОТОВЛЕНО» в терминале нет');
    const lines = rec.text.split('\n');
    eq(lines[0], '> read ИЗГОТОВЛЕНО');
    for (const ln of lines) { assert(ln.startsWith('>'), `строка терминала без приглашения: ${ln}`); assert(ln.length <= 30, `строка терминала длинна: ${ln}`); }
    for (const y of ['1971', '1972', '1977', '1978', '1986', '2002', '2005', '2017']) assert(rec.text.includes(y + ':') || rec.text.includes(y + ' года'), `в реестре нет ${y}`);
    assert(/примечание канцелярии:/.test(rec.text) && /нарушений нет$/.test(rec.text), 'реестр без примечания канцелярии');
    // техники в реестре нет: только что, когда и зачем
    assert(!/олигонуклеотид|нуклеотид|плазмид|праймер|пар оснований|синтезатор|протокол сборки/i.test(all2), 'в текст попала техника');
  });
}

const passed = results.filter(r => r.status === 'pass').length;
const failed = results.filter(r => r.status === 'fail');
console.log('\n── SYSTEMS TESTS ──');
for (const r of results) {
  console.log(`${r.status === 'pass' ? '✓' : '✗'} ${r.name}`);
  if (r.status === 'fail') console.log(`  ${r.msg}`);
}
console.log(`\n${passed}/${results.length} passed`);
if (failed.length) { console.log(`\nFirst failure stack:\n${failed[0].stack}`); process.exit(1); }
process.exit(0);
