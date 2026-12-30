// ═══════════════════════════════════════
// ПИСЬМО В МИРЕ — ход одного письма: выбрать место, вести почту, дать взять, убрать за собой. Правила и память — post.js, сами почты — postmen.js.
// Мир (земля, упоры, огни, бумага, звук) даёт main.js: makePostGame(env). Письмо в пути всегда одно.
//   Оси почты: ноль — где ляжет, на земле; +z — туда, где стоял странник, когда она вышла (оттуда почта и идёт: от края к городку), +x — её левая рука, y — вверх.
//   Что приходит почте в кадр (Q): t — секунд, как вышла; open, read — секунд, как взялись и как прочитали (−1 — нет); ex, ey, ez — глаз; fx, fz — куда он смотрит; ground(x, z) — высота земли;
//   wind, wx — ветер; night — темно ли; tk — шаг мира (60 в секунду); calm — «меньше движения»; held — открыта ли его бумага; way(u) — дорога ногами (у кого K.walk); mem — своя память.
// ═══════════════════════════════════════
import { Mesh } from './mesh.js';
import { POST, postMem, waitPost, dueIn, spotFor, startPost, lies, stepPost, lostPost, readPost, letterOf, LAST } from './post.js';
import { POSTMEN } from './postmen.js';

const TAU = Math.PI * 2;
// ?post=5 — письмо пятого кольца выходит сразу, где бы ни стоял; ?post=5:8 — стоп-кадр: восьмая секунда; ?post=5:8:2 — и две секунды, как прочитано
export function postFlag(q) {
  const m = /^(\d)(?::([\d.]+))?(?::([\d.]+))?$/.exec(q || ''); if (!m || +m[1] < 1 || +m[1] > LAST) return null;
  return { n: +m[1], at: m[2] === undefined ? null : +m[2], read: m[3] === undefined ? null : +m[3] };
}

