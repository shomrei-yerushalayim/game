// Отрисовка арены на Canvas. Читает состояние симуляции, ничего в нём не меняет.
import { ARENA } from '../data/arena.js';
import { CARDS } from '../data/cards.js';
import { img } from '../assets.js';
import { T } from '../i18n/he.js';

const W = ARENA.w;
const H = ARENA.h;
const tokenCache = new Map();
let bgCanvas = null;

export function makeRenderer(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const fx = []; // визуальные эффекты: вспышки, тексты, облачка

  function addFx(e) { fx.push({ ...e, t: 0 }); }

  function draw(sim, view) {
    if (!bgCanvas) bgCanvas = buildBackground();
    ctx.drawImage(bgCanvas, 0, 0, W, H);

    if (view.dragCard) drawDeployZone(ctx, view.dragCard, view.dragPos);

    // Зоны лечения
    for (const z of sim.zones) drawZone(ctx, z, sim.t);

    // Сущности: сначала постройки, потом юниты, сортировка по y — дальние рисуются раньше.
    const list = sim.entities.filter((e) => e.alive && e.kind !== 'temple').sort((a, b) => a.y - b.y);
    for (const e of list) if (e.kind === 'building') drawBuilding(ctx, e, sim.t);
    for (const e of list) if (e.kind === 'unit') drawUnit(ctx, e, sim.t);
    for (const e of list) drawHpBar(ctx, e);

    for (const p of sim.projectiles) drawProjectile(ctx, p);
    drawTempleBar(ctx, sim.temple);
    drawFx(ctx, fx, view.dt || 0);
  }

  return { draw, addFx };
}

// ---------- Фон ----------

function buildBackground() {
  const c = document.createElement('canvas');
  c.width = W * 2;
  c.height = H * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  // Площадь из иерусалимского камня между рекой и Храмом.
  const top = ARENA.campImageH - 6;
  const bottom = ARENA.templeImageY + 30;
  g.fillStyle = '#a88c5c';
  g.fillRect(0, top, W, bottom - top);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rowH = 22;
  for (let y = top, r = 0; y < bottom; y += rowH, r++) {
    let x = -rnd() * 40;
    while (x < W) {
      const w = 34 + rnd() * 30;
      const base = 205 + rnd() * 30;
      g.fillStyle = `rgb(${base + 18},${base},${base - 45})`;
      g.fillRect(x + 1.5, y + 1.5, w - 3, rowH - 3);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x + 1.5, y + 1.5, w - 3, 3);
      x += w;
    }
  }
  // Тень у края лагеря и у Храма — глубина.
  let sh = g.createLinearGradient(0, top, 0, top + 40);
  sh.addColorStop(0, 'rgba(40,25,10,0.45)'); sh.addColorStop(1, 'rgba(40,25,10,0)');
  g.fillStyle = sh; g.fillRect(0, top, W, 40);
  // Дорожки к мостам.
  g.fillStyle = 'rgba(120,90,50,0.16)';
  for (const b of ARENA.bridges) g.fillRect(b.x - b.half, top, b.half * 2, bottom - top);
  if (img.camp) g.drawImage(img.camp, 0, 0, W, ARENA.campImageH);
  if (img.temple) g.drawImage(img.temple, 0, ARENA.templeImageY, W, H - ARENA.templeImageY);
  // Мягкий переход на стыках картинок.
  const grad = g.createLinearGradient(0, ARENA.templeImageY - 10, 0, ARENA.templeImageY + 26);
  grad.addColorStop(0, 'rgba(60,40,15,0.35)');
  grad.addColorStop(1, 'rgba(60,40,15,0)');
  g.fillStyle = grad;
  g.fillRect(0, ARENA.templeImageY - 10, W, 36);
  if (!img.camp) {
    g.fillStyle = '#8a6d45'; g.fillRect(0, 0, W, ARENA.river.top);
    g.fillStyle = '#2f7fd0'; g.fillRect(0, ARENA.river.top, W, ARENA.river.bottom - ARENA.river.top);
    g.fillStyle = '#9b7a4c';
    for (const b of ARENA.bridges) g.fillRect(b.x - b.half, ARENA.river.top - 6, b.half * 2, ARENA.river.bottom - ARENA.river.top + 12);
  }
  return c;
}

