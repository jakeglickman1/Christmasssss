const randRange = (min, max) => Math.random() * (max - min) + min;
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

class Entity {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.active = true;
  }
  update() {}
}

class Fish extends Entity {
  constructor(bounds, size, speedScale = 1) {
    const direction = Math.random() < 0.5 ? 1 : -1;
    const startX = direction === 1 ? bounds.left - 60 : bounds.right + 60;
    const baseY = randRange(bounds.top + 20, bounds.bottom - 20);
    super(startX, baseY);
    this.sizeLabel = size;
    const data = Fish.SIZES[size];
    this.radius = data.radius;
    this.baseY = baseY;
    this.wavePhase = Math.random() * Math.PI * 2;
    this.waveSpeed = randRange(0.8, 1.6);
    this.waveAmp = randRange(10, 25);
    this.direction = direction;
    this.speed = data.speed * speedScale;
    this.color = data.color;
    this.pull = data.pull;
    this.reelDuration = data.reelDuration;
    this.points = data.points;
  }

  update(dt, bounds) {
    this.wavePhase += dt * this.waveSpeed;
    this.y = this.baseY + Math.sin(this.wavePhase) * this.waveAmp;
    this.x += this.speed * this.direction * dt;
    if (this.direction === 1 && this.x > bounds.right + 80) {
      this.active = false;
    }
    if (this.direction === -1 && this.x < bounds.left - 80) {
      this.active = false;
    }
  }
}

Fish.SIZES = {
  small: { radius: 16, speed: 55, pull: 12, reelDuration: 2.6, points: 10, color: '#f4d35e' },
  medium: { radius: 24, speed: 48, pull: 16, reelDuration: 3.6, points: 25, color: '#ee964b' },
  big: { radius: 30, speed: 42, pull: 20, reelDuration: 4.6, points: 50, color: '#ee6c4d' },
};

class Junk extends Entity {
  constructor(bounds, speedScale = 1) {
    const direction = Math.random() < 0.5 ? 1 : -1;
    const startX = direction === 1 ? bounds.left - 80 : bounds.right + 80;
    const baseY = randRange(bounds.top + 40, bounds.bottom - 30);
    super(startX, baseY);
    this.kind = pick(['boot', 'barrel', 'can']);
    this.direction = direction;
    this.speed = randRange(22, 34) * speedScale;
    this.wavePhase = Math.random() * Math.PI * 2;
    this.waveAmp = randRange(5, 12);
    this.waveSpeed = randRange(0.6, 1.1);
    this.radius = this.kind === 'barrel' ? 24 : 18;
    this.baseY = baseY;
  }

  update(dt, bounds) {
    this.wavePhase += dt * this.waveSpeed;
    this.y = this.baseY + Math.sin(this.wavePhase) * this.waveAmp;
    this.x += this.speed * this.direction * dt;
    if (this.direction === 1 && this.x > bounds.right + 100) this.active = false;
    if (this.direction === -1 && this.x < bounds.left - 100) this.active = false;
  }
}

class Particle extends Entity {
  constructor(x, y, options = {}) {
    super(x, y);
    this.life = options.life || 0.8;
    this.maxLife = this.life;
    this.type = options.type || 'splash';
    this.vx = options.vx || randRange(-30, 30);
    this.vy = options.vy || randRange(-80, -20);
    this.size = options.size || randRange(4, 10);
    this.text = options.text || '';
    this.color = options.color || '#fff';
  }

