/**
 * RUCKUS THE HONEY BADGER — Player Entity (18-State Raster Atlas Fighter)
 */
import { Animator } from '../render/atlas_loader.js';

export const LANE_MIN_Y = 455;
export const LANE_MAX_Y = 668;

const ATTACK_DATA = {
  jab:         { dur: 0.20, activeStart: 0.05, activeEnd: 0.14, reach: 112, depth: 44, dmg: 14, knockX: 90,  heavy: false, rage: 8 },
  cross:       { dur: 0.24, activeStart: 0.07, activeEnd: 0.16, reach: 124, depth: 48, dmg: 20, knockX: 145, heavy: false, rage: 10 },
  uppercut:    { dur: 0.34, activeStart: 0.09, activeEnd: 0.22, reach: 120, depth: 52, dmg: 30, knockX: 190, heavy: true,  rage: 14, launchZ: 280 },
  kick:        { dur: 0.32, activeStart: 0.09, activeEnd: 0.22, reach: 136, depth: 50, dmg: 26, knockX: 250, heavy: true,  rage: 12 },
  air_kick:    { dur: 0.32, activeStart: 0.04, activeEnd: 0.28, reach: 124, depth: 50, dmg: 24, knockX: 210, heavy: true,  rage: 12 },
  dash_tackle: { dur: 0.34, activeStart: 0.05, activeEnd: 0.26, reach: 128, depth: 56, dmg: 28, knockX: 280, heavy: true,  rage: 14 },
  zero_fear:   { dur: 0.48, activeStart: 0.10, activeEnd: 0.34, reach: 210, depth: 95, dmg: 42, knockX: 340, heavy: true,  rage: 0,  launchZ: 320 },
};

export class Player {
  constructor(sheet, x = 220, y = 560) {
    this.sheet = sheet;
    this.anim = new Animator(sheet, 'idle');

    this.x = x;
    this.y = y;
    this.z = 0; // Height above ground
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.facing = 1; // 1 = right, -1 = left

    this.maxHp = 100;
    this.hp = 100;
    this.rage = 35; // 0..100 Zero Fear meter
    this.overdriveTimer = 0;

    this.scale = 0.78;
    this.state = 'idle'; // idle | walk | jump | attack | guard | hurt | victory
    this.attackType = null;
    this.attackTimer = 0;
    this.comboStep = 0;
    this.comboWindow = 0;
    this.hitTargets = new Set();

    this.hurtTimer = 0;
    this.invulnTimer = 0;
    this.flashTimer = 0;
    this.snarlTimer = 0;

    this.comboCount = 0;
    this.comboDecay = 0;
    this.score = 0;
    this.weapon = null; // { type: 'lead_pipe'|'steel_bat', name, uses, maxUses, bonusDmg, bonusReach }
  }

  equipWeapon(type) {
    if (type === 'lead_pipe') {
      this.weapon = {
        type,
        prefix: 'pipe',
        name: 'LEAD PIPE',
        perk: 'IRON CRACK',
        uses: 12,
        maxUses: 12,
        bonusDmg: 14,
        bonusReach: 38,
        bonusKnock: 45,
        bonusRage: 6,
      };
    } else if (type === 'steel_bat') {
      this.weapon = {
        type,
        prefix: 'bat',
        name: 'STEEL BAT',
        perk: 'HOME-RUN',
        uses: 14,
        maxUses: 14,
        bonusDmg: 18,
        bonusReach: 50,
        bonusKnock: 130,
        bonusRage: 4,
      };
    }
  }

  consumeWeaponUse(vfx) {
    if (!this.weapon) return;
    this.weapon.uses--;
    if (this.weapon.uses <= 0) {
      vfx?.spawnDamageNumber(this.x, this.y - 150, `${this.weapon.name} BROKE!`, '#ff9944', false);
      this.weapon = null;
    }
  }

  get isOverdrive() {
    return this.overdriveTimer > 0;
  }

