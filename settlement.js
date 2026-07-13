// ============================================
// settlement.js - 结算画面 / 排行榜 / 分享（DOM 覆盖层）
// ============================================

import {
  submitScore, fetchLeaderboard,
  getPlayerId, getPlayerName, setPlayerName
} from './api.js';
import { formatTime } from './utils.js';

// --- 等级评定 ---
const GRADES = [
  { min: 5000, grade: 'S', color: '#ffd700', desc: '神乎其技' },
  { min: 3000, grade: 'A', color: '#ff2d55', desc: '出类拔萃' },
  { min: 1500, grade: 'B', color: '#5ac8fa', desc: '相当不错' },
  { min: 500,  grade: 'C', color: '#4cd964', desc: '尚可一战' },
  { min: 0,    grade: 'D', color: '#888888', desc: '再接再厉' },
];

function getGrade(score) {
  for (const g of GRADES) {
    if (score >= g.min) return g;
  }
  return GRADES[GRADES.length - 1];
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function relTime(ts) {
  const diff = Math.floor(Date.now() / 1000) - ts;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return Math.floor(diff / 60) + '分钟前';
  if (diff < 86400) return Math.floor(diff / 3600) + '小时前';
  const d = new Date(ts * 1000);
  return (d.getMonth() + 1) + '/' + d.getDate();
}

export class SettlementUI {
  constructor() {
    // 缓存 DOM 引用
    this.el = document.getElementById('settlementOverlay');
    this.gradeBadge = document.getElementById('gradeBadge');
    this.gradeDesc = document.getElementById('gradeDesc');
    this.scoreEl = document.getElementById('settleScore');
    this.newRecordEl = document.getElementById('newRecord');
    this.timeEl = document.getElementById('settleTime');
    this.comboEl = document.getElementById('settleCombo');
    this.bestEl = document.getElementById('settleBest');
    this.gamesEl = document.getElementById('settleGames');
    this.nameInput = document.getElementById('playerNameInput');
    this.submitBtn = document.getElementById('submitBtn');
    this.shareBtn = document.getElementById('shareBtn');
    this.viewRankBtn = document.getElementById('viewRankBtn');
    this.restartBtn = document.getElementById('restartBtn');

    this.lbEl = document.getElementById('leaderboardOverlay');
    this.lbList = document.getElementById('lbList');
    this.lbCloseBtn = document.getElementById('lbCloseBtn');
    this.lbBackBtn = document.getElementById('lbBackBtn');

    this.toastEl = document.getElementById('toast');
    this.challengeEl = document.getElementById('challengeBanner');

    // 状态
    this.submitted = false;
    this.lastStats = null;
    this.lastRank = null;

    // 回调（由 game.js 注入）
    this.onRestart = null;

    this._bind();
    this._initName();
  }

  _initName() {
    if (this.nameInput) {
      this.nameInput.value = getPlayerName();
    }
  }

  _bind() {
    if (this.restartBtn) {
      this.restartBtn.addEventListener('click', () => {
        this.hide();
        if (this.onRestart) this.onRestart();
      });
    }
    if (this.submitBtn) {
      this.submitBtn.addEventListener('click', () => this._handleSubmit());
    }
    if (this.shareBtn) {
      this.shareBtn.addEventListener('click', () => this._handleShare());
    }
    if (this.viewRankBtn) {
      this.viewRankBtn.addEventListener('click', () => this.showLeaderboard());
    }
    if (this.lbCloseBtn) {
      this.lbCloseBtn.addEventListener('click', () => this.hideLeaderboard());
    }
    if (this.lbBackBtn) {
      this.lbBackBtn.addEventListener('click', () => this.hideLeaderboard());
    }
    // 名字输入实时保存
    if (this.nameInput) {
      this.nameInput.addEventListener('change', () => {
        const v = this.nameInput.value.trim();
        if (v) setPlayerName(v);
      });
    }
  }

  // --- 结算画面 ---
  showGameOver(stats) {
    this.lastStats = stats;
    this.submitted = false;
    this.lastRank = null;

    const g = getGrade(stats.score);
    if (this.gradeBadge) {
      this.gradeBadge.textContent = g.grade;
      this.gradeBadge.style.color = g.color;
      this.gradeBadge.style.borderColor = g.color;
      this.gradeBadge.style.boxShadow = '0 0 24px ' + g.color + '88, inset 0 0 12px ' + g.color + '44';
    }
    if (this.gradeDesc) {
      this.gradeDesc.textContent = g.desc;
      this.gradeDesc.style.color = g.color;
    }
    if (this.scoreEl) this.scoreEl.textContent = stats.score;
    if (this.timeEl) this.timeEl.textContent = formatTime(stats.time);
    if (this.comboEl) this.comboEl.textContent = stats.combo;
    if (this.bestEl) this.bestEl.textContent = stats.bestScore;
    if (this.gamesEl) this.gamesEl.textContent = stats.totalGames;

    if (this.newRecordEl) {
      this.newRecordEl.classList.toggle('hidden', !stats.isNewRecord);
    }

    // 重置提交按钮
    if (this.submitBtn) {
      this.submitBtn.disabled = false;
      this.submitBtn.textContent = '提交到排行榜';
      this.submitBtn.classList.remove('btn-done');
    }

    // 确保名字是最新的
    this._initName();

    if (this.el) this.el.classList.remove('hidden');
  }

  hide() {
    if (this.el) this.el.classList.add('hidden');
    this.hideLeaderboard();
  }

  // --- 提交分数 ---
  async _handleSubmit() {
    if (this.submitted || !this.lastStats) return;

    let name = (this.nameInput.value || '').trim();
    if (!name) name = '匿名玩家';
    setPlayerName(name);

    if (this.submitBtn) {
      this.submitBtn.disabled = true;
      this.submitBtn.textContent = '提交中…';
    }

    try {
      const res = await submitScore({
        name: name,
        score: this.lastStats.score,
        combo: this.lastStats.combo,
        time: this.lastStats.time,
        playerId: getPlayerId()
      });
      this.submitted = true;
      this.lastRank = res.rank;
      if (this.submitBtn) {
        this.submitBtn.textContent = '已提交 · 第 ' + res.rank + ' 名';
        this.submitBtn.classList.add('btn-done');
      }
      this.toast('已上榜！当前排名第 ' + res.rank + ' / 共 ' + res.total + ' 人');
      // 提交后自动展示排行榜
      this.showLeaderboard();
    } catch (e) {
      if (this.submitBtn) {
        this.submitBtn.disabled = false;
        this.submitBtn.textContent = '重试提交';
      }
      this.toast('提交失败，请稍后重试');
    }
  }

  // --- 分享 ---
  async _handleShare() {
    const name = (this.nameInput.value || '').trim() || getPlayerName();
    let url;
    try {
      url = new URL(window.location.href);
      url.searchParams.set('from', name);
      url = url.toString();
    } catch (e) {
      url = window.location.href;
    }

    const shareData = {
      title: 'Color Rush - 色彩冲击',
      text: '我在 Color Rush 拿了 ' + (this.lastStats ? this.lastStats.score : '') +
            ' 分，你能超越我吗？来挑战！',
      url: url
    };

    // 优先使用系统分享（移动端）
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        this.toast('已分享，邀请好友一起挑战吧！');
        return;
      } catch (e) {
        // 用户取消则���默；其他错误走复制兜底
        if (e && e.name === 'AbortError') return;
      }
    }

    // 兜底：复制链接到剪贴板
    try {
      await navigator.clipboard.writeText(url);
      this.toast('链接已复制！发给朋友一起挑战吧 🎮');
    } catch (e) {
      // 最终兜底：选中文本提示手动复制
      this._fallbackCopy(url);
    }
  }

  _fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      this.toast('链接已复制！发给朋友一起挑战吧 🎮');
    } catch (e) {
      this.toast('请手动复制链接：' + text);
    }
    document.body.removeChild(ta);
  }

  // --- 排行榜 ---
  async showLeaderboard() {
    if (this.lbEl) this.lbEl.classList.remove('hidden');
    if (this.lbList) this.lbList.innerHTML =
      '<div class="lb-empty">加载中…</div>';

    try {
      const data = await fetchLeaderboard(10);
      this._renderLeaderboard(data.scores || [], data.total || 0);
    } catch (e) {
      if (this.lbList) this.lbList.innerHTML =
        '<div class="lb-empty">加载失败，请稍后重试</div>';
    }
  }

  hideLeaderboard() {
    if (this.lbEl) this.lbEl.classList.add('hidden');
  }

  _renderLeaderboard(scores, total) {
    if (!this.lbList) return;
    if (!scores.length) {
      this.lbList.innerHTML =
        '<div class="lb-empty">还没有人上榜<br>成为第一个吧！</div>';
      return;
    }

    const myId = getPlayerId();
    const medals = ['🥇', '🥈', '🥉'];

    let html = '';
    let meInTop = false;
    scores.forEach((s, i) => {
      const rank = i + 1;
      const isMe = s.playerId && s.playerId === myId;
      if (isMe) meInTop = true;
      const rankDisplay = rank <= 3 ? medals[rank - 1] : rank;
      html += '<div class="lb-row' + (isMe ? ' lb-row-me' : '') + '">' +
        '<div class="lb-rank">' + rankDisplay + '</div>' +
        '<div class="lb-name">' + escapeHtml(s.name) +
          (isMe ? '<span class="lb-me-tag">你</span>' : '') + '</div>' +
        '<div class="lb-score">' + s.score + '</div>' +
        '<div class="lb-meta">' +
          '<span>连击 ' + (s.combo || 0) + '</span>' +
          '<span>' + formatTime(s.time || 0) + '</span>' +
          '<span>' + relTime(s.timestamp) + '</span>' +
        '</div>' +
      '</div>';
    });

    // 自己不在前十时，底部单独提示自己的排名
    if (!meInTop && this.lastRank && this.lastStats) {
      const myScore = this.lastStats.score || 0;
      html += '<div class="lb-row lb-row-self">' +
        '<div class="lb-rank">' + this.lastRank + '</div>' +
        '<div class="lb-name">' + escapeHtml(getPlayerName()) +
          '<span class="lb-me-tag">你</span></div>' +
        '<div class="lb-score">' + myScore + '</div>' +
        '<div class="lb-meta"><span>未进入前十</span>' +
          (total ? '<span>共 ' + total + ' 人上榜</span>' : '') + '</div>' +
      '</div>';
    }

    this.lbList.innerHTML = html;
  }

  // --- Toast ---
  toast(msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    this.toastEl.classList.add('toast-show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('toast-show');
      this.toastEl.classList.add('hidden');
    }, 2600);
  }

  // --- 挑战横幅 ---
  showChallengeBanner(fromName) {
    if (!this.challengeEl || !fromName) return;
    this.challengeEl.innerHTML =
      '<span class="challenge-text">🎮 <b>' + escapeHtml(fromName) +
      '</b> 邀请你挑战 Color Rush！来超越 TA 的分数吧</span>';
    this.challengeEl.classList.remove('hidden');
    // 6 秒后自动消失
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => {
      this.challengeEl.classList.add('hidden');
    }, 6000);
  }
}
