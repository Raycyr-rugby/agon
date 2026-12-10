const { person, scene, arrow, bench, wall, K } = require('./gen3.js');
const { P: P0 } = require('./poses3.js');
const LINE = K.line, EQ = '#53a7de', EQD = '#3b86bb';
const wallL = x => `<rect x="-20" y="-20" width="${x + 20}" height="166" fill="#22496e"/><rect x="${x - 2}" y="-20" width="2" height="166" fill="#53a7de" opacity=".5"/>`;
const Fz = b => `<g transform="translate(12,14) scale(.9)">${b}</g>`;
const band = (a, b) => `<path d="M${a} L${b}" stroke="${LINE}" stroke-width="4.5" stroke-linecap="round"/><path d="M${a} L${b}" stroke="#f5c542" stroke-width="2.4" stroke-linecap="round"/>`;
const post = x => `<rect x="${x - 4}" y="20" width="8" height="126" rx="2" fill="#5f7f9c" stroke="${LINE}" stroke-width="1.2"/>`;
const ball = (c, r) => `<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="${EQ}" stroke="${LINE}" stroke-width="1.4"/><path d="M${c[0] - r * .7},${c[1] - r * .3} Q${c[0]},${c[1] + r * .4} ${c[0] + r * .7},${c[1] - r * .3}" fill="none" stroke="${LINE}" stroke-width=".9" opacity=".6"/>`;
const kbInv = (c) => `<g stroke="${LINE}" stroke-width="1.3"><circle cx="${c[0]}" cy="${c[1]}" r="8.5" fill="${EQD}"/><path d="M${c[0] - 5},${c[1] + 7} L${c[0] - 4},${c[1] + 15} L${c[0] + 4},${c[1] + 15} L${c[0] + 5},${c[1] + 7}" fill="none" stroke-width="3"/></g>`;
const plate = (c, r) => `<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="${EQD}" stroke="${LINE}" stroke-width="1.4"/><circle cx="${c[0]}" cy="${c[1]}" r="${r * .25}" fill="${LINE}"/>`;
const bar = (a, b) => `<path d="M${a} L${b}" stroke="${LINE}" stroke-width="5.5" stroke-linecap="round"/><path d="M${a} L${b}" stroke="#a9bccd" stroke-width="3" stroke-linecap="round"/>`;
const txt = () => "";
const hold = (c) => `<g fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round" opacity=".9"><path d="M${c[0] - 6},${c[1] - 9} q-4,9 0,18"/><path d="M${c[0] + 6},${c[1] - 9} q4,9 0,18"/></g>`;
const scap = c => `<ellipse cx="${c[0]}" cy="${c[1]}" rx="6" ry="9" fill="${K.hi}" stroke="${LINE}" stroke-width="1"/>`;
// Debout face à l'observateur (vue de face)
const front = (o = {}) => Object.assign({ top: 1, head: [120, 20], face: [0, -1], front: [1, 0], sh: [120, 42], hip: [120, 80], headFront: 1,
  l: { hip: [113, 80], kn: [112, 108], an: [111, 134], toe: [109, 143] }, L: { hip: [127, 80], kn: [128, 108], an: [129, 134], toe: [131, 143] } }, o);
const supine = (o = {}) => Object.assign({ head: [36, 128], face: [0, -1], front: [0, -1], sh: [58, 134], hip: [120, 136] }, o);

