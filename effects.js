// ============================================
// effects.js - Screen Effects (Shake, Flash, Zoom)
// ============================================

import {
  SCREEN_SHAKE_INTENSITY, SCREEN_SHAKE_DURATION,
  SCREEN_FLASH_DURATION, COLORS
} from './config.js';

// --- Screen Shake ---
// Shakes the canvas offset for impact feedback

export class ScreenShake {
  constructor() {
    this.intensity = 0;
    this.duration = 0;
    this.timer = 0;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  trigger(intensity = SCREEN_SHAKE_INTENSITY, duration = SCREEN_SHAKE_DURATION) {
    this.intensity = intensity;
    this.duration = duration;
    this.timer = duration;
  }

  update(dt) {
    if (this.timer > 0) {
      this.timer -= dt * 1000;
      const progress = this.timer / this.duration;
      const magnitude = this.intensity * progress;
      this.offsetX = (Math.random() * 2 - 1) * magnitude;
      this.offsetY = (Math.random() * 2 - 1) * magnitude;
    } else {
      this.offsetX = 0;
      this.offsetY = 0;
    }
  }

  getOffset() {
    return { x: this.offsetX, y: this.offsetY };
  }

  isActive() {
    return this.timer > 0;
  }
}

// --- Screen Flash ---
// Full-screen color flash for feedback

export class ScreenFlash {
  constructor() {
    this.color = null;
    this.alpha = 0;
    this.timer = 0;
    this.duration = SCREEN_FLASH_DURATION;
  }

  trigger(color, duration = SCREEN_FLASH_DURATION) {
    this.color = color;
    this.duration = duration;
    this.timer = duration;
    this.alpha = 0.3;
  }

  update(dt) {
    if (this.timer > 0) {
      this.timer -= dt * 1000;
      const progress = this.timer / this.duration;
      this.alpha = 0.3 * progress;
    } else {
      this.alpha = 0;
    }
  }

  render(ctx, width, height) {
    if (this.alpha <= 0) return;

    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }

  isActive() {
    return this.timer > 0;
  }
}

// --- Camera Zoom ---
// Slight zoom effect for fever mode

export class CameraZoom {
  constructor() {
    this.targetScale = 1;
    this.currentScale = 1;
    this.smoothing = 0.02;
  }

  setZoom(scale) {
    this.targetScale = scale;
  }

  reset() {
    this.targetScale = 1;
  }

  update(dt) {
    this.currentScale += (this.targetScale - this.currentScale) * this.smoothing;
  }

  getScale() {
    return this.currentScale;
  }

  applyTransform(ctx, centerX, centerY) {
    const scale = this.currentScale;
    if (scale !== 1) {
      ctx.translate(centerX, centerY);
      ctx.scale(scale, scale);
      ctx.translate(-centerX, -centerY);
    }
  }
}

// --- Floating Score ---
// Score numbers that float upward when collecting orbs

export class FloatingScore {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.timer = 1; // seconds
    this.duration = 1;
    this.scale = 0;
    this.targetScale = 1;
    this.scaleSmoothing = 0.15;
  }

  update(dt) {
    this.timer -= dt;
    this.y -= 80 * dt; // rise speed
    this.scale += (this.targetScale - this.scale) * this.scaleSmoothing;

    // After a moment, shrink
    if (this.timer < 0.3) {
      this.targetScale = 0;
    }

    return this.timer > 0;
  }

