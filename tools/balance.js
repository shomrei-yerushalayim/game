// Прогон боёв ботом: node tools/balance.js [уровень]
import { createSim } from '../src/engine/sim.js';
import { CARD_ORDER } from '../src/data/cards.js';
import { autoPlay } from './bot.js';
const lvl = Number(process.argv[2] || 1);
const levels = Object.fromEntries(CARD_ORDER.map((id) => [id, lvl]));
let wins = 0; const reached = [];
for (let seed = 1; seed <= 20; seed++) {
  const sim = autoPlay(createSim({ deckIds: CARD_ORDER, seed, levels }), 1500);
  if (sim.state === 'won') wins++;
  reached.push(sim.wavesCleared + (sim.state === 'won' ? '*' : '') + ':' + Math.round(sim.temple.hp) + ':' + Math.round(sim.t));
}
console.log(`level ${lvl}: wins ${wins}/20`, reached.join(' '));
