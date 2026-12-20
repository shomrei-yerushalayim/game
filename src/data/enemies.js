// Римляне, I век (по образцу Десятого легиона «Фретенсис»). Босс — Тит.
// targets: 'any' — ближайшая цель игрока; 'buildings' — только постройки и Храм.

export const ENEMIES = {
  legionary: { hp: 420, dmg: 70, range: 26, rate: 1.0, speed: 50, r: 22, sight: 170, targets: 'any', coins: 0 },
  archer:    { hp: 230, dmg: 55, range: 170, rate: 1.2, speed: 48, r: 20, sight: 210, targets: 'any', projectile: 'arrow' },
  centurion: { hp: 1300, dmg: 130, range: 28, rate: 1.3, speed: 42, r: 28, sight: 170, targets: 'any' },
  cavalry:   { hp: 540, dmg: 90, range: 28, rate: 1.1, speed: 88, r: 26, sight: 170, targets: 'any' },
  ballista:  { hp: 650, dmg: 200, range: 230, rate: 2.6, speed: 32, r: 26, sight: 240, targets: 'buildings', projectile: 'bolt' },
  // Мини-боссы. Юлиан (5-я волна) прикрывает щитом римлян вокруг себя; Большая машина (10-я волна) бьёт по Храму издалека.
  julianus:  { hp: 3600, dmg: 160, range: 30, rate: 1.2, speed: 46, r: 32, sight: 180, targets: 'any', armor: 0.2, miniBoss: true,
    shieldAura: { radius: 150, armor: 0.35 } },
  onager:    { hp: 4200, dmg: 380, range: 280, rate: 3.4, speed: 26, r: 34, sight: 300, targets: 'buildings', projectile: 'stone', splash: 40, miniBoss: true },
  titus:     { hp: 6000, dmg: 240, range: 36, rate: 1.4, speed: 38, r: 40, sight: 190, targets: 'any', splash: 70, boss: true },
};

export const TEMPLE_HP = 5000; // единственное здание игрока, поэтому прочнее обычной башни
