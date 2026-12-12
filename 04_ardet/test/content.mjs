// ═══════════════════════════════════════
// CONTENT TESTS — locations registry, looks/dialogues/useTexts/termDb
// coverage, achievements/state/events/silentCat/brainrot state machines.
// Run: node test/content.mjs
// ═══════════════════════════════════════
const noop = () => {};
const storage = new Map();
globalThis.localStorage = {
  getItem: k => storage.has(k) ? storage.get(k) : null,
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: k => storage.delete(k), clear: () => storage.clear(),
};
globalThis.window = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  addEventListener: noop, removeEventListener: noop, visualViewport: null };
const els = new Map();
globalThis.document = {
  getElementById: id => els.get(id) || (els.set(id, fakeEl()), els.get(id)),
  createElement: () => fakeEl(), addEventListener: noop,
  querySelectorAll: () => [], title: 'x', body: fakeEl(),
};
function fakeEl() {
  return { style: {}, classList: { add: noop, remove: noop, contains: () => false },
    appendChild: noop, removeChild: noop, addEventListener: noop, remove: noop,
    set innerHTML(v){} , get innerHTML(){return ''}, set textContent(v){}, focus: noop };
}
globalThis.requestAnimationFrame = noop;
globalThis.setTimeout = () => 0;

const grad = () => ({ addColorStop: noop });
function fakeCtx() {
  return { globalAlpha:1, fillStyle:'#000', strokeStyle:'#000', lineWidth:1,
    font:'', textAlign:'left', globalCompositeOperation:'source-over',
    imageSmoothingEnabled:false, fillRect:noop, strokeRect:noop, clearRect:noop,
    beginPath:noop, closePath:noop, moveTo:noop, lineTo:noop, arc:noop, ellipse:noop,
    rect:noop, quadraticCurveTo:noop, bezierCurveTo:noop, stroke:noop, fill:noop,
    save:noop, restore:noop, fillText:noop, strokeText:noop, translate:noop,
    setTransform:noop, drawImage:noop, scale:noop, rotate:noop,
    createLinearGradient:grad, createRadialGradient:grad, measureText:()=>({width:10}) };
}

const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, status: 'pass' }); }
  catch (e) { results.push({ name, status: 'fail', msg: e.message, stack: e.stack }); }
}
function assert(c, m) { if (!c) throw new Error(m || 'assertion failed'); }
function eq(a, b, m) { if (a !== b) throw new Error((m||'eq')+`: ${a} !== ${b}`); }

const base = new URL('../src/', import.meta.url);
const imp = p => import(new URL(p, base));

const { setCtx } = await imp('render/context.js');
setCtx(fakeCtx());

// ═══ LOCATIONS REGISTRY INTEGRITY ═══
{
  const { locations } = await imp('world/locations.js');

  test('locations: ids are unique', () => {
    const seen = new Set();
    for (const l of locations) {
      assert(!seen.has(l.id), `duplicate location id: ${l.id}`);
      seen.add(l.id);
    }
  });

  test('locations: every entry has required fields', () => {
    for (const l of locations) {
      for (const k of ['id','name','x','y','w','h','zone']) {
        assert(l[k] !== undefined, `loc ${l.id}: missing ${k}`);
      }
      assert(['settlement','forest','toxic','highway','quarter','street'].includes(l.zone),
        `loc ${l.id}: unknown zone ${l.zone}`);
      assert(l.w > 0 && l.h > 0, `loc ${l.id}: non-positive size`);
    }
  });

  test('locations: light spec when present has valid color/r', () => {
    for (const l of locations) {
      if (!l.light) continue;
      assert(typeof l.light.r === 'number' && l.light.r > 0, `loc ${l.id}: bad light.r`);
      assert(Array.isArray(l.light.color) && l.light.color.length === 3,
        `loc ${l.id}: bad light.color`);
    }
  });
}

