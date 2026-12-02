/**
 * RUCKUS THE HONEY BADGER — Combat Juice, Hit-Stop, Camera Impulse,
 * RGB Chromatic Aberration (Zero Fear), & Raster Anime VFX Overlays
 */

export class VFXManager {
  constructor(loader) {
    this.loader = loader;
    this.effects = [];
    this.particles = [];
    this.popups = [];

    // Hit-stop freeze timer (seconds)
    this.hitStopTimer = 0;

    // Directional camera impulse + spring shake
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.camVelX = 0;
    this.camVelY = 0;

    // Zero Fear RGB chromatic aberration timer
    this.chromaTimer = 0;
    this.chromaDuration = 0.45;
    this.flashAlpha = 0;
    this.flashColor = '#ff2244';

    // Offscreen scratch canvas for RGB chromatic aberration split
    this._chromaCanvas = document.createElement('canvas');
    this._chromaCtx = this._chromaCanvas.getContext('2d');
  }

  triggerHitStop(ms = 50) {
    this.hitStopTimer = Math.max(this.hitStopTimer, ms / 1000);
  }

  triggerCameraImpulse(dirX, dirY, power = 14) {
    this.camVelX += dirX * power * 18;
    this.camVelY += dirY * power * 14;
  }

  triggerZeroFearFlash() {
    this.chromaTimer = this.chromaDuration;
    this.flashAlpha = 0.55;
    this.flashColor = '#ff1e42';
    this.triggerHitStop(65);
    this.triggerCameraImpulse(0, -1, 18);
  }

  spawnSlash(x, y, flipX = false, scale = 0.72) {
    this.effects.push({
      frame: 'vfx_slash',
      x,
      y,
      flipX,
      scale,
      life: 0.16,
      maxLife: 0.16,
      additive: true,
      rotation: (Math.random() - 0.5) * 0.35,
    });
  }

  spawnImpact(x, y, heavy = false) {
    this.effects.push({
      frame: 'vfx_impact',
      x,
      y,
      flipX: Math.random() > 0.5,
      scale: heavy ? 0.85 : 0.52,
      life: heavy ? 0.22 : 0.14,
      maxLife: heavy ? 0.22 : 0.14,
      additive: true,
      rotation: Math.random() * Math.PI * 2,
    });

    // Crisp spark streaks
    const count = heavy ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (heavy ? 240 : 150) + Math.random() * 240;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life: 0.22 + Math.random() * 0.18,
        maxLife: 0.4,
        color: i % 2 === 0 ? '#ffe566' : '#ff4d4d',
        size: heavy ? 5 : 3,
      });
    }
  }

  spawnShockwave(x, y, scale = 0.9) {
    this.effects.push({
      frame: 'vfx_shockwave',
      x,
      y,
      flipX: false,
      scale,
      life: 0.28,
      maxLife: 0.28,
      additive: true,
      rotation: 0,
      grow: 0.7,
    });
  }

  spawnWaterMist(x, y) {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y - 120 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 140,
        vy: -120 - Math.random() * 140,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        color: '#a8efff',
        size: 4 + Math.random() * 3,
      });
    }
  }

  spawnDamageNumber(x, y, text, color = '#fff275', big = false) {
    this.popups.push({
      x,
      y,
      vy: -78,
      text: String(text),
      color,
      big,
      life: 0.65,
      maxLife: 0.65,
    });
  }

  /** Returns true if simulation should freeze for hit-stop this tick. */
  stepHitStop(dt) {
    // Camera spring always updates smoothly even during brief hit-stop
    const k = 280;
    const damp = 18;
    this.camVelX += (-k * this.camOffsetX - damp * this.camVelX) * dt;
    this.camVelY += (-k * this.camOffsetY - damp * this.camVelY) * dt;
    this.camOffsetX += this.camVelX * dt;
    this.camOffsetY += this.camVelY * dt;

    if (this.chromaTimer > 0) this.chromaTimer = Math.max(0, this.chromaTimer - dt);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return true;
    }
    return false;
  }

  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].life -= dt;
      if (this.effects[i].life <= 0) this.effects.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  renderWorld(ctx, cameraX) {
    const propsSheet = this.loader.getSheet('props_vfx');

    // Raster anime slash / impact / shockwave sprites
    for (const fx of this.effects) {
      const t = 1 - fx.life / fx.maxLife;
      const alpha = Math.max(0, 1 - t * t);
      const scale = fx.scale * (1 + (fx.grow || 0.25) * t);
      ctx.save();
      if (fx.additive) ctx.globalCompositeOperation = 'lighter';
      if (propsSheet) {
        propsSheet.drawFrame(ctx, fx.frame, fx.x - cameraX, fx.y, {
          scale,
          flipX: fx.flipX,
          alpha,
          rotation: fx.rotation,
        });
      }
      ctx.restore();
    }

    // Crisp velocity-stretched spark & water droplets
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x - cameraX, p.y);
      ctx.lineTo(p.x - cameraX - p.vx * 0.028, p.y - p.vy * 0.028);
      ctx.stroke();
    }
    ctx.restore();

    // Floating damage & KO popups
    for (const pop of this.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = pop.big ? '900 32px Impact, "Arial Black", sans-serif' : '900 22px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#120814';
      ctx.strokeText(pop.text, pop.x - cameraX, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x - cameraX, pop.y);
      ctx.restore();
    }
  }

  /** Apply post-process RGB chromatic aberration flash on Zero Fear activation. */
  renderScreenPostFX(ctx, mainCanvas) {
    const w = mainCanvas.width;
    const h = mainCanvas.height;

    if (this.chromaTimer > 0) {
      const intensity = this.chromaTimer / this.chromaDuration;
      const shift = Math.round(12 * intensity);
      if (shift > 0) {
        if (this._chromaCanvas.width !== w || this._chromaCanvas.height !== h) {
          this._chromaCanvas.width = w;
          this._chromaCanvas.height = h;
        }
        try {
          this._chromaCtx.clearRect(0, 0, w, h);
          this._chromaCtx.drawImage(mainCanvas, 0, 0);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.28 * intensity;
          ctx.drawImage(this._chromaCanvas, -shift, 0);
          ctx.drawImage(this._chromaCanvas, shift, 0);
          ctx.restore();
        } catch {
          // Graceful no-op if canvas is tainted on file://
        }
      }
    }

    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }
}
