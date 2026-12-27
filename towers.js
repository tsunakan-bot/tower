window.GAME_TOWERS = [
  { id: 'basic', name: '基本六角砲', short: '基本砲', color: '#00f0ff', rate: 1.0, range: 195, formula: '((A + B) × C)^P', unlockLv: 0, desc: 'バランス型の標準砲台' },
  { id: 'rapid', name: '連射ヘックス', short: '連射砲', color: '#05ffa1', rate: 2.3, range: 175, formula: '(A + B + C)^P', unlockLv: 0, desc: '合計値が高いほど超高速連射！シールド破りに有効' },
  { id: 'prism', name: '乗算プリズム', short: '乗算砲', color: '#b537f2', rate: 0.45, range: 215, formula: '(A × B × C)^P', unlockLv: 0, desc: '低速だが超高火力！枠Cにも数字可' },
  { id: 'ice', name: '氷結クリスタル', short: '氷結砲', color: '#66ffff', rate: 1.15, range: 190, formula: '((A + B) × C)^P', unlockLv: 0, desc: '命中した敵を強力にスロー化' },
  { id: 'cannon', name: '範囲キャノン', short: '範囲砲', color: '#ff8800', rate: 0.78, range: 200, formula: '((A + B) × C)^P', unlockLv: 1, desc: '着弾時に周囲へ範囲爆発！分裂敵に有効' },
  { id: 'laser', name: '貫通レーザー', short: '貫通砲', color: '#ff2a6d', rate: 0.92, range: 245, formula: '((A + B) × C)^P', unlockLv: 1, desc: '直線上の敵を貫通し多段ヒット' },
  { id: 'miner', name: '星屑マイナー', short: '採掘砲', color: '#ffd600', rate: 0.88, range: 185, formula: '((A + B) × C)^P', unlockLv: 2, desc: '命中時に出力に応じたGOLD獲得' },
  { id: 'tesla', name: '連鎖テスラ', short: '電撃砲', color: '#33bbff', rate: 1.25, range: 205, formula: '((A + B) × C)^P', unlockLv: 2, desc: '着弾から最大4体の敵へ電撃が連鎖する' },
  { id: 'fact', name: '階乗オベリスク', short: '階乗砲', color: '#ff55ff', rate: 0.35, range: 220, formula: '((A + B)! × C)^P', unlockLv: 99, prestigeOnly: true, desc: '[転生限定]ロマン砲！(A+B)の階乗(最大12!)で天文学的火力' }
];