export function makePostGame(env) {
  const { S, ZS } = env, mesh = new Mesh(), trail = [], lamps = [], stops = [];
  let st = null, age = 0, nextTry = 0, ask = false, T = null, frame = 0, was = null, forced = env.flag || null;
  const local = (X, Z) => { const c = Math.cos(st.yaw), s = Math.sin(st.yaw), dx = X - st.P[0], dz = Z - st.P[2]; return [dx * c - dz * s, dx * s + dz * c]; };
  const world = (x, z) => { const c = Math.cos(st.yaw), s = Math.sin(st.yaw); return [st.P[0] + x * c + z * s, st.P[2] - x * s + z * c]; };
  const where = () => { const [CX, CY] = env.mid(); st.P = [st.x - CX, env.ground(st.x, st.y), (st.y - CY) * ZS]; st.g = env.footing(st.P[0], st.P[1], st.P[2], st.yaw); if (env.tone) st.g.tone = env.tone(st.x, st.y); };                         // tone — каким тоном тут земля: насыпь у вещи красится в него
  const spot = (x, y, yaw, [a, b]) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x + a * c + b * s, y + (-a * s + b * c) / ZS]; };                    // точка в осях почты → карта
  // можно ли тут: чисто под всем телом почты (K.body — круги [x, z, r]), земля ровная, не вода, не яма, не у чужой вещи и не у места памяти
  const okAt = K => (x, y, yaw) => {
    if (env.same && !env.same(x, y)) return false;                                             // за границей эпох не ложится: шагнёт к письму — и мир пересоберётся под бумагой
    if (env.holy(x, y) || (K.shy && env.shy(K.shy, x, y))) return false;
    if (env.behind && env.behind(x, y)) return false;                                            // за щитом или ящиком вещи не видно, а «осмотреть» светилось бы сквозь него
    if (K.put && env.road && env.road(x, y, 9)) return false;                                     // мелкое — рядом с дорогой, а не на ней: в узоре полотна листок и телефон теряются
    const h = env.ground(x, y), slope = K.slope ?? 0.3;
    for (const [a, b, r] of K.body || [[0, 0, 5]]) {
      const [px, py] = spot(x, y, yaw, [a, b]);
      if (env.blocked(px, py, r) || env.water(px, py) || env.crowded(px, py, r + 10)) return false;
      for (let i = 0; i < 6; i++) { const A = i * TAU / 6, q = env.ground(px + Math.cos(A) * r, py + Math.sin(A) * r / ZS); if (Math.abs(q - h) > slope * (Math.hypot(a, b) + r) + 0.6) return false; }
    }
    return true;
  };
  // откуда лететь: по дороге почты, а кто идёт над самой головой (heads — повороты по очереди) — с той стороны, где ни башни, ни места памяти под крылом; считают от странника. null — неоткуда
  const headFor = (K, x, y, yaw) => { if (!K.air.heads) return env.airClear(x, y, yaw, K.air) ? [0, 0] : null;
    for (const [h, off] of K.air.heads) { const a = yaw + h; if (env.airClear(S.x + off * Math.cos(a), S.y - off * Math.sin(a) / ZS, a, K.air)) return [h, off]; } return null; };
  const okFor = K => { const ok = okAt(K); return K.air ? (x, y, yaw) => headFor(K, x, y, yaw) !== null && ok(x, y, yaw) : ok; };       // над головой башня — ищем другое место или другой заход
  const seenAt = K => (x, y, yaw) => env.inFrame((K.see || K.body || [[0, 0, 5]]).flatMap(([a, b, r]) => [[a - r, b], [a + r, b], [a, b - r], [a, b + r]].map(p => spot(x, y, yaw, p))));
  // дорога ногами (кот): прямые к месту и от него — туда, где нет упоров; u — путь: 0 — место, минус — ещё идёт, плюс — уже уходит. Нет чистой прямой — письмо подождёт
  function wayFor(K, at) {
    const run = (base, len) => { for (const t of [0, 0.2, -0.2, 0.4, -0.4, 0.65, -0.65, 0.95, -0.95, 1.3, -1.3]) { const a = base + t, dx = Math.sin(a), dy = Math.cos(a); let ok = true;
      for (let u = 6; u <= len && ok; u += 5) { const px = at.x + dx * u, py = at.y + dy * u / ZS; ok = !env.blocked(px, py, K.walk.r) && !env.water(px, py) && !env.holy(px, py, 120); } if (ok) return t; } return null; };       // и мимо места памяти не ходят
    const a = run(at.yaw, K.walk.from), b = run(at.yaw + Math.PI, K.walk.to); if (a === null || b === null) return null;
    return u => { const A = u < 0 ? a : Math.PI + b, d = Math.abs(u); return [Math.sin(A) * d, Math.cos(A) * d, A]; };                                            // [x, z, куда от места]
  }
  function start(n) {
    const K = POSTMEN[n], at = spotFor(K, { x: S.x, y: S.y, trail, inward: env.inward(), ok: okFor(K), seen: seenAt(K) }); if (!at) return false;
    const way = K.walk ? wayFor(K, at) : null; if (K.walk && !way) return false;
    if (env.prep) env.prep(n);                                                                                                                                       // звуки лепятся загодя, пока кадр отдыхает
    st = startPost(n, K, at); [st.head, st.off] = (K.air && headFor(K, at.x, at.y, at.yaw)) || [0, 0]; st.way = way; st.mem = {}; st.beats = {}; where(); ask = false; frame = 0;
    T = { id: 'post', letter: n, name: '', look: letterOf(n).text, X: 0, Y: 0, Z: 0, r: K.reach || 15, size: K.size };
    return true;
  }
  function drop() {
    if (st && st.K.bye) st.K.bye(env.device);
    if (T) { const L = env.targets(), i = L.indexOf(T); if (i >= 0) L.splice(i, 1); env.unfocus(T); }
    for (const [L, mine] of [[env.lights(), lamps], [env.blockers(), stops]]) { for (const q of mine) { const i = L.indexOf(q); if (i >= 0) L.splice(i, 1); } mine.length = 0; }
    st = null; T = null; ask = false;
  }
  // что видит почта в этот миг
  const now = E => { const [ex, ez] = local(E.eye[0], E.eye[2]), a = S.yaw + st.yaw; return { t: st.t, open: st.open, read: st.read, ex, ey: E.eye[1] - st.P[1], ez, fx: -Math.sin(a), fz: Math.cos(a), ground: st.g, wind: E.wind, wx: E.wx, tk: E.tk, night: E.night, calm: env.calm, held: E.held, way: st.way, head: st.head, off: st.off, mem: st.mem }; };
  const eyeNow = () => { const [CX, CY] = env.mid(); return { eye: [S.x - CX, S.camY, (S.y - CY) * ZS], ...env.air(), held: env.held() }; };
  // звук: где он сейчас — оттуда и слышно
  function sound(name, Q, more) { const v = (st.K.voice ? st.K.voice(Q, name) : null) || [0, 4, 0], [X, Z] = world(v[0], v[2]); env.sound(name, X, Z, v[1], more); }
  function show() {
    const q = letterOf(st.n); ask = false;
    env.openText({ id: 'post', name: '', look: q.text, place: q.stamp, post: st.n });
    const fresh = readPost(st.n); if (st.read < 0) st.read = 0; if (st.K.onRead) sound(st.K.onRead, now(eyeNow()));
    if (fresh) st.point = true;                                                              // огонь отзовётся, когда лист закроют: пока читают, на горизонт не смотрят
  }
  // странник больше не наверху, не на своих ногах или уехал: письмо в поле его не ждёт
  function away() { if (st) { if (st.read < 0) lostPost(st.n); drop(); } age = 0; trail.length = 0; }
  return {
    away,
    // неподвижные заготовки почты этого кольца — на сборке мира: первая сборка крокодила, камня и шара стоит заметной доли секунды, и в кадре она бы споткнулась
    warm(ring) { const K = POSTMEN[forced ? forced.n : ring]; if (K && K.warm && (forced || dueIn(ring, env.been))) K.warm(); },
    // E у письма: сперва вещь отвечает (K.before секунд: камень поднимают), потом бумага
    take() { if (!st || !lies(st)) return; if (st.open < 0) { st.open = 0; if (st.K.onOpen) sound(st.K.onOpen, now(eyeNow())); } if (st.open >= (st.K.before || 0)) show(); else ask = true; },
    tick(dt) {
      if (!env.here()) return away();
      age += dt;
      { const L = trail[trail.length - 1], d = L ? Math.hypot(S.x - L[0], (S.y - L[1]) * ZS) : Infinity; if (d > 60) trail.length = 0; if (d > 6) { trail.push([S.x, S.y]); if (trail.length > 60) trail.shift(); } }
      if (!st) {
        const ring = env.ring(), go = forced ? age > (forced.at === null ? 2 : 0.2) : ring >= 1 && !env.busy() && waitPost(ring, dt, env.been) && age > POST.FIRST;
        if (!go || S.t < nextTry || !(forced && forced.at !== null) && !env.quiet()) return;
        nextTry = S.t + 0.7; if (!forced && POSTMEN[ring].hours && !POSTMEN[ring].hours.includes(env.hour())) return;                                                  // голуби ночью не летают
        if (!start(forced ? forced.n : ring)) { nextTry = S.t + 2.5; return; }                 // места нет — искать каждый миг незачем
        if (forced) { if (forced.at !== null) { st.t = forced.at; st.stop = true; if (forced.read !== null) st.read = forced.read; } forced = null; }
      }
      else if (env.ring() !== st.n && !env.busy()) waitPost(env.ring(), dt, env.been);         // прежнее письмо ещё лежит, а он уже в другом кольце: там его время тоже идёт
      where();
      const K = st.K, Q0 = st.t, d = Math.hypot(S.x - st.x, (S.y - st.y) * ZS), ev = stepPost(st, { dt: st.stop ? 0 : dt, d, seen: seenAt(K)(st.x, st.y, st.yaw), held: env.held('post') }), Q = now(eyeNow());
      if (ev) { if (ev === 'lost') lostPost(st.n); drop(); return; }
      if (!st.stop) { for (const [at, name, more] of K.cues || []) if (Q0 < at && st.t >= at) sound(name, Q, more);
        for (const L of K.loops || []) { const every = L.every(Q), b = st.beats[L.name] ||= { t: 1e3, n: 0 }; if (!(every > 0)) { b.t = 1e3; continue; } b.t += dt; if (b.t < every) continue; b.t = 0; sound(L.name, Q, { n: ++b.n, every, ...(L.more ? L.more(Q) : null) }); if (L.also && env.free()) L.also(env.device, Q); } }
      // взялся издали — и бумага откроется издали: подсказку «осмотреть» видно с того же места. Отвернулся, пока вещь отвечала, — не откроется: спине её не читают
      if (ask && st.open >= (K.before || 0)) { if (env.focused(T) && env.free()) show(); else ask = false; }
      if (st.point && !env.held()) { st.point = false; env.aim(st.n); }
      st.idle = lies(st) && st.open < 0 && st.read < 0 && !st.stop && (d > 150 || !seenAt(K)(st.x, st.y, st.yaw));
      // взять можно, когда легло; взгляд ловит её там, где она сейчас
      const p = K.take ? K.take(Q) : [0, 3, 0], [X, Z] = world(p[0], p[2]); T.X = X; T.Z = Z; T.Y = st.P[1] + p[1];
      { const L = env.targets(), on = lies(st) && !(K.leaves && st.read > 1.5), i = L.indexOf(T); if (on && i < 0) L.push(T); else if (!on && i >= 0) { L.splice(i, 1); env.unfocus(T); } }
      // упор — с той минуты, как легло, и не раньше, чем странник вышел из-под него
      if (K.feet && !stops.length && lies(st)) for (const [x, z, r] of K.feet) { const [wx, wz] = world(x, z), [CX, CY] = env.mid(), q = { x: wx + CX, y: wz / ZS + CY, r, post: true, free: false }; q.on = () => q.free || (q.free = Math.hypot(S.x - q.x, (S.y - q.y) * ZS) > r + 0.5); stops.push(q); }
      { const L = env.blockers(); for (const q of stops) if (!L.includes(q)) L.push(q); }
      // свет почты: жаровня шара, лампа зонда, экран
      const want = K.lamps ? K.lamps(Q) : []; while (lamps.length < want.length) lamps.push({ warm: true, breath: 0, ph: 0, flicker: 0, own: 'none' });
      lamps.forEach((L, i) => { const q = want[i]; if (!q) { L.k = 0; return; } const [x, z] = world(q.x, q.z); Object.assign(L, { X: x, Y: st.P[1] + q.y, Z: z, r: q.r, k: q.k, warm: q.warm !== false, flicker: q.flicker || 0, breath: q.breath || 0 }); });
      { const L = env.lights(); for (const q of lamps) if (!L.includes(q)) L.push(q); }
    },
    // E: { eye, tk, wind, wx, night, held }
    draw(E) {
      if (!st || !env.vol()) { if (was) { env.hide(); was = null; } return; }
      where(); const Q = now(E), K = st.K, still = was === st && (st.idle || (K.still && K.still(Q))) && env.mid()[0] === st.CX;
      if (still && ++frame % 8) return;                                                                                                                            // лежит и не шевелится, далеко или за спиной — собирается раз в восемь кадров
      st.CX = env.mid()[0]; was = st;
      mesh.clear().move(st.P[0], st.P[1], st.P[2]).rotY(st.yaw); K.build(mesh, Q); env.model(mesh.flush(), K, K.sift ? K.sift(Q) : 1);
    },
    // нашлось бы письму n место у того, кто стоит в x, y и пришёл следом trail (проверкам): где, есть ли дорога коту и чисто ли небо шару
    probe(n, x, y, tr = []) { const K = POSTMEN[n], X = S.x, Y = S.y; S.x = x; S.y = y; try { const at = spotFor(K, { x, y, trail: tr, inward: env.inward(), ok: okFor(K), seen: () => false }); return at && { ...at, way: !K.walk || !!wayFor(K, at) }; } finally { S.x = X; S.y = Y; } },
    drop, lying: () => (st ? st.n : 0),
    info: () => st && { n: st.n, t: st.t, x: st.x, y: st.y, yaw: st.yaw, lies: lies(st), open: st.open, read: st.read, P: st.P && [...st.P], target: T && [T.X, T.Y, T.Z], lamps: lamps.length, stops: stops.length, stay: { ...postMem.stay } },
  };
}
