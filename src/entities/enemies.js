/**
 * RUCKUS THE HONEY BADGER — Enemy & Boss Roster (90s Street-Anime Raster Sprites)
 * Roster: Alley Rat, Slash Weasel, Iron Bull, Bottle Crow,
 *         Big Lou "Iron Jaw" (Level 1 Boss), Apex Viper "Chrome Fang" (Level 2 Boss)
 */
import { LANE_MIN_Y, LANE_MAX_Y } from './player.js';

export const ENEMY_SPECS = {
  alley_rat: {
    name: 'ALLEY RAT',
    hp: 52,
    speed: 138,
    scale: 0.72,
    reach: 96,
    dmg: 10,
    attackCd: 1.25,
    windup: 0.28,
    score: 250,
    boss: false,
  },
  slash_weasel: {
    name: 'SLASH WEASEL',
    hp: 62,
    speed: 192,
    scale: 0.74,
    reach: 108,
    dmg: 13,
    attackCd: 1.05,
    windup: 0.22,
    score: 350,
    boss: false,
  },
  iron_bull: {
    name: 'IRON BULL',
    hp: 115,
    speed: 112,
    scale: 0.86,
    reach: 116,
    dmg: 18,
    attackCd: 1.65,
    windup: 0.36,
    score: 500,
    boss: false,
  },
  bottle_crow: {
    name: 'BOTTLE CROW',
    hp: 58,
    speed: 150,
    scale: 0.74,
    reach: 340,
    dmg: 12,
    attackCd: 2.0,
    windup: 0.32,
    ranged: true,
    score: 380,
    boss: false,
  },
  big_lou: {
    name: 'BIG LOU "IRON JAW"',
    hp: 340,
    speed: 128,
    scale: 0.96,
    reach: 134,
    dmg: 22,
    attackCd: 1.35,
    windup: 0.34,
    score: 2500,
    boss: true,
  },
  apex_viper: {
    name: 'APEX VIPER "CHROME FANG"',
    hp: 420,
    speed: 188,
    scale: 0.94,
    reach: 146,
    dmg: 24,
    attackCd: 1.15,
    windup: 0.25,
    score: 4000,
    boss: true,
  },
};

export class Projectile {
  constructor(x, y, vx, dmg) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.dmg = dmg;
    this.rot = 0;
    this.alive = true;
    this.life = 2.0;
  }

  update(dt, player, vfx, audio) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.rot += dt * 14 * Math.sign(this.vx);
    if (this.life <= 0) this.alive = false;

    if (Math.abs(this.x - player.x) < 38 && Math.abs(this.y - player.y) < 34 && player.z < 75) {
      player.takeDamage(this.dmg, this.x, vfx, audio);
      vfx.spawnImpact(this.x, this.y - 80, false);
      this.alive = false;
    }
  }

  render(ctx, cameraX) {
    const sx = this.x - cameraX;
    ctx.save();
    ctx.translate(sx, this.y - 88);
    ctx.rotate(this.rot);
    // Crisp glowing glass bottle silhouette
    ctx.fillStyle = '#248f48';
    ctx.strokeStyle = '#0d2614';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.rect(-7, -14, 14, 22);
    ctx.rect(-4, -22, 8, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a8ffbf';
    ctx.fillRect(-3, -10, 3, 12);
    ctx.restore();
  }
}

export class Enemy {
  constructor(sheet, type, x, y) {
    this.sheet = sheet;
    this.type = type;
    const spec = ENEMY_SPECS[type] || ENEMY_SPECS.alley_rat;
    this.name = spec.name;
    this.maxHp = spec.hp;
    this.hp = spec.hp;
    this.speed = spec.speed;
    this.scale = spec.scale;
    this.reach = spec.reach;
    this.dmg = spec.dmg;
    this.attackCdMax = spec.attackCd;
    this.windupDur = spec.windup;
    this.ranged = Boolean(spec.ranged);
    this.score = spec.score;
    this.isBoss = Boolean(spec.boss);

    this.x = x;
    this.y = y;
    this.z = 0;
    this.vx = 0;
    this.vz = 0;
    this.facing = -1; // -1 = faces left toward player by default

    this.state = 'idle'; // idle | chase | windup | attack | hurt | dead
    this.stateTimer = 0;
    this.attackCd = 0.5 + Math.random() * 0.6;
    this.didHit = false;
    this.flashTimer = 0;
    this.deadTimer = 0;
    this.walkBob = Math.random() * Math.PI * 2;
    this.burnTimer = 0;
    this.burnTick = 0;
    this.burnDps = 0;
    this.bowlingTimer = 0;
  }

