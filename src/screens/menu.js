import { CARD_ORDER } from '../data/cards.js';
import { T } from '../i18n/he.js';
import { $, el, cardEl } from '../ui/dom.js';

let handlers = null;

export function buildMenu(game, h) {
  handlers = h;
  $('#menu-heroes-title').textContent = T.heroes;
  $('#btn-play').textContent = T.play;
  $('#btn-foes').textContent = T.enemies;
  $('#btn-play').addEventListener('click', h.onPlay);
  $('#btn-foes').addEventListener('click', h.onFoes);
  $('#btn-sound').addEventListener('click', h.onSound);
  $('#btn-music').addEventListener('click', h.onMusic);
  refreshMenu(game);
}

export function refreshMenu(game) {
  const p = game.progress;
  $('#menu-coins').textContent = String(p.coins);
  $('#menu-best').textContent = p.bestWave ? `${T.bestWave} ${p.bestWave}` : T.noBest;
  const grid = $('#hero-grid');
  grid.replaceChildren();
  for (const id of CARD_ORDER) {
    const c = cardEl(id, { level: p.levels[id] || 1 });
    c.addEventListener('click', () => handlers.onHero(id));
    grid.append(c);
  }
}

