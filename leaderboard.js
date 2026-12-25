const DB_HOST = "tsunakan27-default-rtdb" + ".firebaseio.com";
const ONLINE_DB_URL = "https://" + DB_HOST + "/scores.json";

let currentRankTab = 'wave'; // 'wave' | 'power' | 'kills'
let cachedRankList = [];

// 端末ごとの固有IDを取得・生成（同名プレイヤーの上書き防止）
function getDeviceUid() {
  if (!meta.deviceUid) {
    meta.deviceUid = 'uid_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
    saveMeta();
  }
  return meta.deviceUid;
}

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

function switchRankTab(tab) {
  SFX.click();
  currentRankTab = tab;
  renderLeaderboardList(cachedRankList);
}

function savePlayerNameAndSync() {
  SFX.upgrade();
  const val = document.getElementById('player-name-input').value.trim();
  meta.playerName = val || '司令官';
  saveMeta();
  submitOnlineScore();
}

function buildSelfPayload() {
  return {
    uid: getDeviceUid(),
    name: meta.playerName || '司令官',
    wave: meta.stats.bestWave,
    dist: Math.floor(meta.stats.bestDist),
    power: meta.stats.maxPower,
    kills: meta.stats.totalKills,
    updatedAt: Date.now()
  };
}

// ハイスコアを固有IDキーでランキングへ送信
async function submitOnlineScore() {
  const payload = buildSelfPayload();

  if (!ONLINE_DB_URL) {
    cachedRankList = [payload];
    renderLeaderboardList(cachedRankList);
    return;
  }

  try {
    const statusEl = document.getElementById('rank-status');
    if (statusEl) statusEl.innerText = '📡 ランキングサーバーへ送信中...';

    const putUrl = ONLINE_DB_URL.replace('.json', `/${payload.uid}.json`);
    await fetch(putUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    fetchLeaderboard();
  } catch (e) {
    const statusEl = document.getElementById('rank-status');
    if (statusEl) statusEl.innerText = '⚠ 通信エラー（ローカル記録を表示中）';
    cachedRankList = [payload];
    renderLeaderboardList(cachedRankList);
  }
}

// ランキング一覧を取得
async function fetchLeaderboard() {
  const selfRecord = buildSelfPayload();

  if (!ONLINE_DB_URL) {
    document.getElementById('rank-status').innerText = '🏠 ローカル記録モード';
    cachedRankList = [selfRecord];
    renderLeaderboardList(cachedRankList);
    return;
  }

  try {
    document.getElementById('rank-status').innerText = '📡 世界ランキングを取得中...';
    const res = await fetch(ONLINE_DB_URL);
    const data = await res.json();
    const list = data ? Object.values(data) : [selfRecord];
    cachedRankList = list;
    document.getElementById('rank-status').innerText = `🌐 オンライン接続中（全 ${list.length} 名参加）`;
    renderLeaderboardList(cachedRankList);
  } catch (e) {
    document.getElementById('rank-status').innerText = '⚠ サーバー接続失敗（ローカル記録を表示中）';
    cachedRankList = [selfRecord];
    renderLeaderboardList(cachedRankList);
  }
}

function renderLeaderboardList(rawList) {
  // タブのハイライト更新
  ['wave', 'power', 'kills'].forEach(t => {
    const btn = document.getElementById(`rtab-${t}`);
    if (!btn) return;
    if (t === currentRankTab) btn.classList.add('green');
    else btn.classList.remove('green');
  });

  // 選択中の部門で並び替え
  const sorted = [...rawList].sort((a, b) => {
    if (currentRankTab === 'power') return (b.power || 0) - (a.power || 0);
    if (currentRankTab === 'kills') return (b.kills || 0) - (a.kills || 0);
    return (b.wave - a.wave) || (b.dist - a.dist);
  });

  const myUid = getDeviceUid();
  const listEl = document.getElementById('rank-list');

  listEl.innerHTML = sorted.slice(0, 30).map((r, idx) => {
    const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
    // 固有ID一致（または旧データとの互換で名前一致）なら自分と判定
    const isMe = r.uid ? (r.uid === myUid) : (r.name === (meta.playerName || '司令官'));

    let mainStatText = `到達: WAVE ${r.wave} (${r.dist}m)`;
    if (currentRankTab === 'power') mainStatText = `⚡ 最大出力パワー: ${(r.power || 0).toLocaleString()}`;
    if (currentRankTab === 'kills') mainStatText = `👾 累計撃破数: ${(r.kills || 0).toLocaleString()} 体`;

    return `
      <div class="codex-card ${isMe ? 'unlocked' : ''}">
        <div>
          <strong style="color:${isMe ? '#ffd166' : '#4cc9f0'}">${medal} ${r.name}</strong>
          <div style="font-size:0.75rem; color:#f4f4f8; margin-top:2px;">${mainStatText}</div>
          <div style="font-size:0.65rem; color:#8d99ae;">WAVE ${r.wave} / 出力 ${(r.power || 0).toLocaleString()} / 撃破 ${r.kills || 0}</div>
        </div>
        <div style="font-size:0.72rem; font-weight:bold; color:#06d6a0;">${isMe ? 'YOU' : ''}</div>
      </div>`;
  }).join('');
}
