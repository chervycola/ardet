// ═══════════════════════════════════════
// ИЗНАНКА В ОБЪЁМЕ — движок и первый ломоть: U5 метро (слово автора 17.12: «Движок изнанки и метро»;
// план — weave/UNDERGROUND_3D_2026-12-17.md §8, этап 2; канон — weave/UNDERGROUND.md: метро и ритуалы тоннелей;
// слова — src/content/underside.js, src/world/underside.js, src/world/useActions.js, новых строк нет).
// Наверху странник смотрит прожектором, внизу — радаром (§0): свет только от уголька у руки, за его кругом ночь;
// дальше круга видно лишь эхом — стук проводит волну контуров по темноте (§4.4).
// Ломоть U5: заклеенный вход (сейчас · восток) → «под ленту» → стоящий эскалатор вниз → вестибюль (плитка с полосой
// потемнее, гранит в шахматку) → переход → платформа: скамья, табло без цифр, край, пути, тоннели.
// Поезд приходит к тому, кто не смотрит: на платформе стоять спиной к путям пять секунд; шевельнулся — поезда не было.
// Прошёл — на скамье билет «до колодца. туда.»; с билетом поезд забирает к колодцу городка, в один конец.
// Обратно — эскалатором, к заклеенному входу. У порога — подуть на уголёк (ритуал «Вдох на пороге»).
// Оси — как у сцены: X вправо, Y вверх, Z вперёд (взгляд при рыскании 0); начало — площадка под лентой.
// Чистые части (пол, стены, уголёк, стук, поезд) — без DOM: test/proto3d.mjs.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { UNDER_TEXT } from '../src/content/underside.js';
import { MURMURS, GREET_LINE } from '../src/world/underside.js';
import { useTexts } from '../src/world/useActions.js';

const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });

// ── план станции (единицы сцены: странник — 24 ростом, метр ≈ 14) ──
export const U5 = {
  LAND: { x0: -26, x1: 26, z0: -26, z1: 20, wall: 30, back: -30, h: 56 },        // площадка под лентой
  ESC: { z0: 20, z1: 380, drop: 200, lanes: [[-28, -5], [5, 28]], wall: 34, rib: 40 },   // стоящий эскалатор
  VEST: { x0: -86, x1: 86, z0: 380, z1: 516, wall: 90, h: 60 },                  // вестибюль
  PASS: { x0: -16, x1: 16, z0: 516, z1: 606, wall: 20, h: 36 },                  // переход к платформе
  PLAT: { x0: -296, x1: 296, z0: 606, z1: 696, end: 300, edge: 700, h: 70 },     // платформа
  TRACK: { z0: 700, z1: 790, y: -14, rails: [728, 762], far: 700 },              // пути: ниже платформы; тоннели — за торцами зала
  TOP: 206,                                                                    // площадка под лентой
  FLOOR: 6,                                                                    // пол станции — чуть выше нуля: у нуля шейдер форм прижимает тень к земле (это — для верха)
  BENCH: { x0: 40, x1: 80, z0: 606, z1: 622 },
  BOARD: { x0: -18, x1: 18, z: 600, y0: 38, y1: 48 },
  START: { x: 16, z: -8, yaw: 0, pitch: -8 },
};
const escY = z => U5.TOP - (z - U5.ESC.z0) * U5.ESC.drop / (U5.ESC.z1 - U5.ESC.z0);
// носитель пласта «переход» — экранный растр и строка, как у колец 8–9 (план §5.1)
export const U5_MEDIUM = 'video';

// пол под ногами: высота или null — там не стоят (стена, балюстрада, пути, порода)
export function u5Floor(X, Z) {
  const L = U5.LAND, E = U5.ESC, V = U5.VEST, P = U5.PASS, Q = U5.PLAT;
  if (X > L.x0 && X < L.x1 && Z > L.z0 && Z <= L.z1) return U5.TOP;
  if (Z > E.z0 && Z < E.z1 && E.lanes.some(([a, b]) => X > a && X < b)) return escY(Z);
  if (X > V.x0 && X < V.x1 && Z >= V.z0 && Z < V.z1) return U5.FLOOR;
  if (X > P.x0 && X < P.x1 && Z >= P.z0 && Z < P.z1) return U5.FLOOR;
  if (X > Q.x0 && X < Q.x1 && Z >= Q.z0 && Z < Q.z1) return U5.FLOOR;
  return null;
}
// где стоит: у площадки, на эскалаторе, в вестибюле, в переходе, на платформе
export function u5Area(X, Z) {
  if (Z < U5.ESC.z0) return 'landing';
  if (Z < U5.ESC.z1) return 'escalator';
  if (Z < U5.VEST.z1) return 'vestibule';
  if (Z < U5.PASS.z1) return 'passage';
  return 'platform';
}

