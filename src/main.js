// Точка входа: масштаб экрана, загрузка, переключение экранов.
import { T } from './i18n/he.js';
import { loadAll, img, IMAGES } from './assets.js';
import { loadProgress, saveProgress, keepProgress } from './storage.js';
import { unlock, setSound, setMusic, sfx, startMusic, stopMusic } from './audio/sound.js';
import { buildMenu, refreshMenu } from './screens/menu.js';
import { showHero } from './screens/hero.js';
import { showFoes } from './screens/foes.js';
import { startBattle } from './screens/battle.js';
import { $, show } from './ui/dom.js';
import { CARD_ORDER, MAX_LEVEL } from './data/cards.js';

const app = $('#app');
export const game = { progress: loadProgress() };

// Восстановление после сброса прогресса браузером: адрес с #restore-max даёт всем героям
// максимальный уровень и отмечает обучение пройденным. Один раз — потом ссылка очищается.
if (location.hash === '#restore-max') {
  for (const id of CARD_ORDER) game.progress.levels[id] = Math.max(game.progress.levels[id] || 1, MAX_LEVEL);
  game.progress.tutorialDone = true;
  saveProgress(game.progress);
  history.replaceState(null, '', location.pathname + location.search);
}
window.addEventListener('hashchange', () => { if (location.hash === '#restore-max') location.reload(); });

// Поле 720×1280 масштабируется под любой экран без прокрутки.
function fit() {
  const s = Math.min(window.innerWidth / 720, window.innerHeight / 1280);
  app.style.transform = `scale(${s})`;
}
window.addEventListener('resize', fit);
fit();

export function save() { saveProgress(game.progress); }

export function goMenu() {
  refreshMenu(game);
  show('screen-menu');
  if (game.progress.music) startMusic();
}

function applyAudioPrefs() {
  setSound(game.progress.sound);
  setMusic(game.progress.music);
  $('#btn-sound').textContent = game.progress.sound ? '🔊' : '🔇';
  $('#btn-music').textContent = game.progress.music ? '🎵' : '🚫';
}

async function boot() {
  document.title = T.gameTitle;
  $('#load-text').textContent = T.loading;
  // Заставку показываем только целиком: ждём, пока картинка скачается и раскодируется,
  // иначе на медленном интернете она проявляется полосами сверху вниз. Остальное грузим потом.
  await new Promise((resolve) => {
    const art = new Image();
    const done = () => {
      if (art.naturalWidth) $('.loading-art').style.backgroundImage = `url("${IMAGES.loading}")`;
      $('.loading-art').classList.add('ready');
      resolve();
    };
    art.onload = () => (art.decode ? art.decode().catch(() => {}) : Promise.resolve()).then(done);
    art.onerror = done;
    setTimeout(done, 4000); // интернет совсем медленный — не держим игрока
    art.src = IMAGES.loading;
  });
  await loadAll((k) => { $('#load-fill').style.width = `${Math.round(k * 100)}%`; });
  $('#load-text').textContent = T.tapToStart;
  await new Promise((resolve) => {
    $('#screen-loading').addEventListener('click', resolve, { once: true });
  });
  unlock();
  keepProgress();
  applyAudioPrefs();
  sfx.click();
  buildMenu(game, {
    onHero: (id) => { sfx.click(); showHero(game, id, { onBack: goMenu, onUpgrade: save }); },
    onPlay: () => { sfx.click(); stopMusic(); startBattle(game, { onExit: goMenu, save }); },
    onFoes: () => { sfx.click(); showFoes({ onBack: goMenu }); },
    onSound: () => { game.progress.sound = !game.progress.sound; applyAudioPrefs(); save(); sfx.click(); },
    onMusic: () => {
      game.progress.music = !game.progress.music; applyAudioPrefs(); save();
      if (game.progress.music) startMusic();
    },
  });
  $('#menu-logo').src = img.logo ? IMAGES.logo : '';
  goMenu();
}

boot();
