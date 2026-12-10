const { chromium } = require('playwright'); const fs = require('fs');
const dir = require('path').join(__dirname, '../../img/exos/');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('_1.svg'))) {
    const src = fs.readFileSync(dir + f, 'utf8');
    await p.setContent(`<html><body style="margin:0">${src.replace('<svg ', '<svg width="240" height="160" ')}</body></html>`);
    const bb = await p.evaluate(() => {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      document.querySelectorAll('path[fill="#0b2238"]').forEach(el => { const r = el.getBBox(); const m = el.getCTM(); const pts = [[r.x, r.y], [r.x + r.width, r.y + r.height]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
        pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }); });
      return [x0, y0, x1, y1];
    });
    let [x0, y0, x1, y1] = bb; const pad = 8;
    let s = Math.min(160, Math.max((x1 - x0) * .72, y1 - y0) + pad * 2);
    let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let vx = Math.max(0, Math.min(240 - s, cx - s / 2)), vy = Math.max(0, Math.min(160 - s, cy - s / 2));
    const out = src.replace('viewBox="0 0 240 160"', `viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${s.toFixed(1)} ${s.toFixed(1)}"`);
    fs.writeFileSync(dir + f.replace('_1.svg', '_t.svg'), out);
  }
  await b.close();
})();
