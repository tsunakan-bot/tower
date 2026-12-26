// ドットフォントとホーム画面ドット絵バナーの自動挿入
(function initPixelDom() {
  if (!document.getElementById('pixel-font-link')) {
    const fontLink = document.createElement('link');
    fontLink.id = 'pixel-font-link';
    fontLink.rel = 'stylesheet';
    fontLink.href = 'https:_/_/_fonts_._google_apis_._com/css2?family=DotGothic16&family=Press+Start+2P&display=swap'.replace(/_/g, '');
    document.head.appendChild(fontLink);
  }
  const titleEl = document.querySelector('.home-title');
  if (titleEl && !document.getElementById('homePixelCanvas')) {
    const homeFrame = document.createElement('div');
    homeFrame.className = 'home-pixel-frame';
    homeFrame.innerHTML = '<canvas id="homePixelCanvas" width="120" height="42"></canvas>';
    titleEl.after(homeFrame);
  }
})();

// ドット絵用・粗いグリッド吸着関数（2px単位）
function snapPx(val) {
  return Math.floor(val / 2) * 2;
}

function drawPixelRect(targetCtx, x, y, w, h, color) {
  targetCtx.fillStyle = color;
  targetCtx.fillRect(snapPx(x), snapPx(y), Math.max(2, snapPx(w)), Math.max(2, snapPx(h)));
}

function drawPixelPoly(cx, cy, radius, sides, rotAngle, fillColor, strokeColor, lineWidth = 2) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = ((Math.PI * 2) / sides) * i + rotAngle;
    const px = snapPx(cx + Math.cos(angle) * radius);
    const py = snapPx(cy + Math.sin(angle) * radius);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fillColor) { ctx.fillStyle = fillColor; ctx.fill(); }
  if (strokeColor) { ctx.strokeStyle = strokeColor; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

function drawPixelStar(cx, cy, outerR, innerR, points, rotAngle, fillColor, strokeColor) {
  ctx.beginPath();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = (i % 2 === 0) ? outerR : innerR;
    const angle = ((Math.PI * 2) / total) * i + rotAngle;
    const px = snapPx(cx + Math.cos(angle) * r);
    const py = snapPx(cy + Math.sin(angle) * r);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fillColor) { ctx.fillStyle = fillColor; ctx.fill(); }
  if (strokeColor) { ctx.strokeStyle = strokeColor; ctx.lineWidth = 2; ctx.stroke(); }
}

// ホーム画面のドット絵アニメーション描画
let homeAnimTick = 0;
function renderHomeBanner() {
  const hCanvas = document.getElementById('homePixelCanvas');
  if (!hCanvas) return;
  const hCtx = hCanvas.getContext('2d');
  hCtx.imageSmoothingEnabled = false;
  homeAnimTick++;

  hCtx.fillStyle = '#060712';
  hCtx.fillRect(0, 0, 120, 42);

  // 背景の星ドット
  for (let i = 0; i < 8; i++) {
    const sx = ((i * 19 + Math.floor(homeAnimTick * 0.4)) % 118);
    const sy = (i * 11 + 5) % 38;
    hCtx.fillStyle = i % 2 === 0 ? '#3a3d66' : '#4cc9f0';
    hCtx.fillRect(sx, sy, 2, 2);
  }

  // 左側：回転するドット六角コア
  const cx = 32, cy = 21;
  const rot = homeAnimTick * 0.04;
  hCtx.strokeStyle = '#4cc9f0';
  hCtx.lineWidth = 2;
  hCtx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + rot;
    const px = Math.floor(cx + Math.cos(a) * 13);
    const py = Math.floor(cy + Math.sin(a) * 13);
    if (i === 0) hCtx.moveTo(px, py);
    else hCtx.lineTo(px, py);
  }
  hCtx.closePath();
  hCtx.fillStyle = '#14244b';
  hCtx.fill();
  hCtx.stroke();

  // コア中心の点滅ドット
  hCtx.fillStyle = (Math.floor(homeAnimTick / 12) % 2 === 0) ? '#ffd166' : '#ffffff';
  hCtx.fillRect(cx - 2, cy - 2, 4, 4);

  // ビーム弾のドットアニメーション
  const bx = 48 + ((homeAnimTick * 2) % 36);
  hCtx.fillStyle = '#06d6a0';
  hCtx.fillRect(bx, cy - 1, 6, 3);

  // 右側：迫りくるポリゴン敵のドット絵
  const ex = 94 + Math.round(Math.sin(homeAnimTick * 0.08) * 3);
  hCtx.strokeStyle = '#ffccd5';
  hCtx.fillStyle = '#ef476f';
  hCtx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = ((Math.PI * 2) / 3) * i - rot * 1.5;
    const px = Math.floor(ex + Math.cos(a) * 10);
    const py = Math.floor(cy + Math.sin(a) * 10);
    if (i === 0) hCtx.moveTo(px, py);
    else hCtx.lineTo(px, py);
  }
  hCtx.closePath();
  hCtx.fill();
  hCtx.stroke();
}

