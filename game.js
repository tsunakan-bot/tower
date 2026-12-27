(function injectPixelFonts() {
  const host = 'fonts.' + 'google' + 'apis.com';
  ['DotGothic16', 'Press+Start+2P'].forEach(f => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = ['https:/', host, 'css2?family=' + f + '&display=swap'].join('/');
    document.head.appendChild(l);
  });
})();

const FIREBASE_URL = [
  'https:/',
  'tsunakan27-default-rtdb.' + 'firebase' + 'io.com',
  'scores'
].join('/');

window.onerror = function(msg, url, line) {
  alert('JS Error (Line ' + line + '): ' + msg);
};

const META_KEY = 'hexFormulaMetaV3';

const DEFAULT_SKILLS = {
  root: 0, atk1: 0, crit: 0, over: 0,
  spd1: 0, blt: 0, haste: 0,
  syn1: 0, syn2: 0, hexall: 0,
  hp1: 0, coin1: 0, guard: 0,
  blk1: 0, mult: 0, unlock2: 0
};

const DEFAULT_PRESTIGE = {
  pAtk: 0,
  pGold: 0,
  pEvo: 0,
  pStar: 0
};

let meta = {
  playerName: 'PLAYER',
  deviceUid: '',
  coins: 0,
  crystals: 0,
  prestigeCount: 0,
  prestige: Object.assign({}, DEFAULT_PRESTIGE),
  dailyClearedDate: '',
  skills: Object.assign({}, DEFAULT_SKILLS),
  stats: { bestWave: 0, bestEndlessWave: 0, bestDist: 0, totalKills: 0, maxPower: 0 },
  seenEnemies: [],
  seenTowers: []
};

function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.playerName) meta.playerName = String(parsed.playerName).slice(0, 12);
      if (parsed.deviceUid) meta.deviceUid = parsed.deviceUid;
      if (typeof parsed.coins === 'number') meta.coins = parsed.coins;
      if (typeof parsed.crystals === 'number') meta.crystals = parsed.crystals;
      if (typeof parsed.prestigeCount === 'number') meta.prestigeCount = parsed.prestigeCount;
      if (parsed.prestige) meta.prestige = Object.assign({}, DEFAULT_PRESTIGE, parsed.prestige);
      if (parsed.dailyClearedDate) meta.dailyClearedDate = parsed.dailyClearedDate;
      if (parsed.skills && typeof parsed.skills === 'object') {
        Object.keys(parsed.skills).forEach(k => {
          meta.skills[k] = Number(parsed.skills[k]) || 0;
        });
      }
      if (parsed.stats) meta.stats = Object.assign({}, meta.stats, parsed.stats);
      if (Array.isArray(parsed.seenEnemies)) meta.seenEnemies = parsed.seenEnemies;
      if (Array.isArray(parsed.seenTowers)) meta.seenTowers = parsed.seenTowers;
    }
  } catch (e) {}
  if (!meta.deviceUid) {
    meta.deviceUid = 'uid_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 8);
  }
  saveMeta();
}
function recoverOldSaveData() {
  if (localStorage.getItem('hexFormulaMigratedV4') === '1') return;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k === META_KEY) continue;
      if (k.indexOf('hex') !== -1 || k.indexOf('Formula') !== -1 || k.indexOf('td') !== -1) {
        const old = JSON.parse(localStorage.getItem(k));
        if (old && typeof old === 'object' && (old.coins || old.skills || old.stats)) {
          if (old.playerName && meta.playerName === 'PLAYER') meta.playerName = old.playerName;
          if (old.deviceUid) meta.deviceUid = old.deviceUid;
          if (typeof old.coins === 'number' && old.coins > meta.coins) meta.coins = old.coins;
          if (old.skills) {
            Object.keys(old.skills).forEach(skId => {
              const oldLv = Number(old.skills[skId]) || 0;
              const curLv = Number(meta.skills[skId]) || 0;
              if (oldLv > curLv) meta.skills[skId] = oldLv;
            });
          }
          if (old.stats) {
            meta.stats.bestWave = Math.max(meta.stats.bestWave, old.stats.bestWave || 0);
            meta.stats.bestEndlessWave = Math.max(meta.stats.bestEndlessWave, old.stats.bestEndlessWave || 0);
            meta.stats.maxPower = Math.max(meta.stats.maxPower, old.stats.maxPower || 0);
            meta.stats.totalKills = Math.max(meta.stats.totalKills, old.stats.totalKills || 0);
          }
        }
      }
    }
    localStorage.setItem('hexFormulaMigratedV4', '1');
    saveMeta();
  } catch (e) {}
}

async function restoreFromFirebaseByName(targetName) {
  try {
    const res = await fetch(FIREBASE_URL + '.json');
    const data = await res.json();
    if (!data) return;
    const match = Object.values(data).find(x => x && x.name === targetName && x.uid !== meta.deviceUid);
    if (match) {
      meta.deviceUid = match.uid;
      meta.stats.bestWave = Math.max(meta.stats.bestWave, Number(match.wave) || 0);
      meta.stats.bestEndlessWave = Math.max(meta.stats.bestEndlessWave, Number(match.endless) || 0);
      meta.stats.maxPower = Math.max(meta.stats.maxPower, Number(match.power) || 0);
      meta.stats.totalKills = Math.max(meta.stats.totalKills, Number(match.kills) || 0);
      saveMeta();
    }
  } catch (e) {}
}

function saveMeta() {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {}
  updateHomeUI();
}

function savePlayerName() {
  const inp = document.getElementById('player-name-input');
  const val = inp.value.trim();
  if (val) {
    meta.playerName = val.slice(0, 12);
    saveMeta();
    restoreFromFirebaseByName(meta.playerName);
    showToast('名前を保存しました: ' + meta.playerName);
    playSe('coin');
  }
}

const SKILL_DEFS = [
  { id: 'root', name: '六角コア覚醒', desc: '全タワー基本出力 +10%/Lv', max: 10, baseCost: 15, step: 15, req: null },
  { id: 'atk1', name: '演算増幅器', desc: '基礎ダメージ倍率 +12%/Lv', max: 10, baseCost: 25, step: 20, req: 'root' },
  { id: 'crit', name: '臨界点突破', desc: 'クリティカル率 +4%/Lv (2.5倍撃)', max: 8, baseCost: 35, step: 25, req: 'atk1' },
  { id: 'over', name: 'オーバーフロー', desc: '出力1000以上でさらに出力 +15%/Lv', max: 5, baseCost: 60, step: 40, req: 'crit' },
  { id: 'spd1', name: '高速クロック', desc: '全タワー攻撃速度 +8%/Lv', max: 10, baseCost: 25, step: 20, req: 'root' },
  { id: 'blt', name: '加速弾頭', desc: '弾速 +15%/Lv ＆ 射程微増', max: 6, baseCost: 30, step: 25, req: 'spd1' },
  { id: 'haste', name: '量子並列処理', desc: '連射・レーザー・テスラ速度 +12%/Lv', max: 6, baseCost: 50, step: 35, req: 'blt' },
  { id: 'syn1', name: '隣接共鳴回路', desc: '隣接シナジー効果 +10%/Lv', max: 8, baseCost: 30, step: 25, req: 'root' },
  { id: 'syn2', name: '幾何学陣形学', desc: '陣形ボーナス(全種/統一/三角) +15%/Lv', max: 6, baseCost: 45, step: 35, req: 'syn1' },
  { id: 'hexall', name: '六位一体', desc: '6台座すべて稼働中 全出力 +10%/Lv', max: 5, baseCost: 70, step: 50, req: 'syn2' },
  { id: 'hp1', name: 'コア装甲強化', desc: 'コア最大HP +25/Lv', max: 10, baseCost: 20, step: 15, req: 'root' },
  { id: 'coin1', name: '黄金錬成式', desc: '撃破ゴールド＆獲得スター +10%/Lv', max: 10, baseCost: 30, step: 25, req: 'hp1' },
  { id: 'guard', name: '絶対防衛障壁', desc: 'WAVE開始時にHP自動回復 +5/Lv', max: 6, baseCost: 45, step: 35, req: 'coin1' },
  { id: 'blk1', name: '初期ブロック支給', desc: '開始時ブロック数 +1/Lv', max: 5, baseCost: 40, step: 40, req: 'root' },
  { id: 'mult', name: '乗算触媒', desc: '乗算(×)ブロック出現率＆初期値UP', max: 5, baseCost: 55, step: 45, req: 'blk1' },
  { id: 'unlock2', name: '高度兵装解放', desc: 'Lv1:範囲＆貫通解放 / Lv2:採掘＆電撃砲解放', max: 2, baseCost: 50, step: 90, req: 'root' }
];　

const TOWERS = Array.isArray(window.GAME_TOWERS) ? window.GAME_TOWERS : [];
const ENEMY_TYPES = Array.isArray(window.GAME_ENEMIES) ? window.GAME_ENEMIES : [];

let audioCtx = null, bgmEnabled = true, bgmTimer = null, bgmStep = 0;
function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function playTone(freq, dur, type, vol, slideTo) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(vol || 0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + dur);
}
function playSe(kind) {
  initAudio();
  if (!audioCtx) return;
  if (kind === 'shoot') playTone(520, 0.05, 'square', 0.03, 220);
  else if (kind === 'hit') playTone(160, 0.06, 'triangle', 0.04, 70);
  else if (kind === 'shield') playTone(900, 0.07, 'sine', 0.05, 1400);
  else if (kind === 'tesla') playTone(780, 0.08, 'sawtooth', 0.04, 320);
  else if (kind === 'merge') { playTone(440, 0.07, 'square', 0.06); setTimeout(() => playTone(660, 0.1, 'square', 0.06), 60); }
  else if (kind === 'coin') { playTone(987, 0.06, 'square', 0.05); setTimeout(() => playTone(1318, 0.12, 'square', 0.05), 60); }
  else if (kind === 'dmg') playTone(120, 0.2, 'sawtooth', 0.09, 45);
  else if (kind === 'boss') [146.8, 138.6, 130.8, 123.5].forEach((f, i) => setTimeout(() => playTone(f, 0.16, 'sawtooth', 0.07), i * 110));
  else if (kind === 'clear') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.12, 'square', 0.06), i * 80));
}
const BGM_NORMAL = new Array(261.6, 329.6, 392.0, 523.3, 392.0, 329.6, 293.7, 392.0, 246.9, 293.7, 392.0, 493.9, 392.0, 293.7, 261.6, 329.6);
const BGM_BOSS = new Array(146.8, 146.8, 174.6, 146.8, 196.0, 185.0, 174.6, 130.8, 146.8, 146.8, 220.0, 196.0, 174.6, 164.8, 146.8, 130.8);
function startBgm() {
  stopBgm();
  if (!bgmEnabled) return;
  bgmTimer = setInterval(() => {
    if (!bgmEnabled || !gameState.running) return;
    initAudio();
    const isBoss = gameState.enemies.some(e => e.type.id === 'hex') || (gameState.wave % 5 === 0);
    const list = isBoss ? BGM_BOSS : BGM_NORMAL;
    const note = list.slice(bgmStep % list.length, (bgmStep % list.length) + 1).pop();
    playTone(note, 0.14, isBoss ? 'sawtooth' : 'square', 0.025);
    if (bgmStep % 2 === 0) playTone(note * 0.5, 0.18, 'triangle', 0.035);
    bgmStep++;
  }, 180);
}
function stopBgm() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } }
function toggleBgm() {
  bgmEnabled = !bgmEnabled;
  document.getElementById('btn-bgm').textContent = bgmEnabled ? '♪ON' : '♪OFF';
  if (bgmEnabled && gameState.running) startBgm(); else stopBgm();
}