  ignite(dps = 6, dur = 3.0) {
    this.burnDps = Math.max(this.burnDps, dps);
    this.burnTimer = Math.max(this.burnTimer, dur);
  }

  get alive() {
    return this.state !== 'dead' || this.deadTimer < 0.7;
  }

  takeHit(dmg, knockDirX, knockX, launchZ, heavy, vfx, audio) {
    if (this.state === 'dead') return false;

    this.hp = Math.max(0, this.hp - dmg);
    this.flashTimer = 0.14;
    this.state = 'hurt';
    this.stateTimer = heavy ? 0.36 : 0.24;
    this.vx = knockDirX * (this.isBoss ? knockX * 0.55 : knockX);
    if (launchZ > 0 && !this.isBoss) {
      this.vz = launchZ;
    }

    const hitY = this.y - this.z - 95;
    vfx.spawnImpact(this.x, hitY, heavy);
    vfx.spawnSlash(this.x - knockDirX * 18, hitY, knockDirX < 0, heavy ? 0.85 : 0.62);
    vfx.spawnDamageNumber(this.x, hitY - 45, dmg, heavy ? '#ffdb4d' : '#ffffff', heavy);
    vfx.triggerHitStop(heavy ? 50 : 28);
    vfx.triggerCameraImpulse(knockDirX, heavy ? -0.35 : 0.1, heavy ? 16 : 8);
    audio?.playHit(heavy);

    if (this.hp <= 0) {
      this.state = 'dead';
      this.deadTimer = 0;
      this.vx = knockDirX * 260;
      this.vz = 240;
      vfx.spawnShockwave(this.x, this.y - 40, this.isBoss ? 1.4 : 0.75);
      vfx.spawnDamageNumber(this.x, this.y - 140, this.isBoss ? 'BOSS K.O.!' : 'K.O.!', '#ff3355', true);
      audio?.playKO(this.isBoss);
    }
    return true;
  }

  update(dt, player, projectiles, bounds, vfx, audio) {
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.attackCd > 0) this.attackCd = Math.max(0, this.attackCd - dt);
    if (this.bowlingTimer > 0) this.bowlingTimer = Math.max(0, this.bowlingTimer - dt);

    // Inferno Knuckles fire burn DoT
    if (this.burnTimer > 0 && this.state !== 'dead') {
      this.burnTimer -= dt;
      this.burnTick -= dt;
      if (Math.random() < 0.35) vfx?.spawnFlameSpark(this.x, this.y - this.z);
      if (this.burnTick <= 0) {
        this.burnTick = 0.5;
        const bdmg = Math.max(2, Math.round(this.burnDps * 0.5));
        this.hp = Math.max(0, this.hp - bdmg);
        vfx?.spawnDamageNumber(this.x, this.y - this.z - 120, `🔥${bdmg}`, '#ff8833', false);
        if (this.hp <= 0) {
          this.state = 'dead';
          this.deadTimer = 0;
          this.vz = 180;
          vfx?.spawnShockwave(this.x, this.y - 35, 0.7);
          audio?.playKO(this.isBoss);
        }
      }
    }

