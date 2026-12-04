// Letter Grove tuning: board size, levels, ripeness clock, scoring.
export const BOARD_ROWS = 7;
export const BOARD_COLS = 7;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
export const BEST_KEY = 'letter-grove-best';

// Ripeness stages, counted in garden ticks (one tick = TICK_MS of real play).
export const TICK_MS = 1000;
export const AGE_RIPE = 5; // ticks until a sprout turns ripe (double points)
export const AGE_OVER = 10; // ticks until a ripe tile turns overripe (warning)
export const AGE_ROT = 14; // ticks until an overripe tile rots into a weed
export const BLOOMS_FOR_BONUS = 3;
export const BLOOM_BONUS = 100;
export const WEED_COMPOST_TICKS = 6; // a weed composts back into a fresh sprout after this many ticks

// Five levels: target score, round length, and how fast the garden ages.
export const LEVELS = [
  { target: 120, seconds: 90, tickMs: 1200, name: 'Spring Bed' },
  { target: 220, seconds: 90, tickMs: 1100, name: 'Summer Plot' },
  { target: 340, seconds: 100, tickMs: 1000, name: 'Autumn Row' },
  { target: 480, seconds: 100, tickMs: 900, name: 'Winter Glasshouse' },
  { target: 650, seconds: 110, tickMs: 800, name: 'Master Grove' },
];

// Letter point values (common letters cheap, rare letters dear).
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// How often each letter sprouts, as weights in the seed bag.
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';
