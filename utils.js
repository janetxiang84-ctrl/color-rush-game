// ============================================
// utils.js - Utility Functions
// ============================================

import { COLORS, COLOR_KEYS } from './config.js';

// --- Math Utilities ---

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export function randomInt(min, max) {
  return Math.floor(randomRange(min, max + 1));
}

export function randomColor() {
  const key = COLOR_KEYS[randomInt(0, COLOR_KEYS.length - 1)];
  return key;
}

export function distance(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function angleBetween(x1, y1, x2, y2) {
  return Math.atan2(y2 - y1, x2 - x1);
}

export function normalizeAngle(angle) {
  while (angle > Math.PI) angle -= 2 * Math.PI;
  while (angle < -Math.PI) angle += 2 * Math.PI;
  return angle;
}

// --- Easing Functions ---

export function easeOutQuad(t) {
  return t * (2 - t);
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function easeInQuad(t) {
  return t * t;
}

export function easeOutElastic(t) {
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1;
}

export function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

// --- Color Utilities ---

export function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return [0, 0, 0];
  return [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ];
}

export function rgbToString(rgb, alpha = 1) {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
}

export function colorWithAlpha(colorObj, alpha) {
  return rgbToString(colorObj.rgb, alpha);
}

// --- Collision Detection ---

export function circleCollision(x1, y1, r1, x2, y2, r2) {
  const dist = distance(x1, y1, x2, y2);
  return dist < r1 + r2;
}

// --- Vector Utilities ---

export function vectorFromAngle(angle, magnitude) {
  return {
    x: Math.cos(angle) * magnitude,
    y: Math.sin(angle) * magnitude
  };
}

export function vectorLength(vx, vy) {
  return Math.sqrt(vx * vx + vy * vy);
}

export function vectorNormalize(vx, vy) {
  const len = vectorLength(vx, vy);
  if (len === 0) return { x: 0, y: 0 };
  return { x: vx / len, y: vy / len };
}

// --- Spawn Position ---

export function randomSpawnPosition(canvasWidth, canvasHeight, playerX, playerY, safeDistance) {
  // Try up to 10 times to find a position away from the player
  for (let i = 0; i < 10; i++) {
    const x = randomRange(50, canvasWidth - 50);
    const y = randomRange(50, canvasHeight - 50);
    if (distance(x, y, playerX, playerY) > safeDistance) {
      return { x, y };
    }
  }
  // Fallback: just pick a random spot
  return {
    x: randomRange(50, canvasWidth - 50),
    y: randomRange(50, canvasHeight - 50)
  };
}

// --- DPI Scaling ---

export function getCanvasScale(canvas) {
  const dpr = window.devicePixelRatio || 1;
  return dpr;
}

export function resizeCanvas(canvas, ctx) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;

  ctx.scale(dpr, dpr);

  // Return logical dimensions for game logic
  return {
    width: rect.width,
    height: rect.height,
    dpr: dpr
  };
}

// --- Timing ---

export function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// --- Combo multiplier lookup ---

export function getComboMultiplier(comboCount, thresholds) {
  let multiplier = 1;
  for (const entry of thresholds) {
    if (comboCount >= entry.minCombo) {
      multiplier = entry.multiplier;
    }
  }
  return multiplier;
}
