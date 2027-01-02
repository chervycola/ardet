// Тропы городка проходимы — в обе стороны, как идёт гость: смотрит на точку тропы впереди и держит W. Поводом была проверка 02.01.2027: мост, жёлоб канцелярии и вышка у русла встали на тропы, а все
// проверки упоров были зелёными — каждая мерила свою вещь, и ни одна не спросила у тропы.
// SHUT — где тропа и должна упереться: она кончается у самой вещи. Второе — голова: на тропе нет досок на высоте глаза
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

export default async function (T) {
  const { test, ok, eq, fireGame, W } = T;
  const walk = (g, P) => {
    const { at, S } = g, keys = at('keys'), free = p => !at('blockedAt')(p.x, p.y, 5) && !at('noGround')(p.x, p.y); while (P.length > 4 && !free(P[0])) P = P.slice(1);      // начало тропы — под самой вещью: идём с первой свободной точки
    S.seated = false; S.wake = null; S.x = P[0].x; S.y = P[0].y; S.vx = S.vz = 0; S.camY = at('footY')(S.x, S.y) + 21; let i = 1, still = 0, t = 0;
    for (; i < P.length && t < 90;) {
      while (i < P.length - 1 && Math.hypot(P[i].x - S.x, P[i].y - S.y) < 13) i++; if (i === P.length - 1 && Math.hypot(P[i].x - S.x, P[i].y - S.y) < 14) break;
      S.yaw = Math.atan2(S.x - P[i].x, P[i].y - S.y); keys.add('KeyW'); const a = S.x, b = S.y; at('step')(1 / 30); t += 1 / 30; still = Math.hypot(S.x - a, S.y - b) < 0.5 ? still + 1 / 30 : 0; if (still > 2) { keys.clear(); const e = P[P.length - 1]; return { x: Math.round(S.x), y: Math.round(S.y), left: Math.round(Math.hypot(e.x - S.x, e.y - S.y)) }; }
    }
    keys.clear(); return t < 90 ? null : { x: Math.round(S.x), y: Math.round(S.y), left: 1e3 };
  };
  // страница игры — без отступов (build.js unindent), но текст шейдеров цел: они врезаются друг в друга по строкам вместе с отступом. Срезанные вслепую, они роняли сборку на шве в первое кольцо
  test('страница игры · отступы срезаны только в коде: текст в обратных кавычках, вложенный и с подстановкой, — до буквы; перенос обратной чертой — не режем', () => {
    const src = readFileSync(new URL('../build.js', import.meta.url), 'utf8'), lib = ['/opt/node22/lib/node_modules/typescript/lib/typescript.js', new URL('../node_modules/typescript/lib/typescript.js', import.meta.url).pathname].find(existsSync); if (!lib) return;
    const i = src.indexOf('function unindent('), fn = new Function(src.slice(i, src.indexOf('\n}\n', i) + 2) + '\nreturn unindent;')(), ts = createRequire(import.meta.url)(lib), glsl = '`void main() {\n  bool rear = ${f(`a\n    b`)};\n  }`', code = 'function a() {\n    if (x) {\n\t\tb = ' + glsl + ';\n        c("\\n  ");\n    }\n}';
    const out = fn(code, ts); ok(out.includes(glsl), 'текст шейдера тронут'); eq(out.replace(glsl, '').match(/\n[ \t]/g), null, 'отступ остался:'); ok(out.includes('c("\\n  ")'), 'отступ внутри строки срезан'); const odd = 'a = "x\\\n   y";\n  b'; eq(fn(odd, ts), odd, 'строка с переносом:');
  });
  const NEAR = 60;                                                            // тропа кончается у вещи: последние шаги — её
  test('тропы городка · держишь W и идёшь по тропе туда и обратно — нигде не встал: ни в перила моста, ни в жёлоб, ни в ногу вышки', () => {
    const LS = globalThis.localStorage, m = new Map(); globalThis.localStorage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
    try {
      const g = fireGame('scene=fire&phase=0.3&first=done&rain=off&noon=off&town=whole', { game: true }), L = W.arteryLines.filter(l => /^road:town-p-/.test(l.id) && l.pts.length > 4), bad = []; ok(L.length >= 20, 'троп ' + L.length);
      for (const l of L) for (const back of [false, true]) { const r = walk(g, back ? [...l.pts].reverse() : l.pts); if (r && r.left > NEAR) bad.push(`${l.id.slice(12)} ${back ? 'назад' : 'туда'}: встал у ${r.x},${r.y}, осталось ${r.left}`); }
      eq(bad, [], 'на тропе встал:');
    } finally { globalThis.localStorage = LS; }
  });
}
