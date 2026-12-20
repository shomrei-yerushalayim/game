// Отрисовка арены на Canvas. Читает состояние симуляции, ничего в нём не меняет.
import { ARENA } from '../data/arena.js';
import { CARDS } from '../data/cards.js';
import { img } from '../assets.js';
import { T } from '../i18n/he.js';
import { buildBackground, buildTemple, drawLive, drawTempleLive, flame } from './arenaArt.js';
import { drawUnitFigure, drawGhost, star } from './unitArt.js';
import { INK, rr, fillShaded, shade } from './paint.js';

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
  let now = 0;
  let lastTempleHp = null;
  let shake = 0;

  function addFx(e) { fx.push({ ...e, t: 0 }); }

  function draw(sim, view) {
    const dt = view.dt || 0;
    now += dt;
    if (!bgCanvas) bgCanvas = buildBackground();
    if (!templeLayer) templeLayer = buildTemple();
    ctx.drawImage(bgCanvas, 0, 0, W, H);
    drawLive(ctx, now);

    // Храм вздрагивает от каждого удара.
    const thp = sim.temple.hp;
    if (lastTempleHp !== null && thp < lastTempleHp - 0.5) shake = 0.25;
    lastTempleHp = thp;
    shake = Math.max(0, shake - dt);
    const sx = shake > 0 ? Math.sin(now * 90) * shake * 10 : 0;
    const tl = templeLayer;
    ctx.drawImage(tl.canvas, tl.x + sx, tl.y, tl.w, tl.h);
    if (shake > 0) {
      ctx.save(); ctx.globalAlpha = shake * 1.6; ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,80,60,0.35)';
      ctx.beginPath(); rr(ctx, ARENA.temple.x1 + sx, ARENA.temple.y1 - 40, ARENA.temple.x2 - ARENA.temple.x1, ARENA.temple.y2 - ARENA.temple.y1 + 40, 12); ctx.fill();
      ctx.restore();
    }
    drawTempleLive(ctx, sim.temple, now);

    if (view.dragCard) drawDeployZone(ctx, view.dragCard, view.dragPos, now);

    // Зоны лечения
    for (const z of sim.zones) drawZone(ctx, z, sim.t);

    // Сущности: сортировка по y — дальние рисуются раньше.
    const list = sim.entities.filter((e) => e.alive && e.kind !== 'temple').sort((a, b) => a.y - b.y);
    for (const e of list) {
      if (e.kind === 'building') drawBuilding(ctx, e, now);
      else drawUnit(ctx, e, sim.t, now);
    }
    for (const e of list) drawHpBar(ctx, e);

    for (const p of sim.projectiles) drawProjectile(ctx, p);
    drawTempleBar(ctx, sim.temple);
    drawFx(ctx, fx, dt);
  }

  return { draw, addFx };
}

let templeLayer = null;

function drawDeployZone(ctx, cardId, pos, t) {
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
  // Чужая половина подсвечивается красным, как запретная зона.
  ctx.fillStyle = 'rgba(230,40,40,0.22)';
  ctx.fillRect(0, 0, W, d.y1);
  const tp = ARENA.temple;
  ctx.beginPath(); rr(ctx, tp.x1 - 12, tp.y1 - 12, tp.x2 - tp.x1 + 24, tp.y2 - tp.y1 + 24, 14); ctx.fill();
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -t * 30;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, d.y1); ctx.lineTo(W, d.y1); ctx.stroke();
  ctx.setLineDash([]);
  if (pos) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y + def.r * 0.55, def.r * 1.1, def.r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    drawGhost(ctx, cardId, def.r, pos.x, pos.y, t);
  }
}

// ---------- Фишки ----------

