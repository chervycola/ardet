#!/usr/bin/env node
// ═══════════════════════════════════════
// ТАБЛИЦЫ ТОНА НОСИТЕЛЕЙ — для штриха на постройках (proto3d/inktone.js; render.js SOLID_FS bstroke). Штрих держит не
// непрерывный тон v, а то, что из v напечатал бы оттиск: долю кости P(v) — долю порогов носителя ниже v (кость там, где
// яркость выше порога, render.js POST_FS: col = lum > thB ? BONE : NIGHT). Пороги — те же строки оттиска: синий шум, веса
// носителя (блок «if (ws > 0.001)»), литографское зерно, ветка узора колец 1–3 (выбивка, тессера, нож по низкому ключу).
// Их не переписывают руками: этот файл переводит текст оттиска в JS (векторы — покомпонентно) и считает доли по полю
// точек экрана (узор по экрану — режим по умолчанию). Таблицы перезаписывает одна команда:
//   node proto3d/inktone-make.mjs
// Тест (test/proto3d.mjs) пересчитывает их тем же переводом и сверяет с записанными.
// ═══════════════════════════════════════
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { blueNoise } from './noise.js';
import { MEDIA, mediumByName, patternByName } from './seam.js';

export const INK_N = 32;                        // таблица — 33 значения, v = i / 32
export const KNIFE_LOW = [0, 0.25, 0.5, 0.75, 1];   // нож печатает по низкому ключу кадра: таблица на каждый узел, между — смесь
export const FIELD = 384;                       // поле точек экрана FIELD × FIELD: кратно клетке шума (64), шагу резца (3) и блокам (8)
const TICKS = [0, 1000, 2000, 3000];            // растр плывёт по времени: у такого носителя доля — средняя по этим часам

