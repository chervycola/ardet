// ═══════════════════════════════════════
// ВЕЩИ КОЛЕЦ ОБЪЁМОМ — вторая партия: входы в подземье, поезд, мусорка, лунный дом.
// ═══════════════════════════════════════
import { TOWN_INK } from './townink.js';
import { setType } from './type.js';
import { C } from './mesh.js';

const hh = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const TAU = Math.PI * 2, q = Math.floor;

const BONE = { tone: 0.95, code: 0, emis: 0 }, BONE_D = { tone: 0.72, code: 0, emis: 0 };
const ASH = { tone: 0.5, code: 0, emis: 0 }, NIGHT = { tone: 0.04, code: 0, emis: 0 };
const DARK = { tone: 0.12, code: 0, emis: 0 };
const RED_S = { tone: 1, code: C.CINNABAR, emis: 0 };
const CANDLE = { tone: 1, code: C.CANDLE, emis: 0 };
const WOOD = { tone: 0.2, code: 0, emis: 0 }, STONE = { tone: 0.36, code: 0, emis: 0 };
const SOOT = { tone: 0.09, code: 0, emis: 0 }, STEEL = { tone: 0.46, code: 0, emis: 0 };
const IRON = { tone: 0.28, code: 0, emis: 0 }, RUST = { tone: 0.32, code: 0, emis: 0 };
const MGLA = { tone: 0.26, code: 0, emis: 0 }, MGLA_L = { tone: 0.34, code: 0, emis: 0 };
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });

// ── ОСТРОВ САЗАН: скала из воды, маяк, вилла, ворота тоннеля, причал ──
export function buildSazan(m, g) {
  // водная поверхность у подножия
  const wid = m.id();
  m.quad([-56, 0.3, -38], [56, 0.3, -38], [56, 0.3, 38], [-56, 0.3, 38], T(0.18, { id: wid }));
  // скала: неровный массив
  for (let k = 0; k < 14; k++) {
    const x = -42 + k * 6 + hh(k, 1, 801) * 3;
    const w = 5 + hh(k, 2, 801) * 4;
    const h = 12 + hh(k, 3, 801) * 18 + (k > 4 && k < 10 ? 8 : 0);
    const d = 10 + hh(k, 4, 801) * 12;
    m.box(x - w, 0, -d, x + w, h, d, T(0.4 + hh(k, 5, 801) * 0.16));
  }
  // плато — плоская вершина
  m.box(-36, 24, -20, 42, 26, 18, T(0.52));
  // маяк на правом краю
  m.box(34, 26, -4, 40, 50, 4, T(0.72));
  m.box(33, 50, -5, 41, 52, 5, T(0.56));
  m.box(35, 52, -3, 39, 56, 3, T(0.5));
  m.box(36.5, 56, -1.5, 37.5, 57, 1.5, T(0.86));
  // дом смотрителя у маяка
  m.box(24, 26, -6, 33, 32, 4, T(0.72));
  m.box(23.5, 32, -6.5, 33.5, 33, 4.5, T(0.5));
  m.box(26, 28, 4, 30, 31, 4.6, T(0.08));
  // вилла на плато: белые объёмы, стекло
  m.box(-30, 26, -16, 10, 36, 14, T(0.86));
  m.box(-30, 36, -16, 10, 37, 14, T(0.72));
  for (let k = 0; k < 5; k++) {
    const x = -26 + k * 8;
    m.box(x, 28, 14, x + 5, 34, 14.6, T(0.06));
  }
  // второй этаж — уже
  m.box(-20, 37, -12, 8, 46, 10, T(0.9));
  m.box(-20, 46, -12, 8, 47, 10, T(0.72));
  for (let k = 0; k < 3; k++) {
    const x = -16 + k * 8;
    m.box(x, 39, 10, x + 5, 44, 10.6, T(0.06));
  }
  // бассейн у края обрыва
  m.box(-34, 25, 14, -10, 27, 20, T(0.18, { code: C.GROUND }));
  m.box(-34, 27, 14, -10, 27.6, 14.5, T(0.72));
  m.box(-34, 27, 19.5, -10, 27.6, 20, T(0.72));
  // ворота тоннеля у воды
  m.box(-48, 0, -6, -38, 16, 6, T(0.44));
  m.box(-46, 2, -4, -40, 12, 4, NIGHT);
  // ржавая створка
  m.box(-46, 2, -4, -44, 12, -3.5, T(0.3));
  // причал
  const pid = m.id();
  m.box(-8, 0, -4, 0, 1.5, 4, T(0.3, { id: pid }));
  for (const z of [-3, 3]) m.box(-1, 0, z - 0.5, -0.2, 3, z + 0.5, T(0.16));
  // пальма на склоне
  m.tube([[-28, 10, 16], [-26, 20, 17], [-25, 28, 16]], 0.6, 4, T(0.22));
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU, r = 3 + hh(k, 1, 803) * 2;
    m.quad([-25, 28, 16], [-25 + Math.cos(a) * r, 26 - hh(k, 2, 803) * 3, 16 + Math.sin(a) * r],
      [-25 + Math.cos(a) * r, 26 - hh(k, 2, 803) * 3, 16 + Math.sin(a) * r],
      [-25, 28, 16], MGLA_L);
  }
  // доты на склоне
  for (const [dx, dz, dy] of [[0, -14, 16], [10, 10, 20], [-14, 8, 12]]) {
    m.lathe([[3, 0], [3, 2], [2, 3.5], [0, 4]], 6, { cap: 'u', ...T(0.4) });
    m.move(dx, dy, dz);
  }
  return m;
}