const ROMAN_STYLE = {
  legionary: { ring: '#a3121b', crest: '#d42020', extra: 'shield' },
  archer: { ring: '#8c1c13', crest: null, extra: 'bow' },
  centurion: { ring: '#6d0f14', crest: '#e8e8e8', extra: 'shield', wideCrest: true },
  cavalry: { ring: '#7a4a1e', crest: '#d42020', extra: 'horse' },
  ballista: { ring: '#5b3b1c', crest: null, extra: 'ballista' },
  julianus: { ring: '#a07810', crest: '#f2c14e', extra: 'shield', wideCrest: true },
  onager: { ring: '#3d2810', crest: null, extra: 'ballista' },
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
    const machine = type === 'ballista' || type === 'onager';
    const size = type === 'onager' ? r * 2 : machine ? r * 2.3 : r * 2.7;
    const fy = machine ? 0.5 : 0.56;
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

function drawUnit(ctx, e, simT, now) {
  if (e.def?.ability === 'mayorAura') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,215,0,0.35)'; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -now * 20; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.5, e.def.aura.radius, e.def.aura.radius * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (e.def?.shieldAura) {
    // Щит Юлиана: римляне внутри круга получают меньше урона.
    ctx.save();
    ctx.fillStyle = 'rgba(200,40,40,0.08)';
    ctx.strokeStyle = 'rgba(230,60,60,0.45)'; ctx.setLineDash([10, 8]); ctx.lineDashOffset = now * 20; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.5, e.def.shieldAura.radius, e.def.shieldAura.radius * 0.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (e.shield > 0) {
    ctx.strokeStyle = 'rgba(240,90,90,0.7)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.55, e.r * 1.05, e.r * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (e.inspired || e.shofarBoost > 0 || e.charged) {
    const col = e.charged ? '255,110,50' : '255,215,0';
    ctx.strokeStyle = `rgba(${col},${0.55 + Math.sin(now * 8) * 0.25})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.55, e.r * 1.05, e.r * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
  }
  drawUnitFigure(ctx, e, simT, now);
  if (e.charged) {
    // пыль из-под ног при рывке Давида
    for (let k = 0; k < 3; k++) {
      const ph = (now * 3 + k / 3) % 1;
      ctx.fillStyle = `rgba(230,210,170,${0.5 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(e.x - (e.face || 1) * (10 + ph * 20), e.y + e.r * 0.5 - ph * 6, 4 + ph * 6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBuilding(ctx, e, now) {
  const appear = Math.min(1, e.age / 0.4);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(1, 0.3 + 0.7 * appear);
  ctx.lineJoin = 'round';
  if (e.sub === 'wall') {
    const w = e.w;
    ctx.fillStyle = 'rgba(15,35,10,0.3)';
    ctx.beginPath(); ctx.ellipse(6, 14, w / 2 + 6, 10, 0, 0, Math.PI * 2); ctx.fill();
    // верх стены
    ctx.beginPath(); rr(ctx, -w / 2, -30, w, 12, 3);
    fillShaded(ctx, '#efe0b8', -30, -18, { line: 2.5 });
    // зубцы
    for (let x = -w / 2; x < w / 2 - 6; x += 20) {
      ctx.beginPath(); rr(ctx, x + 1, -40, 13, 12, 2); fillShaded(ctx, '#e8d6a8', -40, -28, { line: 2.2 });
    }
    // лицевая сторона
    ctx.beginPath(); ctx.rect(-w / 2, -18, w, 30);
    fillShaded(ctx, '#d8c08a', -18, 12, { line: 2.5, light: 0.1, dark: -0.2 });
    ctx.strokeStyle = 'rgba(110,85,45,0.6)'; ctx.lineWidth = 1.3;
    for (let row = 0; row < 3; row++) {
      ctx.beginPath(); ctx.moveTo(-w / 2, -18 + row * 10); ctx.lineTo(w / 2, -18 + row * 10); ctx.stroke();
      for (let x = -w / 2 + (row % 2) * 12 + 24; x < w / 2; x += 24) { ctx.beginPath(); ctx.moveTo(x, -18 + row * 10); ctx.lineTo(x, -8 + row * 10); ctx.stroke(); }
    }
  } else {
    // Башня Ирода: круглая каменная башня с зубцами и факелом
    const r = e.r;
    ctx.fillStyle = 'rgba(15,35,10,0.3)';
    ctx.beginPath(); ctx.ellipse(6, r * 0.6, r * 1.15, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 1.7); ctx.lineTo(-r * 0.85, r * 0.45); ctx.ellipse(0, r * 0.45, r * 0.85, r * 0.3, 0, Math.PI, 0, true); ctx.lineTo(r * 0.85, -r * 1.7); ctx.closePath();
    const lg = ctx.createLinearGradient(-r, 0, r, 0);
    lg.addColorStop(0, '#f1e2bd'); lg.addColorStop(0.6, '#d7bf8c'); lg.addColorStop(1, '#a88f5e');
    ctx.fillStyle = lg; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = 'rgba(110,85,45,0.5)'; ctx.lineWidth = 1.2;
    for (let y = -r * 1.4; y < r * 0.5; y += 9) { ctx.beginPath(); ctx.ellipse(0, y, r * 0.85, r * 0.12, 0, 0, Math.PI); ctx.stroke(); }
    // верхняя площадка
    ctx.beginPath(); ctx.ellipse(0, -r * 1.7, r * 0.95, r * 0.35, 0, 0, Math.PI * 2);
    fillShaded(ctx, '#e6d3a5', -r * 2.1, -r * 1.4, { line: 2.5 });
    for (let k = 0; k < 5; k++) {
      const a = Math.PI * (0.1 + k * 0.2);
      const zx = Math.cos(a) * r * 0.85;
      const zy = -r * 1.7 + Math.sin(a) * r * 0.3;
      ctx.beginPath(); rr(ctx, zx - 5, zy - 11, 10, 11, 2); fillShaded(ctx, '#eadbb2', zy - 11, zy, { line: 2 });
    }
    ctx.fillStyle = '#3a2412'; ctx.beginPath(); rr(ctx, -r * 0.18, -r * 1.0, r * 0.36, r * 0.55, r * 0.18); ctx.fill();
    ctx.restore();
    ctx.save();
    if (appear >= 1) flame(ctx, e.x, e.y - r * 1.85, 0.8, now + e.id);
  }
  ctx.restore();
}

function drawHpBar(ctx, e) {
  if (e.hp >= e.maxHp && e.kind !== 'building') return;
  const w = e.kind === 'building' && e.sub === 'wall' ? 76 : Math.max(38, e.r * 1.9);
  const x = e.x - w / 2;
  const top = e.kind === 'building' ? (e.sub === 'wall' ? 52 : e.r * 2.6) : e.r * 2.75;
  const y = e.y - top;
  ctx.fillStyle = INK;
  rr(ctx, x - 2, y - 2, w + 4, 10, 4); ctx.fill();
  const k = Math.max(0, e.hp / e.maxHp);
  const col = e.team === 'player' ? '#3fb6ff' : '#ff4a3d';
  const g = ctx.createLinearGradient(0, y, 0, y + 6);
  g.addColorStop(0, shade(col, 0.35)); g.addColorStop(1, shade(col, -0.15));
  ctx.fillStyle = g;
  if (k > 0) { rr(ctx, x, y, w * k, 6, 3); ctx.fill(); }
  if (e.life !== undefined) {
    ctx.fillStyle = '#f5c542';
    const total = e.sub === 'wall' ? CARDS.suleiman.wall.duration : CARDS.herod.tower.duration;
    ctx.fillRect(x, y + 9, w * Math.max(0, e.life / total), 2.5);
  }
}

function drawTempleBar(ctx, temple) {
  const w = 250;
  const x = (W - w) / 2;
  const y = ARENA.temple.y1 - 66;
  ctx.fillStyle = 'rgba(15,25,60,0.9)';
  rr(ctx, x - 10, y - 8, w + 20, 34, 12); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#3a0c0c';
  rr(ctx, x, y, w, 18, 7); ctx.fill();
  const k = Math.max(0, temple.hp / temple.maxHp);
  const col = k > 0.5 ? '#38c172' : k > 0.25 ? '#f5c542' : '#ff4040';
  const g = ctx.createLinearGradient(0, y, 0, y + 18);
  g.addColorStop(0, shade(col, 0.35)); g.addColorStop(1, shade(col, -0.2));
  ctx.fillStyle = g;
  if (k > 0) { rr(ctx, x, y, w * k, 18, 7); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
  const label = `${T.temple}  ${Math.ceil(temple.hp)}`;
  ctx.strokeText(label, W / 2, y + 14);
  ctx.fillText(label, W / 2, y + 14);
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
  const yGround = p.y1 + (p.y2 - p.y1) * k;
  const arc = Math.sin(k * Math.PI) * (p.kind === 'stone' ? 40 : 16);
  const y = yGround - 20 - arc;
  // тень снаряда на земле
  ctx.fillStyle = 'rgba(15,35,10,0.25)';
  ctx.beginPath(); ctx.ellipse(x, yGround, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  if (p.kind === 'stone') {
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
    fillShaded(ctx, '#b9a888', y - 7, y + 7, { line: 2, light: 0.4, dark: -0.3 });
  } else {
    const dy = (p.y2 - p.y1) - Math.cos(k * Math.PI) * 16 * Math.PI;
    const a = Math.atan2(dy, p.x2 - p.x1);
    const len = p.kind === 'bolt' ? 26 : 18;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.strokeStyle = p.kind === 'bolt' ? '#3a2a1a' : '#6b4a2a';
    ctx.lineWidth = p.kind === 'bolt' ? 4 : 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = '#d0d4da';
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-5, -3.5); ctx.lineTo(-5, 3.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.kind === 'bolt' ? '#c62828' : '#f4f1e8';
    ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(-len - 5, -4); ctx.lineTo(-len + 4, 0); ctx.lineTo(-len - 5, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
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
    if (f.type === 'hit') {
      // звёздочка удара
      ctx.globalAlpha = 1 - k;
      ctx.translate(f.x, f.y - 14);
      ctx.scale(0.6 + k * 0.8, 0.6 + k * 0.8);
      ctx.beginPath();
      for (let j = 0; j < 16; j++) {
        const r = j % 2 ? 6 : 16;
        const a = (j / 16) * Math.PI * 2 + 0.3;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = f.team === 'player' ? '#fff6c0' : '#ffb08a';
      ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = f.team === 'player' ? '#f2c14e' : '#c62828'; ctx.stroke();
    } else if (f.type === 'death') {
      // облачко дыма и улетающая искорка
      for (let j = 0; j < 7; j++) {
        const a = j * Math.PI * 2 / 7;
        const d = 8 + k * 24;
        ctx.globalAlpha = (1 - k) * 0.9;
        ctx.fillStyle = j % 2 ? '#ffffff' : '#d8d2c4';
        ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * d, f.y - 10 + Math.sin(a) * d * 0.6 - k * 10, 10 * (1 - k) + 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = f.team === 'player' ? '#7fd0ff' : '#ffd95a';
      ctx.beginPath(); ctx.arc(f.x, f.y - 20 - k * 50, 4, 0, Math.PI * 2); ctx.fill();
    } else if (f.type === 'star') {
      // «Удар звезды» Бар-Кохбы: золотая волна и звезда
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = '#ffd95a'; ctx.lineWidth = 6 * (1 - k) + 1;
      const rad = 10 + k * (f.radius || 80);
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 8, rad, rad * 0.75, 0, 0, Math.PI * 2); ctx.stroke();
      star(ctx, f.x, f.y - 20 - k * 30, 14 + k * 10);
    } else if (f.type === 'ring') {
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = f.color || '#ffd700'; ctx.lineWidth = 5 * (1 - k) + 1;
      const rad = 10 + k * (f.radius || 120);
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 10, rad, rad * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (f.type === 'text') {
      ctx.globalAlpha = 1 - k;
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

export function resetBackground() { bgCanvas = null; }

export function tokenFor(type, r) { return romanToken(type, r); }
