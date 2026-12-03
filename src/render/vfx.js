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
    this.lightningArcs = [];
    this.afterimages = [];
    this.bulletTimeActive = false;
    this.speechBubble = null; // Active comic-book speech bubble following Ruckus
    this._bubbleCooldown = 0;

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

  spawnLightningArc(x1, y1, x2, y2) {
    const segs = 6;
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 28,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 28,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightningArcs.push({ pts, life: 0.22, maxLife: 0.22 });
  }

  spawnAfterimage(sheet, frame, x, y, scale, flipX, tintColor = '#ff2048') {
    if (!sheet || !frame) return;
    this.afterimages.push({ sheet, frame, x, y, scale, flipX, tintColor, life: 0.28, maxLife: 0.28 });
  }

  spawnFlameSpark(x, y) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 34,
      y: y - 40 - Math.random() * 65,
      vx: (Math.random() - 0.5) * 45,
      vy: -95 - Math.random() * 85,
      life: 0.34,
      maxLife: 0.34,
      color: Math.random() > 0.4 ? '#ff7b24' : '#ffe45e',
      size: 4 + Math.random() * 3,
    });
  }

  /** Show a stylized 90s comic-book speech bubble anchored above Ruckus. */
  spawnSpeechBubble(target, text, opts = {}) {
    if (!target || !text) return;
    const force = Boolean(opts.force);
    if (!force && this._bubbleCooldown > 0) return;
    const duration = opts.duration ?? (opts.shout ? 2.1 : 2.3);
    this.speechBubble = {
      target,
      text: String(text).toUpperCase(),
      shout: Boolean(opts.shout),
      life: duration,
      maxLife: duration,
      age: 0,
    };
    this._bubbleCooldown = opts.cooldown ?? 2.6;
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

    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life -= dt;
      if (this.lightningArcs[i].life <= 0) this.lightningArcs.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    if (this._bubbleCooldown > 0) this._bubbleCooldown = Math.max(0, this._bubbleCooldown - dt);
    if (this.speechBubble) {
      this.speechBubble.age += dt;
      this.speechBubble.life -= dt;
      if (this.speechBubble.life <= 0) this.speechBubble = null;
    }
  }

  renderWorld(ctx, cameraX) {
    const propsSheet = this.loader.getSheet('props_vfx');

    // Glowing Crimson Shadow Clone Afterimages
    for (const img of this.afterimages) {
      const alpha = (img.life / img.maxLife) * 0.58;
      img.sheet.drawFrame(ctx, img.frame, img.x - cameraX, img.y, {
        scale: img.scale,
        flipX: img.flipX,
        alpha,
        tintColor: img.tintColor,
        tintAlpha: 0.72,
      });
    }

    // Jagged High-Voltage Chain Lightning Bolts
    if (this.lightningArcs.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const arc of this.lightningArcs) {
        const a = arc.life / arc.maxLife;
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#48e8ff';
        ctx.lineWidth = 7;
        ctx.beginPath();
        arc.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x - cameraX, p.y) : ctx.lineTo(p.x - cameraX, p.y)));
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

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

    // Comic-Book Speech Bubble floating above Ruckus
    if (this.speechBubble) {
      this._renderSpeechBubble(ctx, cameraX, this.speechBubble);
    }
  }

  _renderSpeechBubble(ctx, cameraX, b) {
    const t = b.target;
    const rawX = t.x - cameraX + (t.facing >= 0 ? 22 : -22);
    const anchorY = t.y - (t.z || 0) - 188;

    // Bouncy comic pop-in + clean fade-out
    const popScale = b.age < 0.14 ? 0.55 + (b.age / 0.14) * 0.55 : (b.age < 0.22 ? 1.1 - ((b.age - 0.14) / 0.08) * 0.1 : 1.0);
    const alpha = Math.min(1, b.life / 0.28);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = b.shout ? '900 18px "Comic Sans MS", Impact, "Arial Black", sans-serif' : '900 15px "Comic Sans MS", "Trebuchet MS", Arial, sans-serif';
    const textW = ctx.measureText(b.text).width;
    const padX = b.shout ? 22 : 16;
    const boxW = Math.max(116, Math.min(340, textW + padX * 2));
    const boxH = b.shout ? 44 : 38;

    // Keep speech bubble safely inside 1280px viewport
    const cx = Math.max(boxW / 2 + 16, Math.min(1280 - boxW / 2 - 16, rawX));
    const cy = Math.max(96, anchorY);

    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.scale(popScale, popScale);
    if (b.shout) ctx.rotate(-0.035);

    const hw = boxW / 2;
    const hh = boxH / 2;

    if (b.shout) {
      // Spiky crimson-gold comic shout starburst bubble
      const spikes = 16;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i / (spikes * 2)) * Math.PI * 2;
        const rx = i % 2 === 0 ? hw + 13 : hw - 3;
        const ry = i % 2 === 0 ? hh + 12 : hh - 2;
        const px = Math.cos(ang) * rx;
        const py = Math.sin(ang) * ry;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      // Hard comic drop shadow
      ctx.fillStyle = '#0c0512';
      ctx.save();
      ctx.translate(4, 4);
      ctx.fill();
      ctx.restore();

      const grad = ctx.createLinearGradient(0, -hh, 0, hh);
      grad.addColorStop(0, '#fff176');
      grad.addColorStop(1, '#ff5252');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#100614';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#100614';
      ctx.strokeText(b.text, 0, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(b.text, 0, 1);
    } else {
      // Classic 90s rounded comic speech bubble with ink outline, hard shadow & pointed tail
      const r = 14;
      const tailDir = t.facing >= 0 ? -1 : 1;

      const drawPath = (ox, oy) => {
        ctx.beginPath();
        ctx.moveTo(-hw + r + ox, -hh + oy);
        ctx.lineTo(hw - r + ox, -hh + oy);
        ctx.quadraticCurveTo(hw + ox, -hh + oy, hw + ox, -hh + r + oy);
        ctx.lineTo(hw + ox, hh - r + oy);
        ctx.quadraticCurveTo(hw + ox, hh + oy, hw - r + ox, hh + oy);
        // Pointed comic tail pointing toward Ruckus's head
        ctx.lineTo(tailDir * 6 + 10 + ox, hh + oy);
        ctx.lineTo(tailDir * 18 + ox, hh + 16 + oy);
        ctx.lineTo(tailDir * 6 - 6 + ox, hh + oy);
        ctx.lineTo(-hw + r + ox, hh + oy);
        ctx.quadraticCurveTo(-hw + ox, hh + oy, -hw + ox, hh - r + oy);
        ctx.lineTo(-hw + ox, -hh + r + oy);
        ctx.quadraticCurveTo(-hw + ox, -hh + oy, -hw + r + ox, -hh + oy);
        ctx.closePath();
      };

      // Hard ink offset shadow
      drawPath(4, 4);
      ctx.fillStyle = 'rgba(10, 4, 18, 0.88)';
      ctx.fill();

      // Warm comic paper cream-white fill
      drawPath(0, 0);
      ctx.fillStyle = '#fffdf2';
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#120818';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#120818';
      ctx.fillText(b.text, 0, 1);
    }

    ctx.restore();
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

    if (this.bulletTimeActive) {
      ctx.save();
      const btGrad = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.65);
      btGrad.addColorStop(0, 'rgba(30, 10, 60, 0)');
      btGrad.addColorStop(1, 'rgba(130, 20, 255, 0.30)');
      ctx.fillStyle = btGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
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
