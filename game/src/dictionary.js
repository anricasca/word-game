// The dictionary: the word set the harvest check accepts, and letter scoring.
import { LETTER_POINTS, MAX_WORD, MIN_WORD } from './config.js';
import { WORDS } from './words.js';

/** Only words the game can actually ask for: 3 to 8 letters, lower case. */
export const DICTIONARY = new Set(WORDS.filter((word) => word.length >= MIN_WORD && word.length <= MAX_WORD));

/** True when `word` is a real Grove word (3–8 letters, in the dictionary). */
export function isWord(word) {
  return word.length >= MIN_WORD && word.length <= MAX_WORD && DICTIONARY.has(word.toLowerCase());
}

/** The point value of one letter tile. */
export function letterPoints(letter) {
  return LETTER_POINTS[letter] ?? 1;
}

/**
 * Score a harvested word. Ripe tiles pay double; longer words earn a length bonus;
 * a streak multiplies the whole harvest.
 */
export function scoreWord(word, tiles, streak) {
  const letters = word.toUpperCase().split('');
  let base = 0;
  for (let index = 0; index < letters.length; index += 1) {
    const tile = tiles[index];
    base += letterPoints(letters[index]) * (tile && tile.stage === 'ripe' ? 2 : 1);
  }
  const lengthBonus = word.length >= 6 ? 2 : word.length === 5 ? 1.5 : word.length === 4 ? 1.25 : 1;
  const streakMultiplier = 1 + 0.25 * Math.min(streak, 8);
  // Words pay double their letter sum: a 3-letter word is worth ~10 points, so a
  // level-1 target of 120 is a dozen honest harvests inside 90 seconds.
  return Math.round(base * lengthBonus * streakMultiplier * 2);
}

/** How many words the Grove knows, for the how-to-play screen. */
export function dictionarySize() {
  return DICTIONARY.size;
}
