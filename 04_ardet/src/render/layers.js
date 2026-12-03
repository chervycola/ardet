// ═══════════════════════════════════════
// RENDER LAYERS — composited canvas stack
// ═══════════════════════════════════════
import { scaler } from './scaler.js';

// Layer order (bottom to top):
//   bg    → terrain, sky (cached, redrawn rarely)
//   world → locations, NPCs, player, lore items
//   light → additive lighting
//   fx    → particles, glitch, screen moss, cracks
//   ui    → HUD, popups, menus (screen coords, no camera)
//   post  → color grading, vignette, CRT

const LAYER_NAMES = ['bg', 'world', 'light', 'fx', 'ui', 'post'];

export const layers = {
  _layers: {},
  main: null,   // final composited canvas
  mainCtx: null,
  // проба плавного хода (?smooth, main.js): доля точки игры, на которую начало кадра отстоит от
  // целого, — собранный мир сдвигается на неё точками экрана; интерфейс стоит. null — без сдвига
  sub: null,

  init(mainCanvas) {
    this.main = mainCanvas;
    this.mainCtx = scaler.applyToCanvas(mainCanvas);

    // CSS: холст — ровно в точках экрана (render/scaler.js fit): покрывает окно, не растянут
    this.sizeCss();
    mainCanvas.style.imageRendering = 'pixelated';

    for (const name of LAYER_NAMES) {
      this._layers[name] = scaler.createLayer();
    }
  },

  sizeCss() {
    this.main.style.width = scaler.cssW + 'px';
    this.main.style.height = scaler.cssH + 'px';
    this.main.style.objectFit = '';
  },

  // Get a layer's context for drawing
  ctx(name) {
    return this._layers[name]?.ctx;
  },

  // Get a layer's canvas (for compositing)
  canvas(name) {
    return this._layers[name]?.canvas;
  },

  // Clear a specific layer
  clear(name) {
    const l = this._layers[name];
    if (!l) return;
    l.ctx.save();
    l.ctx.setTransform(1, 0, 0, 1, 0, 0);
    l.ctx.clearRect(0, 0, l.canvas.width, l.canvas.height);
    l.ctx.restore();
  },

  // Clear all layers
  clearAll() {
    for (const name of LAYER_NAMES) this.clear(name);
  },

  // Composite all layers onto main canvas
  composite() {
    const ctx = this.mainCtx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.main.width, this.main.height);

    // bg + world: normal blending
    ctx.drawImage(this.canvas('bg'), 0, 0);
    ctx.drawImage(this.canvas('world'), 0, 0);

    // light: multiply or screen blend
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(this.canvas('light'), 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // fx: additive
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.canvas('fx'), 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // полосы ленты: мир из прошлого поверх кадра — до печати, яда и интерфейса (render/feedPanels.js)
    if (this.feedPass) this.feedPass(ctx, this.main);

    // вторая краска: красная форма поверх отпечатанного кадра, до интерфейса
    if (this.inkPass) this.inkPass(ctx, this.main);

    // пробуждение: мир собирается, как цифра после сбоя (render/wakefx.js) — до интерфейса
    if (this.wakePass) this.wakePass(ctx, this.main);

    // ?smooth: мир — на долю точки, точками экрана; у края остаётся полоска несдвинутого (уже полточки)
    if (this.sub) {
      const dx = -Math.round(this.sub.x * scaler.scale), dy = -Math.round(this.sub.y * scaler.scale);
      if (dx || dy) ctx.drawImage(this.main, dx, dy);
    }

    // склейка по двери (render/doorCut.js): снимок прежней сцены стирается штрихами — под интерфейсом
    if (this.doorPass) this.doorPass(ctx, this.main);

    // ui: normal, on top
    ctx.drawImage(this.canvas('ui'), 0, 0);

    // post: final pass (color grading, vignette)
    ctx.drawImage(this.canvas('post'), 0, 0);

    ctx.restore();
  },

  // Resize all layers (call after scaler.recalc)
  resize() {
    scaler.applyToCanvas(this.main);
    this.sizeCss();

    for (const name of LAYER_NAMES) {
      const l = this._layers[name];
      l.canvas.width = scaler.physW;
      l.canvas.height = scaler.physH;
      l.ctx.setTransform(scaler.scale, 0, 0, scaler.scale, 0, 0);
      l.ctx.imageSmoothingEnabled = false;
    }
  },
};

// Resize handler
window.addEventListener('resize', () => {
  scaler.recalc();
  layers.resize();
});
