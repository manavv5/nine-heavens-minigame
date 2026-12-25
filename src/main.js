import { ARENA, GAME_META, MODES } from './config.js';
import { AudioEngine } from './audio.js';
import { GameRenderer } from './renderer.js';
import { GameSimulation } from './simulation.js';
import {
  clearLeaderboard,
  exportLeaderboardCSV,
  loadLeaderboard,
  loadSettings,
  recordScore,
  saveSettings
} from './storage.js';

const canvas = document.getElementById('game-canvas');
document.title = `${GAME_META.title}: ${GAME_META.subtitle} | ${GAME_META.chineseTitle}`;
const renderer = new GameRenderer(canvas);
const audio = new AudioEngine();
const settings = loadSettings();

audio.setMuted(settings.muted);

const sim = new GameSimulation(audio, {
  mode: settings.mode,
  screenShake: settings.screenShake,
  reducedMotion: settings.reducedMotion
});

let lastSummary = null;
let scoreSaved = false;
let currentBoardTab = settings.mode || 'trial';
const heldKeys = new Set();

// DOM references
const el = {
  hud: document.getElementById('hud'),
  hudScore: document.getElementById('hud-score'),
  hudCombo: document.getElementById('hud-combo'),
  hudFlames: document.getElementById('hud-flames'),
  hudTimer: document.getElementById('hud-timer'),
  hudModeBadge: document.getElementById('hud-mode-badge'),
  dragonBanner: document.getElementById('dragon-banner'),
  actionBar: document.getElementById('action-bar'),
  btnGale: document.getElementById('btn-gale'),
  galeFill: document.getElementById('gale-fill'),
  galeStatus: document.getElementById('gale-status'),
  btnMute: document.getElementById('btn-mute'),
  muteIcon: document.getElementById('mute-icon'),
  btnPause: document.getElementById('btn-pause'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayPause: document.getElementById('overlay-pause'),
  overlayResults: document.getElementById('overlay-results'),
  overlayBoard: document.getElementById('overlay-board'),
  overlayGuide: document.getElementById('overlay-guide'),
  overlaySettings: document.getElementById('overlay-settings'),
  modeTrial: document.getElementById('mode-trial'),
  modeEndless: document.getElementById('mode-endless'),
  btnPlay: document.getElementById('btn-play'),
  btnResume: document.getElementById('btn-resume'),
  btnRestartPause: document.getElementById('btn-restart-pause'),
  btnQuitPause: document.getElementById('btn-quit-pause'),
  btnPlayAgain: document.getElementById('btn-play-again'),
  btnResBoard: document.getElementById('btn-res-board'),
  btnResHome: document.getElementById('btn-res-home'),
  resEyebrow: document.getElementById('res-eyebrow'),
  resHeading: document.getElementById('res-heading'),
  resScoreLine: document.getElementById('res-score-line'),
  resRankSeal: document.getElementById('res-rank-seal'),
  resRankHanzi: document.getElementById('res-rank-hanzi'),
  resRankCode: document.getElementById('res-rank-code'),
  resRankTitle: document.getElementById('res-rank-title'),
  resTelemetry: document.getElementById('res-telemetry'),
  stCombo: document.getElementById('st-combo'),
  stReaction: document.getElementById('st-reaction'),
  stAccuracy: document.getElementById('st-accuracy'),
  stPerfect: document.getElementById('st-perfect'),
  stGates: document.getElementById('st-gates'),
  stApm: document.getElementById('st-apm'),
  tagForm: document.getElementById('tag-form'),
  playerTag: document.getElementById('player-tag'),
  btnSaveScore: document.getElementById('btn-save-score'),
  saveFeedback: document.getElementById('save-feedback'),
  boardTbody: document.getElementById('board-tbody'),
  tabTrial: document.getElementById('tab-trial'),
  tabEndless: document.getElementById('tab-endless'),
  btnExportCsv: document.getElementById('btn-export-csv'),
  optAudio: document.getElementById('opt-audio'),
  optShake: document.getElementById('opt-shake'),
  optMotion: document.getElementById('opt-motion'),
  optTelemetry: document.getElementById('opt-telemetry'),
  btnClearBoard: document.getElementById('btn-clear-board'),
  toast: document.getElementById('toast')
};

// Build flame pips once
const flamePips = [];
for (let i = 0; i < 5; i++) {
  const pip = document.createElement('span');
  pip.className = 'flame-pip';
  el.hudFlames.appendChild(pip);
  flamePips.push(pip);
}

let toastTimeout = null;
function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.toast.classList.add('hidden'), 2300);
}

