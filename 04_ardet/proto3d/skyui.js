// ═══════════════════════════════════════
// СЛОВА В КРАСНЫЙ ПОЛДЕНЬ — мир на минуту перестаёт быть текстом (канон, world_cells.js red-noon): буквы — точками, строки на месте. Слова не стираются: каждая строка
// помнит себя и возвращается. Всё, что мир напишет за эту минуту, — тоже точками. Меню (Esc) не трогаем: выйти можно всегда.
// ═══════════════════════════════════════
import { smear } from './weather.js';
let watch = null; const kept = new Map();
const each = (root, f) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) f(w.currentNode); };
const hide = n => { const s = n.nodeValue; if (!s) return; const d = smear(s); if (d === s) return; kept.set(n, [s, d]); n.nodeValue = d; };
export function blind(root, on) {
  if (!root || !!on === !!watch) return;
  if (on) {
    each(root, hide); root.classList.add('noon');
    watch = new MutationObserver(L => { for (const r of L) if (r.type === 'characterData') hide(r.target); else for (const n of r.addedNodes) if (n.nodeType === 3) hide(n); else if (n.nodeType === 1) each(n, hide); });
    watch.observe(root, { subtree: true, childList: true, characterData: true }); return;
  }
  watch.disconnect(); watch = null; for (const [n, [s, d]] of kept) if (n.isConnected && n.nodeValue === d) n.nodeValue = s; kept.clear(); root.classList.remove('noon');
}
