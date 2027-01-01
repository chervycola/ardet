// ═══════════════════════════════════════
// СЛОВА В КРАСНЫЙ ПОЛДЕНЬ — мир на две минуты перестаёт быть текстом (канон, world_cells.js red-noon). Буквы уходят по одной, вразнобой, вместе с красным: «КР·СН·Й П·ЛД·НЬ»;
// на их местах — точки. Слова не стираются: каждая строка помнит себя, и буквы возвращаются на свои места так же, по одной. У буквы свой жребий, и он не меняется: ушедшая раньше вернётся
// позже. Строки стоят, где стояли: точка с узкими пробелами по бокам занимает столько же, сколько буква (мера — шрифтом самой строки, остаток переходит на следующую), — лист в руках не перевёрстывается,
// и по месту понятно, что за кнопка. Всё, что мир напишет за это время, теряет буквы вместе со всеми. Меню и строку клавиш, которую позвали клавишей Esc (data-plain), не трогаем: выйти можно всегда.
// ═══════════════════════════════════════
import { smear } from './weather.js';
export const EVERY = 0.34;                                 // не чаще трёх раз в секунду: слова тают, а не мигают
const THIN = '\u202F', WIDE = THIN + '·' + THIN, NARROW = '·' + THIN;                                     // прописной — пробел с двух сторон, строчной — с одной (мерено по шрифтам игры: строка гуляет не больше чем на десятую)
// жребий буквы: место в строке и сама строка
const lot = (i, z) => { const n = Math.sin(i * 12.9898 + z * 78.233) * 43758.5453; return n - Math.floor(n); };
// строка без доли k своих букв: 0 — целая, 1 — одни точки; caps — на листе она набрана прописными; g — мера букв этой строки: of(буква) — её ширина вместе с разрядкой
export function thin(s, k, caps = false, g = null) {
  if (!(k > 0)) return s; let z = s.length; for (let i = 0; i < s.length; i++) z = (z * 31 + s.charCodeAt(i)) % 9973;
  if (g) { let owe = 0; const dot = g.of('·'), gap = Math.max(0.5, g.of(THIN)); return s.replace(/[\p{L}\p{N}]/gu, (c, i) => { if (!(k >= 1 || lot(i, z) < k)) return c; owe += g.of(caps ? c.toUpperCase() : c) - dot; const n = Math.max(0, Math.floor(owe / gap)); owe -= n * gap; return THIN.repeat(n >> 1) + '·' + THIN.repeat(n - (n >> 1)); }); }
  return s.replace(/[\p{L}\p{N}]/gu, (c, i) => (k >= 1 || lot(i, z) < k ? (caps || (c !== c.toLowerCase()) ? WIDE : NARROW) : c));
}
// мера букв — тем же шрифтом на холсте; шрифт строки узнают раз
let pen = null; const gauges = new Map();
function gaugeOf(n) {
  try { const s = getComputedStyle(n.parentElement), f = [s.fontStyle, s.fontWeight, s.fontSize, s.fontFamily].join(' '), ls = parseFloat(s.letterSpacing) || 0, key = f + '|' + ls; if (gauges.has(key)) return gauges.get(key); pen ||= document.createElement('canvas').getContext('2d');
    const W = new Map(), g = { of: c => { let v = W.get(c); if (v === undefined) { pen.font = f; W.set(c, v = pen.measureText(c).width + ls); } return v; } }; gauges.set(key, g.of('·') > 0 ? g : null); return gauges.get(key); } catch (e) { return null; }
}
const plain = n => { for (let e = n.parentElement; e; e = e.parentElement) if (e.dataset && e.dataset.plain !== undefined) return true; return false; };

let watch = null, share = 0, at = 0, ebb = 0; const kept = new Map();                                              // узел → [строка целиком, что показано, прописными ли, мера букв]
const each = (root, f) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) f(w.currentNode); };
const capsOf = n => { try { return getComputedStyle(n.parentElement).textTransform === 'uppercase'; } catch (e) { return false; } };
const show = n => { const q = kept.get(n), d = plain(n) ? q[0] : thin(q[0], share, q[2], q[3]); if (d === q[1]) return; q[1] = d; if (n.nodeValue !== d) n.nodeValue = d; };
// узел написан: своё же не считается, а новое слово становится тем, что вернётся
const take = n => { const s = n.nodeValue, q = kept.get(n); if (q && q[1] === s) return; if (!s || smear(s) === s) { kept.delete(n); return; } kept.set(n, [s, s, capsOf(n), gaugeOf(n)]); show(n); };
// root — страница мира; k — сколько букв уже нет, 0…1; t — часы, секунды; red — и бумага в руках уже красная (class noon); с листа краска сходит три секунды (class noonebb)
export function blind(root, k, t = 0, red = false) {
  if (!root || (!(k > 0) && !watch)) return;
  if (red !== root.classList.contains('noon')) { root.classList.toggle('noon', red); root.classList.toggle('noonebb', !red); ebb = t; }
  if (root.classList.contains('noonebb') && !(t >= ebb && t - ebb < 3.2)) root.classList.remove('noonebb');
  if (!(k > 0)) { watch.disconnect(); watch = null; share = 0; for (const [n, [s, d]] of kept) if (n.nodeValue === d) n.nodeValue = s; kept.clear(); gauges.clear(); root.classList.remove('noon'); root.classList.remove('noonebb'); root.removeAttribute?.('aria-busy'); return; }      // строку за это время сменили — она новая и есть
  if (!watch) {
    share = k; at = t; root.setAttribute?.('aria-busy', 'true');                                          // чтецу с экрана каждую ушедшую букву не объявляют
    watch = new MutationObserver(L => { for (const r of L) if (r.type === 'characterData') take(r.target); else for (const n of r.addedNodes) if (n.nodeType === 3) take(n); else if (n.nodeType === 1) each(n, take); });
    each(root, take); watch.observe(root, { subtree: true, childList: true, characterData: true }); return;
  }
  if (k === share || (t >= at && t - at < EVERY)) return; share = k; at = t; for (const n of kept.keys()) show(n);
}
