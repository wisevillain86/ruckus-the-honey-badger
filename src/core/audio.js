/**
 * RUCKUS THE HONEY BADGER — Official Theme MP3 Soundtrack + WebAudio Arcade SFX Engine
 */

export class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmMuted = false;
    this.currentTheme = null;

    // Official "BRING THE RUCKUS" looping soundtrack
    this.bgmAudio = new Audio('./assets/audio/ruckus_theme.mp3');
    this.bgmAudio.loop = true;
    this.bgmAudio.preload = 'auto';
    this.bgmAudio.volume = 0.65;
    this._bgmActive = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this._bgmActive && !this.bgmMuted && this.bgmAudio.paused) {
      this.bgmAudio.play().catch(() => {});
    }
  }

  startBGM(themeKey = 'stage1') {
    this.currentTheme = themeKey;
    this._bgmActive = true;
    // Slightly boost track energy during boss battles
    this.bgmAudio.volume = themeKey === 'boss' ? 0.75 : 0.65;

    if (this.bgmMuted) return;
    if (this.bgmAudio.paused) {
      this.bgmAudio.play().catch(() => {});
    }
  }

  setBgmMuted(muted) {
    this.bgmMuted = Boolean(muted);
    if (this.bgmMuted) {
      this.bgmAudio.pause();
    } else if (this._bgmActive) {
      this.bgmAudio.play().catch(() => {});
    }
  }

  stopBGM() {
    this._bgmActive = false;
    this.currentTheme = null;
    this.bgmAudio.pause();
    this.bgmAudio.currentTime = 0;
  }

  _tone(type, f0, f1, dur, vol = 0.16) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  _noise(dur, vol = 0.18, highpass = 400) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playSwing(heavy = false) {
    if (this.muted) return;
    this._noise(heavy ? 0.14 : 0.08, heavy ? 0.14 : 0.09, heavy ? 280 : 650);
  }

  playHit(heavy = false, metallic = false) {
    if (this.muted) return;
    this._tone('triangle', heavy ? 170 : 240, 42, heavy ? 0.16 : 0.09, heavy ? 0.28 : 0.18);
    if (metallic) this._tone('square', 920, 480, 0.12, 0.14);
    this._noise(heavy ? 0.11 : 0.06, heavy ? 0.22 : 0.12, 320);
  }

  playHurt() {
    if (this.muted) return;
    this._tone('sawtooth', 210, 75, 0.18, 0.18);
  }

  playGuard() {
    if (this.muted) return;
    this._tone('square', 620, 420, 0.07, 0.12);
  }

  playJump() {
    if (this.muted) return;
    this._tone('sine', 190, 420, 0.11, 0.12);
  }

  playPickup() {
    if (this.muted) return;
    this._tone('triangle', 520, 880, 0.12, 0.16);
    setTimeout(() => this._tone('triangle', 740, 1180, 0.15, 0.16), 80);
  }

  playHydrant() {
    if (this.muted) return;
    this._tone('sawtooth', 160, 55, 0.16, 0.22);
    this._noise(0.42, 0.22, 950);
  }

  playZeroFear() {
    if (this.muted) return;
    this._tone('sawtooth', 120, 48, 0.45, 0.28);
    this._tone('square', 240, 520, 0.35, 0.16);
    this._noise(0.25, 0.24, 240);
  }

  playBossWarning() {
    if (this.muted) return;
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        this._tone('sawtooth', 640, 420, 0.22, 0.18);
        this._tone('square', 320, 210, 0.22, 0.12);
      }, i * 310);
    }
  }

  playKO(isBoss = false) {
    if (this.muted) return;
    this._tone('sawtooth', isBoss ? 140 : 190, 32, isBoss ? 0.55 : 0.25, 0.24);
    this._noise(isBoss ? 0.35 : 0.16, 0.22, 180);
  }
}