    // Z gravity for knockups
    if (this.z > 0 || this.vz > 0) {
      this.z += this.vz * dt;
      this.vz -= 1450 * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
      }
    }

    if (this.state === 'dead') {
      this.deadTimer += dt;
      this.x += this.vx * dt;
      this.vx *= 0.92;
      return;
    }

    if (this.state === 'hurt') {
      this.stateTimer -= dt;
      this.x += this.vx * dt;
      this.vx *= 0.88;
      if (this.stateTimer <= 0 && this.z === 0) {
        this.state = 'chase';
      }
    } else if (this.state === 'windup') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'attack';
        this.stateTimer = 0.28;
        this.didHit = false;
        if (this.ranged) {
          projectiles.push(new Projectile(this.x + this.facing * 35, this.y, this.facing * 390, this.dmg));
          audio?.playSwing(false);
        } else if (this.type === 'apex_viper') {
          this.vx = this.facing * 360;
        }
      }
    } else if (this.state === 'attack') {
      this.stateTimer -= dt;
      if (this.type === 'apex_viper') {
        this.x += this.vx * dt;
        this.vx *= 0.9;
      }
      if (!this.ranged && !this.didHit && this.stateTimer < 0.21) {
        const dx = Math.abs(player.x - this.x);
        const dy = Math.abs(player.y - this.y);
        if (dx <= this.reach && dy <= 44 && player.z < 75) {
          this.didHit = true;
          player.takeDamage(this.dmg, this.x, vfx, audio);
          if (this.type === 'big_lou') {
            vfx.spawnShockwave(this.x + this.facing * 60, this.y - 25, 0.95);
          }
        }
      }
      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.attackCd = this.attackCdMax * (0.85 + Math.random() * 0.3);
      }
    } else {
      // AI positioning in 2.5D beat-'em-up lane
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      this.facing = dx >= 0 ? 1 : -1;

      const desiredDist = this.ranged ? 245 : Math.max(66, this.reach - 24);
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (absDx <= (this.ranged ? this.reach : this.reach - 10) && absDy <= 32 && this.attackCd <= 0) {
        this.state = 'windup';
        this.stateTimer = this.windupDur;
      } else {
        this.state = 'chase';
        let mx = 0;
        let my = 0;
        if (absDx > desiredDist + 14) mx = Math.sign(dx);
        else if (this.ranged && absDx < 150) mx = -Math.sign(dx);

        if (absDy > 14) my = Math.sign(dy);

        this.x += mx * this.speed * dt;
        this.y += my * (this.speed * 0.62) * dt;
        if (mx !== 0 || my !== 0) this.walkBob += dt * 11;
      }
    }

    this.y = Math.max(LANE_MIN_Y, Math.min(LANE_MAX_Y, this.y));
    // Once an enemy has entered the visible arena, keep them strictly inside reachable player bounds
    if (!this._enteredArena && this.x >= bounds.minX + 20 && this.x <= bounds.maxX - 20) {
      this._enteredArena = true;
    }
    if (this._enteredArena) {
      this.x = Math.max(bounds.minX + 24, Math.min(bounds.maxX - 24, this.x));
    } else {
      // Gently walk inward if spawned slightly off-screen
      if (this.x < bounds.minX + 24) this.x += Math.max(90, this.speed) * dt;
      if (this.x > bounds.maxX - 24) this.x -= Math.max(90, this.speed) * dt;
    }
  }

  render(ctx, cameraX, envRenderer) {
    const sx = this.x - cameraX;
    envRenderer.renderGroundShadow(ctx, sx, this.y, this.isBoss ? 64 : 44, this.z);

    let pose = `${this.type}_idle`;
    if (this.state === 'attack') pose = `${this.type}_attack`;
    else if (this.state === 'hurt' || this.state === 'dead') pose = `${this.type}_hurt`;

    const bobY = this.state === 'chase' ? Math.abs(Math.sin(this.walkBob)) * -6 : 0;
    const windupShake = this.state === 'windup' ? Math.sin(performance.now() * 0.06) * 3 : 0;
    const deadAlpha = this.state === 'dead' ? Math.max(0, 1 - this.deadTimer / 0.7) : 1;

    this.sheet.drawFrame(ctx, pose, sx + windupShake, this.y - this.z + bobY, {
      scale: this.scale,
      flipX: this.facing === -1,
      alpha: deadAlpha,
      flashWhite: this.flashTimer > 0,
      tintColor: this.state === 'windup' ? '#ff9933' : null,
      tintAlpha: 0.25,
    });

    // Clean mini overhead HP bar for damaged non-boss grunts
    if (!this.isBoss && this.state !== 'dead' && this.hp < this.maxHp) {
      const bw = 64;
      const bh = 6;
      const bx = sx - bw / 2;
      const by = this.y - this.z - 165 * this.scale;
      ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#ff3355';
      ctx.fillRect(bx, by, Math.round(bw * (this.hp / this.maxHp)), bh);
    }
  }
}
