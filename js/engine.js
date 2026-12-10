/* Moteur de programmation : phases, semaine type, séances, blessures, récupération. */
(function () {
  const _t = window.RC && window.RC.t ? window.RC.t : (x => x); // traduction (js/i18n.js)
  const RC = window.RC;
  const EXO = RC.EXO;

  /* ================= DATES ================= */
  const D = {
    parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); },
    fmt(dt) { const p = n => String(n).padStart(2, '0'); return dt.getFullYear() + '-' + p(dt.getMonth() + 1) + '-' + p(dt.getDate()); },
    today() { return D.fmt(new Date()); },
    add(s, n) { const d = D.parse(s); d.setDate(d.getDate() + n); return D.fmt(d); },
    diff(a, b) { return Math.round((D.parse(a) - D.parse(b)) / 86400000); }, // a - b en jours
    monday(s) { const d = D.parse(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return D.fmt(d); },
    dow(s) { return (D.parse(s).getDay() + 6) % 7; }, // 0 = lundi
    nice(s, opts) { return D.parse(s).toLocaleDateString(window.RC && RC.i18n ? RC.i18n.locale() : 'fr-CH', opts || { weekday: 'long', day: 'numeric', month: 'long' }); },
  };
  const DAYS = [_t('Lundi'), _t('Mardi'), _t('Mercredi'), _t('Jeudi'), _t('Vendredi'), _t('Samedi'), _t('Dimanche')];
  const DAYS_SHORT = [_t('Lun'), _t('Mar'), _t('Mer'), _t('Jeu'), _t('Ven'), _t('Sam'), _t('Dim')];

  /* ================= RÉFÉRENTIELS ================= */
  const ZONES = [
    { id: 'epaule', key: 's', label: _t('Épaule'), sided: true },
    { id: 'cou', key: 'n', label: _t('Cou / cervicales'), sided: false },
    { id: 'genou', key: 'k', label: _t('Genou'), sided: true },
    { id: 'lombaire', key: 'l', label: _t('Bas du dos'), sided: false },
    { id: 'ischios', key: 'h', label: _t('Ischio-jambiers'), sided: true },
    { id: 'cheville', key: 'a', label: _t('Cheville'), sided: true },
    { id: 'mollet', key: 'c', label: _t('Mollet / Achille'), sided: true },
    { id: 'aine', key: 'g', label: _t('Aine / adducteurs'), sided: true },
    { id: 'quadriceps', key: 'q', label: _t('Quadriceps'), sided: true },
    { id: 'poignet', key: 'w', label: _t('Poignet / main'), sided: true },
  ];
  const ZONE = Object.fromEntries(ZONES.map(z => [z.id, z]));

  const INJURY_TYPES = {
    epaule: ['Tendinopathie de la coiffe des rotateurs', 'Instabilité / luxation', 'Entorse acromio-claviculaire', 'Douleur non diagnostiquée'],
    cou: ['Cervicalgie (douleur cervicale)', 'Décharge électrique dans le bras (stinger / burner)', 'Entorse cervicale', 'Douleur non diagnostiquée'],
    genou: ['Entorse ligament croisé (LCA)', 'Entorse ligament latéral (LLI)', 'Ménisque', 'Tendinopathie rotulienne', 'Douleur non diagnostiquée'],
    lombaire: ['Lombalgie', 'Hernie discale', 'Douleur non diagnostiquée'],
    ischios: ['Lésion musculaire (claquage)', 'Tendinopathie proximale', 'Douleur non diagnostiquée'],
    cheville: ['Entorse latérale', 'Entorse haute (syndesmose)', 'Douleur non diagnostiquée'],
    mollet: ['Lésion musculaire', 'Tendinopathie d\'Achille', 'Douleur non diagnostiquée'],
    aine: ['Lésion des adducteurs', 'Pubalgie', 'Douleur non diagnostiquée'],
    quadriceps: ['Lésion musculaire', 'Contusion (béquille)', 'Douleur non diagnostiquée'],
    poignet: ['Entorse', 'Fracture en cours de consolidation', 'Douleur non diagnostiquée'],
  };

  const STAGES = [
    { id: 'aigu', label: _t('Aigu / pas encore diagnostiqué'), max: 0,
      desc: _t('Douleur récente ou forte, ou pas encore d\'avis médical. Seuls des exercices très doux sont proposés pour la zone.') },
    { id: 'reeducation', label: _t('Rééducation'), max: 1,
      desc: _t('Diagnostic posé, douleur modérée. Charges faibles sur la zone, travail isométrique et contrôle.') },
    { id: 'reathletisation', label: _t('Réathlétisation'), max: 2,
      desc: _t('Douleur faible. Retour progressif des charges modérées et de la vitesse.') },
    { id: 'retour', label: _t('Retour au jeu / prévention'), max: 3,
      desc: _t('Plus de douleur à l\'effort. Tous les exercices sont possibles, avec un bloc de prévention de la récidive.') },
  ];
  const STAGE = Object.fromEntries(STAGES.map(s => [s.id, s]));

  // Niveaux amateurs et professionnels, avec les équivalences suisses et françaises.
  // La LNA suisse est un niveau amateur (≈ Fédérale 3, au plus bas de Fédérale 2).
  const LEVELS = [
    { id: 'loisir', label: _t('Loisir (touch, rugby loisir)'), vol: 0.75 },
    { id: 'amateur_regional', label: _t('Amateur régional – CH : LNB, LNC, Excellence A (réserve LNA) · FR : Régionale'), vol: 0.85 },
    { id: 'amateur_national', label: _t('Amateur national – CH : LNA · FR : Fédérale 3 / Fédérale 2'), vol: 0.9 },
    { id: 'semi_pro', label: _t('Semi-professionnel – FR : Fédérale 1, Nationale 2, Nationale'), vol: 1 },
    { id: 'pro', label: _t('Professionnel – Pro D2, Top 14, Premiership…'), vol: 1 },
  ];
  const LEVEL_MIGRATION = { regional: 'amateur_regional', national: 'amateur_national', elite: 'amateur_national' };

  const POSITIONS = [
    { id: 'pilier', label: _t('Pilier (1-3)'), group: 'avants', e: { vmax: 0, accel: 1, cod: 0, rsa: 1, force: 3, cou: 3, saut: 0 },
      note: _t('Force maximale, cou très fort, isométriques de mêlée, efforts répétés courts.') },
    { id: 'talonneur', label: _t('Talonneur (2)'), group: 'avants', e: { vmax: 1, accel: 1, cod: 1, rsa: 2, force: 3, cou: 3, saut: 0 },
      note: _t('Force, cou, endurance d\'efforts répétés, gainage pour le lancer.') },
    { id: 'deuxieme_ligne', label: _t('Deuxième ligne (4-5)'), group: 'avants', e: { vmax: 1, accel: 1, cod: 0, rsa: 2, force: 3, cou: 2, saut: 3 },
      note: _t('Force, puissance verticale (touche), endurance d\'efforts répétés.') },
    { id: 'troisieme_ligne', label: _t('Troisième ligne (6-8)'), group: 'avants', e: { vmax: 1, accel: 2, cod: 1, rsa: 3, force: 3, cou: 2, saut: 1 },
      note: _t('Efforts répétés haute intensité (plaquage, relevé, ruck), force et accélération.') },
    { id: 'demi_melee', label: _t('Demi de mêlée (9)'), group: 'trois-quarts', e: { vmax: 2, accel: 3, cod: 3, rsa: 3, force: 1, cou: 1, saut: 0 },
      note: _t('Accélération, agilité, très grande distance couverte.') },
    { id: 'demi_ouverture', label: _t('Demi d\'ouverture (10)'), group: 'trois-quarts', e: { vmax: 2, accel: 2, cod: 3, rsa: 2, force: 1, cou: 1, saut: 0 },
      note: _t('Agilité, accélération, capacité aérobie.') },
    { id: 'centre', label: _t('Centre (12-13)'), group: 'trois-quarts', e: { vmax: 2, accel: 3, cod: 2, rsa: 2, force: 2, cou: 2, saut: 0 },
      note: _t('Accélération, puissance de collision, cou et épaules solides pour les contacts.') },
    { id: 'ailier', label: _t('Ailier (11-14)'), group: 'trois-quarts', e: { vmax: 3, accel: 3, cod: 2, rsa: 2, force: 1, cou: 1, saut: 1 },
      note: _t('Vitesse maximale, accélération, changements de direction, protection des ischios.') },
    { id: 'arriere', label: _t('Arrière (15)'), group: 'trois-quarts', e: { vmax: 3, accel: 2, cod: 2, rsa: 2, force: 1, cou: 1, saut: 2 },
      note: _t('Vitesse maximale, jeu aérien (sauts et réceptions), capacité aérobie.') },
  ];
  const POSITION = Object.fromEntries(POSITIONS.map(p => [p.id, p]));

  const TESTS = [
    { id: 'sprint10', label: _t('Sprint 10 m'), unit: 's', better: 'low', protocol: _t('Départ arrêté, 3 essais, garder le meilleur. Chronométrage par cellules ou vidéo au ralenti.') },
    { id: 'sprint40', label: _t('Sprint 40 m'), unit: 's', better: 'low', protocol: _t('Départ arrêté, 2 essais avec 3 min de récupération.') },
    { id: 'cmj', label: _t('Saut vertical (CMJ)'), unit: 'cm', better: 'high', protocol: _t('Mains sur les hanches, 3 essais. Application de mesure ou toise murale.') },
    { id: 'broad', label: _t('Saut en longueur sans élan'), unit: 'cm', better: 'high', protocol: _t('Pieds joints, réception stable, 3 essais.') },
    { id: 'bronco', label: _t('Bronco (1,2 km navette)'), unit: 's', better: 'low', protocol: _t('Navettes 20-40-60 m aller-retour, 5 fois sans pause. Test d\'endurance rugby.') },
    { id: 'yoyo', label: _t('Yo-Yo IR1'), unit: 'm', better: 'high', protocol: _t('Navettes 2 × 20 m avec 10 s de récupération, vitesse croissante (bande audio).') },
    { id: 'pullups', label: _t('Tractions max'), unit: _t('rép.'), better: 'high', protocol: _t('Prise pronation, menton au-dessus de la barre, descente complète.') },
    { id: 'squat', label: _t('Squat 1RM estimé'), unit: 'kg', better: 'high', protocol: _t('Série de 3-5 répétitions lourdes, l\'app estime le 1RM (formule d\'Epley).') },
    { id: 'bench', label: _t('Développé couché 1RM estimé'), unit: 'kg', better: 'high', protocol: _t('Série de 3-5 répétitions lourdes.') },
    { id: 'deadlift', label: _t('Soulevé de terre 1RM estimé'), unit: 'kg', better: 'high', protocol: _t('Série de 3-5 répétitions lourdes (trap bar ou barre).') },
    { id: 'poids', label: _t('Poids de corps'), unit: 'kg', better: 'none', protocol: _t('Le matin, à jeun, après être passé aux toilettes.') },
  ];

  const PHASES = {
    gpp: { label: _t('Préparation générale'), color: '#3b82f6', goal: _t('Construire la base : force, masse musculaire utile, capacité aérobie, tolérance aux charges et aux sprints.') },
    force: { label: _t('Force maximale'), color: '#8b5cf6', goal: _t('Augmenter la force maximale : charges lourdes, volume modéré, sprints courts.') },
    puissance: { label: _t('Puissance & vitesse'), color: '#f97316', goal: _t('Transformer la force en vitesse : charges lourdes peu répétées, sauts, sprints à vitesse maximale, efforts répétés.') },
    affutage: { label: _t('Affûtage'), color: '#10b981', goal: _t('Réduire le volume de 40-60 % et garder l\'intensité pour arriver frais au match.') },
    saison: { label: _t('Saison – maintien'), color: '#ef4444', goal: _t('Maintenir la force et la puissance avec 2 séances courtes et lourdes, placées autour du match.') },
    saison_bye: { label: _t('Saison – semaine sans match'), color: '#eab308', goal: _t('Profiter de la semaine sans match pour un mini-bloc de développement.') },
    transition: { label: _t('Transition'), color: '#64748b', goal: _t('Récupérer physiquement et mentalement. Activités variées et soins des blessures.') },
  };

  /* ================= PROFIL : MAXIMA & EMPHASES ================= */
  function emphasis(profile) {
    const p = POSITION[profile.positions && profile.positions[0]] || POSITION.centre;
    const s = POSITION[profile.positions && profile.positions[1]];
    const e = Object.assign({}, p.e);
    if (s) Object.keys(e).forEach(k => { e[k] = Math.max(e[k], s.e[k] - 1); });
    // Femmes : risque de rupture du LCA 2 à 8 fois plus élevé et cou en moyenne moins fort
    // -> travail de réception et de cou systématique.
    e.genou = profile.sex === 'femme' ? 2 : 0;
    if (profile.sex === 'femme') e.cou = Math.max(e.cou, 2);
    return e;
  }

  function epley(kg, reps) { return reps <= 1 ? kg : kg * (1 + reps / 30); }

  function currentMax(state, lift) {
    const base = Number((state.profile.maxes || {})[lift]) || 0;
    const since = D.add(D.today(), -42);
    let best = 0;
    (state.logs || []).forEach(log => {
      if (log.date < since) return;
      (log.exercises || []).forEach(ex => {
        const e = EXO[ex.id];
        if (!e || e.rm !== lift || !e.ratio) return;
        (ex.sets || []).forEach(st => {
          const kg = Number(st.kg), r = Number(st.reps);
          if (kg > 0 && r > 0 && r <= 10) best = Math.max(best, epley(kg * (e.perHand ? 1 : 1), r) / e.ratio);
        });
      });
    });
    const adj = ((state.adjust || {})[lift]) || 1;
    // Les séries enregistrées peuvent seulement augmenter le max ; une baisse passe par l'ajustement RPE.
    return Math.round(Math.max(best, base) * adj);
  }

  function lastUsed(state, exoId) {
    const logs = (state.logs || []).slice().sort((a, b) => b.date.localeCompare(a.date));
    for (const log of logs) {
      const ex = (log.exercises || []).find(x => x.id === exoId);
      if (ex && ex.sets && ex.sets.some(s => s.kg)) {
        const top = ex.sets.filter(s => s.kg).reduce((a, b) => (Number(b.kg) > Number(a.kg) ? b : a));
        return { date: log.date, kg: top.kg, reps: top.reps, rpe: ex.rpe };
      }
    }
    return null;
  }

  /* ================= BLESSURES ================= */
  // Blessures déclarées + douleurs signalées dans les bilans (temporaires, calculées par painFlags).
  function activeInjuries(profile) {
    const today = D.today();
    return (profile.injuries || []).filter(i => i.active !== false)
      .concat((profile.flags || []).filter(f => f.until >= today));
  }

  function allowedLoads(profile) {
    const allow = {};
    ZONES.forEach(z => { allow[z.key] = 3; });
    activeInjuries(profile).forEach(inj => {
      const z = ZONE[inj.zone]; if (!z) return;
      let max = STAGE[inj.stage] ? STAGE[inj.stage].max : 0;
      if (Number(inj.pain) >= 5) max = Math.max(0, max - 1);
      if (inj.type && inj.type.indexOf('stinger') >= 0 && max > 1) max = 1;
      allow[z.key] = Math.min(allow[z.key], max);
      // Le cou et l'épaule travaillent ensemble : une atteinte du cou limite aussi l'épaule.
      if (z.id === 'cou') allow.s = Math.min(allow.s, max + 1);
      if (z.id === 'epaule') allow.n = Math.min(allow.n, max + 1);
    });
    return allow;
  }

  function injuryConflict(exo, allow, profile) {
    const reasons = [];
    Object.keys(exo.load || {}).forEach(k => {
      if (exo.load[k] > allow[k]) {
        activeInjuries(profile).forEach(inj => {
          const z = ZONE[inj.zone];
          if (z && (z.key === k || (k === 's' && z.id === 'cou') || (k === 'n' && z.id === 'epaule'))) reasons.push(injLabel(inj));
        });
      }
    });
    return [...new Set(reasons)];
  }

  // Exercices du kiné ou du médecin pour une blessure, au format d'un exercice de séance.
  const FREQ = { jour: _t('tous les jours'), seance: _t('à chaque séance'), '2': _t('2 × par semaine'), '3': _t('3 × par semaine'), '4': _t('4 × par semaine'), '5': _t('5 × par semaine') };
  // Le joueur choisit pour chaque blessure : exos intégrés aux séances (par défaut) ou mini-programme à part.
  const hasKine = inj => (inj.exos || []).some(x => x.name);
  function kineItems(inj) {
    if (inj.exoMode === 'apart') return [];
    return (inj.exos || []).filter(x => x.name).map(x => ({
      block: _t('Soins (kiné) : ') + injLabel(inj), id: 'kine_' + x.id, name: x.name, kine: true, rehab: true, note: x.note || '',
      rx: { text: [x.dose, FREQ[x.freq]].filter(Boolean).join(' · ') || _t('Selon les consignes du kiné') },
    }));
  }

  // Notes libres prises chez le kiné → exercices. Une ligne = un exercice s'il y a un dosage (3x12, 3 × 30 s)
  // ou une fréquence (tous les jours, 3 fois par semaine, à chaque séance). Les autres lignes restent des notes.
  function parseKineNotes(text) {
    const out = [];
    String(text || '').split(/\n|;|•/).forEach(raw => {
      let line = raw.replace(/^\s*([-*–·]|\d+[.)])\s*/, '').trim();
      if (!line) return;
      let dose = '', freq = '';
      // Dosage : « 3x12 », « 3 × 30 s », « 3 séries de 12 », « 3 sets of 12 », « 3 sets x 10 reps ».
      const d = line.match(/(\d+)\s*(?:(?:séries?|sets?)\s*(?:de|of)?\s*)?(?:[x×*]|(?<=(?:séries?|sets?)\s*(?:de|of)?\s*))\s*(\d+(?:\s*-\s*\d+)?)\s*(s\b|sec\w*|secondes?|min\w*|rép\w*|reps?|m\b)?/i);
      if (d) { const u = (d[3] || '').toLowerCase(); dose = `${d[1]} × ${d[2].replace(/\s/g, '')}${/^(s|sec)/.test(u) ? ' s' : /^min/.test(u) ? ' min' : /^m$/.test(u) ? ' m' : ''}`; line = line.replace(d[0], ' '); }
      // Fréquence, en français ou en anglais : « tous les jours », « daily », « 3 fois par semaine », « 3x a week », « à chaque séance », « every session ».
      const f = line.match(/(tous les jours|chaque jour|quotidien\w*|1\s*(?:x|fois)\s*par\s*jour|matin et soir|2\s*(?:x|fois)\s*par\s*jour|every\s*day|each\s*day|daily|once\s*a\s*day|twice\s*a\s*day|morning\s*and\s*(?:evening|night)|[12]\s*(?:x|times?)\s*(?:a|per|\/)\s*day)|([2-5])\s*(?:x|fois|times?)\s*(?:par|\/|une|la|a|per)?\s*(?:sem\w*|week\w*|wk)|(?:(?:à|a) chaque (?:séance|entraînement|entrainement)|(?:at\s*)?(?:every|each)\s*(?:session|training|workout))/i);
      if (f) { freq = f[1] ? 'jour' : f[2] ? f[2] : 'seance'; line = line.replace(f[0], ' '); }
      if (!dose && !freq) return;
      const name = line.replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').replace(/^[\s:,.\-–]+|[\s:,.\-–]+$/g, '').trim();
      if (name.length < 3) return;
      out.push({ name: name.charAt(0).toUpperCase() + name.slice(1), dose, freq: freq || 'jour' });
    });
    return out;
  }

  function injLabel(inj) {
    const z = ZONE[inj.zone];
    const side = inj.side && inj.side !== 'na' ? ' ' + (inj.side === 'g' ? _t('G') : inj.side === 'd' ? _t('D') : _t('G+D')) : '';
    return (z ? z.label : inj.zone) + side + (inj.type ? ' – ' + _t(inj.type).toLowerCase() : '') /* type gardé en français dans les données, traduit à l'affichage */;
  }

  const REHAB = {
    epaule: {
      aigu: [['scap_setting', _t('2 × 10 × 10 s')], ['er_iso_wall', _t('5 × 45 s à 30-50 % (chaque côté atteint)')], ['abd_iso_wall', _t('5 × 45 s à 30-50 %')]],
      reeducation: [['er_iso_wall', _t('3 × 45 s à 50-70 %')], ['er_band_side', _t('3 × 15, retour en 3 s')], ['er_sidelying', '3 × 12'], ['prone_ytw', _t('2 × 8 de chaque lettre')], ['wall_slide', '2 × 10']],
      reathletisation: [['er_9090_band', '3 × 12'], ['er_sidelying', _t('3 × 10, plus lourd')], ['pushup_plus', '3 × 12'], ['face_pull', '3 × 15'], ['kb_bottoms_up', _t('3 × 20 m par bras')]],
      retour: [['er_eccentric', _t('3 × 8, descente 4 s')], ['ball_wall', _t('3 × 30 s')], ['bear_crawl', _t('3 × 15 m')], ['er_9090_band', '2 × 15']],
    },
    cou: {
      aigu: [['chin_tuck', _t('3 × 10 × 5 s')], ['neck_mob', _t('2 min, sans douleur')], ['scap_setting', _t('2 × 10 × 10 s')], ['breathing', _t('3 min')]],
      reeducation: [['chin_tuck', _t('3 × 10 × 10 s')], ['dnf_lift', _t('3 × 5 × 10 s')], ['neck_iso_manual', _t('4 directions × 3 × 10 s à 30-50 %')], ['band_row', '3 × 15'], ['prone_ytw', '2 × 8']],
      reathletisation: [['neck_iso_manual', _t('4 directions × 3 × 15 s à 70 %')], ['neck_iso_band', _t('4 directions × 3 × 15 s')], ['shrug', '3 × 12'], ['face_pull', '3 × 15']],
      retour: [['neck_iso_band', _t('4 directions × 4 × 15 s, effort fort')], ['shrug', _t('4 × 8 lourd')], ['dnf_lift', _t('2 × 5 × 15 s')]],
    },
    genou: {
      aigu: [['wall_sit', _t('5 × 30 s, angle confortable')], ['balance_sl', _t('3 × 30 s')]],
      reeducation: [['spanish_squat', _t('5 × 45 s')], ['sl_glute_bridge', '3 × 12'], ['balance_sl', _t('3 × 30 s')]],
      reathletisation: [['sl_squat_box', '3 × 8'], ['rfess_pdc', _t('3 × 10, descente 3 s')], ['balance_sl', _t('3 × 30 s yeux fermés')]],
      retour: [['sl_squat_box', _t('3 × 8 lesté')], ['broad_jump', _t('3 × 3, réception tenue')], ['cod_505', _t('4 × 1 à 80 %')]],
    },
    lombaire: {
      aigu: [['mcgill_curlup', _t('3 × 5 × 10 s')], ['bird_dog', _t('3 × 6 × 5 s')], ['breathing', _t('3 min')]],
      reeducation: [['mcgill_curlup', _t('3 × 6 × 10 s')], ['bird_dog', '3 × 8'], ['dead_bug', '3 × 8'], ['sl_glute_bridge', '3 × 10']],
      reathletisation: [['pallof', '3 × 10'], ['side_plank', _t('3 × 30 s')], ['suitcase_carry', _t('3 × 20 m')]],
      retour: [['pallof', '3 × 12'], ['suitcase_carry', _t('3 × 30 m lourd')], ['side_plank', _t('3 × 45 s')]],
    },
    ischios: {
      aigu: [['ham_iso_bridge', _t('5 × 20 s, effort léger')], ['sl_glute_bridge', '2 × 10']],
      reeducation: [['ham_iso_bridge', _t('5 × 30 s')], ['sl_glute_bridge', '3 × 12'], ['ham_slider', _t('3 × 6, descente lente')]],
      reathletisation: [['sl_rdl', '3 × 8'], ['ham_slider', '3 × 8'], ['nordic', _t('2 × 4, amplitude partielle')]],
      retour: [['nordic', '3 × 5'], ['sl_rdl', _t('3 × 8 lourd')], ['accel_20', _t('4 × 20 m à 90 %')]],
    },
    cheville: {
      aigu: [['calf_iso', _t('4 × 30 s, sans douleur')], ['balance_sl', _t('3 × 20 s, si appui possible')]],
      reeducation: [['calf_raise_sl', '3 × 12'], ['balance_sl', _t('3 × 30 s')], ['tib_raise', '3 × 15']],
      reathletisation: [['pogo', '3 × 15'], ['calf_raise_sl', _t('3 × 15 lesté')], ['balance_sl', _t('3 × 30 s sur coussin')]],
      retour: [['pogo', '4 × 20'], ['cod_505', _t('4 × 1 à 90 %')], ['calf_raise_sl', _t('3 × 12 lourd')]],
    },
    mollet: {
      aigu: [['calf_iso', _t('5 × 30 s')]],
      reeducation: [['calf_raise_sl', _t('3 × 12, descente 3 s')], ['soleus_raise', '3 × 15']],
      reathletisation: [['calf_raise_sl', _t('4 × 10 lesté')], ['soleus_raise', _t('3 × 12 lourd')], ['pogo', '3 × 10']],
      retour: [['pogo', '4 × 20'], ['calf_raise_sl', _t('3 × 12 lourd')]],
    },
    aine: {
      aigu: [['adductor_squeeze', _t('5 × 10 s à 30 %')]],
      reeducation: [['adductor_squeeze', _t('5 × 10 s à 60 %')], ['copenhagen_court', _t('3 × 15 s')]],
      reathletisation: [['copenhagen_court', _t('3 × 8 rép.')], ['copenhagen', _t('2 × 15 s')]],
      retour: [['copenhagen', _t('3 × 8 rép.')], ['cod_505', _t('4 × 1 à 90 %')]],
    },
    quadriceps: {
      aigu: [['wall_sit', _t('4 × 20 s, angle confortable')]],
      reeducation: [['spanish_squat', _t('4 × 45 s')], ['step_up', _t('3 × 10 léger')]],
      reathletisation: [['rfess_pdc', '3 × 10'], ['sl_squat_box', '3 × 8']],
      retour: [['rfess', '3 × 8'], ['accel_20', _t('4 × 20 m')]],
    },
    poignet: { aigu: [], reeducation: [], reathletisation: [], retour: [] },
  };

  /* ================= PHASE DE LA SAISON ================= */
  function sortedMatches(state) {
    return (state.profile.matches || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  }

  function weekContext(state, monday) {
    const sunday = D.add(monday, 6);
    const ms = sortedMatches(state);
    const inWeek = ms.filter(m => m.date >= monday && m.date <= sunday);
    const next = ms.find(m => m.date >= monday) || null;
    const prev = ms.slice().reverse().find(m => m.date < monday) || null;
    const daysToNext = next ? D.diff(next.date, monday) : null;
    const daysSincePrev = prev ? D.diff(monday, prev.date) : null;
    const inSeason = prev && daysSincePrev <= 21 && next && daysToNext <= 21;
    let phase, weeksOut = null, deload = false;

    if (inWeek.length) {
      phase = inSeason || (prev && daysSincePrev <= 21) ? 'saison' : 'affutage';
    } else if (inSeason) {
      phase = 'saison_bye';
    } else if (!next) {
      phase = prev && daysSincePrev <= 28 ? 'transition' : 'gpp';
    } else {
      weeksOut = Math.ceil(daysToNext / 7);
      if (weeksOut <= 1) phase = 'affutage';
      else if (weeksOut <= 4) phase = 'puissance';
      else if (weeksOut <= 8) phase = 'force';
      else phase = 'gpp';
      if (weeksOut === 5 || weeksOut === 9 || (weeksOut > 12 && weeksOut % 4 === 1)) deload = true;
      // Pas de semaine allégée pendant les 3 premières semaines du programme.
      const start = D.monday(state.createdAt || D.today());
      if (D.diff(monday, start) < 21) deload = false;
      if (prev && daysSincePrev <= 21 && phase !== 'affutage') phase = 'saison_bye';
    }
    const nextIs7 = next && next.type === '7' && daysToNext !== null && daysToNext <= 28;
    return { monday, sunday, phase, weeksOut, deload, next, prev, inWeek, daysToNext, nextIs7 };
  }

  /* ================= PRESCRIPTIONS ================= */
  const RX = {
    gpp:        { power: [3, '5'], main: [4, '6-8', 0.72, 7, _t('2 min')], main2: [3, '8', 0.68, 7, _t('2 min')], acc: [3, '10-12', null, 7, _t('75 s')] },
    force:      { power: [4, '3'], main: [5, '4-5', 0.82, 8, _t('3 min')], main2: [4, '5', 0.78, 8, _t('2-3 min')], acc: [3, '6-8', null, 8, _t('90 s')] },
    puissance:  { power: [5, '3'], main: [4, '3', 0.87, 8, _t('3 min')], main2: [3, '3-4', 0.8, 8, _t('2-3 min')], acc: [3, '6', null, 7, _t('90 s')] },
    affutage:   { power: [3, '3'], main: [3, '2-3', 0.82, 7, _t('3 min')], main2: [2, '3', 0.75, 7, _t('2 min')], acc: [2, '6', null, 6, _t('90 s')] },
    saison:     { power: [3, '3'], main: [3, '3', 0.85, 8, _t('3 min')], main2: [3, '4', 0.8, 8, _t('2-3 min')], acc: [2, '6-8', null, 7, _t('90 s')] },
    saison_bye: { power: [4, '3'], main: [4, '4', 0.82, 8, _t('3 min')], main2: [3, '5', 0.78, 8, _t('2-3 min')], acc: [3, '8', null, 7, _t('90 s')] },
    transition: { power: [2, '5'], main: [3, '8-10', 0.6, 6, _t('90 s')], main2: [3, '10', 0.55, 6, _t('90 s')], acc: [2, '12', null, 6, _t('60 s')] },
  };
  const PREV_RX = {
    nordic: { gpp: '3 × 5', force: '3 × 4', puissance: '2 × 4', affutage: '1 × 4', saison: '2 × 3', saison_bye: '3 × 4', transition: '2 × 5' },
    copenhagen: { gpp: _t('3 × 20 s par côté'), force: _t('3 × 6 rép. par côté'), puissance: _t('2 × 6 rép.'), affutage: _t('1 × 6 rép.'), saison: _t('2 × 5 rép.'), saison_bye: _t('3 × 6 rép.'), transition: _t('2 × 20 s') },
    copenhagen_court: { _: _t('3 × 20 s par côté') },
    calf_raise_sl: { _: _t('3 × 12 par jambe, descente 3 s') },
    soleus_raise: { _: '3 × 15' },
    tib_raise: { _: '2 × 20' },
    neck_iso_manual: { _: _t('4 directions × 3 × 10 s') },
    neck_iso_band: { _: _t('4 directions × 3 × 15 s') },
    face_pull: { _: '3 × 15' },
    band_pull_apart: { _: '3 × 20' },
    er_band_side: { _: '2 × 15' },
    pallof: { _: _t('3 × 10 par côté') },
    dead_bug: { _: _t('3 × 8 par côté') },
    side_plank: { _: _t('3 × 30 s par côté') },
    suitcase_carry: { _: _t('3 × 20 m par main') },
    bird_dog: { _: _t('2 × 8 par côté') },
    ham_iso_bridge: { _: _t('3 × 30 s') },
    sl_glute_bridge: { _: _t('3 × 10 par jambe') },
    ham_slider: { _: '3 × 8' },
    landing_drill: { _: _t('3 × 5 réceptions') },
    band_walk: { _: _t('2 × 12 pas de chaque côté') },
    sl_hop_stick: { _: _t('3 × 3 par jambe') },
  };

  function buildRx(state, ctx, role, exo, mod) {
    const phase = ctx.phase;
    if (role === 'prev' || role === 'core' || role === 'neck') {
      const t = PREV_RX[exo.id];
      let text = t ? (t[phase] || t._ || '2 × 10') : '2 × 10';
      if (role === 'neck' && ctx.emph.cou >= 2 && exo.id.startsWith('neck_')) text = _t('4 directions × 4 × 15 s');
      return { text };
    }
    const base = (RX[phase] || RX.gpp)[role];
    if (!base) return { text: '' };
    let [sets, reps, pct, rpe, rest] = base;
    const lvl = LEVELS.find(l => l.id === state.profile.level);
    if (lvl && lvl.vol < 1) sets = Math.max(2, Math.round(sets * lvl.vol));
    if (ctx.deload) { sets = Math.max(2, Math.round(sets * 0.6)); if (pct) pct -= 0.1; if (rpe) rpe -= 2; }
    if (mod === 'moyen') { sets = Math.max(2, sets - 1); if (pct) pct -= 0.05; if (rpe) rpe -= 1; }
    if (ctx.light) { sets = Math.max(2, sets - 1); if (pct) pct -= 0.05; }
    if (role === 'power') return { text: sets + ' × ' + reps + _t(' – vitesse maximale, récupération complète'), sets, reps };
    let kg = null;
    if (exo.rm && pct) {
      const m = currentMax(state, exo.rm);
      if (m > 0) kg = Math.round((m * exo.ratio * pct) / 2.5) * 2.5;
    }
    if (exo.id === 'pullup' || exo.id === 'chinup') {
      const max = Number((state.profile.maxes || {}).pullups) || 0;
      if (max >= 12 && role !== 'acc') reps = reps + _t(' (lesté)');
    }
    let text = sets + ' × ' + reps;
    if (kg) text += ' @ ' + kg + ' kg' + (exo.perHand ? _t(' par main') : '');
    else if (pct && exo.rm) text += ' @ ' + Math.round(pct * 100) + _t(' % du max');
    if (rpe) text += _t(' – RPE ') + rpe;
    if (rest) text += _t(' – repos ') + rest;
    return { text, sets, reps, kg, rpe };
  }

  /* ================= MODÈLES DE SÉANCE ================= */
  const TYPES = {
    FORCE_BAS: { label: _t('Force – bas du corps'), icon: '🦵', place: 'salle', min: 60 },
    FORCE_HAUT: { label: _t('Force – haut du corps'), icon: '💪', place: 'salle', min: 55 },
    TOTAL: { label: _t('Force – corps complet'), icon: '🏋️', place: 'salle', min: 60 },
    VITESSE: { label: _t('Vitesse & appuis'), icon: '⚡', place: 'terrain', min: 45 },
    COND: { label: _t('Conditionnement rugby'), icon: '🫁', place: 'terrain', min: 40 },
    PREV: { label: _t('Prévention & soins'), icon: '🩹', place: 'maison', min: 25 },
    PRIMER: { label: _t('Activation pré-match'), icon: '🔥', place: 'terrain', min: 25 },
    RECUP: { label: _t('Récupération active'), icon: '🧘', place: 'maison', min: 30 },
  };

  function templates(ctx, profile) {
    const ph = ctx.phase;
    const clean = profile.knowsClean && (ph === 'force' || ph === 'puissance' || ph === 'saison_bye');
    const em = ctx.emph;
    const T = {};
    T.FORCE_BAS = [
      { block: _t('Échauffement'), fixed: 'ramp_bas', text: _t('8-10 min') },
      { block: _t('Puissance'), role: 'power', opts: (clean ? ['hang_power_clean'] : []).concat(ph === 'gpp' ? ['broad_jump', 'box_jump', 'cmj'] : ['trap_bar_jump', 'box_jump', 'cmj', 'broad_jump']) },
      { block: _t('Force'), role: 'main', opts: ['back_squat', 'front_squat', 'leg_press', 'goblet_squat', 'rfess_pdc', 'sl_squat_box'] },
      { block: _t('Force'), role: 'main2', opts: ['trap_bar_dl', 'rdl', 'hip_thrust', 'sl_glute_bridge'] },
      { block: _t('Force'), role: 'acc', opts: ['rfess', 'step_up', 'rfess_pdc', 'sl_squat_box'] },
      { block: _t('Prévention'), role: 'prev', opts: ['nordic', 'ham_slider', 'ham_iso_bridge'] },
      { block: _t('Prévention'), role: 'prev', opts: ph === 'gpp' || ph === 'transition' ? ['copenhagen_court', 'adductor_squeeze'] : ['copenhagen', 'copenhagen_court'] },
      { block: _t('Prévention'), role: 'prev', opts: ['soleus_raise', 'calf_raise_sl'] },
      { block: _t('Prévention genou'), role: 'prev', opts: em.genou ? ['landing_drill', 'band_walk'] : [] },
      { block: _t('Gainage'), role: 'core', opts: ['pallof', 'dead_bug'] },
    ];
    T.FORCE_HAUT = [
      { block: _t('Échauffement'), fixed: 'ramp_haut', text: _t('8-10 min') },
      { block: _t('Puissance'), role: 'power', opts: ['mb_chest_pass', 'plyo_pushup', 'mb_rot_throw'] },
      { block: _t('Force'), role: 'main', opts: ['bench', 'db_bench', 'floor_press', 'landmine_press', 'pushup'] },
      { block: _t('Force'), role: 'main2', opts: ['pullup', 'chinup', 'band_pullup', 'inverted_row', 'db_row', 'band_row'] },
      { block: _t('Force'), role: 'acc', opts: ['incline_db', 'landmine_press', 'floor_press', 'pushup'] },
      { block: _t('Force'), role: 'acc', opts: ['db_row', 'cable_row', 'inverted_row', 'band_row'] },
      { block: _t('Cou'), role: 'neck', opts: em.cou >= 2 ? ['neck_iso_band', 'neck_iso_manual'] : ['neck_iso_manual', 'chin_tuck'] },
      { block: _t('Épaule'), role: 'prev', opts: ['face_pull', 'band_pull_apart', 'er_band_side'] },
      { block: _t('Gainage'), role: 'core', opts: ['side_plank', 'suitcase_carry', 'dead_bug'] },
    ];
    T.TOTAL = [
      { block: _t('Échauffement'), fixed: 'ramp_bas', text: _t('8-10 min') },
      { block: _t('Puissance'), role: 'power', opts: (clean ? ['hang_power_clean'] : []).concat(['kb_swing', 'trap_bar_jump', 'broad_jump', 'cmj']) },
      { block: _t('Force'), role: 'main', opts: ['trap_bar_dl', 'front_squat', 'back_squat', 'leg_press', 'hip_thrust'] },
      { block: _t('Force'), role: 'main2', opts: ['db_bench', 'landmine_press', 'floor_press', 'pushup'] },
      { block: _t('Force'), role: 'main2', opts: ['chinup', 'pullup', 'band_pullup', 'db_row', 'band_row'] },
      { block: _t('Force'), role: 'acc', opts: ['rfess', 'step_up', 'sl_rdl', 'rfess_pdc'] },
      { block: _t('Prévention'), role: 'prev', opts: ['nordic', 'ham_slider', 'ham_iso_bridge'] },
      { block: _t('Cou'), role: 'neck', opts: ['neck_iso_manual', 'chin_tuck'] },
      { block: _t('Gainage'), role: 'core', opts: ['suitcase_carry', 'pallof', 'dead_bug'] },
    ];
    const vmaxRx = { gpp: _t('3 × 20 m à 90 %'), force: _t('4 × 20 m'), puissance: _t('5 × 20 m'), affutage: _t('3 × 20 m'), saison: _t('3 × 20 m'), saison_bye: _t('4 × 20 m'), transition: _t('2 × 20 m à 85 %') };
    T.VITESSE = [
      { block: _t('Échauffement'), fixed: 'ramp_vitesse', text: _t('12-15 min') },
      { block: _t('Pliométrie'), role: 'fixed', opts: ['pogo'], text: _t('3 × 15 contacts') },
      { block: _t('Pliométrie'), role: 'fixed', opts: em.genou ? ['sl_hop_stick', 'landing_drill'] : [], text: _t('3 × 3 par jambe, réception tenue 2 s') },
      { block: _t('Pliométrie'), role: 'fixed', opts: ph === 'puissance' || ph === 'saison_bye' ? ['bounds', 'broad_jump'] : ['broad_jump', 'cmj'], text: ph === 'puissance' ? _t('3 × 20 m') : '3 × 3' },
      { block: _t('Accélération'), role: 'fixed', opts: ph === 'gpp' || ph === 'transition' ? ['accel_10'] : ['accel_20', 'accel_10'], text: ph === 'gpp' ? _t('6 × 10 m, récup 90 s') : _t('5 × 20 m, récup 2 min') },
      { block: _t('Vitesse max'), role: 'fixed', opts: em.vmax >= 2 ? ['flying_20'] : [], text: vmaxRx[ph] + _t(', récup 3-4 min') },
      { block: _t('Changements de direction'), role: 'fixed', opts: em.cod >= 2 ? ['sidestep', 'cod_505'] : ['cod_505'], text: _t('4 × 2 (chaque côté), récup 90 s') },
      { block: _t('Ischios'), role: 'prev', opts: ['ham_iso_bridge'] },
    ];
    const condOpts = (function () {
      if (ph === 'transition') return [['easy_bike', _t('30 min facile')], ['pool', _t('30 min')]];
      if (ph === 'gpp') return [['tempo_runs', _t('2 × 6 × 100 m, récup 50 m marche')], ['ift_3015', _t('2 × 6 min (15 s / 15 s)')]];
      if (ph === 'force') return [['ift_3015', _t('3 × 6 min (15 s / 15 s), récup 3 min')], ['rhie', _t('2 × 4 efforts, récup 3 min')]];
      const rsaDose = ctx.nextIs7 ? _t('3 × 6 × 30 m, récup 4 min') : _t('2 × 6 × 30 m, récup 4 min');
      return [['rhie', _t('3 × 4 efforts, récup 3 min')], ['rsa', rsaDose]];
    })();
    T.COND = [{ block: _t('Échauffement'), fixed: 'ramp_vitesse', text: _t('10-12 min') }]
      .concat(condOpts.map(([id, text]) => ({ block: _t('Conditionnement'), role: 'fixed', opts: [id, 'bike_int', 'rower_int', 'easy_bike'], text })))
      .concat([{ block: _t('Gainage'), role: 'core', opts: ['dead_bug', 'bird_dog'] }]);
    T.PREV = [
      { block: _t('Mobilité'), fixed: 'mobility_flow', text: _t('6-8 min') },
      { block: _t('Cou'), role: 'neck', opts: ['neck_iso_manual', 'chin_tuck'] },
      { block: _t('Épaule'), role: 'prev', opts: ['band_pull_apart', 'er_band_side', 'prone_ytw'] },
      { block: _t('Bas du corps'), role: 'prev', opts: ['copenhagen_court', 'adductor_squeeze'] },
      { block: _t('Bas du corps'), role: 'prev', opts: ['calf_raise_sl', 'calf_iso'] },
      { block: _t('Bas du corps'), role: 'prev', opts: ['tib_raise'] },
      { block: _t('Gainage'), role: 'core', opts: ['dead_bug', 'bird_dog'] },
    ];
    T.PRIMER = [
      { block: _t('Échauffement'), fixed: 'ramp_vitesse', text: _t('10 min') },
      { block: _t('Activation'), role: 'fixed', opts: ['cmj', 'pogo'], text: _t('3 × 2, qualité maximale') },
      { block: _t('Activation'), role: 'fixed', opts: ['accel_10'], text: _t('3 × 10 m à 95 %, récup complète') },
      { block: _t('Activation'), role: 'fixed', opts: ['mb_chest_pass', 'pushup'], text: _t('2 × 3 explosifs') },
    ];
    T.RECUP = [
      { block: _t('Cardio léger'), role: 'fixed', opts: ['easy_bike', 'pool'], text: _t('20-30 min facile') },
      { block: _t('Mobilité'), fixed: 'mobility_flow', text: _t('10 min') },
      { block: _t('Récupération'), fixed: 'foam_roll', text: _t('8 min') },
      { block: _t('Récupération'), fixed: 'breathing', text: _t('5 min') },
    ];
    return T;
  }

  function equipSet(profile, place) {
    if (place === 'salle') return null; // tout est disponible
    const s = new Set(['aucun', 'terrain']);
    (profile.homeEquip || []).forEach(e => s.add(e));
    return s;
  }

  function canUse(exo, eq) { return !eq || exo.equip.some(x => eq.has(x)); }

  /* ================= CONSTRUCTION D'UNE SÉANCE ================= */
  function buildSession(state, ctx, type, place, opts) {
    opts = opts || {};
    const profile = state.profile;
    const allow = allowedLoads(profile);
    const eq = equipSet(profile, place === 'terrain' ? (profile.gym ? 'salle' : 'maison') : place);
    const T = templates(ctx, profile)[type];
    const items = [];
    const notes = [];
    const used = new Set();
    const mod = opts.readiness;

    // Bloc soins des blessures, juste après l'échauffement.
    const rehab = [];
    const rehabZones = new Set();
    if (type !== 'PRIMER') {
      activeInjuries(profile).forEach(inj => {
        // Exercices donnés par le kiné : ils remplacent le protocole automatique (l'avis du soignant passe avant).
        if (hasKine(inj)) {
          rehabZones.add(inj.zone);
          if (inj.exoMode === 'apart') notes.push(_t('Exos du kiné pour ') + injLabel(inj) + _t(' : à faire à part (liste de l’accueil ou onglet Santé).'));
          else kineItems(inj).forEach(it => rehab.push(it));
          return;
        }
        const full = ((REHAB[inj.zone] || {})[inj.stage]) || [];
        // Séance de soins ou de récupération : protocole complet. Autres séances : 3 exercices clés.
        const list = type === 'PREV' || type === 'RECUP' ? full : full.slice(0, 3);
        if (full.length) rehabZones.add(inj.zone);
        list.forEach(([id, text]) => {
          const e = EXO[id];
          if (!e || used.has(id) || !canUse(e, eq)) return;
          used.add(id);
          rehab.push({ block: _t('Soins : ') + injLabel(inj), id, rx: { text }, rehab: true });
        });
        if (!list.length) notes.push(_t('Pas de protocole automatique pour : ') + injLabel(inj) + '. Suivez les consignes de votre kiné.');
      });
    }

    T.forEach((slot, idx) => {
      if (slot.fixed) {
        const e = EXO[slot.fixed];
        items.push({ block: slot.block, id: slot.fixed, rx: { text: slot.text || '' } });
        used.add(slot.fixed);
        if (idx === 0 && rehab.length) items.push(...rehab);
        return;
      }
      let chosen = null, firstBlocked = null, blockedReasons = [];
      for (const id of slot.opts) {
        const e = EXO[id];
        if (!e || used.has(id)) continue;
        if (!canUse(e, eq)) continue;
        if (e.requiresClean && !profile.knowsClean) continue;
        const conflict = injuryConflict(e, allow, profile);
        if (conflict.length) { if (!firstBlocked) { firstBlocked = e; blockedReasons = conflict; } continue; }
        chosen = e; break;
      }
      if (chosen) {
        used.add(chosen.id);
        const rx = slot.role === 'fixed' ? { text: slot.text } : buildRx(state, ctx, slot.role, chosen, mod);
        const it = { block: slot.block, id: chosen.id, rx, role: slot.role };
        if (firstBlocked) it.sub = { from: firstBlocked.name, why: blockedReasons.join(', ') };
        items.push(it);
      } else if (firstBlocked && !(slot.block === 'Cou' && rehabZones.has('cou')) && !(slot.block === 'Épaule' && rehabZones.has('epaule'))) {
        notes.push(_t('Retiré : ') + firstBlocked.name + ' (' + blockedReasons.join(', ') + _t('). Aucune alternative sûre avec le matériel disponible.'));
      }
      if (idx === 0 && rehab.length && !items.some(i => i.rehab)) items.push(...rehab);
    });
    if (rehab.length && !items.some(i => i.rehab)) items.unshift(...rehab);

    const t = TYPES[type];
    return { type, label: t.label, icon: t.icon, place, minutes: opts.minutes || t.min, items, notes, phase: ctx.phase, deload: ctx.deload };
  }

  /* ================= PLANIFICATION DE LA SEMAINE ================= */
  function sessionsWanted(ctx, profile) {
    const teamCount = (profile.week || []).filter(d => d.team).length;
    const p = ctx.phase;
    let list;
    if (p === 'gpp') list = ['FORCE_BAS', 'FORCE_HAUT', 'TOTAL', 'VITESSE', 'COND'];
    else if (p === 'force') list = ['FORCE_BAS', 'FORCE_HAUT', 'TOTAL', 'VITESSE', 'COND'];
    else if (p === 'puissance') list = ['FORCE_BAS', 'VITESSE', 'FORCE_HAUT', 'COND', 'TOTAL'];
    else if (p === 'affutage') list = ctx.inWeek.length ? ['FORCE_BAS', 'RECUP', 'PRIMER', 'FORCE_HAUT'] : ['FORCE_BAS', 'VITESSE', 'FORCE_HAUT'];
    else if (p === 'saison') list = ['RECUP', 'FORCE_BAS', 'FORCE_HAUT', 'PRIMER'];
    else if (p === 'saison_bye') list = ['FORCE_BAS', 'FORCE_HAUT', 'VITESSE', 'TOTAL'];
    else list = ['TOTAL', 'COND', 'PREV'];
    // Les entraînements d'équipe apportent déjà du conditionnement et de la vitesse.
    if (teamCount >= 2) list = list.filter(t => t !== 'COND' || p === 'gpp');
    if (teamCount >= 3) list = list.filter(t => t !== 'COND');
    const max = Number(profile.maxSessions) || 4;
    return list.slice(0, max);
  }

  const HEAVY_LEGS = ['FORCE_BAS', 'TOTAL', 'VITESSE', 'COND'];

  function scoreDay(type, day, plan, ctx) {
    const avail = day.solo; // 'none' | 'maison' | 'salle'
    if (!avail || avail === 'none') return -99;
    if (day.match) return -99;
    if (day.sessions.length) return -99;
    const toNext = day.toNext, fromPrev = day.fromPrev;
    if (toNext === 1 && type !== 'PRIMER') return -99;
    if (fromPrev === 1 && type !== 'RECUP' && type !== 'PREV') return -99;
    let s = 3;
    const neighbors = [plan[day.i - 1], plan[day.i + 1]].filter(Boolean);
    const near = t => neighbors.some(n => n.sessions.some(x => x.type === t));
    switch (type) {
      case 'FORCE_BAS':
        if (toNext !== null) { if (toNext === 2 || toNext === 3) s -= toNext === 2 ? 99 : 2; if (toNext >= 4 && toNext <= 5) s += 3; }
        if (fromPrev === 2) s -= 1;
        if (near('FORCE_BAS') || near('TOTAL')) s -= 4;
        if (near('VITESSE')) s -= 1;
        if (day.team) s -= 1;
        break;
      case 'FORCE_HAUT':
        if (toNext !== null && toNext >= 2 && toNext <= 3) s += 2;
        if (near('FORCE_HAUT') || near('TOTAL')) s -= 2;
        break;
      case 'TOTAL':
        if (toNext !== null && toNext <= 3) s -= 99;
        if (near('FORCE_BAS') || near('TOTAL')) s -= 4;
        if (near('FORCE_HAUT')) s -= 1;
        break;
      case 'VITESSE':
        if (toNext !== null && toNext <= 2) s -= 99;
        if (day.team) s -= 3;
        if (plan[day.i - 1] && plan[day.i - 1].sessions.some(x => x.type === 'FORCE_BAS' || x.type === 'TOTAL')) s -= 3;
        if (plan[day.i - 1] && (plan[day.i - 1].team || plan[day.i - 1].match)) s -= 1;
        break;
      case 'COND':
        if (toNext !== null && toNext <= 2) s -= 99;
        if (day.team) s -= 4;
        if (near('VITESSE')) s -= 1;
        break;
      case 'PRIMER':
        if (toNext === 1) s += 4; else if (toNext === 2) s += 1; else s -= 99;
        break;
      case 'RECUP':
        if (fromPrev === 1) s += 4; else if (fromPrev === 2) s += 2; else s -= 2;
        break;
      case 'PREV':
        s = 1;
        break;
    }
    const needsGym = ['FORCE_BAS', 'FORCE_HAUT', 'TOTAL'].includes(type);
    if (needsGym && avail !== 'salle') s -= 2;
    return s;
  }

  function planWeek(state, monday) {
    const profile = state.profile;
    const ctx = weekContext(state, monday);
    ctx.emph = emphasis(profile);
    const ms = sortedMatches(state);
    const plan = [];
    for (let i = 0; i < 7; i++) {
      const date = D.add(monday, i);
      const wk = (profile.week || [])[i] || {};
      const match = ms.find(m => m.date === date) || null;
      const nextM = ms.find(m => m.date > date);
      const prevM = ms.slice().reverse().find(m => m.date < date);
      plan.push({
        i, date, dow: i, match, team: !!wk.team, solo: wk.solo || 'none', minutes: Number(wk.minutes) || Number(profile.sessionMinutes) || 60,
        toNext: nextM ? D.diff(nextM.date, date) : null,
        fromPrev: prevM ? D.diff(date, prevM.date) : null,
        sessions: [],
      });
    }
    const useImport = RC.programActive && RC.programActive(profile);
    const wanted = useImport ? [] : sessionsWanted(ctx, profile);
    const missing = [];
    if (useImport) RC.applyProgram(state, plan, ctx);
    wanted.forEach(type => {
      let best = null, bestS = -5;
      plan.forEach(day => { const s = scoreDay(type, day, plan, ctx); if (s > bestS) { bestS = s; best = day; } });
      if (best) {
        let place = TYPES[type].place;
        if (place === 'salle') place = best.solo === 'salle' ? 'salle' : 'maison';
        if (place === 'maison' && best.solo === 'salle') place = 'maison';
        best.sessions.push({ type, place, label: TYPES[type].label, icon: TYPES[type].icon });
      } else missing.push(TYPES[type].label);
    });
    // Jours libres restants : séance courte de prévention si une blessure est active.
    if (activeInjuries(profile).length && ctx.phase !== 'transition') {
      plan.forEach(day => {
        if (!day.match && !day.sessions.length && day.solo !== 'none' && day.toNext !== 1 && !(useImport && day.fromPrev === 1)) {
          day.sessions.push({ type: 'PREV', place: 'maison', label: TYPES.PREV.label, icon: TYPES.PREV.icon, optional: true });
        }
      });
    }
    applyChanges(state, plan);
    return { ctx, days: plan, missing };
  }

  /* ================= SEMAINE MODULABLE : REPORTS, ANNULATIONS, SÉANCES LIBRES ================= */
  // state.changes['date|clé'] = { act: 'move', to } | { act: 'cancel', reason } | { act: 'replace', log }
  // La clé désigne la séance prévue par le plan (date d'origine). Les séances libres sont des bilans de type « LIBRE:… ».
  const sKey = s => (s.type === 'IMPORT' ? 'IMPORT:' + s.idx : s.type);
  const CANCEL_REASONS = [
    ['fatigue', _t('Fatigue'), '😴'], ['blessure', _t('Blessure / douleur'), '🩹'], ['malade', _t('Malade'), '🤒'],
    ['temps', _t('Pas le temps'), '⏱️'], ['meteo', _t('Météo'), '🌧️'], ['autre', _t('Autre'), '…'],
  ];
  // Une annulation excuse la séance (ne compte pas comme manquée) en mode cool, ou pour blessure / maladie.
  const excused = (profile, reason) => (profile.trainMode || 'soft') !== 'hard' || reason === 'blessure' || reason === 'malade';
  function applyChanges(state, plan) {
    const ch = state.changes || {};
    plan.forEach(d => { d.cancelled = []; d.replaced = []; d.free = []; });
    const byDate = Object.fromEntries(plan.map(d => [d.date, d]));
    // 1. Reports : la séance quitte son jour d'origine et rejoint le jour choisi (même semaine).
    plan.forEach(d => {
      d.sessions = d.sessions.filter(s => {
        const c = ch[d.date + '|' + sKey(s)];
        if (!c || c.act !== 'move' || !byDate[c.to] || c.to === d.date) return true;
        byDate[c.to].sessions.push(Object.assign({}, s, { movedFrom: d.date }));
        return false;
      });
    });
    // 2. Annulations et remplacements (sur la place actuelle de la séance).
    plan.forEach(d => {
      d.sessions = d.sessions.filter(s => {
        const c = ch[d.date + '|' + sKey(s)];
        if (!c || c.act === 'move') return true;
        const x = Object.assign({}, s, { change: c });
        if (c.act === 'cancel') { x.excused = excused(state.profile, c.reason); d.cancelled.push(x); return false; }
        if (c.act === 'replace') { d.replaced.push(x); return false; }
        return true;
      });
    });
    // 3. Séances libres notées (en plus ou à la place d'une séance prévue).
    (state.logs || []).forEach(l => { if (String(l.type).startsWith('LIBRE:') && byDate[l.date]) byDate[l.date].free.push(l); });
  }
  // Séances prévues comptées dans l'assiduité : prévues + remplacées + annulées non excusées.
  function plannedCount(days) {
    return days.reduce((a, d) => a + d.sessions.filter(s => !s.optional).length
      + (d.replaced || []).filter(s => !s.optional).length
      + (d.cancelled || []).filter(s => !s.optional && !s.excused).length, 0);
  }

  /* ================= BILANS : DOULEURS SIGNALÉES ET CHARGE ================= */
  // Toutes les douleurs notées : bilans de séance (zones cochées) et suivi des zones déjà signalées.
  function painReports(state) {
    const out = [];
    const fromId = (id, date, level) => { const m = /^pf_([a-z]+)_([a-z]+)$/.exec(id); if (m) out.push({ date, zone: m[1], side: m[2], level: Number(level) || 0 }); };
    (state.logs || []).forEach(l => {
      (l.pains || []).forEach(p => out.push({ date: l.date, zone: p.zone, side: p.side || 'na', level: Number(p.level) || 0, when: p.when }));
      Object.keys(l.pain || {}).forEach(id => fromId(id, l.date, l.pain[id]));
    });
    Object.keys(state.wellness || {}).forEach(d => { const pn = state.wellness[d].pain || {}; Object.keys(pn).forEach(id => fromId(id, d, pn[id])); });
    return out;
  }

  // Une douleur ≥ 4/10 hors blessure déclarée : la zone est ménagée 7 jours après le dernier signalement.
  // ≥ 7/10 : traitée comme une atteinte aiguë. Une note 0-3 lève la restriction.
  function painFlags(state, today) {
    today = today || D.today();
    const declared = (state.profile.injuries || []).filter(i => i.active !== false);
    const groups = {};
    painReports(state).filter(r => r.date <= today && D.diff(today, r.date) <= 14).forEach(r => {
      const k = r.zone + '_' + r.side; (groups[k] = groups[k] || []).push(r);
    });
    const flags = [];
    Object.keys(groups).forEach(k => {
      const g = groups[k].sort((a, b) => a.date.localeCompare(b.date));
      const last = g[g.length - 1];
      if (!ZONE[last.zone] || last.level < 4 || D.diff(today, last.date) > 7) return;
      const sideOk = i => !i.side || i.side === 'na' || last.side === 'na' || i.side === last.side || i.side === 'gd';
      if (declared.some(i => i.zone === last.zone && sideOk(i))) return; // déjà suivie comme blessure
      const strong = g.filter(r => r.level >= 4);
      flags.push({
        id: 'pf_' + k, zone: last.zone, side: last.side, type: _t('Douleur signalée'), temp: true,
        stage: last.level >= 7 || last.when === 'choc' && last.level >= 5 ? 'aigu' : 'reeducation',
        pain: last.level, since: strong[0].date, last: last.date, until: D.add(last.date, 7),
        reports: g.filter(r => r.level >= 3).length,
      });
    });
    return flags;
  }

  // Charge de séance = effort ressenti (RPE) × durée (méthode sRPE de Foster).
  function sessionLoad(l) {
    if (l.part === 'absent') return 0;
    const m = l.minutes != null && l.minutes !== '' ? Number(l.minutes) : (TYPES[l.type] ? TYPES[l.type].min : 0);
    return Number(l.rpe) && m ? Number(l.rpe) * m : 0;
  }
  // Charge aiguë (7 jours) comparée à la charge habituelle (moyenne hebdomadaire sur 28 jours).
  function trainingLoad(state, date) {
    const logs = (state.logs || []).filter(l => sessionLoad(l) > 0);
    const sum = (from, to) => logs.filter(l => l.date >= from && l.date <= to).reduce((a, l) => a + sessionLoad(l), 0);
    const acute = sum(D.add(date, -6), date);
    const chronic = sum(D.add(date, -27), date) / 4;
    const first = logs.map(l => l.date).sort()[0];
    const ratio = first && D.diff(date, first) >= 21 && chronic > 0 ? acute / chronic : null;
    const level = ratio == null ? null : ratio > 1.5 ? 'pic' : ratio > 1.3 ? 'hausse' : ratio < 0.8 ? 'baisse' : 'ok';
    const weeks = [3, 2, 1, 0].map(k => { const mon = D.add(D.monday(date), -7 * k); return { mon, load: sum(mon, D.add(mon, 6)) }; });
    return { acute, chronic: Math.round(chronic), ratio, level, weeks };
  }

  /* ================= RÉCUPÉRATION & NUTRITION ================= */
  function readiness(w) {
    if (!w) return null;
    const sleepH = Number(w.sleepH);
    const sh = sleepH >= 8 ? 1 : sleepH >= 7 ? 0.75 : sleepH >= 6 ? 0.45 : 0.2;
    const n = v => (Number(v) - 1) / 4;
    const parts = [sh, n(w.sleepQ), n(w.energy), n(w.soreness), n(w.stress), n(w.mood)];
    let score = Math.round(100 * parts.reduce((a, b) => a + b, 0) / parts.length);
    // Symptômes liés au cycle (0-3) : approche individuelle, selon les symptômes ressentis.
    if (w.cycleSym) score = Math.max(0, score - 6 * Number(w.cycleSym));
    const level = score >= 70 ? 'bon' : score >= 50 ? 'moyen' : 'bas';
    const msg = {
      bon: _t('Feu vert : séance complète comme prévu.'),
      moyen: _t('Récupération moyenne : une série en moins sur les exercices de force et un effort un peu plus bas.'),
      bas: _t('Récupération basse : remplacer la séance par de la récupération active ou des soins. La qualité prime sur la quantité.'),
    }[level];
    return { score, level, msg };
  }

  const NUTRI_Q = [
    { id: 'protein', icon: '🍗', short: _t('Protéines à chaque repas'), q: _t('Une source de protéines à chaque repas (viande, poisson, œufs, laitages, légumineuses) ?'), tip: _t('Viser 20-40 g de protéines par repas, 4 fois par jour.') },
    { id: 'veg', icon: '🥦', short: _t('Fruits et légumes'), q: _t('Des fruits et légumes tous les jours (≥ 5 portions) ?'), tip: _t('Ajouter un fruit à chaque collation et des légumes à chaque repas principal.') },
    { id: 'carbs', icon: '🍚', short: _t('Glucides autour des séances'), q: _t('Des glucides (riz, pâtes, pommes de terre, pain) avant et après l\'entraînement ?'), tip: _t('Les glucides alimentent les sprints et la récupération : en manger dans les 2 h avant et après les séances.') },
    { id: 'water', icon: '💧', short: _t('Hydratation'), q: _t('Au moins 2,5 L d\'eau par jour ?'), tip: _t('Viser 35-40 ml/kg par jour, plus 500 ml par heure d\'entraînement. Urine claire = bonne hydratation.') },
    { id: 'breakfast', icon: '🥣', short: _t('Petit-déjeuner'), q: _t('Un vrai petit-déjeuner ?'), tip: _t('Un petit-déjeuner avec protéines (œufs, skyr, fromage blanc) aide à atteindre l\'apport quotidien.') },
    { id: 'alcohol', icon: '🍺', short: _t('Alcool'), q: _t('Alcool limité (au plus 1-2 fois par semaine, en petite quantité) ?'), tip: _t('L\'alcool après un match ralentit la récupération musculaire et dégrade le sommeil.') },
    { id: 'processed', icon: '🍔', short: _t('Fast-food'), q: _t('Peu de fast-food et de produits ultra-transformés ?'), tip: _t('Garder le fast-food comme exception : préparer des repas simples à l\'avance (batch cooking).') },
  ];

  function nutritionAdvice(profile, dayType) {
    const w = Number(profile.weight) || 80;
    const prot = [Math.round(w * 1.6), Math.round(w * 2.2)];
    const carbsBy = { repos: [3, 5], entrainement: [5, 7], veille: [6, 8], match: [6, 8] };
    const c = carbsBy[dayType] || carbsBy.entrainement;
    const tips = [];
    const n = profile.nutrition || {};
    const items = [];
    NUTRI_Q.forEach(q => { if (n[q.id] === false) { tips.push(q.tip); items.push({ icon: q.icon, title: q.short, text: q.tip }); } });
    if (profile.sex === 'femme') {
      items.push({ icon: '🩸', title: _t('Fer'), text: _t('Viande rouge, poisson, légumineuses, avec de la vitamine C au même repas. Faire doser la ferritine 1 à 2 fois par an : le déficit est fréquent chez les sportives.') });
      if (profile.female && profile.female.irregular) items.push({ icon: '⚠️', title: _t('Cycles irréguliers'), text: _t('Signe possible d’apport énergétique trop bas (RED-S). Mangez assez autour des entraînements et parlez-en à un médecin.') });
      tips.push(_t('Fer : viande rouge, poisson, légumineuses, avec de la vitamine C au même repas. Faire doser la ferritine 1 à 2 fois par an : le déficit est fréquent chez les sportives.'));
      if (profile.female && profile.female.irregular) tips.push(_t('Cycles irréguliers ou absents : signe possible d’apport énergétique trop bas (RED-S). Mangez assez autour des entraînements et parlez-en à un médecin.'));
    }
    return {
      protein: prot[0] + '-' + prot[1] + _t(' g de protéines par jour (1,6-2,2 g/kg)'),
      carbs: Math.round(w * c[0]) + '-' + Math.round(w * c[1]) + _t(' g de glucides aujourd\'hui (') + c[0] + '-' + c[1] + ' g/kg)',
      water: String(Math.round(w * 0.037 * 10) / 10).replace('.', ',') + _t(' L d\'eau minimum, plus 0,5 L par heure d\'effort'),
      tips, items,
      // Valeurs chiffrées séparées du texte, pour les fiches (une info par ligne).
      protG: prot, carbsG: [Math.round(w * c[0]), Math.round(w * c[1])], carbsPerKg: c,
      waterL: String(Math.round(w * 0.037 * 10) / 10).replace('.', ','),
      score: NUTRI_Q.filter(q => n[q.id] === true).length,
    };
  }

  function sleepAdvice(profile) {
    const s = profile.sleep || {};
    const tips = [];
    if (Number(s.hours) < 8) tips.push(_t('Viser 8-9 h de sommeil : un athlète qui dort moins de 8 h a un risque de blessure plus élevé.'));
    if (s.screens) tips.push(_t('Couper les écrans 45-60 min avant le coucher.'));
    if (s.irregular) tips.push(_t('Se coucher et se lever à heures fixes, même le week-end.'));
    if (Number(s.quality) <= 2) tips.push(_t('Chambre fraîche (17-19 °C), sombre et calme. Pas de caféine après 14 h.'));
    tips.push(_t('Après un match en soirée : une sieste de 20-30 min le lendemain aide à récupérer.'));
    return tips;
  }

  RC.D = D; RC.DAYS = DAYS; RC.DAYS_SHORT = DAYS_SHORT;
  Object.assign(RC, {
    ZONES, ZONE, INJURY_TYPES, STAGES, STAGE, LEVELS, LEVEL_MIGRATION, POSITIONS, POSITION, TESTS, PHASES, TYPES, NUTRI_Q,
    emphasis, currentMax, lastUsed, epley, allowedLoads, activeInjuries, injLabel, weekContext,
    planWeek, plannedCount, CANCEL_REASONS, buildSession, readiness, painFlags, painReports, sessionLoad, trainingLoad, nutritionAdvice, sleepAdvice, REHAB, FREQ, kineItems, hasKine, parseKineNotes, injuryConflict, scoreDay, equipSet, canUse,
  });
})();
