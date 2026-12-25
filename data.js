const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// インフレ数値を読みやすく短縮表示する関数 (例: 2500000 -> 2.50M)
function formatNum(num) {
  if (num < 10000) return Math.floor(num).toLocaleString();
  const units = [
    { val: 1e18, suffix: 'Qi' },
    { val: 1e15, suffix: 'Qa' },
    { val: 1e12, suffix: 'T' },
    { val: 1e9,  suffix: 'B' },
    { val: 1e6,  suffix: 'M' },
    { val: 1e3,  suffix: 'K' }
  ];
  for (let i = 0; i < units.length; i++) {
    if (num >= units[i].val) {
      return (num / units[i].val).toFixed(2) + units[i].suffix;
    }
  }
  return Math.floor(num).toString();
}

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
  },
  splash: {
    id: 'splash', name: '範囲キャノン', color: '#ff9f1c',
    formulaText: '(A + B) × C (爆風)', desc: '着弾時に周囲の敵へ範囲爆発ダメージ！',
    synergyDesc: '隣接：隣のタワーの攻撃力 +15%',
    fireRate: 75, range: 210
  },
  laser: {
    id: 'laser', name: '貫通レーザー', color: '#00f5d4',
    formulaText: '(A + B) × C (貫通)', desc: '発射したビームが敵を貫通し多段ヒット！',
    synergyDesc: '隣接：隣のタワーの射程 +30',
    fireRate: 85, range: 250
  },
  miner: {
    id: 'miner', name: '星屑マイナー', color: '#fee440',
    formulaText: '(A + B) × C (採掘)', desc: '命中するたび出力に応じたコインを獲得！',
    synergyDesc: '隣接：隣のタワーの攻撃力 +20%',
    fireRate: 90, range: 200
  }
};

// 全12種類の多角形エネミー図鑑（頂点が増えるほど強力・円は存在しない）
const ENEMY_CODEX = [
  { sides: 3, name: 'トライアングル (3頂点)', color: '#ef476f', desc: '最弱の偵察機。群れで押し寄せる基本エネミー。' },
  { sides: 4, name: 'スクエア (4頂点)', color: '#ff9f1c', desc: 'WAVE2から出現する標準機。少しタフな装甲を持つ。' },
  { sides: 5, name: 'ペンタゴン (5頂点)', color: '#f72585', desc: 'WAVE終盤に現れる重戦車。コアへの衝撃が大きい。' },
  { sides: 6, name: 'ヘキサゴン・ロード (6頂点)', color: '#ffd166', desc: '3WAVEごとに襲来する中ボス。高い耐久力を誇る。' },
  { sides: 7, name: 'ヘプタ・ランナー (7頂点)', color: '#06d6a0', desc: 'WAVE4から混ざる高速特攻機。素早く懐に潜り込む。' },
  { sides: 8, name: 'オクタ・フォート (8頂点)', color: '#b5179e', desc: 'WAVE5から出現する超重装甲要塞。非常に硬い。' },
  { sides: 9, name: 'ノナ・リジェネ (9頂点)', color: '#4cc9f0', desc: 'WAVE7から出現。時間経過でHPを自己修復する厄介な敵。' },
  { sides: 10, name: 'デカゴン・エンペラー (10頂点)', color: '#ffffff', desc: 'WAVE9のボス。10の頂点を持つ超巨大皇帝。' },
  { sides: 11, name: 'ヘンデカ・ファントム (11頂点)', color: '#7209b7', desc: 'WAVE11以降に出現。高速移動と高耐久を併せ持つ鋭角機。' },
  { sides: 12, name: 'ドデカ・タイタン (12頂点)', color: '#f77f00', desc: 'WAVE12のボス。12の角を持つ黄金の巨神。' },
  { sides: 15, name: 'ペンタデカ・アビス (15頂点)', color: '#00bbf9', desc: 'WAVE15の深層ボス。自己再生＋超絶HPを持つ深淵の支配者。' },
  { sides: 20, name: 'アストラル・スター (20頂点星型)', color: '#ff0054', desc: 'WAVE18以降に降臨する10芒星（20頂点）の究極存在。' }
];

