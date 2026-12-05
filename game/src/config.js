// Letter Grove v2 — tuning: board, letters, levels, modes, power-ups.
// Every number the game plays by lives here, so a balance change is one edit.

export const BOARD_SIZE = 7;
export const TILE_COUNT = BOARD_SIZE * BOARD_SIZE;
export const MIN_WORD = 3;
export const MAX_WORD = 9;
export const BLOOM_WORD_MIN = 5;
export const BLOOMS_TO_CLEAR = 3;
export const BLOOM_CLEAR_BONUS = 100;
export const WEED_COMPOST_TICKS = 6;
export const FREEZE_ROT_SECONDS = 12;

/** Scrabble-style letter points. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** Weighted letter bag: common letters sprout more often (100 letters). */
export const LETTER_BAG =
  'EEEEEEEEEEEE' +
  'AAAAAAAAA' +
  'IIIIIIIII' +
  'OOOOOOOO' +
  'NNNNNN' +
  'RRRRRR' +
  'TTTTTT' +
  'LLLL' +
  'SSSS' +
  'UUUU' +
  'DDDD' +
  'GGG' +
  'BB' +
  'CC' +
  'MM' +
  'PP' +
  'FF' +
  'HH' +
  'VV' +
  'WW' +
  'YY' +
  'K' +
  'J' +
  'X' +
  'Q' +
  'Z';

/**
 * The ten levels. Targets are cumulative across a run. Each band adds one
 * mechanic so the garden keeps changing: frozen tiles, golden rows, weed
 * storms, mirror tiles — then all of them together, faster.
 */
export const LEVELS = [
  { name: 'Spring Bed', target: 120, seconds: 90, rotMs: 2600, frozen: 0, golden: false, stormEvery: 0, stormWeeds: 0, mirrors: 0 },
  { name: 'Summer Plot', target: 220, seconds: 95, rotMs: 2500, frozen: 4, golden: false, stormEvery: 0, stormWeeds: 0, mirrors: 0 },
  { name: 'Autumn Row', target: 340, seconds: 100, rotMs: 2400, frozen: 4, golden: true, stormEvery: 0, stormWeeds: 0, mirrors: 0 },
  { name: 'Winter Glasshouse', target: 480, seconds: 100, rotMs: 2300, frozen: 5, golden: true, stormEvery: 20, stormWeeds: 4, mirrors: 0 },
  { name: 'Master Grove', target: 650, seconds: 110, rotMs: 2200, frozen: 5, golden: true, stormEvery: 18, stormWeeds: 4, mirrors: 3 },
  { name: 'Deep Roots', target: 850, seconds: 110, rotMs: 2100, frozen: 6, golden: true, stormEvery: 16, stormWeeds: 4, mirrors: 3 },
  { name: 'Thorn Field', target: 1080, seconds: 115, rotMs: 2000, frozen: 6, golden: true, stormEvery: 14, stormWeeds: 5, mirrors: 4 },
  { name: 'Sunken Garden', target: 1350, seconds: 115, rotMs: 1900, frozen: 7, golden: true, stormEvery: 12, stormWeeds: 5, mirrors: 4 },
  { name: 'Ancient Grove', target: 1650, seconds: 120, rotMs: 1850, frozen: 7, golden: true, stormEvery: 11, stormWeeds: 5, mirrors: 5 },
  { name: 'Eternal Bloom', target: 2000, seconds: 120, rotMs: 1800, frozen: 8, golden: true, stormEvery: 10, stormWeeds: 5, mirrors: 5 },
];

/** Blitz: one 60-second sprint with its own milestone ladder. */
export const BLITZ = {
  seconds: 60,
  rotMs: 2400,
  frozen: 3,
  golden: true,
  stormEvery: 20,
  stormWeeds: 3,
  mirrors: 2,
  milestones: [150, 300, 500, 750, 1050, 1400, 1800],
};

/** Power-ups, earned by play and paid for in blooms — never bought. */
export const POWERUPS = {
  clearWeeds: { cost: 2, label: 'Clear Weeds', text: 'Compost every weed into fresh sprouts.' },
  freezeRot: { cost: 2, label: 'Freeze Rot', text: 'Nothing ripens or rots for 12 seconds.' },
  shuffle: { cost: 1, label: 'Shuffle Bed', text: 'Re-sprout every letter in the bed.' },
};

/** Achievements, unlocked by play and kept across runs. */
export const ACHIEVEMENTS = [
  { id: 'first-five', name: 'First Bloom', text: 'Harvest a 5-letter word.' },
  { id: 'ten-blooms', name: 'Master Gardener', text: 'Plant 10 blooms in total.' },
  { id: 'ten-levels', name: 'Seasoned Grower', text: 'Clear 10 levels in total.' },
  { id: 'daily-seed', name: 'Daily Gardener', text: 'Play the Daily Seed challenge.' },
  { id: 'combo-four', name: 'Chain Master', text: 'Reach a ×4 combo.' },
];
