const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const TOWER_TYPES = {
  basic: {
    id: 'basic', name: '基本六角砲', color: '#4cc9f0',
    formulaText: '(A + B) × C', desc: 'バランス型。数値そのままの威力',
    synergyDesc: '隣接：隣のタワーの攻撃力 +25%',
    fireRate: 50, range: 220
  },
  gatling: {
    id: 'gatling', name: '連射ヘックス', color: '#ffd166',
    formulaText: 'A + B + C (連射)', desc: '合計値が高いほど超高速連射！',
    synergyDesc: '隣接：隣のタワーの連射速度 +20%',
    fireRate: 60, range: 190
  },
  sniper: {
    id: 'sniper', name: '乗算プリズム', color: '#f72585',
    formulaText: 'A × B × C', desc: '全枠掛け算の超火力！発射は遅い',
    synergyDesc: '隣接：隣のタワーの射程と威力 +20%',
    fireRate: 110, range: 260
  },
  frost: {
    id: 'frost', name: '氷結クリスタル', color: '#a8dadc',
    formulaText: '(A + B) × C (減速)', desc: '敵を遅くしダメージを与える',
    synergyDesc: '隣接：同じ種類の隣接で効果2倍！',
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
  { id: 'pow', name: '^2', desc: '2乗する', type: 'spec', spec: 'pow' },
  { id: 'copy', name: '左コピー', desc: '左枠と同じ値', type: 'spec', spec: 'copy' }
];

// 中心から5方向（星型）に伸びる種類別スキルツリー
const SKILL_NODES = [
  // 中心核
  { id: 'root', cat: '核', name: '★星核起動', desc: '全能力の起点。最大HP +20 / 全出力 +5%', x: 50, y: 50, maxLv: 5, baseCost: 10, parent: null },

  // ① 上頂点（火力・攻撃特化）
  { id: 'atk1', cat: '攻撃', name: '火力増幅', desc: '全タワー出力 +15%', x: 50, y: 27, maxLv: 5, baseCost: 15, parent: 'root' },
  { id: 'crit', cat: '攻撃', name: '極限乗算', desc: '乗算・2乗系の威力 +25%', x: 50, y: 10, maxLv: 3, baseCost: 35, parent: 'atk1' },

  // ② 右上頂点（連射・速度特化）
  { id: 'spd1', cat: '速度', name: '装填加速', desc: '攻撃間隔 -8%短縮', x: 74, y: 41, maxLv: 4, baseCost: 20, parent: 'root' },
  { id: 'blt', cat: '速度', name: '高速弾体', desc: '弾速アップ＆連射上限解放', x: 90, y: 34, maxLv: 3, baseCost: 35, parent: 'spd1' },

  // ③ 右下頂点（隣接シナジー特化）
  { id: 'syn1', cat: '連携', name: '六角共鳴', desc: '隣接ボーナスの効果量 +30%', x: 66, y: 71, maxLv: 4, baseCost: 20, parent: 'root' },
  { id: 'syn2', cat: '連携', name: '同種共振', desc: '同じタワーを隣に置くと出力 +30%', x: 78, y: 88, maxLv: 3, baseCost: 40, parent: 'syn1' },

  // ④ 左下頂点（装甲・経済特化）
  { id: 'hp1', cat: '防衛', name: '六角装甲', desc: 'コア最大HP +40', x: 34, y: 71, maxLv: 5, baseCost: 15, parent: 'root' },
  { id: 'coin1', cat: '防衛', name: '星屑採掘', desc: '獲得コイン +25% / WAVE回復+10', x: 22, y: 88, maxLv: 4, baseCost: 30, parent: 'hp1' },

  // ⑤ 左上頂点（数式・ブロック特化）
  { id: 'blk1', cat: '数式', name: '初期数値+', desc: '初期ブロック数値 +1', x: 26, y: 41, maxLv: 5, baseCost: 20, parent: 'root' },
  { id: 'mult', cat: '数式', name: '初期倍率', desc: '初期デッキに[×2]を追加', x: 10, y: 34, maxLv: 2, baseCost: 45, parent: 'blk1' }
];

let meta = JSON.parse(localStorage.getItem('hexFormulaMetaV2')) || { coins: 0, skills: {} };
function saveMeta() { localStorage.setItem('hexFormulaMetaV2', JSON.stringify(meta)); }
function getSkillLv(id) { return meta.skills[id] || 0; }

let game = {
  wave: 1, distance: 0, hp: 100, maxHp: 100, isWaveActive: false,
  selectedSocket: 0, unlockedTowers: ['basic'], inventory: [],
  sockets: [], enemies: [], bullets: [], spawnQueue: [], spawnTimer: 0,
  waveDirAngle: 0, waveDirName: '上(北)'
};
