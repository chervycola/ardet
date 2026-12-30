// ═══════════════════════════════════════
// ВХОДЫ В ПОДЗЕМКУ · со двора — три: служебная лестница «Бездны» (way_abyss.js), угольный люк «Камчатки» (way_kamch.js, кот — way_cat.js), крипта в саду обсерватории (way_star.js).
// Свод всех входов — cartways.js, набор — waykit.js, общее для трёх — way_yardkit.js.
// ═══════════════════════════════════════
import { WAY as ABYSS } from './way_abyss.js';
import { WAY as KAMCH } from './way_kamch.js';
import { WAY as STAR } from './way_star.js';
export const WAYS = [ABYSS, KAMCH, STAR];
