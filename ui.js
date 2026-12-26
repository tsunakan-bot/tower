function toggleAutoWave() {
  SFX.click();
  game.autoWave = !game.autoWave;
  const btn = document.getElementById('btn-auto');
  if (btn) {
    btn.innerText = `🔄 オート:${game.autoWave ? 'ON' : 'OFF'}`;
    if (game.autoWave) btn.classList.add('green');
    else btn.classList.remove('green');
  }
}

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

  if (b1 && b2 && b1.name === b2.name) {
    if (b1.type === 'pow' && b1.val >= 3) {
      game.mergeSelectIdx = null;
      updateUI();
      return;
    }

    SFX.upgrade();
    let mergedBlock = null;
    if (b1.type === 'num') {
      const nextVal = b1.val * 2;
      mergedBlock = { id: `m_${nextVal}`, name: `${nextVal}`, desc: `数値 ${nextVal}`, type: 'num', val: nextVal };
    } else if (b1.type === 'mult') {
      const nextMult = b1.val + 1;
      mergedBlock = { id: `mm_${nextMult}`, name: `×${nextMult}`, desc: `乗算枠: ${nextMult}倍`, type: 'mult', val: nextMult };
    } else if (b1.type === 'pow') {
      const nextPow = Math.min(3, b1.val + 1);
      mergedBlock = { id: `pow_${nextPow}`, name: `^${nextPow}`, desc: `累乗枠: ${nextPow}乗(上限)`, type: 'pow', val: nextPow };
    } else {
      mergedBlock = { id: 'm_super', name: '×5', desc: '乗算枠: 5倍', type: 'mult', val: 5 };
    }

    const hi = Math.max(game.mergeSelectIdx, invIdx);
    const lo = Math.min(game.mergeSelectIdx, invIdx);
    game.sockets.forEach(s => { s.slots = [null, null, null, null]; });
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
  s.slots = [null, null, null, null];

  const usedSet = new Set();
  game.sockets.forEach(sock => sock.slots.forEach(idx => { if (idx !== null) usedSet.add(idx); }));
  const freeIdx = game.inventory.findIndex((b, idx) => !usedSet.has(idx) && (b.type === 'num' || b.type === 'spec'));
  if (freeIdx !== -1) s.slots[0] = freeIdx;

  updateUI();
}

function removeTower() {
  if (game.selectedSocket === null) return;
  SFX.click();
  const s = game.sockets[game.selectedSocket];
  s.towerType = null; s.slots = [null, null, null, null];
  updateUI();
}

function equipBlock(invIdx) {
  if (game.selectedSocket === null) return;
  const s = game.sockets[game.selectedSocket];
  if (!s.towerType) return;
  const block = game.inventory[invIdx];
  if (!block) return;

  SFX.click();

  game.sockets.forEach(sock => {
    const found = sock.slots.indexOf(invIdx);
    if (found !== -1) sock.slots[found] = null;
  });

  if (block.type === 'mult') {
    // 掛けるブロックは枠C（index 2）にのみ入る
    s.slots[2] = invIdx;
  } else if (block.type === 'pow') {
    // 累乗ブロックは枠P（index 3）にのみ入る
    s.slots[3] = invIdx;
  } else {
    // 単純な数字・特殊（num / spec）
    if (s.towerType === 'sniper') {
      // 乗算プリズムだけは枠A・B・Cのすべてに普通の数字を入れられる
      if (s.slots[0] === null) s.slots[0] = invIdx;
      else if (s.slots[1] === null) s.slots[1] = invIdx;
      else if (s.slots[2] === null) s.slots[2] = invIdx;
      else s.slots[0] = invIdx;
    } else {
      // 他のタワーは枠A・Bのみ（枠Cは掛ける専用のため入れない）
      if (s.slots[0] === null) s.slots[0] = invIdx;
      else if (s.slots[1] === null) s.slots[1] = invIdx;
      else s.slots[0] = invIdx;
    }
  }

  updateUI();
}

function unequipSlot(slotIdx) {
  if (game.selectedSocket === null) return;
  SFX.click();
  game.sockets[game.selectedSocket].slots[slotIdx] = null;
  updateUI();
}

function updateUI() {
  const modeTag = document.getElementById('ui-mode-tag');
  if (modeTag) {
    modeTag.innerText = game.mode === 'endless' ? '[∞無限]' : '[通常]';
    modeTag.style.color = game.mode === 'endless' ? '#f72585' : '#06d6a0';
  }
  document.getElementById('ui-wave').innerText = game.wave;
  document.getElementById('ui-dist').innerText = formatNum(game.distance);
  document.getElementById('ui-hp').innerText = formatNum(Math.max(0, game.hp));
  document.getElementById('ui-maxhp').innerText = formatNum(game.maxHp);
  document.getElementById('ui-coin').innerText = formatNum(meta.coins);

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
    const isSniper = s.towerType === 'sniper';
    const isGatling = s.towerType === 'gatling';

    const slotCLabel = isSniper ? '枠C(全可)' : (isGatling ? '枠C(+×専用)' : '枠C(×専用)');
    const slotCDefault = isSniper ? '1' : (isGatling ? '0' : '×1');
    const slotLabels = ['枠A(数/特)', '枠B(数/特)', slotCLabel, '枠P(^専用)'];
    const slotDefaults = ['0', '0', slotCDefault, '^1'];

    const slotHtml = s.slots.map((invIdx, i) => {
      const b = invIdx !== null ? game.inventory[invIdx] : null;
      const borderStyle = i === 2 ? 'border-color:#f72585;' : (i === 3 ? 'border-color:#ffbe0b;' : '');
      return `<div class="f-slot ${b ? 'filled' : ''}" style="${borderStyle}" onclick="unequipSlot(${i})"><small>${slotLabels[i]}</small><span>${b ? b.name : slotDefaults[i]}</span></div>`;
    }).join('');

    inspector.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong style="color:${t.color};">⬡ ${t.name} (${t.formulaText})</strong>
        <button class="pixel-btn red" style="padding:3px 8px; font-size:0.75rem;" onclick="removeTower()">撤去</button>
      </div>
      <div style="font-size:0.72rem; color:#06d6a0; margin-top:3px;">★隣接: 威力×${syn.powerMult.toFixed(2)} / 速度×${syn.speedMult.toFixed(2)}</div>
      <div class="formula-slots">${slotHtml}</div>
      <div class="power-display">最終出力パワー: ${formatNum(power)}</div>
    `;
  }

  const invEl = document.getElementById('block-inventory');
  const usedSet = new Set();
  if (!game.mergeMode) {
    game.sockets.forEach(sock => sock.slots.forEach(idx => { if (idx !== null) usedSet.add(idx); }));
  }

  invEl.innerHTML = game.inventory.map((b, idx) => {
    const isMergeSel = game.mergeMode && game.mergeSelectIdx === idx;
    let typeBorder = '#4cc9f0';
    if (b.type === 'mult') typeBorder = '#f72585';
    else if (b.type === 'pow') typeBorder = '#ffbe0b';
    else if (b.type === 'spec') typeBorder = '#06d6a0';

    const style = isMergeSel
      ? 'border-color:#ffffff; background:#1d3557; transform:scale(1.05);'
      : `border-color:${typeBorder};`;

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
