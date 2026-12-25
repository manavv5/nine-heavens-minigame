// Persistent LocalStorage store for booth leaderboard and player preferences

const SETTINGS_KEY = 'nine_heavens_settings_v1';
const SCORES_KEY = 'nine_heavens_scores_v1';

const DEFAULT_SETTINGS = {
  muted: false,
  screenShake: true,
  reducedMotion: false,
  mode: 'trial',
  showTelemetry: true,
  lastTag: 'CLD'
};

// Tasteful seeded booth scores (clearly fictional mythic arcade tags).
// Booth operators can wipe them anytime via Settings -> Clear Leaderboard.
const SEED_SCORES = {
  trial: [
    { tag: 'SKY', score: 25420, rank: 'S', maxCombo: 38, avgReactionMs: 224, accuracy: 91, date: '2026-01-01', seeded: true },
    { tag: 'JDE', score: 19880, rank: 'S', maxCombo: 31, avgReactionMs: 248, accuracy: 86, date: '2026-01-01', seeded: true },
    { tag: 'DRG', score: 14860, rank: 'A', maxCombo: 24, avgReactionMs: 279, accuracy: 82, date: '2026-01-01', seeded: true },
    { tag: 'QIN', score: 9440, rank: 'B', maxCombo: 18, avgReactionMs: 312, accuracy: 76, date: '2026-01-01', seeded: true },
    { tag: 'CLD', score: 5220, rank: 'C', maxCombo: 14, avgReactionMs: 345, accuracy: 70, date: '2026-01-01', seeded: true }
  ],
  endless: [
    { tag: '九天', score: 32450, rank: 'S+', maxCombo: 49, avgReactionMs: 215, accuracy: 92, date: '2026-01-01', seeded: true },
    { tag: 'SKY', score: 21800, rank: 'S', maxCombo: 34, avgReactionMs: 242, accuracy: 88, date: '2026-01-01', seeded: true },
    { tag: 'GTE', score: 13300, rank: 'A', maxCombo: 23, avgReactionMs: 281, accuracy: 81, date: '2026-01-01', seeded: true }
  ]
};

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function loadSettings() {
  const saved = safeRead(SETTINGS_KEY, {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export function saveSettings(settings) {
  safeWrite(SETTINGS_KEY, settings);
}

export function loadLeaderboard() {
  const saved = safeRead(SCORES_KEY, null);
  if (!saved || typeof saved !== 'object') {
    return {
      trial: SEED_SCORES.trial.map((x) => ({ ...x })),
      endless: SEED_SCORES.endless.map((x) => ({ ...x }))
    };
  }
  return {
    trial: Array.isArray(saved.trial) ? saved.trial : [],
    endless: Array.isArray(saved.endless) ? saved.endless : []
  };
}

export function recordScore(mode, entry) {
  const board = loadLeaderboard();
  const list = board[mode] || [];
  const cleanTag = String(entry.tag || 'PLY')
    .trim()
    .toUpperCase()
    .slice(0, 4) || 'PLY';

  const record = {
    tag: cleanTag,
    score: Math.round(entry.score),
    rank: entry.rank,
    maxCombo: entry.maxCombo,
    avgReactionMs: entry.avgReactionMs,
    accuracy: entry.accuracy,
    date: new Date().toISOString().slice(0, 10),
    seeded: false
  };

  list.push(record);
  list.sort((a, b) => b.score - a.score);
  board[mode] = list.slice(0, 12);
  safeWrite(SCORES_KEY, board);
  const placement = board[mode].findIndex((r) => r === record);
  return { board, placement: placement >= 0 ? placement + 1 : null };
}

export function clearLeaderboard() {
  const empty = { trial: [], endless: [] };
  safeWrite(SCORES_KEY, empty);
  return empty;
}

export function exportLeaderboardCSV(mode) {
  const board = loadLeaderboard();
  const list = board[mode] || [];
  const header = 'Position,Tag,Score,Rank,MaxCombo,AvgReactionMs,AccuracyPct,Date';
  const rows = list.map(
    (item, idx) =>
      `${idx + 1},"${item.tag.replace(/"/g, '""')}",${item.score},${item.rank},${item.maxCombo},${item.avgReactionMs},${item.accuracy},${item.date}`
  );
  return [header, ...rows].join('\n');
}
