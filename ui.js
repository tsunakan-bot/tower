function toggleMergeMode() {
  SFX.click();
  game.mergeMode = !game.mergeMode;
  game.mergeSelectIdx = null;
  const btn = document.getElementById('btn-merge-mode');
  const hint = document.getElementById('merge-hint');
  if (game.mergeMode) {
    btn.innerText = '⚡ 合成モード:ON';
    btn.classList.add('yellow');
    hint.style.display = 'block';
  } else {
    btn.innerText = '⚡ 合成モード:OFF';
    btn.classList.remove('yellow');
    hint.style.display = 'none';
  }
  updateUI();
}

function handleBlockClick(invIdx) {
  if (!game.mergeMode) {
    equipBlock(invIdx);
    return;
  }

  // 合成モード中の処理
  SFX.click();
  if (game.mergeSelectIdx === null) {
    game.mergeSelectIdx = invIdx;
    updateUI();
    return;
  }

  if (game.mergeSelectIdx === invIdx) {
    game.mergeSelectIdx = null;
    updateUI();
    return;
  }

  const b1 = game.inventory[game.mergeSelectIdx];
  const b2 = game.inventory[invIdx];

  // 同じ名前（同じ種類）のブロックなら合体進化！
  if (b1 && b2 && b1.name === b2.name) {
    SFX.upgrade();
    let mergedBlock = null;
    if (b1.type === 'num') {
      const nextVal = b1.val * 2;
      mergedBlock = { id: `m_${nextVal}`, name: `${nextVal}`, desc: `合成数値 ${nextVal}`, type: 'num', val: nextVal };
    } else if (b1.type === 'mult') {
      const nextMult = b1.val + 1;
      mergedBlock = { id: `mm_${nextMult}`, name: `×${nextMult}`, desc: `${nextMult}倍にする`, type: 'mult', val: nextMult };
    } else if (b1.spec === 'pow') {
      mergedBlock = { ...BLOCK_MASTER.find(x => x.spec === 'pow3') };
    } else {
      mergedBlock = { id: 'm_super', name: '×5', desc: '超合成倍率 5倍', type: 'mult', val: 5 };
    }

    // 装備中のスロットを一旦リセットして2つ削除→1つ追加
    const hi = Math.max(game.mergeSelectIdx, invIdx);
    const lo = Math.min(game.mergeSelectIdx, invIdx);
    game.sockets.forEach(s => { s.slots = [null, null, null]; });
    game.inventory.splice(hi, 1);
    game.inventory.splice(lo, 1);
    game.inventory.push(mergedBlock);
  }

  game.mergeSelectIdx = null;
  updateUI();
}

function buildTower(typeId) {
  if (game.selectedSocket === null) return;
  SFX.build();
  const s = game.sockets[game.selectedSocket];
  s.towerType = typeId;

  const usedSet = new Set();
  game.sockets.forEach(sock => sock.slots.forEach(idx => { if (idx !== null) usedSet.add(idx); }));
  let freeIdx = game.inventory.findIndex((b, idx) => !usedSet.has(idx) && b.type === 'num');
  if (freeIdx === -1) freeIdx = game.inventory.findIndex((b, idx) => !usedSet.has(idx));
  if (freeIdx !== -1) s.slots[0] = freeIdx;

  updateUI();
}

function removeTower() {
  if (game.selectedSocket === null) return;
  SFX.click();
  const s = game.sockets[game.selectedSocket];
  s.towerType = null; s.slots = [null, null, null];
  updateUI();
}

function equipBlock(invIdx) {
  if (game.selectedSocket === null) return;
  const s = game.sockets[game.selectedSocket];
  if (!s.towerType) return;
  SFX.click();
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
  SFX.click();
  game.sockets[game.selectedSocket].slots[slotIdx] = null;
  updateUI();
}

