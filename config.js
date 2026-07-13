// ============================================
// config.js - Game Configuration Constants
// ============================================

export const COLORS = {
  RED:    { hex: '#ff2d55', rgb: [255, 45, 85],   name: 'Red' },
  BLUE:   { hex: '#5ac8fa', rgb: [90, 200, 250],   name: 'Blue' },
  GREEN:  { hex: '#4cd964', rgb: [76, 217, 100],   name: 'Green' },
  YELLOW: { hex: '#ffcc00', rgb: [255, 204, 0],    name: 'Yellow' }
};

export const COLOR_KEYS = Object.keys(COLORS);

export const SPECIAL_TYPES = {
  RAINBOW: { hex: '#c7c7c7', name: 'Rainbow', glowColors: ['#ff2d55','#5ac8fa','#4cd964','#ffcc00'] },
  BOMB:    { hex: '#ff6600', name: 'Bomb',    glowColors: ['#ff6600','#ff3300'] },
  ICE:     { hex: '#a8d8ea', name: 'Ice',     glowColors: ['#a8d8ea','#e0f7fa'] },
  GOLD:    { hex: '#ffd700', name: 'Gold',    glowColors: ['#ffd700','#ffaa00'] },
  STAR:    { hex: '#f8e71c', name: 'Star',    glowColors: ['#f8e71c','#ffffff'] }
};

// Player settings
export const PLAYER_RADIUS = 24;
export const PLAYER_LIVES = 5;
export const PLAYER_SMOOTHING = 0.08;      // lerp factor for mouse follow
export const PLAYER_INVULN_DURATION = 2000; // ms
export const PLAYER_KNOCKBACK_FORCE = 200;  // pixels/second
export const TRAIL_LENGTH = 20;
export const TRAIL_INTERVAL = 16;           // ms between trail points

// Orb settings
export const ORB_RADIUS_MIN = 12;
export const ORB_RADIUS_MAX = 20;
export const ORB_SPEED_MIN = 30;
export const ORB_SPEED_MAX = 80;
export const ORB_SPAWN_ANIM_DURATION = 400; // ms
export const ORB_GLOW_RADIUS = 30;          // extra glow beyond radius

// Spawn settings
export const BASE_SPAWN_RATE = 2.0;         // orbs per second at start
export const SPAWN_RATE_INCREASE_PER_MIN = 0.5; // increase per minute
export const MAX_SPAWN_RATE = 8;            // cap spawn rate
export const MAX_ORBS = 350;
export const SPAWN_SAFE_DISTANCE = 150;     // minimum distance from player

// Special orb spawn chances (probability per orb spawn)
export const RAINBOW_CHANCE = 0.03;
export const BOMB_CHANCE    = 0.02;
export const ICE_CHANCE     = 0.02;
export const GOLD_CHANCE    = 0.015;
export const STAR_CHANCE    = 0.01;

// Score settings
export const BASE_SCORE_PER_ORB = 10;
export const GOLD_SCORE_BONUS = 100;
export const BOMB_DESTROY_RADIUS = 120;

// Combo system
export const COMBO_TIMEOUT = 1000;          // ms before combo resets
export const COMBO_MULTIPLIER_THRESHOLDS = [
  { minCombo: 0,  multiplier: 1 },
  { minCombo: 5,  multiplier: 2 },
  { minCombo: 10, multiplier: 4 },
  { minCombo: 20, multiplier: 8 },
  { minCombo: 40, multiplier: 16 }
];

// Fever mode
export const FEVER_COMBO_THRESHOLD = 20;
export const FEVER_DURATION = 10000;        // ms
export const FEVER_SCORE_MULTIPLIER = 2;

// Special orb durations
export const ICE_SLOW_FACTOR = 0.3;         // speed multiplier during ice
export const ICE_DURATION = 5000;           // ms
export const STAR_INVINCIBLE_DURATION = 8000;// ms

// Visual effects
export const SCREEN_SHAKE_INTENSITY = 8;
export const SCREEN_SHAKE_DURATION = 300;   // ms
export const SCREEN_FLASH_DURATION = 150;    // ms
export const PARTICLE_COUNT_EXPLOSION = 20;
export const PARTICLE_COUNT_TRAIL = 3;
export const FLOATING_SCORE_DURATION = 1000; // ms
export const FLOATING_SCORE_RISE_SPEED = 80; // pixels/second

// Canvas & rendering
export const BG_COLOR = '#0a0a1a';
export const BG_GRID_COLOR = '#1a1a2e';
export const GRID_SIZE = 40;
export const GLOW_BLUR = 20;

// Particle settings
export const PARTICLE_LIFE = 0.6;           // seconds
export const PARTICLE_SPEED_MIN = 60;
export const PARTICLE_SPEED_MAX = 200;
export const PARTICLE_SIZE_MIN = 2;
export const PARTICLE_SIZE_MAX = 6;

// Audio settings (Web Audio API)
export const AUDIO_ENABLED = true;
