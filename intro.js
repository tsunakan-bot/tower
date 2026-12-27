(function initIntroAndTutorial() {
  const TUTORIAL_SEEN_KEY = 'hexFormulaTutorialDoneV1';

  const TUTORIAL_STEPS = [
    {
      title: 'STEP 1 / 4 : 六角形の台座と数式',
      color: 'var(--cyan)',
      ascii: '   [A] + [B]  ×  [C]  ^ [P]\n   ─────────────────────────\n   例: ((3 + 4) × 2)^2 = 196!',
      desc: '中央のコアを守る6つの台座をタップして選び、4つのスロット(A・B・C・P)にブロックを入れて数式を組み立てます。'
    },
    {
      title: 'STEP 2 / 4 : ブロック購入とレア進化',
      color: 'var(--yellow)',
      ascii: '   [2] + [2] ─▶ [4]\n   確率で [R] [SR] [UR] へ進化！',
      desc: '敵を倒して得たGOLDで「+ブロック」を購入！手持ちの同じ数字・記号を2回タップすると合成され、確率で特殊能力付きのレアブロックに進化します。'
    },
    {
      title: 'STEP 3 / 4 : 陣形ボーナスと9種の砲台',
      color: 'var(--green)',
      ascii: '   ★ 6基統一 / 6種全揃い / 三角陣形\n   配置を揃えると全タワー出力が大幅UP！',
      desc: '「連射砲」でバリアを割り、「範囲砲」で分裂敵を一掃！配置の組み合わせで強力な陣形ボーナスが発動します。'
    },
    {
      title: 'STEP 4 / 4 : スキルツリーとWAVE60転生',
      color: 'var(--purple)',
      ascii: '   WAVEクリアで ★スター獲得\n   無限WAVE 60(1Tの壁)突破 ─▶ 🔮転生！',
      desc: '集めた★で星型スキルツリーを強化しよう！エンドレスWAVE 60に到達すると「転生」が解放され、禁断の階乗砲などを獲得できます。'
    }
  ];

  let curTutStep = 0;

  window.openTutorialModal = function() {
    curTutStep = 0;
    renderTutorialStep();
    const m = document.getElementById('tutorial-modal');
    if (m) m.classList.add('active');
  };

  window.closeTutorialModal = function() {
    localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
    closeModal('tutorial-modal');
  };

  window.nextTutorialStep = function(dir) {
    curTutStep += dir;
    if (curTutStep >= TUTORIAL_STEPS.length) {
      closeTutorialModal();
      playSe('clear');
      showToast('チュートリアル完了！防衛を開始しよう！');
      return;
    }
    if (curTutStep < 0) curTutStep = 0;
    renderTutorialStep();
    playSe('hit');
  };

  function renderTutorialStep() {
    const step = TUTORIAL_STEPS[curTutStep];
    const body = document.getElementById('tutorial-body');
    if (!body || !step) return;
    body.innerHTML = '';

    const tEl = document.createElement('div');
    tEl.style.color = step.color;
    tEl.style.fontWeight = 'bold';
    tEl.style.fontSize = '13px';
    tEl.textContent = step.title;
    body.appendChild(tEl);

    const pre = document.createElement('pre');
    pre.className = 'px-box-sm';
    pre.style.padding = '8px';
    pre.style.fontSize = '11px';
    pre.style.color = 'var(--yellow)';
    pre.style.margin = '4px 0';
    pre.style.whiteSpace = 'pre-wrap';
    pre.textContent = step.ascii;
    body.appendChild(pre);

    const dEl = document.createElement('div');
    dEl.style.fontSize = '12px';
    dEl.style.lineHeight = '1.6';
    dEl.textContent = step.desc;
    body.appendChild(dEl);

    const prevBtn = document.getElementById('tut-prev-btn');
    const nextBtn = document.getElementById('tut-next-btn');
    if (prevBtn) prevBtn.disabled = (curTutStep === 0);
    if (nextBtn) nextBtn.textContent = (curTutStep === TUTORIAL_STEPS.length - 1) ? '完了して始める！' : '次へ ▶';
  }

  function playBootSplash() {
    const splash = document.getElementById('boot-splash');
    const canvas = document.getElementById('boot-canvas');
    if (!splash || !canvas) return;

    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    let frame = 0;
    let closed = false;

    function finishBoot() {
      if (closed) return;
      closed = true;
      splash.style.opacity = '0';
      setTimeout(() => {
        splash.style.display = 'none';
        if (localStorage.getItem(TUTORIAL_SEEN_KEY) !== '1') {
          openTutorialModal();
        }
      }, 300);
    }

    splash.onclick = finishBoot;

    function anim() {
      if (closed) return;
      frame++;
      ctx.fillStyle = '#05070c';
      ctx.fillRect(0, 0, W, H);

      const cx = W / 2, cy = H / 2 - 14;
      const r = Math.min(34, frame * 1.8);
      if (typeof drawPixelPoly === 'function') {
        drawPixelPoly(ctx, cx, cy, r, 6, frame * 0.08, '#00f0ff', false);
        if (frame > 12) drawPixelPoly(ctx, cx, cy, r * 0.55, 6, -frame * 0.12, '#ff2a6d', true);
      }

      if (frame > 18) {
        ctx.fillStyle = '#00f0ff';
        ctx.font = '12px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('HEX FORMULA TD', cx, cy + 56);
      }
      if (frame > 32) {
        ctx.fillStyle = '#ffd600';
        ctx.font = '9px "Press Start 2P", monospace';
        ctx.fillText('SYSTEM BOOT... OK', cx, cy + 76);
      }

      if (frame >= 75) {
        finishBoot();
      } else {
        requestAnimationFrame(anim);
      }
    }
    anim();
  }

  window.addEventListener('DOMContentLoaded', () => {
    playBootSplash();
  });
})();
