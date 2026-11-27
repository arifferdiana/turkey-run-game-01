// Gobble After Dark — the game itself.
// Top-down kitchen stealth: sneak through the farmyard, the barn and the
// kitchen, hide from the farmer, the dog and the cook, grab the key and
// escape through the back door before Thanksgiving dinner.
import { buildGrid, COLS, HUD_H, ROWS, STAGES, TILE, tileCenter } from './levels.js';
import { Turkey, NOISE_RADIUS } from './turkey.js';
import { Patroller } from './patrol.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { drawCaught, drawEscaped, drawHUD, drawMenu, drawPaused, drawStageClear, H, W } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

class Game {
  constructor() {
    this.audio = new AudioEngine();
    this.input = new Input(canvas);
    this.state = 'menu';
    this.stageIndex = 0;
    this.score = 0;
    this.lives = 3;
    this.totalCorn = 0;
    this.totalFeathers = 0;
    this.unseenAll = true;
    this.buttons = {};
    this.particles = [];
    this.noiseTimer = 0;
    this.spottedFlash = 0;
    this.time = 0;
    this.loadStage(0);
    this.applyShot();
    window.addEventListener('keydown', () => this.audio.ensure(), { once: true });
    canvas.addEventListener('click', () => this.audio.ensure(), { once: true });
    window.__game = this;
  }

  get stageDef() {
    return STAGES[this.stageIndex];
  }

  get isLastStage() {
    return this.stageIndex === STAGES.length - 1;
  }

  loadStage(i) {
    this.stageIndex = i;
    this.shotMode = false;
    const def = STAGES[i];
    this.grid = buildGrid(def);
    this.turkey = new Turkey(def.start);
    this.patrollers = def.patrols.map((p) => new Patroller(p));
    this.corn = def.corn.map(([tx, ty]) => ({ ...tileCenter(tx, ty), taken: false }));
    this.feathers = def.feathers.map(([tx, ty]) => ({ ...tileCenter(tx, ty), taken: false }));
    const kp = tileCenter(def.key[0], def.key[1]);
    this.key = { x: kp.x, y: kp.y, taken: false };
    const ep = tileCenter(def.exit[0], def.exit[1]);
    this.exit = { x: ep.x, y: ep.y };
    this.hasKey = false;
    this.cornGot = 0;
    this.cornTotal = this.corn.length;
    this.featherCount = 0;
    this.stageTime = 0;
    this.unseen = true;
    this.maxDetect = 0;
    this.decoys = [];
    this.knife = def.knife
      ? { y: tileCenter(0, def.knife.row).y, x: tileCenter(def.knife.from, def.knife.row).x, dir: 1, speed: def.knife.speed, minX: tileCenter(def.knife.from, def.knife.row).x, maxX: tileCenter(def.knife.to, def.knife.row).x }
      : null;
    // Hot ring: floor tiles touching the oven glow and burn.
    this.hotTiles = [];
    if (def.oven) {
      const o = def.oven;
      for (let y = o.y - 1; y <= o.y + o.h; y++) {
        for (let x = o.x - 1; x <= o.x + o.w; x++) {
          if (x < 1 || x > COLS - 2 || y < 1 || y > ROWS - 2) continue;
          if (x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h) continue;
          this.hotTiles.push([x, y]);
        }
      }
    }
  }