  render(ctx) {
    if (this.scale <= 0.01) return;

    const alpha = Math.min(1, this.timer / 0.3);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 15;

    const fontSize = Math.floor(24 * this.scale);
    ctx.font = `bold ${fontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.color;
    ctx.fillText(this.text, this.x, this.y);

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}

// --- Combo Display ---
// Large animated combo text

export class ComboDisplay {
  constructor() {
    this.combo = 0;
    this.multiplier = 1;
    this.displayCombo = 0;
    this.displayMultiplier = 1;
    this.scale = 1;
    this.targetScale = 1;
    this.flashTimer = 0;
    this.active = false;
  }

  setCombo(combo, multiplier) {
    if (combo > this.combo) {
      this.targetScale = 1.8; // pop effect
      this.flashTimer = 0.2;
    }
    this.combo = combo;
    this.multiplier = multiplier;
    this.active = combo > 0;
  }

  reset() {
    this.combo = 0;
    this.multiplier = 1;
    this.active = false;
    this.targetScale = 1;
    this.scale = 1;
  }

  update(dt) {
    this.scale += (this.targetScale - this.scale) * 0.12;
    this.targetScale += (1 - this.targetScale) * 0.08;

    this.flashTimer -= dt;

    // Smoothly update displayed values
    this.displayCombo = Math.floor(this.combo);
    this.displayMultiplier = this.multiplier;
  }

  render(ctx, centerX) {
    if (!this.active) return;

    const alpha = this.flashTimer > 0 ? 1 : 0.9;
    const baseFontSize = 48;
    const fontSize = Math.floor(baseFontSize * this.scale);

    ctx.globalAlpha = alpha;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = this.flashTimer > 0 ? 30 : 15;

    // Combo count
    ctx.font = `bold ${fontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const yBase = 70;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`x${this.displayMultiplier}`, centerX, yBase);

    // Combo count below
    const comboFontSize = Math.floor(28 * this.scale);
    ctx.font = `bold ${comboFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = this.flashTimer > 0 ? '#ffcc00' : '#cccccc';
    ctx.fillText(`${this.displayCombo} COMBO`, centerX, yBase + fontSize * 0.6);

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}

// --- Fever Indicator ---
// Shows when fever mode is active

export class FeverIndicator {
  constructor() {
    this.active = false;
    this.timer = 0;
    this.duration = 0;
    this.pulsePhase = 0;
  }

  activate(duration) {
    this.active = true;
    this.duration = duration;
    this.timer = duration;
    this.pulsePhase = 0;
  }

  deactivate() {
    this.active = false;
  }

  update(dt) {
    if (this.active) {
      this.timer -= dt * 1000;
      this.pulsePhase += 6 * dt;
      if (this.timer <= 0) {
        this.deactivate();
      }
    }
  }

  render(ctx, width) {
    if (!this.active) return;

    const progress = this.timer / this.duration;
    const pulse = Math.sin(this.pulsePhase) * 0.5 + 0.5;
    const alpha = 0.3 + pulse * 0.2;

    // FEVER text
    ctx.globalAlpha = alpha + 0.5;
    ctx.shadowColor = '#ff2d55';
    ctx.shadowBlur = 30;

    const fontSize = Math.floor(64 + pulse * 10);
    ctx.font = `bold ${fontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff2d55';
    ctx.fillText('FEVER!', width / 2, 140);

    // Timer bar
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#ff2d55';
    const barWidth = 200;
    const barHeight = 4;
    const barX = width / 2 - barWidth / 2;
    const barY = 170;
    ctx.fillRect(barX, barY, barWidth * progress, barHeight);

    // Bar background
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
}

// --- Ice Overlay ---
// Blue tint overlay when ice effect is active

export class IceOverlay {
  constructor() {
    this.active = false;
    this.timer = 0;
    this.alpha = 0;
  }

  activate(duration) {
    this.active = true;
    this.timer = duration;
  }

  deactivate() {
    this.active = false;
  }

  update(dt) {
    if (this.active) {
      this.timer -= dt * 1000;
      this.alpha = Math.min(0.08, this.alpha + 0.002);
      if (this.timer <= 0) {
        this.deactivate();
      }
    } else {
      this.alpha = Math.max(0, this.alpha - 0.004);
    }
  }

  render(ctx, width, height) {
    if (this.alpha <= 0) return;

    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = '#a8d8ea';
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }
}
