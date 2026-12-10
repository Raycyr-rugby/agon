/* Compte et synchronisation (Supabase), sans bibliothèque externe.
 * - Connexion e-mail + mot de passe, session gardée sur le téléphone (rafraîchie automatiquement).
 * - Mot de passe oublié : e-mail avec un lien qui rouvre l'app sur l'écran « nouveau mot de passe ».
 * - Données : une ligne par utilisateur (table user_state), protégée par les règles d'accès du serveur. */
(function () {
  const _t = window.RC && window.RC.t ? window.RC.t : (x => x); // traduction (js/i18n.js)
  const RC = window.RC = window.RC || {};
  const CFG = window.AGON_CONFIG || {};
  const enabled = !!(CFG.supabaseUrl && CFG.supabaseKey);
  const BASE = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  const SESSION_NAME = 'agon.session'; // nom de l'emplacement localStorage

  let session = readSession();
  function readSession() { try { return JSON.parse(localStorage.getItem(SESSION_NAME)); } catch (e) { return null; } }
  function storeSession(s) {
    session = s;
    if (s) localStorage.setItem(SESSION_NAME, JSON.stringify(s)); else localStorage.removeItem(SESSION_NAME);
  }
  function fromTokens(t) {
    return {
      access_token: t.access_token, refresh_token: t.refresh_token,
      expires_at: Number(t.expires_at) || Math.floor(Date.now() / 1000) + Number(t.expires_in || 3600),
      user: t.user ? { id: t.user.id, email: t.user.email } : (session && session.user) || null,
    };
  }

  // Erreurs du serveur traduites pour l'utilisateur.
  function message(err) {
    const m = String((err && err.message) || '').toLowerCase(), c = String((err && err.code) || '');
    if (err && err.offline) return _t('Pas de connexion internet. Réessaie quand tu es connecté.');
    if (c === 'invalid_credentials' || m.includes('invalid login')) return _t('E-mail ou mot de passe incorrect.');
    if (c === 'email_not_confirmed' || m.includes('not confirmed')) return _t('Confirme d’abord ton adresse e-mail avec le lien reçu par e-mail.');
    if (c === 'user_already_exists' || m.includes('already registered')) return _t('Un compte existe déjà avec cet e-mail. Connecte-toi ou utilise « Mot de passe oublié ».');
    if (c === 'weak_password' || m.includes('password should')) return _t('Mot de passe trop faible : 8 caractères minimum, avec des lettres et des chiffres.');
    if (c === 'same_password') return _t('Le nouveau mot de passe doit être différent de l’ancien.');
    if (c === 'email_address_invalid' || m.includes('invalid email') || m.includes('unable to validate email')) return _t('Adresse e-mail invalide.');
    if (m.includes('team_not_found')) return _t('Code d’équipe inconnu. Vérifie-le auprès de ton préparateur physique.');
    if (m.includes('own_team')) return _t('Ta base Supabase n’est pas à jour : relance le fichier supabase/schema.sql (voir SUPABASE.md).');
    if (m.includes('too many teams')) return _t('Maximum 10 équipes par préparateur.');
    if (c === '42501' || m.includes('row-level security')) return _t('Action non autorisée.');
    if (m.includes('payload too large') || m.includes('exceeded the maximum')) return _t('Fichier trop lourd (10 Mo maximum).');
    if (m.includes('mime type') || m.includes('invalid_mime')) return _t('Type de fichier refusé : PDF, photo (JPG, PNG) ou texte.');
    if ((err && err.status === 429) || c.includes('rate_limit')) return _t('Trop de tentatives ou d’e-mails envoyés. Réessaie dans quelques minutes.');
    if (err && (err.status === 401 || err.status === 403)) return _t('Session expirée. Reconnecte-toi.');
    return _t('Erreur du serveur') + (err && err.message ? ' : ' + err.message : '.');
  }

  async function call(path, opts) {
    opts = opts || {};
    const headers = Object.assign({ apikey: CFG.supabaseKey, 'Content-Type': 'application/json' }, opts.headers || {});
    if (opts.auth !== false) { const t = await accessToken(); if (t) headers.Authorization = 'Bearer ' + t; }
    let r;
    try {
      r = await fetch(BASE + path, { method: opts.method || 'GET', headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined, cache: 'no-store' });
    } catch (e) { const err = new Error('offline'); err.offline = true; throw err; }
    const txt = await r.text();
    let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { /* réponse vide ou texte */ }
    if (!r.ok) {
      const err = new Error((j && (j.msg || j.error_description || j.message || j.error)) || ('HTTP ' + r.status));
      err.status = r.status; err.code = j && (j.error_code || j.code || j.error);
      throw err;
    }
    return j;
  }

  let refreshing = null;
  async function refresh() {
    if (!refreshing) {
      refreshing = (async () => {
        try {
          const t = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: session.refresh_token } });
          storeSession(fromTokens(t));
        } catch (e) {
          // Hors ligne : on garde la session (l'app reste utilisable). Jeton refusé : déconnexion.
          if (!e.offline && e.status >= 400 && e.status < 500) { storeSession(null); window.dispatchEvent(new Event('agon-signed-out')); }
          throw e;
        }
      })().finally(() => { refreshing = null; });
    }
    return refreshing;
  }
  async function accessToken() {
    if (!session) return null;
    if (session.expires_at - 60 < Date.now() / 1000) await refresh();
    return session && session.access_token;
  }

  const redirectTo = () => location.origin + location.pathname;

  const auth = {
    async signUp(email, password) {
      const r = await call('/auth/v1/signup?redirect_to=' + encodeURIComponent(redirectTo()), { method: 'POST', auth: false, body: { email, password } });
      if (r && r.access_token) { storeSession(fromTokens(r)); return { session: true }; }
      // Supabase ne signale pas un e-mail déjà inscrit (protection contre l'énumération) : identités vides.
      if (r && r.identities && r.identities.length === 0) { const e = new Error('already registered'); e.code = 'user_already_exists'; throw e; }
      return { confirm: true };
    },
    async signIn(email, password) {
      const t = await call('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password } });
      storeSession(fromTokens(t));
    },
    async recover(email) {
      await call('/auth/v1/recover?redirect_to=' + encodeURIComponent(redirectTo()), { method: 'POST', auth: false, body: { email } });
    },
    async updatePassword(password) {
      await call('/auth/v1/user', { method: 'PUT', body: { password } });
    },
    async signOut() {
      try { await call('/auth/v1/logout?scope=local', { method: 'POST' }); } catch (e) { /* hors ligne : on déconnecte quand même */ }
      storeSession(null);
    },
    // Retour depuis un lien d'e-mail (confirmation ou mot de passe oublié) : #access_token=…&type=recovery
    async handleRedirect() {
      const h = new URLSearchParams(location.hash.replace(/^#/, ''));
      const q = new URLSearchParams(location.search);
      const clean = () => history.replaceState(null, '', location.pathname);
      const errDesc = h.get('error_description') || q.get('error_description');
      if (errDesc) { clean(); return { error: errDesc.includes('expired') || errDesc.includes('invalid') ? _t('Ce lien a expiré ou a déjà été utilisé. Demande un nouvel e-mail.') : errDesc }; }
      if (!h.get('access_token')) return null;
      const type = h.get('type');
      storeSession(fromTokens({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_at: h.get('expires_at'), expires_in: h.get('expires_in') }));
      clean();
      try { const u = await call('/auth/v1/user'); session.user = { id: u.id, email: u.email }; storeSession(session); } catch (e) { /* utilisateur lu plus tard */ }
      return { type };
    },
  };

  const uid = () => session && session.user && session.user.id;

  const data = {
    async pull() {
      const rows = await call('/rest/v1/user_state?select=data,updated_at&user_id=eq.' + uid());
      return rows && rows[0] ? rows[0] : null;
    },
    async push(state) {
      await call('/rest/v1/user_state?on_conflict=user_id', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: { user_id: uid(), data: state, updated_at: new Date().toISOString() },
      });
    },
    async consent() {
      const rows = await call('/rest/v1/research_consent?select=share,pid,consent_at&user_id=eq.' + uid());
      return rows && rows[0] ? rows[0] : null;
    },
    async setShare(share) {
      if (!share) { await call('/rest/v1/rpc/research_withdraw', { method: 'POST', body: {} }); return data.consent(); }
      const rows = await call('/rest/v1/research_consent?on_conflict=user_id', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: { user_id: uid(), share: true, consent_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      });
      return rows && rows[0];
    },
    async pushResearch(pid, rows) {
      for (let i = 0; i < rows.length; i += 200) {
        await call('/rest/v1/research_events?on_conflict=pid,ref', {
          method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: rows.slice(i, i + 200).map(r => ({ pid, ref: r.ref, kind: r.kind, payload: r.payload, updated_at: new Date().toISOString() })),
        });
      }
    },
    async deleteAccount() {
      await call('/rest/v1/rpc/delete_my_account', { method: 'POST', body: {} });
      storeSession(null);
    },
  };

  /* ---------- Équipes : préparateur physique et joueurs ---------- */
  const enc = encodeURIComponent;
  const one = rows => (rows && rows[0]) || null;
  const BUCKET = 'team-docs';
  const storagePath = p => p.split('/').map(enc).join('/');
  async function rawFetch(path, opts) {
    const t = await accessToken();
    const headers = Object.assign({ apikey: CFG.supabaseKey }, t ? { Authorization: 'Bearer ' + t } : {}, opts.headers || {});
    let r;
    try { r = await fetch(BASE + path, { method: opts.method || 'GET', headers, body: opts.body, cache: 'no-store' }); }
    catch (e) { const err = new Error('offline'); err.offline = true; throw err; }
    if (!r.ok) {
      let j = null; try { j = await r.json(); } catch (e) { /* pas de JSON */ }
      const err = new Error((j && (j.message || j.error)) || ('HTTP ' + r.status)); err.status = r.status; err.code = j && (j.error || j.code); throw err;
    }
    return r;
  }
  const team = {
    // Préparateur
    async myTeams() { return (await call('/rest/v1/teams?select=*&coach_id=eq.' + uid() + '&order=created_at')) || []; },
    async createTeam(name, club, coachName) { return call('/rest/v1/rpc/create_team', { method: 'POST', body: { p_name: name, p_club: club || '', p_coach_name: coachName || '' } }); },
    async renameTeam(id, fields) { await call('/rest/v1/teams?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: fields }); },
    async newCode(id) { return call('/rest/v1/rpc/new_team_code', { method: 'POST', body: { p_team: id } }); },
    async deleteTeam(id) { await call('/rest/v1/teams?id=eq.' + id, { method: 'DELETE' }); },
    async members(teamId) { return (await call('/rest/v1/team_members?select=*&team_id=eq.' + teamId + '&order=display_name')) || []; },
    async removeMember(teamId, userId) { await call('/rest/v1/team_members?team_id=eq.' + teamId + '&user_id=eq.' + userId, { method: 'DELETE' }); },
    async progress(teamId) { return (await call('/rest/v1/player_progress?select=*&team_id=eq.' + teamId)) || []; },
    async notesFor(teamId, playerId) { return (await call('/rest/v1/coach_notes?select=*&team_id=eq.' + teamId + '&player_id=eq.' + playerId + '&order=created_at.desc&limit=50')) || []; },
    async addNote(teamId, playerId, body) {
      return one(await call('/rest/v1/coach_notes', { method: 'POST', headers: { Prefer: 'return=representation' }, body: { team_id: teamId, player_id: playerId, author_id: uid(), body } }));
    },
    async deleteNote(id) { await call('/rest/v1/coach_notes?id=eq.' + id, { method: 'DELETE' }); },
    async saveDoc(doc) {
      const body = Object.assign({}, doc, { updated_at: new Date().toISOString() });
      if (doc.id) return one(await call('/rest/v1/team_docs?id=eq.' + doc.id, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body }));
      delete body.id;
      return one(await call('/rest/v1/team_docs', { method: 'POST', headers: { Prefer: 'return=representation' }, body }));
    },
    async deleteDoc(id) { await call('/rest/v1/team_docs?id=eq.' + id, { method: 'DELETE' }); },
    async uploadFile(teamId, file) {
      const safe = String(file.name || 'document').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80);
      const path = teamId + '/' + Date.now().toString(36) + '-' + safe;
      await rawFetch('/storage/v1/object/' + BUCKET + '/' + storagePath(path), { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' }, body: file });
      return path;
    },
    async removeFiles(paths) {
      if (!paths.length) return;
      await rawFetch('/storage/v1/object/' + BUCKET, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: paths }) });
    },
    // Préparateur et joueur
    async docs(teamId) { return (await call('/rest/v1/team_docs?select=*&team_id=eq.' + teamId + '&order=updated_at.desc')) || []; },
    async fileBlob(path) { return (await rawFetch('/storage/v1/object/authenticated/' + BUCKET + '/' + storagePath(path), {})).blob(); },
    // Joueur
    async join(code, name) { return call('/rest/v1/rpc/join_team', { method: 'POST', body: { p_code: code, p_name: name } }); },
    async myMemberships() { return (await call('/rest/v1/team_members?select=*,teams(id,name,club,coach_name)&user_id=eq.' + uid())) || []; },
    async updateMembership(teamId, fields) { await call('/rest/v1/team_members?team_id=eq.' + teamId + '&user_id=eq.' + uid(), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: fields }); },
    async leave(teamId) { await call('/rest/v1/team_members?team_id=eq.' + teamId + '&user_id=eq.' + uid(), { method: 'DELETE' }); },
    async pushProgress(teamId, summary) {
      await call('/rest/v1/player_progress?on_conflict=team_id,user_id', {
        method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: { team_id: teamId, user_id: uid(), summary, updated_at: new Date().toISOString() },
      });
    },
    async myNotes() { return (await call('/rest/v1/coach_notes?select=*&player_id=eq.' + uid() + '&order=created_at.desc&limit=30')) || []; },
    async markRead(ids) {
      if (!ids.length) return;
      await call('/rest/v1/coach_notes?id=in.(' + ids.join(',') + ')', { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { read_at: new Date().toISOString() } });
    },
  };

  /* ---------- Avis sur l'app (Paramètres → Donner mon avis). Écriture seule : personne ne relit les avis depuis l'app. ---------- */
  const feedback = {
    async send(f) { await call('/rest/v1/feedback', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: Object.assign({ user_id: uid() }, f) }); },
  };

  RC.cloud = {
    enabled, auth, data, team, feedback, message,
    get session() { return session; },
    get user() { return session && session.user; },
  };
})();
