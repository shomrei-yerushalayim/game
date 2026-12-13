// Сохраняет фоны из tools/backgrounds.html в assets/ui/. Нужен запущенный сервер на :8080 и Playwright.
// node tools/make-backgrounds.cjs
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('http://localhost:8080/tools/backgrounds.html');
  await p.waitForFunction(() => window.done);
  fs.mkdirSync('assets/ui', { recursive: true });
  for (const [id, file, q] of [['lobby', 'lobby.jpg', 0.82], ['card', 'card-bg.jpg', 0.85], ['spell', 'card-spell-bg.jpg', 0.85]]) {
    const data = await p.evaluate(([i, quality]) => document.getElementById(i).toDataURL('image/jpeg', quality), [id, q]);
    fs.writeFileSync(`assets/ui/${file}`, Buffer.from(data.split(',')[1], 'base64'));
  }
  await b.close();
})();
