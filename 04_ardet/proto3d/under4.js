// ═══════════════════════════════════════
// ИЗНАНКА В ОБЪЁМЕ — этап 5: дно (слово автора 17.12: «Этап 5 дно»; план — weave/UNDERGROUND_3D_2026-12-17.md §3.3, пласт 3,
// и §8, этап 5; канон — weave/UNDERGROUND.md: «Бомбоубежище (U4)», «U4 «бомбоубежище»», «Вечный отбой», «Кольская сверхглубокая»,
// «Забой»; слова — src/content/underside.js, src/world/underside.js, src/world/useActions.js, дословно).
// U4 — ход о двух концах: спуск в подвал завода (век катастроф, равнина) → бетонные ступени → зал убежища: скамьи вдоль стен,
// картотека «ОТЦЫ…» до горизонта → коридор на север, к срезу: линия прошла сквозь убежище, срез стал развилкой — столик с журналом
// учений, противогазный шкаф, чёрная тарелка репродуктора, гермодверь «ВЫХОД» → тамбур → задний торец вагона 89 6 (неон, восток).
// Ритуал «Вечный отбой» (канон): на первом проходе среза за спуск, и то не всегда, репродуктор шипит и объявляет отбой тревоги,
// которой не было; расписался в журнале — навсегда: шипеть перестаёт, гермодверь открыта, снаружи задняя дверь вагона пускает.
// Линия идёт сквозь срез в обе стороны; на север от неё — штреки (канон): Кольская сверхглубокая — буровой цех, устье под
// заваренной крышкой, магнитофон «звуки»; забой — проходка встала, машина упёрлась в породу. Имя машины — из пьесы, а имени
// Беккета и названий пьес в игре нет (слово автора; VOICES.md, SCENE_STAGE): машина стоит без имени и без строки меню, в осмотре —
// график проходки (канон), на борту — краской от руки «сколько делал — столько ошибался» (канон).
// Нов., без слов (план §3.3, §4.6, §4.10, §6; «до текста рановато»):
//  · у устья Кольской неподвижный слышит снизу — второе дно (план: «под убежищем — заваренная скважина Кольской»);
//  · на западном конце линии старая выработка: крепь, клеть в стволе, забой с шахтёром — он видит только то, что освещает его
//    лампа, и разговаривает с забоем; канарейка в клетке — живой датчик: замолкла — шахтёр бросает работу и слушает; доска
//    рекорда — черты мелом, их больше, чем помещается на доске;
//  · картотека уходит на запад дальше, чем светит уголёк; в её конце за стеклом архив — Писец-автомат пишет одну строку, а когда
//    приходит шёпот, перо стоит: источник ниже (план §4.10).
// Оси — как у сцены (X — восток, Y — вверх, Z — юг); начало — в срезе, на оси линии. Чистые части — без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { UNDER_TEXT } from '../src/content/underside.js';
import { MURMURS, JOURNAL_TEXT, DRILL_LINE, OFF_LINE, SIGNED_LOOK } from '../src/world/underside.js';
import { useTexts } from '../src/world/useActions.js';
import { UNDER_FONT } from '../src/render/underside.js';
import { lineStarts, lineTargets } from './way_under.js';                    // обратно на линию — у торца среза
import { ONK, ONK_STATE, ONK_AREAS, onkArea, onkFloor, onkEcho, ONK_WHISPERS, onkTargets, buildOnkalo, MOSS_PACE } from './under6.js';

const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const half = (s, i) => String(s).split('\n\n')[i] || '';

// ── план (единицы сцены: странник — 24 ростом) ──
export const U4 = {
  FLOOR: 6, TOPW: 66,
  CELLAR: { x0: -146, x1: -112, z0: 190, z1: 246, top: 258 },                 // ступени к стальной двери — из зала на юг, наверх
  HALL: { x0: -150, x1: 170, z0: 120, z1: 190, h: 30 },
  AISLE: { x0: -470, x1: -150, z0: 120, z1: 152, h: 26 },                    // картотека уходит на запад, в темноту
  KART: { x0: -462, x1: 92, z: 120, d: 8, h: 22, gap: 32 },                  // ящики вдоль северной стены; против коридора — проход шире коридора
  BENCH: [{ x0: 100, x1: 166, z: 124, s: 1 }, { x0: 100, x1: 166, z: 186, s: -1 }, { x0: 40, x1: 90, z: 186, s: -1 }],
  ARCH: { x0: -498, x1: -470, z0: 120, z1: 152 },                            // архив за стеклом в конце картотеки
  SCRIBE: { x: -488, z: 136 },
  CORR: { x0: -14, x1: 14, z0: 26, z1: 120, h: 26 },
  LINE: { x0: -540, x1: 228, r: 34, cy: 24, c0: -44, c1: 44, half: 28 },     // линия: ось вдоль X; c0…c1 — срез убежища
  CUT: { n: -30, s: 30, h: 52 },                                              // стены среза: север — гермодверь, юг — коридор
  DOOR: { x0: -8, x1: 8, h: 22 },
  TAMB: { x0: -36, x1: 36, z0: -100, z1: -30, h: 28 },
  CAR: { x0: -14, x1: 14, z: -100 },                                          // задний торец вагона — в северной стене тамбура
  KOLA: { x0: -316, x1: -284, room: { x0: -380, x1: -220, z0: -230, z1: -130, h: 40 }, mouth: { x: -300, z: -182, r: 9 }, stool: { x: -276, z: -192 } },
  ZAB: { x0: 132, x1: 164, z1: -26, gantry: -150, face: -258, shield: { z0: -252, z1: -192, r: 13 } },
  MINE: { x0: -660, x1: -540, z0: -14, z1: 14, h: 26, cage: { x0: -612, x1: -588, z0: 14, z1: 38 }, face: { x0: -762, x1: -660, z0: -40, z1: 40, h: 30 } },
  MINER: { x: -754, z: 0 },
  CANARY: { x: -700, y: 21, z: 16 },
  BOARD: { x: -684, z: -18 },
  START_W: { x: -129, z: 252, yaw: 180, pitch: -12 },                         // сошёл из подвала завода: вниз по ступеням, на север
  START_E: { x: 0, z: -90, yaw: 0, pitch: -4 },                               // сошёл задней дверью вагона: в тамбур, к гермодвери
};
// состояние места: signed — расписался в журнале (задняя дверь вагона видна и пускает); open — гермодверь отошла (пол проёма)
export const U4_STATE = { signed: false, open: false };

// пол под ногами: высота или null — там порода, стена, мебель, устье, шахтёр; open — гермодверь отошла. От стен — по два шага:
// ближе глаз (передняя плоскость кадра — 2) заглядывает за стену
export function u4Floor(X, Z, open = U4_STATE.open) {
  const { FLOOR: F, TOPW, CELLAR: Ce, HALL: H, AISLE: A, KART: K, BENCH, CORR: Co, LINE: L, CUT: Ct, DOOR: D, TAMB: Tb, KOLA: Ko, ZAB: Zb, MINE: M, MINER: Mi, CANARY: Cn } = U4;
  if (X > Ce.x0 + 2 && X < Ce.x1 - 2 && Z >= H.z1 - 2 && Z < Ce.z1) return F + (TOPW - F) * clamp((Z - H.z1) / (Ce.z1 - H.z1), 0, 1);
  if (X > Ce.x0 + 2 && X < Ce.x1 - 2 && Z >= Ce.z1 && Z < Ce.top - 2) return TOPW;
  if (X > H.x0 + 2 && X < H.x1 - 2 && Z > H.z0 + 2 && Z < H.z1 - 2) {
    if (Z < K.z + K.d + 3 && X < K.x1 + 2 && Math.abs(X) > K.gap / 2 - 2) return null;
    for (const b of BENCH) if (X > b.x0 - 2 && X < b.x1 + 2 && Math.abs(Z - (b.z + b.s * 4)) < 6) return null;
    return F;
  }
  if (X > A.x0 + 2 && X <= H.x0 + 2 && Z > K.z + K.d + 3 && Z < A.z1 - 2) return F;
  if (X > Co.x0 + 2 && X < Co.x1 - 2 && Z > L.half - 4 && Z <= H.z0 + 3) return F;
  if (X > L.x0 + 2 && X < L.x1 - 2 && Math.abs(Z) < L.half - 2) {
    if (Math.abs(X) > L.c1 - 8 && Math.abs(X) < L.c1 + 2 && Math.abs(Z) > L.half - 6) return null;     // бетон в метр — кромки среза
    if (X > L.c0 + 6 && X < L.c0 + 26 && Z < Ct.n + 14) return null;                                    // столик с журналом
    if (X > L.c1 - 19 && X < L.c1 - 4 && Z < Ct.n + 7) return null;                                     // противогазный шкаф
    return F;
  }
  if (open && X > D.x0 - 6 && X < D.x0 + 2.5 && Z > Tb.z1 - 19 && Z <= -L.half + 3) return null;      // отошедшее полотно гермодвери
  if (open && X > D.x0 + 1 && X < D.x1 - 1 && Z <= -L.half + 3 && Z > Tb.z1 - 3) return F;
  if (X > Tb.x0 + 2 && X < Tb.x1 - 2 && Z > Tb.z0 + 4 && Z <= Tb.z1 - 2) return F;
  if (X > Ko.x0 + 2 && X < Ko.x1 - 2 && Z > Ko.room.z1 - 2 && Z <= -L.half + 3) return F;
  if (X > Ko.room.x0 + 2 && X < Ko.room.x1 - 2 && Z > Ko.room.z0 + 2 && Z <= Ko.room.z1 - 2) {
    if (Math.hypot(X - Ko.mouth.x, Z - Ko.mouth.z) < Ko.mouth.r + 3) return null;
    if (Math.abs(X - Ko.stool.x) < 8 && Math.abs(Z - Ko.stool.z) < 8) return null;
    return F;
  }
  if (X > Zb.x0 + 2 && X < Zb.x1 - 2 && Z > Zb.gantry && Z <= -L.half + 3) return F;
  if (X > M.x0 - 2 && X <= L.x0 + 2 && Z > M.z0 + 2 && Z < M.z1 - 2) return F;
  if (X > M.cage.x0 + 3 && X < M.cage.x1 - 3 && Z >= M.z1 - 2 && Z < M.cage.z1 - 3) return F;
  if (X > M.face.x0 + 4 && X <= M.x0 - 2 && Z > M.face.z0 + 2 && Z < M.face.z1 - 2) {
    if (Math.hypot(X - Mi.x, Z - Mi.z) < 8) return null;
    if (Math.hypot(X - Cn.x, Z - Cn.z) < 5) return null;                                                // клетка канарейки висит на уровне глаз
    if (Math.abs(X - U4.BOARD.x) < 2.5 && Math.abs(Z - U4.BOARD.z) < 9) return null;
    return F;
  }
  return null;
}
// где стоит: ступени, зал, проход картотеки, архив, коридор, срез, тамбур, линия, Кольская, забой, выработка
export function u4Area(X, Z) {
  const { HALL: H, AISLE: A, CORR: Co, LINE: L, TAMB: Tb, KOLA: Ko, ZAB: Zb } = U4;
  if (Z >= H.z1 - 2) return 'cellar';
  if (Z >= H.z0 - 2 && X < A.x0 + 30) return 'archive';
  if (Z >= H.z0 - 2 && X < H.x0) return 'aisle';
  if (Z >= H.z0 - 2) return 'hall';
  if (X <= L.x0 + 2) return 'mine';
  if (Z > L.half - 4 && Math.abs(X) < Co.x1 + 6) return 'corridor';
  if (Z < -L.half + 2 && X > Tb.x0 - 4 && X < Tb.x1 + 4) return 'tambour';
  if (Z < -L.half + 2 && X < Ko.room.x1 + 4) return 'kola';
  if (Z < -L.half + 2 && X > Zb.x0 - 4) return 'zaboi';
  if (X >= L.c0 && X <= L.c1) return 'cut';
  return 'line';
}
// носитель пласта «дно» (план §5.1): гравюра и офорт
export const u4Medium = () => 'etching';
// шёпоты: канон места (зал — убежища, срез — свой, тамбур — свой, Кольская, забой); в выработке шахтёр говорит с забоем — шёпота нет
export const U4_WHISPERS = { cellar: MURMURS.u4, hall: MURMURS.u4, aisle: MURMURS.u4, archive: MURMURS.u4, corridor: MURMURS.u4, cut: MURMURS.shelter, line: MURMURS.shelter, tambour: MURMURS.u4s, kola: MURMURS.kola, zaboi: MURMURS.godot, mine: null };
// эхо стука по месту (канон прежней игры: бетон убежища сухой, ствол Кольской — долгий, труба линии — средний)
export const u4Echo = area => (area === 'kola' ? 3.2 : area === 'line' || area === 'cut' || area === 'zaboi' ? 1.2 : area === 'mine' ? 0.8 : 0.5);

