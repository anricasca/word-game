// Letter Grove v2 — the dictionary.
// A trie over the curated word list: fast prefix checks for the autopilot's
// word search, exact checks for play, and pattern matching so a mirror tile
// (a wildcard) can stand for any letter in a word.

import { WORDS } from './words.js';

class TrieNode {
  constructor() {
    this.children = new Map();
    this.word = false;
  }
}

function insert(root, word) {
  let node = root;
  for (const ch of word) {
    let next = node.children.get(ch);
    if (!next) {
      next = new TrieNode();
      node.children.set(ch, next);
    }
    node = next;
  }
  node.word = true;
}

/** Build a dictionary from a list of lowercase words. */
export function buildDictionary(list) {
  const root = new TrieNode();
  const set = new Set();
  for (const raw of list) {
    const word = raw.toLowerCase();
    if (word.length < 3 || word.length > 9) continue;
    if (!/^[a-z]+$/.test(word)) continue;
    if (set.has(word)) continue;
    set.add(word);
    insert(root, word);
  }
  return {
    root,
    count: set.size,

    /** Is this an exact dictionary word? */
    has(word) {
      return set.has(word.toLowerCase());
    },

    /** Could this prefix start a dictionary word? */
    hasPrefix(prefix) {
      let node = root;
      for (const ch of prefix.toLowerCase()) {
        node = node.children.get(ch);
        if (!node) return false;
      }
      return true;
    },

    /**
     * Words matching a pattern of letters and wildcards (null = mirror tile):
     * same length, fixed letters equal. At most 20 matches, first found wins.
     */
    wordsMatching(pattern) {
      const out = [];
      const walk = (node, i, acc) => {
        if (out.length >= 20) return;
        if (i === pattern.length) {
          if (node.word) out.push(acc);
          return;
        }
        const fixed = pattern[i];
        if (fixed) {
          const next = node.children.get(fixed);
          if (next) walk(next, i + 1, acc + fixed);
        } else {
          for (const [ch, next] of node.children) {
            walk(next, i + 1, acc + ch);
            if (out.length >= 20) return;
          }
        }
      };
      walk(root, 0, '');
      return out;
    },
  };
}

/** The game's dictionary: every curated word, 3–9 letters. */
export const DICTIONARY = buildDictionary(WORDS.split(' '));

/** How many words the dictionary holds. */
export const WORD_COUNT = DICTIONARY.count;
