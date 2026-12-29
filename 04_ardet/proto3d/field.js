// ═══════════════════════════════════════
// ВЕЩИ КОЛЕЦ ОБЪЁМОМ — места вне городка, стоящие карточками: теперь формой.
// Оси формы: x — вправо, y — вверх, z — к смотрящему. tk — шаги мира, 60 в секунду.
// ═══════════════════════════════════════
import { TOWN_INK } from './townink.js';
import { C } from './mesh.js';
import { fireStatic, fireLive, fireSparks } from './models.js';
import { PAINT, write, paper, bars, skin, rnd, rule, frame } from './ink.js';
import { setType, stack } from './type.js';
import { stamp } from './signs.js';

const hh = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const TAU = Math.PI * 2;

const BONE = { tone: 0.95, code: 0, emis: 0 }, BONE_D = { tone: 0.72, code: 0, emis: 0 }, ASH = { tone: 0.5, code: 0, emis: 0 };
const NIGHT = { tone: 0.04, code: 0, emis: 0 }, DARK = { tone: 0.12, code: 0, emis: 0 };
const RED_S = { tone: 1, code: C.CINNABAR, emis: 0 };
const CANDLE = { tone: 1, code: C.CANDLE, emis: 0 };
const WOOD = { tone: 0.2, code: 0, emis: 0 }, STONE = { tone: 0.36, code: 0, emis: 0 }, SOOT = { tone: 0.09, code: 0, emis: 0 };
const STEEL = { tone: 0.46, code: 0, emis: 0 }, IRON = { tone: 0.28, code: 0, emis: 0 };
const RUST = { tone: 0.32, code: 0, emis: 0 };
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });

// ── ЖЕРТВЕННЫЙ КОСТЁР: обёртка fireStatic + fireLive для BUILDS ──
export function buildCampfire(m, g) { fireStatic(m, g); return m; }
export function liveCampfire(m, tk, E, g, mem) {
  fireLive(m, m, tk, [E.x || 0, 20, E.z || 100]);
}

// ── ТРАНСПАРАНТ: два столба, верёвки, полотнище между ними; буквы на ткани ──
export function buildBanner(m, g) {
  const H = 52, W2 = 110, PW = 2.4, PD = 2.4;
  for (const sx of [-1, 1]) {
    const px = sx * W2;
    m.box(px - PW, 0, -PD, px + PW, H, PD, T(0.2));
    m.box(px - PW - 0.4, H, -PD - 0.4, px + PW + 0.4, H + 1.4, PD + 0.4, T(0.3));
    for (let y = 8; y < H; y += 12) m.box(px - PW - 0.3, y, -PD - 0.3, px + PW + 0.3, y + 0.6, PD + 0.3, T(0.14));
  }
  // полотнище: плоская полоса между столбами, чуть провисает
  const TY = 36, TH = 18, id = m.id();
  for (let col = -W2 + PW + 1; col < W2 - PW; col += 3) {
    const u = (col + W2) / (2 * W2);
    const sag = 2.6 * Math.sin(Math.PI * u);
    const tone = 0.2 + hh(col, 1, 3) * 0.05;                                       // брезент — тёмный, как в рисунке
    m.quad([col, TY + TH - sag, 0.1], [col + 3, TY + TH - sag, 0.1], [col + 3, TY - sag, 0.1], [col, TY - sag, 0.1], T(tone, { id }));
    m.quad([col + 3, TY + TH - sag, -0.1], [col, TY + TH - sag, -0.1], [col, TY - sag, -0.1], [col + 3, TY - sag, -0.1], T(tone * 0.85, { id }));
  }
  // верёвка: от столба к столбу вверху полотна
  m.tube([[-W2 + PW, TY + TH + 0.5, 0], [-W2 * 0.5, TY + TH - 0.8, 0], [0, TY + TH - 1.4, 0], [W2 * 0.5, TY + TH - 0.8, 0], [W2 - PW, TY + TH + 0.5, 0]], 0.35, 3, T(0.14));
  TOWN_INK.banner(m, { TY, sag: x => 2.6 * Math.sin(Math.PI * (x + W2) / (2 * W2)) });
  return m;
}

