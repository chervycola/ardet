// ═══════════════════════════════════════
// ШУТ ПЕРЕД ПАДЕНИЕМ (слово автора 26.11: «незадолго до падения мы видим шута ещё раз»; 28.11: «лучше не
// открывать диалоговое окно с шутом, пусть он бегает вокруг … по траектории как собачка и резко
// останавливается, а игрок падает в брейнрот»).
// За огнём распад дошёл до восьми десятых (падение — у ста, world/brainrot.js): W проступает рядом и носится
// вокруг странника — петлями и восьмёрками, забегает вперёд и возвращается, как собака на прогулке; идёт
// странник — W за ним. Упал — W встал как вкопанный (в падении мир стоит: шаг не идёт, рисуется стоя).
// Отпустило (шаг назад, распад спал) — W убегает к краю и гаснет. Раз на спуск; проснулся дома — в следующий
// раз снова. Окна нет; одна реплика над головой W, пока бегает (текст автора 28.11; точка в конце — п): «Ещё кружок. /
// Не оглядывайся.» Упал — строка гаснет вместе с бегом: в падении тишина.
// ═══════════════════════════════════════
import { getLevel, inLoop, isFrozen } from './brainrot.js';
import { JF } from './jesterFire.js';
import { TOWN } from './disc.js';

export const MEET_AT = 80, LEAVE_AT = 55, RESET_AT = 30;
const IN = 40, OUT = 90;                          // проступает за две трети секунды; уходит полторы
export const SAY = 'Ещё кружок.\nНе оглядывайся.';
const SAY_AT = IN + 30, SAY_LEN = 240;            // проступил, полсекунды побегал — сказал; держится четыре секунды
export const EJ = { done: false, phase: null, t: 0, th: 0, x: 0, y: 0, dir: 1, ux: 0, uy: 1 };

// куда бежит сейчас: петля вокруг странника с забегами вперёд (прочь от городка)
function target(player) {
  const px = player.x, py = player.y, th = EJ.th;
  const ahead = Math.max(0, Math.sin(th * 0.37)) * 46;                  // иногда забегает вперёд — и обратно
  return {
    x: px + 44 * Math.cos(th) + 16 * Math.cos(th * 2.7) + EJ.ux * ahead,
    y: py + 18 * Math.sin(th) + 7 * Math.sin(th * 2.1) + EJ.uy * ahead * 0.5,
  };
}

export function stepEdgeJester(player) {
  const lvl = getLevel();
  if (lvl < RESET_AT && EJ.done && !EJ.phase) EJ.done = false;               // отпустило — в следующий раз встретит
  if (EJ.phase === 'in' || EJ.phase === 'run') {
    EJ.t++;
    EJ.th += 0.05 + 0.025 * Math.sin(EJ.t * 0.021);                          // то быстрее, то медленнее
    const g = target(player), k = EJ.phase === 'in' ? 0.12 : 0.22;
    const nx = EJ.x + (g.x - EJ.x) * k, ny = EJ.y + (g.y - EJ.y) * k;
    if (Math.abs(nx - EJ.x) > 0.2) EJ.dir = nx > EJ.x ? 1 : -1;
    EJ.x = nx; EJ.y = ny;
    if (EJ.phase === 'in' && EJ.t >= IN) EJ.phase = 'run';
    if (lvl < LEAVE_AT) { EJ.phase = 'out'; EJ.t = 0; return null; }      // шаг назад — отпустило: W убегает
    return EJ.t === SAY_AT ? { say: SAY } : null;                             // для чтеца (строка на экране — drawEdgeJesterLine)
  }
  if (EJ.phase === 'out') {
    EJ.t++; EJ.x += EJ.ux * 2.6; EJ.y += EJ.uy * 1.3;
    if (EJ.t >= OUT) EJ.phase = null;
    return null;
  }
  if (EJ.done || inLoop() || !JF.outside || lvl < MEET_AT) return null;
  const cx = (TOWN.x0 + TOWN.x1) / 2, cy = (TOWN.y0 + TOWN.y1) / 2;
  let ux = player.x - cx, uy = (player.y - cy) * 2;
  const L = Math.hypot(ux, uy) || 1; EJ.ux = ux / L; EJ.uy = uy / L;
  EJ.th = Math.random() * Math.PI * 2; EJ.t = 0;
  const g = target(player); EJ.x = g.x + EJ.ux * 40; EJ.y = g.y + EJ.uy * 20;   // выбегает спереди
  EJ.done = true; EJ.phase = 'in';
  return null;
}
export function resetEdgeJester() { EJ.done = false; EJ.phase = null; EJ.t = 0; }

export function edgeJesterAlpha() {
  if (!EJ.phase) return 0;
  if (EJ.phase === 'in') return Math.min(1, EJ.t / IN);
  if (EJ.phase === 'out') return 1 - EJ.t / OUT;
  return 1;
}
// реплика над головой: пока бегает, в своё окно времени; упал — гаснет
export function edgeJesterLine() {
  if (EJ.phase !== 'run' || isFrozen() || EJ.t < SAY_AT || EJ.t >= SAY_AT + SAY_LEN) return null;
  const u = EJ.t - SAY_AT, a = Math.min(1, (u + 1) / 30, (SAY_LEN - u) / 50);
  return { text: SAY, a, x: Math.round(EJ.x), y: Math.round(EJ.y) - 22 };
}
// рисуется поверх распада (HUD), чтобы строку не крошило: экранные координаты — мир минус камера
export function drawEdgeJesterLine(ctx, camX, camY) {
  const L = edgeJesterLine();
  if (!L) return;
  const lines = L.text.split('\n'), x = L.x - camX, y0 = L.y - camY - 6 - (lines.length - 1) * 10;
  ctx.font = '8px "Press Start 2P","VT323",monospace'; ctx.textAlign = 'center';
  for (let i = 0; i < lines.length; i++) {
    ctx.globalAlpha = L.a * 0.85; ctx.fillStyle = '#0D0B0A'; ctx.fillText(lines[i], x + 1, y0 + i * 10 + 1);
    ctx.globalAlpha = L.a; ctx.fillStyle = '#e8dcc8'; ctx.fillText(lines[i], x, y0 + i * 10);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}
// где рисовать и бежит ли: в падении — стоит как вкопанный
export const edgeJesterAt = () => (EJ.phase ? { x: Math.round(EJ.x), y: Math.round(EJ.y) - 22, moving: !isFrozen(), dir: EJ.dir } : null);
