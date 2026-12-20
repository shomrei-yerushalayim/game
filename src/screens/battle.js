// Экран боя: игровой цикл, рука карт, перетаскивание, события боя → звук и эффекты.
import { createSim, step, deploy, canDeploy, drainEvents, STEP } from '../engine/sim.js';
import { CARDS, CARD_ORDER } from '../data/cards.js';
import { ELIXIR, WAVES } from '../data/waves.js';
import { ARENA } from '../data/arena.js';
import { T } from '../i18n/he.js';
import { makeRenderer } from '../render/renderer.js';
import { $, el, cardEl, show, overlay, toast } from '../ui/dom.js';
import { sfx, startMusic, stopMusic } from '../audio/sound.js';
import { img } from '../assets.js';

let current = null;

export function startBattle(game, { onExit, save }) {
  if (current) current.stop();
  const b = new Battle(game, onExit, save);
  current = b;
  b.start();
}

class Battle {
  constructor(game, onExit, save) {
    this.game = game;
    this.onExit = onExit;
    this.save = save;
    this.sim = createSim({ deckIds: CARD_ORDER, levels: { ...game.progress.levels }, seed: (Date.now() % 100000) + 1, difficulty: game.progress.difficulty });
    this.canvas = $('#arena');
    this.renderer = makeRenderer(this.canvas);
    this.view = { dragCard: null, dragPos: null, dt: 0 };
    this.selected = -1;
    this.paused = false;
    this.running = false;
    this.acc = 0;
    this.last = 0;
    this.handKey = '';
    this.bannerTimer = 0;
    this.finished = false;
  }

  start() {
    show('screen-battle');
    $('#btn-pause').textContent = '⏸';
    $('#next-label').textContent = T.next;
    this.bindUi();
    this.renderHand(true);
    this.updateHud();
    this.renderer.draw(this.sim, this.view);
    // Заставка «соперник против вас», потом обучение (первый раз) или сразу бой.
    const go = () => {
      if (!this.game.progress.tutorialDone) this.tutorial(0);
      else this.resume();
    };
    if (img.versus) {
      $('#versus-img').src = img.versus.src;
      overlay('versus', true);
      sfx.wave();
      setTimeout(() => { overlay('versus', false); go(); }, 1800);
    } else go();
  }

  bindUi() {
    $('#btn-pause').onclick = () => { sfx.click(); this.pause(); };
    $('#pause-title').textContent = T.pause;
    $('#btn-resume').textContent = T.resume;
    $('#btn-quit').textContent = T.quit;
    $('#btn-resume').onclick = () => { sfx.click(); overlay('pause', false); this.resume(); };
    $('#btn-quit').onclick = () => { sfx.click(); overlay('pause', false); this.finish(true); };
    this.onVis = () => { if (document.hidden && this.running) this.pause(); };
    document.addEventListener('visibilitychange', this.onVis);

    // Тап по арене при выбранной карте ставит её.
    this.canvas.onpointerup = (ev) => {
      if (this.selected < 0 || this.dragging) return;
      const p = this.toArena(ev.clientX, ev.clientY);
      this.tryDeploy(this.selected, p.x, p.y);
    };
  }

  tutorial(i) {
    const steps = T.tutorial;
    $('#tut-text').textContent = steps[i];
    const dots = $('#tut-dots');
    dots.replaceChildren(...steps.map((_, k) => el('span', k === i ? 'on' : '')));
    const btn = $('#tut-next');
    btn.textContent = i === steps.length - 1 ? T.tutorialDone : T.tutorialNext;
    const tut = $('#tutorial');
    tut.classList.toggle('bottom', i === 1 || i === 2);
    tut.classList.toggle('top', i === 3);
    overlay('tutorial', true);
    btn.onclick = () => {
      sfx.click();
      if (i < steps.length - 1) this.tutorial(i + 1);
      else {
        overlay('tutorial', false);
        this.game.progress.tutorialDone = true;
        this.save();
        this.resume();
      }
    };
  }

  resume() {
    this.paused = false;
    this.running = true;
    this.last = performance.now();
    if (this.game.progress.music) startMusic('battle');
    if (!this.raf) this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  pause() {
    if (this.finished) return;
    this.paused = true;
    this.running = false;
    overlay('pause', true);
  }

  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    document.removeEventListener('visibilitychange', this.onVis);
    stopMusic();
  }

