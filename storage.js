// ============================================
// storage.js - LocalStorage Wrapper
// ============================================

const STORAGE_KEY = 'colorRush';

const DEFAULT_DATA = {
  bestScore: 0,
  totalGames: 0,
  bestCombo: 0,
  bestTime: 0,
  achievements: {}
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_DATA, ...parsed };
    }
  } catch (e) {
    console.warn('Storage load error:', e);
  }
  return { ...DEFAULT_DATA };
}

function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Storage save error:', e);
  }
}

let data = loadData();

export function getBestScore() {
  return data.bestScore;
}

export function setBestScore(score) {
  if (score > data.bestScore) {
    data.bestScore = score;
    saveData(data);
    return true; // new record!
  }
  return false;
}

export function getTotalGames() {
  return data.totalGames;
}

export function incrementGames() {
  data.totalGames++;
  saveData(data);
}

export function getBestCombo() {
  return data.bestCombo;
}

export function setBestCombo(combo) {
  if (combo > data.bestCombo) {
    data.bestCombo = combo;
    saveData(data);
  }
}

export function getBestTime() {
  return data.bestTime;
}

export function setBestTime(seconds) {
  if (seconds > data.bestTime) {
    data.bestTime = seconds;
    saveData(data);
  }
}

export function getAllStats() {
  return { ...data };
}