// ═══ LOOKS / DIALOGUES / USE-ACTIONS COVERAGE ═══
{
  const { locations } = await imp('world/locations.js');
  const { looks } = await imp('content/looks.js');
  const { dialogues } = await imp('content/dialogues.js');
  const { useTexts } = await imp('world/useActions.js');

  // Locations that aren't ordinary "places" — they're NPC slots:
  const npcSlots = new Set(['jester_home','sol_home','elder_home','nocturnal_home']);

  test('looks: every non-NPC location has an entry (street uses inline look)', () => {
    const missing = [];
    for (const l of locations) {
      if (npcSlots.has(l.id)) continue;
      if (l.zone === 'street') {
        // Street signs carry their look inline (built from ulitsa_db)
        if (!l.look) missing.push(`${l.id} (inline)`);
        continue;
      }
      if (!looks[l.id]) missing.push(l.id);
    }
    assert(missing.length === 0, `missing looks: ${missing.join(', ')}`);
  });

  test('looks: every entry is a non-empty string', () => {
    for (const [k, v] of Object.entries(looks)) {
      assert(typeof v === 'string' && v.trim().length > 0, `looks.${k} empty`);
    }
  });

  test('dialogues: every NPC-bearing location has a dialogue array', () => {
    // Dialogues are keyed by location id (attachContent does
    // `if (dialogues[loc.id]) loc.talkLines = dialogues[loc.id]`).
    const missing = [];
    for (const l of locations) {
      if (!l.npc) continue;
      if (!Array.isArray(dialogues[l.id]) || dialogues[l.id].length === 0) {
        missing.push(`${l.id} (npc: ${l.npc})`);
      }
    }
    assert(missing.length === 0, `missing dialogues for: ${missing.join(', ')}`);
  });

  test('dialogues: every line is a non-empty string', () => {
    for (const [k, lines] of Object.entries(dialogues)) {
      assert(Array.isArray(lines), `dialogues.${k} not an array`);
      for (const line of lines) {
        assert(typeof line === 'string' && line.length > 0, `dialogues.${k}: empty line`);
      }
    }
  });

  test('useActions: every useAction resolves to a handler or known special', () => {
    const specials = new Set(['terminal','shop1','shop2','shop3',
      'gates_pass','branch_plain','branch_back','brainrot_enter','well_crank','town_well_crank','horizon_look','sit_log']);
    const missing = [];
    for (const l of locations) {
      if (!l.useAction) continue;
      if (specials.has(l.useAction)) continue;
      if (l.useAction.startsWith('lc_')) continue;              // бумаги «Последнего пункта» — main.js, world/clauses.js useClause
      if (!useTexts[l.useAction]) missing.push(`${l.id}→${l.useAction}`);
    }
    assert(missing.length === 0, `unresolved useActions: ${missing.join(', ')}`);
  });

  {
    const PC = await import(new URL('../src/content/clauses.js', import.meta.url));
    test('последний пункт: у каждой бумаги пять пунктов до 25 слов, выдающий — третьим–пятым, угол в пепле — его конец, без «не X, а Y»', () => {
      for (const [id, P] of Object.entries(PC.PAPERS)) {
        assert(P.clauses.length === 5, `${id}: пунктов ${P.clauses.length}`);
        for (const c of P.clauses) assert(c.split(/\s+/).length <= 25, `${id}: пункт длиннее 25 слов: ${c}`);
        assert(P.tell >= 3 && P.tell <= 5, `${id}: выдающий пункт ${P.tell}-м`);
        assert(P.clauses[P.tell - 1].endsWith(P.tail), `${id}: угол в пепле — не конец выдающего пункта`);
        for (const c of [P.first, ...P.clauses]) assert(!/(^|[\s(«])не [^.,;:]+, а /i.test(c), `${id}: «не X, а Y»: ${c}`);
        assert(P.acc && P.copy && P.label && P.said, `${id}: нет подписи кнопки огня, строки описи или ответов`);
        if (id !== 'banner') assert(/\d/.test(P.foot(0)), `${id}: подвал без числа`);
      }
    });
  }
  test('useActions: every entry has title + text', () => {
    for (const [k, v] of Object.entries(useTexts)) {
      assert(v.title && typeof v.title === 'string', `useTexts.${k}: bad title`);
      assert(v.text && typeof v.text === 'string', `useTexts.${k}: bad text`);
    }
  });
}

// ═══ TERMINAL DB ═══
{
  const { termDb } = await imp('content/terminal_db.js');
  test('termDb: every entry has text + color', () => {
    for (const [k, v] of Object.entries(termDb)) {
      assert(typeof v.text === 'string' && v.text.length > 0, `termDb.${k}: empty text`);
      assert(typeof v.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.color),
        `termDb.${k}: bad color ${v.color}`);
    }
  });

  test('termDb: Package-C files present; no art-generation prompts leak to players', () => {
    for (const k of ['fire','demon_descartes','hatata','ishraq','timbuktu','agbogbloshie','indra']) {
      assert(termDb[k], `missing Package-C file: ${k}`);
    }
    // Промпты генерации картинок игроку не показываются
    for (const [k, v] of Object.entries(termDb))
      assert(!/ПРОМТ ДЛЯ ГЕНЕРАЦИИ/.test(v.text), `prompt leaked in terminal: ${k}`);
  });
}