// ── ПИЦЦЕРИЯ «ВАВИЛОН»: кирпичное одноэтажное здание с дверью и зевом печи ──
export function buildPizzeria(m, g) {
  const X0 = -55, X1 = 55, D = 44, WH = 42;
  m.box(X0, 0, -D, X1, 3, 0, T(0.3));
  const WALL = T(0.6);
  const door = { x0: -8, x1: 8, y0: 3, y1: 22, depth: 1.5, back: T(0.04) };
  const oven = { x0: 20, x1: 36, y0: 7, y1: 17, depth: 2, back: { ...CANDLE } };
  const wl = { x0: -40, x1: -26, y0: 14, y1: 26, depth: 0.8, back: T(0.1), mx: [-33], my: [20] };
  const wr = { x0: 40, x1: 52, y0: 14, y1: 26, depth: 0.8, back: T(0.1), mx: [46], my: [20] };
  // фасад
  const faceF = (m, a, b) => {
    const holes = [door, oven, wl, wr].map(h => ({ ...h, x0: h.x0 + (b + a) / 2, x1: h.x1 + (b + a) / 2 }));
    // простая стена без wall() — чтобы не делать импорт
    m.box(a, 3, 0, b, WH, 0.8, WALL);
    for (const h of holes) {
      m.box(h.x0, h.y0, -h.depth, h.x1, h.y1, 0, { ...(h.back || T(0.04)) });
    }
  };
  m.box(X0, 3, -D, X1, WH, 0, { ...WALL, skip: 'f' });
  m.box(X0, 3, 0, X1, WH, 0.8, WALL);
  // дверь
  m.box(-8, 3, -1.5, 8, 22, 0, T(0.04));
  m.box(-8.6, 22, 0, 8.6, 23, 1.0, T(0.82));
  // печь
  m.box(20, 7, -2, 36, 17, 0, { ...CANDLE });
  m.box(19.4, 17, 0, 36.6, 18, 1.0, T(0.3));
  // окна
  for (const [x0, x1] of [[-40, -26], [40, 52]]) {
    m.box(x0, 14, -0.8, x1, 26, 0, T(0.1));
    m.box(x0 - 0.6, 26, 0, x1 + 0.6, 27, 1.0, T(0.82));
  }
  // крыша
  m.box(X0 - 1.5, WH, -D - 1.5, X1 + 1.5, WH + 2, 1.5, T(0.24));
  // вывеска ВАВИЛОН: щит над дверью
  m.box(-28, 28, 0.9, 28, 38, 1.4, T(0.86));
  const lid = m.id();
  for (let k = 0; k < 7; k++) {
    const x = -22 + k * 6.8, y = 30, w = 3.2, h = 5.4;
    if (k === 0) m.quad([x, y, 1.46], [x + w, y, 1.46], [x + w, y + h, 1.46], [x, y + h, 1.46], { ...RED_S, id: lid });
    else m.quad([x, y, 1.46], [x + w, y, 1.46], [x + w, y + h, 1.46], [x, y + h, 1.46], T(0.14, { id: lid }));
  }
  // мёртвые буквы — искорки
  for (let k = 1; k < 7; k++) if (hh(k, 9, 3) < 0.4) m.quad([-22 + k * 6.8 + 1, 31, 1.5], [-22 + k * 6.8 + 2, 31, 1.5], [-22 + k * 6.8 + 2, 32, 1.5], [-22 + k * 6.8 + 1, 32, 1.5], T(0.9));
  // козырёк над дверью
  m.box(-14, 23, 0, 14, 24, 7, T(0.3));
  return m;
}

// ── КЛАДБИЩЕ МАШИН: пресс, куча раздавленных кубов, рольганг ──
export function buildJunkyard(m, g) {
  // рама пресса
  m.box(-20, 0, -16, 20, 56, 16, { ...T(0.3), skip: 'f' });
  m.box(-20, 0, 16, 20, 4, 17, T(0.4));
  // направляющие
  for (const sx of [-1, 1]) {
    m.box(sx * 16, 4, -15, sx * 16 + sx * 2, 56, 15, T(0.26));
    m.box(sx * 18, 56, -15.5, sx * 18 + sx * 2, 58, 15.5, T(0.4));
  }
  // штоки
  for (const x of [-12, 12]) m.box(x - 1.5, 24, -1.5, x + 1.5, 54, 1.5, T(0.6));
  // траверса
  m.box(-16, 20, -14, 16, 24, 14, T(0.42));
  // воронка под прессом
  m.box(-14, 0, -12, 14, 4, 12, T(0.14));
  // рольганг — валы на раме
  const rid = m.id();
  for (let k = 0; k < 8; k++) {
    const z = 18 + k * 5;
    m.tube([[-12, 4, z], [12, 4, z]], 1.2, 6, T(0.4, { id: rid }));
  }
  m.box(-13, 0, 17, -11, 4.5, 56, T(0.2));
  m.box(11, 0, 17, 13, 4.5, 56, T(0.2));
  // куб на рольганге
  m.box(-5, 4, 36, 5, 14, 46, T(0.52));
  // кучи раздавленных кубов справа
  for (let k = 0; k < 6; k++) {
    const x = 26 + hh(k, 1, 5) * 20, z = -8 + hh(k, 2, 5) * 24, h = 4 + hh(k, 3, 5) * 10, w = 6 + hh(k, 4, 5) * 4;
    m.box(x - w, 0, z - w, x + w, h, z + w, T(0.2 + hh(k, 5, 5) * 0.4));
  }
  // кран
  m.box(-3, 56, -3, 3, 72, 3, T(0.3));
  m.box(-24, 70, -2, 24, 72, 2, T(0.36));
  return m;
}