const ACHIEVEMENTS = [
  { id: 'kill10', title: '初めての迎撃', desc: '累計10体の敵を撃破する', check: m => m.stats.totalKills >= 10 },
  { id: 'kill100', title: 'ポリゴンスレイヤー', desc: '累計100体の敵を撃破する', check: m => m.stats.totalKills >= 100 },
  { id: 'wave3', title: '六角ボス撃破', desc: 'WAVE 4に到達する', check: m => m.stats.bestWave >= 4 },
  { id: 'wave10', title: '皇帝討伐者', desc: 'WAVE 10に到達する', check: m => m.stats.bestWave >= 10 },
  { id: 'wave18', title: '星芒の征服者', desc: 'WAVE 18に到達する', check: m => m.stats.bestWave >= 18 },
  { id: 'pow100', title: '数式ブレイカー', desc: '単発出力パワー 100以上を達成', check: m => m.stats.maxPower >= 100 },
  { id: 'pow1m', title: 'メガインフレ達成', desc: '単発出力パワー 1.00M(100万)以上を達成', check: m => m.stats.maxPower >= 1000000 },
  { id: 'allTowers', title: '全兵器解放', desc: '全7種類のタワーを建設した', check: m => Object.keys(m.seenTowers).length >= 7 }
];

const BLOCK_MASTER = [
  { id: 'n2', name: '2', desc: '数値 2', type: 'num', val: 2 },
  { id: 'n3', name: '3', desc: '数値 3', type: 'num', val: 3 },
  { id: 'n5', name: '5', desc: '数値 5', type: 'num', val: 5 },
  { id: 'n8', name: '8', desc: '数値 8', type: 'num', val: 8 },
  { id: 'n12', name: '12', desc: '数値 12', type: 'num', val: 12 },
  { id: 'm2', name: '×2', desc: '2倍にする', type: 'mult', val: 2 },
  { id: 'm3', name: '×3', desc: '3倍にする', type: 'mult', val: 3 },
  { id: 'm4', name: '×4', desc: '4倍にする', type: 'mult', val: 4 },
  { id: 'pow', name: '^2', desc: '2乗する', type: 'spec', spec: 'pow' },
  { id: 'pow3', name: '^3', desc: '3乗する(超強力)', type: 'spec', spec: 'pow3' },
  { id: 'copy', name: '左コピー', desc: '左枠と同じ値', type: 'spec', spec: 'copy' },
  { id: 'rng', name: '1~20', desc: 'ランダムな数値', type: 'spec', spec: 'rng' },
  { id: 'echo', name: '隣共鳴', desc: '隣タワー出力の10%', type: 'spec', spec: 'echo' },
  { id: 'add15', name: '+15', desc: '固定で15を加算', type: 'num', val: 15 }
];

