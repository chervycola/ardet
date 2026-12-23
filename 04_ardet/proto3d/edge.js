// ═══════════════════════════════════════
// У КРАЯ — костёр W и огонь кольца в объёме: партия, проход, ход у огня, память. Правила и слова — прежней игры
// (src/world/jesterFire.js: WORLD_WEAVE §3½ «играть, не просить»): попросил — отказ до рассвета; сыграл, не попросив, — огонь за
// спиной W ложится до утра; поддался — раз за путь всерьёз. Окно — тот же протокол беседы: под последней репликой W вместо одного
// «Уйти» — выбор. Наружу огонь не пускает нигде, кроме прохода; назад — всегда. Слов своих нет.
// Мера — rimgeo.js, распад и падение — rot.js, проводка — main.js. Чистый модуль: DOM и WebGL не зовёт.
// ═══════════════════════════════════════
import { JF, deal, move, yieldCard, ask, openTonight, saveJesterFire, loadJesterFire } from '../src/world/jesterFire.js';
import { RINGS_D, TOWN, warpedDist } from '../src/world/disc.js';
import { outward } from '../src/world/feedPull.js';
import { HOLD, LET, OUTER, GATE_HALF, gateAt, depthOut, heatAt, rimBlocked, sideOut, ELEM } from './rimgeo.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export const FIRE_ID = 'jester_fire';                     // место W у огня (src/world/jesterFire.js)
export const HOLD_SAY = 'Жар ровный, без щели. Огонь держит край.';   // строка под ногами — той же игры (stepJesterFire)
// сроки, с: проход ложится и встаёт; упёрся — столько, чтобы прозвучала строка, и не чаще
export const EDGE = { LIE: 2.4, RISE: 3.2, PRESS: 0.8, SAY_EVERY: 120, FAR: 700 };

// ── что с краем сейчас ──
// cur — глубина под ногами (warpedDist), depth — доля пустыни за огнём (−1 — не там), heat — жар, open — насколько проход лёг,
// near — близость кромки (0…1 на полутысяче единиц): носитель кадра начинает плыть; wall — до оси прохода под ногами
// back — возвращается снаружи сквозь огонь: языки перед ним пригибаются («обратно — всегда»)
export const makeEdge = () => ({ cur: 0, depth: -1, heat: 0, open: 0, near: 0, wall: 0, back: 0, out: false, side: 'south', elem: 'sand', press: 0, saidAt: -1e9, was: null });
// наружу: от ближайшей точки городка (у углов кольцо скруглено)
export function outwardAt(x, y) {
  const dx = x - clamp(x, TOWN.x0, TOWN.x1), dy = y - clamp(y, TOWN.y0, TOWN.y1), l = Math.hypot(dx, dy);
  return l > 1e-6 ? [dx / l, dy / l] : [0, 1];
}
// шаг: x, y — ноги; t — шаг мира (сутки: отказ и проход живут до рассвета); wantX, wantY — куда хочет идти (ед/с), now — часы.
// Отдаёт событие: { lie } — огонь ложится (сейчас), { say } — строка под ногами. force — снимок: проход лёг
export function edgeStep(st, { x, y, t, dt, wantX = 0, wantY = 0, now = 0, force = false }) {
  const d = st.cur = warpedDist(x, y), tonight = force || openTonight(t);
  st.near = smooth((d - (RINGS_D - 520)) / 520);
  st.depth = depthOut(x, y);
  if (d > OUTER - 2) st.out = true; else if (d < RINGS_D - 2) st.out = false;
  let ev = null;
  if (st.was === null) { st.open = tonight ? 1 : 0; st.was = tonight; }                  // мир собран: проход уже лежит или стоит — без хода
  if (tonight !== st.was) { st.was = tonight; if (tonight) ev = { lie: true }; }
  st.open = clamp(st.open + (tonight ? dt / EDGE.LIE : -dt / EDGE.RISE), 0, 1);
  if (d < RINGS_D - EDGE.FAR) { st.heat = 0; st.press = 0; st.wall = 0; st.back = 0; return ev; }
  st.wall = gateAt(x, y).d;
  st.heat = heatAt(x, y, st.open);
  if (st.depth >= 0) { st.side = sideOut(x, y); st.elem = ELEM[st.side]; }
  // упёрся в огонь и всё идёт наружу — строка под ногами, раз в две минуты
  const o = outwardAt(x, y), way = wantX * o[0] + wantY * o[1], into = way > 6;
  const home = st.out && d < OUTER + 110 && (d < OUTER - 1 || way < -6);
  st.back = clamp(st.back + (home ? dt / 0.7 : -dt / 1.8), 0, 1);
  if (!st.out && into && d > HOLD - 16 && d < LET && !(tonight && st.wall < GATE_HALF)) {
    st.press += dt;
    if (st.press >= EDGE.PRESS && now - st.saidAt >= EDGE.SAY_EVERY) { st.saidAt = now; ev = { ...ev, say: HOLD_SAY }; }
  } else st.press = Math.max(0, st.press - dt * 2);
  return ev;
}
// держит ли огонь точку (x, y): проход открыт, когда огонь уже почти лёг — в стоящий не входят
export const edgeBlocked = (st, x, y) => st.cur > RINGS_D - EDGE.FAR && rimBlocked(x, y, st.cur, st.open > 0.8, st.wall);
// ход у огня: жар вяжет ту часть шага, что ведёт в огонь (вдоль и назад — свободно), а в проходе ноги ведёт по дороге.
// Камеру не поворачивает: только ноги. v — куда хочет идти [x, y], ед/с
export function edgeWalk(st, x, y, v) {
  if (st.out || st.heat <= 0) return v;
  let [vx, vy] = v;
  const sp = Math.hypot(vx, vy);
  if (sp < 0.5) return v;
  if (st.open > 0.5 && st.wall < GATE_HALF + 16 && st.cur > RINGS_D - 60) {
    const g = gateAt(x, y), along = (vx * g.tx + vy * g.ty) / sp;
    if (Math.abs(along) > 0.12) {
      const s = along > 0 ? 1 : -1, off = Math.min(1.2, g.d / GATE_HALF), l = Math.max(1e-6, Math.hypot(g.x - x, g.y - y));
      let ux = g.tx * s + (g.x - x) / l * off * 0.9, uy = g.ty * s + (g.y - y) / l * off * 0.9; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
      const k = 0.7 * st.open * smooth((st.cur - (RINGS_D - 60)) / 50), nx = vx / sp * (1 - k) + ux * k, ny = vy / sp * (1 - k) + uy * k, nl = Math.hypot(nx, ny) || 1;
      vx = nx / nl * sp; vy = ny / nl * sp;
    }
    return [vx, vy];
  }
  // «наружу» — по самой кромке, а она рваная: у огня ход скользит вдоль неё, а не упирается в каждый язык гари
  const o = outward(x, y), vn = vx * o[0] + vy * o[1];
  if (vn <= 0) return v;
  const cut = vn * Math.min(1, 0.82 * smooth(st.heat) + 0.25 * smooth((st.cur - HOLD + 9) / 8));
  return [vx - o[0] * cut, vy - o[1] * cut];
}

