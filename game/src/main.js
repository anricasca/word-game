// Letter Grove v2 — boot.
// Builds the game, the renderer and the input, then runs the clock: each
// animation frame advances the game by the real time that passed (capped so
// a background tab cannot fast-forward the garden).

import { GroveGame } from './game.js';
import { createRenderer } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const game = new GroveGame();
const renderer = createRenderer(game);
bindInput(game, renderer);

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || '');
if (Number.isInteger(seedParam) && seedParam > 0) game.defaultSeed = seedParam;

const shot = stageShot(game, renderer);
if (!shot && params.get('daily') === '1') game.startDaily();
if (!shot) renderer.renderAll();

if (shot) {
  // Screenshot mode (mirrors v1 runShot): paint twice, then signal readiness.
  // The live clock loop is skipped so the staged frame stays frozen.
  window.__shotErrors = [];
  let painted = 0;
  const paint = () => {
    renderer.renderAll();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
    last = now;
    if (game.screen === 'playing') game.tick(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
renderer.frame();
