// ═══════════════════════════════════════
// ФИЗИКА ДЕТАЛЕЙ — нитки, хвосты, ленты и бубенцы: цепочка точек на нерастяжимых звеньях.
// Счёт Верле: точка помнит, где была шаг назад; тяжесть и ветер её толкают, звенья стягивают обратно.
// Корень цепочки держит вещь (рука, край подола, обод короны): вещь двинулась — цепочка отстаёт и качается,
// встала — цепочка докачивается и повисает. Слово автора 11.12: «и получше физику деталей».
// Чистый счёт, без рисовальщика: проверяется в node (test/proto3d.mjs).
// ═══════════════════════════════════════

export class Chain {
  // n звеньев длиной len (число или функция от номера звена); o:
  //   g — тяжесть (мер в секунду за секунду); damp — доля скорости, что остаётся за шаг в 1/60 с;
  //   wind — насколько берёт ветер (лента — 1, бубенец — доли); tip — во сколько раз конец тяжелее звена (бубенец тянет нить);
  //   ground — высота пола (или null); bend — сопротивление излому 0…1; dir — как висит в покое
  constructor(n, len, o = {}) {
    this.n = n;
    this.L = Array.from({ length: n }, (_, k) => (typeof len === 'function' ? len(k) : len));
    this.p = new Float64Array((n + 1) * 3); this.q = new Float64Array((n + 1) * 3);
    this.g = o.g ?? 220; this.damp = o.damp ?? 0.97; this.wind = o.wind ?? 1; this.tip = o.tip ?? 1;
    this.ground = o.ground ?? null; this.bend = o.bend ?? 0;
    const d = o.dir || [0, -1, 0], l = Math.hypot(d[0], d[1], d[2]) || 1; this.dir = [d[0] / l, d[1] / l, d[2] / l];
  }
  get length() { return this.L.reduce((a, v) => a + v, 0); }
  // в покой: от корня — по направлению dir, скорости нет
  reset(ax, ay, az) {
    let x = ax, y = ay, z = az;
    for (let k = 0; k <= this.n; k++) {
      if (k) { x += this.dir[0] * this.L[k - 1]; y += this.dir[1] * this.L[k - 1]; z += this.dir[2] * this.L[k - 1]; }
      if (this.ground !== null && y < this.ground) y = this.ground;
      this.p[k * 3] = this.q[k * 3] = x; this.p[k * 3 + 1] = this.q[k * 3 + 1] = y; this.p[k * 3 + 2] = this.q[k * 3 + 2] = z;
    }
    return this;
  }
  // шаг в dt секунд: корень — в (ax, ay, az); acc(k, out) — добавочное ускорение точки k (ветер, «мышца»), по желанию;
  // hit(p, i) — поправка точки (i — её место в p): тело, которое нельзя пройти насквозь
  step(ax, ay, az, dt, acc = null, hit = null) {
    const p = this.p, q = this.q, n = this.n, d = Math.pow(this.damp, dt * 60), h2 = dt * dt, a = [0, 0, 0];
    for (let k = 1; k <= n; k++) {
      const i = k * 3;
      a[0] = 0; a[1] = 0; a[2] = 0; if (acc) acc(k, a);
      const vx = (p[i] - q[i]) * d, vy = (p[i + 1] - q[i + 1]) * d, vz = (p[i + 2] - q[i + 2]) * d;
      q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
      p[i] += vx + a[0] * this.wind * h2; p[i + 1] += vy + (a[1] * this.wind - this.g) * h2; p[i + 2] += vz + a[2] * this.wind * h2;
    }
    p[0] = q[0] = ax; p[1] = q[1] = ay; p[2] = q[2] = az;
    for (let it = 0; it < 6; it++) {
      for (let k = 1; k <= n; k++) {
        const A = (k - 1) * 3, B = k * 3, dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2];
        const dist = Math.hypot(dx, dy, dz) || 1e-9, f = (dist - this.L[k - 1]) / dist;
        // корень не двигается; тяжёлый конец двигается неохотно
        const ia = k === 1 ? 0 : 1, ib = k === n ? 1 / this.tip : 1, s = ia + ib, wa = ia / s, wb = ib / s;
        p[A] += dx * f * wa; p[A + 1] += dy * f * wa; p[A + 2] += dz * f * wa;
        p[B] -= dx * f * wb; p[B + 1] -= dy * f * wb; p[B + 2] -= dz * f * wb;
      }
      if (this.bend > 0) for (let k = 2; k <= n; k++) {              // излом: через одно звено — не ближе доли их общей длины
        const A = (k - 2) * 3, B = k * 3, dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2];
        const dist = Math.hypot(dx, dy, dz) || 1e-9, min = (this.L[k - 2] + this.L[k - 1]) * (0.55 + 0.4 * this.bend);
        if (dist >= min) continue;
        const f = (dist - min) / dist * 0.5, wa = k === 2 ? 0 : 0.5, wb = k === 2 ? 1 : 0.5;
        p[A] += dx * f * wa; p[A + 1] += dy * f * wa; p[A + 2] += dz * f * wa;
        p[B] -= dx * f * wb; p[B + 1] -= dy * f * wb; p[B + 2] -= dz * f * wb;
      }
      for (let k = 1; k <= n; k++) {
        const i = k * 3;
        if (hit) hit(p, i);
        if (this.ground !== null && p[i + 1] < this.ground) {      // пол: не проваливается и волочится с трением
          p[i + 1] = this.ground;
          q[i] += (p[i] - q[i]) * 0.35; q[i + 2] += (p[i + 2] - q[i + 2]) * 0.35;
        }
      }
    }
    // напоследок — от корня к концу: каждое звено встаёт точно на свою длину (нить не резиновая), пол — ещё раз
    for (let k = 1; k <= n; k++) {
      const A = (k - 1) * 3, B = k * 3, dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2], dist = Math.hypot(dx, dy, dz) || 1e-9, f = this.L[k - 1] / dist;
      p[B] = p[A] + dx * f; p[B + 1] = p[A + 1] + dy * f; p[B + 2] = p[A + 2] + dz * f;
      if (this.ground !== null && p[B + 1] < this.ground) p[B + 1] = this.ground;
    }
    return this;
  }
  point(k) { return [this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]]; }
  points() { const out = []; for (let k = 0; k <= this.n; k++) out.push(this.point(k)); return out; }
  // скорость конца (мер в секунду) — для звона и проверок
  tipSpeed(dt = 1 / 60) { const i = this.n * 3; return Math.hypot(this.p[i] - this.q[i], this.p[i + 1] - this.q[i + 1], this.p[i + 2] - this.q[i + 2]) / dt; }
}

// не пускает точку внутрь лежащего по отвесу эллипса: середина (cx, cz), полуоси rx, rz; толкает наружу по лучу
export function outOfEllipse(p, i, cx, cz, rx, rz) {
  const x = (p[i] - cx) / rx, z = (p[i + 2] - cz) / rz, r = Math.hypot(x, z);
  if (r >= 1) return false;
  if (r < 1e-6) { p[i] = cx + rx; return true; }
  p[i] = cx + x / r * rx; p[i + 2] = cz + z / r * rz;
  return true;
}
