// ============================================
// player.js - Player Entity
// ============================================

import {
  COLORS, COLOR_KEYS, PLAYER_RADIUS,
  PLAYER_SMOOTHING, PLAYER_INVULN_DURATION,
  PLAYER_KNOCKBACK_FORCE, TRAIL_LENGTH, TRAIL_INTERVAL
} from './config.js';
import {
  lerp, distance, randomColor, colorWithAlpha,
  vectorFromAngle, angleBetween
} from './utils.js';

// --- Player Class ---
// The glowing energy orb controlled by the player

export class Player {
  constructor(canvasWidth, canvasHeight) {
    this.x = canvasWidth / 2;
    this.y = canvasHeight / 2;
    this.radius = PLAYER_RADIUS;
    this.colorKey = randomColor();
    this.colorData = COLORS[this.colorKey];

    // Mouse tracking
    this.mouseX = this.x;
    this.mouseY = this.y;
    this.smoothing = PLAYER_SMOOTHING;

    // Lives
    this.lives = 5;
    this.maxLives = 5;
    this.alive = true;

    // Invulnerability
    this.invulnerable = false;
    this.invulnTimer = 0;
    this.invulnDuration = PLAYER_INVULN_DURATION;
    this.invulnFlashPhase = 0;

    // Star invincibility (from star orb)
    this.invincible = false;
    this.invincibleTimer = 0;

    // Knockback
    this.knockbackVx = 0;
    this.knockbackVy = 0;
    this.knockbackDecay = 0.92;

    // Trail
    this.trail = [];
    this.trailTimer = 0;
    this.trailInterval = TRAIL_INTERVAL;

    // Fever mode
    this.fever = false;
    this.feverTimer = 0;

    // Visual
    this.pulsePhase = 0;
    this.pulseSpeed = 4;
    this.targetPulseSpeed = 4;
  }

  setMousePosition(x, y) {
    this.mouseX = x;
    this.mouseY = y;
  }

  setColor(colorKey) {
    this.colorKey = colorKey;
    this.colorData = COLORS[colorKey];
  }

  changeColorRandomly() {
    const newColor = randomColor();
    this.setColor(newColor);
  }

  loseLife() {
    if (this.invincible || this.invulnerable) return false;

    this.lives--;
    if (this.lives <= 0) {
      this.alive = false;
    }

    // Start invulnerability period
    this.invulnerable = true;
    this.invulnTimer = this.invulnDuration;

    return true;
  }

  applyKnockback(fromX, fromY) {
    const angle = angleBetween(fromX, fromY, this.x, this.y);
    this.knockbackVx = Math.cos(angle) * PLAYER_KNOCKBACK_FORCE;
    this.knockbackVy = Math.sin(angle) * PLAYER_KNOCKBACK_FORCE;
  }

  enterFever(duration) {
    this.fever = true;
    this.feverTimer = duration;
    this.targetPulseSpeed = 8;
  }

  exitFever() {
    this.fever = false;
    this.feverTimer = 0;
    this.targetPulseSpeed = 4;
  }

  enterInvincibility(duration) {
    this.invincible = true;
    this.invincibleTimer = duration;
  }

