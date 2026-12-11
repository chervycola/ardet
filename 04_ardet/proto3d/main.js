// ═══════════════════════════════════════
// ПРОБА В ОБЪЁМЕ — граница городка и пустыни от первого лица, в одну краску с растром.
// Слово автора 4.12: «объём и вид, делай пробу границы городка и пустыни».
// Отдельная страница: игру не трогает, но мир берёт её же — расстановку, рисунки, высоту земли,
// солнце и луну, слова осмотра. Собирается: node build.js --proto3d → build/proto3d.html.
//   земля    — сетка по world/relief.js (вал со рвом у городка, проход у тропы, дюны юга);
//   вещи     — карточками лицом к идущему, рисунки — те же функции, что в игре;
//   доминанта (пилон с обелиском) — объёмом: рисунок выдавлен в толщину; клавиша 3 — сравнить с карточкой;
//   вид      — НОЧЬ и КОСТЬ с растром, тепло сплошным пятном; клавиша 2 — растр по экрану / по взгляду / без;
//   сутки    — солнце и луна из world/sky.js (те же направления теней); клавиша 1 — вечер / ночь / день / утро.
// Адрес (только для проверки, площадка адресных флагов не пропускает): ?x=&y=&yaw=&pitch=&phase=&mode=&vol=&ui=0
// ═══════════════════════════════════════
import './shim.js';
import * as W from './world.js';
import { ZS, makeLevel, levelHeight, makeToneAt, toneCanvas } from './terrain.js';
import { buildAtlas } from './atlas.js';
import { extrude } from './solid.js';
import { blueNoise } from './noise.js';
import { createRenderer, shadowMatrices, V3 } from './render.js';
import { RAISED } from '../src/world/arteries.js';

const $ = id => document.getElementById(id);
const Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
const qn = (k, d) => { const v = Q.get(k); return v !== null && v !== '' && !isNaN(+v) ? +v : d; };
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// ── мера ──
const SP = W.D.trailPoint('south', 0);                 // где южная тропа выходит из городка (проход в вале)
const CX = Math.round(SP.x), CY = Math.round(W.D.TOWN.y1);   // середина пробы — на кромке городка
const EYE = 21;                                        // глаз: странник — 24 точки ростом
const WALK = 46, RUN = 104;                            // единиц в секунду (в игре шаг 102 — в объёме это бег)
const NEAR = 2, FAR = 220000;
const FOV_Y = 58 * Math.PI / 180;
const PHASES = [[0.40, 'вечер'], [0.70, 'ночь'], [0.21, 'день'], [0.03, 'утро']];
const MODES = ['растр по взгляду', 'растр по экрану', 'без растра'];   // в рисовальщике: 1, 0, 2

const S = {
  x: qn('x', CX - 5), y: qn('y', CY - 100), yaw: qn('yaw', -10) * Math.PI / 180, pitch: qn('pitch', -1) * Math.PI / 180,
  vx: 0, vz: 0, camY: 0, bob: 0, phaseI: 0, phase: qn('phase', PHASES[0][0]), mode: qn('mode', 0), vol: qn('vol', 1) > 0,
  t: 0, focus: null, lookOpen: false,
};

let R, levels = [], targets = [], lights = [], noiseTex, pylonSolid = null, pylonCardIndex = -1, cardData = null, cardCount = 0, atlasTex = null;

// высота земли под точкой мира — по сетке, которую видит глаз
function groundY(x, y) {
  for (const L of levels) { const h = levelHeight(L, x, y); if (h !== null) return h; }
  return W.heightAt(x, y);
}

function say(msg) { const el = $('p3load'); if (el) el.textContent = msg; }

