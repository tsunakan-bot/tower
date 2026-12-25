let audioCtx = null;
let bgmEnabled = false;
let bgmTimer = null;
let bgmStep = 0;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playTone(freq, type = 'square', duration = 0.08, vol = 0.08, slideTo = null) {
  try {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + duration);
    }
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

const SFX = {
  click: () => playTone(660, 'square', 0.05, 0.06),
  build: () => { playTone(440, 'square', 0.07, 0.08); setTimeout(() => playTone(880, 'square', 0.1, 0.08), 60); },
  shoot: (type) => {
    if (type === 'sniper') playTone(320, 'sawtooth', 0.15, 0.06, 90);
    else if (type === 'gatling') playTone(750, 'square', 0.04, 0.04, 400);
    else if (type === 'frost') playTone(980, 'sine', 0.09, 0.06, 620);
    else playTone(520, 'square', 0.06, 0.05, 220);
  },
  hit: () => playTone(160, 'triangle', 0.05, 0.05, 80),
  kill: () => playTone(240, 'sawtooth', 0.12, 0.07, 60),
  damage: () => playTone(110, 'sawtooth', 0.25, 0.12, 45),
  clear: () => {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 'square', 0.12, 0.08), i * 80));
  },
  upgrade: () => {
    [587, 880, 1174].forEach((f, i) => setTimeout(() => playTone(f, 'triangle', 0.1, 0.09), i * 60));
  }
};

// シンプルなレトロRPG風アルペジオBGM
const BGM_NOTES = [261.6, 329.6, 392.0, 523.3, 392.0, 329.6, 293.7, 349.2, 440.0, 587.3, 440.0, 349.2];

function toggleBgm() {
  initAudio();
  bgmEnabled = !bgmEnabled;
  const btn = document.getElementById('btn-bgm');
  if (bgmEnabled) {
    btn.innerText = '♪ BGM:ON';
    btn.classList.add('green');
    bgmStep = 0;
    bgmTimer = setInterval(() => {
      if (!bgmEnabled) return;
      const note = BGM_NOTES[bgmStep % BGM_NOTES.length];
      playTone(note, 'triangle', 0.14, 0.035);
      if (bgmStep % 4 === 0) playTone(note / 2, 'square', 0.18, 0.025);
      bgmStep++;
    }, 180);
  } else {
    btn.innerText = '♪ BGM:OFF';
    btn.classList.remove('green');
    clearInterval(bgmTimer);
  }
}