const SKILL_NODES = [
  { id: 'root', cat: '核', name: '★星核起動', desc: '全能力の起点。最大HP +20 / 全出力 +5%', x: 50, y: 50, maxLv: 5, baseCost: 10, parent: null },
  { id: 'atk1', cat: '攻撃', name: '火力増幅', desc: '全タワー出力 +15%', x: 50, y: 33, maxLv: 5, baseCost: 15, parent: 'root' },
  { id: 'crit', cat: '攻撃', name: '極限乗算', desc: '乗算・累乗系の威力 +25%', x: 50, y: 19, maxLv: 4, baseCost: 30, parent: 'atk1' },
  { id: 'over', cat: '攻撃', name: '限界突破', desc: '全タワーの最終出力をさらに +20%', x: 50, y: 7, maxLv: 3, baseCost: 60, parent: 'crit' },
  { id: 'spd1', cat: '速度', name: '装填加速', desc: '攻撃間隔 -8%短縮', x: 67, y: 44, maxLv: 4, baseCost: 20, parent: 'root' },
  { id: 'blt', cat: '速度', name: '高速弾体', desc: '弾速アップ＆連射上限解放', x: 81, y: 39, maxLv: 3, baseCost: 35, parent: 'spd1' },
  { id: 'haste', cat: '速度', name: '光速装填', desc: '全タワーの攻撃速度さらに +15%', x: 93, y: 34, maxLv: 3, baseCost: 60, parent: 'blt' },
  { id: 'syn1', cat: '連携', name: '六角共鳴', desc: '隣接ボーナスの効果量 +30%', x: 61, y: 65, maxLv: 4, baseCost: 20, parent: 'root' },
  { id: 'syn2', cat: '連携', name: '同種共振', desc: '同じタワーを隣に置くと出力 +30%', x: 70, y: 78, maxLv: 3, baseCost: 35, parent: 'syn1' },
  { id: 'hexall', cat: '連携', name: '六芒星陣', desc: 'タワーを3基以上設置で全出力 +25%', x: 79, y: 91, maxLv: 3, baseCost: 65, parent: 'syn2' },
  { id: 'hp1', cat: '防衛', name: '六角装甲', desc: 'コア最大HP +40', x: 39, y: 65, maxLv: 5, baseCost: 15, parent: 'root' },
  { id: 'coin1', cat: '防衛', name: '星屑採掘', desc: '獲得コイン +25% / WAVE回復+10', x: 30, y: 78, maxLv: 4, baseCost: 30, parent: 'hp1' },
  { id: 'guard', cat: '防衛', name: '絶対障壁', desc: '敵がコアに接触した時のダメージ -20%', x: 21, y: 91, maxLv: 3, baseCost: 55, parent: 'coin1' },
  { id: 'blk1', cat: '数式', name: '初期数値+', desc: '初期ブロック数値 +1', x: 33, y: 44, maxLv: 5, baseCost: 20, parent: 'root' },
  { id: 'mult', cat: '数式', name: '初期倍率', desc: '初期デッキに[×2]を追加', x: 19, y: 39, maxLv: 2, baseCost: 40, parent: 'blk1' },
  { id: 'unlock2', cat: '数式', name: '兵器廠拡張', desc: '最初から「連射ヘックス」が解放済み', x: 7, y: 34, maxLv: 1, baseCost: 75, parent: 'mult' }
];

let defaultMeta = {
  playerName: '司令官',
  coins: 0,
  skills: {},
  stats: { bestWave: 1, bestEndlessWave: 1, bestDist: 0, totalKills: 0, maxPower: 0 },
  seenEnemies: {},
  seenTowers: { basic: true }
};

let saved = JSON.parse(localStorage.getItem('hexFormulaMetaV3')) || {};
let meta = {
  ...defaultMeta,
  ...saved,
  stats: { ...defaultMeta.stats, ...(saved.stats || {}) },
  seenEnemies: { ...(saved.seenEnemies || {}) },
  seenTowers: { ...defaultMeta.seenTowers, ...(saved.seenTowers || {}) }
};

function saveMeta() { localStorage.setItem('hexFormulaMetaV3', JSON.stringify(meta)); }
function getSkillLv(id) { return meta.skills[id] || 0; }

let game = {
  mode: 'normal', // 'normal' | 'endless'
  autoWave: false,
  wave: 1, distance: 0, hp: 100, maxHp: 100, isWaveActive: false,
  speedMult: 1, mergeMode: false, mergeSelectIdx: null,
  selectedSocket: 0, unlockedTowers: ['basic'], inventory: [],
  sockets: [], enemies: [], bullets: [], popups: [], shakeTimer: 0,
  spawnQueue: [], spawnTimer: 0,
  waveDirAngle: 0, waveDirName: '上(北)'
};
