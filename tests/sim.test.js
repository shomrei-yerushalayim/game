// Тесты логики боя: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, step, deploy, canDeploy, drainEvents } from '../src/engine/sim.js';
import { makeDeck, playFromHand } from '../src/engine/deck.js';
import { makeRng } from '../src/engine/rng.js';
import { nextWaypoint, inDeployZone } from '../src/engine/geometry.js';
import { CARD_ORDER, CARDS, MAX_LEVEL } from '../src/data/cards.js';
import { ARENA } from '../src/data/arena.js';
import { ELIXIR, WAVES, WAVE_RULES } from '../src/data/waves.js';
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

test('15 волн: Тит на последней, каждая волна сложнее, монет за волну больше', () => {
  assert.equal(WAVES.length, 15);
  WAVES.forEach((w, i) => assert.equal(w.units.some(([t]) => t === 'titus'), i === 14, `Тит только в 15-й волне (волна ${i + 1})`));
  assert.ok(WAVES[14].boss);
  const size = (w) => w.units.reduce((a, [, n]) => a + n, 0);
  for (let i = 1; i < 14; i++) {
    assert.ok(WAVES[i].hpMul > WAVES[i - 1].hpMul, `волна ${i + 1} крепче предыдущей`);
    assert.ok(size(WAVES[i]) >= size(WAVES[i - 1]) - 1, `в волне ${i + 1} не меньше врагов`);
  }
  for (let n = 2; n <= 15; n++) assert.ok(WAVE_RULES.coinsPerWave(n) > WAVE_RULES.coinsPerWave(n - 1));
});

test('бот с героями 1 уровня проходит часть волн, с прокачанными — побеждает Тита', () => {
  const play = (lvl, seed) => autoPlay(createSim({ deckIds: CARD_ORDER, seed, levels: Object.fromEntries(CARD_ORDER.map((id) => [id, lvl])) }), 1500);
  let cleared = 0;
  for (let seed = 1; seed <= 4; seed++) cleared += play(1, seed).wavesCleared;
  assert.ok(cleared / 4 >= 5, `новичок проходит в среднем ${cleared / 4} волн`);
  let wins = 0;
  for (let seed = 1; seed <= 4; seed++) if (play(MAX_LEVEL, seed).state === 'won') wins++;
  assert.ok(wins >= 3, `бот с максимальными героями выиграл ${wins} из 4`);
});
