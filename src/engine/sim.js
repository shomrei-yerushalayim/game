// Симуляция боя. Не знает про экран и звук: всё, что видно и слышно, уходит в sim.events.
import { CARDS, levelMul } from '../data/cards.js';
import { ENEMIES, TEMPLE_HP } from '../data/enemies.js';
import { WAVES, WAVE_RULES, ELIXIR, DIFFICULTY } from '../data/waves.js';
import { ARENA } from '../data/arena.js';
import { makeRng } from './rng.js';
import { makeDeck, playFromHand } from './deck.js';
import { dist, gap, aimPoint, nextWaypoint, inDeployZone, clampPosition, distToRect, pushOutOfTemple } from './geometry.js';

export const STEP = 1 / 30;
const MAX_ENTITIES = 90;

export function createSim({ deckIds, levels = {}, seed = 1, waves = WAVES, difficulty = 'normal' } = {}) {
  const rng = makeRng(seed);
  const sim = {
    t: 0,
    difficulty: DIFFICULTY[difficulty] ? difficulty : 'normal',
    diff: DIFFICULTY[difficulty] || DIFFICULTY.normal,
    rng,
    levels,
    waves,
    elixir: ELIXIR.start,
    deck: makeDeck(deckIds, rng),
    entities: [],
    zones: [],      // зоны лечения
    projectiles: [], // только для картинки; урон уже посчитан
    events: [],
    nextId: 1,
    state: 'running', // 'won' | 'lost'
    wave: { index: -1, phase: 'countdown', timer: WAVE_RULES.firstDelay, queue: [], spawnTimer: 0 },
    coinsEarned: 0,
    wavesCleared: 0,
    stats: { deployed: 0, killed: 0 },
  };
  sim.temple = addEntity(sim, {
    team: 'player', kind: 'temple', id_: 'temple', hp: TEMPLE_HP, maxHp: TEMPLE_HP,
    x: ARENA.temple.cx, y: ARENA.temple.cy, r: 0, speed: 0,
  });
  return sim;
}

function addEntity(sim, e) {
  e.id = sim.nextId++;
  e.atkTimer = e.atkTimer ?? 0.4;
  e.buffs = { dmg: 1, speed: 1 };
  e.alive = true;
  e.age = 0;
  e.hitFlash = 0;
  e.moving = false;
  sim.entities.push(e);
  return e;
}

function emit(sim, type, data) { sim.events.push({ type, ...data }); }

// ---------- Розыгрыш карт ----------

export function canDeploy(sim, slot, x, y) {
  if (sim.state !== 'running') return 'over';
  const id = sim.deck.hand[slot];
  const def = CARDS[id];
  if (!def) return 'nocard';
  if (sim.elixir < def.cost) return 'elixir';
  if (def.kind !== 'spell' && !inDeployZone(x, y)) return 'zone';
  if (def.kind === 'spell' && (y < 20 || y > ARENA.h)) return 'zone';
  if (def.kind !== 'spell' && sim.entities.length >= MAX_ENTITIES) return 'full';
  return 'ok';
}

export function deploy(sim, slot, x, y) {
  const why = canDeploy(sim, slot, x, y);
  if (why !== 'ok') return why;
  const id = sim.deck.hand[slot];
  const def = CARDS[id];
  const mul = levelMul(sim.levels[id] || 1);
  sim.elixir -= def.cost;
  sim.deck = playFromHand(sim.deck, slot);
  sim.stats.deployed++;
  if (def.kind === 'spell') {
    sim.zones.push({
      x, y, radius: def.radius, kind: 'menorah', team: 'player',
      pulsesLeft: def.heal.pulses, interval: def.heal.interval, timer: 0, amount: def.heal.amount * mul, life: def.heal.pulses * def.heal.interval + 0.4,
    });
    emit(sim, 'spell', { card: id, x, y });
    return 'ok';
  }
  const u = addEntity(sim, {
    team: 'player', kind: 'unit', card: id, def,
    x, y, r: def.r, hp: def.hp * mul, maxHp: def.hp * mul, dmg: def.dmg * mul,
    range: def.range, rate: def.rate, speed: def.speed, sight: def.sight,
    splash: def.splash || 0, armor: def.armor || 0, projectile: def.projectile,
    chargeT: 0, charged: false, abilityTimer: 0, built: false,
  });
  u.atkTimer = 0.6;
  if (def.ability === 'buildWall') buildWall(sim, u, mul);
  emit(sim, 'deploy', { card: id, x, y });
  return 'ok';
}

