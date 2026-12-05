// Letter Grove v2 — the renderer.
// Reads GroveGame state and paints the DOM. Tile buttons are built once;
// every later render only updates classes, text and the panels.

import { LEVELS, POWERUPS, TILE_COUNT, BOARD_SIZE } from './config.js';

const $ = (id) => document.getElementById(id);

function tileLabel(index, tile, goldenRow) {
  const row = Math.floor(index / BOARD_SIZE) + 1;
  const col = (index % BOARD_SIZE) + 1;
  if (tile.weed) return `Row ${row}, column ${col}: weed`;
  if (tile.frozen) return `Row ${row}, column ${col}: letter ${tile.ch}, frozen`;
  if (tile.mirror) return `Row ${row}, column ${col}: mirror tile, any letter`;
  const state = tile.ripe === 1 ? 'ripe, double points' : tile.ripe === 2 ? 'overripe, rots next' : 'sprout';
  const gold = rowOf(index) === goldenRow ? ', golden row' : '';
  return `Row ${row}, column ${col}: letter ${tile.ch}, ${state}${gold}`;
}

function rowOf(index) {
  return Math.floor(index / BOARD_SIZE);
}

export function createRenderer(game) {
  const boardEl = $('board');
  const buttons = [];
  for (let i = 0; i < TILE_COUNT; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tile';
    b.dataset.index = String(i);
    b.setAttribute('role', 'gridcell');
    boardEl.appendChild(b);
    buttons.push(b);
  }

  let transient = null;
  let lastVersion = -1;
  let lastFeedback = '';

  function renderBoard() {
    const board = game.board;
    buttons.forEach((b, i) => {
      const tile = board.tiles[i];
      const classes = ['tile'];
      if (tile.weed) classes.push('weed');
      else if (tile.frozen) classes.push('frozen');
      else if (tile.mirror) classes.push('mirror');
      else if (tile.ripe === 1) classes.push('ripe');
      else if (tile.ripe === 2) classes.push('overripe');
      if (game.goldenRow >= 0 && rowOf(i) === game.goldenRow && !tile.weed) classes.push('golden');
      if (game.selection.includes(i)) classes.push('selected');
      b.className = classes.join(' ');
      b.textContent = tile.weed ? '✿' : tile.mirror ? '✦' : tile.ch;
      b.setAttribute('aria-label', tileLabel(i, tile, game.goldenRow));
      b.disabled = game.screen !== 'playing';
    });
  }

  function renderHud() {
    let modeName = 'Classic';
    if (game.mode === 'blitz') modeName = 'Blitz';
    else if (game.mode === 'daily' && game.dailyDate) {
      const [y, m, d] = game.dailyDate.split('-').map(Number);
      modeName = `Daily · ${new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(y, m - 1, d))}`;
    }
    $('hud-mode').textContent = modeName;
    const levelName = game.mode === 'blitz' ? '—' : `${game.level} · ${LEVELS[game.level - 1].name}`;
    $('hud-level').textContent = levelName;
    $('hud-score').textContent = String(game.score);
    $('hud-target').textContent = String(game.target);
    $('hud-combo').textContent = `×${Math.min(game.combo, 4)}`;
    $('hud-blooms').textContent = `${game.blooms} / 3`;
    const best = game.mode === 'blitz'
      ? game.stats.bestBlitz
      : game.stats.bestPerLevel[game.level] || 0;
    $('hud-best').textContent = String(best);
    $('btn-pause').disabled = game.screen !== 'playing' && game.screen !== 'paused';
    $('btn-pause').textContent = game.screen === 'paused' ? 'Resume' : 'Pause';
    $('btn-pause').setAttribute('aria-label', game.screen === 'paused' ? 'Resume game' : 'Pause game');
  }

  function renderTimer() {
    const pct = game.timeMax > 0 ? Math.max(0, game.timeLeft / game.timeMax) : 0;
    const bar = $('timer-bar');
    bar.style.transform = `scaleX(${pct})`;
    bar.classList.toggle('low', game.timeLeft <= 10);
    $('timer-text').textContent = `${Math.ceil(game.timeLeft)}s`;
    const frozen = game.rotFrozenLeft();
    $('freeze-note').hidden = frozen <= 0;
    if (frozen > 0) $('freeze-secs').textContent = String(Math.ceil(frozen));
  }

  function renderTray() {
    const word = game.selectionText();
    $('tray-word').textContent = word === '' ? '—' : word;
    $('btn-harvest').disabled = game.selection.length < 3 || game.screen !== 'playing';
    $('btn-clear').disabled = game.selection.length === 0;
    const fb = $('feedback');
    fb.textContent = game.feedback;
    fb.className = `feedback ${game.feedbackKind}`;
    if (game.feedback !== lastFeedback) {
      $('status').textContent = game.feedback;
      lastFeedback = game.feedback;
    }
  }

  function renderSide() {
    for (const [kind, def] of Object.entries(POWERUPS)) {
      const btn = document.querySelector(`[data-powerup="${kind}"]`);
      if (!btn) continue;
      btn.disabled = !game.canUsePowerup(kind);
      btn.querySelector('.pu-cost').textContent = `${def.cost} blooms · have ${game.blooms}`;
    }
    const list = $('harvested-list');
    list.innerHTML = '';
    for (const entry of game.words.slice(-12)) {
      const li = document.createElement('li');
      li.textContent = entry.word.toUpperCase();
      const pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = `+${entry.points}`;
      li.appendChild(pts);
      list.appendChild(li);
    }
    $('harvested-count').textContent = `${game.words.length} word${game.words.length === 1 ? '' : 's'}`;
    $('harvested-empty').hidden = game.words.length > 0;
    $('mini-words').textContent = String(game.words.length);
    $('mini-longest').textContent = game.longestWord ? game.longestWord.toUpperCase() : '—';
    $('mini-combo').textContent = `×${Math.max(game.stats.bestCombo, game.combo)}`;
  }

  function statsRows(pairs) {
    const dl = document.createElement('dl');
    dl.className = 'stats-grid';
    for (const [label, value] of pairs) {
      const div = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = value;
      div.appendChild(dt);
      div.appendChild(dd);
      dl.appendChild(div);
    }
    return dl;
  }

  function fillStats(el, pairs) {
    el.innerHTML = '';
    el.appendChild(statsRows(pairs));
  }

  function renderOverlays() {
    const map = {
      title: 'ov-title',
      paused: 'ov-pause',
      roundEnd: 'ov-round',
      gameOver: 'ov-over',
      victory: 'ov-victory',
      blitzEnd: 'ov-blitz',
    };
    const active = transient ?? map[game.screen] ?? null;
    for (const id of Object.values(map).concat(['ov-achievements', 'ov-stats'])) {
      $(id).hidden = id !== active;
    }
    if (game.screen === 'title') {
      const bestClassic = Math.max(0, ...Object.values(game.stats.bestPerLevel));
      $('title-best').textContent =
        `Best Classic: ${bestClassic} points · Best Blitz: ${game.stats.bestBlitz} · ` +
        `Words found: ${game.stats.wordsFound} · Levels cleared: ${game.stats.levelsCleared}`;
    }
    if (game.screen === 'roundEnd') {
      $('round-heading').textContent = `Level ${game.level} complete — ${LEVELS[game.level - 1].name}`;
      fillStats($('round-stats'), [
        ['Score', String(game.score)],
        ['Target', String(game.target)],
        ['Words this run', String(game.words.length)],
        ['Longest word', game.longestWord || '—'],
        ['Best combo', `×${game.stats.bestCombo}`],
        ['Next level', LEVELS[game.level] ? LEVELS[game.level].name : '—'],
      ]);
    }
    if (game.screen === 'gameOver') {
      fillStats($('over-stats'), [
        ['Score', String(game.score)],
        ['Target', String(game.target)],
        ['Words this run', String(game.words.length)],
        ['Longest word', game.longestWord || '—'],
      ]);
    }
    if (game.screen === 'victory') {
      fillStats($('victory-stats'), [
        ['Final score', String(game.score)],
        ['Words harvested', String(game.words.length)],
        ['Longest word', game.longestWord || '—'],
        ['Best combo', `×${game.stats.bestCombo}`],
        ['Levels cleared (all time)', String(game.stats.levelsCleared)],
        ['Words found (all time)', String(game.stats.wordsFound)],
      ]);
    }
    if (game.screen === 'blitzEnd') {
      fillStats($('blitz-stats'), [
        ['Score', String(game.score)],
        ['Best Blitz', String(game.stats.bestBlitz)],
        ['Milestone reached', String(game.milestoneHit || '—')],
        ['Words in 60s', String(game.words.length)],
        ['Longest word', game.longestWord || '—'],
        ['Best combo', `×${game.stats.bestCombo}`],
      ]);
    }
    if (transient === 'ov-achievements') {
      const list = $('ach-list');
      list.innerHTML = '';
      for (const ach of game.achievementList()) {
        const li = document.createElement('li');
        li.className = ach.unlocked ? '' : 'locked';
        const mark = document.createElement('span');
        mark.className = 'mark';
        mark.textContent = ach.unlocked ? '✓' : '○';
        mark.setAttribute('aria-hidden', 'true');
        const body = document.createElement('span');
        const name = document.createElement('span');
        name.className = 'ach-name';
        name.textContent = ach.name;
        const text = document.createElement('span');
        text.className = 'ach-text';
        text.textContent = ` — ${ach.text}`;
        body.appendChild(name);
        body.appendChild(text);
        li.appendChild(mark);
        li.appendChild(body);
        list.appendChild(li);
      }
    }
    if (transient === 'ov-stats') {
      const perLevel = Object.entries(game.stats.bestPerLevel)
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map(([level, score]) => `L${level}: ${score}`)
        .join(' · ') || '—';
      fillStats($('stats-list'), [
        ['Words found', String(game.stats.wordsFound)],
        ['Longest word', game.stats.longestWord || '—'],
        ['Best combo', `×${game.stats.bestCombo}`],
        ['Blooms planted', String(game.stats.bloomsPlanted)],
        ['Levels cleared', String(game.stats.levelsCleared)],
        ['Best Blitz', String(game.stats.bestBlitz)],
        ['Best per level', perLevel],
        ['Daily Seeds played', String(Object.keys(game.stats.dailyPlayed).length)],
      ]);
    }
  }

  function renderAll() {
    renderBoard();
    renderHud();
    renderTimer();
    renderTray();
    renderSide();
    renderOverlays();
    lastVersion = game.version;
  }

  function frame() {
    renderTimer();
    if (game.version !== lastVersion) renderAll();
    requestAnimationFrame(frame);
  }

  return {
    buttons,
    renderAll,
    frame,
    showTransient(id) {
      transient = id;
      renderOverlays();
    },
    clearTransient() {
      transient = null;
      renderOverlays();
    },
  };
}
