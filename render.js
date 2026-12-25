function drawPixelHex(cx, cy, radius, fillColor, strokeColor = null, lineWidth = 3) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const px = Math.round(cx + Math.cos(angle) * radius);
    const py = Math.round(cy + Math.sin(angle) * radius);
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
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#1e2030';
  const offset = Math.floor(game.distance * 2) % 30;
  for (let x = 0; x < 540; x += 30) {
    for (let y = offset; y < 540; y += 30) ctx.fillRect(x, y, 2, 2);
  }

  drawPixelHex(270, 270, 92, null, '#2b2d42', 4);

  if (!game.isWaveActive && game.waveDirAngle !== null) {
    const wx = 270 + Math.cos(game.waveDirAngle) * 235, wy = 270 + Math.sin(game.waveDirAngle) * 235;
    ctx.fillStyle = '#ffbe0b'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
    ctx.fillText('▼ ENEMY ▼', wx, wy);
  }

  drawPixelHex(270, 270, 26, '#3a86ff', '#ffffff', 3);
  drawPixelHex(270, 270, 14, '#4cc9f0');
  drawPixelRect(270, 270, 8, 8, '#ffffff');

  game.sockets.forEach(s => {
    const isSel = game.selectedSocket === s.index;

    if (isSel) {
      drawPixelHex(s.x, s.y, 27, null, '#ffd166', 4);
    }

    if (!s.towerType) {
      drawPixelHex(s.x, s.y, 22, '#14141f', isSel ? '#ffd166' : '#5c677d', 2);
      ctx.fillStyle = isSel ? '#ffd166' : '#8d99ae';
      ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+', s.x, s.y + 1);
    } else {
      ctx.strokeStyle = TOWER_TYPES[s.towerType].color;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(270, 270); ctx.lineTo(s.x, s.y); ctx.stroke();

      const t = TOWER_TYPES[s.towerType];
      drawPixelHex(s.x, s.y, 22, '#14141f', '#ffffff', 2);
      drawPixelHex(s.x, s.y, 18, t.color);
      drawPixelHex(s.x, s.y, 9, '#14141f');
      drawPixelRect(s.x, s.y, 4, 4, '#ffffff');

      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
      ctx.fillText(calcTowerPower(s), s.x, s.y + 32);
    }
  });

  game.enemies.forEach(e => {
    drawPixelRect(e.x, e.y, e.size + 4, e.size + 4, '#000000');
    drawPixelRect(e.x, e.y, e.size, e.size, e.slowTimer > 0 ? '#a8dadc' : e.color);
    const hpRatio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = '#000000'; ctx.fillRect(e.x - 12, e.y - e.size, 24, 4);
    ctx.fillStyle = '#06d6a0'; ctx.fillRect(e.x - 12, e.y - e.size, 24 * hpRatio, 4);
  });

  game.bullets.forEach(b => {
    drawPixelHex(b.x, b.y, 6, '#ffffff');
    drawPixelHex(b.x, b.y, 4, b.color);
  });
}

function mainLoop() {
  updateBattle();
  draw();
  requestAnimationFrame(mainLoop);
}

restartGame();
requestAnimationFrame(mainLoop);
