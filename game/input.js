// Keyboard and mouse input. Keys are tracked as a live set; edge-triggered
// actions (decoy, pause, mute, start) are consumed once per press.
export class Input {
  constructor(canvas, onClick) {
    this.up = false;
    this.down = false;
    this.left = false;
    this.right = false;
    this.run = false;
    this._pressed = new Set();
    this._clicks = [];
    this.onClick = onClick;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this._pressed.add(e.key.toLowerCase());
      this._sync(e);
    });
    window.addEventListener('keyup', (e) => this._sync(e));
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
      this._clicks.push({ x, y });
    });
  }

  _sync(e) {
    const k = e.key.toLowerCase();
    const down = e.type === 'keydown';
    if (k === 'w' || k === 'arrowup') this.up = down;
    if (k === 's' || k === 'arrowdown') this.down = down;
    if (k === 'a' || k === 'arrowleft') this.left = down;
    if (k === 'd' || k === 'arrowright') this.right = down;
    if (k === 'shift') this.run = down;
  }

  /** True once for the key's most recent fresh press; the press is consumed. */
  pressed(key) {
    const k = key.toLowerCase();
    if (this._pressed.has(k)) {
      this._pressed.delete(k);
      return true;
    }
    return false;
  }

  /** True once when Enter or Space was freshly pressed. */
  confirmPressed() {
    return this.pressed('enter') || this.pressed(' ');
  }

  /** Drain click positions since the last call. */
  takeClicks() {
    const out = this._clicks;
    this._clicks = [];
    return out;
  }

  /** Whether a click landed inside a rectangle {x, y, w, h}. */
  clickedIn(rect) {
    for (const c of this.takeClicks()) {
      if (c.x >= rect.x && c.x <= rect.x + rect.w && c.y >= rect.y && c.y <= rect.y + rect.h) return true;
    }
    return false;
  }

  /** Clear any clicks queued while a screen was up. */
  flushClicks() {
    this._clicks = [];
  }
}
