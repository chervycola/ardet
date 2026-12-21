// ═══════════════════════════════════════
// ПАСХАЛКИ ВАГОНЕТКИ — без новых слов (решение сборки 21.12 §3; проект пасхалок). Всё — коды кадра карты и звуки: ни букв, ни цифр,
// ни имён; тепло одно — уголёк; киновари нет. Чистый модуль: без DOM, GL и звука — его считают игра (main.js под ?cart=1|all; звук —
// undersound.js), рисунок (cartmap.js) и проверки (test/proto3d.mjs).
//   A — круг от донышка: кольцо — след кружки (сеть — cart.js); здесь само пятно: у кромки r(θ) — резкий тёмный край снаружи и ореол,
//       редеющий внутрь (≈14 точек общего вида — так сохнет кофейное кольцо); второй, неполный след — та же r(θ) вокруг сдвинутого
//       центра и только дугой обрубка: где кончился обрубок, там кончилось пятно. «Говорят, кольцевую линию нарисовал след кружки на
//       плане.» (weave/UNDERGROUND_3D_2026-12-17.md:431); «правило исполнено до конца» (src/assets/IRONY_DEVICES.md:18–19);
//   K — звон обходит кольцо: стук на кольце — черта поднятого тона бежит по нити по часовой и через круг (≈14 с) возвращается с другой
//       стороны вполсилы; второй стук до возврата мутит эхо — возврата нет. «удар по рельсу — звон уходит вправо и через долгую паузу
//       возвращается слева, тонкий и постаревший: обошёл все стороны света» (src/assets/CONTENT_POOL.md:122); «Частый стук мутит
//       эхо … Стукнул один раз — слушай.» (weave/UNDERGROUND_3D_2026-12-17.md:384–385);
//   C — «раз — потом два» у затопленного подвала: ближе 400 ед. к подвалу стук «один, пауза 0,6–2,5 с, два подряд» сразу получает тот
//       же ритм из-за воды, от подвала — волна; раз за загрузку карты; «три раза подряд» не отвечают. «Ты стучишь один раз. Потом
//       два.» (src/world/useActions.js:302); дверь входом не делаем (план §10);
//   D — кот идёт к угольку: стоишь 2,5 с на тёмном перегоне — из-за края круга света по нити выходит кот (силуэт 4×2 ночи, глаз — точка
//       кости, не СВЕЧА), садится у уголька мордой к нему, раз медленно моргает; тронулся — отскок прочь, в темноту; раз за загрузку;
//       за кругом света его не видно; молчит. «Кот не участвует. Идёт к настоящему теплу» (src/assets/IRONY_DEVICES.md:81–82);
//       «стоящий тихо дольше двух с половиной секунд — подойдёт и сядет у ног» (src/world/silentCat.js:7);
//   H — звонок на ходу: две аварийные ниши на дуге мачта → срез U4 в 2 тыс. ед. друг от друга; у первой на ходу быстрее 250 ед./с
//       ближе 600 ед. глухо звонит телефон; затормозил — обрывается на полузвонке; постоял у неё — до конца загрузки молчит; вторая
//       молчит всегда. «Две аварийные ниши с мёртвым телефоном.» (weave/UNDERGROUND.md:78); потёмкинская скорость
//       (src/assets/IRONY_DEVICES.md:105–111);
//   эхо тупика — стук-эхолот: от торца тупика впереди по графу (обрубок, платформы, концы отводов) в пределах волны стука — тихий
//       отзвук через 2·d/1250 с. Это отражение, а не ответ: ответ из темноты (18 %, main.js) — прежний.
// ═══════════════════════════════════════
import { edgeAt, ringS, stationUnder, cartPos, walkAhead, trackFrom } from './cart.js';

const TAU = 2 * Math.PI;
const fr = x => x - Math.floor(x);
const h2 = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const n1 = (x, seed) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return h2(i, seed) * (1 - s) + h2(i + 1, seed) * s; };
const wrap = a => { while (a <= -Math.PI) a += TAU; while (a > Math.PI) a -= TAU; return a; };

