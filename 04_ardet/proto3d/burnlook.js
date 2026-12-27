// ═══════════════════════════════════════
// КАК ГОРИТ ВЕЩЬ (weave/BURN_2026-12-27.md) — мир напечатан и горит, как бумага: срез идёт по вещи сверху вниз, кромка тлеет, ниже копоть.
// Здесь — числа среза и подписи вершин; печатает их краска (render.js BURN_GLSL, та же формула), где сейчас огонь — burn.js.
// Подпись вершины — четыре числа: [мера огня в её точке, высота над подошвой вещи, рост вещи, сколько от неё останется]; остаток −1 — у
// развалины: она видна там, где прежняя вещь уже сгорела, и потому рост у неё — той, прежней; −2 — у развалины там, где ничего не стояло: поднимается
// от земли сама.
// Чистый модуль без ввозов: проверки зовут прямо (test/proto3d.mjs).
// ═══════════════════════════════════════
// вещь догорает не сразу: срез доходит до земли, когда огонь ушёл дальше неё на LAG единиц и ещё на её рост
export const BURN_LAG = 40;
export const burnW = H => BURN_LAG + Math.max(1, H);
// во сколько ростов среза вещь кончается совсем (рваный край, тлеющая кромка гаснет)
export const BURN_END = 1.15;

