import { WORLD_HEIGHT, SPRING_VELOCITY, CAMERA_LERP } from './constants.js';
import { LEVELS, BONUS_LEVELS, THEMES } from './levels.js';
import { CHARACTERS } from './characters.js';
import { Player, getCharacterImage } from './player.js';
import { ParticleSystem } from './particles.js';
import { InputManager } from './input.js';
import { AudioManager } from './audio.js';
import { renderBackground } from './background.js';
import { renderLevel } from './levelRenderer.js';
import { clamp, aabbOverlap } from './utils.js';

const STORAGE_KEY = 'bounceQuest.progress.v1';
const MUTE_KEY = 'bounceQuest.muted';
const MUSIC_MUTE_KEY = 'bounceQuest.musicMuted';

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.levels)) {
        // Pad or trim to the current level count instead of discarding
        // everything, so a future change to the number of levels doesn't
        // wipe existing progress.
        const levels = data.levels.slice(0, LEVELS.length);
        while (levels.length < LEVELS.length) levels.push({ stars: 0, bestTime: null });
        const unlocked = Math.min(Number(data.unlocked) || 0, LEVELS.length - 1);

        const bonusLevels = Array.isArray(data.bonusLevels) ? data.bonusLevels.slice(0, BONUS_LEVELS.length) : [];
        while (bonusLevels.length < BONUS_LEVELS.length) bonusLevels.push({ stars: 0 });

        const coins = Math.max(0, Number(data.coins) || 0);
        const unlockedCharacters = Array.isArray(data.unlockedCharacters) && data.unlockedCharacters.length
          ? data.unlockedCharacters.filter((id) => CHARACTERS.some((c) => c.id === id))
          : [];
        // Every free character (cost 0) is always available, not just the
        // very first one in the list - e.g. both the realistic and classic
        // starter looks.
        for (const ch of CHARACTERS) {
          if (ch.cost === 0 && !unlockedCharacters.includes(ch.id)) unlockedCharacters.push(ch.id);
        }
        const selectedCharacter = unlockedCharacters.includes(data.selectedCharacter)
          ? data.selectedCharacter
          : CHARACTERS[0].id;

        return { unlocked, levels, bonusLevels, coins, unlockedCharacters, selectedCharacter };
      }
    }
  } catch (e) {
    /* ignore */
  }
  return {
    unlocked: 0,
    levels: LEVELS.map(() => ({ stars: 0, bestTime: null })),
    bonusLevels: BONUS_LEVELS.map(() => ({ stars: 0 })),
    coins: 0,
    unlockedCharacters: CHARACTERS.filter((ch) => ch.cost === 0).map((ch) => ch.id),
    selectedCharacter: CHARACTERS[0].id,
  };
}

function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (e) {
    /* ignore */
  }
}

