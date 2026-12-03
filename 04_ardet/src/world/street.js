// ═══════════════════════════════════════
// STREET — the ulitsa lifted onto the world surface.
// The street occupies world x ∈ [3200, 6000]: a walkable corridor east
// of the waste. Signs from ulitsa_db become ordinary world locations
// (look = facade; use = "обойти" → backyard). The gates teleport the
// player to the west end; walking back past the west edge returns to
// the gates. Epoch gradient is painted directly into the terrain.
// ═══════════════════════════════════════
import { TOWNLET, SEGMENTS } from '../content/ulitsa_db.js';
import { TOWN, TS, RINGS, RINGS_D, RING_EDGE, FIRE_W, EDGE_BAND, ringD, townY, townDist, epochAt } from './disc.js';
import { signSpots, signKey } from './sites.js';
import { WASTE_SIGNS } from '../content/wasteland.js';
import { useTexts } from './useActions.js';

// Virtual street coords (0..3000 in ulitsa_db) → world coords.
// Virtual 200 (townlet end / gates corridor) lands at world 3200.
export const STREET_SHIFT = 3000;
export const STREET_X0 = 3200;            // west edge of the walkable street
export const STREET_END_W = 6000;         // east edge (virtual 3000 + shift)
// Walkable corridor band
export const STREET_Y_MIN = 800;
export const STREET_Y_MAX = 960;
export const STREET_ROAD_Y = 880;         // road centerline

export function isOnStreet(x, y) { return townDist(x, y == null ? 900 : y) > 0; }

// Which epoch segment the player is standing in, by WORLD x.
// Returns the segment object from ulitsa_db or null when off-street.
export function worldSegmentAt(x, y) {
  return epochAt(x, y == null ? 900 : y);
}

// Where the gates drop you, and where walking west returns you
export const STREET_SPAWN = { x: TOWN.x0 + 1500 * TS, y: TOWN.y1 + ringD(1, 80) };   // южная тропа, первое кольцо
export const GATES_RETURN = { x: TOWN.x0 + 1395 * TS, y: TOWN.y0 + 725 * TS };

// One-time gates line (session-scoped)
let gatesLineShown = false;
export function consumeGatesLine() {
  if (gatesLineShown) return false;
  gatesLineShown = true;
  return true;
}

// ── Таблички улицы — места мира. Где стоит — по истории (world/sites.js: год и место
// прототипа, местность, кто с кем рядом); серии стендов — вдоль дороги. look — фасад
// (+живое/шёпот), действие переворачивает табличку.
function buildStreetLocations() {
  const out = [], spots = signSpots();
  let i = 0;
  for (const seg of SEGMENTS) {
    for (const sign of seg.signs) {
      const id = `st_${i++}`;
      const key = signKey(seg, sign), sp = spots.get(key);
      const pt = { x: sp.x, y: sp.gy - 26 };
      let look = sign.facade;
      if (sign.whisper) look += `\n\n${sign.whisper}`;
      if (sign.live) look += `\n\n[запись продолжается]`;
      const loc = {
        id, name: sign.name,
        x: pt.x - 7, y: pt.y, w: 14, h: 26,
        zone: 'street',
        look,
        streetForm: sign.form || 'plaque',
        streetSide: sign.side || 'south',
        streetSprite: sign.sprite || null,
        streetEnter: !!sign.enter,
        streetLive: !!sign.live,
        streetSeg: seg.n,
        streetKey: key, streetSite: sp.site,
      };
      if (sp.ax != null) loc.asIs = { x: sp.ax - 7, y: sp.agy - 26 };   // пилот расстановки: прежняя точка — для счёта соседей
      if (sign.potemkin) loc.potemkinSign = sign;   // подделка: шов читается живьём
      if (sign.enter) {
        loc.useAction = sign.enter;             // вход-действие вместо оборота
      } else if (sign.backyard) {
        const flipKey = `${id}_flip`;
        useTexts[flipKey] = {
          title: `${sign.name} — обратная сторона`,
          text: sign.backyard,
        };
        loc.useAction = flipKey;
      }
      out.push(loc);
    }
  }
  return out;
}

