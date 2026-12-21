// ═══════════════════════════════════════
// КАРТА ВАГОНЕТКИ — рисунок в буфер кодов (план weave/UNDERGROUND_CART_2026-12-19.md §5.2, §7; этап 0). Чистый модуль: без DOM
// и GL. Буфер — кадр целиком, w×h точек, RGBA: R — тон, G — код краски C (mesh.js) ×255, B = 0, A = 255 (у тепла — 0: тепло без
// контура, как в SOLID_FS и MODEL_FS). Дальше его кладёт в буфер сцены R.cartMap (render.js), и печатает тот же оттиск, что
// сцену: растр по экрану, носитель, пластина. Пишется только целыми точками: путей, текста, градиентов, сглаживания нет —
// сглаженный край дал бы чужую краску. Чистого вектора нет: нити гуляют, узелки неровные (канон: «чистый вектор» запрещён).
//   лицо мира — тоном: рваные кромки девяти колец, городок пятном, пять дорог пунктиром по их настоящему ходу, огонь штриховкой;
//   подземное — костью: трубы протяжками (сплошь — до дальней открытой станции, дальше «· · ·»), станции узелками (закрытая —
//   ночь в костяной кайме, открытая — квадратик LIT и рисунок места), узел — розетка из пяти устьев и круг с брусом, срезы —
//   поперечной нитью узором материала (известняк — точкой, бетон — косой штриховкой);
//   вещи — вагонетка брусом кости вдоль трубы, фигурка качает рычаг в такт; уголёк — одна точка СВЕЧИ, единственное тепло;
//   свет уголька — круг: тон лица внутри на ступень выше, снаружи на ступень ниже; мёртвые диоды — искры кости у уголька (только
//   на виде трубы); стук — кольцо поднятого тона.
// Два вида: весь диск (94 % кадра) — на круге и на станции; вид трубы (×2, меньше, если труба с рисунком не входит в 90 % кадра) —
// в пути. Смена — перестановкой; неподвижное перерисовывается только при перестановке, каждый кадр — вагонетка, уголёк, свет,
// искры, волна. Ни слова, ни числа, ни знака навигатора; карта не поворачивается: север сверху, восток справа.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { TOWN, RINGS_D, FIRE_W, townDist } from '../src/world/disc.js';
import { CART, cartPos, mouthAngle, solidTo } from './cart.js';

// коды краски в канале G: только из C — растр, ночь, кость, LIT (квадратики открытых станций), свеча (уголёк). Киновари нет
export const CODE = { RASTER: 0, NIGHT: Math.round(C.NIGHT * 255), BONE: Math.round(C.BONE * 255), LIT: Math.round(C.LIT * 255), CANDLE: Math.round(C.CANDLE * 255) };
// тон лица (доля кости в растре): мгла и пепел, кольца через одно чуть гуще; свет уголька — ступень вверх внутри круга, ступень
// вниз снаружи
export const TONE = { FACE: [0.18, 0.26], TOWN: 0.4, EDGE: 0.52, ROAD: 0.62, FIRE: 0.8, FIRE_GAP: 0.06, UP: 0.1, DOWN: 0.06 };
// величины — в точках кадра (кроме лица): знаки карты не растут с масштабом, растёт только мир
export const SIZE = { KNOT: 5, HUB_R: 6, MOUTH: 4, CUT: 6, CART: 7, DRAW_DISC: 18, DRAW_TUBE: 22, SPARK_OFF: 2, WAVE_W: 1.5, LANE: 2 };
// свет уголька на карте (§5.2): круг ≈1200 ед.; тускнеет, как велит канон: «за четыре минуты круг сжимается на четверть, но не гаснет»
export const LIGHT = { R: 1200, FADE: 240, LOSS: 0.25 };
// стук (§5.2, §5.7): кольцо поднятого тона расходится на ≈2500 ед. за 2 с и гаснет; частый стук мутит эхо
export const WAVE = { R: 2500, LIFE: 2, UP: 0.35 };
export const lightR = t => LIGHT.R * (1 - LIGHT.LOSS * Math.min(1, Math.max(0, t) / LIGHT.FADE));
// диск целиком: городок и кольца с огнём — в мерах карты мира
export const DISC = { cx: (TOWN.x0 + TOWN.x1) / 2, cy: (TOWN.y0 + TOWN.y1) / 2, w: TOWN.x1 - TOWN.x0 + 2 * (RINGS_D + FIRE_W), h: TOWN.y1 - TOWN.y0 + 2 * (RINGS_D + FIRE_W) };
// точка кадра — целое число точек экрана (main.js resize, «fine»): pix = round(√(w·h / (960·540)))
export const pixOf = (dw, dh) => Math.max(1, Math.round(Math.sqrt(dw * dh / (960 * 540))));

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fr = x => x - Math.floor(x);
const h2 = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const n1 = (x, seed) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return h2(i, seed) * (1 - s) + h2(i + 1, seed) * s; };