async function boot() {
  const canvas = $('p3c');
  R = createRenderer(canvas);
  resize();
  say('земля: высота по рельефу игры');
  await nextFrame();
  const H = W.heightAt;
  // у самого прохода — клетка вдвое мельче: вал крут, крупной клеткой он гранёный
  const LA = makeLevel(H, CX, CY, { x0: CX - 240, y0: CY - 120, nx: 160, ny: 160, sx: 3, sy: 1.5 });
  const L0 = makeLevel(H, CX, CY, { x0: CX - 960, y0: CY - 432, nx: 320, ny: 320, sx: 6, sy: 3, hole: LA });
  await nextFrame();
  const L1 = makeLevel(H, CX, CY, { x0: CX - 3840, y0: CY - 1920, nx: 320, ny: 320, sx: 24, sy: 12, hole: L0 });
  await nextFrame();
  const i0 = Math.floor((-1500 - CX) / 160), i1 = Math.ceil((W.D.WORLD_W + 1500 - CX) / 160);
  const j0 = Math.floor((-1500 - CY) / 80), j1 = Math.ceil((W.D.WORLD_H + 1500 - CY) / 80);
  const L2 = makeLevel(H, CX, CY, { x0: CX + i0 * 160, y0: CY + j0 * 80, nx: i1 - i0, ny: j1 - j0, sx: 160, sy: 80, hole: L1, apron: 160000 });
  levels = [LA, L0, L1, L2];

  say('земля: тон, дороги, дворы');
  await nextFrame();
  const toneAt = makeToneAt(W.D, W.R);
  const rectOf = L => new Float32Array([L.x0 - CX, (L.y0 - CY) * ZS, 1 / (L.x1 - L.x0), 1 / ((L.y1 - L.y0) * ZS)]);
  const tones = [toneCanvas(L0, toneAt, W.arteryLines, RAISED, 1), toneCanvas(L1, toneAt, W.arteryLines, RAISED, 0.25), toneCanvas(L2, toneAt, W.arteryLines, RAISED, 1 / 16), toneCanvas(LA, toneAt, W.arteryLines, RAISED, 2)];

  say('вещи: расстановка игры');
  await nextFrame();
  // ближнее — всё; дальше — только крупное (постройки, башни): мелочь оттуда не видна
  const near = W.thingsIn(L0.x0 - 200, L0.y0 - 300, L0.x1 + 200, L0.y1 + 200);
  const nearSet = new Set(near.map(T => T.kind + ':' + T.ax + ':' + T.gy));
  const mid = W.thingsIn(L1.x0, L1.y0, L1.x1, L1.y1).filter(T => !nearSet.has(T.kind + ':' + T.ax + ':' + T.gy) && !T.flat && (T.kind === 'место' ? T.big >= 900 : T.big >= 1500));
  const all = [...near, ...mid];
  const upright = all.filter(T => !T.flat), flat = near.filter(T => T.flat);

  // лежачее и дворы — рисунком на земле ближних ярусов
  const decalOf = L => {
    const cv = document.createElement('canvas'); cv.width = L.x1 - L.x0; cv.height = L.y1 - L.y0;
    const dc = cv.getContext('2d'); dc.imageSmoothingEnabled = false;
    dc.save(); dc.translate(-L.x0, -L.y0); W.setCtx(dc);
    try { W.drawYards(dc, L.x0, L.y0, cv.width, cv.height); } catch (e) { console.warn('дворы', e); }
    for (const T of flat) { W.setCtx(dc); try { T.draw(dc); } catch (e) { console.warn('лежачее', T.id || T.name, e); } }
    dc.restore();
    return cv;
  };
  const decal = decalOf(L0), decalA = decalOf(LA);

  say('вещи: рисунки в лист (' + upright.length + ')');
  await nextFrame();
  let atlas = buildAtlas(upright, W.setCtx, 2048);
  if (atlas.canvases.length > 1) atlas = buildAtlas(upright, W.setCtx, 4096);
  if (atlas.failed.length) console.warn('не нарисовалось:', atlas.failed.slice(0, 12));
  const AS = atlas.size;
  atlasTex = R.canvasTexture(atlas.canvases[0], { mip: true, nearest: true });

  say('сцена');
  await nextFrame();
  R.addLevel({ ...LA, rect: rectOf(LA) }, R.canvasTexture(tones[3]), R.canvasTexture(decalA, { nearest: true }), R.heightTexture(LA.H, LA.nx + 1, LA.ny + 1));
  R.addLevel({ ...L0, rect: rectOf(L0) }, R.canvasTexture(tones[0]), R.canvasTexture(decal, { nearest: true }), R.heightTexture(L0.H, L0.nx + 1, L0.ny + 1));
  R.addLevel({ ...L1, rect: rectOf(L1), shadow: false }, R.canvasTexture(tones[1]), null);
  R.addLevel({ ...L2, rect: rectOf(L2), shadow: false }, R.canvasTexture(tones[2]), null);

  const cards = atlas.cards.filter(c => c.page === 0);
  cardData = new Float32Array(cards.length * 12);
  cards.forEach((c, i) => {
    const T = c.thing, ax = c.wx0 + c.w / 2, gy = T.gy, gY = groundY(ax, gy);
    cardData.set([ax - CX, gY, (gy - CY) * ZS, c.w, c.h, gy - (c.wy0 + c.h), i, 0, c.u0 / AS, c.v0 / AS, c.u1 / AS, c.v1 / AS], i * 12);
    c.X = ax - CX; c.Y = gY; c.Z = (gy - CY) * ZS;
    if (T.name && T.look && !(T.loc && T.loc.npc)) targets.push({ X: c.X, Y: gY + Math.min(c.h, 30) * 0.5, Z: c.Z, name: T.name, look: T.look, r: Math.max(30, c.w * 0.7) });
    if (T.light) {
      const warm = T.light.color && T.light.color[0] > 180 && T.light.color[2] < 120;
      lights.push({ X: T.light.x - CX, Y: gY + Math.max(3, gy - T.light.y), Z: c.Z, r: T.light.r * 2.1, k: warm ? 1 : 0.45, warm, breath: T.light.breath || 0, ph: T.light.ph || 0, flicker: T.light.flicker || 0 });
    }
  });
  cardCount = cards.length;
  // тёплое в рисунке светит: жаровня, огонь, окно — свет на землю и на соседние вещи («свет как вещество»)
  const AD = atlas.datas[0];
  for (const c of cards) {
    if (c.thing.light) continue;
    let n = 0, sx = 0, sy = 0;
    for (let y = c.v0; y < c.v1; y++) for (let x = c.u0; x < c.u1; x++) {
      const k = (y * AS + x) * 4, r = AD[k], g = AD[k + 1], b = AD[k + 2];
      if (AD[k + 3] > 200 && r > 168 && g > 87 && g < 184 && b < 107 && (r - Math.min(g, b)) / r > 0.52) { n++; sx += x - c.u0; sy += y - c.v0; }
    }
    if (n < 6) continue;
    lights.push({ X: c.X + sx / n - c.w / 2, Y: c.Y + (c.thing.gy - (c.wy0 + c.h)) + c.h - sy / n, Z: c.Z + 2, r: 46 + 7 * Math.sqrt(n), k: Math.min(1, 0.35 + n / 60), warm: true, breath: 0.2, ph: (c.X * 0.013) % 1, flicker: 0.05 });
  }

  // доминанта — объёмом: рисунок выдавлен в толщину (карточка той же вещи уходит в конец списка и выключается)
  const pi = cards.findIndex(c => c.thing.id === 'ar_3');
  if (pi >= 0) {
    const c = cards[pi], last = cards.length - 1;
    if (pi !== last) {                                  // карточку пилона — в конец: её можно не рисовать
      const a = cardData.slice(pi * 12, pi * 12 + 12), b = cardData.slice(last * 12, last * 12 + 12);
      cardData.set(b, pi * 12); cardData.set(a, last * 12);
    }
    pylonCardIndex = last;
    const mesh = extrude(atlas.datas[0], AS, c, { X: c.X, Y: c.Y + (c.thing.gy - (c.wy0 + c.h)), Z: c.Z, depth: 34 });
    pylonSolid = R.addSolid(mesh, atlasTex);
  }
  R.setCards(cardData, cardCount, atlasTex);

  // кольцо огня: костры края — тёплыми точками на горизонте; тёплый свет мест — тоже точкой издалека
  const pts = [];
  for (const f of W.fireSites) pts.push(f.x - CX, W.heightAt(f.x, f.y) + 9, (f.y - CY) * ZS, 24);
  for (const L of lights) if (L.warm) pts.push(L.X, L.Y, L.Z, 5);
  R.setPoints(new Float32Array(pts));

  noiseTex = R.noiseTexture(blueNoise(64), 64);
  S.camY = groundY(S.x, S.y) + EYE;
  const pi0 = PHASES.findIndex(p => Math.abs(p[0] - S.phase) < 1e-6); S.phaseI = pi0 >= 0 ? pi0 : 0;
  $('p3load').hidden = true;
  if (qn('ui', 1) === 0) $('p3').classList.add('bare');
  bindInput(canvas);
  caption();
  window.__p3 = { S, cards: cardCount, failed: atlas.failed, things: all.length, atlasSize: AS, ready: false };
  let last = performance.now();
  const loop = now => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    step(dt); draw();
    window.__p3.ready = true;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// ── кадр подстраивается под окно: точка кадра — целое число точек экрана, растр не мнётся ──
let pix = 3;
function resize() {
  const dpr = window.devicePixelRatio || 1, host = $('p3');
  const dw = Math.max(1, Math.round(host.clientWidth * dpr)), dh = Math.max(1, Math.round(host.clientHeight * dpr));
  pix = Math.max(1, Math.round(Math.sqrt(dw * dh / (640 * 360))));
  const w = Math.ceil(dw / pix), h = Math.ceil(dh / pix), cv = $('p3c');
  cv.style.width = (w * pix / dpr) + 'px'; cv.style.height = (h * pix / dpr) + 'px';
  if (R) R.resize(w, h);
}

// ── свет суток: направление — по тени игры (world/sky.js shadowAt): тень на карте ложится туда же и той же длины ──
function skyLight() {
  const sk = W.skyAt(S.phase), sh = W.shadowAt(S.phase);
  const dir = V3.norm([-sh.dx, 1, -ZS * sh.dy]);
  if (sk.sun) {
    const k = smooth(sk.sun.elev / 0.12);
    return { dir, sun: 0.75 * k, amb: 0.30, night: false, haze: 0.0, fogLum: 0.03, fogD: 9000, stars: 0, disc: Math.cos(0.035), name: sk.name };
  }
  const m = sk.moon;                                       // 0 — ещё светло, 1 — ночь
  return { dir, sun: 0.24 * m, amb: 0.30 - 0.19 * m, night: m > 0.5, haze: 0.0, fogLum: 0.03, fogD: 9000 - 5000 * m, stars: 0.16 * smooth((m - 0.4) / 0.6), disc: Math.cos(0.03), name: sk.name };
}

// ── ход: вязкий, как в игре (разгон и остановка не сразу), в гору медленнее ──
const keys = new Set();
const stick = { on: false, id: -1, x0: 0, y0: 0, dx: 0, dy: 0 };
const lookTouch = { id: -1, x: 0, y: 0 };
function step(dt) {
  S.t += dt;
  let f = 0, s = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
  if (keys.has('KeyD')) s += 1;
  if (keys.has('KeyA')) s -= 1;
  if (keys.has('ArrowLeft')) S.yaw -= 1.7 * dt;
  if (keys.has('ArrowRight')) S.yaw += 1.7 * dt;
  if (stick.on) { f += -stick.dy; s += stick.dx; }
  const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  const top = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? RUN : WALK;
  const sn = Math.sin(S.yaw), cs = Math.cos(S.yaw);
  const wantX = (-sn * f - cs * s) * top, wantZ = (cs * f - sn * s) * top;
  const going = l > 0.01, rate = (going ? 3.6 : 5.5) * dt;
  S.vx += (wantX - S.vx) * Math.min(1, rate); S.vz += (wantZ - S.vz) * Math.min(1, rate);
  const sp = Math.hypot(S.vx, S.vz);
  if (sp > 0.05) {
    const h0 = groundY(S.x, S.y);
    let nx = S.x + S.vx * dt, ny = S.y + S.vz * dt / ZS;
    const rise = (groundY(nx, ny) - h0) / Math.max(0.01, sp * dt);
    const k = rise > 0 ? 1 / (1 + 1.5 * rise) : 1 + 0.12 * Math.min(1, -rise);
    nx = S.x + S.vx * dt * k; ny = S.y + S.vz * dt * k / ZS;
    const cur = { x: S.x - 6, y: S.y - 23 };
    const free = (x, y) => !W.isBlocked(x - 6, y - 23, W.locations, cur) && (groundY(x, y) - h0) / Math.max(0.01, Math.hypot(x - S.x, (y - S.y) * ZS)) < 2.4;
    if (free(nx, ny)) { S.x = nx; S.y = ny; }
    else if (free(nx, S.y)) { S.x = nx; S.vz *= 0.5; }
    else if (free(S.x, ny)) { S.y = ny; S.vx *= 0.5; }
    else { S.vx = 0; S.vz = 0; }
    S.bob += sp * dt * 0.115;
  }
  const want = groundY(S.x, S.y) + EYE;
  S.camY += (want - S.camY) * (1 - Math.exp(-dt / 0.085));
  focus();
}

// что перед глазами и близко — у того можно спросить слова осмотра (те же, что в игре)
function focus() {
  const ex = S.x - CX, ez = (S.y - CY) * ZS, sn = Math.sin(S.yaw), cs = Math.cos(S.yaw);
  let best = null, bs = 0;
  for (const T of targets) {
    const dx = T.X - ex, dz = T.Z - ez, d = Math.hypot(dx, dz);
    if (d > 150 + T.r || d < 4) continue;
    const along = (-sn * dx + cs * dz) / d;
    if (along < 0.9) continue;
    const sc = along * 2 - d / 400;
    if (!best || sc > bs) { best = T; bs = sc; }
  }
  if (best !== S.focus) {
    S.focus = best;
    $('p3name').textContent = best ? best.name : '';
    $('p3name').hidden = !best;
    $('p3bLook').hidden = !best;
    if (!best && S.lookOpen) closeLook();
  }
}
function openLook() {
  if (!S.focus) return;
  $('p3lookName').textContent = S.focus.name;
  $('p3lookText').textContent = String(S.focus.look).replace(/<[^>]+>/g, '');
  $('p3look').hidden = false; S.lookOpen = true; $('p3').classList.add('looking');
}
function closeLook() { $('p3look').hidden = true; S.lookOpen = false; $('p3').classList.remove('looking'); }

let capTimer = 0;
function caption() {
  const el = $('p3cap');
  el.textContent = PHASES[S.phaseI][1] + ' · ' + MODES[S.mode] + ' · доминанта ' + (S.vol ? 'объёмом' : 'карточкой');
  el.classList.add('on'); clearTimeout(capTimer); capTimer = setTimeout(() => el.classList.remove('on'), 3200);
}
const ACT = {
  phase() { S.phaseI = (S.phaseI + 1) % PHASES.length; S.phase = PHASES[S.phaseI][0]; caption(); },
  mode() { S.mode = (S.mode + 1) % MODES.length; caption(); },
  vol() { S.vol = !S.vol; caption(); },
  look() { if (S.lookOpen) closeLook(); else openLook(); },
};

function bindInput(canvas) {
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', e => {
    if (e.code === 'Digit1') ACT.phase(); else if (e.code === 'Digit2') ACT.mode(); else if (e.code === 'Digit3') ACT.vol();
    else if (e.code === 'KeyE' || e.code === 'Enter') ACT.look(); else if (e.code === 'Escape') closeLook();
    keys.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  const turn = (dx, dy, k) => { S.yaw += dx * k; S.pitch = clamp(S.pitch - dy * k, -1.2, 1.2); };
  let mouseDown = false;
  canvas.addEventListener('pointerdown', e => {
    if (S.lookOpen) { closeLook(); return; }
    if (e.pointerType === 'touch') {
      const r = canvas.getBoundingClientRect();
      if (e.clientX - r.left < r.width * 0.42 && !stick.on) { stick.on = true; stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.dx = 0; stick.dy = 0; showStick(true, e.clientX, e.clientY); }
      else if (lookTouch.id < 0) { lookTouch.id = e.pointerId; lookTouch.x = e.clientX; lookTouch.y = e.clientY; }
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    mouseDown = true;
    try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {}
  });
  window.addEventListener('pointerup', e => {
    if (e.pointerId === stick.id) { stick.on = false; stick.id = -1; showStick(false); }
    if (e.pointerId === lookTouch.id) lookTouch.id = -1;
    if (e.pointerType !== 'touch') mouseDown = false;
  });
  window.addEventListener('pointercancel', e => { if (e.pointerId === stick.id) { stick.on = false; stick.id = -1; showStick(false); } if (e.pointerId === lookTouch.id) lookTouch.id = -1; });
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') {
      if (e.pointerId === stick.id) {
        const R0 = 56; let dx = (e.clientX - stick.x0) / R0, dy = (e.clientY - stick.y0) / R0; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        stick.dx = dx; stick.dy = dy; moveStick(dx * R0, dy * R0);
      } else if (e.pointerId === lookTouch.id) { turn(e.clientX - lookTouch.x, e.clientY - lookTouch.y, 0.0052); lookTouch.x = e.clientX; lookTouch.y = e.clientY; }
      return;
    }
    if (document.pointerLockElement === canvas) turn(e.movementX, e.movementY, 0.0024);
    else if (mouseDown) turn(e.movementX, e.movementY, 0.0042);
  });
  for (const [id, fn] of [['p3bPhase', ACT.phase], ['p3bMode', ACT.mode], ['p3bVol', ACT.vol], ['p3bLook', ACT.look]]) {
    const b = $(id); if (b) b.addEventListener('click', e => { e.preventDefault(); fn(); b.blur(); });
  }
  $('p3look').addEventListener('click', closeLook);
}
function showStick(on, x, y) { const el = $('p3stick'); el.hidden = !on; if (on) { el.style.left = x + 'px'; el.style.top = y + 'px'; moveStick(0, 0); } }
function moveStick(dx, dy) { $('p3knob').style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }

const lightBuf = new Float32Array(32), lightK = new Float32Array(8);
function draw() {
  const sky = skyLight();
  const cp = Math.cos(S.pitch), sp = Math.sin(S.pitch), sn = Math.sin(S.yaw), cs = Math.cos(S.yaw);
  const fwd = [-sn * cp, sp, cs * cp], right = [-cs, 0, -sn], up = V3.cross(right, fwd);
  const moving = Math.hypot(S.vx, S.vz) / WALK;
  const eye = [S.x - CX, S.camY + Math.sin(S.bob * Math.PI * 2) * 0.45 * Math.min(1, moving), (S.y - CY) * ZS];
  const tanY = Math.tan(FOV_Y / 2), tanX = tanY * R.w / R.h;
  const sm = shadowMatrices(sky.dir, [eye[0] + fwd[0] * 420, eye[1] - EYE, eye[2] + fwd[2] * 420], 900, 7000);
  // восемь ближних огней; костёр дышит шесть секунд (как угли в игре)
  const near = lights.map(L => ({ L, d: Math.hypot(L.X - eye[0], L.Z - eye[2]) })).sort((a, b) => a.d - b.d).slice(0, 8);
  lightBuf.fill(0); lightK.fill(0);
  near.forEach(({ L }, i) => {
    const br = 1 - L.breath * (0.5 + 0.5 * Math.sin((S.t / 6 + L.ph) * Math.PI * 2)) - L.flicker * 0.3 * Math.sin(S.t * 9.1 + i * 2.3);
    lightBuf.set([L.X, L.Y, L.Z, L.r], i * 4); lightK[i] = L.k * br * (sky.night ? 1.25 : 0.4 + 0.5 * (1 - sky.sun));
  });
  if (pylonSolid) pylonSolid.on = S.vol;
  R.frame({
    eye, right, up, fwd, tanX, tanY, near: NEAR, far: FAR,
    sunDir: sky.dir, amb: sky.amb, sun: sky.sun, night: sky.night, shadows: sky.sun > 0.03, shadowMat: sm.mat, shadowVP: sm.VP,
    lights: lightBuf, lightK, contourStep: 3.6, lines: true, noiseTex, mode: [1, 0, 2][S.mode], edges: true,
    haze: sky.haze, fogD: sky.fogD, fogLum: sky.fogLum, disc: sky.disc, stars: sky.stars, fireZ: 7000,
    cardCount: pylonSolid && S.vol && pylonCardIndex >= 0 ? cardCount - 1 : cardCount,
  });
}

boot().catch(e => {
  console.error(e);
  const el = $('p3load'); if (el) { el.hidden = false; el.textContent = 'проба не собралась: ' + (e && e.message || e); }
  window.__p3 = { error: String(e && e.stack || e) };
});