// ═══ LORE IDS ═══
{
  const { loreItems } = await imp('content/lore.js');
  test('lore: ids are unique', () => {
    const seen = new Set();
    for (const it of loreItems) {
      assert(!seen.has(it.id), `duplicate lore id: ${it.id}`);
      seen.add(it.id);
    }
  });
  test('lore: every item has x,y,id,text', () => {
    for (const it of loreItems) {
      for (const k of ['x','y','id','text']) {
        assert(it[k] !== undefined, `lore ${it.id}: missing ${k}`);
      }
      assert(typeof it.text === 'string' && it.text.length > 0, `lore ${it.id}: empty text`);
    }
  });
  test('lore: live flag (Package F) is boolean and present on the live set', () => {
    const liveIds = loreItems.filter(it => it.live).map(it => it.id).sort();
    // Handoff designates exactly l91/l92/l99/l102 as live in Phase 1.
    for (const id of ['l91','l92','l99','l102']) {
      assert(liveIds.includes(id), `expected ${id} to be live`);
    }
    for (const it of loreItems) {
      if ('live' in it) assert(typeof it.live === 'boolean', `lore ${it.id}: live not boolean`);
    }
  });
}

// ═══ STATE MACHINE ═══
{
  const { state } = await imp('core/state.js');

  test('state.transition: rejects unknown destination', () => {
    state.current = 'game';
    eq(state.transition('nonsense'), false, 'unknown state rejected');
    eq(state.current, 'game', 'state unchanged');
  });

  test('state.transition: rejects illegal transition', () => {
    state.current = 'entry';
    // entry → only 'game' allowed; 'menu' should be rejected
    eq(state.transition('menu'), false, 'entry→menu rejected');
    eq(state.current, 'entry');
    eq(state.transition('game'), true, 'entry→game ok');
    eq(state.current, 'game');
  });

  test('state.transition: all declared transitions actually work', () => {
    const TRANSITIONS = {
      entry: ['game'],
      game: ['menu','look','dialogue','terminal','shop','ending'],
      menu: ['game','look','dialogue','terminal','shop'],
      look: ['game','menu'], dialogue: ['game'], terminal: ['game'],
      shop: ['game'], ending: ['game'],
    };
    for (const [from, tos] of Object.entries(TRANSITIONS)) {
      for (const to of tos) {
        state.current = from;
        eq(state.transition(to), true, `${from}→${to} should succeed`);
        eq(state.current, to, `state should be ${to}`);
      }
    }
  });

  test('state.transition: enter/exit hooks fire in order', () => {
    state.current = 'game';
    const log = [];
    state.onExit('game', () => log.push('exit:game'));
    state.onEnter('menu', (prev) => log.push(`enter:menu(from ${prev})`));
    state.transition('menu');
    assert(log[0] === 'exit:game', 'exit fires first');
    assert(log[1] === 'enter:menu(from game)', 'enter fires with prev arg');
    // Cleanup
    state.onExit('game', null); state.onEnter('menu', null);
  });

  test('state.is / isIn match current', () => {
    state.current = 'shop';
    assert(state.is('shop'), 'is');
    assert(state.isIn('menu','shop','game'), 'isIn');
    assert(!state.isIn('look','dialogue'), 'isIn negative');
  });
}