  update(dt) {
    this.life -= dt;
    if (this.life <= 0) {
      this.active = false;
      return;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 60 * dt;
  }
}

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    this.snow = Array.from({ length: 80 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: randRange(0.02, 0.08),
      size: randRange(1, 3),
    }));
    this.resize();
  }

  resize() {
    const ratio = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = rect.width * ratio;
    this.canvas.height = rect.height * ratio;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  render(game) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.drawBackground(ctx);
    this.drawIceHole(ctx, game);
    this.drawWater(ctx, game);
    this.drawEntities(ctx, game);
    this.drawLineAndHook(ctx, game);
  }

  drawBackground(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#1a2e4d');
    grad.addColorStop(0.6, '#0b1d33');
    grad.addColorStop(1, '#061327');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
    this.snow.forEach((flake) => {
      flake.y += flake.speed * 0.5;
      if (flake.y > 1) flake.y = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(flake.x * this.width, flake.y * this.height, flake.size, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawIceHole(ctx, game) {
    ctx.save();
    ctx.translate(game.holeX, game.lineTop);
    const radius = game.holeRadius;
    const iceGrad = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius);
    iceGrad.addColorStop(0, '#5bc0f8');
    iceGrad.addColorStop(1, '#d5f5ff');
    ctx.fillStyle = iceGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    const holeGrad = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 0.8);
    holeGrad.addColorStop(0, '#033b50');
    holeGrad.addColorStop(1, '#021a28');
    ctx.fillStyle = holeGrad;
    ctx.beginPath();
    ctx.arc(0, 5, radius * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawWater(ctx, game) {
    const water = game.water;
    const grad = ctx.createLinearGradient(0, water.top, 0, water.bottom);
    grad.addColorStop(0, 'rgba(26, 92, 134, 0.8)');
    grad.addColorStop(1, 'rgba(5, 31, 46, 0.9)');
    ctx.fillStyle = grad;
    ctx.fillRect(water.left, water.top, water.right - water.left, water.bottom - water.top);

    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 5; i += 1) {
      const waveY = water.top + ((i + (Date.now() / 2000 + i * 0.1) % 1) * (water.bottom - water.top));
      ctx.fillRect(water.left, waveY, water.right - water.left, 2);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    for (let i = 0; i < 12; i += 1) {
      const bubbleX = ((i * 83 + Date.now() * 0.05) % (water.right - water.left)) + water.left;
      const bubbleY = water.bottom - ((Date.now() * 0.03 + i * 55) % (water.bottom - water.top));
      ctx.beginPath();
      ctx.arc(bubbleX, bubbleY, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawEntities(ctx, game) {
    game.entities.fish.forEach((fish) => {
      this.drawFish(ctx, fish);
    });
    game.entities.junk.forEach((junk) => {
      this.drawJunk(ctx, junk);
    });
    if (game.reelingTarget && (game.state === 'reeling' || game.state === 'caught')) {
      this.drawFishAttached(ctx, game);
    }
    game.entities.particles.forEach((particle) => {
      this.drawParticle(ctx, particle);
    });
  }

  drawFish(ctx, fish) {
    ctx.save();
    ctx.translate(fish.x, fish.y);
    ctx.scale(fish.direction, 1);
    ctx.fillStyle = fish.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, fish.radius, fish.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-fish.radius, 0);
    ctx.lineTo(-fish.radius - 14, -10);
    ctx.lineTo(-fish.radius - 14, 10);
    ctx.closePath();
    ctx.fillStyle = '#f7fff7';
    ctx.fill();
    ctx.fillStyle = '#0b1d33';
    ctx.beginPath();
    ctx.arc(fish.radius * 0.4, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFishAttached(ctx, game) {
    const fish = game.reelingTarget;
    const hook = game.getHookPosition();
    ctx.save();
    ctx.translate(hook.x + 10, hook.y);
    ctx.fillStyle = fish.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, fish.radius, fish.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawJunk(ctx, junk) {
    ctx.save();
    ctx.translate(junk.x, junk.y);
    ctx.rotate(Math.sin(junk.wavePhase) * 0.2);
    ctx.fillStyle = '#4d4d4d';
    if (junk.kind === 'boot') {
      ctx.fillStyle = '#3e3a2d';
      ctx.fillRect(-12, -5, 24, 15);
      ctx.fillRect(5, -15, 12, 15);
    } else if (junk.kind === 'barrel') {
      ctx.fillStyle = '#7f4f24';
      ctx.fillRect(-15, -20, 30, 40);
      ctx.strokeStyle = '#2f1b0f';
      ctx.lineWidth = 3;
      ctx.strokeRect(-15, -20, 30, 40);
    } else {
      ctx.fillStyle = '#a1b5c9';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawParticle(ctx, particle) {
    const alpha = particle.life / particle.maxLife;
    if (particle.type === 'popup') {
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.font = 'bold 18px "Segoe UI"';
      ctx.textAlign = 'center';
      ctx.fillStyle = particle.color || '#fff';
      ctx.fillText(particle.text, particle.x, particle.y);
      return;
    }
    ctx.fillStyle = `rgba(174, 236, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2);
    ctx.fill();
  }

  drawLineAndHook(ctx, game) {
    const hook = game.getHookPosition();
    ctx.strokeStyle = '#c6e3ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(game.holeX, game.lineTop - 20);
    ctx.lineTo(hook.x, hook.y - 10);
    ctx.stroke();
    ctx.fillStyle = '#fefefe';
    ctx.beginPath();
    ctx.arc(hook.x, hook.y, game.hookRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#58e1ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hook.x, hook.y, game.hookRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

class SoundManager {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  play(type) {
    if (!this.enabled) return;
    this.init();
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    let freq = 180;
    let duration = 0.2;
    let waveform = 'triangle';
    switch (type) {
      case 'drop':
        freq = 160;
        duration = 0.3;
        waveform = 'sine';
        break;
      case 'bite':
        freq = 420;
        duration = 0.15;
        waveform = 'square';
        break;
      case 'hook':
        freq = 280;
        duration = 0.25;
        waveform = 'sawtooth';
        break;
      case 'reel':
        freq = 240;
        duration = 0.08;
        waveform = 'square';
        break;
      case 'success':
        freq = 520;
        duration = 0.35;
        waveform = 'triangle';
        break;
      case 'fail':
        freq = 110;
        duration = 0.4;
        waveform = 'sine';
        break;
      default:
        break;
    }
    osc.type = waveform;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }
}

class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.renderer = new Renderer(this.canvas);
    this.sound = new SoundManager();
    this.state = 'start';
    this.prevState = 'idle';
    this.difficulty = 'normal';
    this.configs = {
      easy: {
        biteDelay: [1, 4],
        biteWindow: 0.9,
        interestRadius: 105,
        fishSpawn: [1.4, 3.0],
        junkSpawn: [7, 11],
        fishSpeedScale: 0.95,
        reelPullBoost: 0,
      },
      normal: {
        biteDelay: [1, 3],
        biteWindow: 0.65,
        interestRadius: 95,
        fishSpawn: [1.1, 2.3],
        junkSpawn: [5.5, 8.5],
        fishSpeedScale: 1,
        reelPullBoost: 2,
      },
      hard: {
        biteDelay: [0.8, 2.2],
        biteWindow: 0.45,
        interestRadius: 90,
        fishSpawn: [0.9, 1.8],
        junkSpawn: [4, 6.5],
        fishSpeedScale: 1.15,
        reelPullBoost: 4,
      },
    };
    this.entities = { fish: [], junk: [], particles: [] };
    this.spawnTimers = { fish: 0, junk: 0 };
    this.hookRadius = 12;
    this.line = { depth: 0, targetDepth: 0.78, speed: 0.6 };
    this.bite = { timer: 0, duration: 0, target: null };
    this.reel = { tension: 50, timer: 0, required: 0, belowTimer: 0, soundTimer: 0 };
    this.reelingTarget = null;
    this.score = 0;
    this.streak = 0;
    this.multiplier = 1;
    this.failures = 0;
    this.maxFails = 3;
    this.lastTimestamp = performance.now();
    this.input = { reel: false };
    this.hud = {};
    this.bindUI();
    this.handleResize();
    this.setState('start');
    this.updateHUD();
    window.addEventListener('resize', () => this.handleResize());
    document.addEventListener('keydown', (e) => this.handleKeyDown(e));
    document.addEventListener('keyup', (e) => this.handleKeyUp(e));
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  bindUI() {
    this.hud.score = document.getElementById('score');
    this.hud.streak = document.getElementById('streak');
    this.hud.multiplier = document.getElementById('multiplier');
    this.hud.difficulty = document.getElementById('difficultyLabel');
    this.hud.tension = document.getElementById('tensionFill');
    this.hud.biteBanner = document.getElementById('biteBanner');
    this.hud.biteMeter = document.getElementById('biteMeter');
    this.hud.pauseBtn = document.getElementById('pauseBtn');
    this.hud.soundBtn = document.getElementById('soundBtn');
    this.hud.dropBtn = document.getElementById('dropBtn');
    this.hud.reelBtn = document.getElementById('reelBtn');
    this.hud.overlay = document.getElementById('overlay');
    this.hud.startPanel = document.getElementById('startPanel');
    this.hud.pausePanel = document.getElementById('pausePanel');
    this.hud.endPanel = document.getElementById('endPanel');
    this.hud.playBtn = document.getElementById('playBtn');
    this.hud.howBtn = document.getElementById('howBtn');
    this.hud.endHowBtn = document.getElementById('endHowBtn');
    this.hud.restartBtn = document.getElementById('restartBtn');
    this.hud.resumeBtn = document.getElementById('resumeBtn');
    this.hud.difficultySelect = document.getElementById('difficultySelect');
    this.hud.howModal = document.getElementById('howModal');
    this.hud.closeHow = document.getElementById('closeHow');
    this.hud.finalScore = document.getElementById('finalScore');
    this.hud.bestScore = document.getElementById('bestScore');

    this.hud.playBtn.addEventListener('click', () => this.startGame());
    this.hud.restartBtn.addEventListener('click', () => this.startGame());
    this.hud.pauseBtn.addEventListener('click', () => this.togglePause());
    this.hud.resumeBtn.addEventListener('click', () => this.resume());
    this.hud.howBtn.addEventListener('click', () => this.toggleHow(true));
    this.hud.endHowBtn.addEventListener('click', () => this.toggleHow(true));
    this.hud.closeHow.addEventListener('click', () => this.toggleHow(false));
    this.hud.soundBtn.addEventListener('click', () => {
      const enabled = this.sound.toggle();
      this.hud.soundBtn.textContent = enabled ? 'Sound On' : 'Sound Off';
    });
    this.hud.difficultySelect.addEventListener('change', (e) => {
      this.setDifficulty(e.target.value);
    });
    this.hud.dropBtn.addEventListener('click', () => this.handleDropHook());
    this.hud.reelBtn.addEventListener('mousedown', () => this.setReelInput(true));
    this.hud.reelBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.setReelInput(true);
    });
    const endReel = () => this.setReelInput(false);
    ['mouseup', 'mouseleave', 'touchend', 'touchcancel'].forEach((evt) => {
      this.hud.reelBtn.addEventListener(evt, endReel);
    });
  }

  toggleHow(show) {
    if (show) {
      this.hud.howModal.classList.remove('hidden');
    } else {
      this.hud.howModal.classList.add('hidden');
    }
  }

  setReelInput(active) {
    if (this.state === 'reeling') {
      this.input.reel = active;
    }
  }

  handleDropHook() {
    if (this.state === 'start' || this.state === 'game_over' || this.state === 'paused') return;
    if (this.state === 'idle') {
      this.dropLine();
      return;
    }
    if (this.state === 'bite_window') {
      this.attemptHook();
    }
  }

  handleKeyDown(event) {
    if (event.code === 'Space') {
      if (this.state === 'reeling') {
        this.setReelInput(true);
        event.preventDefault();
        return;
      }
      this.handleDropHook();
      event.preventDefault();
    }
    if (event.code === 'ArrowUp') {
      if (this.state === 'reeling') {
        this.setReelInput(true);
        event.preventDefault();
      }
    }
    if (event.code === 'Escape') {
      this.togglePause();
    }
  }

  handleKeyUp(event) {
    if (event.code === 'Space' || event.code === 'ArrowUp') {
      this.setReelInput(false);
    }
  }

  togglePause() {
    if (this.state === 'start' || this.state === 'game_over') return;
    if (this.state === 'paused') {
      this.resume();
      return;
    }
    this.prevState = this.state;
    this.setState('paused');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.setState(this.prevState || 'idle');
  }

  setDifficulty(diff) {
    this.difficulty = diff;
    this.hud.difficulty.textContent = diff.charAt(0).toUpperCase() + diff.slice(1);
  }

  startGame() {
    this.sound.init();
    this.setDifficulty(this.hud.difficultySelect.value);
    this.score = 0;
    this.streak = 0;
    this.multiplier = 1;
    this.failures = 0;
    this.line.depth = 0;
    this.entities.fish = [];
    this.entities.junk = [];
    this.entities.particles = [];
    this.spawnTimers.fish = 0;
    this.spawnTimers.junk = 2;
    this.reelingTarget = null;
    this.bite = { timer: 0, duration: 0, target: null };
    this.updateHUD();
    this.setState('idle');
  }

  updateHUD() {
    this.hud.score.textContent = Math.floor(this.score);
    this.hud.streak.textContent = this.streak;
    this.hud.multiplier.textContent = `${this.multiplier.toFixed(1).replace('.0', '')}x`;
  }

  setState(next) {
    this.state = next;
    const overlayVisible = next === 'start' || next === 'paused' || next === 'game_over';
    this.hud.overlay.classList.toggle('hidden', !overlayVisible);
    this.hud.startPanel.classList.toggle('hidden', next !== 'start');
    this.hud.pausePanel.classList.toggle('hidden', next !== 'paused');
    this.hud.endPanel.classList.toggle('hidden', next !== 'game_over');
    if (next !== 'reeling') {
      this.hud.tension.style.width = '0%';
    }
    if (next !== 'bite_window') {
      this.hud.biteBanner.classList.add('hidden');
    }
  }

  toggleBiteBanner(show) {
    if (show) {
      this.hud.biteBanner.classList.remove('hidden');
    } else {
      this.hud.biteBanner.classList.add('hidden');
    }
  }

  handleResize() {
    this.renderer.resize();
    this.water = {
      top: this.renderer.height * 0.25,
      bottom: this.renderer.height * 0.88,
      left: this.renderer.width * 0.18,
      right: this.renderer.width * 0.82,
    };
    this.lineTop = this.renderer.height * 0.22;
    this.lineBottom = this.renderer.height * 0.86;
    this.holeX = this.renderer.width / 2;
    this.holeRadius = Math.min(this.renderer.width, this.renderer.height) * 0.08;
  }

  loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = timestamp;
    if (this.state !== 'start' && this.state !== 'paused' && this.state !== 'game_over') {
      this.update(dt);
    }
    this.renderer.render(this);
    requestAnimationFrame(this.loop);
  }

  update(dt) {
    this.updateEntities(dt);
    this.updateSpawns(dt);
    this.updateState(dt);
  }

  updateEntities(dt) {
    this.entities.fish.forEach((fish) => fish.update(dt, this.water));
    this.entities.junk.forEach((junk) => junk.update(dt, this.water));
    this.entities.particles.forEach((particle) => particle.update(dt));

    this.entities.fish = this.entities.fish.filter((f) => f.active);
    this.entities.junk = this.entities.junk.filter((j) => j.active);
    this.entities.particles = this.entities.particles.filter((p) => p.active);
  }

  updateSpawns(dt) {
    const config = this.configs[this.difficulty];
    this.spawnTimers.fish -= dt;
    if (this.spawnTimers.fish <= 0) {
      this.spawnFish(config);
      this.spawnTimers.fish = randRange(config.fishSpawn[0], config.fishSpawn[1]);
    }
    this.spawnTimers.junk -= dt;
    if (this.spawnTimers.junk <= 0) {
      this.spawnJunk(config);
      this.spawnTimers.junk = randRange(config.junkSpawn[0], config.junkSpawn[1]);
    }
  }

  spawnFish(config) {
    const sizes = ['small', 'small', 'medium', 'medium', 'big'];
    const fish = new Fish(this.water, pick(sizes), config.fishSpeedScale);
    this.entities.fish.push(fish);
  }

  spawnJunk(config) {
    const junk = new Junk(this.water, 1 + (this.difficulty === 'hard' ? 0.2 : 0));
    this.entities.junk.push(junk);
  }

  getHookPosition() {
    const y = this.lineTop + (this.lineBottom - this.lineTop) * this.line.depth;
    return { x: this.holeX, y };
  }

  dropLine() {
    this.sound.play('drop');
    this.line.depth = 0;
    this.bite = { timer: 0, duration: 0, target: null };
    this.setState('line_down');
  }

  attemptHook() {
    const hook = this.getHookPosition();
    const radius = this.configs[this.difficulty].interestRadius;
    const fishCandidate = this.findNearbyEntity(this.entities.fish, hook, radius);
    const junkCandidate = this.findNearbyEntity(this.entities.junk, hook, radius);
    let target = fishCandidate;
    let type = 'fish';
    if (!fishCandidate && junkCandidate) {
      target = junkCandidate;
      type = 'junk';
    } else if (fishCandidate && junkCandidate) {
      const fishDist = this.distance(hook, fishCandidate);
      const junkDist = this.distance(hook, junkCandidate);
      if (junkDist < fishDist) {
        target = junkCandidate;
        type = 'junk';
      }
    }
    if (!target) {
      this.onMiss('Too slow!');
      return;
    }
    if (type === 'junk') {
      target.active = false;
      this.collectJunk();
      return;
    }
    this.entities.fish = this.entities.fish.filter((fish) => fish !== target);
    this.reelingTarget = target;
    this.startReeling(target);
  }

  findNearbyEntity(list, hook, radius) {
    for (const entity of list) {
      if (!entity.active) continue;
      const dist = this.distance(hook, entity);
      if (dist <= radius + entity.radius) {
        return entity;
      }
    }
    return null;
  }

  distance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.hypot(dx, dy);
  }

  startReeling(fish) {
    this.sound.play('hook');
    this.setState('reeling');
    this.reel.tension = 50;
    this.reel.timer = 0;
    this.reel.belowTimer = 0;
    this.reel.soundTimer = 0;
    this.reel.required = fish.reelDuration + (this.difficulty === 'hard' ? 1 : 0);
    this.toggleBiteBanner(false);
  }

  collectJunk() {
    this.score = Math.max(0, this.score - 15);
    this.streak = 0;
    this.multiplier = 1;
    this.spawnPopup('-15 Junk', '#f45b69');
    this.updateHUD();
    this.toggleBiteBanner(false);
    this.setState('missed');
  }

  onMiss(message) {
    this.sound.play('fail');
    this.spawnPopup(message || 'Missed!', '#f45b69');
    this.failures += 1;
    this.streak = 0;
    this.multiplier = 1;
    this.toggleBiteBanner(false);
    this.updateHUD();
    this.setState('missed');
    if (this.failures >= this.maxFails) {
      this.endRun();
    }
  }

  startRetract(nextState) {
    this.setState(nextState);
  }

  updateState(dt) {
    switch (this.state) {
      case 'line_down':
        this.line.depth = Math.min(this.line.targetDepth, this.line.depth + this.line.speed * dt);
        if (this.line.depth >= this.line.targetDepth - 0.001) {
          this.enterWaiting();
        }
        break;
      case 'waiting':
        this.bite.timer -= dt;
        if (this.bite.timer <= 0) {
          this.tryStartBite();
        }
        break;
      case 'bite_window':
        this.bite.duration -= dt;
        const progress = clamp(this.bite.duration / this.bite.total, 0, 1);
        this.hud.biteMeter.style.width = `${progress * 100}%`;
        if (this.bite.duration <= 0) {
          this.onMiss('The fish slipped away!');
        }
        break;
      case 'reeling':
        this.updateReeling(dt);
        break;
      case 'caught':
      case 'missed':
        this.line.depth = Math.max(0, this.line.depth - this.line.speed * dt);
        if (this.line.depth <= 0.01) {
          this.line.depth = 0;
          this.setState('idle');
        }
        break;
      default:
        break;
    }
  }

  enterWaiting() {
    this.setState('waiting');
    const config = this.configs[this.difficulty];
    this.bite.timer = randRange(config.biteDelay[0], config.biteDelay[1]);
    this.bite.target = null;
    this.bite.duration = 0;
    this.bite.total = 0;
    this.toggleBiteBanner(false);
  }

  tryStartBite() {
    const hook = this.getHookPosition();
    const fish = this.findNearbyEntity(this.entities.fish, hook, this.configs[this.difficulty].interestRadius);
    if (fish) {
      this.bite.target = fish;
      this.sound.play('bite');
      this.bite.total = this.configs[this.difficulty].biteWindow;
      this.bite.duration = this.bite.total;
      this.setState('bite_window');
      this.toggleBiteBanner(true);
      this.hud.biteMeter.style.width = '100%';
    } else {
      this.bite.timer = randRange(0.4, 0.9);
    }
  }

  updateReeling(dt) {
    if (!this.reelingTarget) {
      this.setState('missed');
      return;
    }
    const pull = (this.reelingTarget.pull + this.configs[this.difficulty].reelPullBoost) * dt;
    this.reel.tension -= pull;
    if (this.input.reel) {
      this.reel.tension += 45 * dt;
      this.reel.soundTimer -= dt;
      if (this.reel.soundTimer <= 0) {
        this.sound.play('reel');
        this.reel.soundTimer = 0.2;
      }
    }
    this.reel.tension = clamp(this.reel.tension, -5, 110);
    if (this.reel.tension >= 100) {
      this.onMiss('Line snapped!');
      this.reelingTarget = null;
      return;
    }
    if (this.reel.tension <= 0) {
      this.reel.belowTimer += dt;
    } else {
      this.reel.belowTimer = 0;
    }
    if (this.reel.belowTimer > 0.6) {
      this.onMiss('The fish escaped!');
      this.reelingTarget = null;
      return;
    }
    this.reel.timer += dt;
    if (this.reel.timer >= this.reel.required) {
      this.finishCatch();
      return;
    }
    this.updateTensionBar();
  }

  updateTensionBar() {
    const tension = clamp(this.reel.tension, 0, 100);
    this.hud.tension.style.width = `${tension}%`;
    const inSafe = tension >= 35 && tension <= 75;
    this.hud.tension.style.background = inSafe
      ? 'linear-gradient(135deg, #66f5c5, #31d8a2)'
      : 'linear-gradient(135deg, #f45b69, #ffd166)';
  }

  finishCatch() {
    this.sound.play('success');
    const hook = this.getHookPosition();
    for (let i = 0; i < 6; i += 1) {
      this.entities.particles.push(
        new Particle(hook.x, hook.y, { vx: randRange(-50, 50), vy: randRange(-120, -40), size: randRange(4, 8) })
      );
    }
    const gained = Math.round(this.reelingTarget.points * this.multiplier);
    this.score += gained;
    this.streak += 1;
    const multiplierBoost = Math.min(1 + Math.floor(this.streak / 3) * 0.5, 3);
    this.multiplier = multiplierBoost;
    this.spawnPopup(`+${gained}`, '#66f5c5');
    this.updateHUD();
    this.reelingTarget = null;
    this.setState('caught');
  }

  spawnPopup(text, color) {
    const hook = this.getHookPosition();
    this.entities.particles.push(
      new Particle(hook.x, hook.y - 10, {
        text,
        color,
        type: 'popup',
        life: 1,
        vx: randRange(-10, 10),
        vy: -30,
      })
    );
  }

  endRun() {
    this.setState('game_over');
    this.hud.finalScore.textContent = Math.floor(this.score);
    const stored = Number(localStorage.getItem('polarHookBest') || '0');
    const best = Math.max(stored, Math.floor(this.score));
    localStorage.setItem('polarHookBest', best);
    this.hud.bestScore.textContent = best;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new Game();
});