const P = {
  copenhagen: P0.copenhagen, bird_dog: P0.bird_dog, wall_sit: P0.wall_sit, bear_crawl: P0.bear_crawl, prone_ytw: P0.prone_ytw, chin_tuck: P0.chin_tuck,
  mobilite_hanches: { tag: 'Hanches', frames: [
    { shadow: [120, 40], body: person({ head: [118, 74], face: [-1, 0], front: [-1, 0], sh: [120, 96], hip: [124, 134],
      a: { el: [134, 116], ha: [140, 136] }, A: { el: [108, 116], ha: [102, 136] },
      l: { kn: [146, 136], an: [172, 136], toe: [178, 130] }, L: { kn: [92, 134], an: [84, 140], toe: [72, 140] } }) },
    { shadow: [110, 46], body: person({ head: [80, 94], face: [-1, .5], front: [-1, 0], sh: [98, 106], hip: [124, 134],
      a: { el: [86, 124], ha: [80, 138] }, A: { el: [80, 122], ha: [72, 138] },
      l: { kn: [146, 136], an: [172, 136], toe: [178, 130] }, L: { kn: [92, 134], an: [84, 140], toe: [72, 140] }, hi: { lt: 1, t: 0 } }) + arrow([120, 76], [96, 88]) },
  ] },
  mobilite_thoracique: { tag: 'Dos (rotation)', frames: [
    { shadow: [110, 70], body: person({ head: [40, 124], face: [0, -1], front: [0, 1], sh: [62, 128], hip: [126, 132],
      a: { el: [80, 136], ha: [98, 138] }, A: { el: [80, 120], ha: [98, 116] },
      l: { kn: [160, 122], an: [176, 140], toe: [186, 140] }, L: { kn: [158, 118], an: [174, 136], toe: [184, 136] } }) },
    { shadow: [110, 70], body: person({ head: [40, 124], face: [-.5, -1], front: [0, 1], sh: [62, 128], hip: [126, 132],
      a: { el: [80, 136], ha: [98, 138] }, A: { el: [56, 104], ha: [40, 86] },
      l: { kn: [160, 122], an: [176, 140], toe: [186, 140] }, L: { kn: [158, 118], an: [174, 136], toe: [184, 136] }, hi: { Au: 1, t: 1 } }) + arrow([100, 94], [70, 84]) },
  ] },
  trap_bar_jump: { tag: 'Explosivité des jambes', frames: [
    { shadow: [120, 34], body: plate([136, 124], 22) + person({ head: [104, 44], face: [-1, .2], front: [-1, 0], sh: [112, 64], hip: [146, 92],
      a: { el: [124, 92], ha: [132, 118] }, A: { el: [122, 92], ha: [130, 118] },
      l: { kn: [114, 104], an: [128, 136], toe: [116, 141] }, L: { kn: [110, 106], an: [124, 136], toe: [112, 141] } }) + bar([116, 118], [150, 118]) },
    { shadow: [124, 22], body: `<g transform="translate(0,14)">` + plate([128, 76], 22) + person({ head: [116, 10], face: [-1, 0], front: [-1, 0], sh: [120, 30], hip: [126, 68],
      a: { el: [126, 50], ha: [128, 70] }, A: { el: [124, 50], ha: [126, 70] },
      l: { kn: [128, 98], an: [132, 120], toe: [124, 128] }, L: { kn: [126, 98], an: [130, 120], toe: [122, 128] }, hi: { Lt: 1, Ls: 1, lt: 1, ls: 1 } }) + bar([112, 70], [146, 70]) + `</g>` + arrow([176, 118], [176, 82]) },
  ] },
  copenhagen_court: { tag: 'Adducteurs', frames: [
    { shadow: [100, 60], body: bench(150, 60, 98) + person({ head: [38, 120], face: [-.3, -1], front: [0, -1], sh: [58, 130], hip: [120, 136],
      a: { el: [58, 141], ha: [74, 142] }, A: { el: [80, 126], ha: [98, 132] },
      l: { kn: [150, 140], an: [178, 140], toe: [180, 130] }, L: { kn: [168, 96], an: [196, 94], toe: [204, 88] }, hi: { Lt: 1 } }) },
    { shadow: [100, 54], body: bench(150, 60, 98) + person({ head: [40, 102], face: [-.3, -1], front: [0, -1], sh: [60, 112], hip: [122, 104],
      a: { el: [60, 141], ha: [76, 142] }, A: { el: [84, 102], ha: [104, 100] },
      l: { kn: [156, 112], an: [182, 120], toe: [184, 110] }, L: { kn: [168, 96], an: [196, 94], toe: [204, 88] }, hi: { Lt: 1 } }) + arrow([122, 134], [122, 120]) },
  ] },
  adductor_squeeze: { tag: 'Adducteurs', frames: [
    { shadow: [110, 70], body: ball([150, 101], 8) + person(supine({ a: { el: [78, 140], ha: [96, 141] }, A: { el: [80, 138], ha: [100, 139] },
      l: { kn: [152, 106], an: [170, 138], toe: [182, 138] }, L: { kn: [150, 110], an: [168, 138], toe: [180, 138] } })) },
    { shadow: [110, 70], body: ball([150, 101], 7) + person(supine({ a: { el: [78, 140], ha: [96, 141] }, A: { el: [80, 138], ha: [100, 139] },
      l: { kn: [152, 106], an: [170, 138], toe: [182, 138] }, L: { kn: [150, 110], an: [168, 138], toe: [180, 138] }, hi: { Lt: 1 } })) + hold([150, 104]) + txt(232, 22, '5-10 s') },
  ] },
  tib_raise: { tag: 'Tibial antérieur', frames: [
    { shadow: [180, 30], body: wall(208) + person({ head: [198, 20], face: [-1, 0], front: [-1, 0], sh: [200, 42], hip: [194, 80], headFront: 1,
      a: { el: [202, 62], ha: [198, 82] }, A: { el: [198, 62], ha: [192, 82] },
      l: { kn: [184, 108], an: [172, 136], toe: [160, 141] }, L: { kn: [182, 108], an: [170, 136], toe: [158, 141] } }) },
    { shadow: [180, 30], body: wall(208) + person({ head: [198, 20], face: [-1, 0], front: [-1, 0], sh: [200, 42], hip: [194, 80], headFront: 1,
      a: { el: [202, 62], ha: [198, 82] }, A: { el: [198, 62], ha: [192, 82] },
      l: { kn: [184, 108], an: [172, 136], toe: [162, 128] }, L: { kn: [182, 108], an: [170, 136], toe: [160, 128] }, hi: { Ls: 1, ls: 1 } }) + arrow([150, 138], [150, 120]) },
  ] },
  landmine_press: { tag: 'Épaule et pectoraux', frames: [
    { shadow: [120, 50], body: bar([226, 144], [108, 64]) + plate([112, 68], 9) + person({ head: [116, 46], face: [-1, 0], front: [-1, 0], sh: [120, 66], hip: [124, 104],
      a: { el: [126, 88], ha: [128, 106] }, A: { el: [126, 86], ha: [112, 68] },
      l: { kn: [130, 138], an: [158, 140], toe: [166, 134] }, L: { kn: [92, 106], an: [92, 136], toe: [80, 141] } }) },
    { shadow: [120, 50], body: bar([226, 144], [80, 34]) + plate([84, 38], 9) + person({ head: [114, 46], face: [-1, 0], front: [-1, 0], sh: [120, 66], hip: [124, 104],
      a: { el: [126, 88], ha: [128, 106] }, A: { el: [102, 54], ha: [84, 40] },
      l: { kn: [130, 138], an: [158, 140], toe: [166, 134] }, L: { kn: [92, 106], an: [92, 136], toe: [80, 141] }, hi: { Au: 1, Af: 1 } }) + arrow([70, 78], [56, 56]) },
  ] },
  pushup_plus: { tag: 'Dentelé antérieur', frames: [
    { shadow: [120, 70], body: person({ head: [44, 98], face: [-1, .4], front: [0, 1], sh: [64, 104], hip: [126, 117],
      a: { el: [64, 120], ha: [64, 136] }, A: { el: [62, 120], ha: [62, 136] },
      l: { kn: [160, 126], an: [188, 132], toe: [194, 141] }, L: { kn: [158, 126], an: [186, 132], toe: [192, 141] } }) },
    { shadow: [120, 70], body: person({ head: [44, 94], face: [-1, .4], front: [0, 1], sh: [64, 99], hip: [126, 115],
      a: { el: [64, 118], ha: [64, 136] }, A: { el: [62, 118], ha: [62, 136] },
      l: { kn: [160, 126], an: [188, 132], toe: [194, 141] }, L: { kn: [158, 126], an: [186, 132], toe: [192, 141] } }) + scap([80, 100]) + arrow([82, 86], [82, 70]) },
  ] },
  band_row: { tag: 'Haut du dos', frames: [
    { shadow: [124, 26], body: post(22) + band([26, 58], [76, 60]) + person({ head: [116, 20], face: [-1, 0], front: [-1, 0], sh: [120, 42], hip: [124, 80],
      a: { el: [100, 56], ha: [80, 60] }, A: { el: [98, 54], ha: [76, 60] },
      l: { kn: [126, 108], an: [134, 136], toe: [122, 141] }, L: { kn: [118, 108], an: [114, 136], toe: [102, 141] } }) },
    { shadow: [124, 26], body: post(22) + band([26, 58], [110, 58]) + person({ head: [116, 20], face: [-1, 0], front: [-1, 0], sh: [120, 42], hip: [124, 80],
      a: { el: [138, 60], ha: [114, 58] }, A: { el: [136, 58], ha: [110, 58] },
      l: { kn: [126, 108], an: [134, 136], toe: [122, 141] }, L: { kn: [118, 108], an: [114, 136], toe: [102, 141] }, hi: { Au: 1 } }) + scap([128, 52]) + arrow([170, 40], [194, 40]) },
  ] },
  dnf_lift: { tag: 'Fléchisseurs profonds du cou', frames: [
    { body: `<g transform="translate(-30,-150) scale(2)">` + person(supine({ a: { el: [80, 140], ha: [100, 141] }, A: { el: [82, 138], ha: [102, 139] } })) + `</g>` },
    { body: `<g transform="translate(-30,-150) scale(2)">` + person(supine({ head: [37, 124], face: [.25, -1], a: { el: [80, 140], ha: [100, 141] }, A: { el: [82, 138], ha: [102, 139] }, hi: { neck: 1 } })) + `</g>` + arrow([44, 62], [44, 44]) + txt(232, 22, 'tenir 10 s') },
  ] },
  er_iso_wall: { tag: 'Coiffe des rotateurs', frames: [
    { fz: 1, body: (wallL(78) + person(front({ a: { sh: [107, 44], el: [102, 66], ha: [84, 70] }, A: { sh: [133, 44], el: [138, 64], ha: [140, 84] } }))) },
    { body: wallL(78) + person(front({ a: { sh: [107, 44], el: [102, 66], ha: [82, 66] }, A: { sh: [133, 44], el: [138, 64], ha: [140, 84] }, hi: { au: 1 } })) + arrow([98, 52], [84, 52]) + txt(232, 22, 'pousser sans bouger') },
  ] },
  abd_iso_wall: { tag: 'Deltoïde', frames: [
    { fz: 1, body: (wallL(96) + person(front({ a: { sh: [107, 44], el: [102, 64], ha: [102, 84] }, A: { sh: [133, 44], el: [138, 64], ha: [140, 84] } }))) },
    { body: wallL(96) + person(front({ a: { sh: [107, 44], el: [100, 64], ha: [102, 84] }, A: { sh: [133, 44], el: [138, 64], ha: [140, 84] }, hi: { au: 1 } })) + arrow([116, 62], [104, 62]) + txt(232, 22, 'pousser le coude') },
  ] },
  scap_setting: { tag: 'Omoplates', frames: [
    { shadow: [124, 24], body: person({ head: [112, 22], face: [-1, .1], front: [-1, 0], sh: [116, 44], hip: [124, 80],
      a: { el: [116, 64], ha: [112, 82] }, A: { el: [112, 64], ha: [108, 82] },
      l: { kn: [126, 108], an: [128, 136], toe: [116, 141] }, L: { kn: [122, 108], an: [124, 136], toe: [112, 141] } }) },
    { shadow: [124, 24], body: person({ head: [116, 20], face: [-1, 0], front: [-1, 0], sh: [122, 44], hip: [124, 80],
      a: { el: [124, 64], ha: [122, 82] }, A: { el: [120, 64], ha: [118, 82] },
      l: { kn: [126, 108], an: [128, 136], toe: [116, 141] }, L: { kn: [122, 108], an: [124, 136], toe: [112, 141] } }) + scap([132, 52]) + arrow([150, 36], [148, 56]) },
  ] },
  wall_slide: { tag: 'Dentelé antérieur', frames: [
    { shadow: [116, 26], body: wallL(66) + person({ head: [104, 20], face: [-1, 0], front: [-1, 0], sh: [110, 42], hip: [118, 80],
      a: { el: [72, 50], ha: [72, 28] }, A: { el: [70, 52], ha: [70, 30] },
      l: { kn: [122, 108], an: [128, 136], toe: [116, 141] }, L: { kn: [116, 108], an: [118, 136], toe: [106, 141] } }) },
    { shadow: [116, 26], body: wallL(66) + person({ head: [104, 20], face: [-1, -.2], front: [-1, 0], sh: [110, 42], hip: [118, 80],
      a: { el: [74, 28], ha: [72, 6] }, A: { el: [72, 30], ha: [70, 8] },
      l: { kn: [122, 108], an: [128, 136], toe: [116, 141] }, L: { kn: [116, 108], an: [118, 136], toe: [106, 141] }, hi: { Au: 1 } }) + arrow([52, 60], [52, 30]) },
  ] },
  er_9090_band: { tag: 'Coiffe des rotateurs', frames: [
    { fz: 1, body: (post(26) + band([30, 70], [84, 66]) + person(front({ a: { sh: [107, 44], el: [84, 44], ha: [84, 66] }, A: { sh: [133, 44], el: [138, 64], ha: [140, 84] } }))) },
    { body: post(26) + band([30, 70], [84, 22]) + person(front({ a: { sh: [107, 44], el: [84, 44], ha: [84, 22] }, A: { sh: [133, 44], el: [138, 64], ha: [140, 84] }, hi: { au: 1, af: 1 } })) + arrow([66, 52], [66, 28]) },
  ] },
  er_eccentric: { tag: 'Coiffe des rotateurs', frames: [
    { fz: 1, body: (post(214) + band([210, 68], [84, 66]) + person(front({ a: { sh: [107, 44], el: [102, 66], ha: [84, 66] }, A: { sh: [133, 44], el: [128, 66], ha: [106, 68] } }))) },
    { body: post(214) + band([210, 68], [118, 68]) + person(front({ a: { sh: [107, 44], el: [102, 66], ha: [118, 70] }, A: { sh: [133, 44], el: [138, 64], ha: [140, 84] }, hi: { au: 1, af: 1 } })) + arrow([84, 82], [108, 84]) + txt(232, 22, 'descente 4 s') },
  ] },
  kb_bottoms_up: { tag: 'Stabilité de l’épaule', frames: [
    { shadow: [120, 30], body: person({ head: [116, 20], face: [-1, 0], front: [-1, 0], sh: [120, 42], hip: [124, 80],
      a: { el: [132, 62], ha: [140, 78] }, A: { el: [116, 64], ha: [106, 46] },
      l: { kn: [134, 106], an: [146, 134], toe: [136, 141] }, L: { kn: [108, 106], an: [102, 134], toe: [90, 141] }, hi: { Au: 1 } }) + kbInv([104, 30]) },
    { shadow: [120, 30], body: person({ head: [112, 20], face: [-1, 0], front: [-1, 0], sh: [116, 42], hip: [120, 80],
      a: { el: [110, 62], ha: [102, 78] }, A: { el: [112, 64], ha: [102, 46] },
      l: { kn: [104, 106], an: [98, 134], toe: [86, 141] }, L: { kn: [130, 106], an: [142, 134], toe: [132, 141] }, hi: { Au: 1 } }) + kbInv([100, 30]) + arrow([60, 100], [36, 100]) },
  ] },
  ball_wall: { tag: 'Stabilité de l’épaule', frames: [
    { shadow: [120, 26], body: wallL(46) + ball([54, 44], 8) + person({ head: [112, 20], face: [-1, 0], front: [-1, 0], sh: [116, 42], hip: [122, 80],
      a: { el: [118, 62], ha: [116, 82] }, A: { el: [90, 44], ha: [66, 44] },
      l: { kn: [124, 108], an: [128, 136], toe: [116, 141] }, L: { kn: [118, 108], an: [118, 136], toe: [106, 141] } }) },
    { shadow: [120, 26], body: wallL(46) + ball([54, 40], 8) + person({ head: [112, 20], face: [-1, 0], front: [-1, 0], sh: [116, 42], hip: [122, 80],
      a: { el: [118, 62], ha: [116, 82] }, A: { el: [90, 42], ha: [66, 40] },
      l: { kn: [124, 108], an: [128, 136], toe: [116, 141] }, L: { kn: [118, 108], an: [118, 136], toe: [106, 141] }, hi: { Au: 1, Af: 1 } }) +
      `<g fill="none" stroke="#f5c542" stroke-width="2" stroke-linecap="round"><path d="M72,26 q6,4 0,8"/><path d="M78,22 q8,8 0,16"/><path d="M72,48 q6,4 0,8"/></g>` + txt(232, 22, '20-30 s rapide') },
  ] },
  pool: { tag: 'Récupération active', frames: [
    { noFloor: 1, body: `<rect x="0" y="70" width="240" height="90" fill="#1f6fb2" opacity=".55"/>` + person({ head: [52, 74], face: [-1, .6], front: [0, 1], sh: [72, 80], hip: [134, 84],
      a: { el: [96, 94], ha: [116, 100] }, A: { el: [46, 70], ha: [22, 72] },
      l: { kn: [164, 80], an: [194, 80], toe: [204, 84] }, L: { kn: [164, 90], an: [194, 94], toe: [204, 100] } }) + `<path d="M0,70 q15,-5 30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0" fill="none" stroke="#8fd0ff" stroke-width="2" opacity=".8"/>` },
    { noFloor: 1, body: `<rect x="0" y="70" width="240" height="90" fill="#1f6fb2" opacity=".55"/>` + person({ head: [52, 74], face: [-1, .6], front: [0, 1], sh: [72, 80], hip: [134, 84],
      a: { el: [48, 72], ha: [24, 74] }, A: { el: [92, 60], ha: [70, 54] },
      l: { kn: [164, 90], an: [194, 94], toe: [204, 100] }, L: { kn: [164, 80], an: [194, 80], toe: [204, 84] } }) + `<path d="M0,70 q15,-5 30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0 t30,0" fill="none" stroke="#8fd0ff" stroke-width="2" opacity=".8"/>` + txt(232, 22, '20-30 min facile') },
  ] },
  breathing: { tag: 'Respiration ventrale', frames: [
    { shadow: [110, 70], body: person(supine({ a: { el: [80, 140], ha: [96, 141] }, A: { el: [82, 118], ha: [100, 124] },
      l: { kn: [152, 108], an: [170, 138], toe: [182, 138] }, L: { kn: [150, 112], an: [168, 138], toe: [180, 138] }, hi: { t: 1 } })) + arrow([106, 112], [106, 96]) + txt(232, 22, 'inspirer 4 s') },
    { shadow: [110, 70], body: person(supine({ a: { el: [80, 140], ha: [96, 141] }, A: { el: [82, 120], ha: [100, 127] },
      l: { kn: [152, 108], an: [170, 138], toe: [182, 138] }, L: { kn: [150, 112], an: [168, 138], toe: [180, 138] } })) + arrow([106, 98], [106, 114]) + txt(232, 22, 'expirer 6-8 s') },
  ] },
  spanish_squat: { tag: 'Quadriceps (genou)', frames: [
    { shadow: [130, 26], body: post(214) + band([210, 104], [130, 106]) + person({ head: [122, 20], face: [-1, 0], front: [-1, 0], sh: [126, 42], hip: [130, 80],
      a: { el: [130, 62], ha: [128, 82] }, A: { el: [126, 62], ha: [122, 82] },
      l: { kn: [132, 108], an: [132, 136], toe: [120, 141] }, L: { kn: [128, 108], an: [128, 136], toe: [116, 141] } }) },
    { shadow: [140, 34], body: post(214) + band([210, 104], [130, 106]) + person({ head: [124, 46], face: [-1, .1], front: [-1, 0], sh: [136, 66], hip: [162, 100],
      a: { el: [114, 70], ha: [94, 72] }, A: { el: [112, 72], ha: [92, 74] },
      l: { kn: [132, 106], an: [132, 136], toe: [120, 141] }, L: { kn: [128, 108], an: [128, 136], toe: [116, 141] }, hi: { Lt: 1, lt: 1 } }) + arrow([180, 70], [196, 84]) + txt(232, 22, 'tenir 45 s') },
  ] },
  mcgill_curlup: { tag: 'Abdominaux', frames: [
    { shadow: [110, 70], body: person(supine({ a: { el: [80, 140], ha: [104, 141] }, A: { el: [82, 140], ha: [106, 140] },
      l: { kn: [150, 112], an: [168, 138], toe: [180, 138] }, L: { kn: [152, 137], an: [182, 137], toe: [188, 128] } })) },
    { shadow: [110, 70], body: person(supine({ head: [40, 120], face: [.2, -1], sh: [60, 128], a: { el: [80, 140], ha: [104, 141] }, A: { el: [82, 140], ha: [106, 140] },
      l: { kn: [150, 112], an: [168, 138], toe: [180, 138] }, L: { kn: [152, 137], an: [182, 137], toe: [188, 128] }, hi: { t: 1 } })) + arrow([40, 104], [40, 92]) + txt(232, 22, 'tenir 10 s') },
  ] },
};
module.exports = { P, scene };
if (require.main === module) {
  const fs = require('fs');
  const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(P);
  const rows = only.map(k => `<div class="r"><h3>${k}</h3><div class="p">${P[k].frames.map((fr, i) => `<figure>${scene(fr.fz ? `<g transform="translate(12,14) scale(.9)">${fr.body}</g>` : fr.body, { ...fr, tag: null })}<figcaption>${i ? 'Arrivée' : 'Départ'}</figcaption></figure>`).join('')}</div></div>`).join('');
  fs.writeFileSync(require('path').join(__dirname, 'planche.html'), `<html><body style="margin:0;background:#061727;color:#f5f9fd;font-family:system-ui;padding:12px;display:grid;grid-template-columns:1fr 1fr;gap:14px;width:900px">
  <style>.p{display:grid;grid-template-columns:1fr 1fr;gap:6px} svg{width:100%;border-radius:10px;display:block} figure{margin:0;position:relative} figcaption{position:absolute;left:6px;bottom:6px;font-size:11px;background:rgba(0,0,0,.55);padding:1px 6px;border-radius:6px} h3{margin:4px 0;font-size:15px}</style>${rows}</body></html>`);
}