function drawDeployZone(ctx, cardId, pos) {
  const d = ARENA.deploy;
  const def = CARDS[cardId];
  if (def.kind === 'spell') {
    if (pos) {
      ctx.fillStyle = 'rgba(255,220,80,0.22)';
      ctx.strokeStyle = 'rgba(255,220,80,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, def.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = 'rgba(60,140,255,0.18)';
  ctx.fillRect(d.x1, d.y1, d.x2 - d.x1, d.y2 - d.y1);
  ctx.setLineDash([12, 8]);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  ctx.strokeRect(d.x1, d.y1, d.x2 - d.x1, d.y2 - d.y1);
  ctx.setLineDash([]);
  if (pos) {
    ctx.globalAlpha = 0.65;
    ctx.drawImage(heroToken(cardId, def.r), pos.x - def.r - 4, pos.y - def.r - 4);
    ctx.globalAlpha = 1;
  }
}

// ---------- Фишки ----------

function heroToken(id, r) {
  const key = `h:${id}:${r}`;
  if (tokenCache.has(key)) return tokenCache.get(key);
  const size = (r + 4) * 2;
  const c = document.createElement('canvas');
  c.width = size * 2; c.height = size * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  const cx = size / 2;
  g.fillStyle = '#1d3f8f';
  g.beginPath(); g.arc(cx, cx, r + 3, 0, Math.PI * 2); g.fill();
  g.save();
  g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.clip();
  const bg = g.createRadialGradient(cx, cx - r / 2, 2, cx, cx, r);
  bg.addColorStop(0, '#9fd0ff'); bg.addColorStop(1, '#3b6fd1');
  g.fillStyle = bg; g.fillRect(0, 0, size, size);
  const im = img[id];
  if (im) {
    // Лицо обычно в верхней части картинки: масштабируем по ширине и прижимаем к верху.
    const scale = (r * 2.3) / Math.min(im.width, im.height * 1.1);
    const w = im.width * scale;
    const h = im.height * scale;
    g.drawImage(im, cx - w / 2 + (id === 'king-david' ? r * 0.25 : 0), cx - r - 2, w, h);
  }
  g.restore();
  g.strokeStyle = '#f5c542'; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cx, r + 1.5, 0, Math.PI * 2); g.stroke();
  tokenCache.set(key, c);
  return c;
}

const ROMAN_STYLE = {
  legionary: { ring: '#a3121b', crest: '#d42020', extra: 'shield' },
  archer: { ring: '#8c1c13', crest: null, extra: 'bow' },
  centurion: { ring: '#6d0f14', crest: '#e8e8e8', extra: 'shield', wideCrest: true },
  cavalry: { ring: '#7a4a1e', crest: '#d42020', extra: 'horse' },
  ballista: { ring: '#5b3b1c', crest: null, extra: 'ballista' },
  titus: { ring: '#5a1a7a', crest: null, extra: 'laurel' },
};

function romanToken(type, r) {
  const key = `e:${type}:${r}`;
  if (tokenCache.has(key)) return tokenCache.get(key);
  const size = (r + 4) * 2;
  const c = document.createElement('canvas');
  c.width = size * 2; c.height = size * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  const cx = size / 2;
  const s = ROMAN_STYLE[type];
  const custom = img[`enemy-${type}`];
  g.fillStyle = s.ring;
  g.beginPath(); g.arc(cx, cx, r + 3, 0, Math.PI * 2); g.fill();
  g.save();
  g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.clip();
  g.fillStyle = type === 'titus' ? '#c9a3e0' : '#e9b9a0';
  g.fillRect(0, 0, size, size);
  if (custom) {
    // Портрет 512×512, лицо около 58% высоты: увеличиваем и центрируем по лицу.
    const size = type === 'ballista' ? r * 2.3 : r * 2.7;
    const fy = type === 'ballista' ? 0.5 : 0.56;
    g.drawImage(custom, cx - size / 2, cx - size * fy, size, size);
  } else if (s.extra === 'ballista') {
    g.fillStyle = '#c69a5a'; g.fillRect(0, 0, size, size);
    g.strokeStyle = '#5b3b1c'; g.lineWidth = r * 0.18;
    g.beginPath(); g.moveTo(cx - r * 0.7, cx + r * 0.1); g.quadraticCurveTo(cx, cx - r * 0.7, cx + r * 0.7, cx + r * 0.1); g.stroke();
    g.lineWidth = r * 0.14;
    g.beginPath(); g.moveTo(cx, cx + r * 0.8); g.lineTo(cx, cx - r * 0.55); g.stroke();
    g.fillStyle = '#555'; g.beginPath(); g.moveTo(cx, cx - r * 0.75); g.lineTo(cx - 5, cx - r * 0.45); g.lineTo(cx + 5, cx - r * 0.45); g.fill();
  } else {
    if (s.extra === 'horse') {
      g.fillStyle = '#7a4a1e';
      g.beginPath(); g.ellipse(cx, cx + r * 0.75, r * 0.9, r * 0.45, 0, 0, Math.PI * 2); g.fill();
    }
    // Лицо
    g.fillStyle = '#f0c8a8';
    g.beginPath(); g.arc(cx, cx + r * 0.12, r * 0.52, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#222';
    g.beginPath(); g.arc(cx - r * 0.18, cx + r * 0.1, r * 0.07, 0, Math.PI * 2); g.arc(cx + r * 0.18, cx + r * 0.1, r * 0.07, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#6b3b2a'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - r * 0.3, cx - r * 0.02); g.lineTo(cx - r * 0.08, cx + r * 0.04); g.moveTo(cx + r * 0.3, cx - r * 0.02); g.lineTo(cx + r * 0.08, cx + r * 0.04); g.stroke();
    if (type === 'titus') {
      g.strokeStyle = '#d9a520'; g.lineWidth = r * 0.16;
      g.beginPath(); g.arc(cx, cx + r * 0.1, r * 0.58, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.fillStyle = '#2b9a3c';
      for (let k = 0; k < 7; k++) {
        const a = Math.PI * (1.08 + k * 0.13);
        g.beginPath(); g.ellipse(cx + Math.cos(a) * r * 0.6, cx + r * 0.1 + Math.sin(a) * r * 0.6, r * 0.12, r * 0.06, a, 0, Math.PI * 2); g.fill();
      }
    } else {
      // Шлем
      g.fillStyle = '#c9a227';
      g.beginPath(); g.arc(cx, cx + r * 0.05, r * 0.58, Math.PI, 0); g.fill();
      g.fillRect(cx - r * 0.62, cx + r * 0.02, r * 0.16, r * 0.42);
      g.fillRect(cx + r * 0.46, cx + r * 0.02, r * 0.16, r * 0.42);
      if (s.crest) {
        g.fillStyle = s.crest;
        if (s.wideCrest) { g.fillRect(cx - r * 0.65, cx - r * 0.62, r * 1.3, r * 0.2); } else {
          g.beginPath(); g.ellipse(cx, cx - r * 0.55, r * 0.18, r * 0.32, 0, 0, Math.PI * 2); g.fill();
        }
      }
    }
    if (s.extra === 'shield') {
      g.fillStyle = '#b3141c'; g.strokeStyle = '#e2b340'; g.lineWidth = 2;
      g.fillRect(cx + r * 0.35, cx + r * 0.3, r * 0.55, r * 0.7); g.strokeRect(cx + r * 0.35, cx + r * 0.3, r * 0.55, r * 0.7);
    }
    if (s.extra === 'bow') {
      g.strokeStyle = '#6b3b1c'; g.lineWidth = 3;
      g.beginPath(); g.arc(cx + r * 0.55, cx + r * 0.35, r * 0.45, -Math.PI / 2, Math.PI / 2); g.stroke();
    }
  }
  g.restore();
  g.strokeStyle = type === 'titus' ? '#f5c542' : '#2a0a0a'; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, cx, r + 1.5, 0, Math.PI * 2); g.stroke();
  tokenCache.set(key, c);
  return c;
}

function drawUnit(ctx, e, t) {
  const tok = e.team === 'player' ? heroToken(e.card, e.r) : romanToken(e.enemy, e.r);
  let ox = 0;
  let oy = 0;
  if (e.moving) oy = -Math.abs(Math.sin((t + e.id) * 9)) * 4; // покачивание при ходьбе
  const sinceAtk = e.rate ? e.rate - e.atkTimer : 9;
  if (e.target && sinceAtk < 0.15 && e.dmg > 0) {
    const dx = e.target.x - e.x; const dy = (e.target.kind === 'temple' ? ARENA.temple.y1 : e.target.y) - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.sin((sinceAtk / 0.15) * Math.PI) * 8; // рывок при ударе
    ox += (dx / d) * k; oy += (dy / d) * k;
  }
  // тень
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * 0.9, e.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  const appear = Math.min(1, e.age / 0.25);
  const sc = 0.6 + 0.4 * appear;
  const size = tok.width / 2;
  ctx.save();
  ctx.translate(e.x + ox, e.y + oy);
  ctx.scale(sc, sc);
  ctx.drawImage(tok, -size / 2, -size / 2, size, size);
  if (e.hitFlash > 0) {
    ctx.globalAlpha = Math.min(0.6, e.hitFlash * 4);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, e.r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (e.inspired || e.shofarBoost > 0) {
    ctx.strokeStyle = 'rgba(255,215,0,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, e.r + 6 + Math.sin(t * 8) * 1.5, 0, Math.PI * 2); ctx.stroke();
  }
  if (e.charged) {
    ctx.strokeStyle = 'rgba(255,80,40,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, e.r + 7, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  if (e.def?.ability === 'mayorAura') {
    ctx.strokeStyle = 'rgba(255,215,0,0.25)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.def.aura.radius, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
}

function drawBuilding(ctx, e) {
  const appear = Math.min(1, e.age / 0.4);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(1, appear);
  if (e.sub === 'wall') {
    const w = e.w;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-w / 2 + 4, -10, w, 28);
    ctx.fillStyle = '#d9c08a'; ctx.fillRect(-w / 2, -18, w, 30);
    ctx.strokeStyle = '#9c8050'; ctx.lineWidth = 1.5;
    for (let row = 0; row < 3; row++) {
      for (let x = -w / 2 + (row % 2) * 12; x < w / 2; x += 24) ctx.strokeRect(x, -18 + row * 10, Math.min(24, w / 2 - x), 10);
    }
    ctx.fillStyle = '#d9c08a';
    for (let x = -w / 2; x < w / 2 - 8; x += 20) ctx.fillRect(x, -26, 12, 9);
  } else {
    // Башня Ирода
    const r = e.r;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(4, r * 0.9, r, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d7bb84'; ctx.fillRect(-r * 0.8, -r * 1.6, r * 1.6, r * 2.5);
    ctx.fillStyle = '#e8d3a4';
    for (let k = 0; k < 4; k++) ctx.fillRect(-r * 0.8 + k * r * 0.45, -r * 1.95, r * 0.3, r * 0.4);
    ctx.strokeStyle = '#9c8050'; ctx.lineWidth = 1.2;
    for (let y = -r * 1.6; y < r * 0.9; y += 9) { ctx.beginPath(); ctx.moveTo(-r * 0.8, y); ctx.lineTo(r * 0.8, y); ctx.stroke(); }
    ctx.fillStyle = '#5a3d22'; ctx.fillRect(-r * 0.2, -r * 0.9, r * 0.4, r * 0.5);
  }
  ctx.restore();
}

function drawHpBar(ctx, e) {
  if (e.hp >= e.maxHp && e.kind !== 'building') return;
  const w = e.kind === 'building' && e.sub === 'wall' ? 70 : Math.max(36, e.r * 2);
  const x = e.x - w / 2;
  const y = e.y - (e.kind === 'building' ? (e.sub === 'wall' ? 34 : e.r * 2.2) : e.r + 12);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, 7);
  ctx.fillStyle = e.team === 'player' ? '#3fb6ff' : '#ff4040';
  ctx.fillRect(x, y, w * Math.max(0, e.hp / e.maxHp), 5);
  if (e.life !== undefined) {
    ctx.fillStyle = '#f5c542';
    const total = e.sub === 'wall' ? CARDS.suleiman.wall.duration : CARDS.herod.tower.duration;
    ctx.fillRect(x, y + 6, w * Math.max(0, e.life / total), 2);
  }
}

function drawTempleBar(ctx, temple) {
  const w = 300;
  const x = (W - w) / 2;
  const y = ARENA.temple.y1 - 34;
  ctx.fillStyle = 'rgba(20,30,70,0.85)';
  roundRect(ctx, x - 8, y - 6, w + 16, 30, 10); ctx.fill();
  ctx.fillStyle = '#5a1010';
  roundRect(ctx, x, y, w, 18, 6); ctx.fill();
  const k = Math.max(0, temple.hp / temple.maxHp);
  ctx.fillStyle = k > 0.5 ? '#38c172' : k > 0.25 ? '#f5c542' : '#ff4040';
  roundRect(ctx, x, y, w * k, 18, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillText(`${T.temple}  ${Math.ceil(temple.hp)}`, W / 2, y + 14);
  ctx.direction = 'ltr';
}

function drawZone(ctx, z, t) {
  const fade = Math.min(1, z.life / 0.5);
  ctx.save();
  ctx.globalAlpha = 0.35 * fade;
  const g = ctx.createRadialGradient(z.x, z.y, 4, z.x, z.y, z.radius);
  g.addColorStop(0, '#fff6a0'); g.addColorStop(1, 'rgba(120,255,120,0.1)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = fade;
  const m = img['menorah-light'];
  if (m) {
    const s = 64 + Math.sin(t * 5) * 3;
    ctx.drawImage(m, z.x - s / 2, z.y - s * 0.6, s, s * (m.height / m.width));
  }
  ctx.restore();
}

function drawProjectile(ctx, p) {
  const k = p.t / p.dur;
  const x = p.x1 + (p.x2 - p.x1) * k;
  const y = p.y1 + (p.y2 - p.y1) * k - Math.sin(k * Math.PI) * (p.kind === 'stone' ? 30 : 10);
  if (p.kind === 'stone') {
    ctx.fillStyle = '#8b7355';
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  } else {
    const a = Math.atan2(p.y2 - p.y1, p.x2 - p.x1);
    ctx.strokeStyle = p.kind === 'bolt' ? '#3a2a1a' : '#5a3d22';
    ctx.lineWidth = p.kind === 'bolt' ? 4 : 2;
    ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 12, y - Math.sin(a) * 12); ctx.lineTo(x, y); ctx.stroke();
  }
}

function drawFx(ctx, fx, dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.t += dt;
    const life = f.life || 0.5;
    if (f.t >= life) { fx.splice(i, 1); continue; }
    const k = f.t / life;
    ctx.save();
    ctx.globalAlpha = 1 - k;
    if (f.type === 'hit') {
      ctx.strokeStyle = f.team === 'player' ? '#fff' : '#ffb0a0'; ctx.lineWidth = 3;
      for (let j = 0; j < 4; j++) {
        const a = j * Math.PI / 2 + 0.6;
        ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * 4, f.y + Math.sin(a) * 4); ctx.lineTo(f.x + Math.cos(a) * (8 + k * 14), f.y + Math.sin(a) * (8 + k * 14)); ctx.stroke();
      }
    } else if (f.type === 'death') {
      ctx.fillStyle = f.team === 'player' ? 'rgba(200,220,255,0.8)' : 'rgba(180,160,140,0.8)';
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3;
        ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * k * 26, f.y + Math.sin(a) * k * 26, 8 * (1 - k) + 2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (f.type === 'ring') {
      ctx.strokeStyle = f.color || '#ffd700'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(f.x, f.y, 10 + k * (f.radius || 120), 0, Math.PI * 2); ctx.stroke();
    } else if (f.type === 'text') {
      ctx.fillStyle = f.color || '#fff';
      ctx.font = `bold ${f.size || 22}px system-ui, Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y - k * 30);
      ctx.fillText(f.text, f.x, f.y - k * 30);
    }
    ctx.restore();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function resetBackground() { bgCanvas = null; }

export function tokenFor(type, r) { return romanToken(type, r); }
