import { readFileSync } from 'node:fs';
import { glslJs } from './glsljs.mjs';
// бензин на воде (proto3d/oilfilm.js; слово автора 01.01.2027: «дождь у нас токсичный и лужи от него „бензиновых“ отливов»): краски автора, счёт шейдера и счёт проверки, где плёнка есть и где её нет
export default async function (T0) {
  const { test, ok, eq, near, fireGame } = T0, O = await import('../proto3d/oilfilm.js'), { OIL, oilPack, oilRead, oilUniform, makeFilm, OIL_GLSL, OIL_PRINT_GLSL } = O, { C, Mesh } = await import('../proto3d/mesh.js'), FR = await import('../proto3d/townfar.js'), E = await import('../proto3d/sky_east.js'), { poolAt, bqh, POOL } = await import('../proto3d/rainfall.js');
  const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

  // сам шейдер, числами: земля ровная, глаз на 21; E — как его складывает оттиск; d — ночь, lit — какие огни тёплые
  const RD = src('proto3d/render.js'), fnOf = (s, n) => new RegExp(`(?:float|vec2|vec3|vec4) ${n}\\([^)]*\\) \\{[\\s\\S]*?\\n?\\}\\n`).exec(s)[0], NOISE = fnOf(RD, 'bqh') + fnOf(RD, 'bqn'), OFF = Array.from({ length: 8 }, () => [0, 0, 0, 1]), SH = glslJs(NOISE + OIL_GLSL, { uOil: [], uLights: OFF, uLightK: Array(8).fill(0) }), four = a => Array.from({ length: OIL.STEPS + 1 }, (_, i) => [...a.slice(i * 4, i * 4 + 4)]); let now = null;
  const look = ({ T = 50, dark = 0, lit = 255, lights = OFF, K = [], steps = [], rain = 0, sky = 1, eye = [0, 21, 0], foot = 0.1, blue = false }) => {
    const F = makeFilm(); F.M.t = T; F.M.steps = steps; const U = { uOil: four(oilUniform(F.now({ blue, wet: 1 }), dark, new Float32Array((OIL.STEPS + 1) * 4), lit)), uLights: lights, uLightK: Array.from({ length: 8 }, (_, i) => K[i] || 0) };
    return (x, z, deep = 0.3) => { if (now !== U) SH.$set(now = U); const w = [x, 0, z], d = [x - eye[0], -eye[1], z - eye[2]], l = Math.hypot(...d), v = d.map(q => q / l), E = SH.oilLight(sky, SH.oilLamps(w) + SH.oilGlint(w, v)); return oilRead(Math.round(SH.oilAt([x, z], v, deep, 1, E, foot, rain) * 255) / 255); };
  };
  const field = (f, n = 1600, x0 = -60, x1 = 60, z0 = 25, z1 = 105) => { const k = Math.round(Math.sqrt(n)), out = []; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) out.push(f(x0 + (x1 - x0) * (i + 0.37) / k, z0 + (z1 - z0) * (j + 0.61) / k)); return out; }, share = (A, t) => A.filter(t).length / A.length, ink = q => q[0] < 6 && q[1] > 0.05;
  test('шейдер числами: днём на луже все шесть красок и чёрная вода между ними; шагнул — полосы переползли, стоишь — стоят', () => {
    const a = field(look({})); for (let i = 0; i < 6; i++) ok(share(a, q => q[0] === i) > 0.03, 'краски ' + i + ' почти нет: ' + share(a, q => q[0] === i)); const b = share(a, q => q[0] === 6); ok(b > 0.1 && b < 0.5, 'чёрной воды ' + b); ok(share(a, ink) > 0.5, 'плёнка не светится');
    const by = e => field(look({ eye: e }), 900, -25, 25, 12, 45), was = by([0, 21, 0]), ch = c => share(c.map((q, i) => [q[0] !== was[i][0]]), q => q[0]); eq(ch(by([0, 21, 0])), 0); ok(ch(by([0, 21, 9])) > 0.2 && ch(by([9, 21, 0])) > 0.1, 'шагнул, а полосы на месте: ' + [ch(by([0, 21, 9])), ch(by([9, 21, 0]))]); const feet = field(look({ eye: [0, 21, 60] }), 400, -8, 8, 52, 68), far = field(look({}), 400, -40, 40, 70, 110); ok(share(feet, q => q[0] === 6) > share(far, q => q[0] === 6), 'под ногами плёнка сплошная');
  });
  test('шейдер числами: ночью без огня красок нет, только редкие костяные точки к дальнему краю; костёр кладёт дорожку к глазу; невидимый «свет места» воде не светит', () => {
    const n = field(look({ dark: 1 })); eq(share(n, q => q[0] < 6), 0, 'ночью цветно:'); const mean = A => A.reduce((s, q) => s + q[1], 0) / A.length, near1 = mean(field(look({ dark: 1 }), 400, -10, 10, 8, 20)), far = mean(field(look({ dark: 1 }), 400, -40, 40, 80, 120)); ok(far > near1 + 0.02 && far < 0.15, 'воду ночью не отличить от земли или она белая: ' + [near1, far]);
    const fire = [[0, 12, 130, 90], ...OFF.slice(1)], on = look({ dark: 1, lights: fire, K: [1.2], lit: 1 }), pale = look({ dark: 1, lights: fire, K: [1.2], lit: 0 }); const way = share(field(on, 400, -4, 4, 50, 78), ink), side = share(field(on, 400, 60, 90, 20, 60), ink); ok(way > 0.3, 'дорожки от костра нет: ' + way); ok(side < way / 4, 'горит всё озеро, а не дорожка: ' + side); eq(share(field(pale, 400, -40, 40, 50, 120), ink), 0, 'от невидимого света места вода горит:');
    const lone = look({ dark: 1, lights: [[0, 30, 190, 45], ...OFF.slice(1)], K: [1.2], lit: 1 }); ok(share(field(lone, 400, -3, 3, 70, 100), ink) > 0.15, 'огонь дальше своего круга света дорожки не кладёт: ' + share(field(lone, 400, -3, 3, 70, 100), ink)); eq(share(field(lone, 400, 50, 80, 40, 90), ink), 0, 'а в стороне от неё горит:');
  });
  test('шейдер числами: нога рвёт плёнку до чёрной воды, и та срастается; капля бьёт дырку, а кольцо её не режется краем клетки; часы через час не прыгают', () => {
    const at = age => field(look({ T: 50, steps: [[0, 60, 50 - age, 1]] }), 196, -2, 2, 58, 62), black = q => q[0] === 6; ok(share(at(0.5), black) > 0.85, 'под ногой плёнка цела: ' + share(at(0.5), black)); const whole = field(look({ T: 50 }), 196, -2, 2, 58, 62); near(share(at(13.5), black), share(whole, black), 0.06, 'не срослась:');
    const wet = look({ rain: 1, T: 77, foot: 0.05 }); ok(/if \(d < 0\.7 \* \(1\.0 - ra \* 2\.2\)\) hole = 1\.0;/.test(OIL_GLSL), 'капли дырок не бьют');
    const jumps = f => { let on = 0, off = 0; for (let k = -6; k <= 6; k++) for (let j = 0; j < 160; j++) { const z = 24 + j * 0.37, c = x => f(x, z)[0]; on += c(k * 7 - 0.03) !== c(k * 7 + 0.03); off += c(k * 7 + 2.97) !== c(k * 7 + 3.03); } return [on, off]; }, [on, off] = jumps(wet); ok(off > 60 && on < off * 1.25, 'кольца капель обрезаны по клетке: ' + [on, off]);
    const a = field(look({ T: 3599.99 })), b = field(look({ T: 3600.01 })); ok(share(a.map((q, i) => [q[0] !== b[i][0]]), q => q[0]) < 0.01, 'раз в час узор прыгает');
  });
  test('оттиск: краска ложится плашкой, вода чернотой, небо по ней — точками; ни свечи, ни серого', () => {
    const P = glslJs('const vec3 BONE = vec3(2.0, 2.0, 2.0); const vec3 NIGHT = vec3(0.0, 0.0, 0.0);\n' + OIL_PRINT_GLSL), q8 = v => Math.round(v * 255) / 255; for (let i = 0; i < 6; i++) for (const th of [0.02, 0.3, 0.6, 0.97]) eq(P.oilInk(q8(oilPack(i, 0.49)), th).map(v => Math.round(v * 255)), OIL.INKS[i], 'краска ' + i + ':');
    for (let i = 0; i < 7; i++) eq(P.oilInk(q8(oilPack(i, 0)), 0.02), [0, 0, 0], 'без света краска видна:'); const sky = [...Array(200)].filter((_, k) => P.oilInk(q8(oilPack(6, 0.3)), (k + 0.5) / 200)[0] === 2).length / 200; near(sky, 0.3, 0.03);
  });
  test('проводка: земля, озеро и пруд пишут плёнку её кодом, оттиск печатает её красками; небо подлинника — внутри каймы, а не снаружи; разводы — на месте высохшего', () => {
    const G = RD.slice(RD.indexOf('const TERRAIN_FS'), RD.indexOf('const CARD_VS')), M = RD.slice(RD.indexOf('const MODEL_FS'), RD.indexOf('const MODEL_DEPTH_FS')); ok(/blue = oilOwn\(\) > 0\.5 && gl\.x > uOil\[0\]\.x \*/.test(G), 'небо и плёнка поменялись местами'); ok(/vec4\(dayTone\(vW, uEyeB\), 0\.66, 0\.0, 0\.0\) : vec4\(oilAt\(wq, normalize\(vW - uEyeB\), gl\.x, [^\n]*uWet\.y\), 0\.69, 0\.0, 0\.0\)/.test(G), 'земля'); ok(/o = vec4\(oilPack\(mod\(floor\(st\)[^\n]*0\.69, 0\.0, 0\.0\); return;/.test(G), 'разводы');
    ok(/o = vec4\(vAtt\.w > 1\.5 \? vAtt\.x : oilAt\(vW\.xz \+ uWorld, normalize\(vW - uEye\)[^\n]*0\.69, id, 0\.0\)/.test(M), 'озеро'); ok(/else if \(code > 0\.68 && code < 0\.7\) col = oilInk\(s\.r, th\);/.test(RD), 'оттиск'); ok(!/pointLights\(vW\)[^;]*oilFoot|pointLights\(vW\) \+ oilGlint/.test(RD), 'воде светят невидимые огни');
    ok(/bool warm = code > 0\.5 && code < 0\.9 && !\(code > 0\.68 && code < 0\.7\);/.test(RD), 'красный полдень плёнку не берёт: озеро стоит чёрно-белым посреди красного листа'); const K = src('proto3d/look_kit.js'), w = new Function('s', 'return ' + /bool warmInk\(vec4 s\) \{ return ([^;]+);/.exec(K)[1]); eq([0.6, 0.66, 0.69, 0.8].map(g => w({ g })), [true, false, false, true], 'вещества колец 8–9 принимают воду за огонь:'); ok(/lit: near\.reduce\(/.test(src('proto3d/main.js')));
  });
  test('вода у вещей: пруд у пристани и лодка — в бензине, сосуды и Голодный камень — чёрная вода, у подлинника — небо; белой бумаги нигде нет', () => {
    const P = src('proto3d/sky_paper.js'); eq([E.waterInk({ blue: false }, 3).code, E.waterInk({ blue: false }, 3).tone], [C.NIGHT, 0]); eq(E.waterInk({ blue: true }, 3).code, C.DAY); ok(/waterOf = \(A, film\) => \(A\.blue \? \{[^}]*C\.DAY[^}]*\} : \{ tone: film, code: C\.OIL, emis: 0 \}\)/.test(P) && (P.match(/waterOf\(A, 0\.\d+\)/g) || []).length === 2); ok(!/tone: 0, code: C\.GROUND, emis: (night|A\.night) \? 0\.6 : 1/.test(P + src('proto3d/sky_east.js')), 'где-то ещё белая бумага');
  });
  test('высыхая, лужа сходит на нет, а не пропадает разом', () => {
    let n = 0; for (let i = 300; i < 420 && n < 8; i++) for (let j = 300; j < 303; j++) { if (bqh(i + 1.3, j + 1.3) > POOL.SHARE) continue; const th = 0.12 + 0.5 * bqh(i + 9.4, j + 9.4), C0 = POOL.CELL, area = wet => { let s = 0; for (let x = -0.3; x < 1.3; x += 0.025) for (let y = -0.3; y < 1.3; y += 0.025) { const X = (i + x) * C0, Y = (j + y) * C0; if (Math.floor(X / C0) === i && Math.floor(Y / C0) === j && poolAt(X, Y, wet) > 0) s++; } return s; }, full = area(th + 0.3); if (full < 60) continue; n++; const last = area(th + 0.004); ok(last <= full * 0.05, `лужа ${i},${j}: перед исчезновением ещё ${last} из ${full}`); ok(area(th + 0.15) > full * 0.3, 'к середине лужи почти нет'); } ok(n >= 6, 'луж для счёта мало: ' + n);
  });
  test('в игре: кончился подлинник — бензин затягивает небо за минуту с небольшим; страницу обновили посреди — плёнка та же', () => {
    const { at } = fireGame('?scene=fire&wet=1&rain=off&water=blue', { game: true }), G = at('SKYG'), step = at('weatherStep'), F = () => G.oilNow()[0]; G._film.front = OIL.RIM; ok(F() < 0.1, 'небо уже затянуто: ' + F()); for (let i = 0; i < 80; i++) step(0.5); const mid = F(); ok(mid > 0.3 && mid < 0.9, 'за сорок секунд ' + mid); for (let i = 0; i < 160; i++) step(0.5); ok(F() > 1.2, 'не затянуло: ' + F());
    const M = G.WX.skyMem, was = M.film; M.film = [0.64, 0.9]; G._film.front = 0; G._film.peak = 0; G.skyFlags(new URLSearchParams('')); eq([G._film.front, G._film.peak], [0.64, 0.9], 'плёнка забыта:'); M.film = null; G.skyFlags(new URLSearchParams('')); eq([G._film.front, G._film.peak], [OIL.RIM, 0]); M.film = was; eq([G.WX.pickSky({ film: [0.5, 1] }).film, G.WX.pickSky({ film: [9, 1] }).film, G.WX.pickSky({}).film], [[0.5, 1], null, null]);
  });
  test('краски — автора, из первой версии мира: пять с его нефти на озере и одна — его ядовитая зелёная; чужих нет', () => {
    const a = src('archive/ardet_wasteland.html'), slick = /SWIRLING OIL SLICKS[\s\S]{0,700}?\[('#[0-9a-f]{6}'(?:,'#[0-9a-f]{6}')*)\]/.exec(a)[1].match(/#[0-9a-f]{6}/g), green = /btoxic:'(#[0-9a-f]{6})'/.exec(a)[1];
    eq(OIL.INKS.map(hex).sort(), [...slick, green].sort()); eq(OIL.INKS.length, OIL.CUTS.length + 1);
  });
  test('краска и сколько её — одним числом кадра: точка в восемь бит хранит и то, и другое без путаницы', () => {
    for (let i = 0; i < 7; i++) for (let k = 0; k <= 70; k++) { const L = k / 70, r = Math.round(oilPack(i, L) * 255) / 255, [j, m] = oilRead(r); eq(j, i, 'краска перепутана при ' + L + ':'); near(m, L, 0.015); ok(r <= 1, 'не влезло'); }
    const lv = [...OIL_GLSL.matchAll(/i \* (\d+)\.0 \+ floor\(clamp\(L, 0\.0, 1\.0\) \* (\d+)\.0/g)][0]; ok(lv && OIL_PRINT_GLSL.includes(`v / ${lv[1]}`) && OIL_PRINT_GLSL.includes(`/ ${lv[2]}.0`), 'сцена пакует одной мерой, а печать читает другой'); near(oilPack(1, 0), +lv[1] / 255, 1e-9);
  });
  test('воду подлинника плёнка сперва обводит каймой, а кончился он — затягивает небо; у оттиска она вся сразу', () => {
    const F = makeFilm(), front = (b = true) => F.now({ blue: b })[0]; for (let t = 0; t < 40; t += 0.1) F.tick(0.1, { wet: 0.8, first: true, blue: true }); near(front(), OIL.RIM, 1e-6, 'идёт подлинник, а небо уже тонет:');
    let was = front(), jump = 0, shut = null; for (let t = 0; t < 120; t += 0.1) { F.tick(0.1, { wet: 0.8 - t / 210, blue: true }); jump = Math.max(jump, front() - was); ok(front() >= was, 'небо отвоёвывает лужу'); was = front(); if (shut === null && was > 1.43) shut = t; }
    ok(jump < 0.01, 'рывок ' + jump); ok(shut > 60 && shut < 130, 'затянуло за ' + shut); F.tick(0.1, { wet: 0.2 }); ok(F.now({ blue: false })[0] >= 1.5 && F.now({ blue: false })[3] === 0);
    for (let t = 0; t < 2; t += 0.1) F.tick(0.1, { wet: 0.8, first: true, blue: true }); near(front(), OIL.RIM, 1e-6);
  });
  test('пик воды держится, пока мокро, — по нему и ложатся разводы; высохло — забыт. Шаг помнится столько, сколько рвана плёнка, и не больше четырёх', () => {
    const F = makeFilm(), peak = () => F.now()[1]; F.tick(1, { wet: 0.3 }); F.tick(1, { wet: 0.9 }); F.tick(1, { wet: 0.5 }); near(peak(), 0.9, 1e-6); F.tick(1, { wet: 0 }); eq(peak(), 0);
    for (let k = 0; k < 9; k++) { F.step(k, -k); F.tick(0.4); } const n = F.now(), at = i => [...n.slice(i * 4, i * 4 + 4)]; eq(at(OIL.STEPS).slice(0, 2), [8, -8]); near(at(OIL.STEPS)[2], 0.4, 1e-5); eq(at(1).slice(0, 2), [5, -5]); eq(n.length, (OIL.STEPS + 1) * 4);
    for (let t = 0; t < OIL.KEEP + 2; t++) F.tick(1); eq([...F.now().slice(4)], new Array(OIL.STEPS * 4).fill(0), 'шаги не забываются:'); ok(Math.exp(-OIL.KEEP / OIL.HEAL) < 0.06 && OIL_GLSL.includes(`-s.z / ${OIL.HEAL.toFixed(1)}`), 'забыт раньше, чем срослось');
  });
  test('«Ночью радуга на воде гаснет»: небо ночью плёнку почти не светит, огонь и лампы — светят; вода подлинника ночью остаётся его', () => {
    const f = /float oilLight\(float sky, float lamps\) \{ return ([^;]+); \}/.exec(OIL_GLSL)[1], fract = v => v - Math.floor(v), light = (sky, lamps, w) => new Function('sky', 'lamps', 'fract', 'w', 'return ' + f.replace('uOil[0].w', 'w'))(sky, lamps, fract, w), buf = new Float32Array((OIL.STEPS + 1) * 4);
    for (const blue of [false, true]) { const F = makeFilm(), at = d => oilUniform(F.now({ blue }), d, buf)[3]; eq(Math.floor(at(1)) & 1, blue ? 1 : 0); eq(Math.floor(at(0)) & 1, blue ? 1 : 0); eq(Math.floor(oilUniform(F.now({ blue }), 1, buf, 5)[3]), 10 + (blue ? 1 : 0), 'разряды огней:'); near(light(1, 0, at(0)), 1, 1e-6); ok(light(1, 0, at(1)) < 0.05, 'ночью от неба горит'); near(light(0, 0.8, at(1)), 0.8, 1e-6); }
    eq(oilUniform(null, 0, buf)[0], 2, 'без погоды озеро ждёт чужого неба:');
  });
  test('плёнка — вода, а не огонь: печать не сдвигает её приводкой, капля по ней видна, луч сканера в неё уходит; в распаде и в красный полдень она просто вода', () => {
    const R = src('proto3d/render.js'), num = s => +s, range = re => { const m = re.exec(R); return m ? [num(m[1]), num(m[2])] : null; }, c = C.OIL; eq(c, OIL.CODE);
    const wi = range(/bool waterInk\(float g\) \{ return g > ([\d.]+) && g < ([\d.]+); \}/); ok(wi[0] < C.DAY && wi[1] > c && wi[1] <= C.CINNABAR, 'приводка'); ok(/!farFire\(gs\) && !waterInk\(gs\)/.test(R) && /code < 0\.9 && !waterInk\(code\)\) code = 0\.0/.test(R));
    const q8 = v => Math.round(v * 255) / 255, IN = (s, v) => { const m = /s\.g > 0\.64 && s\.g < ([\d.]+)/.exec(s); return q8(v) > 0.64 && q8(v) < +m[1]; }; ok(IN(src('proto3d/rainfall.js'), c) && IN(src('proto3d/grainprint.js'), c), 'капля или луч принимают плёнку за огонь');
    ok(/code > 0\.68 && code < 0\.7 && \(uMode == 3 \|\| \(uAir\.w > 0\.0/.test(R), 'распад и полдень'); { const N = src('proto3d/noonink.js'); ok(/calm = film && !red;/.test(N) && /if \(warm \|\| calm \|\|/.test(N), 'красное ещё не дошло, а краски на воде уже погасли'); } ok(q8(c) > 0.68 && q8(c) < 0.7 && q8(C.DAY) < 0.68);
  });
  test('озеро: плёнка гуще к середине и рваная к берегу; живой скелет несёт все шесть красок сам — его видно и ночью; старых серых завитков нет', () => {
    const g = Object.assign(() => 0, { tone: 0.3 }), m = new Mesh(); FR.buildLake(m, g); const A = m.a, oil = new Set(); let wide = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i + 1] - C.OIL) < 1e-6) { oil.add(+A[i].toFixed(2)); wide++; } eq([...oil].sort(), [0.34, 0.7, 0.95]); ok(wide > 100);
    const seen = new Set(); for (let tk = 20; tk < 100; tk += 3) { const q = new Mesh(); FR.liveLake(q, tk, { x: 0, y: 10, z: 0 }, g, {}); const B = q.a; for (let i = 0; i < B.length; i += 4) if (Math.abs(B[i + 1] - C.OIL) < 1e-6) { ok(B[i + 3] > 1.5, 'краску даёт место, а не он сам'); const [j, L] = oilRead(Math.round(B[i] * 255) / 255); ok(j < 6 && L > 0.46 && L < 0.5, 'не плашка: ' + [j, L]); seen.add(j); } } eq(seen.size, 6, 'красок на скелете:');
  });
  test('в игре: ступил в лужу — плёнка порвана там, где нога, в мерах мира; кадр несёт её и без дождя (озеро)', () => {
    const { at, S } = fireGame('?scene=fire&wet=1&rain=off', { game: true }), G = at('SKYG'), CX = at('CX'), CY = at('CY'), ZS = at('ZS'); G._film.steps.length = 0; G.wadeRing(10, 0, 20, CX, CY * ZS); eq(G._film.steps.map(q => q.slice(0, 2)), [[10 + CX, 20 + CY * ZS]]);
    const o = G.oilNow(); eq(o.length, (OIL.STEPS + 1) * 4); near(o[1], 1, 1e-6); ok(/\n\s*oil: SKYG\.oilNow\(/.test(src('proto3d/main.js')), 'кадру не отдана'); ok(/SKYG\.wadeRing\([^;]*CX, CY \* ZS\)/.test(src('proto3d/main.js')));
  });
}
