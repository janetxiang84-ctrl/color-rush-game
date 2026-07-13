// ============================================
// orb.js - Orb Entity Classes
// ============================================

import {
  COLORS, COLOR_KEYS, SPECIAL_TYPES,
  ORB_RADIUS_MIN, ORB_RADIUS_MAX,
  ORB_SPEED_MIN, ORB_SPEED_MAX,
  ORB_SPAWN_ANIM_DURATION, ORB_GLOW_RADIUS,
  RAINBOW_CHANCE, BOMB_CHANCE, ICE_CHANCE,
  GOLD_CHANCE, STAR_CHANCE, BOMB_DESTROY_RADIUS
} from './config.js';
import {
  randomRange, randomInt, randomColor,
  easeOutElastic, easeOutQuad,
  hexToRgb, rgbToString, colorWithAlpha
} from './utils.js';

// --- Regular Orb ---
// Standard colored orb that the player can collect

export class Orb {
  constructor(x, y, colorKey) {
    this.x = x;
    this.y = y;
    this.colorKey = colorKey; // RED, BLUE, GREEN, YELLOW
    this.colorData = COLORS[colorKey];
    this.radius = randomRange(ORB_RADIUS_MIN, ORB_RADIUS_MAX);
    this.baseRadius = this.radius;

    // Random drift velocity
    const speed = randomRange(ORB_SPEED_MIN, ORB_SPEED_MAX);
    const angle = randomRange(0, Math.PI * 2);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    // Spawn animation
    this.spawnTime = 0;
    this.spawnAnimDuration = ORB_SPAWN_ANIM_DURATION;
    this.spawning = true;

    // Visual state
    this.pulsePhase = randomRange(0, Math.PI * 2);
    this.pulseSpeed = randomRange(1.5, 3);
    this.alive = true;
    this.opacity = 1;

    // Slight wobble direction change timer
    this.wobbleTimer = randomRange(2, 5);
    this.wobbleAngle = randomRange(-0.5, 0.5);
  }

  update(dt, slowFactor = 1) {
    const effectiveDt = dt * slowFactor;

    // Spawn animation
    if (this.spawning) {
      this.spawnTime += dt * 1000; // use real dt for animation timing
      const progress = Math.min(1, this.spawnTime / this.spawnAnimDuration);
      this.radius = this.baseRadius * easeOutElastic(progress);
      if (progress >= 1) {
        this.spawning = false;
        this.radius = this.baseRadius;
      }
    }

    // Pulse effect
    this.pulsePhase += this.pulseSpeed * effectiveDt;

    // Wobble - slight direction change over time
    this.wobbleTimer -= effectiveDt;
    if (this.wobbleTimer <= 0) {
      this.wobbleAngle = randomRange(-0.3, 0.3);
      this.wobbleTimer = randomRange(2, 5);
    }

    // Apply wobble to velocity
    const currentAngle = Math.atan2(this.vy, this.vx);
    const newAngle = currentAngle + this.wobbleAngle * effectiveDt;
    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    this.vx = Math.cos(newAngle) * speed;
    this.vy = Math.sin(newAngle) * speed;

    // Move
    this.x += this.vx * effectiveDt;
    this.y += this.vy * effectiveDt;
  }

  wrapBounds(width, height) {
    const margin = 50;
    if (this.x < -margin) this.x = width + margin;
    if (this.x > width + margin) this.x = -margin;
    if (this.y < -margin) this.y = height + margin;
    if (this.y > height + margin) this.y = -margin;
  }