function buildWall(sim, u, mul) {
  const w = u.def.wall;
  addEntity(sim, {
    team: 'player', kind: 'building', sub: 'wall', x: u.x, y: Math.max(u.y - 70, ARENA.river.bottom + 26),
    r: 22, w: w.width, hp: w.hp * mul, maxHp: w.hp * mul, dmg: 0, range: 0, speed: 0, life: w.duration, sight: 0,
  });
  emit(sim, 'build', { sub: 'wall', x: u.x, y: u.y - 70 });
}

function buildTower(sim, u) {
  const t = u.def.tower;
  const mul = levelMul(sim.levels[u.card] || 1);
  const side = u.x < ARENA.w / 2 ? 50 : -50;
  const spot = { x: u.x + side, y: Math.min(u.y + 30, ARENA.deploy.y2), r: t.r };
  pushOutOfTemple(spot, 8);
  addEntity(sim, {
    team: 'player', kind: 'building', sub: 'tower', x: spot.x, y: spot.y,
    r: t.r, hp: t.hp * mul, maxHp: t.hp * mul, dmg: t.dmg * mul, range: t.range, rate: t.rate,
    speed: 0, life: t.duration, sight: t.range + 30, projectile: 'stone',
  });
  emit(sim, 'build', { sub: 'tower', x: spot.x, y: spot.y });
}

// ---------- Волны ----------

function spawnEnemy(sim, type) {
  const def = ENEMIES[type];
  const hpMul = (sim.waves[sim.wave.index]?.hpMul || 1) * sim.diff.hpMul;
  const s = ARENA.spawn;
  const x = s.x1 + sim.rng() * (s.x2 - s.x1);
  return addEntity(sim, {
    team: 'enemy', kind: 'unit', enemy: type, def,
    x, y: s.y + (sim.rng() - 0.5) * 40, r: def.r, hp: def.hp * hpMul, maxHp: def.hp * hpMul, dmg: def.dmg * (1 + ((sim.waves[sim.wave.index]?.hpMul || 1) - 1) / 2) * sim.diff.dmgMul,
    range: def.range, rate: def.rate, speed: def.speed, sight: def.sight,
    splash: def.splash || 0, armor: def.armor || 0, projectile: def.projectile, targets: def.targets, boss: !!def.boss, miniBoss: !!def.miniBoss,
  });
}