// A · пятно: RIM — полоса кромки полной силы внутрь от r(θ), ед.; HALO — докуда ореол внутрь (≈14 точек общего вида: 14 / 0,0239 ед.);
// POW — как редеет; UNEVEN — неровность пятна вдоль кромки (шум с шагом CELL ед.); TAPER — доля дуги второго следа, на которой оно к
// концу обрубка сходит до END силы; LUT — углов в таблице r(θ)
export const STAIN = { RIM: 60, HALO: 585, POW: 1.6, UNEVEN: 0.45, CELL: 900, TAPER: 0.15, END: 0.3, LUT: 8192 };
// K · звон: V — ед./с по нити (круг ≈61 тыс. ед. — ≈14 с); DASH — черта, точек кадра; HALF — сила черты на возврате; QUIET — звон
// идёт, только если прежний стук был не ближе стольких с (частый стук мутит эхо — та же мерка, что у волны стука в cartmap.js)
export const RINGK = { V: 4300, DASH: 6, HALF: 0.5, QUIET: 3 };
// C · подвал: R — ближе стольких ед. к подвалу (подножие места); PAUSE — пауза после «раз», с; PAIR — «два подряд» не дольше, с;
// ALONE — до «раз» тишина не меньше, с («раз», а не хвост прежних); DELAY — ответ сразу: через столько с после третьего стука; WAVE —
// волна от подвала, ед.; LIFE — её жизнь, с; MIN — «два» в ответе не чаще, с
export const WET = { R: 400, PAUSE: [0.6, 2.5], PAIR: 0.6, ALONE: 2.5, DELAY: 0.45, WAVE: 500, LIFE: 0.9, MIN: 0.25 };
// D · кот: STAND — стоишь столько с; WALK — идёт от края круга света, с; BLINK — сидит столько с и моргает (глаз гаснет на SHUT с);
// FLEE — отскок, с; CLEAR — тёмный перегон: станции, стрелки, перекрёстки и круг дальше стольких ед. (cart.js CART.CATCH). Где сидит
// (точки кадра, cartmap.js): SEAT — на столько точек вперёд от уголька по ходу (0 — вровень с ним, сбоку), ASIDE — на столько точек
// дальше русла и каймы вагонетки (идёт мимо неё, если вышел из-за спины)
export const CAT = { STAND: 2.5, WALK: 1.5, BLINK: 1.2, SHUT: 0.5, FLEE: 0.45, CLEAR: 120, SEAT: 0, ASIDE: 4 };
// H · ниши: ARC — дуга мачта → срез U4; AT — где ниши по ней от мачты, ед. (обе дальше 600 ед. от стрелок «Камчатки» и Останкино);
// NEAR, FAST — звонит ближе стольких ед. на ходу быстрее стольких ед./с; RING, PAUSE — звонок и пауза, с
export const NICHE = { ARC: 'NP', AT: [2900, 4900], NEAR: 600, FAST: 250, RING: 1.0, PAUSE: 1.4 };
// эхо тупика: R — волна стука (cartmap.js WAVE.R), ед.; V — эхо идёт туда и обратно со скоростью волны, ед./с; MIN — торец ближе
// стольких ед. — эхо сливается со стуком
export const ECHO = { R: 2500, V: 1250, MIN: 40 };