// рисунок места → точки карты: уменьшить до высоты hp точек, тон по яркости — тем же счётом, что у рисунка в объёме (render.js
// spriteTone: l^0,8 · 1,25); СВЕЧА, LIT и киноварь — тоже в тон по яркости (тепло на карте одно — уголёк). Самое тёмное (линии туши) —
// ночью, самое светлое — костью, прочее — растром, тон поднят (LIFT): постройка в ночи темна, и на «пепле» лица её силуэт иначе
// не читается — рисунок стоит светлее лица, а точка ночи вокруг даёт ему край. Отдаёт { w, h, code, tone }
export const SPRITE = { NIGHT: 0.12, BONE: 0.82, LIFT: [0.3, 0.7] };
export function spriteDots(sp, hp) {
  const f = hp / sp.h, W = Math.max(1, Math.round(sp.w * f)), H = Math.max(1, Math.round(hp));
  const code = new Uint8Array(W * H), tone = new Uint8Array(W * H);
  for (let j = 0; j < W * H; j++) code[j] = 255;                     // 255 — пусто
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor(x / f), x1 = Math.max(x0 + 1, Math.floor((x + 1) / f)), y0 = Math.floor(y / f), y1 = Math.max(y0 + 1, Math.floor((y + 1) / f));
    let a = 0, l = 0, n = 0;
    for (let yy = y0; yy < Math.min(y1, sp.h); yy++) for (let xx = x0; xx < Math.min(x1, sp.w); xx++) {
      const i = (yy * sp.w + xx) * 4, al = sp.data[i + 3] / 255;
      a += al; l += al * (0.299 * sp.data[i] + 0.587 * sp.data[i + 1] + 0.114 * sp.data[i + 2]) / 255; n++;
    }
    if (!n || a / n < 0.45) continue;
    const lum = Math.min(1, Math.pow(l / a, 0.8) * 1.25), j = y * W + x;
    if (lum < SPRITE.NIGHT) code[j] = CODE.NIGHT; else if (lum > SPRITE.BONE) code[j] = CODE.BONE; else { code[j] = CODE.RASTER; tone[j] = Math.round(clamp(SPRITE.LIFT[0] + SPRITE.LIFT[1] * lum, 0, 1) * 255); }
  }
  return { w: W, h: H, code, tone };
}

