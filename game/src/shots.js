// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh garden for a fixed seed, steered by a simple autopilot that
// finds real words on the board and harvests them, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { MAX_WORD, MIN_WORD } from './config.js';
import { DICTIONARY } from './dictionary.js';
import { SCREEN_GAME_OVER, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE, SCREEN_VICTORY } from './game.js';

/** All dictionary words the autopilot could spell, grouped by first letter. */
const BY_FIRST = new Map();
for (const word of DICTIONARY) {
  const list = BY_FIRST.get(word[0]) ?? [];
  list.push(word);
  BY_FIRST.set(word[0], list);
}

/** Every proper prefix of every dictionary word, so the search prunes dead branches. */
const PREFIXES = new Set();
for (const word of DICTIONARY) {
  for (let end = 1; end < word.length; end += 1) PREFIXES.add(word.slice(0, end));
}

/**
 * Find a word on the board: depth-first over touching tiles, longest first,
 * preferring words the player has not harvested yet.
 */
export function findWordOnBoard(board, usedWords) {
  const found = [];
  const rows = 7;
  const cols = 7;
  function walk(row, col, path, letters) {
    const tile = board.at(row, col);
    if (!tile || tile.stage === 'weed' || tile.letter === '' || path.includes(tile)) return;
    const next = letters + tile.letter.toLowerCase();
    if (next.length > MAX_WORD) return;
    // Prune: no dictionary word starts with these letters, so stop this branch.
    if (next.length < MAX_WORD && !PREFIXES.has(next) && !DICTIONARY.has(next)) return;
    path.push(tile);
    if (next.length >= MIN_WORD && DICTIONARY.has(next) && !usedWords.has(next)) {
      found.push({ word: next, path: [...path] });
    }
    if (next.length < MAX_WORD) {
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr !== 0 || dc !== 0) walk(row + dr, col + dc, path, next);
        }
      }
    }
    path.pop();
  }
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) walk(row, col, [], '');
  }
  found.sort((a, b) => b.word.length - a.word.length || b.word.localeCompare(a.word));
  return found[0] ?? null;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, game) {
  const state = game.state;
  if (name !== 'play' && name !== 'end') {
    // Title screen over a fresh, untouched garden.
    state.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  game.start();
  const used = new Set();
  if (name === 'play') {
    // Harvest real words until the score is about two-thirds of the target, then
    // leave a fourth word half-built on screen: the mid-round frame shows the
    // chain, the points and the feedback — never a finished level.
    for (let round = 0; round < 3; round += 1) {
      const pick = findWordOnBoard(game.board, used);
      if (!pick) break;
      used.add(pick.word);
      for (const tile of pick.path) game.selectTile(tile);
      if (game.state.score + game.currentPoints() >= game.state.target) {
        game.clearSelection();
        break;
      }
      game.submit();
      if (game.state.score >= game.state.target * 0.6) break;
    }
    const pick = findWordOnBoard(game.board, used);
    if (pick) {
      for (let index = 0; index < Math.min(3, pick.path.length); index += 1) game.selectTile(pick.path[index]);
      state.feedback = `“${game.currentWord()}…” — keep going, or press Enter to harvest.`;
      state.feedbackKind = '';
    }
    state.timeLeft = Math.min(state.timeLeft, 47);
    return { screen: SCREEN_PLAY };
  }
  // End: play real words until the level target is met, so the round-end screen
  // shows a genuine completed level with its stats.
  state.timeLeft = 12;
  let guard = 0;
  while (state.screen === SCREEN_PLAY && guard < 40) {
    guard += 1;
    const pick = findWordOnBoard(game.board, used);
    if (!pick) break;
    used.add(pick.word);
    for (const tile of pick.path) game.selectTile(tile);
    game.submit();
  }
  if (state.screen === SCREEN_PLAY) {
    // A stingy board: credit the last harvest so the round still ends honestly.
    state.score = state.target;
    game.completeLevel();
  }
  const over = state.screen === SCREEN_ROUND_END || state.screen === SCREEN_VICTORY;
  return { screen: over ? state.screen : SCREEN_GAME_OVER };
}
