// Pictogrammes v3 : silhouette anatomique monochrome (muscles galbés), muscle travaillé en rouge.
const K = { body: '#e4edf5', far: '#9db2c6', line: '#0b2238', hi: '#ff4567', hiFar: '#c23a55', arrow: '#f5c542' };
const f1 = n => +n.toFixed(1);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = v => Math.hypot(v[0], v[1]) || 1;
const norm = v => { const l = len(v); return [v[0] / l, v[1] / l]; };
const perp = v => [-v[1], v[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// Courbe fermée lissée (Catmull-Rom → Bézier)
function smooth(pts) {
  const n = pts.length; let d = `M${pts[0].map(f1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1.map(f1)} ${c2.map(f1)} ${p2.map(f1)}`;
  }
  return d + 'Z';
}
// Segment : profil [[t, largeur côté avant, largeur côté arrière], ...], avant = vecteur indicatif.
function seg(a, b, prof, front, fill) {
  const u = norm(sub(b, a)); let n = perp(u);
  if (front && dot(n, front) < 0) n = [-n[0], -n[1]];
  const L = len(sub(b, a));
  const F = prof.map(([t, wf]) => add(add(a, u, t * L), n, wf));
  const B = prof.map(([t, , wb]) => add(add(a, u, t * L), n, -wb)).reverse();
  return [{ d: smooth([...F, ...B]), fill }];
}
const PROF = {
  thigh: [[-.08, 7, 8], [.12, 9.6, 10], [.38, 9.4, 8.6], [.7, 7.4, 6.4], [.95, 5.6, 5.4], [1.06, 4.5, 4.5]],
  shin: [[-.06, 4.6, 4.8], [.1, 5, 5.8], [.3, 4.6, 6.6], [.55, 3.8, 4.6], [.85, 3, 3.1], [1.04, 2.6, 2.6]],
  uarm: [[-.08, 5.8, 5.8], [.12, 6.4, 6.4], [.45, 5.6, 5.4], [.8, 4.2, 4.2], [1.06, 3.6, 3.6]],
  farm: [[-.05, 3.8, 3.8], [.2, 4.6, 4.4], [.6, 3.4, 3.2], [1.02, 2.4, 2.4]],
  foot: [[0, 3.2, 3], [.25, 3.8, 3.4], [.65, 2.8, 3.2], [.92, 2.2, 2.6], [1, 1.6, 1.8]],
  hand: [[0, 2.6, 2.6], [.4, 3.2, 3.2], [.8, 2.6, 2.6], [1, 1.4, 1.4]],
  neck: [[0, 4.4, 4.8], [.5, 3.8, 4.2], [1, 3.8, 4]],
};
function leg(hip, kn, an, toe, front, fill, hiT, hiS, hiFill) {
  const thF = dot(perp(norm(sub(kn, hip))), sub(an, kn)) > 1 ? [-perp(norm(sub(kn, hip)))[0], -perp(norm(sub(kn, hip)))[1]] : (dot(perp(norm(sub(kn, hip))), sub(an, kn)) < -1 ? perp(norm(sub(kn, hip))) : front);
  const shF = dot(perp(norm(sub(an, kn))), sub(hip, kn)) > 1 ? [-perp(norm(sub(an, kn)))[0], -perp(norm(sub(an, kn)))[1]] : (dot(perp(norm(sub(an, kn))), sub(hip, kn)) < -1 ? perp(norm(sub(an, kn))) : front);
  const fd = norm(sub(toe, an)), heel = add(an, fd, -4);
  const sole = perp(fd); const soleOut = dot(sole, sub(an, kn)) > 0 ? sole : [-sole[0], -sole[1]];
  return [...seg(heel, toe, PROF.foot, [-soleOut[0], -soleOut[1]], fill), ...seg(kn, an, PROF.shin, shF, hiS ? hiFill : fill), ...seg(hip, kn, PROF.thigh, thF, hiT ? hiFill : fill)];
}
function arm(sh, el, ha, fill, hiU, hiF, hiFill) {
  const d = norm(sub(ha, el));
  return [...seg(el, ha, PROF.farm, null, hiF ? hiFill : fill), ...seg(ha, add(ha, d, 8), PROF.hand, null, fill), ...seg(sh, el, PROF.uarm, null, hiU ? hiFill : fill)];
}
// Buste : de la hanche à l'épaule, avant = côté ventre.
const TORSO = [[-.12, 8, 9], [.04, 9.4, 12.6], [.2, 9.6, 12], [.4, 9.2, 8], [.6, 10.6, 8.8], [.78, 12.4, 10.6], [.92, 10.4, 11], [1.04, 6.4, 8.2], [1.1, 4.6, 5.4]];
const TORSO_TOP = [[-.1, 8, 8], [.1, 10, 10], [.4, 9.6, 9.6], [.75, 13.5, 13.5], [.95, 14, 14], [1.08, 9, 9]];
function head(c, face, neckBase, fill, hiNeck, hiFill, top) {
  if (top) { const pts = []; for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * Math.PI; pts.push([c[0] + 9 * Math.cos(t), c[1] + 10.5 * Math.sin(t)]); } return [{ d: smooth(pts), fill }]; }
  const up = norm(sub(c, neckBase)); let fd = perp(up); if (dot(fd, face) < 0) fd = [-fd[0], -fd[1]];
  const parts = seg(neckBase, add(c, up, -4), PROF.neck, fd, hiNeck ? hiFill : fill);
  const chin = add(add(c, fd, 5.5), up, -6.5), nose = add(add(c, fd, 9.6), up, -.5), brow = add(add(c, fd, 8.4), up, 2.6);
  const H = [[-9.6, 0], [-8.4, 5.8], [-4.5, 9.8], [1.5, 10.6], [6.4, 8], [8.6, 3.6], [8.9, 1.2], [10.8, -1.6], [9, -3.4], [9.2, -5.6], [7.4, -8.8], [3.2, -10.2], [-1.6, -7.6], [-6.8, -5.4]];
  parts.push({ d: smooth(H.map(([x, y]) => add(add(c, fd, x), up, y))), fill });
  return parts;
}
// Rendu d'un groupe : contour unique autour de la silhouette, puis remplissage.
const group = (parts, w = 2.4) => `<g stroke="${K.line}" stroke-width="${w}" stroke-linejoin="round">${parts.map(p => `<path d="${p.d}" fill="${K.line}"/>`).join('')}</g><g>${parts.map(p => `<path d="${p.d}" fill="${p.fill}"/>`).join('')}</g>`;
function person(f) {
  const hi = f.hi || {}, front = f.front || f.face;
  const far = [], near = [];
  const fc = f.top ? K.body : K.far, fh = f.top ? K.hi : K.hiFar;
  if (f.a) far.push(...arm(f.a.sh || f.sh, f.a.el, f.a.ha, fc, hi.au, hi.af, fh));
  if (f.l) far.push(...leg(f.l.hip || f.hip, f.l.kn, f.l.an, f.l.toe, front, fc, hi.lt, hi.ls, fh));
  const tB = f.top ? TORSO_TOP : TORSO;
  const neckBase = lerp(f.hip, f.sh, 1.06);
  const H = head(f.head, f.face || [1, 0], neckBase, K.body, hi.neck, K.hi, f.top);
  if (!f.headFront) near.push(...H);
  near.push(...seg(f.hip, f.sh, tB, front, hi.t ? K.hi : K.body));
  if (f.headFront) near.push(...H);
  const nearLimbs = [];
  if (f.L) nearLimbs.push(...leg(f.L.hip || f.hip, f.L.kn, f.L.an, f.L.toe, front, K.body, hi.Lt, hi.Ls, K.hi));
  const nearArm = f.A ? arm(f.A.sh || f.sh, f.A.el, f.A.ha, K.body, hi.Au, hi.Af, K.hi) : [];
  return group(far) + group(near) + group(nearLimbs, 1.8) + group(nearArm, 1.8);
}
const defs = `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16395c"/><stop offset="1" stop-color="#0c2640"/></linearGradient>
<filter id="sh" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>`;
const scene = (body, o = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160">${defs}<rect width="240" height="160" fill="url(#bg)"/>` +
  (o.noFloor ? '' : `<rect x="0" y="146" width="240" height="14" fill="#1d4468"/><rect x="0" y="146" width="240" height="1.2" fill="#53a7de" opacity=".45"/>`) +
  (o.shadow ? `<ellipse cx="${o.shadow[0]}" cy="147" rx="${o.shadow[1]}" ry="3.5" fill="#000" opacity=".35" filter="url(#sh)"/>` : '') +
  body + (o.tag ? `<g><rect x="8" y="8" rx="8" width="${o.tag.length * 6.1 + 18}" height="18" fill="#061727" opacity=".7"/><circle cx="17" cy="17" r="3.5" fill="${K.hi}"/><text x="25" y="21.2" font-family="system-ui,Segoe UI,sans-serif" font-size="11" font-weight="600" fill="#f5f9fd">${o.tag}</text></g>` : '') + `</svg>`;
const arrow = (a, b) => { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), h = 7;
  const p1 = [b[0] - h * Math.cos(ang - 0.55), b[1] - h * Math.sin(ang - 0.55)], p2 = [b[0] - h * Math.cos(ang + 0.55), b[1] - h * Math.sin(ang + 0.55)];
  const d = `M${a.map(f1)} L${b.map(f1)} M${p1.map(f1)} L${b.map(f1)} L${p2.map(f1)}`;
  return `<path d="${d}" stroke="#061727" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="${d}" stroke="${K.arrow}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; };
const bench = (x, w, top) => `<g fill="#5f7f9c"><rect x="${x + 6}" y="${top + 7}" width="5" height="${146 - top - 7}"/><rect x="${x + w - 11}" y="${top + 7}" width="5" height="${146 - top - 7}"/></g><rect x="${x}" y="${top}" width="${w}" height="9" rx="3" fill="#3d5b78"/>`;
const wall = x => `<rect x="${x}" y="0" width="${240 - x}" height="146" fill="#22496e"/><rect x="${x}" y="0" width="2" height="146" fill="#53a7de" opacity=".5"/>`;
module.exports = { person, scene, arrow, bench, wall, K };