let homeAnimId = null, homeTick = 0;
function startHomeAnim() {
  const canvas = document.getElementById('home-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  function loop() {
    if (!document.getElementById('home-screen').classList.contains('active')) return;
    homeTick++;
    ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0f1829';
    for (let x = 0; x < W; x += 8) for (let y = 0; y < H; y += 8) if ((x + y) % 16 === 0) ctx.fillRect(x, y, 2, 2);
    const cx = 64, cy = 40;
    drawPixelPoly(ctx, cx, cy, 20, 6, homeTick * 0.03, '#00f0ff', true);
    drawPixelPoly(ctx, cx, cy, 11, 6, -homeTick * 0.05, '#ffffff', false);
    const t1y = 18 + Math.sin(homeTick * 0.08) * 3, t2y = 62 - Math.sin(homeTick * 0.08) * 3;
    drawPixelPoly(ctx, 108, t1y, 8, 6, 0, '#05ffa1', true);
    drawPixelPoly(ctx, 108, t2y, 8, 6, 0, '#ff55ff', true);
    ctx.fillStyle = '#ffd600'; ctx.fillRect(Math.floor(116 + ((homeTick * 5) % 180)), Math.floor(t1y - 2), 6, 4);
    ctx.fillStyle = '#ff2a6d'; ctx.fillRect(Math.floor(116 + (((homeTick + 20) * 4) % 180)), Math.floor(t2y - 2), 8, 4);
    for (let i = 0; i < 4; i++) {
      const ex = W - ((homeTick * 1.4 + i * 55) % 210), ey = 20 + ((i * 19) % 44);
      drawPixelPoly(ctx, ex, ey, 9, 3 + (i % 3), -homeTick * 0.06, i % 2 === 0 ? '#ff2a6d' : '#ff8800', true);
    }
    ctx.fillStyle = '#00f0ff'; ctx.font = '8px "Press Start 2P", monospace';
    ctx.fillText('((A+B)!xC)^P', 10, 12);
    homeAnimId = requestAnimationFrame(loop);
  }
  if (homeAnimId) cancelAnimationFrame(homeAnimId);
  loop();
}
function drawPixelPoly(ctx, x, y, r, sides, angle, color, fill) {
  ctx.save(); ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = angle + (i * Math.PI * 2) / sides;
    const px = Math.round((x + Math.cos(a) * r) / 2) * 2, py = Math.round((y + Math.sin(a) * r) / 2) * 2;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = color; ctx.fill(); }
  ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke(); ctx.restore();
}

function getItem(arr, idx) {
  return arr ? arr.slice(idx, idx + 1).pop() : undefined;
}
function setItem(arr, idx, val) {
  if (arr) arr.splice(idx, 1, val);
}

const DAILY_RULES = Array.isArray(window.GAME_DAILY) ? window.GAME_DAILY : [];

function getTodayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function getTodaysDailyRule() {
  const d = new Date();
  const seed = d.getFullYear() * 366 + (d.getMonth() + 1) * 31 + d.getDate();
  return getItem(DAILY_RULES, seed % DAILY_RULES.length);
}

let gameState = {
  running: false, mode: 'normal', dailyRule: null, wave: 1, maxWave: 20, hp: 100, maxHp: 100,
  gold: 100, speed: 1, kills: 0, maxPower: 0, earnedStars: 0, shake: 0,
  selectedPedestal: 0, selectedSlot: 0, selectedInvIdx: -1,
  pedestals: [], inventory: [], enemies: [], bullets: [], particles: [], floats: [], lightnings: [],
  spawnQueue: [], spawnTimer: 0, waveClearing: false,
  blockCost: 25, powCost: 80,
  buffs: { atkMult: 1, spdMult: 1, goldMult: 1, critBonus: 0 }
};

function createBlock(type, val, sub, rarity) {
  return { uid: Math.random().toString(36).slice(2, 9), type: type, val: val, sub: sub || '', rarity: rarity || 'N' };
}
function getBlockLabel(b) {
  if (!b) return '-';
  const tag = b.rarity && b.rarity !== 'N' ? ('[' + b.rarity + ']') : '';
  if (b.type === 'num') return tag + b.val;
  if (b.type === 'mul') return tag + '×' + b.val;
  if (b.type === 'pow') return tag + '^' + b.val;
  if (b.type === 'spc') {
    if (b.sub === 'copy') return tag + '左コピー';
    if (b.sub === 'rand') return tag + '1~25乱数';
    if (b.sub === 'res') return tag + '隣共鳴';
    if (b.sub === 'mir') return tag + '対称ミラー';
    if (b.sub === 'pi') return tag + '黄金π';
  }
  return '?';
}
function getBlockClass(b) {
  if (!b) return '';
  let base = b.type === 'num' ? 'blk-num' : (b.type === 'mul' ? 'blk-mul' : (b.type === 'pow' ? 'blk-pow' : 'blk-spc'));
  if (b.rarity && b.rarity !== 'N') base += ' rar-' + b.rarity;
  return base;
}

function canEquipBlock(towerId, slotIdx, block) {
  if (!block) return false;
  if (slotIdx === 3) return block.type === 'pow';
  if (slotIdx === 2) {
    if (block.type === 'mul') return true;
    if (towerId === 'prism' && (block.type === 'num' || block.type === 'spc')) return true;
    return false;
  }
  if (slotIdx === 0 || slotIdx === 1) return block.type === 'num' || block.type === 'spc';
  return false;
}

function resolveSlotValue(pedIdx, slotIdx, isPreview) {
  const ped = getItem(gameState.pedestals, pedIdx);
  const blk = getItem(ped.slots, slotIdx);
  if (!blk) return (slotIdx === 2 || slotIdx === 3) ? 1 : 0;
  if (blk.type === 'num' || blk.type === 'mul' || blk.type === 'pow') return blk.val;
  if (blk.type === 'spc') {
    if (blk.sub === 'copy') {
      if (slotIdx === 0) return 3;
      const leftVal = resolveSlotValue(pedIdx, slotIdx - 1, isPreview);
      return leftVal > 0 ? leftVal : 3;
    }
    if (blk.sub === 'rand') return isPreview ? 13 : (Math.floor(Math.random() * 25) + 1);
    if (blk.sub === 'res') {
      const v1 = getRawNum(getItem(getItem(gameState.pedestals, (pedIdx + 5) % 6).slots, slotIdx));
      const v2 = getRawNum(getItem(getItem(gameState.pedestals, (pedIdx + 1) % 6).slots, slotIdx));
      return Math.max(3, Math.floor((v1 + v2) * 0.7));
    }
    if (blk.sub === 'mir') {
      const oppBlk = getItem(getItem(gameState.pedestals, (pedIdx + 3) % 6).slots, slotIdx);
      return Math.max(3, getRawNum(oppBlk));
    }
    if (blk.sub === 'pi') return 3.14;
  }
  return 1;
}
function getRawNum(blk) {
  if (!blk) return 0;
  if (blk.type === 'spc' && blk.sub === 'pi') return 3.14;
  return (blk.type === 'num' || blk.type === 'mul' || blk.type === 'pow') ? blk.val : 6;
}

function factorialSafe(n) {
  const capped = Math.max(0, Math.min(12, Math.floor(n)));
  let res = 1;
  for (let i = 2; i <= capped; i++) res *= i;
  return res;
}

function calcFormationBonuses() {
  const activePeds = gameState.pedestals.filter(p => getItem(p.slots, 0) || getItem(p.slots, 1) || getItem(p.slots, 2));
  const activeCount = activePeds.length;
  const uniqueTypes = new Set(activePeds.map(p => p.towerId));
  const syn2Mult = 1 + meta.skills.syn2 * 0.15;
  const prestigeMult = Math.pow(2, meta.prestige.pAtk || 0);
  const dailyAtk = (gameState.dailyRule && gameState.dailyRule.glassAtk) ? gameState.dailyRule.glassAtk : 1;
  let globalMult = (1 + meta.skills.root * 0.10 + meta.skills.atk1 * 0.12) * gameState.buffs.atkMult * prestigeMult * dailyAtk;
  const tags = [];

  if (prestigeMult > 1) tags.push('転生神域×' + prestigeMult);
  if (activeCount === 6 && meta.skills.hexall > 0) {
    globalMult *= (1 + meta.skills.hexall * 0.10);
    tags.push('六位一体+' + (meta.skills.hexall * 10) + '%');
  }
  if (activeCount === 6 && uniqueTypes.size === 6) {
    const b = 0.55 * syn2Mult;
    globalMult *= (1 + b);
    tags.push('6種全揃い+' + Math.round(b * 100) + '%');
  }
  if (activeCount === 6 && uniqueTypes.size === 1) {
    const b = 0.45 * syn2Mult;
    globalMult *= (1 + b);
    tags.push('6基統一+' + Math.round(b * 100) + '%');
  }
  const isActive = idx => {
    const ped = getItem(gameState.pedestals, idx);
    return Boolean(getItem(ped.slots, 0) || getItem(ped.slots, 1));
  };
  const p = gameState.pedestals;
  const triA = isActive(0) && isActive(2) && isActive(4) && getItem(p, 0).towerId === getItem(p, 2).towerId && getItem(p, 2).towerId === getItem(p, 4).towerId;
  const triB = isActive(1) && isActive(3) && isActive(5) && getItem(p, 1).towerId === getItem(p, 3).towerId && getItem(p, 3).towerId === getItem(p, 5).towerId;
  if (triA || triB) {
    const b = 0.35 * syn2Mult;
    globalMult *= (1 + b);
    tags.push('三角陣形+' + Math.round(b * 100) + '%');
  }
  return { globalMult, tags, isActive };
}