// ── ОБРУШЕННЫЙ МОСТ: две опоры, обломки пролёта, канат над провалом ──
export function buildOverpass(m, g) {
  const W = 44, D = 24, PH = 32;
  // левая опора — целая
  m.box(-W, 0, -D, -W + 8, PH, D, T(0.5));
  m.box(-W - 1, PH, -D - 1, -W + 9, PH + 2, D + 1, T(0.6));
  // пролёт слева: настил до провала
  m.box(-W + 8, PH - 2, -D, -6, PH, D, T(0.4));
  // балки под настилом
  for (const z of [-D + 4, 0, D - 4]) m.box(-W + 8, PH - 6, z - 1, -6, PH - 2, z + 1, T(0.26));
  // правая опора — частично обрушена
  m.box(W - 8, 0, -D, W, PH * 0.7, D, T(0.44));
  for (let k = 0; k < 5; k++) {
    const y = PH * 0.7 + hh(k, 1, 3) * 4, x = W - 7 + hh(k, 2, 3) * 6, z = -D + hh(k, 3, 3) * 2 * D;
    m.tube([[x, y, z], [x + hh(k, 4, 3) * 3, y + 2 + hh(k, 5, 3) * 5, z]], 0.4, 3, T(0.2));
  }
  // пролёт справа: упавший кусок — наклонён вниз
  for (let k = 0; k < 4; k++) {
    const x0 = 6 + k * 6, y0 = PH - 4 - k * 5, x1 = x0 + 7, y1 = y0 - 4;
    m.box(x0, y1, -D + 2, x1, y0, D - 2, T(0.3 + hh(k, 7, 3) * 0.2));
  }
  // обломки на земле
  for (let k = 0; k < 8; k++) {
    const x = -4 + hh(k, 1, 7) * 36, z = -D + 2 + hh(k, 2, 7) * (2 * D - 4), w = 2 + hh(k, 3, 7) * 4, h = 1 + hh(k, 4, 7) * 3;
    m.box(x - w, 0, z - w * 0.6, x + w, h, z + w * 0.6, T(0.22 + hh(k, 5, 7) * 0.2));
  }
  // отбойники на целом пролёте
  m.box(-W + 8, PH, -D, -6, PH + 3, -D + 1.5, T(0.3));
  m.box(-W + 8, PH, D - 1.5, -6, PH + 3, D, T(0.3));
  // канат через провал
  m.tube([[-7, PH + 1, 0], [-2, PH - 1, 0], [4, PH - 3, 0], [10, PH - 6, 0], [18, PH * 0.7 - 1, 0]], 0.3, 3, T(0.14));
  return m;
}

// ── УПАВШИЙ БИЛБОРД: щит лежит лицом вверх, подломленные ноги ──
export function buildBillboard(m, g) {
  // щит лежит почти плоско, чуть приподнят у дальнего края
  const SW = 48, SH = 30, TH = 1.2;
  m.box(-SW, 1.5, -SH, SW, 1.5 + TH, SH, T(0.4));
  m.box(-SW + 0.5, 1.5 + TH, -SH + 0.5, SW - 0.5, 1.5 + TH + 0.1, SH - 0.5, T(0.14));
  // рёбра щита
  for (const z of [-SH + 1, 0, SH - 1]) m.box(-SW + 1, 0.5, z - 0.5, SW - 1, 1.5, z + 0.5, T(0.3));
  // подломленные двутавры
  m.box(-SW + 10, 0, SH, -SW + 12, 14, SH + 2, T(0.26));
  m.tube([[-SW + 11, 14, SH + 1], [-SW + 14, 18, SH + 3], [-SW + 18, 16, SH + 5]], 1.2, 4, T(0.22));
  m.box(SW - 12, 0, SH, SW - 10, 8, SH + 2, T(0.26));
  m.tube([[SW - 11, 8, SH + 1], [SW - 8, 11, SH + 2], [SW - 5, 7, SH + 4]], 1.0, 4, T(0.22));
  // решётка упавшего мостка перед щитом
  const gid = m.id();
  for (let k = 0; k < 12; k++) {
    const x = -SW + 4 + k * 8, z = -SH - 3;
    m.box(x, 0, z, x + 0.6, 4 + hh(k, 1, 3) * 3, z + 0.6, T(0.18, { id: gid }));
  }
  for (const y of [2, 5]) m.box(-SW + 4, y, -SH - 3, SW - 4, y + 0.5, -SH - 2.4, T(0.2, { id: gid }));
  // принты-обезьяны — мелкие прямоугольники на жести
  const pid = m.id();
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    if (hh(r, c, 11) < 0.15) continue;
    const x = -36 + c * 14 + hh(r, c, 1) * 4, z = -18 + r * 10 + hh(r, c, 3) * 3;
    m.quad([x, 1.5 + TH + 0.12, z], [x + 5, 1.5 + TH + 0.12, z], [x + 5, 1.5 + TH + 0.12, z + 6], [x, 1.5 + TH + 0.12, z + 6], T(0.8, { id: pid }));
  }
  return m;
}

