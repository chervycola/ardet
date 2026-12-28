// ═══════════════════════════════════════
// МОХ НА СТЕКЛЕ — стоящему по краям кадра проступает мох, шаг — отступает (правила — weave/REST_SOUND_2026-12-28.md §1; сроки — rest.js).
// Было у прежней игры точками (src/render/metaFx.js screenMoss); здесь он растёт, как настоящий: от углов и краёв островками, кочка к кочке; ворс —
// короткими штрихами наружу, корень тёмный, кончик светлый, и старый штрих лежит поверх корня молодого; под конец над кромкой поднимаются
// коробочки на ножках. Не рамка и не градиент: между островками край чистый, полутона нет — каждая точка одной краской.
// Рост — журналом мазков: точка кадра, краска, что было под ней. Вперёд — растёт, назад — отступает в обратном порядке. Жребий свой, от величины
// кадра: одно и то же стекло растёт одинаково. Экрана модуль не знает: память картинки ему дают (main.js).
// ═══════════════════════════════════════

// мгла и её тени — палитра мха прежней игры (metaFx.js), от тени к свету
export const TONES = ['#15100c', '#241c14', '#2f372c', '#3D4A3A', '#4d5a49', '#505948'];
const BARE = 7;                                           // под мазком — чистое стекло
export const COVER = 0.1;                                 // больше этой доли кадра мох не берёт никогда
const DEEP = 0.3;                                         // и глубже этой доли короткой стороны не заходит: середина чистая

const dice = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y, s) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1103515245); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
const smooth = t => t * t * (3 - 2 * t);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), a = hash(i, j, 3), b = hash(i + 1, j, 3), c = hash(i, j + 1, 3), d = hash(i + 1, j + 1, 3); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };

// кочки: { x, y — середина (на краю кадра, у углов — и чуть внутри), ax, ay — размах, s — когда пошла (0…1), side — 0 верх, 1 низ, 2 слева, 3 справа }
export function hummocks(w, h) {
  const k = Math.sqrt(w * h / (640 * 360)), R = dice(20261228), H = [];
  const hum = (side, at, a, b, s) => H.push({ x: side === 2 ? 0 : side === 3 ? w : at, y: side === 0 ? 0 : side === 1 ? h : at, ax: side < 2 ? a : b, ay: side < 2 ? b : a, s, side });
  // островок: от середины q по краю side на A в обе стороны, вглубь — до D; к своим концам он ниже и моложе
  const isle = (side, q, A, D, s) => { for (let p = q - A; p < q + A;) { const u = (p - q) / A, a = k * (6 + 12 * R()); hum(side, p + a * 0.5, a, Math.min(a * 1.2, Math.max(3 * k, D * (1 - u * u) * (0.6 + 0.6 * R()))), s + (0.6 * Math.abs(u) + 0.1 * R()) * (1 - s)); p += a * (0.8 + 0.5 * R()); } };
  // угол: одна большая кочка в самом углу и плечи по обе стороны — вниз-вбок и вверх
  const corner = (side, up, a, b, A, B, s) => { const x = up === 2 ? 0 : w, y = side === 1 ? h : 0; H.push({ x, y, ax: a * k, ay: b * k, s, side }); isle(side, x, A * k, b * 0.8 * k, s + 0.04); isle(up, y, B * k, a * 0.8 * k, s + 0.06); };
  // где сырее: нижний левый — самый большой и первый, верхний левый — чистый. По краям — несколько островков вразбивку, жребием
  corner(1, 2, 54, 44, 118, 66, 0); corner(1, 3, 36, 52, 54, 98, 0.05); corner(0, 3, 40, 32, 64, 52, 0.16);
  for (const [side, q, A, D, s] of [[0, 0.30, 34, 15, 0.2], [2, 0.36, 26, 12, 0.28], [1, 0.60, 30, 12, 0.24], [0, 0.61, 13, 7, 0.45], [3, 0.44, 15, 8, 0.42]]) isle(side, (side < 2 ? w : h) * (q + (R() - 0.5) * 0.06), A * k, D * k, s);
  return H;
}