// ── A · пятно-след ──
// поле пятна в точке мира: 0 — нет, 1 — кромка. Кромка — r(θ) следа (net.cup.rAt, таблицей по углу — та же кривая с точностью до долей
// ед.): снаружи — сразу ноль (резкий край), внутрь — RIM ед. полной силы, дальше ореол редеет до HALO; вдоль кромки — неровно. Второй
// след — та же r(θ) вокруг центра, сдвинутого на net.eggs.stub.shift, и только по дуге обрубка: от пересечения с первым следом до
// конца обрубка (у конца сходит до END и обрывается)
export function stainField(net) {
  const cup = net.cup, n = STAIN.LUT, lut = new Float32Array(n + 1);
  let rmin = Infinity, rmax = 0;
  for (let i = 0; i <= n; i++) { const r = cup.rAt(i / n * TAU - Math.PI); lut[i] = r; rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); }
  const rOf = th => { const f = (th + Math.PI) / TAU * n, i = Math.max(0, Math.min(n - 1, Math.floor(f))), u = f - i; return lut[i] * (1 - u) + lut[i + 1] * u; };
  const C1 = { x: cup.C.x, y: cup.C.y }, egg = net.eggs.stub, C2 = { x: C1.x + egg.shift.x, y: C1.y + egg.shift.y };
  // дуга второго следа: углы вокруг C2 от начала обрубка (пересечение) до его конца, по ходу обрубка
  const E = net.edges[egg.edge], a0 = Math.atan2(E.a.y - C2.y, E.a.x - C2.x), pm = edgeAt(E, E.L / 2);
  const sgn = wrap(Math.atan2(pm.y - C2.y, pm.x - C2.x) - a0) >= 0 ? 1 : -1, span = wrap(Math.atan2(E.b.y - C2.y, E.b.x - C2.x) - a0) * sgn;
  const lo2 = Math.max(0, rmin - STAIN.HALO - 60) ** 2, hi2 = (rmax + 60) ** 2;
  const edge = sd => sd > 0 ? 0 : -sd <= STAIN.RIM ? 1 : Math.max(0, 1 - (-sd - STAIN.RIM) / (STAIN.HALO - STAIN.RIM)) ** STAIN.POW;
  const uneven = (th, seed) => 1 - STAIN.UNEVEN * (1 - n1(th * cup.Rm / STAIN.CELL, seed));
  const taper = u => u < 1 - STAIN.TAPER ? 1 : 1 - (1 - STAIN.END) * (u - 1 + STAIN.TAPER) / STAIN.TAPER;
  // u — где точка по дуге второго следа (0 — пересечение, 1 — конец обрубка); вне [0, 1] — второго следа там нет
  const arcU = (x, y) => wrap(Math.atan2(y - C2.y, x - C2.x) - a0) * sgn / span;
  return {
    C1, C2, rOf, arcU, span,
    // сила пятна: первый след и второй (по дуге обрубка); что сильнее
    at(x, y) {
      let m = 0;
      let dx = x - C1.x, dy = y - C1.y, d2 = dx * dx + dy * dy;
      if (d2 > lo2 && d2 < hi2) { const th = Math.atan2(dy, dx), q = edge(Math.sqrt(d2) - rOf(th)); if (q > 0) m = q * uneven(th, 1); }
      dx = x - C2.x; dy = y - C2.y; d2 = dx * dx + dy * dy;
      if (d2 > lo2 && d2 < hi2) {
        const th = Math.atan2(dy, dx), u = wrap(th - a0) * sgn / span;
        if (u >= 0 && u <= 1) { const q = edge(Math.sqrt(d2) - rOf(th)); if (q > 0) m = Math.max(m, q * taper(u) * uneven(th, 2)); }
      }
      return m;
    },
  };
}

// ── ниши (H): две на дуге мачта → U4; сторона — наружу от центра следа (стена трубы, не внутрь кольца) ──
export function nichesOf(net) {
  const E = net.edges[NICHE.ARC], C = net.cup.C;
  return NICHE.AT.map((s, i) => {
    const q = edgeAt(E, s), nx = -q.uy, ny = q.ux, side = (q.x - C.x) * nx + (q.y - C.y) * ny >= 0 ? 1 : -1;
    return { i, edge: E.id, s, x: q.x, y: q.y, ux: q.ux, uy: q.uy, side };
  });
}

// ── состояние пасхалок на загрузку карты (ничего из этого не помнится: «раз за загрузку») ──
export function eggState(net) {
  const bs = net.stations.find(S => S.key === 'basement');
  return { ring: null, wet: null, wetDone: false, cat: null, catDone: false, stand: 0, niche: { silent: false, ringUntil: -1, next: 0 }, basement: bs ? { x: bs.place.x, y: bs.place.y } : null, ringL: net.cup.arcs.reduce((a, A) => a + net.edges[A.id].L, 0) };
}
// на кольце — на дуге следа (перекрёсток дальней — начало или конец дуги)
export const onRing = (net, st) => st.at !== 'hub' && net.edges[st.edge] && net.edges[st.edge].kind === 'arc';

