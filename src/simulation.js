import { ARENA, ENEMY_TYPES, GATES, MODES, PALETTE, computeRank } from './config.js';

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export class GameSimulation {
  constructor(audio, options = {}) {
    this.audio = audio;
    this.modeId = options.mode || 'trial';
    this.screenShakeEnabled = options.screenShake !== false;
    this.reducedMotion = Boolean(options.reducedMotion);

    this.phase = 'title'; // 'title' | 'playing' | 'paused' | 'ended'
    this.attract = true;

    this.time = 0;
    this.elapsed = 0;
    this.remaining = MODES.trial.duration;
    this.hitstop = 0;
    this.slowMoTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.flashColor = PALETTE.goldBright;

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lanterns = 5;
    this.maxLanterns = 5;
    this.qi = 0;

    this.player = {
      angle: -Math.PI / 2,
      targetAngle: -Math.PI / 2,
      x: ARENA.center,
      y: ARENA.center - ARENA.sentinelRadius,
      slashTimer: 0,
      slashCooldown: 0,
      slashBuffer: 0,
      slashAngle: -Math.PI / 2,
      slashDir: 1,
      dashTimer: 0,
      dashCooldown: 0,
      dashAngle: -Math.PI / 2,
      invulnTimer: 0,
      afterimages: []
    };

    this.entities = [];
    this.telegraphs = [];
    this.particles = [];
    this.popups = [];
    this.rings = [];
    this.beams = [];
    this.inkMarks = [];

    this.gateStates = GATES.map(() => ({
      activeGlow: 0,
      sealedTimer: 0,
      cooldown: 0
    }));

    this.spawnTimer = 0.6;
    this.talismanTimer = 8.5;
    this.waveLevel = 1;
    this.nextEndlessDragonAt = 42;

    this.dragon = {
      active: false,
      entering: 0,
      angle: 0,
      hearts: 3,
      maxHearts: 3,
      fireTimer: 1.5,
      hitFlash: 0,
      subduedCount: 0,
      bannerTimer: 0,
      segments: []
    };

    this.stats = this._emptyStats();
    this.ambientEmbers = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * ARENA.virtualSize,
      y: Math.random() * ARENA.virtualSize,
      vx: (Math.random() - 0.5) * 18,
      vy: -12 - Math.random() * 24,
      r: 1.2 + Math.random() * 2.4,
      phase: i * 0.7,
      gold: i % 3 === 0
    }));
    this.clouds = Array.from({ length: 7 }, (_, i) => ({
      x: Math.random() * ARENA.virtualSize,
      y: 90 + (i * 118) % (ARENA.virtualSize - 160),
      scale: 0.75 + Math.random() * 0.9,
      speed: (i % 2 === 0 ? 1 : -1) * (8 + Math.random() * 14),
      alpha: 0.08 + Math.random() * 0.08
    }));

    this.lastId = 1;
    this.onEvent = null;
  }

  _emptyStats() {
    return {
      slashes: 0,
      hits: 0,
      deflects: 0,
      perfectDeflects: 0,
      gatesSealed: 0,
      dragonPearlsReturned: 0,
      dragonSubdued: 0,
      talismansClaimed: 0,
      galesCast: 0,
      damageTaken: 0,
      actions: 0,
      reactionSamples: [],
      endReason: null // 'victory' | 'fallen'
    };
  }

  setMode(modeId) {
    if (!MODES[modeId]) return;
    this.modeId = modeId;
  }

  startGame(modeId = this.modeId) {
    this.setMode(modeId);
    const mode = MODES[this.modeId];
    this.phase = 'playing';
    this.attract = false;
    this._resetWorld(mode);
    this.audio.playGong(0.75);
    this._spawnRing(ARENA.center, ARENA.center, 44, 340, PALETTE.jade, 0.55, 5);
    this._spawnPopup(ARENA.center, ARENA.center - 150, 'BEGIN TRIAL', PALETTE.goldBright, 26, '启');
    if (this.onEvent) this.onEvent({ type: 'started', mode: this.modeId });
  }

  enterAttract() {
    this.phase = 'title';
    this.attract = true;
    this._resetWorld(MODES.trial);
    this.remaining = 60;
  }

  togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      if (this.onEvent) this.onEvent({ type: 'paused' });
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      if (this.onEvent) this.onEvent({ type: 'resumed' });
    }
  }

  _resetWorld(mode) {
    this.elapsed = 0;
    this.remaining = mode.duration ?? 0;
    this.hitstop = 0;
    this.slowMoTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lanterns = mode.maxLanterns;
    this.maxLanterns = mode.maxLanterns;
    this.qi = 20;

    this.player.angle = -Math.PI / 2;
    this.player.targetAngle = -Math.PI / 2;
    this.player.slashTimer = 0;
    this.player.slashCooldown = 0;
    this.player.slashBuffer = 0;
    this.player.dashTimer = 0;
    this.player.dashCooldown = 0;
    this.player.invulnTimer = 0;
    this.player.afterimages = [];
    this._syncPlayerPos();

    this.entities = [];
    this.telegraphs = [];
    this.particles = [];
    this.popups = [];
    this.rings = [];
    this.beams = [];
    this.inkMarks = [];
    this.gateStates.forEach((g) => {
      g.activeGlow = 0;
      g.sealedTimer = 0;
      g.cooldown = 0;
    });

    this.spawnTimer = 0.45;
    this.talismanTimer = 8.0;
    this.waveLevel = 1;
    this.nextEndlessDragonAt = 40;

    this.dragon = {
      active: false,
      entering: 0,
      angle: -Math.PI / 2,
      hearts: 3,
      maxHearts: 3,
      fireTimer: 1.4,
      hitFlash: 0,
      subduedCount: 0,
      bannerTimer: 0,
      segments: []
    };

    this.stats = this._emptyStats();
  }

  _syncPlayerPos() {
    this.player.x = ARENA.center + Math.cos(this.player.angle) * ARENA.sentinelRadius;
    this.player.y = ARENA.center + Math.sin(this.player.angle) * ARENA.sentinelRadius;
  }

  setAimAngle(angle) {
    if (this.phase !== 'playing') return;
    this.player.targetAngle = angle;
  }

  rotateAimBy(deltaAngle) {
    if (this.phase !== 'playing') return;
    this.player.targetAngle = normalizeAngle(this.player.targetAngle + deltaAngle);
  }

  requestSlash() {
    if (this.phase !== 'playing') return;
    this.stats.actions += 1;
    this.player.slashBuffer = 0.1;
    this._tryPerformSlash();
  }

  requestDash() {
    if (this.phase !== 'playing') return;
    if (this.player.dashCooldown > 0) return;
    this.stats.actions += 1;
    this._performDash();
  }

  requestUltimate() {
    if (this.phase !== 'playing') return;
    if (this.qi < ARENA.qiMax) return;
    this.stats.actions += 1;
    this._performUltimate();
  }

  _tryPerformSlash() {
    if (this.player.slashCooldown > 0) return;
    const p = this.player;
    p.slashTimer = ARENA.slashDuration;
    p.slashCooldown = ARENA.slashCooldown;
    p.slashBuffer = 0;
    p.slashAngle = p.angle;
    p.slashDir *= -1;
    if (!this.attract) {
      this.stats.slashes += 1;
      this.audio.playSlash();
    }

    let hitSomething = false;
    let perfectHit = false;
    const cx = ARENA.center;
    const cy = ARENA.center;

    // 1. Check hostile/bonus entities in arc
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (e.reflected) continue;

      const dx = e.x - cx;
      const dy = e.y - cy;
      const d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const diff = Math.abs(normalizeAngle(ang - p.slashAngle));

      const reachBonus = e.radius + 14;
      const inRange = d <= ARENA.slashReach + reachBonus && d >= 28;
      const inArc = diff <= ARENA.slashArcHalf || (d <= ARENA.coreRadius + 44 && diff <= 1.15);

      if (inRange && inArc) {
        hitSomething = true;
        const isPerfect =
          d >= ARENA.perfectDeflectMin && d <= ARENA.perfectDeflectMax && e.type !== 'talisman';
        if (isPerfect) perfectHit = true;
        this._resolveSlashHit(e, isPerfect);
      }
    }

    if (hitSomething && !this.attract) {
      this.stats.hits += 1;
      if (perfectHit) {
        this.audio.playPerfectDeflect(this.combo);
      } else {
        this.audio.playHit(this.combo);
      }
    }
  }

  _performDash() {
    const p = this.player;
    p.dashTimer = ARENA.dashDuration;
    p.dashCooldown = ARENA.dashCooldown;
    p.invulnTimer = ARENA.dashDuration + 0.08;
    p.dashAngle = p.targetAngle;

    // Cloud step leap smoothly orbits 50° toward aim (or forward burst)
    const diff = normalizeAngle(p.targetAngle - p.angle);
    if (Math.abs(diff) > 0.14) {
      p.angle = normalizeAngle(p.angle + Math.sign(diff) * Math.min(Math.abs(diff), 1.05));
    } else {
      // Quick double-step shimmer along current angle
      p.dashAngle = p.angle;
    }
    this._syncPlayerPos();

    if (!this.attract) {
      this.audio.playDash();
    }
    this._spawnRing(p.x, p.y, 12, 68, PALETTE.jadeBright, 0.28, 3);
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.45,
        size: 3 + Math.random() * 4,
        color: i % 2 === 0 ? PALETTE.jadeBright : '#ffffff',
        type: 'cloud'
      });
    }

    // Dashing through a Tempest Talisman collects it automatically!
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (e.type === 'talisman' && dist(p.x, p.y, e.x, e.y) <= e.radius + 36) {
        this._claimTalisman(e);
      }
    }
  }

  _performUltimate() {
    this.qi = 0;
    this.stats.galesCast += 1;
    this.hitstop = 0.065;
    this.shake = this.screenShakeEnabled ? 18 : 0;
    this.flash = 0.55;
    this.flashColor = PALETTE.jadeBright;
    if (!this.attract) {
      this.audio.playGong(1.1);
    }

    this._spawnRing(ARENA.center, ARENA.center, 40, 440, PALETTE.goldBright, 0.72, 10);
    this._spawnRing(ARENA.center, ARENA.center, 25, 390, PALETTE.jade, 0.65, 6);
    this._spawnPopup(ARENA.center, ARENA.center - 68, 'NINE-HEAVEN GALE', PALETTE.jadeBright, 28, '九天');

    let cleared = 0;
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (e.reflected) continue;
      if (e.type === 'talisman') {
        this._claimTalisman(e);
        continue;
      }
      cleared += 1;
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.score += Math.round(e.points * this._multiplier() * 1.15);
      this._spawnBurst(e.x, e.y, e.color, 12, 'spark');
      this.beams.push({
        x1: ARENA.center,
        y1: ARENA.center,
        x2: e.x,
        y2: e.y,
        color: PALETTE.jadeBright,
        life: 0.28,
        maxLife: 0.28,
        width: 4
      });
      this.entities.splice(i, 1);
    }

    if (this.dragon.active && this.dragon.hearts > 0) {
      this._damageDragon(1, 'GALE STRIKE!');
    }

    if (cleared > 0) {
      this._spawnPopup(
        ARENA.center,
        ARENA.center + 70,
        `+${cleared * 150} STORM CLEAR`,
        PALETTE.goldBright,
        19
      );
      this.score += cleared * 150;
    }

    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const spd = 220 + Math.random() * 240;
      this.particles.push({
        x: ARENA.center,
        y: ARENA.center,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 3 + Math.random() * 4.5,
        color: i % 2 === 0 ? PALETTE.goldBright : PALETTE.jadeBright,
        type: 'spark'
      });
    }
  }

  _multiplier() {
    return 1 + Math.min(3.5, Math.floor(this.combo / 5) * 0.25);
  }

  _resolveSlashHit(e, isPerfect) {
    if (e.type === 'talisman') {
      this._claimTalisman(e);
      return;
    }

    // Track reaction time in ms from entering the active strike alert zone
    if (!this.attract && e.alertAge != null && e.alertAge > 0.02) {
      const ms = Math.round(clamp(e.alertAge * 1000, 90, 1200));
      this.stats.reactionSamples.push(ms);
    }

    // Reflected / Deflected projectiles fly back to their source gate or the Dragon!
    if (e.type === 'seal' || e.type === 'pearl' || (isPerfect && e.type === 'ember')) {
      this.stats.deflects += 1;
      if (isPerfect) this.stats.perfectDeflects += 1;

      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;

      const pts = Math.round(e.points * this._multiplier() * (isPerfect ? 1.85 : 1.35));
      this.score += pts;
      this._addQi(e.qiGain * (isPerfect ? 1.3 : 1));

      e.reflected = true;
      e.age = 0;
      if (e.type === 'pearl' && this.dragon.active) {
        const dx = this.dragon.headX - e.x;
        const dy = this.dragon.headY - e.y;
        const len = Math.hypot(dx, dy) || 1;
        e.vx = (dx / len) * 620;
        e.vy = (dy / len) * 620;
        this._spawnPopup(e.x, e.y - 16, `RETURN! +${pts}`, PALETTE.azureBright, 20, '还');
      } else {
        const gx = ARENA.center + Math.cos(e.originAngle) * ARENA.gateRadius;
        const gy = ARENA.center + Math.sin(e.originAngle) * ARENA.gateRadius;
        const dx = gx - e.x;
        const dy = gy - e.y;
        const len = Math.hypot(dx, dy) || 1;
        e.vx = (dx / len) * 640;
        e.vy = (dy / len) * 640;
        this._spawnPopup(
          e.x,
          e.y - 16,
          isPerfect ? `PERFECT! +${pts}` : `DEFLECT +${pts}`,
          isPerfect ? PALETTE.goldBright : PALETTE.jadeBright,
          isPerfect ? 20 : 16,
          isPerfect ? '破' : ''
        );
      }

      e.color = PALETTE.goldBright;
      this.hitstop = Math.max(this.hitstop, isPerfect ? 0.042 : 0.022);
      this.shake = this.screenShakeEnabled ? Math.max(this.shake, isPerfect ? 8.5 : 4.5) : 0;
      this._spawnRing(e.x, e.y, 10, 56, PALETTE.goldBright, 0.25, 3);
      this._spawnBurst(e.x, e.y, PALETTE.goldBright, 14, 'spark');
      return;
    }

    // Ink Wraith takes 2 hits unless struck with a Perfect Deflect timing!
    e.hp -= isPerfect ? 2 : 1;
    e.hitFlash = 0.16;

    if (e.hp > 0) {
      // Knockback slightly on first crack
      const nx = (e.x - ARENA.center) / (dist(e.x, e.y, ARENA.center, ARENA.center) || 1);
      const ny = (e.y - ARENA.center) / (dist(e.x, e.y, ARENA.center, ARENA.center) || 1);
      e.x += nx * 36;
      e.y += ny * 36;
      this._spawnBurst(e.x, e.y, PALETTE.plum, 9, 'ink');
      this._spawnPopup(e.x, e.y - 14, 'CRACK', PALETTE.plum, 15);
      this.shake = this.screenShakeEnabled ? Math.max(this.shake, 4) : 0;
      return;
    }

    // Destroyed enemy
    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    const pts = Math.round(e.points * this._multiplier() * (isPerfect ? 1.5 : 1));
    this.score += pts;
    this._addQi(e.qiGain * (isPerfect ? 1.25 : 1));
    if (isPerfect) this.stats.perfectDeflects += 1;

    this._spawnBurst(e.x, e.y, e.color, 16, e.type === 'serpent' ? 'ink' : 'spark');
    this._spawnPopup(
      e.x,
      e.y - 14,
      isPerfect ? `CRIT +${pts}` : `+${pts}`,
      isPerfect ? PALETTE.goldBright : '#ffffff',
      isPerfect ? 19 : 15
    );
    if (e.type === 'serpent') {
      this._addInkMark(e.x, e.y, 26);
    }
    this.hitstop = Math.max(this.hitstop, isPerfect ? 0.032 : 0.015);
    this.shake = this.screenShakeEnabled ? Math.max(this.shake, isPerfect ? 6.5 : 3.5) : 0;

    const idx = this.entities.indexOf(e);
    if (idx !== -1) this.entities.splice(idx, 1);
  }

  _claimTalisman(e) {
    this.stats.talismansClaimed += 1;
    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    const pts = Math.round(e.points * this._multiplier());
    this.score += pts;
    this._addQi(e.qiGain);
    this.slowMoTimer = 1.65;

    let label = `BLESSING +${pts}`;
    if (this.lanterns < this.maxLanterns) {
      this.lanterns += 1;
      label = `+1 FLAME  +${pts}`;
    }

    if (!this.attract) this.audio.playTalisman();
    this._spawnRing(e.x, e.y, 12, 92, PALETTE.jadeBright, 0.4, 4);
    this._spawnBurst(e.x, e.y, PALETTE.jadeBright, 18, 'spark');
    this._spawnPopup(e.x, e.y - 18, label, PALETTE.jadeBright, 20, '福');

    const idx = this.entities.indexOf(e);
    if (idx !== -1) this.entities.splice(idx, 1);
  }

  _addQi(amount) {
    this.qi = Math.min(ARENA.qiMax, this.qi + amount);
  }

  _addInkMark(x, y, radius) {
    this.inkMarks.push({ x, y, radius, life: 4.5, maxLife: 4.5 });
    if (this.inkMarks.length > 10) this.inkMarks.shift();
  }

  _spawnBurst(x, y, color, count = 12, type = 'spark') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
        size: 2.5 + Math.random() * 4.5,
        color,
        type
      });
    }
  }

  _spawnRing(x, y, startR, endR, color, duration, width = 3) {
    this.rings.push({ x, y, startR, endR, color, life: duration, maxLife: duration, width });
  }

  _spawnPopup(x, y, text, color, size = 16, hanzi = '') {
    this.popups.push({
      x,
      y,
      text,
      hanzi,
      color,
      size,
      life: 0.78,
      maxLife: 0.78
    });
  }

  _pickOpenGate() {
    const open = [];
    for (let i = 0; i < GATES.length; i++) {
      if (this.gateStates[i].sealedTimer <= 0 && this.gateStates[i].cooldown <= 0) {
        open.push(i);
      }
    }
    if (open.length === 0) return Math.floor(Math.random() * GATES.length);
    return open[Math.floor(Math.random() * open.length)];
  }

  _spawnEnemy() {
    const gateId = this._pickOpenGate();
    const gate = GATES[gateId];
    this.gateStates[gateId].activeGlow = 1.0;
    this.gateStates[gateId].cooldown = 0.65;

    const progress = this.modeId === 'trial' ? clamp(this.elapsed / 60, 0, 1) : clamp(this.elapsed / 90, 0, 1);
    const speedScale = 1 + progress * 0.58;
    const roll = Math.random();

    if (roll < 0.28 + progress * 0.08) {
      // Telegraphed Bronze Seal — teaches instant booth readability!
      this.telegraphs.push({
        gateId,
        angle: gate.angle,
        timer: Math.max(0.46, 0.72 - progress * 0.2),
        maxTimer: Math.max(0.46, 0.72 - progress * 0.2),
        speedScale
      });
      return;
    }

    let typeKey = 'ember';
    if (this.elapsed > 7 && roll > 0.72) {
      typeKey = 'serpent';
    }
    this._createEntity(typeKey, gateId, gate.angle, speedScale);
  }

  _createEntity(typeKey, gateId, angle, speedScale = 1, customPos = null) {
    const def = ENEMY_TYPES[typeKey];
    const startR = ARENA.gateRadius;
    const x = customPos ? customPos.x : ARENA.center + Math.cos(angle) * startR;
    const y = customPos ? customPos.y : ARENA.center + Math.sin(angle) * startR;
    const dx = ARENA.center - x;
    const dy = ARENA.center - y;
    const len = Math.hypot(dx, dy) || 1;
    const spd = def.baseSpeed * speedScale * (0.94 + Math.random() * 0.14);

    this.entities.push({
      id: this.lastId++,
      type: typeKey,
      gateId,
      originAngle: angle,
      x,
      y,
      vx: (dx / len) * spd,
      vy: (dy / len) * spd,
      radius: def.radius,
      hp: def.hp,
      maxHp: def.hp,
      points: def.points,
      qiGain: def.qiGain,
      color: def.color,
      coreColor: def.coreColor,
      age: 0,
      alertAge: null,
      reflected: false,
      hitFlash: 0,
      wobble: Math.random() * Math.PI * 2,
      spin: (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 1.8)
    });
  }

  _spawnTalisman() {
    const gateId = Math.floor(Math.random() * GATES.length);
    const angle = GATES[gateId].angle + (Math.random() - 0.5) * 0.25;
    this._createEntity('talisman', gateId, angle, 0.88);
    this.gateStates[gateId].activeGlow = 0.8;
  }

  _activateDragon() {
    this.dragon.active = true;
    this.dragon.entering = 1.6;
    this.dragon.hearts = this.dragon.maxHearts;
    this.dragon.fireTimer = 1.25;
    this.dragon.bannerTimer = 2.6;
    this.shake = this.screenShakeEnabled ? 12 : 0;
    this.flash = 0.42;
    this.flashColor = PALETTE.azureBright;
    if (!this.attract) this.audio.playDragonEntry();
    this._spawnRing(ARENA.center, ARENA.center, 180, 420, PALETTE.azureBright, 0.85, 6);
    this._spawnPopup(ARENA.center, ARENA.center - 190, 'AZURE SKY DRAGON', PALETTE.azureBright, 26, '青龙');
  }

  _damageDragon(amount, label = 'DRAGON STRIKE!') {
    this.dragon.hearts = Math.max(0, this.dragon.hearts - amount);
    this.dragon.hitFlash = 0.28;
    this.hitstop = Math.max(this.hitstop, 0.055);
    this.shake = this.screenShakeEnabled ? Math.max(this.shake, 13) : 0;

    if (this.dragon.hearts <= 0) {
      this.dragon.active = false;
      this.dragon.subduedCount += 1;
      this.stats.dragonSubdued += 1;
      const bonus = 1500;
      this.score += bonus;
      this._addQi(35);
      this.flash = 0.6;
      this.flashColor = PALETTE.goldBright;
      if (!this.attract) this.audio.playGong(1.0);
      this._spawnRing(ARENA.center, ARENA.center, 220, 440, PALETTE.goldBright, 0.9, 9);
      this._spawnBurst(this.dragon.headX || ARENA.center, this.dragon.headY || 160, PALETTE.azureBright, 32, 'spark');
      this._spawnBurst(this.dragon.headX || ARENA.center, this.dragon.headY || 160, PALETTE.goldBright, 26, 'spark');
      this._spawnPopup(ARENA.center, ARENA.center - 140, `DRAGON SUBDUED +${bonus}`, PALETTE.goldBright, 28, '伏龙');
      if (this.modeId === 'endless') {
        this.nextEndlessDragonAt = this.elapsed + 36;
      }
    } else {
      const pts = 450;
      this.score += pts;
      if (!this.attract) this.audio.playGateSeal();
      this._spawnPopup(
        this.dragon.headX || ARENA.center,
        (this.dragon.headY || 160) - 22,
        `${label} +${pts}`,
        PALETTE.goldBright,
        21
      );
      this._spawnBurst(this.dragon.headX || ARENA.center, this.dragon.headY || 160, PALETTE.azureBright, 20, 'spark');
    }
  }

  _updateAttractAI(dt) {
    // Intelligent autonomous demo player for the live booth title screen
    let closest = null;
    let closestDist = Infinity;
    for (const e of this.entities) {
      if (e.reflected) continue;
      const d = dist(e.x, e.y, ARENA.center, ARENA.center);
      if (d < closestDist) {
        closestDist = d;
        closest = e;
      }
    }
    if (closest) {
      this.player.targetAngle = Math.atan2(closest.y - ARENA.center, closest.x - ARENA.center);
      if (closestDist < 168 && this.player.slashCooldown <= 0) {
        this._tryPerformSlash();
      }
    } else {
      this.player.targetAngle = normalizeAngle(this.player.targetAngle + dt * 0.75);
    }
    if (this.qi >= ARENA.qiMax && this.entities.length >= 3) {
      this._performUltimate();
    }
  }

  step(rawDt) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.time += dt;

    // Background ambience always breathes
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > ARENA.virtualSize + 240) c.x = -240;
      if (c.x < -240) c.x = ARENA.virtualSize + 240;
    }
    for (const emb of this.ambientEmbers) {
      emb.x += (emb.vx + Math.sin(this.time + emb.phase) * 14) * dt;
      emb.y += emb.vy * dt;
      if (emb.y < -12) {
        emb.y = ARENA.virtualSize + 12;
        emb.x = Math.random() * ARENA.virtualSize;
      }
    }

    if (this.phase === 'paused' || this.phase === 'ended') {
      this.shake = Math.max(0, this.shake - dt * 28);
      this.flash = Math.max(0, this.flash - dt * 1.4);
      this._updateParticlesAndFX(dt * 0.5);
      return;
    }

    // Impact hitstop
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.shake = Math.max(0, this.shake - dt * 14);
      return;
    }

    const timeScale = this.slowMoTimer > 0 ? 0.62 : 1;
    if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
    const sDt = dt * timeScale;

    this.elapsed += dt;
    this.shake = Math.max(0, this.shake - dt * 32);
    this.flash = Math.max(0, this.flash - dt * 1.6);

    const mode = MODES[this.modeId];
    if (!this.attract && !mode.endless) {
      this.remaining = Math.max(0, mode.duration - this.elapsed);
      if (this.remaining <= mode.dragonStartRemaining && !this.dragon.active && this.dragon.subduedCount === 0) {
        this._activateDragon();
      }
      if (this.remaining <= 0) {
        this._endGame('victory');
        return;
      }
    } else if (!this.attract && mode.endless) {
      if (!this.dragon.active && this.elapsed >= this.nextEndlessDragonAt) {
        this._activateDragon();
      }
    } else if (this.attract) {
      // Loop attract seamlessly
      if (this.entities.length > 10 || this.lanterns <= 1) {
        this.lanterns = 5;
      }
    }

    if (this.attract) {
      this._updateAttractAI(dt);
    }

    // Update player rotation smoothly
    const p = this.player;
    const diff = normalizeAngle(p.targetAngle - p.angle);
    const turnSpeed = this.attract ? 12 : 20;
    p.angle = normalizeAngle(p.angle + diff * Math.min(1, turnSpeed * dt));
    this._syncPlayerPos();

    p.slashTimer = Math.max(0, p.slashTimer - dt);
    p.slashCooldown = Math.max(0, p.slashCooldown - dt);
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);

    if (p.slashBuffer > 0) {
      p.slashBuffer -= dt;
      if (p.slashCooldown <= 0) {
        this._tryPerformSlash();
      }
    }

    if (p.dashTimer > 0) {
      p.afterimages.push({
        x: p.x,
        y: p.y,
        angle: p.angle,
        life: 0.22,
        maxLife: 0.22
      });
    }
    for (let i = p.afterimages.length - 1; i >= 0; i--) {
      p.afterimages[i].life -= dt;
      if (p.afterimages[i].life <= 0) p.afterimages.splice(i, 1);
    }

    // Gate states
    for (const g of this.gateStates) {
      g.activeGlow = Math.max(0, g.activeGlow - dt * 1.4);
      g.cooldown = Math.max(0, g.cooldown - dt);
      g.sealedTimer = Math.max(0, g.sealedTimer - dt);
    }

    // Spawning rhythm
    const difficulty = this.attract
      ? 0.28
      : clamp(this.elapsed / 55, 0, 1.35);
    this.waveLevel = 1 + Math.floor(this.elapsed / 15);
    this.spawnTimer -= sDt;
    if (this.spawnTimer <= 0) {
      this._spawnEnemy();
      const baseInterval = Math.max(0.46, 1.24 - difficulty * 0.56);
      this.spawnTimer = baseInterval * (this.dragon.active ? 1.35 : 1);
    }

    this.talismanTimer -= dt;
    if (this.talismanTimer <= 0) {
      this._spawnTalisman();
      this.talismanTimer = 11.5 + Math.random() * 4.5;
    }

    // Telegraphs -> release Bronze Seals
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i];
      t.timer -= sDt;
      if (t.timer <= 0) {
        this._createEntity('seal', t.gateId, t.angle, t.speedScale);
        this.telegraphs.splice(i, 1);
      }
    }

    // Sky Dragon update
    if (this.dragon.active) {
      this._updateDragon(sDt);
    }
    if (this.dragon.bannerTimer > 0) this.dragon.bannerTimer -= dt;
    if (this.dragon.hitFlash > 0) this.dragon.hitFlash -= dt;

    // Update entities
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.age += sDt;
      if (e.alertAge === null && !e.reflected && dist(e.x, e.y, ARENA.center, ARENA.center) <= 235) {
        e.alertAge = 0;
      } else if (e.alertAge !== null && !e.reflected) {
        e.alertAge += sDt;
      }
      e.wobble += sDt * 4.5;
      e.hitFlash = Math.max(0, e.hitFlash - dt);

      e.x += e.vx * sDt;
      e.y += e.vy * sDt;

      // Subtle sinusoidal weave for embers & talismans
      if (!e.reflected && (e.type === 'ember' || e.type === 'talisman')) {
        const px = -e.vy;
        const py = e.vx;
        const plen = Math.hypot(px, py) || 1;
        const sway = Math.sin(e.wobble) * (e.type === 'talisman' ? 38 : 20);
        e.x += (px / plen) * sway * sDt;
        e.y += (py / plen) * sway * sDt;
      }

      if (e.reflected) {
        // Reflected Pearl hits Dragon!
        if (e.type === 'pearl' && this.dragon.active) {
          if (dist(e.x, e.y, this.dragon.headX, this.dragon.headY) < 46) {
            this.stats.dragonPearlsReturned += 1;
            this._damageDragon(1, 'PEARL RETURN');
            this.entities.splice(i, 1);
            continue;
          }
        }
        // Reflected Seal / Ember hitting outer gate Seals that Gate!
        const rad = dist(e.x, e.y, ARENA.center, ARENA.center);
        if (rad >= ARENA.gateRadius - 8) {
          const g = this.gateStates[e.gateId];
          if (g && g.sealedTimer <= 0 && e.type === 'seal') {
            g.sealedTimer = 7.0;
            g.activeGlow = 1.0;
            this.stats.gatesSealed += 1;
            const bonus = 300;
            this.score += bonus;
            if (!this.attract) this.audio.playGateSeal();
            const gx = ARENA.center + Math.cos(GATES[e.gateId].angle) * ARENA.gateRadius;
            const gy = ARENA.center + Math.sin(GATES[e.gateId].angle) * ARENA.gateRadius;
            this._spawnRing(gx, gy, 10, 62, PALETTE.goldBright, 0.45, 4);
            this._spawnPopup(gx, gy - 12, `GATE SEALED +${bonus}`, PALETTE.goldBright, 17, '封');
          } else {
            this._spawnBurst(e.x, e.y, PALETTE.goldBright, 10, 'spark');
          }
          this.entities.splice(i, 1);
        }
        continue;
      }

      // Check Core Jade Lantern impact
      const dCore = dist(e.x, e.y, ARENA.center, ARENA.center);
      if (dCore <= ARENA.coreRadius + e.radius * 0.55) {
        if (e.type === 'talisman') {
          this._claimTalisman(e);
          continue;
        }
        this.entities.splice(i, 1);
        this._damageCore(e);
        if (this.phase === 'ended') return;
      }
    }

    this._updateParticlesAndFX(dt);
  }

  _updateDragon(dt) {
    const d = this.dragon;
    if (d.entering > 0) d.entering = Math.max(0, d.entering - dt);
    d.angle += dt * (0.62 + (3 - d.hearts) * 0.14);

    // Build graceful serpentine segments around the outer sky ring
    const segCount = 16;
    d.segments = [];
    for (let i = 0; i < segCount; i++) {
      const a = d.angle - i * 0.125;
      const undulate = Math.sin(this.time * 4.2 - i * 0.55) * 14;
      const r = ARENA.dragonRadius + undulate + d.entering * 95;
      d.segments.push({
        x: ARENA.center + Math.cos(a) * r,
        y: ARENA.center + Math.sin(a) * r,
        r: Math.max(7, 23 - i * 0.95),
        angle: a
      });
    }
    d.headX = d.segments[0].x;
    d.headY = d.segments[0].y;

    d.fireTimer -= dt;
    if (d.fireTimer <= 0 && d.entering <= 0.15) {
      const angToCenter = Math.atan2(ARENA.center - d.headY, ARENA.center - d.headX);
      const nearestGate = GATES.reduce((best, g) =>
        Math.abs(normalizeAngle(g.angle - Math.atan2(d.headY - ARENA.center, d.headX - ARENA.center))) <
        Math.abs(normalizeAngle(GATES[best].angle - Math.atan2(d.headY - ARENA.center, d.headX - ARENA.center)))
          ? g.id
          : best,
      0);
      this._createEntity('pearl', nearestGate, angToCenter, 1.05, { x: d.headX, y: d.headY });
      this._spawnRing(d.headX, d.headY, 8, 42, PALETTE.azureBright, 0.3, 3);
      d.fireTimer = Math.max(1.15, 2.05 - (3 - d.hearts) * 0.32);
    }
  }

  _damageCore(e) {
    if (this.player.invulnTimer > 0) {
      this._spawnPopup(ARENA.center, ARENA.center - 54, 'EVADED', PALETTE.jadeBright, 16);
      this._spawnBurst(e.x, e.y, PALETTE.jadeBright, 10, 'cloud');
      return;
    }

    if (this.attract) {
      this._spawnBurst(e.x, e.y, PALETTE.vermilion, 10, 'spark');
      return;
    }

    this.combo = 0;
    this.lanterns = Math.max(0, this.lanterns - 1);
    this.stats.damageTaken += 1;
    this.audio.playCoreHit();
    this.shake = this.screenShakeEnabled ? 15 : 0;
    this.flash = 0.45;
    this.flashColor = PALETTE.vermilion;
    this._spawnBurst(e.x, e.y, PALETTE.vermilion, 18, 'spark');
    this._spawnRing(ARENA.center, ARENA.center, 22, 120, PALETTE.vermilion, 0.38, 5);
    this._spawnPopup(ARENA.center, ARENA.center - 58, 'FLAME LOST', PALETTE.vermilionBright, 20, '损');

    if (this.lanterns <= 0) {
      this._endGame('fallen');
    }
  }

  _endGame(reason) {
    this.phase = 'ended';
    this.stats.endReason = reason;
    const victory = reason === 'victory';
    this.audio.playFinish(victory);
    if (victory) {
      // Bonus points for surviving Jade Lantern flames
      const flameBonus = this.lanterns * 500;
      this.score += flameBonus;
      this._spawnPopup(ARENA.center, ARENA.center - 100, `FLAMES BONUS +${flameBonus}`, PALETTE.goldBright, 24);
    }
    if (this.onEvent) {
      this.onEvent({ type: 'ended', summary: this.getSummary() });
    }
  }

  _updateParticlesAndFX(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 34 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.inkMarks.length - 1; i >= 0; i--) {
      this.inkMarks[i].life -= dt;
      if (this.inkMarks[i].life <= 0) this.inkMarks.splice(i, 1);
    }
  }

  getSummary() {
    const rank = computeRank(this.score);
    const avgReactionMs = this.stats.reactionSamples.length
      ? Math.round(
          this.stats.reactionSamples.reduce((a, b) => a + b, 0) / this.stats.reactionSamples.length
        )
      : 0;
    const accuracy = this.stats.slashes > 0
      ? Math.min(100, Math.round((this.stats.hits / this.stats.slashes) * 100))
      : 0;
    const minutes = Math.max(0.1, this.elapsed / 60);
    const apm = Math.round(this.stats.actions / minutes);

    return {
      mode: this.modeId,
      score: Math.round(this.score),
      rank,
      maxCombo: this.maxCombo,
      lanternsLeft: this.lanterns,
      elapsed: Math.round(this.elapsed),
      avgReactionMs,
      accuracy,
      apm,
      perfectDeflects: this.stats.perfectDeflects,
      gatesSealed: this.stats.gatesSealed,
      dragonPearlsReturned: this.stats.dragonPearlsReturned,
      dragonSubdued: this.stats.dragonSubdued,
      talismansClaimed: this.stats.talismansClaimed,
      galesCast: this.stats.galesCast,
      endReason: this.stats.endReason
    };
  }
}
