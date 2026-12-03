// Сборка листа: рисунки в ряд по линии земли, подпись под каждым, фигура для масштаба.
import { makeCanvas } from './raster.mjs';
import { drawText, textWidth } from './font.mjs';

// обрезать холст по нарисованному; null — пусто
export function crop(cv) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (cv.data[(y * cv.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  const out = makeCanvas(x1 - x0 + 1, y1 - y0 + 1);
  out.getContext('2d').drawImage(cv, -x0, -y0);
  return { cv: out, x0, y0 };
}
// рисунок на своём холсте: fn(ctx, ox, oy) рисует вещь с опорой (ox — середина, oy — земля); вернёт клетку листа
export function shoot(name, fn, W = 900, H = 700, ox = 300, oy = 450, sub = '') {
  const cv = makeCanvas(W, H);
  fn(cv.getContext('2d'), ox, oy);
  const c = crop(cv);
  return c ? { name, sub, cv: c.cv, gx: ox - c.x0, gy: oy - c.y0 } : null;
}
// увеличенная копия (ближайший сосед)
export function blit(dst, src, dx, dy, k = 1) {
  const D = dst.data, S = src.data, W = dst.width, H = dst.height;
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
    const i = (y * src.width + x) * 4, a = S[i + 3] / 255;
    if (!a) continue;
    for (let j = 0; j < k; j++) for (let q = 0; q < k; q++) {
      const X = dx + x * k + q, Y = dy + y * k + j;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const o = (Y * W + X) * 4, da = D[o + 3] / 255, oa = a + da * (1 - a);
      for (let c = 0; c < 3; c++) D[o + c] = (S[i + c] * a + D[o + c] * da * (1 - a)) / oa;
      D[o + 3] = oa * 255;
    }
  }
}
// фигура странника для масштаба: 12×24 точки
function figure(ctx, x, gy, k) {
  ctx.fillStyle = '#15100c'; ctx.fillRect(x, gy - 24 * k, 12 * k, 24 * k);
  ctx.fillStyle = '#D9CFB8'; ctx.fillRect(x + 2 * k, gy - 23 * k, 8 * k, 5 * k);
}

// cells: [{ name, sub, cv, gx, gy }] или { title: 'заголовок ряда' } — с новой строки
export function composeSheet(cells, { scale = 3, maxw = 1800, bg = [46, 42, 36], pad = 16, man = true, title = '', ts = 1 } = {}) {
  const LH = 9 * ts, rows = [];
  let row = null, x = 0;
  const open = t => { row = { title: t || '', items: [] }; rows.push(row); x = 0; };
  for (const c of cells) {
    if (!c) continue;
    if (c.title !== undefined && !c.cv) { open(c.title); continue; }
    const label = Math.max(textWidth(c.name, ts), c.sub ? textWidth(c.sub, ts) : 0);
    const w = Math.max(c.cv.width * scale + (man ? 16 * scale : 0), label) + pad;
    if (!row || (x + w > maxw - 8 && row.items.length)) open(row && !row.items.length ? row.title : '');
    row.items.push({ c, w }); x += w;
  }
  let H = title ? 14 * Math.max(2, ts) + 12 : 6;
  for (const r of rows) {
    if (!r.items.length) { r.y = H; r.up = 0; H += r.title ? LH + 6 : 0; continue; }
    r.up = Math.max(man ? 24 * scale : 0, ...r.items.map(i => i.c.gy * scale)) + (r.title ? LH + 8 : 4);
    const dn = Math.max(...r.items.map(i => (i.c.cv.height - i.c.gy) * scale)) + 2 * LH + 10;
    r.y = H; H += r.up + dn;
  }
  const sheet = makeCanvas(maxw, H + 6), g = sheet.getContext('2d');
  g.fillStyle = `rgb(${bg.join(',')})`; g.fillRect(0, 0, maxw, H + 6);
  if (title) drawText(g, title, 8, 6, '#D9CFB8', ts * 2 > 2 ? ts : 2);
  for (const r of rows) {
    if (r.title) drawText(g, r.title, 8, r.y + 2, '#8A8D8F', ts);
    let px = 8;
    const gy = r.y + r.up;
    for (const { c, w } of r.items) {
      g.fillStyle = '#5a5040'; g.fillRect(px, gy, w - pad, 1);
      if (man) figure(g, px, gy, scale);
      blit(sheet, c.cv, px + (man ? 16 * scale : 0), gy - c.gy * scale, scale);
      drawText(g, c.name, px, gy + 4, '#D9CFB8', ts);
      if (c.sub) drawText(g, c.sub, px, gy + 4 + LH, '#8A8D8F', ts);
      px += w;
    }
  }
  return sheet;
}

// уменьшение в k раз усреднением (план диска): src — холст k·w × k·h, пишет в dst со сдвигом
export function shrinkInto(dst, src, dx, dy, k) {
  const w = Math.floor(src.width / k), h = Math.floor(src.height / k), S = src.data, D = dst.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = dx + x, Y = dy + y;
    if (X < 0 || Y < 0 || X >= dst.width || Y >= dst.height) continue;
    let r = 0, g = 0, b = 0;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const o = ((y * k + j) * src.width + x * k + i) * 4; r += S[o]; g += S[o + 1]; b += S[o + 2]; }
    const o = (Y * dst.width + X) * 4, n = k * k;
    D[o] = r / n; D[o + 1] = g / n; D[o + 2] = b / n; D[o + 3] = 255;
  }
}