function evaluatePedestal(pedIdx, isPreview) {
  const ped = getItem(gameState.pedestals, pedIdx);
  const tower = TOWERS.find(t => t.id === ped.towerId) || getItem(TOWERS, 0);
  const a = resolveSlotValue(pedIdx, 0, isPreview);
  const b = resolveSlotValue(pedIdx, 1, isPreview);
  let c = resolveSlotValue(pedIdx, 2, isPreview);
  const p = resolveSlotValue(pedIdx, 3, isPreview);
  if (!getItem(ped.slots, 2)) c = 1;

  let baseVal = 0, formulaStr = '';
  if (tower.id === 'rapid') {
    const cAdd = getItem(ped.slots, 2) ? c : 0;
    baseVal = Math.pow(a + b + cAdd, p);
    formulaStr = '(' + a + ' + ' + b + ' + ' + cAdd + ')^' + p;
  } else if (tower.id === 'prism') {
    const aMul = getItem(ped.slots, 0) ? a : 1;
    const bMul = getItem(ped.slots, 1) ? b : 1;
    const cMul = getItem(ped.slots, 2) ? c : 1;
    const hasAny = getItem(ped.slots, 0) || getItem(ped.slots, 1) || getItem(ped.slots, 2);
    baseVal = hasAny ? Math.pow(aMul * bMul * cMul, p) : 0;
    formulaStr = '(' + aMul + ' × ' + bMul + ' × ' + cMul + ')^' + p;
  } else if (tower.id === 'fact') {
    const sum = Math.min(12, Math.floor(a + b));
    const hasAny = getItem(ped.slots, 0) || getItem(ped.slots, 1);
    baseVal = hasAny ? Math.pow(factorialSafe(sum) * c, p) : 0;
    formulaStr = '((' + sum + '!) × ' + c + ')^' + p;
  } else {
    baseVal = Math.pow((a + b) * c, p);
    formulaStr = '((' + a + ' + ' + b + ') × ' + c + ')^' + p;
  }

  let rarAtk = 1, rarSpd = 1, rarCrit = 0, goldBonus = 1;
  for (let s = 0; s < 4; s++) {
    const sb = getItem(ped.slots, s);
    if (!sb) continue;
    if (sb.type === 'spc' && sb.sub === 'pi') goldBonus += 0.5;
    if (sb.rarity === 'R') { rarSpd *= 1.35; }
    else if (sb.rarity === 'SR') { rarCrit += 0.25; goldBonus += 0.4; }
    else if (sb.rarity === 'UR') { rarAtk *= 2.5; rarSpd *= 1.5; rarCrit += 0.35; }
  }

  const resForm = calcFormationBonuses();
  const adjCount = (resForm.isActive((pedIdx + 5) % 6) ? 1 : 0) + (resForm.isActive((pedIdx + 1) % 6) ? 1 : 0);
  const adjBonus = 1 + adjCount * (0.12 + meta.skills.syn1 * 0.05);
  let finalPower = Math.floor(baseVal * resForm.globalMult * adjBonus * rarAtk);
  if (finalPower >= 1000 && meta.skills.over > 0) {
    finalPower = Math.floor(finalPower * (1 + meta.skills.over * 0.15));
  }

  const dailySpd = (gameState.dailyRule && gameState.dailyRule.towerSpd) ? gameState.dailyRule.towerSpd : 1;
  let fireRate = tower.rate * (1 + meta.skills.spd1 * 0.08) * gameState.buffs.spdMult * rarSpd * dailySpd;
  if (tower.id === 'rapid') {
    fireRate *= (1 + Math.min(4.0, (a + b + (getItem(ped.slots, 2) ? c : 0)) * 0.06)) * (1 + meta.skills.haste * 0.12);
  }
  if (tower.id === 'laser' || tower.id === 'tesla') fireRate *= (1 + meta.skills.haste * 0.12);

  return { power: finalPower, formulaStr: formulaStr, fireRate: fireRate, range: tower.range + meta.skills.blt * 8, tower: tower, goldBonus: goldBonus, rarCrit: rarCrit };
}

function startGame(mode) {
  initAudio(); playSe('clear');
  const dailyRule = (mode === 'daily') ? getTodaysDailyRule() : null;
  const baseHp = (dailyRule && dailyRule.glassHp) ? dailyRule.glassHp : (100 + meta.skills.hp1 * 25);
  const baseStartGold = (mode === 'normal') ? 140 : 120;
  const startGold = dailyRule ? dailyRule.startGold : (baseStartGold + meta.skills.coin1 * 15 + (meta.prestige.pGold || 0) * 100);
  const maxW = mode === 'normal' ? 20 : (mode === 'daily' ? 15 : 9999);

  gameState = {
    running: true, mode: mode, dailyRule: dailyRule, wave: 1, maxWave: maxW,
    hp: baseHp, maxHp: baseHp, gold: startGold,
    speed: 1, kills: 0, maxPower: 0, earnedStars: 0, shake: 0,
    selectedPedestal: 0, selectedSlot: 0, selectedInvIdx: -1,
    pedestals: Array.from({ length: 6 }, (_, i) => ({ index: i, towerId: 'basic', slots: new Array(null, null, null, null), cooldown: 0, recoil: 0, jamTimer: 0 })),
    inventory: [], enemies: [], bullets: [], particles: [], floats: [], lightnings: [],
    spawnQueue: [], spawnTimer: 0, waveClearing: false,
    blockCost: 25, powCost: 80, buffs: { atkMult: 1, spdMult: 1, goldMult: 1, critBonus: 0 }
  };
  const initCount = 4 + meta.skills.blk1;
  gameState.inventory.push(createBlock('num', 2), createBlock('num', 3));
  if (!dailyRule || !dailyRule.noMul) gameState.inventory.push(createBlock('mul', 2));
  while (gameState.inventory.length < initCount) gameState.inventory.push(generateRandomBlock(false));

  setItem(getItem(gameState.pedestals, 0).slots, 0, gameState.inventory.shift());
  setItem(getItem(gameState.pedestals, 0).slots, 1, gameState.inventory.shift());
  recordSeenTower('basic');
  switchScreen('game-screen');
  document.getElementById('hud-mode').textContent = mode === 'normal' ? 'NORMAL' : (mode === 'daily' ? 'DAILY' : 'ENDLESS');
  document.getElementById('btn-speed').textContent = 'x1';
  startWave(1); renderGameUI(); startBgm(); requestAnimationFrame(gameLoop);
}

function generateRandomBlock(allowPow) {
  const r = Math.random();
  const noMul = gameState.dailyRule && gameState.dailyRule.noMul;
  const mulBias = noMul ? 0 : (0.25 + meta.skills.mult * 0.04);
  const spcBias = (gameState.dailyRule && gameState.dailyRule.allTowers) ? 0.32 : 0.18;

  if (allowPow && r < 0.14) return createBlock('pow', 2);
  if (r < mulBias) return createBlock('mul', meta.skills.mult >= 3 && Math.random() < 0.35 ? 3 : 2);
  if (r < mulBias + spcBias) {
    const spcs = new Array('copy', 'rand', 'res', 'mir', 'pi');
    return createBlock('spc', 1, getItem(spcs, Math.floor(Math.random() * spcs.length)));
  }
  const nums = new Array(2, 3, 4, 5, 6, 8);
  return createBlock('num', getItem(nums, Math.floor(Math.random() * nums.length)));
}

function startWave(w) {
  gameState.wave = w; gameState.waveClearing = false;
  if (w > 1 && meta.skills.guard > 0) gameState.hp = Math.min(gameState.maxHp, gameState.hp + meta.skills.guard * 5);

  if (w % 5 === 0) {
    playSe('boss');
    const bb = document.getElementById('boss-banner');
    if (bb) { bb.style.display = 'block'; setTimeout(() => { bb.style.display = 'none'; }, 3200); }
  }

  const isNormal = (gameState.mode === 'normal');
  const count = (isNormal && w <= 5) ? (5 + w * 2) : (7 + Math.floor(w * 2.5));
  let baseHp = 28;

  if (isNormal) {
    if (w <= 5) baseHp = Math.floor(14 * Math.pow(1.25, w - 1) + w * 4);
    else if (w <= 10) baseHp = Math.floor(48 * Math.pow(1.38, w - 5));
    else baseHp = Math.floor(240 * Math.pow(1.48, w - 10));
  } else {
    const scaleFactor = w <= 10 ? Math.pow(1.32, w - 1) : (Math.pow(1.32, 9) * Math.pow(1.48, w - 10));
    baseHp = Math.floor(28 * scaleFactor + w * 18);
  }

  const queue = [];
  for (let i = 0; i < count; i++) {
    let type = getItem(ENEMY_TYPES, 0);
    if (w >= 2 && i % 4 === 1) type = getItem(ENEMY_TYPES, 1);
    if (w >= 3 && i % 5 === 2) type = getItem(ENEMY_TYPES, 2);
    if (w >= 4 && i % 6 === 3) type = getItem(ENEMY_TYPES, 3);
    if (w >= 6 && i % 7 === 4) type = getItem(ENEMY_TYPES, 4);
    if (w >= 7 && i % 8 === 5) type = getItem(ENEMY_TYPES, 5);
    if (w >= 9 && i % 9 === 6) type = getItem(ENEMY_TYPES, 6);
    if (w % 5 === 0 && i === count - 1) type = getItem(ENEMY_TYPES, 7);
    const mult = (isNormal && w === 5 && type.id === 'hex') ? 9.5 : type.hpMult;
    const eHp = Math.floor(baseHp * mult);
    const delayStep = (isNormal && w <= 5) ? Math.max(0.35, 1.15 - w * 0.02) : Math.max(0.28, 1.05 - w * 0.02);
    queue.push({ type: type, hp: eHp, maxHp: eHp, delay: i * delayStep });
  }
  gameState.spawnQueue = queue; gameState.spawnTimer = 0; updateHud();
} 

function forceNextWave() {
  if (gameState.spawnQueue.length > 0 || gameState.enemies.length > 0) { showToast('敵が残っています！'); return; }
  startWave(gameState.wave + 1); playSe('coin');
}
function toggleSpeed() {
  gameState.speed = gameState.speed === 1 ? 2 : (gameState.speed === 2 ? 3 : 1);
  document.getElementById('btn-speed').textContent = 'x' + gameState.speed;
}
function confirmQuit() { if (confirm('防衛を終了してリザルトへ進みますか？')) endGame(false); }

