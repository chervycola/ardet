// ═══════════════════════════════════════
// РИСОВКИ — у кольца свой способ изображать (слово автора 29.12: «т.к. мы загружаемся примерно по локациям, то давай придумывать рисовки. например, для современного
// и недалёкого будущего, видимо, пластик и неоновый стиль»). Мир грузится по местам, и рисовка меняется вместе с местом — на шве (main.js lookHere, render.js R.setLook).
//   Рисовка — файл look_*.js, одна запись (с чего начать — look_blank.js):
//     key      — имя: ?look=имя — эта рисовка на любом кольце;
//     ink      — GLSL с функцией lookInk: что вещь, земля и форма кладут в кадр сцены. Нет её — прежний кадр сцены, без штриха и горизонталей;
//     card     — GLSL с функцией lookCard: то же для карточек (мелочь поля, рисунок лицом к глазу). Нет её — карточка прежняя;
//     patch    — { solid | model | terrain | card: [[было, стало], …] } — точечные замены строк в своей копии шейдера; solidVS, modelVS … — то же в вершинном;
//     passes   — { имя: GLSL } — проходы своей печати: тело шейдера, перед ним встаёт KIT (look_kit.js); свой вершинный шейдер — { vs, fs } целиком;
//     make(K)  — отдаёт { print(F) — напечатать кадр, scene(gl, u, F, S) — свои числа шейдерам сцены, drop() — отдать своё };
//     over     — печатать поверх прежнего оттиска: мир остаётся как был, рисовка берёт только помеченные вещи (S.matter, m.matter) и кладёт их и то, что они бросают вокруг, на готовый лист; пока идёт шов — её нет;
//     light(F) — свой свет: отдаёт только то, что меняет ({ sunDir, amb, sun, … }); page — светел ли лист, 0…1, числом или счётом page(F) (контур живого — ночью по светлому); smooth — гладить ли холст; all — живое тоже рисует она.
//   Тексты render.js не правятся: врезка идёт в копию, и если строка-якорь пропала или их две — ошибка сразу (test/proto3d.mjs).
//   Живое (фигуры, W, кот, птицы, деревья) и места памяти в любой рисовке печатает прежняя рука — HAND, ниже.
// Кольцо без рисовки печатается прежними программами: ни одной точки разницы.
// ═══════════════════════════════════════
import { makeKit, told, SCENE, BY_HAND } from './look_kit.js';
// ввоз, место в списке и имя в RING_LOOK — под строкой своего кольца: рисовки пишут врозь, и сводятся они без спора
import BLANK from './look_blank.js';
import MATTER from './look_matter.js';                                                              // вещество эпохи на ключевых вещах — у любого кольца
// 1 · три огня
// 2 · портики и сады
// 3 · свет и сад
// 4 · два очага
// 5 · мелкий шрифт
// 6 · пар и тени
// 7 · век катастроф
// 8 · неон
import NEON from './look_neon.js';
import TUBE from './look_tube.js';
// 9 · сейчас
import { CATALOG, BLACK_PLASTIC } from './look_plastic.js';
// за огнём — пробы: сейчас там распад, и рисовки туда не зовут
import { LAYERS, SCAN_LOOK } from './look_soon.js';

const ALL = [
  BLANK, MATTER,
  // 1 · три огня
  // 2 · портики и сады
  // 3 · свет и сад
  // 4 · два очага
  // 5 · мелкий шрифт
  // 6 · пар и тени
  // 7 · век катастроф
  // 8 · неон
  NEON, TUBE,
  // 9 · сейчас
  CATALOG, BLACK_PLASTIC,
  // за огнём
  LAYERS, SCAN_LOOK,
];
export const LOOKS = Object.fromEntries(ALL.map(L => [L.key, L]));
// чья рисовка у кольца: 0 — городок (вне времени: гравюра и есть его рука), 1–9 — эпохи. За огнём рисовок нет — там распад
export const RING_LOOK = {
  // 1 · три огня
  // 2 · портики и сады
  // 3 · свет и сад
  // 4 · два очага
  // 5 · мелкий шрифт
  // 6 · пар и тени
  // 7 · век катастроф
  // 8 · неон
  8: 'neon',
  // 9 · сейчас
  9: 'plastic',
};
// q — что просят (main.js ?look=): '1' — вещество эпохи на ключевых вещах, гравюра вокруг (слово автора 29.12); 'all' — у колец 8 и 9 своя рисовка всего кадра; имя — эта на любом кольце; прочее — прежний мир
export const lookOf = (ring, q) => (ring < 0 || ring > 9 ? null : LOOKS[q === '1' ? (ring ? 'matter' : '') : q === 'all' ? RING_LOOK[ring] || (ring ? 'matter' : '') : q] || null);