function updateWaves(sim, dt) {
  const w = sim.wave;
  if (w.phase === 'countdown' || w.phase === 'break') {
    w.timer -= dt;
    if (w.timer <= 0) {
      w.index++;
      const def = sim.waves[w.index];
      w.queue = [];
      const bosses = [];
      for (const [type, n] of def.units) {
        const big = ENEMIES[type].boss || ENEMIES[type].miniBoss;
        const count = big ? n : Math.max(1, Math.round(n * sim.diff.countMul));
        for (let i = 0; i < count; i++) (big ? bosses : w.queue).push(type);
      }
      // Босс выходит после первой пачки, чтобы было время подготовиться.
      w.queue.splice(3, 0, ...bosses);
      w.phase = 'spawning';
      w.spawnTimer = 0;
      emit(sim, 'waveStart', { wave: w.index + 1, boss: !!def.boss });
    }
  } else if (w.phase === 'spawning') {
    w.spawnTimer -= dt;
    if (w.spawnTimer <= 0 && w.queue.length) {
      const type = w.queue.shift();
      spawnEnemy(sim, type);
      if (ENEMIES[type].boss) emit(sim, 'boss', {});
      else if (ENEMIES[type].miniBoss) emit(sim, 'miniBoss', { enemy: type });
      w.spawnTimer = WAVE_RULES.spawnGap;
    }
    if (!w.queue.length) w.phase = 'fighting';
  } else if (w.phase === 'fighting') {
    if (!sim.entities.some((e) => e.alive && e.team === 'enemy')) {
      const n = w.index + 1;
      sim.wavesCleared = n;
      const coins = Math.round(WAVE_RULES.coinsPerWave(n) * sim.diff.coinMul);
      sim.coinsEarned += coins;
      emit(sim, 'waveCleared', { wave: n, coins });
      if (n >= sim.waves.length) {
        sim.coinsEarned += Math.round(WAVE_RULES.winBonus * sim.diff.coinMul);
        sim.state = 'won';
        emit(sim, 'won', {});
      } else {
        w.phase = 'break';
        w.timer = WAVE_RULES.breakAfterWave;
      }
    }
  }
}

// ---------- Бой ----------

const isFoe = (a, b) => a.team !== b.team && b.alive;

function pickTarget(sim, u) {
  let best = null;
  let bestD = Infinity;
  for (const e of sim.entities) {
    if (!isFoe(u, e)) continue;
    if (u.targets === 'buildings' && e.kind === 'unit') continue;
    if (e.kind === 'temple') continue;
    const d = gap(u, e);
    if (d <= u.sight && d < bestD) { bestD = d; best = e; }
  }
  if (!best && u.team === 'enemy') best = sim.temple;
  if (!best && u.team === 'player' && u.kind === 'unit' && u.speed > 0) {
    // Враг уже на нашем берегу — герои идут защищать Храм, даже если он далеко.
    for (const e of sim.entities) {
      if (!isFoe(u, e) || e.kind !== 'unit' || e.y < ARENA.river.top) continue;
      const d = gap(u, e);
      if (d < bestD) { bestD = d; best = e; }
    }
  }
  return best;
}

function damage(sim, attacker, target, amount) {
  if (!target.alive) return;
  const real = amount * (1 - Math.max(target.armor || 0, target.shield || 0));
  target.hp -= real;
  target.hitFlash = 0.15;
  if (target.hp <= 0) kill(sim, target, attacker);
}

function kill(sim, e) {
  e.alive = false;
  e.hp = 0;
  if (e.kind === 'temple') {
    sim.state = 'lost';
    emit(sim, 'lost', {});
    return;
  }
  if (e.team === 'enemy') sim.stats.killed++;
  emit(sim, 'death', { x: e.x, y: e.y, team: e.team, boss: !!e.boss, kind: e.kind });
  if (e.def && e.def.ability === 'menorahOnDeath') {
    const z = e.def.healZone;
    const mul = levelMul(sim.levels[e.card] || 1);
    sim.zones.push({ x: e.x, y: e.y, radius: z.radius, kind: 'menorah', team: 'player', perSec: z.perSec * mul, life: z.duration, continuous: true });
    emit(sim, 'menorah', { x: e.x, y: e.y });
  }
}