export const streetLocations = buildStreetLocations();

// ── Пустошь: вещи в пустыне брейнрота за огнём (content/wasteland.js) ──
function buildWasteLocations() {
  const OUTER = RINGS_D + FIRE_W, span = EDGE_BAND - 80;
  return WASTE_SIGNS.map((sign, i) => {
    const id = `ws_${i}`;
    const dd = OUTER + sign.depth * span;
    let x, y;
    if (sign.side === 'south') { x = TOWN.x0 + sign.along * (TOWN.x1 - TOWN.x0); y = TOWN.y1 + dd; }
    else if (sign.side === 'north') { x = TOWN.x0 + sign.along * (TOWN.x1 - TOWN.x0); y = TOWN.y0 - dd; }
    else if (sign.side === 'west') { x = TOWN.x0 - dd; y = TOWN.y0 + sign.along * (TOWN.y1 - TOWN.y0); }
    else { x = TOWN.x1 + dd; y = TOWN.y0 + sign.along * (TOWN.y1 - TOWN.y0); }
    const loc = {
      id, name: sign.name, x: x - 7, y, w: 14, h: 26, zone: 'street',
      look: sign.facade + (sign.whisper ? `\n\n${sign.whisper}` : ''),
      streetForm: sign.form || 'plaque', streetSide: sign.side,
      streetSprite: sign.sprite || null, streetSeg: RINGS + 2,
    };
    if (sign.potemkin) loc.potemkinSign = sign;
    if (sign.backyard) {
      useTexts[`${id}_flip`] = { title: `${sign.name} — обратная сторона`, text: sign.backyard };
      loc.useAction = `${id}_flip`;
    }
    return loc;
  });
}
export const wasteLocations = buildWasteLocations();

// ── «Равнина · предрассветье»: восточная сторона, кольцо §2.
// В открытом мире доходишь пешком; веха — быстрый переход.
export const BRANCH_PLAIN = { x0: TOWN.x1 + RING_EDGE[1], x1: TOWN.x1 + RING_EDGE[2], y0: townY(560), y1: townY(1120), roadY: townY(850) };
const BX = TOWN.x1 + ringD(2, 86), BY = k => BRANCH_PLAIN.y0 + k * TS;
export const branchLocations = [
  { id: 'br_back', name: 'кольцевая веха', zone: 'street',
    x: BX, y: BY(40), w: 14, h: 26,
    streetForm: 'plaque', streetSprite: 'ring_post', useAction: 'branch_back',
    look: `Веха кольцевой. Обратно — портики: тот же век, другая сторона света. Пешком тоже можно; пустота проходима, но не учтена.` },
  { id: 'br_bell', name: 'столб с колоколом', zone: 'street',
    x: BX, y: BY(140), w: 14, h: 26,
    streetForm: 'plaque', streetSprite: 'bell_mute',
    look: `Столб с колоколом. Языка нет: снят до рассвета, чтобы не будил. Расписание звона висит, пункт один: «по необходимости». Необходимости не зафиксировано.` },
  { id: 'br_grass', name: 'сухая трава', zone: 'street',
    x: BX, y: BY(240), w: 14, h: 22,
    streetForm: 'surface',
    look: `Трава по пояс, сухая, стоит без ветра. Роса выпадает по графику и не достаётся никому. График соблюдается.` },
  { id: 'br_stone', name: 'милевой камень равнины', zone: 'street',
    x: BX, y: BY(330), w: 14, h: 22,
    streetForm: 'plaque', streetSprite: 'mile_stone',
    look: `Милевой камень. Числа нет: до полудня отсюда — не мера длины. Тени тоже нет — солнце ещё не взошло. Камень ждёт. Это его работа.` },
];

// Townlet gate-post sign (the one outside the gradient) keeps living in
// the waste as part of the gates look; not duplicated here.
void TOWNLET;