// ── СТЕНА АФИШ: бетонная плита, слои афиш, пять свечей ──
export function buildPosterwall(m, g) {
  const W = 32, H = 42, D = 3;
  // плита
  m.box(-W, 0, -D, W, H, D, T(0.52));
  m.box(-W - 0.5, H, -D - 0.5, W + 0.5, H + 1, D + 0.5, T(0.4));
  // арматура сверху справа — обломан
  for (let k = 0; k < 4; k++) {
    const x = W - 8 + k * 2.5;
    m.tube([[x, H, 0], [x + hh(k, 1, 3) * 1.5, H + 3 + hh(k, 2, 3) * 4, hh(k, 3, 3) - 0.5]], 0.3, 3, T(0.18));
  }
  // ── слои ── нижние обуглены, верхние выцвели (looks.js posterwall): обрывки прежних сезонов, на них — строки, которых уже не прочесть
  const wall = m.id(), at = (u, v, n) => [u, v, D + n], ink = PAINT.black, sheet = (q, k) => { const id = m.id(), S = paper(m, at, { torn: 0.35, seed: 90 + k, n: 0.1 + k * 0.05, o: { ...PAINT.paper, id }, ...q }); return { S, id, o: { ...ink, id }, big: { ...ink, id: m.id() } }; };
  for (let k = 0; k < 16; k++) { const w = 7 + 9 * hh(k, 3, 5), h = 6 + 11 * hh(k, 4, 5), x = -W + 1 + hh(k, 1, 5) * (2 * W - w - 2), y = 2 + hh(k, 2, 5) * (H - h - 3), low = y < 9, id = m.id(), S = paper(m, at, { x, y, w, h, seed: 40 + k, torn: 1.3, rot: (hh(k, 6, 5) - 0.5) * 0.12, n: 0.02 + k * 0.004, miss: ['ne', 'se', 'nw', 'sw'][k % 4], part: 0.35, o: { ...(low ? PAINT.burnt : PAINT.old), id } }); if (!low) bars(m, S, { ...PAINT.ash, id }, { x: 1.2, y: h - 2.4, w: w - 2.4, rows: Math.floor((h - 3.4) / 1.3), lead: 1.3, t: 0.5, seed: k }); }
  // пропавшая экспедиция: листок типографии, деревянный набор
  { const q = sheet({ x: -31, y: 21.4, w: 14, h: 19.4, rot: 0.012 }, 1); frame(m, q.S, q.o, 0.7, 0.7, 12.6, 18, 0.22); const y = stack(m, q.S, q.big, { x: 1.5, y: 17.8, w: 11 }, [['ПРОПАЛА', 'fat', 2.6, { fit: true }], ['ЭКСПЕДИЦИЯ', 'poster', 3.6, { fit: true, gap: 0.7 }], ['129', 'fat', 3.2, { gap: 0.4 }], ['ЧЕЛОВЕК', 'book', 1.3, { gap: 0.9 }]]); rule(m, q.S, q.o, 2, y + 0.4, 12, y + 0.4, 0.16); stack(m, q.S, q.o, { x: 1.5, y: y - 0.2, w: 11 }, [['НАГРАДА', 'poster', 1.7, { fit: true, gap: 0.3 }], ['ЗА СВЕДЕНИЯ', 'book', 1.1]]); }
  // лекция; ниже — мелом, поперёк — печать
  { const q = sheet({ x: -15.6, y: 24.4, w: 12.4, h: 15.6, rot: -0.02 }, 2); stack(m, q.S, q.big, { x: 1.2, y: 14, w: 10 }, [['лекция:', 'book', 1.3, { gap: 1.1 }], ['«так', 'fat', 2.3, { align: 'l', gap: 0.5 }], ['говорил…»', 'fat', 2.3, { fit: true, gap: 1 }]]); rule(m, q.S, q.o, 1.4, 5.6, 11, 5.6, 0.14); bars(m, q.S, q.o, { x: 1.6, y: 4.6, w: 5, rows: 3, seed: 4 }); stamp(m, q.S, ['получено.', 'ответ не требуется'], { x: 1, y: 4.2, w: 8.4, h: 2.4, rot: 0.07, o: PAINT.ash }); write(m, q.S, 'бог умер', { ...PAINT.red, id: m.id() }, { pen: 'chalk', h: 1.9, w: 0.15, x: 2.2, y: 1, slant: 0.18, dance: 0.6, n: 0.05, seed: 51 }); }
  // две цитаты, отпечатаны канцелярией; под каждой — пометка о проверке
  const quote = (q, rows, who, note, k) => { const a = sheet(q, k), y = stack(m, a.S, a.o, { x: 1, y: q.h - 1.2, w: q.w - 2, gap: 0.5 }, rows.map(s => [s, 'book', 1.15, { align: 'l' }])); stack(m, a.S, a.o, { x: 1, y: y - 0.3, w: q.w - 2 }, [[who, 'book', 1, { align: 'r', skew: 0.2 }]]); write(m, a.S, note, { ...PAINT.red, id: a.id }, { pen: 'finger', h: 0.95, w: 0.13, x: 1.1, y: 0.9, fit: q.w - 2.2, slant: 0.22, dance: 0.35, n: 0.05, seed: 60 + k }); };
  quote({ x: -1.6, y: 28.6, w: 14.6, h: 11.4, rot: 0.02 }, ['«я не согласен с вами,', 'но отдам жизнь', 'за ваше право', 'это говорить»'], '— вольтер', 'сверено: холл, 1906', 3);
  quote({ x: 14.6, y: 27.4, w: 16.2, h: 11.4, rot: -0.015 }, ['«безумие — повторять', 'одно и то же, ожидая', 'другого результата»'], '— эйнштейн', 'в делах не значится. ходит с 1980-х', 4);
  // ── пять афиш, помеченных свечой ── дата, место, число: ровно, без украшений; воск оплыл прямо на бумагу
  [['28.11.1942', 'Coconut Grove', 'Бостон', '492'], ['20.02.2003', 'The Station', 'Род-Айленд', '100'], ['05.12.2009', '«Хромая лошадь»', 'Пермь', '156'], ['27.01.2013', 'Kiss', 'Санта-Мария', '242'], ['30.10.2015', 'Colectiv', 'Бухарест', '64']].forEach(([day, club, town, dead], k) => {
    const X = -30.4 + k * 12.4, q = sheet({ x: X, y: 5.4, w: 11, h: 14.6, rot: (hh(k, 8, 2) - 0.5) * 0.03, torn: 0.25 }, 6 + k); stack(m, q.S, q.o, { x: 1, y: 13.3, w: 9 }, [[day, 'poster', 1.7, { fit: true, gap: 1 }], [club, 'book', 1.25, { gap: 0.55 }], [town, 'book', 1.05, { gap: 1.1 }]]); stack(m, q.S, q.big, { x: 1, y: 6.6, w: 9 }, [[dead, 'fat', 2.9, { gap: 0.6 }]]); stack(m, q.S, q.o, { x: 1, y: 3, w: 9 }, [['погибших', 'book', 1.05]]);
    const K = skin(m, q.S), A = m.st8({ ...PAINT.white, id: m.id() }), R = rnd(700 + k); for (let i = 0; i < 5; i++) { const x = 8 + i * 0.5 + R() * 0.3, y0 = 1.9 + 0.5 * R(), l = 1.2 + 2 * R(); K.strip([[x, y0], [x + 0.05, y0 - l * 0.6], [x, y0 - l]], t => [0.24 - 0.08 * t, 0.24 - 0.08 * t], 0.06, A); K.dot(x, y0 - l, 0.27, 0.06, A, 6, 1.4); }                                         // воск
    const z = D + 2.2, x = X + 5.5, h = 3 + hh(k, 7, 3) * 1.4, id = m.id(); m.tube([[x, 0, z], [x, h, z]], 0.62, 7, T(0.95, { id })); m.quad([x - 0.34, h + 0.4, z], [x + 0.34, h + 0.4, z], [x, h + 2, z], [x, h + 2, z], { ...CANDLE, id });
  });
  write(m, at, 'пожарный выход был заперт снаружи.', { ...PAINT.black, id: m.id() }, { pen: 'finger', h: 1.55, w: 0.13, x: -14.6, y: 22.6, fit: 30, slant: 0.18, dance: 0.5, n: 0.9, seed: 71 });
  write(m, at, 'везде. всегда.', { ...PAINT.black, id: m.id() }, { pen: 'finger', h: 1.55, w: 0.13, x: 17.4, y: 22.4, slant: 0.18, dance: 0.5, n: 0.9, seed: 72 });
  // внизу, под афишами памяти, мелом, казённым почерком; вверху, над цитатами, — трафарет канцелярии
  write(m, at, 'поверх не клеить', { ...PAINT.white, id: m.id() }, { pen: 'chalk', h: 1.5, w: 0.15, x: 12.6, y: 1.4, fit: 12, dance: 0.1, crumb: 0.1, n: 0.9, seed: 73 });
  setType(m, at, 'ЦИТАТА ИЗЫМАЕТСЯ ПО МЕРЕ ПРОВЕРКИ', { ...PAINT.black, id: m.id() }, { face: 'poster', h: 1.35, x: 15, y: 40.25, align: 'c', fit: 31, n: 0.9, bridge: { ...T(0.52), id: wall } });
  return m;
}

