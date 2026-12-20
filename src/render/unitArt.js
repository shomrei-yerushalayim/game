// Фигурки героев и римлян: большая голова, маленькое тело, толстый контур.
// Анимации: ходьба (ноги, покачивание), замах и удар, натяжение лука, вспышка от урона,
// появление (герой падает сверху, римлянин выходит из ворот).
import { INK, rr, shade, fillShaded } from './paint.js';
import { ARENA } from '../data/arena.js';

// Внешний вид. skin — кожа, body — одежда, legs — ноги, cape — плащ, weapon — оружие в руке,
// off — что в другой руке, head — убор, beard — борода, brows — «злые» брови.
const LOOKS = {
  'yehuda-maccabi': { skin: '#e2a878', body: '#c62828', trim: '#f2c14e', legs: '#6b4a2e', cape: '#8e1b1b', weapon: 'sword', off: 'round', head: 'band', hair: '#3b2416', beard: '#3b2416' },
  'bar-kokhba': { skin: '#d9a070', body: '#cdb58a', trim: '#8a5a2b', armor: '#b9874f', scales: true, legs: '#4e3a22', cape: '#2c3f7a', weapon: 'pike', off: 'starShield', head: 'scarf', hair: '#24160d', beard: '#3a2a20' },
  'king-david': { skin: '#efc29a', body: '#2456b8', trim: '#f2c14e', armor: '#e3b23c', legs: '#5a3d22', cape: '#1d3f8f', weapon: 'bigsword', head: 'crown', hair: '#7a4a24', beard: '#7a4a24' },
  'jerusalem-guardian': { skin: '#cbb994', body: '#bfae8e', trim: '#f2c14e', legs: '#9e8d6c', cape: '#2a55b5', weapon: 'hammer', off: 'tower', head: 'stone', stone: true },
  'shofar-blower': { skin: '#e2a878', body: '#f4f1e8', stripes: '#2f5fb8', legs: '#6b4a2e', weapon: 'shofar', head: 'tallit', hair: '#2b1d12', beard: '#2b1d12' },
  mayor: { skin: '#efc29a', body: '#26324f', shirt: '#ffffff', tie: '#3b7be0', legs: '#1c2438', weapon: 'scroll', head: 'oldman', hair: '#e8e8e8' },
  suleiman: { skin: '#e2a878', body: '#b3261e', trim: '#f2c14e', legs: '#6b2a1a', cape: '#1f6b3a', weapon: 'bow', head: 'turban', hair: '#2b1d12', beard: '#2b1d12' },
  herod: { skin: '#e7b48a', body: '#6a2c91', trim: '#f2c14e', legs: '#4a2a5a', cape: '#3f1a5a', weapon: 'hammer', head: 'crown', hair: '#5a3a22', beard: '#5a3a22' },
  legionary: { skin: '#e8b48e', body: '#b71c1c', armor: '#c9ccd2', bands: true, legs: '#7a4a2a', weapon: 'gladius', off: 'scutum', head: 'galea', crest: '#d42020', brows: true },
  archer: { skin: '#d9a070', body: '#a7552a', legs: '#6b4a2e', weapon: 'bow', head: 'cap', quiver: true, brows: true },
  centurion: { skin: '#e8b48e', body: '#b71c1c', armor: '#b8bcc4', legs: '#7a4a2a', cape: '#9e1a1a', weapon: 'gladius', off: 'scutum', head: 'galea', crest: '#e8e8e8', wide: true, brows: true },
  cavalry: { skin: '#e8b48e', body: '#b71c1c', armor: '#c9ccd2', legs: '#7a4a2a', cape: '#9e1a1a', weapon: 'spear', head: 'galea', crest: '#d42020', horse: true, brows: true },
  ballista: {}, // машины рисует drawBallista
  onager: {},
  julianus: { skin: '#e8b48e', body: '#7a1010', armor: '#e3b23c', legs: '#5a3420', cape: '#6d0f14', weapon: 'gladius', off: 'scutum', head: 'galea', crest: '#f2c14e', wide: true, brows: true },
  titus: { skin: '#efc29a', body: '#5b1f86', trim: '#f2c14e', armor: '#e3b23c', legs: '#3d1a5a', cape: '#b71c1c', weapon: 'gladius', head: 'laurel', hair: '#4a2e1a', brows: true },
};

