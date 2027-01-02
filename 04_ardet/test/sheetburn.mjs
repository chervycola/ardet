// Прожог титульного листа (proto3d/sheetburn.js — счёт, titleburn.js — холст): занимается у кнопки, кромка — ниткой, а не лентой, бумага назад не растёт, к концу листа нет
import { readFileSync } from 'node:fs';
import { SB, burnMap, burnFrame, flakes, cellOf, smoulderAt } from '../proto3d/sheetburn.js';
export default async function ({ test, ok, eq, near }) {
  const w = 240, h = 135, at = [0.505, 0.42], M = burnMap(w, h, at, w / h), P = () => new Uint8ClampedArray(w * h * 4), KEYS = new Set(['13,11,10', '226,138,58', '194,59,43', '58,40,24']);
  const shot = t => { const px = P(), no = P(), left = burnFrame(M, t, px, no); return { px, no, left }; }, share = (px, c) => { let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] && px[i] === c[0] && px[i + 1] === c[1]) n++; return n / (w * h); };
  test('карта: первой занимается клетка у кнопки, последняя — к сроку; одна и та же на любой машине; клеток на листе не больше предела', () => {
    let a = 0; for (let k = 1; k < M.b.length; k++) if (M.b[k] < M.b[a]) a = k; ok(Math.hypot((a % w + 0.5) / w - at[0], ((a / w | 0) + 0.5) / h - at[1]) < 0.04, `первой занялась ${a % w},${a / w | 0}`); near(Math.max(...M.b), SB.T, 1e-3, 'последняя:'); ok(M.b.every(Number.isFinite) && M.G.every(v => v > 0), 'в карте дыра'); eq(burnMap(w, h, at, w / h).b.every((v, k) => v === M.b[k]), true, 'вторая карта другая:');
    for (const [W, H] of [[375, 667], [960, 540], [1920, 1080], [3840, 2160]]) { const c = cellOf(W, H); ok(c >= SB.CELL && W / c * H / c <= SB.MAX * 1.01, `${W}×${H}: клеток ${(W / c * H / c).toFixed(0)}`); }
  });
  test('ход: до начала лист цел и чист, к концу его нет; прожжённое назад не зарастает; доля листа только убывает', () => {
    const z = shot(-4); eq([z.left, z.px.some(v => v), z.no.some(v => v)], [1, false, false], 'до начала:'); ok(shot(SB.T + 1.6).left < 2e-3, 'после срока остаётся ' + shot(SB.T + 1.6).left); let was = null, left = 1; for (let t = 0; t <= SB.T + 1.6; t += 0.1) { const q = shot(t); ok(q.left <= left + 1e-9, `на ${t.toFixed(1)} с листа прибыло`); left = q.left; if (was) { let back = 0; for (let i = 3; i < q.no.length; i += 4) if (was[i] && !q.no[i]) back++; eq(back, 0, `на ${t.toFixed(1)} с заросло клеток:`); } was = q.no; }
  });
  test('кромка: нитка, а не лента — свечи на листе не больше четырёх сотых в любую минуту, перед ней всегда уголь; краски только свои', () => {
    for (let t = 0.1; t < SB.T + 1; t += 0.15) { const { px } = shot(t); ok(share(px, [226, 138]) < 0.04, `на ${t.toFixed(2)} с огня ${(share(px, [226, 138]) * 100).toFixed(1)}% листа`); for (let i = 0; i < px.length; i += 4) if (px[i + 3]) { const c = `${px[i]},${px[i + 1]},${px[i + 2]}`; if (!KEYS.has(c)) throw new Error('чужая краска ' + c); } }
    const t = 0.42 * SB.T, { px } = shot(t); let bare = 0, all = 0; for (let j = 4; j < h - 4; j++) for (let i = 4; i < w - 4; i++) { const k = j * w + i, d = (t - M.b[k]) / M.G[k]; if (d < 0 && d > -2.5) { all++; if (!(px[k * 4 + 3] === 255 && px[k * 4] === 13)) bare++; } } ok(all > 200, 'кромки нет'); eq(bare, 0, 'у самого огня бумага не обуглена, клеток:');
  });
  test('ждёт мира — тлеет: дальше крошечного прожога у кнопки не уходит, сколько ни жди; хлопья — той же краской и только с прожжённого', () => {
    ok(smoulderAt(0) === 0 && smoulderAt(600) <= SB.SMOULDER + 1e-9 && smoulderAt(2) > smoulderAt(1), 'тление не сходится'); const q = shot(smoulderAt(600)); ok(q.left > 0.97 && q.left < 1, 'пока мир собирается, сгорело ' + ((1 - q.left) * 100).toFixed(1) + '%'); const px = P(); eq(flakes(M, -1, px), 0, 'хлопья с целого листа:'); const n = flakes(M, 0.63 * SB.T, px); ok(n > 8 && n <= 90, 'хлопьев ' + n); for (let i = 0; i < px.length; i += 4) if (px[i + 3] && !KEYS.has(`${px[i]},${px[i + 1]},${px[i + 2]}`)) throw new Error('хлопья чужой краской');
  });
  test('оболочка: заглавная уходит сразу, как и раньше, — горит копия; «подхват» листа и «меньше движения» — без огня; нет картины — без огня', () => {
    const R = f => readFileSync(new URL('../proto3d/' + f, import.meta.url), 'utf8'), sh = R('shell.js'), tb = R('titleburn.js'), mn = R('main.js'), pg = R('page.html');
    ok(/if \(h\.sheet && !resume\) h\.sheet\.enter\(\);[^\n]*\n    if \(entry\) entry\.style\.display = 'none';/.test(sh), 'копия снимается не до ухода заглавной'); ok(/waitLine\(true\); if \(h\.sheet && !resume\) h\.sheet\.press\(\); return; \}/.test(sh), 'пока мир собирается, лист не тлеет'); ok(/classList\.contains\('art'\) && !calm/.test(tb) && /sheet: makeTitleBurn\(\{ calm: CALM,/.test(mn), 'без картины или с «меньше движения» — а горит'); ok(/pointer-events:none/.test(tb), 'горящий лист ловит нажатия'); ok(/#entry\.burning :is\(#entry-canvas, #entry-glitch, #entry-afisha, #entry-btn\) \{ visibility: hidden; \}/.test(pg), 'под прожогом видна та же картина');
  });
}
