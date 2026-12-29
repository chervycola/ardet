// ═══════════════════════════════════════
// ЭМУ — нрав (к road_s7.js). Семь птиц, у каждой своё дело, свой срок и свой жребий: общего такта нет.
//   Дела: пасётся (клюнет раз-другой, переступит), идёт, смотрит, встряхивается, заглядывает в кузов. Ночью лежит. На идущего прямо к ней — расходятся шагом и держат дистанцию; вдоль дороги — две-три идут рядом.
//   Встал и стоишь — подходит одна, самая рослая и тёмная, с остановками; рассматривает, поднимает у ног гильзу и глотает; потом уходит, и до следующей остановки ей всё равно.
//   Забор — черта z = 0: с одной стороны на другую — только проломом (HOLE) или проездом (GATE). Друг сквозь друга, сквозь грузовик и сквозь странника не ходят.
// Чистый модуль: числа, ни холста, ни страницы.
// ═══════════════════════════════════════
import { cl, mix } from './roadkit.js';
import { EMU, ahead, inBird, outBird, feetNew, feetStep } from './road_s7_bird.js';
export const FIELD = { HOLE: [-24, 19], GATE: [-70, -34], X: [-330, 420], Z: [-230, 230] };
const TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), yawTo = (dx, dz) => Math.atan2(-dz, dx);
const mul = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// где кто с утра и где чья ночная ямка; s — рост, tone — перо. Нулевая — вожак
export const HERD = [
  { at: [12, -34], bed: [86, -68], s: 1.12, tone: 0.09 }, { at: [104, -24], bed: [116, -40], s: 0.95, tone: 0.24 }, { at: [96, -84], bed: [98, -104], s: 1.0, tone: 0.2 }, { at: [128, 62], bed: [148, 58], s: 0.92, tone: 0.27 },
  { at: [2, 42], bed: [16, 96], s: 1.02, tone: 0.18 }, { at: [172, -30], bed: [168, -78], s: 0.88, tone: 0.3 }, { at: [-104, -44], bed: [-128, -64], s: 0.97, tone: 0.22 }];
export function flockNew(phase = 0.3) {
  const night = isNight(phase, 0); return { t: 0, hare: { x: -97, z: -6.5, yaw: 2.35, hop: 0, up: 0, path: [], wait: 4 }, come: null, rest: 12, eat: null, wx: null, wz: null, wvx: 0, wvz: 0, still: 0, events: [],
    birds: HERD.map((h, i) => { const R = mul(1931 + i * 77), [x, z] = night ? h.bed : h.at, b = { i, R, s: h.s, tone: h.tone, bed: h.bed, x, z, yaw: R() * TAU, v: 0, mode: night ? 'bed' : i ? 'graze' : 'look', until: 1 + R() * 5, tgt: null, way: [], lie: night ? 1 : 0, wing: 0, shake: 0, gulp: 0, blinkT: R() * 4, feet: null, beat: 1, turn: 0, pose: [8, 22, 0], look: null, lookT: 0, peckT: R(), bow: 0, near: 34 + R() * 26, late: R() * 0.03, step: R() * 2, aim: 0, peck: 0, pecks: Math.floor(R() * 3), walkOn: 0 }; b.feet = feetNew(b); const [hx, hz] = outBird(b, 8, 0); Object.assign(b, { hx, hz, hy: 24, hyaw: b.yaw, first: true }); return b; }) }; }
export const isNight = (p, late) => p > 0.5 + late && p < 0.95 + late;
// чего обходят: грузовик, столб указателя, упавшее
export const STONES = [[42, -40, 17], [52, -56, 17], [32, -24, 16], [17, -88, 14]];

const openAt = (x, m = 0) => (x > FIELD.HOLE[0] + m && x < FIELD.HOLE[1] - m) || (x > FIELD.GATE[0] + m && x < FIELD.GATE[1] - m);
function go(F, b, x, z, v, W) {                                                         // дорога к точке: через забор — проломом; проездом — если там никого
  b.way = []; if (Math.sign(z) !== Math.sign(b.z) && Math.sign(b.z)) { const far = !W || Math.hypot(W[0] + 52, W[1]) > 90, gate = far && (b.x < -90 || x < -90 || b.R() < 0.2), q = gate ? -52 + (b.R() - 0.5) * 14 : -3 + (b.R() - 0.5) * 16, s = Math.sign(b.z); b.way.push([q, s * 17], [q, -s * 17]); }
  b.way.push([x, z]); b.want = v; b.stuck = 0; b.goT = 0; }