// ── уголёк (канон): тёплая сердцевина и круг света; за четыре минуты круг сжимается на четверть, но не гаснет.
// Подул на пороге — пламя встаёт свечкой и за три секунды опадает. Сквозняк того, кто не поздоровался, сжимает круг ──
export const EMBER = { R: 150, K: 1.15, FADE: 240, LOSS: 0.25 };
export function emberLight(t, flare = 0, draft = 0) {
  const r = EMBER.R * (1 - EMBER.LOSS * Math.min(1, Math.max(0, t) / EMBER.FADE)) * (1 + 0.5 * flare) * (1 - 0.12 * draft);
  return { r, k: EMBER.K * (1 + 0.4 * flare) * (1 - 0.15 * draft), h: 1 + 1.2 * flare };
}
// вдох на пороге: подул (s = 0) — через секунду из глубины вдох, пламя встаёт и за три секунды опадает; бумажка — ещё через полторы
export const GREET = { INHALE: 1.0, LINE: 2.5 };
export const flareAt = s => { s -= GREET.INHALE; return s < 0 ? 0 : s < 0.4 ? s / 0.4 : s < 3.4 ? 1 - (s - 0.4) / 3 : 0; };

// ── стук — эхолот (§4.4, нов.): от руки идёт волна, по её ходу на миг проступают контуры — дальняя стена позже ближней.
// Частый стук мутит эхо: волна слабее. times — когда стучали (с) ──
export const KNOCK = { SPEED: 300, LIFE: 3.0 };
export function knockWave(times, t) {
  if (!times.length) return { r: 0, a: 0 };
  const t0 = times[times.length - 1], s = t - t0;
  if (s < 0 || s > KNOCK.LIFE) return { r: 0, a: 0 };
  const recent = times.filter(q => t0 - q < 3 && q <= t0).length;
  return { r: s * KNOCK.SPEED, a: (1 - s / KNOCK.LIFE) / recent };
}

// ── поезд к тому, кто не смотрит (канон, ритуал «Поезд за спиной»): на платформе спиной к путям, не шевелясь, пять секунд —
// и он проходит сзади четыре секунды. Шевельнулся — поезда не было. Без билета приходит раз за спуск и оставляет на скамье
// билет; с билетом в кармане — забирает. Tr: { still, pass, seen, bench }; c: { platform, back, moving, ticket }.
// Отдаёт событие: come — пошёл, gone — шевельнулся, ticket — прошёл, билет на скамье, ride — забрал ──
export const TRAIN = { STILL: 5, PASS: 4 };
export function trainStep(Tr, dt, c) {
  if (Tr.pass > 0) {
    if (c.moving) { Tr.pass = 0; Tr.still = 0; return 'gone'; }
    Tr.pass += dt;
    if (Tr.pass < TRAIN.PASS) return null;
    Tr.pass = 0; Tr.still = 0;
    if (c.ticket) return 'ride';
    Tr.bench = true; return 'ticket';
  }
  if (c.platform && c.back && !c.moving && (c.ticket || !Tr.seen)) {
    Tr.still += dt;
    if (Tr.still >= TRAIN.STILL) { Tr.seen = true; Tr.pass = 1e-6; return 'come'; }
  } else Tr.still = 0;
  return null;
}
// окна поезда: четыре пятна света идут вдоль путей за спиной и мелькают — окно, простенок, окно (канон: «в тоннеле
// мелькает свет окон»); s — секунды прохода
export function trainLights(s) {
  if (s <= 0 || s >= TRAIN.PASS) return [];
  const x = -1100 + s / TRAIN.PASS * 2200, out = [];
  for (let i = 0; i < 4; i++) {
    const xi = x - i * 70, win = Math.sin(xi * 0.09 + i * 1.7) > -0.1 ? 1 : 0.12;
    out.push({ X: xi, Y: U5.FLOOR + 22, Z: (U5.TRACK.z0 + U5.TRACK.z1) / 2, r: 160, k: 0.85 * win });
  }
  return out;
}

