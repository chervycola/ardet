// ═══════════════════════════════════════
// ЧЁРНЫЙ ТЮЛЬПАН НА КУХНЕ (неон · равнина; weave/DEATH_SIGNS_2026-12-18.md §3.3) — вещь без слов.
// «На подоконнике единственного тёплого окна стоит тюльпан в горшке, тёмный, почти чёрный. Ночью над домом низко
// проходит тяжёлый винтовой самолёт, стёкла кухни отзываются дрожью — и всё».
// Окно — та, что горит одна: кухня на шестом этаже панельной девятиэтажки (рисунок игры, sprites/arch/neon.js:
// «Горит одна кухня, на шестом»). main.js находит её по тёплой краске рисунка на лице постройки и ставит сюда горшок
// на отлив подоконника: снизу тюльпан — тёмный силуэт на тёплом. Ни таблички, ни осмотра, ни звука, пока самолёт
// не прошёл; прозвища и номера груза мир не произносит (риск канона в записке).
// Чистый модуль: меш и часы, без DOM. Проверки — test/proto3d.mjs.
// ═══════════════════════════════════════
const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });

// окно в рисунке: тёплая краска (свеча канона #E28A3A) — её рамка в точках карточки
export const isCandle = (r, g, b) => r >= 200 && g >= 110 && g <= 170 && b <= 90;
export function warmBox(data, AS, card) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < card.h; y++) for (let x = 0; x < card.w; x++) {
    const i = ((card.v0 + y) * AS + card.u0 + x) * 4;
    if (data[i + 3] >= 102 && isCandle(data[i], data[i + 1], data[i + 2])) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}
// точка на лице постройки, как её ставит archvol.js (vert): x, y — точки карточки (y вниз), z — от лица (линии земли
// рисунка) наружу, назад — в минус; at — место объёма { X, Y, Z, scale, rot }, D — глубина объёма по плану (archDepth)
export function facePoint(card, at, D, x, y, z = 0) {
  const sc = at.scale ?? 1, rot = at.rot ?? 0, cr = Math.cos(rot), sr = Math.sin(rot), pz = at.Z - D * sc / 2;
  const wx = (x - card.w / 2) * sc, wz = z * sc + D * sc / 2;
  return [at.X + wx * cr + wz * sr, at.Y + (card.h - y) * sc, pz - wx * sr + wz * cr];
}

// глубина окна в объёме: стена вокруг окна и стекло (дно ниши) — по вершинам объёма в рамке окна (archvol.js кладёт
// лицо дома не на линию земли: у панельного дома стена с окнами — на шесть с лишним точек глубже цоколя)
// вершина объёма — обратно в точки рисунка (x, y; y вниз) и глубину от лица z: обратный ход facePoint
function cardOf(vol, card, at, D) {
  const sc = at.scale ?? 1, cr = Math.cos(at.rot ?? 0), sr = Math.sin(at.rot ?? 0), pz = at.Z - D * sc / 2;
  return (i, o = [0, 0, 0]) => {
    const dx = vol.pos[i] - at.X, dz = vol.pos[i + 2] - pz, wx = dx * cr - dz * sr, wz = dx * sr + dz * cr;
    o[0] = wx / sc + card.w / 2; o[1] = card.h - (vol.pos[i + 1] - at.Y) / sc; o[2] = (wz - D * sc / 2) / sc; return o;
  };
}
export function windowDepth(vol, card, at, D, wb) {
  const to = cardOf(vol, card, at, D), v = [0, 0, 0];
  let wall = -1e9, back = 1e9;
  for (let i = 0; i < vol.pos.length; i += 3) {
    const [x, y, z] = to(i, v);
    if (x < wb.x0 - 1.01 || x > wb.x1 + 1.01 || y < wb.y0 - 1.01 || y > wb.y1 + 1.01) continue;
    wall = Math.max(wall, z); back = Math.min(back, z);
  }
  return wall > -1e9 ? { wall, back } : null;
}
// лицо над точкой рисунка (px, py): самая передняя грань объёма, чья проекция на рисунок её накрывает, — её z там.
// Окно бывает написано на рельефе перед стеной (у «вокзала двух часов» касса — на поясе намако перед нишей): углов рельефа
// в рамке окна нет, и по одним вершинам свет уходил бы в толщу пояса (ревью тюльпана). Нет такой грани — null
export function faceZAt(vol, card, at, D, px, py) {
  if (!vol.idx) return null;
  const to = cardOf(vol, card, at, D), a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
  let best = null;
  for (let t = 0; t + 2 < vol.idx.length; t += 3) {
    to(vol.idx[t] * 3, a); to(vol.idx[t + 1] * 3, b); to(vol.idx[t + 2] * 3, c);
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-9) continue;                                                            // грань ребром к рисунку
    const l1 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / det;
    const l2 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / det, l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const z = l1 * a[2] + l2 * b[2] + l3 * c[2];
    if (best === null || z > best) best = z;
  }
  return best;
}
// толщина постройки на высоте точки рисунка (px, py): самое большее расстояние от оси — середины её толщи — до стены по кругу, не дальше far, в точках рисунка. Стен на этой высоте нет — ноль.
// Огонь фонаря выносится к глазу на столько (beacons.js): маяк стоит лицом к городку, а с южной дороги видна его спина — и своя же стена закрывала огонь (30.12)
export function girthAt(vol, card, at, D, px, py, far, n = 24) {
  if (!vol.idx) return 0;
  const to = cardOf(vol, card, at, D), p = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], rays = Array.from({ length: n }, (_, k) => [Math.cos(k * 2 * Math.PI / n), Math.sin(k * 2 * Math.PI / n)]); let best = 0;
  for (let t = 0; t + 2 < vol.idx.length; t += 3) {
    for (let k = 0; k < 3; k++) to(vol.idx[t + k] * 3, p[k]);
    const cut = [];                                                                                  // грань на этой высоте — отрезок
    for (let k = 0; k < 3; k++) { const a = p[k], b = p[(k + 1) % 3]; if ((a[1] < py) !== (b[1] < py)) { const s = (py - a[1]) / (b[1] - a[1]); cut.push([a[0] + (b[0] - a[0]) * s - px, a[2] + (b[2] - a[2]) * s + D / 2]); } }
    if (cut.length < 2) continue;
    const [[x0, z0], [x1, z1]] = cut, ex = x1 - x0, ez = z1 - z0;
    for (const [c, s] of rays) { const d = c * ez - s * ex; if (Math.abs(d) < 1e-9) continue; const r = (x0 * ez - z0 * ex) / d, w = (x0 * s - z0 * c) / d; if (w >= -1e-6 && w <= 1 + 1e-6 && r > best && r <= far) best = r; }
  }
  return best;
}

