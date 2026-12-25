import { ARENA, GATES, PALETTE } from './config.js';

function drawCloudScroll(ctx, x, y, scale, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = `rgba(198, 232, 238, ${alpha})`;
  ctx.beginPath();
  ctx.arc(-42, 6, 22, 0, Math.PI * 2);
  ctx.arc(-14, -4, 30, 0, Math.PI * 2);
  ctx.arc(22, -2, 26, 0, Math.PI * 2);
  ctx.arc(48, 8, 18, 0, Math.PI * 2);
  ctx.rect(-48, 4, 98, 20);
  ctx.fill();
  ctx.restore();
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.width = 0;
    this.height = 0;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    const minDim = Math.min(this.width, this.height);
    this.scale = minDim / ARENA.virtualSize;
    this.offsetX = (this.width - ARENA.virtualSize * this.scale) * 0.5;
    this.offsetY = (this.height - ARENA.virtualSize * this.scale) * 0.5;
  }

  screenToArena(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale
    };
  }

  render(sim) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Full-viewport celestial Shan-Shui sky gradient
    this._drawSkyBackground(ctx, sim);

    // 2. Transform into centered square virtual arena space with subtle camera shake
    let shakeX = 0;
    let shakeY = 0;
    if (sim.shake > 0 && !sim.reducedMotion) {
      shakeX = (Math.random() - 0.5) * sim.shake * 1.4;
      shakeY = (Math.random() - 0.5) * sim.shake * 1.4;
    }

    ctx.save();
    ctx.translate(this.offsetX + shakeX, this.offsetY + shakeY);
    ctx.scale(this.scale, this.scale);

    // Slow-motion blessing halo tint
    if (sim.slowMoTimer > 0) {
      const grad = ctx.createRadialGradient(
        ARENA.center,
        ARENA.center,
        120,
        ARENA.center,
        ARENA.center,
        460
      );
      grad.addColorStop(0, 'rgba(74, 214, 184, 0)');
      grad.addColorStop(1, 'rgba(74, 214, 184, 0.2)');
      ctx.fillStyle = grad;
      ctx.fillRect(-100, -100, ARENA.virtualSize + 200, ARENA.virtualSize + 200);
    }

    // 3. Drifting cloud scrolls behind altar
    for (const c of sim.clouds) {
      drawCloudScroll(ctx, c.x, c.y, c.scale, c.alpha);
    }

    // 4. Floating Sky Altar & Bagua sundial rings
    this._drawAltar(ctx, sim);

    // 5. Fading calligraphy ink splatters
    for (const m of sim.inkMarks) {
      const a = (m.life / m.maxLife) * 0.42;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#070e16';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.arc(m.x + m.radius * 0.65, m.y - m.radius * 0.2, m.radius * 0.45, 0, Math.PI * 2);
      ctx.arc(m.x - m.radius * 0.55, m.y + m.radius * 0.35, m.radius * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Telegraph sightlines
    this._drawTelegraphs(ctx, sim);

    // 7. Outer 8 cardinal Sky Gates
    this._drawGates(ctx, sim);

    // 8. Expanding shockwave rings
    for (const r of sim.rings) {
      const p = 1 - r.life / r.maxLife;
      const rad = r.startR + (r.endR - r.startR) * (1 - Math.pow(1 - p, 2));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1 - p * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 9. Nine-Heaven Gale lightning beams
    for (const b of sim.beams) {
      const a = b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      const midX = (b.x1 + b.x2) * 0.5 + (Math.random() - 0.5) * 18;
      const midY = (b.y1 + b.y2) * 0.5 + (Math.random() - 0.5) * 18;
      ctx.lineTo(midX, midY);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Azure Sky Dragon (climax phase)
    if (sim.dragon.active && sim.dragon.segments.length > 0) {
      this._drawDragon(ctx, sim);
    }

    // 11. Central Jade Lantern (Core) & remaining flames
    this._drawCoreLantern(ctx, sim);

    // 12. Entities (Embers, Seals, Wraiths, Talismans, Dragon Pearls)
    for (const e of sim.entities) {
      this._drawEntity(ctx, e, sim.time);
    }

    // 13. Cloud Sentinel player & slash arc
    this._drawSentinel(ctx, sim);

    // 14. Particles
    for (const pt of sim.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (pt.type === 'cloud' ? 1.5 - a * 0.5 : a), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 15. Ambient rising golden embers
    for (const emb of sim.ambientEmbers) {
      const pulse = 0.35 + 0.35 * Math.sin(sim.time * 2.5 + emb.phase);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = emb.gold ? PALETTE.goldBright : PALETTE.jadeBright;
      ctx.beginPath();
      ctx.arc(emb.x, emb.y, emb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 16. Floating calligraphic combat popups
    for (const pop of sim.popups) {
      const p = 1 - pop.life / pop.maxLife;
      const alpha = p < 0.7 ? 1 : (1 - p) / 0.3;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (pop.hanzi) {
        ctx.font = `700 ${Math.round(pop.size * 1.15)}px "Noto Serif SC", "Songti SC", "SimSun", Georgia, serif`;
        ctx.fillStyle = PALETTE.goldBright;
        ctx.fillText(pop.hanzi, pop.x, pop.y - pop.size * 1.05);
      }
      ctx.font = `800 ${pop.size}px "Cinzel", Georgia, "Segoe UI", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(7, 17, 27, 0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();

    // 17. Subtle full-screen impact flash
    if (sim.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.45, sim.flash * 0.45);
      ctx.fillStyle = sim.flashColor;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawSkyBackground(ctx, sim) {
    const w = this.width;
    const h = this.height;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#051019');
    grad.addColorStop(0.52, '#0c2435');
    grad.addColorStop(1, '#1a4357');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Pale celestial moon halo behind the altar
    const mx = w * 0.5;
    const my = h * 0.47;
    const moonR = Math.min(w, h) * 0.38;
    const mGrad = ctx.createRadialGradient(mx, my, moonR * 0.08, mx, my, moonR);
    mGrad.addColorStop(0, 'rgba(245, 235, 214, 0.22)');
    mGrad.addColorStop(0.45, 'rgba(74, 214, 184, 0.09)');
    mGrad.addColorStop(1, 'rgba(12, 36, 53, 0)');
    ctx.fillStyle = mGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle layered Shan-Shui ink mountain ridges along bottom horizon
    ctx.save();
    ctx.fillStyle = 'rgba(6, 18, 28, 0.56)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 60) {
      const peak =
        Math.sin(x * 0.0045 + 0.6) * h * 0.08 +
        Math.sin(x * 0.012 + 2.1) * h * 0.032 +
        Math.sin(sim.time * 0.05) * 2;
      ctx.lineTo(x, h * 0.84 - peak);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(4, 12, 20, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 50) {
      const peak =
        Math.sin(x * 0.006 + 3.4) * h * 0.065 +
        Math.cos(x * 0.014 + 0.9) * h * 0.025;
      ctx.lineTo(x, h * 0.91 - peak);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawAltar(ctx, sim) {
    const cx = ARENA.center;
    const cy = ARENA.center;

    // Outer ambient mist aura
    const aura = ctx.createRadialGradient(cx, cy, 120, cx, cy, 385);
    aura.addColorStop(0, 'rgba(20, 62, 74, 0.75)');
    aura.addColorStop(0.76, 'rgba(11, 30, 44, 0.86)');
    aura.addColorStop(0.95, 'rgba(10, 22, 34, 0.5)');
    aura.addColorStop(1, 'rgba(10, 22, 34, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 390, 0, Math.PI * 2);
    ctx.fill();

    // Carved marble-jade disc base
    const discGrad = ctx.createRadialGradient(cx, cy - 80, 30, cx, cy, ARENA.gateRadius + 18);
    discGrad.addColorStop(0, '#143343');
    discGrad.addColorStop(0.68, '#0c202e');
    discGrad.addColorStop(1, '#081520');
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, ARENA.gateRadius + 16, 0, Math.PI * 2);
    ctx.fill();

    // Subtle concentric bronze inlay rings
    ctx.strokeStyle = 'rgba(241, 199, 107, 0.34)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, ARENA.gateRadius + 14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(241, 199, 107, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, ARENA.gateRadius - 22, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle radial Bagua compass lines
    ctx.save();
    ctx.strokeStyle = 'rgba(241, 199, 107, 0.1)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < GATES.length; i++) {
      const a = GATES[i].angle;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
      ctx.lineTo(cx + Math.cos(a) * (ARENA.gateRadius - 12), cy + Math.sin(a) * (ARENA.gateRadius - 12));
      ctx.stroke();
    }
    ctx.restore();

    // Rotating subtle celestial star-ring engraving
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sim.time * 0.08);
    ctx.strokeStyle = 'rgba(74, 214, 184, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 18]);
    ctx.beginPath();
    ctx.arc(0, 0, 232, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Perfect Deflect Sweet-Spot Zone (soft visual cue for players!)
    ctx.save();
    ctx.strokeStyle = 'rgba(241, 199, 107, 0.16)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(cx, cy, ARENA.perfectDeflectMax, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Inner Sentinel orbit rail
    ctx.strokeStyle = 'rgba(150, 255, 232, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, ARENA.sentinelRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Diegetic Qi Ring around the center core
    const qiRatio = Math.min(1, sim.qi / ARENA.qiMax);
    ctx.save();
    ctx.strokeStyle = qiRatio >= 1 ? PALETTE.goldBright : PALETTE.jade;
    ctx.lineWidth = qiRatio >= 1 ? 6 + Math.sin(sim.time * 9) * 1.6 : 4;
    ctx.shadowColor = qiRatio >= 1 ? PALETTE.goldBright : PALETTE.jade;
    ctx.shadowBlur = qiRatio >= 1 ? 16 : 6;
    ctx.beginPath();
    ctx.arc(cx, cy, ARENA.coreRadius + 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * qiRatio);
    ctx.stroke();
    ctx.restore();

    // Decorative corner cardinal Hanzi engraved subtly inside the altar
    ctx.save();
    ctx.fillStyle = 'rgba(241, 199, 107, 0.2)';
    ctx.font = '700 22px "Noto Serif SC", "Songti SC", "SimSun", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    GATES.forEach((g) => {
      const gx = cx + Math.cos(g.angle) * 268;
      const gy = cy + Math.sin(g.angle) * 268;
      ctx.fillText(g.hanzi, gx, gy);
    });
    ctx.restore();
  }

  _drawTelegraphs(ctx, sim) {
    const cx = ARENA.center;
    const cy = ARENA.center;
    for (const t of sim.telegraphs) {
      const p = 1 - t.timer / t.maxTimer;
      const gx = cx + Math.cos(t.angle) * ARENA.gateRadius;
      const gy = cy + Math.sin(t.angle) * ARENA.gateRadius;
      ctx.save();
      ctx.strokeStyle = `rgba(241, 199, 107, ${0.22 + p * 0.68})`;
      ctx.lineWidth = 2 + p * 5;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Contracting warning diamond at gate
      ctx.translate(gx, gy);
      ctx.rotate(t.angle);
      ctx.fillStyle = `rgba(255, 233, 168, ${0.35 + p * 0.6})`;
      const s = 18 - p * 8;
      ctx.beginPath();
      ctx.moveTo(s, 0);
      ctx.lineTo(0, s * 0.7);
      ctx.lineTo(-s, 0);
      ctx.lineTo(0, -s * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  _drawGates(ctx, sim) {
    const cx = ARENA.center;
    const cy = ARENA.center;
    GATES.forEach((g, idx) => {
      const st = sim.gateStates[idx];
      const gx = cx + Math.cos(g.angle) * ARENA.gateRadius;
      const gy = cy + Math.sin(g.angle) * ARENA.gateRadius;

      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(g.angle + Math.PI / 2);

      // Glow when firing or sealed
      if (st.sealedTimer > 0) {
        ctx.shadowColor = PALETTE.goldBright;
        ctx.shadowBlur = 18;
      } else if (st.activeGlow > 0.05) {
        ctx.shadowColor = PALETTE.vermilion;
        ctx.shadowBlur = 18 * st.activeGlow;
      }

      // Stylized curved-eave Cloud Gate (Paifang) arch silhouette
      const baseColor = st.sealedTimer > 0 ? PALETTE.gold : st.activeGlow > 0.1 ? PALETTE.vermilion : '#294c5c';
      const trimColor = st.sealedTimer > 0 ? PALETTE.goldBright : '#d9b56c';

      // Pillars
      ctx.fillStyle = baseColor;
      ctx.fillRect(-20, -6, 6, 22);
      ctx.fillRect(14, -6, 6, 22);

      // Curved roof beam
      ctx.fillStyle = trimColor;
      ctx.beginPath();
      ctx.moveTo(-30, -8);
      ctx.quadraticCurveTo(0, -18, 30, -8);
      ctx.lineTo(25, -2);
      ctx.quadraticCurveTo(0, -10, -25, -2);
      ctx.closePath();
      ctx.fill();

      // Seal emblem when gate is sealed
      if (st.sealedTimer > 0) {
        ctx.fillStyle = PALETTE.goldBright;
        ctx.font = '700 18px "Noto Serif SC", "Songti SC", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('封', 0, 8);
      } else {
        ctx.fillStyle = 'rgba(245, 235, 214, 0.72)';
        ctx.font = '700 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(g.trigram, 0, 7);
      }

      ctx.restore();
    });
  }

  _drawCoreLantern(ctx, sim) {
    const cx = ARENA.center;
    const cy = ARENA.center;
    const pulse = 1 + Math.sin(sim.time * 4.5) * 0.05;

    ctx.save();
    ctx.translate(cx, cy);

    // Core halo glow
    const healthRatio = sim.lanterns / Math.max(1, sim.maxLanterns);
    const coreColor = healthRatio <= 0.4 ? PALETTE.vermilion : PALETTE.jade;
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 62 * pulse);
    g.addColorStop(0, healthRatio <= 0.4 ? 'rgba(255, 144, 120, 0.85)' : 'rgba(150, 255, 232, 0.85)');
    g.addColorStop(0.5, healthRatio <= 0.4 ? 'rgba(232, 86, 66, 0.25)' : 'rgba(74, 214, 184, 0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 62 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Ornate octagonal bronze lantern frame
    ctx.fillStyle = '#0e2833';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * ARENA.coreRadius;
      const py = Math.sin(a) * ARENA.coreRadius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing jade heart
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Noto Serif SC", "Songti SC", "SimSun", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sim.qi >= ARENA.qiMax ? '九' : '心', 0, 1);

    // Orbiting Jade Flame orbs representing remaining lives
    for (let i = 0; i < sim.maxLanterns; i++) {
      const a = sim.time * 0.9 + (i / sim.maxLanterns) * Math.PI * 2;
      const fx = Math.cos(a) * (ARENA.coreRadius + 32);
      const fy = Math.sin(a) * (ARENA.coreRadius + 32);
      const alive = i < sim.lanterns;
      ctx.beginPath();
      ctx.arc(fx, fy, alive ? 6.5 : 4.2, 0, Math.PI * 2);
      if (alive) {
        ctx.fillStyle = healthRatio <= 0.4 ? PALETTE.vermilionBright : PALETTE.jadeBright;
        ctx.shadowColor = coreColor;
        ctx.shadowBlur = 10;
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.shadowBlur = 0;
      }
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  _drawEntity(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.reflected) {
      ctx.shadowColor = PALETTE.goldBright;
      ctx.shadowBlur = 18;
    }

    if (e.type === 'ember') {
      const angle = Math.atan2(e.vy, e.vx);
      ctx.rotate(angle);
      // Flame tail
      const grad = ctx.createLinearGradient(-34, 0, e.radius, 0);
      grad.addColorStop(0, 'rgba(232, 86, 66, 0)');
      grad.addColorStop(1, e.color);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(0, -e.radius * 0.72);
      ctx.lineTo(0, e.radius * 0.72);
      ctx.closePath();
      ctx.fill();

      // Diamond ember body
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(e.radius + 4, 0);
      ctx.lineTo(0, -e.radius * 0.85);
      ctx.lineTo(-e.radius * 0.9, 0);
      ctx.lineTo(0, e.radius * 0.85);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = e.coreColor;
      ctx.beginPath();
      ctx.arc(2, 0, e.radius * 0.36, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'seal') {
      ctx.rotate(time * e.spin);
      // Rotating imperial bronze seal square
      const r = e.radius;
      ctx.fillStyle = e.reflected ? PALETTE.goldBright : '#2f200e';
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3.5;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.strokeRect(-r, -r, r * 2, r * 2);

      ctx.fillStyle = e.reflected ? '#2a1a05' : PALETTE.goldBright;
      ctx.font = '800 18px "Noto Serif SC", "Songti SC", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('令', 0, 1);
    } else if (e.type === 'serpent') {
      const pulse = 1 + Math.sin(time * 8 + e.wobble) * 0.08;
      ctx.scale(pulse, pulse);
      // Heavy Ink Wraith orb with jagged horns
      ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#1b1126';
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Armor ring if still at 2 HP
      if (e.hp > 1) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#f3d9ff';
      ctx.font = '800 19px "Noto Serif SC", "Songti SC", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('煞', 0, 1);
    } else if (e.type === 'talisman') {
      ctx.rotate(Math.sin(time * 5 + e.wobble) * 0.16);
      ctx.shadowColor = PALETTE.jadeBright;
      ctx.shadowBlur = 16;
      // Glowing jade paper charm banner
      ctx.fillStyle = PALETTE.parchment;
      ctx.strokeStyle = PALETTE.jade;
      ctx.lineWidth = 3;
      ctx.fillRect(-13, -21, 26, 42);
      ctx.strokeRect(-13, -21, 26, 42);

      // Red tassel
      ctx.strokeStyle = PALETTE.vermilion;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 21);
      ctx.lineTo(0, 32);
      ctx.stroke();

      ctx.fillStyle = PALETTE.jadeDeep;
      ctx.font = '800 18px "Noto Serif SC", "Songti SC", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('福', 0, 0);
    } else if (e.type === 'pearl') {
      ctx.shadowColor = e.reflected ? PALETTE.goldBright : PALETTE.azureBright;
      ctx.shadowBlur = 20;
      ctx.fillStyle = e.reflected ? PALETTE.goldBright : PALETTE.azure;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.72, time * 4, time * 4 + Math.PI * 1.4);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4, -4, e.radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawDragon(ctx, sim) {
    const d = sim.dragon;
    const segs = d.segments;

    // Draw tail-to-head serpentine body
    for (let i = segs.length - 1; i >= 1; i--) {
      const s = segs[i];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = d.hitFlash > 0 ? '#ffffff' : i % 2 === 0 ? '#2b9be6' : '#1b6aa8';
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden dorsal spine fin
      if (i % 2 === 0) {
        ctx.fillStyle = PALETTE.goldBright;
        ctx.beginPath();
        ctx.moveTo(0, -s.r);
        ctx.lineTo(6, -s.r - 10);
        ctx.lineTo(-4, -s.r - 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Dragon Head
    const head = segs[0];
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(head.angle + Math.PI / 2);
    ctx.shadowColor = d.hitFlash > 0 ? '#ffffff' : PALETTE.azureBright;
    ctx.shadowBlur = 22;

    // Golden antlers / horns
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-24, -26);
    ctx.moveTo(10, -8);
    ctx.lineTo(24, -26);
    ctx.stroke();

    // Snout & crown
    ctx.fillStyle = d.hitFlash > 0 ? '#ffffff' : PALETTE.azure;
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing imperial eyes
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(-8, -5, 4.5, 0, Math.PI * 2);
    ctx.arc(8, -5, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Whiskers
    ctx.strokeStyle = PALETTE.azureBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.quadraticCurveTo(-28, 12, -34, 24);
    ctx.moveTo(12, 8);
    ctx.quadraticCurveTo(28, 12, 34, 24);
    ctx.stroke();
    ctx.restore();

    // Dragon Heart pips displayed elegantly at top edge of altar
    const startX = ARENA.center - ((d.maxHearts - 1) * 34) * 0.5;
    for (let i = 0; i < d.maxHearts; i++) {
      const px = startX + i * 34;
      const py = 54;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      if (i < d.hearts) {
        ctx.fillStyle = PALETTE.azureBright;
        ctx.shadowColor = PALETTE.azureBright;
        ctx.shadowBlur = 12;
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
      }
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawSentinel(ctx, sim) {
    const p = sim.player;
    const cx = ARENA.center;
    const cy = ARENA.center;

    // Dash afterimages
    for (const img of p.afterimages) {
      const a = (img.life / img.maxLife) * 0.45;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(img.x, img.y);
      ctx.rotate(img.angle);
      ctx.fillStyle = PALETTE.jadeBright;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle aim cone guide
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(150, 255, 232, 0.05)';
    ctx.strokeStyle = 'rgba(150, 255, 232, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, ARENA.slashReach, p.angle - ARENA.slashArcHalf, p.angle + ARENA.slashArcHalf);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Sweeping calligraphic slash arc
    if (p.slashTimer > 0) {
      const t = 1 - p.slashTimer / ARENA.slashDuration;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 1 - t * 0.88;
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.shadowColor = PALETTE.jadeBright;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 18 * (1 - t * 0.55);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        ARENA.slashReach - 18,
        p.slashAngle - ARENA.slashArcHalf,
        p.slashAngle + ARENA.slashArcHalf
      );
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6 * (1 - t * 0.6);
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        ARENA.slashReach - 20,
        p.slashAngle - ARENA.slashArcHalf * 0.88,
        p.slashAngle + ARENA.slashArcHalf * 0.88
      );
      ctx.stroke();
      ctx.restore();
    }

    // Cloud Sentinel avatar silhouette (layered robe + conical jade hat + gold halo)
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle + Math.PI / 2);

    if (p.invulnTimer > 0) {
      ctx.shadowColor = PALETTE.jadeBright;
      ctx.shadowBlur = 20;
    }

    // Flowing celadon silk ribbons
    const sway = Math.sin(sim.time * 9) * 5;
    ctx.strokeStyle = PALETTE.jadeBright;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.quadraticCurveTo(-18 + sway, 22, -10 + sway, 34);
    ctx.moveTo(10, 4);
    ctx.quadraticCurveTo(18 + sway, 22, 10 + sway, 34);
    ctx.stroke();

    // Sentinel shoulders / cloak
    ctx.fillStyle = '#0e3a46';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 6, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pointing Jade spear/blade crest
    ctx.fillStyle = PALETTE.jadeBright;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(6, -12);
    ctx.lineTo(-6, -12);
    ctx.closePath();
    ctx.fill();

    // Iconic wide conical hat (Douli) top-down
    const hatGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 16);
    hatGrad.addColorStop(0, PALETTE.goldBright);
    hatGrad.addColorStop(0.55, '#c79b44');
    hatGrad.addColorStop(1, '#5d4217');
    ctx.fillStyle = hatGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.jade;
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
