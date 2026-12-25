export const GAME_META = {
  title: 'Nine Heavens',
  chineseTitle: '九天云门试炼',
  subtitle: 'Trial of the Cloud Gate',
  tagline: 'Deflect the storm above the clouds. Sixty seconds of pure imperial reflex.',
  version: '1.0.0'
};

export const ARENA = {
  virtualSize: 900,
  center: 450,
  gateRadius: 345,
  dragonRadius: 300,
  sentinelRadius: 112,
  coreRadius: 42,
  perfectDeflectMin: 68,
  perfectDeflectMax: 162,
  slashReach: 178,
  slashArcHalf: 0.72, // ~82 deg total arc for crisp, forgiving booth play
  dashDuration: 0.18,
  dashCooldown: 0.9,
  slashDuration: 0.2,
  slashCooldown: 0.16,
  qiMax: 100
};

export const MODES = {
  trial: {
    id: 'trial',
    label: '60s Cloud Gate',
    shortLabel: '60s Trial',
    description: 'Standard booth match: survive escalating gates and face the Azure Sky Dragon in the final 15 seconds.',
    duration: 60,
    dragonStartRemaining: 15,
    maxLanterns: 5,
    endless: false
  },
  endless: {
    id: 'endless',
    label: 'Endless Ascension',
    shortLabel: 'Endless',
    description: 'Endless high-score ascent with recurring Sky Dragon cycles until all five Jade Flames fade.',
    duration: null,
    dragonStartRemaining: null,
    maxLanterns: 5,
    endless: true
  }
};

export const PALETTE = {
  // Ancient Chinese Shan-Shui sky + Cloud9-adjacent celestial azure + imperial gold + vermilion
  skyTop: '#071521',
  skyMid: '#0d2638',
  skyLow: '#1b4154',
  mistLight: 'rgba(182, 224, 232, 0.16)',
  mistDeep: 'rgba(10, 26, 38, 0.45)',
  jade: '#4ad6b8',
  jadeBright: '#96ffe8',
  jadeDeep: '#166e64',
  gold: '#f1c76b',
  goldBright: '#ffe9a8',
  bronze: '#a67c37',
  vermilion: '#e85642',
  vermilionBright: '#ff9078',
  ink: '#091119',
  inkBrush: '#101d28',
  parchment: '#f5ebd6',
  azure: '#4db8ff',
  azureBright: '#a5dcff',
  plum: '#b57cff'
};

export const GATES = [
  { id: 0, angle: -Math.PI / 2, trigram: '☰', hanzi: '乾', name: 'Heaven' },
  { id: 1, angle: -Math.PI / 4, trigram: '☴', hanzi: '巽', name: 'Wind' },
  { id: 2, angle: 0, trigram: '☵', hanzi: '坎', name: 'Water' },
  { id: 3, angle: Math.PI / 4, trigram: '☶', hanzi: '艮', name: 'Mountain' },
  { id: 4, angle: Math.PI / 2, trigram: '☷', hanzi: '坤', name: 'Earth' },
  { id: 5, angle: (3 * Math.PI) / 4, trigram: '☳', hanzi: '震', name: 'Thunder' },
  { id: 6, angle: Math.PI, trigram: '☲', hanzi: '离', name: 'Fire' },
  { id: 7, angle: (-3 * Math.PI) / 4, trigram: '☱', hanzi: '兑', name: 'Lake' }
];

export const RANKS = [
  { min: 28000, code: 'S+', title: 'Celestial Sovereign', color: '#ffe9a8', badge: '天尊' },
  { min: 19000, code: 'S', title: 'Imperial Dragon', color: '#4ad6b8', badge: '真龙' },
  { min: 12000, code: 'A', title: 'Jade Sentinel', color: '#4db8ff', badge: '玉卫' },
  { min: 6500, code: 'B', title: 'Bronze Disciple', color: '#f1c76b', badge: '金门' },
  { min: 0, code: 'C', title: 'Cloud Initiate', color: '#b7c7cf', badge: '云徒' }
];

export function computeRank(score) {
  for (const r of RANKS) {
    if (score >= r.min) return r;
  }
  return RANKS[RANKS.length - 1];
}

export const ENEMY_TYPES = {
  ember: {
    id: 'ember',
    label: 'Cinnabar Ember',
    radius: 17,
    baseSpeed: 138,
    hp: 1,
    points: 120,
    qiGain: 4.5,
    color: PALETTE.vermilion,
    coreColor: '#ffe0a3'
  },
  seal: {
    id: 'seal',
    label: 'Bronze Seal',
    radius: 18,
    baseSpeed: 178,
    hp: 1,
    points: 180,
    qiGain: 6.5,
    color: PALETTE.gold,
    coreColor: '#fff7d6'
  },
  serpent: {
    id: 'serpent',
    label: 'Ink Wraith',
    radius: 22,
    baseSpeed: 108,
    hp: 2,
    points: 260,
    qiGain: 8,
    color: PALETTE.plum,
    coreColor: '#f3d9ff'
  },
  talisman: {
    id: 'talisman',
    label: 'Tempest Talisman',
    radius: 19,
    baseSpeed: 112,
    hp: 1,
    points: 240,
    qiGain: 14,
    color: PALETTE.jade,
    coreColor: '#e8fff9',
    bonus: true
  },
  pearl: {
    id: 'pearl',
    label: 'Dragon Fire Pearl',
    radius: 20,
    baseSpeed: 168,
    hp: 1,
    points: 300,
    qiGain: 9,
    color: PALETTE.azure,
    coreColor: '#fff8d4',
    dragonPearl: true
  }
};
