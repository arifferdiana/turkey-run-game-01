// HUD and screens for Gobble After Dark: the top bar (score, stage, lives,
// detection, pickups) and the menu, pause, stage-clear, caught and escaped
// screens. Each screen draw returns the primary button's rectangle so the
// game can test clicks against it.
export const W = 1280;
export const H = 720;

function heart(ctx, x, y, filled, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = filled ? '#e23b2e' : 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.fill();
  ctx.restore();
}

export function drawHUD(ctx, g) {
  const stage = g.stageDef;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(20, 12, 6, 0.92)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#e8a33d';
  ctx.fillRect(0, 54, W, 2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f5d9a0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(stage.name, 16, 28);
  // Score.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`Score ${g.score}`, 700, 28);
  // Lives.
  for (let i = 0; i < 3; i++) heart(ctx, 740 + i * 28, 28, i < g.lives, 1.1);
  // Detection meter.
  const det = g.maxDetect;
  ctx.textAlign = 'left';
  ctx.fillStyle = det > 0.6 ? '#ff5040' : '#ffd25a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(det > 0.6 ? 'SPOTTED!' : 'seen', 830, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(830, 32, 130, 10);
  ctx.fillStyle = det > 0.6 ? '#ff4030' : '#ffd25a';
  ctx.fillRect(830, 32, 130 * det, 10);
  // Pickups: corn, feathers, key, decoys.
  ctx.fillStyle = '#f5d9a0';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`🌽 ${g.cornGot}/${g.cornTotal}`, 975, 28);
  ctx.fillText(`🪶 ${g.featherCount}`, 1055, 28);
  ctx.fillText(g.hasKey ? '🔑' : '🔒', 1120, 28);
  ctx.fillText(`decoy ×${g.turkey.decoys}`, 1155, 28);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 14, 6, 0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function bigButton(ctx, rect, label) {
  ctx.save();
  ctx.fillStyle = '#e8a33d';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = '#7a4a12';
  ctx.lineWidth = 2;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = '#241505';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.restore();
  return rect;
}

function centered(ctx, text, y, font, color) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}

export function drawMenu(ctx, time) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1a0f1e');
  grad.addColorStop(0.55, '#3a1e10');
  grad.addColorStop(1, '#17100a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Moon and farm silhouette.
  ctx.fillStyle = '#f5e6b8';
  ctx.beginPath();
  ctx.arc(1050, 120, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(245, 230, 184, 0.15)';
  ctx.beginPath();
  ctx.arc(1050, 120, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f0a06';
  ctx.fillRect(0, 560, W, 160);
  ctx.fillStyle = '#0f0a06';
  ctx.beginPath();
  ctx.moveTo(180, 560);
  ctx.lineTo(260, 440);
  ctx.lineTo(340, 560);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(900, 560);
  ctx.lineTo(980, 470);
  ctx.lineTo(1060, 560);
  ctx.closePath();
  ctx.fill();
  // Title.
  centered(ctx, 'GOBBLE AFTER DARK', 150, 'bold 72px Georgia, serif', '#f5c95c');
  centered(ctx, 'a turkey\u2019s midnight escape', 210, 'italic 28px Georgia, serif', '#e8b98a');
  // Mission.
  panel(ctx, 340, 260, 600, 150);
  centered(ctx, 'Thanksgiving is tomorrow. The oven is already warm.', 296, '18px Georgia, serif', '#f5d9a0');
  centered(ctx, 'Sneak through the farmyard, the barn and the kitchen.', 326, '18px Georgia, serif', '#f5d9a0');
  centered(ctx, 'Hide under tables. Dodge the farmer, the dog and the cook.', 356, '18px Georgia, serif', '#f5d9a0');
  centered(ctx, 'Grab the key, reach the back door, and gobble free.', 386, '18px Georgia, serif', '#f5d9a0');
  // Controls.
  centered(ctx, 'WASD / arrows — move      Shift — run (loud!)      E — drop a corn decoy', 450, '17px Georgia, serif', '#c9a06a');
  centered(ctx, 'Hide on haystacks and under tables      P — pause      M — mute', 478, '17px Georgia, serif', '#c9a06a');
  const btn = bigButton(ctx, { x: 490, y: 520, w: 300, h: 64 }, 'START THE ESCAPE');
  centered(ctx, 'or press Enter', 610, '15px Georgia, serif', '#c9a06a');
  ctx.restore();
  return { start: btn };
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, 0, W, H);
  centered(ctx, 'PAUSED', 320, 'bold 56px Georgia, serif', '#f5c95c');
  centered(ctx, 'P to resume — the farmer waits for no turkey', 380, '20px Georgia, serif', '#f5d9a0');
  ctx.restore();
  return {};
}

export function drawStageClear(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 390, 240, 500, 200);
  centered(ctx, `${g.stageDef.short} cleared!`, 290, 'bold 40px Georgia, serif', '#f5c95c');
  centered(ctx, `Stage bonus +500${g.unseen ? '  ·  Unseen +250' : ''}  ·  Time +${g.lastTimeBonus}`, 340, '19px Georgia, serif', '#f5d9a0');
  centered(ctx, `Score ${g.score}`, 380, 'bold 24px Georgia, serif', '#ffffff');
  const btn = bigButton(ctx, { x: 490, y: 400, w: 300, h: 56 }, g.isLastStage ? 'TO THE BACK DOOR' : 'NEXT STAGE');
  ctx.restore();
  return { next: btn };
}

export function drawCaught(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(30, 5, 2, 0.88)';
  ctx.fillRect(0, 0, W, H);
  centered(ctx, 'CAUGHT!', 220, 'bold 80px Georgia, serif', '#ff5040');
  centered(ctx, 'The farmer has you. The oven was so close…', 300, '22px Georgia, serif', '#f5d9a0');
  centered(ctx, `Score ${g.score}   ·   reached ${g.stageDef.name}`, 350, '20px Georgia, serif', '#ffffff');
  const btn = bigButton(ctx, { x: 490, y: 420, w: 300, h: 64 }, 'TRY AGAIN');
  centered(ctx, 'or press Enter', 510 + 64, '15px Georgia, serif', '#c9a06a');
  ctx.restore();
  return { restart: btn };
}

export function drawEscaped(ctx, g) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0e2a12');
  grad.addColorStop(1, '#0a1a08');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  centered(ctx, 'ESCAPED!', 170, 'bold 80px Georgia, serif', '#8ae05a');
  centered(ctx, 'Through the back door and into the night —', 240, '22px Georgia, serif', '#f5d9a0');
  centered(ctx, 'no turkey was harmed in the making of this Thanksgiving.', 272, '22px Georgia, serif', '#f5d9a0');
  panel(ctx, 390, 320, 500, 150);
  centered(ctx, `Final score ${g.score}`, 360, 'bold 30px Georgia, serif', '#ffffff');
  centered(ctx, `Corn ${g.totalCorn}  ·  Feathers ${g.totalFeathers}  ·  Stages 3/3`, 400, '19px Georgia, serif', '#f5d9a0');
  centered(ctx, g.unseenAll ? 'Never once spotted — a ghost with feathers.' : 'Spotted along the way, but free all the same.', 432, '18px Georgia, serif', '#ffd25a');
  const btn = bigButton(ctx, { x: 490, y: 510, w: 300, h: 64 }, 'PLAY AGAIN');
  centered(ctx, 'or press Enter', 600, '15px Georgia, serif', '#c9a06a');
  ctx.restore();
  return { restart: btn };
}
