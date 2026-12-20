// 15 волн. Каждая волна — список [тип врага, количество]. Враги выходят по одному с интервалом spawnGap.
// Каждая следующая волна сложнее: врагов больше, они крепче (hpMul) и бьют сильнее. Тит — на 15-й.
export const WAVES = [
  { units: [['legionary', 4]], hpMul: 1 },
  { units: [['legionary', 5], ['archer', 2]], hpMul: 1.1 },
  { units: [['legionary', 5], ['archer', 3]], hpMul: 1.2 },
  { units: [['legionary', 4], ['cavalry', 2], ['archer', 3]], hpMul: 1.3 },
  { units: [['centurion', 1], ['legionary', 6], ['ballista', 1], ['archer', 2]], hpMul: 1.4 },
  { units: [['centurion', 2], ['legionary', 6], ['ballista', 2]], hpMul: 1.52 },
  { units: [['centurion', 2], ['archer', 5], ['cavalry', 5]], hpMul: 1.64 },
  { units: [['centurion', 4], ['legionary', 7], ['ballista', 2], ['archer', 4]], hpMul: 1.76 },
  { units: [['cavalry', 7], ['archer', 6], ['legionary', 4]], hpMul: 1.9 },
  { units: [['centurion', 4], ['legionary', 8], ['ballista', 4], ['archer', 5]], hpMul: 2.04 },
  { units: [['centurion', 5], ['cavalry', 6], ['archer', 7], ['ballista', 3]], hpMul: 2.2 },
  { units: [['centurion', 5], ['legionary', 11], ['ballista', 4], ['archer', 5]], hpMul: 2.36 },
  { units: [['centurion', 7], ['cavalry', 7], ['archer', 8], ['ballista', 4]], hpMul: 2.52 },
  { units: [['centurion', 8], ['legionary', 11], ['cavalry', 5], ['ballista', 4], ['archer', 7]], hpMul: 2.7 },
  { units: [['titus', 1], ['legionary', 11], ['centurion', 6], ['archer', 7], ['cavalry', 6]], hpMul: 2.7, boss: true },
];

export const WAVE_RULES = {
  firstDelay: 8,      // секунд до первой волны
  breakAfterWave: 7,  // пауза между волнами
  spawnGap: 1.2,      // секунд между врагами
  coinsPerWave: (n) => 10 + 5 * n, // n — номер волны с 1: чем дальше прошёл, тем больше монет (все 15 волн — 750)
  winBonus: 150,      // бонус за победу над Титом
};

export const ELIXIR = { start: 5, max: 10, perSec: 1 / 2.5 };