  get portraitState() {
    if (this.isOverdrive) return 'overdrive';
    if (this.hurtTimer > 0 || this.hp <= 25) return 'hurt';
    if (this.state === 'attack' || this.snarlTimer > 0 || this.comboCount >= 4) return 'snarl';
    return 'smirk';
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  addRage(amount) {
    if (!this.isOverdrive) {
      this.rage = Math.min(100, this.rage + amount);
    }
  }

  registerHit(dmg, vfx) {
    this.comboCount++;
    this.comboDecay = 2.6;
    this.snarlTimer = 0.6;
    this.score += dmg * 10 * Math.min(5, 1 + Math.floor(this.comboCount / 3));
    if (vfx && this.comboCount > 0 && this.comboCount % 5 === 0) {
      vfx.spawnDamageNumber(this.x, this.y - this.z - 165, `${this.comboCount} HIT!`, '#ff4d6d', true);
    }
  }

  takeDamage(amount, fromX, vfx, audio) {
    if (this.invulnTimer > 0 || this.state === 'victory') return false;

    const isGuarding = this.state === 'guard' && ((fromX >= this.x && this.facing === 1) || (fromX <= this.x && this.facing === -1));
    const finalDmg = isGuarding ? Math.max(2, Math.round(amount * 0.25)) : (this.isOverdrive ? Math.round(amount * 0.65) : amount);

    this.hp = Math.max(0, this.hp - finalDmg);
    this.addRage(isGuarding ? 6 : 14);
    this.flashTimer = 0.14;
    this.invulnTimer = isGuarding ? 0.25 : 0.55;

    if (!isGuarding) {
      this.state = 'hurt';
      this.attackType = null;
      this.hurtTimer = 0.28;
      this.vx = (this.x < fromX ? -1 : 1) * 180;
      this.anim.play('hurt', true);
      this.comboCount = 0;
      vfx.triggerHitStop(40);
      vfx.triggerCameraImpulse(this.x < fromX ? -1 : 1, 0.2, 12);
      vfx.spawnImpact(this.x, this.y - this.z - 90, false);
      vfx.spawnDamageNumber(this.x, this.y - this.z - 140, `-${finalDmg}`, '#ff3b5c', false);
      audio?.playHurt();
    } else {
      this.vx = (this.x < fromX ? -1 : 1) * 90;
      vfx.spawnShockwave(this.x + this.facing * 26, this.y - 95, 0.38);
      vfx.spawnDamageNumber(this.x, this.y - 135, 'BLOCK', '#72e8ff', false);
      audio?.playGuard();
    }
    return true;
  }

  startAttack(type, vfx, audio) {
    const spec = ATTACK_DATA[type];
    if (!spec) return;
    this.state = 'attack';
    this.attackType = type;
    this.attackTimer = 0;
    this.hitTargets.clear();
    this.anim.play(type, true);

    if (type === 'dash_tackle') {
      this.vx = this.facing * 490;
      vfx?.spawnShockwave(this.x - this.facing * 20, this.y - 40, 0.55);
    } else if (type === 'zero_fear') {
      this.overdriveTimer = 9.0;
      this.rage = 0;
      this.invulnTimer = 0.8;
      vfx?.triggerZeroFearFlash();
      vfx?.spawnShockwave(this.x, this.y - 70, 1.35);
      vfx?.spawnDamageNumber(this.x, this.y - 175, 'ZERO FEAR!', '#ff2e55', true);
      audio?.playZeroFear();
    } else {
      audio?.playSwing(spec.heavy);
    }
  }

  getActiveAttackBox() {
    if (this.state !== 'attack' || !this.attackType) return null;
    const spec = ATTACK_DATA[this.attackType];
    if (!spec) return null;
    if (this.attackTimer < spec.activeStart || this.attackTimer > spec.activeEnd) return null;

    const mult = this.isOverdrive ? 1.45 : 1.0;
    const isMeleePunch = ['jab', 'cross', 'uppercut'].includes(this.attackType);
    const wReach = this.weapon && isMeleePunch ? this.weapon.bonusReach : 0;
    const wDmg = this.weapon && isMeleePunch ? this.weapon.bonusDmg : 0;
    const reach = spec.reach + wReach;
    const x0 = this.attackType === 'zero_fear'
      ? this.x - reach
      : (this.facing === 1 ? this.x - 12 : this.x - reach);
    const x1 = this.attackType === 'zero_fear'
      ? this.x + reach
      : (this.facing === 1 ? this.x + reach : this.x + 12);

    return {
      x0,
      x1,
      y: this.y,
      depth: spec.depth,
      dmg: Math.round((spec.dmg + wDmg) * mult),
      knockX: (spec.knockX + (this.weapon && isMeleePunch ? this.weapon.bonusKnock : 0)) * (this.isOverdrive ? 1.2 : 1.0),
      launchZ: spec.launchZ || (this.weapon?.type === 'steel_bat' && this.attackType === 'cross' ? 180 : 0),
      heavy: spec.heavy || this.isOverdrive || (this.weapon && isMeleePunch),
      rage: spec.rage + (this.weapon && isMeleePunch ? this.weapon.bonusRage : 0),
      type: this.attackType,
      usedWeapon: Boolean(this.weapon && isMeleePunch),
      weaponType: this.weapon?.type || null,
    };
  }

  update(dt, input, bounds, vfx, audio) {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.snarlTimer > 0) this.snarlTimer = Math.max(0, this.snarlTimer - dt);
    if (this.comboWindow > 0) this.comboWindow = Math.max(0, this.comboWindow - dt);
    if (this.comboDecay > 0) {
      this.comboDecay -= dt;
      if (this.comboDecay <= 0) this.comboCount = 0;
    }

    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    }

    // Victory lock
    if (this.state === 'victory') {
      this.anim.play('victory');
      this.anim.update(dt);
      return;
    }

