/* Illustrations originales : silhouettes de joueurs de rugby avec traînées de vitesse.
 * Chaque pose = articulations (origine à la hanche, hauteur ≈ 120). Rendu en SVG, sans image externe. */
(function () {
  const POSES = {
    // Ailier lancé, ballon calé sous le bras : personnage principal.
    sprint: { head: [28, -66], neck: [19, -51], arms: [[[32, -30], [44, -40]], [[0, -29], [-22, -34]]], legs: [[[32, -14], [22, 18]], [[-16, 32], [-46, 52]]], ball: [39, -34, -30] },
    // Plongeon pour marquer l'essai.
    dive: { head: [66, -15], neck: [50, -10], arms: [[[70, -4], [94, -2]], [[68, 4], [92, 8]]], legs: [[[-34, -6], [-68, -16]], [[-32, 8], [-66, 4]]], ball: [104, 2, 0] },
    // Saut en touche / réception d'une chandelle.
    catch: { head: [4, -66], neck: [2, -52], arms: [[[-10, -74], [-6, -98]], [[14, -74], [12, -98]]], legs: [[[-12, 34], [-4, 68]], [[16, 24], [6, 56]]], ball: [3, -108, 90] },
    // Buteur : jambe de frappe haute.
    kick: { head: [-10, -66], neck: [-6, -52], arms: [[[-26, -40], [-46, -34]], [[12, -42], [30, -56]]], legs: [[[-2, 36], [0, 72]], [[30, -12], [62, -36]]], ball: [72, -44, -40] },
    // Plaquage / poussée basse.
    tackle: { head: [54, -26], neck: [40, -22], arms: [[[52, -4], [66, 8]], [[44, 2], [60, 18]]], legs: [[[-12, 32], [-36, 60]], [[16, 32], [8, 66]]], ball: null },
    // Passe vissée.
    pass: { head: [6, -66], neck: [4, -52], arms: [[[24, -38], [46, -46]], [[20, -32], [44, -40]]], legs: [[[-20, 32], [-34, 66]], [[18, 32], [30, 64]]], ball: [56, -48, -15] },
  };


  function figure(pose, x, y, s, color, flip, num) {
    const P = POSES[pose];
    const f = flip ? -1 : 1;
    const X = px => x + f * px * s, Y = py => y + py * s;
    const seg = (a, b, w) => `<line x1="${X(a[0]).toFixed(1)}" y1="${Y(a[1]).toFixed(1)}" x2="${X(b[0]).toFixed(1)}" y2="${Y(b[1]).toFixed(1)}" stroke="${color}" stroke-width="${(w * s).toFixed(1)}" stroke-linecap="round"/>`;
    let g = '';
    // Jambes : cuisse plus épaisse que la jambe.
    P.legs.forEach(l => { g += seg([0, 0], l[0], 15) + seg(l[0], l[1], 11); });
    // Buste en trapèze : épaules plus larges que les hanches.
    const [nx, ny] = P.neck, len = Math.hypot(nx, ny) || 1, ux = -ny / len, uy = nx / len;
    const q = [[nx + ux * 12, ny + uy * 12], [nx - ux * 12, ny - uy * 12], [-ux * 7, -uy * 7], [ux * 7, uy * 7]];
    g += `<polygon points="${q.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="${color}" stroke="${color}" stroke-width="${(6 * s).toFixed(1)}" stroke-linejoin="round"/>`;
    // Bras : bras plus épais que l'avant-bras.
    P.arms.forEach(a => { g += seg(P.neck, a[0], 10) + seg(a[0], a[1], 8); });
    if (num) {
      // Numéro du maillot au centre du buste, incliné comme le corps.
      const cx = X(nx * 0.55), cy = Y(ny * 0.55), ang = Math.atan2(nx * f, -ny) * 180 / Math.PI;
      g += `<text x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" transform="rotate(${ang.toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})" text-anchor="middle" dominant-baseline="central" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${(15 * s).toFixed(1)}" fill="#2a0f40">${num}</text>`;
    }
    g += `<circle cx="${X(P.head[0]).toFixed(1)}" cy="${Y(P.head[1]).toFixed(1)}" r="${(10 * s).toFixed(1)}" fill="${color}"/>`;
    if (P.ball) {
      const bx = X(P.ball[0]).toFixed(1), by = Y(P.ball[1]).toFixed(1);
      g += `<ellipse cx="${bx}" cy="${by}" rx="${(11 * s).toFixed(1)}" ry="${(7 * s).toFixed(1)}" transform="rotate(${f * P.ball[2]} ${bx} ${by})" fill="#fff"/>`;
    }
    return g;
  }

  // Traînée de vitesse : bande qui part du joueur vers le bas à gauche et s'efface.
  let uid = 0;
  function streak(x, y, s, color, len, angle) {
    const id = 'st' + (uid++);
    const a = (angle || 135) * Math.PI / 180;
    const dx = Math.cos(a), dy = Math.sin(a);
    const w = 26 * s, nx = -dy * w / 2, ny = dx * w / 2;
    const x2 = x + dx * len, y2 = y + dy * len;
    const pts = [[x + nx, y + ny], [x - nx, y - ny], [x2 - nx * 0.6, y2 - ny * 0.6], [x2 + nx * 0.6, y2 + ny * 0.6]]
      .map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
    return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${x2}" y2="${y2}">
      <stop offset="0" stop-color="${color}" stop-opacity=".95"/><stop offset=".55" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      <polygon points="${pts}" fill="url(#${id})"/>`;
  }

  function scene(w, h, players) {
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><radialGradient id="bgg" cx="70%" cy="20%" r="90%"><stop offset="0" stop-color="#4a1d6e"/><stop offset=".6" stop-color="#2a0f40"/><stop offset="1" stop-color="#160822"/></radialGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#bgg)"/>`;
    players.forEach(p => { svg += streak(p.x - 6 * p.s, p.y + 18 * p.s, p.s, p.c, p.len || 700, p.angle); });
    players.forEach(p => { svg += figure(p.pose, p.x, p.y, p.s, p.c, p.flip, p.num); });
    return svg + '</svg>';
  }

  const C = { pink: '#ff4fa3', blue: '#3b82f6', cyan: '#22d3ee', green: '#84cc16', yellow: '#facc15', orange: '#fb923c', red: '#f43f5e', violet: '#a78bfa' };

  // Écran d'accueil (portrait) : l'ailier au centre, cinq joueurs autour.
  function introScene() {
    return scene(400, 800, [
      { pose: 'catch', x: 305, y: 118, s: 0.8, c: C.cyan },
      { pose: 'kick', x: 80, y: 105, s: 0.72, c: C.yellow },
      { pose: 'pass', x: 330, y: 300, s: 0.7, c: C.green },
      { pose: 'tackle', x: 55, y: 360, s: 0.62, c: C.orange },
      { pose: 'dive', x: 245, y: 395, s: 0.68, c: C.blue },
      { pose: 'sprint', x: 165, y: 250, s: 1.4, c: C.pink, num: 11 },
    ]);
  }

  // Bandeau de l'écran « Aujourd'hui » (paysage).
  function bannerScene() {
    return scene(400, 150, [
      { pose: 'catch', x: 345, y: 108, s: 0.55, c: C.cyan, len: 300 },
      { pose: 'sprint', x: 275, y: 92, s: 0.75, c: C.pink, len: 340, num: 11 },
      { pose: 'kick', x: 205, y: 102, s: 0.5, c: C.yellow, len: 260 },
    ]);
  }

  // Icône de l'application.
  function iconScene() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><radialGradient id="ig" cx="70%" cy="25%" r="90%"><stop offset="0" stop-color="#5b2385"/><stop offset="1" stop-color="#1c0a2c"/></radialGradient></defs>
      <rect width="200" height="200" fill="url(#ig)"/>${streak(96, 120, 1.25, C.pink, 260, 140)}${figure('sprint', 100, 112, 1.05, C.pink, false, 11)}</svg>`;
  }

  window.RC = window.RC || {};
  window.RC.art = { introScene, bannerScene, iconScene, figure, scene };
})();
