const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const TOWER_TYPES = {
  basic: {
    id: 'basic', name: '基本砲台', color: '#4cc9f0',
    formulaText: '(A + B) × C', desc: 'バランス型。数値そのままの威力の弾を撃つ',
    fireRate: 50, range: 220
  },
  gatling: {
    id: 'gatling', name: '連射ガトリング', color: '#ffd166',
    formulaText: 'A + B + C (連射)', desc: '合計値が高いほど超高速連射！(単発威力は固定)',
    fireRate: 60, range: 190
  },
  sniper: {
    id: 'sniper', name: '乗算スナイパー', color: '#f72585',
    formulaText: 'A × B × C', desc: '全枠掛け算の超火力砲！発射間隔は遅い',
    fireRate: 110, range: 260
  },
  frost: {
    id: 'frost', name: '氷結タワー', color: '#a8dadc',
    formulaText: '(A + B) × C (減速)', desc: '範囲内の敵を遅くし、ダメージを与える',
    fireRate: 70, range: 170
  }
};

const BLOCK_MASTER = [
  { id: 'n2', name: '2', desc: '数値 2', type: 'num', val: 2 },
  { id: 'n3', name: '3', desc: '数値 3', type: 'num', val: 3 },
  { id: 'n5', name: '5', desc: '数値 5', type: 'num', val: 5 },
  { id: 'n8', name: '8', desc: '数値 8', type: 'num', val: 8 },
  { id: 'n12', name: '12', desc: '数値 12', type: 'num', val: 12 },
  { id: 'm2', name: '×2', desc: '2倍にする', type: 'mult', val: 2 },
  { id: 'm3', name: '×3', desc: '3倍にする', type: 'mult', val: 3 },
  { id: 'pow', name: '^2', desc: '2乗する(強力)', type: 'spec', spec: 'pow' },
  { id: 'copy', name: '左コピー', desc: '左の枠と同じ値', type: 'spec', spec: 'copy' }
];

let meta = {
  coins: 0,
  hpLv: 0,
  atkLv: 0,
  blockLv: 0
};

let game = {
  wave: 1,
  distance: 0,
  hp: 100,
  maxHp: 100,
  isWaveActive: false,
  selectedSocket: null,
  unlockedTowers: ['basic'],
  inventory: [],
  sockets: [],
  enemies: [],
  bullets: [],
  spawnQueue: [],
  spawnTimer: 0,
  waveDirAngle: 0,
  waveDirName: '北(上)'
};