// ── шёпоты (канон: «В изнанке шёпоты гуще»): первый — через 15 с после спуска, потом раз в 20–40 с; обрывки строк места ──
export const WHISPER = { FIRST: 15, MIN: 20, MAX: 40 };
export const U5_WHISPERS = { landing: MURMURS.u5, escalator: MURMURS.u5, vestibule: MURMURS.u5, passage: MURMURS.u5, platform: MURMURS.metro };

// ── слова — канон дословно ──
const half = (s, i) => String(s).split('\n\n')[i] || String(s);
export const U5_TEXT = {
  sealed: useTexts.metro_sealed,                                        // сцена у входа: «под ленту»
  tape: { name: 'Заклеенный вход', look: 'Сквозь бумагу светло.' },     // из осмотра эскалатора (u_up_metro)
  top: { name: UNDER_TEXT.u_up_metro.name, look: half(useTexts.metro_sealed.text, 1) },   // «Эскалатор стоит. Снизу тянет сквозняком.»
  escalator: UNDER_TEXT.u_up_metro,
  tunnel: { name: 'Тоннель', look: half(UNDER_TEXT.u_cut_metro.look, 1) },   // «Из тоннеля тянет сквозняком. Далёкий свет не приближается.»
  ticket: UNDER_TEXT.u_ticket,
  greet: GREET_LINE,
  pass: 'Что-то длинное прошло сзади и стихло. На скамье рядом лежит картонный билет.',   // src/world/underside.js, ритуал метро
  back: 'Обратных не выдаём. Обратно все и так доезжают.',                               // src/main.js, выход у колодца
};
// вещи станции для осмотра и дела (оси сцены): use — дело, label — подпись кнопки, when — когда видна
export function u5Targets() {
  const F = U5.FLOOR;
  return [
    { id: 'u5_tape', X: 0, Y: U5.TOP + 12, Z: U5.LAND.back + 2, r: 26, ...U5_TEXT.tape, use: 'up', useLabel: '↑ наверх' },
    { id: 'u5_top', X: 16, Y: U5.TOP + 6, Z: U5.ESC.z0 - 4, r: 22, ...U5_TEXT.top, use: 'blow', useLabel: '☼ подуть на уголёк' },
    { id: 'u5_escalator', X: 16, Y: F + 8, Z: U5.ESC.z1 - 6, r: 26, ...U5_TEXT.escalator },
    { id: 'u5_tunnel', X: 0, Y: F - 6, Z: U5.PLAT.edge + 10, r: 40, ...U5_TEXT.tunnel },
    { id: 'u5_ticket', X: (U5.BENCH.x0 + U5.BENCH.x1) / 2, Y: F + 10, Z: (U5.BENCH.z0 + U5.BENCH.z1) / 2, r: 18, ...U5_TEXT.ticket, use: 'ticket', useLabel: 'взять', ticket: true },
  ];
}

