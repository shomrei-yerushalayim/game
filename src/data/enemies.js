// Римляне, I век (по образцу Десятого легиона «Фретенсис»). Босс — Тит.
// targets: 'any' — ближайшая цель игрока; 'buildings' — только постройки и Храм.

export const ENEMIES = {
  legionary: { hp: 420, dmg: 70, range: 26, rate: 1.0, speed: 50, r: 22, sight: 170, targets: 'any', coins: 0 },
  archer:    { hp: 230, dmg: 55, range: 170, rate: 1.2, speed: 48, r: 20, sight: 210, targets: 'any', projectile: 'arrow' },
  centurion: { hp: 1300, dmg: 130, range: 28, rate: 1.3, speed: 42, r: 28, sight: 170, targets: 'any' },
  cavalry:   { hp: 540, dmg: 90, range: 28, rate: 1.1, speed: 88, r: 26, sight: 170, targets: 'any' },
  ballista:  { hp: 650, dmg: 200, range: 230, rate: 2.6, speed: 32, r: 26, sight: 240, targets: 'buildings', projectile: 'bolt' },
  titus:     { hp: 6000, dmg: 240, range: 36, rate: 1.4, speed: 38, r: 40, sight: 190, targets: 'any', splash: 70, boss: true },
};

export const TEMPLE_HP = 5000; // единственное здание игрока, поэтому прочнее обычной башни
