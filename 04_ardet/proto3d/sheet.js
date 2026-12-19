// ═══════════════════════════════════════
// ЛИСТ ПО ЧАСУ (записка о рисовке эпох, weave/EPOCH_DRAWING_2026-12-19.md, смета п.6) — постройки колец ложатся
// в лист рисунков на свой час и перепечатываются, когда час сменился. Час — имя неба игры (world/sky.js skyAt:
// день, сумерки, ночь, рассвет): по нему рисунки игры зажигают огни сами, в живом слое (окно ночной смены
// прядильни горит «не днём», отель днём закрывает окно). Лампы и окна, написанные в неподвижном теле рисунка,
// игра не гасит никогда; здесь их зажигают в сумерки и гасят на рассвете — днём такое окно печатается без
// света, НОЧЬЮ, как дневная заплата окна отеля (sprites/arch/catastrophes.js). Огонь живого слоя горит, как
// нарисован, кроме ламп живого слоя (LIVE_LAMPS: лампады Софии — днём гаснут); тёплое тела, которое не лампа
// (угли, жар серверов), горит всегда. Живое при перепечатке не
// сдвигается: рисунок видит новый час, а шаг у него тот же, что при сборке листа (world/sky.js printPhase).
// Перепечатываются только ближние постройки, по одной-две за кадр; в текстуру и мипы — только изменённые точки ячейки.
// Чистый модуль: холсты ему дают снаружи. Проверки — test/proto3d.mjs.
// ═══════════════════════════════════════
import { skyAt, printPhase } from '../src/world/sky.js';

export const SHEET = {
  NEAR: 1600,      // ближе — перепечатать: лампа рисунка (3 точки × 2,4 постройки) отсюда — около двух точек кадра 960×540;
                   // дальше перемену почти не видно — допечатается, когда подойдёшь
  PER_FRAME: 2,    // карточек за кадр — не больше,
  MS: 4,           // и не дольше 4 мс (первая — всегда): замер в программной графике — кадр с перепечаткой 3–7 мс
  MIP: 5,          // мипы изменённого — до 5-го уровня (там точка — 32×32 листа); выше лампа — сотые доли точки, уровень прежний
  FADE: 2.5,       // свет перепечатанной лампы разгорается и гаснет за 2,5 с (main.js sheetStep): без вспышки; сама лампа — сплошное пятно, сразу
};
export const DARK = [13, 11, 10, 255];               // погасшее окно — НОЧЬ #0D0B0A
const CANDLE = [226, 138, 58];                        // СВЕЧА #E28A3A — так игра пишет лампы и окна (render/archlights.js)
// тёплое тела, которое не лампа: «угли сбережены» (sprites/arch/axial.js), «горячий коридор в щель» (sprites/arch/now.js)
export const WARM_ALWAYS = new Set(['вежа с бубном', 'серверный ангар']);
// лампы живого слоя: рисунок игры зажигает их в любой час (лампады в окнах кольца Софии мерцают и днём —
// sprites/arch/lightgarden.js sofiaLive), а записка (§3, кольцо 3: «гасить днём») просит дня без них. Плоскую игру не
// трогаем: днём лист гасит всю свечу такой постройки, как лампы тела (под лампадой в теле — НОЧЬ окна)
export const LIVE_LAMPS = new Set(['Айя-София']);

export const hourOf = p => skyAt(p).name;
// что горит в какой час: лампа и окно тела — от сумерек до рассвета; днём — нет
export const lampLit = hour => hour !== 'день';
export const isCandle = (d, k) => d[k + 3] > 200 && Math.abs(d[k] - CANDLE[0]) < 6 && Math.abs(d[k + 1] - CANDLE[1]) < 6 && Math.abs(d[k + 2] - CANDLE[2]) < 6;
const liveLamps = c => !!(c.thing.loc && LIVE_LAMPS.has(c.thing.loc.name));
// гаснет ли у карточки что-нибудь днём: лампы тела или лампы живого слоя (main.js: погасить при сборке днём, точки издалека)
export const hasLamps = c => !!(c.sheet && (c.sheet.mask || liveLamps(c)));

// рисовать на час p: рисунки игры видят этот час при любом шаге; после — час снова по шагу, что бы ни случилось
export function atPhase(p, fn) {
  printPhase(p);
  try { return fn(); } finally { printPhase(null); }
}

