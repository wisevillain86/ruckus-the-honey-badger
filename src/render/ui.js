/**
 * RUCKUS THE HONEY BADGER — Commercial-Grade Arcade HUD & Dynamic Portrait Renderer
 * Uses high-resolution illustrated Ruckus portraits (Smirk, Snarl, Hurt, Overdrive)
 * and beveled metallic arcade HP / Zero Fear / Boss gauges.
 */

export class UIRenderer {
  constructor(loader) {
    this.loader = loader;
    this.portraits = {};
    this.displayHp = 100;
    this.displayBossHp = 1;
    this.goArrowTimer = 0;
  }

  async loadPortraits() {
    const keys = ['smirk', 'snarl', 'hurt', 'overdrive'];
    await Promise.all(
      keys.map(async (k) => {
        this.portraits[k] = await this.loader.loadImage(`./assets/portraits/${k}.png`);
      })
    );
  }

  update(dt, player, boss) {
    this.displayHp += (player.hp - this.displayHp) * Math.min(1, dt * 6);
    if (boss) {
      const targetRatio = Math.max(0, boss.hp / boss.maxHp);
      this.displayBossHp += (targetRatio - this.displayBossHp) * Math.min(1, dt * 6);
    }
    this.goArrowTimer += dt;
  }

  /** Draw a beveled metallic arcade gauge with specular sheen and delayed damage drain. */
  _drawMetallicBar(ctx, x, y, w, h, ratio, delayedRatio, fillTop, fillBot, label, rightText = '') {
    ctx.save();
    // Outer metallic bevel chassis
    const frameGrad = ctx.createLinearGradient(x, y, x, y + h);
    frameGrad.addColorStop(0, '#c8d2de');
    frameGrad.addColorStop(0.45, '#596475');
    frameGrad.addColorStop(1, '#1d222c');
    ctx.fillStyle = frameGrad;
    ctx.fillRect(x - 4, y - 4, w + 8, h + 8);

    // Inner recessed well
    ctx.fillStyle = '#0d0914';
    ctx.fillRect(x, y, w, h);

    // Delayed white/gold damage drain bar
    if (delayedRatio > ratio) {
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x + 2, y + 2, Math.max(0, Math.round((w - 4) * delayedRatio)), h - 4);
    }

    // Active metallic gradient fill
    const fillW = Math.max(0, Math.round((w - 4) * Math.max(0, Math.min(1, ratio))));
    if (fillW > 0) {
      const barGrad = ctx.createLinearGradient(x, y, x, y + h);
      barGrad.addColorStop(0, fillTop);
      barGrad.addColorStop(0.55, fillBot);
      barGrad.addColorStop(1, '#2a0612');
      ctx.fillStyle = barGrad;
      ctx.fillRect(x + 2, y + 2, fillW, h - 4);

      // Top glass specular streak
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(x + 2, y + 2, fillW, Math.max(2, Math.floor((h - 4) * 0.34)));
    }

    // Rivet notches
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 1;
    for (let sx = x + 36; sx < x + w - 12; sx += 36) {
      ctx.beginPath();
      ctx.moveTo(sx, y + 2);
      ctx.lineTo(sx, y + h - 2);
      ctx.stroke();
    }

    // Crisp label text
    ctx.font = '900 13px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#09060e';
    ctx.textAlign = 'left';
    ctx.strokeText(label, x + 8, y + h - 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x + 8, y + h - 5);