// ── КРАСНАЯ КОЛОННАДА: ряд колонн, арка, красный кирпич. Колонны — киноварь массой: ночью форма печатает их тоном
// краски («ночью киноварь только точками», таблица ниже: redMass) ──
export function buildColonnade(m, g) {
  const W = 28, D = 20, H = 38;
  // основание
  m.box(-W, 0, -D, W, 3, D, T(0.4));
  // колонны — 6 штук в ряд по фасаду
  for (let k = 0; k < 6; k++) {
    const x = -W + 4 + k * (2 * W - 8) / 5;
    m.lathe([[1.6, 3], [1.8, 5], [1.5, H - 3], [1.8, H - 1], [1.8, H]], 6, { cap: 'u', ...T(0.55, { code: C.CINNABAR }) });
    m.move(x, 0, D);
  }
  // антаблемент — горизонтальная перемычка
  m.box(-W, H, D - 3, W, H + 3, D + 1, T(0.52));
  m.box(-W - 0.5, H + 3, D - 3.5, W + 0.5, H + 4, D + 1.5, T(0.44));
  // стена за колоннами
  m.box(-W, 3, -D, W, H, D - 2, T(0.48));
  // арка по центру
  m.box(-6, 3, D - 3, 6, 24, D, NIGHT);
  m.box(-7, 24, D - 3.5, 7, 26, D + 0.5, T(0.6));
  // боковые ниши
  for (const sx of [-1, 1]) {
    const cx = sx * 16;
    m.box(cx - 4, 6, D - 3, cx + 4, 18, D - 1, T(0.08));
  }
  // ступени перед входом
  for (let s = 0; s < 3; s++) {
    m.box(-8 - s * 2, 0, D + s * 2 + 1, 8 + s * 2, 3 - s, D + s * 2 + 3, T(0.52));
  }
  return m;
}