  frame(now) {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    let dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (!this.running) { dt = 0; }
    // Для проверки: адрес с #fast ускоряет бой в 6 раз.
    this.acc += dt * (location.hash === '#fast' ? 6 : 1);
    while (this.acc >= STEP) {
      step(this.sim);
      this.acc -= STEP;
    }
    this.handleEvents();
    this.view.dt = dt;
    this.renderer.draw(this.sim, this.view);
    this.updateHud();
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) $('#banner').classList.remove('show');
    }
    if (this.sim.state !== 'running' && !this.finished) this.finish(false);
  }

  handleEvents() {
    const fx = this.renderer.addFx;
    for (const e of drainEvents(this.sim)) {
      switch (e.type) {
        case 'deploy': sfx.deploy(); fx({ type: 'ring', x: e.x, y: e.y, radius: 40, color: '#9fd0ff', life: 0.4 }); break;
        case 'spell': sfx.heal(); fx({ type: 'ring', x: e.x, y: e.y, radius: CARDS[e.card].radius, color: '#fff6a0', life: 0.6 }); break;
        case 'hit': sfx.hit(); fx({ type: 'hit', x: e.x, y: e.y, team: e.team, life: 0.25 }); break;
        case 'shoot': sfx.shoot(); break;
        case 'death': sfx.death(); fx({ type: 'death', x: e.x, y: e.y, team: e.team, life: 0.5 }); break;
        case 'shofar': sfx.shofar(); fx({ type: 'ring', x: e.x, y: e.y, radius: e.radius, color: '#ffd700', life: 0.8 }); break;
        case 'menorah': sfx.heal(); break;
        case 'heal': fx({ type: 'text', x: e.x, y: e.y - 30, text: '+', color: '#7dffa0', size: 34, life: 0.6 }); break;
        case 'star': sfx.hit(); fx({ type: 'star', x: e.x, y: e.y, radius: e.radius, life: 0.5 }); break;
        case 'charge': fx({ type: 'ring', x: e.x, y: e.y, radius: 50, color: '#ff6a3a', life: 0.35 }); break;
        case 'build': sfx.build(); fx({ type: 'death', x: e.x, y: e.y, team: 'player', life: 0.5 }); break;
        case 'waveStart':
          sfx.wave();
          this.banner(e.boss ? T.bossWave : T.waveStart(e.wave, WAVES.length), e.boss, 2.2);
          break;
        case 'boss': sfx.boss(); break;
        case 'miniBoss': sfx.boss(); this.banner(T.miniBoss[e.enemy], true, 2.4); break;
        case 'waveCleared':
          sfx.cleared();
          this.banner(T.waveCleared(e.coins), false, 2.2);
          break;
        default: break;
      }
    }
  }

  banner(text, boss, sec) {
    const b = $('#banner');
    b.textContent = text;
    b.classList.toggle('boss', !!boss);
    b.classList.add('show');
    this.bannerTimer = sec;
  }

  updateHud() {
    const s = this.sim;
    const w = s.wave;
    let label;
    if (w.phase === 'countdown') label = `${T.nextWaveIn(Math.ceil(w.timer))}`;
    else if (w.phase === 'break') label = `${T.nextWaveIn(Math.ceil(w.timer))}`;
    else label = `${T.wave} ${w.index + 1} ${T.of} ${WAVES.length} · ${T.difficulty[s.difficulty].name}`;
    if (this.waveText !== label) { $('#wave-label').textContent = label; this.waveText = label; }
    const coins = String(s.coinsEarned);
    if (this.coinsText !== coins) { $('#battle-coins').textContent = coins; this.coinsText = coins; }
    $('#elixir-fill').style.width = `${(s.elixir / ELIXIR.max) * 100}%`;
    const n = String(Math.floor(s.elixir));
    if (this.elixirText !== n) { $('#elixir-num').textContent = n; this.elixirText = n; }
    this.renderHand(false);
  }

  renderHand(force) {
    const s = this.sim;
    const key = s.deck.hand.join(',') + '|' + s.deck.queue[0];
    const hand = $('#hand');
    if (force || key !== this.handKey) {
      this.handKey = key;
      hand.replaceChildren();
      s.deck.hand.forEach((id, slot) => {
        const c = cardEl(id);
        c.dataset.slot = String(slot);
        this.bindCard(c, slot);
        hand.append(c);
      });
      $('#next-img').replaceChildren(cardEl(s.deck.queue[0]));
      if (this.selected >= 0) this.select(-1);
    }
    for (const c of hand.children) {
      const def = CARDS[c.dataset.card];
      c.classList.toggle('unaffordable', def.cost > s.elixir);
    }
  }

  select(slot) {
    this.selected = slot;
    for (const c of $('#hand').children) c.classList.toggle('selected', Number(c.dataset.slot) === slot);
    this.view.dragCard = slot >= 0 ? this.sim.deck.hand[slot] : null;
    this.view.dragPos = null;
  }

  bindCard(c, slot) {
    c.onpointerdown = (ev) => {
      if (!this.running) return;
      ev.preventDefault();
      c.setPointerCapture(ev.pointerId);
      const startX = ev.clientX;
      const startY = ev.clientY;
      let moved = false;
      const ghost = $('#drag-ghost');
      const id = this.sim.deck.hand[slot];
      const move = (e) => {
        if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) < 12) return;
        if (!moved) {
          moved = true;
          this.dragging = true;
          ghost.replaceChildren(cardEl(id));
          ghost.style.display = 'block';
          c.classList.add('dragging');
          this.view.dragCard = id;
        }
        const local = this.toApp(e.clientX, e.clientY);
        ghost.style.left = `${local.x}px`;
        ghost.style.top = `${local.y}px`;
        const p = this.toArena(e.clientX, e.clientY);
        const over = p.y >= 0 && p.y <= ARENA.h;
        this.view.dragPos = over ? p : null;
        ghost.style.opacity = over ? '0' : '0.9';
      };
      const up = (e) => {
        c.removeEventListener('pointermove', move);
        c.removeEventListener('pointerup', up);
        c.removeEventListener('pointercancel', up);
        ghost.style.display = 'none';
        c.classList.remove('dragging');
        if (moved) {
          this.dragging = false;
          const p = this.toArena(e.clientX, e.clientY);
          this.view.dragCard = null;
          this.view.dragPos = null;
          if (e.type === 'pointerup' && p.y >= 0 && p.y <= ARENA.h) this.tryDeploy(slot, p.x, p.y);
          this.select(-1);
        } else {
          sfx.click();
          this.select(this.selected === slot ? -1 : slot);
        }
      };
      c.addEventListener('pointermove', move);
      c.addEventListener('pointerup', up);
      c.addEventListener('pointercancel', up);
    };
  }

  tryDeploy(slot, x, y) {
    const why = canDeploy(this.sim, slot, x, y);
    if (why === 'ok') {
      deploy(this.sim, slot, x, y);
      this.select(-1);
      this.renderHand(true);
    } else if (why === 'elixir') { sfx.error(); toast(T.notEnoughElixir); }
    else if (why === 'zone') { sfx.error(); toast(T.wrongZone); }
  }

  // Координаты экрана → координаты поля 720×1280 и арены 720×1000.
  toApp(cx, cy) {
    const r = $('#app').getBoundingClientRect();
    const s = r.width / 720;
    return { x: (cx - r.left) / s, y: (cy - r.top) / s };
  }

  toArena(cx, cy) {
    const r = this.canvas.getBoundingClientRect();
    const s = r.width / ARENA.w;
    return { x: (cx - r.left) / s, y: (cy - r.top) / s };
  }

  finish(quit) {
    if (this.finished) return;
    this.finished = true;
    this.stop();
    const s = this.sim;
    const p = this.game.progress;
    const won = s.state === 'won';
    const reached = s.wavesCleared;
    const newBest = reached > p.bestWave;
    p.coins += s.coinsEarned;
    if (newBest) p.bestWave = reached;
    this.save();
    if (quit) { this.onExit(); return; }
    if (won) sfx.win(); else sfx.lose();
    $('#result-title').textContent = won ? T.won : T.lost;
    $('#result-text').textContent = won ? T.wonText : T.lostText;
    $('#result-waves').textContent = T.wavesCleared(reached);
    $('#result-coins').textContent = T.coinsEarned(s.coinsEarned);
    $('#result-best').textContent = newBest ? T.newBest : '';
    $('#btn-again').textContent = T.again;
    $('#btn-menu').textContent = T.toMenu;
    $('#btn-again').onclick = () => { sfx.click(); overlay('result', false); startBattle(this.game, { onExit: this.onExit, save: this.save }); };
    $('#btn-menu').onclick = () => { sfx.click(); overlay('result', false); this.onExit(); };
    setTimeout(() => overlay('result', true), 700);
  }
}