export function once(src, a, b) { const i = src.indexOf(a); if (i < 0 || src.indexOf(a, i + 1) >= 0) throw new Error('рисовка: врезка не нашлась или не одна — ' + a.trim().slice(0, 70)); return src.slice(0, i) + b + src.slice(i + a.length); }

// ── ВРЕЗКА ── места в шейдерах сцены (render.js), где вещь уже посчитана, но ещё не отдана кадру. Показуха и проступание остаются общими: краски рисовки они не трогают
const HEAD = '//INK\n', POT_CODE = '      o.g = mix(o.g, 0.0, rk * 0.6);\n';
export const HOOKS = {
  solid: s => once(once(once(s, 'void main() {\n  bool rear', HEAD + 'void main() {\n  bool rear'), '  if (uStroke > 0.5) o = bstroke(o, n, l, sh, code);', '  o = lookInk(o, n, lum, l, sh, code, uObj);'), POT_CODE, ''),
  model: s => {
    const a = s.indexOf('  // показуха: неподвижный взгляд'), b = s.indexOf('\n}\n// Проступание', a); if (a < 0 || b < 0) throw new Error('рисовка: у форм не нашлась показуха');
    const pot = once(s.slice(a, b), POT_CODE, '');
    return once(once(once(s, 'void shade() {', HEAD + 'void shade() {'),
      '  if (uHatch < 0.5) { o = vec4(lum, code, id, uKeep > 0.5 ? 0.75 : 1.0); return; }', '  {\n  o = lookInk(vec4(lum, code, id, 1.0), n, TONE, l, 1.0, code, -1.0); if (uKeep > 0.5) o.a = 0.75;\n' + pot + '\n  return;\n  }'),
      '    if (uKeep > 0.5) o.a = 0.25 + 0.5 * o.a;\n    return;\n  }\n  // выдержка', '    o = lookInk(o, n, TONE, uAmb + greySky(vW, n) + uSun * sunOn(ndl), shadowAt(vW + n * 0.8), code, code < 0.04 ? -3.0 : -2.0);\n    return;\n  }\n  // выдержка');
  },
  terrain: s => once(once(s, 'void main() {\n  if (inHole', '#define vBurn vec4(vB)\n' + HEAD + 'void main() {\n  if (inHole'), '  o = vec4(lum, code, 0.0, code > 0.5 ? 0.0 : 1.0);\n}',
    '#ifdef NIGHT_ROAD\n  ROAD = road;\n#endif\n  o = lookInk(vec4(lum, code, 0.0, code > 0.5 ? 0.0 : 1.0), n, tone, uAmb + greySky(vW, n) + uSun * direct, sh, code, -2.0);\n}'),
  card: s => once(once(s, 'void main() {\n  vec4 t', HEAD + 'void main() {\n  vec4 t'), '  o = vec4(smoothstep(0.10, 0.85, lum * vLight), code, 0.0, code > 0.5 ? 0.0 : 1.0);\n}', '  o = lookCard(vec4(smoothstep(0.10, 0.85, lum * vLight), code, 0.0, code > 0.5 ? 0.0 : 1.0), lum, vLight, code);\n}'),
};
// ── ПРЕЖНЯЯ РУКА ── живое (m.alive) и места памяти (S.memory) идут мимо рисовки: те же шейдеры сцены, только точка помечена краской на сотую в сторону (оттиску она та же), и тот же оттиск — поверх
// напечатанного, по одним помеченным точкам. Рисовка узнаёт их словом byHand (look_kit.js) — чтобы не светили, не обводились и не ловили блик
const MARK = `
vec4 handMark(vec4 o) {
  int k = int(o.g * 255.0 + 0.5);
  o.g = float(k < 2 ? 24 : k == 51 || k == 102 || k == 117 || k == 204 ? k + 3 : k == 255 ? 252 : k) / 255.0;                  // растр 0 → 24; НОЧЬ, КОСТЬ, своя светлая и КИНОВАРЬ — на три выше; свеча — общая: огонь светит всем
  return o;
}
`;
const byHand = (s, head) => once(s, 'void main() {\n' + head, MARK + 'void mainWas() {\n' + head) + '\nvoid main() { mainWas(); o = handMark(o); }';
export const HAND = {
  solid: s => byHand(s, '  bool rear'), model: s => byHand(s, '  float sift'),
  sky: s => HAND.post(s.replace('#version 300 es\n', '#version 300 es\n#define SKY_BONE\n')),     // то же на светлом листе: контур против неба — ночью (ветка неба костью)
  // оттиск: точки чужой рисовки — мимо; носитель кольца сдвигает точку (строка, блок) — но не на чужую
  post: s => once(once(s, 'void main() {\n  ivec2 mx = ivec2(uRes) - 1;\n', BY_HAND + 'void main() {\n  if (!byHand(texelFetch(uScene, ivec2(gl_FragCoord.xy), 0))) discard;\n  ivec2 mx = ivec2(uRes) - 1;\n'),
    '  vec4 s = texelFetch(uScene, p, 0);\n', '  vec4 s = texelFetch(uScene, p, 0);\n  if (!byHand(s)) { p = ivec2(gl_FragCoord.xy); s = texelFetch(uScene, p, 0); }\n'),
};
// тексты сцены с этой рисовкой: { solid, model, terrain, card } — чего нет, то прежнее
export function sources(SRC, L) {
  const out = {}, put = (k, ink) => { out[k] = HOOKS[k](SRC[k.toUpperCase() + '_FS']).replace(HEAD, () => SCENE + ink + '\n'); };
  if (L.ink) for (const k of L.over ? ['solid', 'model'] : ['solid', 'model', 'terrain']) put(k, L.ink); if (L.card) put('card', L.card);
  for (const [k, list] of Object.entries(L.patch || {})) if (!/VS$/.test(k)) for (const [a, b] of list) { if (!out[k]) throw new Error(`рисовка ${L.key}: замена строк в прежнем шейдере — ${k}`); out[k] = once(out[k], a, b); }
  return out;
}