  update(dt) {
    // Smooth mouse following
    this.x = lerp(this.x, this.mouseX, this.smoothing);
    this.y = lerp(this.y, this.mouseY, this.smoothing);

    // Knockback
    if (this.knockbackVx !== 0 || this.knockbackVy !== 0) {
      this.x += this.knockbackVx * dt;
      this.y += this.knockbackVy * dt;
      this.knockbackVx *= this.knockbackDecay;
      this.knockbackVy *= this.knockbackDecay;

      if (Math.abs(this.knockbackVx) < 1 && Math.abs(this.knockbackVy) < 1) {
        this.knockbackVx = 0;
        this.knockbackVy = 0;
      }
    }

    // Invulnerability timer
    if (this.invulnerable) {
      this.invulnTimer -= dt * 1000;
      this.invulnFlashPhase += 15 * dt;
      if (this.invulnTimer <= 0) {
        this.invulnerable = false;
        this.invulnFlashPhase = 0;
      }
    }

    // Star invincibility timer
    if (this.invincible) {
      this.invincibleTimer -= dt * 1000;
      if (this.invincibleTimer <= 0) {
        this.invincible = false;
      }
    }

    // Fever timer
    if (this.fever) {
      this.feverTimer -= dt * 1000;
      if (this.feverTimer <= 0) {
        this.exitFever();
      }
    }

    // Pulse animation
    this.pulseSpeed = lerp(this.pulseSpeed, this.targetPulseSpeed, 0.05);
    this.pulsePhase += this.pulseSpeed * dt;

    // Trail recording
    this.trailTimer += dt * 1000;
    if (this.trailTimer >= this.trailInterval) {
      this.trail.push({ x: this.x, y: this.y, time: 1 });
      this.trailTimer = 0;
    }

    // Trail fade
    for (const point of this.trail) {
      point.time -= dt * 2.5;
    }
    this.trail = this.trail.filter(p => p.time > 0);

    // Clamp to trail max length
    while (this.trail.length > TRAIL_LENGTH) {
      this.trail.shift();
    }
  }

  render(ctx) {
    const pulseScale = 1 + Math.sin(this.pulsePhase) * 0.06;
    const displayRadius = this.radius * pulseScale;

    // --- Render trail ---
    this.renderTrail(ctx);

    // --- Determine visibility (invulnerable flash) ---
    let visible = true;
    if (this.invulnerable) {
      visible = Math.sin(this.invulnFlashPhase) > 0;
    }

    if (!visible) return;

    // --- Fever glow ring ---
    if (this.fever) {
      ctx.globalAlpha = 0.15 + Math.sin(this.pulsePhase * 2) * 0.1;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, displayRadius + 20 + Math.sin(this.pulsePhase) * 5, 0, Math.PI * 2);
      ctx.stroke();

      // Fever color cycling outer ring
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = COLORS[COLOR_KEYS[Math.floor(this.pulsePhase / 2) % 4]].hex;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(this.x, this.y, displayRadius + 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    // --- Star invincibility shield ---
    if (this.invincible) {
      ctx.globalAlpha = 0.2 + Math.sin(this.pulsePhase * 3) * 0.1;
      ctx.strokeStyle = '#f8e71c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, displayRadius + 15, 0, Math.PI * 2);
      ctx.stroke();
    }

    // --- Main orb ---
    // Outer glow
    ctx.shadowColor = this.fever ? '#ffffff' : this.colorData.hex;
    ctx.shadowBlur = this.fever ? 40 : 25;

    // Glow aura
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = this.fever ? '#ffffff' : this.colorData.hex;
    ctx.beginPath();
    ctx.arc(this.x, this.y, displayRadius + 8, 0, Math.PI * 2);
    ctx.fill();

    // Main body
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.fever ? '#ffffff' : this.colorData.hex;
    ctx.beginPath();
    ctx.arc(this.x, this.y, displayRadius, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright core
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, displayRadius * 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Specular highlight
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.x - displayRadius * 0.2, this.y - displayRadius * 0.2, displayRadius * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  renderTrail(ctx) {
    for (let i = 0; i < this.trail.length; i++) {
      const point = this.trail[i];
      const alpha = point.time * 0.4;
      const size = this.radius * point.time * 0.5;

      ctx.globalAlpha = alpha;
      ctx.shadowColor = this.colorData.hex;
      ctx.shadowBlur = 8;
      ctx.fillStyle = this.fever ? '#ffffff' : this.colorData.hex;
      ctx.beginPath();
      ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  canCollect(orbColorKey) {
    if (this.fever) return true;       // Fever: collect everything
    if (this.invincible) return true;   // Star: invincible, doesn't lose lives
    return this.colorKey === orbColorKey;
  }
}
