// Letter Grove v2 — the word finder.
// Depth-first search over the garden bed, pruned by the dictionary trie, so
// the autopilot (and the board-solvability check) only ever walks real
// prefixes. Mirror tiles are wildcards: they match any trie child.

import { DICTIONARY } from './dictionary.js';
import { BOARD_SIZE, MAX_WORD, LETTER_VALUES } from './config.js';

function neighbors(index) {
  const row = Math.floor(index / BOARD_SIZE);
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
 * The best word on a board: longest first, then highest letter value.
 * `board` is { tiles: [{ ch, weed, frozen, mirror }] }.
 * Returns { path, word } or null when no word exists.
 */
export function findBestWord(board) {
  const tiles = board.tiles;
  let best = null;
  let bestScore = -1;

  // Longest first, then highest letter value: the autopilot harvests the
  // most impressive word it can see.
  const valueOf = (word) => {
    let s = word.length * 10;
    for (const ch of word) s += LETTER_VALUES[ch] || 1;
    return s;
  };

  const walk = (index, node, path, word) => {
    const tile = tiles[index];
    if (tile.weed || tile.frozen) return;
    const nextPaths = path.concat(index);
    if (tile.mirror) {
      for (const [ch, child] of node.children) {
        const nextWord = word + ch;
        if (child.word && nextWord.length >= 3) {
          const value = valueOf(nextWord);
          if (value > bestScore) {
            bestScore = value;
            best = { path: nextPaths.slice(), word: nextWord };
          }
        }
        if (nextWord.length < MAX_WORD) {
          for (const nb of neighbors(index)) {
            if (nextPaths.includes(nb)) continue;
            walk(nb, child, nextPaths, nextWord);
          }
        }
      }
      return;
    }
    const child = node.children.get(tile.ch.toLowerCase());
    if (!child) return;
    const nextWord = word + tile.ch.toLowerCase();
    if (child.word && nextWord.length >= 3) {
      const value = valueOf(nextWord);
      if (value > bestScore) {
        bestScore = value;
        best = { path: nextPaths.slice(), word: nextWord };
      }
    }
    if (nextWord.length >= MAX_WORD) return;
    for (const nb of neighbors(index)) {
      if (nextPaths.includes(nb)) continue;
      walk(nb, child, nextPaths, nextWord);
    }
  };

  for (let i = 0; i < tiles.length; i++) {
    walk(i, DICTIONARY.root, [], '');
  }
  return best;
}

/** Does this board offer any playable word at all? */
export function boardHasWord(board) {
  return findBestWord(board) !== null;
}
