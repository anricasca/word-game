// Boot and the one loop: the garden ages in fixed ticks, the clock counts down, and
// the renderer paints what is there. The game moves between six screens: title,
// play, paused, round end, game over and victory.
//
// ?seed=N fixes the garden. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createGame, SCREEN_GAME_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE, SCREEN_VICTORY } from './game.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const status = document.getElementById('status');

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

game.state.best = readBest();

const renderer = createRenderer(game, {
  onTile(tile) {
    game.selectTile(tile);
  },
  onStart() {
    game.start();
    status.textContent = 'Playing. Harvest words to reach the target.';
  },
  onNextLevel() {
    game.nextLevel();
  },
  onRestart() {
    game.start();
  },
  onResume() {
    game.resume();
  },
  onHowTo() {
    if (game.state.screen === SCREEN_PLAY) game.pause();
    renderer.showHowTo();
  },
});

createInput(game, {
  onConfirm() {
    if (game.state.screen === SCREEN_TITLE || game.state.screen === SCREEN_GAME_OVER || game.state.screen === SCREEN_VICTORY) game.start();
  },
  onNextLevel() {
    if (game.state.screen === SCREEN_ROUND_END) game.nextLevel();
  },
  onRestart() {
    game.start();
  },
  onResume() {
    game.resume();
  },
  onHowTo() {
    if (game.state.screen === SCREEN_PLAY) game.pause();
    renderer.showHowTo();
  },
});

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let lastBest = game.state.best;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(now - last, 250);
    last = now;
    if (game.state.screen === SCREEN_PLAY) game.tick(dt);
    if (game.state.score > lastBest) {
      lastBest = game.state.score;
      game.state.best = lastBest;
      saveBest(lastBest);
    }
    renderer.draw();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.screen === SCREEN_PLAY) game.pause();
  });
  status.textContent = 'Letter Grove. Press Enter or click Start harvesting to begin.';
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