// ── форма: тюльпан стоит в проёме окна на подоконнике, перед стеклом — тёмный силуэт на тёплом. Горшок ближе к краю,
// стебель, два листа, бутон — закрытый, почти чёрный. ww — ширина окна, depth — глубина проёма (точки мира); оси —
// у стекла, по низу окна: x вдоль стены, z — наружу. shake 0…1 — дрожь (самолёт), tk — шаги
export const TULIP = { POT: 2.4, STEM: 4.6, CUP: 3.0, WW: 14.4 };                                  // окно WW точек (дом в мере 2,4): тюльпан в горшке — две трети его
export function buildTulip(m, ww, depth = 4, shake = 0, tk = 0) {
  const sill = T(0.4, { id: m.id() }), pot = T(0.2, { id: m.id() }), leaf = T(0.1, { id: m.id() }), cup = T(0.05, { id: m.id() });
  m.box(-ww / 2, -0.3, 0, ww / 2, 0.05, depth + 0.5, sill);                                           // подоконник — доска по низу проёма, чуть наружу
  const jx = shake * 0.16 * Math.sin(tk * 2.9), jz = shake * 0.1 * Math.sin(tk * 3.7 + 1), lean = shake * 0.05 * Math.sin(tk * 2.3 + 0.5);
  m.push().move(ww * 0.2 + jx, 0.05, Math.min(1.4, depth * 0.4) + jz).rotZ(lean).scale(Math.min(1, ww / TULIP.WW));   // дом сжат соседом — окно меньше, и тюльпан с ним
  m.lathe([[0.62, 0], [0.82, TULIP.POT * 0.86], [0.9, TULIP.POT * 0.86], [0.9, TULIP.POT]], 8, { ...pot, cap: 'd' });   // горшок с бортиком
  const top = TULIP.POT + TULIP.STEM, bx = 0.18;
  m.tube([[0, TULIP.POT - 0.2, 0], [0.08, TULIP.POT + TULIP.STEM * 0.5, 0.05], [bx, top, 0]], 0.1, 4, leaf);   // стебель
  for (const sd of [-1, 1]) {                                                                         // листья — у земли горшка, врозь
    const a = sd * 0.55; m.push().move(0, TULIP.POT, 0).rotY(a).rotZ(sd * 0.32);
    m.taper(-0.06, -0.32, 0.06, 0.32, 0, -0.04, -0.06, 0.04, 0.06, TULIP.STEM * 0.72, leaf); m.pop();
  }
  // бутон: закрытая чаша, три лепестка остриём вверх — почти чёрный
  m.push().move(bx, top, 0);
  m.lathe([[0.18, 0], [0.62, TULIP.CUP * 0.28], [0.7, TULIP.CUP * 0.62], [0.48, TULIP.CUP * 0.92], [0.2, TULIP.CUP]], 7, { ...cup, smooth: true });
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; m.box(Math.sin(a) * 0.4 - 0.12, TULIP.CUP * 0.82, Math.cos(a) * 0.4 - 0.12, Math.sin(a) * 0.4 + 0.12, TULIP.CUP * 1.12, Math.cos(a) * 0.4 + 0.12, cup); }
  m.pop();
  m.pop();
  return m;
}

// ── самолёт: раз за ночь, тому, кто у дома (кухня видна). Решение — чистое: { day, at, atDay } — сутки, когда уже прошёл,
// когда пройдёт (секунды игры) и на какую ночь назначен; E — { night, near, day, t, rnd } → { fly: начать ли сейчас, st }.
// Срок — к подходу: ушёл от дома — снят, вернулся — свой новый (иначе вернувшегося встречал бы самолёт с порога)
export const PLANE = { NEAR: 420, WAIT: [6, 34], LEN: 14, PEAK: 6.5 };
export function planeStep(st, E) {
  const s = { ...st };
  if (!E.night || !E.near || s.day === E.day) { s.at = null; return { fly: false, st: s }; }
  if (s.at == null || s.atDay !== E.day) { s.at = E.t + PLANE.WAIT[0] + (E.rnd ?? 0.5) * (PLANE.WAIT[1] - PLANE.WAIT[0]); s.atDay = E.day; return { fly: false, st: s }; }
  if (E.t >= s.at) { s.day = E.day; s.at = null; return { fly: true, st: s }; }
  return { fly: false, st: s };
}
// дрожь стёкол: самолёт ближе всего на PEAK-й секунде; до и после — тише; t — секунд с начала пролёта
export function planeShake(t) {
  if (!(t > 3) || t > 10.5) return 0;
  return Math.sin(Math.PI * (t - 3) / 7.5) ** 2;
}
