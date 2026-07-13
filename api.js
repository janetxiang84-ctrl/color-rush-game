// ============================================
// api.js - 排行榜 API（基于 kvdb.io 免费云存储）与玩家身份管理
// 纯前端实现，无需自建后端，数据跨设备共享
// ============================================

const KVDB_BUCKET = 'Mbv1yuFV3aaWk1herbFoDs';
const KVDB_BASE = 'https://kvdb.io/' + KVDB_BUCKET;
const SCORES_KEY = 'scores';
const MAX_STORED = 1000;          // 最多保留条数（按分数倒序）
const MAX_NAME_LEN = 12;

// --- 玩家身份 ---
// 匿名 playerId，存于 localStorage，用于在排行榜中标识"自己"
export function getPlayerId() {
  try {
    let id = localStorage.getItem('colorRushPlayerId');
    if (!id) {
      id = 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem('colorRushPlayerId', id);
    }
    return id;
  } catch (e) {
    return 'p_' + Math.random().toString(36).slice(2, 10);
  }
}

function defaultName() {
  const adj = ['闪电', '极速', '色彩', '炫光', '霓虹', '幻影', '星河', '极光'];
  const noun = ['猎手', '大师', '王者', '达人', '骑士', '先锋', '之子', '刺客'];
  return adj[Math.floor(Math.random() * adj.length)] +
         noun[Math.floor(Math.random() * noun.length)];
}

export function getPlayerName() {
  try {
    return localStorage.getItem('colorRushPlayerName') || defaultName();
  } catch (e) {
    return defaultName();
  }
}

export function setPlayerName(name) {
  try {
    localStorage.setItem('colorRushPlayerName', name);
  } catch (e) { /* ignore */ }
}

// --- kvdb.io 读写 ---
async function readScores() {
  try {
    const res = await fetch(KVDB_BASE + '/' + SCORES_KEY);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

async function writeScores(scores) {
  const res = await fetch(KVDB_BASE + '/' + SCORES_KEY, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scores)
  });
  if (!res.ok) throw new Error('写入排行榜失败: ' + res.status);
}

function makeId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

// --- 排行榜 API ---
export async function submitScore({ name, score, combo, time, playerId }) {
  // 清洗输入
  name = (name || '').trim().slice(0, MAX_NAME_LEN) || '匿名玩家';
  score = Math.max(0, Math.floor(score || 0));
  combo = Math.max(0, Math.floor(combo || 0));
  time = Math.max(0, Math.round((time || 0) * 10) / 10);

  const entry = {
    id: makeId(),
    playerId: playerId,
    name: name,
    score: score,
    combo: combo,
    time: time,
    timestamp: Math.floor(Date.now() / 1000)
  };

  // 读取现有排行榜，追加新条目
  let scores = await readScores();
  scores.push(entry);

  // 按分数倒序，保留前 MAX_STORED 条
  scores.sort((a, b) => b.score - a.score);
  scores = scores.slice(0, MAX_STORED);

  // 写回
  await writeScores(scores);

  // 计算排名
  const rank = scores.findIndex(s => s.id === entry.id) + 1;
  return { ok: true, rank: rank, total: scores.length, entry: entry };
}

export async function fetchLeaderboard(limit) {
  limit = limit || 10;
  let scores = await readScores();
  scores.sort((a, b) => b.score - a.score);
  return { scores: scores.slice(0, limit), total: scores.length };
}
