// ═══════════════════════════════════════
// ЛИНИЯ НЕБА · опоры и провода колец 6–8 — формой
//   В плоской игре опора и провода до следующей — один рисунок (render/arteryProps.js wires). Карточкой в объёме он вставал на дальний край своего пролёта, и опора
//   висела над землёй тем выше, чем круче линия шла вглубь. Здесь у рисунка взяты только места (span): опора стоит на своей земле, провод идёт от крюка до крюка и провисает.
//   Железные опоры вдвое выше рисованных и стоят через одну: решётка в рост трёх странников с шагом в свой рост читалась забором. Где опоре не место — на дороге, на поляне вещи, —
//   её нет, и провод дотягивается до следующей; дальше REACH не тянется: линия кончается пустыми изоляторами.
//   Мир горит: столбы сгорают до пня, железо стоит в копоти, провода падают и там и там. Под линией — просека: деревьев у проводов нет (clearing).
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { woodMark, POLE } from './matter_wood.js';
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more }), BONE = { tone: 1, code: C.BONE, emis: 0 };
// мера к рисунку; EVERY — не ближе скольки единиц следующая; REACH — дальше провод не тянется; ROAD — от середины дороги до опоры
export const SKY = { pylon: { K: 2, EVERY: 190, REACH: 340, ROAD: 34, SAG: 15 }, pole: { K: 1.5, EVERY: 80, REACH: 210, ROAD: 14, SAG: 6 } };
// крюки: [поперёк линии, высота] — в мере рисунка
export const HOOKS = { pylon: [[-11, 45.6], [0, 62.4], [11, 45.6]], pole: [[-3.4, 28.4], [3.4, 28.4]] };

