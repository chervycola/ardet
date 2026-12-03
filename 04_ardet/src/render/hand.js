// ═══════════════════════════════════════
// РУКА — чем пишут и рисуют на стенах мира (слово автора 25.10: «на фасаде — рука,
// а не шрифт»; 3.12: «одна рука на стенах»).
// Почерк один: знак — стойка, перекладина, росчерк; по знаку на букву, пробел — просвет;
// надпись всегда ложится одними и теми же штрихами. Слов на стене не прочесть — они
// в осмотре (world/potemkin.js). Стрелка остаётся стрелкой, вымаранное — сплошной плашкой.
// Меняется только то, чем писали, — четыре инструмента, краски канона:
//   мел      — КОСТЬ; тонкая стойка, перекладина, росчерк сверху. Им писаны стены колец
//   уголь    — почти НОЧЬ; жирнее: где нажали — стойка в две точки, рядом мазок
//   царапина — светлая черта и тень от неё: борозда в камне или дереве; только прямые
//   трафарет — знаки одной высоты, с перемычками, края ровные; КИНОВАРЬ, уголь или кость
// Тёплой краски (СВЕЧА) в наборе нет: тёплое в кадре — только огонь и окна.
// Для новых рисунков — handLine и handRing тем же инструментом.
// ═══════════════════════════════════════
export const BONE = '#D9CFB8', ASH = '#8A8D8F', COAL = '#15100c', CINNABAR = '#C23B2B', MIST = '#3D4A3A';

// a — плотность краски против мела (уголь и трафарет плотнее); shade — тень борозды
export const TOOLS = {
  chalk:   { name: 'мел', color: BONE, a: 1 },
  coal:    { name: 'уголь', color: COAL, a: 1.5 },
  scratch: { name: 'царапина', color: BONE, a: 1.15, shade: COAL },
  stencil: { name: 'трафарет', color: CINNABAR, a: 1.4 },
};
export const toolOf = t => TOOLS[t] || TOOLS.chalk;

