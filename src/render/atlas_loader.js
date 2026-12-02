/**
 * RUCKUS THE HONEY BADGER — JSON-Driven PNG Sprite Atlas Loader & Animator
 * Supports trimmed frames, foot-anchor alignment (0.5, 1.0), horizontal flipping,
 * offscreen flash-white / overdrive tint shaders, and resilient fallback baking.
 */

export class SpriteSheet {
  constructor(name, image, meta) {
    this.name = name;
    this.image = image;
    this.frames = meta?.frames || {};
    this.animations = meta?.animations || {};
    this.cellSize = meta?.meta?.cellSize || 256;
    this._tintCanvas = document.createElement('canvas');
    this._tintCanvas.width = this.cellSize;
    this._tintCanvas.height = this.cellSize;
    this._tintCtx = this._tintCanvas.getContext('2d');
  }

  getFrame(frameName) {
    return this.frames[frameName] || Object.values(this.frames)[0] || null;
  }

  /**
   * Draw a sprite frame anchored at (x, y) using its pivot (anchorX, anchorY).
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} frameName
   * @param {number} x - Screen/world X of anchor
   * @param {number} y - Screen/world Y of anchor (foot position)
   * @param {object} opts - { scale, flipX, alpha, rotation, flashWhite, tintColor, tintAlpha }
   */
  drawFrame(ctx, frameName, x, y, opts = {}) {
    const f = this.getFrame(frameName);
    if (!f || !this.image) return;

    const scale = opts.scale ?? 1;
    const scaleX = opts.scaleX ?? scale;
    const scaleY = opts.scaleY ?? scale;
    const flipX = Boolean(opts.flipX);
    const alpha = opts.alpha ?? 1;
    const rotation = opts.rotation ?? 0;

    const dw = f.w * scaleX;
    const dh = f.h * scaleY;
    const ax = (f.anchorX ?? 0.5) * dw;
    const ay = (f.anchorY ?? 1.0) * dh;

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(Math.round(x), Math.round(y));
    if (rotation) ctx.rotate(rotation);
    if (flipX) ctx.scale(-1, 1);

    if (opts.flashWhite || opts.tintColor) {
      const tinted = this._renderTintedFrame(
        f,
        opts.flashWhite ? '#ffffff' : opts.tintColor,
        opts.flashWhite ? (opts.flashAlpha ?? 0.85) : (opts.tintAlpha ?? 0.45)
      );
      if (tinted) {
        ctx.drawImage(tinted, 0, 0, f.w, f.h, -ax, -ay, dw, dh);
        ctx.restore();
        return;
      }
    }

    ctx.drawImage(this.image, f.x, f.y, f.w, f.h, -ax, -ay, dw, dh);
    ctx.restore();
  }

  _renderTintedFrame(f, color, tintAlpha) {
    try {
      const tc = this._tintCanvas;
      const tctx = this._tintCtx;
      if (tc.width !== f.w || tc.height !== f.h) {
        tc.width = f.w;
        tc.height = f.h;
      }
      tctx.clearRect(0, 0, f.w, f.h);
      tctx.globalCompositeOperation = 'source-over';
      tctx.globalAlpha = 1;
      tctx.drawImage(this.image, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);

      tctx.globalCompositeOperation = 'source-atop';
      tctx.globalAlpha = tintAlpha;
      tctx.fillStyle = color;
      tctx.fillRect(0, 0, f.w, f.h);
      tctx.globalCompositeOperation = 'source-over';
      tctx.globalAlpha = 1;
      return tc;
    } catch {
      return null;
    }
  }
}

export class Animator {
  constructor(sheet, initialState = 'idle') {
    this.sheet = sheet;
    this.state = initialState;
    this.frameIndex = 0;
    this.elapsed = 0;
    this.finished = false;
  }

  play(state, restart = false) {
    if (this.state === state && !restart) return;
    this.state = state;
    this.frameIndex = 0;
    this.elapsed = 0;
    this.finished = false;
  }

  update(dt) {
    const anim = this.sheet?.animations?.[this.state];
    if (!anim || !anim.frames?.length) return;
    const fps = anim.fps || 10;
    const frameDur = 1 / fps;
    this.elapsed += dt;
    while (this.elapsed >= frameDur) {
      this.elapsed -= frameDur;
      if (this.frameIndex + 1 < anim.frames.length) {
        this.frameIndex++;
      } else if (anim.loop !== false) {
        this.frameIndex = 0;
      } else {
        this.finished = true;
      }
    }
  }

  get currentFrameName() {
    const anim = this.sheet?.animations?.[this.state];
    if (anim?.frames?.length) {
      return anim.frames[Math.min(this.frameIndex, anim.frames.length - 1)];
    }
    return this.state;
  }
}

export class SpriteSheetLoader {
  constructor() {
    this.sheets = new Map();
    this.images = new Map();
  }

  loadImage(url) {
    if (this.images.has(url)) return Promise.resolve(this.images.get(url));
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(url, img);
        resolve(img);
      };
      img.onerror = () => {
        console.warn(`[SpriteSheetLoader] Failed to load image ${url}, baking fallback.`);
        const fb = this._bakeFallbackCanvas(256, 256, url);
        this.images.set(url, fb);
        resolve(fb);
      };
      img.src = url;
    });
  }

  async loadAtlas(name, pngUrl, jsonUrl) {
    if (this.sheets.has(name)) return this.sheets.get(name);

    let meta = window.RUCKUS_ATLAS_META?.[name] || null;
    if (!meta) {
      try {
        const res = await fetch(jsonUrl);
        if (res.ok) meta = await res.json();
      } catch (err) {
        console.warn(`[SpriteSheetLoader] JSON fetch fallback for ${name}:`, err.message);
      }
    }

    const img = await this.loadImage(pngUrl);
    if (!meta) {
      meta = {
        meta: { cellSize: 256 },
        frames: { default: { x: 0, y: 0, w: img.width, h: img.height, anchorX: 0.5, anchorY: 1.0 } },
        animations: {},
      };
    }

    const sheet = new SpriteSheet(name, img, meta);
    this.sheets.set(name, sheet);
    return sheet;
  }

  getSheet(name) {
    return this.sheets.get(name) || null;
  }

  getImage(url) {
    return this.images.get(url) || null;
  }

  _bakeFallbackCanvas(w, h, label) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#261428';
    ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = '#ff3355';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(label.split('/').pop(), 16, h / 2);
    return c;
  }
}
