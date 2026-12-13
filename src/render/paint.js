// Общие кисти для мультяшной «объёмной» графики: обводка, блики, тени.

export const INK = '#2b1a10'; // цвет контура

export function rr(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

// Осветлить (+) или затемнить (−) цвет #rrggbb на долю k.
export function shade(color, k) {
  let r; let g; let b;
  if (color[0] === '#') {
    const n = parseInt(color.slice(1), 16);
    r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
  } else {
    [r, g, b] = color.match(/\d+/g).map(Number); // rgb(r,g,b)
  }
  if (k >= 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

// Заливка с вертикальным градиентом «свет сверху» и обводкой.
export function fillShaded(ctx, color, y1, y2, { line = 3, light = 0.25, dark = -0.25, ink = INK } = {}) {
  const g = ctx.createLinearGradient(0, y1, 0, y2);
  g.addColorStop(0, shade(color, light));
  g.addColorStop(1, shade(color, dark));
  ctx.fillStyle = g;
  ctx.fill();
  if (line) { ctx.lineWidth = line; ctx.strokeStyle = ink; ctx.stroke(); }
}

// Мягкая тень на земле.
export function groundShadow(ctx, x, y, rx, ry, a = 0.28) {
  ctx.fillStyle = `rgba(20,40,10,${a})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