// карта: geo — { net (cart.js makeNet), open (Set открытых станций), ring (кольцо в точке карты), roads (ломаные [{x, y}]),
// sprites ({ id станции: { w, h, data RGBA } }) }; w×h — кадр
export function makeCartMap(geo, w, h) {
  const N = w * h, buf = new Uint8Array(N * 4);
  const M = { w, h, buf, view: null, V: null, views: new Map(), ms: { layout: 0, frame: 0 } };
  const net = geo.net, open = geo.open || new Set();
  const dots = {};                                                   // рисунки мест в двух величинах — по запросу
  const dotsOf = (id, hp) => { const k = id + ':' + hp; if (!(k in dots)) dots[k] = geo.sprites && geo.sprites[id] ? spriteDots(geo.sprites[id], hp) : null; return dots[k]; };
  const kDisc = 0.94 * Math.min(w / DISC.w, h / DISC.h);
  M.kDisc = kDisc;

  // ── вид: мера и середина; у трубы — ×2, но не больше, чем входит труба с рисунком места в 90 % кадра ──
  function frameOf(key) {
    if (key === 'disc') return { key, k: kDisc, ox: DISC.cx, oy: DISC.cy };
    const tb = net.tubes[key];
    let k = 2 * kDisc;
    for (let it = 0; it < 80; it++) {
      const bb = bboxOf(tb, k);
      if (bb.x1 - bb.x0 <= 0.9 * w && bb.y1 - bb.y0 <= 0.9 * h) return { key, k, ox: (bb.x0 + bb.x1) / 2 / k + tb.a.x, oy: (bb.y0 + bb.y1) / 2 / k + tb.a.y, bb };
      k *= 0.985;
    }
    const bb = bboxOf(tb, k);
    return { key, k, ox: (bb.x0 + bb.x1) / 2 / k + tb.a.x, oy: (bb.y0 + bb.y1) / 2 / k + tb.a.y, bb };
  }
  // охват трубы в точках кадра от узла (мера k): узел с розеткой, конечная, рисунки открытых станций
  function bboxOf(tb, k) {
    const R = SIZE.HUB_R + SIZE.MOUTH + 2;
    let x0 = -R, x1 = R, y0 = -R, y1 = R;
    const add = (x, y, rx, ry) => { x0 = Math.min(x0, x - rx); x1 = Math.max(x1, x + rx); y0 = Math.min(y0, y - ry); y1 = Math.max(y1, y + ry); };
    add(tb.ux * tb.L * k, tb.uy * tb.L * k, SIZE.KNOT, SIZE.KNOT);
    for (const S of tb.stations) {
      const p = { x: tb.ux * S.s * k, y: tb.uy * S.s * k };
      add(p.x, p.y, SIZE.CUT + 1, SIZE.CUT + 1);
      if (!open.has(S.id)) continue;
      const d = dotsOf(S.id, SIZE.DRAW_TUBE); if (!d) continue;
      const c = drawAt(tb, S, p, d);
      add(c.x, c.y, d.w / 2 + 1, d.h / 2 + 1);
    }
    return { x0, x1, y0, y1 };
  }
  // где лежит рисунок места (центр, точки кадра от узла): у конечной — дальше по трубе наружу; у проходной — сбоку, на той
  // стороне, где место стоит наверху; у узла — в самом широком просвете между устьями. Нить он не закрывает
  function drawAt(tb, S, p, d) {
    if (S.end) { const e = Math.abs(tb.ux) * d.w / 2 + Math.abs(tb.uy) * d.h / 2 + SIZE.KNOT + 2; return { x: p.x + tb.ux * e, y: p.y + tb.uy * e }; }
    const nx = -tb.uy, ny = tb.ux, side = (S.place.x - S.x) * nx + (S.place.y - S.y) * ny >= 0 ? 1 : -1;
    const e = Math.abs(nx) * d.w / 2 + Math.abs(ny) * d.h / 2 + SIZE.KNOT;
    return { x: p.x + side * nx * e, y: p.y + side * ny * e };
  }
  function hubDrawAt(d) {
    const B = net.mouths.map(m => net.tubes[m].bearing).sort((a, b) => a - b);
    let best = 0, at = 0;
    for (let i = 0; i < B.length; i++) { const a = B[i], b = i + 1 < B.length ? B[i + 1] : B[0] + 360, g = b - a; if (g > best) { best = g; at = a + g / 2; } }
    const u = at * Math.PI / 180, cx = Math.cos(u), cy = Math.sin(u), e = Math.abs(cx) * d.w / 2 + Math.abs(cy) * d.h / 2 + SIZE.HUB_R + 2;
    return { x: cx * e, y: cy * e };
  }

  // ── лицо мира: кольцо в каждой точке кадра (из геометрии диска) → тон и краска; одно на вид ──
  function face(V) {
    const t0 = now(), ring = new Uint8Array(N), tone = new Uint8Array(N), code = new Uint8Array(N);
    const far = RINGS_D + FIRE_W + 600;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const wx = V.ox + (x + 0.5 - w / 2) / V.k, wy = V.oy + (y + 0.5 - h / 2) / V.k;
      ring[y * w + x] = townDist(wx, wy) > far ? 11 : geo.ring(wx, wy);
    }
    const T = v => Math.round(v * 255);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, r = ring[i];
      if (r >= 11) { code[i] = CODE.NIGHT; continue; }
      if (r === 10) { tone[i] = T((x + y) % 4 === 0 ? TONE.FIRE : TONE.FIRE_GAP); continue; }   // огонь — штриховкой наискось
      if (r === 0) { tone[i] = T(TONE.TOWN); continue; }                                        // городок — пятном
      const e = (x + 1 < w && ring[i + 1] !== r && ring[i + 1] >= 1 && ring[i + 1] <= 9) || (y + 1 < h && ring[i + w] !== r && ring[i + w] >= 1 && ring[i + w] <= 9);
      tone[i] = T(e ? TONE.EDGE : TONE.FACE[r & 1]);                                             // кромка кольца — рваная, как у диска
    }
    // дороги — пунктиром по настоящему ходу: три точки есть, три нет
    for (const pts of geo.roads || []) {
      let run = 0, lx = null, ly = null;
      for (let i = 1; i < pts.length; i++) {
        const ax = (pts[i - 1].x - V.ox) * V.k + w / 2, ay = (pts[i - 1].y - V.oy) * V.k + h / 2, bx = (pts[i].x - V.ox) * V.k + w / 2, by = (pts[i].y - V.oy) * V.k + h / 2;
        const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L * 2));
        for (let j = 0; j <= n; j++) {
          const x = Math.floor(ax + (bx - ax) * j / n), y = Math.floor(ay + (by - ay) * j / n);
          if (x === lx && y === ly) continue;
          lx = x; ly = y; run++;
          if (x < 0 || y < 0 || x >= w || y >= h || run % 6 >= 3) continue;
          const q = y * w + x; if (ring[q] >= 1 && ring[q] <= 9) tone[q] = T(TONE.ROAD);
        }
      }
    }
    M.ms.face = now() - t0;
    return { ring, tone, code };
  }

  // ── неподвижное вида: лицо, рисунки мест, нити, узелки, срезы, розетка; из него — два буфера света (ниже и выше ступенью) ──
  const faces = new Map();                                            // лицо вида — одно на вид, считается раз (дорого: кольцо в каждой точке)
  const faceOf = key => { let f = faces.get(key); if (!f) { const V = frameOf(key); f = { V, F: face(V) }; faces.set(key, f); } return f; };
  M.prepare = key => { faceOf(key); };
  function build(key) {
    const t0 = now(), fc = faceOf(key), V = { ...fc.V }, F = fc.F, base = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) { base[i * 4] = F.code[i] === CODE.NIGHT ? 0 : F.tone[i]; base[i * 4 + 1] = F.code[i]; base[i * 4 + 3] = 255; }
    const P = (x, y) => [Math.round((x - V.ox) * V.k + w / 2 - 0.5), Math.round((y - V.oy) * V.k + h / 2 - 0.5)];
    const put = (x, y, code, tone = code === CODE.NIGHT ? 0 : 255) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; base[i] = tone; base[i + 1] = code; base[i + 3] = 255; };
    // подземное лежит в ночном русле: растр лица вокруг нити, узелка и круга вынут на точку — кость читается и на «пепле»
    const clear = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; if (base[i + 1] === CODE.RASTER) { base[i] = 0; base[i + 1] = CODE.NIGHT; } };
    V.hub = P(net.hub.x, net.hub.y);
    // рисунки открытых станций — до нитей: нить всегда поверх. Вокруг рисунка — точка ночи: на растре лица он не тонет
    const hp = key === 'disc' ? SIZE.DRAW_DISC : SIZE.DRAW_TUBE;
    V.draws = [];
    const stamp = (d, cx, cy, id) => {
      const x0 = Math.round(cx - d.w / 2), y0 = Math.round(cy - d.h / 2);
      for (let y = -1; y <= d.h; y++) for (let x = -1; x <= d.w; x++) {
        const inside = x >= 0 && y >= 0 && x < d.w && y < d.h && d.code[y * d.w + x] !== 255;
        if (inside) { const j = y * d.w + x; put(x0 + x, y0 + y, d.code[j], d.code[j] === CODE.RASTER ? d.tone[j] : undefined); continue; }
        let nb = false;
        for (let dy = -1; dy <= 1 && !nb; dy++) for (let dx = -1; dx <= 1 && !nb; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < d.w && Y < d.h && d.code[Y * d.w + X] !== 255) nb = true; }
        if (nb) put(x0 + x, y0 + y, CODE.NIGHT);
      }
      V.draws.push({ id, x0, y0, w: d.w, h: d.h });
    };
    for (const S of net.stations) {
      if (!open.has(S.id)) continue;
      const d = dotsOf(S.id, hp); if (!d) continue;
      if (S.hub) { const c = hubDrawAt(d); stamp(d, V.hub[0] + c.x, V.hub[1] + c.y, S.id); continue; }
      const tb = net.tubes[S.tube], p = { x: tb.ux * S.s * V.k, y: tb.uy * S.s * V.k }, c = drawAt(tb, S, p, d);
      stamp(d, V.hub[0] + c.x, V.hub[1] + c.y, S.id);
    }
    // нити труб: протяжка гуляет на точку вбок (шум вдоль нити), у концов — ровно; сплошь до дальней открытой станции, дальше «· · ·»
    V.threads = {};
    for (const m of net.mouths) {
      const tb = net.tubes[m], pts = [], ss = [], step = 0.5 / V.k, nx = -tb.uy, ny = tb.ux, Lp = tb.L * V.k;
      let lx = null, ly = null;
      for (let s = 0; s <= tb.L + 1e-6; s += step) {
        const sp = s * V.k, taper = clamp(Math.min(sp - SIZE.HUB_R - SIZE.MOUTH, Lp - sp) / 6, 0, 1);
        const off = Math.round(1.25 * (2 * n1(sp / 9, tb.bearing) - 1) * taper);
        const wx = tb.a.x + tb.ux * s, wy = tb.a.y + tb.uy * s, q = P(wx + nx * off / V.k, wy + ny * off / V.k);
        if (q[0] === lx && q[1] === ly) continue;
        lx = q[0]; ly = q[1]; pts.push(q[0], q[1]); ss.push(s);
      }
      V.threads[m] = { px: Int16Array.from(pts), s: Float32Array.from(ss) };
    }
    for (const m of net.mouths) { const T = V.threads[m], L = SIZE.LANE; for (let i = 0; i < T.s.length; i++) for (let dy = -L; dy <= L; dy++) for (let dx = -L; dx <= L; dx++) if (dx * dx + dy * dy <= L * L + 1) clear(T.px[i * 2] + dx, T.px[i * 2 + 1] + dy); }
    for (const m of net.mouths) {
      const T = V.threads[m], solid = solidTo(net, m, open);
      let nDot = 0;
      for (let i = 0; i < T.s.length; i++) {
        if (T.s[i] * V.k < SIZE.HUB_R + 1) continue;                                // в круге нити нет
        if (T.s[i] <= solid + 1e-6 || nDot++ % 3 === 0) put(T.px[i * 2], T.px[i * 2 + 1], CODE.BONE);
      }
    }
    // узел: розетка из пяти устьев — у каждого устья нить и пара щёк; круг — ночь в костяном ободе (брус по нему — в кадре)
    const [hx, hy] = V.hub, RR = SIZE.HUB_R + SIZE.MOUTH + 1;
    for (let y = -RR; y <= RR; y++) for (let x = -RR; x <= RR; x++) if (x * x + y * y <= RR * RR) clear(hx + x, hy + y);
    for (const m of net.mouths) {
      const tb = net.tubes[m], nx = -tb.uy, ny = tb.ux;
      for (let r = SIZE.HUB_R; r <= SIZE.HUB_R + SIZE.MOUTH; r++) put(Math.round(hx + tb.ux * r), Math.round(hy + tb.uy * r), CODE.BONE);
      for (const sg of [-1, 1]) for (let r = SIZE.HUB_R + 1; r <= SIZE.HUB_R + 2; r++) put(Math.round(hx + tb.ux * r + nx * sg * 1.6), Math.round(hy + tb.uy * r + ny * sg * 1.6), CODE.BONE);
    }
    for (let y = -SIZE.HUB_R - 1; y <= SIZE.HUB_R + 1; y++) for (let x = -SIZE.HUB_R - 1; x <= SIZE.HUB_R + 1; x++) {
      const d = Math.hypot(x, y) + 0.35 * (h2(x + hx, y + hy) - 0.5);
      if (d <= SIZE.HUB_R - 0.6) put(hx + x, hy + y, CODE.NIGHT);
      else if (d <= SIZE.HUB_R + 0.4) put(hx + x, hy + y, CODE.BONE);
    }
    if (open.has(net.hub.id)) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) put(hx + x, hy + y, CODE.LIT);   // узел — станция городка: открыт
    // станции: срез — поперечная нить узором материала; узелок — неровный: закрытый — ночь в костяной кайме, открытый — квадратик LIT
    V.knots = [];
    for (const S of net.stations) {
      if (S.hub) continue;
      const tb = net.tubes[S.tube], q = threadPx(V, S.tube, S.s), nx = -tb.uy, ny = tb.ux, RK = (SIZE.KNOT >> 1) + 1;
      for (let y = -RK; y <= RK; y++) for (let x = -RK; x <= RK; x++) clear(q[0] + x, q[1] + y);
      if (S.cut) for (let a = -2; a <= 2; a++) for (let b = -SIZE.CUT - 1; b <= SIZE.CUT + 1; b++) clear(Math.round(q[0] + tb.ux * a + nx * b), Math.round(q[1] + tb.uy * a + ny * b));
      if (S.cut) {
        for (let a = -1; a <= 1; a++) for (let b = -SIZE.CUT; b <= SIZE.CUT; b++) {
          const x = Math.round(q[0] + tb.ux * a + nx * b), y = Math.round(q[1] + tb.uy * a + ny * b);
          const on = S.cut === 'limestone' ? (((x + y) & 1) === 0 && (x & 1) === 0) : ((x + 2 * y) % 3 + 3) % 3 === 0;   // известняк — точкой, бетон — косой штриховкой
          if (on) put(x, y, CODE.BONE);
        }
      }
      const R = SIZE.KNOT >> 1, isOpen = open.has(S.id);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const rim = Math.abs(x) === R || Math.abs(y) === R, corner = Math.abs(x) === R && Math.abs(y) === R;
        if (corner && h2(q[0] + x, q[1] + y + S.s) < 0.7) continue;                     // узелок неровный: углы то есть, то нет
        put(q[0] + x, q[1] + y, rim ? CODE.BONE : isOpen ? CODE.LIT : CODE.NIGHT);
      }
      if (h2(q[0], S.s) < 0.5) put(q[0] + (h2(S.s, 1) < 0.5 ? R + 1 : -R - 1), q[1] + (h2(S.s, 2) < 0.5 ? 1 : -1), CODE.BONE);   // хвостик нити у узла
      V.knots.push({ id: S.id, x: q[0], y: q[1], open: isOpen });
    }
    // свет уголька: два буфера — лицо ступенью ниже (за кругом) и ступенью выше (в круге); краски, кроме растра, те же
    V.lo = new Uint8Array(base); V.hi = new Uint8Array(base);
    const up = Math.round(TONE.UP * 255), dn = Math.round(TONE.DOWN * 255);
    for (let i = 0; i < N; i++) if (base[i * 4 + 1] === CODE.RASTER) { V.lo[i * 4] = Math.max(0, base[i * 4] - dn); V.hi[i * 4] = Math.min(255, base[i * 4] + up); }
    M.ms.layout = now() - t0;
    return V;
  }
  // точка нити трубы при s (ед. от узла) — та же, что на рисунке: вагонетка лежит на нити
  function threadPx(V, key, s) {
    const T = V.threads[key], S = T.s; let lo = 0, hi = S.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m + 1; else hi = m; }
    if (lo > 0 && Math.abs(S[lo - 1] - s) < Math.abs(S[lo] - s)) lo--;
    return [T.px[lo * 2], T.px[lo * 2 + 1]];
  }
  M.threadPx = (key, s) => threadPx(M.V, key, s);

  // перестановка: вид сменился — неподвижное из памяти вида (или собрать)
  // в памяти — весь диск и вид, что сейчас (свет — два буфера кадра на вид); лицо прочих видов остаётся, их буферы — нет
  M.layout = key => {
    if (M.view === key && M.V) return M.V;
    let V = M.views.get(key);
    if (!V) { V = build(key); M.views.set(key, V); }
    for (const k of [...M.views.keys()]) if (k !== key && k !== 'disc') M.views.delete(k);
    M.view = key; M.V = V;
    return V;
  };
  M.toPx = (x, y) => { const V = M.V; return [Math.round((x - V.ox) * V.k + w / 2 - 0.5), Math.round((y - V.oy) * V.k + h / 2 - 0.5)]; };

  // ── кадр: свет, волна стука, брус круга, искры, вагонетка с фигуркой, уголёк. o — { t (с от начала спуска — свет тускнеет),
  // knocks (времена стуков, с), now (с), tick } ──
  M.draw = (st, o = {}) => {
    const t0 = now(), V = M.V, out = buf, k = V.k, W4 = w * 4;
    const cp = cartPos(net, st);
    const cq = st.at === 'hub' ? V.hub : threadPx(V, st.tube, st.s);
    // уголёк — в руке у фигурки, на носу вагонетки: свет — от него
    const ux = cp.ux, uy = cp.uy, ex = cq[0] + Math.round(ux * (SIZE.CART >> 1) + 0.0), ey = cq[1] + Math.round(uy * (SIZE.CART >> 1));
    const ember = [ex + Math.round(ux), ey + Math.round(uy)];
    // свет: ряд за рядом — за кругом буфер ниже ступенью, в круге — выше
    const R = lightR(o.t || 0) * k, R2 = R * R;
    for (let y = 0; y < h; y++) {
      const row = y * W4, dy = y + 0.5 - (ember[1] + 0.5);
      if (dy * dy >= R2) { out.set(V.lo.subarray(row, row + W4), row); continue; }
      const half = Math.sqrt(R2 - dy * dy), xa = clamp(Math.ceil(ember[0] + 0.5 - half - 0.5), 0, w), xb = clamp(Math.floor(ember[0] + 0.5 + half - 0.5) + 1, 0, w);
      if (xa > 0) out.set(V.lo.subarray(row, row + xa * 4), row);
      if (xb > xa) out.set(V.hi.subarray(row + xa * 4, row + xb * 4), row + xa * 4);
      if (xb < w) out.set(V.lo.subarray(row + xb * 4, row + W4), row + xb * 4);
    }
    const put = (x, y, code, tone = code === CODE.NIGHT ? 0 : 255) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; out[i] = tone; out[i + 1] = code; out[i + 3] = 255; };
    // стук: кольцо поднятого тона от вагонетки; последний стук, частые мутят эхо (сила делится, как у волны изнанки)
    const kn = o.knocks || [], tn = o.now || 0;
    if (kn.length) {
      const t1 = kn[kn.length - 1], s = tn - t1;
      if (s >= 0 && s <= WAVE.LIFE) {
        const recent = kn.filter(q => t1 - q < 3 && q <= t1).length, a = (1 - s / WAVE.LIFE) / recent, r = s / WAVE.LIFE * WAVE.R * k, up = Math.round(WAVE.UP * a * 255);
        const y0 = Math.max(0, Math.floor(cq[1] - r - 2)), y1 = Math.min(h - 1, Math.ceil(cq[1] + r + 2));
        for (let y = y0; y <= y1; y++) for (let x = Math.max(0, Math.floor(cq[0] - r - 2)); x <= Math.min(w - 1, Math.ceil(cq[0] + r + 2)); x++) {
          const d = Math.hypot(x - cq[0], y - cq[1]);
          if (Math.abs(d - r) > SIZE.WAVE_W) continue;
          const i = (y * w + x) * 4; if (out[i + 1] === CODE.RASTER) out[i] = Math.min(255, out[i] + up);
        }
      }
    }
    // брус круга в узле — по выбранному устью (на повороте — между устьями); квадратик LIT узла не трогает
    {
      const a = mouthAngle(net, st), bx = Math.cos(a), by = Math.sin(a), [hx, hy] = V.hub;
      for (let r = -SIZE.HUB_R + 1; r <= SIZE.HUB_R - 1; r += 0.5) { const x = Math.round(hx + bx * r), y = Math.round(hy + by * r); if (Math.abs(x - hx) <= 1 && Math.abs(y - hy) <= 1 && out[((y * w + x) * 4) + 1] === CODE.LIT) continue; put(x, y, CODE.BONE); }
    }
    // мёртвые диоды по своду ловят отблеск уголька — только на виде трубы (диоды через 100 ед. — 4,8 точки); гаснут за GLOW
    if (V.key !== 'disc' && st.at === 'tube' && V.threads[st.tube]) {
      const tb = net.tubes[st.tube], nx = -tb.uy, ny = tb.ux;
      for (const g of st.glints) {
        const age = st.t - g.t; if (age < 0 || age >= CART.GLOW) continue;
        if (h2(g.s, Math.floor(st.t * 14)) > 1.25 * (1 - age / CART.GLOW)) continue;       // искра мигает и гаснет
        const q = threadPx(V, st.tube, g.s);
        put(Math.round(q[0] + nx * SIZE.SPARK_OFF), Math.round(q[1] + ny * SIZE.SPARK_OFF), CODE.BONE);
      }
    }
    // вагонетка: брус кости вдоль трубы, без марки и надписи; фигурка (ночью по кости) качает рычаг в такт размаха
    {
      const L = SIZE.CART >> 1, nx = -uy, ny = ux;
      for (let a = -L; a <= L; a += 0.5) for (const b of [-1, 0, 1]) put(Math.round(cq[0] + ux * a + nx * b), Math.round(cq[1] + uy * a + ny * b), CODE.BONE);
      // рычаг: в рабочей части размаха — от носа к корме, дальше — обратно; стоит — посередине
      const ph = st.ph, arm = ph < 0 ? 0 : ph < CART.WORK ? 1.5 - 3 * ph / CART.WORK : -1.5 + 3 * (ph - CART.WORK) / (CART.T - CART.WORK);
      put(Math.round(cq[0] - ux * 0.5), Math.round(cq[1] - uy * 0.5), CODE.NIGHT);                                          // фигурка: стоит
      put(Math.round(cq[0] - ux * 0.5 + nx), Math.round(cq[1] - uy * 0.5 + ny), CODE.NIGHT);                                 // плечо
      put(Math.round(cq[0] + ux * arm - nx), Math.round(cq[1] + uy * arm - ny), CODE.NIGHT);                                 // рычаг в руках
    }
    // уголёк — одна сплошная точка СВЕЧИ, единственное тепло; R — тон под ним (приводка сдвигает тёплое, на его месте — что было)
    {
      const [x, y] = ember;
      if (x >= 0 && y >= 0 && x < w && y < h) { const i = (y * w + x) * 4, c = out[i + 1]; out[i] = c === CODE.RASTER ? out[i] : c === CODE.NIGHT ? 0 : 255; out[i + 1] = CODE.CANDLE; out[i + 3] = 0; }
      M.ember = ember;
    }
    M.cart = cq;
    M.ms.frame = now() - t0;
    return out;
  };
  return M;
}
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
