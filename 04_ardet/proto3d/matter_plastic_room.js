// ═══════════════════════════════════════
// ВЕЩЕСТВО · ПЛАСТИК — СВЕТ ПО ДАТЧИКУ (matter_plastic.js). Свет принадлежит вещи, а не миру: подошёл к ней ближе NEAR и шевелишься — включился; встал и задумался — через пять секунд
// вполсилы, через восемь — темно, и видно краску, что светится сама. Шевельнулся (шаг или поворот головы больше трёх градусов) — свет вернулся. Датчик не отличает огня от человека:
// рядом с фронтом пожара вещь освещена сама. «Меньше движения» — включается и гаснет мягче и не до конца.
//   Здесь же мера вещи: рост, след на земле, подошва — по её граням. Счёт датчика — без DOM и без видеокарты.
// ═══════════════════════════════════════
export const SENSE = {
  NEAR: 250, KEEP: 40,                                 // зажигается ближе NEAR от стены; отпускает на KEEP дальше
  UP: 0.25, DOWN: 1.5, HOLD: 1.5,                      // секунд: загорается; гаснет; сколько горит за спиной у ушедшего
  DIM: 5, OFF: 8, HALF: 0.5, TURN: 3,                  // стоишь: когда вполсилы, когда темно; сколько это — вполсилы; поворот головы, градусов
  FRONT: 170,                                          // огонь ближе — датчик принял его за человека
  CALM: 0.35, FADE: 40,                                // «меньше движения»: сколько света остаётся; за сколько секунд слабеет краска
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// лампы вещей: у каждой — своя; странник один на всех. now: { t, x, z (в мире), fwd, go, calm }, things: [{ key, gap — сколько от глаза до стены, burn — мера огня, H }], front — где огонь (нет — undefined)
export function makeSense() {
  const lamps = new Map(); let t0 = null, moved = 0, aim = null, at = [0, 0], level = 1;
  return { lamps,
    get level() { return level; },
    drop() { lamps.clear(); t0 = null; aim = null; level = 1; },
    step(now, things, front) {
      const { t, x, z, fwd, calm } = now; let dt = t0 === null ? 0 : t - t0; const fresh = t0 === null || dt < -0.001 || dt > 4 || Math.hypot(x - at[0], z - at[1]) > 130;
      if (!fresh && dt <= 0) return; dt = clamp(dt, 0, 0.1); t0 = t; at = [x, z];
      const turned = !aim || fwd[0] * aim[0] + fwd[1] * aim[1] + fwd[2] * aim[2] < Math.cos(SENSE.TURN * Math.PI / 180);
      if (fresh || turned || now.go > 0.05) { moved = t; aim = [...fwd]; }
      const idle = t - moved, want = idle < SENSE.DIM ? 1 : idle < SENSE.OFF ? SENSE.HALF : calm ? SENSE.CALM : 0, slow = calm ? 0.35 : 1;
      level = fresh ? want : level + clamp(want - level, -dt / SENSE.DOWN * slow, dt / SENSE.UP * slow);
      for (const q of things) {
        let L = lamps.get(q.key); const isNew = !L; if (isNew) lamps.set(q.key, L = { k: 0, f: 0, glow: 0, seen: -1e9, on: false, t }); L.t = t;
        L.on = q.gap < SENSE.NEAR + (L.on ? SENSE.KEEP : 0); if (L.on) L.seen = t;
        const hot = front !== undefined && front > q.burn - SENSE.FRONT && front < q.burn + 40 + q.H * 1.15, held = t - L.seen < SENSE.HOLD, to = Math.max(held ? level : 0, hot ? 1 : 0); L.hot = hot;
        if (fresh || isNew) { L.k = L.f = to; L.glow = to > 0.4 ? 1 : 0; continue; }
        L.k += clamp(to - L.k, -dt / SENSE.DOWN * slow, dt / SENSE.UP * slow);
        L.f += clamp(to - L.f, -dt / SENSE.DOWN * slow, dt / (SENSE.UP * 2.4) * slow);                       // земля светлеет чуть позже вещи: кадр не прыгает
        L.glow = L.k > 0.4 ? Math.min(1, L.glow + dt / 1.5) : L.glow * Math.exp(-dt / SENSE.FADE);
      }
      for (const [k, L] of lamps) if (t - L.t > 20) lamps.delete(k);
    } };
}

// мера постройки по её граням: середина следа, полуразмеры, поворот, подошва, рост и мера огня. Буфер граней читаем один раз на постройку (сцена его не хранит); мир пересобрался вокруг идущего — мера та же.
// Мелочь в стороне (дрон, птица, антенна) следа не тянет: счёт — по площади граней
const LUMPS = new Map();
export function shapeOf(gl, S, W = [0, 0]) {
  if (S.lump) return S.lump; const [cx, cz, r] = S.at || [0, 0, 0], key = S.name + Math.round(cx + W[0]) + ',' + Math.round(cz + W[1]), at = key + (S.burn ? '+' : ''); let q = LUMPS.get(at);
  if (!q) { q = measure(gl, S, cx, cz, Math.sin(r), Math.cos(r)); if (LUMPS.size > 60) LUMPS.clear(); LUMPS.set(at, q); }
  return (S.lump = { ...q, x: cx + q.dx, z: cz + q.dz, cx, cz, key });
}
function measure(gl, S, cx, cz, sn, cs) {
  const B = S.bufs || []; let P = null, I = null, burn = Infinity;
  const read = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); const D = new Float32Array(gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE) / 4); gl.getBufferSubData(gl.ARRAY_BUFFER, 0, D); return D; };
  try {
    gl.bindVertexArray(null); P = read(B[0]); if (S.burn) { const D = read(B[B.length - 2]); for (let i = 0; i < D.length; i += 4) if (D[i] < burn) burn = D[i]; }     // мера огня — в подписи граней (burnlook.js burnVerts): нет её — огонь далеко
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B[B.length - 1]); I = new Uint32Array(S.n); gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, I); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  } catch (e) { P = null; }
  if (!P || !P.length || !I || !I.some(Boolean)) return { dx: 0, dz: 0, sn, cs, hw: 60, hd: 40, y: 0, H: 200, ax: 400, az: 400, ay: 40, burn };
  return { ...lumpOf(P, I, cx, cz, sn, cs), burn };
}
export function lumpOf(P, I, cx, cz, sn, cs) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], n = P.length / 3, X = new Float32Array(n), Z = new Float32Array(n), K = 160, bx = new Float64Array(K), bz = new Float64Array(K); let all = 0;
  for (let i = 0; i < n; i++) { const dx = P[i * 3] - cx, dz = P[i * 3 + 2] - cz, q = [X[i] = dx * cs - dz * sn, P[i * 3 + 1], Z[i] = dx * sn + dz * cs]; for (let k = 0; k < 3; k++) { if (q[k] < lo[k]) lo[k] = q[k]; if (q[k] > hi[k]) hi[k] = q[k]; } }
  // подошва: стены уходят в грунт на семь точек рисунка, и нижний край граней — под землёй; сам низ рисунка — самый частый уровень чуть выше него
  const low = new Map(); for (let i = 1; i < P.length; i += 3) { const u = P[i] - lo[1]; if (u > 5 && u < 24) { const k = Math.round(u * 4); low.set(k, (low.get(k) || 0) + 1); } } let foot = 0, most = 7; for (const [k, m] of low) if (m > most) { most = m; foot = k / 4; }
  const kx = (K - 1) / Math.max(1, hi[0] - lo[0]), kz = (K - 1) / Math.max(1, hi[2] - lo[2]);
  for (let i = 0; i + 2 < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], s = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    for (let k = 0; k < 3; k++) { const j = I[i + k]; bx[Math.floor((X[j] - lo[0]) * kx)] += s; bz[Math.floor((Z[j] - lo[2]) * kz)] += s; } all += s * 3;
  }
  const span = (H, l, k) => { let a = 0, b = K - 1, s = H[0]; while (a < b && s < all * 0.012) s += H[++a]; s = H[b]; while (b > a && s < all * 0.012) s += H[--b]; return [l + a / k, l + (b + 1) / k]; };
  const [xa, xb] = span(bx, lo[0], kx), [za, zb] = span(bz, lo[2], kz), mx = (xa + xb) / 2, mz = (za + zb) / 2;
  return { dx: mx * cs + mz * sn, dz: -mx * sn + mz * cs, sn, cs, hw: Math.max(4, (xb - xa) / 2), hd: Math.max(4, (zb - za) / 2), y: lo[1] + foot, H: Math.max(8, hi[1] - lo[1] - foot), ax: Math.max(hi[0] - mx, mx - lo[0]), az: Math.max(hi[2] - mz, mz - lo[2]), ay: foot };       // ax, az, ay — докуда достаёт самая дальняя мелочь и сколько стены под землёй
}
// сколько от точки (x, z) до следа вещи
export function gapTo(q, x, z) { const dx = x - q.x, dz = z - q.z; return Math.hypot(Math.max(0, Math.abs(dx * q.cs - dz * q.sn) - q.hw), Math.max(0, Math.abs(dx * q.sn + dz * q.cs) - q.hd)); }
