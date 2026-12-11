// Génère les images d'identité Agôn : img/icon.svg, img/emblem.svg, img/intro.svg.
// node tools/icone/gen.js   puis   node tools/icone/export.js (PNG, nécessite Playwright)
const fs = require('fs'), path = require('path');
const { emblem, defs } = require('./emblem.js');
const out = p => path.join(__dirname, '../../', p);

// Icône carrée (fond bleu nuit) ; les plateformes arrondissent les coins elles-mêmes.
// scale < 1 garde l'emblème dans la zone sûre des icônes « maskable » d'Android.
const icon = (scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${defs()}
<radialGradient id="agBg" cx="50%" cy="38%" r="72%"><stop offset="0" stop-color="#11406b"/><stop offset=".6" stop-color="#0a2844"/><stop offset="1" stop-color="#061727"/></radialGradient></defs>
<rect width="512" height="512" fill="url(#agBg)"/>
<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${emblem()}</g></svg>`;

// Emblème seul, fond transparent (écran de lancement).
const emblemSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 60 432 400"><defs>${defs()}</defs>${emblem()}</svg>`;

// Bandeau de l'écran d'accueil et de la connexion (760 × 520, affiché sur toute sa hauteur, côtés rognés sur téléphone) : ciel de nuit, rayons dorés, colonnes de temple, frise grecque, emblème.
function intro() {
  const W = 760, H = 520, cx = 380, cy = 262;
  let rays = '';
  for (let i = 0; i < 24; i++) {
    const a = i * 15 * Math.PI / 180, b = (i * 15 + 6) * Math.PI / 180, R = 520;
    rays += `<polygon points="${cx},${cy} ${(cx + R * Math.cos(a)).toFixed(1)},${(cy + R * Math.sin(a)).toFixed(1)} ${(cx + R * Math.cos(b)).toFixed(1)},${(cy + R * Math.sin(b)).toFixed(1)}"/>`;
  }
  // Colonne dorique simplifiée : chapiteau, fût cannelé, base.
  const column = (x, y, w, h) => {
    let g = `<rect x="${x - w * .62}" y="${y}" width="${w * 1.24}" height="${w * .22}"/><rect x="${x - w * .5}" y="${y + w * .22}" width="${w}" height="${w * .14}"/>
      <polygon points="${x - w * .5},${y + w * .36} ${x + w * .5},${y + w * .36} ${x + w * .44},${y + h} ${x - w * .44},${y + h}"/>`;
    return g;
  };
  let cols = '';
  [20, 90, 160, 230, 300, 460, 530, 600, 670, 740].forEach(x => { cols += column(x, cy + 20, 34, 300); });
  // Frise grecque (méandre) en bande horizontale.
  const u = 6, motif = (x, y) => `M${x},${y + 4 * u} L${x},${y} L${x + 3 * u},${y} L${x + 3 * u},${y + 3 * u} L${x + u},${y + 3 * u} L${x + u},${y + u} L${x + 2 * u},${y + u} L${x + 2 * u},${y + 2 * u}`;
  let fr = '';
  for (let x = -2; x < W; x += 4 * u) fr += motif(x, cy + 6) + ' ';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${defs()}
<radialGradient id="agSky" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#1a5285"/><stop offset=".5" stop-color="#0b2d4d"/><stop offset="1" stop-color="#061727"/></radialGradient>
<radialGradient id="agGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f5c542" stop-opacity=".38"/><stop offset="1" stop-color="#f5c542" stop-opacity="0"/></radialGradient>
<radialGradient id="agFade" cx="${cx}" cy="${cy}" r="300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="agRayMask"><rect width="${W}" height="${H}" fill="url(#agFade)"/></mask>
<linearGradient id="agCol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b6aa3" stop-opacity=".4"/><stop offset="1" stop-color="#2b6aa3" stop-opacity="0"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#agSky)"/>
<g fill="#f5c542" opacity=".09" mask="url(#agRayMask)">${rays}</g>
<g fill="url(#agCol)">${cols}</g>
<g opacity=".35"><path d="${fr}" fill="none" stroke="#f5c542" stroke-width="2.4"/></g>
<circle cx="${cx}" cy="${cy}" r="230" fill="url(#agGlow)"/>
<g transform="translate(${cx} ${cy}) scale(.8) translate(-256 -256)">${emblem()}</g></svg>`;
}

fs.writeFileSync(out('img/icon.svg'), icon());
fs.writeFileSync(out('img/icon-maskable.svg'), icon(.78));
fs.writeFileSync(out('img/emblem.svg'), emblemSvg);
fs.writeFileSync(out('img/intro.svg'), intro());
console.log('ok');