// где стоят опоры: куски рисунка по порядку линии → цепочки мест. free(x, y, поле) — можно ли здесь; считается один раз на весь мир, от сцены не зависит
export function chainsOf(props, free) {
  const led = new Set(props.map(p => p.next).filter(Boolean)), out = [], far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  for (const p0 of props) {
    if (!p0.span || led.has(p0)) continue; const kind = p0.span.pole ? 'pole' : 'pylon', S = SKY[kind], Q = [];
    for (let p = p0; p; p = p.next) if (free(p.span.x, p.span.y, S.ROAD)) Q.push({ x: p.span.x, y: p.span.y, nx: p.span.nx, ny: p.span.ny, kind, lean: p.span.lean });
    let run = [];
    for (let i = 0; i < Q.length;) {
      run.push(Q[i]); let j = i + 1; while (j < Q.length && far(Q[i], Q[j]) < S.EVERY) j++;                         // первая на полный шаг
      if (j < Q.length && far(Q[i], Q[j]) > S.REACH && j - 1 > i && far(Q[i], Q[j - 1]) > S.EVERY * 0.4) j--;        // до неё не дотянуть — та, что поближе
      if (j < Q.length && far(Q[i], Q[j]) > S.REACH) { out.push(run); run = []; }
      if (j >= Q.length && Q.length - 1 > i && far(Q[i], Q[Q.length - 1]) > S.EVERY * 0.6) j = Q.length - 1;
      i = j;
    }
    if (run.length) out.push(run);
  }
  // цепочки одного вида, что рисунок порвал на ровном месте, — одна линия
  for (let again = true; again;) { again = false; for (const a of out) for (const b of out) if (!again && a !== b && a[0].kind === b[0].kind && far(a[a.length - 1], b[0]) < SKY[a[0].kind].REACH) { if (far(a[a.length - 1], b[0]) < SKY[a[0].kind].EVERY * 0.4) b.shift(); a.push(...b); out.splice(out.indexOf(b), 1); again = true; } }
  for (let i = out.length - 1; i >= 0; i--) if (out[i].length < 2) out.splice(i, 1);                                    // одна, без проводов, — не линия
  // столбы кончаются у первой железной опоры: последнего деревянного нет, провода уходят к её ноге — слово переходит в ток
  const iron = out.filter(r => r[0].kind === 'pylon').flat(); for (const r of out) if (r[0].kind === 'pole') for (const end of [0, 1]) { const q = end ? r[r.length - 1] : r[0], z = q && iron.find(w => far(w, q) < 60); if (z && r.length > 1) { if (end) r.pop(); else r.shift(); const w = end ? r[r.length - 1] : r[0]; if (far(w, z) < SKY.pole.REACH) (r.tail ||= []).push([w, z]); } }
  // поперёк линии — по соседям, что остались: иначе плечи смотрят по дуге, которой уже нет
  for (const run of out) run.forEach((q, i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (l > 0) { q.nx = -dy / l; q.ny = dx / l; } });
  return out;
}
// просека: ни ствола под линией, ни кроны в проводах. Отдаёт (x, y, порода) => убрать ли дерево; низкое — куст, пень, тростник — под проводами остаётся
const CROWN = { oak: 42, weeper: 65, willow: 45, pine: 47, palm: 51, birch: 33, bamboo: 33, spruce: 29, deadspruce: 24, fruit: 28, street: 22, dead: 21, poplar: 14, bush: 0, reed: 0, stump: 0 }, LANE = { pole: 7, pylon: 24 };   // крона — размах формы (trees.js); LANE — от оси линии до крайнего провода
export function clearing(runs) {
  const G = 256, R = 92, grid = new Map(), cell = v => Math.floor(v / G);
  for (const run of runs) for (const [a, b] of [...run.map((q, i) => [q, run[i + 1] || q]), ...(run.tail || [])]) for (let gx = cell(Math.min(a.x, b.x) - R); gx <= cell(Math.max(a.x, b.x) + R); gx++) for (let gy = cell(Math.min(a.y, b.y) - R); gy <= cell(Math.max(a.y, b.y) + R); gy++) { const k = gx + ',' + gy; if (!grid.has(k)) grid.set(k, []); grid.get(k).push([a, b, LANE[a.kind]]); }
  return (x, y, sp) => { const c = CROWN[sp] ?? 30, L = c && grid.get(cell(x) + ',' + cell(y)); if (!L) return false; for (const [a, b, w] of L) { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l)); if (Math.hypot(x - a.x - dx * u, y - a.y - dy * u) < w + c) return true; } return false; };
}
// можно ли здесь стоять: не на дороге и не на реке, не на поляне вещи, не в стене выросшей постройки. lines — дороги, дуги и реки; glades, walls — { x0, x1, y0, y1 }
export function freeOf(lines, glades, walls) {
  const G = 64, grid = new Map(), key = (x, y) => Math.floor(x / G) + ',' + Math.floor(y / G);
  for (const l of lines) for (const p of l.pts) { const k = key(p.x, p.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); }
  const inside = (L, x, y, pad) => L.some(q => x > q.x0 - pad && x < q.x1 + pad && y > q.y0 - pad && y < q.y1 + pad);
  return (x, y, r) => {
    if (inside(glades, x, y, r * 0.6) || inside(walls, x, y, r * 0.6)) return false;                               // запас — по размаху самой опоры
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of grid.get(key(x + a * G, y + b * G)) || []) if (Math.hypot(p.x - x, p.y - y) < r) return false;
    return true;
  };
}
const at = (q, [o, h], K, y) => [q.X + q.nx * o * K, y + h * K, q.Z + q.ny * o * K];
const turn = q => Math.atan2(-q.ny, q.nx);                                                 // ось x опоры — поперёк линии