  render(ctx) {
    const pulseScale = 1 + Math.sin(this.pulsePhase) * 0.08;
    const displayRadius = this.radius * pulseScale;
    const alpha = this.spawning ? Math.min(1, this.spawnTime / (this.spawnAnimDuration * 0.3)) : this.opacity;

    // Outer glow
    ctx.shadowColor = this.colorData.hex;
    ctx.shadowBlur = ORB_GLOW_RADIUS;

    // Main circle
    ctx.globalAlpha = alpha * 0.3;
    ctx.fillStyle = this.colorData.hex;
    ctx.beginPath();
    ctx.arc(this.x, this.y, displayRadius + 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.colorData.hex;
    ctx.beginPath();
    ctx.arc(this.x, this.y, displayRadius, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright core
    ctx.globalAlpha = alpha * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, displayRadius * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}

// --- Special Orb ---
// Rainbow, Bomb, Ice, Gold, Star

export class SpecialOrb {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type; // RAINBOW, BOMB, ICE, GOLD, STAR
    this.typeData = SPECIAL_TYPES[type];
    this.radius = type === 'GOLD' ? 22 : type === 'BOMB' ? 18 : 16;
    this.baseRadius = this.radius;

    const speed = randomRange(ORB_SPEED_MIN * 0.7, ORB_SPEED_MAX * 0.7);
    const angle = randomRange(0, Math.PI * 2);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    // Spawn animation
    this.spawnTime = 0;
    this.spawnAnimDuration = ORB_SPAWN_ANIM_DURATION;
    this.spawning = true;

    // Visual
    this.pulsePhase = randomRange(0, Math.PI * 2);
    this.pulseSpeed = 3;
    this.colorPhase = 0;
    this.alive = true;
    this.opacity = 1;

    // Wobble
    this.wobbleTimer = randomRange(2, 4);
    this.wobbleAngle = randomRange(-0.4, 0.4);
  }

  update(dt, slowFactor = 1) {
    const effectiveDt = dt * slowFactor;

    if (this.spawning) {
      this.spawnTime += dt * 1000;
      const progress = Math.min(1, this.spawnTime / this.spawnAnimDuration);
      this.radius = this.baseRadius * easeOutElastic(progress);
      if (progress >= 1) {
        this.spawning = false;
        this.radius = this.baseRadius;
      }
    }

    this.pulsePhase += this.pulseSpeed * effectiveDt;
    this.colorPhase += 2 * effectiveDt;

    this.wobbleTimer -= effectiveDt;
    if (this.wobbleTimer <= 0) {
      this.wobbleAngle = randomRange(-0.3, 0.3);
      this.wobbleTimer = randomRange(2, 4);
    }

    const currentAngle = Math.atan2(this.vy, this.vx);
    const newAngle = currentAngle + this.wobbleAngle * effectiveDt;
    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    this.vx = Math.cos(newAngle) * speed;
    this.vy = Math.sin(newAngle) * speed;

    this.x += this.vx * effectiveDt;
    this.y += this.vy * effectiveDt;
  }

  wrapBounds(width, height) {
    const margin = 50;
    if (this.x < -margin) this.x = width + margin;
    if (this.x > width + margin) this.x = -margin;
    if (this.y < -margin) this.y = height + margin;
    if (this.y > height + margin) this.y = -margin;
  }

  getCurrentColor() {
    // Cycle through glow colors for rainbow effect
    const colors = this.typeData.glowColors;
    const idx = Math.floor(this.colorPhase) % colors.length;
    return colors[idx];
  }

  render(ctx) {
    const pulseScale = 1 + Math.sin(this.pulsePhase) * 0.12;
    const displayRadius = this.radius * pulseScale;
    const alpha = this.spawning ? Math.min(1, this.spawnTime / (this.spawnAnimDuration * 0.3)) : this.opacity;
    const currentColor = this.getCurrentColor();

    // Outer glow
    ctx.shadowColor = currentColor;
    ctx.shadowBlur = ORB_GLOW_RADIUS + 10;

    // Glow ring
    ctx.globalAlpha = alpha * 0.25;
    ctx.strokeStyle = currentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, displayRadius + 8, 0, Math.PI * 2);
    ctx.stroke();

    // Main circle
    ctx.globalAlpha = alpha * 0.4;
    ctx.fillStyle = currentColor;
    ctx.beginPath();
    ctx.arc(this.x, this.y, displayRadius + 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.typeData.hex;
    ctx.beginPath();
    ctx.arc(this.x, this.y, displayRadius, 0, Math.PI * 2);
    ctx.fill();

    // Type icon rendering
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.floor(displayRadius * 0.8)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const icon = this.getIcon();
    ctx.fillText(icon, this.x, this.y);

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  getIcon() {
    switch (this.type) {
      case 'RAINBOW': return '◆';
      case 'BOMB':    return '✦';
      case 'ICE':     return '❋';
      case 'GOLD':    return '$';
      case 'STAR':    return '★';
      default:        return '?';
    }
  }
}

// --- Orb Spawner ---
// Manages spawning of regular and special orbs

export class OrbSpawner {
  constructor() {
    this.spawnAccumulator = 0;
    this.currentSpawnRate = 2; // orbs per second
    this.elapsedMinutes = 0;
  }

  // Determine spawn rate based on elapsed time
  updateSpawnRate(elapsedSeconds) {
    this.elapsedMinutes = elapsedSeconds / 60;
    this.currentSpawnRate = Math.min(
      8,
      2 + this.elapsedMinutes * 0.5
    );
  }

  // Should we spawn this frame?
  shouldSpawn(dt) {
    this.spawnAccumulator += this.currentSpawnRate * dt;
    const spawns = Math.floor(this.spawnAccumulator);
    this.spawnAccumulator -= spawns;
    return spawns;
  }

  // Create a new orb at a safe position
  createOrb(canvasWidth, canvasHeight, playerX, playerY) {
    const safeDistance = 150;
    let x, y;

    // Try to find safe position
    for (let i = 0; i < 10; i++) {
      x = randomRange(30, canvasWidth - 30);
      y = randomRange(30, canvasHeight - 30);
      const dist = Math.sqrt((x - playerX) ** 2 + (y - playerY) ** 2);
      if (dist > safeDistance) break;
    }

    // Determine if this should be a special orb
    const roll = Math.random();
    let cumulative = 0;

    cumulative += RAINBOW_CHANCE;
    if (roll < cumulative) return new SpecialOrb(x, y, 'RAINBOW');

    cumulative += BOMB_CHANCE;
    if (roll < cumulative) return new SpecialOrb(x, y, 'BOMB');

    cumulative += ICE_CHANCE;
    if (roll < cumulative) return new SpecialOrb(x, y, 'ICE');

    cumulative += GOLD_CHANCE;
    if (roll < cumulative) return new SpecialOrb(x, y, 'GOLD');

    cumulative += STAR_CHANCE;
    if (roll < cumulative) return new SpecialOrb(x, y, 'STAR');

    // Regular orb
    const colorKey = randomColor();
    return new Orb(x, y, colorKey);
  }
}