function strike(sim, u, target) {
  let amount = u.dmg * u.buffs.dmg;
  if (u.charged) { amount *= u.def.charge.dmgMul; u.charged = false; u.chargeT = 0; emit(sim, 'charge', { x: u.x, y: u.y }); }
  let splash = u.splash;
  if (u.def?.ability === 'starStrike') {
    // Каждый N-й удар — «удар звезды»: сильнее и задевает всех вокруг цели.
    u.strikes = (u.strikes || 0) + 1;
    if (u.strikes % u.def.star.every === 0) {
      amount *= u.def.star.dmgMul;
      splash = u.def.star.splash;
      const a = aimPoint(u, target);
      emit(sim, 'star', { x: a.x, y: a.y, radius: splash });
    }
  }
  const aim = aimPoint(u, target);
  if (u.projectile) {
    sim.projectiles.push({ kind: u.projectile, x1: u.x, y1: u.y, x2: aim.x, y2: aim.y, t: 0, dur: 0.25 });
    emit(sim, 'shoot', { kind: u.projectile, team: u.team });
  } else {
    emit(sim, 'hit', { x: aim.x, y: aim.y, team: u.team, temple: target.kind === 'temple' });
  }
  u.lastStrike = sim.t; // для анимации удара
  if (splash) {
    const cx = aim.x;
    const cy = aim.y;
    for (const e of sim.entities) {
      if (!isFoe(u, e)) continue;
      if (e === target || (e.kind !== 'temple' && dist(cx, cy, e.x, e.y) - e.r <= splash)) damage(sim, u, e, amount);
    }
  } else {
    damage(sim, u, target, amount);
  }
}

function supportAct(sim, u) {
  const d = u.def;
  if (d.ability === 'shofarPulse') {
    for (const e of sim.entities) {
      if (e.alive && e.team === 'player' && e.kind === 'unit' && dist(u.x, u.y, e.x, e.y) <= d.pulse.radius) {
        e.hp = Math.min(e.maxHp, e.hp + d.pulse.heal * levelMul(sim.levels[u.card] || 1));
        e.shofarBoost = d.pulse.duration;
      }
    }
    u.lastStrike = sim.t;
    emit(sim, 'shofar', { x: u.x, y: u.y, radius: d.pulse.radius });
  }
}

function updateUnit(sim, u, dt) {
  u.age += dt;
  if (u.hitFlash > 0) u.hitFlash -= dt;
  if (u.life !== undefined) {
    u.life -= dt;
    if (u.life <= 0) { u.alive = false; emit(sim, 'expire', { x: u.x, y: u.y }); return; }
  }
  if (u.def && u.def.ability === 'buildTower' && !u.built && u.age >= u.def.tower.delay) {
    u.built = true;
    buildTower(sim, u);
  }
  if (u.shofarBoost > 0) u.shofarBoost -= dt;

  const speedMul = u.buffs.speed * (u.charged ? u.def.charge.speedMul : 1);
  const target = u.range > 0 || u.def?.ability === 'mayorAura' ? pickTarget(sim, u) : null;
  u.target = target;
  u.moving = false;
  u.atkTimer -= dt;

  if (!target) {
    if (u.kind === 'unit' && u.team === 'player') {
      // Нет врагов рядом — идём к своему мосту и ждём.
      const hy = ARENA.holdY;
      if (Math.abs(u.y - hy) > 8) moveToward(sim, u, u.x, hy, u.speed * speedMul, dt);
    }
    return;
  }

  const g = gap(u, target);
  if (g <= u.range) {
    if (u.def?.ability === 'mayorAura') return; // Мэр не бьёт, а вдохновляет.
    if (u.atkTimer <= 0) {
      if (u.def?.ability === 'shofarPulse') supportAct(sim, u);
      else strike(sim, u, target);
      u.atkTimer = u.rate;
    }
    if (u.def?.ability === 'charge') u.chargeT = 0;
  } else if (u.speed > 0) {
    const p = aimPoint(u, target);
    moveToward(sim, u, p.x, p.y, u.speed * speedMul, dt);
    if (u.def?.ability === 'charge') {
      u.chargeT += dt;
      if (u.chargeT >= u.def.charge.after) u.charged = true;
    }
  }
}

function moveToward(sim, u, tx, ty, speed, dt) {
  const wp = nextWaypoint(u.x, u.y, tx, ty);
  const dx = wp.x - u.x;
  const dy = wp.y - u.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.5) return;
  const step = Math.min(d, speed * dt);
  u.x += (dx / d) * step;
  u.y += (dy / d) * step;
  u.moving = true;
  u.face = dx < 0 ? -1 : 1;
}

