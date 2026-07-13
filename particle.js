// ============================================
// particle.js - Particle System
// ============================================

import { COLORS } from './config.js';
import {
  randomRange, randomInt, easeOutQuad,
  rgbToString, vectorFromAngle, angleBetween
} from './utils.js';

// --- Particle Class ---
// Individual particle used in explosions and effects

class Particle {
  constructor(x, y, colorRgb, options = {}) {
    this.x = x;
    this.y = y;
    this.colorRgb = colorRgb;

    const speed = options.speed || randomRange(60, 200);
    const angle = options.angle || randomRange(0, Math.PI * 2);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    this.size = options.size || randomRange(2, 6);
    this.life = options.life || randomRange(0.3, 0.7);
    this.maxLife = this.life;
    this.gravity = options.gravity || 0;
    this.friction = options.friction || 0.98;
    this.fadeRate = options.fadeRate || 1;
    this.shrink = options.shrink !== undefined ? options.shrink : true;
    this.glow = options.glow || false;
    this.type = options.type || 'circle'; // circle, spark, ring
  }

  update(dt) {
    this.vx *= this.friction;
    this.vy *= this.friction;
    this.vy += this.gravity * dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt * this.fadeRate;

    return this.life > 0;
  }

  render(ctx) {
    const progress = 1 - (this.life / this.maxLife);
    const alpha = Math.max(0, 1 - progress);
    const currentSize = this.shrink ? this.size * (1 - progress * 0.7) : this.size;

    if (currentSize <= 0 || alpha <= 0) return;

    const colorStr = rgbToString(this.colorRgb, alpha);

    if (this.glow) {
      ctx.shadowColor = colorStr;
      ctx.shadowBlur = 10;
    }

    ctx.globalAlpha = alpha;

    switch (this.type) {
      case 'spark':
        // Line spark particle
        const len = currentSize * 3;
        const angle = Math.atan2(this.vy, this.vx);
        ctx.strokeStyle = colorStr;
        ctx.lineWidth = currentSize * 0.5;
        ctx.beginPath();
        ctx.moveTo(this.x - Math.cos(angle) * len, this.y - Math.sin(angle) * len);
        ctx.lineTo(this.x + Math.cos(angle) * len, this.y + Math.sin(angle) * len);
        ctx.stroke();
        break;

      case 'ring':
        // Expanding ring
        ctx.strokeStyle = colorStr;
        ctx.lineWidth = currentSize * 0.5;
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentSize * 2 * (1 + progress), 0, Math.PI * 2);
        ctx.stroke();
        break;

      default:
        // Circle particle
        ctx.fillStyle = colorStr;
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentSize, 0, Math.PI * 2);
        ctx.fill();
        break;
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}

// --- ParticleSystem ---
// Manages collections of particles for various effects

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  // Explosion of particles from a point
  explode(x, y, colorRgb, count = 20, options = {}) {
    for (let i = 0; i < count; i++) {
      const particleOpts = {
        // Randomize speed per particle if base speed provided
        speed: options.speed ? randomRange(options.speed * 0.5, options.speed * 1.5) : randomRange(60, 200),
        life: options.life || randomRange(0.3, 0.7),
        size: options.size || randomRange(2, 6),
        gravity: options.gravity || 50,
        friction: options.friction || 0.96,
        glow: options.glow || true,
        type: options.type || 'circle'
      };
      this.particles.push(new Particle(x, y, colorRgb, particleOpts));
    }
  }

  // Spark effect - line particles
  sparkBurst(x, y, colorRgb, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = randomRange(0, Math.PI * 2);
      const speed = randomRange(100, 250);
      this.particles.push(new Particle(x, y, colorRgb, {
        angle, speed, life: randomRange(0.2, 0.4),
        size: randomRange(1, 3), friction: 0.95,
        glow: true, type: 'spark'
      }));
    }
  }

  // Ring effect - expanding circle
  ringBurst(x, y, colorRgb, count = 3) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, colorRgb, {
        speed: 0, life: 0.5 + i * 0.1,
        size: randomRange(3, 6), friction: 1,
        glow: true, type: 'ring', shrink: false
      }));
    }
  }

  // Confetti-style burst for fever mode
  confetti(x, y, count = 30) {
    const colorKeys = Object.keys(COLORS);
    for (let i = 0; i < count; i++) {
      const key = colorKeys[randomInt(0, colorKeys.length - 1)];
      const rgb = COLORS[key].rgb;
      this.particles.push(new Particle(x, y, rgb, {
        speed: randomRange(80, 300),
        life: randomRange(0.5, 1.2),
        size: randomRange(3, 8),
        gravity: 80, friction: 0.97,
        glow: true
      }));
    }
  }

  // Trail particle for player
  trailParticle(x, y, colorRgb, size) {
    this.particles.push(new Particle(x, y, colorRgb, {
      speed: 0, life: 0.4,
      size: size * 0.6, friction: 1,
      fadeRate: 2, shrink: true,
      glow: true
    }));
  }

  // Bomb explosion - big fiery burst
  bombExplosion(x, y) {
    this.explode(x, y, [255, 100, 0], 30, { speed: randomRange(100, 300), life: 0.8 });
    this.sparkBurst(x, y, [255, 200, 50], 15);
    this.ringBurst(x, y, [255, 150, 0], 4);
  }

  // Ice effect - crystalline sparkles
  iceEffect(x, y) {
    for (let i = 0; i < 15; i++) {
      this.particles.push(new Particle(x, y, [168, 216, 234], {
        speed: randomRange(20, 60),
        life: randomRange(0.8, 1.5),
        size: randomRange(2, 5),
        friction: 0.99, glow: true,
        type: 'spark'
      }));
    }
  }

  // Star effect - bright golden particles
  starEffect(x, y) {
    this.explode(x, y, [248, 231, 28], 25, {
      speed: randomRange(50, 150),
      life: randomRange(0.5, 1.0),
      glow: true
    });
    this.ringBurst(x, y, [255, 255, 255], 3);
  }

  update(dt) {
    this.particles = this.particles.filter(p => p.update(dt));
  }

  render(ctx) {
    for (const p of this.particles) {
      p.render(ctx);
    }
  }

  get count() {
    return this.particles.length;
  }

  clear() {
    this.particles = [];
  }
}
