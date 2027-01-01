// ═══════════════════════════════════════
// НА ПОЛЯХ — связка с игрой (weave/MARGIN_ROT_2026-12-31.md): счёт — margin.js, печать листа — marginprint.js, формы — marginform.js, падение и журнал —
// marginfall.js, звук — marginsound.js. Здесь — когда входят и выходят, свет бумаги, что стоит в кадре, где глаз. main.js зовёт: step — раз в шаг мира, eye,
// light, draw и frame — раз в кадр, end — упал.
// ═══════════════════════════════════════
import { MG, marginKind, makeMargin, marginStep, marginEnd, fieldAt } from './margin.js';
import { WASTE_AT } from './waste.js';
import { Mesh } from './mesh.js';
import { depthOut, BAND } from './rimgeo.js';
import { TOWN } from '../src/world/disc.js';
import { FALL_LINE, buildPencil, buildMan, buildLine, linePoints, buildDoodle, doodleAt, DOODLE } from './marginform.js';
import * as SND from './marginsound.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const HOME = [(TOWN.x0 + TOWN.x1) / 2, (TOWN.y0 + TOWN.y1) / 2];                                // куда показывает рука: домой
export const ELEM = 'page';                                // «стихия» тетради: не вязнет, не скользит (rot.js: таких чисел у неё нет)
// вещи пустоши: на юге — формы, на трёх других сторонах — рисунки карточками (main.js signs: круг 15, рост 28). Круг, который их обводит (сдвиг середины от места, радиус), и высота — карандашу и построениям листа. Меры — с самих форм (waste.js): по граням, что выше земли
const SIZE = { ws_0: [-4, -6, 17, 39], ws_1: [2, -8, 51, 24], ws_2: [-38, 39, 166, 317], ws_3: [0, 0, 77, 64], ws_4: [-1, 0, 104, 79], ws_5: [0, 0, 34, 34] };
export const marginThings = () => WASTE_AT.map(q => { const [ox, oy, r, h] = SIZE[q.id] || [0, 0, 20, 24]; return [q.x + ox, q.y + oy, r, h]; });
// свет листа: ровный, без ночи, тумана, звёзд и неба — тон идёт только на штрих. Идущему к черте (взгляд на юг) — сверху-слева из-за плеча, как принято у правши: лица вещей светлые, тени ложатся вправо и от него
export const PAPER_SUN = (() => { const v = [0.5, 0.78, -0.38], l = Math.hypot(...v); return v.map(q => q / l); })();
// k — сколько листа: пока он проступает пятнами, под ним ещё ночная гравюра — и свет сходит с неё, а не щёлкает
export const paperLight = (F, k = 1) => { const m = (a, b) => (a || 0) + (b - (a || 0)) * k, on = k >= 1; return Object.assign(F, { sunDir: PAPER_SUN, orb: on ? null : F.orb || F.sunDir, amb: m(F.amb, 0.34), grey: 0, sun: m(F.sun, 0.72), night: k < 0.5 && F.night, shadows: true, haze: m(F.haze, 0), fogD: on ? 1e9 : F.fogD, fogLum: m(F.fogLum, 0), stars: m(F.stars, 0), disc: on ? null : F.disc, moonPhase: on ? 0 : F.moonPhase, moonInk: on ? 0 : F.moonInk, skyTone: undefined, heat: on ? 0 : F.heat, rot: null, sink: null, air: on ? null : F.air, event: on ? null : F.event, now: null, plain: true, glitch: 0 }); };      // полдень, дождь и жар сходят вместе с прежней печатью, а не за кадр до неё

