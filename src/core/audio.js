/**
 * RUCKUS THE HONEY BADGER — Zero-Dependency WebAudio Arcade SFX + 90s Street-Beat BGM Synth
 */

const BGM_THEMES = {
  stage1: {
    bpm: 112,
    bass: [55, 0, 55, 65.4, 73.4, 0, 65.4, 49, 55, 0, 55, 82.4, 73.4, 65.4, 55, 49],
    lead: [220, 0, 261.6, 293.7, 0, 329.6, 293.7, 261.6, 220, 0, 196, 220, 261.6, 0, 329.6, 293.7],
  },
  stage2: {
    bpm: 122,
    bass: [49, 49, 0, 58.3, 65.4, 0, 73.4, 58.3, 49, 0, 65.4, 73.4, 87.3, 73.4, 65.4, 58.3],
    lead: [196, 233.1, 261.6, 0, 293.7, 261.6, 233.1, 196, 349.2, 0, 329.6, 293.7, 261.6, 233.1, 196, 0],
  },
  stage3: {
    bpm: 130,
    bass: [61.7, 61.7, 73.4, 0, 82.4, 73.4, 92.5, 82.4, 61.7, 0, 92.5, 82.4, 73.4, 61.7, 55, 61.7],
    lead: [246.9, 293.7, 329.6, 369.9, 0, 440, 369.9, 329.6, 293.7, 329.6, 369.9, 440, 493.9, 440, 369.9, 329.6],
  },
  boss: {
    bpm: 142,
    bass: [55, 55, 58.3, 55, 65.4, 55, 73.4, 65.4, 55, 55, 82.4, 73.4, 65.4, 58.3, 55, 49],
    lead: [440, 0, 466.2, 440, 523.3, 440, 587.3, 523.3, 440, 392, 440, 466.2, 587.3, 523.3, 466.2, 440],
  },
};

export class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmMuted = false;
    this.currentTheme = null;
    this._bgmTimer = null;
    this._step = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  startBGM(themeKey = 'stage1') {
    if (this.currentTheme === themeKey && this._bgmTimer) return;
    this.stopBGM();
    this.currentTheme = themeKey;
    const theme = BGM_THEMES[themeKey] || BGM_THEMES.stage1;
    const stepMs = Math.round((60 / theme.bpm / 2) * 1000);
    this._step = 0;

    this._bgmTimer = setInterval(() => {
      if (this.bgmMuted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this._step % 16;
      this._step++;

      // 90s arcade kick on 0, 4, 8, 10, 12
      if (idx === 0 || idx === 6 || idx === 8 || idx === 12) {
        this._tone('sine', 125, 36, 0.11, 0.13);
      }
      // Crisp snare on 4, 12
      if (idx === 4 || idx === 12) {
        this._noise(0.08, 0.06, 900);
      }
      // Hi-hat pulse
      if (idx % 2 === 1) {
        this._noise(0.03, 0.025, 4500);
      }
      // Punchy FM-style sawtooth bassline
      const bFreq = theme.bass[idx];
      if (bFreq > 0) {
        this._tone('sawtooth', bFreq, bFreq * 0.98, 0.14, 0.055);
      }
      // Retro arcade synth lead on every other bar
      const lFreq = theme.lead[idx];
      if (lFreq > 0 && Math.floor(this._step / 16) % 2 === 1) {
        this._tone('square', lFreq, lFreq, 0.11, 0.032);
      }
    }, stepMs);
  }

  stopBGM() {
    if (this._bgmTimer) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
    this.currentTheme = null;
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