// ── вечный отбой (канон): на первом проходе среза за спуск — с вероятностью 0,6 — репродуктор шипит две с половиной секунды
// и объявляет отбой; кто расписался — объявляет чисто, без шипения. A: { heard, hiss, said } ; roll — случай (0…1) ──
export const OFF = { ROLL: 0.6, HISS: 2.5, NEAR: 50 };
export function offStep(A, dt, { inCut, signed, roll }) {
  if (A.said) return null;
  if (!A.heard) {
    if (!inCut) return null;
    A.heard = true;
    if (roll >= OFF.ROLL) { A.said = true; return null; }                      // в этот спуск — молчит
    A.hiss = signed ? 0 : OFF.HISS;
    return A.hiss > 0 ? 'hiss' : (A.said = true, 'say');
  }
  if (A.hiss > 0) { A.hiss -= dt; if (A.hiss <= 0) { A.said = true; return 'say'; } }
  return null;
}
export const offInCut = (X, Z) => Math.abs(X) < OFF.NEAR && Math.abs(Z) < U4.LINE.half;

// ── второе дно (план §3.3, §4.6): у устья Кольской неподвижный слышит снизу. Стоишь рядом четыре секунды — звук из глубины;
// снова — не раньше чем через полминуты. K: { still, next } ──
export const DEEP = { NEAR: 34, STILL: 4, AGAIN: 30 };
export function deepStep(K, t, dt, { near, moving }) {
  K.still = near && !moving ? K.still + dt : 0;
  if (K.still >= DEEP.STILL && t >= K.next) { K.next = t + DEEP.AGAIN; K.still = 0; return 'deep'; }
  return null;
}

// ── шахтёр (план §6): бьёт забой, лампа на каске светит в породу; раз в двадцать секунд оборачивается — луч проходит по выработке;
// попал странник в луч — видит: смотрит на него, пока стоит в луче, и отворачивается; канарейка замолкла — бросает работу и слушает,
// пока не запоёт, и работает дальше — с того, на чём бросил (двадцать секунд — рабочих). M: { st: work | turn | see | listen, t, back } ──
export const MINER = { TURN: 20, LOOK: 2.4, SEE: 2.2, BEAM: 70 };
export function minerStep(M, dt, { lit, silent }) {
  M.t += dt;
  if (silent && M.st !== 'listen') { M.back = M.st === 'work' ? M.t : 0; M.st = 'listen'; M.t = 0; return 'listen'; }
  if (M.st === 'listen') { if (!silent) { M.st = 'work'; M.t = M.back || 0; return 'work'; } return null; }
  if (M.st === 'work') { if (M.t >= MINER.TURN) { M.st = 'turn'; M.t = 0; return 'turn'; } return null; }
  if (M.st === 'turn') { if (lit) { M.st = 'see'; M.t = 0; return 'see'; } if (M.t >= MINER.LOOK) { M.st = 'work'; M.t = 0; return 'work'; } return null; }
  if (M.st === 'see') { if (!lit || M.t >= MINER.SEE + 4) { M.st = 'work'; M.t = 0; return 'work'; } return null; }
  return null;
}
// луч лампы: смотрит назад, по выработке (на восток); в луче — кто ближе семидесяти и почти на оси взгляда
export function inBeam(X, Z) {
  const dx = X - U4.MINER.x, dz = Z - U4.MINER.z, d = Math.hypot(dx, dz);
  return d < MINER.BEAM && d > 4 && dx / d > 0.8;
}
// канарейка: поёт; иногда замолкает на несколько секунд. Cn: { silent, t, next } ; roll — случай (0…1)
export const CANARY = { SING: [14, 30], QUIET: [3, 6] };
export function canaryStep(Cn, dt, roll) {
  Cn.t += dt;
  if (Cn.t < Cn.next) return null;
  Cn.silent = !Cn.silent; Cn.t = 0;
  const [a, b] = Cn.silent ? CANARY.QUIET : CANARY.SING; Cn.next = a + (b - a) * roll;
  return Cn.silent ? 'quiet' : 'sing';
}

// ── слова — канон дословно ──
export const U4_TEXT = {
  west: useTexts.cellar_door,                       // «ПОДВАЛ» — у спуска в подвал завода
  east: useTexts.carriage_back,                     // «ЗАДНЯЯ ДВЕРЬ» — у вагона, когда убежище признало проверяющим
  locked: useTexts.carriage_back_locked,            // «ЗАДНЯЯ ДВЕРЬ» — заперта с той стороны
  journal: JOURNAL_TEXT, journalName: 'Журнал учений', drill: DRILL_LINE, off: OFF_LINE, signed: SIGNED_LOOK,
  cut: UNDER_TEXT.u_cut_shelter, upWest: UNDER_TEXT.u_up_cellar, upEast: UNDER_TEXT.u_up_carriage, kart: UNDER_TEXT.u_kartoteka, benches: UNDER_TEXT.u_benches,
  kola: UNDER_TEXT.u_kola, tape: UNDER_TEXT.u_tape,
  zaboi: { name: 'Забой', look: half(UNDER_TEXT.u_godot.look, 1) },              // подпись схемы и график проходки: без имени машины
  paint: ['СКОЛЬКО', 'ДЕЛАЛ —', 'СТОЛЬКО', 'ОШИБАЛСЯ'],                            // надпись на борту — краской от руки (канон)
};
// срез: подписал — в осмотре четвёртым абзацем «…открылась без скрипа» (канон)
export const cutLook = signed => U4_TEXT.cut.look + (signed ? '\n\n' + U4_TEXT.signed : '');
// вещи для осмотра и дела (оси сцены); у ступеней и задней двери — сперва подуть на уголёк (вдох на пороге), потом наверх
export function u4Targets() {
  const F = U4.FLOOR, H = U4.HALL, K = U4.KART;
  return [
    { id: 'u_up_cellar', X: (U4.CELLAR.x0 + U4.CELLAR.x1) / 2, Y: U4.TOPW + 14, Z: U4.CELLAR.top, r: 16, ...U4_TEXT.upWest, use: 'up', side: 'west', greet: true, murmur: 'u4' },
    { id: 'u_up_carriage', X: 0, Y: F + 14, Z: U4.CAR.z, r: 18, ...U4_TEXT.upEast, use: 'up', side: 'east', greet: true, murmur: 'u4s', shown: () => U4_STATE.signed },
    { id: 'u_kartoteka', X: 40, Y: F + 12, Z: K.z + K.d, r: 30, ...U4_TEXT.kart, murmur: 'u4' },
    { id: 'u_benches', X: 133, Y: F + 6, Z: U4.BENCH[0].z + 4, r: 24, ...U4_TEXT.benches, murmur: 'u4' },
    { id: 'u_cut_shelter', X: 0, Y: F + 18, Z: U4.CUT.n, r: 30, name: U4_TEXT.cut.name, look: U4_TEXT.cut.look, use: 'sign', cut: true, murmur: 'shelter' },
    { id: 'u_kola', X: U4.KOLA.mouth.x, Y: F + 2, Z: U4.KOLA.mouth.z, r: 16, ...U4_TEXT.kola, murmur: 'kola' },
    { id: 'u_tape', X: U4.KOLA.stool.x, Y: F + 9, Z: U4.KOLA.stool.z, r: 10, ...U4_TEXT.tape, murmur: 'kola' },
    { id: 'u4_zaboi', X: (U4.ZAB.x0 + U4.ZAB.x1) / 2, Y: F + 14, Z: U4.ZAB.gantry - 12, r: 24, ...U4_TEXT.zaboi, murmur: 'godot' },
  ];
}

// ── буквы канона (пиксельный шрифт прежней игры) — точками на плоскости стены: at(u, v) — точка мира, px — размер точки ──
export function pixWord(m, word, at, px, o, gap = 0, seed = 1) {
  let u = 0;
  for (const ch of String(word)) {
    const g = UNDER_FONT[ch] || UNDER_FONT[' '];
    g.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === 'X' && hh(u + i, j, seed) >= gap) {
      const a = at((u + i) * px, -(j + 1) * px), b = at((u + i + 1) * px, -(j + 1) * px), c = at((u + i + 1) * px, -j * px), d = at((u + i) * px, -j * px);
      m.quad(a, b, c, d, o);
    } });
    u += g[0].length + 1;
  }
  return u * px;
}
export const wordWidth = (word, px) => [...String(word)].reduce((a, ch) => a + ((UNDER_FONT[ch] || UNDER_FONT[' '])[0].length + 1) * px, -px);