    // Hurt recovery
    if (this.state === 'hurt') {
      this.hurtTimer -= dt;
      this.x += this.vx * dt;
      this.vx *= 0.88;
      if (this.hurtTimer <= 0) {
        this.state = 'idle';
      }
    } else if (this.state === 'attack') {
      const spec = ATTACK_DATA[this.attackType];
      this.attackTimer += dt;
      if (this.attackType === 'dash_tackle') {
        this.x += this.vx * dt;
        this.vx *= 0.92;
      } else if (this.attackType === 'air_kick') {
        this.x += this.facing * 260 * dt;
      }

      if (this.attackTimer >= spec.dur) {
        this.state = this.z > 0 ? 'jump' : 'idle';
        this.attackType = null;
      }
    } else {
      // Zero Fear activation (Q or Shift when rage >= 50)
      if (input.consume('overdrive') && this.rage >= 50 && !this.isOverdrive) {
        this.startAttack('zero_fear', vfx, audio);
      } else if (input.consume('punch')) {
        if (this.z > 12) {
          this.startAttack('air_kick', vfx, audio);
        } else {
          const seq = ['jab', 'cross', 'uppercut'];
          const next = this.comboWindow > 0 ? (this.comboStep + 1) % 3 : 0;
          this.comboStep = next;
          this.comboWindow = 0.55;
          this.startAttack(seq[next], vfx, audio);
        }
      } else if (input.consume('kick')) {
        this.startAttack(this.z > 12 ? 'air_kick' : 'kick', vfx, audio);
      } else if (input.consume('dash')) {
        this.startAttack('dash_tackle', vfx, audio);
      } else if (input.held('guard') && this.z === 0) {
        this.state = 'guard';
        this.anim.play('guard');
      } else {
        // Movement in 2.5D X / Y lane
        const spdX = this.isOverdrive ? 360 : 285;
        const spdY = this.isOverdrive ? 205 : 165;
        let mx = 0;
        let my = 0;
        if (input.held('left')) mx -= 1;
        if (input.held('right')) mx += 1;
        if (input.held('up')) my -= 1;
        if (input.held('down')) my += 1;

        if (mx !== 0) this.facing = mx > 0 ? 1 : -1;
        this.x += mx * spdX * dt;
        this.y += my * spdY * dt;

        // Jump
        if (input.consume('jump') && this.z === 0) {
          this.vz = 560;
          this.state = 'jump';
          this.anim.play('jump_rise', true);
          audio?.playJump();
        } else if (this.z === 0) {
          if (mx !== 0 || my !== 0) {
            this.state = 'walk';
            this.anim.play('walk');
          } else {
            this.state = 'idle';
            this.anim.play('idle');
          }
        }
      }
    }

    // Vertical Z jump physics
    if (this.z > 0 || this.vz > 0) {
      this.z += this.vz * dt;
      this.vz -= 1550 * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
        if (this.state === 'jump') this.state = 'idle';
      } else if (this.state === 'jump') {
        this.anim.play(this.vz > 0 ? 'jump_rise' : 'jump_fall');
      }
    }

    // Clamp to walkable sidewalk/street bounds & active camera lock bounds
    this.y = Math.max(LANE_MIN_Y, Math.min(LANE_MAX_Y, this.y));
    this.x = Math.max(bounds.minX, Math.min(bounds.maxX, this.x));

    this.anim.update(dt);
  }

  render(ctx, cameraX, envRenderer, weaponSheet = null) {
    const sx = this.x - cameraX;
    envRenderer.renderGroundShadow(ctx, sx, this.y, 46, this.z);

    // Subtle crimson overdrive aura behind Ruckus when Zero Fear is active
    if (this.isOverdrive) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.6 + 0.4 * Math.sin(performance.now() * 0.018);
      const grad = ctx.createRadialGradient(sx, this.y - this.z - 88, 12, sx, this.y - this.z - 88, 96);
      grad.addColorStop(0, `rgba(255, 34, 68, ${(0.38 * pulse).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 0, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, this.y - this.z - 88, 96, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const blinkAlpha = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 24) % 2 === 0 ? 0.55 : 1;
    const drawOpts = {
      scale: this.scale,
      flipX: this.facing === -1,
      alpha: blinkAlpha,
      flashWhite: this.flashTimer > 0,
      tintColor: this.isOverdrive && this.flashTimer <= 0 ? '#ff2048' : null,
      tintAlpha: 0.16,
    };

    // Use dedicated baked weapon-wielding sprite atlas when Ruckus carries Steel Bat or Lead Pipe
    if (this.weapon && weaponSheet) {
      const pfx = this.weapon.prefix; // 'bat' or 'pipe'
      let wFrame = null;
      if (this.state === 'idle') wFrame = `${pfx}_idle`;
      else if (this.state === 'walk') wFrame = `${pfx}_walk`;
      else if (this.state === 'attack' && (this.attackType === 'jab' || this.attackType === 'cross')) wFrame = `${pfx}_swing`;
      else if (this.state === 'attack' && this.attackType === 'uppercut') wFrame = `${pfx}_upper`;

      if (wFrame) {
        const walkBob = this.state === 'walk' ? Math.abs(Math.sin(performance.now() * 0.015)) * -6 : 0;
        weaponSheet.drawFrame(ctx, wFrame, sx, this.y - this.z + walkBob, drawOpts);
        return;
      }
    }

    this.sheet.drawFrame(ctx, this.anim.currentFrameName, sx, this.y - this.z, drawOpts);
  }
}