const mix = (seed, k, code) => { let h = (seed * 131 + k * 977 + code * 61) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const ARROWS = { '→': [1, 0], '←': [-1, 0], '↑': [0, -1], '↓': [0, 1] };

// ширина знака трафарета: одна, две (чаще) или три точки
const stencilW = h => [1, 2, 2, 3][(h >> 8) & 3];
// ширина знака с просветом: стрелка — 5 (вверх и вниз — 3), плашка — 2 без просвета, трафарет — по знаку,
// царапина — 3, мел и уголь — 2–3 по зерну
function advance(ch, h, tool) {
  if (ARROWS[ch]) return (ARROWS[ch][0] ? 5 : 3) + 1;
  if (ch === '█') return 2;
  if (tool === 'stencil') return stencilW(h) + 1;
  if (tool === 'scratch') return 3;
  return 2 + ((h >> 5) & 1);
}
// ширина строки знаками (пробел — 3 точки)
export function handWidth(text, seed, tool = 'chalk') {
  let px = 0;
  for (let k = 0; k < text.length; k++) {
    if (text[k] === ' ') { px += 3; continue; }
    px += advance(text[k], mix(seed, k, text.charCodeAt(k)), tool);
  }
  return px;
}

// строка знаками: (x, y) — левый низ строки, знаки стоят выше y; maxW — дальше не пишется;
// A — сила надписи 0…1 (ею дышит проступившее); color — своя краска вместо краски инструмента.
// Вернёт ширину написанного
export function handWrite(ctx, text, x, y, seed, maxW, tool = 'chalk', A = 1, color = null) {
  const T = toolOf(tool), a = Math.min(1, A * T.a), col = color || T.color;
  let px = 0;
  ctx.fillStyle = col; ctx.globalAlpha = a;
  for (let k = 0; k < text.length && px < maxW; k++) {
    const ch = text[k];
    if (ch === ' ') { px += 3; continue; }
    const h = mix(seed, k, text.charCodeAt(k)), X = x + px;
    if (ARROWS[ch]) {                                                     // стрелка — знак, а не буква: её видно
      const [dx, dy] = ARROWS[ch];
      if (dx) { ctx.fillRect(X, y - 3, 5, 1); const hx = dx > 0 ? X + 3 : X + 1; ctx.fillRect(hx, y - 4, 1, 1); ctx.fillRect(hx, y - 2, 1, 1); }
      else { ctx.fillRect(X + 1, y - 5, 1, 5); const hy = dy > 0 ? y - 2 : y - 4; ctx.fillRect(X, hy, 1, 1); ctx.fillRect(X + 2, hy, 1, 1); }
    } else if (ch === '█') {                                              // вымарано: сплошная плашка углём
      ctx.fillStyle = COAL; ctx.globalAlpha = Math.min(1, A * TOOLS.coal.a);
      ctx.fillRect(X, y - 4, 2, 4);
      ctx.fillStyle = col; ctx.globalAlpha = a;
    } else if (tool === 'stencil') {                                      // знак в четыре точки высотой; перемычка — точка, где краска не прошла
      const w = stencilW(h), gc = w > 1 && (h & 12) ? (h >> 4) % w : -1, gr = 1 + ((h >> 1) & 1);   // столбец перемычки (у каждого четвёртого знака её нет) и её ряд
      for (let c = 0; c < w; c++) {
        if (c === gc) { ctx.fillRect(X + c, y - 4, 1, gr); ctx.fillRect(X + c, y - 4 + gr + 1, 1, 3 - gr); }
        else if (w === 3 && c === 1 && (h & 64)) { ctx.fillRect(X + c, y - 4, 1, 1); ctx.fillRect(X + c, y - 1, 1, 1); }   // знак с просветом внутри
        else ctx.fillRect(X + c, y - 4, 1, 4);
      }
    } else if (tool === 'scratch') {                                      // борозда: светлая черта, справа от неё тень
      const top = y - 4 + (h & 1), len = 4 - (h & 1) - ((h >> 1) & 1);
      ctx.fillRect(X, top, 1, len);
      if ((h & 12) === 12) ctx.fillRect(X + 1, top - 1, 1, 1);            // засечка наискось
      ctx.fillStyle = T.shade; ctx.globalAlpha = a * 0.55;
      ctx.fillRect(X + 1, top + 1, 1, Math.max(1, len - 1));
      ctx.fillStyle = col; ctx.globalAlpha = a;
    } else {                                                              // мел и уголь — один знак
      const fat = tool === 'coal' && (h & 64) ? 1 : 0;
      ctx.fillRect(X, y - 3 + (h & 1), 1 + fat, 3 - (h & 1));             // стойка
      if (h & 2) ctx.fillRect(X + 1, y - 2 + ((h >> 2) & 1), 1, 1);       // перекладина
      if ((h & 24) === 24) ctx.fillRect(X, y - 4, 2, 1);                  // надстрочный росчерк
      if (tool === 'coal' && (h & 128)) { ctx.globalAlpha = a * 0.45; ctx.fillRect(X + 1, y - 1, 1, 1); ctx.globalAlpha = a; }   // мазок
    }
    px += advance(ch, h, tool);
  }
  ctx.globalAlpha = 1;
  return px;
}

// ── для рисунков ──
// точка черты тем же инструментом: k — номер точки вдоль черты
function dab(ctx, x, y, k, seed, tool, a, col, T) {
  const h = mix(seed, k, 7);
  if (tool === 'stencil') { if (k % 6 === 5) return; ctx.fillRect(x, y, 1, 1); return; }           // перемычка через каждые пять точек
  if (tool === 'chalk') { if ((h & 7) === 0) return; ctx.fillRect(x, y, 1, 1); return; }           // мел крошится: точка из восьми не легла
  if (tool === 'coal') {
    ctx.fillRect(x, y, 1, 1);
    if ((h & 3) === 0) { ctx.globalAlpha = a * 0.45; ctx.fillRect(x + 1, y, 1, 1); ctx.globalAlpha = a; }   // мазок
    return;
  }
  ctx.fillRect(x, y, 1, 1);                                                                         // царапина: черта и тень ниже-правее
  ctx.fillStyle = T.shade; ctx.globalAlpha = a * 0.55; ctx.fillRect(x + 1, y + 1, 1, 1);
  ctx.fillStyle = col; ctx.globalAlpha = a;
}
// точки черты от (x0, y0) до (x1, y1) — по порядку
function trace(x0, y0, x1, y1, out) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx - dy;
  for (;;) {
    const n = out.length;
    if (!n || out[n - 2] !== x0 || out[n - 1] !== y0) out.push(x0, y0);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 > -dy) { e -= dy; x0 += sx; }
    if (e2 < dx) { e += dx; y0 += sy; }
  }
  return out;
}
function lay(ctx, pts, seed, tool, A, color) {
  const T = toolOf(tool), a = Math.min(1, A * T.a), col = color || T.color;
  ctx.fillStyle = col; ctx.globalAlpha = a;
  for (let i = 0; i < pts.length; i += 2) dab(ctx, pts[i], pts[i + 1], i >> 1, seed, tool, a, col, T);
  ctx.globalAlpha = 1;
}
// черта от точки к точке
export function handLine(ctx, x0, y0, x1, y1, seed = 0, tool = 'chalk', A = 1, color = null) {
  lay(ctx, trace(x0, y0, x1, y1, []), seed, tool, A, color);
}
// ломаная: pts — [x, y, x, y, …]; точки стыков кладутся один раз
export function handPath(ctx, pts, seed = 0, tool = 'chalk', A = 1, color = null) {
  const out = [];
  for (let i = 0; i + 3 < pts.length; i += 2) trace(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], out);
  lay(ctx, out, seed, tool, A, color);
}
// кольцо (круг от руки): rx, ry — полуоси; рука не замыкает круг ровно — конец заходит за начало
export function handRing(ctx, cx, cy, rx, ry, seed = 0, tool = 'chalk', A = 1, color = null) {
  const n = Math.max(8, Math.round((rx + ry) * 1.6)), wob = tool === 'stencil' ? 0 : 0.06, pts = [];
  for (let i = 0; i <= n + 1; i++) {
    const u = i / n * Math.PI * 2, w = 1 + wob * Math.sin(u * 3 + seed);
    pts.push(cx + Math.cos(u) * rx * w, cy + Math.sin(u) * ry * w + (i > n ? 1 : 0));
  }
  handPath(ctx, pts, seed, tool, A, color);
}
