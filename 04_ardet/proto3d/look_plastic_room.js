// ═══════════════════════════════════════
// СВЕТ ПО ДАТЧИКУ (кольцо 9, ночь; look_plastic.js) — у мира потолок, и светильники в нём стоят на своих местах: сеткой по миру. Идёшь — над тобой и чуть впереди включаются,
// за спиной гаснут через полторы секунды. Встал и задумался: через пять секунд — вполсилы, через восемь — темно: никого нет. Шевельнулся (шаг или поворот головы больше трёх градусов) — свет вернулся.
// Датчик не отличает огня от человека: вдоль фронта пожара светильники горят, и видно их издалека.
//   Сам светильник загорается за четверть секунды, а пол под ним светлеет три секунды: яркость кадра не меняется быстрее 0,15 в секунду, даже если смотришь под ноги. «Меньше движения» — гаснет вдвое медленнее и не до конца.
//   Счёт — без DOM и без видеокарты: test/proto3d.mjs.
// ═══════════════════════════════════════
export const LAMP = {
  N: 32, STEP: 170,                                    // сколько светильников знает шейдер; шаг сетки
  R: 152, HIGH: 118,                                   // круг света на полу; высота над землёй
  NEAR: 195, AHEAD: 40, SEE: 480,                      // включаются ближе NEAR от точки в AHEAD перед странником; дальше SEE и потухших не видно
  UP: 0.25, SOFT: 3.2,  DOWN: 0.7, HOLD: 1.5,          // секунд: загорается сам; светлеет под ним пол; гаснет; сколько горит за спиной
  DIM: 5, OFF: 8, HALF: 0.5, TURN: 3,                  // стоишь: когда вполсилы, когда темно; сколько это — вполсилы; поворот головы, градусов
  FIRE: 1700, FRONT: 135,                              // огонь зажигает светильники не ближе и не дальше FRONT от своего фронта; видно их за FIRE
  CALM: 0.35,                                          // «меньше движения»: сколько света остаётся
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), h2 = (i, j, k) => { let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ Math.imul(k, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
// комната одна на игру: её спрашивают и свет кадра, и вещи, и печать. floor и pane — ряды для шейдера: место в осях сцены и сила (на полу — мягкая, у самого светильника — своя)
export const room = { t: null, x: 0, z: 0, moved: 0, woke: -1e9, level: 1, charge: 1, glow: 1, lit: 1, day: 1, n: 0, on: 0, view: 0, half: [15, 1.7, 32], cells: new Map(), floor: new Float32Array(LAMP.N * 4), pane: new Float32Array(LAMP.N * 4), eye: new Float32Array(LAMP.N * 4), aim: null,
  // те, что могут попасть в кадр F: за спиной печати делать нечего
  seen(F) { const e = F.eye, f = F.fwd, q = room.pane; let n = 0; for (let i = 0; i < room.n; i++) if ((q[i * 4] - e[0]) * f[0] + (q[i * 4 + 1] - e[1]) * f[1] + (q[i * 4 + 2] - e[2]) * f[2] > -40) room.eye.set(q.subarray(i * 4, i * 4 + 4), 4 * n++); room.view = n; return room.eye; },
  // ближние горящие — живому (его рисует прежняя рука своим светом): до четырёх [x, y, z, сила]
  alive: n => Array.from({ length: Math.min(4, room.n) }, (_, i) => [room.floor[i * 4], room.floor[i * 4 + 1], room.floor[i * 4 + 2], room.floor[i * 4 + 3] * n]).filter(q => q[3] > 0.01) };
export function roomDrop() { room.t = null; room.cells.clear(); room.n = room.on = room.view = 0; room.level = room.charge = room.glow = room.lit = 1; room.aim = null; room.woke = -1e9; }
// шаг комнаты на кадр F; night — ночь 0…1. Второй раз в том же такте — ничего
export function roomStep(F, night) {
  const q = F.now || {}, W = F.world || [0, 0], e = F.eye, f = F.fwd || [0, 0, -1], t = (F.tick || 0) / 60, x = e[0] + W[0], z = e[2] + W[1], calm = !!q.calm, R = room; R.day = 1 - night;
  let dt = R.t === null ? 0 : t - R.t; const fresh = R.t === null || dt < -0.001 || dt > 4 || Math.hypot(x - R.x, z - R.z) > 130;
  if (!fresh && dt <= 0) { lay(W, x, z); return; }
  dt = clamp(dt, 0, 0.1); R.t = t; R.x = x; R.z = z;
  // шевелится ли
  const turned = !R.aim || f[0] * R.aim[0] + f[1] * R.aim[1] + f[2] * R.aim[2] < Math.cos(LAMP.TURN * Math.PI / 180);
  if (fresh) { R.moved = t; R.level = 1; R.woke = -1e9; R.charge = 1; R.aim = [...f]; for (const c of R.cells.values()) c.k = c.f = 0, c.seen = -1e9; }
  else if (turned || (q.go || 0) > 0.05) { if (t - R.moved > LAMP.DIM) R.woke = t; R.moved = t; R.aim = [...f]; }
  const idle = t - R.moved, want = idle < LAMP.DIM ? 1 : idle < LAMP.OFF ? LAMP.HALF : calm ? LAMP.CALM : 0, slow = calm ? 0.5 : 1;
  R.level += clamp(want - R.level, -dt * slow * (idle < LAMP.OFF ? 0.40 : LAMP.HALF / 1.5), dt * 4 * slow);
  // клетки потолка вокруг
  const S = LAMP.STEP, front = F.front, burns = front !== undefined && !!q.fire, far = burns ? LAMP.FIRE : LAMP.SEE, r = Math.ceil(far / S), i0 = Math.floor(x / S), j0 = Math.floor(z / S), hx = x + f[0] * LAMP.AHEAD, hz = z + f[2] * LAMP.AHEAD, reach = LAMP.NEAR * clamp((t - R.woke) / 0.9 + 0.62, 0, 1);
  for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) {
    const key = i * 65536 + j; let c = R.cells.get(key), cx = (i + 0.5) * S, cz = (j + 0.5) * S; if (!c && Math.hypot(cx - x, cz - z) > far + S) continue;
    if (!c) { cx += (h2(i, j, 1) - 0.5) * S * 0.16; cz += (h2(i, j, 2) - 0.5) * S * 0.16; const g = q.ground ? q.ground(cx - W[0], cz - W[1]) : e[1] - 21; R.cells.set(key, c = { x: cx, z: cz, y: g + LAMP.HIGH, k: 0, f: 0, seen: -1e9, burn: q.fire ? q.fire(cx - W[0], cz - W[1]) : 1e9 }); }
    const d = Math.hypot(c.x - hx, c.z - hz); if (d < reach && R.level > 0.02) c.seen = t;
    const hot = burns && Math.abs(front - c.burn) < LAMP.FRONT ? 1 : 0, to = Math.max(t - c.seen < LAMP.HOLD ? R.level : 0, hot);
    if (fresh) { c.k = c.f = to; continue; }
    c.k += clamp(to - c.k, -dt / LAMP.DOWN * slow, dt / LAMP.UP * slow); c.f += clamp(to - c.f, -dt / LAMP.DOWN * slow, dt / LAMP.SOFT * slow);
  }
  for (const [key, c] of R.cells) if (Math.hypot(c.x - x, c.z - z) > far + 3 * S) R.cells.delete(key);
  lay(W, x, z);
  // светло ли над странником; краска копит свет и отдаёт его в темноте: за минуту слабеет, но кромку дороги видно всегда
  let lit = 0; for (const c of R.cells.values()) { const d = Math.hypot(c.x - x, c.z - z); if (d < 300) lit = Math.max(lit, c.f * (1 - d / 300) * 1.7); } R.lit = clamp(lit, 0, 1);
  R.charge = R.lit > 0.5 || R.day > 0.5 ? Math.min(1, R.charge + dt / 6) : R.charge * Math.exp(-dt / 24); R.glow = 0.32 + 0.68 * R.charge;
}
// что из этого знает шейдер: сперва горящие, потом потухшие поблизости; место — в осях сцены
function lay(W, x, z) {
  const L = []; for (const c of room.cells.values()) { const d = Math.hypot(c.x - x, c.z - z); if (d < LAMP.SEE || c.k > 0.01 || c.f > 0.01) L.push([d - (c.f > 0.01 ? 500 : 0), c]); } L.sort((a, b) => a[0] - b[0]);
  room.n = Math.min(LAMP.N, L.length); room.on = 0; for (let i = 0; i < room.n; i++) { const c = L[i][1]; room.floor.set([c.x - W[0], c.y, c.z - W[1], c.f], i * 4); room.pane.set([c.x - W[0], c.y, c.z - W[1], c.k], i * 4); if (c.f > 0.01) room.on = i + 1; }
}
