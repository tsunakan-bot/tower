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
      towerType: null, slots: [null, null, null], cooldown: 0
    });
  }
}

function restartGame() {
  document.getElementById('tree-modal').style.display = 'none';
  isGameOverMode = false;
  game.wave = 1; game.distance = 0;
  game.maxHp = 100 + getSkillLv('root') * 20 + getSkillLv('hp1') * 40;
  game.hp = game.maxHp;
  game.isWaveActive = false; game.selectedSocket = 0;
  game.unlockedTowers = ['basic']; game.enemies = []; game.bullets = [];

  const bonus = getSkillLv('blk1');
  game.inventory = [
    { ...BLOCK_MASTER[0], val: 2 + bonus, name: `${2 + bonus}`, desc: `数値 ${2 + bonus}` },
    { ...BLOCK_MASTER[1], val: 3 + bonus, name: `${3 + bonus}`, desc: `数値 ${3 + bonus}` },
    { ...BLOCK_MASTER[5] }
  ];
  for (let i = 0; i < getSkillLv('mult'); i++) {
    game.inventory.push({ ...BLOCK_MASTER[5] });
  }
  initSockets(); prepareNextWaveInfo(); updateUI();
}

function prepareNextWaveInfo() {
  const dirs = [
    { name: '上(北)', angle: -Math.PI / 2 }, { name: '右(東)', angle: 0 },
    { name: '下(南)', angle: Math.PI / 2 }, { name: '左(西)', angle: Math.PI },
    { name: '全方向包囲', angle: null }
  ];
  const pick = game.wave % 3 === 0 ? dirs[4] : dirs[Math.floor(Math.random() * 4)];
  game.waveDirAngle = pick.angle; game.waveDirName = pick.name;
  document.getElementById('btn-wave').disabled = false;
  document.getElementById('wave-warning').innerText = `⚠ 次WAVE予告: 【${game.waveDirName}】から接近！`;
}

function startNextWave() {
  if (game.isWaveActive) return;
  game.isWaveActive = true;
  document.getElementById('btn-wave').disabled = true;
  document.getElementById('wave-warning').innerText = `⚔ WAVE ${game.wave} 迎撃中！`;
  const count = 5 + game.wave * 2;
  const baseHp = Math.floor(12 * Math.pow(1.45, game.wave - 1));
  game.spawnQueue = [];

  for (let i = 0; i < count; i++) {
    const isLast = (i === count - 1);
    let sides = 3; // 最弱は三角形(3)
    let hpMult = 1;
    let speed = 0.9 + Math.min(0.6, game.wave * 0.04);
    let size = 12;
    let color = '#ef476f';

    if (isLast && game.wave % 3 === 0) {
      // 3ウェーブごとの大ボス：六角形(6)
      sides = 6; hpMult = 6; speed = 0.35; size = 22; color = '#ffd166';
    } else if (isLast && game.wave >= 2) {
      // ウェーブ最後の強敵：五角形(5)
      sides = 5; hpMult = 3.2; speed = 0.45; size = 18; color = '#f72585';
    } else if (game.wave >= 3 && i % 3 === 0) {
      // 中盤以降の中堅雑魚：四角形(4)
      sides = 4; hpMult = 1.8; speed = 0.7; size = 14; color = '#ff9f1c';
    }

    game.spawnQueue.push({
      sides: sides,
      hp: Math.floor(baseHp * hpMult),
      maxHp: Math.floor(baseHp * hpMult),
      speed: speed,
      size: size,
      color: color
    });
  }
  game.spawnTimer = 0;
}

function calcTowerPower(socket) {
  if (!socket.towerType) return 0;
  const vals = socket.slots.map((invIdx, idx) => {
    if (invIdx === null) return 0;
    const b = game.inventory[invIdx];
    if (!b) return 0;
    if (b.type === 'num' || b.type === 'mult') return b.val;
    if (b.spec === 'copy') return idx > 0 ? getSingleVal(socket, idx - 1) : 1;
    if (b.spec === 'pow') return 'POW';
    return 1;
  });
  const a = vals[0] || 0, b = vals[1] || 0, c = vals[2];
  const bonusMult = 1 + getSkillLv('root') * 0.05 + getSkillLv('atk1') * 0.15;
  const critMult = 1 + getSkillLv('crit') * 0.25;

  if (socket.towerType === 'sniper') {
    const mA = a || 1, mB = b || 1, mC = c === 'POW' ? (mA * mB) : (c || 1);
    return Math.round(mA * mB * mC * bonusMult * critMult);
  }
  if (socket.towerType === 'gatling') {
    const sum = (typeof a === 'number' ? a : 0) + (typeof b === 'number' ? b : 0) + (typeof c === 'number' ? c : 1);
    return Math.max(1, Math.round(sum * bonusMult));
  }
  const sumAB = (typeof a === 'number' ? a : 0) + (typeof b === 'number' ? b : 0);
  if (c === 'POW') return Math.round(Math.pow(sumAB, 2) * bonusMult * critMult);
  const multC = (typeof c === 'number' && c > 0) ? c : 1;
  return Math.round(sumAB * multC * bonusMult);
}