// C · ритм «раз — потом два» по временам стуков (последний — этот): паузы [раз → два, два → два] или null
export function wetRhythm(knocks) {
  const n = knocks.length; if (n < 3) return null;
  const k1 = knocks[n - 3], k2 = knocks[n - 2], k3 = knocks[n - 1], g1 = k2 - k1, g2 = k3 - k2;
  if (g1 < WET.PAUSE[0] || g1 > WET.PAUSE[1] || g2 > WET.PAIR || g2 <= 0) return null;
  if (n >= 4 && k1 - knocks[n - 4] < WET.ALONE) return null;                  // перед «раз» — тишина: иначе это хвост прежних
  return [g1, g2];
}

// стук: что отвечают пасхалки. t — время карты, с; knocks — времена стуков с этим (cart.knocks). События:
//   { k: 'ring', s0 } — звон пошёл по кольцу (вправо); { k: 'mud' } — второй стук замутил звон в пути (возврата не будет);
//   { k: 'wet', gaps, hits } — из-за воды тот же ритм (hits — когда удары, с); { k: 'echo', at, d } — отзвук от торца через at с
export function eggKnock(net, eg, st, t, knocks) {
  const ev = [], prev = knocks.length >= 2 ? knocks[knocks.length - 2] : -1e9;
  // K: звон в пути — второй стук его мутит; звон идёт, только если стукнули на кольце один раз (прежний стук давно)
  if (eg.ring && t < eg.ring.t0 + eg.ring.lap) { eg.ring = null; ev.push({ k: 'mud' }); }
  else if (onRing(net, st) && t - prev >= RINGK.QUIET) {
    eg.ring = { s0: ringS(net, st.edge, st.s), t0: t, L: eg.ringL, lap: eg.ringL / RINGK.V };
    ev.push({ k: 'ring', s0: eg.ring.s0 });
  }
  // C: у подвала, раз за загрузку
  if (!eg.wetDone && eg.basement && st.at !== 'hub') {
    const p = cartPos(net, st), g = Math.hypot(p.x - eg.basement.x, p.y - eg.basement.y) <= WET.R ? wetRhythm(knocks) : null;
    if (g) {
      const g2 = Math.max(WET.MIN, g[1]), h0 = t + WET.DELAY, hits = [h0, h0 + g[0], h0 + g[0] + g2];
      eg.wetDone = true; eg.wet = { t0: t, gaps: [g[0], g2], hits };
      ev.push({ k: 'wet', gaps: [g[0], g2], hits: hits.map(h => h - t) });
    }
  }
  // эхо: первый торец впереди по ходу (сквозь узлы — как их прошла бы вагонетка) в пределах волны
  const e = deadAhead(net, st);
  if (e) ev.push({ k: 'echo', at: 2 * e.d / ECHO.V, d: e.d, node: e.node });
  return ev;
}
// торец тупика впереди по графу в пределах волны стука: { node, d } или null (за кругом узла и за огнём ничего не отражается)
export function deadAhead(net, st) {
  let hit = null;
  walkAhead(net, st, ECHO.R, (N, d) => { if (N.kind === 'end') { if (d >= ECHO.MIN) hit = { node: N.id, d }; return true; } return false; });
  return hit;
}

// тёмный перегон: на пути, станции под вагонеткой нет, ни стрелки, ни перекрёстка, ни шейки — ближе CLEAR ед. по ребру
export function darkAt(net, st) {
  if (st.at === 'hub' || stationUnder(net, st)) return false;
  for (const j of net.edges[st.edge].joints) { const N = net.nodes[j.node]; if (N.kind !== 'end' && Math.abs(j.s - st.s) <= CAT.CLEAR) return false; }
  return true;
}

// шаг пасхалок по времени: t — время карты, с; dt — шаг; R — круг света уголька, ед. (cartmap.js lightR); rnd — с какой стороны выйдет
// кот. События: { k: 'ringBack' } — звон вернулся слева; { k: 'bell' } — телефон в нише звонит (раз); { k: 'bellCut' } — обрыв на
// полузвонке; { k: 'cat', phase } — кот вышел / сел / отскочил (кот молчит: это для проверок)
export function eggTick(net, eg, st, t, dt, R, rnd = Math.random) {
  const ev = [];
  if (eg.ring && t >= eg.ring.t0 + eg.ring.lap) { eg.ring = null; ev.push({ k: 'ringBack' }); }
  catStep(net, eg, st, dt, R, rnd, ev);
  nicheStep(net, eg, st, t, ev);
  return ev;
}