function updateUI() {
  document.getElementById('ui-wave').innerText = game.wave;
  document.getElementById('ui-dist').innerText = Math.floor(game.distance);
  document.getElementById('ui-hp').innerText = Math.max(0, game.hp);
  document.getElementById('ui-maxhp').innerText = game.maxHp;
  document.getElementById('ui-coin').innerText = meta.coins;

  // 陣形ボーナスバナー更新
  const form = getFormationBonus();
  const formEl = document.getElementById('formation-banner');
  if (formEl) {
    formEl.innerText = form.mult > 1.0
      ? `✨ 特殊陣形発動中: ${form.name} [全出力 ×${form.mult}]`
      : `陣形ボーナス: なし (6台座の配置で特殊陣形発動)`;
    formEl.style.color = form.mult > 1.0 ? '#ffd166' : '#8d99ae';
  }

  const inspector = document.getElementById('inspector-content');
  const titleSpan = document.getElementById('sel-slot-name');
  const s = game.sockets[game.selectedSocket];
  titleSpan.innerText = `六角台座 #${s.index + 1} (${s.label})`;

  if (!s.towerType) {
    let html = '<p class="guide-text">設置する六角タワーを選択：</p><div class="tower-choice-list">';
    game.unlockedTowers.forEach(tId => {
      const t = TOWER_TYPES[tId];
      html += `<div class="tower-card"><div><strong style="color:${t.color}">${t.name}</strong><br><small style="color:#adb5bd">${t.desc}</small><br><small style="color:#06d6a0">${t.synergyDesc}</small></div><button class="pixel-btn green" onclick="buildTower('${tId}')">設置</button></div>`;
    });
    html += '</div>';
    inspector.innerHTML = html;
  } else {
    const t = TOWER_TYPES[s.towerType];
    const power = calcTowerPower(s);
    const syn = getAdjacentSynergy(s.index);
    const slotHtml = s.slots.map((invIdx, i) => {
      const b = invIdx !== null ? game.inventory[invIdx] : null;
      return `<div class="f-slot ${b ? 'filled' : ''}" onclick="unequipSlot(${i})"><small>枠${['A', 'B', 'C'][i]}</small><span>${b ? b.name : '空'}</span></div>`;
    }).join('');
    inspector.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong style="color:${t.color};">⬡ ${t.name} (${t.formulaText})</strong>
        <button class="pixel-btn red" style="padding:3px 8px; font-size:0.75rem;" onclick="removeTower()">撤去</button>
      </div>
      <div style="font-size:0.72rem; color:#06d6a0; margin-top:3px;">★隣接: 威力×${syn.powerMult.toFixed(2)} / 速度×${syn.speedMult.toFixed(2)}</div>
      <div class="formula-slots">${slotHtml}</div>
      <div class="power-display">最終出力パワー: ${power}</div>
    `;
  }

  const invEl = document.getElementById('block-inventory');
  const usedSet = new Set();
  if (!game.mergeMode) {
    game.sockets.forEach(sock => sock.slots.forEach(idx => { if (idx !== null) usedSet.add(idx); }));
  }

  invEl.innerHTML = game.inventory.map((b, idx) => {
    const isMergeSel = game.mergeMode && game.mergeSelectIdx === idx;
    const style = isMergeSel ? 'border-color:#06d6a0; background:#1d3557; transform:scale(1.05);' : '';
    return `
      <div class="block-item ${usedSet.has(idx) ? 'in-use' : ''}" style="${style}" onclick="handleBlockClick(${idx})">
        <div class="block-val">${b.name}</div>
        <div class="block-desc">${b.desc}</div>
      </div>`;
  }).join('');
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (e.clientX - rect.left) * scaleX;
  const my = (e.clientY - rect.top) * scaleY;
  game.sockets.forEach(s => {
    if (Math.hypot(mx - s.x, my - s.y) <= 34) {
      SFX.click();
      game.selectedSocket = s.index;
      updateUI();
    }
  });
});

function showWaveReward() {
  SFX.clear();
  const modal = document.getElementById('reward-modal');
  const list = document.getElementById('reward-list');
  const choices = [];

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

function selectReward(idx) {
  SFX.build();
  const choice = window._currentRewards[idx];
  if (choice.kind === 'tower') game.unlockedTowers.push(choice.id);
  else game.inventory.push(choice.block);
  document.getElementById('reward-modal').style.display = 'none';

  const coinLv = getSkillLv('coin1');
  if (coinLv > 0) game.hp = Math.min(game.maxHp, game.hp + coinLv * 10);
  game.wave++; prepareNextWaveInfo(); updateUI();
}
