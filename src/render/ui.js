/**
 * RUCKUS THE HONEY BADGER — Commercial-Grade Arcade HUD & Dynamic Portrait Renderer
 * Uses high-resolution illustrated Ruckus portraits (Smirk, Snarl, Hurt, Overdrive)
 * and beveled metallic arcade HP / Zero Fear / Boss gauges.
 */

import { getStyleRank, PERK_RARITIES } from '../core/perks.js';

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
    const {
      player, boss, levelInfo, waveIndex, totalWaves,
      enemiesLeft = 0, stageProgress = 0,
      canAdvance, stageBannerTimer, bossIntro, stageClearMode, paused,
    } = gameState;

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

    // Equipped Street Weapon Slot with actual raster weapon icon + perk + durability pips
    if (player.weapon) {
      ctx.save();
      const wx = gx;
      const wy = py + 92;
      const isBat = player.weapon.type === 'steel_bat';
      const accent = isBat ? '#ffd166' : '#72e8ff';
      ctx.fillStyle = 'rgba(14, 10, 24, 0.90)';
      ctx.fillRect(wx - 2, wy, 248, 32);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(wx - 2, wy, 248, 32);

      // Raster weapon thumbnail from props_vfx atlas
      const propsSheet = this.loader.getSheet('props_vfx');
      if (propsSheet) {
        propsSheet.drawFrame(ctx, player.weapon.type, wx + 18, wy + 29, { scale: 0.13 });
      }

      ctx.font = '900 13px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = accent;
      ctx.fillText(`${player.weapon.name}  •  ${player.weapon.perk || ''}`, wx + 38, wy + 15);

      // Durability pips
      const maxP = player.weapon.maxUses;
      const curP = player.weapon.uses;
      const pipW = Math.floor(196 / maxP) - 2;
      for (let i = 0; i < maxP; i++) {
        ctx.fillStyle = i < curP ? accent : 'rgba(255,255,255,0.14)';
        ctx.fillRect(wx + 38 + i * (pipW + 2), wy + 20, Math.max(4, pipW), 7);
      }
      ctx.restore();
    }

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

    // Street Style Rank Badge (D -> C -> B -> A -> S -> RUCKUS!)
    if (player.stylePoints >= 10) {
      const st = getStyleRank(player.stylePoints);
      ctx.save();
      ctx.textAlign = 'right';
      ctx.font = '900 13px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#c8d4e8';
      ctx.fillText('STYLE RANK', viewW - 26, 134);
      ctx.font = '900 38px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#120512';
      ctx.strokeText(st.rank, viewW - 26, 172);
      ctx.fillStyle = st.color;
      ctx.fillText(st.rank, viewW - 26, 172);
      ctx.restore();
    }
    ctx.restore();

    // Active Roguelite Street Mutation Build Strip (bottom-left)
    if (player.perkList && player.perkList.length > 0) {
      ctx.save();
      const startX = 22;
      const startY = viewH - 54;
      player.perkList.slice(0, 8).forEach((p, idx) => {
        const bx = startX + idx * 46;
        const rar = PERK_RARITIES[p.rarity] || PERK_RARITIES.STREET;
        const stacks = player.perkStacks(p.id);
        ctx.fillStyle = rar.bg;
        ctx.fillRect(bx, startY, 38, 38);
        ctx.strokeStyle = rar.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, startY, 38, 38);
        ctx.font = '20px "Segoe UI Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.icon, bx + 19, startY + 26);
        if (stacks > 1) {
          ctx.font = '900 11px Arial, sans-serif';
          ctx.fillStyle = '#ffe566';
          ctx.fillText(`x${stacks}`, bx + 30, startY + 35);
        }
      });
      ctx.restore();
    }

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

    // 7. Dramatic Boss Warning Cutscene Splash
    if (bossIntro && bossIntro.timer > 0) {
      this._renderBossWarning(ctx, viewW, viewH, bossIntro);
    }

    // 8. Top-Center-Right Stage Progress Bar & Active Wave Enemy Counter
    ctx.save();
    const pbW = 236;
    const pbX = Math.round(viewW * 0.57 - pbW / 2);
    const pbY = 18;
    ctx.fillStyle = 'rgba(12, 8, 22, 0.84)';
    ctx.fillRect(pbX - 8, pbY - 4, pbW + 16, 40);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pbX - 8, pbY - 4, pbW + 16, 40);

    // Progress track
    ctx.fillStyle = '#241b34';
    ctx.fillRect(pbX, pbY + 4, pbW, 8);
    ctx.fillStyle = '#ff2e55';
    ctx.fillRect(pbX, pbY + 4, Math.round(pbW * stageProgress), 8);
    // Boss marker at right end
    ctx.fillStyle = '#ffe566';
    ctx.fillRect(pbX + pbW - 6, pbY + 2, 6, 12);

    ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = enemiesLeft > 0 ? '#ff6685' : '#6ef7a0';
    ctx.fillText(
      enemiesLeft > 0 ? `ENEMIES LEFT: ${enemiesLeft}  •  [ESC] PAUSE` : `AREA CLEAR ▶  •  [ESC] PAUSE`,
      pbX + pbW / 2,
      pbY + 28
    );
    ctx.restore();

    // 9. Stage Clear Banner
    if (stageClearMode) {
      ctx.save();
      ctx.fillStyle = 'rgba(8, 4, 16, 0.65)';
      ctx.fillRect(0, viewH * 0.36, viewW, 130);
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(0, viewH * 0.36, viewW, 4);
      ctx.fillRect(0, viewH * 0.36 + 126, viewW, 4);
      ctx.textAlign = 'center';
      ctx.font = '900 56px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#09030e';
      ctx.strokeText('STAGE CLEAR!', viewW / 2, viewH * 0.36 + 70);
      ctx.fillStyle = '#ffe566';
      ctx.fillText('STAGE CLEAR!', viewW / 2, viewH * 0.36 + 70);
      ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#72e8ff';
      ctx.fillText('ADVANCING TO NEXT ZONE...', viewW / 2, viewH * 0.36 + 106);
      ctx.restore();
    }

    // 10. Pause Overlay
    if (paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(8, 4, 16, 0.80)';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.textAlign = 'center';
      ctx.font = '900 62px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#09030e';
      ctx.strokeText('PAUSED', viewW / 2, viewH * 0.36);
      ctx.fillStyle = '#ffe566';
      ctx.fillText('PAUSED', viewW / 2, viewH * 0.36);
      if (levelInfo.missionGoal) {
        ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
        ctx.fillStyle = '#ff6685';
        ctx.fillText(levelInfo.missionGoal, viewW / 2, viewH * 0.44);
      }
      ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PRESS ESC, P, OR ENTER TO RESUME', viewW / 2, viewH * 0.53);
      ctx.font = '16px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#c8d4e8';
      ctx.fillText('COMBO: J/Z  •  KICK: K/X  •  DASH: L/C  •  JUMP: Space  •  GUARD: H/Ctrl  •  ZERO FEAR: Q/Shift', viewW / 2, viewH * 0.60);
      ctx.restore();
    }
  }

  /** Render interactive 2-sided comic-book dialogue panel ("THE GOLDEN HIVE HEIST"). */
  renderStoryScene(ctx, viewW, viewH, scene, beatIndex = 0) {
    if (!scene) return;
    const beats = scene.beats || [];
    const beat = beats[Math.min(beatIndex, Math.max(0, beats.length - 1))];
    if (!beat) return;

    const isLeft = beat.side !== 'right';
    ctx.save();
    ctx.fillStyle = 'rgba(8, 4, 16, 0.88)';
    ctx.fillRect(0, 0, viewW, viewH);

    // Top crimson comic chapter banner
    ctx.fillStyle = '#ff2e55';
    ctx.fillRect(0, 46, viewW, 4);
    ctx.fillRect(0, 112, viewW, 4);
    ctx.fillStyle = 'rgba(20, 10, 32, 0.94)';
    ctx.fillRect(0, 50, viewW, 62);

    ctx.textAlign = 'center';
    ctx.font = '900 32px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#09030e';
    ctx.strokeText(scene.chapter, viewW / 2, 92);
    ctx.fillStyle = '#ffe566';
    ctx.fillText(scene.chapter, viewW / 2, 92);

    // Main comic confrontation panel
    const boxX = 72;
    const boxY = 148;
    const boxW = viewW - 144;
    const boxH = 420;

    // Comic panel background with halftone border feel
    ctx.fillStyle = 'rgba(18, 11, 30, 0.96)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Left Character Slot (Ruckus)
    const pSize = 216;
    const lx = boxX + 32;
    const ly = boxY + 56;
    const ruckusPortrait = this.portraits[isLeft ? (beat.portrait || 'snarl') : 'snarl'] || this.portraits.smirk;
    ctx.save();
    ctx.globalAlpha = isLeft ? 1 : 0.42;
    ctx.fillStyle = isLeft ? '#ff2e55' : '#3a2c4a';
    ctx.fillRect(lx - 6, ly - 6, pSize + 12, pSize + 12);
    if (ruckusPortrait) ctx.drawImage(ruckusPortrait, lx, ly, pSize, pSize);
    ctx.textAlign = 'center';
    ctx.font = '900 18px Impact, "Arial Black", sans-serif';
    ctx.fillStyle = isLeft ? '#ffe566' : '#8a94a8';
    ctx.fillText('RUCKUS', lx + pSize / 2, ly + pSize + 30);
    ctx.restore();

    // Right Character Slot (Villain, if any beat in scene has a villain)
    const villainBeat = !isLeft ? beat : beats.find((b) => b.side === 'right' && b.enemyKey);
    if (villainBeat && villainBeat.enemyKey) {
      const rx = boxX + boxW - pSize - 32;
      const ry = boxY + 56;
      const enemySheet = this.loader.getSheet('enemies');
      ctx.save();
      ctx.globalAlpha = !isLeft ? 1 : 0.42;
      ctx.fillStyle = !isLeft ? '#72e8ff' : '#2a2238';
      ctx.fillRect(rx - 6, ry - 6, pSize + 12, pSize + 12);
      ctx.fillStyle = '#120a1c';
      ctx.fillRect(rx, ry, pSize, pSize);
      if (enemySheet) {
        enemySheet.drawFrame(ctx, `${villainBeat.enemyKey}_idle`, rx + pSize / 2, ry + pSize - 10, {
          scale: 0.82,
          flipX: true,
        });
      }
      ctx.textAlign = 'center';
      ctx.font = '900 16px Impact, "Arial Black", sans-serif';
      ctx.fillStyle = !isLeft ? '#72e8ff' : '#8a94a8';
      ctx.fillText(villainBeat.speaker || 'IRON SYNDICATE', rx + pSize / 2, ry + pSize + 30);
      ctx.restore();
    }

    // Center Comic-Book Speech Bubble pointing to active speaker
    const hasVillain = Boolean(villainBeat && villainBeat.enemyKey);
    const bubX = lx + pSize + 32;
    const bubW = hasVillain ? (boxW - (pSize + 32) * 2 - 64) : (boxW - pSize - 96);
    const bubY = boxY + 64;
    const bubH = 210;

    // Hard comic drop shadow
    ctx.fillStyle = '#09040e';
    ctx.fillRect(bubX + 7, bubY + 7, bubW, bubH);

    // Bubble fill (cream comic paper or fiery yellow-red shout!)
    if (beat.shout) {
      const sg = ctx.createLinearGradient(bubX, bubY, bubX, bubY + bubH);
      sg.addColorStop(0, '#fff380');
      sg.addColorStop(1, '#ff6b6b');
      ctx.fillStyle = sg;
    } else {
      ctx.fillStyle = '#fffdf2';
    }
    ctx.fillRect(bubX, bubY, bubW, bubH);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#120818';
    ctx.strokeRect(bubX, bubY, bubW, bubH);

    // Pointed comic speech tail toward active speaker
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(bubX, bubY + 86);
      ctx.lineTo(bubX - 24, bubY + 104);
      ctx.lineTo(bubX, bubY + 118);
    } else {
      ctx.moveTo(bubX + bubW, bubY + 86);
      ctx.lineTo(bubX + bubW + 24, bubY + 104);
      ctx.lineTo(bubX + bubW, bubY + 118);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Speaker header pill inside bubble
    ctx.fillStyle = '#120818';
    ctx.fillRect(bubX + 18, bubY + 14, Math.min(bubW - 36, 280), 28);
    ctx.textAlign = 'left';
    ctx.font = '900 14px Impact, "Arial Black", sans-serif';
    ctx.fillStyle = beat.shout ? '#ffe566' : (isLeft ? '#ff4d6d' : '#72e8ff');
    ctx.fillText(beat.speaker, bubX + 28, bubY + 33);

    // Word-wrapped comic dialogue text
    ctx.font = beat.shout ? '900 22px "Comic Sans MS", Impact, sans-serif' : '700 20px "Comic Sans MS", "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#120818';
    const words = beat.text.split(' ');
    let line = '';
    let ty = bubY + 76;
    const maxLineW = bubW - 44;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxLineW) {
        ctx.fillText(line, bubX + 22, ty);
        line = w;
        ty += 31;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, bubX + 22, ty);

    // Bottom Mission Objective Banner
    ctx.fillStyle = 'rgba(255, 46, 85, 0.22)';
    ctx.fillRect(boxX + 32, boxY + boxH - 64, boxW - 64, 42);
    ctx.strokeStyle = '#ff2e55';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX + 32, boxY + boxH - 64, boxW - 64, 42);
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#ffe566';
    ctx.fillText(scene.objective, viewW / 2, boxY + boxH - 38);

    // Next / Continue Prompt with Beat Counter
    if (Math.floor(performance.now() / 420) % 2 === 0) {
      const isLast = beatIndex >= beats.length - 1;
      const label = isLast
        ? `PRESS ENTER, SPACE, OR CLICK TO FIGHT! (${beatIndex + 1}/${beats.length}) ▶`
        : `NEXT DIALOGUE (${beatIndex + 1}/${beats.length}) — CLICK OR PRESS ENTER ▶`;
      ctx.font = '900 25px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#08030c';
      ctx.strokeText(label, viewW / 2, 634);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, viewW / 2, 634);
    }
    ctx.restore();
  }

  _renderBossWarning(ctx, viewW, viewH, bossIntro) {
    const flash = Math.sin(performance.now() * 0.025) > 0;
    const bandY = viewH * 0.28;
    const bandH = 215;

    ctx.save();
    // Red siren vignette pulse
    ctx.fillStyle = flash ? 'rgba(255, 20, 50, 0.24)' : 'rgba(10, 4, 14, 0.45)';
    ctx.fillRect(0, 0, viewW, viewH);

    // Dark cinematic cutscene band
    ctx.fillStyle = 'rgba(10, 4, 16, 0.92)';
    ctx.fillRect(0, bandY, viewW, bandH);

    // Hazard yellow-black caution stripes top & bottom
    const stripeH = 14;
    for (const sy of [bandY, bandY + bandH - stripeH]) {
      ctx.fillStyle = '#ffd12e';
      ctx.fillRect(0, sy, viewW, stripeH);
      ctx.fillStyle = '#120b14';
      const offset = Math.floor((performance.now() * 0.12) % 40);
      for (let x = -40 + offset; x < viewW + 40; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, sy);
        ctx.lineTo(x + 20, sy);
        ctx.lineTo(x + 10, sy + stripeH);
        ctx.lineTo(x - 10, sy + stripeH);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Boss sprite preview on left of cutscene banner
    const enemySheet = this.loader.getSheet('enemies');
    if (enemySheet && bossIntro.bossKey) {
      enemySheet.drawFrame(ctx, `${bossIntro.bossKey}_idle`, viewW * 0.22, bandY + bandH - 18, {
        scale: 0.78,
        flipX: false,
      });
    }

    ctx.textAlign = 'center';
    ctx.font = '900 28px Impact, "Arial Black", sans-serif';
    ctx.fillStyle = flash ? '#ff3355' : '#ffe566';
    ctx.fillText('⚠  WARNING: BOSS APPROACHING  ⚠', viewW * 0.56, bandY + 62);

    ctx.font = '900 50px Impact, "Arial Black", sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#08030c';
    ctx.strokeText(bossIntro.title, viewW * 0.56, bandY + 124);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(bossIntro.title, viewW * 0.56, bandY + 124);

    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#72e8ff';
    ctx.fillText(bossIntro.subtitle, viewW * 0.56, bandY + 164);
    ctx.restore();
  }

  renderOverlay(ctx, viewW, viewH, mode, player, topScores = []) {
    ctx.save();
    ctx.fillStyle = mode === 'title' ? 'rgba(8, 4, 16, 0.74)' : 'rgba(10, 4, 14, 0.84)';
    ctx.fillRect(0, 0, viewW, viewH);

    // Center portrait showcase on Title / Victory / Game Over
    const pKey = mode === 'gameover' ? 'hurt' : (mode === 'victory' ? 'overdrive' : 'smirk');
    const pImg = this.portraits[pKey];
    if (pImg) {
      const sz = 148;
      const px = viewW / 2 - sz / 2;
      const py = 54;
      ctx.fillStyle = '#ff2e55';
      ctx.fillRect(px - 6, py - 6, sz + 12, sz + 12);
      ctx.drawImage(pImg, px, py, sz, sz);
    }

    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#09030e';

    if (mode === 'title') {
      ctx.font = '900 62px Impact, "Arial Black", sans-serif';
      ctx.strokeText('RUCKUS', viewW / 2, 274);
      ctx.fillStyle = '#ff2e55';
      ctx.fillText('RUCKUS', viewW / 2, 274);

      ctx.font = '900 25px Impact, "Arial Black", sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeText('THE HONEY BADGER  •  3-STAGE STREET ARCADE EDITION', viewW / 2, 310);
      ctx.fillStyle = '#ffe566';
      ctx.fillText('THE HONEY BADGER  •  3-STAGE STREET ARCADE EDITION', viewW / 2, 310);

      ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#e2e8f5';
      ctx.fillText('KEYBOARD / GAMEPAD / TOUCH  •  MOVE: WASD/Arrows  •  COMBO: J/Z  •  KICK: K/X  •  DASH: L/C  •  ZERO FEAR: Q/Shift', viewW / 2, 354);

      this._drawLeaderboardBox(ctx, viewW / 2, 384, topScores);

      if (Math.floor(performance.now() / 450) % 2 === 0) {
        ctx.font = '900 30px Impact, "Arial Black", sans-serif';
        ctx.strokeText('PRESS ENTER, START, OR CLICK TO BRAWL', viewW / 2, 650);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('PRESS ENTER, START, OR CLICK TO BRAWL', viewW / 2, 650);
      }
    } else if (mode === 'victory') {
      ctx.font = '900 58px Impact, "Arial Black", sans-serif';
      ctx.strokeText('CITY CLEARED! CHAMPION!', viewW / 2, 278);
      ctx.fillStyle = '#ffe566';
      ctx.fillText('CITY CLEARED! CHAMPION!', viewW / 2, 278);

      ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`FINAL SCORE: ${player.score}`, viewW / 2, 322);

      this._drawLeaderboardBox(ctx, viewW / 2, 354, topScores);

      ctx.fillStyle = '#72e8ff';
      ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK TO PLAY AGAIN', viewW / 2, 646);
    } else if (mode === 'gameover') {
      ctx.font = '900 60px Impact, "Arial Black", sans-serif';
      ctx.strokeText('KNOCKED OUT', viewW / 2, 278);
      ctx.fillStyle = '#ff3355';
      ctx.fillText('KNOCKED OUT', viewW / 2, 278);

      ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`FINAL SCORE: ${player.score}`, viewW / 2, 322);

      this._drawLeaderboardBox(ctx, viewW / 2, 354, topScores);

      ctx.fillStyle = '#ffe566';
      ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK TO RETRY', viewW / 2, 646);
    }
    ctx.restore();
  }

  _drawLeaderboardBox(ctx, centerX, topY, scores) {
    const w = 440;
    const h = 210;
    const x = centerX - w / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(16, 10, 26, 0.90)';
    ctx.fillRect(x, topY, w, h);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, topY, w, h);

    ctx.font = '900 18px Impact, "Arial Black", sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'center';
    ctx.fillText('TOP 5 STREET BRAWLERS', centerX, topY + 28);

    ctx.font = 'bold 16px monospace';
    scores.slice(0, 5).forEach((entry, idx) => {
      const ry = topY + 62 + idx * 29;
      ctx.textAlign = 'left';
      ctx.fillStyle = idx === 0 ? '#ffe566' : '#e4ebf8';
      ctx.fillText(`${idx + 1}.  ${entry.initials.padEnd(3, ' ')}   STG ${entry.stage}`, x + 36, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = idx === 0 ? '#ff5c7c' : '#72e8ff';
      ctx.fillText(String(entry.score).padStart(7, '0'), x + w - 36, ry);
    });
    ctx.restore();
  }
}
