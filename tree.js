let selectedSkillId = 'root';
let isGameOverMode = false;

function getSkillCost(node) {
  const lv = getSkillLv(node.id);
  return Math.floor(node.baseCost * Math.pow(1.6, lv));
}

function isNodeUnlocked(node) {
  if (!node.parent) return true;
  return getSkillLv(node.parent) > 0;
}

function openSkillTree(fromGameOver = false) {
  SFX.click();
  isGameOverMode = fromGameOver;
  document.getElementById('tree-modal').style.display = 'flex';
  const btnHome = document.getElementById('btn-tree-home');
  const btnClose = document.getElementById('btn-tree-close');
  if (btnHome) btnHome.style.display = 'inline-block';
  if (btnClose) btnClose.style.display = fromGameOver ? 'none' : 'inline-block';
  renderSkillTree();
}

function closeSkillTree() {
  SFX.click();
  document.getElementById('tree-modal').style.display = 'none';
}

function renderSkillTree() {
  const coinEl = document.getElementById('tree-coin');
  if (coinEl) coinEl.innerText = formatNum(meta.coins);

  const container = document.getElementById('tree-nodes') || document.querySelector('.tree-viewport');
  const svg = document.getElementById('treeLines');
  if (!container) return;

  // 親コンテナ自体に枠サイズと相対配置を強制適用
  const wrap = container.parentElement && container.parentElement.id !== 'tree-modal'
    ? container.parentElement
    : container;
  wrap.style.position = 'relative';
  wrap.style.width = '100%';
  wrap.style.height = '320px';
  wrap.style.background = '#060712';
  wrap.style.border = '3px solid #3a3d66';
  wrap.style.margin = '8px 0';
  wrap.style.overflow = 'hidden';

  container.innerHTML = '';
  if (svg) svg.innerHTML = '';

  // 接続線の描画
  if (svg) {
    SKILL_NODES.forEach(node => {
      if (!node.parent) return;
      const pNode = SKILL_NODES.find(n => n.id === node.parent);
      if (!pNode) return;
      const line = document.createElementNS('http://w3.org', 'line');
      line.setAttribute('x1', `${pNode.x}%`);
      line.setAttribute('y1', `${pNode.y}%`);
      line.setAttribute('x2', `${node.x}%`);
      line.setAttribute('y2', `${node.y}%`);
      const unlocked = isNodeUnlocked(node);
      line.setAttribute('stroke', unlocked ? '#4cc9f0' : '#2b2d42');
      line.setAttribute('stroke-width', unlocked ? '3' : '2');
      svg.appendChild(line);
    });
  }

  // ノード配置（上下端が見切れないよう 10%〜90% の範囲に収める）
  SKILL_NODES.forEach(node => {
    const lv = getSkillLv(node.id);
    const unlocked = isNodeUnlocked(node);
    const maxed = lv >= node.maxLv;
    const el = document.createElement('div');
    el.className = `tree-node ${maxed ? 'maxed' : (unlocked ? 'unlocked' : 'locked')} ${selectedSkillId === node.id ? 'selected' : ''}`;
    const safeY = 10 + (node.y * 0.8);
    el.style.left = `${node.x}%`;
    el.style.top = `${safeY}%`;
    el.innerHTML = `<div>${node.name}</div><div class="tree-node-lv">${lv}/${node.maxLv}</div>`;
    el.onclick = () => {
      SFX.click();
      selectedSkillId = node.id;
      renderSkillTree();
    };
    container.appendChild(el);
  });

  // 詳細インスペクター更新
  const insp = document.getElementById('tree-inspector');
  const sel = SKILL_NODES.find(n => n.id === selectedSkillId) || SKILL_NODES[0];
  if (insp && sel) {
    const lv = getSkillLv(sel.id);
    const unlocked = isNodeUnlocked(sel);
    const maxed = lv >= sel.maxLv;
    const cost = getSkillCost(sel);
    const canBuy = unlocked && !maxed && meta.coins >= cost;

    let btnHtml = '';
    if (!unlocked) {
      btnHtml = `<button class="pixel-btn" disabled>前提スキル未習得</button>`;
    } else if (maxed) {
      btnHtml = `<button class="pixel-btn yellow" disabled>MAXレベル達成</button>`;
    } else {
      btnHtml = `<button class="pixel-btn green" ${canBuy ? '' : 'disabled'} onclick="buySkill('${sel.id}')">強化する (${formatNum(cost)} G)</button>`;
    }

    insp.innerHTML = `
      <div style="color:#ffd166; font-size:0.88rem;">[${sel.cat}] ${sel.name} (Lv.${lv}/${sel.maxLv})</div>
      <div style="color:#ced4da; font-size:0.78rem; margin:4px 0;">${sel.desc}</div>
      <div style="margin-top:6px;">${btnHtml}</div>
    `;
  }
}

function buySkill(id) {
  const node = SKILL_NODES.find(n => n.id === id);
  if (!node || !isNodeUnlocked(node)) return;
  const lv = getSkillLv(id);
  if (lv >= node.maxLv) return;
  const cost = getSkillCost(node);
  if (meta.coins < cost) return;

  SFX.upgrade();
  meta.coins -= cost;
  meta.skills[id] = lv + 1;
  saveMeta();
  renderSkillTree();
}
