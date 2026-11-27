// Patrollers: the farmer, the cook and the dog. Each walks a waypoint loop
// with a vision cone. Spotting the turkey fills the detection meter; a full
// meter starts a chase. Lose the turkey and they search the last seen spot,
// then go back to their route. Loud running and dropped corn also draw them.
import { blockedSight, moveCircle, tileCenter } from './levels.js';

const CONE_HALF = (35 * Math.PI) / 180;

export class Patroller {
  constructor(def) {
    this.type = def.type;
    this.waypoints = def.waypoints.map(([tx, ty]) => tileCenter(tx, ty));
    this.speed = def.speed;
    this.chaseSpeed = def.chase;
    this.vision = def.vision;
    this.r = 14;
    this.x = this.waypoints[0].x;
    this.y = this.waypoints[0].y;
    this.wp = 1 % this.waypoints.length;
    this.dirX = 1;
    this.dirY = 0;
    this.state = 'patrol'; // patrol | chase | search | investigate
    this.detect = 0; // 0..1, the shared detection meter contribution
    this.lastSeen = null;
    this.stateTime = 0;
    this.stuckTime = 0;
    this.lastX = this.x;
    this.lastY = this.y;
    this.target = null;
  }

  reset() {
    this.x = this.waypoints[0].x;
    this.y = this.waypoints[0].y;
    this.wp = 1 % this.waypoints.length;
    this.state = 'patrol';
    this.detect = 0;
    this.lastSeen = null;
    this.stateTime = 0;
    this.target = null;
  }

  /** Can this patroller see the turkey right now? */
  sees(solid, turkey) {
    if (turkey.hidden) return false;
    const dx = turkey.x - this.x;
    const dy = turkey.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > this.vision) return false;
    const facing = Math.atan2(this.dirY, this.dirX);
    let diff = Math.atan2(dy, dx) - facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > CONE_HALF) return false;
    return !blockedSight(solid, this.x, this.y, turkey.x, turkey.y);
  }

  /** A noise event (running turkey or a dropped decoy) at (x, y). */
  hear(x, y, radius) {
    if (this.state === 'chase') return;
    const d = Math.hypot(x - this.x, y - this.y);
    if (d <= radius) {
      this.state = 'investigate';
      this.target = { x, y };
      this.stateTime = 0;
    }
  }

  update(dt, solid, turkey, onCaught) {
    this.stateTime += dt;
    const seen = this.sees(solid, turkey);
    if (seen) {
      this.detect = Math.min(1, this.detect + dt * 1.15);
      this.lastSeen = { x: turkey.x, y: turkey.y };
    } else {
      this.detect = Math.max(0, this.detect - dt * 0.45);
    }
    if (this.state !== 'chase' && this.detect >= 1) {
      this.state = 'chase';
      this.stateTime = 0;
    }

    let tx = null;
    let ty = null;
    let speed = this.speed;
    if (this.state === 'patrol') {
      const w = this.waypoints[this.wp];
      tx = w.x;
      ty = w.y;
      if (Math.hypot(tx - this.x, ty - this.y) < 6) this.wp = (this.wp + 1) % this.waypoints.length;
    } else if (this.state === 'chase') {
      if (seen) {
        tx = turkey.x;
        ty = turkey.y;
      } else if (this.lastSeen) {
        tx = this.lastSeen.x;
        ty = this.lastSeen.y;
      }
      speed = this.chaseSpeed;
      if (tx !== null && Math.hypot(tx - this.x, ty - this.y) < 10) {
        this.state = 'search';
        this.stateTime = 0;
      }
      if (Math.hypot(turkey.x - this.x, turkey.y - this.y) < 26 && turkey.invuln <= 0) {
        onCaught();
        return;
      }
    } else if (this.state === 'search') {
      // Look around the last seen spot, then give up and go back to the route.
      if (this.stateTime > 1.6) {
        this.state = 'patrol';
        this.detect = 0.35;
        this.stateTime = 0;
      }
    } else if (this.state === 'investigate') {
      if (this.target) {
        tx = this.target.x;
        ty = this.target.y;
        if (Math.hypot(tx - this.x, ty - this.y) < 10 || this.stateTime > 3) {
          this.state = 'patrol';
          this.target = null;
          this.stateTime = 0;
        }
      }
    }

    if (tx !== null && ty !== null) {
      const dx = tx - this.x;
      const dy = ty - this.y;
      const len = Math.hypot(dx, dy);
      if (len > 0.5) {
        this.dirX = dx / len;
        this.dirY = dy / len;
        moveCircle(solid, this, (dx / len) * speed * dt, (dy / len) * speed * dt);
      }
    }

    // Stuck guard: if a waypoint is unreachable, skip to the next one.
    if (Math.hypot(this.x - this.lastX, this.y - this.lastY) < 2) {
      this.stuckTime += dt;
      if (this.stuckTime > 1.2) {
        this.stuckTime = 0;
        if (this.state === 'patrol') this.wp = (this.wp + 1) % this.waypoints.length;
        else if (this.state === 'chase' || this.state === 'investigate') {
          this.state = 'patrol';
          this.target = null;
        }
      }
    } else {
      this.stuckTime = 0;
    }
    this.lastX = this.x;
    this.lastY = this.y;
  }

  draw(ctx, time) {
    // Vision cone (yellow while patrolling, red while chasing).
    const facing = Math.atan2(this.dirY, this.dirX);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.arc(this.x, this.y, this.vision, facing - CONE_HALF, facing + CONE_HALF);
    ctx.closePath();
    ctx.fillStyle = this.state === 'chase' ? 'rgba(220, 60, 40, 0.20)' : 'rgba(255, 210, 90, 0.13)';
    ctx.fill();
    ctx.restore();

    const bob = Math.sin(time * 6 + this.x) * 1;
    ctx.save();
    ctx.translate(this.x, this.y + bob * 0.3);
    ctx.rotate(facing);
    if (this.type === 'dog') {
      ctx.fillStyle = '#6b4a2b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a3018';
      ctx.beginPath();
      ctx.arc(13, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a1a0c';
      ctx.beginPath();
      ctx.arc(18, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a5a2a';
      ctx.beginPath();
      ctx.ellipse(-13, 0, 6, 3, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const overalls = this.type === 'cook' ? '#33415e' : '#3a5a8a';
      const shirt = this.type === 'cook' ? '#e8e2d2' : '#c25a3a';
      // Body.
      ctx.fillStyle = overalls;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.arc(2, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      // Head.
      ctx.fillStyle = '#e8b98a';
      ctx.beginPath();
      ctx.arc(11, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      if (this.type === 'cook') {
        // Tall chef hat.
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(10, -3, 6, 7, 0.3, 0, Math.PI * 2);
        ctx.fill();
        // Carving knife in hand.
        ctx.strokeStyle = '#d8d8d8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(6, 10);
        ctx.lineTo(14, 16);
        ctx.stroke();
      } else {
        // Straw hat.
        ctx.fillStyle = '#e8c33d';
        ctx.beginPath();
        ctx.ellipse(11, -1, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c9a02a';
        ctx.beginPath();
        ctx.arc(11, -2, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // "!" when chasing, "?" when suspicious.
    if (this.state === 'chase' || this.detect > 0.35) {
      ctx.save();
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = this.state === 'chase' ? '#ff4030' : '#ffd25a';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 3;
      const label = this.state === 'chase' ? '!' : '?';
      ctx.strokeText(label, this.x, this.y - 24);
      ctx.fillText(label, this.x, this.y - 24);
      ctx.restore();
    }
  }
}
