// Выбор сложности перед боем. Выбор запоминается и подсвечивается в следующий раз.
import { DIFFICULTY_ORDER } from '../data/waves.js';
import { T } from '../i18n/he.js';
import { $, el, overlay } from '../ui/dom.js';
import { sfx } from '../audio/sound.js';

export function chooseDifficulty(game, { onPick, save }) {
  $('#diff-title').textContent = T.chooseDifficulty;
  const back = $('#diff-back');
  back.textContent = T.back;
  back.onclick = () => { sfx.click(); overlay('difficulty', false); };
  const list = $('#diff-list');
  list.replaceChildren();
  for (const key of DIFFICULTY_ORDER) {
    const d = T.difficulty[key];
    const b = el('button', `diff-btn ${key}${game.progress.difficulty === key ? ' on' : ''}`);
    b.append(el('b', '', d.name), el('span', '', d.text));
    b.onclick = () => {
      sfx.click();
      game.progress.difficulty = key;
      save();
      overlay('difficulty', false);
      onPick();
    };
    list.append(b);
  }
  overlay('difficulty', true);
}
