// Stage definitions for Gobble After Dark.
// A stage is a 40 x 20 tile grid (tile 32px) drawn below a 56px HUD strip.
// Walls are rectangles of tiles; everything else is placed by tile coordinate.
export const TILE = 32;
export const COLS = 40;
export const ROWS = 20;
export const HUD_H = 56;

function rect(x, y, w, h) {
  return { x, y, w, h };
}

// Waypoint lists are tile coordinates; patrols walk them in a loop.
export const STAGES = [
  {
    name: 'Stage 1 — Farmyard at Dusk',
    short: 'Farmyard',
    palette: { floorA: '#5d7a38', floorB: '#547031', wall: '#6b4a2b', wallTop: '#8a6238', accent: '#e8a33d' },
    walls: [
      rect(12, 5, 1, 6), rect(26, 2, 1, 5), rect(18, 12, 6, 1), rect(4, 9, 5, 1), rect(30, 14, 5, 1),
    ],
    hides: [[6, 3], [14, 6], [24, 3], [30, 12], [10, 15], [33, 8]],
    corn: [[4, 2], [20, 2], [8, 10], [28, 8], [16, 16], [34, 4], [12, 13], [36, 12]],
    feathers: [[20, 10], [33, 16]],
    key: [35, 17],
    exit: [38, 18],
    start: [2, 18],
    patrols: [
      { type: 'farmer', waypoints: [[16, 3], [24, 3], [24, 10], [16, 10]], speed: 55, chase: 115, vision: 200 },
    ],
    oven: null,
    knife: null,
  },
  {
    name: 'Stage 2 — The Barn',
    short: 'Barn',
    palette: { floorA: '#8a6b45', floorB: '#7d613d', wall: '#5d4126', wallTop: '#7a5732', accent: '#e8c33d' },
    walls: [
      rect(6, 6, 10, 1), rect(22, 4, 1, 8), rect(14, 13, 8, 1),
      rect(30, 10, 1, 6), rect(5, 14, 6, 1), rect(26, 16, 8, 1), rect(10, 2, 1, 3),
    ],
    hides: [[8, 4], [16, 10], [28, 5], [33, 15], [12, 16]],
    corn: [[3, 3], [18, 2], [30, 3], [8, 12], [24, 15], [36, 10], [14, 17], [32, 8]],
    feathers: [[19, 8], [35, 17]],
    key: [36, 3],
    exit: [38, 16],
    start: [2, 2],
    patrols: [
      { type: 'farmer', waypoints: [[8, 3], [20, 3], [20, 5], [8, 5]], speed: 60, chase: 120, vision: 210 },
      { type: 'dog', waypoints: [[32, 8], [37, 8], [37, 17], [32, 17]], speed: 95, chase: 160, vision: 150 },
    ],
    oven: null,
    knife: null,
  },
  {
    name: 'Stage 3 — The Kitchen',
    short: 'Kitchen',
    palette: { floorA: '#b89a6a', floorB: '#ab8d5e', wall: '#7a5a38', wallTop: '#9a744a', accent: '#ff9a2a' },
    walls: [
      rect(15, 7, 10, 3), // the big table
      rect(4, 6, 1, 6), rect(10, 12, 6, 1), rect(30, 12, 6, 1),
      rect(36, 8, 2, 6), rect(28, 2, 6, 1),
    ],
    hides: [[16, 10], [19, 10], [22, 10], [6, 15], [34, 16]],
    corn: [[3, 5], [8, 3], [14, 4], [25, 15], [33, 6], [20, 17], [35, 5], [12, 16]],
    feathers: [[6, 10], [30, 15]],
    key: [3, 17],
    exit: [38, 18],
    start: [2, 2],
    patrols: [
      { type: 'cook', waypoints: [[6, 4], [26, 4], [26, 16], [6, 16]], speed: 62, chase: 125, vision: 230 },
    ],
    oven: rect(36, 2, 3, 3),
    knife: { row: 14, from: 8, to: 32, speed: 150 },
  },
];

/** Pixel centre of a tile (tiles are drawn below the HUD strip). */
export function tileCenter(tx, ty) {
  return { x: tx * TILE + TILE / 2, y: HUD_H + ty * TILE + TILE / 2 };
}

/** A stage's solid-tile grid: 1 = wall, 0 = floor. Border is always solid. */
export function buildGrid(stage) {
  const solid = new Uint8Array(COLS * ROWS);
  const set = (tx, ty) => {
    if (tx >= 0 && tx < COLS && ty >= 0 && ty < ROWS) solid[ty * COLS + tx] = 1;
  };
  for (let x = 0; x < COLS; x++) { set(x, 0); set(x, ROWS - 1); }
  for (let y = 0; y < ROWS; y++) { set(0, y); set(COLS - 1, y); }
  for (const w of stage.walls) {
    for (let y = w.y; y < w.y + w.h; y++) {
      for (let x = w.x; x < w.x + w.w; x++) set(x, y);
    }
  }
  if (stage.oven) {
    const o = stage.oven;
    for (let y = o.y; y < o.y + o.h; y++) {
      for (let x = o.x; x < o.x + o.w; x++) set(x, y);
    }
  }
  return solid;
}

/** Whether the tile at pixel (px, py) is solid. Out of bounds counts as solid. */
export function isSolidAt(solid, px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor((py - HUD_H) / TILE);
  if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return true;
  return solid[ty * COLS + tx] === 1;
}

/** Whether a circle of radius r at (x, y) overlaps any solid tile. */
export function hitsWall(solid, x, y, r) {
  return (
    isSolidAt(solid, x - r, y - r) || isSolidAt(solid, x + r, y - r) ||
    isSolidAt(solid, x - r, y + r) || isSolidAt(solid, x + r, y + r) ||
    isSolidAt(solid, x, y - r) || isSolidAt(solid, x, y + r) ||
    isSolidAt(solid, x - r, y) || isSolidAt(solid, x + r, y)
  );
}

/**
 * Move a circle by (dx, dy) with axis-separated collision: it slides along
 * walls instead of sticking to them.
 */
export function moveCircle(solid, e, dx, dy) {
  if (dx !== 0 && !hitsWall(solid, e.x + dx, e.y, e.r)) e.x += dx;
  if (dy !== 0 && !hitsWall(solid, e.x, e.y + dy, e.r)) e.y += dy;
}

/** Whether the segment from (x0, y0) to (x1, y1) crosses a solid tile. */
export function blockedSight(solid, x0, y0, x1, y1) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist / 8));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (isSolidAt(solid, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return true;
  }
  return false;
}
