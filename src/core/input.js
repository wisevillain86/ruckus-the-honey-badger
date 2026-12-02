/**
 * RUCKUS THE HONEY BADGER — Responsive Arcade Keyboard Input Handler
 */

const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  KeyJ: 'punch',
  KeyZ: 'punch',
  KeyK: 'kick',
  KeyX: 'kick',
  KeyL: 'dash',
  KeyC: 'dash',
  KeyH: 'guard',
  ControlLeft: 'guard',
  ControlRight: 'guard',
  KeyQ: 'overdrive',
  ShiftLeft: 'overdrive',
  ShiftRight: 'overdrive',
  Enter: 'start',
};

export class InputManager {
  constructor() {
    this._held = new Set();
    this._pressed = new Set();

    window.addEventListener('keydown', (e) => {
      const action = KEY_MAP[e.code];
      if (!action) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this._held.has(action)) {
        this._pressed.add(action);
      }
      this._held.add(action);
    });

    window.addEventListener('keyup', (e) => {
      const action = KEY_MAP[e.code];
      if (!action) return;
      this._held.delete(action);
    });

    window.addEventListener('blur', () => {
      this._held.clear();
      this._pressed.clear();
    });
  }

  held(action) {
    return this._held.has(action);
  }

  consume(action) {
    if (this._pressed.has(action)) {
      this._pressed.delete(action);
      return true;
    }
    return false;
  }

  clearPressed() {
    this._pressed.clear();
  }
}
