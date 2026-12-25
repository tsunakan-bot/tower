let audioCtx = null;
let bgmTimer = null;
let bgmStep = 0;
let currentBgmMode = 'prep'; // 'prep' | 'battle' | 'boss'

// 音量設定の読み込み（初期値: BGM 50%, SE 70%）
let soundConfig = JSON.parse(localStorage.getItem('hexSoundConfig')) || {
  bgmVol: 0.5,
  seVol: 0.7
};

function saveSoundConfig() {
  localStorage.setItem('hexSoundConfig', JSON.stringify(soundConfig));
}

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  if (!bgmTimer) {
    startBgmLoop();
  }
}

// ユーザー操作の初回タップで自動再生を有効化
window.addEventListener('pointerdown', () => initAudio(), { once: true });

function playTone(freq, type = 'square', duration = 0.08, baseVol = 0.08, slideTo = null, isBgm = false) {
  const masterVol = isBgm ? soundConfig.bgmVol : soundConfig.seVol;
  if (masterVol <= 0.01) return;

  try {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const finalVol = baseVol * masterVol;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + duration);
    }

    gain.gain.setValueAtTime(finalVol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

const SFX = {
  click: () => playTone(660, 'square', 0.05, 0.08),
  build: () => {
    playTone(440, 'square', 0.07, 0.1);
    setTimeout(() => playTone(880, 'square', 0.1, 0.1), 60);
  },
  shoot: (type) => {
    if (type === 'sniper') playTone(320, 'sawtooth', 0.15, 0.08, 90);
    else if (type === 'gatling') playTone(750, 'square', 0.04, 0.05, 400);
    else if (type === 'frost') playTone(980, 'sine', 0.09, 0.08, 620);
    else playTone(520, 'square', 0.06, 0.07, 220);
  },
  hit: () => playTone(160, 'triangle', 0.05, 0.07, 80),
  kill: () => playTone(240, 'sawtooth', 0.12, 0.09, 60),
  damage: () => playTone(110, 'sawtooth', 0.25, 0.16, 45),
  clear: () => {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 'square', 0.12, 0.1), i * 80));
  },
  upgrade: () => {
    [587, 880, 1174].forEach((f, i) => setTimeout(() => playTone(f, 'triangle', 0.1, 0.12), i * 60));
  }
};

// 3種類のBGMパターン定義
const BGM_PATTERNS = {
  prep: {
    label: '準備フェーズ (CALM)',
    tempo: 260,
    wave: 'sine',
    bassWave: 'triangle',
    notes: [261.6, 329.6, 392.0, 493.9, 392.0, 329.6, 293.7, 349.2, 440.0, 523.3, 440.0, 349.2]
  },
  battle: {
    label: '通常防衛戦 (BATTLE)',
    tempo: 165,
    wave: 'triangle',
    bassWave: 'square',
    notes: [329.6, 329.6, 392.0, 493.9, 440.0, 392.0, 329.6, 293.7, 329.6, 392.0, 587.3, 493.9]
  },
  boss: {
    label: '⚠ ボス決戦 (BOSS CRISIS)',
    tempo: 125,
    wave: 'sawtooth',
    bassWave: 'sawtooth',
    notes: [220.0, 233.1, 220.0, 261.6, 220.0, 293.7, 277.2, 261.6, 196.0, 220.0, 246.9, 233.1]
  }
};

function setBgmMode(mode) {
  if (currentBgmMode === mode && bgmTimer) return;
  currentBgmMode = mode;
  bgmStep = 0;
  const labelEl = document.getElementById('bgm-mode-label');
  if (labelEl) labelEl.innerText = BGM_PATTERNS[mode].label;
  if (bgmTimer) {
    clearInterval(bgmTimer);
    startBgmLoop();
  }
}

function startBgmLoop() {
  const pat = BGM_PATTERNS[currentBgmMode];
  bgmTimer = setInterval(() => {
    if (soundConfig.bgmVol <= 0.01) return;
    const note = pat.notes[bgmStep % pat.notes.length];
    playTone(note, pat.wave, (pat.tempo / 1000) * 0.85, 0.055, null, true);

    if (bgmStep % 2 === 0) {
      const bass = currentBgmMode === 'boss' ? note / 2 : note / 2;
      playTone(bass, pat.bassWave, (pat.tempo / 1000) * 1.4, 0.04, null, true);
    }
    bgmStep++;
  }, pat.tempo);
}

// サウンド設定モーダル操作
function openSoundModal() {
  initAudio();
  SFX.click();
  document.getElementById('bgm-slider').value = Math.round(soundConfig.bgmVol * 100);
  document.getElementById('se-slider').value = Math.round(soundConfig.seVol * 100);
  document.getElementById('bgm-vol-val').innerText = Math.round(soundConfig.bgmVol * 100) + '%';
  document.getElementById('se-vol-val').innerText = Math.round(soundConfig.seVol * 100) + '%';
  document.getElementById('bgm-mode-label').innerText = BGM_PATTERNS[currentBgmMode].label;
  document.getElementById('sound-modal').style.display = 'flex';
}

function updateSoundSettings() {
  const bgmVal = parseInt(document.getElementById('bgm-slider').value, 10);
  const seVal = parseInt(document.getElementById('se-slider').value, 10);
  soundConfig.bgmVol = bgmVal / 100;
  soundConfig.seVol = seVal / 100;
  document.getElementById('bgm-vol-val').innerText = bgmVal + '%';
  document.getElementById('se-vol-val').innerText = seVal + '%';
  saveSoundConfig();
}

function closeSoundModal() {
  SFX.click();
  document.getElementById('sound-modal').style.display = 'none';
}