// вырастить мох на стекле w × h — мелкими частями (yield): весь счёт — десятки миллисекунд, и стоящему кадр не дёргается. Отдаёт { w, h, n, at, ink }:
// мазков n; at — точка кадра, ink — краска и (через восьмёрку) что под ней
export function* mossWork(w, h) {
  const k = Math.sqrt(w * h / (640 * 360)), R = dice(1228), H = hummocks(w, h), deep = Math.min(w, h) * DEEP, N = w * h;
  // когда мох дойдёт до точки: 0 — первым, 1 — последним, больше — никогда
  const F = new Float32Array(N).fill(9);
  for (const [m, q] of H.entries()) {
    if (m % 12 === 11) yield; const x0 = Math.max(0, Math.floor(q.x - q.ax * 1.3)), x1 = Math.min(w - 1, Math.ceil(q.x + q.ax * 1.3)), y0 = Math.max(0, Math.floor(q.y - q.ay * 1.3)), y1 = Math.min(h - 1, Math.ceil(q.y + q.ay * 1.3));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = (x + 0.5 - q.x) / q.ax, dy = (y + 0.5 - q.y) / q.ay, b = q.s + Math.sqrt(dx * dx + dy * dy) * (1 - q.s), i = y * w + x; if (b < F[i]) F[i] = b; }
  }
  yield;
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { const i = y * w + x; if (F[i] > 1.3) continue; F[i] = Math.min(x, y, w - x, h - y) > deep ? 9 : F[i] + (noise(x / (6 * k), y / (6 * k)) - 0.5) * 0.3 + (noise(x / (21 * k) + 40, y / (21 * k)) - 0.5) * 0.3; } if (y % 32 === 31) yield; }
  const at = (x, y) => Math.min(1.3, F[Math.max(0, Math.min(h - 1, Math.floor(y))) * w + Math.max(0, Math.min(w - 1, Math.floor(x)))]);
  const P = [], T = [], B = [], dot = (x, y, t, b, over = 0) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h || !(b < 1.08)) return; P.push((y * w + x) * 2 + over); T.push(Math.max(0, Math.min(5, Math.round(t)))); B.push(b); };
  // ворс: штрих — туда, куда растёт кочка, и чуть к свету, вверх; у живой кромки длиннее; у самого края мох старый — темнее
  const step = 1.75 * k, e = 2 * k, ny = Math.ceil(h / step) + 1, nx = Math.ceil(w / step) + 1;
  for (let j = -1; j < ny; j++) {
    for (let i = -1; i < nx; i++) {
      const x = (i + hash(i, j, 1)) * step, y = (j + hash(i, j, 2)) * step, b0 = Math.max(0, at(x, y)); if (b0 > 1) continue;
      let ux = at(x + e, y) - at(x - e, y), uy = at(x, y + e) - at(x, y - e); const l = Math.hypot(ux, uy) || 1; ux /= l; uy = uy / l - (y > h * 0.25 ? 0.4 : -0.15);
      const a = Math.atan2(uy, ux) + (hash(i, j, 3) - 0.5) * 1.3, ca = Math.cos(a), sa = Math.sin(a), n = Math.max(2, Math.round(k * (1.5 + 1.7 * hash(i, j, 4)) * (b0 > 0.88 ? 1.5 : 1))), t0 = 0.9 + (hash(i, j, 5) - 0.5) * 1.5 - 0.4 * sa - 1.6 * Math.max(0, 1 - b0 * 1.7);
      for (let q = -1; q <= n; q++) { const u = Math.max(0, q / n), t = t0 + 3.6 * Math.pow(u, 0.75); dot(x + ca * q, y + sa * q, t, b0 + 0.05 * u); if (u < 0.7) dot(x + ca * q - sa * 0.9, y + sa * q + ca * 0.9, t - 0.9, b0 + 0.05 * u); }
    }
    if (j % 12 === 11) yield;
  }
  yield;
  // подстилка: сквозь мох мир не просвечивает — где штриха не легло, лежит тёмное
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { const b = F[y * w + x]; if (b < 0.95) dot(x, y, 0.4 + 1.2 * hash(x, y, 21), Math.max(0, b) + 0.055); } if (y % 128 === 127) yield; }
  yield;
  // коробочки — кучками, над живой кромкой: ножка в точку тянется вверх и к середине кадра (у верхнего края — свисает)
  for (const q of H) {
    if (R() > 0.3 || q.s > 0.7) continue;
    for (let m = 2 + Math.floor(R() * 3), out = q.side === 0 ? 1 : -1; m > 0; m--) {
      const off = (R() - 0.5) * 1.1, inn = 0.72 + 0.18 * R(), flat = q.side < 2, x = q.x + (flat ? off * q.ax : (q.side === 2 ? 1 : -1) * q.ax * inn), y = q.y + (flat ? (q.side === 0 ? 1 : -1) * q.ay * inn : off * q.ay);
      const S = k * (6 + 6 * R()), lean = (x < w / 2 ? 1 : -1) * (flat ? (R() - 0.35) * 0.7 : 0.5 + 0.5 * R()), b0 = Math.min(0.8, Math.max(0.5, at(x, y))), n = Math.round(S), dr = lean > 0 ? 1 : -1; let X = x, Y = y;
      for (let j = 0; j <= n; j++) { const v = j / n; X = x + lean * S * v * (0.4 + 0.6 * v); Y = y + out * S * v * (1 - 0.25 * v * Math.abs(lean)); dot(X, Y, 3 + v, b0 + 0.02 + 0.13 * v, 1); }
      for (const [ox, oy, t] of [[0, 0, 3], [1, 0, 5], [0, 1, 5], [1, 1, 5], [2, 1, 4], [1, 2, 5], [2, 2, 4], [2, 0, 1], [3, 1, 1], [2, 3, 2], [1, 3, 3]]) dot(X + ox * dr, Y + oy * out, t, b0 + 0.17, 1);
    }
  }
  // журнал — по времени: ворс и подстилка ложатся на чистое стекло, ножки — поверх всего
  const Q = 4096, cnt = new Uint32Array(Q + 1), key = i => Math.min(Q - 1, Math.floor(B[i] / 1.08 * Q)); for (let i = 0; i < B.length; i++) cnt[key(i) + 1]++;
  for (let i = 0; i < Q; i++) cnt[i + 1] += cnt[i];
  yield;
  const ord = new Uint32Array(B.length); for (let i = 0; i < B.length; i++) ord[cnt[key(i)]++] = i;
  yield;
  const now = new Uint8Array(N).fill(BARE), px = new Uint32Array(ord.length), ink = new Uint8Array(ord.length), cap = N * COVER * 0.98; let n = 0, got = 0;
  for (const i of ord) { const p = P[i] >>> 1, t = T[i], was = now[p]; if (was === t || (was !== BARE && !(P[i] & 1))) continue; if (was === BARE && ++got > cap) break; px[n] = p; ink[n++] = t | (was << 3); now[p] = t; }
  return { w, h, n, at: px.slice(0, n), ink: ink.slice(0, n) };
}
// сразу целиком — для проверок и когда счёт начат не с нуля (?rest=)
export function growMoss(w, h) { const g = mossWork(w, h); let r = g.next(); while (!r.done) r = g.next(); return r.value; }

// перерисовать точки кадра px (Uint32Array — память картинки холста, R G B A) с мазка from до мазка to: вперёд — красим, назад — кладём то, что было
// под мазком. Точками в памяти, а не кистью холста: двадцать тысяч мазков кистью браузер хранит списком и на каждом кадре кладёт заново
const PAINT = TONES.map(c => (0xff000000 | (parseInt(c.slice(5), 16) << 16) | (parseInt(c.slice(3, 5), 16) << 8) | parseInt(c.slice(1, 3), 16)) >>> 0); PAINT[BARE] = 0;
export function paintMoss(px, M, from, to) {
  for (let i = from; i < to; i++) px[M.at[i]] = PAINT[M.ink[i] & 7];
  for (let i = from - 1; i >= to; i--) px[M.at[i]] = PAINT[M.ink[i] >> 3];
}
