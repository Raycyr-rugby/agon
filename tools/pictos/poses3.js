const { person, scene, arrow, bench, wall } = require('./gen3.js');
const P = {
  test: { tag: 'Test', frames: [
    { shadow: [120, 24], body: person({ head: [118, 20], face: [-1, 0], sh: [120, 40], hip: [122, 78],
      a: { el: [126, 60], ha: [128, 80] }, A: { el: [116, 60], ha: [112, 80] },
      l: { kn: [124, 108], an: [126, 136], toe: [114, 140] }, L: { kn: [118, 108], an: [120, 136], toe: [108, 140] } }) },
    { shadow: [120, 30], body: person({ head: [100, 46], face: [-1, .2], sh: [110, 64], hip: [140, 96], front: [-1, 0],
      a: { el: [96, 80], ha: [80, 92] }, A: { el: [92, 82], ha: [76, 94] },
      l: { kn: [112, 104], an: [128, 136], toe: [116, 140] }, L: { kn: [108, 106], an: [124, 136], toe: [112, 140] }, hi: { Lt: 1, lt: 1 } }) },
  ] },
  copenhagen: { tag: 'Adducteurs', frames: [
    { shadow: [110, 70], body: bench(166, 60, 96) + person({ head: [38, 120], face: [-.3, -1], front: [0, -1], sh: [58, 130], hip: [120, 136],
      a: { el: [58, 141], ha: [74, 142] }, A: { el: [80, 126], ha: [98, 132] },
      l: { kn: [158, 138], an: [188, 138], toe: [190, 128] }, L: { kn: [160, 116], an: [194, 98], toe: [198, 88] }, hi: { Lt: 1 } }) },
    { shadow: [110, 60], body: bench(166, 60, 96) + person({ head: [38, 104], face: [-.3, -1], front: [0, -1], sh: [58, 114], hip: [122, 104],
      a: { el: [58, 141], ha: [74, 142] }, A: { el: [82, 104], ha: [102, 102] },
      l: { kn: [160, 110], an: [192, 112], toe: [194, 102] }, L: { kn: [162, 99], an: [196, 92], toe: [199, 82] }, hi: { Lt: 1, lt: 1 } }) + arrow([122, 134], [122, 120]) },
  ] },
  bird_dog: { tag: 'Gainage et fessiers', frames: [
    { shadow: [110, 60], body: person({ head: [40, 92], face: [-1, .3], front: [0, 1], sh: [62, 104], hip: [130, 102],
      a: { el: [64, 122], ha: [66, 136] }, A: { el: [60, 122], ha: [60, 136] },
      l: { kn: [132, 138], an: [166, 140], toe: [172, 132] }, L: { kn: [128, 138], an: [162, 140], toe: [168, 132] } }) },
    { shadow: [110, 70], body: person({ head: [40, 92], face: [-1, .3], front: [0, 1], sh: [62, 104], hip: [130, 102],
      a: { el: [42, 96], ha: [22, 90] }, A: { el: [60, 122], ha: [60, 136] },
      l: { kn: [132, 138], an: [166, 140], toe: [172, 132] }, L: { kn: [162, 98], an: [194, 94], toe: [198, 86] }, hi: { au: 1, Lt: 1 } }) + arrow([26, 108], [10, 104]) + arrow([184, 114], [206, 110]) },
  ] },
  wall_sit: { tag: 'Quadriceps', frames: [
    { shadow: [185, 22], body: wall(206) + person({ head: [190, 20], face: [-1, 0], sh: [194, 42], hip: [196, 80], headFront: 1,
      a: { el: [196, 61], ha: [194, 80] }, A: { el: [192, 61], ha: [188, 80] },
      l: { kn: [194, 110], an: [192, 137], toe: [180, 141] }, L: { kn: [192, 110], an: [190, 137], toe: [178, 141] } }) },
    { shadow: [170, 34], body: wall(206) + person({ head: [190, 48], face: [-1, 0], sh: [195, 70], hip: [196, 108], headFront: 1,
      a: { el: [182, 88], ha: [164, 98] }, A: { el: [180, 90], ha: [162, 100] },
      l: { kn: [160, 108], an: [160, 137], toe: [148, 141] }, L: { kn: [156, 108], an: [156, 137], toe: [144, 141] }, hi: { Lt: 1, lt: 1 } }) + arrow([138, 60], [138, 82]) },
  ] },
  bear_crawl: { tag: 'Gainage', frames: [
    { shadow: [110, 64], body: person({ head: [40, 92], face: [-1, .4], front: [0, 1], sh: [62, 104], hip: [130, 98],
      a: { el: [64, 122], ha: [66, 136] }, A: { el: [60, 122], ha: [60, 136] },
      l: { kn: [130, 124], an: [160, 132], toe: [168, 141] }, L: { kn: [126, 124], an: [156, 132], toe: [164, 141] }, hi: { t: 1 } }) },
    { shadow: [110, 64], body: person({ head: [50, 92], face: [-1, .4], front: [0, 1], sh: [72, 104], hip: [140, 98],
      a: { el: [72, 122], ha: [72, 136] }, A: { el: [82, 121], ha: [88, 136] },
      l: { kn: [124, 120], an: [148, 132], toe: [156, 141] }, L: { kn: [140, 124], an: [170, 132], toe: [178, 141] }, hi: { t: 1 } }) + arrow([120, 66], [86, 66]) },
  ] },
  prone_ytw: { tag: 'Trapèzes inférieurs', frames: [
    { noFloor: 1, body: `<rect x="70" y="30" width="100" height="134" rx="6" fill="#2a5a85" opacity=".45"/><g transform="translate(0,8)">` + person({ top: 1, head: [120, 34], face: [0, -1], front: [1, 0], sh: [120, 54], hip: [120, 102], headFront: 1,
      a: { sh: [107, 52], el: [94, 34], ha: [84, 18] }, A: { sh: [133, 52], el: [146, 34], ha: [156, 18] },
      l: { hip: [113, 102], kn: [111, 128], an: [110, 150], toe: [110, 158] }, L: { hip: [127, 102], kn: [129, 128], an: [130, 150], toe: [130, 158] }, hi: { au: 1, Au: 1 } }) + `</g><text x="200" y="148" font-family="system-ui" font-weight="800" font-size="30" fill="#f5c542">Y</text>` },
    { noFloor: 1, body: `<rect x="70" y="30" width="100" height="134" rx="6" fill="#2a5a85" opacity=".45"/><g transform="translate(0,8)">` + person({ top: 1, head: [120, 34], face: [0, -1], front: [1, 0], sh: [120, 54], hip: [120, 102], headFront: 1,
      a: { sh: [107, 54], el: [86, 54], ha: [66, 54] }, A: { sh: [133, 54], el: [154, 54], ha: [174, 54] },
      l: { hip: [113, 102], kn: [111, 128], an: [110, 150], toe: [110, 158] }, L: { hip: [127, 102], kn: [129, 128], an: [130, 150], toe: [130, 158] }, hi: { au: 1, Au: 1 } }) + `</g><text x="200" y="148" font-family="system-ui" font-weight="800" font-size="30" fill="#f5c542">T</text>` },
  ] },
  chin_tuck: { tag: 'Fléchisseurs du cou', frames: [
    { noFloor: 1, body: `<g transform="translate(-138,-14) scale(2.1)">` + person({ head: [132, 30], face: [1, .1], sh: [116, 54], hip: [114, 96], front: [1, 0],
      a: { el: [118, 76], ha: [124, 94] }, A: { el: [120, 76], ha: [128, 93] }, hi: { neck: 1 } }) + `</g>` },
    { noFloor: 1, body: `<g transform="translate(-138,-14) scale(2.1)">` + person({ head: [122, 28], face: [1, .05], sh: [116, 54], hip: [114, 96], front: [1, 0],
      a: { el: [118, 76], ha: [124, 94] }, A: { el: [120, 76], ha: [128, 93] }, hi: { neck: 1 } }) + `</g>` + arrow([190, 46], [164, 46]) },
  ] },
};
module.exports = { P };
if (require.main === module) {
  const fs = require('fs');
  const NAMES = { test: 'Test (debout / squat)', copenhagen: 'Gainage Copenhague', bird_dog: 'Bird dog', wall_sit: 'Chaise au mur', bear_crawl: 'Marche de l’ours', prone_ytw: 'Y-T-W couché', chin_tuck: 'Chin tuck' };
  const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(P);
  const rows = only.map(k => [k, P[k]]).map(([k, v]) => `<div class="r"><h3>${NAMES[k]}</h3><div class="p">${v.frames.map((fr, i) => `<figure>${scene(fr.body, { ...fr, tag: v.tag })}<figcaption>${i ? 'Arrivée' : 'Départ'}</figcaption></figure>`).join('')}</div></div>`).join('');
  fs.writeFileSync(require('path').join(__dirname, 'planche.html'), `<html><body style="margin:0;background:#061727;color:#f5f9fd;font-family:system-ui;padding:12px;display:grid;grid-template-columns:1fr 1fr;gap:14px;width:900px">
  <style>.p{display:grid;grid-template-columns:1fr 1fr;gap:6px} svg{width:100%;border-radius:10px;display:block} figure{margin:0;position:relative} figcaption{position:absolute;left:6px;bottom:6px;font-size:11px;background:rgba(0,0,0,.55);padding:1px 6px;border-radius:6px} h3{margin:4px 0;font-size:15px}</style>${rows}</body></html>`);
}