// ── формы станции: один неподвижный меш ──
// стены, свод и пол без контура между плитами (один номер на поверхность); рёбра колец, ступени, балюстрады — со своим
export function buildU5(m) {
  const F = U5.FLOOR, L = U5.LAND, E = U5.ESC, V = U5.VEST, P = U5.PASS, Q = U5.PLAT, TR = U5.TRACK, TP = U5.TOP;
  const tile = T(0.58), band = T(0.3), granA = T(0.48), granB = T(0.3), ink = T(0.16);
  const wallX = (x, z0, z1, y0, y1, o) => m.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o);
  const wallZ = (z, x0, x1, y0, y1, o) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
  const floorQ = (x0, x1, z0, z1, y, o) => m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], o);
  // стена в плитке с полосой потемнее (канон: «плитка станции с полосой потемнее»)
  const tiledX = (x, z0, z1, y0, y1, id) => { wallX(x, z0, z1, y0, y0 + 14, { ...tile, id }); wallX(x, z0, z1, y0 + 14, y0 + 18, { ...band, id: id + 1 }); wallX(x, z0, z1, y0 + 18, y1, { ...tile, id }); };
  const tiledZ = (z, x0, x1, y0, y1, id) => { wallZ(z, x0, x1, y0, y0 + 14, { ...tile, id }); wallZ(z, x0, x1, y0 + 14, y0 + 18, { ...band, id: id + 1 }); wallZ(z, x0, x1, y0 + 18, y1, { ...tile, id }); };
  // гранит в шахматку (канон): клетки по 20, один номер — без линий между плитами
  const checker = (x0, x1, z0, z1, y, id) => {
    for (let x = x0; x < x1; x += 20) for (let z = z0; z < z1; z += 20) {
      const c = ((Math.floor((x - x0) / 20) + Math.floor((z - z0) / 20)) & 1) ? granA : granB;
      floorQ(x, Math.min(x + 20, x1), z, Math.min(z + 20, z1), y, { ...c, id });
    }
  };

  // ── площадка под лентой ──
  checker(-L.wall, L.wall, L.back, E.z0, TP, 11);
  wallX(-L.wall, L.back, E.z0, TP, TP + L.h, { ...tile, id: 13 }); wallX(L.wall, L.back, E.z0, TP, TP + L.h, { ...tile, id: 13 });
  floorQ(-L.wall, L.wall, L.back, E.z0, TP + L.h, { ...T(0.4), id: 14 });
  // проём входа: бумага, сквозь неё светло (своя светлая краска — видна и в темноте); ленты крест-накрест
  wallZ(L.back, -L.wall, -22, TP, TP + L.h, { ...tile, id: 15 }); wallZ(L.back, 22, L.wall, TP, TP + L.h, { ...tile, id: 15 }); wallZ(L.back, -22, 22, TP + 26, TP + L.h, { ...tile, id: 15 });
  wallZ(L.back - 0.5, -22, 22, TP, TP + 26, { tone: 1, code: C.LIT, id: 16 });
  const tape = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * 1.15, ny = dx / l * 1.15, z = L.back + 0.4;
    m.quad([a[0] - nx, TP + a[1] - ny, z], [b[0] - nx, TP + b[1] - ny, z], [b[0] + nx, TP + b[1] + ny, z], [a[0] + nx, TP + a[1] + ny, z], { tone: 0.2, code: C.NIGHT, id: 17 }); };
  tape([-21, 1], [21, 25]); tape([-21, 25], [21, 1]); tape([-21, 22], [6, 26]);           // третья — отклеилась и висит
  m.quad([6, TP + 26, L.back + 0.3], [10, TP + 26, L.back + 0.3], [12, TP + 14, L.back + 0.3], [8, TP + 14, L.back + 0.3], { tone: 0.2, code: C.NIGHT, id: 17 });

  // ── эскалатор: свод трубой, две ленты стоящих ступеней, балюстрада посередине с мёртвыми лампами ──
  const N = 18, dz = (E.z1 - E.z0) / N, prof = [[-E.wall, 0], [-E.wall, 22]];
  for (let k = 1; k < 8; k++) { const a = Math.PI - k * Math.PI / 8; prof.push([E.wall * Math.cos(a), 22 + E.wall * Math.sin(a)]); }
  prof.push([E.wall, 22], [E.wall, 0]);
  for (let i = 0; i < N; i++) {
    const za = E.z0 + i * dz, zb = za + dz, ya = escY(za), yb = escY(zb);
    for (let j = 0; j < prof.length - 1; j++) {
      const p = prof[j], q = prof[j + 1];
      m.quad([p[0], ya + p[1], za], [p[0], yb + p[1], zb], [q[0], yb + q[1], zb], [q[0], ya + q[1], za], { ...T(0.5), id: 20 });
    }
  }
  // рёбра свода — кольцами (шов кольца виден линией)
  for (let z = E.z0 + E.rib; z < E.z1; z += E.rib) {
    const y = escY(z);
    for (let j = 0; j < prof.length - 1; j++) {
      const p = prof[j], q = prof[j + 1], s = 0.94;
      m.quad([p[0] * s, y + p[1] * s, z - 1.5], [p[0] * s, y + p[1] * s, z + 1.5], [q[0] * s, y + q[1] * s, z + 1.5], [q[0] * s, y + q[1] * s, z - 1.5], { ...T(0.36), id: 21 });
    }
  }
  // ленты: наклонный пол и гребёнка ступеней
  for (const [a, b] of E.lanes) {
    m.quad([a, escY(E.z0), E.z0], [b, escY(E.z0), E.z0], [b, escY(E.z1), E.z1], [a, escY(E.z1), E.z1], { ...T(0.3), id: 22 });
    for (let z = E.z0 + 3; z < E.z1 - 2; z += 6) { const y = escY(z); m.box(a, y, z, b, y + 1.1, z + 1.4, T(0.46, { id: 23 })); }
  }
  // балюстрады вдоль лент (по наклону): посередине — с лампами-торшерами, по краям — у стен
  const slope = (x0, x1, h, o) => {
    for (let i = 0; i < N; i++) {
      const za = E.z0 + i * dz, zb = za + dz, ya = escY(za), yb = escY(zb);
      m.quad([x0, ya + h, za], [x1, ya + h, za], [x1, yb + h, zb], [x0, yb + h, zb], o);
      m.quad([x0, ya, za], [x0, ya + h, za], [x0, yb + h, zb], [x0, yb, zb], o);
      m.quad([x1, ya, za], [x1, yb, zb], [x1, yb + h, zb], [x1, ya + h, za], o);
    }
  };
  slope(-5, 5, 10, { ...T(0.38), id: 24 }); slope(-E.wall, -28, 10, { ...T(0.38), id: 25 }); slope(28, E.wall, 10, { ...T(0.38), id: 25 });
  for (let z = E.z0 + 22; z < E.z1 - 10; z += 44) {                     // лампы на балюстраде — мёртвые (канон)
    const y = escY(z) + 10;
    m.box(-0.6, y, z - 0.6, 0.6, y + 9, z + 0.6, T(0.3, { id: 26 }));
    m.box(-2.4, y + 9, z - 2.4, 2.4, y + 13, z + 2.4, T(0.62, { id: 27 }));
  }

  // ── вестибюль ──
  const VF = F, VC = F + V.h;
  checker(-V.wall, V.wall, V.z0, V.z1 + 4, VF, 30);
  floorQ(-V.wall, V.wall, V.z0, V.z1 + 4, VC, { ...T(0.42), id: 31 });
  tiledX(-V.wall, V.z0, V.z1 + 4, VF, VC, 32); tiledX(V.wall, V.z0, V.z1 + 4, VF, VC, 32);
  // задняя стена: проём эскалатора; передняя — проём перехода
  tiledZ(V.z0, -V.wall, -E.wall, VF, VC, 34); tiledZ(V.z0, E.wall, V.wall, VF, VC, 34); wallZ(V.z0, -E.wall, E.wall, F + 56, VC, { ...tile, id: 34 });
  tiledZ(V.z1 + 4, -V.wall, -P.wall, VF, VC, 36); tiledZ(V.z1 + 4, P.wall, V.wall, VF, VC, 36); wallZ(V.z1 + 4, -P.wall, P.wall, F + P.h, VC, { ...tile, id: 36 });

  // ── переход ──
  checker(-P.wall, P.wall, V.z1 + 4, P.z1 - 6, VF, 40);
  floorQ(-P.wall, P.wall, V.z1 + 4, P.z1 - 6, F + P.h, { ...T(0.42), id: 41 });
  tiledX(-P.wall, V.z1 + 4, P.z1 - 6, VF, F + P.h, 42); tiledX(P.wall, V.z1 + 4, P.z1 - 6, VF, F + P.h, 42);

  // ── платформа и пути ──
  const PZ0 = P.z1 - 6, PE = Q.edge, PC = F + Q.h, TY = F + TR.y;
  checker(-Q.end, Q.end, PZ0, PE - 12, F, 50);
  floorQ(-Q.end, Q.end, PE - 12, PE, F, { ...T(0.66), id: 51 });                     // край платформы — светлой полосой
  m.quad([-Q.end, TY, PE], [Q.end, TY, PE], [Q.end, F, PE], [-Q.end, F, PE], { ...T(0.24), id: 52 });   // торец края
  // ближняя стена с проёмом перехода и табло; дальняя стена за путями
  tiledZ(PZ0, -Q.end, -P.wall, F, PC, 53); tiledZ(PZ0, P.wall, Q.end, F, PC, 53); wallZ(PZ0, -P.wall, P.wall, F + P.h, PC, { ...tile, id: 53 });
  tiledZ(TR.z1, -Q.end, Q.end, TY, PC, 55);
  // свод зала вдоль путей
  const vault = [];
  for (let k = 0; k <= 8; k++) { const a = Math.PI - k * Math.PI / 8; vault.push([(PZ0 + TR.z1) / 2 + (TR.z1 - PZ0) / 2 * Math.cos(a), PC + 30 * Math.sin(a)]); }
  for (let x = -Q.end; x < Q.end; x += 50) for (let j = 0; j < vault.length - 1; j++) {
    const p = vault[j], q = vault[j + 1];
    m.quad([x, p[1], p[0]], [x + 50, p[1], p[0]], [x + 50, q[1], q[0]], [x, q[1], q[0]], { ...T(0.46), id: 57 });
  }
  // торцы зала: стена над платформой, над путями — устье тоннеля
  for (const s of [-1, 1]) {
    const x = s * Q.end;
    wallX(x, PZ0, PE, F, PC + 30, { ...tile, id: 58 });
    wallX(x, PE, TR.z1, F + 50, PC + 30, { ...tile, id: 58 });
    wallX(x, PE, PE + 6, TY, F + 50, { ...tile, id: 58 }); wallX(x, TR.z1 - 6, TR.z1, TY, F + 50, { ...tile, id: 58 });
  }
  // ложе путей, шпалы, рельсы — и в тоннели за торцами
  floorQ(-Q.end - TR.far, Q.end + TR.far, PE, TR.z1, TY, { ...ink, id: 60 });
  for (let x = -Q.end - TR.far; x < Q.end + TR.far; x += 14) m.box(x, TY, 718, x + 4, TY + 1.4, 772, T(0.2, { id: 61 }));
  for (const z of TR.rails) m.box(-Q.end - TR.far, TY + 1.4, z - 1, Q.end + TR.far, TY + 3.2, z + 1, T(0.52, { id: 62 }));
  // тоннели: труба с кольцами обделки (швы колец — линией)
  const tc = (PE + TR.z1) / 2, tr = (TR.z1 - PE) / 2 + 2, tube = [];
  for (let k = 0; k <= 10; k++) { const a = Math.PI + 0.25 - k * (Math.PI + 0.5) / 10; tube.push([tc + tr * Math.cos(a), TY + 6 + tr * Math.sin(a)]); }
  for (const s of [-1, 1]) for (let x = Q.end; x < Q.end + TR.far; x += 50) {
    const xa = s * x, xb = s * (x + 50);
    for (let j = 0; j < tube.length - 1; j++) {
      const p = tube[j], q = tube[j + 1];
      m.quad([xa, p[1], p[0]], [xb, p[1], p[0]], [xb, q[1], q[0]], [xa, q[1], q[0]], { ...T(0.4), id: 63 + ((x / 50) & 1) });
    }
  }
  // скамья у ближней стены (на ней ляжет билет) и табло без цифр над проёмом
  const B = U5.BENCH, SY = F + 8;
  m.box(B.x0, SY, B.z0 + 2, B.x1, SY + 1.6, B.z1 - 2, T(0.42, { id: 70 }));
  m.box(B.x0, SY + 1.6, B.z0 - 3, B.x1, SY + 12, B.z0 - 1.5, T(0.4, { id: 71 }));
  for (const x of [B.x0 + 3, B.x1 - 5]) m.box(x, F, B.z0 + 3, x + 2, SY, B.z1 - 3, T(0.24, { id: 72 }));
  const D = U5.BOARD;
  m.box(D.x0, F + D.y0, D.z, D.x1, F + D.y1, D.z + 3, T(0.22, { id: 73 }));
  m.box(D.x0 + 1.5, F + D.y0 + 1.5, D.z + 3, D.x1 - 1.5, F + D.y1 - 1.5, D.z + 3.3, T(0.34, { id: 74 }));   // табло без цифр
  return m;
}