// ── ВАГОН 89 6: товарный вагон, дверь сбоку, ступеньки у задней двери ──
export function buildCarriage(m, g) {
  const L = 28, W = 8, H = 20, GH = 5;
  // рама
  m.box(-L, 0, -W, L, GH, W, T(0.16));
  // колёсные тележки
  for (const x of [-L + 6, L - 6]) {
    for (const z of [-W, W]) {
      m.push().move(x, 3, z).rotX(Math.PI / 2);
      m.lathe([[2.5, -1.2], [2.5, 1.2]], 6, { cap: 'ud', ...T(0.1) });
      m.pop();
    }
  }
  // кузов — железный
  m.box(-L, GH, -W, L, H, W, T(0.36));
  m.box(-L, H, -W, L, H + 1, W, T(0.28));
  // дверь-сдвижная на борту
  m.box(-6, GH, W - 0.1, 6, GH + 12, W + 0.3, T(0.2));
  m.box(-6, GH + 12, W, 6, GH + 12.5, W + 0.4, T(0.3));
  // проём двери — тёмный
  m.box(7, GH, W - 0.3, 16, GH + 12, W, NIGHT);
  // задняя дверь со ступеньками
  m.box(-5, GH, -W - 0.3, 5, GH + 14, -W, T(0.2));
  for (let s = 0; s < 3; s++) m.box(-3, s * 2, -W - 2 - s * 1.5, 3, s * 2 + 1.5, -W, T(0.3));
  // номер «89» — штрихи на борту
  const nid = m.id();
  for (let k = 0; k < 4; k++) {
    const x = -16 + k * 4;
    m.quad([x, H - 5, W + 0.1], [x + 2.5, H - 5, W + 0.1], [x + 2.5, H - 2, W + 0.1], [x, H - 2, W + 0.1], T(0.8, { id: nid }));
  }
  // ржавчина
  for (let k = 0; k < 8; k++) {
    const x = -L + 2 + hh(k, 1, 821) * (2 * L - 4), z = (k & 1 ? 1 : -1) * (W + 0.05);
    m.quad([x, GH, z], [x + 5, GH, z], [x + 5, GH + 4, z], [x, GH + 4, z], T(0.3));
  }
  return m;
}

// ── ЛУННЫЙ ДОМ: высокий узкий дом, тёмная штукатурка, луна на стене. В мир не ставится (см. FIELD2_BUILDS):
// на этом месте стоит фигура Лунного ──
export function buildNocturnal(m, g) {
  const W = 12, D = 10, H = 48;
  // стены
  m.box(-W, 0, -D, W, H, D, T(0.3));
  // крыша двускатная
  m.push().move(0, H, 0);
  m.box(-W - 0.5, 0, -D - 0.5, W + 0.5, 1, D + 0.5, T(0.24));
  for (let k = 0; k < 6; k++) {
    const y = 1 + k * 1.5;
    const shrink = k * 1.8;
    m.box(-W + shrink, y, -D - 0.3, W - shrink, y + 1.5, D + 0.3, T(0.22));
  }
  m.pop();
  // дверь
  m.box(-4, 0, D, 4, 16, D + 0.6, T(0.08));
  m.box(-4.5, 16, D, 4.5, 17, D + 0.8, T(0.4));
  // окна: два ряда
  for (const y of [20, 34]) {
    for (const sx of [-1, 1]) {
      m.box(sx * 5 - 3, y, D, sx * 5 + 3, y + 5, D + 0.4, T(0.06));
      m.box(sx * 5 - 3.3, y + 5, D, sx * 5 + 3.3, y + 5.5, D + 0.6, T(0.44));
    }
  }
  // луна на стене: круглый квад
  const lid = m.id();
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU, r = 4;
    const a2 = (k + 1) / 8 * TAU;
    m.quad(
      [0, 42, D + 0.1],
      [Math.cos(a) * r, 42 + Math.sin(a) * r, D + 0.1],
      [Math.cos(a2) * r, 42 + Math.sin(a2) * r, D + 0.1],
      [0, 42, D + 0.1], T(0.86, { id: lid })
    );
  }
  // труба на крыше
  m.box(W - 4, H + 6, -2, W - 1, H + 14, 2, T(0.2));
  return m;
}