// тело карточки c (лист atlas.js: slot — ячейка; thing.body — тело без живого слоя) — один раз, в ячейку: от часа оно
// не зависит. По нему ищутся лампы; при перепечатке на него ложится одно живое (thing.over) — тело без запечённого
// холста красится миллисекундами, живое — долями миллисекунды
export function bodyOf(c, setCtx, canvasOf) {
  const T = c.thing, s = c.slot;
  if (!T.body || !T.over) return null;
  const cv = canvasOf(s.w, s.h), g = cv.getContext('2d', { willReadFrequently: true });   // тело читается обратно (getImageData): холст в памяти, без чтения с видеокарты
  g.translate(-Math.floor(T.x0), -Math.floor(T.y0));
  try { setCtx(g); T.body(g); } catch (e) { return null; }
  return g.getImageData(0, 0, s.w, s.h);
}

// лампы тела: точки СВЕЧИ в теле — номера в ячейке. null — ламп нет или тёплое тела не лампа
export function lampsOf(c, body) {
  const T = c.thing, s = c.slot;
  if (!body || (T.loc && WARM_ALWAYS.has(T.loc.name))) return null;
  const idx = [];
  for (let i = 0; i < s.w * s.h; i++) if (isCandle(body.data, i * 4)) idx.push(i);
  return idx.length ? Int32Array.from(idx) : null;
}

// есть ли в ячейке s листа (data — весь лист, W точек в строке) хоть одна точка СВЕЧИ: у неподвижной постройки без неё
// тело и не рисуют — от часа она не зависит
export function hasCandle(data, W, s) {
  for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) if (isCandle(data, (y * W + x) * 4)) return true;
  return false;
}

// погасить: точки маски, что в оттиске ещё СВЕЧА, — в НОЧЬ (что рисунок уже закрыл сам, не трогается)
export function douse(data, idx) {
  let n = 0;
  for (const i of idx) if (isCandle(data, i * 4)) { data.set(DARK, i * 4); n++; }
  return n;
}
// погасить всю свечу оттиска — у ламп живого слоя (LIVE_LAMPS): маски у них нет, живое кладёт лампы поверх тела
export function douseAll(data) {
  let n = 0;
  for (let k = 0; k < data.length; k += 4) if (isCandle(data, k)) { data.set(DARK, k); n++; }
  return n;
}

// напечатать карточку на фазу p: рисунок ложится заново (redraw) — на час p, тем же шагом, что при сборке листа: в ячейку —
// готовое тело (c.sheet.body), поверх — живое; нет тела — весь рисунок. Днём лампы тела гаснут, у ламп живого слоя — вся
// свеча, уже поверх живого. ctx — холст листа. Возвращает данные ячейки (RGBA, slot.w × slot.h)
export function printCard(ctx, c, p, setCtx, redraw = true) {
  const s = c.slot, T = c.thing, hour = hourOf(p), body = c.sheet.body;
  if (redraw) {
    if (body) ctx.putImageData(body, s.x, s.y); else ctx.clearRect(s.x, s.y, s.w, s.h);
    ctx.save();
    ctx.beginPath(); ctx.rect(s.x, s.y, s.w, s.h); ctx.clip();
    ctx.translate(s.x - Math.floor(T.x0), s.y - Math.floor(T.y0));
    try { atPhase(p, () => { setCtx(ctx); (body ? T.over : T.draw)(ctx); }); } catch (e) { /* не нарисовалось — как у buildAtlas */ }
    ctx.restore();
  }
  const img = ctx.getImageData(s.x, s.y, s.w, s.h);
  if (!lampLit(hour)) {
    const n = (c.sheet.mask ? douse(img.data, c.sheet.mask) : 0) + (liveLamps(c) ? douseAll(img.data) : 0);
    if (n) ctx.putImageData(img, s.x, s.y);
  }
  c.sheet.hour = hour;
  return img.data;
}

// данные ячейки — в данные листа (data — весь лист, W точек в строке)
export function intoSheet(data, W, s, cell) {
  for (let j = 0; j < s.h; j++) data.set(cell.subarray(j * s.w * 4, (j + 1) * s.w * 4), ((s.y + j) * W + s.x) * 4);
}