// ── формы ──
export function buildU4(m) {
  const { FLOOR: F, TOPW, CELLAR: Ce, HALL: H, AISLE: A, KART: K, ARCH: Ar, CORR: Co, LINE: L, CUT: Ct, DOOR: Dr, TAMB: Tb, CAR: Cr, KOLA: Ko, ZAB: Zb, MINE: M } = U4;
  const wallX = (x, z0, z1, y0, y1, o) => m.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o);
  const wallZ = (z, x0, x1, y0, y1, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
  const floorQ = (x0, x1, z0, z1, y, o) => m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], o);
  // стена убежища: понизу зелёная масляная краска, по краске тёмная полоса, выше побелка, облезлая до бетона (канон)
  const paintZ = (z, x0, x1, h, seed, s = 1) => {
    if (x1 - x0 < 0.5) return;
    wallZ(z, x0, x1, F, F + 12, T(0.4, { id: 10 })); wallZ(z + s * 0.05, x0, x1, F + 12, F + 12.8, T(0.1, { id: 11 })); wallZ(z, x0, x1, F + 12.8, F + h, T(0.78, { id: 12 }));
    for (let k = 0; k < (x1 - x0) / 26; k++) { const x = x0 + hh(k, seed) * (x1 - x0 - 8), y = F + 14 + hh(k, seed, 1) * (h - 20), w = 3 + hh(k, seed, 2) * 7, hgt = 2 + hh(k, seed, 3) * 4; wallZ(z + s * 0.08, x, x + w, y, y + hgt, T(0.5, { id: m.id() })); }
  };
  const paintX = (x, z0, z1, h, seed, s = 1) => {
    if (z1 - z0 < 0.5) return;
    wallX(x, z0, z1, F, F + 12, T(0.4, { id: 10 })); wallX(x + s * 0.05, z0, z1, F + 12, F + 12.8, T(0.1, { id: 11 })); wallX(x, z0, z1, F + 12.8, F + h, T(0.78, { id: 12 }));
    for (let k = 0; k < (z1 - z0) / 26; k++) { const z = z0 + hh(k, seed) * (z1 - z0 - 8), y = F + 14 + hh(k, seed, 1) * (h - 20), w = 3 + hh(k, seed, 2) * 7, hgt = 2 + hh(k, seed, 3) * 4; wallX(x + s * 0.08, z, z + w, y, y + hgt, T(0.5, { id: m.id() })); }
  };
  const screed = (x0, x1, z0, z1) => { floorQ(x0, x1, z0, z1, F, T(0.34, { id: 13 })); for (let x = x0 + 40; x < x1; x += 40) m.box(x - 0.15, F, z0, x + 0.15, F + 0.1, z1, T(0.18, { id: 14 })); };   // стяжка со швами
  const lamp = (x, y, z) => { m.push().move(x, y, z); m.lathe([[0, 0], [1.1, -0.6], [1.2, -2], [0.7, -2.8], [0, -3]], 6, T(0.3, { id: 15 })); m.pop(); };          // плафоны мёртвые

  // ── ступени в подвал завода: бетон, шесть ступеней; наверху стальная дверь, крашенная зелёным, с рычагом засова ──
  const runC = (Ce.z1 - H.z1) / 6, riseC = (TOPW - F) / 6;
  for (let k = 0; k < 6; k++) { const z0 = H.z1 + k * runC, y = F + (k + 1) * riseC; m.box(Ce.x0, y - 2, z0, Ce.x1, y, z0 + runC, T(0.44 - 0.03 * (k % 2), { id: 20 })); wallZ(z0, Ce.x0, Ce.x1, y - riseC, y, T(0.3, { id: 21 })); }
  floorQ(Ce.x0, Ce.x1, Ce.z1, Ce.top, TOPW, T(0.4, { id: 22 }));
  for (const x of [Ce.x0, Ce.x1]) for (let k = 0; k < 7; k++) { const z0 = H.z1 + k * runC, z1 = k === 6 ? Ce.top : Math.min(z0 + runC, Ce.top), y0 = F + k * riseC; m.quad([x, y0, z0], [x, y0, z1], [x, TOPW + 30, z1], [x, TOPW + 30, z0], T(0.56 + 0.04 * (k % 2), { id: m.id() })); }
  floorQ(Ce.x0, Ce.x1, H.z1, Ce.top, TOPW + 30, T(0.5, { id: 23 }));
  wallZ(H.z1, Ce.x0, Ce.x1, F + H.h, TOPW + 30, T(0.5, { id: 24 }));
  wallZ(Ce.top, Ce.x0, Ce.x1, TOPW, TOPW + 30, T(0.36, { id: 25 }));
  { const cx = (Ce.x0 + Ce.x1) / 2; m.box(cx - 8, TOPW, Ce.top - 1.4, cx + 8, TOPW + 22, Ce.top - 0.2, T(0.38, { id: 26 }));             // стальная дверь — зелёная
    m.box(cx + 4, TOPW + 10, Ce.top - 2.2, cx + 7.5, TOPW + 11, Ce.top - 1.4, T(0.2, { id: 27 })); }                                            // рычаг засова

  // ── зал убежища: стены в краске, стяжка, плафоны; скамьи вдоль стен; картотека «ОТЦЫ» вдоль северной ──
  screed(H.x0, H.x1, H.z0, H.z1);
  floorQ(H.x0, H.x1, H.z0, H.z1, F + H.h, T(0.62, { id: 30 }));
  paintZ(H.z1, H.x0, Ce.x0, H.h, 1, -1); paintZ(H.z1, Ce.x1, H.x1, H.h, 2, -1);
  paintZ(H.z0, Co.x1, H.x1, H.h, 3, 1); paintZ(H.z0, H.x0, Co.x0, H.h, 4, 1);
  wallZ(H.z0, Co.x0, Co.x1, F + Co.h, F + H.h, T(0.78, { id: 12 }));
  paintX(H.x1, H.z0, H.z1, H.h, 5, -1);
  paintX(H.x0, A.z1, H.z1, H.h, 6, 1); wallX(H.x0, A.z0, A.z1, F + A.h, F + H.h, T(0.7, { id: 31 }));
  for (let x = H.x0 + 30; x < H.x1; x += 44) for (const z of [H.z0 + 22, H.z1 - 22]) lamp(x, F + H.h, z);
  for (const b of U4.BENCH) {                                                                                                              // скамьи: доски, ножки, краска целая
    const z0 = b.z + b.s * 1.5, z1 = b.z + b.s * 7.5, za = Math.min(z0, z1), zb = Math.max(z0, z1);
    m.box(b.x0, F + 7, za, b.x1, F + 8, zb, T(0.5, { id: 32 }));
    for (let x = b.x0 + 2; x < b.x1 - 1; x += 19) for (const z of [za + 0.8, zb - 1.8]) m.box(x, F, z, x + 1, F + 7, z + 1, T(0.24, { id: 33 }));
  }
  // проход на запад: картотека дальше, чем светит уголёк; в конце — архив
  screed(A.x0, H.x0, A.z0, A.z1);
  floorQ(A.x0, H.x0, A.z0, A.z1, F + A.h, T(0.6, { id: 34 }));
  paintZ(A.z1, A.x0, H.x0, A.h, 7, -1); paintZ(A.z0, A.x0, H.x0, A.h, 8, 1);
  for (let x = A.x0 + 40; x < H.x0; x += 50) lamp(x, F + A.h, (A.z0 + A.z1) / 2 + 6);
  // картотека: корпус, карниз и цоколь; ящики в пять рядов, выдвинуты все, в каждом карточки; на торце — табличка «ОТЦЫ»
  const kartRun = (x0, x1) => {
    m.box(x0, F, K.z, x1, F + K.h, K.z + K.d - 3, T(0.26, { id: 35 }));
    m.box(x0, F + K.h, K.z, x1, F + K.h + 1, K.z + K.d - 2, T(0.32, { id: 36 })); m.box(x0, F, K.z, x1, F + 1.4, K.z + K.d - 2.4, T(0.18, { id: 37 }));
    for (let x = x0 + 0.5; x < x1 - 4; x += 4.4) for (let r = 0; r < 5; r++) {
      const y = F + 2 + r * 4, out = 1.5 + hh(x, r) * 3.5, z0 = K.z + K.d - 3, did = m.id();
      m.box(x, y, z0, x + 3.8, y + 3.2, z0 + out, T(0.3 + 0.06 * hh(x, r, 1), { id: did }));
      for (let q = 0; q < 2; q++) { const cz = z0 + 0.6 + q * (out - 1.2) * 0.7; m.quad([x + 0.5, y + 3.2, cz], [x + 3.3, y + 3.2, cz], [x + 3.3, y + 4.4 + hh(x, r, q) * 0.6, cz], [x + 0.5, y + 4.4 + hh(x, r, q) * 0.6, cz], T(0.86, { id: 38 })); }   // карточки торчат
    }
  };
  kartRun(K.x0, -K.gap / 2 - 1); kartRun(K.gap / 2 + 1, K.x1);
  { const w = wordWidth('ОТЦЫ', 0.62), x0 = K.x1 - w - 3, z = K.z + K.d - 1.8;                                                    // табличка «ОТЦЫ» — у восточного конца, над ящиками
    m.box(x0 - 1, F + K.h + 1, z - 0.3, x0 + w + 1, F + K.h + 5.6, z, T(0.84, { id: 39 }));
    pixWord(m, 'ОТЦЫ', (u, v) => [x0 + u, F + K.h + 4.7 + v, z + 0.06], 0.62, { tone: 0.04, code: C.NIGHT, id: 40 }); }
  // архив за стеклом: рама, стёкла бликами; за ним стол, листы, полки «хранить вечно» — без слов
  floorQ(Ar.x0, Ar.x1, Ar.z0, Ar.z1, F, T(0.28, { id: 41 })); floorQ(Ar.x0, Ar.x1, Ar.z0, Ar.z1, F + A.h, T(0.5, { id: 42 }));
  wallX(Ar.x0, Ar.z0, Ar.z1, F, F + A.h, T(0.4, { id: 43 })); wallZ(Ar.z0, Ar.x0, Ar.x1, F, F + A.h, T(0.4, { id: 43 })); wallZ(Ar.z1, Ar.x0, Ar.x1, F, F + A.h, T(0.4, { id: 43 }));
  for (let y = F + 3; y < F + A.h - 3; y += 5) m.box(Ar.x0 + 0.5, y, Ar.z0 + 1, Ar.x0 + 6, y + 0.6, Ar.z1 - 1, T(0.3, { id: 44 }));                 // полки
  for (let k = 0; k < 40; k++) { const y = F + 3.6 + Math.floor(k / 8) * 5, z = Ar.z0 + 2 + (k % 8) * 3.6; m.box(Ar.x0 + 0.8, y, z, Ar.x0 + 5.4, y + 3.6, z + 2.8, T(0.7 - 0.25 * hh(k, 9), { id: m.id() })); }   // папки
  for (const z of [Ar.z0, (Ar.z0 + Ar.z1) / 2, Ar.z1]) m.box(Ar.x1 - 0.6, F, z - 0.6, Ar.x1 + 0.6, F + A.h, z + 0.6, T(0.2, { id: 45 }));     // рама
  for (const y of [F + 2, F + A.h - 2]) m.box(Ar.x1 - 0.6, y - 0.6, Ar.z0, Ar.x1 + 0.6, y + 0.6, Ar.z1, T(0.2, { id: 45 }));
  for (let k = 0; k < 6; k++) { const z = Ar.z0 + 3 + k * 5, y = F + 6 + hh(k, 3) * 10; m.quad([Ar.x1 + 0.7, y, z], [Ar.x1 + 0.7, y + 6, z + 2.2], [Ar.x1 + 0.7, y + 6.4, z + 2.6], [Ar.x1 + 0.7, y + 0.4, z + 0.4], T(0.92, { id: 46 })); }   // блики стекла
  { const S = U4.SCRIBE; m.box(S.x + 4, F + 8, S.z - 5, S.x + 10, F + 8.6, S.z + 5, T(0.34, { id: 47 })); for (const [dx, dz] of [[4.5, -4.5], [9.4, -4.5], [4.5, 4.4], [9.4, 4.4]]) m.box(S.x + dx, F, S.z + dz, S.x + dx + 0.5, F + 8, S.z + dz + 0.5, T(0.24, { id: 48 }));
    m.box(S.x - 2, F + 4.6, S.z - 3, S.x + 2, F + 5.2, S.z + 3, T(0.3, { id: 49 })); }                                                         // столик и табурет Писца

  // ── коридор к срезу ──
  screed(Co.x0, Co.x1, L.half - 2, H.z0); floorQ(Co.x0, Co.x1, L.half - 2, H.z0, F + Co.h, T(0.6, { id: 50 }));
  paintX(Co.x0, L.half - 2, H.z0, Co.h, 9, 1); paintX(Co.x1, L.half - 2, H.z0, Co.h, 10, -1);

  // ── линия: бетонная труба вдоль X, кольцами; на срезе обделка не сомкнулась — торцы колец; на север — проёмы штреков ──
  const th0 = Math.asin((F - L.cy) / L.r), thN = Math.PI - Math.asin((F + 26 - L.cy) / L.r), thS = Math.asin((F + ONK.H - L.cy) / L.r);
  const arc = (x0, x1, a0, a1, n, o) => { for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n, b = a0 + (a1 - a0) * (k + 1) / n, pa = [L.cy + L.r * Math.sin(a), L.r * Math.cos(a)], pb = [L.cy + L.r * Math.sin(b), L.r * Math.cos(b)];
    m.quad([x0, pa[0], pa[1]], [x0, pb[0], pb[1]], [x1, pb[0], pb[1]], [x1, pa[0], pa[1]], o); } };
  const opens = [[Ko.x0, Ko.x1], [Zb.x0, Zb.x1]];
  for (let x = L.x0; x < L.x1; x += 8) {
    const xa = x, xb = Math.min(x + 8, L.x1);
    if (xa >= L.c0 && xb <= L.c1) continue;
    const o = T(0.46 + 0.05 * ((x / 8) & 1), { id: 60 + ((x / 8) & 1) }), open = opens.some(([a, b]) => xa < b && xb > a), openS = xa < ONK.X1 && xb > ONK.X0;   // на юг — штрек Онкало
    arc(xa, xb, openS ? thS : th0, open ? thN : Math.PI - th0, 14, o);
    floorQ(xa, xb, -L.half - 1, L.half + 1, F, T(0.3, { id: 62 }));
    if (!openS) m.box(xa, F, L.half - 5, xb, F + 0.8, L.half - 3, T(0.22, { id: 63 })); m.box(xa, F, -L.half + 3, xb, F + 0.8, -L.half + 5, T(0.22, { id: 63 }));
  }
  for (const xc of [L.c0, L.c1]) for (let k = 0; k < 14; k++) {                                                                       // торцы колец у среза; у западного — «на линию» (way_under.js HATCHES.u4)
    const a = th0 + (Math.PI - 2 * th0) * k / 14, b = th0 + (Math.PI - 2 * th0) * (k + 1) / 14, r0 = L.r, r1 = L.r + 14;
    m.quad([xc, L.cy + r0 * Math.sin(a), r0 * Math.cos(a)], [xc, L.cy + r0 * Math.sin(b), r0 * Math.cos(b)], [xc, L.cy + r1 * Math.sin(b), r1 * Math.cos(b)], [xc, L.cy + r1 * Math.sin(a), r1 * Math.cos(a)], T(0.62, { id: 64 }));
  }
  // концы линии: на востоке — глухо; на западе — пролом в старую выработку
  wallX(L.x1, -L.r - 1, L.r + 1, F, L.cy + L.r, T(0.36, { id: 65 }));
  wallX(L.x0, -L.r - 1, M.z0, F, L.cy + L.r, T(0.36, { id: 65 })); wallX(L.x0, M.z1, L.r + 1, F, L.cy + L.r, T(0.36, { id: 65 })); wallX(L.x0, M.z0, M.z1, F + M.h, L.cy + L.r, T(0.36, { id: 65 }));
  for (let k = 0; k < 12; k++) { const z = M.z0 - 4 + hh(k, 61) * (M.z1 - M.z0 + 8), y = F + M.h - 2 + hh(k, 62) * 5; m.box(L.x0 - 1.5, y, z - 1.5, L.x0 + 1.5, y + 2 + hh(k, 63) * 2, z + 1.5, T(0.3 + 0.3 * hh(k, 64), { id: m.id() })); }   // рваный край пролома

  // ── срез убежища: бетон в метр, арматура срезана заподлицо; за ним зелёная стена; на севере гермодверь «ВЫХОД» ──
  floorQ(L.c0, L.c1, Ct.n, Ct.s, F, T(0.32, { id: 70 })); floorQ(L.c0, L.c1, Ct.n, Ct.s, F + Ct.h, T(0.55, { id: 71 }));
  const cutWall = (z, s, x0, x1, skip) => {
    const segs = skip ? [[x0, skip[0]], [skip[1], x1]] : [[x0, x1]];
    for (const [a, b] of segs) paintZ(z, a, b, Ct.h, z + a, s);
    if (skip) wallZ(z, skip[0], skip[1], F + skip[2], F + Ct.h, T(0.78, { id: 12 }));
    for (const xe of [x0, x1]) { m.box(xe - (xe < 0 ? 0 : 6), F, Math.min(z, z + s * 6), xe + (xe < 0 ? 6 : 0), F + Ct.h, Math.max(z, z + s * 6), T(0.58, { id: 72 }));                                // бетон в метр — кромкой
      for (let y = F + 4; y < F + Ct.h - 2; y += 5) for (const d of [1.5, 4.5]) m.box(xe + (xe < 0 ? 6 : -6) - 0.3, y, z + s * d - 0.3, xe + (xe < 0 ? 6 : -6) + 0.3, y + 0.6, z + s * d + 0.3, T(0.14, { id: 73 })); }   // торцы арматуры
  };
  cutWall(Ct.n, 1, L.c0, L.c1, [Dr.x0 - 2, Dr.x1 + 2, Dr.h + 2]);
  cutWall(Ct.s, -1, L.c0, L.c1, [Co.x0, Co.x1, Co.h]);
  for (const x of [L.c0, L.c1]) { wallX(x, -L.r - 1, Ct.n, F, F + Ct.h, T(0.58, { id: 74 })); wallX(x, Ct.s, L.r + 1, F, F + Ct.h, T(0.58, { id: 74 })); }   // от стен среза: торцы бетона закрывают своё
  // косяки гермодвери, трафарет «ВЫХОД» и стрелка — в дверь (тёмным, с дырами); за проёмом — темнота тамбура, пока дверь закрыта
  for (const x of [Dr.x0 - 2, Dr.x1]) m.box(x, F, Ct.n - 1.4, x + 2, F + Dr.h + 2, Ct.n + 0.6, T(0.34, { id: 75 }));
  m.box(Dr.x0 - 2, F + Dr.h, Ct.n - 1.4, Dr.x1 + 2, F + Dr.h + 2, Ct.n + 0.6, T(0.34, { id: 75 }));
  { const w = wordWidth('ВЫХОД', 0.85), x0 = -w / 2 - 1.5; pixWord(m, 'ВЫХОД', (u, v) => [x0 + u, F + Dr.h + 9 + v, Ct.n + 0.12], 0.85, { tone: 0.06, code: C.NIGHT, id: 76 }, 0.05, 309);   // зерно дыр трафарета: выбиты верх палки Ы и угол Х — буквы целы
    const ax = x0 + w + 2.5; m.quad([ax, F + Dr.h + 8.5, Ct.n + 0.12], [ax + 0.7, F + Dr.h + 8.5, Ct.n + 0.12], [ax + 0.7, F + Dr.h + 4.5, Ct.n + 0.12], [ax, F + Dr.h + 4.5, Ct.n + 0.12], { tone: 0.06, code: C.NIGHT, id: 76 });
    m.poly([[ax - 1.2, F + Dr.h + 4.6, Ct.n + 0.12], [ax + 1.9, F + Dr.h + 4.6, Ct.n + 0.12], [ax + 0.35, F + Dr.h + 2.8, Ct.n + 0.12]], { tone: 0.06, code: C.NIGHT, id: 76 }); }
  // столик с журналом учений (раскрыт: две пустые графы), противогазный шкаф (за стеклом маски), чёрная тарелка репродуктора
  { const x = L.c0 + 8, z = Ct.n + 3; m.box(x, F + 9, z, x + 16, F + 10, z + 9, T(0.3, { id: 77 })); for (const [dx, dz] of [[0.5, 0.5], [14.5, 0.5], [0.5, 7.5], [14.5, 7.5]]) m.box(x + dx, F, z + dz, x + dx + 1, F + 9, z + dz + 1, T(0.22, { id: 78 }));
    m.box(x + 3, F + 10, z + 2, x + 13, F + 10.3, z + 7, T(0.86, { id: 79 })); for (let q = 0; q < 6; q++) m.box(x + 3.6, F + 10.32, z + 2.6 + q * 0.75, x + 12.4, F + 10.36, z + 2.7 + q * 0.75, T(0.4, { id: 80 }));
    m.box(x + 7.9, F + 10.32, z + 2.2, x + 8.1, F + 10.38, z + 6.8, T(0.3, { id: 80 })); }
  { const x = L.c1 - 17; m.box(x, F, Ct.n + 0.5, x + 11, F + 21, Ct.n + 5, T(0.3, { id: 81, skip: 'f' }));                         // спереди — стекло: маски видны
    for (let q = 0; q < 4; q++) { const mx = x + 2.8 + (q % 2) * 5.4, my = F + 6 + Math.floor(q / 2) * 8; m.push().move(mx, my, Ct.n + 4.2).rotX(Math.PI / 2); m.lathe([[0, -0.6], [1.9, -0.4], [2, 0.6], [0, 0.8]], 7, T(0.24, { id: 82 })); m.pop();
      for (const ex of [-0.9, 0.9]) m.poly(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2; return [mx + ex + Math.cos(a) * 0.6, my + 0.5 + Math.sin(a) * 0.6, Ct.n + 4.75]; }), T(0.74, { id: 83 })); }   // маски, стёкла очков
    for (let q = 0; q < 3; q++) { const gx = x + 1.5 + q * 3.1, gy = F + 4 + q * 4.5; m.quad([gx, gy, Ct.n + 5.15], [gx + 0.4, gy, Ct.n + 5.15], [gx + 2.2, gy + 9, Ct.n + 5.15], [gx + 1.8, gy + 9, Ct.n + 5.15], T(0.92, { id: 84 })); }   // стекло — бликами: маски за ним видны
    for (const [a, b, c, d] of [[0, 0.6, 0, 21], [10.4, 11, 0, 21], [0, 11, 20.4, 21], [0, 11, 0, 0.6]]) m.box(x + a, F + c, Ct.n + 4.9, x + b, F + d, Ct.n + 5.3, T(0.22, { id: 87 })); }   // рамка дверцы
  { const x = L.c1 - 6, y = F + 30, z = Ct.n + 3; m.box(x - 0.4, y + 2, Ct.n, x + 0.4, y + 3, z, T(0.2, { id: 85 })); m.push().move(x, y, z).rotX(Math.PI / 2); m.lathe([[0, 0], [3.4, 0.2], [3.6, 0.9], [0, 1.2]], 10, T(0.06, { id: 86 })); m.pop(); }   // тарелка

  // ── тамбур: та же краска; в северную стену упёрся задний торец вагона 89 6 ──
  screed(Tb.x0, Tb.x1, Tb.z0, Ct.n); floorQ(Tb.x0, Tb.x1, Tb.z0, Ct.n, F + Tb.h, T(0.6, { id: 90 }));
  paintX(Tb.x0, Tb.z0, Ct.n, Tb.h, 11, 1); paintX(Tb.x1, Tb.z0, Ct.n, Tb.h, 12, -1);
  paintZ(Tb.z0, Tb.x0, Cr.x0, Tb.h, 13, 1); paintZ(Tb.z0, Cr.x1, Tb.x1, Tb.h, 14, 1); wallZ(Tb.z0, Cr.x0, Cr.x1, F + 26, F + Tb.h, T(0.46, { id: 91 }));
  for (let k = 0; k < 16; k++) { const x = Cr.x0 - 3 + hh(k, 91) * (Cr.x1 - Cr.x0 + 6), y = F + 24 + hh(k, 92) * 3; m.box(x - 1, y, Tb.z0 - 0.5, x + 1, y + 1.6, Tb.z0 + 1, T(0.5, { id: m.id() })); }   // бетон выломан вокруг вагона
  wallZ(Ct.n - 0.2, Tb.x0, Dr.x0 - 2, F, F + Tb.h, T(0.58, { id: 92 })); wallZ(Ct.n - 0.2, Dr.x1 + 2, Tb.x1, F, F + Tb.h, T(0.58, { id: 92 }));
  { const zb = Tb.z0 + 0.2;
    m.box(Cr.x0, F, zb - 4, Cr.x1, F + 26, zb, T(0.5, { id: 93 }));                                                                     // кузов — краска выцвела
    m.box(Cr.x0 - 0.1, F + 14, zb - 0.1, Cr.x1 + 0.1, F + 16.5, zb + 0.2, T(0.86, { id: 94 }));                                         // кремовый пояс
    m.box(-6, F + 21, zb, 6, F + 25, zb + 0.4, T(0.12, { id: 95 }));                                                                    // указатель маршрута
    { const w = wordWidth('89 6', 0.62); pixWord(m, '89 6', (u, v) => [-w / 2 + u, F + 24.4 + v, zb + 0.5], 0.62, { tone: 0.86, code: C.BONE, id: 96 }); }
    for (const sx of [-1, 1]) {                                                                                                         // складная дверь: две створки, тёмные стёкла
      m.box(sx < 0 ? -9 : 0.4, F + 2, zb, sx < 0 ? -0.4 : 9, F + 20, zb + 0.5, T(0.34, { id: 97 }));
      m.quad([sx < 0 ? -8 : 1.4, F + 9, zb + 0.55], [sx < 0 ? -1.4 : 8, F + 9, zb + 0.55], [sx < 0 ? -1.4 : 8, F + 19, zb + 0.55], [sx < 0 ? -8 : 1.4, F + 19, zb + 0.55], T(0.08, { id: 98 }));
      for (let q = 0; q < 4; q++) { const gx = (sx < 0 ? -7 : 2) + hh(q, sx) * 5, gy = F + 10 + hh(q, sx, 1) * 8; m.quad([gx, gy, zb + 0.6], [gx + 0.6, gy, zb + 0.6], [gx + 0.6, gy + 0.6, zb + 0.6], [gx, gy + 0.6, zb + 0.6], { tone: 0.8, code: C.CINNABAR, id: 99 }); }   // в стекле — красный отсвет живой вывески
    }
    m.box(-9, F, zb, 9, F + 1.4, zb + 4, T(0.3, { id: 100 }));                                                                          // ступенька
  }

  // ── Кольская сверхглубокая: штрек на север, буровой цех: бетон, труба на кронштейнах, ржавые потёки, масляные пятна; на стене
  // трафаретом «СГ-3» и «12262 м»; посередине устье под заваренной стальной крышкой, болты по кругу; табурет с магнитофоном ──
  const rock = (o0, a0, a1, b0, b1, along, seed) => {                                                                                 // порода: неровными плитами; рельеф — в общих
    const dv = (a, b) => (a <= a0 || a >= a1 || b <= b0 || b >= b1 ? 0 : (hh(a, b, seed) - 0.5) * 1.4);                                 // вершинах (плиты не расходятся щелями), край — заподлицо
    for (let a = a0; a < a1; a += 9) for (let b = b0; b < b1; b += 7) { const aa = Math.min(a + 9, a1), bb = Math.min(b + 7, b1), o = T(0.36 + 0.18 * hh(a, b, seed + 1), { id: m.id() });
      const d00 = dv(a, b), d10 = dv(aa, b), d11 = dv(aa, bb), d01 = dv(a, bb);
      if (along === 'x') m.quad([o0 + d00, b, a], [o0 + d10, b, aa], [o0 + d11, bb, aa], [o0 + d01, bb, a], o); else m.quad([a, b, o0 + d00], [aa, b, o0 + d10], [aa, bb, o0 + d11], [a, bb, o0 + d01], o); }
  };
  floorQ(Ko.x0, Ko.x1, Ko.room.z1, -L.half, F, T(0.3, { id: 110 })); floorQ(Ko.x0, Ko.x1, Ko.room.z1, -L.half, F + 26, T(0.4, { id: 111 }));
  rock(Ko.x0, Ko.room.z1, -L.half, F, F + 26, 'x', 3); rock(Ko.x1, Ko.room.z1, -L.half, F, F + 26, 'x', 4);
  { const R = Ko.room; floorQ(R.x0, R.x1, R.z0, R.z1, F, T(0.36, { id: 112 })); floorQ(R.x0, R.x1, R.z0, R.z1, F + R.h, T(0.42, { id: 113 }));
    for (let x = R.x0; x < R.x1; x += 20) { wallZ(R.z0, x, x + 20, F, F + R.h, T(0.52 + 0.04 * ((x / 20) & 1), { id: m.id() })); }
    for (let z = R.z0; z < R.z1; z += 20) { wallX(R.x0, z, z + 20, F, F + R.h, T(0.5 + 0.04 * ((z / 20) & 1), { id: m.id() })); wallX(R.x1, z, z + 20, F, F + R.h, T(0.5 + 0.04 * ((z / 20) & 1), { id: m.id() })); }
    wallZ(R.z1, R.x0, Ko.x0, F, F + R.h, T(0.5, { id: 114 })); wallZ(R.z1, Ko.x1, R.x1, F, F + R.h, T(0.5, { id: 114 })); wallZ(R.z1, Ko.x0, Ko.x1, F + 26, F + R.h, T(0.5, { id: 114 }));
    m.tube([[R.x0, F + 31, R.z0 + 2], [R.x1, F + 31, R.z0 + 2]], 1.6, 6, T(0.28, { id: 115 }));                                         // труба по стене
    for (let x = R.x0 + 15; x < R.x1; x += 30) { m.box(x - 0.5, F + 28, R.z0, x + 0.5, F + 32, R.z0 + 3.4, T(0.22, { id: 116 })); for (let q = 0; q < 2; q++) { const rx = x + 3 + q * 7 + hh(x, q) * 3; m.quad([rx, F + 29.4, R.z0 + 0.1], [rx + 0.8, F + 29.4, R.z0 + 0.1], [rx + 0.5, F + 18 - hh(x, q, 1) * 8, R.z0 + 0.1], [rx + 0.2, F + 18 - hh(x, q, 1) * 8, R.z0 + 0.1], T(0.2, { id: 117 })); } }   // кронштейны и ржавые потёки
    for (let k = 0; k < 5; k++) { const cx = R.x0 + 20 + hh(k, 7) * (R.x1 - R.x0 - 40), cz = R.z0 + 16 + hh(k, 8) * (R.z1 - R.z0 - 32), rr = 3 + hh(k, 9) * 4; m.poly(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2; return [cx + Math.cos(a) * rr * (0.8 + 0.3 * hh(k, i)), F + 0.06, cz + Math.sin(a) * rr * 0.7]; }), T(0.12, { id: 118 })); }   // масляные пятна
    const sg = { tone: 0.08, code: C.NIGHT, id: 119 };
    pixWord(m, 'СГ-3', (u, v) => [R.x0 + 14 + u, F + 24 + v, R.z0 + 0.15], 1.3, sg, 0.04, 21);
    pixWord(m, '12262 м', (u, v) => [R.x1 - 14 - wordWidth('12262 м', 1.3) + u, F + 24 + v, R.z0 + 0.15], 1.3, sg, 0.04, 6);   // зерно, при котором цифры целы
    const Mo = Ko.mouth;                                                                                                                 // устье: заваренная крышка, шов, болты по кругу, ржавчина
    m.push().move(Mo.x, F, Mo.z); m.lathe([[Mo.r + 2, 0], [Mo.r + 2, 0.6], [Mo.r, 1.2], [0, 1.4]], 16, T(0.3, { id: 120 })); m.pop();
    m.box(Mo.x - Mo.r, F + 1.4, Mo.z - 0.3, Mo.x + Mo.r, F + 1.6, Mo.z + 0.3, T(0.14, { id: 121 }));
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, bx = Mo.x + Math.cos(a) * (Mo.r - 1.4), bz = Mo.z + Math.sin(a) * (Mo.r - 1.4); m.box(bx - 0.5, F + 1.2, bz - 0.5, bx + 0.5, F + 2, bz + 0.5, T(0.5, { id: 122 })); }
    const St = Ko.stool;                                                                                                                 // табурет с магнитофоном; плёнка тянется по полу к устью
    m.box(St.x - 4, F + 7, St.z - 4, St.x + 4, F + 7.8, St.z + 4, T(0.3, { id: 123 })); for (const [dx, dz] of [[-3.6, -3.6], [2.8, -3.6], [-3.6, 2.8], [2.8, 2.8]]) m.box(St.x + dx, F, St.z + dz, St.x + dx + 0.8, F + 7, St.z + dz + 0.8, T(0.22, { id: 124 }));
    m.box(St.x - 3.2, F + 7.8, St.z - 2.4, St.x + 3.2, F + 10, St.z + 2.4, T(0.18, { id: 125 }));
    for (const dx of [-1.5, 1.5]) { m.push().move(St.x + dx, F + 10, St.z); m.lathe([[1.2, 0], [1.2, 0.3], [0, 0.4]], 8, T(0.4, { id: 126 })); m.pop(); }
    m.box(St.x - 2.6, F + 8.4, St.z + 2.42, St.x + 2.6, F + 9.2, St.z + 2.5, T(0.9, { id: 127 }));                                         // полоска «звуки» — без букв
    const tp = [[St.x - 1.5, F + 10.2, St.z], [St.x - 4, F + 6, St.z - 3], [St.x - 6, F + 0.1, St.z - 4], [St.x - 12, F + 0.1, St.z - 1], [Mo.x + Mo.r + 2.5, F + 0.1, Mo.z - 2]];
    for (let k = 0; k + 1 < tp.length; k++) { const [a, b] = [tp[k], tp[k + 1]]; m.quad([a[0], a[1], a[2] - 0.3], [b[0], b[1], b[2] - 0.3], [b[0], b[1], b[2] + 0.3], [a[0], a[1], a[2] + 0.3], T(0.12, { id: 128 })); }
  }

  // ── забой: штрек на север кончается машиной; гентри на четырёх стойках, лента, пульт со стопкой графиков; хвост щита — круг к
  // зрителю: обод, кольцо эректора, восемь домкратов, в чёрной середине шнек; на борту — надпись краской от руки ──
  floorQ(Zb.x0, Zb.x1, Zb.face, -L.half, F, T(0.3, { id: 130 })); floorQ(Zb.x0, Zb.x1, Zb.face, -L.half, F + 28, T(0.4, { id: 131 }));
  rock(Zb.x0, Zb.face, -L.half, F, F + 28, 'x', 5); rock(Zb.x1, Zb.face, -L.half, F, F + 28, 'x', 6);
  { const zc = Zb.gantry - 2, cx = (Zb.x0 + Zb.x1) / 2;
    for (const [x, z] of [[Zb.x0 + 1.5, zc], [Zb.x1 - 2.5, zc], [Zb.x0 + 1.5, zc - 34], [Zb.x1 - 2.5, zc - 34]]) m.box(x, F, z - 1, x + 1, F + 20, z, T(0.24, { id: 132 }));
    m.box(Zb.x0 + 1, F + 14, zc - 35, Zb.x1 - 1, F + 15, zc, T(0.3, { id: 133 })); m.box(Zb.x0 + 1, F + 19.5, zc - 35, Zb.x1 - 1, F + 20.5, zc, T(0.26, { id: 134 }));
    m.box(cx - 3, F + 15, zc - 34, cx + 3, F + 16, zc - 1, T(0.18, { id: 135 }));                                                       // лента
    for (let k = 0; k < 10; k++) { const z = zc - 3 - k * 3.2; m.box(cx - 1.4 + hh(k, 1), F + 16, z - 0.8, cx + 0.4 + hh(k, 2), F + 17 + hh(k, 3), z + 0.8, T(0.4 + 0.2 * hh(k, 4), { id: m.id() })); }   // порода на ленте
    m.box(Zb.x0 + 3, F + 15, zc - 6, Zb.x0 + 9, F + 22, zc - 1, T(0.2, { id: 136 }));                                                   // пульт
    for (let k = 0; k < 47; k++) m.box(Zb.x0 + 3.6, F + 22 + k * 0.12, zc - 5.4, Zb.x0 + 8.4, F + 22.1 + k * 0.12, zc - 1.6, T(0.88 - 0.12 * (k % 3 === 0), { id: 137 + (k & 1) }));   // графиков — сорок семь
    const Sh = Zb.shield, sy = F + Sh.r + 1;
    for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, b = (k + 1) / 20 * Math.PI * 2;                                   // корпус щита — цилиндр во всю выработку
      m.quad([cx + Sh.r * Math.cos(a), sy + Sh.r * Math.sin(a), Sh.z1], [cx + Sh.r * Math.cos(b), sy + Sh.r * Math.sin(b), Sh.z1], [cx + Sh.r * Math.cos(b), sy + Sh.r * Math.sin(b), Sh.z0], [cx + Sh.r * Math.cos(a), sy + Sh.r * Math.sin(a), Sh.z0], T(0.42 + 0.05 * (k % 2), { id: 139 }));
      for (const [r0, r1, tn] of [[Sh.r - 2, Sh.r, 0.5], [5.5, 7.5, 0.34]]) m.quad([cx + r0 * Math.cos(a), sy + r0 * Math.sin(a), Sh.z1], [cx + r0 * Math.cos(b), sy + r0 * Math.sin(b), Sh.z1], [cx + r1 * Math.cos(b), sy + r1 * Math.sin(b), Sh.z1], [cx + r1 * Math.cos(a), sy + r1 * Math.sin(a), Sh.z1], T(tn, { id: tn > 0.4 ? 140 : 141 }));   // обод, кольцо эректора
      m.quad([cx + 7.5 * Math.cos(a), sy + 7.5 * Math.sin(a), Sh.z1 - 0.2], [cx + 7.5 * Math.cos(b), sy + 7.5 * Math.sin(b), Sh.z1 - 0.2], [cx + (Sh.r - 2) * Math.cos(b), sy + (Sh.r - 2) * Math.sin(b), Sh.z1 - 0.2], [cx + (Sh.r - 2) * Math.cos(a), sy + (Sh.r - 2) * Math.sin(a), Sh.z1 - 0.2], T(0.6, { id: 142 }));   // переборка — под надпись
    }
    m.poly(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [cx + 5.5 * Math.cos(a), sy + 5.5 * Math.sin(a), Sh.z1 - 0.1]; }), { tone: 0.02, code: C.NIGHT, id: 143 });   // чёрная середина
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; m.tube([[cx + 8 * Math.cos(a), sy + 8 * Math.sin(a), Sh.z1 + 0.3], [cx + 10.5 * Math.cos(a), sy + 10.5 * Math.sin(a), Sh.z1 + 2.4]], 0.7, 5, T(0.26, { id: 144 })); }   // домкраты
    const scr = []; for (let k = 0; k <= 14; k++) scr.push([cx + k * 0.55, sy - k * 0.5, Sh.z1 + 0.5 + k * 1.6]); m.tube(scr, 1.2, 6, T(0.2, { id: 145 }));   // шнек — вниз и вправо
    m.push().move(cx, sy, Sh.z0 - 3); m.lathe([[0, 0], [Sh.r + 1, 0.4], [Sh.r + 1, 3], [0, 3.2]], 20, T(0.3, { id: 146 })); m.pop();       // режущая голова — шире щита, упёрлась в породу
    wallZ(Zb.face, Zb.x0, Zb.x1, F, F + 28, T(0.34, { id: 147 }));
    m.box(Zb.x0 + 1, F + 0.5, zc - 0.6, Zb.x1 - 1, F + 13.5, zc + 0.2, T(0.4, { id: 148 }));                                          // щиток гентри — борт машины к штреку
    const pa = { tone: 0.92, code: C.BONE, id: 149 };                                                                                 // надпись краской от руки (канон)
    U4_TEXT.paint.forEach((row, i) => { const w = wordWidth(row, 0.5); pixWord(m, row, (u, v) => [cx - w / 2 + u + (hh(i, 5) - 0.5), F + 12.6 - i * 3 + v, zc + 0.3], 0.5, pa); });   // краска от руки — без дыр трафарета
  }

  // ── старая выработка (нов., без слов): крепь — стойки и верхняки, затяжка; клеть в стволе; забой с угольным пластом ──
  floorQ(M.x0, L.x0, M.z0, M.z1, F, T(0.24, { id: 150 })); rock(M.z0, M.x0, L.x0, F, F + M.h, 'z', 7); rock(M.z1, M.x0, M.cage.x0, F, F + M.h, 'z', 8); rock(M.z1, M.cage.x1, L.x0, F, F + M.h, 'z', 9);
  floorQ(M.x0, L.x0, M.z0, M.z1, F + M.h, T(0.3, { id: 151 }));
  const prop = (x, z0, z1, h) => { for (const z of [z0 + 1.2, z1 - 1.2]) m.tube([[x, F, z], [x + 0.2, F + h - 1.4, z]], 0.9, 6, T(0.34, { id: 152 })); m.tube([[x, F + h - 1.2, z0 + 0.2], [x, F + h - 1.2, z1 - 0.2]], 0.95, 6, T(0.32, { id: 153 }));
    for (let q = 0; q < 5; q++) m.box(x - 4, F + h - 0.2, z0 + 2 + q * (z1 - z0 - 4) / 5, x + 4, F + h + 0.4, z0 + 2 + q * (z1 - z0 - 4) / 5 + 1.6, T(0.28, { id: 154 })); };   // затяжка
  for (let x = L.x0 - 6; x > M.x0; x -= 12) if (x < M.cage.x0 - 1 || x > M.cage.x1 + 1) prop(x, M.z0, M.z1, M.h);   // против клети — проход
  { const Cg = M.cage;                                                                                                               // ствол: вверх в темноту, клеть внизу, канаты
    for (const x of [Cg.x0, Cg.x1]) wallX(x, M.z1, Cg.z1, F, F + 140, T(0.3, { id: 155 })); wallZ(Cg.z1, Cg.x0, Cg.x1, F, F + 140, T(0.3, { id: 155 })); wallZ(M.z1, Cg.x0, Cg.x1, F + M.h, F + 140, T(0.3, { id: 155 }));
    floorQ(Cg.x0, Cg.x1, M.z1, Cg.z1, F, T(0.2, { id: 157 }));                                                                          // дно ствола
    for (let y = F + 30; y < F + 140; y += 14) for (const x of [Cg.x0 + 0.5, Cg.x1 - 1.5]) m.box(x, y, M.z1, x + 1, y + 1, Cg.z1, T(0.22, { id: 156 }));
    floorQ(Cg.x0 + 2, Cg.x1 - 2, M.z1, Cg.z1 - 2, F + 0.4, T(0.3, { id: 157 }));
    for (const [x, z] of [[Cg.x0 + 2, M.z1], [Cg.x1 - 3, M.z1], [Cg.x0 + 2, Cg.z1 - 3], [Cg.x1 - 3, Cg.z1 - 3]]) m.box(x, F, z, x + 1, F + 28, z + 1, T(0.2, { id: 158 }));
    for (let x = Cg.x0 + 4; x < Cg.x1 - 3; x += 2.6) m.box(x, F, Cg.z1 - 2.6, x + 0.4, F + 28, Cg.z1 - 2.2, T(0.2, { id: 159 }));
    m.box(Cg.x0 + 2, F + 28, M.z1, Cg.x1 - 2, F + 29, Cg.z1 - 2, T(0.22, { id: 160 }));
    for (const dx of [-3, 3]) m.tube([[(Cg.x0 + Cg.x1) / 2 + dx, F + 29, (M.z1 + Cg.z1) / 2], [(Cg.x0 + Cg.x1) / 2 + dx * 0.6, F + 140, (M.z1 + Cg.z1) / 2]], 0.3, 4, T(0.16, { id: 161 })); }
  { const Fc = M.face;                                                                                                               // забой: угольный пласт, крепь, уголь на почве
    floorQ(Fc.x0, M.x0, Fc.z0, Fc.z1, F, T(0.2, { id: 162 })); floorQ(Fc.x0, M.x0, Fc.z0, Fc.z1, F + Fc.h, T(0.3, { id: 163 }));
    rock(Fc.z0, Fc.x0, M.x0, F, F + Fc.h, 'z', 10); rock(Fc.z1, Fc.x0, M.x0, F, F + Fc.h, 'z', 11);
    wallX(M.x0, Fc.z0, M.z0, F, F + Fc.h, T(0.34, { id: 164 })); wallX(M.x0, M.z1, Fc.z1, F, F + Fc.h, T(0.34, { id: 164 })); wallX(M.x0, M.z0, M.z1, F + M.h, F + Fc.h, T(0.34, { id: 164 }));
    rock(Fc.x0, Fc.z0, Fc.z1, F, F + 6, 'x', 12); rock(Fc.x0, Fc.z0, Fc.z1, F + 20, F + Fc.h, 'x', 13);
    wallX(Fc.x0 + 0.4, Fc.z0, Fc.z1, F + 6, F + 20, T(0.06, { id: 165 }));                                                             // пласт
    for (let k = 0; k < 40; k++) { const z = Fc.z0 + 2 + hh(k, 81) * (Fc.z1 - Fc.z0 - 4), y = F + 7 + hh(k, 82) * 12; m.quad([Fc.x0 + 0.6, y, z], [Fc.x0 + 0.6, y + 0.4, z + 1.4 + hh(k, 83) * 2], [Fc.x0 + 0.6, y + 0.8, z + 1.6 + hh(k, 83) * 2], [Fc.x0 + 0.6, y + 0.4, z + 0.2], T(0.3, { id: 166 })); }   // следы кайла
    for (let k = 0; k < 24; k++) { const x = Fc.x0 + 3 + hh(k, 84) * 30, z = Fc.z0 + 4 + hh(k, 85) * (Fc.z1 - Fc.z0 - 8), s = 0.8 + hh(k, 86) * 1.8; m.box(x, F, z, x + s, F + s * 0.7, z + s, T(0.08, { id: m.id() })); }   // уголь на почве
    for (let x = M.x0 - 12; x > Fc.x0 + 14; x -= 16) prop(x, Fc.z0, Fc.z1, Fc.h);
    const B = U4.BOARD;                                                                                                              // доска рекорда: черты мелом, пятёрками — не помещаются, лезут на стойку
    m.box(B.x - 0.4, F + 10, B.z - 7, B.x + 0.4, F + 19, B.z + 7, T(0.16, { id: 167 }));
    m.box(B.x - 0.4, F, B.z - 5.6, B.x + 0.4, F + 10, B.z + 0.4, T(0.16, { id: 167 })); m.box(B.x - 0.4, F, B.z + 5.4, B.x + 0.4, F + 10, B.z + 6.4, T(0.16, { id: 167 }));   // стойка и ножка
    const five = (x, y0, z0) => { for (let q = 0; q < 4; q++) m.quad([x, y0, z0 + q * 0.4], [x, y0, z0 + q * 0.4 + 0.14], [x, y0 - 1.8, z0 + q * 0.4 + 0.14], [x, y0 - 1.8, z0 + q * 0.4], T(0.9, { id: 168 }));
      m.quad([x + 0.01, y0 - 1.6, z0 - 0.2], [x + 0.01, y0 - 1.4, z0 - 0.2], [x + 0.01, y0 - 0.2, z0 + 1.6], [x + 0.01, y0 - 0.4, z0 + 1.6], T(0.9, { id: 168 })); };
    for (let k = 0; k < 12; k++) five(B.x + 0.45, F + 18 - Math.floor(k / 4) * 2.7, B.z - 6 + (k % 4) * 3.2);                         // доска полна
    for (let k = 0; k < 7; k++) five(B.x + 0.45, F + 9 - Math.floor(k / 2) * 2.4, B.z - 5 + (k % 2) * 3.2);                            // дальше — по стойке, ниже доски
    const Cn = U4.CANARY;                                                                                                            // клетка канарейки на стойке
    m.tube([[Cn.x, F + Fc.h - 1, Cn.z], [Cn.x, F + Cn.y + 4.4, Cn.z]], 0.08, 3, T(0.2, { id: 169 }));
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; m.tube([[Cn.x + Math.cos(a) * 2.6, F + Cn.y - 1.6, Cn.z + Math.sin(a) * 2.6], [Cn.x + Math.cos(a) * 2, F + Cn.y + 4.4, Cn.z + Math.sin(a) * 2]], 0.08, 3, T(0.34, { id: 170 })); }
    m.push().move(Cn.x, F + Cn.y - 1.8, Cn.z); m.lathe([[0, 0], [2.8, 0.1], [2.8, 0.5], [0, 0.6]], 12, T(0.3, { id: 171 })); m.pop();
    m.tube([[Cn.x - 2.3, F + Cn.y + 0.07, Cn.z], [Cn.x + 2.3, F + Cn.y + 0.07, Cn.z]], 0.1, 4, T(0.34, { id: 170 }));        // жёрдочка — поперёк птицы
    m.push().move(Cn.x, F + Cn.y + 4.4, Cn.z); m.lathe([[2, 0], [1.2, 1], [0, 1.4]], 12, T(0.3, { id: 171 })); m.pop();
  }
  return m;
}