// ── ГАЗОВЫЙ ФОНАРЬ: чугунный столб, стекло наверху, решётка у основания ──
export function buildGasLamp(m, g) {
  const H = 42;
  // основание — квадратное
  m.box(-3, 0, -3, 3, 4, 3, T(0.3));
  // столб
  m.lathe([[1.4, 4], [1.2, 10], [1.0, H - 8], [1.2, H - 4]], 6, T(0.26));
  // рёбра у основания
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * TAU + Math.PI / 4;
    const dx = Math.cos(a) * 2.5, dz = Math.sin(a) * 2.5;
    m.box(dx - 0.3, 0, dz - 0.3, dx + 0.3, 6, dz + 0.3, T(0.22));
  }
  // фонарь наверху: стеклянная коробка
  m.box(-2.5, H - 4, -2.5, 2.5, H + 4, 2.5, T(0.08));
  m.box(-2.8, H + 4, -2.8, 2.8, H + 5, 2.8, T(0.3));
  m.box(-2.8, H - 5, -2.8, 2.8, H - 4, 2.8, T(0.3));
  // пламя внутри
  m.quad([-0.5, H - 2, 0], [0.5, H - 2, 0], [0.5, H + 2, 0], [-0.5, H + 2, 0], { ...CANDLE });
  // решётка в земле — спуск
  m.box(-6, -0.5, -6, 6, 0.5, 6, T(0.2));
  const gid = m.id();
  for (let k = 0; k < 5; k++) {
    const x = -4.5 + k * 2.2;
    m.box(x, -0.3, -4.5, x + 0.6, 0.6, 4.5, T(0.16, { id: gid }));
  }
  return m;
}

// ── ЗАКЛЕЕННЫЙ ВХОД МЕТРО: лестница вниз, козырёк, заклейка лентой ──
export function buildMetro(m, g) {
  const W = 22, D = 16;
  // козырёк входа
  m.box(-W, 0, -2, W, 3, D + 2, T(0.44));
  m.box(-W, 20, -2, W, 22, D + 4, T(0.4));
  // стены спуска
  m.box(-W, 0, D, -W + 2, 22, D + 2, T(0.48));
  m.box(W - 2, 0, D, W, 22, D + 2, T(0.48));
  // задняя стена
  m.box(-W, 0, -2, W, 22, 0, T(0.46));
  // ступени — уходят вниз
  for (let s = 0; s < 7; s++) {
    const y = -s * 2.5, z = D - s * 2;
    m.box(-W + 2, y, z - 2, W - 2, y + 1.5, z, T(0.5 - s * 0.05));
  }
  // темнота внизу
  m.box(-W + 2, -18, -2, W - 2, 0, D - 12, NIGHT);
  // перила
  for (const sx of [-1, 1]) {
    const x = sx * (W - 1);
    m.box(x - 0.4, 0, D + 2, x + 0.4, 24, D + 2.8, T(0.3));
    m.tube([[x, 24, D + 2.4], [x, 20, D - 2], [x, 14, D - 8]], 0.3, 3, T(0.26));
  }
  // лента-заклейка: X-образно
  const tid = m.id();
  m.quad([-W + 1, 4, D + 2.1], [W - 1, 4, D + 2.1], [W - 1, 6, D + 2.1], [-W + 1, 6, D + 2.1], T(0.86, { id: tid }));
  m.quad([-W + 1, 10, D + 2.1], [W - 1, 10, D + 2.1], [W - 1, 12, D + 2.1], [-W + 1, 12, D + 2.1], T(0.86, { id: tid }));
  m.quad([-W + 1, 16, D + 2.1], [W - 1, 16, D + 2.1], [W - 1, 18, D + 2.1], [-W + 1, 18, D + 2.1], T(0.86, { id: tid }));
  // над входом — полустёртый трафарет, рядом мелом кролик; буква погашена
  TOWN_INK.metro(m, { z: D + 4.05, zs: D + 2.05 });
  { const id = m.id(); setType(m, (u, v, n) => [u, 22.2 + v, D + 1 + n], 'М', { ...RED_S, id }, { face: 'sign', h: 5, x: 0, y: 0, align: 'c', way: 'cast', depth: 0.8, side: T(0.3, { id: m.id() }), n: 0 }); }
  return m;
}

