// ============================================
// ui.js - UI Rendering and State Management
// ============================================

import {
  COLORS, COLOR_KEYS, PLAYER_LIVES,
  FLOATING_SCORE_DURATION
} from './config.js';
import {
  formatTime, colorWithAlpha, easeOutQuad
} from './utils.js';
import { getBestScore } from './storage.js';

// --- HUD ---
// Heads-up display showing score, combo, lives, color, time

export class HUD {
  constructor() {
    this.score = 0;
    this.displayScore = 0;
    this.lives = PLAYER_LIVES;
    this.colorKey = 'RED';
    this.elapsedTime = 0;
    this.scoreAnimScale = 1;
  }

  setScore(score) {
    this.score = score;
    this.scoreAnimScale = 1.3; // pop effect on score change
  }

  setLives(lives) {
    this.lives = lives;
  }

  setColor(colorKey) {
    this.colorKey = colorKey;
  }

  setTime(seconds) {
    this.elapsedTime = seconds;
  }

  update(dt) {
    // Smoothly animate displayed score toward actual score
    this.displayScore += (this.score - this.displayScore) * 0.1;
    this.scoreAnimScale += (1 - this.scoreAnimScale) * 0.1;
  }

  render(ctx, width, height) {
    // --- Score (top left) ---
    const scoreFontSize = Math.floor(32 * this.scoreAnimScale);
    ctx.font = `bold ${scoreFontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(Math.floor(this.displayScore).toString(), 20, 20);

    // Score label
    ctx.font = `12px 'Segoe UI', Arial, sans-serif`;
    ctx.globalAlpha = 0.5;
    ctx.fillText('SCORE', 20, 20 + scoreFontSize + 2);

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // --- Lives (top right) ---
    this.renderLives(ctx, width);

    // --- Current Color (bottom left) ---
    this.renderColorIndicator(ctx, height);

    // --- Time (bottom right) ---
    this.renderTime(ctx, width, height);
  }

  renderLives(ctx, width) {
    const startX = width - 20;
    const y = 24;
    const heartSize = 18;
    const spacing = 28;

    for (let i = 0; i < this.lives; i++) {
      const x = startX - i * spacing;
      ctx.shadowColor = '#ff2d55';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ff2d55';
      ctx.font = `${heartSize}px Arial`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('♥', x, y);
    }

    // Empty hearts for lost lives
    for (let i = this.lives; i < 5; i++) {
      const x = startX - i * spacing;
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#ff2d55';
      ctx.font = `${heartSize}px Arial`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('♥', x, y);
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  renderColorIndicator(ctx, height) {
    const colorData = COLORS[this.colorKey];
    const x = 30;
    const y = height - 50;

    // Color circle
    ctx.shadowColor = colorData.hex;
    ctx.shadowBlur = 15;
    ctx.fillStyle = colorData.hex;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.shadowBlur = 0;
    ctx.font = `11px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#888888';
    ctx.fillText(colorData.name, x + 20, y);
  }

