let currentCodexTab = 'enemies';

function showHomeScreen() {
  game.isWaveActive = false;
  setBgmMode('prep');
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('tree-modal').style.display = 'none';
  document.getElementById('home-screen').style.display = 'block';

  document.getElementById('home-coin').innerText = formatNum(meta.coins);
  document.getElementById('home-best-wave').innerText = `WAVE ${meta.stats.bestWave}`;
  document.getElementById('home-best-dist').innerText = formatNum(meta.stats.bestDist);
  document.getElementById('home-best-endless').innerText = `WAVE ${meta.stats.bestEndlessWave || 1}`;
  document.getElementById('home-total-kills').innerText = formatNum(meta.stats.totalKills);
  document.getElementById('home-max-power').innerText = formatNum(meta.stats.maxPower);
}

function startGameFromHome(mode = 'normal') {
  initAudio();
  SFX.build();
  game.mode = mode;
  document.getElementById('home-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'flex';
  restartGame();
}

function returnToHome() {
  SFX.click();
  showHomeScreen();
}

function openCodexModal(tab = 'enemies') {
  initAudio();
  SFX.click();
  currentCodexTab = tab;
  renderCodexUI();
  document.getElementById('codex-modal').style.display = 'flex';
}

function closeCodexModal() {
  SFX.click();
  document.getElementById('codex-modal').style.display = 'none';
}

function switchCodexTab(tab) {
  SFX.click();
  currentCodexTab = tab;
  renderCodexUI();
}

function renderCodexUI() {
  ['enemies', 'towers', 'achieve'].forEach(t => {
    const btn = document.getElementById(`tab-${t}`);
    if (t === currentCodexTab) btn.classList.add('green');
    else btn.classList.remove('green');
  });

  const listEl = document.getElementById('codex-content');

  if (currentCodexTab === 'enemies') {
    listEl.innerHTML = ENEMY_CODEX.map(e => {
      const seen = !!meta.seenEnemies[e.sides];
      return `
        <div class="codex-card ${seen ? 'unlocked' : 'locked'}">
          <div>
            <strong style="color:${seen ? e.color : '#8d99ae'}">${seen ? e.name : `？？？ (${e.sides}頂点)`}</strong>
            <div style="font-size:0.75rem; color:#ced4da; margin-top:3px;">${seen ? e.desc : 'まだ遭遇していないエネミー'}</div>
          </div>
          <div style="font-size:0.75rem; color:${seen ? '#06d6a0' : '#8d99ae'};">${seen ? '発見済' : '未発見'}</div>
        </div>`;
    }).join('');
  } else if (currentCodexTab === 'towers') {
    listEl.innerHTML = Object.values(TOWER_TYPES).map(t => {
      const seen = !!meta.seenTowers[t.id];
      return `
        <div class="codex-card ${seen ? 'unlocked' : 'locked'}">
          <div>
            <strong style="color:${seen ? t.color : '#8d99ae'}">${seen ? `⬡ ${t.name}` : '？？？'}</strong>
            <div style="font-size:0.72rem; color:#ffd166;">${seen ? `数式: ${t.formulaText}` : ''}</div>
            <div style="font-size:0.74rem; color:#ced4da; margin-top:2px;">${seen ? `${t.desc} / ${t.synergyDesc}` : 'WAVE報酬でアンロックされるタワー'}</div>
          </div>
          <div style="font-size:0.75rem; color:${seen ? '#06d6a0' : '#8d99ae'};">${seen ? '解放済' : '未解放'}</div>
        </div>`;
    }).join('');
  } else if (currentCodexTab === 'achieve') {
    listEl.innerHTML = ACHIEVEMENTS.map(a => {
      const done = a.check(meta);
      return `
        <div class="codex-card ${done ? 'unlocked' : 'locked'}">
          <div>
            <strong style="color:${done ? '#ffd166' : '#8d99ae'}">${done ? '🏆' : '🔒'} ${a.title}</strong>
            <div style="font-size:0.75rem; color:#ced4da; margin-top:3px;">${a.desc}</div>
          </div>
          <div style="font-size:0.75rem; font-weight:bold; color:${done ? '#06d6a0' : '#8d99ae'};">${done ? '達成!' : '未達成'}</div>
        </div>`;
    }).join('');
  }
}
