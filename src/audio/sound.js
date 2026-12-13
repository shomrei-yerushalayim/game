// Звук синтезируется прямо в браузере (Web Audio), без файлов и лицензий.
// Телефоны разрешают звук только после первого касания, поэтому unlock() вызывается по нажатию.
let ctx = null;
let master = null;
let musicGain = null;
let musicTimer = null;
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

// Простая музыка: мелодия в ладу «фригийский доминантный» (звучит по-восточному) поверх баса.
const SCALE = [0, 1, 4, 5, 7, 8, 10, 12];
const MELODY = [0, 2, 3, 4, 3, 2, 1, 0, 4, 5, 6, 7, 6, 4, 3, 2, 0, 1, 2, 4, 5, 4, 2, 1, 2, 3, 4, 2, 1, 0, 0, -1];
export function startMusic(tempo = 0.28) {
  if (!ctx || !state.music || musicTimer) return;
  let i = 0;
  const base = 293.66; // ре
  const tick = () => {
    if (!state.music) return;
    const n = MELODY[i % MELODY.length];
    if (n >= 0) tone({ freq: base * Math.pow(2, SCALE[n] / 12), dur: tempo * 0.9, type: 'triangle', vol: 0.5, out: musicGain });
    if (i % 4 === 0) tone({ freq: base / 2 * (i % 16 < 8 ? 1 : Math.pow(2, 5 / 12)), dur: tempo * 3.5, type: 'sine', vol: 0.6, out: musicGain });
    if (i % 2 === 0) noise({ dur: 0.04, vol: 0.03, freq: 900 });
    i++;
  };
  musicTimer = setInterval(tick, tempo * 1000);
}
export function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }
