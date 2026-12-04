// The garden bed: a 7x7 grid of letter tiles that sprout, ripen and rot.
import { AGE_OVER, AGE_RIPE, AGE_ROT, BOARD_COLS, BOARD_ROWS, LETTER_BAG, WEED_COMPOST_TICKS } from './config.js';

/** The ripeness stage of a tile of `age` ticks: sprout, ripe, overripe, or weed. */
export function stageForAge(age) {
  if (age >= AGE_ROT) return 'weed';
  if (age >= AGE_OVER) return 'overripe';
  if (age >= AGE_RIPE) return 'ripe';
  return 'sprout';
}

/** True when two cells touch, including diagonally. */
export function isNeighbour(a, b) {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr <= 1 && dc <= 1 && !(dr === 0 && dc === 0);
}

/** A fresh letter tile drawn from the seed bag. Its starting age is staggered, so the
 *  garden never ripens or rots in unison — at any moment some tiles are sprouts,
 *  some are ripe, and only a few are about to rot. */
function sproutTile(random, row, col) {
  const letter = LETTER_BAG[random.int(LETTER_BAG.length)];
  const age = random.int(9);
  return { row, col, letter, age, stage: stageForAge(age) };
}

export function createBoard(random) {
  const tiles = [];
  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) tiles.push(sproutTile(random, row, col));
  }

  const board = {
    tiles,
    /** The tile at (row, col), or null outside the bed. */
    at(row, col) {
      if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) return null;
      return tiles[row * BOARD_COLS + col];
    },
    /** One garden tick: every tile ages one step; overripe tiles rot into weeds, and
     *  old weeds compost back into fresh sprouts, so the bed is never dead for long. */
    tick() {
      let rotted = 0;
      for (const tile of tiles) {
        if (tile.stage === 'weed') {
          tile.age += 1;
          if (tile.age >= AGE_ROT + WEED_COMPOST_TICKS) {
            const fresh = sproutTile(random, tile.row, tile.col);
            tile.letter = fresh.letter;
            tile.age = fresh.age;
            tile.stage = fresh.stage;
          }
          continue;
        }
        tile.age += 1;
        const next = stageForAge(tile.age);
        if (next === 'weed') rotted += 1;
        tile.stage = next;
      }
      return rotted;
    },
    /**
     * Harvest `path` (an array of tiles): remove them, till the weeds beside them,
     * and sprout fresh letters into the empty beds. Returns the cleared weed count.
     */
    harvest(path) {
      const cleared = new Set();
      const harvested = new Set(path);
      for (const tile of path) {
        for (let dr = -1; dr <= 1; dr += 1) {
          for (let dc = -1; dc <= 1; dc += 1) {
            const near = this.at(tile.row + dr, tile.col + dc);
            if (near && near.stage === 'weed' && !harvested.has(near)) cleared.add(near);
          }
        }
      }
      for (const tile of path) {
        tile.letter = '';
        tile.age = 0;
        tile.stage = 'sprout';
      }
      for (const weed of cleared) {
        weed.letter = '';
        weed.age = 0;
        weed.stage = 'sprout';
      }
      for (const tile of [...path, ...cleared]) {
        const fresh = sproutTile(random, tile.row, tile.col);
        tile.letter = fresh.letter;
        tile.age = fresh.age;
        tile.stage = stageForAge(fresh.age);
      }
      return cleared.size;
    },
    /** How many weeds choke the bed right now. */
    weedCount() {
      return tiles.filter((tile) => tile.stage === 'weed').length;
    },
    /** Clear every weed at once (the bloom bonus), sprouting fresh letters. */
    clearAllWeeds() {
      const weeds = tiles.filter((tile) => tile.stage === 'weed');
      for (const weed of weeds) {
        const fresh = sproutTile(random, weed.row, weed.col);
        weed.letter = fresh.letter;
        weed.age = fresh.age;
        weed.stage = stageForAge(fresh.age);
      }
      return weeds.length;
    },
  };
  return board;
}
