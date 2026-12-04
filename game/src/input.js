// Keyboard and button input: typing picks tiles, Enter harvests, Backspace undoes,
// Escape clears, P pauses, R restarts. Every key has a mouse twin on screen.
export function createInput(game, callbacks) {
  function onKeyDown(event) {
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      if (game.state.screen === 'play') {
        if (game.selectByLetter(key)) event.preventDefault();
      }
      return;
    }
    if (key === 'Enter') {
      if (game.state.screen === 'play') {
        game.submit();
        event.preventDefault();
      } else if (game.state.screen === 'title' || game.state.screen === 'gameOver' || game.state.screen === 'victory') {
        callbacks.onConfirm();
        event.preventDefault();
      } else if (game.state.screen === 'roundEnd') {
        callbacks.onNextLevel();
        event.preventDefault();
      }
      return;
    }
    if (key === 'Backspace') {
      if (game.state.screen === 'play') {
        game.backspace();
        event.preventDefault();
      }
      return;
    }
    if (key === 'Escape') {
      if (game.state.screen === 'play') game.clearSelection();
      else if (game.state.screen === 'paused') callbacks.onResume();
      return;
    }
    if (key === 'p' || key === 'P') {
      if (game.state.screen === 'play') game.pause();
      else if (game.state.screen === 'paused') callbacks.onResume();
      return;
    }
    if (key === 'r' || key === 'R') {
      callbacks.onRestart();
    }
  }

  document.addEventListener('keydown', onKeyDown);
  document.getElementById('btn-submit').addEventListener('click', () => {
    if (game.state.screen === 'play') game.submit();
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    if (game.state.screen === 'play') game.clearSelection();
  });
  document.getElementById('btn-howto').addEventListener('click', () => callbacks.onHowTo());
  document.getElementById('btn-restart').addEventListener('click', () => callbacks.onRestart());
  return { onKeyDown };
}
