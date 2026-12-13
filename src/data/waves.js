// 7 волн. Каждая волна — список [тип врага, количество]. Враги выходят по одному с интервалом spawnGap.
export const WAVES = [
  { units: [['legionary', 5]], hpMul: 1.08 },
  { units: [['legionary', 5], ['archer', 3]], hpMul: 1.13 },
  { units: [['legionary', 4], ['cavalry', 2], ['archer', 3]], hpMul: 1.21 },
  { units: [['centurion', 2], ['legionary', 5], ['ballista', 2]], hpMul: 1.3 },
  { units: [['centurion', 3], ['archer', 4], ['cavalry', 4]], hpMul: 1.4 },
  { units: [['centurion', 3], ['legionary', 6], ['ballista', 3], ['archer', 4]], hpMul: 1.51 },
  { units: [['titus', 1], ['legionary', 6], ['centurion', 3], ['archer', 4], ['cavalry', 3]], hpMul: 1.51, boss: true },
];

export const WAVE_RULES = {
  firstDelay: 8,      // секунд до первой волны
  breakAfterWave: 7,  // пауза между волнами
  spawnGap: 1.2,      // секунд между врагами
  coinsPerWave: (n) => 10 + 5 * n, // n — номер волны с 1
  winBonus: 50,
};

export const ELIXIR = { start: 5, max: 10, perSec: 1 / 2.5 };