  /** ?shot=<state>&seed=1 renders a fixed state for screenshots. */
  applyShot() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (!shot) return;
    if (shot === 'play') {
      this.loadStage(2);
      const t = tileCenter(10, 10);
      this.turkey.x = t.x;
      this.turkey.y = t.y;
      this.corn.slice(0, 3).forEach((c) => { c.taken = true; });
      this.cornGot = 3;
      this.score = 350;
      const cook = this.patrollers[0];
      const cp = tileCenter(14, 9);
      cook.x = cp.x;
      cook.y = cp.y;
      cook.waypoints = [{ x: cp.x, y: cp.y }];
      cook.wp = 0;
      cook.dirX = -0.97;
      cook.dirY = 0.24;
      cook.detect = 0.45;
      this.shotMode = true;
      this.state = 'playing';
    } else if (shot === 'hide') {
      this.loadStage(2);
      const t = tileCenter(19, 10);
      this.turkey.x = t.x;
      this.turkey.y = t.y;
      const cook = this.patrollers[0];
      const cp = tileCenter(23, 9);
      cook.x = cp.x;
      cook.y = cp.y;
      cook.waypoints = [{ x: cp.x, y: cp.y }];
      cook.wp = 0;
      cook.dirX = -0.97;
      cook.dirY = 0.24;
      cook.detect = 0.3;
      this.shotMode = true;
      this.state = 'playing';
    } else if (shot === 'end') {
      this.score = 2850;
      this.totalCorn = 24;
      this.totalFeathers = 6;
      this.unseenAll = false;
      this.state = 'escaped';
    } else {
      this.state = 'menu';
    }
  }

  startRun() {
    this.score = 0;
    this.lives = 3;
    this.totalCorn = 0;
    this.totalFeathers = 0;
    this.unseenAll = true;
    this.loadStage(0);
    this.state = 'playing';
    this.audio.gobble();
  }

  loseLife() {
    if (this.turkey.invuln > 0) return;
    this.lives -= 1;
    this.audio.hurt();
    if (this.lives <= 0) {
      this.state = 'caught';
      this.audio.caught();
      return;
    }
    // Caught: back to the stage start, patrollers reset, brief grace period.
    this.turkey.reset(this.stageDef.start);
    this.turkey.invuln = 2;
    for (const p of this.patrollers) p.reset();
    this.maxDetect = 0;
    this.addParticle(this.turkey.x, this.turkey.y - 20, 'CAUGHT!', '#ff5040');
  }

  addParticle(x, y, text, color) {
    this.particles.push({ x, y, text, color, life: 1 });
  }

  update(dt) {
    this.time += dt;
    for (const p of this.particles) {
      p.y -= 24 * dt;
      p.life -= dt * 0.9;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.spottedFlash > 0) this.spottedFlash -= dt;

    if (this.input.pressed('m')) {
      const muted = this.audio.toggleMute();
      this.addParticle(this.turkey.x, this.turkey.y - 20, muted ? 'muted' : 'sound on', '#f5d9a0');
    }

    if (this.state === 'menu') {
      if (this.input.confirmPressed() || this.input.clickedIn(this.buttons.start || { x: -1, y: -1, w: 0, h: 0 })) {
        this.input.flushClicks();
        this.startRun();
      }
      return;
    }
    if (this.state === 'paused') {
      if (this.input.pressed('p') || this.input.pressed('escape')) this.state = 'playing';
      return;
    }
    if (this.state === 'stageclear') {
      if (this.input.confirmPressed() || this.input.clickedIn(this.buttons.next || { x: -1, y: -1, w: 0, h: 0 })) {
        this.input.flushClicks();
        this.loadStage(this.stageIndex + 1);
        this.state = 'playing';
      }
      return;
    }
    if (this.state === 'caught' || this.state === 'escaped') {
      if (this.input.confirmPressed() || this.input.clickedIn(this.buttons.restart || { x: -1, y: -1, w: 0, h: 0 })) {
        this.input.flushClicks();
        this.startRun();
      }
      return;
    }
    if (this.state !== 'playing') return;

    // Screenshot states (?shot=play / ?shot=hide) are frozen tableaus:
    // the patrollers hold their pose and the detection meter stays put.
    if (this.shotMode) return;

    // Playing.
    if (this.input.pressed('p') || this.input.pressed('escape')) {
      this.state = 'paused';
      return;
    }
    this.stageTime += dt;
    const def = this.stageDef;

    this.turkey.update(dt, this.input, this.grid, def.hides);
    if (this.turkey.moving) this.audio.step(this.turkey.running);

    // Running is loud: patrollers nearby come to look.
    this.noiseTimer -= dt;
    if (this.turkey.running && this.turkey.moving && this.noiseTimer <= 0) {
      this.noiseTimer = 0.4;
      for (const p of this.patrollers) p.hear(this.turkey.x, this.turkey.y, NOISE_RADIUS);
    }

    // Drop a corn decoy.
    if (this.input.pressed('e') && this.turkey.decoys > 0) {
      this.turkey.decoys -= 1;
      this.decoys.push({ x: this.turkey.x, y: this.turkey.y, life: 6 });
      for (const p of this.patrollers) p.hear(this.turkey.x, this.turkey.y, 280);
      this.audio.pickup();
    }
    for (const d of this.decoys) d.life -= dt;
    this.decoys = this.decoys.filter((d) => d.life > 0);

    // Patrollers.
    let anyChase = false;
    for (const p of this.patrollers) {
      const wasChase = p.state === 'chase';
      p.update(dt, this.grid, this.turkey, () => this.loseLife());
      if (p.state === 'chase') {
        anyChase = true;
        if (!wasChase) {
          this.spottedFlash = 1;
          this.audio.alert();
        }
      }
    }
    if (anyChase) this.unseen = false;
    this.maxDetect = Math.max(0, ...this.patrollers.map((p) => p.detect));

    // Sliding carving knife (kitchen only).
    if (this.knife) {
      const k = this.knife;
      k.x += k.dir * k.speed * dt;
      if (k.x >= k.maxX) { k.x = k.maxX; k.dir = -1; }
      if (k.x <= k.minX) { k.x = k.minX; k.dir = 1; }
      if (Math.hypot(this.turkey.x - k.x, this.turkey.y - k.y) < 26) this.loseLife();
    }

    // The oven's hot ring burns.
    if (this.hotTiles.length > 0 && this.turkey.invuln <= 0) {
      const tx = Math.floor(this.turkey.x / TILE);
      const ty = Math.floor((this.turkey.y - HUD_H) / TILE);
      if (this.hotTiles.some(([hx, hy]) => hx === tx && hy === ty)) this.loseLife();
    }

    // Pickups.
    for (const c of this.corn) {
      if (!c.taken && Math.hypot(this.turkey.x - c.x, this.turkey.y - c.y) < 24) {
        c.taken = true;
        this.cornGot += 1;
        this.totalCorn += 1;
        this.score += 50;
        this.audio.pickup();
        this.addParticle(c.x, c.y - 14, '+50', '#ffd25a');
      }
    }
    for (const f of this.feathers) {
      if (!f.taken && Math.hypot(this.turkey.x - f.x, this.turkey.y - f.y) < 24) {
        f.taken = true;
        this.featherCount += 1;
        this.totalFeathers += 1;
        this.score += 100;
        this.audio.feather();
        this.addParticle(f.x, f.y - 14, '+100', '#ffffff');
      }
    }
    if (!this.key.taken && Math.hypot(this.turkey.x - this.key.x, this.turkey.y - this.key.y) < 26) {
      this.key.taken = true;
      this.hasKey = true;
      this.score += 150;
      this.audio.key();
      this.addParticle(this.key.x, this.key.y - 14, 'KEY! +150', '#ffd25a');
    }

    // Exit: needs the key.
    if (this.hasKey && Math.hypot(this.turkey.x - this.exit.x, this.turkey.y - this.exit.y) < 28) {
      const timeBonus = Math.max(0, 300 - Math.floor(this.stageTime) * 5);
      this.lastTimeBonus = timeBonus;
      this.score += 500 + timeBonus + (this.unseen ? 250 : 0);
      if (!this.unseen) this.unseenAll = false;
      if (this.isLastStage) {
        this.state = 'escaped';
        this.audio.escaped();
      } else {
        this.state = 'stageclear';
        this.audio.stageClear();
      }
    }
  }

  draw() {
    ctx.clearRect(0, 0, W, H);
    if (this.state === 'menu') {
      this.buttons = drawMenu(ctx, this.time);
      return;
    }
    this.drawWorld();
    drawHUD(ctx, this);
    if (this.state === 'paused') {
      this.buttons = drawPaused(ctx);
    } else if (this.state === 'stageclear') {
      this.buttons = drawStageClear(ctx, this);
    } else if (this.state === 'caught') {
      this.buttons = drawCaught(ctx, this);
    } else if (this.state === 'escaped') {
      this.buttons = drawEscaped(ctx, this);
    }
    if (this.spottedFlash > 0 && this.state === 'playing') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.spottedFlash);
      ctx.fillStyle = '#ff4030';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPOTTED!', W / 2, 120);
      ctx.restore();
    }
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.font = 'bold 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
  }

  drawWorld() {
    const def = this.stageDef;
    const pal = def.palette;
    // Floor checker.
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? pal.floorA : pal.floorB;
        ctx.fillRect(x * TILE, HUD_H + y * TILE, TILE, TILE);
      }
    }
    // Hiding spots: haystacks in the yard and barn, shadow mats under the table.
    for (const [hx, hy] of def.hides) {
      const cx = hx * TILE + TILE / 2;
      const cy = HUD_H + hy * TILE + TILE / 2;
      if (this.stageIndex === 2) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(hx * TILE + 2, HUD_H + hy * TILE + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = '#3a2a16';
        ctx.font = '11px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('under table', cx, cy + 4);
      } else {
        ctx.fillStyle = '#c9a13d';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4, 14, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e8c33d';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a8822e';
        ctx.lineWidth = 1;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(cx + i * 4, cy - 6);
          ctx.lineTo(cx + i * 4, cy + 6);
          ctx.stroke();
        }
      }
    }
    // Walls: fence, barn wood, kitchen counters and the big table.
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (this.grid[y * COLS + x] !== 1) continue;
        const px = x * TILE;
        const py = HUD_H + y * TILE;
        ctx.fillStyle = pal.wall;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = pal.wallTop;
        ctx.fillRect(px, py, TILE, 5);
      }
    }
    // The oven: a glowing block in the kitchen's corner.
    if (def.oven) {
      const o = def.oven;
      const ox = o.x * TILE;
      const oy = HUD_H + o.y * TILE;
      const ow = o.w * TILE;
      const oh = o.h * TILE;
      const flicker = 0.55 + Math.sin(this.time * 7) * 0.12 + Math.sin(this.time * 13) * 0.06;
      const glow = ctx.createRadialGradient(ox + ow / 2, oy + oh / 2, 8, ox + ow / 2, oy + oh / 2, 90);
      glow.addColorStop(0, `rgba(255, 140, 30, ${flicker})`);
      glow.addColorStop(1, 'rgba(255, 140, 30, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(ox - 70, oy - 70, ow + 140, oh + 140);
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(ox, oy, ow, oh);
      ctx.fillStyle = '#ff8c1e';
      ctx.fillRect(ox + 10, oy + oh - 34, ow - 20, 22);
      ctx.fillStyle = '#ffd25a';
      ctx.fillRect(ox + 16, oy + oh - 28, ow - 32, 10);
      // Hot ring warning.
      ctx.strokeStyle = 'rgba(255, 120, 20, 0.5)';
      ctx.lineWidth = 2;
      for (const [hx, hy] of this.hotTiles) {
        ctx.strokeRect(hx * TILE + 2, HUD_H + hy * TILE + 2, TILE - 4, TILE - 4);
      }
    }
    // Exit door: green and glowing once the key is held, locked red before.
    ctx.save();
    ctx.translate(this.exit.x, this.exit.y);
    ctx.fillStyle = this.hasKey ? '#2a7a2a' : '#5a2a2a';
    ctx.fillRect(-14, -14, 28, 28);
    ctx.strokeStyle = this.hasKey ? '#8ae05a' : '#c9a06a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -14, 28, 28);
    ctx.fillStyle = '#f5d9a0';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.hasKey ? 'EXIT' : 'LOCK', 0, 4);
    if (this.hasKey) {
      ctx.fillStyle = 'rgba(138, 224, 90, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 26 + Math.sin(this.time * 4) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Pickups.
    for (const c of this.corn) {
      if (c.taken) continue;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.fillStyle = '#e8c33d';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8822e';
      ctx.fillRect(-5, -2, 10, 1);
      ctx.fillRect(-5, 1, 10, 1);
      ctx.restore();
    }
    for (const f of this.feathers) {
      if (f.taken) continue;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(Math.sin(this.time * 2 + f.x) * 0.2);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 4, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9c9c9';
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.lineTo(8, 3);
      ctx.stroke();
      ctx.restore();
    }
    if (!this.key.taken) {
      ctx.save();
      ctx.translate(this.key.x, this.key.y + Math.sin(this.time * 3) * 2);
      ctx.strokeStyle = '#ffd25a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-4, 0, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(11, 0);
      ctx.moveTo(8, 0);
      ctx.lineTo(8, 4);
      ctx.moveTo(11, 0);
      ctx.lineTo(11, 4);
      ctx.stroke();
      ctx.restore();
    }
    // Dropped decoys.
    for (const d of this.decoys) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.fillStyle = '#e8c33d';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8822e';
      ctx.font = '9px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('decoy', 0, -10);
      ctx.restore();
    }
    // Sliding carving knife.
    if (this.knife) {
      const k = this.knife;
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.dir > 0 ? 0 : Math.PI);
      ctx.fillStyle = '#d8d8d8';
      ctx.beginPath();
      ctx.moveTo(-16, -4);
      ctx.lineTo(8, -4);
      ctx.lineTo(16, 0);
      ctx.lineTo(8, 4);
      ctx.lineTo(-16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(-24, -3, 9, 6);
      ctx.restore();
    }
    // Patrollers (vision cones included), then the turkey on top.
    for (const p of this.patrollers) p.draw(ctx, this.time);
    this.turkey.draw(ctx, this.time);
    // Hidden hint.
    if (this.turkey.hidden && this.state === 'playing') {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 12, 6, 0.85)';
      ctx.fillRect(this.turkey.x - 52, this.turkey.y - 44, 104, 22);
      ctx.fillStyle = '#8ae05a';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN', this.turkey.x, this.turkey.y - 29);
      ctx.restore();
    }
  }
}

const game = new Game();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
