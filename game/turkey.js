// The turkey: a top-down bird that walks quietly, runs noisily, hides and
// drops corn decoys. Movement and hiding live here; scoring and lives live
// in main.js.
import { moveCircle, tileCenter } from './levels.js';

export const WALK_SPEED = 95;
export const RUN_SPEED = 175;
export const NOISE_RADIUS = 130;

export class Turkey {
  constructor(startTile) {
    const p = tileCenter(startTile[0], startTile[1]);
    this.x = p.x;
    this.y = p.y;
    this.r = 13;
    this.dirX = 1;
    this.dirY = 0;
    this.moving = false;
    this.running = false;
    this.hidden = false;
    this.stepPhase = 0;
    this.invuln = 0;
    this.decoys = 3;
  }

  reset(startTile) {
    const p = tileCenter(startTile[0], startTile[1]);
    this.x = p.x;
    this.y = p.y;
    this.dirX = 1;
    this.dirY = 0;
    this.moving = false;
    this.running = false;
    this.hidden = false;
    this.invuln = 0;
  }

  update(dt, input, solid, hideTiles) {
    if (this.invuln > 0) this.invuln -= dt;
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    this.moving = mx !== 0 || my !== 0;
    this.running = this.moving && input.run;
    if (this.moving) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
      this.dirX = mx;
      this.dirY = my;
      const speed = this.running ? RUN_SPEED : WALK_SPEED;
      moveCircle(solid, this, mx * speed * dt, my * speed * dt);
      this.stepPhase += dt * (this.running ? 14 : 9);
    }
    // Hidden while standing still-ish on a hiding tile (haystack / under the table).
    const tx = Math.floor(this.x / 32);
    const ty = Math.floor((this.y - 56) / 32);
    this.hidden = hideTiles.some(([hx, hy]) => hx === tx && hy === ty);
  }

  /** Draw the turkey from primitives: body, tail fan, wattle, beak, feet. */
  draw(ctx, time) {
    const blink = this.invuln > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) return; // invulnerability blink
    const bob = this.moving ? Math.sin(this.stepPhase) * 1.5 : Math.sin(time * 2) * 0.8;
    const ang = Math.atan2(this.dirY, this.dirX);
    ctx.save();
    ctx.translate(this.x, this.y + bob * 0.4);
    ctx.rotate(ang);
    // Tail feathers fan out behind the body.
    for (let i = -2; i <= 2; i++) {
      const a = Math.PI + i * 0.32;
      ctx.fillStyle = i === 0 ? '#8a5a2a' : '#6b4423';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 13, Math.sin(a) * 13, 8, 4.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // Body.
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#96602e';
    ctx.beginPath();
    ctx.ellipse(2, 0, 9, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak and wattle.
    ctx.fillStyle = '#5d3a1a';
    ctx.beginPath();
    ctx.arc(11, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath();
    ctx.moveTo(16, -2);
    ctx.lineTo(21, 0);
    ctx.lineTo(16, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d23b2e';
    ctx.beginPath();
    ctx.ellipse(13, 4.5, 2.2, 3.4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // Feet, scuttling when moving.
    const ft = this.moving ? Math.sin(this.stepPhase) * 3 : 0;
    ctx.strokeStyle = '#e8a33d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.lineTo(-7 + ft, -11);
    ctx.moveTo(-4, 6);
    ctx.lineTo(-7 - ft, 11);
    ctx.stroke();
    ctx.restore();
  }
}