// ── ШКОЛЬНЫЙ АВТОБУС: корпус с окнами, облезлая краска, рупор на крыше ──
export function buildBus(m, g) {
  const L = 36, W = 10, H = 18, GH = 4;
  // рама
  m.box(-L, 0, -W, L, GH, W, T(0.18));
  // колёса — цилиндры
  for (const [x, z] of [[-L + 6, W], [-L + 6, -W], [L - 6, W], [L - 6, -W]]) {
    m.push().move(x, 2.5, z).rotX(Math.PI / 2);
    m.lathe([[2.5, -1.5], [2.5, 1.5]], 8, { cap: 'ud', ...T(0.1) });
    m.pop();
  }
  // кузов: борта, крыша, зад, капот
  const BDY = T(0.72);
  m.box(-L, GH, -W, L, H, -W + 0.8, BDY);
  m.box(-L, GH, W - 0.8, L, H, W, BDY);
  m.box(-L, GH, -W, -L + 0.8, H, W, BDY);
  m.box(L - 8, GH, -W, L, H - 4, W, T(0.5));
  // крыша с рёбрами
  const rid = m.id();
  for (let k = 0; k < 8; k++) {
    const x = -L + 4 + k * (2 * L - 16) / 7;
    m.box(x - 0.4, H, -W + 0.5, x + 0.4, H + 0.6, W - 0.5, T(0.6, { id: rid }));
  }
  m.box(-L, H, -W, L - 8, H + 0.6, W, T(0.56));
  // окна — проёмы по борту
  const wid = m.id();
  for (let k = 0; k < 6; k++) {
    const x = -L + 4 + k * 9.5;
    for (const z of [-W + 0.1, W - 0.9]) m.box(x, GH + 6, z, x + 6, H - 2, z + 0.8, T(0.04, { id: wid }));
  }
  // чёрные полосы по борту
  for (const z of [-W + 0.82, W - 0.02]) {
    m.quad([-L + 1, GH + 2, z], [L - 9, GH + 2, z], [L - 9, GH + 3.5, z], [-L + 1, GH + 3.5, z], T(0.08));
    m.quad([-L + 1, H - 3, z], [L - 9, H - 3, z], [L - 9, H - 1.5, z], [-L + 1, H - 1.5, z], T(0.08));
  }
  // ржавчина по низу бортов
  const ruid = m.id();
  for (let k = 0; k < 14; k++) {
    const x = -L + 2 + k * 5, z = k & 1 ? W - 0.01 : -W + 0.81, h = 2 + hh(k, 1, 3) * 3;
    m.quad([x, GH, z], [x + 3, GH, z], [x + 3, GH + h, z], [x, GH + h, z], T(0.32, { id: ruid }));
  }
  // рупор на крыше
  m.box(16, H + 0.6, -1, 18, H + 0.6 + 2.5, 1, T(0.3));
  m.tube([[18, H + 2.4, 0], [22, H + 3.2, 0]], u => 0.6 + u * 1.4, 5, T(0.56));
  return m;
}

