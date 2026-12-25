// 6つの台座配置から特殊陣形（フォーメーション）を判定
function getFormationBonus() {
  const types = game.sockets.map(s => s.towerType);
  const builtCount = types.filter(t => t !== null).length;

  // ① 6台座すべて埋まっていて、すべて違う種類（虹色陣形）
  if (builtCount === 6 && new Set(types).size === 6) {
    return { name: '🌈 オール・エレメント (全種揃い)', mult: 2.0 };
  }

  // ② 6台座すべて埋まっていて、すべて同じ種類（六芒星統一陣形）
  if (builtCount === 6 && new Set(types).size === 1) {
    return { name: '✡ ヘキサ・ユニティ (6基統一)', mult: 2.5 };
  }

  // ③ 1つ飛ばし（0-2-4 または 1-3-5）で同じ種類のタワーが3基揃っている（三角形結界）
  const triA = (types[0] && types[0] === types[2] && types[2] === types[4]);
  const triB = (types[1] && types[1] === types[3] && types[3] === types[5]);
  if (triA || triB) {
    return { name: '△ トライアングル結界 (3点共鳴)', mult: 1.5 };
  }

  return { name: 'なし', mult: 1.0 };
}

function getAdjacentSynergy(socketIdx) {
  const self = game.sockets[socketIdx];
  let powerMult = 1.0, speedMult = 1.0, rangeBonus = 0, hasLink = false;
  if (!self || !self.towerType) return { powerMult, speedMult, rangeBonus, hasLink };

  const synBoost = 1 + getSkillLv('syn1') * 0.3;
  const sameBoost = getSkillLv('syn2') * 0.3;
  const neighbors = [(socketIdx + 5) % 6, (socketIdx + 1) % 6];

  neighbors.forEach(nIdx => {
    const nb = game.sockets[nIdx];
    if (!nb || !nb.towerType) return;
    hasLink = true;
    if (nb.towerType === 'basic') powerMult += 0.25 * synBoost;
    if (nb.towerType === 'gatling') speedMult += 0.20 * synBoost;
    if (nb.towerType === 'sniper') { powerMult += 0.20 * synBoost; rangeBonus += 25; }
    if (nb.towerType === 'frost' && self.towerType === 'frost') powerMult += 0.50 * synBoost;
    if (nb.towerType === 'splash') powerMult += 0.15 * synBoost;
    if (nb.towerType === 'laser') rangeBonus += 30;
    if (nb.towerType === 'miner') powerMult += 0.20 * synBoost;
    if (nb.towerType === self.towerType && sameBoost > 0) powerMult += sameBoost;
  });

  const hexAllLv = getSkillLv('hexall');
  if (hexAllLv > 0) {
    const builtCount = game.sockets.filter(s => s.towerType !== null).length;
    if (builtCount >= 3) powerMult += hexAllLv * 0.25;
  }

  return { powerMult, speedMult, rangeBonus, hasLink };
}

function getSingleVal(socket, idx, allowRecursion = true) {
  const invIdx = socket.slots[idx];
  if (invIdx === null) return 1;
  const b = game.inventory[invIdx];
  if (!b) return 1;
  if (typeof b.val === 'number') return b.val;
  if (b.spec === 'rng') return 10;
  if (b.spec === 'echo' && allowRecursion) return getNeighborEchoVal(socket.index);
  return 1;
}

function getNeighborEchoVal(socketIdx) {
  const neighbors = [(socketIdx + 5) % 6, (socketIdx + 1) % 6];
  let total = 0;
  neighbors.forEach(nIdx => {
    const nb = game.sockets[nIdx];
    if (!nb || !nb.towerType) return;
    nb.slots.forEach(invIdx => {
      if (invIdx !== null && game.inventory[invIdx] && typeof game.inventory[invIdx].val === 'number') {
        total += game.inventory[invIdx].val;
      }
    });
  });
  return Math.max(1, Math.floor(total * 0.25));
}

function calcTowerPower(socket, isAttacking = false) {
  if (!socket.towerType) return 0;
  meta.seenTowers[socket.towerType] = true;

  const vals = socket.slots.map((invIdx, idx) => {
    if (invIdx === null) return 0;
    const b = game.inventory[invIdx];
    if (!b) return 0;
    if (b.type === 'num' || b.type === 'mult') return b.val;
    if (b.spec === 'copy') return idx > 0 ? getSingleVal(socket, idx - 1, true) : 1;
    if (b.spec === 'rng') return isAttacking ? (Math.floor(Math.random() * 20) + 1) : 10;
    if (b.spec === 'echo') return getNeighborEchoVal(socket.index);
    if (b.spec === 'pow') return 'POW2';
    if (b.spec === 'pow3') return 'POW3';
    return 1;
  });

  const a = vals[0] || 0, b = vals[1] || 0, c = vals[2];
  const bonusMult = 1 + getSkillLv('root') * 0.05 + getSkillLv('atk1') * 0.15;
  const overMult = 1 + getSkillLv('over') * 0.20;
  const infMult = 1 + getSkillLv('infinity') * 0.10;
  const critMult = 1 + getSkillLv('crit') * 0.25;
  const syn = getAdjacentSynergy(socket.index);
  const form = getFormationBonus();

  let raw = 0;
  if (socket.towerType === 'sniper') {
    const mA = a || 1, mB = b || 1;
    let mC = (typeof c === 'number' && c > 0) ? c : 1;
    if (c === 'POW2') mC = mA * mB;
    if (c === 'POW3') mC = Math.pow(mA * mB, 2);
    raw = mA * mB * mC * bonusMult * critMult;
  } else if (socket.towerType === 'gatling') {
    const numC = typeof c === 'number' ? c : (c === 'POW2' ? 4 : (c === 'POW3' ? 8 : 1));
    const sum = (typeof a === 'number' ? a : 0) + (typeof b === 'number' ? b : 0) + numC;
    raw = Math.max(1, sum * bonusMult);
  } else {
    const sumAB = (typeof a === 'number' ? a : 0) + (typeof b === 'number' ? b : 0);
    if (c === 'POW2') raw = Math.pow(sumAB, 2) * bonusMult * critMult;
    else if (c === 'POW3') raw = Math.pow(sumAB, 3) * bonusMult * critMult;
    else raw = sumAB * ((typeof c === 'number' && c > 0) ? c : 1) * bonusMult;
  }

  const finalPow = Math.round(raw * syn.powerMult * overMult * infMult * form.mult);
  if (finalPow > meta.stats.maxPower) {
    meta.stats.maxPower = finalPow;
  }
  return finalPow;
}