// вершинный шейдер — прежний; рисовке, что гнёт саму вещь (пластик в пожаре), — его копия с заменами (patch.solidVS)
export const vertexOf = (SRC, L, k) => ((L.patch || {})[k + 'VS'] || []).reduce((s, [a, b]) => once(s, a, b), SRC[k.toUpperCase() + '_VS']);

// собрать рисовку для рисовальщика R. tools — render.js: { program(vs, fs), SRC — тексты шейдеров, shadowMatrices, hand(F, куда, светел ли лист) — прежняя рука поверх }
export function weaveLook(R, L, tools) {
  const { program, SRC, shadowMatrices } = tools, gl = R.gl, src = sources(SRC, L), K = makeKit(R, L, tools), one = L.make(K), P = {}; let at0 = null;                                  // когда кончился шов
  const prog = k => P[k] || (src[k] ? (P[k] = told(`рисовка ${L.key} · ${k}`, src[k], () => program(vertexOf(SRC, L, k), src[k]))) : null);
  return { L, K,
    prog,                                                                                            // программа сцены: 'terrain', 'solid', 'model', 'card'; null — прежняя
    mine: L.over ? q => !!q.matter && !q.memory && !q.alive : q => !q.memory && (!!L.all || !q.alive),                                                   // моя ли вещь: память — никогда, живое — если просила (all)
    // свет: свой или прежний. Своё светило — и своя карта теней; место луны и солнца на небе — всегда настоящее
    light(F) {
      if (L.over) return { ...F, was: F, now: F.now || {}, orb: F.orb || F.sunDir };                   // свет и штрих — общие с миром
      const G = { ...F, hatch: false, lines: false, ...(L.light ? L.light(F) : null), was: F, now: F.now || {}, orb: F.orb || F.sunDir };   // штрих и горизонтали — прежней руки; ей их вернёт was
      if (G.sunDir !== F.sunDir) { const m = shadowMatrices(G.sunDir, [F.eye[0] + F.fwd[0] * 420, F.eye[1] - 21, F.eye[2] + F.fwd[2] * 420], 900, 7000); G.shadowMat = m.mat; G.shadowVP = m.VP; } return G; },
    // числа шейдеру сцены: S — постройка (своя на каждую), null — раз на программу
    feed(pr, F, S = null) {
      const u = pr.u;
      if (S) { const [x, z, r] = S.at || [0, 0, 0]; gl.uniform1f(u.uObj, 0); gl.uniform1f(u.uMatter, S.matter || 0); gl.uniform4f(u.uPart, x, z, Math.sin(r), Math.cos(r)); }
      else { K.now(u, F); gl.uniform3fv(u.uLookR, F.right); gl.uniform3fv(u.uLookU, F.up); gl.uniform3fv(u.uLookF, F.fwd); gl.uniform1f(u.uObj, -1); gl.uniform1f(u.uAlive, 0); }
      if (one.scene) one.scene(gl, u, F, S);
    },
    print: L.over ? F => { const t = (F.tick || 0) / 60, torn = K.torn(F); if (torn >= 1) { at0 = t; return; } const back = at0 === null || t < at0 ? 1 : Math.min(1, (t - at0) / 1.4), show = Math.min(back, 1 - torn); if (back >= 1) at0 = null; const seen = new Set(); for (const q of [...R.solids, ...R.models.values()]) if (q.on && q.n && q.matter && !q.memory) { seen.add(q.matter); if (q.matter < 3) seen.add(1).add(2); } if (seen.size) one.print({ ...F, show, seen }); } : F => one.print(F),
    *warm() { for (const k of ['terrain', 'solid', 'model', 'card']) if (src[k] && !P[k]) { prog(k); yield k; } yield* K.warm(); },   // собрать загодя: по одной программе за шаг
    sleep() { K.sleep(); if (one.drop) one.drop(); },                                                // не печатает: буферы — долой, программы ждут
    drop() { K.drop(); if (one.drop) one.drop(); for (const k of Object.keys(P)) { gl.deleteProgram(P[k].p); delete P[k]; } } };
}
// полка рисовок у рисовальщика: какая печатает и что собрано загодя. Программы — у двух последних (назад через шов — без сборки), буферы — только у той, что печатает
export function lookBook(R, tools) {
  const shelf = new Map(); let now = null;
  const take = L => { const q = shelf.get(L.key) || weaveLook(R, L, tools); shelf.delete(L.key); shelf.set(L.key, q); return q; };
  return {
    get now() { return now; }, of: take,
    // печатает L (null — прежний мир). Та же — ничего не меняется
    set(L) {
      if ((now ? now.L : null) === (L || null)) return now;
      if (now) now.sleep(); now = L ? take(L) : null;
      for (const [k, q] of shelf) if (shelf.size > 2 && q !== now) { q.drop(); shelf.delete(k); }
      return now;
    },
    *warm(L) { if (L) { yield* take(L).warm(); if (L.over) return; yield* tools.handWarm(typeof L.page === 'function' ? ['post', 'sky'] : [L.page > 0.5 ? 'sky' : 'post']); } },
    resize() { for (const q of shelf.values()) q.sleep(); },
  };
}