// ── перевод GLSL → JS: подмножество, каким писаны пороги оттиска. Вектор — несколько JS-переменных (имя_0, имя_1, …), его
// выражение — список строк по компонентам; целые типы делят нацело. Функции пользователя — со скалярным результатом ──
const TOK = /\s*(?:(\d+\.\d*(?:[eE][-+]?\d+)?|\.\d+(?:[eE][-+]?\d+)?|\d+(?:[eE][-+]?\d+)?)|([A-Za-z_]\w*)|(\+\+|--|&&|\|\||[<>=!]=|[-+*/]=|[-+*/%<>=!?:;,(){}.\[\]]))/y;
const TYPES = { float: [1, false], int: [1, true], bool: [1, false], vec2: [2, false], vec3: [3, false], vec4: [4, false], ivec2: [2, true], ivec3: [3, true], ivec4: [4, true] };
const SW = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3 };
const UN1 = { floor: 'Math.floor', abs: 'Math.abs', sin: 'Math.sin', cos: 'Math.cos', sqrt: 'Math.sqrt', exp: 'Math.exp', log: 'Math.log', exp2: '2 ** ', log2: 'Math.log2', sign: 'Math.sign', fract: '_fract', radians: '_rad' };
function lex(src) {
  src = src.replace(/\/\/[^\n]*/g, '').replace(/\$\{NOON_[A-Z]+\}/g, '');           // врезка красного полудня (noonink.js) порогов не меняет
  const out = []; TOK.lastIndex = 0;
  while (TOK.lastIndex < src.length) {
    const i = TOK.lastIndex, m = TOK.exec(src);
    if (!m) { if (/^\s*$/.test(src.slice(i))) break; throw new Error('перевод оттиска: не прочесть «' + src.slice(i, i + 40) + '»'); }
    out.push(m[1] !== undefined ? { t: 'num', v: m[1] } : m[2] !== undefined ? { t: 'id', v: m[2] } : { t: 'op', v: m[3] });
  }
  return out;
}
export function glslToJs(src, scope0 = {}, natives = {}) {
  const T = lex(src); let p = 0, tmp = 0;
  const peek = (k = 0) => T[p + k] || { t: 'eof', v: '' }, next = () => T[p++];
  const is = v => peek().v === v, eat = v => { if (!is(v)) throw new Error(`перевод оттиска: ждали «${v}», а там «${peek().v}» (${T.slice(Math.max(0, p - 6), p + 6).map(t => t.v).join(' ')})`); return next(); };
  const scopes = [Object.assign({}, scope0)], funcs = Object.assign({}, natives);
  const look = n => { for (let i = scopes.length - 1; i >= 0; i--) if (n in scopes[i]) return scopes[i][n]; return null; };
  const declare = (n, v) => { scopes[scopes.length - 1][n] = v; return v; };
  const varOf = (name, n, int) => ({ n, int, js: n === 1 ? [name] : Array.from({ length: n }, (_, i) => `${name}_${i}`) });
  const E = (c, int = false) => ({ c, int });
  const pick = (e, i) => e.c[e.c.length === 1 ? 0 : i];
  const bin = (a, b, op) => {
    const n = Math.max(a.c.length, b.c.length), int = a.int && b.int;
    return E(Array.from({ length: n }, (_, i) => op === '/' && int ? `Math.trunc(${pick(a, i)} / ${pick(b, i)})` : `(${pick(a, i)} ${op} ${pick(b, i)})`), int);
  };
  const call = (name, args) => {
    if (TYPES[name]) {                                              // конструктор
      const [n, int] = TYPES[name], flat = args.flatMap(a => a.c);
      const c = flat.length === 1 ? Array(n).fill(flat[0]) : flat.slice(0, n);
      if (c.length !== n) throw new Error('перевод оттиска: конструктор ' + name + ' из ' + flat.length);
      return E(int ? c.map(x => `Math.trunc(${x})`) : c, int);
    }
    if (UN1[name]) return E(args[0].c.map(x => UN1[name] === '2 ** ' ? `(2 ** ${x})` : `${UN1[name]}(${x})`), name === 'floor' && args[0].int);
    const n = Math.max(...args.map(a => a.c.length));
    const cw = f => E(Array.from({ length: n }, (_, i) => f(...args.map(a => pick(a, i)))));
    switch (name) {
      case 'min': return cw((a, b) => `Math.min(${a}, ${b})`);
      case 'max': return cw((a, b) => `Math.max(${a}, ${b})`);
      case 'mod': return cw((a, b) => `_mod(${a}, ${b})`);
      case 'pow': return cw((a, b) => `Math.pow(${a}, ${b})`);
      case 'step': return cw((e, x) => `(${x} < ${e} ? 0 : 1)`);
      case 'clamp': return cw((x, a, b) => `Math.min(Math.max(${x}, ${a}), ${b})`);
      case 'mix': return cw((a, b, t) => `_mix(${a}, ${b}, ${t})`);
      case 'smoothstep': return cw((a, b, x) => `_smooth(${a}, ${b}, ${x})`);
      case 'dot': return E(['(' + args[0].c.map((x, i) => `${x} * ${args[1].c[i]}`).join(' + ') + ')']);
      case 'length': return E([`Math.sqrt(${args[0].c.map(x => `${x} * ${x}`).join(' + ')})`]);
    }
    if (funcs[name]) return E([`${funcs[name]}(${args.flatMap(a => a.c).join(', ')})`]);
    throw new Error('перевод оттиска: неизвестная функция ' + name);
  };
  const PREC = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6 };
  function primary() {
    const t = next();
    if (t.t === 'num') return E([String(+t.v)], !/[.eE]/.test(t.v));
    if (t.v === '(') { const e = expr(); eat(')'); return e; }
    if (t.t === 'id') {
      if (t.v === 'true' || t.v === 'false') return E([t.v]);
      if (is('(')) { next(); const args = []; while (!is(')')) { args.push(expr()); if (is(',')) next(); } eat(')'); return call(t.v, args); }
      if (t.v === 'float' && is('[')) throw new Error('перевод оттиска: массив внутри выражения');
      const v = look(t.v); if (!v) throw new Error('перевод оттиска: неизвестное имя ' + t.v);
      if (v.arr4 || v.arrF) return { ref: v, name: t.v, c: [] };
      return E(v.js.slice(), v.int);
    }
    throw new Error('перевод оттиска: не выражение «' + t.v + '»');
  }
  function postfix() {
    let e = primary();
    for (;;) {
      if (is('.')) { next(); const s = next().v; e = E([...s].map(ch => { const k = SW[ch]; if (k === undefined || e.c[k] === undefined) throw new Error('перевод оттиска: поле .' + s); return e.c[k]; }), e.int); }
      else if (is('[')) {
        next(); const ix = expr(); eat(']');
        if (e.ref && e.ref.arr4) { const i = +ix.c[0]; if (!Number.isInteger(i)) throw new Error('перевод оттиска: номер в ' + e.name + ' — не число'); e = E([0, 1, 2, 3].map(j => `${e.name}_${i}_${j}`)); }
        else if (e.ref && e.ref.arrF) e = E([`${e.name}[${ix.c[0]}]`]);
        else throw new Error('перевод оттиска: индекс у не массива');
      } else return e;
    }
  }
  function unary() {
    if (is('-')) { next(); const e = unary(); return E(e.c.map(x => `(-${x})`), e.int); }
    if (is('+')) { next(); return unary(); }
    if (is('!')) { next(); const e = unary(); return E([`(!${e.c[0]})`]); }
    return postfix();
  }
  function binary(min) {
    let a = unary();
    for (;;) {
      const op = peek().v, pr = PREC[op];
      if (!pr || pr < min) return a;
      next(); const b = binary(pr + 1);
      if (op === '&&' || op === '||' || PREC[op] <= 4) a = E([`(${a.c[0]} ${op === '==' ? '===' : op === '!=' ? '!==' : op} ${b.c[0]})`]);
      else a = bin(a, b, op);
    }
  }
  function expr() {
    const c = binary(1);
    if (!is('?')) return c;
    next(); const a = expr(); eat(':'); const b = expr();
    const n = Math.max(a.c.length, b.c.length);
    return E(Array.from({ length: n }, (_, i) => `(${c.c[0]} ? ${pick(a, i)} : ${pick(b, i)})`), a.int && b.int);
  }
  function decl(type, isConst) {
    const [n, int] = TYPES[type], out = [];
    do {
      const name = next().v;
      if (is('[')) {                                               // const float NAME[N] = float[N](…);
        next(); next(); eat(']'); eat('='); next(); eat('['); next(); eat(']'); eat('(');
        const vals = []; while (!is(')')) { vals.push(expr().c[0]); if (is(',')) next(); } eat(')');
        declare(name, { arrF: true }); out.push(`const ${name} = [${vals.join(', ')}];`); continue;
      }
      const v = declare(name, varOf(name, n, int));
      if (is('=')) {
        next(); const e = expr();
        out.push(`${isConst ? 'const' : 'let'} ${v.js.map((x, i) => `${x} = ${int && !e.int ? `Math.trunc(${pick(e, i)})` : pick(e, i)}`).join(', ')};`);
      } else out.push(`let ${v.js.map(x => `${x} = 0`).join(', ')};`);
    } while (is(',') && next());
    eat(';');
    return out.join('\n');
  }
  function assign() {
    const name = next().v, v = look(name); if (!v || !v.js) throw new Error('перевод оттиска: присвоение неизвестному ' + name);
    if (is('++') || is('--')) { const op = next().v; return `${v.js[0]}${op}`; }
    const op = next().v; if (!['=', '+=', '-=', '*=', '/='].includes(op)) throw new Error('перевод оттиска: оператор ' + op);
    const e = expr();
    if (v.js.length === 1) return `${v.js[0]} ${op} ${e.c[0]}`;
    const ts = v.js.map((_, i) => `_t${tmp++}`);
    return `{ const ${ts.map((t, i) => `${t} = ${pick(e, i)}`).join(', ')}; ${v.js.map((x, i) => `${x} ${op} ${ts[i]};`).join(' ')} }`;
  }
  function stmt() {
    if (is('{')) { next(); scopes.push({}); const out = []; while (!is('}')) out.push(stmt()); next(); scopes.pop(); return '{\n' + out.join('\n') + '\n}'; }
    if (is('if')) { next(); eat('('); const c = expr(); eat(')'); const a = stmt(); if (is('else')) { next(); return `if (${c.c[0]}) ${a} else ${stmt()}`; } return `if (${c.c[0]}) ${a}`; }
    if (is('for')) {
      next(); eat('('); scopes.push({});
      const init = TYPES[peek().v] ? decl(next().v, false).replace(/;$/, '') : (() => { const a = assign(); eat(';'); return a; })();
      const c = expr(); eat(';'); const st = assign(); eat(')'); const body = stmt(); scopes.pop();
      return `for (${init}; ${c.c[0]}; ${st}) ${body}`;
    }
    if (is('return')) { next(); const e = expr(); eat(';'); return `return ${e.c[0]};`; }
    if (is('const')) { next(); return decl(next().v, true); }
    if (TYPES[peek().v] && peek(1).t === 'id') return decl(next().v, false);
    const a = assign(); eat(';'); return a + ';';
  }
  function func() {
    const rt = next().v, name = next().v; eat('(');
    if (TYPES[rt][0] !== 1) throw new Error('перевод оттиска: функция ' + name + ' с векторным результатом');
    const params = [], sc = {};
    while (!is(')')) { const ty = next().v, pn = next().v, v = varOf(pn, TYPES[ty][0], TYPES[ty][1]); sc[pn] = v; params.push(...v.js); if (is(',')) next(); }
    eat(')');
    if (natives[name]) { let depth = 0; do { const t = next(); if (t.v === '{') depth++; else if (t.v === '}') depth--; } while (depth > 0); return ''; }   // своя (шум — из таблицы)
    funcs[name] = name; scopes.push(sc);
    const body = stmt(); scopes.pop();
    return `function ${name}(${params.join(', ')}) ${body}`;
  }
  const out = [];
  while (p < T.length) {
    if (is('const')) { next(); out.push(decl(next().v, true)); continue; }
    if (TYPES[peek().v] && peek(1).t === 'id' && peek(2).v === '(') { out.push(func()); continue; }
    out.push(stmt());
  }
  return out.join('\n');
}