function spot(b, r0, r1, side = 0) { for (let k = 0; k < 24; k++) { const a = b.R() * TAU, r = mix(r0, r1, b.R()), x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (x < -215 || x > 250 || Math.abs(z) > 165 || Math.abs(z) < 16 || (side && Math.sign(z) !== side)) continue; if (Math.abs(x + 45 + z * 0.12) < 30) continue; if (STONES.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 9)) continue; return [x, z]; } return [b.bed[0], b.bed[1]]; }
const set = (b, mode, sec) => { b.mode = mode; b.until = sec; b.step = 0; };
function pick(F, b, W) {                                                                 // чем заняться дальше — жребий у каждой свой
  const u = b.R(), herd = b.i === 0; if (herd) { if (u < 0.3) return set(b, 'look', 4 + b.R() * 7); if (u < 0.48) { set(b, 'cart', 26); go(F, b, 11, -31, 15, W); return; } if (u < 0.7) { set(b, 'walk', 30); go(F, b, ...spot(b, 40, 120), 17, W); return; } if (u < 0.78) return set(b, 'fluff', 2.6); return set(b, 'graze', 8 + b.R() * 10); }
  if (u < 0.5) return set(b, 'graze', 9 + b.R() * 16); if (u < 0.63) return set(b, 'look', 2 + b.R() * 4); if (u < 0.7) return set(b, 'fluff', 2.6); if (u < 0.87) { const side = -Math.sign(b.z); set(b, 'walk', 40); go(F, b, ...(b.x < -90 ? spot(b, 40, 90) : cross(b, side)), 16 + b.R() * 5, W); return; }
  set(b, 'walk', 30); go(F, b, ...spot(b, 26, 95), 14 + b.R() * 7, W); }
const cross = (b, side) => { for (let k = 0; k < 12; k++) { const x = -20 + b.R() * 190, z = side * (28 + b.R() * 80); if (!STONES.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + 10)) return [x, z]; } return [120, side * 60]; };

// один шаг времени. W — странник [x, z], его скорость v, stood — секунд стоит; eye — высота глаза; quiet — бумага открыта; shells — [{ x, z, on }]
export function flockStep(F, dt, { x, z, y = 24, v = 0, stood = 0, phase = 0.3, quiet = false, shells = [], wind = 0 }) {
  F.t += dt; F.events.length = 0; const W = [x, z];
  if (F.wx !== null && dt > 0) { const k = 1 - Math.exp(-dt * 5); F.wvx += ((x - F.wx) / dt - F.wvx) * k; F.wvz += ((z - F.wz) / dt - F.wvz) * k; if (Math.hypot(F.wvx, F.wvz) > 400) { F.wvx = F.wvz = 0; } } F.wx = x; F.wz = z;
  const sp = Math.max(v, Math.hypot(F.wvx, F.wvz) * 0.9), here = x > -260 && x < 270 && Math.abs(z) < 200; if (stood < 0.3 || sp > 8) F.rest = Math.max(F.rest, 0);
  if (F.rest > 0) F.rest -= dt;
  const day = !isNight(phase, 0), lead = F.birds[0];
  // встал — идёт вожак; один и только он
  if (!F.come && day && here && !quiet && stood > 2.5 && F.rest <= 0 && lead.lie < 0.1 && lead.mode !== 'flee' && lead.mode !== 'beside' && Math.hypot(lead.x - x, lead.z - z) < 280) { F.come = { stage: 'near', wait: 0.6, n: 0 }; set(lead, 'come', 90); lead.way = []; }
  if (F.come && (sp > 14 || quiet || !here)) { F.come = null; F.eat = null; lead.holds = false; F.rest = 9; set(lead, 'look', 2.5); lead.way = []; }
  // идёт вдоль дороги — пара ближних идёт рядом
  if (sp > 22 && sp < 70 && here && day && Math.abs(x + 45 + z * 0.12) < 40) { F.side = (F.side ?? 0) + dt; if (F.side > 1.6 && !(F.sideRest > 0)) { F.sideRest = 26; const L = F.birds.filter(b => b.lie < 0.1 && ['graze', 'walk', 'look'].includes(b.mode)).map(b => [Math.hypot(b.x - x, b.z - z), b]).filter(q => q[0] > 44 && q[0] < 230).sort((a, b) => a[0] - b[0]).slice(0, 3); L.forEach(([, b], k) => { set(b, 'beside', 6 + b.R() * 7); b.off = [62 + k * 19 + b.R() * 8, 34 - k * 27 + b.R() * 12]; b.way = []; b.wait = k * 0.7 + b.R() * 0.6; }); } } else F.side = 0; F.sideRest = Math.max(0, (F.sideRest || 0) - dt);
  for (const b of F.birds) stepBird(F, b, dt, W, sp, stood, y, phase, shells, quiet, wind);
  // тела врозь
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) { const a = F.birds[i], b = F.birds[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01, need = 13.5; if (d < need) { const k = Math.min((need - d) / 2, 32 * dt) / d; if (a.lie < 0.5) shove(a, -dx * k, -dz * k); if (b.lie < 0.5) shove(b, dx * k, dz * k); } }
  hareStep(F, dt, W, sp, day); return F; }