// ═══ EVENT BUS ═══
{
  const { events, E } = await imp('core/events.js');

  test('events: on/emit + off cleanup', () => {
    let n = 0;
    const off = events.on('test.a', () => n++);
    events.emit('test.a'); events.emit('test.a');
    eq(n, 2, 'two emits → two calls');
    off(); events.emit('test.a');
    eq(n, 2, 'no calls after off');
  });

  test('events: once fires exactly once', () => {
    let n = 0;
    events.once('test.b', () => n++);
    events.emit('test.b'); events.emit('test.b'); events.emit('test.b');
    eq(n, 1, 'once → 1 call across 3 emits');
  });

  test('events: handler error does not stop other listeners', () => {
    let a = 0, c = 0;
    events.on('test.c', () => a++);
    events.on('test.c', () => { throw new Error('boom'); });
    events.on('test.c', () => c++);
    // console.error gets called but emit must not throw
    const origErr = console.error; console.error = noop;
    events.emit('test.c');
    console.error = origErr;
    eq(a, 1, 'first handler ran');
    eq(c, 1, 'third handler ran despite middle throw');
  });

  test('events: E constants are non-empty strings', () => {
    for (const [k, v] of Object.entries(E)) {
      assert(typeof v === 'string' && v.length > 0, `E.${k} bad`);
    }
  });
}

// Ачивки сняты целиком (закон: глубина не геймифицируется) —
// вместе с ними снят и их тестовый блок.

// ═══ BRAINROT FREEZE + RECOVERY ═══
{
  const brainrot = await imp('world/brainrot.js');
  const { events } = await imp('core/events.js');

  const { CORE } = await imp('world/disc.js');
  test('brainrot: распад нарастает постепенно, падение не мгновенное, после — костёр', () => {
    // Распад идёт за глубиной: первые кадры вдали ещё не падение.
    const player = { x: -10000, y: -10000 };
    for (let i = 0; i < 5; i++) brainrot.update(player);
    assert(!brainrot.isFrozen(), 'не падаем мгновенно — можно успеть выйти');
    assert(brainrot.getLevel() > 0 && brainrot.getLevel() < 100, 'распад нарастает');
    for (let i = 0; i < 400 && !brainrot.isFrozen(); i++) brainrot.update(player);
    assert(brainrot.isFrozen(), 'дошёл до края — упал');
    eq(brainrot.getLevel(), 100, 'level pinned at 100 during freeze');

    let recovered = false, levelAtRecover = -1;
    const off = events.on('brainrot.recover', () => { recovered = true; levelAtRecover = brainrot.getLevel(); });
    for (let i = 0; i < 320; i++) { brainrot.update(player); if (recovered) break; }
    off();
    assert(recovered, 'brainrot.recover event fired');
    assert(!brainrot.isFrozen(), 'no longer frozen after recovery');
    eq(levelAtRecover, 50, 'level reset to 50 at the moment of recovery');
    eq(player.x, CORE.x, 'respawned at campfire x');
    eq(player.y, CORE.y, 'respawned at campfire y');
    // дома распад уходит сам
    for (let i = 0; i < 300; i++) brainrot.update(player);
    assert(brainrot.getLevel() < 5, 'дома распад уходит');
  });
}

// ═══ SILENT CAT ═══
{
  const cat = await imp('world/silentCat.js');
  const { events } = await imp('core/events.js');
  const { locations } = await imp('world/locations.js');

  test('silentCat: 4 sightings → fifth-watcher unlock event', () => {
    cat._reset();
    let unlocked = false, early = false;
    const off = events.on('cat.unlocked', () => { unlocked = true; });

    cat.stepCats({ x: 0, y: 0, vx: 0, vy: 0 }, locations);          // коты расселись по местам
    const homes = cat._cats().slice(0, 4);
    eq(homes.length, 4, 'four cat spots');
    // Visit 4 cat spots — must NOT unlock yet for first 3
    homes.forEach((c, i) => {
      // стоит в двадцати точках над котом: лапы кота (hx+2, hy+3), ноги странника (x+6, y+22)
      cat.stepCats({ x: c.hx + 2 - 6, y: c.hy + 3 - 22 - 20, vx: 0, vy: 0 }, locations);
      if (i < 3 && unlocked) early = true;
    });
    off();
    assert(!early, 'unlocked before the fourth sighting');
    assert(unlocked, 'expected cat.unlocked after 4 sightings');
    assert(cat.isUnlocked(), 'isUnlocked true');
    eq(cat.getSightings().length, 4, '4 sightings recorded');
  });

  test('silentCat: load/getSightings round-trip', () => {
    cat.loadSightings(['campfire','terminal']);
    const back = cat.getSightings().sort();
    eq(back.length, 2);
    assert(back.includes('campfire') && back.includes('terminal'));
  });
}

