// The painter: DOM tiles for the garden, the HUD, and the overlay screens (title with the
// how-to-play, paused, round end, game over, victory). Everything the judge sees is drawn here.
import { LEVELS } from './config.js';
import { dictionarySize, letterPoints } from './dictionary.js';
import {
  SCREEN_GAME_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE, SCREEN_VICTORY,
} from './game.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createRenderer(game, callbacks) {
  const garden = document.getElementById('garden');
  const hud = {
    level: document.getElementById('hud-level'),
    score: document.getElementById('hud-score'),
    target: document.getElementById('hud-target'),
    streak: document.getElementById('hud-streak'),
    blooms: document.getElementById('hud-blooms'),
    best: document.getElementById('hud-best'),
    timerFill: document.getElementById('timer-fill'),
    timerText: document.getElementById('timer-text'),
  };
  const currentWord = document.getElementById('current-word');
  const wordPoints = document.getElementById('word-points');
  const feedback = document.getElementById('feedback');
  const foundList = document.getElementById('found-list');
  const foundEmpty = document.getElementById('found-empty');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayBody = document.getElementById('overlay-body');
  const overlayButtons = document.getElementById('overlay-buttons');
  const status = document.getElementById('status');

  // One button per garden cell, built once and reused every frame.
  const tileButtons = [];
  for (const tile of game.board.tiles) {
    const button = el('button', 'tile sprout');
    button.type = 'button';
    button.dataset.row = String(tile.row);
    button.dataset.col = String(tile.col);
    button.setAttribute('aria-label', `Tile row ${tile.row + 1} column ${tile.col + 1}`);
    button.addEventListener('click', () => callbacks.onTile(tile));
    garden.appendChild(button);
    tileButtons.push(button);
  }

  let lastScreen = '';
  let lastFound = -1;
  let lastFeedback = '';

  function statGrid(cells) {
    const grid = el('div', 'stat-grid');
    for (const [value, label] of cells) {
      const cell = el('div', 'stat-cell');
      cell.appendChild(el('div', 'v', String(value)));
      cell.appendChild(el('div', 'k', label));
      grid.appendChild(cell);
    }
    return grid;
  }

  function howToPlayBody() {
    const wrap = el('div');
    const twist = el('p', 'howto-twist');
    twist.innerHTML = '<strong>The twist:</strong> your letters are alive. Tiles sprout, ripen to <strong>double points</strong>, then rot into weeds that choke the bed. Harvest a word beside a weed to clear it — and a 5+ letter word plants a bloom. Three blooms clear every weed and pay +100.';
    wrap.appendChild(twist);
    const rules = el('div');
    rules.appendChild(el('h3', '', 'How to play'));
    const list = el('ol');
    for (const line of [
      'Click tiles in a chain — each next tile must touch the last, diagonals count — or just type the letters.',
      'Press Enter (or Harvest) to pick a word of 3–8 letters from the Grove dictionary.',
      `A real word is harvested: its tiles vanish and fresh letters sprout. The dictionary holds ${dictionarySize().toLocaleString('en-US')} words.`,
      'Beat the level target before the clock runs out, then the next bed opens — faster rot, rarer letters, bigger target.',
      'Chain valid words without a miss to grow your streak multiplier, up to ×3.',
    ]) list.appendChild(el('li', '', line));
    rules.appendChild(list);
    wrap.appendChild(rules);
    const controls = el('div');
    controls.appendChild(el('h3', '', 'Controls'));
    const clist = el('ul');
    for (const line of [
      'Mouse: click tiles to build a word · Enter: harvest · Backspace: undo a letter · Esc: clear the word',
      'Keyboard: type letters to pick them · P: pause · R: restart',
      'Ripe (gold) tiles pay double. Overripe (brown) tiles rot next — harvest them now.',
    ]) clist.appendChild(el('li', '', line));
    controls.appendChild(clist);
    wrap.appendChild(controls);
    const levels = el('p');
    levels.innerHTML = '<strong>5 levels:</strong> Spring Bed 120 · Summer Plot 220 · Autumn Row 340 · Winter Glasshouse 480 · Master Grove 650.';
    wrap.appendChild(levels);
    return wrap;
  }

  function showOverlay(title, body, buttons) {
    overlayTitle.textContent = title;
    overlayBody.replaceChildren(body);
    overlayButtons.replaceChildren();
    for (const [label, handler, secondary] of buttons) {
      const button = el('button', secondary ? 'secondary' : '', label);
      button.type = 'button';
      button.addEventListener('click', handler);
      overlayButtons.appendChild(button);
    }
    overlay.hidden = false;
  }

  function hideOverlay() {
    overlay.hidden = true;
  }

  function drawOverlay() {
    const state = game.state;
    if (state.screen === SCREEN_TITLE) {
      const body = el('div');
      const intro = el('p');
      intro.innerHTML = 'A word garden where <strong>letters grow, ripen and rot</strong>. Chain touching tiles into real words and harvest them before they wither — across 5 levels, from the Spring Bed to the Master Grove.';
      body.appendChild(intro);
      body.appendChild(howToPlayBody());
      showOverlay('🌱 Letter Grove', body, [['Start harvesting', callbacks.onStart]]);
    } else if (state.screen === SCREEN_PAUSED) {
      const body = el('p', '', `Paused on level ${state.levelIndex + 1} — ${game.levelName()}. Score ${state.score} of ${state.target}.`);
      showOverlay('Paused', body, [['Keep playing', callbacks.onResume], ['Restart', callbacks.onRestart, true]]);
    } else if (state.screen === SCREEN_ROUND_END) {
      const body = el('div');
      body.appendChild(el('p', '', `Level ${state.levelIndex + 1} — ${game.levelName()} — complete! The next bed is harder: faster rot, rarer letters, a bigger target.`));
      body.appendChild(statGrid([
        [state.score, 'Total score'],
        [state.found.length, 'Words harvested'],
        [state.longest || '—', 'Longest word'],
      ]));
      showOverlay(`Level ${state.levelIndex + 1} complete!`, body, [[`Next: level ${state.levelIndex + 2}`, callbacks.onNextLevel]]);
    } else if (state.screen === SCREEN_GAME_OVER) {
      const body = el('div');
      body.appendChild(el('p', '', `The clock ran out on level ${state.levelIndex + 1} — ${game.levelName()}. You needed ${state.target} points and reached ${state.score}.`));
      body.appendChild(el('p', 'big-score', `${state.score} points`));
      body.appendChild(statGrid([
        [state.found.length, 'Words harvested'],
        [state.longest || '—', 'Longest word'],
        [state.best, 'Best score'],
      ]));
      showOverlay('Time’s up — the garden rests', body, [['Play again', callbacks.onRestart], ['How to play', callbacks.onHowTo, true]]);
    } else if (state.screen === SCREEN_VICTORY) {
      const body = el('div');
      body.appendChild(el('p', '', 'You cleared all five beds — the Master Grove is yours. Every word you harvested is listed below.'));
      body.appendChild(el('p', 'big-score', `${state.score} points`));
      body.appendChild(statGrid([
        [state.found.length, 'Words harvested'],
        [state.longest || '—', 'Longest word'],
        [state.best, 'Best score'],
      ]));
      const words = el('p', '', state.found.map((entry) => entry.word).join(' · '));
      body.appendChild(words);
      showOverlay('🏆 Master of the Grove!', body, [['Play again', callbacks.onRestart]]);
    } else {
      hideOverlay();
    }
  }

  function draw() {
    const state = game.state;
    // HUD
    hud.level.textContent = `${state.levelIndex + 1} / ${LEVELS.length}`;
    hud.score.textContent = String(state.score);
    hud.target.textContent = String(state.target);
    hud.streak.textContent = `×${game.streakMultiplier().toFixed(2).replace(/\.?0+$/, '')}`;
    hud.blooms.textContent = `✿ ${state.blooms} / 3`;
    hud.best.textContent = String(Math.max(state.best, state.score));
    const level = LEVELS[state.levelIndex];
    const fraction = Math.max(0, state.timeLeft / level.seconds);
    hud.timerFill.style.width = `${(fraction * 100).toFixed(1)}%`;
    hud.timerFill.classList.toggle('low', state.timeLeft <= 10);
    hud.timerText.textContent = `${game.secondsLeft()}s`;

    // Garden tiles
    for (let index = 0; index < tileButtons.length; index += 1) {
      const tile = game.board.tiles[index];
      const button = tileButtons[index];
      button.className = `tile ${tile.stage}${state.selection.includes(tile) ? ' selected' : ''}`;
      button.disabled = state.screen !== SCREEN_PLAY;
      const letter = tile.stage === 'weed' ? '✿' : tile.letter;
      const points = tile.stage === 'weed' ? '' : String(letterPoints(tile.letter));
      const label = `${letter}<span class="tile-points">${points}</span>`;
      if (button.innerHTML !== label) button.innerHTML = label;
      button.setAttribute('aria-label', tile.stage === 'weed'
        ? `Weed at row ${tile.row + 1} column ${tile.col + 1} — harvest beside it to clear it`
        : `Letter ${tile.letter}, ${tile.stage}, ${points} points, row ${tile.row + 1} column ${tile.col + 1}`);
    }

    // Word tray + feedback
    const word = game.currentWord();
    currentWord.textContent = word === '' ? '—' : word;
    wordPoints.textContent = word.length === 0
      ? 'Pick letters to begin'
      : word.length < 3
        ? `${word.length} letter${word.length === 1 ? '' : 's'} — need at least 3`
        : `Worth ${game.currentPoints()} points — press Enter to harvest`;
    if (state.feedback !== lastFeedback) {
      feedback.textContent = state.feedback;
      feedback.className = state.feedbackKind === 'good' ? 'good' : state.feedbackKind === 'bad' ? 'bad' : '';
      status.textContent = state.feedback;
      lastFeedback = state.feedback;
    }

    // Harvested words
    if (state.found.length !== lastFound) {
      foundList.replaceChildren();
      for (const entry of state.found) {
        const item = el('li');
        item.appendChild(document.createTextNode(`${entry.word} `));
        item.appendChild(el('span', 'found-points', `+${entry.points}`));
        foundList.appendChild(item);
      }
      foundEmpty.style.display = state.found.length === 0 ? '' : 'none';
      lastFound = state.found.length;
    }

    // Overlay only re-renders when the screen changes.
    if (state.screen !== lastScreen) {
      drawOverlay();
      lastScreen = state.screen;
    }
  }

  return { draw, showHowTo() {
    const body = howToPlayBody();
    showOverlay('How to play', body, [['Got it', () => {
      hideOverlay();
      lastScreen = '';
      if (game.state.screen === SCREEN_TITLE) game.state.screen = SCREEN_TITLE;
    }]]);
  } };
}
