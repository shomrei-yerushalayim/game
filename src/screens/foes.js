import { FOES, ENEMY_NAMES, T } from '../i18n/he.js';
import { $, el, show } from '../ui/dom.js';
import { sfx } from '../audio/sound.js';
import { tokenFor } from '../render/renderer.js';

export function showFoes({ onBack }) {
  const back = $('#foes-back');
  back.textContent = T.back;
  back.onclick = () => { sfx.click(); onBack(); };
  const body = $('#foes-body');
  body.replaceChildren();
  const card = el('div', 'hero-card-big');
  const items = [
    { key: 'legion', token: 'legionary', list: ['legionary', 'archer', 'centurion', 'cavalry', 'ballista'] },
    { key: 'julianus', token: 'julianus' },
    { key: 'onager', token: 'onager' },
    { key: 'titus', token: 'titus' },
  ];
  for (const it of items) {
    const f = FOES[it.key];
    const box = el('div', 'box');
    const head = el('div', 'foe');
    const c = el('canvas');
    c.width = 220; c.height = 220;
    const t = tokenFor(it.token, 50);
    c.getContext('2d').drawImage(t, 0, 0, 220, 220);
    const txt = el('div');
    txt.append(el('h3', '', f.name));
    if (it.list) txt.append(el('p', '', it.list.map((k) => ENEMY_NAMES[k]).join(' · ')));
    head.append(c, txt);
    box.append(head, el('p', '', f.story));
    card.append(box);
  }
  body.append(card);
  show('screen-foes');
  $('#screen-foes').scrollTop = 0;
}