// ── железная опора ── четыре ноги сходятся к голове, раскосы крестом, два плеча, гирлянды изоляторов
const LEV = [0, 12, 22.5, 31.5, 39, 45, 50], half = h => (h < 50 ? 7 - 4.9 * h / 50 : 2.1 - 1.5 * (h - 50) / 12);
function pylon(m, far, legs) {
  const id = m.id(), o = T(0.46, { id }), thin = T(0.4, { id }), w = far ? 0.62 : 0.4;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const y = Math.min(-3, legs(sx, sz) - 3), k = 7 - 0.098 * y; m.tube([[sx * k, y, sz * k], [sx * half(50), 50, sz * half(50)], [sx * 0.5, 62, sz * 0.5]], far ? 0.75 : 0.5, 4, o); }
  const L = far ? [0, 22.5, 39, 50] : LEV, bar = (a, b) => m.tube([a, b], w * 0.62, 3, thin);
  for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], u = half(a), v = half(b);
    for (const s of far ? [1] : [-1, 1]) { bar([-u, a, s * u], [v, b, s * v]); bar([u, a, s * u], [-v, b, s * v]); bar([s * u, a, -u], [s * v, b, v]); bar([s * u, a, u], [s * v, b, -v]); if (!far) { bar([-v, b, s * v], [v, b, s * v]); bar([s * v, b, -v], [s * v, b, v]); } } }
  for (const s of [-1, 1]) { m.tube([[s * 1.8, 50, 0], [s * 11.2, 50, 0]], w, 4, o); m.tube([[s * 1.2, 55, 0], [s * 11.2, 50.3, 0]], w * 0.8, 3, o); if (!far) m.tube([[s * 5.6, 50, 0], [s * 4.6, 53, 0]], w * 0.6, 3, thin);
    const B = { ...BONE, id: m.id() }; if (far) m.box(s * 11 - 0.5, 45.8, -0.5, s * 11 + 0.5, 50, 0.5, B); else for (let k = 0; k < 4; k++) m.push().move(s * 11, 46 + k * 0.98, 0).lathe([[0.2, 0], [0.62, 0.22], [0.22, 0.62]], 6, B).pop(); }
}
// ── столб ── клонится, перекладина с двумя изоляторами; сгорел — пень
function pole(m, lean, soot, far) {
  const i0 = m.i.length, id = m.id(), r = far ? 0.8 : 0.62, x = lean * 0.6; if (soot) { m.taper(-0.48, -0.48, 0.48, 0.48, -3, -0.3, -0.26, 0.26, 0.3, 4.2, T(0.08, { id })); woodMark(m, i0, POLE); return; }   // пень стоит внутри целого столба и остаётся, когда тот сгорел
  m.tube([[0, -5, 0], [x * 0.5, 15, 0], [x, 30, 0]], u => r * (1.15 - 0.4 * u), 6, { ...T(0.34, { id }), cap: true });
  m.box(x - 4.2, 26.4, -0.36, x + 4.2, 27.2, 0.36, T(0.42, { id: m.id() })); for (const s of [-1, 1]) { m.tube([[x + s * 2.6, 26.5, 0.1], [x, 24, 0.1]], 0.16, 3, T(0.3)); m.push().move(x + s * 3.4, 0, 0).lathe([[0.18, 27.2], [0.42, 27.6], [0.3, 28.3], [0, 28.5]], 6, { ...BONE, id: m.id() }).pop(); }
  woodMark(m, i0, POLE);                                                                     // волокно — вдоль (matter_wood.js)
}
// провод: дуга от крюка до крюка. Толщину даёт краска — от дали до глаза (render.js MODEL_VS, метка −1): вблизи нитка, вдали не рвётся на точки; середина ходит под ветром
const RIM = [[0, 1], [0.866, -0.5], [-0.866, -0.5]], WIRE_R = 0.15;
function wire(m, A, B, sag, id, ph) {
  const n = 12, dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1, a = m.st8({ ...BONE, id }), base = m.p.length / 3;
  for (let i = 0; i <= n; i++) { const u = i / n, s = 4 * u * (1 - u), x = A[0] + dx * u, y = A[1] + (B[1] - A[1]) * u - sag * s, z = A[2] + dz * u; for (const [c, h] of RIM) { const nx = -dz / l * c, nz = dx / l * c; m.p.push(x + nx * WIRE_R, y + h * WIRE_R, z + nz * WIRE_R); m.n.push(nx, h, nz); m.a.push(a[0], a[1], a[2], a[3]); m.q.push(s, ph, 0, -1); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const p = base + i * 3 + k, q = base + i * 3 + (k + 1) % 3; m.i.push(p, q, q + 3, p, q + 3, p + 3); }
}
// провис: сколько просит длина, но не ниже LOW над буграми; совсем не пройти — провода нет
const LOW = 27;
function sagOf(A, B, want, o) {
  const low = s => { let v = 1e9; for (let i = 1; i < 12; i++) { const u = i / 12; v = Math.min(v, A[1] + (B[1] - A[1]) * u - s * 4 * u * (1 - u) - o.ground(A[0] + (B[0] - A[0]) * u + o.cx, (A[2] + (B[2] - A[2]) * u) / o.ZS + o.cy)); } return v; };
  for (const k of [1, 0.7, 0.45, 0.25, 0.12]) if (low(want * k) >= LOW) return want * k; return low(want * 0.12) > 15 ? want * 0.12 : null;
}

// ── сборка сцены ── o: cx, cy, ZS — середина сцены; box — что строить; ground(x, y) — земля
const seat = (q, o) => ({ ...q, X: q.x - o.cx, Z: (q.y - o.cy) * o.ZS, gy: o.ground(q.x, q.y), R: Math.hypot(q.x - o.cx, (q.y - o.cy) * o.ZS) / (o.wide || 1), on: q.x > o.box.x0 && q.x < o.box.x1 && q.y > o.box.y0 && q.y < o.box.y1 });
const stand = (m, q, fn) => { m.push().move(q.X, q.gy, q.Z).rotY(turn(q)).scale(SKY[q.kind].K); fn(); m.pop(); };
const afar = q => (q.R ?? Math.hypot(q.X, q.Z)) > 800;                                  // wide — во сколько раз шире подробное: кольцо собрано целиком, и странник бывает далеко от середины сцены
// железные опоры: огонь их не берёт — копоть ложится вслед за кромкой (main.js). Отдаёт упоры ног
export function buildIron(m, chains, o) {
  const feet = [], K = SKY.pylon.K, w = 7 * K; for (const run of chains) if (run[0].kind === 'pylon') for (const q0 of run) { const q = seat(q0, o); if (!q.on) continue; const foot = (a, b) => [q.x + q.nx * a - q.ny * b, q.y + (q.ny * a + q.nx * b) / o.ZS]; stand(m, q, () => pylon(m, afar(q), (sx, sz) => (o.ground(...foot(sx * w, sz * w)) - q.gy) / K)); for (const [a, b] of [[-w, -w], [w, -w], [-w, w], [w, w]]) { const [x, y] = foot(a, b); feet.push({ x, y, r: 2.2 }); } }
  return feet;
}
// столбы: горят по одному, каждый в свой час; от сгоревшего — пень
export const polesOf = (chains, o) => chains.filter(r => r[0].kind === 'pole').flat().map(q => seat(q, o)).filter(q => q.on).map(q => ({ x: q.x, y: q.y, gy: q.gy, r: 1.8, build: m => stand(m, q, () => pole(m, q.lean, false, afar(q))), stump: m => stand(m, q, () => pole(m, q.lean, true)) }));
// провода: пролёт — от опоры до опоры; падает, когда огонь дошёл до любой из двух (ends)
export function wiresOf(chains, o) {
  const out = [], lean = (q, h) => (q.kind === 'pole' ? [h[0] + q.lean * 0.6, h[1]] : h);
  for (const run of chains) {
    const Q = run.map(q => seat(q, o)), S = SKY[run[0].kind];
    for (let i = 0; i < Q.length - 1; i++) { const q = Q[i], z = Q[i + 1]; if (!q.on && !z.on) continue; const len = Math.hypot(z.X - q.X, z.Z - q.Z), L = HOOKS[q.kind].map(h => { const A = at(q, lean(q, h), S.K, q.gy), B = at(z, lean(z, h), S.K, z.gy); return [A, B, sagOf(A, B, S.SAG * (len / S.EVERY) ** 2 * (h[0] ? 1 : 0.6), o)]; }).filter(w => w[2] !== null); if (L.length) out.push({ ends: [q, z], L }); }
    // последние провода столбов — к железной опоре, где слово переходит в ток: ложатся на её решётку
    for (const [w, z] of run.tail || []) { const q = seat(w, o), p = seat(z, o); if (!q.on && !p.on) continue; const d = Math.hypot(q.X - p.X, q.Z - p.Z) || 1, L = HOOKS.pole.map(h => { const A = at(q, lean(q, h), SKY.pole.K, q.gy), B = [p.X + (q.X - p.X) / d * 7 + q.nx * h[0], p.gy + 62, p.Z + (q.Z - p.Z) / d * 7 + q.ny * h[0]]; return [A, B, sagOf(A, B, SKY.pole.SAG * (d / SKY.pole.EVERY) ** 2, o)]; }).filter(c => c[2] !== null); if (L.length) out.push({ ends: [q, p], L }); }
  }
  return out.map(w => ({ ends: w.ends.map(q => [q.x, q.y]), low: w.L, build: m => { const id = m.id(); for (const [A, B, s] of w.L) wire(m, A, B, s, id, (w.ends[0].x + w.ends[0].y) * 0.05 + A[1]); } }));
}
