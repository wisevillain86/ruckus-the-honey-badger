/**
 * RUCKUS THE HONEY BADGER — 5-Layer Parallax & Additive Lighting Engine
 * Layers:
 *   1. sky (0.06x parallax)
 *   2. far_skyline (0.22x parallax) + atmospheric DoF haze
 *   3. midground_buildings (0.55x parallax)
 *   4. street_playfield (1.0x parallax) + dynamic lamp/neon additive light pools
 *   5. foreground_occluders (1.24x parallax) drawn in front of all fighters
 */

export class EnvironmentRenderer {
  constructor(loader) {
    this.loader = loader;
    this.levelKey = 'level1';
    this.layers = {};
    this.time = 0;

    // Level-specific lighting & atmosphere presets
    this.presets = {
      level1: {
        hazeColor: 'rgba(64, 24, 78, 0.34)',
        lampColor: 'rgba(255, 178, 72, 0.24)',
        neonA: 'rgba(255, 58, 148, 0.20)',
        neonB: 'rgba(52, 224, 255, 0.18)',
        gradeTint: 'rgba(255, 95, 125, 0.04)',
      },
      level2: {
        hazeColor: 'rgba(14, 52, 72, 0.38)',
        lampColor: 'rgba(72, 232, 255, 0.24)',
        neonA: 'rgba(255, 48, 88, 0.22)',
        neonB: 'rgba(40, 240, 220, 0.20)',
        gradeTint: 'rgba(20, 180, 220, 0.05)',
      },
      level3: {
        hazeColor: 'rgba(92, 18, 56, 0.40)',
        lampColor: 'rgba(255, 210, 88, 0.26)',
        neonA: 'rgba(255, 42, 96, 0.24)',
        neonB: 'rgba(255, 194, 54, 0.22)',
        gradeTint: 'rgba(255, 65, 110, 0.06)',
      },
    };
  }

  async loadLevel(levelKey) {
    this.levelKey = levelKey;
    const base = `./assets/environments/${levelKey}`;
    const [sky, far, mid, street, fg] = await Promise.all([
      this.loader.loadImage(`${base}/sky.png`),
      this.loader.loadImage(`${base}/far_skyline.png`),
      this.loader.loadImage(`${base}/midground_buildings.png`),
      this.loader.loadImage(`${base}/street_playfield.png`),
      this.loader.loadImage(`${base}/foreground_occluders.png`),
    ]);
    this.layers = { sky, far, mid, street, fg };
  }

  update(dt) {
    this.time += dt;
  }

  /** Draw tiled horizontal parallax PNG layer seamlessly across viewport width. */
  _drawTiled(ctx, img, cameraX, factor, y, targetH, viewW) {
    if (!img || !img.width) return;
    const drawH = targetH ?? img.height;
    const scale = drawH / img.height;
    const tileW = Math.max(1, Math.round(img.width * scale));
    let offset = -((cameraX * factor) % tileW);
    if (offset > 0) offset -= tileW;

    for (let x = offset; x < viewW; x += tileW) {
      ctx.drawImage(img, 0, 0, img.width, img.height, Math.floor(x), Math.floor(y), tileW + 1, Math.ceil(drawH));
    }
  }

  /** Render layers 1 through 4 (everything behind Y-sorted fighters & props). */
  renderBackground(ctx, cameraX, viewW, viewH) {
    const preset = this.presets[this.levelKey] || this.presets.level1;

    // Layer 1: Sky
    this._drawTiled(ctx, this.layers.sky, cameraX, 0.05, 0, 400, viewW);

    // Layer 2: Far Skyline
    this._drawTiled(ctx, this.layers.far, cameraX, 0.22, 18, 410, viewW);

    // Depth-of-field atmospheric haze between far skyline and midground buildings
    const hazeGrad = ctx.createLinearGradient(0, 120, 0, 440);
    hazeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    hazeGrad.addColorStop(0.65, preset.hazeColor);
    hazeGrad.addColorStop(1, 'rgba(12, 8, 22, 0.55)');
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, 120, viewW, 330);

    // Layer 3: Midground Buildings
    this._drawTiled(ctx, this.layers.mid, cameraX, 0.55, 22, 430, viewW);

    // Layer 4: Walkable 2.5D Street Playfield (sidewalk + curb + asphalt)
    this._drawTiled(ctx, this.layers.street, cameraX, 1.0, 385, viewH - 385, viewW);

    // Warm additive streetlamp & neon light pools on sidewalk/asphalt
    this._renderAdditiveLightPools(ctx, cameraX, viewW, preset);
  }

  _renderAdditiveLightPools(ctx, cameraX, viewW, preset) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const spacing = 420;
    const firstIdx = Math.floor((cameraX - 200) / spacing);
    const lastIdx = Math.ceil((cameraX + viewW + 200) / spacing);

    for (let i = firstIdx; i <= lastIdx; i++) {
      const worldX = i * spacing + 180;
      const sx = worldX - cameraX;
      const pulse = 0.88 + 0.12 * Math.sin(this.time * 2.4 + i * 1.7);

      // Warm streetlamp ground cone on sidewalk/curb
      const grad = ctx.createRadialGradient(sx, 495, 10, sx, 515, 190);
      grad.addColorStop(0, preset.lampColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = pulse;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(sx, 515, 190, 56, 0, 0, Math.PI * 2);
      ctx.fill();

      // Alternating neon shop spill reflections on wet asphalt
      const neonX = sx + 210;
      const neonCol = i % 2 === 0 ? preset.neonA : preset.neonB;
      const nGrad = ctx.createRadialGradient(neonX, 605, 8, neonX, 605, 160);
      nGrad.addColorStop(0, neonCol);
      nGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.78 + 0.22 * Math.sin(this.time * 3.8 + i);
      ctx.fillStyle = nGrad;
      ctx.beginPath();
      ctx.ellipse(neonX, 605, 165, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /** Draw dynamic soft elliptical ground shadow beneath any fighter or prop. */
  renderGroundShadow(ctx, screenX, groundY, radiusX = 48, heightZ = 0) {
    const heightFactor = Math.max(0.42, 1 - heightZ / 260);
    const rx = radiusX * heightFactor;
    const ry = Math.max(8, rx * 0.27);
    ctx.save();
    ctx.fillStyle = `rgba(6, 4, 14, ${(0.52 * heightFactor).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(screenX), Math.round(groundY - 4), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Render Layer 5: Foreground silhouetted occluders + subtle cinematic vignette. */
  renderForeground(ctx, cameraX, viewW, viewH) {
    ctx.save();
    ctx.globalAlpha = 0.88;
    this._drawTiled(ctx, this.layers.fg, cameraX, 1.24, 0, viewH, viewW);
    ctx.restore();

    // Subtle cinematic edge vignette
    const vig = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewH * 0.38, viewW * 0.5, viewH * 0.5, viewW * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4, 2, 12, 0.36)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}
