// Арена, нарисованная кодом: трава, мощёные дорожки, река с двумя каменными мостами,
// римский лагерь Десятого легиона сверху и Храм снизу. Всё своё, без чужих картинок.
import { ARENA } from '../data/arena.js';
import { INK, rr, shade, fillShaded, seeded } from './paint.js';

const W = ARENA.w;
const H = ARENA.h;
const R = ARENA.river;
const C = ARENA.camp;
const T = ARENA.temple;
const LANE = 66; // ширина дорожки

// ---------- Неподвижный фон (рисуется один раз) ----------

export function buildBackground() {
  const c = document.createElement('canvas');
  c.width = W * 2;
  c.height = H * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  grass(g);
  lanes(g);
  edgeDecor(g);
  river(g);
  for (const b of ARENA.bridges) bridge(g, b);
  camp(g);
  return c;
}

function grass(g) {
  const rnd = seeded(11);
  g.fillStyle = '#6dbb43';
  g.fillRect(0, 0, W, H);
  const s = 48;
  for (let y = C.y2 - 20, r = 0; y < H; y += s, r++) {
    for (let x = 0, k = 0; x < W; x += s, k++) {
      g.fillStyle = (r + k) % 2 ? '#74c449' : '#69b740';
      g.fillRect(x, y, s, s);
    }
  }
  // травинки и цветочки
  for (let i = 0; i < 900; i++) {
    const x = rnd() * W;
    const y = C.y2 + rnd() * (H - C.y2);
    g.strokeStyle = rnd() < 0.5 ? 'rgba(40,110,30,0.35)' : 'rgba(170,230,120,0.35)';
    g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 4 - rnd() * 3); g.stroke();
  }
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W;
    const y = C.y2 + 40 + rnd() * (H - C.y2 - 40);
    g.fillStyle = ['#fff7c2', '#ffd1e0', '#ffffff', '#ffe066'][i % 4];
    g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill();
  }
  // мягкая виньетка по краям поля
  const v = g.createLinearGradient(0, 0, W, 0);
  v.addColorStop(0, 'rgba(20,60,10,0.35)'); v.addColorStop(0.06, 'rgba(20,60,10,0)');
  v.addColorStop(0.94, 'rgba(20,60,10,0)'); v.addColorStop(1, 'rgba(20,60,10,0.35)');
  g.fillStyle = v; g.fillRect(0, C.y2, W, H - C.y2);
}

// Путь дорожек: площадь у ворот → два прохода к мостам → площадь вокруг Храма.
function lanePath(g) {
  const [b1, b2] = ARENA.bridges;
  g.beginPath();
  // площадь у ворот
  rrPath(g, b1.x - LANE / 2, C.y2 - 10, b2.x - b1.x + LANE, 70, 26);
  // проходы
  rrPath(g, b1.x - LANE / 2, C.y2, LANE, R.top - C.y2 + 4, 14);
  rrPath(g, b2.x - LANE / 2, C.y2, LANE, R.top - C.y2 + 4, 14);
  rrPath(g, b1.x - LANE / 2, R.bottom - 4, LANE, 380, 20);
  rrPath(g, b2.x - LANE / 2, R.bottom - 4, LANE, 380, 20);
  // площадь вокруг Храма
  rrPath(g, b1.x - LANE / 2, T.y1 - 26, b2.x - b1.x + LANE, H - T.y1 + 60, 34);
}

