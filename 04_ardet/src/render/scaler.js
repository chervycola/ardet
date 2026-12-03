// ═══════════════════════════════════════
// SCALER — integer-scale pixel-perfect rendering
// Кадр подстраивается под окно (слово автора 3.12): масштаб целый, точка игры —
// ровно s×s точек экрана; кадр покрывает окно целиком, а его логический размер
// делается под окно шире, уже или ниже 640×360. Холст в CSS — ровно в точках
// экрана, ничего не растягивается.
// ═══════════════════════════════════════
// Base game resolution — all game logic works in these coords.
// Higher = more detail per sprite, more visible world.
const BASE_W = 640;
const BASE_H = 360;

// Чистая подгонка: окно sw×sh в CSS-точках при плотности dpr → масштаб и размеры кадра.
//   за столом — целый масштаб, ближайший (по отношению) к среднему между подгонкой по тесной
//     стороне окна и подгонкой по площади: окно 16:9 получает ровно 640×360, окно пониже теряет
//     в высоте, широкое — высоту держит и прибавляет в ширину;
//   на телефоне (узкое окно или палец и низкое окно) — точка крупнее, ≈230 точек игры по короткой
//     стороне, как ни держи: мелкое пальцем не выцелить
const nearest = x => { const lo = Math.max(1, Math.floor(x)); return x <= Math.sqrt(lo * (lo + 1)) ? lo : lo + 1; };
export function fit(sw, sh, dpr = 1, coarse = false) {
  dpr = dpr > 0 ? dpr : 1;
  const dw = Math.max(1, Math.round(sw * dpr)), dh = Math.max(1, Math.round(sh * dpr));
  let s;
  if (sw <= 768 || (coarse && sh <= 768)) {
    const short = Math.min(dw, dh), long = Math.max(dw, dh);
    s = Math.max(1, Math.floor(Math.min(short / 230, long / 130)));
  } else {
    s = nearest(Math.sqrt(Math.sqrt(dw * dh / (BASE_W * BASE_H)) * Math.min(dw / BASE_W, dh / BASE_H)));
  }
  const vw = Math.ceil(dw / s), vh = Math.ceil(dh / s);
  return { scale: s, vw, vh, physW: vw * s, physH: vh * s, cssW: vw * s / dpr, cssH: vh * s / dpr };
}

export const scaler = {
  // Logical game resolution (what the game "thinks" the screen is)
  vw: BASE_W,
  vh: BASE_H,
  // Pixel scale factor (1 game pixel = N screen pixels)
  scale: 1,
  // Physical canvas dimensions
  physW: BASE_W,
  physH: BASE_H,
  // Размер холста в CSS-точках: точка холста — ровно точка экрана
  cssW: BASE_W,
  cssH: BASE_H,
  // Offset for centering (if letterboxing needed)
  offsetX: 0,
  offsetY: 0,

  recalc() {
    let coarse = false;
    try { coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { /* без matchMedia — стол */ }
    const f = fit(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, coarse);
    this.vw = f.vw; this.vh = f.vh; this.scale = f.scale;
    this.physW = f.physW; this.physH = f.physH; this.cssW = f.cssW; this.cssH = f.cssH;
    this.offsetX = 0; this.offsetY = 0;
  },

  // Apply to a canvas element
  applyToCanvas(canvas) {
    canvas.width = this.physW;
    canvas.height = this.physH;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    return ctx;
  },

  // Create an offscreen canvas at logical resolution
  createLayer() {
    const c = document.createElement('canvas');
    c.width = this.physW;
    c.height = this.physH;
    const ctx = c.getContext('2d');
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  },

  // Screen CSS coords → game world coords (for clicks)
  screenToGame(screenX, screenY, camX, camY) {
    const rect = document.getElementById('game').getBoundingClientRect();
    const gx = (screenX - rect.left) * (this.vw / rect.width) + camX;
    const gy = (screenY - rect.top) * (this.vh / rect.height) + camY;
    return { x: gx, y: gy };
  },
};

// Init on load + resize
scaler.recalc();
window.addEventListener('resize', () => scaler.recalc());