function starsHTML(count) {
  let s = '';
  for (let i = 0; i < 3; i++) {
    s += `<span class="star${i < count ? ' filled' : ''}">★</span>`;
  }
  return s;
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = new AudioManager();
    this.input = new InputManager();
    this.particles = new ParticleSystem();

    this.progress = loadProgress();

    this.state = 'title';
    this.currentLevelIndex = 0;
    this.isBonus = false;
    this.currentBonusIndex = null;
    this.level = LEVELS[0];
    this.player = new Player(this.level.playerStart.x, this.level.playerStart.y, this.getSelectedPalette());
    this.camera = { x: 0 };
    this.collectedStars = new Set();
    this.springOverlap = this.level.springs.map(() => false);
    this.springStates = this.level.springs.map(() => 0);
    this.time = 0;
    this.globalTime = 0;
    this.respawning = false;
    this.respawnTimeout = null;
    this.runDustTimer = 0;

    this.scale = 1;
    this.visibleWidth = 0;

    this.cacheDom();
    this.worldsMeta = this.computeWorldsMeta();
    this.bindUI();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));

    this.updateCoinDisplay();
    this.showScreen('title');

    this.lastTime = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  }

  cacheDom() {
    const id = (x) => document.getElementById(x);
    this.dom = {
      titleScreen: id('title-screen'),
      levelSelect: id('level-select'),
      worldLevelsScreen: id('world-levels-screen'),
      characterScreen: id('character-screen'),
      hud: id('hud'),
      controls: id('controls'),
      pauseScreen: id('pause-screen'),
      completeScreen: id('complete-screen'),
      respawnFlash: id('respawn-flash'),
      rotateHint: id('rotate-hint'),
      worldGrid: id('world-grid'),
      worldLevelsTitle: id('world-levels-title'),
      levelGrid: id('level-grid'),
      characterGrid: id('character-grid'),
      starCount: id('star-count'),
      starTotal: id('star-total'),
      hudLevelName: id('hud-level-name'),
      hudTime: id('hud-time'),
      levelToast: id('level-toast'),
      completeTitle: id('complete-title'),
      completeStars: id('complete-stars'),
      completeTime: id('complete-time'),
      completeNextBtn: id('complete-next-btn'),
    };
  }

  bindUI() {
    const a = this.audio;
    const initAudio = () => {
      a.init();
      a.resume();
      a.startMusic();
    };
    // Multiple gesture types so the very first tap/keypress unlocks audio
    // even on browsers where one event type doesn't count as a "user
    // gesture" for autoplay purposes.
    ['pointerdown', 'touchend', 'keydown'].forEach((evt) =>
      window.addEventListener(evt, initAudio, { once: true })
    );
    // iOS suspends the AudioContext when the page is backgrounded; resume
    // it when the player comes back so music/SFX keep working.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) a.resume();
    });

    const muted = localStorage.getItem(MUTE_KEY) === 'true';
    a.setMuted(muted);
    document.querySelectorAll('.mute-btn').forEach((btn) => {
      btn.textContent = muted ? '\u{1F507}' : '\u{1F50A}';
      btn.addEventListener('click', () => {
        const m = !a.muted;
        a.setMuted(m);
        localStorage.setItem(MUTE_KEY, String(m));
        document.querySelectorAll('.mute-btn').forEach((b) => (b.textContent = m ? '\u{1F507}' : '\u{1F50A}'));
        a.click();
      });
    });

    const musicMuted = localStorage.getItem(MUSIC_MUTE_KEY) === 'true';
    a.setMusicMuted(musicMuted);
    document.querySelectorAll('.music-btn').forEach((btn) => {
      btn.classList.toggle('muted', musicMuted);
      btn.addEventListener('click', () => {
        const m = !a.musicMuted;
        a.setMusicMuted(m);
        localStorage.setItem(MUSIC_MUTE_KEY, String(m));
        document.querySelectorAll('.music-btn').forEach((b) => b.classList.toggle('muted', m));
        a.click();
      });
    });

    document.getElementById('play-btn').addEventListener('click', () => {
      a.click();
      this.goToCurrentWorldLevels();
    });

    document.querySelectorAll('.back-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        a.click();
        this.goToTitle();
      });
    });

    document.querySelectorAll('.world-back-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        a.click();
        this.goToLevelSelect();
      });
    });

    document.querySelectorAll('.characters-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        a.click();
        this.goToCharacterScreen();
      });
    });

    document.querySelectorAll('.character-back-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        a.click();
        this.goToLevelSelect();
      });
    });

    document.getElementById('pause-btn').addEventListener('click', () => {
      a.click();
      this.pause();
    });
    document.getElementById('resume-btn').addEventListener('click', () => {
      a.click();
      this.resume();
    });
    document.getElementById('restart-btn').addEventListener('click', () => {
      a.click();
      this.restartLevel();
    });
    document.getElementById('pause-menu-btn').addEventListener('click', () => {
      a.click();
      this.goToWorldLevels(this.level.world);
    });

    document.getElementById('complete-replay-btn').addEventListener('click', () => {
      a.click();
      this.restartLevel();
    });
    document.getElementById('complete-next-btn').addEventListener('click', () => {
      a.click();
      this.startLevel(this.currentLevelIndex + 1);
    });
    document.getElementById('complete-menu-btn').addEventListener('click', () => {
      a.click();
      this.goToWorldLevels(this.level.world);
    });
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.scale = this.canvas.height / WORLD_HEIGHT;
    this.visibleWidth = this.canvas.width / this.scale;

    const isPortrait = h > w;
    const isSmall = Math.min(w, h) < 620;
    this.dom.rotateHint.classList.toggle('hidden', !(isPortrait && isSmall));
  }

  loop(now) {
    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.033);

    this.globalTime += dt;
    this.particles.update(dt);
    this.audio.tickMusic();

    if (this.state === 'playing') {
      if (!this.respawning) this.updatePlaying(dt);
    } else {
      this.player.idleTick(dt);
    }

    this.input.endFrame();
    this.render();

    requestAnimationFrame(this.loop.bind(this));
  }

  updatePlaying(dt) {
    // The timer only starts once the player first moves or jumps, so
    // reading the level layout costs nothing.
    if (!this.timerStarted &&
        (this.input.left || this.input.right || this.input.jumpHeld || this.input.jumpPressed)) {
      this.timerStarted = true;
    }
    if (this.timerStarted) {
      this.time += dt;
      this.dom.hudTime.textContent = this.time.toFixed(1) + 's';
    }

    for (const p of this.level.platforms) {
      if (p.type === 'moving') {
        const prevX = p.x;
        const prevY = p.y;
        const off = Math.sin(this.globalTime * p.speed + p.phase) * p.amplitude;
        if (p.axis === 'x') p.x = p.baseX + off;
        else p.y = p.baseY + off;
        p.dx = p.x - prevX;
        p.dy = p.y - prevY;
      }
    }

    for (let i = 0; i < this.springStates.length; i++) {
      if (this.springStates[i] > 0) this.springStates[i] -= dt;
    }

    const player = this.player;
    player.update(dt, this.input, this.level.platforms);

    if (player.justJumped) {
      this.audio.jump();
      this.particles.dust(player.x + player.w / 2, player.y + player.h, 5);
    }
    if (player.justLanded) {
      this.audio.land();
      this.particles.dust(player.x + player.w / 2, player.y + player.h, 8);
    }
    if (player.justStepped) {
      this.audio.footstep();
    }
    if (player.grounded && Math.abs(player.vx) > 30) {
      this.runDustTimer -= dt;
      if (this.runDustTimer <= 0) {
        this.particles.dust(player.x + player.w / 2, player.y + player.h, 1);
        this.runDustTimer = 0.07;
      }
    }

    // Spikes
    for (const s of this.level.spikes) {
      if (aabbOverlap(player.x, player.y, player.w, player.h, s.x, s.y, s.w, s.h)) {
        this.killPlayer();
        return;
      }
    }

    // Springs (rising-edge trigger)
    this.level.springs.forEach((s, i) => {
      const overlap = aabbOverlap(player.x, player.y, player.w, player.h, s.x, s.y, s.w, s.h);
      if (overlap && !this.springOverlap[i]) {
        player.bounce(SPRING_VELOCITY);
        this.audio.spring();
        this.springStates[i] = 0.25;
        this.particles.sparkle(s.x + s.w / 2, s.y, '#F0C975', 12);
      }
      this.springOverlap[i] = overlap;
    });

    // Stars
    this.level.stars.forEach((star, i) => {
      if (!this.collectedStars.has(i)) {
        if (aabbOverlap(player.x, player.y, player.w, player.h, star.x - star.r, star.y - star.r, star.r * 2, star.r * 2)) {
          this.collectedStars.add(i);
          this.audio.star();
          this.particles.sparkle(star.x, star.y, '#F0C955', 18);
          this.updateHUDStars();
        }
      }
    });

    // Goal
    const g = this.level.goal;
    if (aabbOverlap(player.x, player.y, player.w, player.h, g.x - 16, g.y - 130, 32, 130)) {
      if (this.isBonus) this.completeBonusLevel();
      else this.completeLevel();
      return;
    }

    // Fell off the world
    if (player.y > WORLD_HEIGHT + 80) {
      this.killPlayer();
      return;
    }

    // Camera follow
    const maxCam = Math.max(0, this.level.width - this.visibleWidth);
    const targetX = clamp(player.x + player.w / 2 - this.visibleWidth / 2, 0, maxCam);
    this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * CAMERA_LERP);
  }

  killPlayer() {
    if (this.respawning) return;
    this.respawning = true;
    this.audio.hurt();
    this.particles.poof(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, 16);
    this.flashRespawn();
    if (this.respawnTimeout) clearTimeout(this.respawnTimeout);
    this.respawnTimeout = setTimeout(() => {
      this.player.reset();
      this.springOverlap = this.level.springs.map(() => false);
      const maxCam = Math.max(0, this.level.width - this.visibleWidth);
      this.camera.x = clamp(this.player.x - this.visibleWidth / 2, 0, maxCam);
      this.time = 0;
      this.timerStarted = false;
      this.dom.hudTime.textContent = '0.0s';
      this.respawning = false;
    }, 400);
  }

  flashRespawn() {
    const el = this.dom.respawnFlash;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }

  completeLevel() {
    if (this.state !== 'playing') return;
    this.state = 'complete';
    this.audio.complete();
    this.particles.confetti(this.player.x + this.player.w / 2, this.player.y, 60);

    const idx = this.currentLevelIndex;
    const starsCollected = this.collectedStars.size;
    const prevData = this.progress.levels[idx] || { stars: 0, bestTime: null };
    const bestTime = prevData.bestTime == null ? this.time : Math.min(prevData.bestTime, this.time);
    const stars = Math.max(prevData.stars, starsCollected);
    this.progress.levels[idx] = { stars, bestTime };
    if (idx + 1 < LEVELS.length) {
      this.progress.unlocked = Math.max(this.progress.unlocked, idx + 1);
    }
    saveProgress(this.progress);

    this.showCompleteScreen(starsCollected, bestTime, idx);
    this.showScreen('complete');
  }

  showCompleteScreen(starsCollected, bestTime, idx) {
    this.dom.completeTitle.textContent = LEVELS[idx].name + ' Complete!';
    this.dom.completeStars.innerHTML = starsHTML(starsCollected);
    this.dom.completeStars.querySelectorAll('.star').forEach((el, i) => {
      el.style.animationDelay = `${0.15 + i * 0.18}s`;
    });
    this.dom.completeTime.textContent = `Time: ${this.time.toFixed(1)}s  •  Best: ${bestTime.toFixed(1)}s`;
    const hasNext = idx + 1 < LEVELS.length;
    this.dom.completeNextBtn.classList.toggle('hidden', !hasNext);
  }

  completeBonusLevel() {
    if (this.state !== 'playing') return;
    this.state = 'complete';
    this.audio.complete();
    this.particles.confetti(this.player.x + this.player.w / 2, this.player.y, 60);

    const idx = this.currentBonusIndex;
    const starsCollected = this.collectedStars.size;
    const prevData = this.progress.bonusLevels[idx] || { stars: 0 };
    this.progress.bonusLevels[idx] = { stars: Math.max(prevData.stars, starsCollected) };
    this.progress.coins += starsCollected;
    saveProgress(this.progress);

    this.showBonusCompleteScreen(starsCollected);
    this.showScreen('complete');
  }

  showBonusCompleteScreen(starsCollected) {
    this.dom.completeTitle.textContent = this.level.name + ' Complete!';
    this.dom.completeStars.innerHTML = `<span class="bonus-coin-result">+${starsCollected} <span class="coin-icon">\u{1FA99}</span></span>`;
    this.dom.completeTime.textContent = `Total coins: ${this.progress.coins}`;
    this.dom.completeNextBtn.classList.add('hidden');
    this.updateCoinDisplay();
  }

  updateHUDStars() {
    this.dom.starCount.textContent = this.collectedStars.size;
    this.dom.starTotal.classList.toggle('hidden', this.isBonus);
  }

  updateCoinDisplay() {
    document.querySelectorAll('.coin-count').forEach((el) => {
      el.textContent = this.progress.coins;
    });
  }

  getSelectedPalette() {
    const ch = CHARACTERS.find((c) => c.id === this.progress?.selectedCharacter);
    return (ch || CHARACTERS[0]).palette;
  }

  showLevelToast(name) {
    const el = this.dom.levelToast;
    el.textContent = name;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  startLevel(idx) {
    if (this.respawnTimeout) {
      clearTimeout(this.respawnTimeout);
      this.respawnTimeout = null;
    }
    this.isBonus = false;
    this.currentBonusIndex = null;
    this.currentLevelIndex = idx;
    this.level = LEVELS[idx];
    this.player = new Player(this.level.playerStart.x, this.level.playerStart.y, this.getSelectedPalette());
    this.collectedStars = new Set();
    this.springOverlap = this.level.springs.map(() => false);
    this.springStates = this.level.springs.map(() => 0);
    this.time = 0;
    this.timerStarted = false;
    this.runDustTimer = 0;
    this.camera.x = 0;
    this.particles.reset();
    this.respawning = false;
    this.input.reset();
    this.state = 'playing';
    this.updateHUDStars();
    this.dom.hudLevelName.textContent = this.level.name;
    this.dom.hudTime.textContent = '0.0s';
    this.showLevelToast(this.level.name);
    this.showScreen('playing');
  }

  startBonusLevel(bonusIdx) {
    if (this.respawnTimeout) {
      clearTimeout(this.respawnTimeout);
      this.respawnTimeout = null;
    }
    this.isBonus = true;
    this.currentBonusIndex = bonusIdx;
    this.level = BONUS_LEVELS[bonusIdx];
    this.player = new Player(this.level.playerStart.x, this.level.playerStart.y, this.getSelectedPalette());
    this.collectedStars = new Set();
    this.springOverlap = this.level.springs.map(() => false);
    this.springStates = this.level.springs.map(() => 0);
    this.time = 0;
    this.timerStarted = false;
    this.runDustTimer = 0;
    this.camera.x = 0;
    this.particles.reset();
    this.respawning = false;
    this.input.reset();
    this.state = 'playing';
    this.updateHUDStars();
    this.dom.hudLevelName.textContent = this.level.name;
    this.dom.hudTime.textContent = '0.0s';
    this.showLevelToast(this.level.name);
    this.showScreen('playing');
  }

  restartLevel() {
    if (this.isBonus) this.startBonusLevel(this.currentBonusIndex);
    else this.startLevel(this.currentLevelIndex);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.reset();
    this.showScreen('paused');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.showScreen('playing');
  }

  goToTitle() {
    if (this.respawnTimeout) {
      clearTimeout(this.respawnTimeout);
      this.respawnTimeout = null;
    }
    this.state = 'title';
    this.showScreen('title');
  }

  goToLevelSelect() {
    this.renderWorldSelect();
    this.state = 'levelSelect';
    this.showScreen('levelSelect');
    this.scrollToCurrentWorld();
  }

  // Jump straight to the level grid for the world the player is currently
  // furthest into, so "Play" (and returning from a level) doesn't dump
  // them at the world-select hub every time.
  goToCurrentWorldLevels() {
    const idx = Math.min(this.progress.unlocked, LEVELS.length - 1);
    this.goToWorldLevels(this.worldForLevelIndex(idx).name);
  }

  goToWorldLevels(worldName) {
    this.renderWorldLevels(worldName);
    this.state = 'worldLevels';
    this.showScreen('worldLevels');
    this.scrollToCurrentLevel();
  }

  worldForLevelIndex(idx) {
    return this.worldsMeta.find((w) => idx >= w.startIndex && idx <= w.endIndex) || this.worldsMeta[0];
  }

  // Jump the level list straight to the furthest level the player has
  // reached, so returning to level select doesn't dump them back at level 1
  // with a long scroll ahead of them.
  scrollToCurrentLevel() {
    const idx = Math.min(this.progress.unlocked, LEVELS.length - 1);
    const card = this.dom.levelGrid.querySelector(`[data-level-index="${idx}"]`);
    if (card) card.scrollIntoView({ block: 'center' });
  }

  // Same idea, one level up: scroll the world hub to the world the player
  // is currently furthest into.
  scrollToCurrentWorld() {
    const idx = Math.min(this.progress.unlocked, LEVELS.length - 1);
    const world = this.worldForLevelIndex(idx);
    const card = this.dom.worldGrid.querySelector(`[data-world-name="${world.name}"]`);
    if (card) card.scrollIntoView({ block: 'center' });
  }

  goToCharacterScreen() {
    this.renderCharacterGrid();
    this.updateCoinDisplay();
    this.state = 'characters';
    this.showScreen('characters');
  }

  showScreen(name) {
    const d = this.dom;
    d.titleScreen.classList.toggle('hidden', name !== 'title');
    d.levelSelect.classList.toggle('hidden', name !== 'levelSelect');
    d.worldLevelsScreen.classList.toggle('hidden', name !== 'worldLevels');
    d.characterScreen.classList.toggle('hidden', name !== 'characters');
    d.pauseScreen.classList.toggle('hidden', name !== 'paused');
    d.completeScreen.classList.toggle('hidden', name !== 'complete');
    const gameplay = name === 'playing' || name === 'paused';
    d.hud.classList.toggle('hidden', !gameplay);
    d.controls.classList.toggle('hidden', name !== 'playing');
  }

  // Groups LEVELS into consecutive runs sharing the same `world` name, so
  // the world-select hub and its navigation don't need any data beyond
  // what levels.js already exports - adding more worlds later needs no
  // changes here.
  computeWorldsMeta() {
    const meta = [];
    let current = null;
    LEVELS.forEach((lvl, i) => {
      if (!current || current.name !== lvl.world) {
        current = { name: lvl.world, theme: lvl.theme, startIndex: i, endIndex: i };
        meta.push(current);
      } else {
        current.endIndex = i;
      }
    });
    return meta;
  }

  renderWorldSelect() {
    const grid = this.dom.worldGrid;
    grid.innerHTML = '';
    const currentIdx = Math.min(this.progress.unlocked, LEVELS.length - 1);
    const currentWorldName = this.worldForLevelIndex(currentIdx).name;

    this.worldsMeta.forEach((world) => {
      const theme = THEMES[world.theme];
      const locked = world.startIndex > this.progress.unlocked;
      let cleared = 0;
      for (let i = world.startIndex; i <= world.endIndex; i++) {
        const data = this.progress.levels[i];
        if (data && data.bestTime != null) cleared++;
      }
      const total = world.endIndex - world.startIndex + 1;

      const card = document.createElement('button');
      card.className = 'world-card'
        + (locked ? ' locked' : '')
        + (world.name === currentWorldName ? ' current' : '');
      card.dataset.worldName = world.name;
      card.style.background = `linear-gradient(160deg, ${theme.skyTop}, ${theme.groundBody})`;
      card.innerHTML = `
        <span class="world-card-name">${world.name}</span>
        <span class="world-card-progress">${cleared}/${total} cleared</span>
        ${locked ? '<span class="world-card-lock">\u{1F512}</span>' : ''}
      `;
      if (!locked) {
        card.addEventListener('click', () => {
          this.audio.click();
          this.goToWorldLevels(world.name);
        });
      }
      grid.appendChild(card);
    });
    this.updateCoinDisplay();
  }

  renderWorldLevels(worldName) {
    this.dom.worldLevelsTitle.textContent = worldName;
    const grid = this.dom.levelGrid;
    grid.innerHTML = '';
    LEVELS.forEach((lvl, i) => {
      if (lvl.world !== worldName) return;

      const locked = i > this.progress.unlocked;
      const data = this.progress.levels[i] || { stars: 0, bestTime: null };
      const btn = document.createElement('button');
      btn.className = 'level-card' + (locked ? ' locked' : '');
      btn.dataset.levelIndex = i;
      btn.innerHTML = `
        <span class="level-card-num">${i + 1}</span>
        <span class="level-card-name">${lvl.name}</span>
        <span class="level-card-stars">${starsHTML(data.stars)}</span>
        ${locked ? '<span class="level-card-lock">\u{1F512}</span>' : ''}
      `;
      if (!locked) {
        btn.addEventListener('click', () => {
          this.audio.click();
          this.startLevel(i);
        });
      }
      grid.appendChild(btn);

      const bonusIdx = BONUS_LEVELS.findIndex((b) => b.afterMainId === i);
      if (bonusIdx !== -1) {
        const bonus = BONUS_LEVELS[bonusIdx];
        const bonusUnlocked = data.bestTime != null;
        const bonusData = this.progress.bonusLevels[bonusIdx] || { stars: 0 };
        const bonusBtn = document.createElement('button');
        bonusBtn.className = 'level-card bonus-card' + (bonusUnlocked ? '' : ' locked');
        bonusBtn.innerHTML = `
          <span class="level-card-num bonus-icon">\u{1F31F}</span>
          <span class="level-card-name">${bonus.name}</span>
          <span class="level-card-stars">${bonusData.stars} <span class="coin-icon">\u{1FA99}</span></span>
          ${!bonusUnlocked ? '<span class="level-card-lock">\u{1F512}</span>' : ''}
        `;
        if (bonusUnlocked) {
          bonusBtn.addEventListener('click', () => {
            this.audio.click();
            this.startBonusLevel(bonusIdx);
          });
        }
        grid.appendChild(bonusBtn);
      }
    });
    this.updateCoinDisplay();
  }

  renderCharacterGrid() {
    const grid = this.dom.characterGrid;
    grid.innerHTML = '';
    let lastGroup = null;
    CHARACTERS.forEach((ch) => {
      const group = ch.palette.img ? 'Realistic' : 'Classic';
      if (group !== lastGroup) {
        const header = document.createElement('div');
        header.className = 'level-section-header';
        header.textContent = group;
        grid.appendChild(header);
        lastGroup = group;
      }

      const unlocked = this.progress.unlockedCharacters.includes(ch.id);
      const selected = this.progress.selectedCharacter === ch.id;
      const card = document.createElement('button');
      card.className = 'character-card' + (selected ? ' selected' : '') + (!unlocked ? ' locked' : '');
      card.innerHTML = `
        <canvas class="character-preview" width="64" height="64"></canvas>
        <span class="character-name">${ch.name}</span>
        <span class="character-status">${
          selected ? 'Selected' : unlocked ? 'Select' : `\u{1FA99} ${ch.cost}`
        }</span>
      `;
      grid.appendChild(card);

      const canvas = card.querySelector('canvas');
      const preview = new Player(14, 14, ch.palette);
      preview.render(canvas.getContext('2d'));
      if (ch.palette.img) {
        const img = getCharacterImage(ch.palette.img);
        if (!img.complete) {
          img.addEventListener('load', () => preview.render(canvas.getContext('2d')), { once: true });
        }
      }

      card.addEventListener('click', () => {
        if (selected) return;
        if (unlocked) {
          this.audio.click();
          this.audio.characterVoice(ch.palette.shape);
          this.progress.selectedCharacter = ch.id;
          this.player.palette = ch.palette;
          saveProgress(this.progress);
          this.renderCharacterGrid();
        } else if (this.progress.coins >= ch.cost) {
          this.audio.star();
          this.audio.characterVoice(ch.palette.shape);
          this.progress.coins -= ch.cost;
          this.progress.unlockedCharacters.push(ch.id);
          this.progress.selectedCharacter = ch.id;
          this.player.palette = ch.palette;
          saveProgress(this.progress);
          this.updateCoinDisplay();
          this.renderCharacterGrid();
        } else {
          this.audio.hurt();
          card.classList.remove('shake');
          void card.offsetWidth;
          card.classList.add('shake');
        }
      });
    });
  }

  render() {
    const ctx = this.ctx;
    const theme = THEMES[this.level.theme];
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    renderBackground(ctx, theme, {
      canvasWidth: this.canvas.width,
      canvasHeight: this.canvas.height,
      cameraX: this.camera.x,
      scale: this.scale,
      visibleWidth: this.visibleWidth,
      time: this.globalTime,
    });

    ctx.save();
    ctx.scale(this.scale, this.scale);
    ctx.translate(-this.camera.x, 0);

    renderLevel(ctx, this.level, theme, this.globalTime, this.collectedStars, this.springStates);
    this.particles.render(ctx);
    this.player.render(ctx);

    ctx.restore();
  }
}
