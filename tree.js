let selectedNodeId = 'root';
let isGameOverMode = false;

function openSkillTree(fromGameOver) {
  initAudio();
  SFX.click();
  isGameOverMode = fromGameOver;
  const titleEl = document.getElementById('tree-modal-title');
  const closeBtn = document.getElementById('tree-close-btn');
  const homeBtn = document.getElementById('tree-home-btn');

  if (fromGameOver) {
    const coinMult = 1 + getSkillLv('coin1') * 0.25;
    const earned = Math.floor((Math.floor(game.distance / 5) + game.wave * 10) * coinMult);
    meta.coins += earned;
    saveMeta();
    titleEl.innerHTML = `<span class="red-text">GAME OVER!</span> 獲得: +${earned}G`;
    closeBtn.innerText = '↻ 再出撃する';
    homeBtn.style.display = 'block';
  } else {
    titleEl.innerText = '★ STARLIGHT SKILL TREE (全16ノード)';
    closeBtn.innerText = '閉じる';
    homeBtn.style.display = 'none';
  }

  renderSkillTreeUI();
  document.getElementById('tree-modal').style.display = 'flex';
}

function closeSkillTree() {
  SFX.click();
  if (isGameOverMode) {
    restartGame();
  } else {
    document.getElementById('tree-modal').style.display = 'none';
    if (document.getElementById('home-screen').style.display === 'block') {
      showHomeScreen();
    } else {
      updateUI();
    }
  }
}

function goHomeFromTree() {
  SFX.click();
  document.getElementById('tree-modal').style.display = 'none';
  showHomeScreen();
}

function isNodeUnlocked(node) {
  if (!node.parent) return true;
  return getSkillLv(node.parent) > 0;
}

function isAllSkillsMaxed() {
  return SKILL_NODES.every(node => getSkillLv(node.id) >= node.maxLv);
}

function renderSkillTreeUI() {
  document.getElementById('tree-coin').innerText = meta.coins;
  const container = document.getElementById('tree-container');
  container.querySelectorAll('.tree-node').forEach(el => el.remove());

  const tCanvas = document.getElementById('treeCanvas');
  const tCtx = tCanvas.getContext('2d');
  tCtx.clearRect(0, 0, tCanvas.width, tCanvas.height);

  const outerIds = ['over', 'haste', 'hexall', 'guard', 'unlock2'];
  tCtx.strokeStyle = '#1b1f33';
  tCtx.lineWidth = 2;
  tCtx.beginPath();
  outerIds.forEach((id, idx) => {
    const n = SKILL_NODES.find(item => item.id === id);
    const x = (n.x / 100) * tCanvas.width;
    const y = (n.y / 100) * tCanvas.height;
    if (idx === 0) tCtx.moveTo(x, y);
    else tCtx.lineTo(x, y);
  });
  tCtx.closePath();
  tCtx.stroke();

  SKILL_NODES.forEach(node => {
    if (node.parent) {
      const pNode = SKILL_NODES.find(n => n.id === node.parent);
      const x1 = (pNode.x / 100) * tCanvas.width;
      const y1 = (pNode.y / 100) * tCanvas.height;
      const x2 = (node.x / 100) * tCanvas.width;
      const y2 = (node.y / 100) * tCanvas.height;

      tCtx.strokeStyle = isNodeUnlocked(node) ? '#ffd166' : '#3a3d5b';
      tCtx.lineWidth = isNodeUnlocked(node) ? 3 : 2;
      tCtx.beginPath();
      tCtx.moveTo(x1, y1);
      tCtx.lineTo(x2, y2);
      tCtx.stroke();
    }

    const lv = getSkillLv(node.id);
    const unlocked = isNodeUnlocked(node);
    const isMax = lv >= node.maxLv;
    const div = document.createElement('div');
    div.className = `tree-node ${unlocked ? 'unlocked' : 'locked'} ${isMax ? 'maxed' : ''} ${selectedNodeId === node.id ? 'selected' : ''}`;
    div.style.left = node.x + '%';
    div.style.top = node.y + '%';
    div.innerHTML = `<small style="color:#ffd166;font-size:0.5rem;">[${node.cat}]</small><strong>${node.name}</strong><span>${lv}/${node.maxLv}</span>`;
    div.onclick = () => {
      SFX.click();
      selectedNodeId = node.id;
      renderSkillTreeUI();
    };
    container.appendChild(div);
  });

  const selNode = SKILL_NODES.find(n => n.id === selectedNodeId);
  const detailBox = document.getElementById('node-detail');
  let detailHtml = '';

  if (selNode) {
    const lv = getSkillLv(selNode.id);
    const unlocked = isNodeUnlocked(selNode);
    const isMax = lv >= selNode.maxLv;
    const cost = selNode.baseCost * (lv + 1);

    let btnHtml = '';
    if (!unlocked) btnHtml = `<button class="pixel-btn" disabled>親スキル未習得</button>`;
    else if (isMax) btnHtml = `<button class="pixel-btn yellow" disabled>MAXレベル達成！</button>`;
    else btnHtml = `<button class="pixel-btn green" ${meta.coins < cost ? 'disabled' : ''} onclick="upgradeNode('${selNode.id}', ${cost})">${cost}G で強化する</button>`;

    detailHtml = `
      <div style="font-weight:bold; color:#4cc9f0;">[${selNode.cat}] ${selNode.name} (Lv.${lv}/${selNode.maxLv})</div>
      <div style="font-size:0.78rem; margin:4px 0;">${selNode.desc}</div>
      <div>${btnHtml}</div>
    `;
  }

  if (isAllSkillsMaxed()) {
    const infLv = getSkillLv('infinity');
    const infCost = 100 + infLv * 25;
    detailHtml += `
      <div style="margin-top:8px; border-top:2px dashed #ffd166; background:#2a2210; padding:8px;">
        <div style="font-weight:bold; color:#ffd166;">🌌 【全開放特典】∞ 星屑の無限炉 (Lv.${infLv} / ∞)</div>
        <div style="font-size:0.75rem; color:#f4f4f8; margin:3px 0;">全タワー出力 +${infLv * 10}% ＆ コア最大HP +${infLv * 30}</div>
        <button class="pixel-btn yellow" ${meta.coins < infCost ? 'disabled' : ''} onclick="upgradeInfinity(${infCost})">${infCost}G で無限強化 (上限なし)</button>
      </div>
    `;
  }

  detailBox.innerHTML = detailHtml;
}

function upgradeNode(id, cost) {
  if (meta.coins < cost) return;
  SFX.upgrade();
  meta.coins -= cost;
  meta.skills[id] = (meta.skills[id] || 0) + 1;
  saveMeta();
  renderSkillTreeUI();
}

function upgradeInfinity(cost) {
  if (meta.coins < cost) return;
  SFX.upgrade();
  meta.coins -= cost;
  meta.skills['infinity'] = (meta.skills['infinity'] || 0) + 1;
  saveMeta();
  renderSkillTreeUI();
}
