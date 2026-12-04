// Letter Grove rules: pick a chain of touching tiles, harvest a real word, beat the
// level target before the clock runs out. Ripe tiles pay double; weeds choke the bed.
import { BLOOM_BONUS, BLOOMS_FOR_BONUS, LEVELS, MIN_WORD } from './config.js';
import { createBoard, isNeighbour } from './board.js';
import { isWord, scoreWord } from './dictionary.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_GAME_OVER = 'gameOver';
export const SCREEN_VICTORY = 'victory';

export function createGame(random) {
  const board = createBoard(random);
  const state = {
    screen: SCREEN_TITLE,
    levelIndex: 0,
    score: 0,
    target: LEVELS[0].target,
    timeLeft: LEVELS[0].seconds,
    streak: 0,
    blooms: 0,
    best: 0,
    found: [],
    longest: '',
    harvested: 0,
    weedsCleared: 0,
    selection: [],
    feedback: '',
    feedbackKind: '',
    tickAccumulator: 0,
    lastRotted: 0,
  };

  function currentLevel() {
    return LEVELS[state.levelIndex];
  }

  function startLevel(index) {
    state.levelIndex = index;
    state.target = LEVELS[index].target;
    state.timeLeft = LEVELS[index].seconds;
    state.blooms = 0;
    state.selection = [];
    state.tickAccumulator = 0;
    state.screen = SCREEN_PLAY;
  }

  const game = {
    state,
    board,
    /** Begin a fresh run from level 1. */
    start() {
      state.score = 0;
      state.streak = 0;
      state.found = [];
      state.longest = '';
      state.harvested = 0;
      state.weedsCleared = 0;
      startLevel(0);
      state.feedback = 'Level 1 — Spring Bed. Harvest 120 points before the clock runs out!';
      state.feedbackKind = '';
    },
    /** The word the player is building right now. */
    currentWord() {
      return state.selection.map((tile) => tile.letter).join('');
    },
    /** The points the current word would pay if harvested now. */
    currentPoints() {
      const word = this.currentWord();
      if (word.length < MIN_WORD) return 0;
      return scoreWord(word, state.selection, state.streak);
    },
    /** Add a tile to the chain: it must touch the last tile and not be used twice. */
    selectTile(tile) {
      if (state.screen !== SCREEN_PLAY || !tile || tile.stage === 'weed' || tile.letter === '') return false;
      if (state.selection.includes(tile)) return false;
      const last = state.selection[state.selection.length - 1];
      if (last && !isNeighbour(last, tile)) return false;
      state.selection.push(tile);
      return true;
    },
    /** Type a letter: take the matching tile beside the chain (or anywhere, to start). */
    selectByLetter(letter) {
      if (state.screen !== SCREEN_PLAY) return false;
      const upper = letter.toUpperCase();
      const last = state.selection[state.selection.length - 1];
      const candidates = board.tiles.filter((tile) => {
        if (tile.letter !== upper || tile.stage === 'weed' || state.selection.includes(tile)) return false;
        return !last || isNeighbour(last, tile);
      });
      if (candidates.length === 0) return false;
      state.selection.push(candidates[0]);
      return true;
    },
    /** Undo the last letter of the chain. */
    backspace() {
      state.selection.pop();
    },
    /** Drop the whole chain. */
    clearSelection() {
      state.selection = [];
    },
    /** Harvest the current word, or explain why it cannot be harvested. */
    submit() {
      const word = this.currentWord();
      if (word.length < MIN_WORD) {
        state.streak = 0;
        state.feedback = `“${word || '…'}" is too short — words need at least ${MIN_WORD} letters.`;
        state.feedbackKind = 'bad';
        return { status: 'short', word };
      }
      if (!isWord(word)) {
        state.streak = 0;
        state.feedback = `“${word}” is not in the Grove dictionary — try another word.`;
        state.feedbackKind = 'bad';
        return { status: 'unknown', word };
      }
      const points = scoreWord(word, state.selection, state.streak);
      const cleared = board.harvest(state.selection);
      state.score += points;
      state.streak += 1;
      state.harvested += 1;
      state.weedsCleared += cleared;
      state.found.push({ word, points });
      if (word.length > state.longest.length) state.longest = word;
      let bonus = 0;
      let bloomed = false;
      if (word.length >= 5) {
        state.blooms += 1;
        bloomed = true;
        if (state.blooms >= BLOOMS_FOR_BONUS) {
          bonus = BLOOM_BONUS;
          state.score += bonus;
          const clearedAll = board.clearAllWeeds();
          state.weedsCleared += clearedAll;
          state.blooms = 0;
          state.feedback = `🌸 Bloom bonus! “${word}” paid ${points} + ${bonus} and cleared every weed.`;
        } else {
          state.feedback = `🌼 “${word}” harvested for ${points} points — a bloom grows (${state.blooms}/${BLOOMS_FOR_BONUS}).`;
        }
      } else {
        state.feedback = `“${word}” harvested for ${points} points${cleared > 0 ? ` — and cleared ${cleared} weed${cleared > 1 ? 's' : ''} beside it` : ''}.`;
      }
      if (bonus === 0 && !bloomed) state.feedbackKind = 'good';
      else state.feedbackKind = 'good';
      state.selection = [];
      if (state.score >= state.target) this.completeLevel();
      return { status: 'ok', word, points, bonus, cleared };
    },
    /** The level target is met: celebrate, then offer the next bed. */
    completeLevel() {
      state.selection = [];
      if (state.levelIndex >= LEVELS.length - 1) {
        state.screen = SCREEN_VICTORY;
        if (state.score > state.best) state.best = state.score;
      } else {
        state.screen = SCREEN_ROUND_END;
      }
      state.feedback = '';
    },
    /** Move on to the next level after a round-end screen. */
    nextLevel() {
      startLevel(state.levelIndex + 1);
      const level = currentLevel();
      state.feedback = `Level ${state.levelIndex + 1} — ${level.name}. Reach ${level.target} points!`;
      state.feedbackKind = '';
    },
    /** Advance the clock and the garden by `dtMs` of real play. */
    tick(dtMs) {
      if (state.screen !== SCREEN_PLAY) return;
      state.timeLeft -= dtMs / 1000;
      state.tickAccumulator += dtMs;
      const level = currentLevel();
      while (state.tickAccumulator >= level.tickMs) {
        state.tickAccumulator -= level.tickMs;
        state.lastRotted = board.tick();
      }
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.screen = SCREEN_GAME_OVER;
        if (state.score > state.best) state.best = state.score;
      }
    },
    pause() {
      if (state.screen === SCREEN_PLAY) state.screen = SCREEN_PAUSED;
    },
    resume() {
      if (state.screen === SCREEN_PAUSED) state.screen = SCREEN_PLAY;
    },
    /** The level's display name. */
    levelName() {
      return currentLevel().name;
    },
    /** Seconds left, whole, for the HUD. */
    secondsLeft() {
      return Math.max(0, Math.ceil(state.timeLeft));
    },
    /** The streak multiplier shown in the HUD. */
    streakMultiplier() {
      return 1 + 0.25 * Math.min(state.streak, 8);
    },
  };
  return game;
}