// ── партия: выбор под последней репликой ──
// подписи — самого места (useLabel, altNow): «<i>♠</i>СЫГРАТЬ» → «♠ Сыграть», как «Продолжить...» и «Уйти» протокола
export function optWord(s) {
  const m = /<i>(.*?)<\/i>\s*(.*)$/.exec(String(s || '')), w = m ? m[2] : String(s || '');
  return (m ? m[1] + ' ' : '') + w.charAt(0) + w.slice(1).toLowerCase();
}
export function fireOpts(l) {
  if (!l || l.id !== FIRE_ID || typeof l.altNow !== 'function') return [];
  const a = l.altNow();
  return [{ key: a.key, label: optWord(a.label) }, { key: l.useAction, label: optWord(l.useLabel) }];
}
// сделал выбор: слова W (дословно, прежняя игра); opened — огонь лёг этим ходом
export function fireDo(key, t) {
  const was = openTonight(t);
  const text = key === 'fire_play' ? deal(t) : key === 'fire_move' ? move(t) : key === 'fire_yield' ? yieldCard(t) : key === 'fire_ask' ? ask(t) : '';
  if (text) saveEdge();
  return { text, opened: !was && openTonight(t) };
}
// ушёл посреди партии: карты W собирает — в следующий раз сдаёт снова
export function fireLeave() { JF.dealt = false; }
// осмотр W у огня: пока проход лежит, «огонь за его спиной ровный, без щели» неправда — этой строки нет
export const LAST_LOOK = ' Огонь кольца за его спиной ровный, без щели.';
export const fireLook = (look, open) => (open && String(look || '').endsWith(LAST_LOOK) ? String(look).slice(0, -LAST_LOOK.length) : look);
export { openTonight };

// ── память: своя у объёма (ключ ardet3d_edge). falls — сколько раз упал; spill — что осталось у ботинок после последнего падения ──
const KEY = 'ardet3d_edge';
export const edgeMem = { falls: 0, spill: null };
export function loadEdge(d) {
  edgeMem.falls = d && Number.isFinite(d.falls) ? d.falls : 0;
  edgeMem.spill = d && ['sand', 'wet', 'moss'].includes(d.spill) ? d.spill : null;
  if (d && d.jf) loadJesterFire(d.jf);
}
export const saveEdge = () => { try { localStorage.setItem(KEY, JSON.stringify({ jf: saveJesterFire(), falls: edgeMem.falls, spill: edgeMem.spill })); } catch (e) { /* не помнится */ } };
try { loadEdge(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* не помнится */ }
// упал: у ботинок в доме — песок (юг) или лужа (лёд растаял, жижа стекла); хлам своего следа не оставляет. И нитка мха — всегда: в самой
// первой пустоши (апрель, archive/ardet_wasteland.html) упавшего вытаскивал домой мох; слов об этом больше нет — осталась нитка
export function noteFall(elem) { edgeMem.falls++; edgeMem.spill = elem === 'sand' ? 'sand' : elem === 'ice' || elem === 'lake' ? 'wet' : 'moss'; saveEdge(); }
