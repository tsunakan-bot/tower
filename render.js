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

  ctx.strokeStyle = '#2b2d42';
  ctx.lineWidth = 4;
  ctx.beginPath();
  game.sockets.forEach((s, i) => {
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.closePath();
  ctx.stroke();

  if (!game.isWaveActive && game.waveDirAngle !== null) {
    const wx = 270 + Math.cos(game.waveDirAngle) * 230;
    const wy = 270 + Math.sin(game.waveDirAngle) * 230;
    ctx.fillStyle = '#ffbe0b';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▼ ENEMY ▼', wx, wy);
  }

  drawPixelRect(270, 270, 36, 36, '#3a86ff');
  drawPixelRect(270, 270, 24, 24, '#4cc9f0');
  drawPixelRect(270, 270, 10, 10, '#ffffff');

  game.sockets.forEach(s => {
    const isSel = game.selectedSocket === s.index;
    if (isSel) drawPixelRect(s.x, s.y, 44, 44, '#ffd166');
    drawPixelRect(s.x, s.y, 36, 36, '#14141f');

    if (!s.towerType) {
      ctx.fillStyle = isSel ? '#ffd166' : '#8d99ae';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', s.x, s.y);
    } else {
      const t = TOWER_TYPES[s.towerType];
      drawPixelRect(s.x, s.y, 28, 28, t.color);
      drawPixelRect(s.x, s.y, 14, 14, '#14141f');
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(calcTowerPower(s), s.x, s.y + 26);
    }
  });

  game.enemies.forEach(e => {
    drawPixelRect(e.x, e.y, e.size + 4, e.size + 4, '#000000');
    drawPixelRect(e.x, e.y, e.size, e.size, e.slowTimer > 0 ? '#a8dadc' : e.color);
    const hpRatio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = '#000000';
    ctx.fillRect(e.x - 12, e.y - e.size, 24, 4);
    ctx.fillStyle = '#06d6a0';
    ctx.fillRect(e.x - 12, e.y - e.size, 24 * hpRatio, 4);
  });

  game.bullets.forEach(b => {
    drawPixelRect(b.x, b.y, 8, 8, '#ffffff');
    drawPixelRect(b.x, b.y, 5, 5, b.color);
  });
}

function mainLoop() {
  updateBattle();
  draw();
  requestAnimationFrame(mainLoop);
}

restartGame();
requestAnimationFrame(mainLoop);
