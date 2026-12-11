// ═══════════════════════════════════════
// ЛИСТ РИСУНКОВ — вещи мира рисуются своими же функциями из игры на общий холст (по полкам),
// холст уходит в объём одной картинкой. После рисования лист читается один раз: у каждой вещи
// находится тесная рамка рисунка (пустые поля отбрасываются), по ней ставится карточка.
// ═══════════════════════════════════════

// раскладка по полкам: вещи по убыванию высоты, слева направо; PAD — поле между рисунками
export function shelfPack(items, size, PAD = 3) {
  const order = items.map((it, i) => i).sort((a, b) => items[b].h - items[a].h || items[b].w - items[a].w);
  const pages = [];
  let page = 0, x = PAD, y = PAD, rowH = 0;
  const slots = new Array(items.length);
  for (const i of order) {
    const w = Math.ceil(items[i].w), h = Math.ceil(items[i].h);
    if (w + PAD * 2 > size || h + PAD * 2 > size) { slots[i] = null; continue; }   // не влезает вовсе
    if (x + w + PAD > size) { x = PAD; y += rowH + PAD; rowH = 0; }
    if (y + h + PAD > size) { page++; x = PAD; y = PAD; rowH = 0; }
    slots[i] = { page, x, y, w, h };
    pages[page] = true;
    x += w + PAD; rowH = Math.max(rowH, h);
  }
  return { slots, pages: pages.length };
}

// тесная рамка непрозрачного в ячейке листа: [x0, y0, x1, y1] включительно, либо null — пусто
export function tightBox(data, W, sx, sy, sw, sh, minA = 24) {
  let x0 = sw, y0 = sh, x1 = -1, y1 = -1;
  for (let y = 0; y < sh; y++) {
    const row = ((sy + y) * W + sx) * 4 + 3;
    for (let x = 0; x < sw; x++) {
      if (data[row + x * 4] >= minA) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : [x0, y0, x1, y1];
}

// things: [{ x0, y0, w, h, draw(ctx) }] — рамка в точках мира и рисунок в координатах мира
// → { canvases, cards: [{ thing, page, u0, v0, u1, v1 (в точках листа), wx0, wy0, w, h (тесная рамка в мире) }], failed }
export function buildAtlas(things, setCtx, size = 2048) {
  const items = things.map(T => ({ w: Math.ceil(T.w), h: Math.ceil(T.h) }));
  const { slots, pages } = shelfPack(items, size);
  const canvases = [], ctxs = [];
  for (let p = 0; p < pages; p++) {
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.imageSmoothingEnabled = false;
    canvases.push(cv); ctxs.push(c);
  }
  const failed = [];
  things.forEach((T, i) => {
    const s = slots[i]; if (!s) { failed.push([T.kind + ' ' + (T.id || T.name), 'не влезает в лист']); return; }
    const c = ctxs[s.page], ox = Math.floor(T.x0), oy = Math.floor(T.y0);
    c.save();
    c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
    c.translate(s.x - ox, s.y - oy);
    setCtx(c);
    try { T.draw(c); } catch (e) { failed.push([T.kind + ' ' + (T.id || T.name), String(e && e.message || e).split('\n')[0]]); }
    c.restore();
  });
  const cards = [];
  const datas = ctxs.map(c => c.getImageData(0, 0, size, size).data);
  things.forEach((T, i) => {
    const s = slots[i]; if (!s) return;
    const tb = tightBox(datas[s.page], size, s.x, s.y, s.w, s.h);
    if (!tb) return;
    const ox = Math.floor(T.x0), oy = Math.floor(T.y0);
    cards.push({
      thing: T, page: s.page, slot: s,
      u0: s.x + tb[0], v0: s.y + tb[1], u1: s.x + tb[2] + 1, v1: s.y + tb[3] + 1,
      wx0: ox + tb[0], wy0: oy + tb[1], w: tb[2] - tb[0] + 1, h: tb[3] - tb[1] + 1,
    });
  });
  return { canvases, cards, failed, size, datas };
}
