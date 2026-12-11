// Exporte les PNG des icônes à partir de img/icon.svg et img/icon-maskable.svg (Playwright).
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const root = path.join(__dirname, '../../');
(async () => {
  const b = await chromium.launch();
  for (const [svg, png, size] of [['img/icon.svg', 'icon-512.png', 512], ['img/icon.svg', 'icon-192.png', 192], ['img/icon.svg', 'icon-180.png', 180], ['img/icon-maskable.svg', 'icon-maskable-512.png', 512]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>` + fs.readFileSync(root + svg, 'utf8'));
    await p.waitForTimeout(200);
    await p.screenshot({ path: root + png });
    await p.close();
  }
  await b.close();
  console.log('ok');
})();
