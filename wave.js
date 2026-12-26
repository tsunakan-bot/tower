function toggleGameSpeed() {
  SFX.click();
  game.speedMult = game.speedMult === 1 ? 2 : 1;
  const btn = document.getElementById('btn-speed');
  if (btn) {
    btn.innerText = `⏩ ×${game.speedMult}`;
    if (game.speedMult === 2) btn.classList.add('yellow');
    else btn.classList.remove('yellow');
  }
}

function initSockets() {
  game.sockets = [];
  const cx = 270, cy = 270, r = 92;
  const dirLabels = ['右上', '右下', '下', '左下', '左上', '上'];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    game.sockets.push({
      index: i, label: dirLabels[i],
      x: Math.round(cx + Math.cos(angle) * r),
      y: Math.round(cy + Math.sin(angle) * r),
      towerType: null, slots: [null, null, null, null], cooldown: 0
    });
  }
}

function restartGame() {
  document.getElementById('tree-modal').style.display = 'none';
  isGameOverMode = false;
  game.wave = 1; game.distance = 0;
  game.maxHp = 100 + getSkillLv('root') * 20 + getSkillLv('hp1') * 40 + getSkillLv('infinity') * 30;
  game.hp = game.maxHp;
  game.isWaveActive = false; game.selectedSocket = 0;
  game.unlockedTowers = ['basic'];
  if (getSkillLv('unlock2') > 0) game.unlockedTowers.push('gatling');
  game.enemies = []; game.bullets = []; game.popups = []; game.shakeTimer = 0;

  const bonus = getSkillLv('blk1');
  const multBlock = BLOCK_MASTER.find(x => x.id === 'm2');
  game.inventory = [
    { ...BLOCK_MASTER[0], val: 2 + bonus, name: `${2 + bonus}`, desc: `数値 ${2 + bonus}` },
    { ...BLOCK_MASTER[1], val: 3 + bonus, name: `${3 + bonus}`, desc: `数値 ${3 + bonus}` },
    { ...multBlock }
  ];
  for (let i = 0; i < getSkillLv('mult'); i++) {
    game.inventory.push({ ...multBlock });
  }
  initSockets(); prepareNextWaveInfo(); updateUI();
}

function prepareNextWaveInfo() {
  setBgmMode('prep');
  if (game.mode === 'endless') {
    if (game.wave > (meta.stats.bestEndlessWave || 1)) {
      meta.stats.bestEndlessWave = game.wave;
      saveMeta();
    }
  } else {
    if (game.wave > meta.stats.bestWave) {
      meta.stats.bestWave = game.wave;
      saveMeta();
    }
  }

  const dirs = [
    { name: '上(北)', angle: -Math.PI / 2 }, { name: '右(東)', angle: 0 },
    { name: '下(南)', angle: Math.PI / 2 }, { name: '左(西)', angle: Math.PI },
    { name: '全方向包囲', angle: null }
  ];
  const isBossWave = (game.wave % 3 === 0);
  const pick = isBossWave ? dirs[4] : dirs[Math.floor(Math.random() * 4)];
  game.waveDirAngle = pick.angle; game.waveDirName = pick.name;
  document.getElementById('btn-wave').disabled = false;
  document.getElementById('wave-warning').innerText = isBossWave
    ? `🚨 BOSS WAVE予告: 【深層多角ボス＆全方向包囲】が接近！`
    : `⚠ 次WAVE予告: 【${game.waveDirName}】から接近！`;
}

function startNextWave() {
  if (game.isWaveActive) return;
  SFX.click();
  game.isWaveActive = true;
  document.getElementById('btn-wave').disabled = true;

  const isBossWave = (game.wave % 3 === 0);
  setBgmMode(isBossWave ? 'boss' : 'battle');

  document.getElementById('wave-warning').innerText = isBossWave
    ? `🔥 BOSS WAVE ${game.wave} 決戦中！`
    : `⚔ WAVE ${game.wave} 迎撃中！`;

  const count = 5 + game.wave * 2;
  const growthRate = game.mode === 'endless' ? 1.62 : 1.48;
  const baseHp = Math.floor(12 * Math.pow(growthRate, game.wave - 1));
  game.spawnQueue = [];

  for (let i = 0; i < count; i++) {
    const isLast = (i === count - 1);
    let sides = 3, hpMult = 1, speed = 0.9 + Math.min(0.7, game.wave * 0.04), size = 12, color = '#ef476f';

    if (isLast && game.wave >= 18 && isBossWave) {
      sides = 20; hpMult = 24; speed = 0.25; size = 30; color = '#ff0054';
    } else if (isLast && game.wave >= 15 && isBossWave) {
      sides = 15; hpMult = 18; speed = 0.26; size = 28; color = '#00bbf9';
    } else if (isLast && game.wave >= 12 && isBossWave) {
      sides = 12; hpMult = 15; speed = 0.28; size = 27; color = '#f77f00';
    } else if (isLast && game.wave >= 9 && isBossWave) {
      sides = 10; hpMult = 12; speed = 0.30; size = 25; color = '#ffffff';
    } else if (isLast && game.wave >= 6 && isBossWave) {
      sides = 6; hpMult = 6; speed = 0.35; size = 22; color = '#ffd166';
    } else if (isLast && game.wave >= 2) {
      sides = 5; hpMult = 3.2; speed = 0.45; size = 18; color = '#f72585';
    } else if (game.wave >= 11 && i % 4 === 2) {
      sides = 11; hpMult = 2.5; speed = 1.45; size = 14; color = '#7209b7';
    } else if (game.wave >= 7 && i % 5 === 2) {
      sides = 9; hpMult = 3.5; speed = 0.55; size = 16; color = '#4cc9f0';
    } else if (game.wave >= 5 && i % 4 === 1) {
      sides = 8; hpMult = 4.2; speed = 0.4; size = 17; color = '#b5179e';
    } else if (game.wave >= 4 && i % 3 === 1) {
      sides = 7; hpMult = 1.3; speed = 1.65; size = 11; color = '#06d6a0';
    } else if (game.wave >= 2 && i % 3 === 0) {
      sides = 4; hpMult = 1.8; speed = 0.7; size = 14; color = '#ff9f1c';
    }

    game.spawnQueue.push({
      sides, hp: Math.floor(baseHp * hpMult), maxHp: Math.floor(baseHp * hpMult),
      speed, size, color
    });
  }
  game.spawnTimer = 0;
}
