/**
 * RUCKUS THE HONEY BADGER — Main Arcade Game Engine
 * 3 Extended Stages (6 Waves each), Raster Sprite Atlases, 5-Layer Parallax,
 * Street Weapons, Boss Cutscenes, 90s Arcade BGM, Gamepad & Touch Controls, & Leaderboard.
 */
import { SpriteSheetLoader } from './render/atlas_loader.js';
import { EnvironmentRenderer } from './render/environment_renderer.js';
import { VFXManager } from './render/vfx.js';
import { UIRenderer } from './render/ui.js';
import { ArcadeAudio } from './core/audio.js';
import { InputManager } from './core/input.js';
import { Leaderboard } from './core/leaderboard.js';
import { Player } from './entities/player.js';
import { Enemy } from './entities/enemies.js';
import { StreetProp } from './entities/props.js';
import { LEVELS } from './levels/level_data.js';
import { STORY_SCENES } from './levels/story_data.js';
import { rollPerkDraft, PERK_RARITIES } from './core/perks.js';
import { pickQuip, pickComicImpactWord } from './core/quips.js';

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
    this.leaderboard = new Leaderboard();

    this.mode = 'loading'; // loading | intro_video | title | story | perk_draft | playing | paused | stage_clear | victory | gameover
    this.activeStory = null;
    this.storyBeatIndex = 0;
    this._afterStoryAction = null;
    this.titleScrollX = 0;
    this.draftCards = [];
    this.rerollsLeft = 1;
    this.levelIndex = 0;
    this.waveIndex = 0;
    this.waveActive = false;
    this.cameraX = 0;
    this.cameraLocked = false;
    this.lockCamX = 0;
    this.stageBannerTimer = 0;
    this.stageClearTimer = 0;
    this._transitioning = false;
    this.bossIntro = null; // { timer, title, subtitle, bossKey }
    this._scoreSubmitted = false;

    this.player = null;
    this.enemies = [];
    this.props = [];
    this.projectiles = [];

    this._lastTime = 0;
    this._bindControls();
  }

  _bindControls() {
    // Ensure any user keypress or tap immediately unlocks & starts active BGM (browser autoplay compliance)
    const resumeAudioOnGesture = () => {
      if (this.mode === 'title' || this.mode === 'playing' || this.mode === 'story' || this.mode === 'stage_clear') {
        this.audio.unlock();
      }
    };
    window.addEventListener('keydown', resumeAudioOnGesture);
    window.addEventListener('pointerdown', resumeAudioOnGesture);

    this.canvas.addEventListener('pointerdown', () => {
      this.audio.unlock();
      if (this.mode === 'title') {
        this._hideScoreModal();
        this.startStoryCampaign();
      } else if (this.mode === 'story') {
        this._advanceStory();
      } else if (this.mode === 'victory' || this.mode === 'gameover') {
        this._hideScoreModal();
        this.startStoryCampaign();
      }
    });

    const btnMute = document.getElementById('btn-mute');
    if (btnMute) {
      btnMute.addEventListener('click', () => {
        this.audio.muted = !this.audio.muted;
        btnMute.textContent = this.audio.muted ? 'SFX: OFF' : 'SFX: ON';
      });
    }

    const btnBgm = document.getElementById('btn-bgm');
    if (btnBgm) {
      btnBgm.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.setBgmMuted(!this.audio.bgmMuted);
        btnBgm.textContent = this.audio.bgmMuted ? 'BGM: OFF' : 'BGM: ON';
      });
    }

    const touchOverlay = document.getElementById('touch-controls');
    const btnTouch = document.getElementById('btn-touch');
    this._manualTouchOverride = null;

    const updateDeviceLayout = () => {
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse) and (hover: none)').matches;
      const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
      const isPhoneOrTablet = coarse || mobileUA || window.innerWidth <= 820;
      const isPortrait = window.innerHeight > window.innerWidth;

      document.body.classList.toggle('is-mobile', isPhoneOrTablet);
      document.body.classList.toggle('is-desktop', !isPhoneOrTablet);
      document.body.classList.toggle('is-portrait', isPortrait);
      document.body.classList.toggle('is-landscape', !isPortrait);

      if (touchOverlay) {
        const shouldShow = this._manualTouchOverride !== null ? this._manualTouchOverride : isPhoneOrTablet;
        touchOverlay.classList.toggle('enabled', shouldShow);
      }
      if (btnTouch) {
        const active = touchOverlay?.classList.contains('enabled');
        btnTouch.textContent = active ? 'PAD: ON' : 'PAD: OFF';
      }
    };

    updateDeviceLayout();
    window.addEventListener('resize', updateDeviceLayout);
    window.addEventListener('orientationchange', updateDeviceLayout);

    if (btnTouch && touchOverlay) {
      btnTouch.addEventListener('click', () => {
        const next = !touchOverlay.classList.contains('enabled');
        this._manualTouchOverride = next;
        updateDeviceLayout();
      });
    }

    // Bind virtual arcade touch buttons
    document.querySelectorAll('[data-action]').forEach((el) => {
      const action = el.getAttribute('data-action');
      const down = (e) => {
        e.preventDefault();
        this.audio.unlock();
        this.input.setVirtualAction(action, true);
      };
      const up = (e) => {
        e.preventDefault();
        this.input.setVirtualAction(action, false);
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    });

    // Stage select & Title header buttons
    const btnTitle = document.getElementById('btn-title');
    if (btnTitle) {
      btnTitle.addEventListener('click', () => {
        this._hideScoreModal();
        this.showTitleScreen();
      });
    }

    const stages = [
      ['btn-stage1', 0],
      ['btn-stage2', 1],
      ['btn-stage3', 2],
    ];
    for (const [id, idx] of stages) {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this._stopIntroVideo();
          this._hideTitleScreen();
          this._hideScoreModal();
          this.startNewGame(idx);
        });
      }
    }

    // Entry Video Controls
    const introVideo = document.getElementById('intro-video');
    const btnIntroSkip = document.getElementById('btn-intro-skip');
    const btnIntroSound = document.getElementById('btn-intro-sound');
    const introBar = document.getElementById('intro-progress-bar');

    if (btnIntroSkip) {
      btnIntroSkip.addEventListener('click', () => {
        this.audio.unlock();
        this._finishVideoOverlay();
      });
    }
    if (btnIntroSound && introVideo) {
      btnIntroSound.addEventListener('click', () => {
        introVideo.muted = false;
        introVideo.volume = 0.9;
        introVideo.play().catch(() => {});
        btnIntroSound.classList.add('hidden');
      });
    }
    if (introVideo) {
      introVideo.addEventListener('pointerdown', () => {
        if (this.mode !== 'intro_video') return;
        introVideo.muted = false;
        introVideo.volume = 0.92;
        btnIntroSound?.classList.add('hidden');
        if (introVideo.paused) introVideo.play().catch(() => {});
      });
      introVideo.addEventListener('ended', () => {
        this._finishVideoOverlay();
      });
      introVideo.addEventListener('error', () => {
        this._finishVideoOverlay();
      });
      introVideo.addEventListener('timeupdate', () => {
        if (introBar && introVideo.duration > 0) {
          introBar.style.width = `${Math.min(100, (introVideo.currentTime / introVideo.duration) * 100)}%`;
        }
      });
    }

    // Full Arcade Title Screen Menu Controls
    const setActiveMenu = (btnId, panelId) => {
      document.querySelectorAll('.arcade-menu .menu-btn').forEach((b) => b.classList.remove('active'));
      document.getElementById(btnId)?.classList.add('active');
      document.querySelectorAll('.title-panel').forEach((p) => p.classList.remove('visible'));
      document.getElementById(panelId)?.classList.add('visible');
    };

    document.getElementById('menu-start')?.addEventListener('click', () => {
      this.audio.unlock();
      this._hideTitleScreen();
      this.startStoryCampaign();
    });
    document.getElementById('menu-stages')?.addEventListener('click', () => setActiveMenu('menu-stages', 'panel-stages'));
    document.getElementById('menu-intro')?.addEventListener('click', () => setActiveMenu('menu-intro', 'panel-cinema'));
    document.getElementById('menu-scores')?.addEventListener('click', () => {
      this._populateTitleLeaderboard();
      setActiveMenu('menu-scores', 'panel-scores');
    });
    document.getElementById('menu-controls')?.addEventListener('click', () => setActiveMenu('menu-controls', 'panel-controls'));

    document.querySelectorAll('[data-play-video]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const src = btn.getAttribute('data-play-video');
        const title = btn.getAttribute('data-video-title') || 'WISE² CINEMA';
        const sub = btn.getAttribute('data-video-sub') || '';
        this.audio.stopBGM();
        this._hideTitleScreen();
        this.playCutsceneVideo(src, {
          tag: title,
          subtitleTitle: title,
          subtitleText: sub,
          allowMutedFallback: false,
          onDone: () => this.showTitleScreen(),
        });
      });
    });

    document.querySelectorAll('[data-start-stage]').forEach((card) => {
      card.addEventListener('click', () => {
        const idx = Number(card.getAttribute('data-start-stage')) || 0;
        this.audio.unlock();
        this._hideTitleScreen();
        this.startNewGame(idx);
      });
    });

    // Reroll button & number keys [1][2][3] for Roguelite 3-Card Street Mutation Draft
    document.getElementById('btn-perk-reroll')?.addEventListener('click', () => {
      if (this.mode !== 'perk_draft' || this.rerollsLeft <= 0) return;
      this.rerollsLeft--;
      this.audio.playPickup();
      this._renderPerkDraftCards();
    });

    window.addEventListener('keydown', (e) => {
      if (this.mode !== 'perk_draft') return;
      if (e.key === '1' && this.draftCards[0]) this._pickPerk(0);
      else if (e.key === '2' && this.draftCards[1]) this._pickPerk(1);
      else if (e.key === '3' && this.draftCards[2]) this._pickPerk(2);
    });

    // High-score modal submit
    const form = document.getElementById('score-form');
    const inputEl = document.getElementById('score-initials');
    if (form && inputEl) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this.player && !this._scoreSubmitted) {
          this.leaderboard.addScore(inputEl.value, this.player.score, this.levelIndex + 1);
          this._scoreSubmitted = true;
        }
        this._hideScoreModal();
      });
    }
  }

  _showScoreModalIfEligible() {
    if (!this.player || this._scoreSubmitted) return;
    if (!this.leaderboard.isHighScore(this.player.score)) return;
    const modal = document.getElementById('score-modal');
    const inputEl = document.getElementById('score-initials');
    if (modal) {
      modal.classList.add('visible');
      if (inputEl) {
        inputEl.value = 'RCK';
        inputEl.focus();
        inputEl.select();
      }
    }
  }

  _hideScoreModal() {
    const modal = document.getElementById('score-modal');
    if (modal) modal.classList.remove('visible');
  }

  async init() {
    await Promise.all([
      this.loader.loadAtlas('ruckus', './assets/sprites/ruckus/ruckus_master.png', './assets/sprites/ruckus/ruckus_master.json'),
      this.loader.loadAtlas('ruckus_weapons', './assets/sprites/ruckus/ruckus_weapons_master.png', './assets/sprites/ruckus/ruckus_weapons_master.json'),
      this.loader.loadAtlas('enemies', './assets/sprites/enemies/enemies_master.png', './assets/sprites/enemies/enemies_master.json'),
      this.loader.loadAtlas('props_vfx', './assets/sprites/props/props_vfx_master.png', './assets/sprites/props/props_vfx_master.json'),
      this.ui.loadPortraits(),
      this.env.loadLevel('level1'),
    ]);

    await this.setupLevel(0, true);
    this._populateTitleLeaderboard();
    this.playIntroVideo(true);
    this._lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _populateTitleLeaderboard() {
    const list = document.getElementById('title-leaderboard-list');
    if (!list) return;
    list.innerHTML = '';
    this.leaderboard.getTopScores().forEach((entry, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>#${i + 1}  ${entry.initials}  (STG ${entry.stage})</span><span>${String(entry.score).padStart(7, '0')}</span>`;
      list.appendChild(li);
    });
  }

  playIntroVideo(allowMutedFallback = true) {
    this.playCutsceneVideo('./assets/video/intro.mp4', {
      tag: 'WISE² PRESENTS  •  OFFICIAL ENTRY FILM',
      allowMutedFallback,
      onDone: () => this.showTitleScreen(),
    });
  }

  playCutsceneVideo(src, opts = {}) {
    const overlay = document.getElementById('intro-video-overlay');
    const video = document.getElementById('intro-video');
    const soundBtn = document.getElementById('btn-intro-sound');
    const bar = document.getElementById('intro-progress-bar');
    const tagEl = document.getElementById('intro-tag');
    const subBar = document.getElementById('intro-subtitle-bar');
    const subTitle = document.getElementById('intro-subtitle-title');
    const subText = document.getElementById('intro-subtitle-text');

    // Cancel any previous pending playback token so rapid switches never race
    this._videoPlayToken = (this._videoPlayToken || 0) + 1;
    const token = this._videoPlayToken;

    this._onVideoDone = opts.onDone || (() => this.showTitleScreen());
    if (!overlay || !video) {
      this._finishVideoOverlay();
      return;
    }

    // Pause BGM cleanly while the CGI cutscene's own cinematic audio plays
    this.audio.bgmAudio.pause();
    this.mode = 'intro_video';
    overlay.classList.add('visible');
    if (tagEl) tagEl.textContent = opts.tag || 'WISE² CINEMA';
    if (bar) bar.style.width = '0%';

    if (subBar && opts.subtitleTitle) {
      subBar.classList.remove('hidden');
      if (subTitle) subTitle.textContent = opts.subtitleTitle;
      if (subText) subText.textContent = opts.subtitleText || '';
    } else if (subBar) {
      subBar.classList.add('hidden');
    }

    // Only show intro_poster.jpg for intro.mp4 (never freeze old poster over other cutscenes)
    video.poster = src.includes('intro.mp4') ? './assets/video/intro_poster.jpg' : '';
    video.pause();
    soundBtn?.classList.add('hidden');

    const startPlayback = () => {
      if (token !== this._videoPlayToken || this.mode !== 'intro_video') return;
      try {
        video.currentTime = 0;
      } catch {
        // ignore if not seekable yet
      }
      video.muted = false;
      video.volume = 0.92;
      const p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (token !== this._videoPlayToken || this.mode !== 'intro_video') return;
          if (opts.allowMutedFallback !== false) {
            video.muted = true;
            soundBtn?.classList.remove('hidden');
            video.play().catch(() => {});
          }
        });
      }
    };

    if (video.getAttribute('data-current-src') !== src) {
      video.setAttribute('data-current-src', src);
      video.src = src;
      video.load();
      video.addEventListener('canplay', startPlayback, { once: true });
    } else if (video.readyState >= 2) {
      startPlayback();
    } else {
      video.addEventListener('canplay', startPlayback, { once: true });
    }
  }

  _finishVideoOverlay() {
    this._videoPlayToken = (this._videoPlayToken || 0) + 1;
    this._stopIntroVideo();
    const cb = this._onVideoDone;
    this._onVideoDone = null;
    if (cb) cb();
  }

  _stopIntroVideo() {
    const overlay = document.getElementById('intro-video-overlay');
    const video = document.getElementById('intro-video');
    if (video) {
      video.pause();
      try { video.currentTime = 0; } catch {}
    }
    if (overlay) overlay.classList.remove('visible');
  }

  showTitleScreen() {
    this._stopIntroVideo();
    this.mode = 'title';
    this.audio.unlock();
    this.audio.startBGM('stage1');
    this._populateTitleLeaderboard();
    document.querySelectorAll('.arcade-menu .menu-btn').forEach((b) => b.classList.remove('active'));
    document.getElementById('menu-start')?.classList.add('active');
    document.querySelectorAll('.title-panel').forEach((p) => p.classList.remove('visible'));
    document.getElementById('panel-hero')?.classList.add('visible');
    document.getElementById('title-screen')?.classList.add('visible');
  }

  _hideTitleScreen() {
    document.getElementById('title-screen')?.classList.remove('visible');
  }

  showStory(sceneKey, onContinue) {
    const scene = STORY_SCENES[sceneKey] || null;
    if (!scene) {
      if (onContinue) onContinue();
      return;
    }

    const openComicBeats = () => {
      if (scene.beats && scene.beats.length > 0) {
        this.activeStory = scene;
        this.storyBeatIndex = 0;
        this._afterStoryAction = onContinue;
        this.mode = 'story';
        this.audio.unlock();
        if (!this.audio.bgmMuted && this.audio.bgmAudio.paused) {
          this.audio.startBGM(LEVELS[this.levelIndex]?.bgmTheme || 'stage1');
        }
      } else if (onContinue) {
        onContinue();
      }
    };

    if (scene.video) {
      this.playCutsceneVideo(scene.video, {
        tag: `WISE² STORY CINEMA  •  ${scene.chapter}`,
        subtitleTitle: scene.chapter,
        subtitleText: scene.objective,
        allowMutedFallback: true,
        onDone: openComicBeats,
      });
      return;
    }
    openComicBeats();
  }

  _advanceStory() {
    if (this.activeStory?.beats && this.storyBeatIndex + 1 < this.activeStory.beats.length) {
      this.storyBeatIndex++;
      this.audio.playPickup();
      return;
    }
    const fn = this._afterStoryAction;
    this.activeStory = null;
    this.storyBeatIndex = 0;
    this._afterStoryAction = null;
    if (fn) fn();
  }

  startStoryCampaign() {
    this.audio.startBGM('stage1');
    this.showStory('intro', () => {
      this.startNewGame(0);
    });
  }

  async startNewGame(startLevel = 0) {
    this._scoreSubmitted = false;
    // Start BGM synchronously inside the user click/key gesture BEFORE awaiting level load
    this.audio.unlock();
    this.audio.startBGM(LEVELS[startLevel].bgmTheme || 'stage1');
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
      this.player.heal(50);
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
    this.bossIntro = null;
    this.rerollsLeft = 1;
    this._hidePerkDraft();
    this.vfx.spawnSpeechBubble(this.player, pickQuip('stage_start'), { force: true, duration: 2.8 });
  }

  _openPerkDraft() {
    this.draftCards = rollPerkDraft(this.player.perks, 3);
    if (this.draftCards.length === 0) return;
    this.mode = 'perk_draft';
    this.audio.playPickup();
    this._renderPerkDraftCards();
    document.getElementById('perk-draft-overlay')?.classList.add('visible');
  }

  _renderPerkDraftCards() {
    const grid = document.getElementById('perk-cards-grid');
    const rerollBtn = document.getElementById('btn-perk-reroll');
    if (rerollBtn) {
      rerollBtn.disabled = this.rerollsLeft <= 0;
      rerollBtn.textContent = `🎲 REROLL DECK (${this.rerollsLeft} LEFT)`;
    }
    if (!grid) return;
    grid.innerHTML = '';
    this.draftCards.forEach((perk, idx) => {
      const rar = PERK_RARITIES[perk.rarity] || PERK_RARITIES.STREET;
      const curStacks = this.player.perkStacks(perk.id);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `perk-card rarity-${perk.rarity}`;
      card.innerHTML = `
        <div class="perk-card-top">
          <span class="perk-key">[${idx + 1}]</span>
          <span class="perk-rarity-pill" style="color:${rar.color}">${rar.label}</span>
        </div>
        <div class="perk-icon">${perk.icon}</div>
        <div class="perk-name">${perk.name}</div>
        <div class="perk-tag">${perk.tag}</div>
        <div class="perk-desc">${perk.desc}</div>
        <div class="perk-stack-note">${curStacks > 0 ? `UPGRADE TO LV.${curStacks + 1} / ${perk.maxStacks}` : `NEW MUTATION (MAX LV.${perk.maxStacks})`}</div>
      `;
      card.addEventListener('click', () => this._pickPerk(idx));
      grid.appendChild(card);
    });
  }

  _pickPerk(idx) {
    const perk = this.draftCards[idx];
    if (!perk) return;
    this.player.addPerk(perk);
    this._hidePerkDraft();
    this.mode = 'playing';
    this.vfx.spawnShockwave(this.player.x, this.player.y - 60, 1.15);
    this.vfx.spawnDamageNumber(this.player.x, this.player.y - 165, `${perk.icon} ${perk.name}!`, '#ffe566', true);
    this.vfx.spawnSpeechBubble(this.player, pickQuip('perk_pick'), { force: true });
    this.audio.playZeroFear();
  }

  _hidePerkDraft() {
    document.getElementById('perk-draft-overlay')?.classList.remove('visible');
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
      const bossStoryKey = this.levelIndex === 0 ? 'boss1_banter' : (this.levelIndex === 1 ? 'boss2_banter' : 'boss3_banter');
      this.audio.playBossWarning();
      this.audio.startBGM('boss');
      this.showStory(bossStoryKey, () => {
        this.mode = 'playing';
        this.bossIntro = {
          timer: 1.8,
          title: wave.bossTitle || 'BOSS BATTLE',
          subtitle: wave.bossSubtitle || 'DEFEAT THE STAGE BOSS',
          bossKey: wave.bossKey || 'big_lou',
        };
        this.vfx.triggerCameraImpulse(0, -1, 16);
        this.vfx.spawnSpeechBubble(this.player, pickQuip('boss'), { shout: true, force: true, duration: 2.8 });
      });
    }
  }

  _resolveCombat() {
    const box = this.player.getActiveAttackBox();
    if (!box) return;

    const propsSheet = this.loader.getSheet('props_vfx');
    const spawnPickup = (x, y, type = 'honey_jar') => {
      this.props.push(new StreetProp(propsSheet, type, x, y));
    };

    let hitSomethingWithWeapon = false;

    // Hit enemies
    for (const e of this.enemies) {
      if (e.state === 'dead' || this.player.hitTargets.has(e)) continue;
      if (e.x >= box.x0 - 30 && e.x <= box.x1 + 30 && Math.abs(e.y - box.y) <= box.depth) {
        this.player.hitTargets.add(e);
        const knockDir = e.x >= this.player.x ? 1 : -1;
        if (e.takeHit(box.dmg, knockDir, box.knockX, box.launchZ, box.heavy, this.vfx, this.audio)) {
          this.player.registerHit(box.dmg, this.vfx);
          this.player.addRage(box.rage);
          if (box.isCrit) {
            this.vfx.spawnDamageNumber(e.x, e.y - 155, 'CRIT!', '#ffe566', true);
          } else if (box.heavy || box.usedWeapon) {
            const comicWord = pickComicImpactWord(box.weaponType, box.heavy);
            if (comicWord && Math.random() < 0.55) {
              this.vfx.spawnDamageNumber(e.x + knockDir * 16, e.y - 148, comicWord, box.usedWeapon ? '#72e8ff' : '#ffe566', true);
            }
          }
          if (box.usedWeapon) {
            hitSomethingWithWeapon = true;
            this.audio.playHit(true, true);
          }

          // PERK: Inferno Knuckles (fire burn DoT)
          const burnStacks = this.player.perkStacks('inferno_knuckles');
          if (burnStacks > 0) e.ignite(6 * burnStacks, 3.0);

          // PERK: Demolition Bowler (heavy knockback turns enemy into bowling ball)
          if (box.heavy && this.player.perkStacks('bowling_knockback') > 0 && !e.isBoss) {
            e.bowlingTimer = 0.48;
          }

          // PERK: High-Voltage Chain Lightning (arcs to 2 nearby enemies)
          const arcStacks = this.player.perkStacks('chain_lightning');
          if (arcStacks > 0) {
            const nearby = this.enemies
              .filter((other) => other !== e && other.state !== 'dead' && Math.hypot(other.x - e.x, other.y - e.y) < 280)
              .slice(0, 2);
            for (const target of nearby) {
              const arcDmg = Math.max(6, Math.round(box.dmg * (0.45 + arcStacks * 0.15)));
              this.vfx.spawnLightningArc(e.x, e.y - 88, target.x, target.y - 88);
              target.takeHit(arcDmg, target.x >= e.x ? 1 : -1, 60, 0, false, this.vfx, null);
              if (target.hp <= 0) this.player.score += target.score;
            }
          }

          // PERK: Crimson Afterimage Echo Strike on Dash Tackle / Kick
          const cloneStacks = this.player.perkStacks('shadow_clone');
          if (cloneStacks > 0 && (box.type === 'dash_tackle' || box.type === 'kick') && e.state !== 'dead') {
            const echoDmg = Math.round(box.dmg * 0.45 * cloneStacks);
            e.takeHit(echoDmg, knockDir, 60, 0, false, this.vfx, null);
            this.vfx.spawnDamageNumber(e.x + knockDir * 18, e.y - 135, `ECHO +${echoDmg}`, '#ff4d88', false);
          }

          // PERK: Cyclone Uppercut pulls nearby enemies inward & juggles them
          const cycStacks = this.player.perkStacks('cyclone_uppercut');
          if (cycStacks > 0 && box.type === 'uppercut') {
            this.vfx.spawnShockwave(this.player.x + this.player.facing * 60, this.player.y - 70, 1.15);
            for (const other of this.enemies) {
              if (other !== e && other.state !== 'dead' && Math.hypot(other.x - this.player.x, other.y - this.player.y) < 260) {
                other.x += (this.player.x + this.player.facing * 75 - other.x) * 0.55;
                other.takeHit(10 * cycStacks, knockDir, 40, 290, false, this.vfx, null);
              }
            }
          }

          if (e.hp <= 0) {
            this.player.score += e.score;
          }
        }
      }
    }

    // Hit destructible street props
    for (const prop of this.props) {
      if (prop.isPickup || prop.smashed || this.player.hitTargets.has(prop)) continue;
      if (prop.x >= box.x0 - 24 && prop.x <= box.x1 + 24 && Math.abs(prop.y - box.y) <= box.depth + 10) {
        this.player.hitTargets.add(prop);
        const wasHydrant = prop.type === 'hydrant' && !prop.smashed;
        prop.takeHit(box.dmg, this.vfx, this.audio, spawnPickup);
        if (wasHydrant && prop.smashed) {
          this.vfx.spawnSpeechBubble(this.player, pickQuip('hydrant_smash'), { force: true });
        }
        if (box.usedWeapon) hitSomethingWithWeapon = true;
      }
    }

    if (hitSomethingWithWeapon) {
      this.player.consumeWeaponUse(this.vfx);
    }
  }

  _update(dt) {
    this.input.pollGamepad();
    this.env.update(dt);

    if (this.mode === 'intro_video') {
      if (this.input.consume('start') || this.input.consume('pause')) {
        this.audio.unlock();
        this._finishVideoOverlay();
      }
      this.input.clearPressed();
      return;
    }

    if (this.mode === 'title') {
      this.titleScrollX += 46 * dt;
      if (this.input.consume('start')) {
        this.audio.unlock();
        this._hideTitleScreen();
        this.startStoryCampaign();
      }
      this.input.clearPressed();
      return;
    }

    if (this.mode === 'victory' || this.mode === 'gameover') {
      if (this.player) this.player.anim.update(dt);
      if (this.input.consume('start')) {
        this.audio.unlock();
        this._hideScoreModal();
        this.showTitleScreen();
      }
      this.input.clearPressed();
      return;
    }

    if (this.mode === 'story') {
      if (this.input.consume('start') || this.input.consume('jump') || this.input.consume('punch')) {
        this.audio.unlock();
        this._advanceStory();
      }
      this.input.clearPressed();
      return;
    }

    if (this.mode === 'perk_draft') {
      this.input.clearPressed();
      return;
    }

    // Pause toggle (Esc / P)
    if (this.mode === 'paused') {
      if (this.input.consume('pause') || this.input.consume('start')) {
        this.mode = 'playing';
      }
      this.input.clearPressed();
      return;
    }
    if (this.mode === 'playing' && this.input.consume('pause')) {
      this.mode = 'paused';
      this.input.clearPressed();
      return;
    }

    // Pause combat briefly during dramatic Boss Warning cutscene splash
    if (this.bossIntro && this.bossIntro.timer > 0) {
      this.bossIntro.timer = Math.max(0, this.bossIntro.timer - dt);
      this.vfx.stepHitStop(dt);
      if (this.bossIntro.timer <= 0) this.bossIntro = null;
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

    // Stage clear transition to Next Stage or Victory (guarded against async race conditions)
    if (this.mode === 'stage_clear') {
      this.player.state = 'victory';
      this.player.update(dt, this.input, { minX: this.cameraX + 48, maxX: this.cameraX + VIEW_W - 48 }, this.vfx, this.audio);
      this.vfx.update(dt);
      this.stageClearTimer -= dt;
      if (this.stageClearTimer <= 0 && !this._transitioning) {
        if (this.levelIndex + 1 < LEVELS.length) {
          this._transitioning = true;
          const nextIdx = this.levelIndex + 1;
          const storyKey = nextIdx === 1 ? 'stage2_intro' : 'stage3_intro';
          this.setupLevel(nextIdx, false).then(() => {
            this._transitioning = false;
            this.showStory(storyKey, () => {
              this.mode = 'playing';
              this.audio.startBGM(LEVELS[nextIdx].bgmTheme || 'stage1');
            });
          });
        } else {
          this.showStory('ending', () => {
            this.mode = 'victory';
            this.audio.stopBGM();
            this._showScoreModalIfEligible();
          });
        }
      }
      return;
    }

    // Camera follow / wave arena lock (never allow player to outrun next wave or leave stage bounds)
    const nextWavePeek = !this.waveActive && this.waveIndex < lvl.waves.length ? lvl.waves[this.waveIndex] : null;
    const minX = this.cameraLocked ? this.lockCamX + 48 : 48;
    const maxX = this.cameraLocked
      ? this.lockCamX + VIEW_W - 48
      : (nextWavePeek ? Math.min(lvl.length - 60, nextWavePeek.triggerX + 120) : lvl.length - 60);

    this.player.update(dt, this.input, { minX, maxX }, this.vfx, this.audio);

    if (this.player.hp <= 0) {
      this.mode = 'gameover';
      this.audio.stopBGM();
      this.audio.playKO(true);
      this._showScoreModalIfEligible();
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

    // PERK: Iron Skin Counter Thorns Shockwave
    if (this.player.pendingThornsBlast) {
      this.player.pendingThornsBlast = false;
      const thStacks = this.player.perkStacks('thorns_counter');
      this.vfx.spawnShockwave(this.player.x, this.player.y - 65, 1.2);
      for (const e of this.enemies) {
        if (e.state !== 'dead' && Math.hypot(e.x - this.player.x, e.y - this.player.y) < 190) {
          e.takeHit(16 * thStacks, e.x >= this.player.x ? 1 : -1, 180, 140, false, this.vfx, this.audio);
        }
      }
    }

    // PERK: Zero Fear Chrono Bullet-Time slows enemies & projectiles to 42% speed
    const bulletTime = this.player.isOverdrive && this.player.perkStacks('bullet_time') > 0;
    this.vfx.bulletTimeActive = bulletTime;
    const enemyDt = bulletTime ? dt * 0.42 : dt;

    // Update enemies
    const arenaBounds = { minX: this.cameraX + 32, maxX: this.cameraX + VIEW_W - 32 };
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(enemyDt, this.player, this.projectiles, arenaBounds, this.vfx, this.audio);

      // PERK: Demolition Bowler — knocked-back enemy slams into other enemies!
      if (e.bowlingTimer > 0 && Math.abs(e.vx) > 70) {
        const bowlStacks = this.player.perkStacks('bowling_knockback');
        for (const other of this.enemies) {
          if (other !== e && other.state !== 'dead' && Math.abs(other.x - e.x) < 46 && Math.abs(other.y - e.y) < 36) {
            e.bowlingTimer = 0;
            other.takeHit(22 * bowlStacks, Math.sign(e.vx) || 1, 210, 180, true, this.vfx, this.audio);
            this.vfx.spawnDamageNumber(other.x, other.y - 140, 'STRIKE!', '#ff9233', true);
            break;
          }
        }
      }

      if (!e.alive) this.enemies.splice(i, 1);
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.update(enemyDt, this.player, this.vfx, this.audio);
      if (!pr.alive) this.projectiles.splice(i, 1);
    }

    // Update props & hydrants
    for (let i = this.props.length - 1; i >= 0; i--) {
      const prop = this.props[i];
      prop.update(dt, this.player, this.enemies, this.vfx, this.audio);
      if (!prop.alive) this.props.splice(i, 1);
    }

    // Check wave completion -> Trigger 3-Card Roguelite Street Mutation Draft after Waves 1, 3, 5, 7!
    if (this.waveActive && this.enemies.every((e) => e.state === 'dead')) {
      this.waveActive = false;
      this.cameraLocked = false;
      this.waveIndex++;

      if (this.waveIndex >= lvl.waves.length) {
        this.mode = 'stage_clear';
        this.stageClearTimer = 2.4;
        this.vfx.spawnDamageNumber(this.player.x, this.player.y - 165, 'STAGE CLEAR!', '#ffe566', true);
        this.vfx.spawnSpeechBubble(this.player, pickQuip('wave_clear'), { shout: true, force: true });
      } else if (this.waveIndex === 1 || this.waveIndex === 3 || this.waveIndex === 5 || this.waveIndex === 7) {
        this._openPerkDraft();
      } else {
        this.vfx.spawnSpeechBubble(this.player, pickQuip('wave_clear'), { force: true });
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

    const camX = this.mode === 'title' ? this.titleScrollX : (this.cameraX + this.vfx.camOffsetX);
    const camY = this.vfx.camOffsetY;
    const weaponSheet = this.loader.getSheet('ruckus_weapons');

    ctx.save();
    ctx.translate(0, Math.round(camY));

    // Layers 1-4: Sky, Far Skyline, Midground Buildings, Street Playfield + Additive Light Pools
    this.env.renderBackground(ctx, camX, VIEW_W, VIEW_H);

    // 2.5D Y-lane depth-sorted render list (props + enemies + Ruckus + projectiles)
    const drawList = [];
    for (const p of this.props) drawList.push({ y: p.y, draw: () => p.render(ctx, camX, this.env) });
    for (const e of this.enemies) drawList.push({ y: e.y, draw: () => e.render(ctx, camX, this.env) });
    if (this.player) drawList.push({ y: this.player.y, draw: () => this.player.render(ctx, camX, this.env, weaponSheet) });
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

    if (this.mode === 'playing' || this.mode === 'stage_clear' || this.mode === 'paused' || this.mode === 'perk_draft') {
      const enemiesLeft = this.enemies.filter((e) => e.state !== 'dead').length;
      const stageProgress = Math.max(0, Math.min(1, this.player.x / Math.max(1, lvl.length - 400)));
      this.ui.renderHUD(ctx, VIEW_W, VIEW_H, {
        player: this.player,
        boss: activeBoss,
        levelInfo: lvl,
        waveIndex: this.waveIndex,
        totalWaves: lvl.waves.length,
        enemiesLeft,
        stageProgress,
        canAdvance,
        stageBannerTimer: this.stageBannerTimer,
        bossIntro: this.bossIntro,
        stageClearMode: this.mode === 'stage_clear',
        paused: this.mode === 'paused',
      });
    } else if (this.mode === 'story') {
      this.ui.renderStoryScene(ctx, VIEW_W, VIEW_H, this.activeStory, this.storyBeatIndex);
    } else if (this.mode === 'victory' || this.mode === 'gameover') {
      this.ui.renderOverlay(ctx, VIEW_W, VIEW_H, this.mode, this.player, this.leaderboard.getTopScores());
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, (now - this._lastTime) / 1000);
    this._lastTime = now;
    // Only show mobile touch controls during active combat (never blocking Title, Cutscenes, or Perk Draft!)
    document.body.classList.toggle('in-gameplay', this.mode === 'playing' || this.mode === 'stage_clear');
    this._update(dt);
    this._render();
    requestAnimationFrame((t) => this._loop(t));
  }
}

const canvas = document.getElementById('game-canvas');
const game = new RuckusGame(canvas);
window.__RUCKUS_GAME__ = game;
game.init();