// ── живое ──
// подпись в журнале учений — в графе «явился», на левой странице: короткий росчерк тушью (канон: «в журнале подпись»)
// росчерк в журнале учений: свой, если странник расписался в описи (src/ui/signature.js — та же рука), иначе — закорючка
export function buildSignature(m, strokes = null) {
  const { FLOOR: F, LINE: L, CUT: Ct } = U4, x = L.c0 + 8, z = Ct.n + 3, y = F + 10.34, o = { tone: 0.06, code: C.NIGHT, id: 193 };
  const pts = [[x + 4.2, z + 3.3], [x + 4.8, z + 2.75], [x + 5.3, z + 3.25], [x + 5.9, z + 2.8], [x + 6.5, z + 3.2], [x + 7.2, z + 2.95]];
  const all = (strokes || []).flat(); let list = [pts];
  if (all.length >= 4) { const X = all.filter((v, i) => i % 2 === 0), Y = all.filter((v, i) => i % 2), x0 = Math.min(...X), y0 = Math.min(...Y), k = Math.min(3.6 / Math.max(1, Math.max(...X) - x0), 1.1 / Math.max(1, Math.max(...Y) - y0)); list = strokes.map(s => { const P = []; for (let i = 0; i < s.length; i += 2) { const q = [x + 4 + (s[i] - x0) * k, z + 2.5 + (s[i + 1] - y0) * k], w = P[P.length - 1]; if (!w || i + 2 >= s.length || Math.hypot(q[0] - w[0], q[1] - w[1]) > 0.09) P.push(q); } return P; }); }
  for (const P of list) for (let k = 0; k + 1 < P.length; k++) { const [ax, az] = P[k], [bx, bz] = P[k + 1], L2 = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L2 * 0.08, nz = (bx - ax) / L2 * 0.08; m.quad([ax - nx, y, az - nz], [bx - nx, y, bz - nz], [bx + nx, y, bz + nz], [ax + nx, y, az + nz], o); }
  return m;
}
// гермодверь: k — насколько открыта (0…1): полотно уходит к петлям; рычаги задраек
export function buildDoor(m, k) {
  const { FLOOR: F, CUT: Ct, DOOR: Dr } = U4, a = clamp(k, 0, 1) * 1.7;
  m.push().move(Dr.x0, F, Ct.n - 0.4).rotY(a);                                                    // петли — слева; уходит к тамбуру
  const w = Dr.x1 - Dr.x0;
  m.box(0, 0.4, -1.6, w, Dr.h, 0, T(0.42, { id: 180 }));
  for (const y of [5, 15]) { m.box(w - 6, y, 0, w - 1.5, y + 1.6, 0.8, T(0.18, { id: 181 })); m.box(w - 6, y, 0.8, w - 5, y + 1.6, 1.2, T(0.14, { id: 181 })); }   // рычаги задраек
  for (const y of [3.5, Dr.h - 5]) m.box(-0.6, y, -1.2, 0.6, y + 2.6, 0.4, T(0.2, { id: 182 }));                                     // петли
  m.pop();
  return m;
}
// искра в стекле противогазного шкафа: отражается уголёк и едет по стеклу вслед за ним (канон) — своя тёплая краска
export function buildSpark(m, px, pz) {
  const { FLOOR: F, CUT: Ct, LINE: L } = U4, x0 = L.c1 - 16.4, x1 = L.c1 - 6.6, x = clamp(x0 + (px - (x0 - 30)) / 60 * (x1 - x0), x0, x1), y = F + 12;
  if (Math.abs(px - (x0 + x1) / 2) > 110 || Math.abs(pz) > 40) return m;                     // далеко от шкафа — в стекле не видно
  m.quad([x - 0.35, y - 0.35, Ct.n + 5.2], [x + 0.35, y - 0.35, Ct.n + 5.2], [x + 0.35, y + 0.35, Ct.n + 5.2], [x - 0.35, y + 0.35, Ct.n + 5.2], { tone: 0.9, code: C.CANDLE, id: 183 });
  return m;
}
// шипение репродуктора — дрожь точек у тарелки (как в прежней игре — четыре точки на кадр)
export function buildHiss(m, tk) {
  const { FLOOR: F, CUT: Ct, LINE: L } = U4, x = L.c1 - 6, y = F + 30, z = Ct.n + 4.4;
  for (let k = 0; k < 4; k++) { const dx = (hh(tk, k) - 0.5) * 9, dy = (hh(tk, k, 1) - 0.5) * 7; m.quad([x + dx, y + dy, z], [x + dx + 0.5, y + dy, z], [x + dx + 0.5, y + dy + 0.5, z], [x + dx, y + dy + 0.5, z], { tone: 0.95, code: C.LIT, id: 184 }); }
  return m;
}
// шахтёр: каска с лампой, роба, кайло; st — work | turn | see | listen; t — с начала состояния; tk — такты кадра. Отдаёт, куда
// смотрит голова (угол от запада, к востоку — плюс): по нему ставится свет лампы
export function buildMiner(m, st, t, tk) {
  const { FLOOR: F, MINER: P } = U4, CL = T(0.18), CL2 = T(0.24);
  const look = minerTurn(st, t), swing = st === 'work' ? Math.sin(tk * 0.11) : 0, bend = st === 'listen' ? 0.25 : 0.12;
  m.push().move(P.x, F, P.z).rotY(-Math.PI / 2 + look * Math.PI);                                // лицом на запад — к забою; обернулся — на восток
  for (const sx of [-1, 1]) m.tube([[sx * 1.8, 0, 0], [sx * 2, 6, 0.4], [sx * 1.6, 10.6, 0]], 1.15, 5, CL);                        // ноги
  m.push().move(0, 10.4, 0).rotX(bend);
  m.lathe([[3.4, 0], [3.8, 4], [3.6, 7.6], [2.4, 9]], 8, { ...CL2, sz: 0.8, cap: 'u' });                                            // роба
  m.push().move(0, 9.6, 0.4).rotY(st === 'listen' ? 0.5 : 0);                                     // голова: слушает — чуть набок
  m.lathe([[0, -0.2], [1.7, 0.4], [2, 2], [1.6, 3.4], [0, 3.8]], 8, { smooth: true, ...T(0.3) });
  m.lathe([[0, 2.2], [2.6, 2.4], [2.4, 3.6], [1.4, 4.6], [0, 4.8]], 10, { smooth: true, ...T(0.5) });                               // каска
  m.push().move(0, 3.3, 2.1).rotX(Math.PI / 2); m.lathe([[0, 0], [0.8, 0], [0.8, 0.6], [0, 0.7]], 8, { tone: 0.95, code: C.LIT, id: 185 }); m.pop();   // лампа на каске
  m.pop();
  const rest = Math.PI * 0.92, ax = st === 'work' ? -0.9 + 1.2 * swing : st === 'turn' ? -0.2 + (rest + 0.2) * look : rest;      // руки с кайлом: бросил работу — кайло опущено
  for (const sx of [-1, 1]) m.tube([[sx * 3.4, 8, 0], [sx * 2.4, 5.6 + 2 * Math.cos(ax), 3 + 2 * Math.sin(ax)], [sx * 0.6, 4 + 4 * Math.cos(ax), 5 + 3 * Math.sin(ax)]], u => 1 - 0.3 * u, 5, CL);
  m.push().move(0, 4 + 4 * Math.cos(ax), 5 + 3 * Math.sin(ax)).rotX(-ax);
  m.tube([[0, -3, 0], [0, 6, 0]], 0.4, 4, T(0.4, { id: 186 })); m.tube([[0, 6, -3.4], [0, 6.6, 0], [0, 6, 3.4]], 0.45, 4, T(0.22, { id: 187 }));   // кайло
  m.pop();
  m.pop();
  m.pop();
  return m;
}
// насколько шахтёр обернулся: 0 — к забою, 1 — назад, по выработке
export function minerTurn(st, t) {
  if (st === 'see') return 1;
  if (st !== 'turn') return 0;
  return Math.sin(clamp(t / 0.8, 0, 1) * Math.PI / 2) * (t < MINER.LOOK - 0.6 ? 1 : clamp((MINER.LOOK - t) / 0.6, 0, 1));
}
// где свет лампы шахтёра: на шаг впереди головы — в забой или назад, по выработке
export function minerLamp(turn) {
  const { FLOOR: F, MINER: P } = U4, a = -Math.PI / 2 + turn * Math.PI, d = 5 + 13 * turn;            // к забою — у самой породы
  return { X: P.x + Math.sin(a) * d, Y: F + 22, Z: P.z + Math.cos(a) * d };
}
// канарейка на жёрдочке, клювом на север — с востока, откуда приходят, видна в профиль; поёт — прыгает и раскрывает клюв;
// молчит — сидит, нахохлившись
export function buildCanary(m, silent, tk) {
  const { FLOOR: F, CANARY: Cn } = U4, hop = silent ? 0 : Math.max(0, Math.sin(tk * 0.09)) * 0.5, dx = silent ? 0 : Math.sin(tk * 0.013) * 0.8;
  const open = !silent && Math.sin(tk * 0.37) > 0.1 ? 0.14 : 0, puff = silent ? 1.12 : 1, B = T(0.9, { id: 188 }), K = T(0.5, { id: 189 });
  m.push().move(Cn.x + dx, F + Cn.y + 0.12 + hop, Cn.z).rotY(Math.PI / 2);                     // вперёд — на север, переступает вдоль жёрдочки
  m.push().move(0, 0.75, 0).rotZ(-Math.PI / 2 + (silent ? 0.3 : 0.55)).scale(puff, 1, puff);
  m.lathe([[0, -1.1], [0.42, -0.85], [0.7, -0.15], [0.68, 0.45], [0.42, 0.92], [0, 1.08]], 8, { smooth: true, ...B });   // тушка
  m.pop();
  const hy = silent ? 1.25 : 1.5;
  m.push().move(0.95, hy, 0);
  m.lathe([[0, -0.44], [0.4, -0.3], [0.47, 0], [0.37, 0.3], [0, 0.44]], 8, { smooth: true, ...B });                     // голова
  m.tri([0.38, 0.06, -0.12], [0.38, 0.06, 0.12], [0.8, 0.04 + open * 0.6, 0], K);                                        // клюв: верх
  m.tri([0.38, -0.08, 0.1], [0.38, -0.08, -0.1], [0.72, -0.08 - open, 0], K);                                            //       низ
  m.pop();
  m.tri([-0.85, 0.35, -0.22], [-0.85, 0.35, 0.22], [-1.9, -0.2, 0], B);                                                   // хвост
  m.tri([-0.85, 0.35, 0.22], [-0.85, 0.35, -0.22], [-1.9, -0.2, 0], B);
  m.tube([[0.05, 0.25, -0.18], [0.1, -0.05, -0.18]], 0.06, 3, K);                                                        // лапки — к жёрдочке
  m.tube([[0.05, 0.25, 0.18], [0.1, -0.05, 0.18]], 0.06, 3, K);
  m.pop();
  return m;
}
// Писец-автомат: мальчик за столиком пишет одну строку; перо стоит, пока приходит шёпот (источник ниже)
export function buildScribe(m, writing, tk) {
  const { FLOOR: F, SCRIBE: P } = U4, s = writing ? Math.sin(tk * 0.21) : 0, along = writing ? (tk % 240) / 240 : 0.5;
  m.push().move(P.x, F + 5.2, P.z).rotY(Math.PI / 2);                                            // лицом на восток — к стеклу
  m.lathe([[2.4, 0], [2.6, 2.4], [2.2, 5.2], [1.2, 6.2]], 8, { ...T(0.22), cap: 'u' });                                            // камзол
  m.push().move(0, 6, 0.2).rotX(0.35);
  m.lathe([[0, 0], [1.3, 0.3], [1.5, 1.6], [1.2, 2.8], [0, 3.2]], 8, { smooth: true, ...T(0.84) });                                 // голова — фарфор, без черт
  m.lathe([[0, 1.6], [1.6, 1.8], [1.55, 2.9], [0, 3.4]], 8, { smooth: true, ...T(0.3) });                                           // волосы
  m.pop();
  m.tube([[2, 5, 0.6], [2.4, 3.4, 2.6], [1.6, 3.2, 4.4]], 0.5, 4, T(0.22));                                                       // левая — на столе
  const at = writing ? along : 0.5, hx = 3 - 6 * at, hz = 6 + s * 0.12;                                                              // перо — на конце строки
  m.tube([[-2, 5, 0.6], [-2.4, 3.6, 2.6], [hx + 0.3, 4, hz - 0.4]], 0.5, 4, T(0.22));                                              // правая пишет
  m.tube([[hx, 3.5, hz], [hx + 0.8, 6.2 + s * 0.3, hz - 0.8]], 0.12, 3, T(0.9, { id: 190 }));                                         // перо
  m.pop();
  const ly = F + 8.65, lx = P.x + 5;                                                                                                // лист на столике и строка — штриха
  m.quad([lx, ly, P.z - 3.4], [lx + 4.4, ly, P.z - 3.4], [lx + 4.4, ly, P.z + 3.4], [lx, ly, P.z + 3.4], T(0.9, { id: 191 }));
  const n = Math.floor(at * 12);
  for (let q = 0; q < n; q++) m.quad([lx + 0.8, ly + 0.02, P.z - 3 + q * 0.5], [lx + 1.2, ly + 0.02, P.z - 3 + q * 0.5], [lx + 1.2, ly + 0.02, P.z - 2.7 + q * 0.5], [lx + 0.8, ly + 0.02, P.z - 2.7 + q * 0.5], T(0.2, { id: 192 }));
  return m;
}

