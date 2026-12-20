// Прогон боёв ботом: node tools/balance.js [уровень] [easy|normal|legion]
import { createSim } from '../src/engine/sim.js';
import { CARD_ORDER } from '../src/data/cards.js';
import { autoPlay } from './bot.js';
const lvl = Number(process.argv[2] || 1);
const difficulty = process.argv[3] || 'normal';
const levels = Object.fromEntries(CARD_ORDER.map((id) => [id, lvl]));
let wins = 0; let waves = 0; const reached = [];
for (let seed = 1; seed <= 20; seed++) {
  const sim = autoPlay(createSim({ deckIds: CARD_ORDER, seed, levels, difficulty }), 1500);
  if (sim.state === 'won') wins++;
  waves += sim.wavesCleared;
  reached.push(sim.wavesCleared + (sim.state === 'won' ? '*' : ''));
}
console.log(`${difficulty} level ${lvl}: wins ${wins}/20, avg waves ${(waves / 20).toFixed(1)} |`, reached.join(' '));