// ═══ ASSETS — manifest sanity + loader cache behaviour ═══
{
  const manifest = await imp('assets/manifest.js');
  const loader = await imp('assets/loader.js');
  const { locations: assetWorldLocations } = await imp('world/locations.js');

  test('assets: every NPC has a portrait entry in the manifest', () => {
    // Anyone tied to dialogues (location.npc) should have a portrait
    // slot declared, so painters can drop in PNGs incrementally.
    const npcsInWorld = new Set(assetWorldLocations.filter(l => l.npc).map(l => l.npc));
    for (const npc of npcsInWorld) {
      assert(manifest.PORTRAITS[npc], `missing portrait slot for npc: ${npc}`);
    }
  });

  test('assets: manifest paths live under assets/ (no absolute, no escapes)', () => {
    for (const path of manifest.allAssetPaths()) {
      assert(path.startsWith('assets/'), `path must be relative: ${path}`);
      assert(!path.includes('..'), `no path escapes: ${path}`);
      assert(/\.(png|jpe?g|webp)$/i.test(path), `unexpected extension: ${path}`);
    }
  });

  test('loader: missing image resolves to null without throwing; cache stays consistent', () => {
    loader._test.clear();
    // No Image global in headless env — loader records null in cache
    // and getPortrait/getScene return null synchronously after.
    const p = loader.getPortrait('jester');
    assert(p === null, 'first call returns null while load is pending');
    loader._test.seed('assets/portraits/jester.png', null);
    eq(loader.getPortrait('jester'), null, 'cached null returned synchronously');
  });

  // Слово автора 12.12: «оставь старую версию в отдельной папке» — прежняя игра живёт в /2d/ (сайт) и build/2d/ (сборка):
  // картины она находит уровнем и двумя выше; одинаковые адреса дважды не спрашиваются
  test('loader: картина ищется рядом со страницей, затем уровнем и двумя выше — без повторных запросов', () => {
    const B = ['', '../', '../../'], P = 'assets/scenes/entry-wide.webp';
    eq(JSON.stringify(loader.urlsOf(P, B, 'https://ardet.art/')), JSON.stringify(['https://ardet.art/' + P]), 'корень сайта');
    eq(JSON.stringify(loader.urlsOf(P, B, 'https://ardet.art/mobile.html?x=1')), JSON.stringify(['https://ardet.art/' + P]), 'страница в корне');
    eq(JSON.stringify(loader.urlsOf(P, B, 'https://ardet.art/2d/')), JSON.stringify(['https://ardet.art/2d/' + P, 'https://ardet.art/' + P]), 'прежняя версия на сайте');
    eq(JSON.stringify(loader.urlsOf(P, B, 'http://127.0.0.1:8000/build/2d/index.html?stream')),
      JSON.stringify(['http://127.0.0.1:8000/build/2d/' + P, 'http://127.0.0.1:8000/build/' + P, 'http://127.0.0.1:8000/' + P]), 'прежняя версия в сборке');
    eq(JSON.stringify(loader.urlsOf(P, B, 'http://127.0.0.1:8000/build/index.html')), JSON.stringify(['http://127.0.0.1:8000/build/' + P, 'http://127.0.0.1:8000/' + P]), 'игра в объёме в сборке');
    eq(JSON.stringify(loader.urlsOf(P, ['https://cdn.example/a/', ''], 'https://ardet.art/')), JSON.stringify(['https://cdn.example/a/' + P, 'https://ardet.art/' + P]), 'свой адрес — первым');
    eq(JSON.stringify(loader.urlsOf(P, B, null)), JSON.stringify([P, '../' + P, '../../' + P]), 'без адреса страницы — как есть');
    assert(loader.urlsOf(P).length === 3, 'поиск по умолчанию — не три уровня');
  });

  test('loader: getPortrait("nonsense_npc") gracefully returns null', () => {
    eq(loader.getPortrait('nonsense_npc'), null);
    eq(loader.getScene('nonexistent_scene'), null);
  });
}

// ═══ REPORT ═══
const passed = results.filter(r => r.status === 'pass').length;
const failed = results.filter(r => r.status === 'fail');
console.log('\n── CONTENT TESTS ──');
for (const r of results) {
  console.log(`${r.status === 'pass' ? '✓' : '✗'} ${r.name}`);
  if (r.status === 'fail') console.log(`  ${r.msg}`);
}
console.log(`\n${passed}/${results.length} passed`);
if (failed.length) { console.log(`\nFirst failure stack:\n${failed[0].stack}`); process.exit(1); }
process.exit(0);
