/* Équipe : résumé de progression que le joueur partage avec son préparateur physique (s'il l'accepte),
 * et lecture de ce résumé côté préparateur (alertes).
 * Partagé : prénom, postes, niveau, poids ; forme du jour (score) ; séances des 6 dernières semaines (type, effort,
 *   durée, ressenti, douleur maximale) ; charge d'entraînement ; assiduité ; charges max estimées ; tests ; blessures
 *   et zones ménagées (zone, stade, douleur) ; programme suivi ; prochain match ; en mode exigeant seulement,
 *   séances reportées, annulées (avec la raison) ou remplacées.
 * Jamais partagé : e-mail, commentaires, repas, suivi du cycle, grossesse, sommeil détaillé, pièces jointes. */
(function () {
  const _t = window.RC && window.RC.t ? window.RC.t : (x => x); // traduction (js/i18n.js)
  const RC = window.RC = window.RC || {};

  function typeLabel(state, key) {
    if (key === 'TEAM') return _t('Entraînement d’équipe');
    if (key === 'MATCH') return _t('Match');
    if (String(key).startsWith('LIBRE:')) {
      const l = (state.logs || []).find(x => x.type === key);
      return l ? _t('Séance libre : ') + (l.label || l.title || _t('autre activité')) : _t('Séance libre');
    }
    if (String(key).startsWith('IMPORT:')) {
      const ps = ((state.profile.program || {}).sessions || [])[Number(String(key).slice(7))];
      return ps ? ps.title : _t('Séance du programme');
    }
    return RC.TYPES[key] ? RC.TYPES[key].label : key;
  }

  function summary(state) {
    const D = RC.D, p = state.profile, today = D.today();
    const since = D.add(today, -41);
    const readiness = [];
    for (let k = 27; k >= 0; k--) {
      const d = D.add(today, -k), r = RC.readiness(Object.assign({}, state.wellness[d] || null, { cycleSym: 0 }));
      if (state.wellness[d] && r) readiness.push({ date: d, score: r.score, level: r.level });
    }
    const sessions = (state.logs || []).filter(l => l.date >= since).sort((a, b) => b.date.localeCompare(a.date)).map(l => {
      const pains = (l.pains || []).map(x => x.level).concat(Object.values(l.pain || {}).map(Number)).filter(v => !isNaN(v));
      return {
        date: l.date, type: String(l.type).startsWith('IMPORT:') ? 'IMPORT' : String(l.type).startsWith('LIBRE:') ? 'LIBRE' : l.type, label: typeLabel(state, l.type),
        rpe: l.rpe || null, minutes: l.minutes != null ? l.minutes : null, feel: l.feel || null, part: l.part || null,
        maxPain: pains.length ? Math.max(...pains) : 0,
        painZones: (l.pains || []).filter(x => x.level >= 4).map(x => RC.ZONE[x.zone] ? RC.ZONE[x.zone].label : x.zone),
        done: (l.exercises || []).filter(e => e.done).length, total: (l.exercises || []).length,
      };
    });
    const adherence = [];
    for (let k = 3; k >= 0; k--) {
      const mon = D.add(D.monday(today), -7 * k);
      const wp = RC.planWeek(state, mon);
      if (state.createdAt && wp.ctx.sunday < state.createdAt) continue;
      adherence.push({
        mon, planned: RC.plannedCount(wp.days),
        done: (state.logs || []).filter(l => l.type !== 'TEAM' && l.type !== 'MATCH' && l.date >= mon && l.date <= wp.ctx.sunday).length,
      });
    }
    // Reports, annulations et remplacements : partagés seulement en mode exigeant (choix du joueur).
    const changes = p.trainMode === 'hard' ? Object.keys(state.changes || {}).map(k => {
      const c = state.changes[k], [date, key] = k.split('|');
      if (date < since) return null;
      const x = { date, label: typeLabel(state, key), act: c.act };
      if (c.act === 'move') x.to = c.to;
      if (c.act === 'cancel') x.reason = c.reason || null;
      if (c.act === 'replace') x.by = typeLabel(state, c.log);
      return x;
    }).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30) : null;
    const tl = RC.trainingLoad(state, today);
    const ctx = RC.weekContext(state, D.monday(today));
    const pr = p.program || {};
    return {
      v: 1, at: new Date().toISOString(), today,
      name: p.name || '', sex: p.sex || '', age: p.age || null, weight: p.weight || null, level: p.level,
      positions: (p.positions || []).filter(Boolean), formats: p.formats || [],
      phase: ctx.phase, nextMatch: ctx.next ? { date: ctx.next.date, type: ctx.next.type, label: ctx.next.label || '' } : null,
      readiness, sessions,
      load: { ratio: tl.ratio, level: tl.level, acute: tl.acute, chronic: tl.chronic, weeks: tl.weeks },
      adherence, mode: p.trainMode === 'hard' ? 'hard' : 'soft', changes,
      maxes: { squat: RC.currentMax(state, 'squat') || null, bench: RC.currentMax(state, 'bench') || null, deadlift: RC.currentMax(state, 'deadlift') || null, pullups: p.maxes && p.maxes.pullups || null },
      tests: (state.tests || []).slice().sort((a, b) => a.date.localeCompare(b.date)).slice(-60).map(t => ({ test: t.test, value: t.value, date: t.date })),
      injuries: RC.activeInjuries(p).map(i => ({ label: RC.injLabel(i), zone: i.zone, stage: i.stage, pain: i.pain, temp: !!i.temp, until: i.until || null, since: i.since || null })),
      program: pr.active && (pr.sessions || []).length ? { team: !!(pr.source && pr.source.docId), title: pr.source ? pr.source.title : _t('Programme personnel'), docId: pr.source ? pr.source.docId : null } : null,
    };
  }

  // Signature sans l'horodatage : ne renvoyer le résumé que s'il a changé.
  const sig = s => JSON.stringify(Object.assign({}, s, { at: null }));

  // Alertes pour le préparateur, à partir d'un résumé reçu.
  function alerts(s) {
    const D = RC.D, out = [];
    if (!s) return out;
    const last = (s.readiness || []).slice(-1)[0];
    if (last && D.diff(D.today(), last.date) <= 1 && last.level === 'bas') out.push({ level: 'red', text: _t('Forme basse (') + last.score + '/100)' });
    else if (last && D.diff(D.today(), last.date) <= 1 && last.level === 'moyen') out.push({ level: 'warn', text: _t('Forme moyenne (') + last.score + '/100)' });
    if (s.load && s.load.level === 'pic') out.push({ level: 'red', text: _t('Charge en pic (× ') + Number(s.load.ratio).toFixed(1).replace('.', ',') + ')' });
    else if (s.load && s.load.level === 'hausse') out.push({ level: 'warn', text: _t('Charge en hausse') });
    (s.injuries || []).forEach(i => out.push({ level: i.stage === 'aigu' || i.pain >= 6 ? 'red' : 'warn', text: (i.temp ? _t('Zone ménagée : ') : _t('Blessure : ')) + i.label + ' (' + i.pain + '/10)' }));
    const recentPain = (s.sessions || []).filter(x => D.diff(D.today(), x.date) <= 7 && x.maxPain >= 6)[0];
    if (recentPain) out.push({ level: 'red', text: _t('Douleur ') + recentPain.maxPain + _t('/10 le ') + D.nice(recentPain.date, { day: 'numeric', month: 'short' }) });
    const lastSess = (s.sessions || [])[0];
    if (!lastSess || D.diff(D.today(), lastSess.date) > 7) out.push({ level: 'gray', text: lastSess ? _t('Aucune séance depuis {n} jours', { n: D.diff(D.today(), lastSess.date) }) : _t('Aucune séance récente') });
    return out;
  }

  // Un document s'adresse-t-il à ce joueur (tous, avants, trois-quarts) ?
  function forPlayer(doc, profile) {
    if (!doc.audience || doc.audience === 'all') return true;
    return (profile.positions || []).filter(Boolean).some(id => RC.POSITION[id] && RC.POSITION[id].group === doc.audience);
  }

  RC.team = { summary, sig, alerts, forPlayer, typeLabel };
})();