// ── ПОДСОБКА ПАРКА: деревянная будка, дверь-морозилка, снег внутри ──
export function buildFreezer(m, g) {
  const W = 18, D = 14, H = 20;
  // стены
  m.box(-W, 0, -D, W, H, D, T(0.28));
  // крыша — плоская, чуть свесы
  m.box(-W - 1, H, -D - 1, W + 1, H + 1.5, D + 1, T(0.2));
  // дверь: массивная, с ручкой-рычагом
  m.box(-5, 0, D, 5, 14, D + 0.8, T(0.46));
  m.box(3, 7, D + 0.9, 4.5, 9, D + 2, T(0.3));
  m.box(-5.5, 14, D, 5.5, 14.8, D + 1, T(0.36));
  // окошко сбоку
  m.box(W, 8, -4, W + 0.4, 14, 4, T(0.06));
  m.box(W, 14, -4.5, W + 0.5, 14.6, 4.5, T(0.36));
  // иней на пороге
  const fid = m.id();
  for (let k = 0; k < 6; k++) {
    const x = -4 + k * 1.6, z = D + 0.1;
    m.quad([x, 0, z], [x + 1, 0, z], [x + 1, 1, z], [x, 1, z], T(0.88, { id: fid }));
  }
  // надпись — штрихи над дверью
  const lid = m.id();
  for (let k = 0; k < 8; k++) {
    const x = -8 + k * 2;
    m.quad([x, 15.5, D + 0.1], [x + 1.2, 15.5, D + 0.1], [x + 1.2, 17, D + 0.1], [x, 17, D + 0.1], T(0.14, { id: lid }));
  }
  // снег на крыше — неровные пятна
  for (let k = 0; k < 8; k++) {
    const x = -W + 2 + hh(k, 1, 841) * (2 * W - 4), z = -D + 2 + hh(k, 2, 841) * (2 * D - 4);
    const w = 2 + hh(k, 3, 841) * 3, d = 2 + hh(k, 4, 841) * 2;
    m.box(x, H + 1.5, z, x + w, H + 2 + hh(k, 5, 841) * 0.8, z + d, T(0.9));
  }
  return m;
}

// ── КРИПТА: каменный портал со стрельчатой аркой, ступени вниз в темноту ──
export function buildCrypt(m, g) {
  const W = 16, D = 14, H = 28;
  // портал — грубый камень
  m.box(-W, 0, -D, W, H, D, T(0.44));
  // скат по верху
  m.box(-W - 1, H, -D - 1, W + 1, H + 2, D + 1, T(0.4));
  m.box(-W + 2, H + 2, -D + 2, W - 2, H + 3.5, D - 2, T(0.38));
  // арка — проём
  m.box(-6, 0, D - 2, 6, 20, D + 1, NIGHT);
  // камни арки: клинья
  const aid = m.id();
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI;
    const x = Math.cos(a) * 7, y = 20 + Math.sin(a) * 4;
    m.box(x - 1.5, y - 1, D - 0.5, x + 1.5, y + 1, D + 0.5, T(0.5 + hh(k, 1, 851) * 0.1, { id: aid }));
  }
  // ступени вниз — видны через арку
  for (let s = 0; s < 6; s++) {
    const y = -s * 3, z = D - 2 - s * 2;
    const tone = 0.48 - s * 0.06;
    m.box(-5, y, z - 2, 5, y + 1.5, z, T(tone));
  }
  // таблички на стенах
  m.quad([-W + 1, 12, D + 0.1], [-W + 5, 12, D + 0.1], [-W + 5, 15, D + 0.1], [-W + 1, 15, D + 0.1], T(0.72));
  m.quad([W - 5, 8, D + 0.1], [W - 1, 8, D + 0.1], [W - 1, 11, D + 0.1], [W - 5, 11, D + 0.1], T(0.56));
  // иней на нижних ступенях
  const fid = m.id();
  for (let s = 3; s < 6; s++) {
    const y = -s * 3 + 1.6, z = D - 2 - s * 2;
    for (let k = 0; k < 4; k++) {
      const x = -4 + k * 2.5 + hh(k, s, 853) * 0.5;
      m.quad([x, y, z - 0.1], [x + 1.5, y, z - 0.1], [x + 1.5, y + 0.4, z - 0.1], [x, y + 0.4, z - 0.1], T(0.88, { id: fid }));
    }
  }
  // мох у порога
  for (let k = 0; k < 4; k++) {
    const x = -8 + hh(k, 1, 855) * 16, z = D + 1 + hh(k, 2, 855) * 2;
    m.box(x, 0, z, x + 2 + hh(k, 3, 855) * 2, 0.8, z + 1.5, MGLA);
  }
  return m;
}

