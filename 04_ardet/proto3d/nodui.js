// ═══════════════════════════════════════
// ВЕКИ НА СТЕКЛЕ — кого клонит в сон у вещи (roadkit.js NOD; первая — way3_sheep.js). Не печатью, а поверх неё: веки печати (wake) снимают с вещей вещество, как на шве, — дерево на глазах становилось бы
//   штрихом, едва веко дрогнуло. Лежат сразу над холстом, под всем, что написано. v — насколько сомкнуты: 0 — глаза открыты и ничего на странице нет, 1 — темно. Края — дугой, уголки глаз смыкаются первыми
// ═══════════════════════════════════════
// дуги: [верхнее веко у переносицы, у уголков, нижнее у переносицы, у уголков] — в сотых долях высоты
export const lidArcs = v => { const up = -18 + 76 * v, low = 118 - 62 * v; return [up, up + 18, low, low - 18]; };
export function makeNodUi(canvas) {
  let el = null, was = 0;
  return v => {
    v = Math.round(Math.max(0, Math.min(1, v || 0)) * 250) / 250; if (v === was) return; was = v;
    if (!el) { if (!canvas || !canvas.after || typeof document === 'undefined') return; el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden'; canvas.after(el); }
    const [a, b, c, d] = lidArcs(v), f = q => q.toFixed(1); el.style.display = v > 0 ? 'block' : 'none';
    el.innerHTML = v > 0 ? `<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" shape-rendering="crispEdges"><path fill="#0D0B0A" d="M0 -5H100V${f(b)}Q50 ${f(2 * a - b)} 0 ${f(b)}ZM0 105H100V${f(d)}Q50 ${f(2 * c - d)} 0 ${f(d)}Z"/></svg>` : '';
  };
}
