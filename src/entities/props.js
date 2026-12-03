/**
 * RUCKUS THE HONEY BADGER — Interactive Street Props, Weapon Pickups & Animated Hydrant Geysers
 */

import { pickQuip } from '../core/quips.js';

const PICKUP_TYPES = new Set(['honey_jar', 'lead_pipe', 'steel_bat']);

export class StreetProp {
  constructor(sheet, type, x, y) {
    this.sheet = sheet;
    this.type = type; // 'hydrant' | 'trash_can' | 'crate' | 'honey_jar' | 'lead_pipe' | 'steel_bat'
    this.x = x;
    this.y = y;
    this.hp = PICKUP_TYPES.has(type) ? 1 : (type === 'hydrant' ? 28 : 24);
    this.smashed = false;
    this.collected = false;
    this.flashTimer = 0;
    this.geyserTimer = 0;
    this.geyserDamageTick = 0;
    this.bobTime = Math.random() * Math.PI * 2;
  }

  get isPickup() {
    return PICKUP_TYPES.has(this.type);
  }

  get alive() {
    if (this.isPickup) return !this.collected;
    if (this.type === 'hydrant') return true;
    return !this.smashed;
  }

  takeHit(dmg, vfx, audio, spawnPickup) {
    if (this.isPickup || this.smashed) return false;
    this.hp -= dmg;
    this.flashTimer = 0.12;
    vfx.spawnImpact(this.x, this.y - 45, false);
    audio?.playHit(false);

    if (this.hp <= 0) {
      this.smashed = true;
      vfx.spawnShockwave(this.x, this.y - 25, 0.65);
      vfx.triggerCameraImpulse(0, -1, 10);

      if (this.type === 'hydrant') {
        this.geyserTimer = 14.0;
        vfx.spawnDamageNumber(this.x, this.y - 120, 'GUSHER!', '#66e8ff', true);
        audio?.playHydrant();
      } else {
        if (spawnPickup) {
          const r = Math.random();
          if (r < 0.55) spawnPickup(this.x, this.y, 'honey_jar');
          else if (r < 0.78) spawnPickup(this.x, this.y, 'lead_pipe');
          else if (r < 0.94) spawnPickup(this.x, this.y, 'steel_bat');
        }
        audio?.playKO(false);
      }
    }
    return true;
  }

  update(dt, player, enemies, vfx, audio) {
    this.bobTime += dt;
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);

    if (this.isPickup && !this.collected) {
      if (Math.abs(player.x - this.x) < 52 && Math.abs(player.y - this.y) < 42) {
        this.collected = true;
        if (this.type === 'honey_jar') {
          player.heal(34);
          player.addRage(18);
          vfx.spawnShockwave(this.x, this.y - 24, 0.55);
          vfx.spawnDamageNumber(this.x, this.y - 110, '+34 HP', '#ffda47', true);
          vfx.spawnSpeechBubble(player, pickQuip('honey_pickup'), { force: true });
        } else if (this.type === 'lead_pipe') {
          player.equipWeapon('lead_pipe');
          vfx.spawnShockwave(this.x, this.y - 24, 0.62);
          vfx.spawnDamageNumber(this.x, this.y - 115, 'LEAD PIPE!', '#8be9fd', true);
          vfx.spawnSpeechBubble(player, pickQuip('pipe_pickup'), { force: true });
        } else if (this.type === 'steel_bat') {
          player.equipWeapon('steel_bat');
          vfx.spawnShockwave(this.x, this.y - 24, 0.68);
          vfx.spawnDamageNumber(this.x, this.y - 115, 'STEEL BAT!', '#ffd166', true);
          vfx.spawnSpeechBubble(player, pickQuip('bat_pickup'), { force: true });
        }
        audio?.playPickup();
      }
    }

    if (this.type === 'hydrant' && this.smashed && this.geyserTimer > 0) {
      this.geyserTimer = Math.max(0, this.geyserTimer - dt);
      if (Math.random() < 0.55) {
        vfx.spawnWaterMist(this.x, this.y);
      }
      this.geyserDamageTick -= dt;
      if (this.geyserDamageTick <= 0) {
        for (const e of enemies) {
          if (e.state !== 'dead' && Math.abs(e.x - this.x) < 46 && Math.abs(e.y - this.y) < 34) {
            e.takeHit(8, e.x >= this.x ? 1 : -1, 120, 260, false, vfx, audio);
            this.geyserDamageTick = 0.55;
            break;
          }
        }
      }
    }
  }

  render(ctx, cameraX, envRenderer) {
    const sx = this.x - cameraX;

    if (this.isPickup) {
      envRenderer.renderGroundShadow(ctx, sx, this.y, 28, 0);
      const hover = Math.sin(this.bobTime * 5) * 6;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowCol = this.type === 'honey_jar'
        ? 'rgba(255, 200, 60, 0.42)'
        : (this.type === 'steel_bat' ? 'rgba(255, 76, 118, 0.42)' : 'rgba(90, 224, 255, 0.42)');
      const g = ctx.createRadialGradient(sx, this.y - 34 + hover, 4, sx, this.y - 34 + hover, 48);
      g.addColorStop(0, glowCol);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, this.y - 34 + hover, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const scale = this.type === 'honey_jar' ? 0.30 : 0.38;
      this.sheet.drawFrame(ctx, this.type, sx, this.y - 8 + hover, { scale });
      return;
    }

    if (this.type === 'hydrant') {
      envRenderer.renderGroundShadow(ctx, sx, this.y, 32, 0);
      const frame = this.smashed ? 'hydrant_broken' : 'hydrant_intact';
      this.sheet.drawFrame(ctx, frame, sx, this.y, {
        scale: this.smashed ? 0.34 : 0.42,
        flashWhite: this.flashTimer > 0,
      });

      if (this.smashed && this.geyserTimer > 0) {
        const stretchY = 0.88 + 0.14 * Math.sin(this.bobTime * 28);
        const stretchX = 0.58 + 0.08 * Math.cos(this.bobTime * 22);
        const fade = Math.min(1, this.geyserTimer / 1.5);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        this.sheet.drawFrame(ctx, 'water_geyser', sx, this.y - 36, {
          scaleX: stretchX,
          scaleY: stretchY,
          alpha: 0.85 * fade,
          flipX: Math.floor(this.bobTime * 14) % 2 === 0,
        });
        ctx.restore();
      }
      return;
    }

    if (this.type === 'trash_can' || this.type === 'crate') {
      envRenderer.renderGroundShadow(ctx, sx, this.y, 38, 0);
      this.sheet.drawFrame(ctx, this.type, sx, this.y, {
        scale: this.type === 'crate' ? 0.44 : 0.46,
        flashWhite: this.flashTimer > 0,
      });
    }
  }
}
