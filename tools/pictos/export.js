const fs = require('fs');
const { P, scene } = require('./poses4.js');
const out = require('path').join(__dirname, '../../img/exos/');
const tags = {};
for (const [k, v] of Object.entries(P)) {
  v.frames.forEach((fr, i) => {
    const body = fr.fz ? `<g transform="translate(12,14) scale(.9)">${fr.body}</g>` : fr.body;
    fs.writeFileSync(out + k + '_' + i + '.svg', scene(body, { ...fr, tag: null }));
  });
  tags[k] = v.tag;
}
console.log(JSON.stringify(tags));
