/* Base d'apprentissage : données pseudonymisées partagées si l'utilisateur l'accepte.
 * Jamais partagé : prénom, e-mail, commentaires et textes libres, repas en texte, date de naissance,
 * suivi du cycle, grossesse, pièces jointes, programme importé.
 * Partagé : tranches (âge, taille, poids), niveau, postes, séances (type, phase, effort, durée, ressenti,
 * douleurs par zone), forme du jour (score), tests physiques, blessures (zone, type, stade), totaux nutritionnels. */
(function () {
  const RC = window.RC = window.RC || {};
  const band = (v, step) => (Number(v) ? Math.floor(Number(v) / step) * step : null);

  function rows(state) {
    const D = RC.D, p = state.profile || {};
    const out = [];
    out.push({
      ref: 'profile', kind: 'profile', payload: {
        ageBand: band(p.age, 5), sex: p.sex || null, heightBand: band(p.height, 5), weightBand: band(p.weight, 5),
        level: p.level, positions: (p.positions || []).filter(Boolean), formats: p.formats, experience: p.experience,
        gym: !!p.gym, maxSessions: p.maxSessions, sessionMinutes: p.sessionMinutes, knowsClean: !!p.knowsClean,
        programImported: !!(p.program && p.program.active), startedAt: state.createdAt || null,
      },
    });
    const ctxCache = {};
    const ctxOf = date => { const m = D.monday(date); return ctxCache[m] || (ctxCache[m] = RC.weekContext(state, m)); };
    (state.logs || []).forEach(l => {
      const ctx = ctxOf(l.date);
      const injPains = Object.values(l.pain || {}).map(Number).filter(v => !isNaN(v));
      const pains = (l.pains || []).map(x => ({ zone: x.zone, side: x.side, level: x.level, when: x.when }));
      out.push({
        ref: 'log:' + l.key, kind: 'session', payload: {
          date: l.date, type: String(l.type).startsWith('IMPORT:') ? 'IMPORT' : l.type, phase: ctx.phase, weeksOut: ctx.weeksOut, deload: !!ctx.deload,
          rpe: l.rpe || null, minutes: l.minutes != null ? l.minutes : null, feel: l.feel || null, part: l.part || null, contact: l.contact || null,
          pains, injuryPain: injPains.length ? Math.max(...injPains) : null,
          maxPain: Math.max(0, ...pains.map(x => x.level), ...injPains),
          exercises: (l.exercises || []).filter(e => e.done).map(e => ({ id: e.id, rpe: e.rpe || null, sets: (e.sets || []).length })),
        },
      });
    });
    Object.keys(state.wellness || {}).forEach(d => {
      const w = state.wellness[d], r = RC.readiness(Object.assign({}, w, { cycleSym: 0 })); // sans le cycle (jamais partagé)
      if (!r) return;
      out.push({ ref: 'w:' + d, kind: 'wellness', payload: { date: d, score: r.score, sleepH: Number(w.sleepH) || null, sleepQ: w.sleepQ, energy: w.energy, soreness: w.soreness, stress: w.stress, mood: w.mood } });
    });
    (state.tests || []).forEach(t => out.push({ ref: 'test:' + t.id, kind: 'test', payload: { date: t.date, test: t.test, value: t.value } }));
    (p.injuries || []).forEach(i => out.push({ ref: 'inj:' + i.id, kind: 'injury', payload: { zone: i.zone, side: i.side, type: i.type, stage: i.stage, pain: i.pain, since: i.since || null, active: i.active !== false } }));
    if (RC.food) {
      Object.keys(state.food || {}).forEach(d => {
        const items = RC.food.MEALS.flatMap(([k]) => RC.food.parseMeal((state.food[d] || {})[k]));
        const t = RC.food.totals(items);
        if (t.kcal) out.push({ ref: 'food:' + d, kind: 'food', payload: { date: d, kcal: t.kcal, p: t.p, c: t.c, f: t.f, meals: RC.food.MEALS.filter(([k]) => (state.food[d] || {})[k]).length } });
      });
    }
    return out;
  }

  // Seulement ce qui est nouveau ou modifié depuis le dernier envoi.
  function pending(state) {
    const sent = state.researchSent || {};
    return rows(state).map(r => Object.assign(r, { sig: JSON.stringify(r.payload) })).filter(r => sent[r.ref] !== r.sig);
  }

  RC.research = { rows, pending };
})();
