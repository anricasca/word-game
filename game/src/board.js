// Letter Grove v2 — the garden bed.
// Pure board logic, no DOM: tiles sprout, ripen, rot into weeds, and regrow.
// Frozen tiles wait to be thawed, mirror tiles are wildcards, one row can
// be golden. Every function takes the board and returns what changed.

import { BOARD_SIZE, TILE_COUNT, LETTER_BAG, WEED_COMPOST_TICKS } from './config.js';
import { randomLetter, rngInt, rngShuffle } from './random.js';

/**
 * A tile: ch is its letter (null for a mirror, shown as ✦), ripe 0 sprout,
 * 1 ripe (×2), 2 overripe (rots next tick); weed blocks the cell; frozen
 * cannot be picked; mirror stands for any letter and is worth 0.
 */
export function freshTile(rng) {
  return { ch: randomLetter(rng, LETTER_BAG), ripe: 0, weed: false, weedAge: 0, frozen: false, mirror: false };
}

/**
 * A new board for a level: fresh sprouts, then the level's frozen and mirror
 * tiles, then its golden row. `def` is a LEVELS entry (or BLITZ).
 */
export function createBoard(rng, def) {
  const tiles = [];
  for (let i = 0; i < TILE_COUNT; i++) tiles.push(freshTile(rng));
  const board = { tiles, goldenRow: -1 };
  const free = rngShuffle(rng, tiles.map((_, i) => i));
  let placed = 0;
  for (const i of free) {
    if (placed >= def.frozen) break;
    tiles[i].frozen = true;
    placed++;
  }
  placed = 0;
  for (const i of free) {
    if (placed >= def.mirrors) break;
    if (tiles[i].frozen) continue;
    tiles[i].mirror = true;
    tiles[i].ch = null;
    placed++;
  }
  if (def.golden) board.goldenRow = rngInt(rng, BOARD_SIZE);
  return board;
}

/** Is this tile pickable right now? */
export function isPickable(tile) {
  return !tile.weed && !tile.frozen;
}

/** The row of a tile index. */
export function rowOf(index) {
  return Math.floor(index / BOARD_SIZE);
}

/** The 8-direction neighbours of a tile index. */
export function neighborsOf(index) {
  const row = rowOf(index);
  const col = index % BOARD_SIZE;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) continue;
      out.push(r * BOARD_SIZE + c);
    }
  }
  return out;
}

/**
 * One ripeness tick: sprouts ripen, ripe tiles go overripe, overripe tiles
 * rot into weeds, weeds compost back into sprouts after WEED_COMPOST_TICKS.
 * Frozen tiles sit out the tick. Returns { rotted, composted } counts.
 */
export function tickBoard(board, rng) {
  let rotted = 0;
  let composted = 0;
  for (const tile of board.tiles) {
    if (tile.frozen) continue;
    if (tile.weed) {
      tile.weedAge++;
      if (tile.weedAge >= WEED_COMPOST_TICKS) {
        tile.weed = false;
        tile.weedAge = 0;
        tile.ch = randomLetter(rng, LETTER_BAG);
        tile.ripe = 0;
        composted++;
      }
      continue;
    }
    if (tile.ripe < 2) tile.ripe++;
    else {
      tile.weed = true;
      tile.weedAge = 0;
      rotted++;
    }
  }
  return { rotted, composted };
}

/**
 * Harvest a word's tiles: each harvested cell regrows a fresh sprout, and
 * weeds beside the word are cleared while frozen tiles beside it thaw.
 * Returns { clearedWeeds, thawed } counts.
 */
export function harvestPath(board, rng, path) {
  let clearedWeeds = 0;
  let thawed = 0;
  const beside = new Set();
  for (const index of path) {
    for (const nb of neighborsOf(index)) beside.add(nb);
  }
  for (const nb of beside) {
    const tile = board.tiles[nb];
    if (tile.weed) {
      tile.weed = false;
      tile.weedAge = 0;
      tile.ch = randomLetter(rng, LETTER_BAG);
      tile.ripe = 0;
      clearedWeeds++;
    } else if (tile.frozen) {
      tile.frozen = false;
      thawed++;
    }
  }
  for (const index of path) {
    const tile = board.tiles[index];
    tile.ch = randomLetter(rng, LETTER_BAG);
    tile.ripe = 0;
    tile.weed = false;
    tile.weedAge = 0;
    tile.frozen = false;
    tile.mirror = false;
  }
  return { clearedWeeds, thawed };
}

/** Compost every weed into a fresh sprout. Returns how many were cleared. */
export function clearAllWeeds(board, rng) {
  let n = 0;
  for (const tile of board.tiles) {
    if (!tile.weed) continue;
    tile.weed = false;
    tile.weedAge = 0;
    tile.ch = randomLetter(rng, LETTER_BAG);
    tile.ripe = 0;
    n++;
  }
  return n;
}

/** Re-sprout every pickable tile with a new letter. Frozen tiles stay frozen. */
export function shuffleBed(board, rng) {
  for (const tile of board.tiles) {
    if (tile.weed || tile.frozen) continue;
    tile.ch = randomLetter(rng, LETTER_BAG);
    tile.ripe = 0;
  }
}

/** A weed storm: `count` random sprout or ripe tiles turn to weeds. */
export function weedStorm(board, rng, count) {
  const candidates = [];
  board.tiles.forEach((tile, i) => {
    if (!tile.weed && !tile.frozen) candidates.push(i);
  });
  const picked = rngShuffle(rng, candidates).slice(0, count);
  for (const i of picked) {
    board.tiles[i].weed = true;
    board.tiles[i].weedAge = 0;
  }
  return picked.length;
}
