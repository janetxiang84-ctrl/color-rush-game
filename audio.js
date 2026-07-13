// ============================================
// audio.js - Web Audio API Sound Effects
// ============================================

import { AUDIO_ENABLED } from './config.js';

let audioCtx = null;

function ensureContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// --- Sound generators ---

function playTone(frequency, duration, type = 'sine', volume = 0.15, detune = 0) {
  if (!AUDIO_ENABLED) return;
  try {
    const ctx = ensureContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.value = frequency;
    osc.detune.value = detune;

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    // Silently fail - audio is non-critical
  }
}

function playNoise(duration, volume = 0.1) {
  if (!AUDIO_ENABLED) return;
  try {
    const ctx = ensureContext();
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();

    source.buffer = buffer;

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    source.connect(gain);
    gain.connect(ctx.destination);

    source.start(ctx.currentTime);
  } catch (e) {
    // Silently fail
  }
}

// --- Public sound effects ---

export function initAudio() {
  ensureContext();
}

export function playCollect() {
  // Bright ascending tone
  playTone(600, 0.08, 'sine', 0.12);
  playTone(800, 0.08, 'sine', 0.08, 10);
}

export function playComboUp() {
  // Musical ascending chime
  playTone(523, 0.1, 'sine', 0.1);
  setTimeout(() => playTone(659, 0.1, 'sine', 0.1), 50);
  setTimeout(() => playTone(784, 0.1, 'sine', 0.08), 100);
}

export function playFeverEnter() {
  // Dramatic ascending sweep
  playTone(400, 0.3, 'sawtooth', 0.08);
  setTimeout(() => playTone(600, 0.3, 'sawtooth', 0.08), 100);
  setTimeout(() => playTone(800, 0.3, 'sawtooth', 0.06), 200);
  setTimeout(() => playTone(1000, 0.4, 'sine', 0.1), 300);
}

export function playMiss() {
  // Low buzzy tone
  playTone(150, 0.3, 'square', 0.12);
  playNoise(0.15, 0.08);
}

export function playSpecialCollect(type) {
  switch (type) {
    case 'RAINBOW':
      // Colorful sweep
      playTone(440, 0.15, 'sine', 0.1);
      playTone(550, 0.15, 'sine', 0.08, 5);
      playTone(660, 0.15, 'sine', 0.06, 10);
      break;
    case 'BOMB':
      // Explosion sound
      playNoise(0.3, 0.15);
      playTone(80, 0.4, 'sawtooth', 0.1);
      break;
    case 'ICE':
      // Crystalline chime
      playTone(1200, 0.2, 'sine', 0.08);
      playTone(1500, 0.15, 'triangle', 0.06);
      break;
    case 'GOLD':
      // Rich tone
      playTone(800, 0.15, 'sine', 0.12);
      playTone(1000, 0.15, 'sine', 0.1);
      playTone(1200, 0.2, 'sine', 0.08);
      break;
    case 'STAR':
      // Bright sparkle
      playTone(1000, 0.1, 'sine', 0.1);
      playTone(1400, 0.1, 'triangle', 0.08);
      playTone(1800, 0.15, 'sine', 0.06);
      break;
  }
}

export function playGameOver() {
  // Descending sad tone
  playTone(400, 0.3, 'sine', 0.12);
  setTimeout(() => playTone(300, 0.3, 'sine', 0.1), 200);
  setTimeout(() => playTone(200, 0.5, 'sine', 0.08), 400);
  playNoise(0.5, 0.06);
}

export function playMenuSelect() {
  playTone(500, 0.08, 'sine', 0.1);
  playTone(700, 0.08, 'sine', 0.08);
}