// D · кот: ждёт стоянки на тёмном перегоне → идёт (WALK) → сидит (моргает раз) → тронулся — отскок (FLEE) → ушёл до конца загрузки
function catStep(net, eg, st, dt, R, rnd, ev) {
  if (eg.catDone) return;
  const c = eg.cat;
  if (!c) {
    eg.stand = st.v === 0 && darkAt(net, st) ? eg.stand + dt : 0;
    if (eg.stand < CAT.STAND) return;
    const path = catPath(net, st, R, rnd() < 0.5 ? 1 : -1);
    eg.cat = { phase: 'walk', t: 0, from: path.from, side: rnd() < 0.5 ? 1 : -1, path: path.pts, dir: st.dir, edge: st.edge, s: st.s, R };
    ev.push({ k: 'cat', phase: 'walk' });
    return;
  }
  c.t += dt;
  const moved = st.v > 0 || st.at === 'hub' || st.dir !== c.dir || st.edge !== c.edge || Math.abs(st.s - c.s) > 0.5;
  if (c.phase !== 'flee' && moved) { c.flee0 = catAt(c); c.phase = 'flee'; c.t = 0; ev.push({ k: 'cat', phase: 'flee' }); return; }
  if (c.phase === 'walk' && c.t >= CAT.WALK) { c.phase = 'sit'; c.t -= CAT.WALK; ev.push({ k: 'cat', phase: 'sit' }); }
  else if (c.phase === 'flee' && c.t >= CAT.FLEE) { eg.cat = null; eg.catDone = true; ev.push({ k: 'cat', phase: 'gone' }); }
}
// откуда кот выходит: по нити от вагонетки (вперёд по ходу или из-за спины), до края круга света R; если в ту сторону тупик ближе
// 0,6·R — с другой стороны. pts — мир, от края круга к вагонетке
export function catPath(net, st, R, from) {
  const cut = sgn => {
    const tr = trackFrom(net, st, sgn, R * 1.6, 30), p0 = tr[0] || { x: 0, y: 0 }, out = [];
    for (const q of tr) { out.push(q); if (Math.hypot(q.x - p0.x, q.y - p0.y) >= R) break; }
    const reach = out.length ? Math.hypot(out[out.length - 1].x - p0.x, out[out.length - 1].y - p0.y) : 0;
    return { pts: out.reverse(), reach };
  };
  let a = cut(from);
  if (a.reach < 0.6 * R) { const b = cut(-from); if (b.reach > a.reach) { a = b; from = -from; } }
  return { pts: a.pts, from };
}
// где кот сейчас по его пути (доля пути — для отскока: откуда отскочил), 0…1
function catAt(c) { return c.phase === 'walk' ? Math.min(1, c.t / CAT.WALK) : 1; }
// глаз кота открыт? (моргает раз: сел, через BLINK с глаз гаснет на SHUT с)
export const catEye = c => !(c && c.phase === 'sit' && c.t >= CAT.BLINK && c.t < CAT.BLINK + CAT.SHUT);

// H · телефон в нише: у первой — на ходу быстрее FAST ближе NEAR звонит (звонок RING с, пауза PAUSE); тормоз — обрыв; встал рядом —
// обрыв, и до конца загрузки молчит. У второй — ничего
function nicheStep(net, eg, st, t, ev) {
  const nk = eg.niche, ringing = t < nk.ringUntil;
  const near = st.at !== 'hub' && st.edge === NICHE.ARC && Math.abs(st.s - NICHE.AT[0]) <= NICHE.NEAR;
  if (near && st.v === 0) { nk.silent = true; }
  if (ringing && (st.braking || nk.silent)) { nk.ringUntil = -1; ev.push({ k: 'bellCut' }); return; }
  if (nk.silent || !near || st.v <= NICHE.FAST || st.braking || t < nk.next) return;
  nk.ringUntil = t + NICHE.RING; nk.next = t + NICHE.RING + NICHE.PAUSE; ev.push({ k: 'bell' });
}