// ── пороги оттиска из текста render.js: функция (x, y) → thB в точке экрана для носителя (веса, ветка, ключ, часы) ──
export function thresholdOf(rd) {
  const post = rd.slice(rd.indexOf('const POST_FS'), rd.indexOf('function compile('));
  const cut = (a, b, from = 0) => { const i = post.indexOf(a, from), j = post.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error('в оттиске нет «' + a + '»'); return post.slice(i, j); };
  const noise = cut('float hash(vec2 p)', '\nvec3 dirQ(');                   // hash, nz (свой — из таблицы), snz
  const pats = cut('const float PECK_Q[', '\nvoid main()');                  // ветка узора колец 1–3
  const cb = (post.match(/\n\s*(ivec2 cb = [^\n]*;)/) || [])[1];
  const body = cut('float th = nz(qq);', 'float lum = s.r, code = s.g;');     // порог: шум, веса, зерно, ветка
  if (!cb) throw new Error('в оттиске нет клетки блоков (cb)');
  const scope = {
    qq: { n: 2, int: false, js: ['qq_0', 'qq_1'] }, gl_FragCoord: { n: 4, int: false, js: ['fc_0', 'fc_1', '0', '1'] },
    mA: { n: 4, js: ['mA_0', 'mA_1', 'mA_2', 'mA_3'] }, mB: { n: 4, js: ['mB_0', 'mB_1', 'mB_2', 'mB_3'] }, uMedP: { arr4: true },
    uSeam: { n: 4, js: ['0', '0', '0', '0'] }, back: { n: 1, js: ['false'] }, fresh: { n: 1, js: ['true'] }, d: { n: 1, js: ['0.5'] },
    uLow: { n: 1, js: ['uLow'] }, uTick: { n: 1, js: ['uTick'] },
  };
  const js = glslToJs(noise + '\n' + pats, {}, { nz: 'nz' }) + '\nreturn function (qq_0, qq_1) {\nconst fc_0 = qq_0 + 0.5, fc_1 = qq_1 + 0.5;\n'
    + glslToJs(cb + '\n' + body, scope, { nz: 'nz', hash: 'hash', snz: 'snz', peckTh: 'peckTh', tessTh: 'tessTh', knifeTh: 'knifeTh' }) + '\nreturn thB;\n};';
  const BN = blueNoise(64);
  const lib = {
    _fract: x => x - Math.floor(x), _rad: d => d * Math.PI / 180, _mod: (a, b) => a - b * Math.floor(a / b), _mix: (a, b, t) => a * (1 - t) + b * t,
    _smooth: (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
    nz: (x, y) => (BN[(((Math.floor(y) % 64) + 64) % 64) * 64 + (((Math.floor(x) % 64) + 64) % 64)] + 0.5) / 256,
  };
  const make = new Function(...Object.keys(lib), 'mA_0', 'mA_1', 'mA_2', 'mA_3', 'mB_0', 'mB_1', 'mB_2', 'mB_3', 'uMedP_0_0', 'uMedP_0_1', 'uMedP_0_2', 'uMedP_0_3', 'uMedP_1_0', 'uMedP_1_1', 'uMedP_1_2', 'uMedP_1_3', 'uLow', 'uTick', js);
  // med — восемь весов носителя (seam.js mediumByName), pat — ветка узора (patternByName), low — низкий ключ, tick — часы
  return (med, pat, low = 0, tick = 0) => make(...Object.values(lib), ...med, ...pat, ...pat, low, tick);
}

// доля кости P(v) при v = i / INK_N: доля точек поля, где порог ниже v (кость — где яркость выше порога)
export function tableOf(th, ticks = [0]) {
  const N = FIELD * FIELD, all = new Float64Array(N * ticks.length);
  let k = 0;
  for (const fn of ticks.map(t => th(t))) for (let y = 0; y < FIELD; y++) for (let x = 0; x < FIELD; x++) all[k++] = fn(x, y);
  all.sort();
  const out = [];
  for (let i = 0; i <= INK_N; i++) { const v = i / INK_N; let lo = 0, hi = all.length; while (lo < hi) { const m = (lo + hi) >> 1; if (all[m] < v) lo = m + 1; else hi = m; } out.push(lo / all.length); }
  return out;
}
// все носители мира: по имени — таблица; у ножа — по узлу низкого ключа (KNIFE_LOW)
export function inkTables(rd) {
  const thr = thresholdOf(rd), out = {};
  for (const name of Object.keys(MEDIA)) {
    const med = mediumByName(name), pat = patternByName(name), drift = med[5] > 0;
    const one = low => tableOf(tick => thr(med, pat, low, tick), drift ? TICKS : [0]);
    out[name] = pat[0] === 3 ? KNIFE_LOW.map(one) : one(0);
  }
  return out;
}

// ── запись: блок таблиц в proto3d/inktone.js между метками ──
const here = dirname(fileURLToPath(import.meta.url));
export const TABLE_FILE = resolve(here, 'inktone.js');
export const MARK0 = '// ── ТАБЛИЦЫ (пишет node proto3d/inktone-make.mjs; руками не править) ──', MARK1 = '// ── конец таблиц ──';
const fmt = a => '[' + a.map(v => +v.toFixed(5)).join(', ') + ']';
export function tablesSource(T) {
  const rows = Object.entries(T).map(([n, t]) => Array.isArray(t[0]) ? `  ${n}: [\n${t.map(r => '    ' + fmt(r)).join(',\n')},\n  ],` : `  ${n}: ${fmt(t)},`);
  return `${MARK0}\nexport const INK_TONE = {\n${rows.join('\n')}\n};\n${MARK1}`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const t0 = Date.now(), T = inkTables(readFileSync(resolve(here, 'render.js'), 'utf8'));
  const src = readFileSync(TABLE_FILE, 'utf8'), i = src.indexOf(MARK0), j = src.indexOf(MARK1);
  if (i < 0 || j < 0) throw new Error('в ' + TABLE_FILE + ' нет меток таблиц');
  writeFileSync(TABLE_FILE, src.slice(0, i) + tablesSource(T) + src.slice(j + MARK1.length));
  console.log(`таблицы тона носителей перезаписаны: ${Object.keys(T).length} носителей, ${((Date.now() - t0) / 1000).toFixed(1)} с → ${TABLE_FILE}`);
}