  renderTime(ctx, width, height) {
    const x = width - 20;
    const y = height - 50;

    ctx.font = `bold 16px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(formatTime(this.elapsedTime), x, y);

    ctx.font = `11px 'Segoe UI', Arial, sans-serif`;
    ctx.globalAlpha = 0.5;
    ctx.fillText('TIME', x, y + 16);

    ctx.globalAlpha = 1;
  }
}

// --- Game Over Panel ---
// Shown when the player loses all lives

export class GameOverPanel {
  constructor() {
    this.visible = false;
    this.alpha = 0;
    this.targetAlpha = 0;
    this.score = 0;
    this.bestScore = 0;
    this.time = 0;
    this.combo = 0;
    this.isNewRecord = false;
    this.scale = 0.5;
    this.targetScale = 1;
  }

  show(score, bestScore, time, combo, isNewRecord) {
    this.visible = true;
    this.score = score;
    this.bestScore = bestScore;
    this.time = time;
    this.combo = combo;
    this.isNewRecord = isNewRecord;
    this.targetAlpha = 1;
    this.targetScale = 1;
    this.alpha = 0;
    this.scale = 0.5;
  }

  hide() {
    this.visible = false;
    this.targetAlpha = 0;
    this.targetScale = 0.5;
  }

  update(dt) {
    this.alpha += (this.targetAlpha - this.alpha) * 0.06;
    this.scale += (this.targetScale - this.scale) * 0.08;

    if (!this.visible && this.alpha < 0.01) {
      this.alpha = 0;
    }
  }

  render(ctx, width, height) {
    if (this.alpha < 0.01) return;

    const centerX = width / 2;
    const centerY = height / 2;

    // Dark overlay
    ctx.globalAlpha = this.alpha * 0.6;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    ctx.globalAlpha = this.alpha;

    // Panel
    const panelW = 320 * this.scale;
    const panelH = 260 * this.scale;
    const panelX = centerX - panelW / 2;
    const panelY = centerY - panelH / 2;

    // Panel background
    ctx.fillStyle = '#1a1a2e';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 12);
    ctx.fill();

    ctx.shadowBlur = 0;

    // Border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.globalAlpha = this.alpha * 0.3;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 12);
    ctx.stroke();

    ctx.globalAlpha = this.alpha;

    // Title
    const titleSize = Math.floor(36 * this.scale);
    ctx.font = `bold ${titleSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff2d55';
    ctx.shadowColor = '#ff2d55';
    ctx.shadowBlur = 15;
    ctx.fillText('GAME OVER', centerX, panelY + 40 * this.scale);

    ctx.shadowBlur = 0;

    // Score
    const scoreSize = Math.floor(28 * this.scale);
    ctx.font = `bold ${scoreSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.score.toString(), centerX, panelY + 85 * this.scale);

    // Details
    const detailSize = Math.floor(14 * this.scale);
    ctx.font = `${detailSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = '#888888';

    const timeStr = formatTime(this.time);
    ctx.fillText(`Time: ${timeStr}  |  Best Combo: ${this.combo}`, centerX, panelY + 110 * this.scale);

    // Best score
    ctx.fillStyle = '#ffcc00';
    ctx.fillText(`Best: ${this.bestScore}`, centerX, panelY + 135 * this.scale);

    // New record indicator
    if (this.isNewRecord) {
      ctx.fillStyle = '#ff2d55';
      ctx.font = `bold ${Math.floor(18 * this.scale)}px 'Segoe UI', Arial, sans-serif`;
      ctx.shadowColor = '#ff2d55';
      ctx.shadowBlur = 10;
      ctx.fillText('★ NEW RECORD ★', centerX, panelY + 160 * this.scale);
      ctx.shadowBlur = 0;
    }

    // Restart button
    const btnW = 180 * this.scale;
    const btnH = 44 * this.scale;
    const btnX = centerX - btnW / 2;
    const btnY = panelY + panelH - 60 * this.scale;

    ctx.fillStyle = '#ff2d55';
    ctx.shadowColor = '#ff2d55';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 8);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.font = `bold ${Math.floor(16 * this.scale)}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('RESTART (R)', centerX, btnY + btnH / 2);

    ctx.globalAlpha = 1;
  }
}

// --- Menu Screen ---
// Animated start menu

export class MenuScreen {
  constructor() {
    this.visible = true;
    this.alpha = 1;
    this.pulsePhase = 0;
    this.floatingOrbs = [];
    this.bestScore = getBestScore();

    // Create decorative floating orbs for the menu
    for (let i = 0; i < 20; i++) {
      const key = COLOR_KEYS[Math.floor(Math.random() * COLOR_KEYS.length)];
      this.floatingOrbs.push({
        x: Math.random() * 800,
        y: Math.random() * 600,
        radius: 8 + Math.random() * 16,
        color: COLORS[key],
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  show() {
    this.visible = true;
    this.alpha = 1;
    this.bestScore = getBestScore();
  }

  hide() {
    this.visible = false;
  }

  update(dt) {
    this.pulsePhase += 3 * dt;

    // Animate floating orbs
    for (const orb of this.floatingOrbs) {
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      orb.phase += 2 * dt;

      // Wrap around
      if (orb.x < -30) orb.x = 830;
      if (orb.x > 830) orb.x = -30;
      if (orb.y < -30) orb.y = 630;
      if (orb.y > 630) orb.y = -30;
    }
  }

  render(ctx, width, height) {
    if (!this.visible) return;

    // Dark background
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;

    // Floating orbs
    for (const orb of this.floatingOrbs) {
      const pulse = 1 + Math.sin(orb.phase) * 0.15;
      ctx.globalAlpha = 0.4;
      ctx.shadowColor = orb.color.hex;
      ctx.shadowBlur = 20;
      ctx.fillStyle = orb.color.hex;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Title
    const titlePulse = 1 + Math.sin(this.pulsePhase) * 0.05;
    const titleSize = Math.floor(72 * titlePulse);
    ctx.font = `bold ${titleSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#5ac8fa';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#5ac8fa';
    ctx.fillText('COLOR RUSH', width / 2, height / 2 - 80);

    ctx.shadowBlur = 0;

    // Subtitle
    const subSize = 18;
    ctx.font = `${subSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = '#888888';
    ctx.fillText('Absorb matching colors. Avoid the rest.', width / 2, height / 2 - 20);

    // Start prompt
    const promptAlpha = 0.5 + Math.sin(this.pulsePhase * 2) * 0.3;
    ctx.globalAlpha = promptAlpha;
    ctx.font = `bold 24px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Click to Start', width / 2, height / 2 + 50);
    ctx.globalAlpha = 1;

    // Controls info
    ctx.font = `13px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = '#666666';
    ctx.fillText('Mouse: Move  |  ESC: Pause  |  R: Restart', width / 2, height / 2 + 90);

    // Best score
    if (this.bestScore > 0) {
      ctx.font = `14px 'Segoe UI', Arial, sans-serif`;
      ctx.fillStyle = '#ffcc00';
      ctx.fillText(`Best Score: ${this.bestScore}`, width / 2, height / 2 + 120);
    }
  }
}

// --- Pause Overlay ---
// Shown when the game is paused

export class PauseOverlay {
  constructor() {
    this.visible = false;
    this.alpha = 0;
    this.pulsePhase = 0;
  }

  show() {
    this.visible = true;
    this.pulsePhase = 0;
  }

  hide() {
    this.visible = false;
  }

  update(dt) {
    this.pulsePhase += 2 * dt;
    if (this.visible) {
      this.alpha = Math.min(1, this.alpha + 0.05);
    } else {
      this.alpha = Math.max(0, this.alpha - 0.05);
    }
  }

  render(ctx, width, height) {
    if (this.alpha < 0.01) return;

    // Dark overlay
    ctx.globalAlpha = this.alpha * 0.5;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    ctx.globalAlpha = this.alpha;

    // PAUSED text
    const pulse = 1 + Math.sin(this.pulsePhase) * 0.05;
    const fontSize = Math.floor(56 * pulse);
    ctx.font = `bold ${fontSize}px 'Segoe UI', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#5ac8fa';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#5ac8fa';
    ctx.fillText('PAUSED', width / 2, height / 2);

    ctx.shadowBlur = 0;

    // Resume hint
    ctx.font = `16px 'Segoe UI', Arial, sans-serif`;
    ctx.fillStyle = '#888888';
    ctx.fillText('Press ESC to Resume', width / 2, height / 2 + 40);

    ctx.globalAlpha = 1;
  }
}
