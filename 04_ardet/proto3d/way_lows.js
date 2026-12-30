// ═══════════════════════════════════════
// ВХОДЫ В ПОДЗЕМКУ · четыре низких места: гора, винный погреб, решётка у фонаря, подвал на пепелище (свод — cartways.js, набор — waykit.js). Каждый — своим файлом.
// ═══════════════════════════════════════
import * as BUNKER from './way_low_bunker.js';
import * as CELLAR from './way_low_cellar.js';
import * as GRATE from './way_low_grate.js';
import * as BABEL from './way_low_babel.js';

export const WAYS = [{ rows: [BUNKER.ROW], door: BUNKER.DOOR }, { rows: [CELLAR.CELLAR, CELLAR.WOOD], door: CELLAR.DOOR },
  { rows: [GRATE.GRATE, GRATE.WET], door: GRATE.DOOR }, { rows: [BABEL.HATCH], door: BABEL.DOOR }];
