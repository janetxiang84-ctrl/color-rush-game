// ============================================
// game.js - Core Game Engine
// ============================================

import {
  COLORS, COLOR_KEYS, PLAYER_RADIUS, PLAYER_LIVES,
  BASE_SPAWN_RATE, MAX_ORBS, COMBO_TIMEOUT,
  FEVER_COMBO_THRESHOLD, FEVER_DURATION, FEVER_SCORE_MULTIPLIER,
  ICE_SLOW_FACTOR, ICE_DURATION, STAR_INVINCIBLE_DURATION,
  BASE_SCORE_PER_ORB, GOLD_SCORE_BONUS, BOMB_DESTROY_RADIUS,
  BG_COLOR, BG_GRID_COLOR, GRID_SIZE,
  COMBO_MULTIPLIER_THRESHOLDS
} from './config.js';
import {
  distance, circleCollision, getComboMultiplier,
  randomRange, randomColor
} from './utils.js';
import { Player } from './player.js';
import { Orb, SpecialOrb, OrbSpawner } from './orb.js';
import { ParticleSystem } from './particle.js';
import {
  ScreenShake, ScreenFlash, CameraZoom,
  FloatingScore, ComboDisplay, FeverIndicator,
  IceOverlay
} from './effects.js';
import { HUD, MenuScreen, PauseOverlay } from './ui.js';
import { SettlementUI } from './settlement.js';
import {
  initAudio, playCollect, playComboUp, playFeverEnter,
  playMiss, playSpecialCollect, playGameOver, playMenuSelect
} from './audio.js';
import {
  getBestScore, setBestScore, getTotalGames, incrementGames,
  getBestCombo, setBestCombo, getBestTime, setBestTime
} from './storage.js';

// --- Game States ---
const STATE = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameover'
};