function separate(sim) {
  const list = sim.entities;
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a.alive || a.kind === 'temple') continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (!b.alive || b.kind === 'temple') continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.r + b.r - 6;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) / 2;
      const nx = dx / d;
      const ny = dy / d;
      const aFixed = a.kind === 'building';
      const bFixed = b.kind === 'building';
      if (aFixed && bFixed) continue;
      if (aFixed) { b.x += nx * push * 2; b.y += ny * push * 2; } else if (bFixed) { a.x -= nx * push * 2; a.y -= ny * push * 2; } else {
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      }
    }
  }
  for (const e of list) if (e.alive && e.kind === 'unit') clampPosition(e);
}

function applyAuras(sim) {
  for (const e of sim.entities) {
    e.buffs.dmg = 1;
    e.buffs.speed = 1;
    e.inspired = false;
    e.shield = 0;
    if (e.shofarBoost > 0 && e.team === 'player') e.buffs.dmg *= CARDS['shofar-blower'].pulse.dmgBoost;
  }
  // Юлиан держит щит над римлянами рядом с собой (сам он и так в броне).
  for (const j of sim.entities) {
    if (!j.alive || !j.def?.shieldAura) continue;
    const a = j.def.shieldAura;
    for (const e of sim.entities) {
      if (e.alive && e.team === 'enemy' && e !== j && dist(j.x, j.y, e.x, e.y) <= a.radius) e.shield = a.armor;
    }
  }
  for (const m of sim.entities) {
    if (!m.alive || m.def?.ability !== 'mayorAura') continue;
    const a = m.def.aura;
    for (const e of sim.entities) {
      if (e.alive && e.team === 'player' && e.kind === 'unit' && e !== m && dist(m.x, m.y, e.x, e.y) <= a.radius) {
        e.buffs.dmg = Math.max(e.buffs.dmg, 1) * a.dmgBoost;
        e.buffs.speed = a.speedBoost;
        e.inspired = true;
      }
    }
  }
}

function updateZones(sim, dt) {
  for (const z of sim.zones) {
    z.life -= dt;
    const healAll = (amount) => {
      for (const e of sim.entities) {
        if (!e.alive || e.team !== z.team) continue;
        const inside = e.kind === 'temple'
          ? distToRect(z.x, z.y, ARENA.temple) <= z.radius
          : dist(z.x, z.y, e.x, e.y) <= z.radius + e.r;
        if (inside) e.hp = Math.min(e.maxHp, e.hp + amount);
      }
    };
    if (z.continuous) healAll(z.perSec * dt);
    else if (z.pulsesLeft > 0) {
      z.timer -= dt;
      if (z.timer <= 0) { healAll(z.amount); z.pulsesLeft--; z.timer = z.interval; emit(sim, 'heal', { x: z.x, y: z.y }); }
    }
  }
  sim.zones = sim.zones.filter((z) => z.life > 0);
}

export function step(sim, dt = STEP) {
  if (sim.state !== 'running') return;
  sim.t += dt;
  sim.elixir = Math.min(ELIXIR.max, sim.elixir + ELIXIR.perSec * dt);
  updateWaves(sim, dt);
  applyAuras(sim);
  for (const e of sim.entities) if (e.alive && e.kind !== 'temple') updateUnit(sim, e, dt);
  separate(sim);
  updateZones(sim, dt);
  for (const p of sim.projectiles) p.t += dt;
  sim.projectiles = sim.projectiles.filter((p) => p.t < p.dur);
  sim.entities = sim.entities.filter((e) => e.alive || e.kind === 'temple');
}

export function drainEvents(sim) {
  const ev = sim.events;
  sim.events = [];
  return ev;
}
