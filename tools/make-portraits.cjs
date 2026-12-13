// Сохраняет портреты из tools/portraits.html в assets/characters/. Нужен сервер на :8080 и Playwright.
// node tools/make-portraits.cjs
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('http://localhost:8080/tools/portraits.html');
  await p.waitForFunction(() => window.done);
  for (const id of ['bar-kokhba']) {
    const data = await p.evaluate((i) => {
      const src = document.getElementById(i);
      const out = document.createElement('canvas');
      out.width = 360; out.height = 360;
      out.getContext('2d').drawImage(src, 0, 0, 360, 360);
      return out.toDataURL('image/png');
    }, id);
    fs.writeFileSync(`assets/characters/${id}.png`, Buffer.from(data.split(',')[1], 'base64'));
  }
  await b.close();
})();
