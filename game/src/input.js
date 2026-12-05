// Letter Grove v2 — input: mouse, keyboard and buttons.
// Tile clicks chain a word; typing letters does the same; Enter harvests,
// Backspace undoes, Escape pauses. Every button is a real <button>.

import { POWERUPS } from './config.js';

const $ = (id) => document.getElementById(id);

export function bindInput(game, renderer) {
  const boardEl = $('board');

  boardEl.addEventListener('click', (event) => {
    const button = event.target.closest('button.tile');
    if (!button) return;
    game.select(Number(button.dataset.index));
  });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (game.screen === 'title' || game.screen === 'paused') {
      if (event.key === 'Enter' && game.screen === 'paused') game.resume();
      return;
    }
    if (event.key === 'Escape') {
      if (game.screen === 'playing') game.pause();
      else if (game.screen === 'paused') game.resume();
      return;
    }
    if (game.screen !== 'playing') return;
    if (/^[a-zA-Z]$/.test(event.key)) {
      game.typeLetter(event.key);
    } else if (event.key === 'Enter') {
      game.submitWord();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      game.backspace();
    }
  });

  const on = (id, fn) => {
    const el = $(id);
    if (el) el.addEventListener('click', fn);
  };

  on('btn-harvest', () => game.submitWord());
  on('btn-clear', () => game.clearSelection());
  on('btn-pause', () => {
    if (game.screen === 'playing') game.pause();
    else if (game.screen === 'paused') game.resume();
  });

  for (const kind of Object.keys(POWERUPS)) {
    const btn = document.querySelector(`[data-powerup="${kind}"]`);
    if (btn) btn.addEventListener('click', () => game.usePowerup(kind));
  }

  on('btn-classic', () => game.startClassic(1));
  on('btn-blitz', () => game.startBlitz());
  on('btn-daily', () => game.startDaily());
  on('btn-achievements', () => renderer.showTransient('ov-achievements'));
  on('btn-stats', () => renderer.showTransient('ov-stats'));
  on('btn-ach-back', () => renderer.clearTransient());
  on('btn-stats-back', () => renderer.clearTransient());
  on('btn-resume', () => game.resume());
  on('btn-quit', () => game.toTitle());
  on('btn-next', () => game.nextLevel());
  on('btn-round-title', () => game.toTitle());
  on('btn-retry', () => game.retryLevel());
  on('btn-over-title', () => game.toTitle());
  on('btn-victory-title', () => game.toTitle());
  on('btn-blitz-again', () => game.startBlitz());
  on('btn-blitz-title', () => game.toTitle());
}
