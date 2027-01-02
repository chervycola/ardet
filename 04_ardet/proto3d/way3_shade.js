// ═══════════════════════════════════════
// ТВОЯ ТЕНЬ У СТЕНЫ С ТЕНЬЮ — «стена с тенью» (st_7), кольцо 1, юг; путь «Рука», очередь атласа № 3.
//   Сама рука на стене уже есть (sky_south.js, «Тень руки», 31.12): ничья, без безымянного пальца, обведена углём; солнце её не двигает, дождь не смывает, красный полдень не берёт. Её контур не тронут.
//   Чего не было — того, кто пришёл. Платон, «Государство», VII, 514b: люди сидят лицом к стене, огонь горит у них за спиной, и видят они тени, свои и чужие. Здесь так и стоит: стена, перед ней человек, свет сзади. Обернёшься —
//   огня там нет. Издали на камнях светло, подходишь — проступает твоя: шаг в шаг, в твой рост, с той стороны, с какой стоишь. Рука рядом вдвое выше. Она не отзывается.
//   Свет не врёт: он один на обе тени, и твоя — честная проекция, по камням, что стоят; где камня нет, её нет тоже. Руки давно нет, и того огня, видно, тоже. Угол взят по дороге: кто идёт мимо, видит себя на стене, не сходя
//   с неё, — и проходит под рукой; встал прямо перед ней — ты справа.
//   В витрине (st_183) и на экране (st_222) рука та же, а тебя нет: стена помнит того, кто перед ней, копия — только руку. Мир этого не говорит.
//   Красный полдень: теней нет ни у кого — и твоей; рука остаётся одна.
//   Огонь мира идёт из-за спины, из городка: теперь за спиной и правда горит, и тень дрожит. Прошёл — света там больше нет, и тебе отбросить нечего. Но камни закоптились все, кроме одного места: где ты стоял у стены в последний
//   раз, осталось светло. Твоя фигура на стене, рядом с рукой, и никуда за тобой не идёт. Не стоял — одна рука. Откуда взялась рука, мир не говорит.
// Своя тень странника до сих пор была только в пещере под нилометром (under1.js buildShadow): там к ней надо было встать и ждать, здесь она просто твоя. Чистый модуль (test/way3_shade.mjs)
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { AIR } from './skyair.js';
import { burnNow, burnAt } from './burn.js';
import { strideOf } from './oversound.js';
import { selfBody } from './selfshape.js';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = cl(k); return k * k * (3 - 2 * k); }, TAU = Math.PI * 2;

// WALL — подошва стены на карте (строка в sky_south.js: сдвиг −12); FROM — откуда свет: градусы от прямого взгляда со стены (минус — слева от того, кто смотрит на руку) и над землёй; FAR — с какой дали тень начинает проступать, FULL — где она уже в полную силу
export const SELF = { WALL: [12607, 13622], FROM: [-19, 2.2], FAR: 92, FULL: 34, EYE: 21, SIDE: 62, WARM: 420 };      // WARM — за сколько пути до стены огонь начинает её качать

// ── ГДЕ СТОЯЛ ── последняя остановка у стены до пожара: [вбок, от стены, высота земли]. Помнится в браузере, забывает ?burn=new
export const KEY = 'ardet3d_shade', KEYS = ['ardet3d_shade'], ROWS = []; let spot;
const lastSpot = () => { if (spot === undefined) { spot = null; try { const q = (localStorage.getItem(KEY) || '').split(',').map(Number); if (q.length === 3 && q.every(Number.isFinite)) spot = q; } catch (e) { /* не помнится */ } } return spot; };
const keepSpot = q => { spot = q; try { localStorage.setItem(KEY, q.map(v => v.toFixed(1)).join(',')); } catch (e) { /* не помнится */ } };
export const forgetSpot = () => { spot = undefined; };