// ── НИЛОМЕТР (канон weave/UNDERGROUND.md, U1: «сухая цистерна у бассейна»): квадратный колодец в низком парапете песчаника;
// в проёме — шкала паводков: восемь насечек, гуще книзу, над верхней — мел; слева — ступени витком вниз, в темноту.
// Ни воды, ни столба: река, которую он мерил, больше не поднимается. Землю в проёме колодца режет его дыра (NILO_HOLE) ──
export const NILO = { IN: 12, OUT: 15, PAR: 4, DEEP: 70 };
export const NILO_HOLE = [[-NILO.IN, -NILO.IN], [NILO.IN, -NILO.IN], [NILO.IN, NILO.IN], [-NILO.IN, NILO.IN]];
export function buildNilometer(m, g) {
  const { IN: A, OUT: B, PAR: P, DEEP: D } = NILO, y0 = g(0, 0), top = y0 + P;
  const gs = [[-B, -B], [B, -B], [B, B], [-B, B], [0, -B], [B, 0], [0, B], [-B, 0]].map(([x, z]) => g(x, z)), yb = Math.min(y0, ...gs) - 0.5;   // на склоне парапет садится на цоколь — не висит над землёй
  // парапет: четыре бруса песчаника, кладка без раствора
  m.box(-B, yb, -B, B, top, -A, T(0.54)); m.box(-B, yb, A, B, top, B, T(0.56)); m.box(-B, yb, -A, -A, top, A, T(0.5)); m.box(A, yb, -A, B, top, A, T(0.52));
  const sid = m.id(); for (let k = 0; k < 8; k++) { const a = -B + k * (2 * B / 8); for (const z of [-B - 0.02, B + 0.02]) m.quad([a, yb, z], [a, top, z], [a + 0.12, top, z], [a + 0.12, yb, z], T(0.2, { id: sid })); }   // швы кладки
  // колодец: стены вниз, темнее с глубиной; дна не видно
  const wall = (pts, t) => m.quad(pts[0], pts[1], pts[2], pts[3], T(t));
  for (let y = y0; y > y0 - D; y -= 10) { const yb = Math.max(y - 10, y0 - D), t = Math.max(0.06, 0.46 - (y0 - y) / D * 0.44);
    wall([[-A, y, -A], [A, y, -A], [A, yb, -A], [-A, yb, -A]], t); wall([[-A, y, A], [A, y, A], [A, yb, A], [-A, yb, A]], t * 0.9);
    wall([[-A, y, -A], [-A, y, A], [-A, yb, A], [-A, yb, -A]], t * 0.95); wall([[A, y, -A], [A, y, A], [A, yb, A], [A, yb, -A]], t * 0.85); }
  m.quad([-A, y0 - D, -A], [A, y0 - D, -A], [A, y0 - D, A], [-A, y0 - D, A], T(0.02, { code: C.NIGHT }));
  // шкала паводков на северной стене проёма: желобок, восемь насечек — гуще книзу; над верхней — мел каракулей, без букв
  { const z = -A + 0.08, gx = 2; m.quad([gx - 1, y0 - 2, z], [gx + 1, y0 - 2, z], [gx + 1, y0 - 52, z], [gx - 1, y0 - 52, z], T(0.12));
    let y = y0 - 50; for (const gap of [2, 2, 3, 3, 4, 5, 6, 7]) { y += gap * 1.4; m.quad([gx - 3, y - 0.25, z + 0.04], [gx + 3, y - 0.25, z + 0.04], [gx + 3, y + 0.25, z + 0.04], [gx - 3, y + 0.25, z + 0.04], T(0.03, { code: C.NIGHT })); }
    for (let k = 0; k < 7; k++) { const x0 = gx - 3.2 + k * 0.95, ya = y + 1.4 + Math.sin(k * 1.9) * 0.6, yb = y + 1.4 + Math.sin(k * 1.9 + 1.3) * 0.6; m.quad([x0, ya, z + 0.06], [x0 + 0.9, yb, z + 0.06], [x0 + 0.9, yb + 0.25, z + 0.06], [x0, ya + 0.25, z + 0.06], T(0.9, { code: C.BONE })); } }
  // ступени витком вниз — по левой (западной) стене, потом по южной: в темноту
  { const st = []; for (let k = 0; k < 9; k++) st.push(['w', -A + 2.5 + k * 2.6]); for (let k = 0; k < 8; k++) st.push(['s', -A + 2.5 + k * 2.6]);
    st.forEach(([w, u], k) => { const y = y0 - 2 - k * 3.4, t = Math.max(0.08, 0.5 - k * 0.026);
      if (w === 'w') m.box(-A, y - 0.8, u - 1.3, -A + 5, y, u + 1.3, T(t)); else m.box(u - 1.3, y - 0.8, A - 5, u + 1.3, y, A, T(t)); }); }
  return m;
}

