// Простой бот для проверки баланса без экрана: ставит карты перед приближающимися римлянами.
import { step, deploy, drainEvents } from '../src/engine/sim.js';
import { CARDS } from '../src/data/cards.js';
import { ARENA } from '../src/data/arena.js';

export function autoPlay(sim, maxSeconds = 600, { verbose = false } = {}) {
  let cooldown = 0;
  for (let i = 0; i < maxSeconds * 30 && sim.state === 'running'; i++) {
    step(sim);
    const ev = drainEvents(sim);
    if (verbose) for (const e of ev) if (['waveStart', 'waveCleared', 'won', 'lost'].includes(e.type)) console.log(sim.t.toFixed(1), e.type, e.wave ?? '', Math.round(sim.temple.hp));
    cooldown -= 1 / 30;
    if (cooldown > 0) continue;
    const foes = sim.entities.filter((e) => e.alive && e.team === 'enemy');
    if (!foes.length) continue;
    const lead = foes.reduce((a, b) => (a.y > b.y ? a : b));
    // Лечение, если Храм ранен и рядом свои.
    const hurt = sim.entities.filter((e) => e.alive && e.team === 'player' && e.kind === 'unit' && e.hp < e.maxHp * 0.5);
    const order = sim.deck.hand
      .map((id, slot) => ({ id, slot, def: CARDS[id] }))
      .filter((c) => c.def.cost <= sim.elixir)
      .sort((a, b) => b.def.cost - a.def.cost);
    for (const c of order) {
      if (c.def.kind === 'spell') {
        if (hurt.length) { deploy(sim, c.slot, hurt[0].x, hurt[0].y); cooldown = 1; break; }
        continue;
      }
      if (sim.elixir < 7 && lead.y < ARENA.river.top - 60) break; // копим
      const x = Math.min(Math.max(lead.x, 60), 660);
      const y = Math.min(Math.max(lead.y + 120, ARENA.deploy.y1 + 10), ARENA.deploy.y2 - 10);
      if (deploy(sim, c.slot, x, y) === 'ok') { cooldown = 1.2; break; }
    }
  }
  return sim;
}
