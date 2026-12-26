const fontLink = document.createElement('link');
fontLink.rel = 'stylesheet';
fontLink.href = 'https://googleapis.com';
document.head.appendChild(fontLink);
const homeFrame = document.createElement('div');
homeFrame.className = 'home-pixel-frame';
homeFrame.innerHTML = '<canvas id="homePixelCanvas" width="120" height="42"></canvas>';
document.querySelector('.home-title')?.after(homeFrame);
function drawPixelPoly(cx, cy, radius, sides, fillColor, strokeColor = null, lineWidth = 3, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = ((Math.PI * 2) / sides) * i + rotation;
    const px = Math.round(cx + Math.cos(angle) * radius);
    const py = Math.round(cy + Math.sin(angle) * radius);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fillColor) { ctx.fillStyle = fillColor; ctx.fill(); }
  if (strokeColor) { ctx.strokeStyle = strokeColor; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

function drawPixelStar(cx, cy, outerRadius, points, fillColor, strokeColor = null, lineWidth = 2, rotation = -Math.PI / 2) {
  const totalVertices = points * 2;
  const innerRadius = outerRadius * 0.55;
  ctx.beginPath();
  for (let i = 0; i < totalVertices; i++) {
    const r = (i % 2 === 0) ? outerRadius : innerRadius;
    const angle = ((Math.PI * 2) / totalVertices) * i + rotation;
    const px = Math.round(cx + Math.cos(angle) * r);
    const py = Math.round(cy + Math.sin(angle) * r);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fillColor) { ctx.fillStyle = fillColor; ctx.fill(); }
  if (strokeColor) { ctx.strokeStyle = strokeColor; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

function drawPixelRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h));
}

function draw() {
  ctx.save();
  // 大火力・被弾時の画面揺れ（シェイク）
  if (game.shakeTimer > 0) {
    const sx = (Math.random() - 0.5) * game.shakeTimer * 1.6;
    const sy = (Math.random() - 0.5) * game.shakeTimer * 1.6;
    ctx.translate(sx, sy);
  }

  ctx.clearRect(-20, -20, canvas.width + 40, canvas.height + 40);

  ctx.fillStyle = '#1e2030';
  const offset = Math.floor(game.distance * 2) % 30;
  for (let x = 0; x < 540; x += 30) {
    for (let y = offset; y < 540; y += 30) ctx.fillRect(x, y, 2, 2);
  }

  drawPixelPoly(270, 270, 92, 6, null, '#2b2d42', 4, -Math.PI / 6);

  for (let i = 0; i < 6; i++) {
    const s1 = game.sockets[i];
    const s2 = game.sockets[(i + 1) % 6];
    if (s1 && s2 && s1.towerType && s2.towerType) {
      ctx.strokeStyle = '#06d6a0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(s1.x, s1.y);
      ctx.lineTo(s2.x, s2.y);
      ctx.stroke();
    }
  }

  if (!game.isWaveActive && game.waveDirAngle !== null) {
    const wx = 270 + Math.cos(game.waveDirAngle) * 235, wy = 270 + Math.sin(game.waveDirAngle) * 235;
    ctx.fillStyle = '#ffbe0b'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
    ctx.fillText('▼ ENEMY ▼', wx, wy);
  }

  drawPixelPoly(270, 270, 26, 6, '#3a86ff', '#ffffff', 3, -Math.PI / 6);
  drawPixelPoly(270, 270, 14, 6, '#4cc9f0', null, 0, -Math.PI / 6);
  drawPixelRect(270, 270, 8, 8, '#ffffff');

  game.sockets.forEach(s => {
    const isSel = game.selectedSocket === s.index;

    if (isSel) {
      drawPixelPoly(s.x, s.y, 27, 6, null, '#ffd166', 4, -Math.PI / 6);
    }

    if (!s.towerType) {
      drawPixelPoly(s.x, s.y, 22, 6, '#14141f', isSel ? '#ffd166' : '#5c677d', 2, -Math.PI / 6);
      ctx.fillStyle = isSel ? '#ffd166' : '#8d99ae';
      ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+', s.x, s.y + 1);
    } else {
      ctx.strokeStyle = TOWER_TYPES[s.towerType].color;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(270, 270); ctx.lineTo(s.x, s.y); ctx.stroke();

      const t = TOWER_TYPES[s.towerType];
      drawPixelPoly(s.x, s.y, 22, 6, '#14141f', '#ffffff', 2, -Math.PI / 6);
      drawPixelPoly(s.x, s.y, 18, 6, t.color, null, 0, -Math.PI / 6);
      drawPixelPoly(s.x, s.y, 9, 6, '#14141f', null, 0, -Math.PI / 6);
      drawPixelRect(s.x, s.y, 4, 4, '#ffffff');

      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
      ctx.fillText(formatNum(calcTowerPower(s)), s.x, s.y + 32);
    }
  });

  game.enemies.forEach(e => {
    const aimAngle = Math.atan2(270 - e.y, 270 - e.x);
    const fill = e.slowTimer > 0 ? '#a8dadc' : e.color;

    if (e.sides >= 20) {
      drawPixelStar(e.x, e.y, e.size, 10, fill, '#ffffff', 2, aimAngle);
      drawPixelPoly(e.x, e.y, e.size * 0.35, 6, '#14141f', null, 0, aimAngle);
    } else {
      drawPixelPoly(e.x, e.y, e.size, e.sides, fill, '#ffffff', 2, aimAngle);
      if (e.sides >= 5) {
        drawPixelPoly(e.x, e.y, e.size * 0.45, e.sides, '#14141f', null, 0, aimAngle);
      }
    }

    const hpRatio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = '#000000'; ctx.fillRect(e.x - 14, e.y - e.size - 8, 28, 4);
    ctx.fillStyle = '#06d6a0'; ctx.fillRect(e.x - 14, e.y - e.size - 8, 28 * hpRatio, 4);
  });

  game.bullets.forEach(b => {
    if (b.kind === 'laser') {
      drawPixelPoly(b.x, b.y, 9, 4, '#ffffff', b.color, 2, Math.atan2(b.vy, b.vx));
    } else if (b.kind === 'splash') {
      drawPixelPoly(b.x, b.y, 9, 6, b.color, '#ffffff', 2);
    } else if (b.kind === 'miner') {
      drawPixelPoly(b.x, b.y, 7, 4, '#fee440', '#ffffff', 2);
    } else {
      drawPixelPoly(b.x, b.y, 6, 6, '#ffffff');
      drawPixelPoly(b.x, b.y, 4, 6, b.color);
    }
  });

  // ダメージポップアップ描画
  game.popups.forEach(p => {
    ctx.globalAlpha = Math.min(1, p.life / 12);
    const fontSize = Math.round(13 * p.scale);
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.fillText(p.text, Math.round(p.x + 2), Math.round(p.y + 2));
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
    ctx.globalAlpha = 1.0;
  });

  ctx.restore();
}

function mainLoop() {
  updateBattle();
  draw();
  requestAnimationFrame(mainLoop);
}

showHomeScreen();
requestAnimationFrame(mainLoop);