function buyBlock() {
  if (gameState.gold < gameState.blockCost) { showToast('GOLDが足りません！'); return; }
  if (gameState.inventory.length >= 18) { showToast('手持ちがいっぱいです！'); return; }
  gameState.gold -= gameState.blockCost;
  gameState.blockCost = Math.floor(gameState.blockCost * 1.12);
  gameState.inventory.push(generateRandomBlock(false));
  playSe('coin'); renderGameUI();
}
function buyPowerBlock() {
  if (gameState.gold < gameState.powCost) { showToast('GOLDが足りません！'); return; }
  if (gameState.inventory.length >= 18) { showToast('手持ちがいっぱいです！'); return; }
  gameState.gold -= gameState.powCost;
  gameState.powCost = Math.floor(gameState.powCost * 1.35);
  gameState.inventory.push(createBlock('pow', 2));
  playSe('coin'); renderGameUI();
}

const RARITY_RANK = { N: 0, R: 1, SR: 2, UR: 3 };
const RARITY_LIST = new Array('N', 'R', 'SR', 'UR');

function canMergeBlocks(a, b) {
  if (!a || !b || a.uid === b.uid || a.type !== b.type || a.type === 'spc') return false;
  if (a.type === 'pow') return a.val === b.val && a.val < 6;
  return a.val === b.val;
}

function mergeTwoBlocks(a, b) {
  const baseRank = Math.max(RARITY_RANK[a.rarity || 'N'], RARITY_RANK[b.rarity || 'N']);
  const evoChance = 0.16 + (meta.prestige.pEvo || 0) * 0.08;
  let newRank = baseRank;
  if (newRank < 3 && Math.random() < evoChance) newRank++;
  const newRarity = getItem(RARITY_LIST, newRank);

  if (a.type === 'pow') return createBlock('pow', Math.min(6, a.val + 1), '', newRarity);
  if (a.type === 'mul') return createBlock('mul', a.val + 1, '', newRarity);
  return createBlock('num', Math.floor(a.val * 1.8) + 1, '', newRarity);
}

function clickInvBlock(idx) {
  const clicked = getItem(gameState.inventory, idx);
  if (!clicked) return;
  if (gameState.selectedInvIdx !== -1 && gameState.selectedInvIdx !== idx) {
    const first = getItem(gameState.inventory, gameState.selectedInvIdx);
    if (canMergeBlocks(first, clicked)) {
      const merged = mergeTwoBlocks(first, clicked);
      const hi = Math.max(gameState.selectedInvIdx, idx), lo = Math.min(gameState.selectedInvIdx, idx);
      gameState.inventory.splice(hi, 1); gameState.inventory.splice(lo, 1);
      gameState.inventory.push(merged); gameState.selectedInvIdx = -1;
      playSe('merge');
      const evoMsg = merged.rarity !== 'N' ? (' ✨レア進化 [' + merged.rarity + ']！') : '';
      showToast('合成成功！ → ' + getBlockLabel(merged) + evoMsg);
      renderGameUI(); return;
    } else if (first && first.type === 'pow' && clicked.type === 'pow' && (first.val >= 6 || clicked.val >= 6)) {
      showToast('累乗ブロックの合成上限は ^6 までです！');
      gameState.selectedInvIdx = -1; renderGameUI(); return;
    }
  }
  gameState.selectedInvIdx = (gameState.selectedInvIdx === idx) ? -1 : idx;
  renderGameUI();
}
function selectSlot(slotIdx) {
  const ped = getItem(gameState.pedestals, gameState.selectedPedestal);
  if (gameState.selectedInvIdx !== -1) {
    const blk = getItem(gameState.inventory, gameState.selectedInvIdx);
    if (!canEquipBlock(ped.towerId, slotIdx, blk)) {
      if (slotIdx === 3) showToast('枠Pには累乗(^2〜^6)のみ入ります！');
      else if (slotIdx === 2) showToast('枠Cには乗算(×)のみ入ります！(乗算砲は例外)');
      else showToast('枠A/Bには数字・特殊ブロックのみ入ります！');
      return;
    }
    const old = getItem(ped.slots, slotIdx);
    setItem(ped.slots, slotIdx, blk);
    gameState.inventory.splice(gameState.selectedInvIdx, 1);
    if (old) gameState.inventory.push(old);
    gameState.selectedInvIdx = -1; gameState.selectedSlot = slotIdx;
    playSe('coin'); renderGameUI(); return;
  }
  if (gameState.selectedSlot === slotIdx && getItem(ped.slots, slotIdx)) {
    if (gameState.inventory.length < 18) {
      gameState.inventory.push(getItem(ped.slots, slotIdx));
      setItem(ped.slots, slotIdx, null);
      playSe('hit');
    } else showToast('手持ちがいっぱいです');
  }
  gameState.selectedSlot = slotIdx; renderGameUI();
}

function autoMergeAll() {
  let mergedCount = 0, loop = true;
  while (loop) {
    loop = false;
    for (let i = 0; i < gameState.inventory.length; i++) {
      for (let j = i + 1; j < gameState.inventory.length; j++) {
        if (canMergeBlocks(getItem(gameState.inventory, i), getItem(gameState.inventory, j))) {
          const res = mergeTwoBlocks(getItem(gameState.inventory, i), getItem(gameState.inventory, j));
          gameState.inventory.splice(j, 1); gameState.inventory.splice(i, 1);
          gameState.inventory.push(res); mergedCount++; loop = true; break;
        }
      }
      if (loop) break;
    }
  }
  if (mergedCount > 0) {
    playSe('merge'); showToast(mergedCount + '回 一括合成しました！');
    gameState.selectedInvIdx = -1; renderGameUI();
  } else showToast('合成できるペアがありません');
}

function selectTowerType(towerId) {
  const t = TOWERS.find(x => x.id === towerId);
  if (!t) return;
  const allOpen = gameState.dailyRule && gameState.dailyRule.allTowers;
  if (t.prestigeOnly) {
    if (!allOpen && !(meta.prestige && meta.prestige.pFact > 0)) {
      showToast('🔮 転生ショップで「階乗オベリスク解放」が必要です！');
      return;
    }
  } else if (!allOpen && meta.skills.unlock2 < t.unlockLv) {
    showToast('スキル「高度兵装解放 Lv.' + t.unlockLv + '」が必要です');
    return;
  }
  const ped = getItem(gameState.pedestals, gameState.selectedPedestal);
  ped.towerId = towerId; recordSeenTower(towerId);
  if (towerId !== 'prism' && getItem(ped.slots, 2) && getItem(ped.slots, 2).type !== 'mul') {
    gameState.inventory.push(getItem(ped.slots, 2));
    setItem(ped.slots, 2, null);
    showToast('枠Cの非乗算ブロックを手持ちに戻しました');
  }
  playSe('coin'); renderGameUI();
}

const PED_NAMES = new Array('#1(上)', '#2(右上)', '#3(右下)', '#4(下)', '#5(左下)', '#6(左上)');
function getPedestalPos(cx, cy, radius, idx) {
  const angle = -Math.PI / 2 + (idx * Math.PI) / 3;
  return { x: Math.round(cx + Math.cos(angle) * radius), y: Math.round(cy + Math.sin(angle) * radius) };
}

let lastTime = 0;
function gameLoop(timestamp) {
  if (!gameState.running) return;
  if (!lastTime) lastTime = timestamp;
  const rawDt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;
  updateBattle(rawDt * gameState.speed);
  drawBattle();
  requestAnimationFrame(gameLoop);
}

function updateBattle(dt) {
  const canvas = document.getElementById('game-canvas');
  const W = canvas.width || 360, H = canvas.height || 320;
  const cx = Math.floor(W / 2), cy = Math.floor(H / 2), hexRadius = Math.min(W, H) * 0.24;
  if (gameState.shake > 0) gameState.shake = Math.max(0, gameState.shake - dt * 25);

  if (gameState.spawnQueue.length > 0) {
    gameState.spawnTimer += dt;
    while (gameState.spawnQueue.length > 0 && gameState.spawnTimer >= getItem(gameState.spawnQueue, 0).delay) {
      const item = gameState.spawnQueue.shift();
      const angle = Math.random() * Math.PI * 2, dist = Math.max(W, H) * 0.62;
      recordSeenEnemy(item.type.id);
      gameState.enemies.push({ id: Math.random(), type: item.type, x: cx + Math.cos(angle) * dist, y: cy + Math.sin(angle) * dist, hp: item.hp, maxHp: item.maxHp, shield: item.type.shield || 0, slowTimer: 0, rot: 0, jamCd: 4.5, isMini: false });
    }
  }

  for (let i = 0; i < 6; i++) {
    const ped = getItem(gameState.pedestals, i);
    if (ped.recoil > 0) ped.recoil = Math.max(0, ped.recoil - dt * 20);
    if (ped.jamTimer > 0) { ped.jamTimer = Math.max(0, ped.jamTimer - dt); continue; }
    const evalRes = evaluatePedestal(i, false);
    if (evalRes.power <= 0) continue;
    if (evalRes.power > gameState.maxPower) gameState.maxPower = evalRes.power;
    ped.cooldown -= dt;
    if (ped.cooldown <= 0 && gameState.enemies.length > 0) {
      const pPos = getPedestalPos(cx, cy, hexRadius, i);
      let target = null, bestDistToCore = Infinity;
      for (const e of gameState.enemies) {
        if (Math.hypot(e.x - pPos.x, e.y - pPos.y) <= evalRes.range) {
          const dCore = Math.hypot(e.x - cx, e.y - cy);
          if (dCore < bestDistToCore) { bestDistToCore = dCore; target = e; }
        }
      }
      if (target) {
        ped.cooldown = 1 / Math.max(0.2, evalRes.fireRate); ped.recoil = 4;
        const ang = Math.atan2(target.y - pPos.y, target.x - pPos.x), bSpd = 270 * (1 + meta.skills.blt * 0.15);
        const isCrit = Math.random() < (meta.skills.crit * 0.04 + gameState.buffs.critBonus + evalRes.rarCrit);
        const dmg = isCrit ? Math.floor(evalRes.power * 2.5) : evalRes.power;
        gameState.bullets.push({ x: pPos.x, y: pPos.y, vx: Math.cos(ang) * bSpd, vy: Math.sin(ang) * bSpd, dmg: dmg, isCrit: isCrit, towerId: ped.towerId, goldBonus: evalRes.goldBonus, color: evalRes.tower.color, life: 1.5, hitIds: new Set() });
        playSe('shoot');
      }
    }
  }

  for (let i = gameState.bullets.length - 1; i >= 0; i--) {
    const b = getItem(gameState.bullets, i);
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0) { gameState.bullets.splice(i, 1); continue; }
    for (let j = gameState.enemies.length - 1; j >= 0; j--) {
      const e = getItem(gameState.enemies, j);
      if (b.hitIds.has(e.id)) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) < 14) {
        b.hitIds.add(e.id);
        applyDamage(e, b.dmg, b.isCrit, b.towerId, b.goldBonus);
        if (b.towerId === 'cannon') {
          spawnParticles(b.x, b.y, '#ff8800', 10);
          for (const other of gameState.enemies) if (other.id !== e.id && Math.hypot(other.x - b.x, other.y - b.y) < 48) applyDamage(other, Math.floor(b.dmg * 0.65), false, 'splash', b.goldBonus);
        } else if (b.towerId === 'tesla') {
          playSe('tesla');
          let chainSrc = e, chains = 0;
          for (const other of gameState.enemies) {
            if (other.id !== e.id && chains < 3 && Math.hypot(other.x - chainSrc.x, other.y - chainSrc.y) < 75) {
              gameState.lightnings.push({ x1: chainSrc.x, y1: chainSrc.y, x2: other.x, y2: other.y, life: 0.18 });
              applyDamage(other, Math.floor(b.dmg * 0.7), false, 'tesla_arc', b.goldBonus);
              chainSrc = other; chains++;
            }
          }
        }
        if (b.towerId !== 'laser') { gameState.bullets.splice(i, 1); break; }
      }
    }
  }

  const dSpd = (gameState.dailyRule && gameState.dailyRule.enemySpd) ? gameState.dailyRule.enemySpd : 1;
  for (let i = gameState.enemies.length - 1; i >= 0; i--) {
    const e = getItem(gameState.enemies, i);
    if (e.hp <= 0) { gameState.enemies.splice(i, 1); continue; }
    e.rot += dt * 2.5;
    if (e.slowTimer > 0) e.slowTimer -= dt;
    if (e.type.regen > 0 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.type.regen * dt);
    if (e.type.id === 'hex') {
      e.jamCd -= dt;
      if (e.jamCd <= 0) {
        e.jamCd = 6.0;
        const targetPed = getItem(gameState.pedestals, Math.floor(Math.random() * 6));
        targetPed.jamTimer = 3.0;
        spawnParticles(cx, cy, '#ff2a6d', 10);
        showToast('⚠ ボスが台座 #' + (targetPed.index + 1) + ' をジャミング！');
      }
    }
    const spdMult = (e.slowTimer > 0 ? 0.45 : 1.0) * dSpd, ang = Math.atan2(cy - e.y, cx - e.x);
    e.x += Math.cos(ang) * e.type.speed * spdMult * dt; e.y += Math.sin(ang) * e.type.speed * spdMult * dt;
    if (Math.hypot(e.x - cx, e.y - cy) < 22) {
      gameState.hp = Math.max(0, gameState.hp - (e.type.id === 'hex' ? 25 : 10));
      gameState.shake = 8; gameState.enemies.splice(i, 1);
      spawnParticles(cx, cy, '#ff2a6d', 14); playSe('dmg'); updateHud();
      if (gameState.hp <= 0) { endGame(false); return; }
    }
  }

  for (let i = gameState.particles.length - 1; i >= 0; i--) { const p = getItem(gameState.particles, i); p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) gameState.particles.splice(i, 1); }
  for (let i = gameState.floats.length - 1; i >= 0; i--) { const f = getItem(gameState.floats, i); f.y -= 24 * dt; f.life -= dt; if (f.life <= 0) gameState.floats.splice(i, 1); }
  for (let i = gameState.lightnings.length - 1; i >= 0; i--) { const l = getItem(gameState.lightnings, i); l.life -= dt; if (l.life <= 0) gameState.lightnings.splice(i, 1); }
  if (!gameState.waveClearing && gameState.spawnQueue.length === 0 && gameState.enemies.length === 0) { gameState.waveClearing = true; onWaveClear(); }
}

