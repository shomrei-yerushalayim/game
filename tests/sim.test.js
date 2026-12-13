// Тесты логики боя: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, step, deploy, canDeploy, drainEvents } from '../src/engine/sim.js';
import { makeDeck, playFromHand } from '../src/engine/deck.js';
import { makeRng } from '../src/engine/rng.js';
import { nextWaypoint, inDeployZone } from '../src/engine/geometry.js';
import { CARD_ORDER, CARDS } from '../src/data/cards.js';
import { ARENA } from '../src/data/arena.js';
import { ELIXIR } from '../src/data/waves.js';
import { autoPlay } from '../tools/bot.js';

const run = (sim, seconds) => { for (let i = 0; i < seconds * 30; i++) step(sim); };

test('колода: 4 в руке, сыгранная уходит в конец очереди', () => {
  const d = makeDeck(CARD_ORDER, makeRng(3));
  assert.equal(d.hand.length, 4);
  assert.equal(d.queue.length, CARD_ORDER.length - 4);
  const played = d.hand[1];
  const next = d.queue[0];
  const d2 = playFromHand(d, 1);
  assert.equal(d2.hand[1], next);
  assert.equal(d2.queue[d2.queue.length - 1], played);
  assert.equal(new Set([...d2.hand, ...d2.queue]).size, CARD_ORDER.length);
});

test('эликсир копится и не превышает максимум', () => {
  const sim = createSim({ deckIds: CARD_ORDER, waves: [{ units: [['legionary', 1]] }] });
  assert.equal(sim.elixir, ELIXIR.start);
  run(sim, 60);
  assert.equal(sim.elixir, ELIXIR.max);
});

test('нельзя ставить героя на половину врага или без эликсира', () => {
  const sim = createSim({ deckIds: CARD_ORDER });
  const slot = sim.deck.hand.findIndex((id) => CARDS[id].kind === 'unit');
  sim.elixir = 10;
  assert.equal(canDeploy(sim, slot, 360, 200), 'zone');
  sim.elixir = 0;
  assert.equal(canDeploy(sim, slot, 360, 600), 'elixir');
  sim.elixir = 10;
  assert.equal(deploy(sim, slot, 360, 600), 'ok');
  assert.ok(sim.elixir < 10);
});

test('реку переходят только по мосту', () => {
  const wp = nextWaypoint(360, 150, 360, 600);
  assert.ok(ARENA.bridges.some((b) => b.x === wp.x), 'первая точка — вход на мост');
  assert.ok(wp.y < ARENA.river.top);
});

test('зона высадки — своя половина', () => {
  assert.equal(inDeployZone(360, 600), true);
  assert.equal(inDeployZone(360, 900), false);
  assert.equal(inDeployZone(360, 200), false);
});

test('без защиты римляне доходят до Храма и разрушают его', () => {
  const sim = createSim({ deckIds: CARD_ORDER, seed: 2 });
  run(sim, 400);
  assert.equal(sim.state, 'lost');
  assert.ok(sim.temple.hp <= 0);
});

test('легионер получает урон и погибает от Давида', () => {
  const sim = createSim({ deckIds: CARD_ORDER, waves: [{ units: [['legionary', 1]] }], seed: 5 });
  sim.deck.hand[0] = 'king-david';
  sim.elixir = 10;
  deploy(sim, 0, 360, 600);
  run(sim, 40);
  const ev = drainEvents(sim);
  assert.ok(ev.some((e) => e.type === 'death' && e.team === 'enemy'));
  assert.equal(sim.state, 'won');
});

test('Маккавей после гибели оставляет лечащую менору', () => {
  const sim = createSim({ deckIds: CARD_ORDER, waves: [{ units: [['titus', 1]] }], seed: 1 });
  sim.deck.hand[0] = 'yehuda-maccabi';
  sim.elixir = 10;
  deploy(sim, 0, 360, 600);
  let menorah = false;
  for (let i = 0; i < 30 * 60 && !menorah; i++) { step(sim); menorah = drainEvents(sim).some((e) => e.type === 'menorah'); }
  assert.ok(menorah);
});

test('бот с героями 1 уровня проходит игру хотя бы в части боёв, а без игры — проигрыш', () => {
  let wins = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const sim = createSim({ deckIds: CARD_ORDER, seed });
    autoPlay(sim, 600);
    if (sim.state === 'won') wins++;
  }
  assert.ok(wins >= 2, `бот выиграл ${wins} из 8`);
});