// билет на скамье: картонка, светлая
export function buildTicket(m) {
  const B = U5.BENCH, x = (B.x0 + B.x1) / 2, z = (B.z0 + B.z1) / 2, y = U5.FLOOR + 9.65;
  m.box(x - 2.6, y, z - 1.6, x + 2.6, y + 0.25, z + 1.6, T(0.86, { id: 80 }));
  return m;
}
// уголёк у руки: язычок пламени свечой (тепло — сплошным); h — высота язычка; ash — в криосклепе огонёк становится пеплом
// (канон: «тёплых пятен ноль: огонёк странника становится пеплом, свет холодный и меньше»)
export function buildEmber(m, h = 1, ash = false) {
  const prof = [[0, -0.6], [0.7, -0.2], [0.8, 0.5], [0.55, 1.4 * h], [0.25, 2.2 * h], [0, 2.9 * h]];
  m.lathe(prof, 6, ash ? { tone: 0.7, code: C.BONE, id: 90 } : { tone: 0.9, code: C.CANDLE, id: 90 });
  return m;
}

// ── место для движка изнанки (main.js): вход наверху, старт, пол, где стоит, мороз, вещи, формы, носитель, шёпоты ──
export const PLACE_U5 = { key: 'u5', entrance: 'metro_sealed', start: U5.START, floor: u5Floor, area: u5Area, cold: () => 0, targets: u5Targets, build: buildU5, medium: () => U5_MEDIUM, whispers: a => U5_WHISPERS[a] || U5_WHISPERS.landing };