function applyDamage(enemy, dmg, isCrit, towerId, goldBonus) {
  if (enemy.shield > 0) {
    enemy.shield--; playSe('shield');
    gameState.floats.push({ x: enemy.x, y: enemy.y - 12, text: 'GUARD', color: '#00f0ff', life: 0.45 });
    return;
  }
  enemy.hp -= dmg;
  if (isCrit) gameState.shake = Math.max(gameState.shake, 4);
  if (towerId === 'ice') enemy.slowTimer = 2.5;
  if (towerId === 'miner') gameState.gold += Math.max(1, Math.min(15, Math.floor(Math.log10(dmg + 10) * 2)));
  gameState.floats.push({ x: enemy.x + (Math.random() - 0.5) * 10, y: enemy.y - 10, text: (isCrit ? '!' : '') + formatNum(dmg), color: isCrit ? '#ffd600' : '#ffffff', life: 0.55 });
  if (enemy.hp <= 0) {
    gameState.kills++;
    const gMult = (1 + meta.skills.coin1 * 0.10) * gameState.buffs.goldMult * (goldBonus || 1);
    gameState.gold += Math.max(1, Math.floor(enemy.type.gold * gMult));
    spawnParticles(enemy.x, enemy.y, enemy.type.color, enemy.type.id === 'hex' ? 24 : 9);
    if (enemy.type.id === 'hex') gameState.shake = 12;
    if (enemy.type.split > 0 && !enemy.isMini) {
      const miniType = getItem(ENEMY_TYPES, 0);
      for (let s = 0; s < enemy.type.split; s++) {
        gameState.enemies.push({ id: Math.random(), type: miniType, x: enemy.x + (s === 0 ? -12 : 12), y: enemy.y + (Math.random() - 0.5) * 12, hp: Math.floor(enemy.maxHp * 0.35), maxHp: Math.floor(enemy.maxHp * 0.35), shield: 0, slowTimer: 0, rot: 0, jamCd: 99, isMini: true });
      }
    }
    playSe('hit'); updateHud();
  }
}

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 75;
    gameState.particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color: color, life: 0.3 + Math.random() * 0.25 });
  }
}

function drawBattle() {
  const wrap = document.getElementById('battle-wrap'), canvas = document.getElementById('game-canvas');
  if (canvas.width !== wrap.clientWidth || canvas.height !== wrap.clientHeight) { canvas.width = wrap.clientWidth; canvas.height = wrap.clientHeight; }
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const cx = Math.floor(W / 2), cy = Math.floor(H / 2), hexRadius = Math.min(W, H) * 0.24;

  ctx.save();
  if (gameState.shake > 0) ctx.translate((Math.random() - 0.5) * gameState.shake, (Math.random() - 0.5) * gameState.shake);
  ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#101829';
  for (let x = 0; x < W; x += 16) for (let y = 0; y < H; y += 16) ctx.fillRect(x, y, 2, 2);

  ctx.strokeStyle = '#1e2c4a'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 6; i++) { const p = getPedestalPos(cx, cy, hexRadius, i); if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }
  ctx.closePath(); ctx.stroke();

  const selPedPos = getPedestalPos(cx, cy, hexRadius, gameState.selectedPedestal), selEval = evaluatePedestal(gameState.selectedPedestal, true);
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)'; ctx.setLineDash(new Array(4, 4)); ctx.beginPath();
  ctx.arc(selPedPos.x, selPedPos.y, selEval.range, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);

  drawPixelPoly(ctx, cx, cy, 24, 6, Date.now() * 0.001, '#00f0ff', true);
  drawPixelPoly(ctx, cx, cy, 13, 6, -Date.now() * 0.002, '#05070c', true);
  ctx.fillStyle = '#ffd600'; ctx.fillRect(cx - 3, cy - 3, 6, 6);

  for (let i = 0; i < 6; i++) {
    const ped = getItem(gameState.pedestals, i), p = getPedestalPos(cx, cy, hexRadius, i);
    const tower = TOWERS.find(t => t.id === ped.towerId) || getItem(TOWERS, 0);
    const active = Boolean(getItem(ped.slots, 0) || getItem(ped.slots, 1) || getItem(ped.slots, 2));
    if (i === gameState.selectedPedestal) { ctx.strokeStyle = '#ffd600'; ctx.lineWidth = 2; ctx.strokeRect(p.x - 18, p.y - 18, 36, 36); }
    drawPixelPoly(ctx, p.x, p.y, 13 - ped.recoil * 0.5, 6, 0, active ? tower.color : '#1b2436', true);
    if (ped.jamTimer > 0) {
      ctx.strokeStyle = '#ff2a6d'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(p.x - 12, p.y - 12); ctx.lineTo(p.x + 12, p.y + 12);
      ctx.moveTo(p.x + 12, p.y - 12); ctx.lineTo(p.x - 12, p.y + 12); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff'; ctx.font = '9px "Press Start 2P", monospace'; ctx.fillText(String(i + 1), p.x - 4, p.y + 4);
  }

  for (const l of gameState.lightnings) {
    ctx.strokeStyle = '#66ffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(l.x1, l.y1);
    ctx.lineTo((l.x1 + l.x2) / 2 + (Math.random() - 0.5) * 14, (l.y1 + l.y2) / 2 + (Math.random() - 0.5) * 14);
    ctx.lineTo(l.x2, l.y2); ctx.stroke();
  }

  for (const e of gameState.enemies) {
    const ex = Math.round(e.x / 2) * 2, ey = Math.round(e.y / 2) * 2, r = e.type.id === 'hex' ? 16 : (e.isMini ? 7 : 10);
    drawPixelPoly(ctx, ex, ey, r, e.type.sides, e.rot, e.slowTimer > 0 ? '#66ffff' : e.type.color, true);
    if (e.shield > 0) { ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2; ctx.strokeRect(ex - r - 3, ey - r - 3, (r + 3) * 2, (r + 3) * 2); }
    const bw = e.type.id === 'hex' ? 28 : 18, ratio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = '#000'; ctx.fillRect(ex - bw / 2 - 1, ey - r - 8, bw + 2, 5);
    ctx.fillStyle = '#05ffa1'; ctx.fillRect(ex - bw / 2, ey - r - 7, Math.round(bw * ratio), 3);
  }
  for (const b of gameState.bullets) {
    const bx = Math.round(b.x / 2) * 2, by = Math.round(b.y / 2) * 2, sz = b.towerId === 'cannon' ? 8 : (b.towerId === 'fact' ? 9 : 5);
    ctx.fillStyle = b.isCrit ? '#ffd600' : b.color; ctx.fillRect(bx - sz / 2, by - sz / 2, sz, sz);
    ctx.fillStyle = '#fff'; ctx.fillRect(bx - 1, by - 1, 2, 2);
  }
  for (const p of gameState.particles) { ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 3); }
  ctx.font = '10px "Press Start 2P", monospace';
  for (const f of gameState.floats) {
    ctx.fillStyle = '#000'; ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
    ctx.fillStyle = f.color; ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
  }
  ctx.restore();
}

