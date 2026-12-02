/**
 * RUCKUS THE HONEY BADGER — Main Arcade Game Engine
 * Commercial-grade 2D raster sprite atlas + 5-layer parallax + 2.5D Y-lane depth sorting.
 */
import { SpriteSheetLoader } from './render/atlas_loader.js';
import { EnvironmentRenderer } from './render/environment_renderer.js';
import { VFXManager } from './render/vfx.js';
import { UIRenderer } from './render/ui.js';
import { ArcadeAudio } from './core/audio.js';
import { InputManager } from './core/input.js';
import { Player } from './entities/player.js';
import { Enemy } from './entities/enemies.js';
import { StreetProp } from './entities/props.js';
import { LEVELS } from './levels/level_data.js';

const VIEW_W = 1280;
const VIEW_H = 720;

class RuckusGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d');

    this.loader = new SpriteSheetLoader();
    this.env = new EnvironmentRenderer(this.loader);
    this.vfx = new VFXManager(this.loader);
    this.ui = new UIRenderer(this.loader);
    this.audio = new ArcadeAudio();
    this.input = new InputManager();

    this.mode = 'loading'; // loading | title | playing | stage_clear | victory | gameover
    this.levelIndex = 0;
    this.waveIndex = 0;
    this.waveActive = false;
    this.cameraX = 0;
    this.cameraLocked = false;
    this.lockCamX = 0;
    this.stageBannerTimer = 0;
    this.stageClearTimer = 0;

    this.player = null;
    this.enemies = [];
    this.props = [];
    this.projectiles = [];

    this._lastTime = 0;
    this._bindCanvasControls();
  }

  _bindCanvasControls() {
    this.canvas.addEventListener('pointerdown', () => {
      this.audio.unlock();
      if (this.mode === 'title') {
        this.startNewGame(0);
      } else if (this.mode === 'victory' || this.mode === 'gameover') {
        this.startNewGame(0);
      }
    });

    const btnMute = document.getElementById('btn-mute');
    if (btnMute) {
      btnMute.addEventListener('click', () => {
        this.audio.muted = !this.audio.muted;
        btnMute.textContent = this.audio.muted ? 'SFX: OFF' : 'SFX: ON';
      });
    }

    const btnStage1 = document.getElementById('btn-stage1');
    const btnStage2 = document.getElementById('btn-stage2');
    if (btnStage1) btnStage1.addEventListener('click', () => { this.audio.unlock(); this.startNewGame(0); });
    if (btnStage2) btnStage2.addEventListener('click', () => { this.audio.unlock(); this.startNewGame(1); });
  }

  async init() {
    await Promise.all([
      this.loader.loadAtlas('ruckus', './assets/sprites/ruckus/ruckus_master.png', './assets/sprites/ruckus/ruckus_master.json'),
      this.loader.loadAtlas('enemies', './assets/sprites/enemies/enemies_master.png', './assets/sprites/enemies/enemies_master.json'),
      this.loader.loadAtlas('props_vfx', './assets/sprites/props/props_vfx_master.png', './assets/sprites/props/props_vfx_master.json'),
      this.ui.loadPortraits(),
      this.env.loadLevel('level1'),
    ]);

    await this.setupLevel(0, true);
    this.mode = 'title';
    this._lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  async startNewGame(startLevel = 0) {
    await this.setupLevel(startLevel, true);
    this.mode = 'playing';
  }

  async setupLevel(levelIdx, resetPlayer = false) {
    this.levelIndex = levelIdx;
    const lvl = LEVELS[levelIdx];
    await this.env.loadLevel(lvl.key);

    const ruckusSheet = this.loader.getSheet('ruckus');
    const propsSheet = this.loader.getSheet('props_vfx');

    if (resetPlayer || !this.player) {
      this.player = new Player(ruckusSheet, 210, 560);
    } else {
      this.player.x = 210;
      this.player.y = 560;
      this.player.z = 0;
      this.player.facing = 1;
      this.player.state = 'idle';
      this.player.heal(45);
    }

    this.enemies = [];
    this.projectiles = [];
    this.props = lvl.props.map((p) => new StreetProp(propsSheet, p.type, p.x, p.y));

    this.waveIndex = 0;
    this.waveActive = false;
    this.cameraX = 0;
    this.cameraLocked = false;
    this.lockCamX = 0;
    this.stageBannerTimer = 2.6;
    this.stageClearTimer = 0;
  }

  _spawnWave(wave) {
    const enemiesSheet = this.loader.getSheet('enemies');
    this.waveActive = true;
    this.cameraLocked = true;
    this.lockCamX = wave.lockX;

    for (const sp of wave.spawns) {
      const ex = wave.lockX + sp.offsetX;
      this.enemies.push(new Enemy(enemiesSheet, sp.type, ex, sp.y));
    }

    if (wave.bossWave) {
      this.vfx.triggerCameraImpulse(0, -1, 14);
      this.audio.playZeroFear();
    }
  }

  _resolveCombat() {
    const box = this.player.getActiveAttackBox();
    if (!box) return;

    const propsSheet = this.loader.getSheet('props_vfx');
    const spawnPickup = (x, y) => {
      this.props.push(new StreetProp(propsSheet, 'honey_jar', x, y));
    };

    // Hit enemies
    for (const e of this.enemies) {
      if (e.state === 'dead' || this.player.hitTargets.has(e)) continue;
      if (e.x >= box.x0 - 30 && e.x <= box.x1 + 30 && Math.abs(e.y - box.y) <= box.depth) {
        this.player.hitTargets.add(e);
        const knockDir = e.x >= this.player.x ? 1 : -1;
        if (e.takeHit(box.dmg, knockDir, box.knockX, box.launchZ, box.heavy, this.vfx, this.audio)) {
          this.player.registerHit(box.dmg, this.vfx);
          this.player.addRage(box.rage);
          if (e.hp <= 0) {
            this.player.score += e.score;
          }
        }
      }
    }

    // Hit destructible street props
    for (const prop of this.props) {
      if (prop.type === 'honey_jar' || prop.smashed || this.player.hitTargets.has(prop)) continue;
      if (prop.x >= box.x0 - 24 && prop.x <= box.x1 + 24 && Math.abs(prop.y - box.y) <= box.depth + 10) {
        this.player.hitTargets.add(prop);
        prop.takeHit(box.dmg, this.vfx, this.audio, spawnPickup);
      }
    }
  }

  _update(dt) {
    this.env.update(dt);

    if (this.mode === 'title' || this.mode === 'victory' || this.mode === 'gameover') {
      if (this.player) this.player.anim.update(dt);
      if (this.input.consume('start')) {
        this.audio.unlock();
        this.startNewGame(0);
      }
      this.input.clearPressed();
      return;
    }

    // Hit-stop freeze frames (50ms on heavy impacts)
    if (this.vfx.stepHitStop(dt)) {
      return;
    }

    if (this.stageBannerTimer > 0) {
      this.stageBannerTimer = Math.max(0, this.stageBannerTimer - dt);
    }

    const lvl = LEVELS[this.levelIndex];

    // Stage clear transition to Level 2 or Victory
    if (this.mode === 'stage_clear') {
      this.player.state = 'victory';
      this.player.update(dt, this.input, { minX: 40, maxX: lvl.length - 40 }, this.vfx, this.audio);
      this.vfx.update(dt);
      this.stageClearTimer -= dt;
      if (this.stageClearTimer <= 0) {
        if (this.levelIndex + 1 < LEVELS.length) {
          this.mode = 'playing';
          this.setupLevel(this.levelIndex + 1, false);
        } else {
          this.mode = 'victory';
        }
      }
      return;
    }

    // Camera follow / wave arena lock
    const minX = this.cameraLocked ? this.lockCamX + 48 : 48;
    const maxX = this.cameraLocked ? this.lockCamX + VIEW_W - 48 : lvl.length - 60;

    this.player.update(dt, this.input, { minX, maxX }, this.vfx, this.audio);

    if (this.player.hp <= 0) {
      this.mode = 'gameover';
      this.audio.playKO(true);
      return;
    }

    // Smooth camera tracking
    const targetCamX = this.cameraLocked
      ? this.lockCamX
      : Math.max(0, Math.min(lvl.length - VIEW_W, this.player.x - VIEW_W * 0.36));
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 6.5);

    // Trigger next wave when Ruckus advances past triggerX
    if (!this.waveActive && this.waveIndex < lvl.waves.length) {
      const nextWave = lvl.waves[this.waveIndex];
      if (this.player.x >= nextWave.triggerX) {
        this._spawnWave(nextWave);
      }
    }

    // Resolve Ruckus melee hitboxes
    this._resolveCombat();

    // Update enemies
    const arenaBounds = { minX: this.cameraX + 32, maxX: this.cameraX + VIEW_W - 32 };
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(dt, this.player, this.projectiles, arenaBounds, this.vfx, this.audio);
      if (!e.alive) this.enemies.splice(i, 1);
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.update(dt, this.player, this.vfx, this.audio);
      if (!pr.alive) this.projectiles.splice(i, 1);
    }

    // Update props & hydrants
    for (let i = this.props.length - 1; i >= 0; i--) {
      const prop = this.props[i];
      prop.update(dt, this.player, this.enemies, this.vfx, this.audio);
      if (!prop.alive) this.props.splice(i, 1);
    }

    // Check wave completion
    if (this.waveActive && this.enemies.every((e) => e.state === 'dead')) {
      this.waveActive = false;
      this.cameraLocked = false;
      this.waveIndex++;

      if (this.waveIndex >= lvl.waves.length) {
        this.mode = 'stage_clear';
        this.stageClearTimer = 2.4;
        this.vfx.spawnDamageNumber(this.player.x, this.player.y - 165, 'STAGE CLEAR!', '#ffe566', true);
      }
    }

    const activeBoss = this.enemies.find((e) => e.isBoss && e.state !== 'dead') || null;
    this.vfx.update(dt);
    this.ui.update(dt, this.player, activeBoss);
    this.input.clearPressed();
  }

  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    const camX = this.cameraX + this.vfx.camOffsetX;
    const camY = this.vfx.camOffsetY;

    ctx.save();
    ctx.translate(0, Math.round(camY));

    // Layers 1-4: Sky, Far Skyline, Midground Buildings, Street Playfield + Additive Light Pools
    this.env.renderBackground(ctx, camX, VIEW_W, VIEW_H);

    // 2.5D Y-lane depth-sorted render list (props + enemies + Ruckus + projectiles)
    const drawList = [];
    for (const p of this.props) drawList.push({ y: p.y, draw: () => p.render(ctx, camX, this.env) });
    for (const e of this.enemies) drawList.push({ y: e.y, draw: () => e.render(ctx, camX, this.env) });
    if (this.player) drawList.push({ y: this.player.y, draw: () => this.player.render(ctx, camX, this.env) });
    for (const pr of this.projectiles) drawList.push({ y: pr.y + 4, draw: () => pr.render(ctx, camX) });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // World-space raster anime VFX overlays
    this.vfx.renderWorld(ctx, camX);

    // Layer 5: Foreground Silhouetted Occluders
    this.env.renderForeground(ctx, camX, VIEW_W, VIEW_H);

    ctx.restore();

    // Screen-space Zero Fear RGB Chromatic Aberration + Flash Post-FX
    this.vfx.renderScreenPostFX(ctx, this.canvas);

    // HUD or Title/Victory/Game Over Overlays
    const lvl = LEVELS[this.levelIndex];
    const activeBoss = this.enemies.find((e) => e.isBoss && e.state !== 'dead') || null;
    const canAdvance = this.mode === 'playing' && !this.waveActive && this.waveIndex < lvl.waves.length;

    if (this.mode === 'playing' || this.mode === 'stage_clear') {
      this.ui.renderHUD(ctx, VIEW_W, VIEW_H, {
        player: this.player,
        boss: activeBoss,
        levelInfo: lvl,
        waveIndex: this.waveIndex,
        totalWaves: lvl.waves.length,
        canAdvance,
        stageBannerTimer: this.stageBannerTimer,
      });
    } else if (this.mode === 'title' || this.mode === 'victory' || this.mode === 'gameover') {
      this.ui.renderOverlay(ctx, VIEW_W, VIEW_H, this.mode, this.player);
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this._lastTime) / 1000);
    this._lastTime = now;
    this._update(dt);
    this._render();
    requestAnimationFrame((t) => this._loop(t));
  }
}

const canvas = document.getElementById('game-canvas');
const game = new RuckusGame(canvas);
window.__RUCKUS_GAME__ = game;
game.init();
