// Карты игрока. Все цифры баланса здесь — код логики их не дублирует.
// speed: пикселей в секунду (поле 720×1000). range: от края до края, в пикселях.
// rate: секунд между ударами. r: радиус фишки на поле.

export const CARDS = {
  'yehuda-maccabi': {
    kind: 'unit', cost: 4, hp: 1200, dmg: 210, range: 28, rate: 1.1, speed: 70, r: 26, sight: 220,
    ability: 'menorahOnDeath', healZone: { radius: 110, perSec: 70, duration: 5 },
  },
  'shofar-blower': {
    kind: 'unit', cost: 3, hp: 700, dmg: 0, range: 110, rate: 8, speed: 55, r: 24, sight: 240,
    ability: 'shofarPulse', pulse: { radius: 160, heal: 140, dmgBoost: 1.3, duration: 5 },
  },
  'mayor': {
    kind: 'unit', cost: 5, hp: 900, dmg: 0, range: 140, rate: 1, speed: 50, r: 26, sight: 240,
    ability: 'mayorAura', aura: { radius: 170, speedBoost: 1.3, dmgBoost: 1.3 },
  },
  'king-david': {
    kind: 'unit', cost: 5, hp: 1900, dmg: 300, range: 30, rate: 1.3, speed: 55, r: 28, sight: 220,
    ability: 'charge', charge: { after: 1.4, speedMul: 1.7, dmgMul: 2 },
  },
  'bar-kokhba': {
    kind: 'unit', cost: 4, hp: 1500, dmg: 250, range: 28, rate: 1.0, speed: 65, r: 27, sight: 230,
    ability: 'starStrike', star: { every: 3, dmgMul: 1.5, splash: 85 },
  },
  'menorah-light': {
    kind: 'spell', cost: 4, radius: 140, ability: 'healSpell', heal: { pulses: 3, amount: 150, interval: 0.8 },
  },
  'jerusalem-guardian': {
    kind: 'unit', cost: 7, hp: 3200, dmg: 190, range: 32, rate: 1.6, speed: 36, r: 34, sight: 200,
    splash: 60, armor: 0.3, ability: 'stoneShield',
  },
  'suleiman': {
    kind: 'unit', cost: 6, hp: 950, dmg: 150, range: 190, rate: 1.3, speed: 46, r: 26, sight: 240,
    projectile: 'arrow', ability: 'buildWall',
    wall: { hp: 1400, duration: 14, width: 150 },
  },
  'herod': {
    kind: 'unit', cost: 5, hp: 850, dmg: 130, range: 170, rate: 1.2, speed: 46, r: 26, sight: 230,
    projectile: 'stone', ability: 'buildTower',
    tower: { delay: 2.5, hp: 1100, dmg: 85, range: 220, rate: 1.0, duration: 28, r: 26 },
  },
};

// Порядок героев в меню и колода (9 карт: 4 в руке, остальные в очереди).
export const CARD_ORDER = [
  'yehuda-maccabi', 'bar-kokhba', 'king-david', 'jerusalem-guardian', 'shofar-blower',
  'mayor', 'menorah-light', 'suleiman', 'herod',
];

// Прокачка: уровни 1–10, +10% к здоровью, урону и лечению за уровень (10-й почти вдвое сильнее 1-го).
// Цена: уровни 2–6 по 40×уровень (600 монет до 6-го), дальше заметно дороже: 300, 400, 500, 600 (ещё 1800 до 10-го).
// Победа на 15 волнах даёт 540 монет на лёгкой, 900 на обычной, 1440 на «Легионе».
export const MAX_LEVEL = 10;
export const levelMul = (level) => 1 + 0.1 * (level - 1);
export const upgradeCost = (level) => (level < 6 ? 40 * level : 100 * level - 300); // цена перехода с level на level+1
