// Letter Grove v2 — the game itself.
// One state machine for all three modes (Classic, Blitz, Daily Seed): the
// garden bed, the timer, combos, blooms, power-ups, achievements and stats.
// No DOM here: the renderer reads this state and the input layer calls in.

import {
  BOARD_SIZE, LEVELS, BLITZ, POWERUPS, ACHIEVEMENTS, LETTER_VALUES,
  BLOOM_WORD_MIN, BLOOMS_TO_CLEAR, BLOOM_CLEAR_BONUS, FREEZE_ROT_SECONDS,
  MIN_WORD, MAX_WORD,
} from './config.js';
import { DICTIONARY } from './dictionary.js';
import {
  createBoard, tickBoard, harvestPath, clearAllWeeds, shuffleBed,
  weedStorm, isPickable, rowOf, neighborsOf,
} from './board.js';
import { findBestWord, boardHasWord } from './solver.js';
import { makeRng } from './random.js';
import { loadJson, saveJson } from './store.js';

const STATS_KEY = 'lettergrove-v2-stats';
const ACHIEVEMENTS_KEY = 'lettergrove-v2-achievements';

function defaultStats() {
  return {
    wordsFound: 0,
    longestWord: '',
    bestCombo: 1,
    bloomsPlanted: 0,
    levelsCleared: 0,
    bestPerLevel: {},
    bestBlitz: 0,
    dailyBest: {},
    dailyPlayed: {},
  };
}

export class GroveGame {
  constructor() {
    this.screen = 'title';
    this.mode = 'classic';
    this.level = 1;
    this.score = 0;
    this.target = LEVELS[0].target;
    this.timeLeft = LEVELS[0].seconds;
    this.timeMax = LEVELS[0].seconds;
    this.blooms = 0;
    this.combo = 1;
    this.words = [];
    this.longestWord = '';
    this.selection = [];
    this.board = null;
    this.goldenRow = -1;
    this.rng = makeRng(1);
    this.seed = 1;
    this.defaultSeed = null;
    this.elapsed = 0;
    this.rotAcc = 0;
    this.stormAcc = 0;
    this.rotFrozenUntil = 0;
    this.prevLetters = new Set();
    this.feedback = 'Welcome to Letter Grove — chain touching letters into words.';
    this.feedbackKind = 'info';
    this.lastAchievement = '';
    this.milestoneHit = 0;
    this.dailyDate = '';
    this.stats = loadJson(STATS_KEY, defaultStats());
    this.achievements = loadJson(ACHIEVEMENTS_KEY, {});
    this.version = 0;
    this.newBoard(1, 1);
  }

  // ---- setup -----------------------------------------------------------

  newBoard(level, seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    const def = this.levelDef();
    let board = createBoard(this.rng, def);
    let tries = 0;
    while (!boardHasWord(board) && tries < 10) {
      board = createBoard(this.rng, def);
      tries++;
    }
    this.board = board;
    this.goldenRow = board.goldenRow;
    this.selection = [];
  }

  levelDef() {
    if (this.mode === 'blitz') return BLITZ;
    return LEVELS[this.level - 1];
  }

  startClassic(level, seed) {
    this.mode = 'classic';
    this.level = level;
    this.score = 0;
    this.blooms = 0;
    this.combo = 1;
    this.words = [];
    this.longestWord = '';
    this.prevLetters = new Set();
    this.milestoneHit = 0;
    this.elapsed = 0;
    this.rotAcc = 0;
    this.stormAcc = 0;
    this.rotFrozenUntil = 0;
    this.dailyDate = '';
    const def = LEVELS[level - 1];
    this.target = def.target;
    this.timeLeft = def.seconds;
    this.timeMax = def.seconds;
    this.newBoard(level, seed ?? this.defaultSeed ?? ((Date.now() % 2147483647) || 1));
    this.screen = 'playing';
    this.say(`Level ${level}: ${def.name} — reach ${def.target} points before time runs out.`, 'info');
    this.version++;
  }

  startBlitz(seed) {
    this.mode = 'blitz';
    this.level = 1;
    this.score = 0;
    this.blooms = 0;
    this.combo = 1;
    this.words = [];
    this.longestWord = '';
    this.prevLetters = new Set();
    this.milestoneHit = 0;
    this.elapsed = 0;
    this.rotAcc = 0;
    this.stormAcc = 0;
    this.rotFrozenUntil = 0;
    this.dailyDate = '';
    this.target = BLITZ.milestones[0];
    this.timeLeft = BLITZ.seconds;
    this.timeMax = BLITZ.seconds;
    this.newBoard(1, seed ?? this.defaultSeed ?? ((Date.now() % 2147483647) || 1));
    this.screen = 'playing';
    this.say('Blitz: 60 seconds, one bed, every milestone counts. Go!', 'info');
    this.version++;
  }

