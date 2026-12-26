function getFormationBonus() {
  const types = game.sockets.map(s => s.towerType);
  const builtCount = types.filter(t => t !== null).length;

  if (builtCount === 6 && new Set(types).size === 6) {
    return { name: '🌈 オール・エレメント (全種揃い)', mult: 2.0 };
  }
  if (builtCount === 6 && new Set(types).size === 1) {
    return { name: '✡ ヘキサ・ユニティ (6基統一)', mult: 2.5 };
  }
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
    nb.slots.forEach((invIdx, sIdx) => {
      if (sIdx < 3 && invIdx !== null && game.inventory[invIdx] && typeof game.inventory[invIdx].val === 'number') {
        total += game.inventory[invIdx].val;
      }
    });
  });
  return Math.max(1, Math.floor(total * 0.25));
}

function calcTowerPower(socket, isAttacking = false) {
  if (!socket.towerType) return 0;
  meta.seenTowers[socket.towerType] = true;

  const resolveSlotVal = (idx) => {
    const invIdx = socket.slots[idx];
    if (invIdx === null) return 0;
    const b = game.inventory[invIdx];
    if (!b) return 0;
    if (b.type === 'num' || b.type === 'mult') return b.val;
    if (b.spec === 'copy') return idx > 0 ? getSingleVal(socket, idx - 1, true) : 1;
    if (b.spec === 'rng') return isAttacking ? (Math.floor(Math.random() * 20) + 1) : 10;
    if (b.spec === 'echo') return getNeighborEchoVal(socket.index);
    return 0;
  };

  const a = resolveSlotVal(0);
  const b = resolveSlotVal(1);

  const slotCBlock = socket.slots[2] !== null ? game.inventory[socket.slots[2]] : null;
  const cVal = resolveSlotVal(2);

  // 枠P：累乗専用（未装着なら ^1、上限 ^3）
  const powBlock = socket.slots[3] !== null ? game.inventory[socket.slots[3]] : null;
  const p = (powBlock && powBlock.type === 'pow') ? Math.min(3, powBlock.val) : 1;

  const bonusMult = 1 + getSkillLv('root') * 0.05 + getSkillLv('atk1') * 0.15;
  const overMult = 1 + getSkillLv('over') * 0.20;
  const infMult = 1 + getSkillLv('infinity') * 0.10;
  const critMult = 1 + getSkillLv('crit') * 0.25;
  const syn = getAdjacentSynergy(socket.index);
  const form = getFormationBonus();

  // タワーごとの数式に当てはめる
  let baseFormulaVal = 0;
  if (socket.towerType === 'gatling') {
    // 連射ヘックス：(A + B + C)
    baseFormulaVal = a + b + cVal;
  } else if (socket.towerType === 'sniper') {
    // 乗算プリズム：(A × B × C) ※枠Cに普通の数も乗算も入る
    const mA = a > 0 ? a : 1;
    const mB = b > 0 ? b : 1;
    const mC = cVal > 0 ? cVal : 1;
    baseFormulaVal = mA * mB * mC;
  } else {
    // その他（基本六角砲など）：((A + B) × C)
    const multC = (slotCBlock && slotCBlock.type === 'mult') ? slotCBlock.val : 1;
    baseFormulaVal = (a + b) * multC;
  }

  // 数式の最後に累乗を1つ適用
  let poweredVal = Math.pow(Math.max(0, baseFormulaVal), p);

  const hasMultOrPow = ((slotCBlock && slotCBlock.type === 'mult') || p > 1 || socket.towerType === 'sniper');
  const effectiveCrit = hasMultOrPow ? critMult : 1.0;

  const raw = poweredVal * bonusMult * effectiveCrit;
  const finalPow = Math.round(raw * syn.powerMult * overMult * infMult * form.mult);

  if (finalPow > meta.stats.maxPower) {
    meta.stats.maxPower = finalPow;
  }
  return finalPow;
}