const shove = (b, dx, dz) => { const nx = b.x + dx, nz = b.z + dz; if (!held(b, nx, nz)) { b.x = nx; b.z = nz; } };
function held(b, x, z) { if (Math.abs(z) < 11 && !openAt(x, 4) && Math.abs(z) < Math.abs(b.z) + 1e-6) return true; if (Math.sign(z) !== Math.sign(b.z) && Math.sign(b.z) && !openAt((x + b.x) / 2, 5)) return true; return STONES.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] && Math.hypot(q[0] - x, q[1] - z) < Math.hypot(q[0] - b.x, q[1] - b.z)); }

function stepBird(F, b, dt, W, sp, stood, eyeY, phase, shells, quiet, wind) {
  const dx = W[0] - b.x, dz = W[1] - b.z, d = Math.hypot(dx, dz) || 0.01, R = b.R, nightNow = isNight(phase, b.late); b.until -= dt; b.wind = wind;
  let v = 0, face = null, pose = null, rate = 3.2, look = null;                         // куда и как быстро; pose — голова: вперёд, вверх, вбок; look — на что смотрит
  const closing = -(dx * F.wvx + dz * F.wvz) / d;
  // ── ночь ── лежит кочкой; рядом человек — из кочки поднимается шея
  if (nightNow && b.mode !== 'flee') { if (b.mode !== 'bed') { set(b, 'bed', 1e9); go(F, b, ...b.bed, 18, W); } }
  else if (b.mode === 'bed' && !nightNow) { set(b, 'look', 3 + R() * 5); b.way = []; }
  if (b.mode === 'bed') { const near = Math.hypot(b.bed[0] - b.x, b.bed[1] - b.z) < 4 || (b.lie > 0 && !b.way.length); if (near) b.way = []; if (near && b.v < 1) b.lie = Math.min(1, b.lie + dt / 2.6); if (b.lie > 0.98) { if (d < b.near) b.up = (b.up || 0) + dt; else if (d > b.near + 34) { b.up = 0; } b.awake = b.up > 0.35 + b.late * 30 ? Math.min(1, (b.awake || 0) + dt / 0.9) : Math.max(0, (b.awake || 0) - dt / 2.4); } }
  else if (b.lie > 0) { b.lie = Math.max(0, b.lie - dt / 2.2); b.awake = Math.min(1, (b.awake || 0) + dt); if (b.lie <= 0) { b.feet = feetNew(b); b.awake = 0; } }
  const down = b.lie > 0.02;
  // ── человек близко ── шагом прочь; бежит — бегом
  const keep = b.mode === 'come' ? 0 : b.i === 0 ? 44 : 52 + b.i * 5, danger = !down && b.mode !== 'come' && d < (sp > 8 ? keep + cl(closing / 46) * 26 : keep * 0.62);
  if (danger && (b.mode !== 'flee' || b.goT > 1.4)) { let best = null, top = -1e9; for (let k = 0; k < 14; k++) { const a = Math.atan2(-dz, -dx) + (k - 6.5) * 0.24 + (R() - 0.5) * 0.1, r = 46 + R() * 26, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, over = Math.sign(z) !== Math.sign(b.z), s = Math.hypot(x - W[0], z - W[1]) - (over ? (openAt(b.x + (x - b.x) * Math.abs(b.z / (z - b.z)), 8) ? 0 : 200) : 0) - (Math.abs(z) < 14 ? 40 : 0) - Math.max(0, Math.abs(x - 20) - 230) - Math.max(0, Math.abs(z) - 170) - STONES.reduce((q, o) => q + (Math.hypot(o[0] - x, o[1] - z) < o[2] + 9 ? 60 : 0), 0); if (s > top) { top = s; best = [x, z]; } } set(b, 'flee', 3 + R() * 2); go(F, b, ...best, sp > 64 && closing > 20 ? 100 : cl(closing > 6 ? sp * 0.86 : 16, 15, 48), W); if (b.way.length > 1 && !openAt(b.x, 0)) b.way = [best]; }
  if (b.mode === 'flee' && (!b.way.length || (d > keep + 55 && sp < 60))) { b.way = []; if (d > keep) { set(b, 'look', 1.6 + R() * 2.2); b.stare = true; } }
  // ── дела ──
  if (b.mode === 'graze') { b.step -= dt; if (b.step <= 0) { b.pecks = b.pecks > 0 ? b.pecks - 1 : 1 + Math.floor(R() * 4); if (b.pecks === 0) { b.step = 0.9 + R() * 1.6; b.walkOn = b.step; let a = b.yaw + (R() - 0.5) * 1.5; if (b.x < -205 || b.x > 235 || Math.abs(b.z) > 150) a = yawTo(20 - b.x, Math.sign(b.z) * 60 - b.z) + (R() - 0.5); else if (Math.abs(b.z) < 27) a = yawTo(Math.cos(b.yaw) || 0.1, Math.sign(b.z) * 1.4) + (R() - 0.5) * 0.4; else if (Math.abs(W[0] - b.x) < 50 && d < 60) a = yawTo(-dx, -dz) + (R() - 0.5); b.gy = a; } else b.step = 0.5 + R() * 0.7; b.peck = 1; b.aim = (R() - 0.5) * 7; } b.walkOn = Math.max(0, (b.walkOn || 0) - dt); if (b.walkOn > 0) { v = 9; face = b.gy; pose = [EMU.DOWN[0] - 0.6, 6.2, b.aim * 0.4]; } else { b.peck = Math.max(0, (b.peck || 0) - dt / 0.42); pose = [EMU.DOWN[0], EMU.DOWN[1] + 2.3 * (1 - Math.sin(Math.PI * cl(b.peck))), b.aim]; rate = 9; } }
  else if (b.mode === 'look') { pose = [EMU.HEAD[0] - 1.4, EMU.HEAD[1] + 0.9, 0]; if (b.stare || d < 170) look = W; else { b.lookT -= dt; if (b.lookT <= 0) { b.lookT = 0.8 + R() * 2.6; b.gaze = b.yaw + (R() - 0.5) * 2.4; } } }
  else if (b.mode === 'fluff') { const u = 1 - b.until / 2.6; b.shake = Math.sin(Math.PI * cl((u - 0.25) / 0.6)); b.wing = Math.sin(Math.PI * cl((u - 0.05) / 0.9)); pose = [EMU.HEAD[0] - 1, EMU.HEAD[1] - 3, 1.4 * b.shake * Math.sin(F.t * 31)]; }
  else if (b.mode === 'cart' && !b.way.length) { look = [35, -29]; pose = [EMU.HEAD[0] + 2.6, EMU.HEAD[1] - 2 + Math.sin(F.t * 0.8) * 1.6, 0]; face = yawTo(35 - b.x, -29 - b.z); }
  if (b.mode !== 'fluff') { b.shake = Math.max(0, (b.shake || 0) - dt * 3); b.wing = b.v > 60 ? Math.min(0.8, b.wing + dt * 3) : Math.max(0, b.wing - dt * 2); } if (b.mode !== 'look') b.stare = false;
  if (b.mode === 'beside') { b.wait -= dt; const l = Math.hypot(F.wvx, F.wvz) || 1, ux = F.wvx / l, uz = F.wvz / l, sd = Math.sign(-uz * -dx + ux * -dz) || 1; if (sp < 12 || b.until <= 0) { set(b, 'look', 1.5 + R() * 2); b.way = []; } else if (b.wait <= 0) { const tx = W[0] - uz * sd * b.off[0] + ux * (b.off[1] + 40), tz = W[1] + ux * sd * b.off[0] + uz * (b.off[1] + 40), k = b.way.length > 1 && Math.sign(b.way[1][1]) === Math.sign(tz); if (!k) { go(F, b, tx, tz, 0, W); if (b.way.length > 1 && b.x > 60) { set(b, 'look', 3); b.way = []; } } else b.way[b.way.length - 1] = [tx, tz]; const lag = ((W[0] - b.x) * ux + (W[1] - b.z) * uz) + b.off[1]; b.want = cl(sp + lag * 0.35, 14, 58); } }
  // ── вожак идёт смотреть ── переходами, с остановками; ближе двух шагов не встаёт
  if (b.mode === 'come' && F.come) { const q = F.come; q.wait -= dt; look = W;
    if (q.stage === 'near') { if (!b.way.length && q.wait <= 0) { const hold = 23; if (d < hold + 4) { q.stage = 'look'; q.wait = 2.4 + R() * 1.6; } else { const side = d > 60 ? (R() - 0.5) * 0.7 : (R() - 0.5) * 0.3, leg = Math.min(d - hold, mix(20, 46, R()) * (d > 90 ? 1.8 : d > 50 ? 1 : 0.6)), a = Math.atan2(dz, dx) + side; let tx = b.x + Math.cos(a) * leg, tz = b.z + Math.sin(a) * leg; if (Math.sign(tz) !== Math.sign(b.z) || Math.sign(W[1]) !== Math.sign(b.z)) { if (Math.sign(W[1]) !== Math.sign(b.z)) { const e = Math.sign(W[1]) || -1; tx = -3 + (R() - 0.5) * 12; tz = e * 22; } } if (Math.abs(tz) < 15) tz = 15 * (Math.sign(b.z) || 1); for (const o of STONES) { const r = Math.hypot(tx - o[0], tz - o[1]); if (r < o[2] + 8) { const k = (o[2] + 9) / (r || 1); tx = o[0] + (tx - o[0]) * k; tz = o[1] + (tz - o[1]) * k; } } go(F, b, tx, tz, d > 90 ? 24 : d > 48 ? 15 : 10, W); q.wait = 0; q.pause = 0.7 + R() * 1.7 * (d < 70 ? 1.5 : 1); } } else if (b.way.length) q.wait = q.pause; }
    else if (q.stage === 'look') { b.tilt = Math.sin(F.t * 0.9) * 2.4; pose = [EMU.HEAD[0] + 1.6, EMU.HEAD[1] - 1 + Math.sin(F.t * 0.55) * 1.4, b.tilt]; if (q.wait <= 0) { let best = null, dd = 27; for (const s of shells) { if (!s.on) continue; const e = Math.hypot(s.x - W[0], s.z - W[1]), f = Math.hypot(s.x - b.x, s.z - b.z); if (e > 5 && e < 32 && f < 40 && Math.sign(s.z) === Math.sign(b.z) && e + f * 0.4 < dd + 8) { dd = e + f * 0.4 - 8; best = s; } } q.shell = best; q.stage = 'pick'; q.wait = 7; q.t = 0; const D = 12.2 * b.s; if (best) { const a = Math.atan2(best.z - b.z, best.x - b.x), away = Math.atan2(best.z - W[1], best.x - W[0]), mixA = Math.abs(wrap(a + Math.PI - away)) < 1.1 ? a : away + Math.PI; go(F, b, best.x - Math.cos(mixA) * D, best.z - Math.sin(mixA) * D, 9, W); } } }
    else if (q.stage === 'pick') { if (!b.way.length || q.t > 0 || q.wait < 1.5) { b.way = []; const s = q.shell; if (s) { face = yawTo(s.x - b.x, s.z - b.z); look = [s.x, s.z]; } if (b.v < 1.5) q.t += dt; const u = q.t; const [sf, sw] = s ? inBird(b, s.x, s.z) : [EMU.DOWN[0], 2]; pose = u < 1.5 ? [cl(sf - 1.4, 9, 14.5), 3.3 + Math.max(0, 0.5 - u) * 4, cl(sw, -5, 5)] : [EMU.HEAD[0] - 0.4, EMU.HEAD[1] + 1.4, 0]; rate = u < 1.5 ? 4.5 : 5;
        if (u > 1.25 && !q.got) { q.got = true; if (s && Math.hypot(b.hx - s.x, b.hz - s.z) < 9) { s.on = false; b.holds = true; F.events.push({ k: 'take', x: s.x, z: s.z }); } } if (u > 2.6 && b.holds) { b.holds = false; b.gulp = 0.001; F.events.push({ k: 'gulp', x: b.hx, z: b.hz }); } if (u > (s ? 5.6 : 2.4)) { F.come = null; F.rest = 34 + R() * 20; const a = Math.atan2(-dz, -dx) + (R() - 0.5) * 1.1; let tx = b.x + Math.cos(a) * 80, tz = b.z + Math.sin(a) * 80; if (Math.sign(tz) !== Math.sign(b.z)) tz = Math.sign(b.z) * 20; set(b, 'walk', 20); go(F, b, cl(tx, -200, 240), cl(tz, -160, 160), 15, W); } } } }
  if (b.gulp > 0) { b.gulp += dt / 1.9; if (b.gulp >= 1) b.gulp = 0; }
  if ((b.mode === 'walk' || b.mode === 'cart') && b.way.length && b.want) { /* идёт */ } else if (b.mode === 'walk' && !b.way.length) b.until = Math.min(b.until, 0);
  if (b.until <= 0 && !['bed', 'come', 'flee', 'beside'].includes(b.mode)) { b.way = []; pick(F, b, W); }
  if (b.mode === 'come' && !F.come) set(b, 'look', 2);
  // ── ход ──
  if (b.way.length) { const [tx, tz] = b.way[0], ex = tx - b.x, ez = tz - b.z, e = Math.hypot(ex, ez), last = b.way.length === 1; b.goT = (b.goT || 0) + dt; if (e < (last ? 3.5 : 7)) { b.way.shift(); b.stuck = 0; } else {
      let ux = ex / e, uz = ez / e; v = last && b.mode !== 'beside' ? Math.min(b.want, 5 + e * 1.4) : b.want;
      // обходит то, что впереди: камни, птиц, странника
      const O = [...STONES.map(q => [q[0], q[1], q[2] + 7]), ...F.birds.filter(o => o !== b).map(o => [o.x, o.z, 17]), ...(b.mode === 'come' ? [[W[0], W[1], 15]] : [[W[0], W[1], 40]])]; let px = 0, pz = 0; for (const [ox, oz, or] of O) { const qx = ox - b.x, qz = oz - b.z, t = qx * ux + qz * uz, r = Math.hypot(qx, qz) || 0.01; if (t < -2 || t > 44 || r > or + 34) continue; const c = qx * -uz + qz * ux, miss = or - Math.abs(c); if (miss > 0 && r > 0.1) { const k = cl(miss / or) * cl(1.4 - r / (or + 34)) * 2.2, sd = Math.abs(c) < 0.5 ? (b.i % 2 ? 1 : -1) : -Math.sign(c); px += -uz * sd * k; pz += ux * sd * k; } }
      ux += px; uz += pz; if (Math.abs(b.z) < 19 && !openAt(b.x, 4) && b.way.length < 2 && Math.sign(uz) !== Math.sign(b.z)) uz *= 0.1; face = yawTo(ux, uz); } }
  if (b.mode === 'bed' && b.lie > 0) { v = 0; face = null; }
  if (down) v = 0;
  // в проём — по одному: кто-то проходит — остальные ждут, подняв голову
  { const k = b.way.length > 1 ? b.way.findIndex(q => Math.abs(q[1]) === 17) : -1, hole = k >= 0 ? (b.way[k][0] > -29 ? 'hole' : 'gate') : null; for (const n of ['hole', 'gate']) if (F[n] === b.i && (hole !== n || down)) F[n] = null; if (hole && !down) { const e = Math.hypot(b.way[k][0] - b.x, b.way[k][1] - b.z); if (F[hole] === null || F[hole] === undefined) { if (e < 34) F[hole] = b.i; } else if (F[hole] !== b.i && b.mode !== 'flee' && e < 32 && Math.abs(b.z) > 14) { v = 0; b.goT = Math.max(0, b.goT - dt); b.stuck = 0; pose = [EMU.HEAD[0], EMU.HEAD[1], 0]; } } }
  // поворот: сперва тело доворачивает, потом шагает — боком не ходит
  if (face !== null && !down) { const a = wrap(face - b.yaw), w = cl(1.6 + b.v * 0.05, 1.2, 4.4); b.yaw += cl(a, -w * dt, w * dt); v *= cl(1.25 - Math.abs(a) * 0.75, b.v > 30 ? 0.35 : 0.12, 1); }
  if (v > 0) { const [c, s] = ahead(b.yaw); for (const o of F.birds) { if (o === b) continue; const qx = o.x - b.x, qz = o.z - b.z, t = qx * c + qz * s, w = Math.abs(qx * -s + qz * c); if (t > 0 && t < 20 && w < 9.5) v *= cl((t - 13) / 7); } }   // впереди чья-то спина — придержал шаг
  b.v += cl(v - b.v, -60 * dt, 42 * dt); if (b.v < 0.25 && v === 0) b.v = 0; const [c, s] = ahead(b.yaw), was = [b.x, b.z]; let nx = b.x + c * b.v * dt, nz = b.z + s * b.v * dt;
  const near = Math.hypot(nx - W[0], nz - W[1]); if (near < 17 && near < d) { nx = b.x; nz = b.z; b.v *= 0.6; if (b.mode !== 'come') b.way = []; }
  if (near < 25 && b.mode !== 'come' && sp > 4) { const k = (sp * 1.1 + 6) * dt * cl((25 - near) / 7) / d; nx -= dx * k; nz -= dz * k; }   // в упор — отскок в сторону
  if (held(b, nx, nz)) { if (!held(b, nx, b.z)) { nz = b.z; } else if (!held(b, b.x, nz)) { nx = b.x; } else { nx = b.x; nz = b.z; } }
  b.x = nx; b.z = nz; if (b.way.length) { b.stuck = v > 0 && Math.hypot(b.x - was[0], b.z - was[1]) < b.want * dt * 0.2 ? b.stuck + dt : Math.max(0, b.stuck - dt); if (b.stuck > 1.6 || b.goT > 45) { b.way = []; b.stuck = 0; if (b.mode === 'come' && F.come) F.come.wait = 0.8; else if (b.mode === 'bed') { b.bed = [b.x, Math.abs(b.z) < 22 ? Math.sign(b.z) * 22 : b.z]; } else b.until = Math.min(b.until, 0.2); } }
  if (!down) feetStep(b, dt);
  // ── голова ── держится на месте, пока тело идёт, и догоняет рывком — раз на шаг
  if (!pose) pose = b.v > 60 ? [10.5, 21.5, 0] : [EMU.HEAD[0] + 0.03 * b.v, EMU.HEAD[1] - 0.02 * b.v, 0];
  const lieK = b.lie * b.lie * (3 - 2 * b.lie), aw = b.awake || 0; if (b.lie > 0) { const low = b.mode === 'bed' ? [mix(4.4, 7.4, aw), mix(5.4, 17.5, aw), mix(2.6, 0, aw)] : [7.4, 17.5, 0]; pose = pose.map((q, k) => mix(q, low[k], lieK)); if (aw > 0.5) look = W; rate = 2.6; }
  const kr = 1 - Math.exp(-rate * dt); for (let k = 0; k < 3; k++) b.pose[k] = b.first ? pose[k] : b.pose[k] + (pose[k] - b.pose[k]) * kr;
  const A = 4.4 * cl(b.v / 18) * (1 - cl((b.v - 60) / 30)), u = b.beat, off = b.v > 2 ? A * (u < 0.62 ? 0.5 - u / 0.62 : -0.5 + Math.sin((u - 0.62) / 0.38 * Math.PI / 2)) : 0; b.off2 = b.first ? 0 : (b.off2 || 0) + (off - (b.off2 || 0)) * (1 - Math.exp(-28 * dt));
  let [hx, hz] = outBird(b, b.pose[0] + b.off2, b.pose[2]); if (Math.abs(b.z) > 9 && !openAt(hx, 2) && hz * Math.sign(b.z) < 2.8) hz = 2.8 * Math.sign(b.z); b.hx = hx; b.hz = hz;
  b.hh = b.pose[1] * b.s;
  // взгляд: головой, скачками
  let gaze = b.yaw; if (look) gaze = yawTo(look[0] - b.hx, look[1] - b.hz) + (b.mode === 'come' && F.come && F.come.stage === 'look' ? 0.55 * Math.sign(Math.sin(F.t * 0.7)) : 0); else if (b.mode === 'look' && b.gaze !== undefined) gaze = b.gaze; const rel = cl(wrap(gaze - b.yaw), -2.1, 2.1); if (b.first || Math.abs(wrap(b.yaw + rel - (b.aimed ?? b.hyaw))) > 0.16) b.aimed = b.yaw + rel; b.hyaw += b.first ? wrap(b.aimed - b.hyaw) : cl(wrap(b.aimed - b.hyaw), -7 * dt, 7 * dt);
  const dn = cl((14 - b.pose[1]) / 11); b.nod += 0; b.nod = (b.nodK = (b.nodK ?? 0) + (((b.lie > 0.5 && aw < 0.5 ? -1.2 : -1.25 * dn) + (b.gulp > 0 && b.gulp < 0.25 ? 0.5 : 0)) - (b.nodK ?? 0)) * (b.first ? 1 : kr)); b.pitchT = 0.42 * dn; b.pitch = (b.pitch || 0) + (b.pitchT - (b.pitch || 0)) * (b.first ? 1 : 1 - Math.exp(-3 * dt));
  b.blinkT -= dt; b.blink = b.blinkT < 0.12 || (b.lie > 0.9 && aw < 0.3); if (b.blinkT <= 0) b.blinkT = 2 + R() * 5; b.first = false; }