// ── место для движка изнанки (main.js): два конца — запад (подвал завода), восток (задняя дверь вагона 89 6), старт по концу ──
// Онкало (этап 6.2) — штрек на юг от линии и зал в граните: его места проверяются раньше мест убежища; в зале — граница
// бездны: ход по стуку сердца (шаг 0,85, превышение гасится), эхо гранита — дольше всех
const LINE_SEEN = new Set(['', 'cut', 'line']);
export const PLACE_U4 = { key: 'u4', entrance: 'factory_cellar', entrances: { west: 'factory_cellar', east: 'carriage_89' }, start: U4.START_W, starts: { west: U4.START_W, east: U4.START_E, ...lineStarts('u4') },
  floor: (X, Z) => (onkArea(X, Z, U4.LINE.half) ? onkFloor(X, Z, U4.FLOOR, U4.LINE.half) : u4Floor(X, Z)),
  area: (X, Z) => onkArea(X, Z, U4.LINE.half) || u4Area(X, Z), cold: () => 0,
  targets: () => u4Targets().map(t => (t.shown ? t : { ...t, shown: () => !ONK_AREAS.has(ONK_STATE.area) })).concat(onkTargets(U4.FLOOR), lineTargets('u4', () => LINE_SEEN.has(ONK_STATE.area))),   // сквозь гранит вещей убежища не видно; торец линии — только из неё и со среза
  build: m => { buildU4(m); buildOnkalo(m, U4.FLOOR, U4.LINE); return m; }, medium: a => (a === 'onkalo' ? 'charcoal' : u4Medium(a)),   // зал — бездна: уголь
  whispers: a => ONK_WHISPERS[a] || U4_WHISPERS[a] || null, echo: a => (ONK_WHISPERS[a] ? onkEcho(a) : u4Echo(a)),
  heart: a => a === 'onkalo', pace: a => (a === 'onkalo' ? MOSS_PACE : 1), drip: a => a !== 'onkalo', draft: (a, d) => (a === 'onkalo' ? 0 : d) };   // в бездне ни капели, ни сквозняка
