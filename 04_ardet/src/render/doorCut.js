// ═══════════════════════════════════════
// СКЛЕЙКА ПО ДВЕРИ — перемена декораций вместо чёрной шторки (разбор KRZ,
// weave/KRZ_2026-11-21.md: «Перемена декораций вместо склейки»; слово автора 3.12).
// Вход в дом пробуждения и выход из него: кадр не гаснет. Дверь остаётся на своей точке
// экрана — по одну её сторону улица, по другую дом; новая декорация расходится от двери,
// и край её — штриховка: перо идёт в три прохода (сперва каждый третий ряд, потом ряды
// между ними), концы штрихов неровные, у каждого — кончик пера. Прежняя декорация сходит
// ряд за рядом, новая проступает под ней.
// Растром не растворяется: редеющий растр в ardet значит подделку (world/potemkin.js).
//
// Ход (main.js): startCut — запомнить дверь на экране; ближайший кадр снимается целиком,
// без интерфейса (cutPass в сборке слоёв, render/layers.js doorPass); следующим шагом мира
// сцена меняется (onSwitch), и снимок прежней сцены стирается штрихами поверх новой.
// Пока идёт перемена, мир и странник ждут (stepCut → true): меньше секунды.
// ═══════════════════════════════════════
export const CUT_FRAMES = 40;                 // шагов мира на перемену: две трети секунды
const PASSES = 3, BAND = 14;                  // три прохода пера: проход от прохода отстаёт на столько точек — у края штриховка
const JIT = 10;                               // рука неровна: конец штриха гуляет до десяти точек
const ASPECT = 1.4;                           // новая сцена расходится от двери шире, чем выше: штрих — горизонтальный
const BONE = '#D9CFB8';

const hr = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// докуда дошло перо к шагу k: «радиус» от двери (по высоте — в ASPECT раз короче); к последнему шагу — весь кадр.
// Начинает и кончает мягко: дверь открывается не рывком
export function frontAt(k, W, H, px, py) {
  const far = Math.hypot(Math.max(px, W - px), ASPECT * Math.max(py, H - py)) + PASSES * BAND + JIT;
  const u = Math.max(0, Math.min(1, k / CUT_FRAMES));
  return far * u * u * (3 - 2 * u);
}
// на сколько точек в каждую сторону от двери ряд y переписан к шагу k (0 — перо до него не дошло):
// ряды первого прохода (каждый третий) идут впереди, второго и третьего — следом
export function strokeReach(y, k, px, py, W, H) {
  const r = frontAt(k, W, H, px, py) - (((y % PASSES) + PASSES) % PASSES) * BAND - hr(y, 1) * JIT;
  const dy = ASPECT * (y - py);
  return r > Math.abs(dy) ? Math.sqrt(r * r - dy * dy) : 0;
}

export const doorCut = { on: false, phase: null, k: 0, dir: null, px: 0, py: 0, snap: null, onSwitch: null };

let makeCanvas = () => (typeof document !== 'undefined' && document.createElement ? document.createElement('canvas') : null);
export const _setCanvasFactory = fn => { makeCanvas = fn; };   // для проверок

// начать перемену: dir — 'in' | 'out'; (px, py) — дверь на экране в точках кадра; onSwitch — сменить сцену.
// false — снимок взять не на чем (нет холста): зовущий гасит кадр по-старому
export function startCut(dir, px, py, onSwitch) {
  if (doorCut.on) return false;
  const c = makeCanvas();
  if (!c || typeof c.getContext !== 'function') return false;
  Object.assign(doorCut, { on: true, phase: 'grab', k: 0, dir, px: Math.round(px), py: Math.round(py), snap: c, onSwitch });
  return true;
}
function endCut() { Object.assign(doorCut, { on: false, phase: null, k: 0, dir: null, snap: null, onSwitch: null }); }
export const _resetCut = endCut;

// шаг мира: true — перемена идёт, мир и странник ждут
export function stepCut() {
  if (!doorCut.on) return false;
  if (doorCut.phase === 'switch') {                     // снимок прежней сцены взят — меняем сцену
    const fn = doorCut.onSwitch; doorCut.onSwitch = null;
    doorCut.phase = 'write'; doorCut.k = 0;
    if (fn) fn();
  } else if (doorCut.phase === 'write') {
    if (++doorCut.k >= CUT_FRAMES) endCut();
  }
  return doorCut.on;
}

// проход по собранному кадру, до интерфейса: ctx — главный холст в точках экрана, scale — точка кадра в них
export function cutPass(ctx, main, scale = 1) {
  if (!doorCut.on || !main) return;
  const s = Math.max(1, scale), W = Math.round(main.width / s), H = Math.round(main.height / s), snap = doorCut.snap;
  if (doorCut.phase === 'grab') {                       // прежняя сцена — целиком, как её видели
    snap.width = main.width; snap.height = main.height;
    const g = snap.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(main, 0, 0);
    doorCut.phase = 'switch';
    return;
  }
  if (doorCut.phase === 'switch') { ctx.drawImage(snap, 0, 0); return; }   // сцену сменят на следующем шаге: кадр — прежний
  // перо: ряды прежней сцены стираются от двери к краям; под ними — новая
  const g = snap.getContext('2d'), k = doorCut.k, px = doorCut.px, py = doorCut.py;
  const tips = [];
  for (let y = 0; y < H; y++) {
    const e = Math.floor(strokeReach(y, k, px, py, W, H));
    if (e <= 0) continue;
    g.clearRect((px - e) * s, y * s, 2 * e * s, s);
    if (px - e > 0 || px + e < W) tips.push(y, e);          // ряд ещё пишется: у концов — кончик пера
  }
  ctx.drawImage(snap, 0, 0);
  ctx.fillStyle = BONE; ctx.globalAlpha = 0.3;
  for (let i = 0; i < tips.length; i += 2) {
    const y = tips[i], e = tips[i + 1];
    if (px - e > 0) ctx.fillRect((px - e) * s, y * s, s, s);
    if (px + e < W) ctx.fillRect((px + e - 1) * s, y * s, s, s);
  }
  ctx.globalAlpha = 1;
}