// ── СТЕНА ГРАФФИТИ ── слои — по осмотру (looks.js): «СИСТЕМА МЕРТВА» красным, под ней проступает реклама; «МЫ СВОБОДНЫ» белым, под ним — другая; «ARDET» чёрным поверх всего,
// а поверх — мох: от слова остаётся первая буква. Меж ними — чужие строки помельче (inscriptions.js graffiti): мелом, маркером и по трафарету. Чем писано — ink.js
export function buildGraffiti(m, g) {
  const W = 28, H = 36, D = 2.5, wall = m.id(), at = (u, v, n) => [u, v, D + n], on = p => ({ ...p, id: wall }), own = p => ({ ...p, id: m.id(), dust: wall });   // on — номером стены, без контура; own — своим: ночью буква видна линией
  m.box(-W, 0, -D, W, H, D, T(0.34, { skip: 'f' })); m.quad([-W, 0, D], [W, 0, D], [W, H, D], [-W, H, D], T(0.34, { id: wall }));      // бетон сырой: на нём видно и мел, и копоть
  for (let k = 0; k < 6; k++) { const x = W - 12 + k * 3; m.box(x, H - hh(k, 1, 3) * 4, -D + 0.5, x + 2, H, D - 0.5, T(0.4)); }      // скол вверху
  // старая реклама: белый прямоугольник, закрашенный и выцветший, строка набором
  const ad = (x, y, w, h, s, hh0, seed) => { paper(m, at, { x, y, w, h, seed, torn: 0.5, n: 0.03, o: on({ ...PAINT.lime, tone: 0.62 }) }); setType(m, at, s, on(PAINT.ash), { face: 'poster', h: hh0, x: x + w / 2, y: y + (h - hh0) / 2, align: 'c', n: 0.05 }); };
  ad(-25, 17.2, 34, 4.6, '...НО СКИДКИ ЖИВЫ.', 2.9, 3); ad(-10, 6.6, 36, 4, '...БЕСПЛАТНАЯ ДОСТАВКА.', 2.4, 5);
  write(m, at, 'СИСТЕМА', own(PAINT.red), { pen: 'spray', h: 6.4, w: 0.17, x: -25.5, y: 27.2, fit: 37, rot: 0.02, slant: 0.08, dance: 0.7, size: 0.07, gap: 1.7, n: 0.08, seed: 11 });
  write(m, at, 'МЕРТВА', own(PAINT.red), { pen: 'spray', h: 6.4, w: 0.17, x: -23, y: 18.8, fit: 31, rot: 0.015, slant: 0.08, dance: 0.7, size: 0.07, gap: 1.7, n: 0.08, seed: 12, drip: 0.8 });
  write(m, at, 'МЫ СВОБОДНЫ', own(PAINT.white), { pen: 'brush', h: 4.6, w: 0.17, x: -25.5, y: 11.6, rot: -0.012, dance: 0.6, size: 0.06, gap: 1.5, n: 0.09, seed: 21 });
  write(m, at, 'ARDET', own(PAINT.black), { pen: 'spray', h: 14, w: 0.12, x: -23.5, y: 3, fit: 47, rot: 0.03, slant: 0.1, dance: 0.4, size: 0.05, gap: 1.4, n: 0.11, seed: 31, drip: 0.9 });
  // мох: гуще всего на последних буквах, первую ещё не тронул
  const K = skin(m, at), R = rnd(77), A = m.st8(on(PAINT.moss)), B = m.st8(on({ ...PAINT.moss, tone: 0.46 })); for (let k = 0; k < 46; k++) { const c = -8 + 34 * R() ** 0.8, y = 1 + 17 * R(), r = (0.8 + 2.4 * R()) * (0.5 + (c + 8) / 40); for (let i = 0; i < 20; i++) { const a = R() * 6.283, d = r * Math.sqrt(R()); K.dot(c + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 0.22 + 0.3 * R(), 0.13 + 0.02 * R(), R() < 0.4 ? B : A, 5); } }
  write(m, at, 'мох помнит', own(PAINT.white), { pen: 'chalk', h: 2.2, w: 0.13, x: 14.6, y: 31.6, fit: 12.4, rot: 0.05, slant: 0.16, dance: 0.6, n: 0.1, seed: 41 });
  write(m, at, 'стены читают тебя', own(PAINT.black), { pen: 'finger', h: 1.7, w: 0.11, x: 11.6, y: 24.2, fit: 15.6, rot: -0.02, slant: 0.2, dance: 0.5, n: 0.1, seed: 42 });
  write(m, at, '.dna → мох', own(PAINT.white), { pen: 'chalk', h: 1.7, w: 0.13, x: 15, y: 27.6, fit: 10.6, rot: -0.02, slant: 0.06, dance: 0.4, n: 0.1, seed: 44 });
  // тыл: фраза трафаретом, под ней — полоса казённой закраски
  { const back = (u, v, n) => [-u, v, -D - n], id = m.id(); setType(m, back, 'О ЧЁМ НЕВОЗМОЖНО ГОВОРИТЬ,', { ...PAINT.white, id }, { face: 'poster', h: 3, x: 0, y: 14.4, align: 'c', fit: 42, n: 0.06, bridge: T(0.34, { id }) }); const K2 = skin(m, back), A2 = m.st8({ ...PAINT.old, id: m.id() }), R2 = rnd(45); for (let i = 0; i < 4; i++) K2.strip([[-20 + R2() * 1.4, 9.2 + i * 0.95], [0, 9.3 + i * 0.95 + (R2() - 0.5) * 0.3], [19 + R2() * 2.4, 9.2 + i * 0.95]], () => [0.55, 0.55], 0.06 + i * 0.002, A2); }
  write(m, at, 'поколения сходятся', own(PAINT.black), { pen: 'chalk', grain: 2, h: 1.7, w: 0.18, x: 10.4, y: 20.4, fit: 16.8, rot: 0.02, slant: 0.1, dance: 0.5, n: 0.1, seed: 43 });
  // баллон на земле
  m.push().move(-W + 4, 0, D + 2).rotZ(Math.PI / 2); m.tube([[0, 0, 0], [4, 0, 0]], 1.1, 5, T(0.3)); m.pop();
  return m;
}