  startDaily(date) {
    const now = date ?? new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    this.mode = 'daily';
    this.level = 1;
    this.score = 0;
    this.blooms = 0;
    this.combo = 1;
    this.words = [];
    this.longestWord = '';
    this.prevLetters = new Set();
    this.milestoneHit = 0;
    this.elapsed = 0;
    this.rotAcc = 0;
    this.stormAcc = 0;
    this.rotFrozenUntil = 0;
    this.dailyDate = dateStr;
    const def = LEVELS[0];
    this.target = def.target;
    this.timeLeft = def.seconds;
    this.timeMax = def.seconds;
    const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    this.newBoard(1, seed);
    this.screen = 'playing';
    this.stats.dailyPlayed[dateStr] = true;
    this.saveStats();
    this.unlock('daily-seed');
    this.say(`Daily Seed ${dateStr}: one board for today — everyone plays the same garden.`, 'info');
    this.version++;
  }

  toTitle() {
    this.screen = 'title';
    this.mode = 'classic';
    this.level = 1;
    this.newBoard(1, 1);
    this.version++;
  }

  // ---- selection -------------------------------------------------------

  say(text, kind) {
    this.feedback = text;
    this.feedbackKind = kind || 'info';
  }

  /** The letters of the current selection, mirrors shown as ✦. */
  selectionText() {
    return this.selection.map((i) => {
      const tile = this.board.tiles[i];
      return tile.mirror ? '✦' : tile.ch;
    }).join('');
  }

  select(index) {
    if (this.screen !== 'playing') return;
    const tile = this.board.tiles[index];
    const last = this.selection[this.selection.length - 1];
    if (last === index) {
      this.selection.pop();
      this.version++;
      return;
    }
    const at = this.selection.indexOf(index);
    if (at >= 0) {
      this.selection = this.selection.slice(0, at + 1);
      this.version++;
      return;
    }
    if (!isPickable(tile)) {
      this.say(tile.weed ? 'That cell is a weed — harvest beside it to clear it.' : 'That tile is frozen — harvest beside it to thaw it.', 'warn');
      return;
    }
    if (this.selection.length > 0 && !neighborsOf(last).includes(index)) {
      this.say('Tiles must touch — pick a neighbour of the last tile.', 'warn');
      return;
    }
    if (this.selection.length >= MAX_WORD) {
      this.say(`Words hold at most ${MAX_WORD} letters.`, 'warn');
      return;
    }
    this.selection.push(index);
    this.version++;
  }

  /** Keyboard: add an adjacent tile with this letter (a mirror counts). */
  typeLetter(ch) {
    if (this.screen !== 'playing') return;
    const upper = ch.toUpperCase();
    const last = this.selection[this.selection.length - 1];
    const candidates = this.selection.length === 0
      ? this.board.tiles.map((_, i) => i)
      : neighborsOf(last);
    for (const i of candidates) {
      const tile = this.board.tiles[i];
      if (this.selection.includes(i) || !isPickable(tile)) continue;
      if (tile.ch === upper || tile.mirror) {
        this.selection.push(i);
        this.version++;
        return;
      }
    }
    this.say(`No “${upper}” touches the word you are building.`, 'warn');
  }

  backspace() {
    if (this.selection.length > 0) {
      this.selection.pop();
      this.version++;
    }
  }

  clearSelection() {
    if (this.selection.length > 0) {
      this.selection = [];
      this.version++;
    }
  }

  /** Set the selection outright (screenshot staging). */
  setSelection(path) {
    this.selection = path.slice();
    this.version++;
  }

  // ---- scoring ---------------------------------------------------------

  wordScore(word, path) {
    let base = 0;
    let golden = false;
    path.forEach((index, k) => {
      const tile = this.board.tiles[index];
      if (tile.mirror) return;
      let value = LETTER_VALUES[tile.ch] || 1;
      if (tile.ripe === 1) value *= 2;
      base += value;
      if (this.goldenRow >= 0 && rowOf(index) === this.goldenRow) golden = true;
    });
    const lengthBonus = (word.length - MIN_WORD) * 3;
    const comboMult = Math.min(this.combo, 4);
    let points = (base + lengthBonus) * comboMult;
    if (golden) points *= 3;
    return { points, golden, comboMult };
  }