// ── кролик ── сидит в тени забора. Подошли — отпрыгнул вдоль сетки; далеко не бежит
function hareStep(F, dt, W, sp, day) { const h = F.hare, d = Math.hypot(W[0] - h.x, W[1] - h.z); h.wait -= dt; h.up += ((d < 110 && d > 24 ? 1 : 0) - h.up) * Math.min(1, dt * 4);
  if (h.path.length) { const [x, z] = h.path[0], ex = x - h.x, ez = z - h.z, e = Math.hypot(ex, ez); h.hop += dt / 0.3; if (h.hop >= 1) h.hop = e < 3 ? 0 : h.hop - 1; if (e < 1.5) { h.path.shift(); h.hop = 0; h.wait = 5 + 9 * Math.abs(Math.sin(F.t)); } else { const v = Math.min(e, (h.fast ? 64 : 20) * dt); h.x += ex / e * v; h.z += ez / e * v; h.yaw = yawTo(ex, ez); } return; }
  h.hop = 0; if (d < 27) { const dir = W[0] < h.x ? 1 : -1, x = cl(h.x + dir * 58, -330, -88); h.fast = true; h.path = [[Math.abs(x - h.x) < 20 ? (h.x < -200 ? -92 : -260) : x, -5 - 2 * Math.abs(Math.sin(F.t * 3))]]; if (W[1] < 0 && Math.abs(x - h.x) < 20) h.path.unshift([h.x, -5]); } else if (h.wait <= 0 && day) { h.fast = false; h.path = [[cl(h.x + (h.x < -120 && d > 150 ? 16 : Math.sin(F.t * 7) * 7), -330, -88), -4.5 - 2.5 * Math.abs(Math.sin(F.t * 5))]]; } }
