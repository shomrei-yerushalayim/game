// Прогресс игрока хранится только в этом браузере (localStorage). Если хранилище недоступно, игра работает без сохранения.
const KEY = 'shomrei-yerushalayim-v1';

const DEFAULTS = { coins: 0, levels: {}, bestWave: 0, tutorialDone: false, sound: true, music: true, difficulty: 'normal' };
const DIFFICULTIES = ['easy', 'normal', 'legion'];

export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS, levels: {} };
    const data = JSON.parse(raw);
    return {
      coins: Number.isFinite(data.coins) ? Math.max(0, Math.floor(data.coins)) : 0,
      levels: typeof data.levels === 'object' && data.levels ? data.levels : {},
      bestWave: Number.isFinite(data.bestWave) ? data.bestWave : 0,
      tutorialDone: !!data.tutorialDone,
      sound: data.sound !== false,
      music: data.music !== false,
      difficulty: DIFFICULTIES.includes(data.difficulty) ? data.difficulty : 'normal',
    };
  } catch {
    return { ...DEFAULTS, levels: {} };
  }
}

export function saveProgress(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* приватный режим — играем без сохранения */ }
}

// Просим браузер не стирать прогресс, когда ему не хватает места (Chrome/Android, Firefox, Safari 17+).
// Safari на iPhone всё равно может стереть данные сайта, если в игру не заходили 7 дней;
// игра, добавленная на экран «Домой», под это правило не попадает.
export function keepProgress() {
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch { /* старый браузер */ }
}
