// Загрузка картинок по фиксированным именам. Чтобы заменить картинку, положите новый файл с тем же именем.
import { CARD_ORDER } from './data/cards.js';

export const IMAGES = {
  logo: 'assets/logo/logo.png',
  loading: 'assets/screens/loading.jpg',
  versus: 'assets/screens/versus.jpg',
  camp: 'assets/arena/camp.jpg',
  temple: 'assets/arena/temple.jpg',
};
for (const id of CARD_ORDER) IMAGES[id] = `assets/characters/${id}.png`;
// Необязательные картинки врагов: если файла нет, враг рисуется кодом.
for (const id of ['legionary', 'archer', 'centurion', 'cavalry', 'ballista', 'titus']) IMAGES[`enemy-${id}`] = `assets/enemies/${id}.png`;

export const img = {};

export function loadAll(onProgress) {
  const entries = Object.entries(IMAGES);
  let done = 0;
  return Promise.all(entries.map(([key, src]) => new Promise((resolve) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { img[key] = im; done++; onProgress(done / entries.length); resolve(); };
    im.onerror = () => { img[key] = null; done++; onProgress(done / entries.length); resolve(); };
    im.src = src;
  })));
}