// где новый оттиск ячейки s разошёлся с листом: рамка изменённых точек в точках листа или null — оттиск тот же.
// В текстуру и в мипы уходит только она: у лампы это несколько точек, а не вся постройка
export function changed(data, W, s, cell) {
  const a = new Uint32Array(data.buffer, data.byteOffset, data.length >> 2), b = new Uint32Array(cell.buffer, cell.byteOffset, cell.length >> 2);
  let x0 = s.w, y0 = s.h, x1 = -1, y1 = -1;
  for (let j = 0; j < s.h; j++) for (let i = 0, ra = (s.y + j) * W + s.x, rb = j * s.w; i < s.w; i++) {
    if (a[ra + i] === b[rb + i]) continue;
    if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j;
  }
  return x1 < 0 ? null : { x: s.x + x0, y: s.y + y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
// рамка r листа — плотными строками RGBA (так её берёт texSubImage2D)
export function cut(data, W, r) {
  const out = new Uint8Array(r.w * r.h * 4);
  for (let j = 0; j < r.h; j++) out.set(data.subarray(((r.y + j) * W + r.x) * 4, ((r.y + j) * W + r.x + r.w) * 4), j * r.w * 4);
  return out;
}

// ключ оттиска карточки — свёртка её точек в листе (FNV-1a по словам RGBA): одинаковый оттиск — тот же ключ. По нему
// свет карточки считается один раз на оттиск (main.js lightCard), а не на каждую перепечатку
export function printKey(data, W, c) {
  const u = new Uint32Array(data.buffer, data.byteOffset, data.length >> 2);
  let h = 0x811c9dc5;
  for (let y = c.v0; y < c.v1; y++) for (let i = y * W + c.u0, e = y * W + c.u1; i < e; i++) h = Math.imul(h ^ u[i], 16777619);
  return h >>> 0;
}

// напечатана ли карточка так, как надо в час hour: у неподвижной постройки (still) час меняет одно горение ламп —
// сумерки, ночь и рассвет её не перепечатывают; живой слой рисунка — по каждому часу
export const fresh = (c, hour) => (c.sheet.still ? lampLit(c.sheet.hour) === lampLit(hour) : c.sheet.hour === hour);

// что перепечатать в этот кадр: карточки, напечатанные не так, как надо в этот час, ближе near к глазу (ex, ez — оси
// сцены), ближние первыми и не больше n. Дальние ждут, пока к ним подойдут
export function due(list, hour, ex, ez, near = SHEET.NEAR, n = SHEET.PER_FRAME) {
  const got = [];
  for (const c of list) {
    if (fresh(c, hour)) continue;
    const d = Math.hypot(c.X - ex, c.Z - ez);
    if (d <= near) got.push([d, c]);
  }
  got.sort((a, b) => a[0] - b[0]);
  return got.slice(0, n).map(q => q[1]);
}

// мипы рамки (x, y, w, h): она, расширенная до кратной 2^L, и уровни 1…L в ней — средним 2×2 от данных уровня 0
// (data — весь лист W×H, RGBA по строкам), как generateMipmap. Уровни выше L и всё за рамкой не трогаются
export function mipsOf(data, W, H, x, y, w, h, L = SHEET.MIP) {
  const q = 1 << L, X0 = Math.floor(x / q) * q, Y0 = Math.floor(y / q) * q;
  const X1 = Math.min(W, Math.ceil((x + w) / q) * q), Y1 = Math.min(H, Math.ceil((y + h) / q) * q);
  let cw = X1 - X0, ch = Y1 - Y0, cur = new Uint32Array(cw * ch);
  const src = new Uint32Array(data.buffer, data.byteOffset, data.length >> 2);
  for (let j = 0; j < ch; j++) cur.set(src.subarray((Y0 + j) * W + X0, (Y0 + j) * W + X1), j * cw);
  const out = [], M = 0x00FF00FF, R2 = 0x00020002;
  for (let l = 1; l <= L; l++) {
    const nw = cw >> 1, nh = ch >> 1;
    if (!nw || !nh) break;
    const nx = new Uint32Array(nw * nh);
    // четыре точки — одним словом каждая: краски через одну (красная и синяя, зелёная и прозрачность) складываются
    // в 16-битных дорожках, без переноса в соседнюю
    for (let j = 0; j < nh; j++) for (let i = 0, a = 2 * j * cw; i < nw; i++, a += 2) {
      const p0 = cur[a], p1 = cur[a + 1], p2 = cur[a + cw], p3 = cur[a + cw + 1];
      const lo = (p0 & M) + (p1 & M) + (p2 & M) + (p3 & M) + R2, hi = ((p0 >>> 8) & M) + ((p1 >>> 8) & M) + ((p2 >>> 8) & M) + ((p3 >>> 8) & M) + R2;
      nx[j * nw + i] = ((lo >>> 2) & M) | (((hi >>> 2) & M) << 8);
    }
    out.push({ level: l, x: X0 >> l, y: Y0 >> l, w: nw, h: nh, data: new Uint8Array(nx.buffer) });
    cur = nx; cw = nw; ch = nh;
  }
  return out;
}
