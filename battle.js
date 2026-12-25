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
      towerType: null, slots: [null, null, null], cooldown: 0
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
  game.enemies = []; game.bullets = [];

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
  setBgmMode('prep');
  if (game.wave > meta.stats.bestWave) {
    meta.stats.bestWave = game.wave;
    saveMeta();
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
    ? `🚨 BOSS WAVE予告: 【大ボス＆全方向包囲】が接近！`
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
  const baseHp = Math.floor(12 * Math.pow(1.45, game.wave - 1));
  game.spawnQueue = [];

  for (let i = 0; i < count; i++) {
    const isLast = (i === count - 1);
    let sides = 3, hpMult = 1, speed = 0.9 + Math.min(0.6, game.wave * 0.04), size = 12, color = '#ef476f';

    if (isLast && game.wave >= 9 && isBossWave) {
      sides = 10; hpMult = 14; speed = 0.28; size = 26; color = '#ffffff';
    } else if (isLast && isBossWave) {
      sides = 6; hpMult = 6; speed = 0.35; size = 22; color = '#ffd166';
    } else if (isLast && game.wave >= 2) {
      sides = 5; hpMult = 3.2; speed = 0.45; size = 18; color = '#f72585';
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

function damageEnemy(enemy, amount, isFrost) {
  if (!enemy || enemy.hp <= 0) return;
  enemy.hp -= amount;
  if (isFrost) enemy.slowTimer = 90;
  if (enemy.hp <= 0) {
    SFX.kill();
    meta.stats.totalKills++;
    const idx = game.enemies.indexOf(enemy);
    if (idx !== -1) game.enemies.splice(idx, 1);
  }
}

function updateBattle() {
  if (!game.isWaveActive) return;

  const mult = game.speedMult;
  game.distance += 0.2 * mult;
  if (game.distance > meta.stats.bestDist) meta.stats.bestDist = game.distance;
  document.getElementById('ui-dist').innerText = Math.floor(game.distance);

  if (game.spawnQueue.length > 0) {
    game.spawnTimer -= mult;
    if (game.spawnTimer <= 0) {
      const data = game.spawnQueue.shift();
      meta.seenEnemies[data.sides] = true;
      const angle = game.waveDirAngle !== null ? game.waveDirAngle + (Math.random() - 0.5) * 0.8 : Math.random() * Math.PI * 2;
      game.enemies.push({
        x: 270 + Math.cos(angle) * 300, y: 270 + Math.sin(angle) * 300,
        sides: data.sides, hp: data.hp, maxHp: data.maxHp,
        speed: data.speed, size: data.size, color: data.color, slowTimer: 0
      });
      game.spawnTimer = 35;
    }
  }

  const dmgReduce = Math.max(0.4, 1 - getSkillLv('guard') * 0.2);

  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    if (e.sides === 9 && e.hp < e.maxHp) {
      e.hp = Math.min(e.maxHp, e.hp + (e.maxHp * 0.002) * mult);
    }

    const dx = 270 - e.x, dy = 270 - e.y, dist = Math.hypot(dx, dy);
    const spd = (e.slowTimer > 0 ? e.speed * 0.45 : e.speed) * mult;
    if (e.slowTimer > 0) e.slowTimer -= mult;
    e.x += (dx / dist) * spd; e.y += (dy / dist) * spd;

    if (dist < 28) {
      SFX.damage();
      const rawDmg = e.sides >= 8 ? 35 : (e.sides >= 5 ? 25 : 15);
      game.hp -= Math.max(1, Math.round(rawDmg * dmgReduce));
      game.enemies.splice(i, 1); updateUI();
            if (game.hp <= 0) {
        game.isWaveActive = false;
        setBgmMode('prep');
        saveMeta();
        submitOnlineScore(); // ハイスコアをランキングへ送信
        openSkillTree(true);
        return;
      }
    }
  }

  const spdSkillMult = Math.max(0.35, (1 - getSkillLv('spd1') * 0.08) * (1 - getSkillLv('haste') * 0.15));
  const bulletSpd = 7 + getSkillLv('blt') * 2;

  game.sockets.forEach(s => {
    if (!s.towerType) return;
    if (s.cooldown > 0) { s.cooldown--; return; }

    const power = calcTowerPower(s, true);
    if (power <= 0) return;

    const t = TOWER_TYPES[s.towerType];
    const syn = getAdjacentSynergy(s.index);
    const maxRange = t.range + syn.rangeBonus;

    let target = null, minDist = Infinity;
    game.enemies.forEach(e => {
      const dFromTower = Math.hypot(e.x - s.x, e.y - s.y);
      const dFromCore = Math.hypot(e.x - 270, e.y - 270);
      if (dFromTower <= maxRange && dFromCore < minDist) { minDist = dFromCore; target = e; }
    });

    if (target) {
      SFX.shoot(s.towerType);
      const dmg = s.towerType === 'gatling' ? Math.max(1, Math.floor(power / 2)) : power;
      const baseRate = s.towerType === 'gatling' ? Math.max(4, 55 - power * 2) : t.fireRate;
      const ang = Math.atan2(target.y - s.y, target.x - s.x);

      game.bullets.push({
        x: s.x, y: s.y,
        vx: Math.cos(ang) * bulletSpd,
        vy: Math.sin(ang) * bulletSpd,
        target: target, dmg: dmg, color: t.color,
        kind: s.towerType, life: 45, hitList: []
      });
      s.cooldown = Math.max(3, Math.round((baseRate * spdSkillMult) / syn.speedMult));
    }
  });

  for (let i = game.bullets.length - 1; i >= 0; i--) {
    const b = game.bullets[i];

    // 貫通レーザーは直進し、それ以外は追尾
    if (b.kind === 'laser') {
      b.x += b.vx * 1.4;
      b.y += b.vy * 1.4;
      b.life--;
      for (let j = game.enemies.length - 1; j >= 0; j--) {
        const e = game.enemies[j];
        if (!b.hitList.includes(e) && Math.hypot(e.x - b.x, e.y - b.y) <= e.size + 8) {
          b.hitList.push(e);
          damageEnemy(e, b.dmg, false);
          SFX.hit();
        }
      }
      if (b.life <= 0) game.bullets.splice(i, 1);
      continue;
    }

    if (b.target && b.target.hp > 0) {
      const ang = Math.atan2(b.target.y - b.y, b.target.x - b.x);
      const spd = Math.hypot(b.vx, b.vy);
      b.vx = Math.cos(ang) * spd;
      b.vy = Math.sin(ang) * spd;
    }
    b.x += b.vx;
    b.y += b.vy;
    b.life--;

    // 敵との命中判定
    let hitEnemy = null;
    for (let j = 0; j < game.enemies.length; j++) {
      const e = game.enemies[j];
      if (Math.hypot(e.x - b.x, e.y - b.y) <= e.size + 6) {
        hitEnemy = e;
        break;
      }
    }

    if (hitEnemy || b.life <= 0) {
      if (hitEnemy) {
        if (b.kind === 'splash') {
          // 範囲爆撃：着弾地点から半径65px以内のすべての敵にダメージ
          const targets = game.enemies.filter(e => Math.hypot(e.x - b.x, e.y - b.y) <= 65);
          targets.forEach(e => damageEnemy(e, b.dmg, false));
          SFX.kill();
        } else if (b.kind === 'miner') {
          // コイン採掘：出力に応じたコインを獲得＋少ダメージ
          const gain = Math.max(1, Math.floor(Math.sqrt(b.dmg)));
          meta.coins += gain;
          document.getElementById('ui-coin').innerText = meta.coins;
          damageEnemy(hitEnemy, Math.max(1, Math.floor(b.dmg * 0.4)), false);
          SFX.hit();
        } else {
          damageEnemy(hitEnemy, b.dmg, b.kind === 'frost');
          SFX.hit();
        }
      }
      game.bullets.splice(i, 1);
    }
  }

  if (game.spawnQueue.length === 0 && game.enemies.length === 0) {
    game.isWaveActive = false;
    saveMeta();
    setBgmMode('prep');
    showWaveReward();
  }
}
