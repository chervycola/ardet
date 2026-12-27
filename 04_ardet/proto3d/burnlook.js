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
  const pairs = (some, fn) => { for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.flat || !some(a)) continue; for (let j = i + 1; j < L.length && L[j].x0 <= a.x1 + GAP; j++) { const b = L[j]; if (!b.flat && b.y0 <= a.y1 + GAP && b.y1 >= a.y0 - GAP && b.z0 <= a.z1 + GAP && b.z1 >= a.z0 - GAP) fn(a, b, i, j); } } }, touch = (a, b) => (a.lies && a.lies !== b) || (b.lies && b.lies !== a) ? false : (a.body && b.body) || (b.body && into(a, b)) || (a.body && into(b, a)) || (!a.body && !b.body && a.v.length < 200 && b.v.length < 200 && (knot(a, b) || knot(b, a)));
  // два прута: конец одного — у ребра другого (решётка мачты, каркас): держатся вместе, хоть ни один и не тело
  function knot(a, b) { if (!b.e) { b.e = []; for (const t of b.t) for (const [p, q] of [[t, t + 1], [t + 1, t + 2], [t + 2, t]]) b.e.push(idx[p] * 3, idx[q] * 3); } for (let i = 0; i < a.v.length; i += 3) { const x = a.v[i], y = a.w[i / 3], z = a.v[i + 2]; for (let j = 0; j < b.e.length; j += 2) { const P = b.e[j], Q = b.e[j + 1], ux = pos[Q] - pos[P], uy = pos[Q + 1] - pos[P + 1], uz = pos[Q + 2] - pos[P + 2], wx = x - pos[P], wy = y - pos[P + 1], wz = z - pos[P + 2], k = Math.max(0, Math.min(1, (wx * ux + wy * uy + wz * uz) / (ux * ux + uy * uy + uz * uz || 1))); if ((wx - k * ux) ** 2 + (wy - k * uy) ** 2 + (wz - k * uz) ** 2 < KNOT * KNOT) return true; } } return false; }
  // плоское, что лежит на теле (кромка верхнего диска, крышка бака), — его, а не прута, что проходит рядом: сгорела стопка — нет и кромки
  for (const a of L) { if (a.flat || a.body || a.y0 < 3 || a.y1 - a.y0 > KNOT) continue; for (const b of L) if (b.body && !b.flat && b.y1 <= a.y0 + GAP && a.y0 - b.y1 <= KNOT && a.cx > b.x0 && a.cx < b.x1 && a.cz > b.z0 && a.cz < b.z1 && (!a.lies || b.y1 > a.lies.y1)) a.lies = b; if (a.lies) join(a.r, a.lies.r); }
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
  return { of, list, pc, links, foot: L.map(footOf), bars: L.map(b => [b.x0, b.x1, b.z0, b.z1, b.y0, b.y1, b.body]), piece: L.map(b => num.get(find(b.r))), wire: L.map(b => { const d = Math.hypot(b.x1 - b.x0, b.z1 - b.z0); return !b.body && b.y0 >= 3 && d > 60 && b.s / (2 * d) < 2; }) };
}
// до какой меры держится каждый брусок широкого куска: стоящий на земле — пока горит его след (что нависло дальше, падает с ним), висящий — не дольше лучшей из своих опор, и так по цепи до земли
function holdOf(parts, at) {
  const hold = parts.foot.map(f => (f ? Math.max(at(f[0], f[2]), at(f[1], f[2]), at(f[0], f[3]), at(f[1], f[3])) : -Infinity)); for (const l of parts.links) l.b = Math.max(at(l.x0, l.z0), at(l.x1, l.z0), at(l.x0, l.z1), at(l.x1, l.z1));
  const W = parts.wire || [], pass = free => { for (let go = true, k = 0; go && k < 60; k++) { go = false; for (const l of parts.links) for (const [a, b] of [[l.i, l.j], [l.j, l.i]]) { if (W[a] || (W[b] && !free[a])) continue; const h = Math.min(hold[b], l.b); if (h > hold[a]) { hold[a] = h; go = true; } } } };
  pass([]);
  // провод сам на чём-то висит и опорой ничему не служит: держится, пока целы оба его конца, — упал столб, упал и провод; а что висит на одном проводе — с ним
  W.forEach((w, i) => { if (!w) return; const q = parts.bars[i], long = q[1] - q[0] > q[3] - q[2], end = [-Infinity, -Infinity]; for (const l of parts.links) { const j = l.i === i ? l.j : l.j === i ? l.i : -1; if (j < 0 || W[j]) continue; const t = long ? ((l.x0 + l.x1) / 2 - q[0]) / (q[1] - q[0]) : ((l.z0 + l.z1) / 2 - q[2]) / (q[3] - q[2]), e = t < 0.5 ? 0 : 1; end[e] = Math.max(end[e], hold[j]); } const has = end.filter(v => v > -Infinity); if (has.length) hold[i] = Math.min(...has); });
  if (W.some(Boolean)) pass(hold.map(h => h === -Infinity));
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

// где лежит кусок развалины относительно прежней вещи: в стороне от её стен — половина следа и больше на пустом месте; в её пустом нутре — рядом с его гранями
// нет ни одной прежней. Открывайся такой сверху вниз, вместе со срезом, — он висел бы верхушкой в воздухе: ниже среза его ещё нет, а закрыть это нечем.
// v — вершины куска [x, y, z, …] в мере формы, over — куски прежней вещи. Отдаёт 'side', 'inside' или '' — под стеной
const ASIDE = 12, CLOSE = 4;
export function looseOf(me, v, over) {
  const B = over.bars.filter(b => b[6]); if (!B.length || me.top <= 24) return '';
  let near = 0, n = 0; for (let i = 0; i < v.length; i += 3) { const x = v[i], y = v[i + 1], z = v[i + 2]; if (y < 8) continue; n++; for (const b of B) { const ax = Math.max(b[0] - x, x - b[1]), ay = Math.max(b[4] - y, y - b[5]), az = Math.max(b[2] - z, z - b[3]), out = Math.hypot(Math.max(0, ax), Math.max(0, ay), Math.max(0, az)); if ((out > 0 ? out : -Math.max(ax, ay, az)) < CLOSE) { near++; break; } } }
  const share = n ? near / n : 1, thin = (me.x1 - me.x0) * (me.z1 - me.z0) < 200 && me.top > 40; if (thin && share < 0.75) return 'side';                 // водосточная труба у фасада: без стены за спиной висит одним кончиком
  if (share >= 0.45) return '';
  const H = B.filter(b => b[5] > me.top * 0.4); let off = 0; for (let i = 0; i < 100; i++) { const x = me.x0 + (me.x1 - me.x0) * (i % 10 + 0.5) / 10, z = me.z0 + (me.z1 - me.z0) * (Math.floor(i / 10) + 0.5) / 10; if (!H.some(b => x > b[0] - ASIDE && x < b[1] + ASIDE && z > b[2] - ASIDE && z < b[3] + ASIDE)) off++; }
  return off >= 30 ? (me.top >= 0.6 * Math.max(...over.list.map(q => q.top)) ? '' : 'side') : share < 0.2 ? 'inside' : '';            // ростом почти с саму вещь (столбы вышки) — это она и есть: стоит из-под среза, а не вырастает заново
}

// рослый обломок, у которого середина следа мимо прежней вещи (столбы вышки с досками по одну сторону), — всё равно она: ростом с неё и рядом с ней
const twin = (over, me) => over.list.find(q => q.own && me.top >= 0.6 * q.top && me.x0 < q.x1 && me.x1 > q.x0 && me.z0 < q.z1 && me.z1 > q.z0) || null;

// подписи вершин from…to формы: pos — точки в осях сцены, base — высота подошвы, at(X, Z) — мера огня. Рост H, если не дан, — по самой высокой вершине.
//   parts — куски формы (partsOfForm): у куска свой рост, у неширокого — и своя мера, одна на весь; у широкого висящее сгорает не позже своей опоры;
//   apart — обломки лежат не там, где стояла вещь (гнездо с дерева, рухнувшая мачта, осевшая палатка): каждый проступает целиком, светлыми точками, когда срез
//   прежней вещи дошёл до его середины (остаток −3): открывайся он сверху вниз — висел бы верхушками в воздухе. Прежняя вещь — самая высокая: лежачая мачта ждёт,
//   пока упадёт стоячая, хоть и легла поверх будки; и не раньше, чем огонь прошёл там, где обломок лежит; full — когда срез дошёл до его верха, а не до середины;
//   rise — развалина под прежней вещью: over — её куски, развалина открывается сверху вниз, по мере того как та сгорает (остаток −1). Где прежней вещи не
//   стояло (квартал, упавшая мачта) — поднимается от земли сама, своим ростом (остаток −2), и через late единиц пути: когда та, что рядом, почти догорела.
// Отдаёт { data, H, b0, b1, parts } — и меру, с которой вещь занимается и на которой кончается
export function burnVerts(pos, from, to, base, at, { keep = 0, H = 0, rise = false, share = null, parts = null, over = null, late = 0, apart = false, full = false, sift = 0 } = {}) {
  const under = typeof base === 'function' ? base : () => base;                       // подошва у длинного — своя в каждой точке
  let h = H; if (!h) for (let i = from; i < to; i++) h = Math.max(h, pos[i * 3 + 1] - under(pos[i * 3], pos[i * 3 + 2]));
  if (parts) for (const q of parts.list) if (q.own && q.b === undefined) q.b = at((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2);
  const hold = parts && parts.list.some(q => !q.own) ? holdOf(parts, at) : null; if (parts && !rise) parts.hold = hold;
  // развалина под широкой вещью открывается вместе с тем бруском, что стоял тут: тот держался не дольше своей опоры — и она открывается не позже
  const heldAt = (x, z) => { let b = Infinity; if (over && over.hold) for (let i = 0; i < over.bars.length; i++) { const q = over.bars[i]; if (over.hold[i] < b && x > q[0] - 3 && x < q[1] + 3 && z > q[2] - 3 && z < q[3] + 3) b = over.hold[i]; } return b; };
  // кусок не под стеной (looseOf) проступает целиком, точками, — как обломок поодаль; в нутре — только у широкой вещи: у небольшой все стены горят вровень и низ закрывают
  if (rise && over && over.bars && parts && !apart) { const V = parts.list.map(() => []); for (let i = from; i < to; i++) V[parts.of[i - from]].push(pos[i * 3], pos[i * 3 + 1] - under(pos[i * 3], pos[i * 3 + 2]), pos[i * 3 + 2]); parts.list.forEach((q, c) => { if (q.own && q.loose === undefined) q.loose = looseOf(q, V[c], over); }); }
  const mid = q => at((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2);
  // дальний от огня угол куска: цоколь квартала проступает, когда огонь прошёл его весь. Лежит поперёк места, где круг медлит (burn.js BITES), — ждёт следующего куска
  const tail = q => { const e = Math.max(at(q.x0, q.z0), at(q.x1, q.z0), at(q.x0, q.z1), at(q.x1, q.z1)); return e - mid(q) > Math.hypot(q.x1 - q.x0, q.z1 - q.z0) ? e + 24 : e; };
  // когда ему проступить: срез той вещи, с которой он упал, дошёл до его середины, — и не раньше, чем огонь прошёл здесь
  const dueOf = (me, x, z, old) => {
    const t = me ? me.top : h, here = me ? mid(me) : at(x, z), cx = me ? (me.x0 + me.x1) / 2 : x, cz = me ? (me.z0 + me.z1) / 2 : z, main = over.list.reduce((a, p) => (!a || p.top > a.top ? p : a), null), on = me ? partOver(over, cx, cz) : old; let was = on && main && on.top * 2 > main.top ? on : main, b, low = full ? t : t / 2;
    if (me && me.loose === 'inside' && me.old) { was = me.old; b = Math.min(at(cx, was.z0), at(cx, was.z1), at(was.x0, cz), at(was.x1, cz)); }                 // в нутре: виден с той поры, как опустилась ближняя к огню стена
    // сбоку: упал с ближнего тела, что было не ниже его. Пока оно рядом с ним выше, обломка нет — иначе развалина стоит перед целой стеной.
    else if (me && me.loose === 'side') { let bd = Infinity, k = -1; over.bars.forEach((q, i) => { if (!q[6] || q[5] < t * 0.8) return; const d = Math.hypot(Math.max(q[0] - cx, 0, cx - q[1]), Math.max(q[2] - cz, 0, cz - q[3])); if (d < bd) { bd = d; k = i; } });
      if (k >= 0) { const q = over.bars[k], part = over.list[over.piece[k]], to = (v, a, b) => Math.max(a, Math.min(b, v)); was = part; low = t; b = part.b ?? Math.min(over.hold ? over.hold[k] : Infinity, Math.max(...[[me.x0, me.z0], [me.x1, me.z0], [me.x0, me.z1], [me.x1, me.z1]].map(([X, Z]) => at(to(X, q[0], q[1]), to(Z, q[2], q[3]))))); } }
    // и пока над ним самим что-то висит (кровля над нутром, настил над завалом), его не видно: срез здесь должен опуститься до его верха
    return Math.max(sift && me ? tail(me) : -Infinity, here + (me && me.loose === 'inside' && was ? burnW(was.top) * cutAt(was.top, Math.min(t, was.top)) : 6), was ? (b ?? was.b ?? mid(was)) + burnW(was.top) * cutAt(was.top, low) : here + late);
  };
  // кусок стоит из-под среза, а часть его — в стороне (лестница у ноги вышки, опрокинутый монитор): прежняя вещь её не закрывает, и висела бы она верхушкой.
  // Такой брусок, если сам стоит на земле, проступает целиком, точками, когда срез рядом опустился до его верха
  const stray = !(rise && over && parts && parts.bars && !apart) ? null : parts.bars.map((q, k) => { const me = parts.list[parts.piece[k]]; if (!me.own || me.loose || q[5] <= KNEE || q[4] > 6) return null; if (me.old === undefined) me.old = partOver(over, (me.x0 + me.x1) / 2, (me.z0 + me.z1) / 2, 3, me.top) || twin(over, me); const o = me.old, X = (q[0] + q[1]) / 2, Z = (q[2] + q[3]) / 2; if (!o || (X > o.x0 - CLOSE && X < o.x1 + CLOSE && Z > o.z0 - CLOSE && Z < o.z1 + CLOSE)) return null; return [Math.max(at(X, Z) + 6, (o.b ?? mid(o)) + burnW(o.top) * cutAt(o.top, Math.min(q[5], o.top))), siftW(Math.max(q[5], q[1] - q[0], q[3] - q[2]))]; });
  const data = new Float32Array((to - from) * 4); let b0 = Infinity, b1 = -Infinity, end = -Infinity;
  for (let i = from, q = 0; i < to; i++, q += 4) {
    const x = pos[i * 3], z = pos[i * 3 + 2], me = parts ? parts.list[parts.of[i - from]] : null; if (rise && over && me && me.old === undefined) me.old = me.own ? partOver(over, (me.x0 + me.x1) / 2, (me.z0 + me.z1) / 2, 3, me.top) || twin(over, me) : null;
    const old = rise && over ? (me && me.own ? me.old : partOver(over, x, z, 3, pos[i * 3 + 1] - under(x, z))) : null, c = rise ? old : me, tall = c ? Math.max(1, c.top) : rise && over ? Math.max(1, me ? me.top : h) : h;
    const far = stray && stray[parts.pc[i - from]]; if (far) { data[q] = far[0]; data[q + 1] = pos[i * 3 + 1] - under(x, z); data[q + 2] = far[1]; data[q + 3] = -3; b0 = Math.min(b0, far[0]); b1 = Math.max(b1, far[0] + far[1]); end = Math.max(end, far[0] + far[1]); continue; }
    if (rise && over && (apart || (me && (me.loose === 'side' || (me.loose === 'inside' && !(me.old && me.old.own)))))) {
      const t = me ? me.top : h; let b2 = me ? me.due : undefined; if (b2 === undefined) { b2 = dueOf(me, x, z, old); if (me) me.due = b2; }
      const w = sift || siftW(me ? Math.max(me.top, me.x1 - me.x0, me.z1 - me.z0) : h);
      data[q] = b2; data[q + 1] = pos[i * 3 + 1] - under(x, z); data[q + 2] = w; data[q + 3] = -3; if (b2 < b0) b0 = b2; if (b2 + w > b1) b1 = b2 + w; end = Math.max(end, b2 + w); continue;      // у обломка в графе роста — за сколько пути он проступает
    }
    const b = (c && c.b !== undefined ? c.b : rise && old ? Math.min(at(x, z), heldAt(x, z)) : me && me.b !== undefined ? me.b : hold && !rise ? Math.min(at(x, z), hold[parts.pc[i - from]]) : at(x, z)) + (rise && over && !old ? late : 0); if (b < b0) b0 = b; if (b > b1) b1 = b; end = Math.max(end, b + burnW(tall) * BURN_END);
    // остов выше прежней кроны (или стены) не торчит над живым деревом: открывается с её верхом
    const y = pos[i * 3 + 1] - under(x, z); data[q] = b; data[q + 1] = rise && !(over && !old) ? Math.min(y, tall) : y; data[q + 2] = tall; data[q + 3] = rise ? (over && !old ? -2 : -1) : share ? share(i, tall) : keep;
  }
  return { data, H: h, b0, b1: end, parts, from };
}

// GAP_UP — на столько выше среза прежней стены начинается развалина: лежит она почти в той же плоскости и иначе закрывала бы тлеющую нитку.
// siftW — за сколько пути огня проступает обломок такого размера: мелкий — за SIFT_W, столб вышки, рухнувшая мачта, плита — до SIFT_MAX, иначе они
// возникают из воздуха; cutAt — на какой доле пути срез вещи ростом H опускается до высоты y
const easeBack = s => 0.5 - Math.sin(Math.asin(1 - 2 * Math.max(0, Math.min(1, s))) / 3);                 // обратная к плавному ходу 3k² − 2k³
export const SIFT_W = 14, SIFT_MAX = 60, siftW = size => Math.max(SIFT_W, Math.min(SIFT_MAX, SIFT_W + 0.3 * (size - 30))), GAP_UP = 2.5, cutAt = (H, y) => easeBack(1 - (y + 3) / (H * 1.2 + 11));
// когда развалина открывается в точке y — по её подписи: тем же, чем её печатает краска
export const openAt = (b, y, H, keep) => (keep < -2.5 ? b + H / 2 : b + burnW(H) * (keep < -1.5 ? 0.15 + 0.85 * easeBack((y + 0.5) / (H * 1.15 + 3)) : cutAt(H, keep < -0.5 ? Math.max(-2.5, y - GAP_UP) : y)));
// упоры места — по его же кускам: прежний держит, пока в его следе хоть что-то стоит на высоте тела; упор груды — с той поры, как заметная её доля там видна.
// Считается то, что проходит через след именно на высоте тела (BODY): раскос мачты над крышей сгоревшей будки не держит никого.
// sig — что отдал burnVerts (с i0, i1 — своими гранями в наборе), m — набор, box — след упора в осях сцены. Нет в следе ничего — null
export const KNEE = 12, BODY = [4, 34];
// часть грани между a и b по оси c (0 — x, 1 — высота, 2 — z); точка — [x, высота, z, мера]
const clipBy = (P, c, a, b) => { for (const [v, up] of [[a, true], [b, false]]) { const Q = []; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], ia = up ? A[c] >= v : A[c] <= v, ib = up ? B[c] >= v : B[c] <= v; if (ia) Q.push(A); if (ia !== ib) { const t = (v - A[c]) / (B[c] - A[c]); Q.push(A.map((q, k) => q + (B[k] - q) * t)); } } P = Q; if (P.length < 1) return P; } return P; };
// грани места на высоте тела — считаются один раз на вещь
function bodyOf(sig, m) {
  if (sig.body) return sig.body; const L = []; for (let t = sig.i0; t < sig.i1; t += 3) {
    const v = [m.i[t], m.i[t + 1], m.i[t + 2]], q = v.map(k => (k - sig.from) * 4), y = q.map(k => sig.data[k + 1]); if (Math.max(...y) <= BODY[0] || Math.min(...y) >= BODY[1]) continue;
    const P = clipBy(v.map((k, i) => [m.p[k * 3], y[i], m.p[k * 3 + 2], sig.data[q[i]]]), 1, BODY[0], BODY[1]); if (!P.length) continue;
    const X = P.map(a => a[0]), Z = P.map(a => a[2]); L.push({ P, H: sig.data[q[0] + 2], keep: sig.data[q[0] + 3], x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) });
  }
  return (sig.body = L);
}
function* bodyIn(sig, m, box) { for (const f of bodyOf(sig, m)) { if (f.x1 < box.x0 || f.x0 > box.x1 || f.z1 < box.z0 || f.z0 > box.z1) continue; const P = clipBy(clipBy(f.P, 0, box.x0, box.x1), 2, box.z0, box.z1); if (P.length) yield [P, f]; } }
export function holdsTill(sig, m, box) {
  let F = null; for (const [P, f] of bodyIn(sig, m, box)) { if (f.keep > KNEE) return Infinity; const w = burnW(f.H) * cutAt(f.H, KNEE); for (const p of P) F = Math.max(F ?? -Infinity, p[3] + w); } return F;
}
// заметная доля — SEEN всей видимой в следе поверхности; отвесная стена и плита считаются по своей площади, прут — почти ничем
const SEEN = 0.3;
export function showsFrom(sig, m, box) {
  const L = []; let all = 0; for (const [P, f] of bodyIn(sig, m, box)) { let a = 0.01, y = 0, b = 0; for (let i = 0; i < P.length; i++) { y += P[i][1] / P.length; b += P[i][3] / P.length; } for (let i = 1; i + 1 < P.length; i++) { const u = [0, 1, 2].map(k => P[i][k] - P[0][k]), v = [0, 1, 2].map(k => P[i + 1][k] - P[0][k]); a += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } all += a; L.push([openAt(b, y, f.H, f.keep), a]); }
  if (!L.length) return null; L.sort((p, q) => p[0] - q[0]); let sum = 0; for (const [F, a] of L) { sum += a; if (sum >= all * SEEN) return F; } return L[L.length - 1][0];
}

