// Emblème Agôn : couronne de laurier (prix des vainqueurs des jeux grecs) autour d'un Alpha.
// Coordonnées dans un carré 512 × 512. Utilisé par l'icône, l'écran de lancement et l'écran d'accueil.
const f = n => +n.toFixed(1);
const GOLD = ['#ffe9a8', '#f5c542', '#c98f12'];

// Feuille de laurier pointue, base à l'origine, pointe vers le haut (longueur L).
const leaf = L => `M0,0 C${f(L * .34)},${f(-L * .28)} ${f(L * .3)},${f(-L * .78)} 0,${f(-L)} C${f(-L * .3)},${f(-L * .78)} ${f(-L * .34)},${f(-L * .28)} 0,0 Z`;

// Une branche le long d'un arc (angles en degrés, 90 = bas), feuilles par paires, plus petites vers la pointe.
function branch(cx, cy, r, a0, a1, n, L, sgn) {
  const P = a => [cx + sgn * r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const stem = [];
  for (let i = 0; i <= 48; i++) stem.push(P(a0 + (a1 - a0) * i / 48));
  let g = `<path d="M${stem.map(p => p.map(f).join(',')).join(' L')}" fill="none" stroke="url(#agGold)" stroke-width="${f(L * .16)}" stroke-linecap="round"/>`;
  for (let i = 0; i < n; i++) {
    const t = (i + .55) / n, a = a0 + (a1 - a0) * t, [x, y] = P(a);
    // direction de la tige (vers la pointe) en degrés écran
    const [x2, y2] = P(a + (a1 - a0) * .01), dir = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI;
    const s = L * (1 - .42 * t);
    [-1, 1].forEach(k => {
      const rot = dir + 90 + k * 42;
      g += `<path d="${leaf(s)}" fill="url(#agGold)" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"/>`;
    });
  }
  // feuille terminale dans l'axe
  const [xe, ye] = P(a1), [xb, yb] = P(a1 - (a1 - a0) * .01), de = Math.atan2(ye - yb, xe - xb) * 180 / Math.PI;
  g += `<path d="${leaf(L * .62)}" fill="url(#agGold)" transform="translate(${f(xe)} ${f(ye)}) rotate(${f(de + 90)})"/>`;
  return g;
}

function defs() {
  return `<linearGradient id="agGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GOLD[0]}"/><stop offset=".45" stop-color="${GOLD[1]}"/><stop offset="1" stop-color="${GOLD[2]}"/></linearGradient>`;
}

// Alpha : deux jambages pleins (polygones) et une barre rouge.
function alpha(cx, top, h, w, t) {
  const base = top + h, half = w / 2;
  const legL = `${f(cx - half)},${base} ${f(cx - half + t)},${base} ${cx},${f(top + t * 1.15)} ${cx},${top}`;
  const legR = `${f(cx + half)},${base} ${f(cx + half - t)},${base} ${cx},${f(top + t * 1.15)} ${cx},${top}`;
  // sommet légèrement aplati
  const apex = `${f(cx - t * .5)},${f(top + 2)} ${f(cx + t * .5)},${f(top + 2)} ${f(cx + half)},${base} ${f(cx + half - t)},${base} ${cx},${f(top + t * 1.15)} ${f(cx - half + t)},${base} ${f(cx - half)},${base}`;
  const by = top + h * .62, bh = t * .62, k = (by - top) / h;
  return `<polygon points="${apex}" fill="#ffffff"/>
    <rect x="${f(cx - half * k - t * .15)}" y="${f(by)}" width="${f(2 * half * k + t * .3)}" height="${f(bh)}" fill="#dd0747"/>`;
}

// Emblème complet, centré en (256, 256) dans 512.
function emblem() {
  return branch(256, 262, 176, 112, 205, 8, 50, -1) + branch(256, 262, 176, 112, 205, 8, 50, 1) + alpha(256, 140, 222, 206, 50);
}

module.exports = { emblem, defs };