function syncMuteUI() {
  el.muteIcon.textContent = settings.muted ? '🔇' : '🔊';
  el.optAudio.checked = !settings.muted;
}

function syncModeButtons() {
  el.modeTrial.classList.toggle('active', settings.mode === 'trial');
  el.modeEndless.classList.toggle('active', settings.mode === 'endless');
}

function syncSettingsUI() {
  syncMuteUI();
  el.optShake.checked = settings.screenShake;
  el.optMotion.checked = settings.reducedMotion;
  el.optTelemetry.checked = settings.showTelemetry;
  el.playerTag.value = settings.lastTag || 'CLD';
  syncModeButtons();
}

function hideAllOverlays() {
  el.overlayTitle.classList.add('hidden');
  el.overlayPause.classList.add('hidden');
  el.overlayResults.classList.add('hidden');
  el.overlayBoard.classList.add('hidden');
  el.overlayGuide.classList.add('hidden');
  el.overlaySettings.classList.add('hidden');
}

function showGameHUD(visible) {
  el.hud.classList.toggle('hidden', !visible);
  el.actionBar.classList.toggle('hidden', !visible);
}

function startRun() {
  audio.unlock();
  hideAllOverlays();
  showGameHUD(true);
  scoreSaved = false;
  lastSummary = null;
  sim.startGame(settings.mode);
  el.hudModeBadge.textContent = MODES[settings.mode].shortLabel.toUpperCase();
}