// где у постройки кольца на высоте тела стоят стены: клетками по следу, в её осях (lx — вдоль лица, lz — вглубь). mesh — её объём (pos, idx), base — подошва,
// at — { X, Z, cr, sr }: где стоит и как повёрнута. near(lx, lz) — у стены ли точка: своя клетка или соседняя; cells — середины клеток со стеной
const WALL = 5;
export function wallsOf(mesh, base, { X, Z, cr, sr }) {
  const set = new Set(), key = (i, j) => (i + 4096) * 8192 + j + 4096, { pos, idx } = mesh;
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], y = v.map(k => pos[k + 1] - base); if (Math.max(...y) <= BODY[0] || Math.min(...y) >= BODY[1]) continue;
    const [a, b, c] = v, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2], ny = uz * wx - ux * wz; if (ny * ny > 0.5 * ((uy * wz - uz * wy) ** 2 + ny * ny + (ux * wy - uy * wx) ** 2)) continue;   // верх цоколя, пол — не стена
    const P = clipBy(v.map((k, i) => { const dx = pos[k] - X, dz = pos[k + 2] - Z; return [dx * cr - dz * sr, y[i], dx * sr + dz * cr]; }), 1, BODY[0], BODY[1]);
    for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[2] - A[2]) / (WALL / 2))); for (let q = 0; q <= n; q++) set.add(key(Math.floor((A[0] + (B[0] - A[0]) * q / n) / WALL), Math.floor((A[2] + (B[2] - A[2]) * q / n) / WALL))); }
  }
  return { cells: [...set].map(k => [(Math.floor(k / 8192) - 4096 + 0.5) * WALL, (k % 8192 - 4096 + 0.5) * WALL]), near: (lx, lz) => { const i = Math.floor(lx / WALL), j = Math.floor(lz / WALL); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (set.has(key(i + a, j + b))) return true; return false; } };
}

// тот же срез, что в краске (render.js burnLeft), без рваного края: сколько точке до среза, единиц; минус — сгорела. keep −2 — развалина, что поднимается сама:
// минус — уже поднялась
export function leftAt(front, b, h, H, keep) {
  if (keep < -2.5) return front > b ? -1 : 1;                                      // обломок поодаль: проступает весь, точками
  const k = (front - b) / burnW(H); if (keep < -1.5) { if (k <= 0) return Infinity; const u = Math.max(0, Math.min(1, (k - 0.15) / 0.85)); return h + 0.5 - (H * 1.15 + 3) * u * u * (3 - 2 * u); }
  if (k <= 0) return Infinity;
  const q = Math.min(1, k), s = q * q * (3 - 2 * q), end = keep > 0.5 ? keep : -3;
  return (H * 1.2 + 8) * (1 - s) + end * s - h + (keep < -0.5 ? GAP_UP : 0);
}
