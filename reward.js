function showWaveReward() {
  SFX.clear();
  const modal = document.getElementById('reward-modal');
  const list = document.getElementById('reward-list');
  const choices = [];

  // 通常モードWAVE20クリア時の特別ボーナス
  if (game.mode === 'normal' && game.wave === 20) {
    meta.coins += 500;
    saveMeta();
    submitOnlineScore();
    list.innerHTML = `
      <div class="reward-card" style="border-color:#ffd166;">
        <div style="color:#ffd166; font-weight:bold; font-size:1.1rem;">🎉 通常防衛戦 WAVE 20 完全制覇！</div>
        <div style="font-size:0.85rem; margin:8px 0;">制覇ボーナス +500G 獲得！<br>このまま「∞ エンドレス」へ突入するか選択できます。</div>
        <div style="display:flex; gap:8px; margin-top:10px;">
          <button class="pixel-btn yellow" style="flex:1;" onclick="continueAsEndless()">∞ エンドレス続行</button>
          <button class="pixel-btn green" style="flex:1;" onclick="returnToHome()">🏠 ホームへ帰還</button>
        </div>
      </div>`;
    modal.style.display = 'flex';
    return;
  }

  const lockedTowers = Object.keys(TOWER_TYPES).filter(id => !game.unlockedTowers.includes(id));
  if (lockedTowers.length > 0) {
    const tId = lockedTowers[Math.floor(Math.random() * lockedTowers.length)];
    const t = TOWER_TYPES[tId];
    choices.push({ kind: 'tower', id: tId, title: `新タワー: ${t.name}`, desc: `${t.desc} / ${t.synergyDesc}`, color: t.color });
  }
  while (choices.length < 3) {
    const b = BLOCK_MASTER[Math.floor(Math.random() * BLOCK_MASTER.length)];
    choices.push({ kind: 'block', block: { ...b }, title: `ブロック: [ ${b.name} ]`, desc: b.desc, color: '#ffd166' });
  }

  list.innerHTML = choices.map((c, i) => `
    <div class="reward-card" onclick="selectReward(${i})">
      <div style="color:${c.color}; font-weight:bold;">${c.title}</div>
      <div style="font-size:0.78rem; color:#adb5bd; margin-top:4px;">${c.desc}</div>
    </div>
  `).join('');

  window._currentRewards = choices;
  modal.style.display = 'flex';
}

function continueAsEndless() {
  SFX.upgrade();
  game.mode = 'endless';
  document.getElementById('reward-modal').style.display = 'none';
  game.wave++;
  prepareNextWaveInfo();
  updateUI();
  if (game.autoWave) startNextWave();
}

function selectReward(idx) {
  SFX.build();
  const choice = window._currentRewards[idx];
  if (choice.kind === 'tower') game.unlockedTowers.push(choice.id);
  else game.inventory.push(choice.block);
  document.getElementById('reward-modal').style.display = 'none';

  const coinLv = getSkillLv('coin1');
  if (coinLv > 0) game.hp = Math.min(game.maxHp, game.hp + coinLv * 10);
  game.wave++;
  prepareNextWaveInfo();
  updateUI();

  if (game.autoWave) {
    setTimeout(() => {
      if (!game.isWaveActive && document.getElementById('game-screen').style.display !== 'none') {
        startNextWave();
      }
    }, 350);
  }
}
