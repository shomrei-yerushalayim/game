import { ARENA } from '../data/arena.js';

export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// Расстояние от точки до прямоугольника (0, если внутри).
export function distToRect(x, y, r) {
  const dx = Math.max(r.x1 - x, 0, x - r.x2);
  const dy = Math.max(r.y1 - y, 0, y - r.y2);
  return Math.hypot(dx, dy);
}

// Расстояние «от края до края» между двумя сущностями.
export function gap(a, b) {
  if (b.kind === 'temple') return distToRect(a.x, a.y, ARENA.temple) - a.r;
  if (a.kind === 'temple') return distToRect(b.x, b.y, ARENA.temple) - b.r;
  return dist(a.x, a.y, b.x, b.y) - a.r - b.r;
}

// Точка цели, к которой надо идти (для Храма — ближайшая точка его края).
export function aimPoint(from, target) {
  if (target.kind === 'temple') {
    const t = ARENA.temple;
    return { x: Math.min(Math.max(from.x, t.x1), t.x2), y: Math.min(Math.max(from.y, t.y1), t.y2) };
  }
  return { x: target.x, y: target.y };
}

// Выталкивает точку радиуса r из прямоугольника Храма (с запасом pad).
export function pushOutOfTemple(e, pad = 0) {
  const t = ARENA.temple;
  const m = e.r + pad;
  if (e.x <= t.x1 - m || e.x >= t.x2 + m || e.y <= t.y1 - m || e.y >= t.y2 + m) return;
  const exits = [
    { d: e.x - (t.x1 - m), x: t.x1 - m, y: e.y },
    { d: (t.x2 + m) - e.x, x: t.x2 + m, y: e.y },
    { d: e.y - (t.y1 - m), x: e.x, y: t.y1 - m },
  ];
  const best = exits.reduce((a, b) => (a.d <= b.d ? a : b));
  e.x = best.x; e.y = best.y;
}

const R = ARENA.river;
const side = (y) => (y < R.top ? -1 : y > R.bottom ? 1 : 0);
const onBridge = (x) => ARENA.bridges.find((b) => Math.abs(x - b.x) <= b.half - 4);

// Следующая точка маршрута с учётом реки: через реку только по мостам.
export function nextWaypoint(fx, fy, tx, ty) {
  const sf = side(fy);
  const st = side(ty);
  if (sf === st && sf !== 0) return { x: tx, y: ty };
  if (sf === 0) {
    // Уже в зоне реки — значит на мосту; идём прямо к выходу на сторону цели.
    const b = onBridge(fx) || nearestBridge(fx, tx);
    const exitY = st <= 0 ? R.top - 6 : R.bottom + 6;
    if (st === 0) return { x: b.x, y: ty };
    if ((st < 0 && fy <= R.top) || (st > 0 && fy >= R.bottom)) return { x: tx, y: ty };
    return { x: b.x, y: exitY };
  }
  const b = nearestBridge(fx, tx);
  const entryY = sf < 0 ? R.top - 4 : R.bottom + 4;
  if (Math.abs(fx - b.x) > 6 || Math.abs(fy - entryY) > 14) return { x: b.x, y: entryY };
  return { x: b.x, y: sf < 0 ? R.bottom + 8 : R.top - 8 };
}

export function nearestBridge(fx, tx) {
  let best = ARENA.bridges[0];
  let bestCost = Infinity;
  for (const b of ARENA.bridges) {
    const c = Math.abs(fx - b.x) + Math.abs(tx - b.x);
    if (c < bestCost) { bestCost = c; best = b; }
  }
  return best;
}

export function inDeployZone(x, y) {
  const d = ARENA.deploy;
  if (!(x >= d.x1 && x <= d.x2 && y >= d.y1 && y <= d.y2)) return false;
  return distToRect(x, y, ARENA.temple) > 12; // на сам Храм ставить нельзя
}

// Не даём сущностям заходить в реку вне мостов и выходить за поле.
export function clampPosition(e) {
  e.x = Math.min(Math.max(e.x, e.r), ARENA.w - e.r);
  e.y = Math.min(Math.max(e.y, ARENA.camp.y2 - 10), ARENA.h - e.r * 0.5);
  pushOutOfTemple(e);
  if (e.y > R.top - 2 && e.y < R.bottom + 2) {
    const b = onBridge(e.x) || nearestBridge(e.x, e.x);
    const lim = b.half - 6;
    e.x = Math.min(Math.max(e.x, b.x - lim), b.x + lim);
  }
}
