// Мелкие помощники для DOM. Текст выводится только через textContent.
import { CARDS } from '../data/cards.js';
import { HEROES, T } from '../i18n/he.js';
import { IMAGES } from '../assets.js';

export const $ = (sel) => document.querySelector(sel);

export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('active', s.id === id);
}

export function overlay(id, on) { $(`#${id}`).classList.toggle('show', on); }

// Карточка героя в едином стиле: портрет, цена, имя, уровень.
export function cardEl(id, { level, showName = true } = {}) {
  const def = CARDS[id];
  const c = el('div', `card${def.kind === 'spell' ? ' spell' : ''}`);
  c.dataset.card = id;
  const im = el('img');
  im.src = IMAGES[id];
  im.alt = '';
  im.draggable = false;
  c.append(im);
  c.append(el('div', 'floor')); // тёмная полоса снизу прячет ровный срез картинки
  c.append(el('div', 'cost', String(def.cost)));
  if (showName) c.append(el('div', 'name', HEROES[id].name));
  if (level) c.append(el('div', 'lvl', `${T.level} ${level}`));
  return c;
}

let toastTimer = 0;
export function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1400);
}
