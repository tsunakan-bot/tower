const DB_HOST = "tsunakan27-default-rtdb" + ".firebaseio.com";
const ONLINE_DB_URL = "https://" + DB_HOST + "/scores.json";

let currentRankTab = 'wave';
let cachedRankList = [];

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
    endless: meta.stats.bestEndlessWave || 1,
    dist: Math.floor(meta.stats.bestDist),
    power: meta.stats.maxPower,
    kills: meta.stats.totalKills,
    updatedAt: Date.now()
  };
}

async function submitOnlineScore() {
  const payload = buildSelfPayload();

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

async function fetchLeaderboard() {
  const selfRecord = buildSelfPayload();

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
  ['wave', 'endless', 'power', 'kills'].forEach(t => {
    const btn = document.getElementById(`rtab-${t}`);
    if (!btn) return;
    if (t === currentRankTab) btn.classList.add('green');
    else btn.classList.remove('green');
  });

  const sorted = [...rawList].sort((a, b) => {
    if (currentRankTab === 'endless') return (b.endless || 1) - (a.endless || 1);
    if (currentRankTab === 'power') return (b.power || 0) - (a.power || 0);
    if (currentRankTab === 'kills') return (b.kills || 0) - (a.kills || 0);
    return (b.wave - a.wave) || (b.dist - a.dist);
  });

  const myUid = getDeviceUid();
  const listEl = document.getElementById('rank-list');

  listEl.innerHTML = sorted.slice(0, 30).map((r, idx) => {
    const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `#${idx + 1}`));
    const isMe = r.uid ? (r.uid === myUid) : (r.name === (meta.playerName || '司令官'));

    let mainStatText = `到達: WAVE ${r.wave} (${formatNum(r.dist)}m)`;
    if (currentRankTab === 'endless') mainStatText = `∞ エンドレス最高: WAVE ${r.endless || 1}`;
    if (currentRankTab === 'power') mainStatText = `⚡ 最大出力パワー: ${formatNum(r.power || 0)}`;
    if (currentRankTab === 'kills') mainStatText = `👾 累計撃破数: ${formatNum(r.kills || 0)} 体`;

    return `
      <div class="codex-card ${isMe ? 'unlocked' : ''}">
        <div>
          <strong style="color:${isMe ? '#ffd166' : '#4cc9f0'}">${medal} ${r.name}</strong>
          <div style="font-size:0.75rem; color:#f4f4f8; margin-top:2px;">${mainStatText}</div>
          <div style="font-size:0.65rem; color:#8d99ae;">通常W${r.wave} / ∞W${r.endless || 1} / 出力${formatNum(r.power || 0)}</div>
        </div>
        <div style="font-size:0.72rem; font-weight:bold; color:#06d6a0;">${isMe ? 'YOU' : ''}</div>
      </div>`;
  }).join('');
}
