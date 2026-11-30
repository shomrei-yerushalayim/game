// Геометрия арены в пикселях поля (720×1000). Сверху лагерь, снизу Храм.
export const ARENA = {
  w: 720,
  h: 1000,
  campImageH: 368,   // assets/arena/camp.jpg (лагерь + река)
  templeImageY: 593, // assets/arena/temple.jpg рисуется с этой высоты до низа
  river: { top: 300, bottom: 358 },
  bridges: [
    { x: 238, half: 30 },
    { x: 480, half: 32 },
  ],
  // Храм — прямоугольник; враги бьют его край.
  temple: { x1: 40, y1: 640, x2: 680, y2: 1000, cx: 360, cy: 720 },
  deploy: { y1: 372, y2: 628, x1: 20, x2: 700 },
  spawn: { y: 150, x1: 200, x2: 520 },
  holdY: 390, // где герои ждут, если врагов нет
};
