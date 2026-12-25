// ★ 世界ランキングを有効にする場合は、Firebase Realtime DatabaseのURL（末尾に /scores.json）をここに貼り付けます
// 例: const ONLINE_DB_URL = "https://firebaseio.com";
const ONLINE_DB_URL = "";

function openLeaderboardModal() {
  initAudio();
  SFX.click();
  document.getElementById('player-name-input').value = meta.playerName || '司令官';
  document.getElementById('rank-modal').style.display = 'flex';
  fetchLeaderboard();
}

function closeLeaderboardModal() {
  SFX.click();
  document.getElementById('rank-modal').style.display = 'none';
}

function savePlayerNameAndSync() {
  SFX.upgrade();
  const val = document.getElementById('player-name-input').value.trim();
  meta.playerName = val || '司令官';
  saveMeta();
  submitOnlineScore();
}

// ハイスコアをランキングへ送信
async function submitOnlineScore() {
  const payload = {
    name: meta.playerName || '司令官',
    wave: meta.stats.bestWave,
    dist: Math.floor(meta.stats.bestDist),
    power: meta.stats.maxPower,
    updatedAt: Date.now()
  };

  if (!ONLINE_DB_URL) {
    renderLeaderboardList([payload], true);
    return;
  }

  try {
    document.getElementById('rank-status').innerText = '📡 ランキングサーバーへ送信中...';
    const userKey = encodeURIComponent(payload.name);
    const putUrl = ONLINE_DB_URL.replace('.json', `/${userKey}.json`);
    await fetch(putUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    fetchLeaderboard();
  } catch (e) {
    document.getElementById('rank-status').innerText = '⚠ 通信エラー（ローカル記録を表示中）';
    renderLeaderboardList([payload], true);
  }
}

// ランキング一覧を取得
async function fetchLeaderboard() {
  const selfRecord = {
    name: meta.playerName || '司令官',
    wave: meta.stats.bestWave,
    dist: Math.floor(meta.stats.bestDist),
    power: meta.stats.maxPower
  };

  if (!ONLINE_DB_URL) {
    document.getElementById('rank-status').innerText = '🏠 ローカル記録モード（URL設定で世界ランキング化）';
    renderLeaderboardList([selfRecord], true);
    return;
  }

  try {
    document.getElementById('rank-status').innerText = '📡 世界ランキングを取得中...';
    const res = await fetch(ONLINE_DB_URL);
    const data = await res.json();
    const list = data ? Object.values(data) : [selfRecord];
    list.sort((a, b) => (b.wave - a.wave) || (b.dist - a.dist));
    document.getElementById('rank-status').innerText = `🌐 オンライン接続中（全 ${list.length} 名参加）`;
    renderLeaderboardList(list.slice(0, 30), false);
  } catch (e) {
    document.getElementById('rank-status').innerText = '⚠ サーバー接続失敗（ローカル記録を表示中）';
    renderLeaderboardList([selfRecord], true);
  }
}

function renderLeaderboardList(records, isLocal) {
  const listEl = document.getElementById('rank-list');
  listEl.innerHTML = records.map((r, idx) => {
    const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
    const isMe = r.name === (meta.playerName || '司令官');
    return `
      <div class="codex-card ${isMe ? 'unlocked' : ''}">
        <div>
          <strong style="color:${isMe ? '#ffd166' : '#4cc9f0'}">${medal} ${r.name}</strong>
          <div style="font-size:0.74rem; color:#ced4da; margin-top:2px;">
            到達: WAVE ${r.wave} (${r.dist}m) / 最大出力: ${r.power}
          </div>
        </div>
        <div style="font-size:0.72rem; color:#06d6a0;">${isMe ? 'YOU' : ''}</div>
      </div>`;
  }).join('');
}
