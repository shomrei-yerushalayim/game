import { CARDS, MAX_LEVEL, levelMul, upgradeCost } from '../data/cards.js';
import { HEROES, T } from '../i18n/he.js';
import { $, el, cardEl, show, toast } from '../ui/dom.js';
import { sfx } from '../audio/sound.js';

export function showHero(game, id, { onBack, onUpgrade }) {
  const back = $('#hero-back');
  back.textContent = T.back;
  back.onclick = () => { sfx.click(); onBack(); };
  render(game, id, onUpgrade);
  show('screen-hero');
  $('#screen-hero').scrollTop = 0;
}

function render(game, id, onUpgrade) {
  const def = CARDS[id];
  const h = HEROES[id];
  const level = game.progress.levels[id] || 1;
  const mul = levelMul(level);
  const nextMul = levelMul(level + 1);
  const box = $('#hero-big');
  box.replaceChildren();

  const head = el('div', 'hero-head');
  head.append(cardEl(id, { showName: false }));
  const info = el('div');
  info.append(el('h1', '', h.name), el('div', 'role', h.role), el('div', 'level', `${T.level} ${level} / ${MAX_LEVEL}`));
  head.append(info);
  box.append(head);

  const stats = el('div', 'stats');
  const stat = (k, v, up) => {
    const s = el('div', 'stat');
    s.append(el('div', 'k', k));
    const val = el('div', 'v', v);
    if (up && level < MAX_LEVEL) val.append(el('span', 'up', up));
    s.append(val);
    stats.append(s);
  };
  stat(T.cost, String(def.cost));
  if (def.kind === 'spell') {
    stat(T.heal, `${Math.round(def.heal.amount * mul)} ×${def.heal.pulses}`, `+${Math.round(def.heal.amount * (nextMul - mul))}`);
  } else {
    stat(T.hp, String(Math.round(def.hp * mul)), `+${Math.round(def.hp * (nextMul - mul))}`);
    if (def.dmg > 0) stat(T.dmg, String(Math.round(def.dmg * mul)), `+${Math.round(def.dmg * (nextMul - mul))}`);
    stat(T.range, def.range > 100 ? T.ranged : T.melee);
    stat(T.speed, T.speedWords(def.speed));
  }
  box.append(stats);

  const ab = el('div', 'box');
  ab.append(el('h3', '', T.ability), el('p', '', h.ability));
  box.append(ab);

  const st = el('div', 'box story');
  st.append(el('h3', '', T.story), el('p', '', h.story));
  box.append(st);

  const row = el('div', 'upgrade-row');
  const btn = el('button', 'btn btn-play small');
  if (level >= MAX_LEVEL) {
    btn.textContent = T.maxLevel;
    btn.disabled = true;
  } else {
    const price = upgradeCost(level);
    btn.textContent = `${T.upgradeFor(price)} ${T.coins}`;
    btn.onclick = () => {
      if (game.progress.coins < price) { sfx.error(); toast(T.notEnough); return; }
      game.progress.coins -= price;
      game.progress.levels[id] = level + 1;
      onUpgrade();
      sfx.coin();
      render(game, id, onUpgrade);
    };
  }
  row.append(btn);
  box.append(row);
}
