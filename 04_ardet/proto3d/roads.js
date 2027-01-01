// ═══════════════════════════════════════
// ПУСТЫЕ ДОРОГИ, КОЛЬЦА 7–9 — список вещей (weave/ROADS_2026-12-29.md). У каждой свой файл road_*.js; место в мире — в её строке; ставит их pathways.js, как прочие вещи путей
// ═══════════════════════════════════════
import * as E7 from './road_e7.js';
import * as E8 from './road_e8.js';
import * as E9 from './road_e9.js';
import * as S7 from './road_s7.js';
import * as S8 from './road_s8.js';
import * as W7A from './road_w7a.js';
import * as W7B from './road_w7b.js';
import * as W8 from './road_w8.js';
import * as W9 from './road_w9.js';
import * as N7 from './road_n7.js';
import * as N8 from './road_n8.js';
import * as N9 from './road_n9.js';
import * as P7 from './road_p7.js';
import * as P8 from './road_p8.js';
import * as P9 from './road_p9.js';
import * as P9P from './road_p9_palm.js';
// вещи из очереди атласа (31.12): по строке на вещь — ветки сливаются без спора
import * as ONF from './way3_onfim.js';
import * as FLA from './way3_flask.js';
import * as DIA from './way3_wheel.js';
import * as ADR from './way3_address.js';
import * as CHE from './way3_cherries.js';
import * as CUR from './way3_curfew.js';
import * as TAL from './way3_tallies.js';
import * as TUR from './way3_turk.js';
import * as WLD from './way3_walled.js';
import * as KTL from './way3_kettle.js';
import * as VST from './way3_vesta.js';
import * as BTN from './way3_button.js';
import * as NOB from './way3_nobody.js';
import * as LIG from './way3_lighter.js';
import * as SHE from './way3_shegla.js';
import * as HVA from './way3_hvann.js';
import * as ARI from './way3_ariant.js';
import * as BRD from './way3_beard.js';
const ALL = [E7, E8, E9, S7, S8, W7A, W7B, W8, W9, N7, N8, N9, P7, P8, P9, P9P,
  ONF, FLA,
  DIA, ADR, CHE,
  CUR, TAL, TUR,
  WLD, KTL, VST,
  BTN, NOB, LIG,
  SHE, HVA, ARI,
  BRD,
];
export const ROAD_ROWS = ALL.flatMap(q => q.ROWS), ROAD_KEYS = ALL.flatMap(q => q.KEYS || []);
