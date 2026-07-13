// ============================================
// main.js - Entry Point & Initialization
// ============================================

import { Game } from './game.js';

// --- roundRect polyfill for older browsers ---
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, radii) {
    const r = typeof radii === 'number' ? radii : (Array.isArray(radii) ? radii[0] : 0);
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.arcTo(x + w, y, x + w, y + r, r);
    this.lineTo(x + w, y + h - r);
    this.arcTo(x + w, y + h, x + w - r, y + h, r);
    this.lineTo(x + r, y + h);
    this.arcTo(x, y + h, x, y + h - r, r);
    this.lineTo(x, y + r);
    this.arcTo(x, y, x + r, y, r);
    this.closePath();
  };
}

// --- Canvas Setup ---
const canvas = document.getElementById('gameCanvas');
const game = new Game(canvas);

// --- Initialize ---
game.init();

// --- 挑战横幅（来自分享链接的 ?from= 参数）---
try {
  const params = new URLSearchParams(window.location.search);
  const from = params.get('from');
  if (from) {
    game.settlement.showChallengeBanner(from);
  }
} catch (e) { /* ignore */ }

// --- Event Handlers ---
// Mouse movement
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  game.handleMouseMove(x, y);
});

// Touch movement (for potential mobile support)
canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const touch = e.touches[0];
  const x = touch.clientX - rect.left;
  const y = touch.clientY - rect.top;
  game.handleMouseMove(x, y);
}, { passive: false });

// Click to start
canvas.addEventListener('click', () => {
  game.handleClick();
});

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const touch = e.touches[0];
  const x = touch.clientX - rect.left;
  const y = touch.clientY - rect.top;
  game.handleMouseMove(x, y);
  game.handleClick();
}, { passive: false });

// Keyboard
document.addEventListener('keydown', (e) => {
  game.handleKeyDown(e.key);
});

// Resize
window.addEventListener('resize', () => {
  game.resize();
});

// Fullscreen change
document.addEventListener('fullscreenchange', () => {
  // Small delay to let the layout settle
  setTimeout(() => game.resize(), 100);
});

// --- Prevent context menu on canvas ---
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// --- Game Loop ---
function gameLoop(timestamp) {
  game.loop(timestamp);
  requestAnimationFrame(gameLoop);
}

// --- Start ---
requestAnimationFrame(gameLoop);

// --- Expose for debugging (optional) ---
window.game = game;
