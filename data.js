const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const TOWER_TYPES = {
  basic: { id: 'basic', name: '基本六角砲', color: '#4cc9f0', formulaText: '(A + B) × C', desc: 'バランス型。数値そのままの威力', fireRate: 50, range: 220 },
  gatling: { id: 'gatling', name: '連射ヘックス', color: '#ffd166', formulaText: 'A + B + C (連射)', desc: '合計値が高いほど超高速連射！', fireRate: 60, range: 190 },
  sniper: { id: 'sniper', name: '乗算プリズム', color: '#f72585', formulaText: 'A × B × C', desc: '全枠掛け算の超火力！発射は遅い', fireRate: 110, range: 260 },
  frost: { id: 'frost', name: '氷結クリスタル', color: '#a8dadc', formulaText: '(A + B) × C (減速)', desc: '敵を遅くしダメージを与える', fireRate: 70, range: 170 }
};

const BLOCK_MASTER = [
  { id: 'n2', name: '2', desc: '数値 2', type: 'num', val: 2 },
  { id: 'n3', name: '3', desc: '数値 3', type: 'num', val: 3 },
  { id: 'n5', name: '5', desc: '数値 5', type: 'num', val: 5 },
  { id: 'n8', name: '8', desc: '数値 8', type: 'num', val: 8 },
  { id: 'n12', name: '12', desc: '数値 12', type: 'num', val: 12 },
  { id: 'm2', name: '×2', desc: '2倍にする', type: 'mult', val: 2 },
  { id: 'm3', name: '×3', desc: '3倍にする', type: 'mult', val: 3 },
  { id: 'pow', name: '^2', desc: '2乗する', type: 'spec', spec: 'pow' },
  { id: 'copy', name: '左コピー', desc: '左枠と同じ値', type: 'spec', spec: 'copy' }
];

const SKILL_NODES = [
  { id: 'root', name: 'コア起動', desc: '最大HP +20 / 全出力 +5%', x: 50, y: 14, maxLv: 5, baseCost: 10, parent: null },
  { id: 'atk1', name: '出力増幅', desc: '全タワー出力 +15%', x: 20, y: 40, maxLv: 5, baseCost: 15, parent: 'root' },
  { id: 'spd1', name: '装填速度', desc: '攻撃間隔 -8%短縮', x: 15, y: 68, maxLv: 4, baseCost: 25, parent: 'atk1' },
  { id: 'crit', name: '極限乗算', desc: '乗算・2乗系の威力 +25%', x: 28, y: 88, maxLv: 3, baseCost: 40, parent: 'atk1' },
  { id: 'blk1', name: '初期数値+', desc: '初期ブロック数値 +1', x: 50, y: 42, maxLv: 5, baseCost: 20, parent: 'root' },
  { id: 'mult', name: '初期倍率', desc: '初期デッキに[×2]を追加', x: 50, y: 74, maxLv: 2, baseCost: 45, parent: 'blk1' },
  { id: 'hp1', name: '六角装甲', desc: 'コア最大HP +40', x: 80, y: 40, maxLv: 5, baseCost: 15, parent: 'root' },
  { id: 'coin1', name: '採掘効率', desc: '獲得コイン +25%', x: 85, y: 68, maxLv: 4, baseCost: 25, parent: 'hp1' },
  { id: 'regen', name: '自動修復', desc: 'WAVEクリア時にHP15回復', x: 72, y: 88, maxLv: 3, baseCost: 35, parent: 'hp1' }
];

let meta = JSON.parse(localStorage.getItem('hexFormulaMeta')) || { coins: 0, skills: {} };
function saveMeta() { localStorage.setItem('hexFormulaMeta', JSON.stringify(meta)); }
function getSkillLv(id) { return meta.skills[id] || 0; }

let game = {
  wave: 1, distance: 0, hp: 100, maxHp: 100, isWaveActive: false,
  selectedSocket: 0, unlockedTowers: ['basic'], inventory: [],
  sockets: [], enemies: [], bullets: [], spawnQueue: [], spawnTimer: 0,
  waveDirAngle: 0, waveDirName: '上(北)'
};
