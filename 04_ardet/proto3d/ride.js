// ═══════════════════════════════════════
// ДЕЛО У ВЕЩИ ПУТИ И ЕЁ ХОД — у вещей путей (pathways.js) нет ни имени, ни осмотра, ни сцены; бывает дело: F. Строка вещи говорит act:
//   { at: [x, y, z] — где до него дотягиваются, в мерах вещи от её подошвы; r, size — как у прочих целей взгляда; reach — с какой дали; can() — есть ли оно сейчас (можно не говорить);
//     go(g, E) — сделано: E — x, y, z глаза в мерах вещи, yaw, calm, trips, wide — во сколько раз кадр шире своей высоты. Отдаёт ход — или ничего: тогда вещь ответила сама (кнопка), и странник свободен;
//     end() — ход кончился; still(g, sec, E) → { R, yaw, pitch } — ход, прожитый до секунды: снимкам, ?ride=sec }
//   Ход — пока он идёт, странника ведёт вещь, а не ноги: step(шаг, держит ли «назад») → кончился ли; eye — где глаз, в мерах вещи; turn: { yaw, pitch, k } — куда тянет взгляд и как сильно (мышь остаётся хозяйкой);
//   roll — крен; light(взгляд) → [[сборщик, доля точек 0…1], …] — свет хода: каждый кусок проступает точками, как целая вещь из груды (render.js sift).
//   Мир при этом идёт: час, ветер, погода. Не идут шаг, шов и тихая пересборка (main.js: S.ride). Первая вещь с ходом — щегла (way3_shegla.js).
// Чистый модуль: ни страницы, ни холста (test/way3_shegla.mjs).
// ═══════════════════════════════════════
import { Mesh } from './mesh.js';

export const axesOf = (yaw, pitch) => { const c = Math.cos(pitch), s = Math.sin(pitch), a = Math.sin(yaw), b = Math.cos(yaw); return { fwd: [-a * c, s, b * c], right: [-b, 0, -a], up: [a * s, c, -b * s] }; };
// взгляд тянет, а не ставит: S.yaw и S.pitch — те же, что у мыши
export function aimBy(S, q, dt) { if (!q) return; const k = 1 - Math.exp(-q.k * dt), d = q.yaw - S.yaw; S.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k; S.pitch += (q.pitch - S.pitch) * k; }

export function makeRide({ S, R, ZS, calm, mid, trips = () => 0 }) {
  let now = null, shown = 0; const mesh = [], wide = () => (R().w > 0 && R().h > 0 ? R().w / R().h : undefined), own = T => { const s = S(), [cx, cy] = mid(); return { x: (s.x - cx - T.p[0]) / T.k, y: (s.camY - T.p[1]) / T.k, z: ((s.y - cy) * ZS - T.p[2]) / T.k, yaw: s.yaw, calm, trips: trips(), wide: wide() }; };
  const put = () => { const s = S(), { R: q, P, k } = now; s.x = P[0] + q.eye[0] * k; s.camY = P[1] + q.eye[1] * k; s.y = P[2] + q.eye[2] * k / ZS; s.vx = 0; s.vz = 0; };
  const take = (T, q, frozen) => { const [cx, cy] = mid(), s = S(); now = { R: q, act: T.act, P: [T.p[0] + cx, T.p[1], T.p[2] / ZS + cy], k: T.k, frozen, home: [s.x, s.y] }; s.ride = true; s.seated = false; put(); };
  const G = {
    get on() { return !!now; }, get home() { return now ? now.home : null; },
    // home — где странник стоял, когда взялся: его место, пока ведёт вещь
    // glare — насколько свет хода залил кадр (верх щеглы)
    get roll() { return now ? now.R.roll || 0 : 0; }, get glare() { return now ? now.R.glare || 0 : 0; }, info: () => now && { st: now.R.st, t: now.R.t, k: now.R.k },
    // цель взгляда: молчит, есть у неё только дело. p — подошва вещи в осях сцены, k — её мера, g — земля под ней; shut — вещь занялась: дела больше нет
    target: (act, p, k, g, label, shut = () => false) => ({ id: null, name: '', look: '', X: p[0] + act.at[0] * k, Y: p[1] + act.at[1] * k, Z: p[2] + act.at[2] * k, r: act.r * k, size: (act.size || act.r) * k, min: act.min ?? 0, act, p, k, g, useLabel: act.label || label,
      get use() { const s = S(), [cx, cy] = mid(); return !now && !shut() && Math.hypot(this.X - s.x + cx, this.Z - (s.y - cy) * ZS) < act.reach * k && (!act.can || act.can()) ? 'act' : null; } }),
    // сделано. Отдаёт, взяла ли его вещь
    begin(T) { if (now) return false; const q = T.act.go(T.g, own(T)); if (!q) return false; take(T, q); return true; },
    step(dt, back) { if (!now) return; if (now.frozen) { put(); return; } const done = now.R.step(dt, back), s = S(); aimBy(s, now.R.turn, dt); s.pitch = Math.max(-1.2, Math.min(1.2, s.pitch)); put(); if (done) G.end(); },
    end() { if (!now) return; const a = now.act; now = null; S().ride = false; if (a.end) a.end(); },
    // оборвали — видеокарту отобрали, страница обновляется: странник снова там, где взялся за дело, на своих ногах, а не внутри вещи
    cut() { if (!now) return; const [x, y] = now.home; G.end(); S().x = x; S().y = y; },
    still(T, sec) { if (!T || !T.act.still) return; const q = T.act.still(T.g, sec, { calm, wide: wide() }); take(T, q.R, true); S().yaw = q.yaw; S().pitch = q.pitch; },
    // свет хода — после живого, перед кадром. V — оси взгляда
    draw(V) {
      const L = now && now.R.light ? now.R.light(V) : [], r = R(), [cx, cy] = mid(); for (let i = 0; i < Math.max(L.length, shown); i++) {
        const key = 'ride' + i, q = L[i]; if (q && q[1] > 0.001) { const m = (mesh[i] ||= new Mesh()).clear(); m.push().move(now.P[0] - cx, now.P[1], (now.P[2] - cy) * ZS).scale(now.k); q[0](m); m.pop(); r.setModel(key, m.out(), { dynamic: true, shadow: false, sift: q[1] }); r.models.get(key).on = true; }
        else { const m = r.models.get(key); if (m) m.on = false; } } shown = L.length;
    },
  };
  return G;
}
