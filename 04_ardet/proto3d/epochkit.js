// ═══════════════════════════════════════
// НАДПИСИ ЭПОХ · общее для колец: чем рисовать и мелкие помощники (правила записи — epochink.js)
// ═══════════════════════════════════════
import { PAINT, write, draw, paper, skin, rnd, rule } from './ink.js';
import { setType, typeWidth } from './type.js';
import { C } from './mesh.js';
export { C };
export { PAINT, write, draw, fill, paper, bars, skin, rnd, rule, frame, turned, bend, walk, soft } from './ink.js';
export { setType, stack, typeWidth } from './type.js';
export { plate, board, plaque, banner, stamp, neon, standing, tearOff, slab } from './signs.js';
export * as MARKS from './marks.js';
// краска, что видна на этой стене: на светлой — тёмная, на тёмной — светлая
export const seen = (q, dark = PAINT.black, light = PAINT.white) => (q.lum > 0.4 ? dark : light);
// рез: на светлом камне главная черта — тень борозды, на тёмном — свежая крошка; вторая идёт рядом. at.lum ставит wallhand.js; у бумаги и досок его нет — считаются тёмными, если не сказано light
const groove = (m, at, light = at.lum > 0.4) => { const id = m.id(); return light ? { o: { ...PAINT.black, id }, dark: PAINT.white } : { o: { ...PAINT.white, id }, dark: PAINT.black }; };
export const trace = (m, at, lines, { light, ...q }) => { const g = groove(m, at, light); return draw(m, at, lines, g.o, { pen: 'scratch', w: 0.24, n: 0.06, dark: g.dark, ...q }); };
// краска со своим номером грани: ночью буква видна контуром, как всё в мире. Без номера (id стены или листа) контура нет — так кладут пыль и мелкий текст
export const own = (m, p) => ({ ...p, id: m.id() });
// резьба набором: дно тёмное, нижняя кромка на свету. fill — остатки краски на дне
export const cut = (m, at, text, { fill = PAINT.black, ...q }) => { const id = m.id(); return setType(m, at, text, { ...fill, id }, { face: 'roman', way: 'cut', lit: { ...PAINT.white, id }, n: 0.05, align: 'c', ...q }); };
// резы ножом или остриём: светлая крошка и тень борозды — видно и на светлом, и на тёмном
export const nick = (m, at, text, { light, ...q }) => { const g = groove(m, at, light); return write(m, at, text, g.o, { pen: 'scratch', w: 0.17, n: 0.06, gap: 1.35, dance: 0.15, size: 0.04, over: 0.1, dark: g.dark, ...q }); };
export const runes = (m, at, text, q) => nick(m, at, text, { forms: RUNIC, gap: 1.35, space: 2.6, ...q });
// столбец знаков сверху вниз: x — ось, top — верх
export const column = (m, at, text, o, { x, top, h, gap = 0.14, face = 'kanji', seed = 1, wob = 0, n = 0.05 }) => { const R = rnd(seed); [...text].forEach((ch, i) => { const k = h * (1 + (R() - 0.5) * wob); setType(m, at, ch, o, { face, h: k, x: x + (R() - 0.5) * wob * h, y: top - h * (1 + i * (1 + gap)) + (h - k) / 2, align: 'c', n }); }); };
// выглаженное поле под строку: резчик готовил камень. Печатается сплошной костью, без узора кольца — буквы читаются с дороги; край — рваный или ровный
export const dressed = (m, at, x, y, w, h, { seed = 1, torn = 0, n = 0.05, tone = 1, code = C.BONE } = {}) => { const o = { tone, code, emis: 0, id: m.id() }; if (torn) paper(m, at, { x, y, w, h, seed, torn, n, o }); else m.quad(at(x, y, n), at(x + w, y, n), at(x + w, y + h, n), at(x, y + h, n), o); return o; };
// лист на гвозде: поверхность, чернила, киноварь
export const leaf = (m, at, { nails = 1, o = PAINT.paper, ...q }) => { const id = m.id(), S = paper(m, at, { torn: 0.12, n: 0.08, ...q, o: { ...o, id } }), K = skin(m, S), A = m.st8({ ...PAINT.soot, id }); if (nails) for (const u of nails > 1 ? [0.8, q.w - 0.8] : [q.w / 2]) K.dot(u, q.h - 0.55, 0.17, 0.04, A, 6); return { S, id, o: { ...PAINT.black, id }, red: { ...PAINT.red, id }, ash: { ...PAINT.ash, id } }; };
// скоропись: строки столбцом, как пишут от руки. rows — [строка, сдвиг вправо]; k — рост заглавной
export const pen = (m, s, rows, { x, y, h, lead = 1.9, w = 0, face = 'script', o = s.o, skew = 0 }) => { const W = Math.max(...rows.map(r => typeWidth(r, face, h))), k = w && W > w ? w / W : 1; rows.forEach((r, i) => setType(m, s.S, r, o, { face, h: h * k, x: x + i * h * 0.18, y: y - i * h * k * lead, n: 0.03, skew })); };
// сжать буквы в ширину
export const narrow = (at, k) => (u, v, n) => at(u * k, v, n);
// титло или черта сокращения над буквами
export const titlo = (m, at, o, x0, x1, y, t = 0.2) => rule(m, at, o, x0, y, x1, y, t, 0.06);
// ── руны ── короткие (Мейсхау, Берген) и точечные; знаки — как в Юникоде, прописи — по прорисовкам. Рост 6
const R_ = { 'ᛁ': [[0, 0, 0, 6]], 'ᚮ': [[1.2, 0, 1.2, 6], [1.2, 4.7, 0, 3.8], [1.2, 3.4, 0, 2.5]], 'ᚱ': [[0, 0, 0, 6], [0, 6, 1.9, 4.8, 0, 3.3, 2, 0]], 'ᛌ': [[0.2, 6, 0.2, 3.2]], 'ᛆ': [[1.2, 0, 1.2, 6], [1.2, 3.6, 0, 2.7]], 'ᛚ': [[0, 0, 0, 6], [0, 6, 1.6, 4.6]], 'ᚠ': [[0, 0, 0, 6], [0, 3.8, 1.4, 5.8], [0, 2.2, 2.2, 5.4]], 'ᛒ': [[0, 0, 0, 6], [0, 6, 1.7, 4.7, 0, 3.2, 1.8, 1.6, 0, 0]], 'ᚢ': [[0, 0, 0, 6, 1.9, 4.2, 1.9, 0]],
  'ᛐ': [[1.3, 0, 1.3, 6], [1.3, 6, 0, 4.9]], 'ᚿ': [[0.2, 0, 0.2, 6], [0.2, 3.6, 1.4, 2.7]], 'ᚵ': [[0, 0, 0, 6], [0, 2.8, 1.9, 5.6], [1.2, 2.6, 1.5, 2.6]], 'ᛂ': [[0.5, 0, 0.5, 6], [0.1, 3, 0.9, 3]], 'ᚦ': [[0, 0, 0, 6], [0, 4.8, 1.7, 3.4, 0, 1.8]], 'ᚴ': [[0, 0, 0, 6], [0, 2.8, 1.9, 5.6]], 'ᛅ': [[1.1, 0, 1.1, 6], [0, 2.5, 2.2, 3.7]], 'ᚼ': [[1.2, 0, 1.2, 6], [0, 4.2, 2.4, 1.8], [0, 1.8, 2.4, 4.2]], 'ᛦ': [[1.4, 6, 1.4, 0], [1.4, 2.6, 0, 0], [1.4, 2.6, 2.8, 0]], 'ᛘ': [[1.4, 0, 1.4, 6], [1.4, 3.4, 0, 6], [1.4, 3.4, 2.8, 6]],
  'ᛋ': [[0, 6, 0, 2.6, 1.7, 4.2, 1.7, 0]], 'ᛏ': [[1.5, 0, 1.5, 6], [0, 4.6, 1.5, 6, 3, 4.6]], 'ᚾ': [[1.1, 0, 1.1, 6], [0, 3.7, 2.2, 2.5]], '᛫': [[0.1, 3, 0.4, 3]], '·': [[0.1, 3, 0.4, 3]], '᛬': [[0.1, 4, 0.4, 4], [0.1, 2, 0.4, 2]], '÷': [[0, 3, 1.4, 3], [0.7, 4.2, 0.72, 4.5], [0.7, 1.5, 0.72, 1.8]] };
