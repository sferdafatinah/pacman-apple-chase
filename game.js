(() => {
  'use strict';

  // Konstanta permainan (mengikuti game.py asli)
  const SCREEN_WIDTH = 600;
  const SCREEN_HEIGHT = 400;
  const PLAYER_SIZE = 40;
  const ENEMY_SIZE = 40;
  const PELLET_SIZE = 20;
  const INITIAL_PACMAN_SPEED = 3;
  const INITIAL_ENEMY_SPEED = 1;
  const INITIAL_PELLET_COUNT = 10;
  const ANIM_INTERVAL_MS = 500;
  const FIXED_STEP_MS = 1000 / 60; // 60 FPS konsisten di semua monitor
  const BEST_SCORE_KEY = 'pacapple_best_score_v1';

  // Elemen DOM
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const startOverlay = document.getElementById('startOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const startBtn = document.getElementById('startBtn');
  const resumeBtn = document.getElementById('resumeBtn');
  const pauseRestartBtn = document.getElementById('pauseRestartBtn');
  const restartBtn = document.getElementById('restartBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const soundBtn = document.getElementById('soundBtn');
  const bestScoreDisplay = document.getElementById('bestScoreDisplay');
  const finalScoreEl = document.getElementById('finalScore');
  const finalLevelEl = document.getElementById('finalLevel');
  const finalBestEl = document.getElementById('finalBest');
  const newBestBadge = document.getElementById('newBestBadge');
  const dpadButtons = document.querySelectorAll('.dpad-btn');

  // Memuat gambar aset dari folder asset/
  const ASSET_PATHS = {
    background: 'asset/background.png',
    pellet: 'asset/apel.png',
    ghost: 'asset/ghost.png',
    RIGHT_0: 'asset/pacman_right_1.png',
    RIGHT_1: 'asset/pacman_right_2.png',
    LEFT_0: 'asset/pacman_left_1.png',
    LEFT_1: 'asset/pacman_left_2.png',
    UP_0: 'asset/pacman_up_1.png',
    UP_1: 'asset/pacman_up_2.png',
    DOWN_0: 'asset/pacman_down_1.png',
    DOWN_1: 'asset/pacman_down_2.png',
  };

  const images = {};
  let assetsReady = false;

  function loadImages() {
    const entries = Object.entries(ASSET_PATHS);
    let loaded = 0;
    return new Promise((resolve) => {
      entries.forEach(([key, src]) => {
        const img = new Image();
        img.onload = () => {
          loaded += 1;
          if (loaded === entries.length) {
            assetsReady = true;
            resolve();
          }
        };
        img.onerror = () => {
          loaded += 1;
          if (loaded === entries.length) {
            assetsReady = true;
            resolve();
          }
        };
        img.src = src;
        images[key] = img;
      });
    });
  }

  // Audio latar & SFX ringan (Web Audio API)
  let soundEnabled = true;
  let audioCtx = null;
  let bgMusic = null;

  function initAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (!bgMusic) {
      bgMusic = new Audio('asset/sound_effect.m4a');
      bgMusic.loop = true;
      bgMusic.volume = 0.5;
    }
  }

  function playMusic() {
    if (!soundEnabled) return;
    initAudio();
    if (bgMusic) {
      bgMusic.play().catch(() => {});
    }
  }

  function pauseMusic() {
    if (bgMusic) {
      bgMusic.pause();
    }
  }

  function playTone(freq, duration, type = 'sine', gainVal = 0.08, endFreq = null) {
    if (!soundEnabled || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {
      // Abaikan jika audio diblokir browser
    }
  }

  function sfxEatApple() {
    playTone(540, 0.08, 'triangle', 0.09, 860);
  }

  function sfxLevelUp() {
    playTone(523, 0.1, 'triangle', 0.09);
    setTimeout(() => playTone(659, 0.1, 'triangle', 0.09), 90);
    setTimeout(() => playTone(784, 0.18, 'triangle', 0.1), 180);
  }

  function sfxGameOver() {
    playTone(340, 0.28, 'sawtooth', 0.07, 130);
  }

  function updateSoundButton() {
    soundBtn.innerHTML = soundEnabled ? '🔊 <span>Audio</span>' : '🔇 <span>Mute</span>';
  }

  // State permainan
  let state = 'START'; // 'START' | 'PLAYING' | 'PAUSED' | 'GAME_OVER'
  let pacmanX = SCREEN_WIDTH / 2;
  let pacmanY = SCREEN_HEIGHT / 2;
  let pacmanSpeed = INITIAL_PACMAN_SPEED;
  let pacmanDirection = 'RIGHT';
  let imageIndex = 0;
  let lastAnimTime = 0;

  let enemyX = 120;
  let enemyY = 180;
  let enemySpeed = INITIAL_ENEMY_SPEED;

  let pellets = [];
  let score = 0;
  let level = 1;
  let bestScore = loadBestScore();

  // Efek visual ringan (+1 skor & banner naik level)
  let floatingTexts = [];
  let levelBannerUntil = 0;

  // Timing loop
  let lastFrameTime = 0;
  let accumulator = 0;

  function loadBestScore() {
    try {
      const saved = parseInt(localStorage.getItem(BEST_SCORE_KEY) || '0', 10);
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBestScore(value) {
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(value));
    } catch (_) {
      // Abaikan jika storage tidak tersedia
    }
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function spawnPellets(count) {
    const list = [];
    for (let i = 0; i < count; i += 1) {
      list.push({
        x: randInt(0, SCREEN_WIDTH - PELLET_SIZE),
        y: randInt(0, SCREEN_HEIGHT - PELLET_SIZE),
      });
    }
    return list;
  }

  function spawnEnemyFarFromPlayer() {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 30; tries += 1) {
      x = randInt(0, SCREEN_WIDTH - ENEMY_SIZE);
      y = randInt(0, SCREEN_HEIGHT - ENEMY_SIZE);
      const dist = Math.hypot(x - pacmanX, y - pacmanY);
      if (dist >= 170) break;
    }
    enemyX = x;
    enemyY = y;
  }

  function resetGameState() {
    pacmanX = SCREEN_WIDTH / 2;
    pacmanY = SCREEN_HEIGHT / 2;
    pacmanSpeed = INITIAL_PACMAN_SPEED;
    pacmanDirection = 'RIGHT';
    imageIndex = 0;
    lastAnimTime = performance.now();

    enemySpeed = INITIAL_ENEMY_SPEED;
    spawnEnemyFarFromPlayer();

    pellets = spawnPellets(INITIAL_PELLET_COUNT);
    score = 0;
    level = 1;
    floatingTexts = [];
    levelBannerUntil = 0;
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function startGame() {
    resetGameState();
    state = 'PLAYING';
    startOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    pauseBtn.disabled = false;
    pauseBtn.innerHTML = '⏸ <span>Jeda</span>';
    accumulator = 0;
    lastFrameTime = performance.now();
    playMusic();
  }

  function togglePause() {
    if (state === 'PLAYING') {
      state = 'PAUSED';
      pauseOverlay.classList.remove('hidden');
      pauseBtn.innerHTML = '▶ <span>Lanjut</span>';
      pauseMusic();
    } else if (state === 'PAUSED') {
      state = 'PLAYING';
      pauseOverlay.classList.add('hidden');
      pauseBtn.innerHTML = '⏸ <span>Jeda</span>';
      accumulator = 0;
      lastFrameTime = performance.now();
      playMusic();
    }
  }

  function triggerGameOver() {
    state = 'GAME_OVER';
    pauseBtn.disabled = true;
    pauseMusic();
    sfxGameOver();

    const isNewBest = score > bestScore;
    if (isNewBest) {
      bestScore = score;
      saveBestScore(bestScore);
      bestScoreDisplay.textContent = String(bestScore);
    }

    finalScoreEl.textContent = String(score);
    finalLevelEl.textContent = String(level);
    finalBestEl.textContent = String(bestScore);
    newBestBadge.classList.toggle('hidden', !isNewBest);
    gameOverOverlay.classList.remove('hidden');
  }

  function stepSimulation(now) {
    // Ganti frame animasi Pac-Man setiap 500ms (sesuai game.py)
    if (now - lastAnimTime > ANIM_INTERVAL_MS) {
      imageIndex = (imageIndex + 1) % 2;
      lastAnimTime = now;
    }

    // Gerakan Pac-Man
    if (pacmanDirection === 'UP' && pacmanY > 0) {
      pacmanY = Math.max(0, pacmanY - pacmanSpeed);
    } else if (pacmanDirection === 'DOWN' && pacmanY < SCREEN_HEIGHT - PLAYER_SIZE) {
      pacmanY = Math.min(SCREEN_HEIGHT - PLAYER_SIZE, pacmanY + pacmanSpeed);
    } else if (pacmanDirection === 'LEFT' && pacmanX > 0) {
      pacmanX = Math.max(0, pacmanX - pacmanSpeed);
    } else if (pacmanDirection === 'RIGHT' && pacmanX < SCREEN_WIDTH - PLAYER_SIZE) {
      pacmanX = Math.min(SCREEN_WIDTH - PLAYER_SIZE, pacmanX + pacmanSpeed);
    }

    // Gerakan Ghost mengejar Pac-Man
    const dx = pacmanX - enemyX;
    if (Math.abs(dx) <= enemySpeed) {
      enemyX = pacmanX;
    } else {
      enemyX += Math.sign(dx) * enemySpeed;
    }

    const dy = pacmanY - enemyY;
    if (Math.abs(dy) <= enemySpeed) {
      enemyY = pacmanY;
    } else {
      enemyY += Math.sign(dy) * enemySpeed;
    }

    // Deteksi tabrakan musuh (sedikit inset 4px agar adil terhadap pinggiran transparan sprite)
    const pad = 4;
    if (
      rectsOverlap(
        pacmanX + pad,
        pacmanY + pad,
        PLAYER_SIZE - pad * 2,
        PLAYER_SIZE - pad * 2,
        enemyX + pad,
        enemyY + pad,
        ENEMY_SIZE - pad * 2,
        ENEMY_SIZE - pad * 2
      )
    ) {
      triggerGameOver();
      return;
    }

    // Deteksi makan apel
    for (let i = pellets.length - 1; i >= 0; i -= 1) {
      const p = pellets[i];
      if (rectsOverlap(pacmanX, pacmanY, PLAYER_SIZE, PLAYER_SIZE, p.x, p.y, PELLET_SIZE, PELLET_SIZE)) {
        pellets.splice(i, 1);
        score += 1;
        sfxEatApple();
        floatingTexts.push({
          text: '+1',
          x: p.x + PELLET_SIZE / 2,
          y: p.y,
          alpha: 1,
        });
        if (score > bestScore) {
          bestScore = score;
          saveBestScore(bestScore);
          bestScoreDisplay.textContent = String(bestScore);
        }
      }
    }

    // Update teks melayang (+1)
    for (let i = floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = floatingTexts[i];
      ft.y -= 0.7;
      ft.alpha -= 0.03;
      if (ft.alpha <= 0) {
        floatingTexts.splice(i, 1);
      }
    }

    // Cek naik level jika semua apel habis (sesuai rumus 10 + level * 2 di game.py)
    if (pellets.length === 0) {
      level += 1;
      pacmanSpeed += 1;
      enemySpeed += 1;
      pellets = spawnPellets(INITIAL_PELLET_COUNT + level * 2);
      levelBannerUntil = now + 1500;
      sfxLevelUp();
    }
  }

  function render(now) {
    ctx.clearRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    // Latar belakang
    if (images.background && images.background.complete && images.background.naturalWidth > 0) {
      ctx.drawImage(images.background, 0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    } else {
      ctx.fillStyle = '#8fdcff';
      ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    }

    // Apel (pellets)
    const pelletImg = images.pellet;
    for (let i = 0; i < pellets.length; i += 1) {
      const p = pellets[i];
      if (pelletImg && pelletImg.complete && pelletImg.naturalWidth > 0) {
        ctx.drawImage(pelletImg, p.x, p.y, PELLET_SIZE, PELLET_SIZE);
      } else {
        ctx.fillStyle = '#e53935';
        ctx.beginPath();
        ctx.arc(p.x + 10, p.y + 10, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ghost
    const ghostImg = images.ghost;
    if (ghostImg && ghostImg.complete && ghostImg.naturalWidth > 0) {
      ctx.drawImage(ghostImg, enemyX, enemyY, ENEMY_SIZE, ENEMY_SIZE);
    } else {
      ctx.fillStyle = '#283593';
      ctx.fillRect(enemyX, enemyY, ENEMY_SIZE, ENEMY_SIZE);
    }

    // Pac-Man
    const pacImg = images[`${pacmanDirection}_${imageIndex}`];
    if (pacImg && pacImg.complete && pacImg.naturalWidth > 0) {
      ctx.drawImage(pacImg, pacmanX, pacmanY, PLAYER_SIZE, PLAYER_SIZE);
    } else {
      ctx.fillStyle = '#ffd600';
      ctx.beginPath();
      ctx.arc(pacmanX + 20, pacmanY + 20, 18, 0.2, Math.PI * 1.8);
      ctx.lineTo(pacmanX + 20, pacmanY + 20);
      ctx.fill();
    }

    // Efek +1 saat makan apel
    for (let i = 0; i < floatingTexts.length; i += 1) {
      const ft = floatingTexts[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1b2d42';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = '#ffeb3b';
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // HUD Skor & Level (sesuai tampilan game.py di kiri atas)
    ctx.save();
    ctx.font = '800 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(18, 42, 68, 0.45)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Score: ${score}`, 12, 10);
    ctx.fillText(`Level: ${level}`, 12, 40);
    ctx.restore();

    // Banner naik level singkat
    if (now < levelBannerUntil && state === 'PLAYING') {
      ctx.save();
      ctx.font = '800 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(27, 45, 66, 0.72)';
      const boxW = 200;
      const boxH = 44;
      const bx = (SCREEN_WIDTH - boxW) / 2;
      const by = 22;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 22);
      ctx.fill();
      ctx.fillStyle = '#ffd600';
      ctx.fillText(`LEVEL ${level}!`, SCREEN_WIDTH / 2, by + boxH / 2 + 1);
      ctx.restore();
    }
  }

  function loop(now) {
    if (state === 'PLAYING') {
      const dt = Math.min(now - lastFrameTime, 100);
      lastFrameTime = now;
      accumulator += dt;
      while (accumulator >= FIXED_STEP_MS && state === 'PLAYING') {
        stepSimulation(now);
        accumulator -= FIXED_STEP_MS;
      }
    } else {
      lastFrameTime = now;
    }

    render(now);
    requestAnimationFrame(loop);
  }

  function setDirection(dir) {
    if (state === 'START') {
      startGame();
    }
    if (state === 'PLAYING') {
      pacmanDirection = dir;
    }
  }

  // Keyboard listener
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    const dirMap = {
      ArrowUp: 'UP',
      w: 'UP',
      W: 'UP',
      ArrowDown: 'DOWN',
      s: 'DOWN',
      S: 'DOWN',
      ArrowLeft: 'LEFT',
      a: 'LEFT',
      A: 'LEFT',
      ArrowRight: 'RIGHT',
      d: 'RIGHT',
      D: 'RIGHT',
    };

    if (dirMap[key]) {
      event.preventDefault();
      setDirection(dirMap[key]);
      return;
    }

    if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      if (state === 'START' || state === 'GAME_OVER') {
        startGame();
      } else if (key === ' ') {
        togglePause();
      }
      return;
    }

    if (key === 'p' || key === 'P' || key === 'Escape') {
      if (state === 'PLAYING' || state === 'PAUSED') {
        event.preventDefault();
        togglePause();
      }
      return;
    }

    if (key === 'm' || key === 'M') {
      soundEnabled = !soundEnabled;
      updateSoundButton();
      if (soundEnabled && state === 'PLAYING') {
        playMusic();
      } else {
        pauseMusic();
      }
    }
  });

  // Tombol UI
  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', startGame);
  pauseRestartBtn.addEventListener('click', startGame);
  resumeBtn.addEventListener('click', togglePause);
  pauseBtn.addEventListener('click', togglePause);

  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    updateSoundButton();
    if (soundEnabled && state === 'PLAYING') {
      playMusic();
    } else {
      pauseMusic();
    }
  });

  // Tombol D-Pad (touch & mouse)
  dpadButtons.forEach((btn) => {
    const dir = btn.dataset.dir;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.classList.add('active');
      setDirection(dir);
    });
    const clearActive = () => btn.classList.remove('active');
    btn.addEventListener('pointerup', clearActive);
    btn.addEventListener('pointerleave', clearActive);
    btn.addEventListener('pointercancel', clearActive);
  });

  // Swipe langsung di atas kanvas untuk pengguna layar sentuh
  let touchStartX = null;
  let touchStartY = null;
  canvas.addEventListener('pointerdown', (e) => {
    touchStartX = e.clientX;
    touchStartY = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (touchStartX === null || touchStartY === null) return;
    const dx = e.clientX - touchStartX;
    const dy = e.clientY - touchStartY;
    touchStartX = null;
    touchStartY = null;
    if (Math.hypot(dx, dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      setDirection(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      setDirection(dy > 0 ? 'DOWN' : 'UP');
    }
  });

  // Inisialisasi awal
  bestScoreDisplay.textContent = String(bestScore);
  updateSoundButton();
  resetGameState();
  loadImages().then(() => {
    lastFrameTime = performance.now();
    requestAnimationFrame(loop);
  });
})();
