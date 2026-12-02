/**
 * RUCKUS THE HONEY BADGER — Keyboard + Gamepad API (Xbox/PlayStation) + Mobile Touch Controller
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
  Escape: 'pause',
  KeyP: 'pause',
};

export class InputManager {
  constructor() {
    this._kbHeld = new Set();
    this._touchHeld = new Set();
    this._padHeld = new Set();
    this._prevPad = new Set();
    this._pressed = new Set();
    this.gamepadConnected = false;

    window.addEventListener('keydown', (e) => {
      // Allow typing initials cleanly when leaderboard input is focused
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      const action = KEY_MAP[e.code];
      if (!action) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this._kbHeld.has(action)) {
        this._pressed.add(action);
      }
      this._kbHeld.add(action);
    });

    window.addEventListener('keyup', (e) => {
      const action = KEY_MAP[e.code];
      if (!action) return;
      this._kbHeld.delete(action);
    });

    window.addEventListener('blur', () => {
      this._kbHeld.clear();
      this._touchHeld.clear();
      this._padHeld.clear();
      this._pressed.clear();
    });

    window.addEventListener('gamepadconnected', () => { this.gamepadConnected = true; });
    window.addEventListener('gamepaddisconnected', () => { this.gamepadConnected = false; });
  }

  /** Virtual touch button support for mobile/tablet play. */
  setVirtualAction(action, active) {
    if (active) {
      if (!this._touchHeld.has(action)) this._pressed.add(action);
      this._touchHeld.add(action);
    } else {
      this._touchHeld.delete(action);
    }
  }

  /** Poll standard Xbox/PlayStation Gamepad API once per animation frame. */
  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && Array.from(pads).find((p) => p && p.connected);
    this._padHeld.clear();

    if (!pad) {
      this._prevPad.clear();
      this.gamepadConnected = false;
      return;
    }

    this.gamepadConnected = true;
    const axX = pad.axes[0] || 0;
    const axY = pad.axes[1] || 0;
    const b = (i) => Boolean(pad.buttons[i]?.pressed);

    if (axX < -0.35 || b(14)) this._padHeld.add('left');
    if (axX > 0.35 || b(15)) this._padHeld.add('right');
    if (axY < -0.35 || b(12)) this._padHeld.add('up');
    if (axY > 0.35 || b(13)) this._padHeld.add('down');

    if (b(0)) this._padHeld.add('jump');       // A / Cross
    if (b(2)) this._padHeld.add('punch');      // X / Square
    if (b(1)) this._padHeld.add('kick');       // B / Circle
    if (b(3)) this._padHeld.add('dash');       // Y / Triangle
    if (b(4)) this._padHeld.add('guard');      // LB / L1
    if (b(5) || b(6) || b(7)) this._padHeld.add('overdrive'); // RB/LT/RT
    if (b(9)) this._padHeld.add('start');      // Start / Options

    for (const act of this._padHeld) {
      if (!this._prevPad.has(act)) {
        this._pressed.add(act);
      }
    }
    this._prevPad = new Set(this._padHeld);
  }

  held(action) {
    return this._kbHeld.has(action) || this._touchHeld.has(action) || this._padHeld.has(action);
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