function getSingleVal(socket, idx) {
  const invIdx = socket.slots[idx];
  if (invIdx === null) return 1;
  const b = game.inventory[invIdx];
  return (b && typeof b.val === 'number') ? b.val : 1;
}

function updateBattle() {
  if (!game.isWaveActive) return;

  game.distance += 0.2;
  document.getElementById('ui-dist').innerText = Math.floor(game.distance);

  if (game.spawnQueue.length > 0) {
    game.spawnTimer--;
    if (game.spawnTimer <= 0) {
      const data = game.spawnQueue.shift();
      const angle = game.waveDirAngle !== null ? game.waveDirAngle + (Math.random() - 0.5) * 0.8 : Math.random() * Math.PI * 2;
      game.enemies.push({
        x: 270 + Math.cos(angle) * 300, y: 270 + Math.sin(angle) * 300,
        sides: data.sides, hp: data.hp, maxHp: data.maxHp,
        speed: data.speed, size: data.size, color: data.color, slowTimer: 0
      });
      game.spawnTimer = 35;
    }
  }

  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    const dx = 270 - e.x, dy = 270 - e.y, dist = Math.hypot(dx, dy);
    const spd = e.slowTimer > 0 ? e.speed * 0.45 : e.speed;
    if (e.slowTimer > 0) e.slowTimer--;
    e.x += (dx / dist) * spd; e.y += (dy / dist) * spd;
    if (dist < 28) {
      game.hp -= (e.sides >= 5 ? 25 : 15);
      game.enemies.splice(i, 1); updateUI();
      if (game.hp <= 0) { game.isWaveActive = false; openSkillTree(true); return; }
    }
  }

  const spdMult = Math.max(0.5, 1 - getSkillLv('spd1') * 0.08);
  game.sockets.forEach(s => {
    if (!s.towerType) return;
    const power = calcTowerPower(s);
    if (power <= 0) return;
    if (s.cooldown > 0) { s.cooldown--; return; }
    const t = TOWER_TYPES[s.towerType];
    let target = null, minDist = Infinity;
    game.enemies.forEach(e => {
      const dFromTower = Math.hypot(e.x - s.x, e.y - s.y);
      const dFromCore = Math.hypot(e.x - 270, e.y - 270);
      if (dFromTower <= t.range && dFromCore < minDist) { minDist = dFromCore; target = e; }
    });
    if (target) {
      const dmg = s.towerType === 'gatling' ? Math.max(1, Math.floor(power / 2)) : power;
      const baseRate = s.towerType === 'gatling' ? Math.max(6, 55 - power * 2) : t.fireRate;
      game.bullets.push({ x: s.x, y: s.y, tx: target.x, ty: target.y, target: target, dmg: dmg, color: t.color, isFrost: s.towerType === 'frost' });
      s.cooldown = Math.max(4, Math.round(baseRate * spdMult));
    }
  });

  for (let i = game.bullets.length - 1; i >= 0; i--) {
    const b = game.bullets[i];
    const tx = b.target && b.target.hp > 0 ? b.target.x : b.tx;
    const ty = b.target && b.target.hp > 0 ? b.target.y : b.ty;
    const dx = tx - b.x, dy = ty - b.y, dist = Math.hypot(dx, dy);
    if (dist < 10) {
      if (b.target && b.target.hp > 0) {
        b.target.hp -= b.dmg;
        if (b.isFrost) b.target.slowTimer = 90;
        if (b.target.hp <= 0) {
          const idx = game.enemies.indexOf(b.target);
          if (idx !== -1) game.enemies.splice(idx, 1);
        }
      }
      game.bullets.splice(i, 1);
    } else { b.x += (dx / dist) * 7; b.y += (dy / dist) * 7; }
  }

  if (game.spawnQueue.length === 0 && game.enemies.length === 0) {
    game.isWaveActive = false; showWaveReward();
  }
}
