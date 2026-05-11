const WIN_LINES = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

const cells = [...document.querySelectorAll('.cell')];
const statusText = document.getElementById('status-text');
const boardStateText = document.getElementById('board-state');
const summaryResult = document.getElementById('summary-result');
const summaryMoves = document.getElementById('summary-moves');
const summaryDuration = document.getElementById('summary-duration');
const summaryStarted = document.getElementById('summary-started');
const exportOutput = document.getElementById('export-output');
const scoreWins = document.getElementById('score-wins');
const scoreLosses = document.getElementById('score-losses');
const scoreDraws = document.getElementById('score-draws');
const newGameBtn = document.getElementById('new-game');
const copyJsonBtn = document.getElementById('copy-json');
const copyLastExportBtn = document.getElementById('copy-last-export');
const themeToggle = document.querySelector('[data-theme-toggle]');

const SCORE_KEY = 'notion-gamekit-scoreboard';
const EXPORT_KEY = 'notion-gamekit-last-export';

let board = Array(9).fill('.');
let moveLog = [];
let gameOver = false;
let startedAt = Date.now();
let finishedExport = null;

function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2,8)}`;
}

function getScoreboard() {
  try {
    return JSON.parse(localStorage.getItem(SCORE_KEY)) || { wins: 0, losses: 0, draws: 0 };
  } catch {
    return { wins: 0, losses: 0, draws: 0 };
  }
}

function saveScoreboard(scoreboard) {
  localStorage.setItem(SCORE_KEY, JSON.stringify(scoreboard));
}

function renderScoreboard() {
  const s = getScoreboard();
  scoreWins.textContent = s.wins;
  scoreLosses.textContent = s.losses;
  scoreDraws.textContent = s.draws;
}

function boardString() {
  return board.join('');
}

function checkWinner(state) {
  for (const [a,b,c] of WIN_LINES) {
    if (state[a] !== '.' && state[a] === state[b] && state[a] === state[c]) return state[a];
  }
  return state.includes('.') ? null : 'draw';
}

function renderBoard() {
  cells.forEach((cell, index) => {
    cell.textContent = board[index] === '.' ? '' : board[index];
    cell.disabled = gameOver || board[index] !== '.';
  });
  boardStateText.textContent = boardString();
  summaryMoves.textContent = String(moveLog.length);
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  summaryDuration.textContent = `${elapsedSeconds}s`;
}

function makeMove(player, index) {
  const before = boardString();
  board[index] = player;
  moveLog.push({
    move_number: moveLog.length + 1,
    player,
    move_index: index,
    board_state_before: before,
    board_state_after: boardString(),
    timestamp: new Date().toISOString(),
    valid: true
  });
  renderBoard();
}

function exportSession(result) {
  const endedAt = new Date().toISOString();
  const startedIso = new Date(startedAt).toISOString();
  const durationSeconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));

  finishedExport = {
    session_id: uid('session'),
    game: 'tic-tac-toe',
    player: 'Player',
    opponent: 'AI',
    mode: 'single_player',
    started_at: startedIso,
    ended_at: endedAt,
    duration_seconds: durationSeconds,
    result,
    score: result === 'win' ? 1 : result === 'draw' ? 0 : -1,
    difficulty: 'normal',
    move_count: moveLog.length,
    board_state: boardString(),
    move_log: moveLog,
    sync_status: 'local_only',
    analysis_status: 'not_started'
  };

  localStorage.setItem(EXPORT_KEY, JSON.stringify(finishedExport, null, 2));
  exportOutput.textContent = JSON.stringify(finishedExport, null, 2);
  summaryResult.textContent = result;
}

function endGame(winner) {
  gameOver = true;
  let result = 'draw';
  let message = 'Draw.';
  const scoreboard = getScoreboard();

  if (winner === 'X') {
    result = 'win';
    message = 'You win.';
    scoreboard.wins += 1;
  } else if (winner === 'O') {
    result = 'loss';
    message = 'AI wins.';
    scoreboard.losses += 1;
  } else {
    scoreboard.draws += 1;
  }

  saveScoreboard(scoreboard);
  renderScoreboard();
  statusText.textContent = message;
  exportSession(result);
}

function aiMove() {
  if (gameOver) return;
  const open = board.map((value, index) => value === '.' ? index : null).filter(v => v !== null);
  if (!open.length) return;
  const preferred = [4,0,2,6,8,1,3,5,7];
  const index = preferred.find(i => open.includes(i)) ?? open[0];
  makeMove('O', index);
  const winner = checkWinner(board);
  if (winner) endGame(winner);
  else statusText.textContent = 'Your turn — play X.';
}

function startGame() {
  board = Array(9).fill('.');
  moveLog = [];
  gameOver = false;
  startedAt = Date.now();
  finishedExport = null;
  statusText.textContent = 'Your turn — play X.';
  summaryResult.textContent = 'In progress';
  summaryMoves.textContent = '0';
  summaryDuration.textContent = '0s';
  summaryStarted.textContent = new Date(startedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  exportOutput.textContent = localStorage.getItem(EXPORT_KEY) || '{\n  "status": "No completed game yet"\n}';
  renderBoard();
}

async function copyExport() {
  const payload = finishedExport ? JSON.stringify(finishedExport, null, 2) : localStorage.getItem(EXPORT_KEY);
  if (!payload) return;
  try {
    await navigator.clipboard.writeText(payload);
    statusText.textContent = 'Export JSON copied.';
  } catch {
    statusText.textContent = 'Copy failed — select the JSON manually.';
  }
}

cells.forEach(cell => {
  cell.addEventListener('click', () => {
    const index = Number(cell.dataset.cell);
    if (gameOver || board[index] !== '.') return;
    makeMove('X', index);
    const winner = checkWinner(board);
    if (winner) {
      endGame(winner);
      return;
    }
    statusText.textContent = 'AI thinking…';
    window.setTimeout(aiMove, 220);
  });
});

newGameBtn.addEventListener('click', startGame);
copyJsonBtn.addEventListener('click', copyExport);
copyLastExportBtn.addEventListener('click', copyExport);
themeToggle.addEventListener('click', () => {
  const root = document.documentElement;
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  themeToggle.setAttribute('aria-label', `Switch to ${next === 'dark' ? 'light' : 'dark'} mode`);
});

renderScoreboard();
startGame();