function rrPath(g, x, y, w, h, r) {
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function lanes(g) {
  // бордюр
  g.save();
  g.translate(0, 3);
  lanePath(g);
  g.fillStyle = 'rgba(40,70,20,0.35)';
  g.fill('nonzero');
  g.restore();
  lanePath(g);
  g.lineWidth = 7;
  g.strokeStyle = '#a08458';
  g.stroke();
  lanePath(g);
  g.fillStyle = '#b89a68';
  g.fill('nonzero');
  // плиты иерусалимского камня
  g.save();
  g.translate(0, 0);
  lanePath(g);
  g.clip('nonzero');
  const rnd = seeded(5);
  const sz = 22;
  for (let y = C.y2 - 20, row = 0; y < H + 20; y += sz, row++) {
    for (let x = (row % 2) * (sz / 2) - sz; x < W + sz; x += sz) {
      const t = rnd() * 0.14 - 0.07;
      g.fillStyle = shade('#e8d7b0', t);
      rr(g, x + 1.5, y + 1.5, sz - 3, sz - 3, 4);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(x + 4, y + 3, sz - 9, 2);
    }
  }
  g.restore();
}

function edgeDecor(g) {
  // каменные бортики по краям поля
  for (const x of [0, W - 12]) {
    g.fillStyle = '#d8c79f';
    g.fillRect(x, C.y2, 12, H - C.y2);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = C.y2; y < H; y += 26) g.fillRect(x, y, 12, 2);
    g.fillStyle = x === 0 ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.25)';
    g.fillRect(x === 0 ? 10 : W - 12, C.y2, 2, H - C.y2);
  }
  // кусты и камни у берегов и в углах
  const bushes = [[40, 420], [270, 425], [450, 425], [680, 420], [36, 545], [362, 548], [684, 545], [40, 975], [680, 975], [255, 300], [465, 300]];
  for (const [x, y] of bushes) bush(g, x, y, 15);
  for (const [x, y] of [[90, 640], [640, 700], [300, 690], [420, 320]]) rock(g, x, y);
  // оливы — дерево Иерусалима — в нижних углах
  olive(g, 58, 905);
  olive(g, 662, 905);
}

function bush(g, x, y, r) {
  g.fillStyle = 'rgba(20,50,10,0.3)';
  g.beginPath(); g.ellipse(x + 3, y + r * 0.6, r * 1.2, r * 0.45, 0, 0, Math.PI * 2); g.fill();
  for (const [dx, dy, k] of [[-r * 0.6, 0, 0.75], [r * 0.6, 0, 0.75], [0, -r * 0.4, 0.9]]) {
    g.beginPath(); g.arc(x + dx, y + dy, r * k, 0, Math.PI * 2);
    const gr = g.createRadialGradient(x + dx - 3, y + dy - 4, 1, x + dx, y + dy, r * k);
    gr.addColorStop(0, '#8fdc5a'); gr.addColorStop(1, '#3f8f2a');
    g.fillStyle = gr; g.fill();
    g.lineWidth = 2; g.strokeStyle = '#21511a'; g.stroke();
  }
}

