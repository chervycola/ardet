// ═══════════════════════════════════════
// НАДПИСИ ЭПОХ · кольцо 9: наши дни. Правила записи — epochink.js; логика каждой постройки, образцы и источники — weave/WRITING_2026-12-29.md
// ═══════════════════════════════════════
import { PAINT, write, draw, bars, skin, setType, plate, MARKS as K, own } from './epochkit.js';

export const INK = {
  // паспорт стройки: год заклеен, под ним — маркером
  'now:plain:долгострой с краном': [{ says: ['СДАЧА — IV КВ.', 'КАКОГО ГОДА?'], w: 54, h: 33, rect: [31.6, 101, 46.4, 111], W: 92, grow: 1, flat: true, draw(m, at) { const f = plate(m, at, { x: 0, y: 0, w: 54, h: 33, d: 0.6, line: PAINT.ash, inset: 1, rust: 0, seed: 971 }), o = own(m, PAINT.black), a = { ...PAINT.ash, id: f.id }; draw(m, f, [...K.HOUSE_PLAN, K.TREELET], a, { pen: 'finger', w: 0.34, x: 38.6, y: 12, k: 1.5, n: 0.03, seed: 972 }); bars(m, f, a, { x: 3, y: 29, w: 30, rows: 5, lead: 2, t: 0.6, seed: 973 }); setType(m, f, 'СДАЧА — IV КВ.', o, { face: 'sign', h: 4.6, x: 3, y: 12, fit: 32, n: 0.04 }); const z = own(m, PAINT.white); skin(m, f).bit(20, 7.8, 5.4, 2, 0.05, m.st8(z)); write(m, f, 'КАКОГО ГОДА?', own(m, PAINT.red), { pen: 'finger', h: 4, w: 0.18, x: 3.4, y: 3, fit: 32, rot: 0.07, dance: 0.3, n: 0.08, seed: 974 }); } }],
};