// ── КТО СТОИТ ── силуэт странника — общий с тенью в пещере (selfshape.js): капюшон, пыльник, рваный край
export const body = selfBody;
// ── ГОРИТ ЗА СПИНОЙ ── due — сколько пути огню до стены. Тень дрожит и тянется вверх, не чаще раза в секунду; ноги на месте
export const heatOf = due => (due > 0 ? smooth((SELF.WARM - due) / (SELF.WARM - 40)) : 0);
export const sway = (t, heat, calm) => { if (!(heat > 0)) return undefined; const a = heat * (calm ? 0.3 : 1), x = 0.6 * Math.sin(t * 4.1) + 0.4 * Math.sin(t * 6.3 + 1.3), y = 0.16 + 0.05 * Math.sin(t * 5.2 + 0.6); return ([u, v]) => [u * (1 + 0.12 * a) + v * 0.055 * a * x, v * (1 + a * y)]; };
const KEPT = { tone: 1, code: C.BONE, emis: 0, id: 121 };
// тень у стены. Камни, плоскость лица и ножницы для выпуклых кусков даёт сама стена (sky_south.js): PALM, TURN, standing, meet, areaOf
export function makeSelf({ PALM, TURN, standing, meet, areaOf }) {
  const cA = Math.cos(TURN[0]), sA = Math.sin(TURN[0]), F = PALM.FACE, own = (X, Z) => [X * cA - Z * sA, X * sA + Z * cA];
  const LIGHT = (() => { const [a, e] = SELF.FROM.map(d => d * Math.PI / 180); return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; })();                                       // откуда свет, в осях стены: вбок, вверх, от стены
  // тень на плоскости стены: стоит в (ex, ez), земля под ногами — yf; куски — [x, y] против часовой
  const cast = (ex, yf, ez, parts, bend = p => p) => { const [lx, ly, lz] = LIGHT, h = Math.hypot(lx, lz), ux = lz / h, uz = -lx / h; return parts.map(P => { const Q = P.map(p => { const [u, v] = bend(p); const px = ex + ux * u, pz = ez + uz * u, s = (pz - F) / lz; return [px - lx * s, yf + v - ly * s]; }); return areaOf(Q) > 0 ? Q : Q.reverse(); }); };
  // сколько её: 0 — не дошёл, 1 — у стены. В красный полдень теней нет ни у кого
  const powerOf = (ex, d, noon = 0) => (d < 2 ? 0 : smooth((SELF.FAR - d) / (SELF.FAR - SELF.FULL)) * smooth((SELF.SIDE - Math.abs(ex)) / 16) * (1 - smooth(noon / 0.25)));
  // своей моделью (main.js: glow): собирается каждый кадр, а чужая рядом — раз и навсегда. Скорости свечению не дают — считаем по шагу
  const mem = { t: null, x: 0, X: 0, Z: 0, ph: 0, go: 0, side: 0, v: 0 }, forget = () => Object.assign(mem, { t: null, ph: 0, go: 0, side: 0, v: 0 });
  // на камни, что стоят: кусок тени и кусок кладки, оба выпуклые
  const lay = (m, parts, ink) => { const S = standing(0); m.push().rotY(TURN[0]); for (const P of parts) { const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])); for (const s of S) { if (Math.hypot(s.c[0] - (x0 + x1) / 2, s.c[1] - (y0 + y1) / 2) > 22 + (x1 - x0 + y1 - y0) / 2) continue; const R = meet(P, s.P); if (R.length && areaOf(R) > 1e-3) m.poly(R.map(([x, y]) => [x, y, F + 0.185]), ink); } } m.pop(); return m; };
  const build = (m, tk, calm, g, E) => {
    if (E.hot) { const q = lastSpot(); return q ? lay(m, cast(q[0], q[2], q[1], body()), { ...KEPT }) : m; }                                                                        // огонь прошёл: светлая, не закоптилась
    const [ex, ez] = own(E.x, E.z), d = ez - F, t = tk / 60, fresh = mem.t === null || t < mem.t || t - mem.t > 0.5, dt = fresh ? 0 : t - mem.t, v = dt ? Math.min(120, Math.hypot(E.x - mem.X, E.z - mem.Z) / dt) : mem.v, side = dt ? cl(Math.abs(ex - mem.x) / dt / Math.max(20, v)) : 0; Object.assign(mem, { t, X: E.x, Z: E.z, x: ex, v: mix(mem.v, v, fresh ? 0 : 1 - Math.exp(-dt * 14)) });
    const k = powerOf(ex, d, AIR.noon), goes = mem.v > 8; mem.ph += goes ? mem.v * dt / strideOf(mem.v) : 0; mem.go = cl(mem.go + (goes ? dt : -dt) * 6); mem.side = mix(mem.side, side, 1 - Math.exp(-dt * 7)); if (!goes && mem.go <= 0) mem.ph = Math.round(mem.ph); if (k < 0.04) return m;
    // краска та же, что у чужой, — ночь; пока не подошёл, она реже: растром. Чужая лежит сверху
    const yf = (E.y ?? SELF.EYE) - SELF.EYE, xs = ex - LIGHT[0] * d / LIGHT[2]; if (k > 0.9 && (E.still || 0) > 1 && xs > -22 && xs < 29) { const q = lastSpot(); if (!q || (Math.abs(xs - 1) > 7 && Math.hypot(q[0] - ex, q[1] - ez) > 1.5)) keepSpot([ex, ez, yf]); }      // стоит; где его накрыла чужая, помнить незачем
    lay(m, cast(ex, yf, ez, body(mem.ph, mem.go, mem.side), sway(t, heatOf(burnAt(...SELF.WALL) - burnNow()), calm)), k > 0.96 ? { tone: 0, code: C.NIGHT, emis: 0, id: 120 } : { tone: mix(0.5, 0.02, k), code: 0, emis: 0.3 * (1 - k) ** 2, id: 120 }); return m;
  };
  return { own, LIGHT, cast, powerOf, mem, forget, build, every: d => (d < 150 ? 0 : 60) };
}