document.getElementById('game-canvas').addEventListener('pointerdown', (e) => {
  if (!gameState.running) return;
  const rect = e.target.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
  const cx = rect.width / 2, cy = rect.height / 2, hexRadius = Math.min(rect.width, rect.height) * 0.24;
  for (let i = 0; i < 6; i++) {
    const p = getPedestalPos(cx, cy, hexRadius, i);
    if (Math.hypot(x - p.x, y - p.y) < 26) { gameState.selectedPedestal = i; playSe('hit'); renderGameUI(); break; }
  }
});
const NUM_UNITS = new Array('', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td');
function formatNum(n) {
  if (!isFinite(n)) return 'INF';
  if (n < 1000) return String(Math.floor(n));
  const tier = Math.floor(Math.log10(Math.abs(n)) / 3);
  if (tier >= NUM_UNITS.length) return n.toExponential(2).replace('+', '');
  const scaled = n / Math.pow(10, tier * 3);
  const dec = scaled >= 100 ? 0 : (scaled >= 10 ? 1 : 2);
  return scaled.toFixed(dec) + getItem(NUM_UNITS, tier);
}

function updateHud() {
  document.getElementById('hud-wave').textContent = gameState.mode === 'normal' ? ('WAVE ' + gameState.wave + '/20') : (gameState.mode === 'daily' ? ('WAVE ' + gameState.wave + '/15') : ('WAVE ' + gameState.wave));
  document.getElementById('hud-gold').textContent = formatNum(gameState.gold);
  document.getElementById('hud-hp-text').textContent = gameState.hp + '/' + gameState.maxHp;
  document.getElementById('hud-hp-bar').style.width = Math.max(0, (gameState.hp / gameState.maxHp) * 100) + '%';
  document.getElementById('btn-buy-blk').textContent = '+ブロック(' + formatNum(gameState.blockCost) + 'G)';
  document.getElementById('btn-buy-pow').textContent = '+累乗(' + formatNum(gameState.powCost) + 'G)';
}

function renderGameUI() {
  updateHud();
  const ped = getItem(gameState.pedestals, gameState.selectedPedestal);
  const evalRes = evaluatePedestal(gameState.selectedPedestal, true);
  const jamStr = ped.jamTimer > 0 ? ' [⚠ジャミング中]' : '';
  document.getElementById('pedestal-title').textContent = '台座 ' + getItem(PED_NAMES, gameState.selectedPedestal) + ' 選択中' + jamStr;
  document.getElementById('tower-desc').textContent = evalRes.tower.name + ': ' + evalRes.tower.formula;

  const formRes = calcFormationBonuses();
  document.getElementById('synergy-display').textContent =
    formRes.tags.length > 0 ? '陣形ボーナス: ' + formRes.tags.join(' / ') : '陣形ボーナス: なし (6種揃い・統一・三角配置で発動)';

  const tRow = document.getElementById('tower-buttons');
  tRow.innerHTML = '';
  const allOpen = gameState.dailyRule && gameState.dailyRule.allTowers;
  　TOWERS.forEach(t => {
    const unlocked = t.prestigeOnly
      ? (allOpen || Boolean(meta.prestige && meta.prestige.pFact > 0))
      : (allOpen || meta.skills.unlock2 >= t.unlockLv);
    const btn = document.createElement('div');
    btn.className = 'tower-chip' + (ped.towerId === t.id ? ' active' : '') + (!unlocked ? ' locked' : '');
    const s1 = document.createElement('span'); s1.style.color = t.color; s1.style.fontWeight = 'bold'; s1.textContent = t.short;
    const s2 = document.createElement('span'); s2.style.fontSize = '9px'; s2.style.color = 'var(--muted)';
    s2.textContent = unlocked ? '選択' : (t.prestigeOnly ? '要転生' : ('要Lv' + t.unlockLv));
    btn.appendChild(s1); btn.appendChild(s2);
    btn.onclick = () => selectTowerType(t.id);
    tRow.appendChild(btn);
  });

  document.getElementById('formula-text').textContent = '式: ' + evalRes.formulaStr;
  document.getElementById('dps-text').textContent = '単発出力: ' + formatNum(evalRes.power) + ' (' + evalRes.fireRate.toFixed(1) + '/s)';

  const slotLabels = new Array('A(基本)', 'B(基本)', ped.towerId === 'prism' ? 'C(自由)' : 'C(乗算)', 'P(累乗)');
  for (let s = 0; s < 4; s++) {
    const box = document.getElementById('slot-' + s);
    box.classList.toggle('selected', gameState.selectedSlot === s);
    box.querySelector('.slot-label').textContent = getItem(slotLabels, s);
    const blk = getItem(ped.slots, s);
    const valEl = document.getElementById('slot-val-' + s);
    valEl.textContent = getBlockLabel(blk);
    valEl.style.color = blk ? (blk.type === 'pow' ? '#ff85a8' : blk.type === 'mul' ? '#e099ff' : blk.type === 'spc' ? '#05ffa1' : '#00f0ff') : '#556688';
  }

  const invGrid = document.getElementById('inventory-grid');
  invGrid.innerHTML = '';
  gameState.inventory.forEach((blk, idx) => {
    const el = document.createElement('div');
    el.className = 'blk-item ' + getBlockClass(blk) + (gameState.selectedInvIdx === idx ? ' selected' : '');
    el.textContent = getBlockLabel(blk);
    el.onclick = () => clickInvBlock(idx);
    invGrid.appendChild(el);
  });
}

function openDailyModal() {
  const rule = getTodaysDailyRule();
  const today = getTodayStr();
  const cleared = meta.dailyClearedDate === today;
  const body = document.getElementById('daily-body');
  body.innerHTML = '';

  const card = document.createElement('div');
  card.className = 'daily-card';
  const lines = new Array(
    '【本日の日付】 ' + today,
    '【特別ルール】 ' + rule.name,
    rule.desc,
    '【初回クリア報酬】 ★ +' + rule.starReward + ' スター'
  );
  lines.forEach((txt, i) => {
    const d = document.createElement('div');
    d.style.color = i === 1 ? 'var(--yellow)' : 'var(--text)';
    d.style.fontWeight = i === 1 ? 'bold' : 'normal';
    d.textContent = txt;
    card.appendChild(d);
  });

  const btn = document.createElement('button');
  btn.className = 'px-btn green';
  btn.style.marginTop = '8px';
  btn.textContent = cleared ? '本日クリア済み（再挑戦する）' : '▶ デイリー防衛戦を開始する';
  btn.onclick = () => { closeModal('daily-modal'); startGame('daily'); };
  card.appendChild(btn);
  body.appendChild(card);
  document.getElementById('daily-modal').classList.add('active');
}

function calcPrestigeGain() {
  const w = meta.stats.bestEndlessWave || 0;
  if (w < 60) return 0;
  return Math.max(1, Math.floor(Math.pow(w - 59, 1.35) + Math.log10((meta.stats.maxPower || 1) + 1)));
}

function openPrestigeModal() {
  document.getElementById('prestige-crystals').textContent = formatNum(meta.crystals);
  const body = document.getElementById('prestige-body');
  body.innerHTML = '';
  const canPrestige = (meta.stats.bestEndlessWave || 0) >= 60;
  const gain = calcPrestigeGain();

  const topCard = document.createElement('div');
  topCard.className = 'prestige-card';
  const info1 = document.createElement('div');
  info1.style.color = 'var(--yellow)';
  info1.style.fontWeight = 'bold';
  info1.textContent = '解放条件: エンドレス WAVE 60 到達 (現在最高: WAVE ' + (meta.stats.bestEndlessWave || 0) + ')';
  topCard.appendChild(info1);

  const info2 = document.createElement('div');
  info2.style.fontSize = '12px';
  info2.textContent = '転生すると所持★と通常スキルツリーがリセットされ、代わりに転生クリスタルを獲得します（最高記録・図鑑は維持）。';
  topCard.appendChild(info2);

  const pBtn = document.createElement('button');
  pBtn.className = 'px-btn purple';
  pBtn.disabled = !canPrestige;
  pBtn.textContent = canPrestige ? ('🔮 転生を実行する (+' + gain + ' 🔮獲得)') : '🔒 エンドレス WAVE 60 未到達';
  pBtn.onclick = () => {
    if (canPrestige && confirm('★スターと通常スキルツリーをリセットして転生しますか？')) {
      meta.crystals += gain;
      meta.prestigeCount = (meta.prestigeCount || 0) + 1;
      meta.coins = 0;
      meta.skills = Object.assign({}, DEFAULT_SKILLS);
      saveMeta();
      playSe('clear');
      showToast('転生完了！ +' + gain + ' 🔮獲得！');
      openPrestigeModal();
    }
  };
  topCard.appendChild(pBtn);
  body.appendChild(topCard);

  const pDefs = [
    { id: 'pFact', name: '禁断の階乗砲解放', desc: '超火力タワー「階乗オベリスク」を永久解放する', base: 5, step: 0, max: 1 },
    { id: 'pAtk', name: '神域の演算', desc: '全タワー最終出力 永久 ×2倍/Lv (現在 ×' + Math.pow(2, meta.prestige.pAtk || 0) + ')', base: 1, step: 2 },
    { id: 'pGold', name: '転生者の軍資金', desc: '開始時初期GOLD 永久 +100G/Lv', base: 1, step: 1 },
    { id: 'pEvo', name: 'レア進化の祝福', desc: '合成時レア進化(R/SR/UR)確率 +8%/Lv', base: 2, step: 2 },
    { id: 'pStar', name: '星屑の輪廻', desc: 'WAVEクリア獲得スター 永久 +25%/Lv', base: 1, step: 2 }
  ];
  pDefs.forEach(pd => {
    const lv = meta.prestige[pd.id] || 0;
    const isMax = pd.max && lv >= pd.max;
    const cost = pd.base + lv * pd.step;
    const row = document.createElement('div');
    row.className = 'px-box-sm skill-node';
    const left = document.createElement('div'); left.style.flex = '1';
    const t = document.createElement('div'); t.style.color = isMax ? 'var(--yellow)' : 'var(--purple)'; t.style.fontWeight = 'bold';
    t.textContent = pd.name + (pd.max ? (isMax ? ' [解放済]' : ' [未解放]') : (' [Lv.' + lv + ']'));
    const d = document.createElement('div'); d.style.fontSize = '11px'; d.textContent = pd.desc;
    left.appendChild(t); left.appendChild(d);

    const b = document.createElement('button');
    b.className = 'px-btn purple'; b.style.padding = '6px 8px'; b.style.fontSize = '11px';
    b.disabled = isMax || meta.crystals < cost;
    b.textContent = isMax ? '済' : (cost + '🔮');
    b.onclick = () => {
      if (!isMax && meta.crystals >= cost) {
        meta.crystals -= cost;
        meta.prestige[pd.id] = lv + 1;
        saveMeta(); playSe('merge'); openPrestigeModal();
      }
    };
    row.appendChild(left); row.appendChild(b);
    body.appendChild(row);
  });

  document.getElementById('prestige-modal').classList.add('active');
}
function onWaveClear() {
  playSe('clear');
  const pStarMult = 1 + (meta.prestige.pStar || 0) * 0.25;
  const starGain = Math.floor((3 + gameState.wave * 2) * (1 + meta.skills.coin1 * 0.1) * pStarMult);
  gameState.earnedStars += starGain;
  meta.coins += starGain;

  if (gameState.mode === 'normal' && gameState.wave >= 20) { endGame(true); return; }
  if (gameState.mode === 'daily' && gameState.wave >= 15) { endGame(true); return; }

  const choices = [
    { title: 'ブロック支給パック', desc: 'ランダムなブロックを2個獲得する', action: () => { for (let i = 0; i < 2; i++) if (gameState.inventory.length < 18) gameState.inventory.push(generateRandomBlock(true)); } },
    { title: '臨時軍資金 +' + formatNum(80 + gameState.wave * 25) + 'G', desc: '即座にボーナスGOLDを獲得する', action: () => { gameState.gold += (80 + gameState.wave * 25); } },
    { title: 'コア緊急修復 & 出力強化', desc: 'コアHPを35回復し、全タワー出力 +12%', action: () => { gameState.hp = Math.min(gameState.maxHp, gameState.hp + 35); gameState.buffs.atkMult *= 1.12; } },
    { title: 'クロックオーバーブースト', desc: '全タワー攻撃速度 +12% ＆ クリティカル率 +3%', action: () => { gameState.buffs.spdMult *= 1.12; gameState.buffs.critBonus += 0.03; } }
  ];
  const shuffled = choices.sort(() => Math.random() - 0.5).slice(0, 3);
  const box = document.getElementById('reward-choices');
  box.innerHTML = '';
  shuffled.forEach(c => {
    const div = document.createElement('div');
    div.className = 'px-box-sm reward-card';
    const tEl = document.createElement('div'); tEl.style.color = 'var(--yellow)'; tEl.style.fontWeight = 'bold'; tEl.textContent = '▶ ' + c.title;
    const dEl = document.createElement('div'); dEl.style.fontSize = '12px'; dEl.style.color = 'var(--text)'; dEl.textContent = c.desc;
    div.appendChild(tEl); div.appendChild(dEl);
    div.onclick = () => { c.action(); closeModal('reward-modal'); renderGameUI(); startWave(gameState.wave + 1); };
    box.appendChild(div);
  });
  document.getElementById('reward-modal').classList.add('active');
}

function endGame(cleared) {
  gameState.running = false; stopBgm();
  let dailyBonus = 0;
  if (gameState.mode === 'normal') {
    const reached = cleared ? 20 : gameState.wave;
    if (reached > meta.stats.bestWave) meta.stats.bestWave = reached;
  } else if (gameState.mode === 'daily') {
    if (cleared && meta.dailyClearedDate !== getTodayStr() && gameState.dailyRule) {
      meta.dailyClearedDate = getTodayStr();
      dailyBonus = gameState.dailyRule.starReward;
      meta.coins += dailyBonus;
      gameState.earnedStars += dailyBonus;
    }
  } else if (gameState.wave > meta.stats.bestEndlessWave) {
    meta.stats.bestEndlessWave = gameState.wave;
  }
  if (gameState.maxPower > meta.stats.maxPower) meta.stats.maxPower = gameState.maxPower;
  meta.stats.totalKills += gameState.kills;
  if (gameState.wave > meta.stats.bestDist) meta.stats.bestDist = gameState.wave;
  saveMeta(); submitScoreToFirebase();

  document.getElementById('result-title').textContent = cleared ? '★ STAGE CLEAR! ★' : 'CORE DESTROYED - GAME OVER';
  const modeStr = gameState.mode === 'normal' ? '通常防衛戦' : (gameState.mode === 'daily' ? 'デイリー挑戦' : 'エンドレス');
  const rBody = document.getElementById('result-body');
  rBody.innerHTML = '';

  const card = document.createElement('div');
  card.className = 'px-box-sm'; card.style.padding = '10px';
  const lines = new Array(
    'モード: ' + modeStr,
    '到達WAVE: ' + gameState.wave,
    '最大単発出力: ' + formatNum(gameState.maxPower),
    '今回撃破数: ' + gameState.kills + ' 体',
    '獲得スター: +' + formatNum(gameState.earnedStars) + ' ★' + (dailyBonus > 0 ? (' (初回デイリー +' + dailyBonus + '★含む)') : ''),
    '※オンラインランキングへ自動送信しました'
  );
  lines.forEach(txt => { const p = document.createElement('div'); p.textContent = txt; card.appendChild(p); });
  rBody.appendChild(card);
  document.getElementById('result-modal').classList.add('active');
}

function returnHome() { closeModal('result-modal'); switchScreen('home-screen'); startHomeAnim(); }

async function submitScoreToFirebase() {
  const uid = meta.deviceUid;
  if (!uid) return;
  const payload = {
    uid: uid, name: meta.playerName || 'PLAYER',
    wave: meta.stats.bestWave || 0, endless: meta.stats.bestEndlessWave || 0,
    dist: meta.stats.bestDist || 0, power: meta.stats.maxPower || 0,
    kills: meta.stats.totalKills || 0, updatedAt: Date.now()
  };
  try {
    await fetch(FIREBASE_URL + '/' + encodeURIComponent(uid) + '.json', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
  } catch (e) {}
}

let cachedScores = [], currentRankTab = 'wave';
async function openRankingModal() {
  document.getElementById('ranking-modal').classList.add('active');
  const listEl = document.getElementById('ranking-list');
  listEl.textContent = 'ランキングデータ取得中...';
  await submitScoreToFirebase();
  try {
    const res = await fetch(FIREBASE_URL + '.json');
    const data = await res.json();
    cachedScores = data ? Object.values(data).filter(item => item && typeof item === 'object') : [];
    renderRankingList();
  } catch (e) { listEl.textContent = '通信エラーが発生しました'; }
}

function switchRankTab(tab, btn) {
  currentRankTab = tab;
  document.querySelectorAll('#rank-tabs .px-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderRankingList();
}

function renderRankingList() {
  const listEl = document.getElementById('ranking-list');
  const sorted = [...cachedScores].sort((a, b) => (Number(b[currentRankTab]) || 0) - (Number(a[currentRankTab]) || 0)).slice(0, 30);
  listEl.innerHTML = '';
  if (sorted.length === 0) { listEl.textContent = 'まだスコアが登録されていません'; return; }
  sorted.forEach((entry, idx) => {
    const isYou = entry.uid === meta.deviceUid;
    const val = Number(entry[currentRankTab]) || 0;
    const valLabel = currentRankTab === 'power' ? formatNum(val) : currentRankTab === 'kills' ? formatNum(val) + '体' : 'WAVE ' + val;
    const row = document.createElement('div'); row.className = 'rank-row' + (isYou ? ' you' : '');
    const left = document.createElement('div');
    const rNum = document.createElement('span'); rNum.style.color = idx < 3 ? 'var(--yellow)' : 'var(--muted)'; rNum.style.fontWeight = 'bold'; rNum.textContent = '#' + (idx + 1) + ' ';
    left.appendChild(rNum);
    const nSpan = document.createElement('span'); nSpan.textContent = entry.name || 'PLAYER'; left.appendChild(nSpan);
    if (isYou) { const yBadge = document.createElement('span'); yBadge.className = 'you-badge'; yBadge.textContent = 'YOU'; left.appendChild(yBadge); }
    const right = document.createElement('div'); right.style.color = 'var(--cyan)'; right.style.fontWeight = 'bold'; right.textContent = valLabel;
    row.appendChild(left); row.appendChild(right); listEl.appendChild(row);
  });
}
const TREE_POS = {
  root:    { x: 280, y: 260, short: '六角コア' },
  atk1:    { x: 280, y: 175, short: '演算増幅' },
  crit:    { x: 245, y: 95,  short: '臨界突破' },
  over:    { x: 315, y: 40,  short: '超過出力' },
  spd1:    { x: 365, y: 210, short: '高速時計' },
  blt:     { x: 450, y: 165, short: '加速弾頭' },
  haste:   { x: 505, y: 95,  short: '量子並列' },
  syn1:    { x: 365, y: 310, short: '隣接共鳴' },
  syn2:    { x: 450, y: 355, short: '幾何陣形' },
  hexall:  { x: 505, y: 425, short: '六位一体' },
  hp1:     { x: 280, y: 345, short: 'コア装甲' },
  coin1:   { x: 245, y: 425, short: '黄金錬成' },
  guard:   { x: 315, y: 480, short: '防衛障壁' },
  blk1:    { x: 195, y: 310, short: '初期支給' },
  mult:    { x: 105, y: 355, short: '乗算触媒' },
  unlock2: { x: 195, y: 210, short: '兵装解放' }
};

let selectedSkillId = 'root';

function openSkillModal() {
  renderSkillTree();
  document.getElementById('skill-modal').classList.add('active');
  setTimeout(() => {
    const vp = document.getElementById('tree-vp');
    if (vp) {
      vp.scrollLeft = Math.max(0, 280 - vp.clientWidth / 2);
      vp.scrollTop = Math.max(0, 260 - vp.clientHeight / 2);
    }
  }, 30);
}

function renderSkillTree() {
  const prevVp = document.getElementById('tree-vp');
  const savedLeft = prevVp ? prevVp.scrollLeft : null;
  const savedTop = prevVp ? prevVp.scrollTop : null;

  document.getElementById('skill-coins').textContent = formatNum(meta.coins);
  const list = document.getElementById('skill-list');
  list.innerHTML = '';

  const vp = document.createElement('div');
  vp.id = 'tree-vp';
  vp.className = 'tree-viewport';

  const canvas = document.createElement('div');
  canvas.className = 'tree-canvas';

  const svgNs = ['http:/', 'www.' + 'w3.org', '2000', 'svg'].join('/');
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('class', 'tree-lines');
  svg.setAttribute('viewBox', '0 0 560 520');

  SKILL_DEFS.forEach(sk => {
    if (!sk.req) return;
    const p1 = TREE_POS[sk.req], p2 = TREE_POS[sk.id];
    if (!p1 || !p2) return;
    const line = document.createElementNS(svgNs, 'line');
    line.setAttribute('x1', p1.x); line.setAttribute('y1', p1.y);
    line.setAttribute('x2', p2.x); line.setAttribute('y2', p2.y);
    const parentLv = meta.skills[sk.req] || 0, myLv = meta.skills[sk.id] || 0;
    line.setAttribute('stroke', myLv > 0 ? '#ffd600' : (parentLv > 0 ? '#00f0ff' : '#2a3954'));
    line.setAttribute('stroke-width', myLv > 0 ? '4' : '2');
    svg.appendChild(line);
  });
  canvas.appendChild(svg);

  SKILL_DEFS.forEach(sk => {
    const pos = TREE_POS[sk.id];
    if (!pos) return;
    const lv = meta.skills[sk.id] || 0;
    const unlocked = !sk.req || (meta.skills[sk.req] || 0) > 0;
    const isMax = lv >= sk.max;

    const node = document.createElement('div');
    node.className = 't-node' + (isMax ? ' maxed' : (unlocked ? ' unlocked' : ' locked')) + (selectedSkillId === sk.id ? ' selected' : '');
    node.style.left = pos.x + 'px'; node.style.top = pos.y + 'px';

    const nName = document.createElement('div'); nName.className = 't-node-name'; nName.textContent = pos.short;
    const nLv = document.createElement('div'); nLv.className = 't-node-lv'; nLv.textContent = lv + '/' + sk.max;
    node.appendChild(nName); node.appendChild(nLv);
    node.onclick = () => { selectedSkillId = sk.id; renderSkillTree(); playSe('hit'); };
    canvas.appendChild(node);
  });

  vp.appendChild(canvas);
  list.appendChild(vp);

  if (savedLeft !== null && savedTop !== null) {
    vp.scrollLeft = savedLeft;
    vp.scrollTop = savedTop;
  }

  const selSk = SKILL_DEFS.find(x => x.id === selectedSkillId) || SKILL_DEFS[0];
  const lv = meta.skills[selSk.id] || 0;
  const unlocked = !selSk.req || (meta.skills[selSk.req] || 0) > 0;
  const isMax = lv >= selSk.max;
  const cost = selSk.baseCost + lv * selSk.step;
  const dis = (!unlocked || isMax || meta.coins < cost);

  const dBox = document.createElement('div');
  dBox.className = 'tree-detail-box';
  const info = document.createElement('div'); info.style.flex = '1';

  const title = document.createElement('div');
  title.style.color = isMax ? 'var(--yellow)' : 'var(--cyan)';
  title.style.fontWeight = 'bold'; title.style.fontSize = '13px';
  title.textContent = selSk.name + ' [Lv.' + lv + '/' + selSk.max + ']';
  info.appendChild(title);

  const desc = document.createElement('div');
  desc.style.fontSize = '11px'; desc.style.color = 'var(--text)'; desc.style.marginTop = '2px';
  desc.textContent = selSk.desc;
  info.appendChild(desc);

  if (!unlocked) {
    const reqObj = SKILL_DEFS.find(x => x.id === selSk.req);
    const reqLine = document.createElement('div');
    reqLine.style.fontSize = '10px'; reqLine.style.color = 'var(--pink)';
    reqLine.textContent = '解放条件: ' + (reqObj ? reqObj.name : '') + ' Lv.1以上';
    info.appendChild(reqLine);
  }

  const upBtn = document.createElement('button');
  upBtn.className = 'px-btn yellow';
  upBtn.style.padding = '8px 10px'; upBtn.style.fontSize = '12px';
  upBtn.disabled = dis;
  upBtn.textContent = isMax ? 'MAX' : ('強化 ' + formatNum(cost) + '★');
  upBtn.onclick = () => {
    if (!dis) { meta.coins -= cost; meta.skills[selSk.id] = lv + 1; saveMeta(); playSe('merge'); renderSkillTree(); }
  };

  dBox.appendChild(info); dBox.appendChild(upBtn);
  list.appendChild(dBox);
}

function recordSeenTower(id) { if (!meta.seenTowers.includes(id)) { meta.seenTowers.push(id); saveMeta(); } }
function recordSeenEnemy(id) { if (!meta.seenEnemies.includes(id)) { meta.seenEnemies.push(id); saveMeta(); } }

function addCodexHeader(parent, text, color) {
  const h = document.createElement('div');
  h.style.color = color; h.style.fontWeight = 'bold'; h.style.marginTop = '6px'; h.textContent = text;
  parent.appendChild(h);
}
function addCodexCard(parent, title, titleColor, subText, bodyText, opacity) {
  const card = document.createElement('div');
  card.className = 'px-box-sm'; card.style.padding = '6px 8px'; card.style.fontSize = '12px';
  if (opacity) card.style.opacity = opacity;
  const top = document.createElement('div');
  top.style.color = titleColor; top.style.fontWeight = 'bold'; top.textContent = title + ' ' + subText;
  card.appendChild(top);
  const desc = document.createElement('div');
  desc.style.color = 'var(--muted)'; desc.style.fontSize = '11px'; desc.textContent = bodyText;
  card.appendChild(desc);
  parent.appendChild(card);
}

function openCodexModal() {
  const list = document.getElementById('codex-list');
  list.innerHTML = '';
  addCodexHeader(list, '【タワー図鑑】', 'var(--cyan)');
  TOWERS.forEach(t => {
    const seen = meta.seenTowers.includes(t.id);
    addCodexCard(list, seen ? t.name : '？？？', t.color, '[' + t.formula + ']', seen ? t.desc : '未発見のタワー', '1');
  });
  addCodexHeader(list, '【エネミー図鑑】', 'var(--pink)');
  ENEMY_TYPES.forEach(e => {
    const seen = meta.seenEnemies.includes(e.id);
    addCodexCard(list, seen ? e.name : '？？？', e.color, '(' + e.sides + '角形)', seen ? e.desc : '未遭遇のポリゴン敵', '1');
  });
  const achs = [
    { name: '初陣の防衛者', ok: meta.stats.bestWave >= 5, desc: '通常防衛戦 WAVE 5 到達' },
    { name: '六角数式マスター', ok: meta.stats.bestWave >= 20, desc: '通常防衛戦 WAVE 20 制覇' },
    { name: 'メガパワー演算', ok: meta.stats.maxPower >= 1000000, desc: '単発出力 1.00M 達成' },
    { name: 'テラ級インフレ', ok: meta.stats.maxPower >= 1e12, desc: '単発出力 1.00T(兆) 達成' },
    { name: '転生の扉', ok: (meta.prestigeCount || 0) >= 1, desc: 'エンドレス WAVE 60 到達＆初転生' },
    { name: 'ポリゴンハンター', ok: meta.stats.totalKills >= 500, desc: '累計撃破数 500体 達成' }
  ];
  addCodexHeader(list, '【実績バッジ】', 'var(--yellow)');
  achs.forEach(a => {
    addCodexCard(list, (a.ok ? '★ 達成 : ' : '□ 未達成 : ') + a.name, a.ok ? 'var(--green)' : 'var(--muted)', '', a.desc, a.ok ? '1' : '0.45');
  });
  document.getElementById('codex-modal').classList.add('active');
}

function openHelpModal() { document.getElementById('help-modal').classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }
function switchScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); document.getElementById(id).classList.add('active'); }

function updateHomeUI() {
  document.getElementById('player-name-input').value = meta.playerName;
  document.getElementById('home-coins').textContent = formatNum(meta.coins);
  document.getElementById('home-crystals').textContent = formatNum(meta.crystals || 0);
  document.getElementById('stat-best-wave').textContent = meta.stats.bestWave;
  document.getElementById('stat-best-endless').textContent = meta.stats.bestEndlessWave;
  document.getElementById('stat-max-power').textContent = formatNum(meta.stats.maxPower);
  document.getElementById('stat-total-kills').textContent = formatNum(meta.stats.totalKills);
  const pBtn = document.getElementById('btn-prestige-open');
  if (pBtn) {
    const canP = (meta.stats.bestEndlessWave || 0) >= 60;
    pBtn.textContent = canP ? ('🔮 転生 (' + (meta.prestigeCount || 0) + '回済)') : '🔮 転生 (要W60)';
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.style.display = 'block';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2000);
}

window.addEventListener('DOMContentLoaded', () => {
  loadMeta();
  recoverOldSaveData();
  if (meta.playerName && meta.playerName !== 'PLAYER') {
    restoreFromFirebaseByName(meta.playerName);
  }
  startHomeAnim();
});

function getNewsList() {
  return Array.isArray(window.GAME_NEWS) ? window.GAME_NEWS.slice(0, 5) : [];
}

function updateNewsBadge() {
  const btn = document.getElementById('btn-news-open');
  const list = getNewsList();
  if (!btn || list.length === 0) return;
  const latestId = getItem(list, 0).id;
  const seenId = localStorage.getItem('hexFormulaNewsSeen') || '';
  btn.innerHTML = '';
  btn.appendChild(document.createTextNode('📢 お知らせ'));
  if (seenId !== latestId) {
    const b = document.createElement('span');
    b.className = 'new-badge';
    b.textContent = 'NEW!';
    btn.appendChild(b);
  }
}

function openNewsModal() {
  const newsData = getNewsList();
  if (newsData.length > 0) {
    localStorage.setItem('hexFormulaNewsSeen', getItem(newsData, 0).id);
    updateNewsBadge();
  }
  const list = document.getElementById('news-list');
  list.innerHTML = '';
  if (newsData.length === 0) list.textContent = '現在お知らせはありません';
  newsData.forEach(item => {
    const card = document.createElement('div');
    card.className = 'px-box-sm news-card';
    const head = document.createElement('div');
    head.style.display = 'flex'; head.style.justifyContent = 'space-between'; head.style.fontSize = '11px';
    const tag = document.createElement('span');
    tag.style.color = item.color || 'var(--yellow)'; tag.style.fontWeight = 'bold'; tag.textContent = '[' + (item.tag || 'INFO') + ']';
    const dt = document.createElement('span');
    dt.style.color = 'var(--muted)'; dt.textContent = item.date || '';
    head.appendChild(tag); head.appendChild(dt); card.appendChild(head);
    const ttl = document.createElement('div');
    ttl.style.color = 'var(--text)'; ttl.style.fontWeight = 'bold'; ttl.textContent = item.title || '';
    card.appendChild(ttl);
    const body = document.createElement('div');
    body.style.color = 'var(--muted)'; body.style.fontSize = '11px'; body.style.whiteSpace = 'pre-line'; body.textContent = item.body || '';
    card.appendChild(body);
    list.appendChild(card);
  });
  document.getElementById('news-modal').classList.add('active');
  playSe('coin');
}

window.addEventListener('DOMContentLoaded', () => {
  updateNewsBadge();
});
function toggleFullscreen() {
  const doc = window.document;
  const docEl = doc.documentElement;
  const reqFs = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
  const exitFs = doc.exitFullscreen || doc.webkitExitFullscreen || doc.msExitFullscreen;

  if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
    if (reqFs) {
      reqFs.call(docEl).catch(() => {
        showToast('iPhoneは共有ボタン→「ホーム画面に追加」で全画面になります！');
      });
    } else {
      showToast('共有ボタン→「ホーム画面に追加」で全画面になります！');
    }
  } else if (exitFs) {
    exitFs.call(doc);
  }
}