// ── из чего составлена форма ── вершины → куски, что держатся вместе: сперва общие грани и точки, потом — кто в кого упирается: тело в тело — ящиками
// (запас GAP), раскос и провод — концом в тело (сами они не тела: ящик у них пустой), прут в прут — концом к ребру, ближе KNOT. Тонкое и плоское у земли (настил, плита, подушка под опорой) ничего не связывает.
// idx — треугольники формы (номера вершин), under — подошва. Кусок не шире OWN горит по одной мере — по своей середине: щит не остаётся в небе, когда сгорел
// его столб; и у каждого куска — свой рост: будка у подножия мачты не ждёт, пока догорит мачта
const GAP = 1, KNOT = 3, OWN = 150, gapOf = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));   // gapOf — сколько между ящиками
export function partsOfForm(pos, from, to, idx, i0, i1, under) {
  const n = to - from, up = new Int32Array(n), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, join = (a, b) => { a = find(a); b = find(b); if (a !== b) up[b] = a; }; for (let i = 0; i < n; i++) up[i] = i;
  for (let i = i0; i < i1; i += 3) { join(idx[i] - from, idx[i + 1] - from); join(idx[i] - from, idx[i + 2] - from); }
  const seen = new Map(), pc = new Int32Array(n); for (let i = 0; i < n; i++) { const k = (from + i) * 3, key = Math.round(pos[k] * 8) + ',' + Math.round(pos[k + 1] * 8) + ',' + Math.round(pos[k + 2] * 8), j = seen.get(key); if (j === undefined) seen.set(key, i); else join(j, i); }
  const box = new Map(); for (let i = 0; i < n; i++) { const r = pc[i] = find(i), k = (from + i) * 3, x = pos[k], y = pos[k + 1] - under(pos[k], pos[k + 2]), z = pos[k + 2]; let b = box.get(r); if (!b) box.set(r, b = { r, x0: x, x1: x, y0: y, y1: y, z0: z, z1: z, v: [], w: [], t: [], s: 0 }); else { if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; if (z < b.z0) b.z0 = z; if (z > b.z1) b.z1 = z; } b.v.push(x, y, z); b.w.push(pos[k + 1]); }
  for (let i = i0; i < i1; i += 3) { const A = idx[i] * 3, B = idx[i + 1] * 3, C = idx[i + 2] * 3, ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2]; const b = box.get(find(idx[i] - from)); b.t.push(i); b.s += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; }
  const L = [...box.values()].sort((a, b) => a.x0 - b.x0); for (const b of L) { const dx = b.x1 - b.x0, dy = b.y1 - b.y0, dz = b.z1 - b.z0; b.flat = b.y0 < 3 && ((b.y1 < 3 && dx * dz > 120) || (b.y1 < 10 && dy < Math.min(dx, dz) / 2)); b.vol = (dx + 1) * (dy + 1) * (dz + 1); b.cx = (b.x0 + b.x1) / 2; b.cz = (b.z0 + b.z1) / 2; b.rm = 0; for (let i = 0; i < b.v.length; i += 3) b.rm = Math.max(b.rm, Math.hypot(b.v[i] - b.cx, b.v[i + 2] - b.cz)); b.body = b.s > 0.45 * 2 * (dx * dy + dy * dz + dz * dx); }
  const into = (a, b) => { for (let i = 0; i < a.v.length; i += 3) if (a.v[i] > b.x0 - GAP && a.v[i] < b.x1 + GAP && a.v[i + 1] > b.y0 - GAP && a.v[i + 1] < b.y1 + GAP && a.v[i + 2] > b.z0 - GAP && a.v[i + 2] < b.z1 + GAP && Math.hypot(a.v[i] - b.cx, a.v[i + 2] - b.cz) < b.rm + GAP) return true; return false; };   // rm — у бочки углов нет
  const pairs = (some, fn) => { for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.flat || !some(a)) continue; for (let j = i + 1; j < L.length && L[j].x0 <= a.x1 + GAP; j++) { const b = L[j]; if (!b.flat && b.y0 <= a.y1 + GAP && b.y1 >= a.y0 - GAP && b.z0 <= a.z1 + GAP && b.z1 >= a.z0 - GAP) fn(a, b, i, j); } } }, touch = (a, b) => (a.body && b.body) || (b.body && into(a, b)) || (a.body && into(b, a)) || (!a.body && !b.body && a.v.length < 200 && b.v.length < 200 && (knot(a, b) || knot(b, a)));
  // два прута: конец одного — у ребра другого (решётка мачты, каркас): держатся вместе, хоть ни один и не тело
  function knot(a, b) { if (!b.e) { b.e = []; for (const t of b.t) for (const [p, q] of [[t, t + 1], [t + 1, t + 2], [t + 2, t]]) b.e.push(idx[p] * 3, idx[q] * 3); } for (let i = 0; i < a.v.length; i += 3) { const x = a.v[i], y = a.w[i / 3], z = a.v[i + 2]; for (let j = 0; j < b.e.length; j += 2) { const P = b.e[j], Q = b.e[j + 1], ux = pos[Q] - pos[P], uy = pos[Q + 1] - pos[P + 1], uz = pos[Q + 2] - pos[P + 2], wx = x - pos[P], wy = y - pos[P + 1], wz = z - pos[P + 2], k = Math.max(0, Math.min(1, (wx * ux + wy * uy + wz * uz) / (ux * ux + uy * uy + uz * uz || 1))); if ((wx - k * ux) ** 2 + (wy - k * uy) ** 2 + (wz - k * uz) ** 2 < KNOT * KNOT) return true; } } return false; }
  pairs(() => true, (a, b) => { if (find(a.r) !== find(b.r) && touch(a, b)) join(a.r, b.r); });
  // висящее, что ни во что не упёрлось (шатёр над срубом, флюгер, табличка на проводе), — к ближайшему куску: опора у него есть, даже если мастер оставил щель
  for (let pass = 0; pass < 8; pass++) {
    const R = new Map(); for (const b of L) { const r = find(b.r), q = R.get(r); if (!q) R.set(r, { ...b, r }); else { q.vol = Infinity; q.x0 = Math.min(q.x0, b.x0); q.x1 = Math.max(q.x1, b.x1); q.y0 = Math.min(q.y0, b.y0); q.y1 = Math.max(q.y1, b.y1); q.z0 = Math.min(q.z0, b.z0); q.z1 = Math.max(q.z1, b.z1); } }
    const P = [...R.values()]; for (const q of P) if (q.vol === Infinity) q.vol = (q.x1 - q.x0 + 1) * (q.y1 - q.y0 + 1) * (q.z1 - q.z0 + 1); const up1 = P.filter(p => p.y0 >= 3); if (!up1.length || P.length < 2) break;
    for (const p of up1) { let best = null, bd = Infinity; for (const q of P) { if (find(q.r) === find(p.r)) continue; const d = gapOf(p, q) + (q.y0 < 3 ? 0 : 0.5); if (d < bd - 1e-6 || (d < bd + 1e-6 && q.vol < best.vol)) { bd = d; best = q; } } if (best) join(p.r, best.r); }   // поровну — к тому, чей ящик теснее: окно — к своей будке, а не к мачте над ней
  }
  const list = [], num = new Map(), of = new Int32Array(n);
  for (const b of L) { const r = find(b.r); let c = num.get(r); if (c === undefined) { num.set(r, c = list.length); list.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, top: b.y1, low: b.y0 }); } else { const q = list[c]; q.x0 = Math.min(q.x0, b.x0); q.x1 = Math.max(q.x1, b.x1); q.z0 = Math.min(q.z0, b.z0); q.z1 = Math.max(q.z1, b.z1); q.top = Math.max(q.top, b.y1); q.low = Math.min(q.low, b.y0); } }
  for (let i = 0; i < n; i++) of[i] = num.get(find(i));
  for (const q of list) q.own = Math.max(q.x1 - q.x0, q.z1 - q.z0) <= OWN;
  // у широкого мера своя в каждой точке — и всё же висящее держится не дольше того, на чём висит: links — кто кого касается и где
  const at = new Map(L.map((b, i) => [b.r, i])), links = []; for (let i = 0; i < n; i++) pc[i] = at.get(pc[i]);
  pairs(a => !list[num.get(find(a.r))].own, (a, b, i, j) => { if (find(a.r) === find(b.r) && touch(a, b)) links.push({ i, j, x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), z0: Math.max(a.z0, b.z0), z1: Math.min(a.z1, b.z1) }); });
  { const tied = new Set(links.flatMap(l => [l.i, l.j])); L.forEach((b, i) => { if (b.y0 < 3 || tied.has(i) || list[num.get(find(b.r))].own) return; let best = -1, bd = Infinity; L.forEach((q, j) => { if (j === i || find(q.r) !== find(b.r)) return; const d = gapOf(b, q); if (d < bd) { bd = d; best = j; } }); if (best >= 0) { const q = L[best], mid = (a0, a1, b0, b1) => { const lo = Math.max(a0, b0), hi = Math.min(a1, b1); return lo <= hi ? [lo, hi] : [hi, hi]; }, [x0, x1] = mid(b.x0, b.x1, q.x0, q.x1), [z0, z1] = mid(b.z0, b.z1, q.z0, q.z1); links.push({ i, j: best, x0, x1, z0, z1 }); } }); }   // и у бруска широкого куска: не касается ничего — держится на ближайшем
  // foot — след бруска, что стоит на земле (по нижним шести единицам): консоль моста — тот же брусок, что её опора, а стоит он только опорой
  const footOf = b => { if (b.y0 >= 3) return null; const f = [Infinity, -Infinity, Infinity, -Infinity]; for (let i = 0; i < b.v.length; i += 3) if (b.v[i + 1] < b.y0 + 6 || b.v[i + 1] < 3) { f[0] = Math.min(f[0], b.v[i]); f[1] = Math.max(f[1], b.v[i]); f[2] = Math.min(f[2], b.v[i + 2]); f[3] = Math.max(f[3], b.v[i + 2]); } return f; };
  return { of, list, pc, links, foot: L.map(footOf), bars: L.map(b => [b.x0, b.x1, b.z0, b.z1]) };
}
// до какой меры держится каждый брусок широкого куска: стоящий на земле — пока горит его след (что нависло дальше, падает с ним), висящий — не дольше лучшей из своих опор, и так по цепи до земли
function holdOf(parts, at) {
  const hold = parts.foot.map(f => (f ? Math.max(at(f[0], f[2]), at(f[1], f[2]), at(f[0], f[3]), at(f[1], f[3])) : -Infinity)); for (const l of parts.links) l.b = Math.max(at(l.x0, l.z0), at(l.x1, l.z0), at(l.x0, l.z1), at(l.x1, l.z1));
  for (let go = true, k = 0; go && k < 60; k++) { go = false; for (const l of parts.links) for (const [a, b] of [[l.i, l.j], [l.j, l.i]]) { const h = Math.min(hold[b], l.b); if (h > hold[a]) { hold[a] = h; go = true; } } }
  return hold.map(h => (h === -Infinity ? Infinity : h));                       // ни на чём не держится (провод, отдельная грань) — по своей мере
}
// длинный брусок горит по мере своих вершин, а между ними мера шла бы по прямой — мимо рваной кромки: грани длиннее LONG делятся. Середина ребра — от его
// концов: соседние грани делятся одинаково, щелей нет
const LONG = 44;
export function splitLong(m, i0) {
  for (let pass = 0; pass < 6; pass++) {
    const mid = new Map(), out = []; let did = false; const far = (a, b) => Math.hypot(m.p[a * 3] - m.p[b * 3], m.p[a * 3 + 2] - m.p[b * 3 + 2]) > LONG;
    const half = (a, b) => { const key = Math.min(a, b) * 67108864 + Math.max(a, b); let v = mid.get(key); if (v === undefined) { mid.set(key, v = m.p.length / 3); for (const [q, w] of [[m.p, 3], [m.n, 3], [m.a, 4], [m.q, 4]]) for (let c = 0; c < w; c++) q.push((q[a * w + c] + q[b * w + c]) / 2); } return v; };
    for (let i = i0; i < m.i.length; i += 3) {
      let A = m.i[i], B = m.i[i + 1], C = m.i[i + 2], ab = far(A, B), bc = far(B, C), ca = far(C, A); const k = ab + bc + ca; if (!k) { out.push(A, B, C); continue; } did = true;
      while (k === 1 ? !ab : k === 2 && ab) { [A, B, C] = [B, C, A]; [ab, bc, ca] = [bc, ca, ab]; }                                    // одно длинное ребро — AB; два — BC и CA
      if (k === 1) { const x = half(A, B); out.push(A, x, C, x, B, C); } else { const y = half(B, C), z = half(C, A); if (k === 2) out.push(z, y, C, A, B, y, A, y, z); else { const x = half(A, B); out.push(A, x, z, x, B, y, z, y, C, x, y, z); } }
    }
    if (!did) return; m.i.length = i0; for (const v of out) m.i.push(v);
  }
}
// какой кусок прежней вещи стоял над точкой: самый высокий из тех, чей след её накрывает. y — высота точки: если тот ниже (ступень перед стеной, а точка — в
// стене развалины), точка — от ближнего, что до неё достаёт: иначе плита проступает на целой стене, как только сгорела ступень
export const partOver = (parts, x, z, pad = 3, y = 0) => {
  let best = null; if (!parts) return best; for (const q of parts.list) if (x > q.x0 - pad && x < q.x1 + pad && z > q.z0 - pad && z < q.z1 + pad && (!best || q.top > best.top)) best = q;
  if (best && best.top < y - 2) { let bd = 30, tall = null; for (const q of parts.list) if (q.top >= y - 2) { const d = Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1)); if (d < bd) { bd = d; tall = q; } } if (tall) best = tall; }
  return best;
};

