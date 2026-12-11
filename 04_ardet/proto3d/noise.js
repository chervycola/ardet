// ═══════════════════════════════════════
// ПОРОГИ РАСТРА — «синий шум» (void-and-cluster, Ulichney 1993): таблица n×n порогов 0..255,
// в которой точки любой густоты лежат ровно, без сгустков и без видимой решётки. Яркость кадра
// сравнивается с порогом — выходит одна краска с растром. Считается при загрузке (доли секунды),
// с зерном — всегда одна и та же. bayer() — решётка 8×8 для сравнения («газетный» растр).
// ═══════════════════════════════════════
export function blueNoise(n = 64, seed = 20261204) {
  const N = n * n, SIG = 1.5, RAD = 6, KW = RAD * 2 + 1;
  const K = new Float32Array(KW * KW);
  for (let dy = -RAD; dy <= RAD; dy++) for (let dx = -RAD; dx <= RAD; dx++) K[(dy + RAD) * KW + dx + RAD] = Math.exp(-(dx * dx + dy * dy) / (2 * SIG * SIG));
  let s = seed >>> 0;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const bin = new Uint8Array(N), en = new Float32Array(N);
  const put = (i, sign) => {
    const x = i % n, y = (i / n) | 0;
    for (let dy = -RAD; dy <= RAD; dy++) {
      const row = ((y + dy + n) % n) * n, kr = (dy + RAD) * KW + RAD;
      for (let dx = -RAD; dx <= RAD; dx++) en[row + (x + dx + n) % n] += sign * K[kr + dx];
    }
  };
  // tightest(1) — самый тесный сгусток среди единиц; tightest(0) — самая просторная пустота среди нулей
  const pick = (val, wantMax) => {
    let best = -1, bv = wantMax ? -Infinity : Infinity;
    for (let i = 0; i < N; i++) if (bin[i] === val && (wantMax ? en[i] > bv : en[i] < bv)) { bv = en[i]; best = i; }
    return best;
  };
  const ones = Math.floor(N / 10);
  for (let k = 0; k < ones;) { const i = Math.floor(rnd() * N); if (!bin[i]) { bin[i] = 1; put(i, 1); k++; } }
  for (let guard = 0; guard < N * 4; guard++) {                   // разгладить начальный узор
    const c = pick(1, true); bin[c] = 0; put(c, -1);
    const v = pick(0, false);
    if (v === c) { bin[c] = 1; put(c, 1); break; }
    bin[v] = 1; put(v, 1);
  }
  const proto = bin.slice(), protoEn = en.slice(), rank = new Int32Array(N);
  for (let r = ones - 1; r >= 0; r--) { const c = pick(1, true); bin[c] = 0; put(c, -1); rank[c] = r; }
  bin.set(proto); en.set(protoEn);
  const half = N >> 1;
  for (let r = ones; r < half; r++) { const v = pick(0, false); bin[v] = 1; put(v, 1); rank[v] = r; }
  // вторая половина: считаем сгустки нулей
  en.fill(0);
  for (let i = 0; i < N; i++) if (!bin[i]) { bin[i] = 2; }
  for (let i = 0; i < N; i++) if (bin[i] === 2) put(i, 1);
  for (let r = half; r < N; r++) {
    let best = -1, bv = -Infinity;
    for (let i = 0; i < N; i++) if (bin[i] === 2 && en[i] > bv) { bv = en[i]; best = i; }
    bin[best] = 1; put(best, -1); rank[best] = r;
  }
  const out = new Uint8Array(N);
  for (let i = 0; i < N; i++) out[i] = Math.min(255, Math.floor(rank[i] * 256 / N));
  return out;
}

export function bayer(n = 8) {
  let m = [[0]];
  for (let size = 1; size < n; size *= 2) {
    const next = [];
    for (let y = 0; y < size * 2; y++) {
      next.push([]);
      for (let x = 0; x < size * 2; x++) next[y].push(m[y % size][x % size] * 4 + [[0, 2], [3, 1]][(y / size) | 0][(x / size) | 0]);
    }
    m = next;
  }
  const out = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out[y * n + x] = Math.floor(m[y][x] * 256 / (n * n));
  return out;
}