// ── ВЫХОД В ПУСТОШЬ: КПП — будка, шлагбаум, колючка, изоляторы ──
export function buildExit(m, g) {
  // будка
  m.box(-16, 0, -10, 16, 22, 10, T(0.5));
  m.box(-17, 22, -11, 17, 24, 11, T(0.4));
  // окно на фасаде
  m.box(-6, 10, 10, 6, 18, 10.8, T(0.04));
  m.box(-6.6, 18, 10, 6.6, 18.8, 11, T(0.6));
  // дверь сбоку
  m.box(16, 0, -4, 16.8, 16, 4, T(0.08));
  // шлагбаум: столб + перекладина
  m.box(20, 0, -2, 23, 18, 2, T(0.3));
  m.box(23, 15, -0.8, 54, 16.5, 0.8, T(0.82));
  m.box(54, 14.5, -1, 55, 17, 1, T(0.72));
  // штрихи на шлагбауме
  const sid = m.id();
  for (let k = 0; k < 6; k++) m.quad([26 + k * 5, 15.1, 0.82], [28 + k * 5, 15.1, 0.82], [28 + k * 5, 16.4, 0.82], [26 + k * 5, 16.4, 0.82], { ...RED_S, id: sid });
  // столбы с проволокой
  for (const x of [-26, -18]) {
    m.box(x - 0.8, 0, -1, x + 0.8, 28, 1, T(0.26));
    // изоляторы
    for (const y of [20, 24, 28]) m.box(x - 1.4, y, -0.3, x + 1.4, y + 1.2, 0.3, T(0.7));
  }
  // провода оборваны — огрызки
  m.tube([[-26, 20.6, 0], [-22, 20.4, 0], [-18, 20.6, 0]], 0.2, 3, T(0.14));
  m.tube([[-26, 24.6, 0], [-22, 24.3, 0], [-18, 24.6, 0]], 0.2, 3, T(0.14));
  return m;
}

