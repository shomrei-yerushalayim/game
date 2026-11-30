// Точка входа: масштаб экрана, загрузка, переключение экранов.
import { T } from './i18n/he.js';
import { loadAll, img, IMAGES } from './assets.js';
import { loadProgress, saveProgress } from './storage.js';
import { unlock, setSound, setMusic, sfx, startMusic, stopMusic } from './audio/sound.js';
import { buildMenu, refreshMenu } from './screens/menu.js';
import { showHero } from './screens/hero.js';
import { showFoes } from './screens/foes.js';
import { startBattle } from './screens/battle.js';
import { $, show } from './ui/dom.js';

const app = $('#app');
export const game = { progress: loadProgress() };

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
  $('.loading-art').style.backgroundImage = `url("${IMAGES.loading}")`;
  $('#load-text').textContent = T.loading;
  await loadAll((k) => { $('#load-fill').style.width = `${Math.round(k * 100)}%`; });
  $('#load-text').textContent = T.tapToStart;
  await new Promise((resolve) => {
    $('#screen-loading').addEventListener('pointerup', resolve, { once: true });
  });
  unlock();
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
