function buildTower(typeId) {
  if (game.selectedSocket === null) return;
  game.sockets[game.selectedSocket].towerType = typeId;
  updateUI();
}

function removeTower() {
  if (game.selectedSocket === null) return;
  const s = game.sockets[game.selectedSocket];
  s.towerType = null;
  s.slots = [null, null, null];
  updateUI();
}

function equipBlock(invIdx) {
  if (game.selectedSocket === null) return;
  const s = game.sockets[game.selectedSocket];
  if (!s.towerType) return;

  game.sockets.forEach(sock => {
    const found = sock.slots.indexOf(invIdx);
    if (found !== -1) sock.slots[found] = null;
  });

  const emptyIdx = s.slots.indexOf(null);
  if (emptyIdx !== -1) s.slots[emptyIdx] = invIdx;
  else s.slots[0] = invIdx;
  updateUI();
}

function unequipSlot(slotIdx) {
  if (game.selectedSocket === null) return;
  game.sockets[game.selectedSocket].slots[slotIdx] = null;
  updateUI();
}

function updateUI() {
  document.getElementById('ui-wave').innerText = game.wave;
  document.getElementById('ui-dist').innerText = Math.floor(game.distance);
  document.getElementById('ui-hp').innerText = Math.max(0, game.hp);
  document.getElementById('ui-maxhp').innerText = game.maxHp;
  document.getElementById('ui-coin').innerText = meta.coins;

  const inspector = document.getElementById('inspector-content');
  const titleSpan = document.getElementById('sel-slot-name');

  if (game.selectedSocket === null) {
    titleSpan.innerText = '未選択';
    inspector.innerHTML = '<p class="guide-text">左の画面から6つの台座をクリックしてください。</p>';
  } else {
    const s = game.sockets[game.selectedSocket];
    titleSpan.innerText = `台座 #${s.index + 1} (${s.label})`;

    if (!s.towerType) {
      let html = '<p class="guide-text">建設するタワーを選んでください：</p><div class="tower-choice-list">';
      game.unlockedTowers.forEach(tId => {
        const t = TOWER_TYPES[tId];
        html += `<div class="tower-card"><div><strong style="color:${t.color}">${t.name}</strong><br><small style="color:#adb5bd">${t.desc}</small></div><button class="pixel-btn green" onclick="buildTower('${tId}')">設置</button></div>`;
      });
      html += '</div>';
      inspector.innerHTML = html;
    } else {
      const t = TOWER_TYPES[s.towerType];
      const power = calcTowerPower(s);
      const slotHtml = s.slots.map((invIdx, i) => {
        const b = invIdx !== null ? game.inventory[invIdx] : null;
        return `<div class="f-slot ${b ? 'filled' : ''}" onclick="unequipSlot(${i})"><small>枠${['A', 'B', 'C'][i]}</small><span>${b ? b.name : '空'}</span></div>`;
      }).join('');

      inspector.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="color:${t.color}; font-size:1.1rem;">■ ${t.name}</strong>
          <button class="pixel-btn red" style="padding:4px 8px; font-size:0.75rem;" onclick="removeTower()">撤去</button>
        </div>
        <div style="font-size:0.8rem; color:#adb5bd; margin-top:4px;">計算式: ${t.formulaText}</div>
        <div class="formula-slots">${slotHtml}</div>
        <div class="power-display">現在の出力値: ${power}</div>
        <div style="font-size:0.75rem; color:#8d99ae; text-align:center;">※ 枠をクリックでブロック解除</div>
      `;
    }
  }

  const invEl = document.getElementById('block-inventory');
  const usedSet = new Set();
  game.sockets.forEach(s => s.slots.forEach(idx => { if (idx !== null) usedSet.add(idx); }));

  invEl.innerHTML = game.inventory.map((b, idx) => `
    <div class="block-item ${usedSet.has(idx) ? 'in-use' : ''}" onclick="equipBlock(${idx})">
      <div class="block-val">${b.name}</div>
      <div class="block-desc">${b.desc}</div>
    </div>
  `).join('');
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  game.sockets.forEach(s => {
    if (Math.hypot(mx - s.x, my - s.y) <= 26) {
      game.selectedSocket = s.index;
      updateUI();
    }
  });
});

function showWaveReward() {
  const modal = document.getElementById('reward-modal');
  const list = document.getElementById('reward-list');
  const choices = [];

  const lockedTowers = Object.keys(TOWER_TYPES).filter(id => !game.unlockedTowers.includes(id));
  if (lockedTowers.length > 0) {
    const tId = lockedTowers[Math.floor(Math.random() * lockedTowers.length)];
    const t = TOWER_TYPES[tId];
    choices.push({ kind: 'tower', id: tId, title: `新タワー: ${t.name}`, desc: t.desc, color: t.color });
  }

  while (choices.length < 3) {
    const b = BLOCK_MASTER[Math.floor(Math.random() * BLOCK_MASTER.length)];
    choices.push({ kind: 'block', block: { ...b }, title: `ブロック: [ ${b.name} ]`, desc: b.desc, color: '#ffd166' });
  }

  list.innerHTML = choices.map((c, i) => `
    <div class="reward-card" onclick="selectReward(${i})">
      <div style="color:${c.color}; font-weight:bold; margin-bottom:6px;">${c.title}</div>
      <div style="font-size:0.8rem; color:#adb5bd;">${c.desc}</div>
    </div>
  `).join('');

  window._currentRewards = choices;
  modal.style.display = 'flex';
}

function selectReward(idx) {
  const choice = window._currentRewards[idx];
  if (choice.kind === 'tower') game.unlockedTowers.push(choice.id);
  else game.inventory.push(choice.block);
  document.getElementById('reward-modal').style.display = 'none';
  game.wave++;
  prepareNextWaveInfo();
  updateUI();
}

function triggerGameOver() {
  game.isWaveActive = false;
  const earned = Math.floor(game.distance / 5) + game.wave * 10;
  meta.coins += earned;

  document.getElementById('result-summary').innerText =
    `到達WAVE: ${game.wave} / 進軍距離: ${Math.floor(game.distance)}m / 獲得コイン: +${earned}G`;
  renderSkillTree();
  document.getElementById('gameover-modal').style.display = 'flex';
}

function renderSkillTree() {
  document.getElementById('tree-coin').innerText = meta.coins;
  const skills = [
    { key: 'hpLv', name: 'コア装甲強化', desc: '最大HP +30', cost: (meta.hpLv + 1) * 15, lv: meta.hpLv },
    { key: 'atkLv', name: '数式出力増幅', desc: '全タワー出力 +20%', cost: (meta.atkLv + 1) * 20, lv: meta.atkLv },
    { key: 'blockLv', name: '初期数字強化', desc: '初期ブロック数値 +1', cost: (meta.blockLv + 1) * 25, lv: meta.blockLv }
  ];

  document.getElementById('skill-tree-list').innerHTML = skills.map(s => `
    <div class="skill-card">
      <div style="color:#4cc9f0; font-weight:bold;">${s.name} (Lv.${s.lv})</div>
      <div style="font-size:0.8rem; margin:6px 0;">${s.desc}</div>
      <button class="pixel-btn green" ${meta.coins < s.cost ? 'disabled' : ''} onclick="buySkill('${s.key}', ${s.cost})">${s.cost}G で強化</button>
    </div>
  `).join('');
}

function buySkill(key, cost) {
  if (meta.coins < cost) return;
  meta.coins -= cost;
  meta[key]++;
  renderSkillTree();
  updateUI();
}