// --- Game Class ---
// The main game engine that orchestrates everything

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = STATE.MENU;
    this.lastTime = 0;
    this.accumulator = 0;

    // Game dimensions (logical, not physical)
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    // Core systems
    this.player = null;
    this.orbs = [];
    this.specialOrbs = [];
    this.spawner = new OrbSpawner();
    this.particles = new ParticleSystem();

    // Effects
    this.screenShake = new ScreenShake();
    this.screenFlash = new ScreenFlash();
    this.cameraZoom = new CameraZoom();
    this.floatingScores = [];
    this.comboDisplay = new ComboDisplay();
    this.feverIndicator = new FeverIndicator();
    this.iceOverlay = new IceOverlay();

    // UI
    this.hud = new HUD();
    this.settlement = new SettlementUI();
    this.menuScreen = new MenuScreen();
    this.pauseOverlay = new PauseOverlay();

    // Game stats
    this.score = 0;
    this.elapsedTime = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.bestComboThisGame = 0;

    // Slow factor (ice effect)
    this.slowFactor = 1;
    this.slowTimer = 0;

    // Background animation
    this.bgPhase = 0;

    // Input
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseOnCanvas = false;

    // FPS counter
    this.fps = 0;
    this.frameCount = 0;
    this.fpsTimer = 0;
  }

  // --- Initialization ---
  init() {
    this.resize();
    this.mouseX = this.width / 2;
    this.mouseY = this.height / 2;
    initAudio();

    // 结算画面"再来一局"回调
    this.settlement.onRestart = () => this.restartGame();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();

    // Reset transform before resizing to prevent compounding scale
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);

    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);

    this.width = rect.width;
    this.height = rect.height;
    this.dpr = dpr;

    // Update HUD dimensions awareness
    if (this.player) {
      this.player.mouseX = this.width / 2;
      this.player.mouseY = this.height / 2;
    }
  }

  // --- Game State Transitions ---
  startGame() {
    this.state = STATE.PLAYING;
    this.menuScreen.hide();
    this.settlement.hide();
    this.pauseOverlay.hide();

    // Reset all game state
    this.player = new Player(this.width, this.height);
    this.orbs = [];
    this.specialOrbs = [];
    this.particles.clear();
    this.floatingScores = [];
    this.score = 0;
    this.elapsedTime = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.bestComboThisGame = 0;
    this.slowFactor = 1;
    this.slowTimer = 0;
    this.spawner = new OrbSpawner();

    // Reset effects
    this.screenShake = new ScreenShake();
    this.screenFlash = new ScreenFlash();
    this.cameraZoom = new CameraZoom();
    this.comboDisplay = new ComboDisplay();
    this.comboDisplay.reset();
    this.feverIndicator = new FeverIndicator();
    this.iceOverlay = new IceOverlay();

    // Set player mouse position
    this.player.setMousePosition(this.mouseX, this.mouseY);

    // Sync HUD
    this.hud.setScore(0);
    this.hud.setLives(PLAYER_LIVES);
    this.hud.setColor(this.player.colorKey);
    this.hud.setTime(0);

    playMenuSelect();
  }

  pauseGame() {
    if (this.state === STATE.PLAYING) {
      this.state = STATE.PAUSED;
      this.pauseOverlay.show();
    }
  }

  resumeGame() {
    if (this.state === STATE.PAUSED) {
      this.state = STATE.PLAYING;
      this.pauseOverlay.hide();
      this.lastTime = performance.now(); // prevent dt spike
    }
  }

  gameOver() {
    this.state = STATE.GAME_OVER;

    // Calculate stats
    const isNewRecord = setBestScore(this.score);
    setBestCombo(this.bestComboThisGame);
    setBestTime(this.elapsedTime);
    incrementGames();

    // 显示结算画面
    this.settlement.showGameOver({
      score: this.score,
      bestScore: getBestScore(),
      time: this.elapsedTime,
      combo: this.bestComboThisGame,
      totalGames: getTotalGames(),
      isNewRecord: isNewRecord
    });

    playGameOver();
  }

  restartGame() {
    this.startGame();
  }

  // --- Input Handling ---
  handleMouseMove(x, y) {
    this.mouseX = x;
    this.mouseY = y;
    if (this.player && this.state === STATE.PLAYING) {
      this.player.setMousePosition(x, y);
    }
  }

  handleClick() {
    if (this.state === STATE.MENU) {
      this.startGame();
    }
    // 游戏结束后由结算画面按钮控制重启，点击画布不再自动重开
  }

  handleKeyDown(key) {
    switch (key) {
      case 'Escape':
        if (this.state === STATE.PLAYING) this.pauseGame();
        else if (this.state === STATE.PAUSED) this.resumeGame();
        break;
      case 'r':
      case 'R':
        if (this.state === STATE.PLAYING || this.state === STATE.GAME_OVER) {
          this.restartGame();
        }
        break;
      case 'f':
      case 'F':
        this.toggleFullscreen();
        break;
    }
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  // --- Main Loop ---
  loop(timestamp) {
    if (this.lastTime === 0) {
      this.lastTime = timestamp;
    }

    const rawDt = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;

    // Clamp dt to prevent huge jumps (e.g., after pause)
    const dt = Math.min(rawDt, 0.05);

    // FPS counting
    this.frameCount++;
    this.fpsTimer += rawDt;
    if (this.fpsTimer >= 1) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.fpsTimer = 0;
    }

    // Update and render based on state
    if (this.state === STATE.PLAYING) {
      this.update(dt);
    }

    // Menu and pause still need visual updates
    if (this.state === STATE.MENU) {
      this.menuScreen.update(dt);
    }
    if (this.state === STATE.PAUSED) {
      this.pauseOverlay.update(dt);
    }

    this.render();
  }

  // --- Update Phase ---
  update(dt) {
    // Elapsed time
    this.elapsedTime += dt;

    // Slow factor (ice effect)
    if (this.slowFactor < 1) {
      this.slowTimer -= dt * 1000;
      if (this.slowTimer <= 0) {
        this.slowFactor = 1;
        this.iceOverlay.deactivate();
      }
    }

    // Check if fever naturally ended (player exited fever but camera hasn't reset)
    if (!this.player.fever && this.cameraZoom.targetScale > 1) {
      this.cameraZoom.reset();
      this.feverIndicator.deactivate();
    }

    // Update spawn rate
    this.spawner.updateSpawnRate(this.elapsedTime);

    // Spawn new orbs
    const spawnCount = this.spawner.shouldSpawn(dt);
    for (let i = 0; i < spawnCount; i++) {
      if (this.orbs.length + this.specialOrbs.length < MAX_ORBS) {
        const newOrb = this.spawner.createOrb(
          this.width, this.height,
          this.player.x, this.player.y
        );
        if (newOrb instanceof SpecialOrb) {
          this.specialOrbs.push(newOrb);
        } else {
          this.orbs.push(newOrb);
        }
      }
    }

    // Update player
    this.player.update(dt);

    // Update orbs
    for (const orb of this.orbs) {
      orb.update(dt, this.slowFactor);
      orb.wrapBounds(this.width, this.height);
    }

    for (const orb of this.specialOrbs) {
      orb.update(dt, this.slowFactor);
      orb.wrapBounds(this.width, this.height);
    }

    // Combo timer
    if (this.combo > 0) {
      this.comboTimer -= dt * 1000;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
        this.multiplier = 1;
        this.comboDisplay.reset();
      }
    }

    // Check collisions - Regular orbs
    this.checkOrbCollisions();

    // Check collisions - Special orbs
    this.checkSpecialOrbCollisions();

    // Update effects
    this.screenShake.update(dt);
    this.screenFlash.update(dt);
    this.cameraZoom.update(dt);
    this.iceOverlay.update(dt);
    this.feverIndicator.update(dt);
    this.comboDisplay.update(dt);
    this.particles.update(dt);

    // Update floating scores
    this.floatingScores = this.floatingScores.filter(fs => fs.update(dt));

    // Update HUD
    this.hud.setScore(this.score);
    this.hud.setLives(this.player.lives);
    this.hud.setColor(this.player.colorKey);
    this.hud.setTime(this.elapsedTime);
    this.hud.update(dt);

    // Background animation
    this.bgPhase += 0.3 * dt;

    // Check for game over
    if (!this.player.alive) {
      this.gameOver();
    }
  }

  // --- Collision Detection ---
  checkOrbCollisions() {
    const px = this.player.x;
    const py = this.player.y;
    const pr = this.player.radius;

    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      if (!orb.alive || orb.spawning) continue;

      const dist = distance(px, py, orb.x, orb.y);
      const collisionDist = pr + orb.radius;

      if (dist < collisionDist) {
        if (this.player.canCollect(orb.colorKey)) {
          // Successful collection!
          this.collectOrb(orb, i);
        } else {
          // Wrong color!
          this.missOrb(orb, i);
        }
      }
    }
  }

  checkSpecialOrbCollisions() {
    const px = this.player.x;
    const py = this.player.y;
    const pr = this.player.radius;

    for (let i = this.specialOrbs.length - 1; i >= 0; i--) {
      const orb = this.specialOrbs[i];
      if (!orb.alive || orb.spawning) continue;

      const dist = distance(px, py, orb.x, orb.y);
      const collisionDist = pr + orb.radius;

      if (dist < collisionDist) {
        this.collectSpecialOrb(orb, i);
      }
    }
  }

  // --- Collection Logic ---
  collectOrb(orb, index) {
    // Remove orb
    this.orbs.splice(index, 1);

    // Combo
    this.combo++;
    this.comboTimer = COMBO_TIMEOUT;
    if (this.combo > this.bestComboThisGame) {
      this.bestComboThisGame = this.combo;
    }

    // Multiplier
    this.multiplier = getComboMultiplier(this.combo, COMBO_MULTIPLIER_THRESHOLDS);

    // Score calculation
    let baseScore = BASE_SCORE_PER_ORB;
    let finalScore = baseScore * this.multiplier;
    if (this.player.fever) {
      finalScore *= FEVER_SCORE_MULTIPLIER;
    }

    this.score += finalScore;

    // Combo display
    this.comboDisplay.setCombo(this.combo, this.multiplier);

    // Effects
    this.particles.explode(orb.x, orb.y, COLORS[orb.colorKey].rgb, 20, { glow: true });
    this.particles.sparkBurst(orb.x, orb.y, COLORS[orb.colorKey].rgb, 8);
    this.screenFlash.trigger(COLORS[orb.colorKey].hex, 100);

    // Floating score
    this.floatingScores.push(new FloatingScore(
      orb.x, orb.y,
      `+${finalScore}`,
      COLORS[orb.colorKey].hex
    ));

    // Audio
    playCollect();

    // Check combo milestones
    if (this.combo % 5 === 0 && this.combo > 0) {
      playComboUp();
    }

    // Check fever threshold
    if (this.combo >= FEVER_COMBO_THRESHOLD && !this.player.fever) {
      this.enterFever();
    }
  }

  missOrb(orb, index) {
    // Remove orb
    this.orbs.splice(index, 1);

    // Lose life
    const lostLife = this.player.loseLife();

    if (lostLife) {
      // Reset combo
      this.combo = 0;
      this.comboTimer = 0;
      this.multiplier = 1;
      this.comboDisplay.reset();

      // Exit fever if active
      if (this.player.fever) {
        this.player.exitFever();
        this.feverIndicator.deactivate();
        this.cameraZoom.reset();
      }

      // Effects
      this.screenShake.trigger(8, 300);
      this.screenFlash.trigger('#ff2d55', 200);
      this.player.applyKnockback(orb.x, orb.y);
      this.particles.explode(orb.x, orb.y, [255, 45, 85], 15);

      // Audio
      playMiss();
    }
  }

  collectSpecialOrb(orb, index) {
    this.specialOrbs.splice(index, 1);

    playSpecialCollect(orb.type);

    switch (orb.type) {
      case 'RAINBOW':
        this.handleRainbowOrb(orb);
        break;
      case 'BOMB':
        this.handleBombOrb(orb);
        break;
      case 'ICE':
        this.handleIceOrb(orb);
        break;
      case 'GOLD':
        this.handleGoldOrb(orb);
        break;
      case 'STAR':
        this.handleStarOrb(orb);
        break;
    }
  }

  handleRainbowOrb(orb) {
    this.player.changeColorRandomly();
    this.hud.setColor(this.player.colorKey);

    // Visual effects
    this.particles.confetti(orb.x, orb.y, 25);
    this.screenFlash.trigger('#ffffff', 150);

    // Floating notification
    this.floatingScores.push(new FloatingScore(
      orb.x, orb.y,
      `→ ${COLORS[this.player.colorKey].name}`,
      '#ffffff'
    ));
  }

  handleBombOrb(orb) {
    // Destroy nearby orbs
    const destroyedCount = this.destroyOrbsInRadius(orb.x, orb.y, BOMB_DESTROY_RADIUS);

    // Score bonus for destroyed orbs
    this.score += destroyedCount * 5;

    // Effects
    this.particles.bombExplosion(orb.x, orb.y);
    this.screenShake.trigger(12, 400);
    this.screenFlash.trigger('#ff6600', 200);

    this.floatingScores.push(new FloatingScore(
      orb.x, orb.y,
      `BOOM! ${destroyedCount}`,
      '#ff6600'
    ));
  }

  handleIceOrb(orb) {
    this.slowFactor = ICE_SLOW_FACTOR;
    this.slowTimer = ICE_DURATION;

    // Effects
    this.particles.iceEffect(orb.x, orb.y);
    this.iceOverlay.activate(ICE_DURATION);

    this.floatingScores.push(new FloatingScore(
      orb.x, orb.y,
      '❋ FREEZE',
      '#a8d8ea'
    ));
  }

  handleGoldOrb(orb) {
    const bonus = GOLD_SCORE_BONUS * this.multiplier;
    this.score += bonus;

    // Effects
    this.particles.explode(orb.x, orb.y, [255, 215, 0], 30, {
      speed: randomRange(80, 250),
      glow: true
    });
    this.screenFlash.trigger('#ffd700', 150);

    this.floatingScores.push(new FloatingScore(
      orb.x, orb.y,
      `+${bonus}`,
      '#ffd700'
    ));
  }

  handleStarOrb(orb) {
    this.player.enterInvincibility(STAR_INVINCIBLE_DURATION);

    // Effects
    this.particles.starEffect(orb.x, orb.y);
    this.screenFlash.trigger('#f8e71c', 150);

    this.floatingScores.push(new FloatingScore(
      orb.x, orb.y,
      '★ INVINCIBLE',
      '#f8e71c'
    ));
  }

  enterFever() {
    this.player.enterFever(FEVER_DURATION);
    this.feverIndicator.activate(FEVER_DURATION);
    this.cameraZoom.setZoom(1.05);

    playFeverEnter();

    // Big visual burst
    this.particles.confetti(this.player.x, this.player.y, 50);
    this.screenFlash.trigger('#ffffff', 300);
  }

  destroyOrbsInRadius(x, y, radius) {
    let count = 0;

    // Destroy regular orbs
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      const dist = distance(x, y, orb.x, orb.y);
      if (dist < radius) {
        this.particles.explode(orb.x, orb.y, COLORS[orb.colorKey].rgb, 8);
        this.orbs.splice(i, 1);
        count++;
      }
    }

    // Destroy special orbs (except other bombs)
    for (let i = this.specialOrbs.length - 1; i >= 0; i--) {
      const orb = this.specialOrbs[i];
      if (orb.type === 'BOMB') continue;
      const dist = distance(x, y, orb.x, orb.y);
      if (dist < radius) {
        this.particles.explode(orb.x, orb.y, [255, 200, 50], 10);
        this.specialOrbs.splice(i, 1);
        count++;
      }
    }

    return count;
  }

  // --- Render Phase ---
  render() {
    const ctx = this.ctx;
    const width = this.width;
    const height = this.height;

    // Clear canvas (use physical dimensions)
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();

    // Background
    this.renderBackground(ctx, width, height);

    // Apply camera zoom
    this.cameraZoom.applyTransform(ctx, width / 2, height / 2);

    // Apply screen shake offset
    const shakeOffset = this.screenShake.getOffset();
    if (shakeOffset.x !== 0 || shakeOffset.y !== 0) {
      ctx.translate(shakeOffset.x, shakeOffset.y);
    }

    // --- Game content (only during gameplay or game over) ---
    if (this.state === STATE.PLAYING || this.state === STATE.GAME_OVER) {
      // Render orbs
      for (const orb of this.orbs) {
        orb.render(ctx);
      }

      for (const orb of this.specialOrbs) {
        orb.render(ctx);
      }

      // Render particles
      this.particles.render(ctx);

      // Render player
      if (this.player) {
        this.player.render(ctx);
      }

      // Render floating scores
      for (const fs of this.floatingScores) {
        fs.render(ctx);
      }

      // Fever indicator
      this.feverIndicator.render(ctx, width);

      // Combo display
      this.comboDisplay.render(ctx, width / 2);

      // Ice overlay
      this.iceOverlay.render(ctx, width, height);

      // Screen flash
      this.screenFlash.render(ctx, width, height);

      // HUD
      this.hud.render(ctx, width, height);

      // Custom cursor (crosshair at mouse position)
      this.renderCursor(ctx);
    }

    // Reset transforms
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // --- Overlays ---
    if (this.state === STATE.MENU) {
      this.menuScreen.render(ctx, width, height);
    }

    if (this.state === STATE.PAUSED) {
      this.pauseOverlay.render(ctx, width, height);
    }

    // 结算画面由 DOM 覆盖层（SettlementUI）呈现，无需在此绘制
  }

  // --- Background Rendering ---
  renderBackground(ctx, width, height) {
    // Dark base
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, width, height);

    // Animated grid lines
    const phaseOffset = this.bgPhase * 10;
    ctx.strokeStyle = BG_GRID_COLOR;
    ctx.lineWidth = 0.5;
    ctx.globalAlpha = 0.3;

    for (let x = (phaseOffset % GRID_SIZE); x < width; x += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    for (let y = (phaseOffset % GRID_SIZE); y < height; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;

    // Subtle radial vignette
    const gradient = ctx.createRadialGradient(
      width / 2, height / 2, height * 0.3,
      width / 2, height / 2, height * 0.8
    );
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  // --- Custom Cursor ---
  renderCursor(ctx) {
    // Draw a subtle crosshair at the mouse position
    const x = this.mouseX;
    const y = this.mouseY;
    const size = 8;

    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;

    // Horizontal lines
    ctx.beginPath();
    ctx.moveTo(x - size, y);
    ctx.lineTo(x - 3, y);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + size, y);
    ctx.stroke();

    // Vertical lines
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x, y - 3);
    ctx.moveTo(x, y + 3);
    ctx.lineTo(x, y + size);
    ctx.stroke();

    ctx.globalAlpha = 1;
  }
}
