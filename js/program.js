/* Programme importé (préparateur physique, club…) : lecture, placement dans la semaine, analyse.
 * Formats acceptés :
 *  - Texte simple :
 *      ## Semaine 1            (facultatif : programme sur plusieurs semaines)
 *      # Lundi – Force bas      (ou "# Séance A" sans jour : l'app choisit le jour)
 *      Squat arrière : 4x5 @ 120 kg
 *      Nordic 3x5
 *  - Tableau CSV (export Excel) : colonnes semaine ; jour ; séance ; exercice ; séries ; répétitions ; charge ; notes
 */
(function () {
  const _t = window.RC && window.RC.t ? window.RC.t : (x => x); // traduction (js/i18n.js)
  const RC = window.RC, D = RC.D, EXO = RC.EXO;

  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9%/]+/g, ' ').trim();
  // Pour la reconnaissance : retirer le pluriel (« sprints » = « sprint »).
  const key = s => norm(s).split(' ').map(w => (w.length > 3 ? w.replace(/(s|x)$/, '') : w)).join(' ');

  const DAY_WORDS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  function dayIndex(word) {
    const w = norm(word);
    const en = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    for (let i = 0; i < 7; i++) if (w.startsWith(DAY_WORDS[i]) || w.startsWith(en[i])) return i;
    return null;
  }

  /* ---------- Reconnaissance des exercices ---------- */
  const ALIASES = {
    back_squat: ['squat', 'back squat', 'squat arriere', 'squat barre'],
    front_squat: ['front squat', 'squat avant'],
    goblet_squat: ['goblet'],
    leg_press: ['presse', 'leg press', 'presse a cuisses'],
    trap_bar_dl: ['trap bar', 'hex bar', 'trap bar deadlift'],
    rdl: ['rdl', 'roumain', 'romanian', 'souleve de terre jambes tendues'],
    hip_thrust: ['hip thrust', 'pont fessier barre'],
    rfess: ['bulgare', 'bulgarian', 'split squat', 'fente'],
    step_up: ['step up', 'montee sur banc'],
    sl_rdl: ['sl rdl', 'single leg rdl', 'rdl unijambe', 'souleve de terre unijambe'],
    nordic: ['nordic', 'nordique', 'nordic hamstring'],
    copenhagen: ['copenhag', 'copenhagen'],
    bench: ['developpe couche', 'bench', 'bench press', 'dc'],
    db_bench: ['developpe couche halteres', 'db bench', 'dumbbell bench', 'dc halteres'],
    floor_press: ['floor press', 'developpe au sol'],
    incline_db: ['incline', 'developpe incline'],
    landmine_press: ['landmine'],
    ohp: ['militaire', 'overhead press', 'ohp', 'developpe epaules', 'strict press', 'push press'],
    pushup: ['pompe', 'pompes', 'push up', 'pushup'],
    pullup: ['traction', 'tractions', 'pull up', 'pullup'],
    chinup: ['chin up', 'chinup', 'traction supination'],
    db_row: ['rowing', 'row', 'rowing haltere', 'one arm row'],
    cable_row: ['tirage horizontal', 'seated row', 'cable row'],
    lat_pulldown: ['tirage vertical', 'lat pull', 'pulldown', 'tirage poitrine'],
    face_pull: ['face pull'],
    hang_power_clean: ['power clean', 'hang clean', 'clean', 'epaule jete', 'hang power clean'],
    kb_swing: ['swing', 'kettlebell swing'],
    box_jump: ['box jump', 'saut sur box', 'saut box'],
    cmj: ['cmj', 'saut vertical', 'countermovement'],
    broad_jump: ['broad jump', 'saut en longueur'],
    trap_bar_jump: ['trap bar jump', 'jump trap bar'],
    mb_chest_pass: ['chest pass', 'lancer poitrine'],
    mb_slam: ['slam', 'ball slam'],
    mb_rot_throw: ['lancer rotatif', 'rotational throw', 'scoop toss'],
    pallof: ['pallof'],
    side_plank: ['gainage lateral', 'side plank', 'planche laterale'],
    dead_bug: ['dead bug'],
    suitcase_carry: ['suitcase', 'marche valise'],
    accel_10: ['acceleration', 'sprint 10', 'acc 10', 'sprint'],
    accel_20: ['sprint 20', 'acc 20'],
    flying_20: ['lance', 'flying', 'vitesse max'],
    rsa: ['sprints repetes', 'rsa', 'repeated sprint'],
    tempo_runs: ['tempo'],
    ift_3015: ['15/15', '30 15', '30/15', 'intermittent', 'interval'],
    sled_push: ['traineau', 'sled'],
    shrug: ['shrug', 'haussement'],
    neck_iso_manual: ['cou', 'nuque', 'neck', 'cervical'],
    er_band_side: ['rotation externe', 'external rotation', 're elastique'],
    calf_raise_sl: ['mollet', 'mollets', 'calf'],
    pogo: ['pogo'],
    bounds: ['bonds', 'bounds', 'bounding'],
    cod_505: ['505', 'changement de direction', 'cod'],
    bike_int: ['assault bike', 'velo intervalle', 'airbike'],
    rower_int: ['rameur', 'rower'],
  };
  const INDEX = (function () {
    const list = [];
    RC.EXOS.forEach(e => { list.push([key(e.name.replace(/\(.*?\)/g, '')), e.id]); if (e.nameFr) list.push([key(e.nameFr.replace(/\(.*?\)/g, '')), e.id]); });
    Object.keys(ALIASES).forEach(id => ALIASES[id].forEach(a => list.push([key(a), id])));
    return list.filter(x => x[0]).sort((a, b) => b[0].length - a[0].length);
  })();

  function matchExercise(name) {
    const n = ' ' + key(name) + ' ';
    for (const [alias, id] of INDEX) if (n.includes(' ' + alias + ' ')) return id;
    return null;
  }

  /* ---------- Lecture d'une ligne d'exercice ---------- */
  function parseItem(raw) {
    let line = raw.replace(/^\s*([-•*·]|\d+[.)]|[a-z]\d?\))\s*/i, '').trim();
    if (!line) return null;
    const item = { raw: line, name: line, sets: null, reps: null, load: null, unit: null, note: '' };
    // « 4x6 », « 4 × 6-8 », « 4 séries de 6 », « 4 sets of 6 », « 4 sets x 6 reps », « 3x8 to 10 ».
    let m = line.match(/(\d+)\s*(?:sets?\s*)?[x×*]\s*(\d+(?:\s*(?:[-–à]|to)\s*\d+)?\s*(?:s|sec|min|m|rep\w*)?\b)/i)
      || line.match(/(\d+)\s*(?:s[ée]ries?\s*de|sets?\s*of)\s*(\d+(?:\s*(?:[-–à]|to)\s*\d+)?\s*(?:s|sec|min|m|rep\w*)?)/i);
    if (m) {
      item.sets = Number(m[1]); item.reps = m[2].replace(/\s+/g, ' ').trim();
      item.name = line.slice(0, m.index).replace(/[:\-–|]+\s*$/, '').trim();
      item.note = line.slice(m.index + m[0].length).trim();
    } else {
      const c = line.split(/\s*[:|]\s*/);
      item.name = c[0]; item.note = c.slice(1).join(' : ');
    }
    const l = (item.note || '').match(/(?:@|à|a|at)\s*(\d+(?:[.,]\d+)?)\s*(kg|%)?/i) || (item.note || '').match(/(\d+(?:[.,]\d+)?)\s*(kg|%)/i);
    if (l) { item.load = Number(l[1].replace(',', '.')); item.unit = (l[2] || 'kg').toLowerCase(); }
    const rpe = (item.note || '').match(/rpe\s*(\d+(?:[.,]5)?)/i);
    if (rpe) item.rpe = Number(rpe[1].replace(',', '.'));
    item.exoId = matchExercise(item.name);
    return item;
  }

  /* ---------- Texte simple ---------- */
  function parseText(text) {
    const sessions = []; let week = null, cur = null;
    text.split(/\r?\n/).forEach(rawLine => {
      const line = rawLine.trim(); if (!line) return;
      const w = line.match(/^#*\s*(semaine|week|sem\.?)\s*(\d+)/i);
      if (w) { week = Number(w[2]); return; }
      const hdr = line.match(/^#+\s*(.+)$/) || (dayIndex(line) !== null && line.length < 40 && !/\d+\s*[x×]/.test(line) ? [null, line] : null)
        || (/^(s[ée]ance|jour|day|session)\s*\w+/i.test(line) && !/\d+\s*[x×]/.test(line) ? [null, line] : null);
      if (hdr) {
        const title = hdr[1].trim();
        cur = { week, dow: dayIndex(title), title: title.replace(/^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s*[-–:]?\s*/i, '') || title, items: [] };
        sessions.push(cur); return;
      }
      if (!cur) { cur = { week, dow: null, title: _t('Séance'), items: [] }; sessions.push(cur); }
      const it = parseItem(line); if (it) cur.items.push(it);
    });
    return sessions.filter(s => s.items.length);
  }

  /* ---------- Tableau CSV ---------- */
  function parseCSV(text) {
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (!lines.length) return [];
    const delim = [';', '\t', ','].map(d => [d, lines[0].split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
    const split = l => l.split(delim).map(c => c.replace(/^"|"$/g, '').trim());
    let header = split(lines[0]).map(norm);
    const known = { semaine: 'week', week: 'week', jour: 'day', day: 'day', seance: 'title', session: 'title', exercice: 'name', exercise: 'name', series: 'sets', sets: 'sets', repetitions: 'reps', reps: 'reps', rep: 'reps', charge: 'load', load: 'load', poids: 'load', notes: 'note', note: 'note', remarque: 'note' };
    let cols;
    if (header.some(h => known[h])) { cols = header.map(h => known[h] || null); lines.shift(); }
    else cols = ['day', 'title', 'name', 'sets', 'reps', 'load', 'note'];
    const map = new Map();
    lines.forEach(l => {
      const c = split(l); const r = {};
      cols.forEach((k, i) => { if (k) r[k] = c[i] || ''; });
      if (!r.name) return;
      const key = (r.week || '') + '|' + (r.day || '') + '|' + (r.title || '');
      if (!map.has(key)) map.set(key, { week: r.week ? Number(r.week) : null, dow: dayIndex(r.day || ''), title: r.title || r.day || _t('Séance'), items: [] });
      const txt = r.name + (r.sets ? ' : ' + r.sets + 'x' + (r.reps || '') : '') + (r.load ? ' @ ' + r.load + (/kg|%/.test(r.load) ? '' : ' kg') : '') + (r.note ? ' ' + r.note : '');
      const it = parseItem(txt); if (it) map.get(key).items.push(it);
    });
    return [...map.values()];
  }

  function parse(text, kind) {
    const sessions = kind === 'csv' ? parseCSV(text) : parseText(text);
    const weeks = Math.max(1, ...sessions.map(s => s.week || 1));
    const items = sessions.reduce((a, s) => a.concat(s.items), []);
    return { sessions, weeks, total: items.length, recognized: items.filter(i => i.exoId).length };
  }

  /* ---------- Placement dans la semaine ---------- */
  function programActive(profile) { return !!(profile.program && profile.program.active && profile.program.sessions && profile.program.sessions.length); }

  function programWeek(profile, monday) {
    const pr = profile.program;
    const start = D.monday(pr.startDate || D.today());
    const k = Math.floor(D.diff(monday, start) / 7);
    return ((k % pr.weeks) + pr.weeks) % pr.weeks + 1;
  }

  function applyProgram(state, plan, ctx) {
    const profile = state.profile, pr = profile.program;
    const wk = programWeek(profile, plan[0].date);
    const list = pr.sessions.map((s, idx) => Object.assign({ idx }, s)).filter(s => !s.week || s.week === wk);
    const pending = [];
    list.forEach(s => {
      if (s.dow !== null && s.dow !== undefined) plan[s.dow].sessions.push(entry(s));
      else pending.push(s);
    });
    // Séances sans jour : placer sur les jours libres, loin du match.
    pending.forEach(s => {
      const free = plan.filter(d => !d.match && !d.sessions.length && d.solo !== 'none' && d.toNext !== 1 && d.fromPrev !== 1)
        .filter(d => !plan[d.i - 1] || !plan[d.i - 1].sessions.some(x => x.type === 'IMPORT'));
      const day = free[0] || plan.find(d => !d.match && !d.sessions.length && d.solo !== 'none');
      if (day) day.sessions.push(entry(s));
    });
    plan.forEach(day => day.sessions.forEach(s => { if (s.type === 'IMPORT') s.warn = sessionWarnings(state, day, pr.sessions[s.idx]).length > 0; }));
    function entry(s) { return { type: 'IMPORT', idx: s.idx, place: profile.gym ? 'salle' : 'maison', label: s.title, icon: '📋' }; }
  }

  /* ---------- Analyse ---------- */
  const HEAVY_CATS = ['force_bas', 'puissance', 'vitesse', 'conditionnement'];
  function isHeavy(sess) {
    return sess.items.some(i => (i.exoId && HEAVY_CATS.includes(EXO[i.exoId].cat)) || (i.unit === 'kg' && i.load >= 60) || (i.unit === '%' && i.load >= 80));
  }

  function substitute(state, exo) {
    const allow = RC.allowedLoads(state.profile);
    const eq = RC.equipSet(state.profile, state.profile.gym ? 'salle' : 'maison');
    return RC.EXOS.find(e => e.cat === exo.cat && e.id !== exo.id && RC.canUse(e, eq) && !RC.injuryConflict(e, allow, state.profile).length && !e.requiresClean) || null;
  }

  function sessionWarnings(state, day, sess) {
    const w = [];
    if (!sess) return w;
    const allow = RC.allowedLoads(state.profile);
    if (day.toNext === 1 && isHeavy(sess)) w.push(_t('Séance lourde la veille d’un match : à déplacer ou à alléger (garder 2-3 sauts et sprints courts).'));
    if (day.toNext === 2 && sess.items.some(i => i.exoId === 'nordic')) w.push(_t('Nordic à J-2 du match : les courbatures peuvent gêner le sprint. Placer les Nordic à MD-4 ou plus tôt.'));
    if (day.fromPrev === 1 && isHeavy(sess)) w.push(_t('Séance lourde le lendemain du match : préférer la récupération active.'));
    if (day.team && sess.items.some(i => i.exoId && EXO[i.exoId].cat === 'vitesse')) w.push(_t('Sprints le même jour que l’entraînement d’équipe : vérifier le volume total de sprint.'));
    sess.items.forEach(i => {
      if (!i.exoId) return;
      const c = RC.injuryConflict(EXO[i.exoId], allow, state.profile);
      if (c.length) w.push(EXO[i.exoId].name + _t(' : déconseillé (') + c.join(', ') + ').');
    });
    return w;
  }

  function buildImportedSession(state, ctx, day, idx) {
    const profile = state.profile, pr = profile.program;
    const sess = pr.sessions[idx];
    const allow = RC.allowedLoads(profile);
    const items = [], notes = sessionWarnings(state, day, sess);
    sess.items.forEach(it => {
      const exo = it.exoId ? EXO[it.exoId] : null;
      let text = it.sets ? it.sets + ' × ' + (it.reps || '') : '';
      let kg = null;
      if (it.load && it.unit === 'kg') kg = it.load;
      if (it.load && it.unit === '%' && exo && exo.rm) {
        const m = RC.currentMax(state, exo.rm);
        if (m) kg = Math.round(m * exo.ratio * it.load / 100 / 2.5) * 2.5;
      }
      if (it.load) text += ' @ ' + it.load + ' ' + it.unit + (it.unit === '%' && kg ? ' (≈ ' + kg + ' kg)' : '');
      if (it.note) {
        const rest = it.note.replace(/(?:@|à|a)?\s*\d+(?:[.,]\d+)?\s*(kg|%)/i, '').trim();
        if (rest) text += ' – ' + rest;
      }
      const out = { block: sess.title, id: it.exoId || ('custom:' + norm(it.name)), name: it.name, rx: { text: text || it.raw, sets: it.sets, reps: it.reps, kg }, role: it.sets ? 'main' : 'fixed', imported: true };
      if (!exo) out.unknown = true;
      else {
        const c = RC.injuryConflict(exo, allow, profile);
        if (c.length) { const s = substitute(state, exo); out.flag = _t('Déconseillé (') + c.join(', ') + ')' + (s ? _t(' → remplacer par ') + s.name : _t(' → à retirer')); out.subId = s && s.id; }
      }
      items.push(out);
    });

    // Compléments proposés : ce qui manque dans le programme de la semaine.
    const wk = programWeek(profile, D.monday(day.date));
    const weekIds = new Set(pr.sessions.filter(s => !s.week || s.week === wk).reduce((a, s) => a.concat(s.items.map(i => i.exoId)), []));
    const weekSess = pr.sessions.filter(s => !s.week || s.week === wk);
    const firstLower = weekSess.find(s => s.items.some(i => i.exoId && EXO[i.exoId].cat === 'force_bas')) || weekSess[0];
    const firstUpper = weekSess.find(s => s.items.some(i => i.exoId && ['pousse', 'tire'].includes(EXO[i.exoId].cat))) || weekSess[0];
    // Ajoute la première option compatible avec les blessures.
    const add = (ids, text, why) => {
      const id = [].concat(ids).find(x => EXO[x] && !RC.injuryConflict(EXO[x], allow, profile).length);
      if (id) items.push({ block: _t('Compléments proposés par l’app'), id, rx: { text }, role: 'prev', why });
    };
    const emph = RC.emphasis(profile);
    if (sess === firstLower && !['nordic', 'ham_slider', 'sl_rdl', 'rdl'].some(id => weekIds.has(id)) && day.toNext !== 1 && day.toNext !== 2)
      add('nordic', '2 × 4', _t('Aucun travail excentrique des ischios cette semaine : le Nordic réduit le risque de lésion.'));
    if (sess === firstUpper && ![...weekIds].some(id => id && EXO[id].cat === 'cou'))
      add(emph.cou >= 2 ? ['neck_iso_band', 'neck_iso_manual', 'chin_tuck'] : ['neck_iso_manual', 'chin_tuck'], _t('4 directions × 3 × 10 s'), _t('Pas de travail du cou cette semaine : important pour les plaquages et les rucks.'));
    if (emph.genou && sess === firstLower && !weekIds.has('landing_drill') && !weekIds.has('sl_hop_stick'))
      add('landing_drill', _t('3 × 5 réceptions'), _t('Prévention du ligament croisé : travail de réception conseillé chez les joueuses.'));
    // Soins des blessures : 3 exercices clés par blessure.
    RC.activeInjuries(profile).forEach(inj => {
      if (RC.hasKine(inj)) { RC.kineItems(inj).forEach(it => items.push(it)); return; }
      (((RC.REHAB[inj.zone] || {})[inj.stage]) || []).slice(0, 3).forEach(([id, text]) => {
        if (items.some(i => i.id === id)) return;
        items.push({ block: _t('Soins : ') + RC.injLabel(inj), id, rx: { text }, rehab: true });
      });
    });
    return { type: 'IMPORT', label: sess.title, icon: '📋', place: profile.gym ? 'salle' : 'maison', minutes: profile.sessionMinutes || 60, items, notes, phase: ctx.phase, deload: false, imported: true };
  }

  /* ---------- Pièces jointes (PDF, photos) : IndexedDB ---------- */
  function db() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('rugbycoach-files', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  const files = {
    async put(rec) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('files', 'readwrite'); t.objectStore('files').put(rec); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
    async get(id) { const d = await db(); return new Promise((res, rej) => { const q = d.transaction('files').objectStore('files').get(id); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
    async del(id) { const d = await db(); return new Promise(res => { const t = d.transaction('files', 'readwrite'); t.objectStore('files').delete(id); t.oncomplete = res; }); },
  };

  Object.assign(RC, { parseProgram: parse, matchExercise, programActive, applyProgram, buildImportedSession, programWeek, files, programNorm: norm });
})();