function render() {
  renderHomeBanner();

  ctx.save();
  if (game.shakeTimer > 0) {
    ctx.translate(snapPx((Math.random() - 0.5) * 8), snapPx((Math.random() - 0.5) * 8));
  }

  // 背景
  ctx.fillStyle = '#060712';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // レトロ方眼グリッド（24pxマス）
  ctx.strokeStyle = '#10142c';
  ctx.lineWidth = 2;
  for (let x = 0; x < canvas.width; x += 24) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 24) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  // ドット十字星背景
  ctx.fillStyle = '#252a4a';
  for (let i = 0; i < 28; i++) {
    const sx = (i * 97 + 30) % canvas.width;
    const sy = (i * 53 + 20) % canvas.height;
    drawPixelRect(ctx, sx, sy, 2, 2, i % 3 === 0 ? '#4cc9f0' : '#252a4a');
  }

  // 攻撃方向インジケーター（ドット矢印風）
  if (!game.isWaveActive && game.waveDirAngle !== null) {
    const ax = 270 + Math.cos(game.waveDirAngle) * 210;
    const ay = 270 + Math.sin(game.waveDirAngle) * 210;
    drawPixelPoly(ax, ay, 14, 3, game.waveDirAngle + Math.PI, '#ef476f', '#ffffff', 2);
  }

  // 隣接シナジーライン（ドット点線）
  for (let i = 0; i < 6; i++) {
    const s1 = game.sockets[i];
    const s2 = game.sockets[(i + 1) % 6];
    if (s1 && s2 && s1.towerType && s2.towerType) {
      ctx.strokeStyle = 'rgba(6, 214, 160, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(snapPx(s1.x), snapPx(s1.y));
      ctx.lineTo(snapPx(s2.x), snapPx(s2.y));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // 中央コア（8bitクリスタル）
  const form = getFormationBonus();
  const coreStroke = form.mult > 1.0 ? '#ffd166' : '#4cc9f0';
  drawPixelPoly(270, 270, 42, 6, Math.PI / 6, '#101b3d', coreStroke, 4);
  drawPixelPoly(270, 270, 24, 6, 0, '#1d3557', '#a2d2ff', 2);
  drawPixelRect(ctx, 266, 266, 8, 8, '#ffd166');

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px "Press Start 2P", "DotGothic16", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CORE', 270, 294);

  // 六角台座＆タワー
  game.sockets.forEach(s => {
    const isSel = (game.selectedSocket === s.index);
    if (!s.towerType) {
      drawPixelPoly(s.x, s.y, 26, 6, Math.PI / 6, '#0d1024', isSel ? '#ffd166' : '#3a3d66', isSel ? 3 : 2);
      ctx.fillStyle = isSel ? '#ffd166' : '#5c677d';
      ctx.font = '10px "Press Start 2P", "DotGothic16", monospace';
      ctx.fillText('+', s.x, s.y + 4);
    } else {
      const t = TOWER_TYPES[s.towerType];
      if (isSel) {
        const syn = getAdjacentSynergy(s.index);
        const totalRange = t.range + getSkillLv('blt') * 15 + syn.rangeBonus;
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(snapPx(s.x), snapPx(s.y), snapPx(totalRange), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawPixelPoly(s.x, s.y, 28, 6, Math.PI / 6, '#14162c', isSel ? '#ffffff' : t.color, isSel ? 4 : 3);
      drawPixelPoly(s.x, s.y, 14, 6, 0, t.color, '#000000', 2);
      drawPixelRect(ctx, s.x - 3, s.y - 3, 6, 6, '#ffffff');

      const pow = calcTowerPower(s);
      ctx.fillStyle = '#ffd166';
      ctx.font = '9px "Press Start 2P", "DotGothic16", monospace';
      ctx.fillText(formatNum(pow), s.x, s.y + 42);
    }
  });

  // 敵ポリゴン＆ドットHPバー
  game.enemies.forEach(e => {
    const fill = e.slowTimer > 0 ? '#a8dadc' : e.color;
    const stroke = e.hitFlash > 0 ? '#ffffff' : '#000000';
    if (e.sides === 20) {
      drawPixelStar(e.x, e.y, e.size, e.size * 0.48, 10, e.angle, fill, stroke);
    } else {
      drawPixelPoly(e.x, e.y, e.size, e.sides, e.angle, fill, stroke, 3);
    }

    // ドット絵HPバー
    const barW = Math.max(24, e.size * 2);
    const barX = e.x - barW / 2;
    const barY = e.y - e.size - 10;
    drawPixelRect(ctx, barX - 2, barY - 2, barW + 4, 8, '#000000');
    drawPixelRect(ctx, barX, barY, barW, 4, '#ef476f');
    const hpRatio = Math.max(0, e.hp / e.maxHp);
    drawPixelRect(ctx, barX, barY, barW * hpRatio, 4, '#06d6a0');
  });

  // 弾丸（ドット矩形弾）
  game.bullets.forEach(b => {
    const sz = b.type === 'splash' ? 8 : (b.type === 'sniper' ? 8 : 6);
    drawPixelRect(ctx, b.x - sz / 2 - 2, b.y - sz / 2 - 2, sz + 4, sz + 4, '#000000');
    drawPixelRect(ctx, b.x - sz / 2, b.y - sz / 2, sz, sz, b.color);
  });

  // ダメージ＆ドロップポップアップ（ドット文字）
  game.popups.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life / 35);
    ctx.font = '10px "Press Start 2P", "DotGothic16", monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText(p.text, snapPx(p.x) + 2, snapPx(p.y) + 2);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, snapPx(p.x), snapPx(p.y));
    ctx.globalAlpha = 1;
  });

  ctx.restore();
}