// подписи вершин from…to формы: pos — точки в осях сцены, base — высота подошвы, at(X, Z) — мера огня. Рост H, если не дан, — по самой высокой вершине.
//   parts — куски формы (partsOfForm): у куска свой рост, у неширокого — и своя мера, одна на весь; у широкого висящее сгорает не позже своей опоры;
//   apart — обломки лежат не там, где стояла вещь (гнездо с дерева, рухнувшая мачта, осевшая палатка): каждый проступает целиком, светлыми точками, когда срез
//   прежней вещи дошёл до его середины (остаток −3): открывайся он сверху вниз — висел бы верхушками в воздухе. Прежняя вещь — самая высокая: лежачая мачта ждёт,
//   пока упадёт стоячая, хоть и легла поверх будки; и не раньше, чем огонь прошёл там, где обломок лежит;
//   rise — развалина под прежней вещью: over — её куски, развалина открывается сверху вниз, по мере того как та сгорает (остаток −1). Где прежней вещи не
//   стояло (квартал, упавшая мачта) — поднимается от земли сама, своим ростом (остаток −2), и через late единиц пути: когда та, что рядом, почти догорела.
// Отдаёт { data, H, b0, b1, parts } — и меру, с которой вещь занимается и на которой кончается
export function burnVerts(pos, from, to, base, at, { keep = 0, H = 0, rise = false, share = null, parts = null, over = null, late = 0, apart = false } = {}) {
  const under = typeof base === 'function' ? base : () => base;                       // подошва у длинного — своя в каждой точке
  let h = H; if (!h) for (let i = from; i < to; i++) h = Math.max(h, pos[i * 3 + 1] - under(pos[i * 3], pos[i * 3 + 2]));
  if (parts) for (const q of parts.list) if (q.own && q.b === undefined) q.b = at((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2);
  const hold = parts && parts.list.some(q => !q.own) ? holdOf(parts, at) : null; if (parts && !rise) parts.hold = hold;
  // развалина под широкой вещью открывается вместе с тем бруском, что стоял тут: тот держался не дольше своей опоры — и она открывается не позже
  const heldAt = (x, z) => { let b = Infinity; if (over && over.hold) for (let i = 0; i < over.bars.length; i++) { const q = over.bars[i]; if (over.hold[i] < b && x > q[0] - 3 && x < q[1] + 3 && z > q[2] - 3 && z < q[3] + 3) b = over.hold[i]; } return b; };
  const data = new Float32Array((to - from) * 4); let b0 = Infinity, b1 = -Infinity, end = -Infinity;
  for (let i = from, q = 0; i < to; i++, q += 4) {
    const x = pos[i * 3], z = pos[i * 3 + 2], me = parts ? parts.list[parts.of[i - from]] : null; if (rise && over && me && me.old === undefined) me.old = me.own ? partOver(over, (me.x0 + me.x1) / 2, (me.z0 + me.z1) / 2, 3, me.top) : null;
    const old = rise && over ? (me && me.own ? me.old : partOver(over, x, z, 3, pos[i * 3 + 1] - under(x, z))) : null, c = rise ? old : me, tall = c ? Math.max(1, c.top) : rise && over ? Math.max(1, me ? me.top : h) : h;
    if (rise && apart && over) {
      const t = me ? me.top : h, mid = q => at((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2); let b2 = me ? me.due : undefined;
      if (b2 === undefined) { const main = over.list.reduce((a, p) => (!a || p.top > a.top ? p : a), null), on = me ? partOver(over, (me.x0 + me.x1) / 2, (me.z0 + me.z1) / 2) : old, was = on && main && on.top * 2 > main.top ? on : main, here = me ? mid(me) : at(x, z); b2 = Math.max(here + 6, was ? (was.b ?? mid(was)) + burnW(was.top) * cutAt(was.top, t / 2) : here + late); if (me) me.due = b2; }
      data[q] = b2; data[q + 1] = pos[i * 3 + 1] - under(x, z); data[q + 2] = Math.max(1, t); data[q + 3] = -3; if (b2 < b0) b0 = b2; if (b2 + SIFT_W > b1) b1 = b2 + SIFT_W; end = Math.max(end, b2 + SIFT_W); continue;
    }
    const b = (c && c.b !== undefined ? c.b : rise && old ? Math.min(at(x, z), heldAt(x, z)) : me && me.b !== undefined ? me.b : hold && !rise ? Math.min(at(x, z), hold[parts.pc[i - from]]) : at(x, z)) + (rise && over && !old ? late : 0); if (b < b0) b0 = b; if (b > b1) b1 = b; end = Math.max(end, b + burnW(tall) * BURN_END);
    // остов выше прежней кроны (или стены) не торчит над живым деревом: открывается с её верхом
    const y = pos[i * 3 + 1] - under(x, z); data[q] = b; data[q + 1] = rise && !(over && !old) ? Math.min(y, tall) : y; data[q + 2] = tall; data[q + 3] = rise ? (over && !old ? -2 : -1) : share ? share(i, tall) : keep;
  }
  return { data, H: h, b0, b1: end, parts, from };
}

// SIFT_W — за сколько пути огня обломок проступает; cutAt — на какой доле пути срез вещи ростом H опускается до высоты y
const easeBack = s => 0.5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, s))) / 3);                 // обратная к плавному ходу 3k² − 2k³
export const SIFT_W = 14, cutAt = (H, y) => easeBack(1 - (y + 3) / (H * 1.2 + 11));
// когда развалина открывается в точке y — по её подписи: тем же, чем её печатает краска
export const openAt = (b, y, H, keep) => (keep < -2.5 ? b + SIFT_W / 2 : b + burnW(H) * (keep < -1.5 ? 0.15 + 0.85 * easeBack((y + 0.5) / (H * 1.15 + 3)) : cutAt(H, y)));
// упоры места — по его же кускам: прежний держит, пока вещь в его следе стоит выше колена; упор груды — с той поры, как большую часть её в следе видно.
// sig — что отдал burnVerts (с i0, i1 — своими гранями в наборе), m — набор, box — след упора в осях сцены. Нет в следе ничего — null
export const KNEE = 12;
function* facesIn(sig, m, box) {
  for (let t = sig.i0; t < sig.i1; t += 3) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity; const v = [m.i[t], m.i[t + 1], m.i[t + 2]];
    for (const q of v) { const x = m.p[q * 3], z = m.p[q * 3 + 2], y = sig.data[(q - sig.from) * 4 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (y1 > 4 && x1 >= box.x0 && x0 <= box.x1 && z1 >= box.z0 && z0 <= box.z1) yield [v.map(q => (q - sig.from) * 4), y0, y1];
  }
}
export function holdsTill(sig, m, box) {
  let F = null; for (const [v] of facesIn(sig, m, box)) for (const q of v) { const [b, , H, keep] = sig.data.subarray(q, q + 4); if (keep > KNEE) return Infinity; F = Math.max(F ?? -Infinity, b + burnW(H) * cutAt(H, KNEE)); } return F;
}
export function showsFrom(sig, m, box) {
  const L = []; for (const [v, y0, y1] of facesIn(sig, m, box)) { if (y0 > 34) continue; const [b, , H, keep] = sig.data.subarray(v[0], v[0] + 4); L.push(openAt(b, Math.max(4, Math.min(34, (y0 + Math.min(y1, 34)) / 2)), H, keep)); } return L.length ? L.sort((a, b) => a - b)[L.length >> 1] : null;
}

// тот же срез, что в краске (render.js burnLeft), без рваного края: сколько точке до среза, единиц; минус — сгорела. keep −2 — развалина, что поднимается сама:
// минус — уже поднялась
export function leftAt(front, b, h, H, keep) {
  if (keep < -2.5) return front > b ? -1 : 1;                                      // обломок поодаль: проступает весь, точками
  const k = (front - b) / burnW(H); if (keep < -1.5) { if (k <= 0) return Infinity; const u = Math.max(0, Math.min(1, (k - 0.15) / 0.85)); return h + 0.5 - (H * 1.15 + 3) * u * u * (3 - 2 * u); }
  if (k <= 0) return Infinity;
  const q = Math.min(1, k), s = q * q * (3 - 2 * q), end = keep > 0.5 ? keep : -3;
  return (H * 1.2 + 8) * (1 - s) + end * s - h;
}