  submitWord() {
    if (this.screen !== 'playing') return null;
    if (this.selection.length < MIN_WORD) {
      this.say(`Words need at least ${MIN_WORD} letters — keep chaining.`, 'warn');
      return null;
    }
    const path = this.selection.slice();
    const pattern = path.map((i) => {
      const tile = this.board.tiles[i];
      return tile.mirror ? null : tile.ch.toLowerCase();
    });
    const matches = DICTIONARY.wordsMatching(pattern);
    if (matches.length === 0) {
      this.combo = 1;
      this.prevLetters = new Set();
      this.selection = [];
      this.say(`“${this.wordFromPattern(pattern)}” is not a word — the combo resets.`, 'bad');
      this.version++;
      return null;
    }
    const word = matches[0];
    const shared = [...word].some((ch) => this.prevLetters.has(ch));
    this.combo = shared ? this.combo + 1 : 1;
    const { points, golden, comboMult } = this.wordScore(word, path);
    this.score += points;
    this.words.push({ word, points });
    if (word.length > this.longestWord.length) this.longestWord = word;
    this.stats.wordsFound++;
    if (word.length > (this.stats.longestWord || '').length) this.stats.longestWord = word;
    this.stats.bestCombo = Math.max(this.stats.bestCombo, this.combo);
    this.prevLetters = new Set(word);
    const { clearedWeeds, thawed } = harvestPath(this.board, this.rng, path);
    let note = `“${word}” +${points}${golden ? ' — golden row ×3!' : ''}${comboMult > 1 ? ` — combo ×${comboMult}!` : ''}`;
    if (thawed > 0) note += ` Thawed ${thawed} frozen tile${thawed > 1 ? 's' : ''}.`;
    if (clearedWeeds > 0) note += ` Cleared ${clearedWeeds} weed${clearedWeeds > 1 ? 's' : ''}.`;
    if (word.length >= BLOOM_WORD_MIN) {
      this.blooms++;
      this.stats.bloomsPlanted++;
      note += ` Bloom planted (${this.blooms}/3).`;
      this.unlock('first-five');
      if (this.stats.bloomsPlanted >= 10) this.unlock('ten-blooms');
      if (this.blooms >= BLOOMS_TO_CLEAR) {
        this.blooms -= BLOOMS_TO_CLEAR;
        const cleared = clearAllWeeds(this.board, this.rng);
        this.score += BLOOM_CLEAR_BONUS;
        note += ` 3 blooms — every weed composted, +${BLOOM_CLEAR_BONUS}! (${cleared} weeds)`;
      }
    }
    if (this.combo >= 4) this.unlock('combo-four');
    this.selection = [];
    this.say(note, 'good');
    this.saveStats();
    if (this.mode === 'blitz') this.checkMilestone();
    else if (this.score >= this.target) this.levelComplete();
    this.version++;
    return { word, points };
  }

  wordFromPattern(pattern) {
    return pattern.map((ch) => (ch === null ? '✦' : ch)).join('');
  }

  checkMilestone() {
    const next = BLITZ.milestones.find((m) => m > this.milestoneHit);
    if (next !== undefined && this.score >= next) {
      this.milestoneHit = next;
      const following = BLITZ.milestones.find((m) => m > this.score);
      this.target = following ?? BLITZ.milestones[BLITZ.milestones.length - 1];
      this.say(`Milestone ${next} reached — keep harvesting!`, 'good');
    }
  }

  levelComplete() {
    this.stats.levelsCleared++;
    const best = this.stats.bestPerLevel[this.level] || 0;
    this.stats.bestPerLevel[this.level] = Math.max(best, this.score);
    if (this.stats.levelsCleared >= 10) this.unlock('ten-levels');
    if (this.mode === 'daily' && this.dailyDate) {
      const prev = this.stats.dailyBest[this.dailyDate] || 0;
      this.stats.dailyBest[this.dailyDate] = Math.max(prev, this.score);
    }
    this.saveStats();
    this.screen = this.level >= LEVELS.length ? 'victory' : 'roundEnd';
    this.say(
      this.screen === 'victory'
        ? `Eternal Bloom cleared — the whole grove is yours!`
        : `Level ${this.level} complete — ${this.score} points. On to the next bed!`,
      'good',
    );
    this.version++;
  }

  nextLevel() {
    if (this.level >= LEVELS.length) return;
    this.level++;
    const def = LEVELS[this.level - 1];
    this.target = def.target;
    this.timeLeft = def.seconds;
    this.timeMax = def.seconds;
    this.elapsed = 0;
    this.rotAcc = 0;
    this.stormAcc = 0;
    this.rotFrozenUntil = 0;
    this.newBoard(this.level, this.seed + this.level * 7919);
    this.screen = 'playing';
    this.say(`Level ${this.level}: ${def.name} — reach ${def.target} points.`, 'info');
    this.version++;
  }

