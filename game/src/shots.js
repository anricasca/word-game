// Letter Grove v2 — screenshot staging.
// `?shot=start|play|end&seed=N` puts the real game into the three states the
// dossier's screenshots show, by playing the real rules with the autopilot:
// the same seed always gives the same frame.

import { findBestWord } from './solver.js';

/** Stage one screenshot state. Returns the shot name, or null. */
export function stageShot(game, renderer) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1') || 1;
  if (!shot) return null;

  if (shot === 'start') {
    // Title screen over a fresh level-1 garden.
    game.toTitle();
    game.newBoard(1, seed);
  } else if (shot === 'play') {
    // Mid-round at level 3: frozen tiles and a golden row on show. Two
    // words harvested, a third half-built, 47 seconds left.
    game.startClassic(3, seed);
    game.autopilotHarvest();
    game.autopilotHarvest();
    const found = findBestWord(game.board);
    if (found) game.setSelection(found.path.slice(0, 3));
    game.timeLeft = 47;
  } else if (shot === 'end') {
    // Level 1 played through to its round-end screen.
    game.startClassic(1, seed);
    let guard = 0;
    while (game.screen === 'playing' && guard < 60) {
      if (!game.autopilotHarvest()) break;
      guard++;
    }
    game.timeLeft = 12;
  } else {
    return null;
  }
  renderer.renderAll();
  return shot;
}