// ── ТАБЛИЦА ──
export const FIELD2_BUILDS = [
  ['sazan', buildSazan, 1, [0, 0], [[-44, 44, -22, 22]], [-56, 56, -38, 38]],
  ['colonnade', buildColonnade, 1.2, [0, 0], [[-29, 29, -21, 22]], [-30, 30, -22, 24], { redMass: true }],   // колонны — киноварь массой: ночью тоном (render.js MODEL_FS uRedNight)
  ['carriage_89', buildCarriage, 1, [0, 0], [[-29, 29, -9, 9]], [-30, 30, -10, 12]],
  // nocturnal_home — место фигуры Лунного (как jester_home, sol_home, elder_home), а не дом: строка «лунного дома» прятала
  // его карточку, и вместо Лунного на равнине стоял дом без осмотра и разговора. Фигура — FIGURES.nocturnal (figures.js);
  // buildNocturnal ниже оставлен, но не ставится
  ['gas_grate', buildGasLamp, 1, [0, 0], [[-4, 4, -4, 4]], [-8, 8, -8, 8], { light: true }],
  ['metro_sealed', buildMetro, 1, [0, 0], [[-23, 23, -3, 19]], [-24, 24, -4, 20]],
  ['park_freezer', buildFreezer, 1, [0, 0], [[-19, 19, -15, 15]], [-20, 20, -16, 16]],
  ['crypt', buildCrypt, 1, [0, 0], [[-17, 17, -15, 15]], [-18, 18, -16, 16]],
  ['nilometer', buildNilometer, 1, [0, 0], [[-NILO.OUT, NILO.OUT, -NILO.OUT, NILO.OUT]], [-18, 18, -18, 18], { holes: [['p', ...NILO_HOLE]] }],
];