  retryLevel() {
    const def = LEVELS[this.level - 1];
    this.target = def.target;
    this.timeLeft = def.seconds;
    this.timeMax = def.seconds;
    this.elapsed = 0;
    this.rotAcc = 0;
    this.stormAcc = 0;
    this.rotFrozenUntil = 0;
    this.newBoard(this.level, this.seed + this.level * 7919 + 13);
    this.screen = 'playing';
    this.say(`Level ${this.level} again — the bed is fresh.`, 'info');
    this.version++;
  }

  // ---- power-ups -------------------------------------------------------

  canUsePowerup(kind) {
    return this.screen === 'playing' && this.blooms >= POWERUPS[kind].cost;
  }

  usePowerup(kind) {
    if (!this.canUsePowerup(kind)) {
      this.say(`Not enough blooms — ${POWERUPS[kind].label} costs ${POWERUPS[kind].cost}.`, 'warn');
      return false;
    }
    this.blooms -= POWERUPS[kind].cost;
    if (kind === 'clearWeeds') {
      const n = clearAllWeeds(this.board, this.rng);
      this.say(`Clear Weeds: composted ${n} weed${n === 1 ? '' : 's'} into fresh sprouts.`, 'good');
    } else if (kind === 'freezeRot') {
      this.rotFrozenUntil = this.elapsed + FREEZE_ROT_SECONDS;
      this.say(`Freeze Rot: nothing ripens or rots for ${FREEZE_ROT_SECONDS} seconds.`, 'good');
    } else if (kind === 'shuffle') {
      shuffleBed(this.board, this.rng);
      this.say('Shuffle Bed: every letter re-sprouted.', 'good');
    }
    this.version++;
    return true;
  }

  rotFrozenLeft() {
    return Math.max(0, this.rotFrozenUntil - this.elapsed);
  }

  // ---- clock -----------------------------------------------------------

  tick(dtSeconds) {
    if (this.screen !== 'playing') return;
    this.elapsed += dtSeconds;
    this.timeLeft -= dtSeconds;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.timeUp();
      return;
    }
    const def = this.levelDef();
    if (this.rotFrozenLeft() <= 0) {
      this.rotAcc += dtSeconds * 1000;
      while (this.rotAcc >= def.rotMs) {
        this.rotAcc -= def.rotMs;
        const { rotted } = tickBoard(this.board, this.rng);
        if (rotted > 0) this.say(`${rotted} tile${rotted > 1 ? 's' : ''} rotted into weeds — harvest beside them to clear them.`, 'warn');
        this.version++;
      }
    } else {
      this.rotAcc = 0;
    }
    if (def.stormEvery > 0) {
      this.stormAcc += dtSeconds;
      if (this.stormAcc >= def.stormEvery) {
        this.stormAcc = 0;
        const n = weedStorm(this.board, this.rng, def.stormWeeds);
        this.say(`Weed storm! ${n} weeds burst through the bed.`, 'bad');
        this.version++;
      }
    }
  }

  timeUp() {
    if (this.mode === 'blitz') {
      if (this.score > this.stats.bestBlitz) this.stats.bestBlitz = this.score;
      this.saveStats();
      this.screen = 'blitzEnd';
      this.say(`Blitz over — ${this.score} points in 60 seconds.`, 'info');
    } else {
      this.screen = 'gameOver';
      this.say(`Time ran out at ${this.score} of ${this.target} — the bed keeps growing. Try again!`, 'bad');
    }
    this.version++;
  }

  pause() {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.version++;
    }
  }

  resume() {
    if (this.screen === 'paused') {
      this.screen = 'playing';
      this.version++;
    }
  }

  // ---- autopilot (screenshots + tests) ---------------------------------

  /** Find the best word on the bed and harvest it. Null when none exists. */
  autopilotHarvest() {
    const found = findBestWord(this.board);
    if (!found) return null;
    this.setSelection(found.path);
    return this.submitWord();
  }

  // ---- persistence -----------------------------------------------------

  saveStats() {
    saveJson(STATS_KEY, this.stats);
  }

  unlock(id) {
    if (this.achievements[id]) return;
    this.achievements[id] = Date.now();
    saveJson(ACHIEVEMENTS_KEY, this.achievements);
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) this.lastAchievement = `${def.name} — ${def.text}`;
  }

  achievementList() {
    return ACHIEVEMENTS.map((def) => ({
      ...def,
      unlocked: Boolean(this.achievements[def.id]),
    }));
  }
}
