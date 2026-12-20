// Звуковые эффекты синтезируются прямо в браузере (Web Audio); музыка — файл, см. ниже.
// Телефоны разрешают звук только после первого касания, поэтому unlock() вызывается по нажатию.
let ctx = null;
let master = null;
let musicGain = null;
const state = { sound: true, music: true };

export function unlock() {
  // iPhone: тип «playback» — звук игры слышен и при включённом беззвучном режиме, как у видео.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* старый Safari */ }
  if (ctx) { resumeAudio(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.16;
  musicGain.connect(master);
}

// Телефон «усыпляет» звук, когда сворачиваешь браузер или переключаешься в другое приложение
// (состояние suspended или interrupted). Будим его при возвращении и при любом касании.
export function resumeAudio() {
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {});
}
if (typeof document !== 'undefined') {
  for (const type of ['pointerdown', 'touchend', 'click']) document.addEventListener(type, () => { if (ctx) resumeAudio(); }, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resumeAudio(); });
}

export function setSound(on) { state.sound = on; }
export function setMusic(on) { state.music = on; if (!on) stopMusic(); }

function tone({ freq = 440, type = 'sine', dur = 0.2, vol = 0.3, slide = 0, delay = 0, out }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(out || master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise({ dur = 0.12, vol = 0.25, freq = 1800, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}

let lastHit = 0;
export const sfx = {
  deploy() { if (!state.sound) return; tone({ freq: 300, slide: 400, dur: 0.18, type: 'triangle', vol: 0.25 }); },
  hit() {
    if (!state.sound || !ctx) return;
    if (ctx.currentTime - lastHit < 0.07) return; // не больше ~14 ударов в секунду
    lastHit = ctx.currentTime;
    noise({ dur: 0.08, vol: 0.18, freq: 2500 });
  },
  shoot() { if (!state.sound) return; noise({ dur: 0.06, vol: 0.08, freq: 4000 }); },
  death() { if (!state.sound) return; tone({ freq: 160, slide: -100, dur: 0.25, type: 'square', vol: 0.08 }); },
  shofar() { if (!state.sound) return; tone({ freq: 220, slide: 110, dur: 0.9, type: 'sawtooth', vol: 0.12 }); tone({ freq: 330, slide: 160, dur: 0.6, type: 'sawtooth', vol: 0.06, delay: 0.25 }); },
  heal() { if (!state.sound) return; [660, 880, 990].forEach((f, i) => tone({ freq: f, dur: 0.3, vol: 0.1, delay: i * 0.08 })); },
  build() { if (!state.sound) return; [0, 0.12, 0.24].forEach((d) => noise({ dur: 0.07, vol: 0.2, freq: 600, delay: d })); },
  wave() { if (!state.sound) return; tone({ freq: 146, dur: 0.5, type: 'sawtooth', vol: 0.15 }); tone({ freq: 196, dur: 0.7, type: 'sawtooth', vol: 0.15, delay: 0.45 }); },
  boss() { if (!state.sound) return; [110, 104, 98].forEach((f, i) => tone({ freq: f, dur: 0.5, type: 'sawtooth', vol: 0.2, delay: i * 0.35 })); },
  cleared() { if (!state.sound) return; [523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.25, type: 'triangle', vol: 0.18, delay: i * 0.1 })); },
  win() { if (!state.sound) return; [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.45, type: 'triangle', vol: 0.2, delay: i * 0.18 })); },
  lose() { if (!state.sound) return; [392, 349, 311, 261].forEach((f, i) => tone({ freq: f, dur: 0.5, type: 'triangle', vol: 0.2, delay: i * 0.25 })); },
  click() { if (!state.sound) return; tone({ freq: 700, dur: 0.06, type: 'triangle', vol: 0.12 }); },
  error() { if (!state.sound) return; tone({ freq: 180, dur: 0.15, type: 'square', vol: 0.08 }); },
  coin() { if (!state.sound) return; tone({ freq: 988, dur: 0.1, type: 'square', vol: 0.08 }); tone({ freq: 1319, dur: 0.2, type: 'square', vol: 0.08, delay: 0.08 }); },
};

// Музыка — трек «Crowns and Claymores» (сделан Стасом в Gemini), файл assets/audio/music.mp3.
// Играет через <audio> и подключён к Web Audio, чтобы громкость работала и на iPhone
// (там у <audio> свойство volume не действует). Файл начинает качаться только после первого касания,
// чтобы не тормозить загрузку игры. Пауза в меню/бою продолжает трек с того же места.
const MUSIC_SRC = 'assets/audio/music.mp3';
const MUSIC_VOL = { menu: 0.5, battle: 0.38 }; // в бою потише, чтобы были слышны удары
let musicEl = null;
let musicWanted = false;

function ensureMusic() {
  if (musicEl || !ctx) return musicEl;
  musicEl = new Audio();
  musicEl.loop = true;
  musicEl.preload = 'auto';
  musicEl.setAttribute('playsinline', '');
  musicEl.src = MUSIC_SRC;
  try {
    ctx.createMediaElementSource(musicEl).connect(musicGain);
  } catch {
    musicEl.volume = 0.25; // старый браузер без Web Audio для <audio> — играем напрямую
  }
  return musicEl;
}

function playMusicEl() {
  if (!musicEl || !musicWanted || !state.music || document.hidden) return;
  resumeAudio();
  const p = musicEl.play();
  if (p && p.catch) p.catch(() => {}); // браузер не разрешил без касания — повторим на следующем касании
}

export function startMusic(mode = 'menu') {
  if (!ctx || !state.music) return;
  ensureMusic();
  musicWanted = true;
  if (musicGain) musicGain.gain.setTargetAtTime(MUSIC_VOL[mode] ?? MUSIC_VOL.menu, ctx.currentTime, 0.05);
  playMusicEl();
}
export function stopMusic() {
  musicWanted = false;
  if (musicEl) musicEl.pause();
}

if (typeof document !== 'undefined') {
  // Свернули браузер — музыка молчит; вернулись или коснулись экрана — продолжаем, если она нужна.
  document.addEventListener('visibilitychange', () => {
    if (!musicEl) return;
    if (document.hidden) musicEl.pause(); else playMusicEl();
  });
  for (const type of ['pointerdown', 'touchend']) document.addEventListener(type, () => { if (musicEl && musicWanted && musicEl.paused) playMusicEl(); }, { passive: true, capture: true });
}