// ── СЛОМАННЫЙ СТОЛБ ЛЭП: бетонный столб, сломан, траверса, провод до земли ──
export function buildPowerline(m, g) {
  // столб: снизу до перелома
  m.box(-1.8, 0, -1.8, 1.8, 36, 1.8, T(0.56));
  // верх: наклонён и сломан
  m.push().move(0, 36, 0).rotZ(0.3);
  m.box(-1.6, 0, -1.6, 1.6, 12, 1.6, T(0.5));
  // траверса
  m.box(-10, 10, -1, 10, 11.5, 1, T(0.4));
  // изоляторы
  for (const x of [-8, 0, 8]) m.box(x - 0.8, 11.5, -0.5, x + 0.8, 13, 0.5, T(0.72));
  m.pop();
  // вагон-трансформатор у основания
  m.box(6, 0, -4, 18, 8, 4, T(0.3));
  m.box(6, 8, -4, 18, 9, 4, T(0.4));
  // провод оборванный — от траверсы к вагону
  const sx = Math.sin(0.3) * 10 - 8, sy = 36 + Math.cos(0.3) * 10 + 11.5;
  m.tube([[sx, sy, 0], [sx - 2, sy - 8, 0], [sx - 4, sy - 16, 0], [10, 10, 0], [12, 4, 0]], 0.25, 3, T(0.14));
  return m;
}

// ── РАКЕТА: потёмкинская ракета, стоит криво; свеча в среднем иллюминаторе ──
export function buildRocket(m, g) {
  const H = 42, R = 5;
  // корпус — цилиндр с конусом
  m.push().rotZ(-0.08);
  m.lathe([[R, 0], [R, H - 10]], 8, { cap: 'd', ...T(0.46) });
  m.lathe([[R, H - 10], [R * 0.8, H - 6], [R * 0.4, H - 2], [0, H]], 8, T(0.34));
  // стабилизаторы
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * TAU;
    m.push().rotY(a);
    m.box(-0.4, 0, R, 0.4, 10, R + 4, T(0.22));
    m.pop();
  }
  // ржавчина полосами
  const rid = m.id();
  for (let k = 0; k < 6; k++) {
    const y = 4 + k * 6, a = hh(k, 1, 3) * TAU;
    const x = Math.cos(a) * (R + 0.1), z = Math.sin(a) * (R + 0.1);
    m.quad([x - 1, y, z], [x + 1, y, z], [x + 1, y + 2, z], [x - 1, y + 2, z], T(0.32, { id: rid }));
  }
  // иллюминаторы
  for (const [k, y] of [[0, 10], [1, 18], [2, 26]]) {
    m.box(-2, y, R + 0.1, 2, y + 4, R + 0.5, T(0.04));
    if (k === 1) m.quad([0, y + 2, R + 0.52], [0.8, y + 2, R + 0.52], [0.8, y + 3, R + 0.52], [0, y + 3, R + 0.52], { ...CANDLE });
  }
  m.pop();
  // тень на земле
  m.quad([-6, 0.1, -6], [6, 0.1, -6], [6, 0.1, 6], [-6, 0.1, 6], T(0.08));
  return m;
}

// ── ТАБЛИЦА ──
export const FIELD_BUILDS = [
  ['campfire', buildCampfire, 1, [0, 0], [[-22, 22, -22, 22], [0, 36, 10]], null, { live: liveCampfire }],
  ['banner', buildBanner, 1.2, [0, 0], [[-110, -106, -3, 3], [106, 110, -3, 3]], [-114, 114, -4, 4]],
  ['pizzeria', buildPizzeria, 1.2, [0, 0], [[-56, 56, -45, 1]], [-58, 58, -46, 2]],
  ['junkyard', buildJunkyard, 1.2, [0, 0], [[-21, 21, -17, 17]], [-22, 22, -18, 58]],
  ['overpass', buildOverpass, 1.2, [0, 0], [[-45, -36, -25, 25], [32, 44, -25, 25]], [-46, 56, -26, 26]],
  ['billboard', buildBillboard, 1, [0, 0], [[-49, 49, -31, 32]], [-50, 50, -34, 34]],
  ['posterwall', buildPosterwall, 1, [0, 0], [[-33, 33, -4, 4]], [-34, 34, -5, 8]],
  ['bus', buildBus, 1, [0, 0], [[-37, 37, -11, 11]], [-38, 38, -12, 12]],
  ['graffiti', buildGraffiti, 1, [0, 0], [[-29, 29, -3, 3]], [-30, 30, -4, 6]],
  ['exit', buildExit, 1, [0, 0], [[-17, 56, -11, 11]], [-27, 56, -12, 12]],
  ['powerline', buildPowerline, 1, [0, 0], [[-2, 19, -5, 5]], [-11, 20, -5, 5]],
  ['rocket', buildRocket, 1, [0, 0], [[0, 0, 6]], [-8, 8, -8, 8]],
];
