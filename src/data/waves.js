// 15 волн. Каждая волна — список [тип врага, количество]. Враги выходят по одному с интервалом spawnGap.
// Каждая следующая волна сложнее: врагов больше, они крепче (hpMul) и бьют сильнее.
// Мини-боссы: центурион Юлиан на 5-й, Большая осадная машина на 10-й. Тит — на 15-й.
export const WAVES = [
  { units: [['legionary', 4]], hpMul: 1 },
  { units: [['legionary', 5], ['archer', 2]], hpMul: 1.1 },
  { units: [['legionary', 5], ['archer', 3]], hpMul: 1.2 },
  { units: [['legionary', 4], ['cavalry', 2], ['archer', 3]], hpMul: 1.3 },
  { units: [['julianus', 1], ['centurion', 1], ['legionary', 6], ['ballista', 1], ['archer', 2]], hpMul: 1.4 },
  { units: [['centurion', 2], ['legionary', 6], ['ballista', 2]], hpMul: 1.52 },
  { units: [['centurion', 2], ['archer', 5], ['cavalry', 5]], hpMul: 1.64 },
  { units: [['centurion', 4], ['legionary', 7], ['ballista', 2], ['archer', 4]], hpMul: 1.76 },
  { units: [['cavalry', 7], ['archer', 6], ['legionary', 4]], hpMul: 1.9 },
  { units: [['onager', 1], ['centurion', 4], ['legionary', 8], ['ballista', 3], ['archer', 5]], hpMul: 2.04 },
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

// Сложность выбирается перед каждым боем. Герои не меняются: на сложной римляне крепче, сильнее и их больше,
// зато и монет больше. Количество врагов округляется, боссы всегда по одному.
export const DIFFICULTY = {
  easy:   { hpMul: 0.75, dmgMul: 0.8, countMul: 0.8, coinMul: 0.6 },
  normal: { hpMul: 1.3, dmgMul: 1.15, countMul: 1.15, coinMul: 1 },
  legion: { hpMul: 1.5, dmgMul: 1.25, countMul: 1.25, coinMul: 1.6 },
};
export const DIFFICULTY_ORDER = ['easy', 'normal', 'legion'];

export const ELIXIR = { start: 5, max: 10, perSec: 1 / 2.5 };