// D: { S: () => S, R: () => R, ZS, calm, ground(x, y), mid: () => [CX, CY], flag, falls: () => сколько падал }
export function makeMarginGame(D) {
  const { ZS, ground } = D; let leaf = 0, laid = null; let S = null, st = null, near = 0, men = new Mesh(), pen = new Mesh(), art = new Mesh(), menAt = -1, menN = -1, menE = [0, 0, 0], artK = null, edge = null, shown = false, ended = null, line = null, pencil = null;
  let things = marginThings(); let spots = null, spotsAt = '';
  // вещи листу: место в сцене, земля под ними, меры и сколько там нарисовано — по ним печать ведёт построения (marginprint.js)
  const marks = (cx, cy) => { if (spotsAt !== cx + ':' + cy) { spotsAt = cx + ':' + cy; spots = things.map(q => [q[0] - cx, ground(q[0], q[1]), (q[1] - cy) * ZS, q[2], q[3], 0]); } things.forEach((q, i) => { spots[i][5] = fieldAt(st.field, q[0], q[1]) / 255; }); return spots; };
  // где остриё на рисунке: точка рисунка — на лист, стоящий перед странником
  const spot = d => { const [u, v, down] = doodleAt(d.kind, d.u), k = DOODLE.H, x = (d.flip ? -u : u) * k, c = Math.cos(d.yaw), s = Math.sin(d.yaw); return { x: d.x + x * c, y: d.y + x * s, h: v * k + 1.5 + (d.up || 0), down }; };   // x рисунка — вправо для смотрящего
  return {
    get on() { return !!st; }, get st() { return st; }, get log() { return ended; },
    kind: () => (D.R() && D.R().marginBad ? null : marginKind(D.falls(), D.flag)),                 // лист не напечатать (видеокарта не взяла) — за огнём пустыня своей стороны
    enter(x, y, out) { S = D.S(); things = [...marginThings(), ...(D.signs ? D.signs() : [])]; spotsAt = ''; st = makeMargin({ seed: 7 + D.falls(), x, y, out, blank: (a, b, slack) => depthOut(a, b) > FALL_LINE - slack }); edge = null; line = null; ended = null; menAt = -1; artK = null; leaf = 0; },
    leave() { if (st) SND.hush(); st = null; ended = null; },
    // шаг мира: E — { dt, going, depth, w }
    step(E) {
      if (!st) return; const ev = marginStep(st, { ...E, x: S.x, y: S.y, vx: S.vx, vy: S.vz, look: S.yaw, calm: !!D.calm, things, home: HOME, doodleAt: spot });
      near = clamp((E.depth || 0) * 1086 / 70, 0, 1); for (const e of ev) SND.event(e, st, S); SND.tick(st, S, E.dt);
    },
    // лента тянет и на листе, но черта держит только того, кто сам её перешагнул: за тридцать шесть единиц до неё тяги уже нет, а кто идёт вдоль, того не сносит. p — тяга, want — куда идёт, out — наружу
    pull(p, want, out, depth) { const left = (FALL_LINE - depth) * BAND, w = Math.hypot(want[0], want[1]), k = smooth((left - 6) / 36) * (w > 0.01 ? Math.max(smooth((left - 40) / 160), (want[0] * out[0] + want[1] * out[1]) / w, 0) : 1); return [p[0] * k, p[1] * k]; },
    // перешагнул: нога за чертой, и идёт он наружу, а не вдоль
    over: (depth, want, out) => { const w = Math.hypot(want[0], want[1]) || 1, c = (want[0] * out[0] + want[1] * out[1]) / w; return depth >= FALL_LINE + 2 / BAND && c > (depth > FALL_LINE + 30 / BAND ? 0.05 : 0.34); },
    end() { if (!st) return null; ended = marginEnd(st); SND.hush(); return ended; },
    // глаз кадра: на спешке стоит и прыгает; высота — по земле того места, где стоит
    eye(eye) { if (!st || !st.fps || st.stop) return eye; const [cx, cy] = D.mid(); eye[0] = st.eye.x - cx; eye[2] = (st.eye.y - cy) * ZS; eye[1] += ground(st.eye.x, st.eye.y) - ground(S.x, S.y); return eye; },
    light: F => (st ? paperLight(F, F.margin ? F.margin.k : smooth(near)) : F),
    frame(F, k = 1) { if (!st) return null; const [cx, cy] = D.mid(); leaf = k * smooth(near); return { field: st.field, at: [cx, cy], tk: S.t, boil: st.boil, calm: !!D.calm, jump: st.jump, from: st.from && [st.from.x - cx, (st.from.y - cy) * ZS], k: leaf, haste: st.haste, edge, things: marks(cx, cy) }; },
    // формы кадра: карандаш, пропущенные, рисунки на полях, красная черта
    draw() {
      const R = D.R(), none = { buf: null }; if (!st) { if (shown) { shown = false; for (const k of ['mg_pen', 'mg_men', 'mg_art', 'mg_line']) R.setModel(k, new Mesh().flush(), { dynamic: true }); line = null; artK = null; } return void none; }
      shown = true; const [cx, cy] = D.mid(), T = st.tip, gy = (x, y) => ground(x, y); if (laid !== R.models) { laid = R.models; line = null; artK = null; menAt = -1; }      // мир под ним собрали заново — формы тоже
      pencil ||= (() => { const m = new Mesh(); buildPencil(m); return m; })();
      // сперва лист, потом на него опускается карандаш: пока за огнём ещё ночь, его там нет
      const down = st.stop ? 1 : smooth((leaf - 0.35) / 0.45); pen.clear(); if (down > 0) { pen.push().move(T.x - cx, gy(T.x, T.y) + T.h + 170 * (1 - down), (T.y - cy) * ZS).rotY(T.az).rotX(T.tilt); pen.stamp(pencil); pen.pop(); } R.setModel('mg_pen', pen.flush(), { dynamic: true, keep: true });
      // пропущенные: линии повёрнуты к глазу, поэтому пересобираются и на ходу странника — но не чаще восьми раз в секунду, как рисунки
      const at0 = st.fps && !st.stop ? st.eye : S, eye = [at0.x - cx, gy(at0.x, at0.y) + 21, (at0.y - cy) * ZS], moved = Math.hypot(eye[0] - menE[0], eye[2] - menE[2]) > 1.5;
      if (menN !== st.men.length || S.t - menAt > (moved || st.men.some(m => m.go || Math.abs(m.head) > 0.02) ? 0.12 : 0.5)) {
        menAt = S.t; menN = st.men.length; menE = eye; men.clear(); for (const m of st.men) { if (m.wait) continue; men.push().move(m.x - cx, gy(m.x, m.y), (m.y - cy) * ZS).rotY(-m.yaw); buildMan(men, { ...m, eye }); men.pop(); } R.setModel('mg_men', men.flush(), { dynamic: true, shadow: false });
      }
      // рисунки: ведётся — каждый кадр, готовый — с дыханием, восемь раз в секунду
      const key = st.doodles.map(d => d.kind + d.u).join() + (D.calm || !st.doodles.length ? '' : Math.floor(st.boil)) + cx;
      if (key !== artK) { artK = key; art.clear(); for (const d of st.doodles) { art.push().move(d.x - cx, gy(d.x, d.y) + (d.up || 0), (d.y - cy) * ZS).rotY(-d.yaw); buildDoodle(art, d.kind, d.u, D.calm ? null : st.boil / 8 + 1e-4, d.flip); art.pop(); } R.setModel('mg_art', art.flush(), { dynamic: true, shadow: false }); }
      const at = [Math.round(S.x / 400), Math.round(S.y / 400), cx, cy].join(); if (line !== at) { const L = linePoints(depthOut, S.x, S.y); if (L.length > 4) {
        line = at; const m = new Mesh(); buildLine(m, L.map(([x, y]) => [x - cx, (y - cy) * ZS]), (X, Z) => ground(X + cx, Z / ZS + cy)); R.setModel('mg_line', m.flush(), { dynamic: true, shadow: false });
        // куда наружу от черты и докуда лист — печати: дальше окна поля клетки судят по этой прямой
        const k = L.length >> 1, [a, b] = L[k - 2], [c, d] = L[k + 2], l = Math.hypot(c - a, d - b), n = [(b - d) / l, (c - a) / l], s = depthOut(L[k][0] + n[0] * 9, L[k][1] + n[1] * 9) > FALL_LINE ? 1 : -1; edge = [n[0] * s, n[1] * s, (L[k][0] * n[0] + L[k][1] * n[1]) * s];
      } }
    },
    info: () => st && { haste: st.haste, fps: st.fps, men: st.men.length, doodles: st.doodles.map(d => [d.kind, d.u]), tip: { ...st.tip }, rest: st.rest, pages: st.log.length, skip: st.log.filter(q => q).length },
  };
}