export const RUNIC = R_;
// ── письмо своего времени ── те же буквы, другие черты: Ϲ и Є полумесяцем, Ω без углов — римское и византийское; лямбда уголком и гамма клином — Афины до Перикла
const LUN = { E: [[2.8, 5.2, 1.8, 6, 0.7, 5.2, 0.2, 3, 0.7, 0.8, 1.8, 0, 2.8, 0.8], [0.2, 3, 2.2, 3]], S: [[2.8, 5.2, 1.8, 6, 0.7, 5.2, 0.2, 3, 0.7, 0.8, 1.8, 0, 2.8, 0.8]], W: [[0.2, 5.4, 0, 1.6, 0.8, 0, 1.8, 1, 1.9, 4, 2, 1, 3, 0, 3.8, 1.6, 3.6, 5.4]] };
export const LUNATE = { Ε: LUN.E, Σ: LUN.S, Ω: LUN.W, C: LUN.S };
export const ATTIC = { Λ: [[0.3, 6, 0.3, 0, 2.3, 0.9]], Γ: [[0, 0, 1.5, 6, 3, 0]], Σ: [[2.6, 6, 0.4, 4.4, 2.6, 1.6, 0.4, 0]], Ρ: [[0, 0, 0, 6, 2.4, 4.7, 0, 3.3]], Ε: [[0.4, 6, 0.4, 0], [0.4, 6, 3, 5.2], [0.4, 3.6, 2.6, 2.8], [0.4, 1.2, 3, 0.4]] };
