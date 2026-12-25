let audioCtx = null;
let masterGain = null;
let bgmTimer = null;
let bgmStep = 0;
let currentBgmMode = 'prep'; // 'prep' | 'battle' | 'boss'

let soundConfig = JSON.parse(localStorage.getItem('hexSoundConfig')) || {
  bgmVol: 0.6,
  seVol: 0.8
};

function saveSoundConfig() {
  localStorage.setItem('hexSoundConfig', JSON.stringify(soundConfig));
}

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, audioCtx.currentTime);
    compressor.ratio.setValueAtTime(6, audioCtx.currentTime);
    compressor.connect(audioCtx.destination);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(1.5, audioCtx.currentTime);
    masterGain.connect(compressor);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  if (!bgmTimer) {
    startBgmLoop();
  }
}

window.addEventListener('pointerdown', () => initAudio(), { once: true });

function playTone(freq, type = 'square', duration = 0.08, baseVol = 0.35, slideTo = null, isBgm = false) {
  const sliderVol = isBgm ? soundConfig.bgmVol : soundConfig.seVol;
  if (sliderVol <= 0.01) return;

  try {
    if (!audioCtx) initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const finalVol = Math.min(0.95, baseVol * sliderVol * 1.4);

    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + duration);
    }

    gain.gain.setValueAtTime(finalVol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(masterGain || audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

const SFX = {
  click: () => playTone(660, 'square', 0.06, 0.35),
  build: () => {
    playTone(440, 'square', 0.08, 0.4);
    setTimeout(() => playTone(880, 'square', 0.12, 0.45), 60);
  },
  shoot: (type) => {
    if (type === 'sniper') playTone(320, 'sawtooth', 0.16, 0.35, 90);
    else if (type === 'gatling') playTone(750, 'square', 0.05, 0.22, 400);
    else if (type === 'frost') playTone(980, 'triangle', 0.1, 0.35, 620);
    else if (type === 'splash') playTone(180, 'sawtooth', 0.18, 0.4, 55);
    else if (type === 'laser') playTone(1200, 'square', 0.12, 0.28, 300);
    else if (type === 'miner') playTone(880, 'triangle', 0.08, 0.3, 1320);
    else playTone(520, 'square', 0.07, 0.3, 220);
  },
  hit: () => playTone(180, 'square', 0.06, 0.28, 90),
  kill: () => playTone(260, 'sawtooth', 0.14, 0.4, 65),
  damage: () => playTone(120, 'sawtooth', 0.28, 0.65, 45),
  clear: () => {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 'square', 0.14, 0.45), i * 80));
  },
  upgrade: () => {
    [587, 880, 1174].forEach((f, i) => setTimeout(() => playTone(f, 'square', 0.12, 0.45), i * 60));
  }
};

const BGM_PATTERNS = {
  prep: {
    label: '準備フェーズ (CALM)',
    tempo: 260,
    wave: 'triangle',
    bassWave: 'triangle',
    notes: [261.6, 329.6, 392.0, 493.9, 392.0, 329.6, 293.7, 349.2, 440.0, 523.3, 440.0, 349.2]
  },
  battle: {
    label: '通常防衛戦 (BATTLE)',
    tempo: 165,
    wave: 'square',
    bassWave: 'triangle',
    notes: [329.6, 329.6, 392.0, 493.9, 440.0, 392.0, 329.6, 293.7, 329.6, 392.0, 587.3, 493.9]
  },
  boss: {
    label: '⚠ ボス決戦 (BOSS CRISIS)',
    tempo: 125,
    wave: 'sawtooth',
    bassWave: 'square',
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
    playTone(note, pat.wave, (pat.tempo / 1000) * 0.85, 0.24, null, true);

    if (bgmStep % 2 === 0) {
      playTone(note / 2, pat.bassWave, (pat.tempo / 1000) * 1.4, 0.22, null, true);
    }
    bgmStep++;
  }, pat.tempo);
}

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
