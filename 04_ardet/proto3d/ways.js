// ═══════════════════════════════════════
// УПОРЫ ПОД НОГАМИ — держит ли упор шаг и можно ли отсюда уйти (main.js step, looseStep; weave/BURN_2026-12-27.md). Огонь и неподвижный взгляд ставят вещи
// там, где только что было пусто: развалина открылась, груда поднялась цельной вещью, мир пересобрался вокруг стоящего. «Дорога назад открыта» — всегда:
// встало вокруг странника так, что не выйти, — не держит, пока он не вышел.
// Чистый модуль: ни холста, ни страницы — проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════

// держит ли упор b шаг из (x0, y0) в (x, y): в себя не пускает, а кто уже внутри — выйти может. Круг { x, y, r }, прямоугольник { x0, x1, y0, y1 }, стена
// постройки { slab } — inSlab(b, x, y) говорит, есть ли она в точке. zs — во сколько раз глубина длиннее своей меры (terrain.js ZS)
export function stops(b, x0, y0, x, y, zs = 1, inSlab = () => false) {
  if (b.r !== undefined) { const d = Math.hypot(x - b.x, (y - b.y) * zs); return d < b.r && d < Math.hypot(x0 - b.x, (y0 - b.y) * zs); }
  if (b.slab) return inSlab(b, x, y) && !inSlab(b, x0, y0);
  return x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && !(x0 > b.x0 && x0 < b.x1 && y0 > b.y0 && y0 < b.y1);
}
// сколько от точки до упора, единиц (внутри — ноль или меньше)
export const gapTo = (b, x, y, zs = 1) => (b.r !== undefined ? Math.hypot(x - b.x, (y - b.y) * zs) - b.r : b.slab ? 0 : Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1) * zs));
// упоры округи (x, y) ± R, разложенные по клеткам: точка → те, кто мог бы в ней держать (стены построек — в любой). Вода ниже расходится на тысячи шажков,
// и спроси каждый у всех упоров вокруг — у горящей свалки это полсотни миллисекунд
const BIN = 16;
export function stopsNear(list, x, y, R, zs = 1) {
  const wide = list.filter(b => b.slab), M = new Map(), key = (i, j) => i * 65536 + j, bin = v => Math.floor(v / BIN);
  for (const b of list) {
    if (b.slab) continue;
    const [x0, x1, y0, y1] = b.r !== undefined ? [b.x - b.r, b.x + b.r, b.y - b.r / zs, b.y + b.r / zs] : [b.x0, b.x1, b.y0, b.y1];
    for (let i = bin(Math.max(x0, x - R)); i <= bin(Math.min(x1, x + R)); i++) for (let j = bin(Math.max(y0, y - R)); j <= bin(Math.min(y1, y + R)); j++) { const q = M.get(key(i, j)); if (q) q.push(b); else M.set(key(i, j), [b, ...wide]); }
  }
  return (px, py) => M.get(key(bin(px), bin(py))) || wide;
}
// заперт ли тот, кто стоит в (x, y): вода, пущенная оттуда клетками по CELL, не уходит дальше R. blocked(x0, y0, x, y) — держит ли шаг хоть что-нибудь
const CELL = 3;
// вжался в острый угол между двумя кругами — шаг в клетку не проходит ни в одну сторону, а мелкий проходит. Это угол, а не ловушка: прежде упоры снимались и тут, и сквозь стену можно было пройти (проверка дорог, 29.12)
export function shutIn(x, y, blocked, R = 46) {
  if (!pooled(x, y, blocked, R)) return false;
  for (const r of [0.5, 1, 2, 3]) for (let k = 0; k < 16; k++) { const a = k / 8 * Math.PI, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (!blocked(x, y, X, Y) && !pooled(X, Y, blocked, R)) return false; }
  return true;
}
function pooled(x, y, blocked, R) {
  const n = Math.ceil(R / CELL) + 1, w = 2 * n + 1, seen = new Uint8Array(w * w), q = [[0, 0]]; seen[n * w + n] = 1;
  while (q.length) {
    const [i, j] = q.pop(), px = x + i * CELL, py = y + j * CELL; if (Math.hypot(i, j) * CELL >= R) return false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const I = i + a, J = j + b; if ((!a && !b) || Math.abs(I) > n || Math.abs(J) > n || seen[(J + n) * w + I + n]) continue;
      let ok = true; for (let k = 1; k <= 3 && ok; k++) ok = !blocked(px + a * CELL * (k - 1) / 3, py + b * CELL * (k - 1) / 3, px + a * CELL * k / 3, py + b * CELL * k / 3);
      if (ok) { seen[(J + n) * w + I + n] = 1; q.push([I, J]); }
    }
  }
  return true;
}