function rock(g, x, y) {
  g.fillStyle = 'rgba(20,50,10,0.3)';
  g.beginPath(); g.ellipse(x + 2, y + 6, 13, 5, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(x - 11, y + 5); g.lineTo(x - 8, y - 5); g.lineTo(x + 2, y - 9); g.lineTo(x + 11, y - 2); g.lineTo(x + 10, y + 5); g.closePath();
  fillShaded(g, '#bdb6a6', y - 9, y + 5, { line: 2 });
}

function olive(g, x, y) {
  g.fillStyle = 'rgba(20,50,10,0.3)';
  g.beginPath(); g.ellipse(x + 6, y + 40, 34, 11, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(x - 6, y + 40); g.quadraticCurveTo(x - 2, y + 15, x - 8, y - 2); g.lineTo(x + 6, y - 2); g.quadraticCurveTo(x + 4, y + 18, x + 8, y + 40); g.closePath();
  fillShaded(g, '#8a6a44', y, y + 40, { line: 2.5 });
  for (const [dx, dy, r] of [[-18, -8, 17], [16, -10, 17], [0, -22, 19], [-4, 0, 15]]) {
    g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    const gr = g.createRadialGradient(x + dx - 5, y + dy - 6, 2, x + dx, y + dy, r);
    gr.addColorStop(0, '#b9cf86'); gr.addColorStop(1, '#5f7d3a');
    g.fillStyle = gr; g.fill(); g.lineWidth = 2; g.strokeStyle = '#33461d'; g.stroke();
  }
  g.fillStyle = '#3d2a4a';
  for (const [dx, dy] of [[-12, -6], [10, -14], [4, -26], [20, -4]]) { g.beginPath(); g.arc(x + dx, y + dy, 2.2, 0, Math.PI * 2); g.fill(); }
}

function river(g) {
  // каменная набережная сверху: видна её передняя стенка
  g.fillStyle = '#cdbb92';
  g.fillRect(0, R.top - 14, W, 10);
  g.fillStyle = '#a8946a';
  g.fillRect(0, R.top - 4, W, 10);
  g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 1.5;
  for (let x = 0; x < W; x += 30) { g.beginPath(); g.moveTo(x, R.top - 4); g.lineTo(x, R.top + 6); g.stroke(); }
  g.beginPath(); g.moveTo(0, R.top - 4); g.lineTo(W, R.top - 4); g.stroke();
  // вода
  const wg = g.createLinearGradient(0, R.top + 6, 0, R.bottom);
  wg.addColorStop(0, '#1f7fc4'); wg.addColorStop(0.5, '#33a6e6'); wg.addColorStop(1, '#4cc0f0');
  g.fillStyle = wg;
  g.fillRect(0, R.top + 6, W, R.bottom - R.top - 6);
  // тень от набережной на воде
  const sg = g.createLinearGradient(0, R.top + 6, 0, R.top + 18);
  sg.addColorStop(0, 'rgba(0,30,60,0.45)'); sg.addColorStop(1, 'rgba(0,30,60,0)');
  g.fillStyle = sg; g.fillRect(0, R.top + 6, W, 12);
  // нижний берег: травяной край с камнями
  g.fillStyle = '#5aa437';
  g.fillRect(0, R.bottom - 3, W, 6);
  g.fillStyle = '#e8f6ff';
  g.globalAlpha = 0.5;
  for (let x = 4; x < W; x += 18) { g.beginPath(); g.ellipse(x, R.bottom - 3, 6, 2, 0, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
}

function bridge(g, b) {
  const x1 = b.x - b.half - 6;
  const x2 = b.x + b.half + 6;
  const y1 = R.top - 22;
  const y2 = R.bottom + 12;
  // тень на воде
  g.fillStyle = 'rgba(0,30,60,0.35)';
  g.fillRect(x1 + 8, R.top + 6, x2 - x1, R.bottom - R.top);
  // передняя стенка с аркой (видна под настилом)
  g.beginPath(); g.rect(x1, y2 - 6, x2 - x1, 16);
  fillShaded(g, '#bca577', y2 - 6, y2 + 10, { line: 2.5 });
  g.beginPath(); g.ellipse(b.x, y2 + 10, b.half * 0.55, 10, 0, Math.PI, 0); g.fillStyle = '#1b4f78'; g.fill();
  // настил
  g.beginPath(); rr(g, x1, y1, x2 - x1, y2 - y1, 6);
  fillShaded(g, '#e2cfa3', y1, y2, { line: 2.5, light: 0.1, dark: -0.1 });
  g.save(); g.beginPath(); g.rect(x1 + 10, y1, x2 - x1 - 20, y2 - y1); g.clip();
  g.strokeStyle = 'rgba(110,85,50,0.45)'; g.lineWidth = 1.5;
  for (let y = y1 + 10; y < y2; y += 11) { g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); }
  g.restore();
  // парапеты
  for (const px of [x1, x2 - 12]) {
    g.beginPath(); rr(g, px, y1 - 6, 12, y2 - y1 + 8, 4);
    fillShaded(g, '#d6c08e', y1, y2, { line: 2.5 });
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(px + 2, y1 - 3, 3, y2 - y1);
    for (const py of [y1 - 8, y2 - 8]) {
      g.beginPath(); rr(g, px - 2, py - 6, 16, 14, 4); fillShaded(g, '#e7d3a6', py - 6, py + 8, { line: 2.5 });
    }
  }
}

// ---------- Лагерь ----------

function camp(g) {
  const rnd = seeded(23);
  const gy = C.y2;
  // земля лагеря
  const dg = g.createLinearGradient(0, 0, 0, gy);
  dg.addColorStop(0, '#a77a45'); dg.addColorStop(1, '#c79a5f');
  g.fillStyle = dg; g.fillRect(0, 0, W, gy);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(90,60,30,${0.1 + rnd() * 0.15})`;
    g.beginPath(); g.ellipse(rnd() * W, rnd() * gy, 2 + rnd() * 5, 1 + rnd() * 2, 0, 0, Math.PI * 2); g.fill();
  }
  // палатки (кожаные, по 8 солдат в каждой — контуберний)
  const tents = [[60, 34], [150, 28], [570, 28], [660, 34], [40, 92], [130, 86], [590, 86], [680, 92], [225, 70], [495, 70]];
  for (const [x, y] of tents) tent(g, x, y, 62, 44, '#d9b27c', '#8a4a20');
  // шатёр полководца (преторий) — красный
  tent(g, 360, 18, 120, 64, '#c62828', '#7d1010', true);
  // частокол
  const left = C.gateX - C.gateHalf - 44;
  const right = C.gateX + C.gateHalf + 44;
  palisade(g, 0, left, gy);
  palisade(g, right, W, gy);
  // ворота: проём, балка, створки
  const gx1 = C.gateX - C.gateHalf;
  const gx2 = C.gateX + C.gateHalf;
  g.fillStyle = '#2e1c0e';
  g.beginPath(); g.moveTo(gx1, gy); g.lineTo(gx1, gy - 66); g.lineTo(gx2, gy - 66); g.lineTo(gx2, gy); g.closePath(); g.fill();
  const ig = g.createLinearGradient(0, gy - 66, 0, gy);
  ig.addColorStop(0, 'rgba(0,0,0,0.6)'); ig.addColorStop(1, 'rgba(120,70,30,0.4)');
  g.fillStyle = ig; g.fill();
  // открытые створки
  for (const s of [-1, 1]) {
    const hx = s < 0 ? gx1 : gx2;
    g.beginPath(); g.moveTo(hx, gy - 62); g.lineTo(hx - s * 26, gy - 56); g.lineTo(hx - s * 26, gy + 6); g.lineTo(hx, gy); g.closePath();
    fillShaded(g, '#8b5a2b', gy - 62, gy, { line: 2.5 });
    g.strokeStyle = 'rgba(40,20,5,0.6)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(hx - s * 4, gy - 40); g.lineTo(hx - s * 24, gy - 36); g.moveTo(hx - s * 4, gy - 14); g.lineTo(hx - s * 24, gy - 10); g.stroke();
  }
  // башни ворот
  gateTower(g, gx1 - 22, gy);
  gateTower(g, gx2 + 22, gy);
  // балка над воротами с надписью легиона
  g.beginPath(); rr(g, gx1 - 6, gy - 84, gx2 - gx1 + 12, 22, 4);
  fillShaded(g, '#9b6a3c', gy - 84, gy - 62, { line: 2.5 });
  g.fillStyle = '#ffd95a';
  g.font = 'bold 14px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.fillText('LEG X FRE', C.gateX, gy - 68);
  // тень частокола на поле
  const sh = g.createLinearGradient(0, gy, 0, gy + 18);
  sh.addColorStop(0, 'rgba(20,40,10,0.45)'); sh.addColorStop(1, 'rgba(20,40,10,0)');
  g.fillStyle = sh; g.fillRect(0, gy, W, 18);
}

function tent(g, x, y, w, h, color, trim, big = false) {
  g.fillStyle = 'rgba(40,20,5,0.25)';
  g.beginPath(); g.ellipse(x + 6, y + h + 2, w * 0.55, 7, 0, 0, Math.PI * 2); g.fill();
  // скат крыши (вид сверху-спереди) и передний фронтон
  g.beginPath(); g.moveTo(x - w / 2, y + h * 0.55); g.lineTo(x - w * 0.3, y); g.lineTo(x + w * 0.3, y); g.lineTo(x + w / 2, y + h * 0.55); g.closePath();
  fillShaded(g, color, y, y + h * 0.55, { line: 2.5, light: 0.15, dark: -0.05 });
  g.beginPath(); g.moveTo(x - w / 2, y + h); g.lineTo(x - w / 2, y + h * 0.55); g.lineTo(x, y + 2); g.lineTo(x + w / 2, y + h * 0.55); g.lineTo(x + w / 2, y + h); g.closePath();
  fillShaded(g, color, y, y + h, { line: 2.5, light: 0.05, dark: -0.3 });
  g.beginPath(); g.moveTo(x - 8, y + h); g.lineTo(x, y + h * 0.4); g.lineTo(x + 8, y + h); g.closePath();
  g.fillStyle = '#3a2210'; g.fill();
  g.strokeStyle = trim; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x - w / 2 + 2, y + h - 4); g.lineTo(x + w / 2 - 2, y + h - 4); g.stroke();
  if (big) {
    g.fillStyle = '#ffd95a';
    for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(x + k * 18, y + h - 12, 3, 0, Math.PI * 2); g.fill(); }
  }
}

function palisade(g, x1, x2, gy) {
  const top = gy - 46;
  for (let x = x1; x < x2; x += 15) {
    const w = Math.min(15, x2 - x);
    g.beginPath();
    g.moveTo(x, gy); g.lineTo(x, top + 8); g.lineTo(x + w / 2, top); g.lineTo(x + w, top + 8); g.lineTo(x + w, gy); g.closePath();
    const lg = g.createLinearGradient(x, 0, x + w, 0);
    lg.addColorStop(0, '#c08550'); lg.addColorStop(0.5, '#a8703f'); lg.addColorStop(1, '#7a4f2a');
    g.fillStyle = lg; g.fill();
    g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  }
  // поперечная связка
  g.fillStyle = '#6b4322';
  g.fillRect(x1, gy - 30, x2 - x1, 6);
  g.fillRect(x1, gy - 14, x2 - x1, 5);
}

function gateTower(g, cx, gy) {
  const w = 48;
  const x = cx - w / 2;
  const top = gy - 104;
  // столбы
  g.beginPath(); g.rect(x, top + 16, w, gy - top - 16);
  const lg = g.createLinearGradient(x, 0, x + w, 0);
  lg.addColorStop(0, '#c08550'); lg.addColorStop(1, '#7a4f2a');
  g.fillStyle = lg; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  g.strokeStyle = 'rgba(40,20,5,0.5)'; g.lineWidth = 2;
  for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 12, top + 18); g.lineTo(x + k * 12, gy); g.stroke(); }
  // красное знамя на башне
  g.beginPath(); g.moveTo(x + 8, top + 30); g.lineTo(x + w - 8, top + 30); g.lineTo(x + w - 8, top + 70); g.lineTo(cx, top + 80); g.lineTo(x + 8, top + 70); g.closePath();
  fillShaded(g, '#c62828', top + 30, top + 80, { line: 2 });
  g.fillStyle = '#ffd95a';
  g.font = 'bold 11px Georgia, serif'; g.textAlign = 'center';
  g.fillText('SPQR', cx, top + 58);
  // площадка с зубцами
  g.beginPath(); rr(g, x - 6, top + 6, w + 12, 14, 3);
  fillShaded(g, '#a8703f', top + 6, top + 20, { line: 2.5 });
  for (let k = 0; k < 4; k++) {
    g.beginPath(); rr(g, x - 6 + k * 16, top - 6, 10, 14, 2);
    fillShaded(g, '#b67c47', top - 6, top + 8, { line: 2 });
  }
}

// ---------- Храм (отдельный слой: трясётся от ударов) ----------

const TP = { x: T.x1 - 30, y: T.y1 - 80, w: T.x2 - T.x1 + 60, h: H - T.y1 + 80 };

export function buildTemple() {
  const c = document.createElement('canvas');
  c.width = TP.w * 2;
  c.height = TP.h * 2;
  const g = c.getContext('2d');
  g.scale(2, 2);
  g.translate(-TP.x, -TP.y);
  drawTemple(g);
  return { canvas: c, x: TP.x, y: TP.y, w: TP.w, h: TP.h };
}

function drawTemple(g) {
  const { x1, x2, y1, y2 } = T;
  const frontY = y2 - 44; // где кончается верх подиума и начинается его передняя стена
  // тень
  g.fillStyle = 'rgba(20,40,10,0.3)';
  g.beginPath(); rr(g, x1 + 10, y1 + 12, x2 - x1, y2 - y1, 10); g.fill();
  // подиум (Храмовая гора): верх — двор из плит
  g.beginPath(); rr(g, x1, y1, x2 - x1, frontY - y1 + 4, 8);
  fillShaded(g, '#efe2c2', y1, frontY, { line: 3, light: 0.1, dark: -0.08 });
  g.save(); g.clip();
  g.strokeStyle = 'rgba(140,115,70,0.35)'; g.lineWidth = 1.2;
  for (let y = y1 + 14; y < frontY; y += 14) { g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); }
  for (let x = x1 + 20; x < x2; x += 28) { g.beginPath(); g.moveTo(x, y1); g.lineTo(x, frontY); g.stroke(); }
  g.restore();
  // передняя стена подиума: камни с рамкой, как у Западной стены
  g.beginPath(); g.rect(x1, frontY, x2 - x1, y2 - frontY);
  fillShaded(g, '#d7bf8c', frontY, y2, { line: 3, light: 0.05, dark: -0.2 });
  for (let row = 0; row < 3; row++) {
    const yy = frontY + 3 + row * 13.5;
    for (let x = x1 + 3 + (row % 2) * 18; x < x2 - 6; x += 36) {
      const w = Math.min(33, x2 - 4 - x);
      g.beginPath(); rr(g, x, yy, w, 11, 2);
      g.fillStyle = shade('#e3cc98', ((x * 7 + row * 13) % 10) / 100 - 0.05); g.fill();
      g.strokeStyle = 'rgba(110,85,45,0.55)'; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + 3, yy + 2, w - 6, 1.5);
    }
  }
  // ступени к Храму
  const sx1 = T.cx - 44;
  const sx2 = T.cx + 44;
  for (let k = 0; k < 4; k++) {
    const yy = frontY - 6 + k * 12.5;
    g.beginPath(); g.rect(sx1 - k * 3, yy, sx2 - sx1 + k * 6, 12.5);
    fillShaded(g, '#f3e6c6', yy, yy + 12.5, { line: 2, light: 0.15, dark: -0.15 });
  }
  // крылья (боковые пристройки)
  for (const [wx, ww] of [[x1 + 26, 54], [x2 - 80, 54]]) building(g, wx, ww, frontY - 14, 58, 14, '#f4ead2');
  // главное здание — Хейхал
  const hx = T.cx - 70;
  const hw = 140;
  const base = frontY - 10;
  building(g, hx, hw, base, 124, 18, '#f7eedb');
  const top = base - 124;
  // золотой фриз
  g.beginPath(); g.rect(hx, top, hw, 12);
  fillShaded(g, '#f2c14e', top, top + 12, { line: 2.5, light: 0.3, dark: -0.2 });
  // «колья от воронов» — золотые шипы на крыше (реальная деталь Второго Храма)
  g.fillStyle = '#f2c14e'; g.strokeStyle = INK; g.lineWidth = 1.5;
  for (let x = hx + 6; x <= hx + hw - 6; x += 10) {
    g.beginPath(); g.moveTo(x - 3, top - 18); g.lineTo(x, top - 30); g.lineTo(x + 3, top - 18); g.closePath(); g.fill(); g.stroke();
  }
  // колонны
  for (const cx of [hx + 14, hx + 34, hx + hw - 34, hx + hw - 14]) {
    g.beginPath(); rr(g, cx - 6, top + 14, 12, base - top - 16, 3);
    const cg = g.createLinearGradient(cx - 6, 0, cx + 6, 0);
    cg.addColorStop(0, '#ffffff'); cg.addColorStop(1, '#cdbf9e');
    g.fillStyle = cg; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    g.fillStyle = '#f2c14e'; g.fillRect(cx - 8, top + 13, 16, 4); g.fillRect(cx - 8, base - 6, 16, 4);
  }
  // золотая лоза над входом с гроздьями
  g.strokeStyle = '#d9a520'; g.lineWidth = 3;
  g.beginPath();
  for (let x = T.cx - 26; x <= T.cx + 26; x += 2) g.lineTo(x, top + 28 + Math.sin(x * 0.35) * 2.5);
  g.stroke();
  g.fillStyle = '#f2c14e';
  for (const x of [T.cx - 20, T.cx, T.cx + 20]) for (const [dx, dy] of [[0, 0], [-2.5, 3], [2.5, 3], [0, 6]]) { g.beginPath(); g.arc(x + dx, top + 32 + dy, 2.2, 0, Math.PI * 2); g.fill(); }
  // вход: золотые двери и завеса (синий, пурпур, алый)
  const dx1 = T.cx - 22;
  g.beginPath(); g.moveTo(dx1, base); g.lineTo(dx1, top + 50); g.arc(T.cx, top + 50, 22, Math.PI, 0); g.lineTo(dx1 + 44, base); g.closePath();
  fillShaded(g, '#e5b33a', top + 30, base, { line: 2.5, light: 0.35, dark: -0.15 });
  g.save(); g.clip();
  const stripes = ['#2f4fb3', '#7b2f9e', '#c62828'];
  for (let k = 0; k < 6; k++) { g.fillStyle = stripes[k % 3]; g.fillRect(dx1 + 4 + k * 6, top + 44, 6, base - top - 44); }
  g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(dx1 + 4, top + 44, 36, 6);
  g.restore();
  // щит с менорой над входом
  menorahIcon(g, T.cx, top + 22, 0.55);
}

function building(g, x, w, base, h, roof, color) {
  const top = base - h;
  // крыша (видна сверху)
  g.beginPath(); g.rect(x - 2, top - roof, w + 4, roof);
  fillShaded(g, shade(color, 0.08), top - roof, top, { line: 2.5, light: 0.05, dark: -0.05 });
  // фасад
  g.beginPath(); g.rect(x, top, w, h);
  fillShaded(g, color, top, base, { line: 3, light: 0.1, dark: -0.18 });
  // боковая тень справа — объём
  g.fillStyle = 'rgba(80,60,30,0.15)';
  g.fillRect(x + w - 8, top, 8, h);
}

export function menorahIcon(g, x, y, s) {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.strokeStyle = '#d9a520'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 18); g.stroke();
  for (const r of [8, 15, 22]) { g.beginPath(); g.arc(0, -18, r, 0, Math.PI); g.stroke(); }
  g.beginPath(); g.moveTo(-10, 20); g.lineTo(10, 20); g.stroke();
  g.fillStyle = '#ff9d2e';
  for (const dx of [-22, -15, -8, 0, 8, 15, 22]) { g.beginPath(); g.ellipse(dx, -23, 2.5, 4, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

// ---------- Живой слой (каждый кадр): вода, огонь, флаги ----------

export function drawLive(ctx, t) {
  // блики на воде
  ctx.save();
  ctx.beginPath(); ctx.rect(0, R.top + 8, W, R.bottom - R.top - 10); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const y = R.top + 14 + (i * 13) % (R.bottom - R.top - 20);
    const x = ((i * 97 + t * 28) % (W + 80)) - 40;
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 9, y - 3, x + 18, y); ctx.stroke();
  }
  ctx.restore();
  // каменные мосты поверх бликов не нужны — блики узкие, но тени мостов уже на фоне
  for (const b of ARENA.bridges) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let k = 0; k < 3; k++) {
      const ph = (t * 1.5 + k / 3) % 1;
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath(); ctx.ellipse(b.x + (k - 1) * 18, R.bottom + 2 + ph * 4, 6 + ph * 8, 2, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // факелы на башнях ворот
  for (const s of [-1, 1]) flame(ctx, C.gateX + s * (C.gateHalf + 22), C.y2 - 112, 1, t + s);
  // флажки над претория
  pennant(ctx, 360, 18, t, '#c62828');
  pennant(ctx, 60, 34, t + 1, '#c62828');
  pennant(ctx, 660, 34, t + 2, '#c62828');
}

export function flame(ctx, x, y, s, t) {
  const f = 1 + Math.sin(t * 17) * 0.12 + Math.sin(t * 7.3) * 0.08;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s * f);
  const g = ctx.createRadialGradient(0, -4, 1, 0, -6, 14);
  g.addColorStop(0, 'rgba(255,250,200,1)'); g.addColorStop(0.4, 'rgba(255,190,60,0.95)'); g.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(-9, -10, Math.sin(t * 9) * 3, -20); ctx.quadraticCurveTo(9, -10, 8, 2); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,190,80,0.12)';
  ctx.beginPath(); ctx.arc(x, y - 6, 22 * s, 0, Math.PI * 2); ctx.fill();
}

function pennant(ctx, x, y, t, color) {
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - 22); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - 22);
  for (let k = 0; k <= 6; k++) ctx.lineTo(x + k * 4, y - 22 + Math.sin(t * 6 + k * 0.8) * 2 + k * 0.6);
  for (let k = 6; k >= 0; k--) ctx.lineTo(x + k * 4, y - 12 + Math.sin(t * 6 + k * 0.8) * 2 - k * 0.4);
  ctx.closePath(); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
}

// Жаровни у Храма и его повреждения — поверх слоя Храма.
export function drawTempleLive(ctx, temple, t) {
  const fy = T.y2 - 44;
  for (const x of [T.x1 + 14, T.x2 - 14]) {
    ctx.beginPath(); rr(ctx, x - 9, fy - 10, 18, 16, 3);
    fillShaded(ctx, '#bfa874', fy - 10, fy + 6, { line: 2 });
    flame(ctx, x, fy - 10, 0.9, t + x);
  }
  const k = temple.hp / temple.maxHp;
  if (k < 0.6) {
    ctx.strokeStyle = 'rgba(60,40,20,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(T.cx - 50, T.y1 + 40); ctx.lineTo(T.cx - 40, T.y1 + 60); ctx.lineTo(T.cx - 48, T.y1 + 75);
    ctx.moveTo(T.cx + 52, T.y1 + 30); ctx.lineTo(T.cx + 44, T.y1 + 52); ctx.lineTo(T.cx + 56, T.y1 + 70);
    ctx.stroke();
  }
  if (k < 0.3) {
    for (let i = 0; i < 4; i++) {
      const ph = (t * 0.5 + i / 4) % 1;
      ctx.fillStyle = `rgba(70,70,70,${0.4 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(T.cx - 40 + i * 26 + Math.sin(t + i) * 6, T.y1 + 20 - ph * 60, 8 + ph * 14, 0, Math.PI * 2); ctx.fill();
    }
  }
}
