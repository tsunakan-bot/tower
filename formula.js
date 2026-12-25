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
    if (nb.towerType === self.towerType && sameBoost > 0) powerMult += sameBoost;
  });

  const hexAllLv = getSkillLv('hexall');
  if (hexAllLv > 0) {
    const builtCount = game.sockets.filter(s => s.towerType !== null).length;
    if (builtCount >= 3) {
      powerMult += hexAllLv * 0.25;
    }
  }

  return { powerMult, speedMult, rangeBonus, hasLink };
}

function getSingleVal(socket, idx) {
  const invIdx = socket.slots[idx];
  if (invIdx === null) return 1;
  const b = game.inventory[invIdx];
  return (b && typeof b.val === 'number') ? b.val : 1;
}

function calcTowerPower(socket) {
  if (!socket.towerType) return 0;
  meta.seenTowers[socket.towerType] = true;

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
  const overMult = 1 + getSkillLv('over') * 0.20;
  const infMult = 1 + getSkillLv('infinity') * 0.10;
  const critMult = 1 + getSkillLv('crit') * 0.25;
  const syn = getAdjacentSynergy(socket.index);

  let raw = 0;
  if (socket.towerType === 'sniper') {
    const mA = a || 1, mB = b || 1, mC = c === 'POW' ? (mA * mB) : (c || 1);
    raw = mA * mB * mC * bonusMult * critMult;
  } else if (socket.towerType === 'gatling') {
    const sum = (typeof a === 'number' ? a : 0) + (typeof b === 'number' ? b : 0) + (typeof c === 'number' ? c : 1);
    raw = Math.max(1, sum * bonusMult);
  } else {
    const sumAB = (typeof a === 'number' ? a : 0) + (typeof b === 'number' ? b : 0);
    if (c === 'POW') raw = Math.pow(sumAB, 2) * bonusMult * critMult;
    else raw = sumAB * ((typeof c === 'number' && c > 0) ? c : 1) * bonusMult;
  }

  const finalPow = Math.round(raw * syn.powerMult * overMult * infMult);
  if (finalPow > meta.stats.maxPower) {
    meta.stats.maxPower = finalPow;
  }
  return finalPow;
}