    if (rightText) {
      ctx.textAlign = 'right';
      ctx.strokeText(rightText, x + w - 8, y + h - 5);
      ctx.fillStyle = '#ffe580';
      ctx.fillText(rightText, x + w - 8, y + h - 5);
    }
    ctx.restore();
  }

  renderHUD(ctx, viewW, viewH, gameState) {
    const { player, boss, levelInfo, waveIndex, totalWaves, canAdvance, stageBannerTimer } = gameState;

    // 1. Top-Left Ruckus Portrait Chassis
    const px = 22;
    const py = 18;
    const pSize = 96;
    const isOD = player.isOverdrive;

    ctx.save();
    // Metallic portrait bezel
    const bezelGrad = ctx.createLinearGradient(px, py, px + pSize, py + pSize);
    bezelGrad.addColorStop(0, isOD ? '#ff3b5c' : '#d8e0ea');
    bezelGrad.addColorStop(0.5, isOD ? '#ff9900' : '#586475');
    bezelGrad.addColorStop(1, '#1a1e28');
    ctx.fillStyle = bezelGrad;
    ctx.fillRect(px - 5, py - 5, pSize + 10, pSize + 10);

    ctx.fillStyle = '#120810';
    ctx.fillRect(px, py, pSize, pSize);

    const portraitImg = this.portraits[player.portraitState] || this.portraits.smirk;
    if (portraitImg) {
      ctx.drawImage(portraitImg, px, py, pSize, pSize);
    }

    // Inner rim highlight
    ctx.strokeStyle = isOD ? '#ffdd55' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, pSize - 2, pSize - 2);
    ctx.restore();

    // 2. Character Nameplate + HP & Zero Fear Gauges
    const gx = px + pSize + 18;
    ctx.save();
    ctx.font = '900 22px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0c0612';
    ctx.textAlign = 'left';
    ctx.strokeText('RUCKUS', gx, py + 20);
    ctx.fillStyle = isOD ? '#ff4066' : '#ffffff';
    ctx.fillText('RUCKUS', gx, py + 20);

    // Stage badge beside name
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`${levelInfo.title}  •  WAVE ${Math.min(waveIndex + 1, totalWaves)}/${totalWaves}`, gx + 104, py + 19);
    ctx.restore();

    this._drawMetallicBar(
      ctx,
      gx,
      py + 30,
      290,
      24,
      player.hp / player.maxHp,
      this.displayHp / player.maxHp,
      '#46f57e',
      '#139c44',
      'HP',
      `${Math.ceil(player.hp)}/${player.maxHp}`
    );

    const rageRatio = isOD ? player.overdriveTimer / 9.0 : player.rage / 100;
    const rageReady = player.rage >= 50 && !isOD;
    const ragePulse = rageReady && Math.floor(performance.now() / 220) % 2 === 0;
    this._drawMetallicBar(
      ctx,
      gx,
      py + 64,
      248,
      20,
      rageRatio,
      rageRatio,
      isOD ? '#ffdd44' : (ragePulse ? '#ff7088' : '#ff2e55'),
      isOD ? '#ff3300' : '#990b2a',
      isOD ? 'ZERO FEAR ACTIVE!' : 'ZERO FEAR',
      isOD ? `${player.overdriveTimer.toFixed(1)}s` : (rageReady ? '[Q / SHIFT] READY!' : `${Math.floor(player.rage)}%`)
    );

    // 3. Top-Right Score & Combo Counter
    ctx.save();
    ctx.textAlign = 'right';
    ctx.font = '900 28px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0b0612';
    const scoreStr = String(player.score).padStart(7, '0');
    ctx.strokeText(scoreStr, viewW - 26, 44);
    ctx.fillStyle = '#ffe566';
    ctx.fillText(scoreStr, viewW - 26, 44);

    ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#c8d4e8';
    ctx.fillText('SCORE', viewW - 26, 60);

    if (player.comboCount >= 2) {
      const pop = 1 + Math.min(0.25, player.comboCount * 0.02);
      ctx.save();
      ctx.translate(viewW - 26, 108);
      ctx.scale(pop, pop);
      ctx.font = '900 34px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#180510';
      ctx.strokeText(`${player.comboCount} HIT COMBO!`, 0, 0);
      ctx.fillStyle = player.comboCount >= 8 ? '#ff3b5c' : '#ffcf40';
      ctx.fillText(`${player.comboCount} HIT COMBO!`, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    // 4. Boss Health Bar (bottom-center when Boss is active)
    if (boss && boss.state !== 'dead') {
      const bw = 540;
      const bx = (viewW - bw) / 2;
      const by = viewH - 54;
      ctx.save();
      ctx.font = '900 18px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0c0512';
      ctx.strokeText(`BOSS  —  ${boss.name}`, viewW / 2, by - 10);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillText(`BOSS  —  ${boss.name}`, viewW / 2, by - 10);
      ctx.restore();

      this._drawMetallicBar(
        ctx,
        bx,
        by,
        bw,
        24,
        boss.hp / boss.maxHp,
        this.displayBossHp,
        '#ff4268',
        '#a80d2c',
        'BOSS',
        `${Math.ceil(boss.hp)}/${boss.maxHp}`
      );
    }

    // 5. Flashing Arcade "GO ->" Arrow when wave is cleared
    if (canAdvance && Math.floor(this.goArrowTimer * 3.5) % 2 === 0) {
      ctx.save();
      const gxPos = viewW - 140;
      const gyPos = 220;
      ctx.font = '900 44px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#14050c';
      ctx.strokeText('GO  ▶', gxPos, gyPos);
      ctx.fillStyle = '#ffe14d';
      ctx.fillText('GO  ▶', gxPos, gyPos);
      ctx.restore();
    }

    // 6. Stage Banner intro
    if (stageBannerTimer > 0) {
      const alpha = Math.min(1, stageBannerTimer);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(10, 4, 18, 0.72)';
      ctx.fillRect(0, viewH * 0.36, viewW, 128);
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(0, viewH * 0.36, viewW, 4);
      ctx.fillRect(0, viewH * 0.36 + 124, viewW, 4);

      ctx.textAlign = 'center';
      ctx.font = '900 48px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#09040e';
      ctx.strokeText(levelInfo.title, viewW / 2, viewH * 0.36 + 64);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(levelInfo.title, viewW / 2, viewH * 0.36 + 64);

      ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.fillText(levelInfo.subtitle, viewW / 2, viewH * 0.36 + 102);
      ctx.restore();
    }
  }

  renderOverlay(ctx, viewW, viewH, mode, player) {
    ctx.save();
    ctx.fillStyle = mode === 'title' ? 'rgba(8, 4, 16, 0.72)' : 'rgba(10, 4, 14, 0.80)';
    ctx.fillRect(0, 0, viewW, viewH);

    // Center portrait showcase on Title / Victory / Game Over
    const pKey = mode === 'gameover' ? 'hurt' : (mode === 'victory' ? 'overdrive' : 'smirk');
    const pImg = this.portraits[pKey];
    if (pImg) {
      const sz = 164;
      const px = viewW / 2 - sz / 2;
      const py = 104;
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(px - 6, py - 6, sz + 12, sz + 12);
      ctx.drawImage(pImg, px, py, sz, sz);
    }

    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#09030e';

    if (mode === 'title') {
      ctx.font = '900 66px Impact, "Arial Black", sans-serif';
      ctx.strokeText('RUCKUS', viewW / 2, 344);
      ctx.fillStyle = '#ff2e55';
      ctx.fillText('RUCKUS', viewW / 2, 344);

      ctx.font = '900 28px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeText('THE HONEY BADGER  •  STREET ARCADE EDITION', viewW / 2, 384);
      ctx.fillStyle = '#ffe566';
      ctx.fillText('THE HONEY BADGER  •  STREET ARCADE EDITION', viewW / 2, 384);

      ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#e2e8f5';
      ctx.fillText('MOVE: WASD / Arrows   •   PUNCH COMBO: J / Z   •   KICK: K / X   •   DASH: L / C', viewW / 2, 456);
      ctx.fillText('JUMP: Space   •   GUARD: H / Ctrl   •   ZERO FEAR OVERDRIVE: Q / Shift', viewW / 2, 486);

      if (Math.floor(performance.now() / 450) % 2 === 0) {
        ctx.font = '900 30px Impact, "Arial Black", sans-serif';
        ctx.strokeText('PRESS ENTER OR CLICK TO BRAWL', viewW / 2, 570);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('PRESS ENTER OR CLICK TO BRAWL', viewW / 2, 570);
      }
    } else if (mode === 'victory') {
      ctx.font = '900 62px Impact, "Arial Black", sans-serif';
      ctx.strokeText('STREETS CLEARED!', viewW / 2, 355);
      ctx.fillStyle = '#ffe566';
      ctx.fillText('STREETS CLEARED!', viewW / 2, 355);

      ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`FINAL SCORE: ${player.score}`, viewW / 2, 412);
      ctx.fillStyle = '#72e8ff';
      ctx.fillText('PRESS ENTER OR CLICK TO PLAY AGAIN', viewW / 2, 480);
    } else if (mode === 'gameover') {
      ctx.font = '900 64px Impact, "Arial Black", sans-serif';
      ctx.strokeText('KNOCKED OUT', viewW / 2, 355);
      ctx.fillStyle = '#ff3355';
      ctx.fillText('KNOCKED OUT', viewW / 2, 355);

      ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`FINAL SCORE: ${player.score}`, viewW / 2, 412);
      ctx.fillStyle = '#ffe566';
      ctx.fillText('PRESS ENTER OR CLICK TO RETRY', viewW / 2, 480);
    }
    ctx.restore();
  }
}