const scratch = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const SCR = 220;
if (scratch) { scratch.width = SCR * 2; scratch.height = SCR * 2; }

// Состояние анимации из полей симуляции (симуляцию не меняем).
function pose(e, simT) {
  const since = e.lastStrike !== undefined ? simT - e.lastStrike : 9;
  const inRange = e.target && !e.moving;
  let arm = 0; // 0 — покой, <0 — замах назад, >0 — удар вперёд
  if (since < 0.3) {
    const k = since / 0.3;
    arm = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7; // резкий удар и плавный возврат
  } else if (inRange && e.rate && e.atkTimer < 0.35) {
    arm = -Math.min(1, (0.35 - e.atkTimer) / 0.3); // замах перед ударом
  }
  let face = e.face || (e.team === 'enemy' ? 1 : -1);
  if (e.target) {
    const tx = e.target.kind === 'temple' ? ARENA.temple.cx : e.target.x;
    if (Math.abs(tx - e.x) > 4) face = tx < e.x ? -1 : 1;
  }
  return { arm, face, since };
}

export function drawUnitFigure(ctx, e, simT, t) {
  const look = LOOKS[e.card || e.enemy];
  if (!look) return;
  const s = e.r / 24;
  const p = pose(e, simT);
  const ph = (t * 11 + e.id * 1.7);
  const walk = e.moving ? Math.sin(ph) : 0;
  const bob = e.moving ? Math.abs(Math.sin(ph)) * 3 : Math.sin(t * 2.2 + e.id) * 0.8;

  // появление
  let drop = 0;
  let squash = 1;
  let alpha = 1;
  if (e.team === 'player') {
    const k = Math.min(1, e.age / 0.3);
    drop = (1 - k) * (1 - k) * 120;
    if (e.age > 0.3 && e.age < 0.45) squash = 1 - Math.sin(((e.age - 0.3) / 0.15) * Math.PI) * 0.18;
  } else {
    alpha = Math.min(1, e.age / 0.4);
  }
  if (e.hitFlash > 0) squash *= 1 - e.hitFlash * 0.4;

  const fx = e.x;
  const fy = e.y + e.r * 0.55;
  // тень на земле (не падает вместе с героем)
  const shR = e.enemy === 'ballista' || e.enemy === 'onager' || look.horse ? 1.25 : 0.85;
  ctx.fillStyle = `rgba(15,35,10,${0.32 * alpha})`;
  ctx.beginPath(); ctx.ellipse(fx, fy, e.r * shR * (1 - drop / 300), e.r * 0.32, 0, 0, Math.PI * 2); ctx.fill();

  // рисуем на отдельном холсте, чтобы вспышка урона ложилась ровно по силуэту
  const g = scratch.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, SCR, SCR);
  g.save();
  g.translate(SCR / 2, SCR * 0.78);
  g.scale(s * p.face, s * squash);
  g.translate(0, -bob);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (e.enemy === 'ballista' || e.enemy === 'onager') drawBallista(g, e, p, t);
  else if (look.horse) drawRider(g, look, p, walk, t, e);
  else drawPerson(g, look, p, walk, e, t);
  g.restore();
  if (e.hitFlash > 0) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(255,255,255,${Math.min(0.75, e.hitFlash * 5)})`;
    g.fillRect(0, 0, SCR, SCR);
    g.globalCompositeOperation = 'source-over';
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(scratch, 0, 0, SCR * 2, SCR * 2, fx - SCR / 2, fy - SCR * 0.78 - drop, SCR, SCR);
  ctx.restore();
}

// ---------- Человечек ----------

function drawPerson(g, L, p, walk, e, t) {
  const big = L.stone ? 1.1 : 1;
  // плащ сзади
  if (L.cape) {
    g.beginPath();
    g.moveTo(-9, -30); g.quadraticCurveTo(-17 - Math.abs(walk) * 3, -14, -15 - walk * 2, -3); g.lineTo(6, -5); g.lineTo(6, -30); g.closePath();
    fillShaded(g, L.cape, -30, -3, { line: 2.5 });
  }
  if (L.quiver) {
    g.beginPath(); rr(g, -14, -34, 7, 18, 2); fillShaded(g, '#7a4a20', -34, -16, { line: 2 });
    g.strokeStyle = '#f0e0c0'; g.lineWidth = 1.5;
    for (const dx of [-12, -9]) { g.beginPath(); g.moveTo(dx, -34); g.lineTo(dx - 1, -40); g.stroke(); }
  }
  // ноги
  for (const side of [-1, 1]) {
    g.save();
    g.translate(side * 5, -12);
    g.rotate(walk * 0.55 * side);
    g.beginPath(); rr(g, -3.5, 0, 7, 13, 3);
    fillShaded(g, L.legs, 0, 13, { line: 2.2 });
    g.beginPath(); g.ellipse(1.5, 12.5, 5, 2.8, 0, 0, Math.PI * 2);
    g.fillStyle = shade(L.legs, -0.35); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    g.restore();
  }
  // задняя рука со щитом
  const lean = p.arm > 0 ? p.arm * 0.12 : p.arm * 0.05;
  g.save();
  g.rotate(lean);
  if (L.off) offhand(g, L.off, L);
  // тело
  g.beginPath();
  g.moveTo(-11 * big, -32); g.lineTo(11 * big, -32); g.lineTo(13 * big, -10); g.quadraticCurveTo(0, -6, -13 * big, -10); g.closePath();
  fillShaded(g, L.body, -32, -8, { line: 2.6, light: 0.3, dark: -0.2 });
  if (L.stone) {
    g.strokeStyle = 'rgba(90,70,40,0.6)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(-11, -24); g.lineTo(12, -24); g.moveTo(-12, -16); g.lineTo(13, -16); g.moveTo(0, -32); g.lineTo(0, -24); g.moveTo(-5, -24); g.lineTo(-5, -16); g.moveTo(6, -16); g.lineTo(6, -9); g.stroke();
    g.fillStyle = L.cape; g.beginPath(); g.moveTo(-10, -32); g.lineTo(10, -32); g.lineTo(0, -24); g.closePath(); g.fill();
  }
  if (L.armor) {
    g.beginPath(); rr(g, -10, -31, 20, L.bands ? 15 : 12, 4);
    fillShaded(g, L.armor, -31, -16, { line: 2, light: 0.45, dark: -0.1 });
    if (L.scales) { g.strokeStyle = 'rgba(80,50,20,0.7)'; g.lineWidth = 1.2; for (const y of [-27, -22]) for (let x = -8; x <= 8; x += 4) { g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI); g.stroke(); } }
    if (L.bands) { g.strokeStyle = 'rgba(60,60,70,0.7)'; g.lineWidth = 1.3; for (const y of [-27, -23, -19]) { g.beginPath(); g.moveTo(-10, y); g.lineTo(10, y); g.stroke(); } }
  }
  if (L.stripes) { g.fillStyle = L.stripes; g.fillRect(-12, -22, 24, 3); g.fillRect(-12, -17, 24, 2); }
  if (L.shirt) {
    g.fillStyle = L.shirt; g.beginPath(); g.moveTo(-4, -32); g.lineTo(4, -32); g.lineTo(0, -20); g.closePath(); g.fill();
    g.fillStyle = L.tie; g.beginPath(); g.moveTo(-1.6, -30); g.lineTo(1.6, -30); g.lineTo(2.2, -19); g.lineTo(0, -17); g.lineTo(-2.2, -19); g.closePath(); g.fill();
  }
  if (L.trim) { g.fillStyle = L.trim; g.fillRect(-12, -13, 25, 3); }
  // голова
  head(g, L, e, t);
  // передняя рука с оружием
  weaponArm(g, L, p);
  g.restore();
}

function head(g, L, e, t) {
  const hy = -44;
  const R = L.stone ? 12.5 : 13.5;
  if (L.head === 'tallit') {
    g.beginPath(); g.arc(0, hy, R + 3, Math.PI * 0.9, Math.PI * 2.1); g.lineTo(R + 4, hy + 14); g.lineTo(-R - 4, hy + 14); g.closePath();
    fillShaded(g, '#f4f1e8', hy - R, hy + 14, { line: 2.5 });
    g.fillStyle = L.stripes; g.fillRect(-R - 3, hy + 6, 2 * R + 6, 3);
  }
  // лицо
  g.beginPath(); g.arc(0, hy, R, 0, Math.PI * 2);
  const fg = g.createRadialGradient(-4, hy - 5, 2, 0, hy, R);
  fg.addColorStop(0, shade(L.skin, 0.25)); fg.addColorStop(1, shade(L.skin, -0.12));
  g.fillStyle = fg; g.fill(); g.lineWidth = 2.6; g.strokeStyle = INK; g.stroke();
  if (L.stone) {
    g.strokeStyle = 'rgba(90,70,40,0.6)'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(-R, hy - 3); g.lineTo(R, hy - 3); g.moveTo(-3, hy - R); g.lineTo(-3, hy - 3); g.stroke();
  }
  // волосы/борода
  if (L.beard) {
    g.beginPath(); g.moveTo(-R + 1, hy + 1); g.quadraticCurveTo(-R + 2, hy + R + 7, 3, hy + R + 6); g.quadraticCurveTo(R, hy + R + 3, R - 1, hy + 1); g.quadraticCurveTo(4, hy + 7, -R + 1, hy + 1);
    fillShaded(g, L.beard, hy, hy + R + 6, { line: 2.2, light: 0.2, dark: -0.1 });
  }
  // глаза (смотрят вперёд)
  const ex = 3.5;
  for (const dx of [ex - 4.5, ex + 4.5]) {
    g.fillStyle = L.stone ? '#7fe0ff' : '#1c120c';
    g.beginPath(); g.ellipse(dx, hy - 1, 2, L.stone ? 2 : 2.8, 0, 0, Math.PI * 2); g.fill();
    if (!L.stone) { g.fillStyle = '#fff'; g.beginPath(); g.arc(dx + 0.7, hy - 2, 0.9, 0, Math.PI * 2); g.fill(); }
  }
  if (L.brows) {
    g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath(); g.moveTo(ex - 8, hy - 7); g.lineTo(ex - 2, hy - 4.5); g.moveTo(ex + 8, hy - 7); g.lineTo(ex + 2, hy - 4.5); g.stroke();
  }
  if (L.head === 'oldman' || L.head === 'laurel') {
    // нос и улыбка
    g.strokeStyle = shade(L.skin, -0.4); g.lineWidth = 1.6;
    g.beginPath(); g.arc(ex, hy + 5, 3, 0.2, Math.PI - 0.2); g.stroke();
  }
  // головной убор
  switch (L.head) {
    case 'band':
      hair(g, L.hair, R, hy);
      g.fillStyle = '#f2c14e'; g.fillRect(-R, hy - 9, 2 * R, 3.5);
      break;
    case 'crown': hair(g, L.hair, R, hy); crown(g, hy - R + 1, 1); break;
    case 'scarf': {
      g.beginPath(); g.arc(0, hy - 1, R + 2, Math.PI * 0.95, Math.PI * 2.05); g.quadraticCurveTo(0, hy - R + 7, -R - 2, hy - 1); g.closePath();
      fillShaded(g, '#2c3f7a', hy - R - 2, hy, { line: 2.4, light: 0.3, dark: -0.2 });
      g.beginPath(); g.moveTo(-R - 1, hy - 3); g.quadraticCurveTo(-R - 9, hy + 6, -R - 6, hy + 16); g.lineTo(-R + 1, hy + 8); g.closePath();
      fillShaded(g, '#2c3f7a', hy - 3, hy + 16, { line: 2.2 });
      break;
    }
    case 'starband':
      hair(g, L.hair, R, hy);
      g.fillStyle = '#7a4a20'; g.fillRect(-R, hy - 9, 2 * R, 3.5);
      star(g, 3, hy - 8, 4.2);
      break;
    case 'stone': crown(g, hy - R + 1, 0.8); break;
    case 'tallit': break;
    case 'oldman':
      g.fillStyle = L.hair;
      for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * (R - 2), hy - 3, 4, 7, 0, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(ex - 7, hy - 6); g.lineTo(ex - 2, hy - 5.5); g.moveTo(ex + 7, hy - 6); g.lineTo(ex + 2, hy - 5.5); g.stroke();
      break;
    case 'turban': {
      g.beginPath(); g.ellipse(0, hy - R + 1, R + 5, R * 0.85, 0, Math.PI, 0); g.lineTo(R + 5, hy - R + 4); g.quadraticCurveTo(0, hy - R + 8, -R - 5, hy - R + 4); g.closePath();
      fillShaded(g, '#fbfaf5', hy - 2 * R, hy - R + 6, { line: 2.4, light: 0.1, dark: -0.15 });
      g.strokeStyle = 'rgba(150,140,120,0.6)'; g.lineWidth = 1.2;
      for (const k of [0.3, 0.6]) { g.beginPath(); g.ellipse(0, hy - R + 1, (R + 5) * (1 - k * 0.3), R * 0.85 * (1 - k), 0, Math.PI, 0); g.stroke(); }
      g.fillStyle = '#c62828'; g.beginPath(); g.arc(0, hy - R - 4, 3.2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#f2c14e'; g.lineWidth = 1.5; g.stroke();
      break;
    }
    case 'galea': {
      g.beginPath(); g.arc(0, hy - 1, R + 1.5, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(R + 3, hy + 1); g.lineTo(-R - 3, hy + 1); g.closePath();
      fillShaded(g, '#d6a531', hy - R, hy, { line: 2.4, light: 0.45, dark: -0.15 });
      // нащёчники
      for (const sd of [-1, 1]) { g.beginPath(); rr(g, sd * (R - 1) - 3, hy - 1, 6, 11, 2); fillShaded(g, '#c8962a', hy, hy + 10, { line: 2 }); }
      g.beginPath();
      if (L.wide) g.ellipse(0, hy - R - 3, R + 4, 4, 0, Math.PI, 0);
      else { g.moveTo(-9, hy - R + 1); g.quadraticCurveTo(-4, hy - R - 12, 8, hy - R - 6); g.quadraticCurveTo(4, hy - R - 2, 9, hy - R + 2); }
      g.closePath();
      fillShaded(g, L.crest, hy - R - 12, hy - R, { line: 2, light: 0.25, dark: -0.2 });
      break;
    }
    case 'cap':
      g.beginPath(); g.arc(0, hy - 1, R + 1, Math.PI, 0); g.closePath();
      fillShaded(g, '#9a9a9a', hy - R, hy, { line: 2.4, light: 0.4, dark: -0.1 });
      break;
    case 'laurel':
      hair(g, L.hair, R, hy);
      g.fillStyle = '#3c9a3c'; g.strokeStyle = INK; g.lineWidth = 1;
      for (let k = 0; k < 9; k++) {
        const a = Math.PI * (1.05 + k * 0.1);
        g.beginPath(); g.ellipse(Math.cos(a) * (R + 1), hy + Math.sin(a) * (R + 1), 3.6, 1.8, a + 1.2, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      break;
    default: break;
  }
}

export function star(g, x, y, r) {
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr2 = k % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
  }
  g.closePath();
  g.fillStyle = '#ffd95a'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = INK; g.stroke();
}

function hair(g, color, R, hy) {
  g.beginPath(); g.arc(0, hy - 1, R + 0.5, Math.PI * 1.05, Math.PI * 1.95); g.quadraticCurveTo(0, hy - R + 6, -R, hy - 3); g.closePath();
  fillShaded(g, color, hy - R, hy, { line: 2.2, light: 0.2, dark: -0.1 });
}

function crown(g, y, k) {
  g.beginPath();
  g.moveTo(-9 * k, y + 2); g.lineTo(-10 * k, y - 8 * k); g.lineTo(-5 * k, y - 3 * k); g.lineTo(0, y - 10 * k); g.lineTo(5 * k, y - 3 * k); g.lineTo(10 * k, y - 8 * k); g.lineTo(9 * k, y + 2); g.closePath();
  fillShaded(g, '#f2c14e', y - 10, y + 2, { line: 2.2, light: 0.4, dark: -0.15 });
  g.fillStyle = '#d42020'; g.beginPath(); g.arc(0, y - 2, 1.8, 0, Math.PI * 2); g.fill();
}

function offhand(g, kind, L) {
  if (kind === 'round') {
    g.beginPath(); g.arc(-11, -20, 10, 0, Math.PI * 2);
    fillShaded(g, '#e0a93a', -30, -10, { line: 2.5, light: 0.4, dark: -0.2 });
    g.strokeStyle = '#8a5a14'; g.lineWidth = 1.5; g.beginPath(); g.arc(-11, -20, 6.5, 0, Math.PI * 2); g.stroke();
  } else if (kind === 'scutum') {
    g.beginPath(); rr(g, -19, -34, 12, 26, 3);
    fillShaded(g, '#c62828', -34, -8, { line: 2.5, light: 0.25, dark: -0.25 });
    g.strokeStyle = '#f2c14e'; g.lineWidth = 1.6;
    g.beginPath(); rr(g, -17.5, -32.5, 9, 23, 2); g.stroke();
    g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(-13, -21, 2.4, 0, Math.PI * 2); g.fill();
  } else if (kind === 'starShield') {
    g.beginPath(); g.arc(-12, -20, 11, 0, Math.PI * 2);
    fillShaded(g, '#2f4f8f', -31, -9, { line: 2.5, light: 0.3, dark: -0.2 });
    g.strokeStyle = '#d9a520'; g.lineWidth = 2; g.beginPath(); g.arc(-12, -20, 9.5, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 1.6;
    for (const sgn of [1, -1]) { g.beginPath(); g.moveTo(-12, -20 - sgn * 6); g.lineTo(-12 + 5.2, -20 + sgn * 3); g.lineTo(-12 - 5.2, -20 + sgn * 3); g.closePath(); g.stroke(); }
  } else if (kind === 'tower') {
    g.beginPath(); g.moveTo(-22, -10); g.lineTo(-22, -34); g.lineTo(-19, -34); g.lineTo(-19, -38); g.lineTo(-15, -38); g.lineTo(-15, -34); g.lineTo(-11, -34); g.lineTo(-11, -38); g.lineTo(-7, -38); g.lineTo(-7, -10); g.closePath();
    fillShaded(g, '#d8c79f', -38, -10, { line: 2.5 });
    g.fillStyle = '#5a3d22'; g.beginPath(); g.arc(-14.5, -16, 3.5, Math.PI, 0); g.lineTo(-11, -11); g.lineTo(-18, -11); g.closePath(); g.fill();
    g.fillStyle = L.cape; g.fillRect(-21, -30, 13, 3);
  }
}

function weaponArm(g, L, p) {
  const sx = 9;
  const sy = -28;
  // угол руки: покой ~ 20°, замах назад −110°, удар вперёд +70°
  let ang;
  if (L.weapon === 'bow') ang = -0.15;
  else if (L.weapon === 'shofar') ang = p.since < 1.2 ? -1.9 : 0.3; // трубит — подносит рог ко рту
  else if (L.weapon === 'scroll') ang = p.since < 0.8 ? -1.2 + Math.sin(p.since * 20) * 0.3 : 0.35;
  else if (p.arm < 0) ang = 0.35 + p.arm * 2.2;
  else ang = 0.35 + p.arm * 1.0;
  g.save();
  g.translate(sx, sy);
  g.rotate(ang);
  // рука
  g.beginPath(); rr(g, -3.2, -1, 6.4, 13, 3.2);
  fillShaded(g, L.stone ? L.body : L.skin, 0, 13, { line: 2.2 });
  g.translate(0, 12);
  switch (L.weapon) {
    case 'sword': case 'bigsword': case 'gladius': {
      const len = L.weapon === 'bigsword' ? 26 : L.weapon === 'gladius' ? 16 : 22;
      g.beginPath(); g.moveTo(-2.4, 0); g.lineTo(-2.4, len); g.lineTo(0, len + 5); g.lineTo(2.4, len); g.lineTo(2.4, 0); g.closePath();
      const bg = g.createLinearGradient(-3, 0, 3, 0); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#9aa3b0');
      g.fillStyle = bg; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      g.fillStyle = '#f2c14e'; g.fillRect(-5.5, -1.5, 11, 3.5);
      // след удара
      if (p.arm > 0.4) {
        g.strokeStyle = `rgba(255,255,255,${(p.arm - 0.4) * 1.4})`; g.lineWidth = 4;
        g.beginPath(); g.arc(0, -12, len + 10, Math.PI * 0.1, Math.PI * 0.65); g.stroke();
      }
      break;
    }
    case 'hammer':
      g.beginPath(); rr(g, -1.8, -2, 3.6, 22, 1.5); fillShaded(g, '#8b5a2b', 0, 22, { line: 1.8 });
      g.beginPath(); rr(g, -8, 17, 16, 10, 2.5); fillShaded(g, L.stone ? '#a89a80' : '#9aa3b0', 17, 27, { line: 2.2, light: 0.4 });
      break;
    case 'pike':
      // копьё остриём вверх; при ударе рука выбрасывает его вперёд
      g.strokeStyle = '#8b5a2b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, 14); g.lineTo(0, -38); g.stroke();
      g.beginPath(); g.moveTo(-3.5, -38); g.lineTo(0, -50); g.lineTo(3.5, -38); g.closePath(); g.fillStyle = '#c9ccd2'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke();
      g.fillStyle = '#d9a520'; g.fillRect(-2.5, -38, 5, 3);
      break;
    case 'spear':
      g.strokeStyle = '#8b5a2b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 30); g.stroke();
      g.beginPath(); g.moveTo(-3, 30); g.lineTo(0, 40); g.lineTo(3, 30); g.closePath(); g.fillStyle = '#c9ccd2'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke();
      break;
    case 'bow': {
      const pull = p.arm < 0 ? -p.arm : p.arm > 0 ? 0 : 0;
      g.rotate(-1.35);
      g.strokeStyle = '#7a4a20'; g.lineWidth = 3;
      g.beginPath(); g.arc(-4, 0, 14, -1.2, 1.2); g.stroke();
      g.strokeStyle = '#f0e0c0'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-4 + Math.cos(-1.2) * 14, Math.sin(-1.2) * 14); g.lineTo(-4 - pull * 8, 0); g.lineTo(-4 + Math.cos(1.2) * 14, Math.sin(1.2) * 14); g.stroke();
      if (pull > 0.1) { g.strokeStyle = '#5a3d22'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-4 - pull * 8, 0); g.lineTo(14, 0); g.stroke(); }
      break;
    }
    case 'shofar':
      g.beginPath(); g.moveTo(-2, 0); g.quadraticCurveTo(10, 8, 6, 22); g.lineTo(12, 22); g.quadraticCurveTo(16, 6, 3, -3); g.closePath();
      fillShaded(g, '#e6c79a', 0, 22, { line: 2, light: 0.3, dark: -0.3 });
      break;
    case 'scroll':
      g.beginPath(); rr(g, -8, -1, 16, 12, 2); fillShaded(g, '#f4e8c8', 0, 12, { line: 2 });
      g.fillStyle = '#c9a56a'; g.fillRect(-9, -2, 3, 14); g.fillRect(6, -2, 3, 14);
      break;
    default: break;
  }
  g.restore();
}

// ---------- Всадник ----------

function drawRider(g, L, p, walk, t, e) {
  const gal = e.moving ? Math.sin(t * 14 + e.id) : 0;
  // ноги лошади
  for (const [x, sgn] of [[-14, 1], [-8, -1], [12, -1], [18, 1]]) {
    g.save(); g.translate(x, -14); g.rotate(gal * 0.6 * sgn);
    g.beginPath(); rr(g, -2.5, 0, 5, 15, 2); fillShaded(g, '#6b3f1d', 0, 15, { line: 2 });
    g.fillStyle = '#2a1a0a'; g.fillRect(-2.5, 12, 5, 3);
    g.restore();
  }
  // туловище лошади
  g.save(); g.rotate(gal * 0.04);
  g.beginPath(); g.ellipse(2, -20, 22, 10, 0, 0, Math.PI * 2);
  fillShaded(g, '#8a5428', -30, -10, { line: 2.6, light: 0.25, dark: -0.2 });
  // шея и голова
  g.beginPath(); g.moveTo(16, -24); g.quadraticCurveTo(22, -40, 30, -38); g.lineTo(34, -30); g.quadraticCurveTo(26, -28, 24, -18); g.closePath();
  fillShaded(g, '#8a5428', -40, -18, { line: 2.4 });
  g.fillStyle = '#1c120c'; g.beginPath(); g.arc(28, -35, 1.6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2a1a0a'; g.lineWidth = 3; g.beginPath(); g.moveTo(18, -30); g.quadraticCurveTo(20, -42, 27, -41); g.stroke();
  // хвост
  g.beginPath(); g.moveTo(-19, -24); g.quadraticCurveTo(-30, -20 + gal * 3, -27, -8); g.lineWidth = 4; g.strokeStyle = '#2a1a0a'; g.stroke();
  // попона
  g.beginPath(); rr(g, -8, -28, 18, 12, 3); fillShaded(g, '#c62828', -28, -16, { line: 2 });
  // всадник (верхняя половина)
  g.translate(0, -16);
  if (L.cape) { g.beginPath(); g.moveTo(-8, -30); g.quadraticCurveTo(-20, -22 + gal * 2, -18, -12); g.lineTo(4, -14); g.closePath(); fillShaded(g, L.cape, -30, -12, { line: 2.4 }); }
  g.beginPath(); g.moveTo(-10, -32); g.lineTo(10, -32); g.lineTo(11, -12); g.lineTo(-11, -12); g.closePath();
  fillShaded(g, L.body, -32, -12, { line: 2.5 });
  g.beginPath(); rr(g, -9, -31, 18, 12, 4); fillShaded(g, L.armor, -31, -19, { line: 2, light: 0.45 });
  head(g, L, e, t);
  weaponArm(g, { ...L, weapon: 'spear' }, p);
  g.restore();
}

// ---------- Баллиста ----------

function drawBallista(g, e, p, t) {
  const roll = e.moving ? t * 6 : 0;
  const recoil = p.since < 0.25 ? Math.sin((p.since / 0.25) * Math.PI) * 4 : 0;
  // колёса
  for (const x of [-16, 16]) {
    g.save(); g.translate(x, -8); g.rotate(roll);
    g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); fillShaded(g, '#7a4a20', -8, 8, { line: 2.4 });
    g.strokeStyle = INK; g.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(Math.cos(k * 1.05) * 7, Math.sin(k * 1.05) * 7); g.lineTo(-Math.cos(k * 1.05) * 7, -Math.sin(k * 1.05) * 7); g.stroke(); }
    g.restore();
  }
  // рама
  g.translate(-recoil, 0);
  g.beginPath(); rr(g, -24, -20, 48, 10, 3); fillShaded(g, '#a8703f', -20, -10, { line: 2.4 });
  g.beginPath(); rr(g, -6, -40, 12, 22, 3); fillShaded(g, '#8b5a2b', -40, -18, { line: 2.4 });
  // ложе со стрелой
  g.beginPath(); rr(g, -4, -36, 34, 6, 2); fillShaded(g, '#b67c47', -36, -30, { line: 2 });
  if (p.since > 0.6 && e.enemy === 'onager') {
    // Большая машина мечет белые камни
    g.beginPath(); g.arc(24, -38, 7, 0, Math.PI * 2); fillShaded(g, '#f4f1e8', -45, -31, { line: 2 });
  } else if (p.since > 0.6) {
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-2, -33); g.lineTo(30, -33); g.stroke();
    g.fillStyle = '#c9ccd2'; g.beginPath(); g.moveTo(30, -36); g.lineTo(37, -33); g.lineTo(30, -30); g.closePath(); g.fill();
  }
  // плечи лука
  const pull = p.arm < 0 ? -p.arm : 0;
  g.strokeStyle = '#5a3d22'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(22, -33); g.quadraticCurveTo(14, -50, 8 - pull * 3, -54); g.moveTo(22, -33); g.quadraticCurveTo(14, -16, 8 - pull * 3, -12); g.stroke();
  g.strokeStyle = '#f0e0c0'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(8 - pull * 3, -54); g.lineTo(-2 - pull * 6, -33); g.lineTo(8 - pull * 3, -12); g.stroke();
  // флажок легиона
  g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-20, -20); g.lineTo(-20, -48); g.stroke();
  g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(-20, -48); g.lineTo(-8, -45 + Math.sin(t * 6) * 1.5); g.lineTo(-20, -41); g.closePath(); g.fill();
}

// Призрачная фигурка героя под пальцем при перетаскивании карты.
export function drawGhost(ctx, cardId, r, x, y, t) {
  const fake = { card: cardId, r, x, y, id: 1, age: 1, team: 'player', hitFlash: 0, moving: false, face: -1 };
  ctx.save();
  ctx.globalAlpha = 0.6;
  drawUnitFigure(ctx, fake, 0, t);
  ctx.restore();
}
