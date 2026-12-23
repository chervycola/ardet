// ═══════════════════════════════════════
// СЛОВА ПОВЕРХ КАДРА — реплика бегущего W и подпись падения: точками кадра, поверх распада (холст #p3dream, та же сетка точек).
// Тексты — готовые: W — src/world/edgeJester.js SAY (слово автора 28.11), подпись — «вы упали в брейнрот» (слово автора 1.10).
// Реплика стоит твёрдо — её говорит живой; подпись передаётся и сбоит — цифровая дрожь (src/render/digital.js).
// ═══════════════════════════════════════
import { digitalText } from '../src/render/digital.js';

// слова W — дословно src/world/edgeJester.js SAY; сам модуль сюда не берём: он ведёт за собой холсты прежней игры (test/proto3d.mjs)
export const EDGE_W_SAY = 'Ещё кружок.\nНе оглядывайся.';

const NIGHT = '#0D0B0A', BONE = '#D9CFB8', CINNABAR = '#C23B2B';
const FONT = px => px + 'px "Press Start 2P","VT323",monospace';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// кегль: знак этого шрифта — клетка 8×8, ровно он стоит только в целых мерах клетки — 16, не влезло — 8, совсем узко — сколько есть
export function wordsPx(w, chars, share = 0.86) { const room = w * share / Math.max(1, chars); return room >= 16 ? 16 : room >= 8 ? 8 : Math.max(5, Math.floor(room)); }

// реплика над головой W: sx, sy — точка кадра над колпаком (null — вне кадра: строки нет), a — сила 0…1 (растром: каждая
// вторая точка тает — полупрозрачного на кадре нет)
export function drawSay(g, w, h, text, sx, sy, a) {
  if (a <= 0 || sx === null) return;
  const lines = String(text).split('\n'), px = wordsPx(w, Math.max(...lines.map(s => s.length))), lh = Math.round(px * 1.4);
  g.font = FONT(px); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const half = Math.max(...lines.map(s => g.measureText(s).width)) / 2 + 6;
  const x = Math.round(clamp(sx, half, w - half)), y0 = Math.round(clamp(sy - (lines.length - 1) * lh, px + 6, h * 0.6));
  lines.forEach((s, i) => {
    const y = y0 + i * lh;
    g.fillStyle = NIGHT; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 1], [1, 2]]) g.fillText(s, x + dx, y + dy);
    g.fillStyle = BONE; g.fillText(s, x, y);
  });
  if (a < 1) sift(g, w, h, a);
}
// подпись падения: посреди кадра, киноварью на ночи; на узком кадре — в две строки
export function drawFallWords(g, w, h, text, a, seed = 11) {
  if (a <= 0) return;
  const words = String(text).split(' '), lines = wordsPx(w, text.length) >= 16 ? [text] : [words.slice(0, 2).join(' '), words.slice(2).join(' ')];   // на узком кадре — в две строки, зато крупно
  const px = wordsPx(w, Math.max(...lines.map(s => s.length))), lh = Math.round(px * 1.6), y0 = Math.round(h / 2 - (lines.length - 1) * lh / 2 + px / 2);
  g.font = FONT(px); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = CINNABAR;
  lines.forEach((s, i) => digitalText(g, s, Math.round(w / 2), y0 + i * lh, seed + i, px));
  if (a < 1) sift(g, w, h, a);
}
// проступает и тает растром: порог Байера 4×4 выбивает точки — гладкой полупрозрачности нет
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const siftKeeps = (x, y, a) => (BAYER[(x & 3) + (y & 3) * 4] + 0.5) / 16 < a;
function sift(g, w, h, a) { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (!siftKeeps(x, y, a)) punch(g, w, h, x, y); }
let hole = null;
function punch(g, w, h, x, y) {
  if (!hole) { hole = document.createElement('canvas'); hole.width = 4; hole.height = 4; }
  const c = hole.getContext('2d'); c.clearRect(0, 0, 4, 4); c.fillStyle = '#000'; c.fillRect(x, y, 1, 1);
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.createPattern(hole, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}