function renderLeaderboard(mode) {
  currentBoardTab = mode;
  el.tabTrial.classList.toggle('active', mode === 'trial');
  el.tabEndless.classList.toggle('active', mode === 'endless');
  const board = loadLeaderboard();
  const list = board[mode] || [];
  el.boardTbody.innerHTML = '';

  if (list.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.style.textAlign = 'center';
    td.style.color = 'rgba(226,236,240,0.6)';
    td.textContent = 'No scores recorded yet. Enter the trial to claim #1!';
    tr.appendChild(td);
    el.boardTbody.appendChild(tr);
    return;
  }

  list.forEach((row, idx) => {
    const tr = document.createElement('tr');
    const reactText = row.avgReactionMs ? `${row.avgReactionMs}ms` : '—';
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${escapeHtml(row.tag)}${row.seeded ? ' <small style="opacity:.45">•</small>' : ''}</td>
      <td>${Number(row.score).toLocaleString()}</td>
      <td>${escapeHtml(row.rank)}</td>
      <td>${row.maxCombo}</td>
      <td>${reactText}</td>
      <td>${row.accuracy}%</td>
    `;
    el.boardTbody.appendChild(tr);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openResults(summary) {
  lastSummary = summary;
  showGameHUD(false);
  hideAllOverlays();

  const victory = summary.endReason === 'victory';
  el.resEyebrow.textContent = victory ? 'SIXTY SECONDS SURVIVED' : 'LANTERN EXTINGUISHED';
  el.resHeading.textContent = victory ? 'Celestial Victory' : 'Trial Ended';
  el.resScoreLine.textContent = summary.score.toLocaleString();

  el.resRankHanzi.textContent = summary.rank.badge;
  el.resRankCode.textContent = summary.rank.code;
  el.resRankCode.style.color = summary.rank.color;
  el.resRankTitle.textContent = summary.rank.title;
  el.resRankSeal.style.borderColor = summary.rank.color;

  el.resTelemetry.classList.toggle('hidden', !settings.showTelemetry);
  el.stCombo.textContent = summary.maxCombo;
  el.stReaction.textContent = summary.avgReactionMs ? `${summary.avgReactionMs}ms` : '—';
  el.stAccuracy.textContent = `${summary.accuracy}%`;
  el.stPerfect.textContent = summary.perfectDeflects;
  el.stGates.textContent = summary.gatesSealed;
  el.stApm.textContent = summary.apm;

  el.saveFeedback.textContent = '';
  el.btnSaveScore.disabled = false;
  el.playerTag.value = settings.lastTag || 'CLD';
  el.overlayResults.classList.remove('hidden');
}

sim.onEvent = (ev) => {
  if (ev.type === 'ended') {
    openResults(ev.summary);
  } else if (ev.type === 'paused') {
    el.overlayPause.classList.remove('hidden');
  } else if (ev.type === 'resumed') {
    el.overlayPause.classList.add('hidden');
  }
};

// Pointer / Touch controls
function aimFromPointer(clientX, clientY) {
  const pt = renderer.screenToArena(clientX, clientY);
  const angle = Math.atan2(pt.y - ARENA.center, pt.x - ARENA.center);
  sim.setAimAngle(angle);
}

canvas.addEventListener('pointermove', (e) => {
  if (sim.phase !== 'playing') return;
  aimFromPointer(e.clientX, e.clientY);
});

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (sim.phase !== 'playing') return;
  aimFromPointer(e.clientX, e.clientY);
  if (e.button === 2) {
    sim.requestDash();
  } else if (e.button === 1) {
    sim.requestUltimate();
  } else {
    sim.requestSlash();
  }
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Keyboard controls
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  const key = e.key.toLowerCase();
  heldKeys.add(key);

  if (key === 'm') {
    settings.muted = !settings.muted;
    audio.setMuted(settings.muted);
    saveSettings(settings);
    syncMuteUI();
    showToast(settings.muted ? 'Audio muted' : 'Audio enabled');
    return;
  }

  if (key === 'p' || key === 'escape') {
    if (sim.phase === 'playing' || sim.phase === 'paused') {
      sim.togglePause();
    } else {
      el.overlayBoard.classList.add('hidden');
      el.overlayGuide.classList.add('hidden');
      el.overlaySettings.classList.add('hidden');
    }
    return;
  }

  if (sim.phase === 'title' && (key === ' ' || key === 'enter')) {
    if (
      el.overlayBoard.classList.contains('hidden') &&
      el.overlayGuide.classList.contains('hidden') &&
      el.overlaySettings.classList.contains('hidden')
    ) {
      e.preventDefault();
      startRun();
    }
    return;
  }

  if (sim.phase === 'playing') {
    if (key === ' ' || key === 'j') {
      e.preventDefault();
      sim.requestSlash();
    } else if (key === 'shift' || key === 'k') {
      e.preventDefault();
      sim.requestDash();
    } else if (key === 'q' || key === 'e' || key === 'f') {
      e.preventDefault();
      sim.requestUltimate();
    }
  }
});

window.addEventListener('keyup', (e) => {
  heldKeys.delete(e.key.toLowerCase());
});

// UI Button bindings
el.modeTrial.addEventListener('click', () => {
  audio.unlock();
  audio.playClick();
  settings.mode = 'trial';
  saveSettings(settings);
  syncModeButtons();
});

el.modeEndless.addEventListener('click', () => {
  audio.unlock();
  audio.playClick();
  settings.mode = 'endless';
  saveSettings(settings);
  syncModeButtons();
});

el.btnPlay.addEventListener('click', startRun);
el.btnPlayAgain.addEventListener('click', startRun);
el.btnRestartPause.addEventListener('click', startRun);

el.btnResume.addEventListener('click', () => {
  audio.unlock();
  sim.togglePause();
});

el.btnQuitPause.addEventListener('click', () => {
  audio.playClick();
  hideAllOverlays();
  showGameHUD(false);
  el.overlayTitle.classList.remove('hidden');
  sim.enterAttract();
});

el.btnResHome.addEventListener('click', () => {
  audio.playClick();
  hideAllOverlays();
  showGameHUD(false);
  el.overlayTitle.classList.remove('hidden');
  sim.enterAttract();
});

el.btnMute.addEventListener('click', () => {
  audio.unlock();
  settings.muted = !settings.muted;
  audio.setMuted(settings.muted);
  saveSettings(settings);
  syncMuteUI();
});

el.btnPause.addEventListener('click', () => sim.togglePause());
el.btnGale.addEventListener('click', () => {
  audio.unlock();
  sim.requestUltimate();
});

document.getElementById('btn-open-board').addEventListener('click', () => {
  audio.unlock();
  audio.playClick();
  renderLeaderboard(settings.mode);
  el.overlayBoard.classList.remove('hidden');
});

el.btnResBoard.addEventListener('click', () => {
  audio.playClick();
  renderLeaderboard(settings.mode);
  el.overlayBoard.classList.remove('hidden');
});

document.getElementById('btn-open-guide').addEventListener('click', () => {
  audio.unlock();
  audio.playClick();
  el.overlayGuide.classList.remove('hidden');
});

document.getElementById('btn-open-settings').addEventListener('click', () => {
  audio.unlock();
  audio.playClick();
  el.overlaySettings.classList.remove('hidden');
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.playClick();
    document.getElementById(btn.dataset.close).classList.add('hidden');
  });
});

el.tabTrial.addEventListener('click', () => renderLeaderboard('trial'));
el.tabEndless.addEventListener('click', () => renderLeaderboard('endless'));

el.tagForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!lastSummary || scoreSaved) return;
  const tag = (el.playerTag.value || 'CLD').trim().toUpperCase().slice(0, 4) || 'CLD';
  settings.lastTag = tag;
  saveSettings(settings);
  const { placement } = recordScore(lastSummary.mode, {
    tag,
    score: lastSummary.score,
    rank: lastSummary.rank.code,
    maxCombo: lastSummary.maxCombo,
    avgReactionMs: lastSummary.avgReactionMs,
    accuracy: lastSummary.accuracy
  });
  scoreSaved = true;
  el.btnSaveScore.disabled = true;
  el.saveFeedback.textContent = placement
    ? `Saved as ${tag} — Rank #${placement} on the local booth board!`
    : `Saved as ${tag}!`;
  audio.playTalisman();
});

el.btnExportCsv.addEventListener('click', () => {
  const csv = exportLeaderboardCSV(currentBoardTab);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nine-heavens-${currentBoardTab}-leaderboard.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Leaderboard CSV exported!');
});

el.optAudio.addEventListener('change', () => {
  settings.muted = !el.optAudio.checked;
  audio.setMuted(settings.muted);
  saveSettings(settings);
  syncMuteUI();
});

el.optShake.addEventListener('change', () => {
  settings.screenShake = el.optShake.checked;
  sim.screenShakeEnabled = settings.screenShake;
  saveSettings(settings);
});

el.optMotion.addEventListener('change', () => {
  settings.reducedMotion = el.optMotion.checked;
  sim.reducedMotion = settings.reducedMotion;
  saveSettings(settings);
});

el.optTelemetry.addEventListener('change', () => {
  settings.showTelemetry = el.optTelemetry.checked;
  saveSettings(settings);
});

el.btnClearBoard.addEventListener('click', () => {
  clearLeaderboard();
  renderLeaderboard(currentBoardTab);
  showToast('Booth leaderboard cleared.');
});

window.addEventListener('resize', () => renderer.resize());

// HUD updater
function updateHUD() {
  if (sim.phase !== 'playing' && sim.phase !== 'paused') return;

  el.hudScore.textContent = Math.round(sim.score).toLocaleString();
  const mult = 1 + Math.min(3.5, Math.floor(sim.combo / 5) * 0.25);
  el.hudCombo.textContent = `${sim.combo} · x${mult.toFixed(2)}`;

  const low = sim.lanterns <= 2;
  flamePips.forEach((pip, i) => {
    pip.classList.toggle('empty', i >= sim.lanterns);
    pip.classList.toggle('danger', low && i < sim.lanterns);
  });

  if (MODES[sim.modeId].endless) {
    el.hudModeBadge.textContent = `ENDLESS · WAVE ${sim.waveLevel}`;
    el.hudTimer.textContent = `${Math.floor(sim.elapsed)}s`;
    el.hudTimer.classList.remove('urgent');
  } else {
    const secs = Math.ceil(sim.remaining);
    el.hudTimer.textContent = String(secs);
    el.hudTimer.classList.toggle('urgent', secs <= 10);
  }

  el.dragonBanner.classList.toggle('hidden', !(sim.dragon.active && sim.dragon.bannerTimer > 0));

  const pct = Math.round((sim.qi / ARENA.qiMax) * 100);
  el.galeFill.style.width = `${pct}%`;
  const ready = sim.qi >= ARENA.qiMax;
  el.btnGale.disabled = !ready;
  el.btnGale.classList.toggle('ready', ready);
  el.galeStatus.textContent = ready ? 'PRESS Q / E TO UNLEASH!' : `${pct}% QI (Q / E)`;
}

// Main game loop
let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  // Smooth keyboard aiming
  if (sim.phase === 'playing') {
    const rotSpeed = 4.2;
    if (heldKeys.has('a') || heldKeys.has('arrowleft')) {
      sim.rotateAimBy(-rotSpeed * dt);
    }
    if (heldKeys.has('d') || heldKeys.has('arrowright')) {
      sim.rotateAimBy(rotSpeed * dt);
    }
  }

  sim.step(dt);
  renderer.render(sim);
  updateHUD();
  requestAnimationFrame(loop);
}

syncSettingsUI();
requestAnimationFrame(loop);
