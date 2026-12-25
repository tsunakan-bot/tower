function spawnDamagePopup(x, y, amount, isCoin = false) {
  const isMega = amount >= 1000000;
  const isCrit = amount >= 100000;

  if (isMega) game.shakeTimer = Math.max(game.shakeTimer, 10);
  else if (isCrit) game.shakeTimer = Math.max(game.shakeTimer, 5);

  // 画面上のポップアップ数を制限して重くならないようにする
  if (game.popups.length > 35) game.popups.shift();

  game.popups.push({
    x: x + (Math.random() - 0.5) * 14,
    y: y - 10,
    text: isCoin ? `+${formatNum(amount)}G` : (isMega ? `${formatNum(amount)}!!` : formatNum(amount)),
    color: isCoin ? '#fee440' : (isMega ? '#ff0054' : (isCrit ? '#ffd166' : '#ffffff')),
    scale: isMega ? 1.5 : (isCrit ? 1.25 : 1.0),
    life: 28
  });
}

function damageEnemy(enemy, amount, isFrost) {
  if (!enemy || enemy.hp <= 0) return;
  enemy.hp -= amount;
  spawnDamagePopup(enemy.x, enemy.y, amount, false);

  if (isFrost) enemy.slowTimer = 90;
  if (enemy.hp <= 0) {
    SFX.kill();
    meta.stats.totalKills++;
    const idx = game.enemies.indexOf(enemy);
    if (idx !== -1) game.enemies.splice(idx, 1);
  }
}

function updateBattle() {
  if (game.shakeTimer > 0) game.shakeTimer--;

  // ダメージポップアップのアニメーション更新
  for (let i = game.popups.length - 1; i >= 0; i--) {
    const p = game.popups[i];
    p.y -= 0.9;
    p.life--;
    if (p.life <= 0) game.popups.splice(i, 1);
  }

  if (!game.isWaveActive) return;

  const mult = game.speedMult;
  game.distance += 0.2 * mult;
  if (game.distance > meta.stats.bestDist) meta.stats.bestDist = game.distance;
  document.getElementById('ui-dist').innerText = formatNum(game.distance);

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
    if ((e.sides === 9 || e.sides >= 15) && e.hp < e.maxHp) {
      e.hp = Math.min(e.maxHp, e.hp + (e.maxHp * 0.0025) * mult);
    }

    const dx = 270 - e.x, dy = 270 - e.y, dist = Math.hypot(dx, dy);
    const spd = (e.slowTimer > 0 ? e.speed * 0.45 : e.speed) * mult;
    if (e.slowTimer > 0) e.slowTimer -= mult;
    e.x += (dx / dist) * spd; e.y += (dy / dist) * spd;

    if (dist < 28) {
      SFX.damage();
      game.shakeTimer = 8;
      const rawDmg = e.sides >= 12 ? 50 : (e.sides >= 8 ? 35 : (e.sides >= 5 ? 25 : 15));
      game.hp -= Math.max(1, Math.round(rawDmg * dmgReduce));
      game.enemies.splice(i, 1); updateUI();
      if (game.hp <= 0) {
        game.isWaveActive = false;
        setBgmMode('prep');
        saveMeta();
        submitOnlineScore();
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
          const targets = game.enemies.filter(e => Math.hypot(e.x - b.x, e.y - b.y) <= 65);
          targets.forEach(e => damageEnemy(e, b.dmg, false));
          SFX.kill();
        } else if (b.kind === 'miner') {
          const gain = Math.max(1, Math.floor(Math.sqrt(b.dmg)));
          meta.coins += gain;
          document.getElementById('ui-coin').innerText = formatNum(meta.coins);
          spawnDamagePopup(hitEnemy.x, hitEnemy.y - 12, gain, true);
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
