// письма · бумага и ящик: свои проверки. T — помощники набора (test/proto3d.mjs): test, ok, eq, near, Mesh, read, PO, Q
import { buildMailbox } from '../proto3d/town.js';
import { buildRuinMailbox } from '../proto3d/ruin_home.js';
import { boxLetters, burntLetters } from '../proto3d/post_box.js';
import { mossPad, KIT } from '../proto3d/ruinkit.js';
import { T as TONE, BONE, NIGHT } from '../proto3d/inks.js';
import { C } from '../proto3d/mesh.js';

export default function (T) {
  const { test, ok, eq, near, Mesh, read, PO } = T, ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9], of = L => L.map(n => ({ n }));
  // ── БУМАГА ── блок стилей в конце page.html: правила — [селектор, тело], с медиа-условием или без
  const page = () => { const t = read('../proto3d/page.html'), a = t.indexOf('/* ── ПИСЬМА: БУМАГА СВОЕГО ВРЕМЕНИ'), b = t.indexOf('</style>', a); ok(a > 0 && b > a, 'блока писем нет'); return t.slice(a, b); };
  const bare = () => page().replace(/\/\*[\s\S]*?\*\//g, ''), rules = () => [...bare().replace(/@keyframes [^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2]]).filter(([s]) => !s.startsWith('@'));
  const INK = { night: [13, 11, 10], bone: [217, 207, 184], ash: [138, 141, 143], candle: [226, 138, 58], cinnabar: [194, 59, 43], paper: [232, 220, 195], sepia: [58, 48, 38] }, MIST = [61, 74, 58];
  const lum = c => { const q = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]; }, contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }, over = (c, base, a) => c.map((v, i) => v * a + base[i] * (1 - a));
  test('бумага · девять листов: правила — только для писем, краски — только канона, ни картинок, ни скруглений, ни размытия; к словам ничего не дописано', () => {
    const css = bare(), R = rules(); ok(R.length > 40, 'правил мало: ' + R.length); for (const [s] of R) for (const q of s.split(/,(?![^(]*\))/)) ok(/^#p3look\[data-post(="[1-9]")?\]/.test(q.trim()), 'правило не про письма: ' + q.trim());
    for (const n of ALL) ok(R.some(([s, b]) => s === `#p3look[data-post="${n}"]` && /width:/.test(b)) && R.some(([s]) => s === `#p3look[data-post="${n}"] #p3lookText`) && R.some(([s]) => s === `#p3look[data-post="${n}"] #p3lookPlace`), `лист ${n}: нет ширины, слов или печати`);
    ok(!/url\(|border-radius|blur\(|@import|@font-face/.test(css), 'картинка, скругление, размытие или шрифт'); const known = [...Object.values(INK), MIST].map(String);
    for (const [h] of css.matchAll(/#[0-9A-Fa-f]{6}\b/g)) ok(known.includes(String([1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))), 'краска не канона: ' + h); for (const m of css.matchAll(/rgba?\(([^)]+)\)/g)) ok(known.includes(String(m[1].split(',').slice(0, 3).map(Number))), 'краска не канона: ' + m[0]);
    for (const m of css.matchAll(/drop-shadow\((\S+) (\S+) (\S+) /g)) eq(m[3], '0', 'тень размыта:'); for (const [s, b] of R) for (const m of b.matchAll(/(?:box|text)-shadow: ([^;]+);/g)) for (const q of m[1].replace(/\([^)]*\)/g, '').split(',')) { const v = q.replace('inset', '').trim().split(/\s+/); ok(v[0] === 'none' || v[2] === '0' || !/^\d/.test(v[2] || ''), s + ': тень размыта — ' + q); }
    for (const m of css.matchAll(/content: ('[^']*'|none)/g)) ok(["''", "'▾'", 'none'].includes(m[1]), 'дописано к словам: ' + m[1]); for (const m of css.matchAll(/font: [^;]*var\((--\w+)\)/g)) ok(['--ui', '--text'].includes(m[1]), 'чужой шрифт ' + m[1]);
  });
  test('бумага · читается: кегль слов — от 15, печати — от 9; контраст слов и печати с их листом — от 5:1, у папируса — и на перекрестье волокон', () => {
    const R = rules(), rule = (n, tail = '') => R.filter(([s]) => s === `#p3look[data-post="${n}"]${tail}`).map(r => r[1]).join(' '), size = b => [...b.matchAll(/font(?:-size)?: [^;]*?(\d+(?:\.\d+)?)px/g)].map(m => +m[1]), col = (b, d) => { const m = /(?:^|[;\s])color: var\(--(\w+)\)/.exec(b); return INK[m ? m[1] : d]; };
    // на чём стоят слова и на чём — печать: сплошная краска под ними
    const SHEET = { 1: 'bone', 2: 'paper', 3: 'paper', 4: 'paper', 5: 'paper', 6: 'bone', 7: 'paper', 8: 'bone', 9: 'night' }, SEAL = { 1: 'sepia', 2: 'paper', 3: 'night', 4: 'paper', 5: 'paper', 6: 'night', 7: 'bone', 8: 'bone', 9: 'night' };
    for (const n of ALL) {
      const t = rule(n, ' #p3lookText'), p = rule(n, ' #p3lookPlace'); for (const v of size(t)) ok(v >= 15, `письмо ${n}: слова мельче обычных — ${v}`); for (const v of size(p)) ok(v >= 9, `письмо ${n}: печать мельче обычной — ${v}`);
      const a = contrast(col(t, 'sepia'), INK[SHEET[n]]), b = contrast(col(p, 'sepia'), INK[SEAL[n]]); ok(a >= 5, `письмо ${n}: слова к листу ${a.toFixed(1)}:1`); ok(b >= 5, `письмо ${n}: печать к своему ${b.toFixed(1)}:1`);
    }
    // папирус: самое тёмное волокно на самой тёмной полосе — слои фона врозь: полосы ложатся друг на друга, из волокон берём густейшее
    { const L = []; let d = 0, s = ''; for (const c of rule(1, '::before').split('background:')[1]) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) { L.push(s.trim()); s = ''; } else s += c; } const dark = q => Math.max(0, ...[...q.matchAll(/rgba\(58, 48, 38, (0\.\d+)\)/g)].map(m => +m[1])), wide = L.filter(q => q.startsWith('linear-gradient(') && /%/.test(q) && !/calc|no-repeat/.test(q)), thin = L.filter(q => q.startsWith('repeating-') && !/no-repeat/.test(q)); ok(wide.length === 2 && thin.length >= 4, `слоёв: полос ${wide.length}, волокон ${thin.length}`);
      let base = over(INK.candle, INK.bone, 0.1); for (const q of wide) base = over(INK.sepia, base, dark(q)); const w = contrast(INK.night, over(INK.sepia, base, Math.max(...thin.map(dark)))); ok(w >= 5, 'папирус темнее слов: ' + w.toFixed(1)); }
    ok(/#p3look\[data-post\]\[hidden\] \{ display: none; \}/.test(bare()), 'закрытая бумага письма осталась бы на экране'); ok(/@media \(prefers-reduced-motion: reduce\) \{ #p3look\[data-post="9"\]::before \{ animation: none; \} \}/.test(bare()), '«меньше движения» — а край тлеет');
  });
  // ── ЯЩИК ──
  const built = (f, home, g = () => 0) => { PO.loadPost({ home }); const m = new Mesh(); f(m, g); return m; }, solo = (n, f = boxLetters, o = {}) => { const m = new Mesh(); f(m, of([n]), { g: () => 0, box: [[2.9, 11.2, 0.9], -0.62, 0.12], ...o }); return m; };
  const box = m => { const b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < m.p.length; i++) { const k = i % 3 * 2; b[k] = Math.min(b[k], m.p[i]); b[k + 1] = Math.max(b[k + 1], m.p[i]); } return { x: [b[0], b[1]], y: [b[2], b[3]], z: [b[4], b[5]] }; }, LID = 18.3;
  test('ящик · писем нет — прежний до точки, и целый, и в развалинах', () => {
    const a = new Mesh(); a.box(-1, 0, -1, 1, 12, 1, TONE(0.16)); a.box(-5, 11, -2.6, 5, 18, 2.6, TONE(0.32)); a.box(-5, 18, -2.6, 5, 18.3, 2.6, TONE(0.44)); a.box(-3, 14.6, 2.6, 3, 15.4, 2.7, NIGHT); a.box(-2, 14.9, 2.6, 1, 16.3, 2.85, { ...BONE, id: a.id() });
    const q = built(buildMailbox, []); for (const k of ['p', 'n', 'a', 'i']) eq(q[k], a[k], 'целый ящик, ' + k);
    const r = new Mesh(); r.push().rotZ(-0.24).rotX(0.1); r.box(-1, -3, -1, 1, 12, 1, TONE(0.16)); r.pop(); r.push().move(2.9, 11.2, 0.9).rotZ(-0.62).rotX(0.12); r.box(-5, -4, -2.6, 5, 3, 2.6, TONE(0.32)); r.box(-5, 3, -2.6, 5, 3.3, 2.6, TONE(0.44)); r.box(-3, -0.4, 2.6, 3, 0.4, 2.7, TONE(0.04)); r.box(-2, -0.1, 2.6, 1, 1.3, 2.85, { ...BONE, id: r.id() }); r.pop(); mossPad(r, -2.4, 0.6, 2.6, { g: () => 0, h: 0.6, seed: 3 });
    const w = built(buildRuinMailbox, []); for (const k of ['p', 'n', 'a', 'i']) eq(w[k], r[k], 'ящик в развалинах, ' + k);
  });
  test('ящик · девять писем — девять вещей, каждая сама по себе и на своей опоре: на крышке, через край крышки, в щели, на земле', () => {
    const none = built(buildMailbox, []).count, all = built(buildMailbox, ALL); ok(all.p.every(Number.isFinite) && all.n.every(Number.isFinite), 'число не число'); ok(all.count > none + 800 && all.count < none + 3200, 'граней ' + (all.count - none)); eq(ALL.reduce((s, n) => s + solo(n).count, none), all.count, 'вещь зависит от соседей:'); eq(built(buildMailbox, [7, 2]).count, none + solo(2).count + solo(7).count, 'не те письма:');
    for (const n of ALL) ok(solo(n).count >= 20, `письмо ${n}: вещи нет`); for (const n of [1, 2, 4, 9]) { const y = box(solo(n)).y[0]; ok(y >= LID - 0.4 && y <= LID + 0.12, `письмо ${n} не стоит на крышке: ${y.toFixed(2)}`); }
    for (const n of [3]) { const b = box(solo(n)).y; ok(b[1] >= LID && b[1] <= LID + 0.5 && b[0] > 4, `письмо ${n} не висит через край: ${b.map(v => v.toFixed(1))}`); } { const b = box(solo(6)); near(b.z[0], 2.62, 0.06, 'листовка не из щели:'); ok(b.y[1] <= 15.9 && b.y[1] >= 14.6, 'листовка мимо щели'); }
    const hill = (x, z) => 0.12 * x - 0.08 * z; for (const n of [5, 7, 8]) { const m = solo(n, boxLetters, { g: hill }); let low = 1e9, under = 0; for (let i = 0; i < m.p.length; i += 3) { const d = m.p[i + 1] - hill(m.p[i], m.p[i + 2]); low = Math.min(low, d); if (d < -0.9) under++; } ok(low <= 0.12 && !under, `письмо ${n} на склоне: ${low.toFixed(2)}, под землёй ${under}`); }
    const b = box(all); ok(b.x[0] > -9 && b.x[1] < 12 && b.y[1] < 27 && b.z[1] < 7 && b.z[0] > -4, 'свалка: ' + JSON.stringify(b));   // до стены дома — девять единиц
    const red = m => { const S = new Set(); for (let i = 0; i < m.a.length; i += 4) if (m.a[i + 1] === C.CINNABAR || m.a[i + 1] === C.CANDLE) S.add(i); return S.size; }; for (const n of ALL) eq(red(solo(n)) > 0, n === 4 || n === 5 || n === 6, `письмо ${n}: красное`);
  });
  test('ящик · после пожара: каждая вещь — как её материал; девятому огонь ничего не сделал; плитку обживает мох, когда остыло', () => {
    const none = built(buildRuinMailbox, []).count, all = built(buildRuinMailbox, ALL); ok(all.p.every(Number.isFinite), 'число не число'); ok(all.count > none + 500 && all.count < none + 2600, 'граней ' + (all.count - none)); for (const n of ALL) ok(solo(n, burntLetters).count >= 12, `письмо ${n}: ничего не осталось`);
    const same = (a, b) => { const p = box(a), q = box(b); return ['x', 'y', 'z'].every(k => Math.abs((p[k][1] - p[k][0]) - (q[k][1] - q[k][0])) < 1e-6); }; ok(solo(9).count === solo(9, burntLetters).count && same(solo(9), solo(9, burntLetters)), 'пепел сгорел ещё раз'); ok(!same(solo(4), solo(4, burntLetters)), 'письмо цело');
    const red = m => { for (let i = 0; i < m.a.length; i += 4) if (m.a[i + 1] === C.CINNABAR) return true; return false; }; eq(ALL.filter(n => red(solo(n, burntLetters))), [4], 'красное после огня — только сургуч:'); { const m = solo(4, burntLetters), b = box(m); ok(b.y[1] - b.y[0] > 3.5, 'сургуч не стёк'); }   // стёк отвесно: в осях мира, а не ящика
    ok(solo(8, burntLetters, { moss: false }).count < solo(8, burntLetters).count, 'мох на горячем'); const was = KIT.moss; KIT.moss = false; try { eq(built(buildRuinMailbox, [8]).count - built(buildRuinMailbox, []).count, solo(8, burntLetters, { moss: false }).count, 'на свежем пепелище мох:'); } finally { KIT.moss = was; }
    for (const n of [1, 3, 5, 7, 8, 9]) { const y = box(solo(n, burntLetters)).y[0]; ok(y > -0.6 && y < 0.25, `письмо ${n} не на земле: ${y.toFixed(2)}`); }
  });
}
