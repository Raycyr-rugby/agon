/* Interface de l'application. Les données restent dans le navigateur (localStorage). */
(function () {
  const RC = window.RC, D = RC.D, EXO = RC.EXO;
  const _t = RC.t; // traduction (js/i18n.js) ; même fonction que t(), nom jamais réutilisé localement
  const STORAGE_NAME = 'rugbycoach.v1'; // nom de l'emplacement localStorage (pas un secret)
  const APP_NAME = 'Agôn'; // ἀγών : la compétition, la lutte
  const app = document.getElementById('app');

  /* ================= ÉTAT ================= */
  function emptyProfile() {
    return {
      name: '', sex: '', age: '', height: '', weight: '', sport: 'rugby', formats: ['XV'], level: 'amateur_national',
      female: { track: false, irregular: false, pregnant: false },
      program: { has: false, active: false, text: '', kind: 'text', sessions: [], weeks: 1, attachments: [], startDate: '' },
      positions: ['', ''], experience: 'intermediaire', knowsClean: false,
      maxes: { squat: '', bench: '', deadlift: '', pullups: '' },
      gym: true, homeEquip: [], sessionMinutes: 60, maxSessions: 4,
      week: RC.DAYS.map(() => ({ team: false, solo: 'none' })),
      matches: [], sleep: { hours: 7.5, quality: 3, screens: false, irregular: false },
      nutrition: {}, injuries: [],
    };
  }
  let state = load();
  let ui = { tab: 'today', step: 0, editing: false, weekOffset: 0, session: null, libCat: 'all', open: {} };
  try { const back = sessionStorage.getItem('agon.tab'); if (back) { ui.tab = back; sessionStorage.removeItem('agon.tab'); } } catch (e) { /* rien */ } // retour à Paramètres après un changement de langue

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_NAME));
      if (s && s.profile) {
        // Mise à niveau des données d'une version précédente.
        const base = emptyProfile();
        Object.keys(base).forEach(k => { if (s.profile[k] === undefined) s.profile[k] = base[k]; });
        if (RC.LEVEL_MIGRATION[s.profile.level]) s.profile.level = RC.LEVEL_MIGRATION[s.profile.level];
        return s;
      }
    } catch (e) { /* données illisibles */ }
    return { profile: emptyProfile(), onboarded: false, logs: [], wellness: {}, tests: [], adjust: {} };
  }
  function save() {
    if (state.profile) state.profile.flags = RC.painFlags(state, D.today());
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_NAME, JSON.stringify(state));
    scheduleSync();
  }

  /* ================= OUTILS ================= */
  const t = RC.t; // traduction : t('texte français') → texte dans la langue choisie (js/i18n.js)
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* Images d'exercices : photo si disponible, sinon icône de la catégorie. */
  const CAT_ICON = { echauffement: '🔥', mobilite: '🧘', puissance: '💥', force_bas: '🏋️', pousse: '💪', tire: '🧗', prevention: '🛡️', epaule: '🎯', cou: '🦒', gainage: '🧱', vitesse: '⚡', conditionnement: '🫀', reeducation: '🩹', recuperation: '🛌' };
  const exoThumb = e => e.img
    ? `<img class="exo-thumb" src="${e.thumb || e.img[0]}" alt="" loading="lazy" decoding="async">`
    : `<span class="exo-thumb icon-thumb" aria-hidden="true">${CAT_ICON[e.cat] || '🏉'}</span>`;
  const exoPhotos = e => e.img
    ? `<div class="exo-photos"><figure><img src="${e.img[0]}" alt="${h(e.name)} : ${t('position de départ')}" loading="lazy" decoding="async"><figcaption>${t('Départ')}</figcaption></figure><figure><img src="${e.img[1]}" alt="${h(e.name)} : ${t('position d’arrivée')}" loading="lazy" decoding="async"><figcaption>${t('Arrivée')}</figcaption></figure></div>${e.focus ? `<p class="small muted">🎯 ${t('Travaille')} : <b>${h(t(e.focus))}</b></p>` : ''}`
    : '';
  const uid = () => Math.random().toString(36).slice(2, 9);
  const P = () => state.profile;
  const opt = (v, label, cur) => `<option value="${h(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${h(label)}</option>`;
  const chk = b => (b ? 'checked' : '');
  const matchLabel = m => (m.type === '7' ? _t('Tournoi à 7') : _t('Match à XV')) + (m.label ? ' – ' + m.label : '') + (m.tentative ? _t(' (si qualifiés)') : '');
  const logKey = (date, type) => date + '|' + type;
  const findLog = (date, type) => state.logs.find(l => l.key === logKey(date, type));
  const skey = s => (s.type === 'IMPORT' ? 'IMPORT:' + s.idx : s.type); // clé d'une séance (importée ou générée)
  const isTeamLog = t => t === 'TEAM' || t === 'MATCH';
  function sessLabel(key) {
    if (key === 'TEAM') return _t('👥 Entraînement d’équipe');
    if (key === 'MATCH') return _t('🏉 Match');
    if (key.startsWith('LIBRE:')) { const l = state.logs.find(x => x.type === key); return l ? freeLabel(l) : _t('✨ Séance libre'); }
    if (key.startsWith('IMPORT:')) { const ps = (P().program.sessions || [])[Number(key.slice(7))]; return '📋 ' + (ps ? ps.title : _t('Séance importée')); }
    return RC.TYPES[key] ? RC.TYPES[key].icon + ' ' + RC.TYPES[key].label : key;
  }
  function toast(msg) {
    document.querySelectorAll('.toast').forEach(x => x.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
  }
  // Message avec bouton « Annuler » : on peut revenir sur une suppression (pas de fenêtre de confirmation).
  function toastUndo(msg, undo) { toastAction(msg, _t('Annuler'), undo); }
  function toastAction(msg, label, fn) {
    document.querySelectorAll('.toast').forEach(x => x.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = `<span>${msg}</span> <button class="link">${label}</button>`;
    t.querySelector('button').onclick = () => { t.remove(); fn(); };
    document.body.appendChild(t); setTimeout(() => t.remove(), 5000);
  }

  /* ================= COMPTE ET SYNCHRONISATION ================= */
  const CL = RC.cloud;
  const PENDING_SHARE = 'agon.pendingShare'; // choix de partage fait à l'inscription, appliqué à la 1re connexion
  let syncTimer = null, syncing = false, lastPull = 0;
  const syncInfo = { status: '', at: null, msg: '' };

  function scheduleSync(delay) {
    if (!CL || !CL.enabled || !CL.user) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncNow, delay == null ? 2500 : delay);
  }
  async function syncNow() {
    if (!CL.enabled || !CL.user || syncing) return;
    syncing = true;
    try {
      state.owner = CL.user.id;
      await CL.data.push(state);
      if (state.share && state.sharePid && role() === 'player' && state.onboarded) await pushResearch();
      await pushProgress();
      Object.assign(syncInfo, { status: 'ok', at: new Date(), msg: '' });
      localStorage.setItem(STORAGE_NAME, JSON.stringify(state));
    } catch (e) {
      Object.assign(syncInfo, { status: e.offline ? 'offline' : 'error', msg: CL.message(e) });
    } finally { syncing = false; }
  }
  async function pushResearch() {
    const rows = RC.research.pending(state);
    if (!rows.length) return;
    await CL.data.pushResearch(state.sharePid, rows);
    state.researchSent = state.researchSent || {};
    rows.forEach(r => { state.researchSent[r.ref] = r.sig; });
  }

  // Après la connexion (ou au démarrage) : réunir les données du téléphone et celles du compte.
  async function afterSignIn() {
    const u = CL.user; if (!u) return;
    let remote = null;
    try { remote = await CL.data.pull(); lastPull = Date.now(); }
    catch (e) { if (!e.offline) toast(CL.message(e)); return; }
    const useRemote = () => { localStorage.setItem(STORAGE_NAME, JSON.stringify(remote.data)); state = load(); };
    const fresh = () => { localStorage.removeItem(STORAGE_NAME); state = load(); };
    const localHas = !!state.onboarded;
    if (remote && remote.data) {
      if (state.owner === u.id) { if (String(remote.data.updatedAt || '') > String(state.updatedAt || '')) useRemote(); }
      else if (state.owner) useRemote(); // données d'un autre compte sur ce téléphone
      else if (!localHas) useRemote();
      else if (confirm(_t('Ce téléphone contient déjà des données, et ton compte aussi.\n\nOK : garder les données du compte.\nAnnuler : garder celles du téléphone (elles remplacent celles du compte).'))) useRemote();
    } else if (state.owner && state.owner !== u.id) fresh();
    state.owner = u.id;
    // Choix de partage fait à l'inscription.
    try {
      const pend = localStorage.getItem(PENDING_SHARE);
      if (pend === '1') await CL.data.setShare(true);
      localStorage.removeItem(PENDING_SHARE);
      const c = await CL.data.consent();
      state.share = !!(c && c.share); state.sharePid = c && c.share ? c.pid : null;
    } catch (e) { /* le partage sera vérifié à la prochaine connexion */ }
    localStorage.setItem(STORAGE_NAME, JSON.stringify(state));
    render();
    await syncNow();
    if (role() === 'player') refreshTeam();
    else if (role() === 'coach') { coach.loaded = false; loadCoach(); }
  }

  async function setShareChoice(on) {
    try {
      const c = await CL.data.setShare(on);
      state.share = !!(c && c.share); state.sharePid = c && c.share ? c.pid : null; state.researchSent = {};
      save(); if (on) syncNow();
      toast(on ? _t('Merci ! Partage activé.') : _t('Partage désactivé. Les données déjà partagées sont supprimées.'));
    } catch (e) { toast(CL.message(e)); }
    render();
  }

  const localErr = m => Object.assign(new Error(m), { local: true });
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function checkPassword(a, b) {
    if (a.length < 8) throw localErr(_t('Mot de passe trop court : 8 caractères minimum.'));
    if (!/[a-zA-Z]/.test(a) || !/\d/.test(a)) throw localErr(_t('Le mot de passe doit contenir des lettres et des chiffres.'));
    if (a !== b) throw localErr(_t('Les deux mots de passe ne sont pas identiques.'));
  }

  async function authAction(kind) {
    const v = id => (document.getElementById(id) || {}).value || '';
    const email = v('a-email').trim().toLowerCase();
    if (email) ui.authEmail = email; // garder l'adresse saisie si une erreur s'affiche
    ui.authMsg = ''; ui.authInfo = '';
    const btn = app.querySelector('form button[type=submit]');
    if (btn) { btn.disabled = true; btn.textContent = _t('Patiente…'); }
    try {
      if (kind === 'login') {
        if (!email || !v('a-pass')) throw localErr(_t('Entre ton e-mail et ton mot de passe.'));
        await CL.auth.signIn(email, v('a-pass'));
        ui.auth = null; await afterSignIn();
      } else if (kind === 'signup') {
        if (!EMAIL_RE.test(email)) throw localErr(_t('Adresse e-mail invalide.'));
        checkPassword(v('a-pass'), v('a-pass2'));
        if (!document.getElementById('a-terms').checked) throw localErr(_t('Coche la case sur l’enregistrement de tes données pour créer le compte.'));
        localStorage.setItem(PENDING_SHARE, document.getElementById('a-share').checked ? '1' : '0');
        const r = await CL.auth.signUp(email, v('a-pass'));
        ui.authEmail = email;
        if (r.session) { ui.auth = null; await afterSignIn(); } else ui.auth = 'confirm';
      } else if (kind === 'forgot') {
        if (!EMAIL_RE.test(email)) throw localErr(_t('Entre l’adresse e-mail de ton compte.'));
        await CL.auth.recover(email);
        ui.authEmail = email; ui.auth = 'sent';
      } else if (kind === 'reset') {
        checkPassword(v('a-pass'), v('a-pass2'));
        await CL.auth.updatePassword(v('a-pass'));
        ui.auth = null; toast(_t('Mot de passe enregistré ✓')); await afterSignIn();
      }
    } catch (e) { ui.authMsg = e.local ? e.message : CL.message(e); }
    render();
  }

  function renderAuth() {
    const mode = ui.auth || 'login';
    const msg = (ui.authMsg ? `<div class="card warn small">${h(ui.authMsg)}</div>` : '') + (ui.authInfo ? `<div class="card info small">${h(ui.authInfo)}</div>` : '');
    const mail = `<label>${_t('E-mail')}<input id="a-email" type="email" autocomplete="email" inputmode="email" value="${h(ui.authEmail || '')}" required></label>`;
    const link = (m, txt) => `<button type="button" class="link" data-action="auth-mode" data-m="${m}">${txt}</button>`;
    let body;
    if (mode === 'login') body = `<h2>${_t('Connexion')}</h2><form data-form="login">${mail}
        <label>${_t('Mot de passe')}<input id="a-pass" type="password" autocomplete="current-password" required></label>
        <button type="submit" class="btn big">${_t('Se connecter')}</button></form>
        <p class="center">${link('forgot', _t('Mot de passe oublié ?'))}</p>
        <p class="center small muted">${_t('Pas encore de compte ?')} ${link('signup', _t('Créer un compte'))}</p>`;
    else if (mode === 'signup') body = `<h2>${_t('Créer un compte')}</h2><form data-form="signup">${mail}
        <label>${_t('Mot de passe')} <span class="small muted">(${_t('8 caractères minimum, lettres et chiffres')})</span><input id="a-pass" type="password" autocomplete="new-password" minlength="8" required></label>
        <label>${_t('Confirme le mot de passe')}<input id="a-pass2" type="password" autocomplete="new-password" minlength="8" required></label>
        <label class="inline check-line"><input type="checkbox" id="a-terms"><span>${_t('J’accepte que mes données, y compris de santé (blessures, douleurs, forme), soient enregistrées dans mon compte pour faire fonctionner l’app.')} <a href="privacy.html" target="_blank" rel="noopener">${_t('Politique de confidentialité')}</a></span></label>
        <label class="inline check-line"><input type="checkbox" id="a-share"><span><b>${_t('Facultatif')}</b> : ${_t('je partage mes données pseudonymisées (sans nom, e-mail ni texte libre) pour améliorer les programmes. Modifiable à tout moment dans le Profil.')} <a href="privacy.html#partage" target="_blank" rel="noopener">${_t('Détail')}</a></span></label>
        <button type="submit" class="btn big">${_t('Créer mon compte')}</button></form>
        <p class="center small muted">${_t('Déjà un compte ?')} ${link('login', _t('Se connecter'))}</p>`;
    else if (mode === 'forgot') body = `<h2>${_t('Mot de passe oublié')}</h2><p class="small">${_t('Entre l’adresse de ton compte : tu recevras un lien pour choisir un nouveau mot de passe.')}</p>
        <form data-form="forgot">${mail}<button type="submit" class="btn big">${_t('Envoyer le lien')}</button></form>
        <p class="center">${link('login', _t('← Retour à la connexion'))}</p>`;
    else if (mode === 'sent') body = `<h2>${_t('E-mail envoyé')}</h2><p>${_t('Si un compte existe pour')} <b>${h(ui.authEmail)}</b>, ${_t('un e-mail avec un lien vient de partir. Le lien est valable 1 heure. Pense à regarder dans les spams.')}</p>
        <p class="small muted">${_t('Ouvre le lien sur ce téléphone : l’app s’ouvre sur l’écran « Nouveau mot de passe ».')}</p>
        <p class="center">${link('login', _t('← Retour à la connexion'))}</p>`;
    else if (mode === 'confirm') body = `<h2>${_t('Confirme ton adresse')}</h2><p>${_t('Compte créé. Un e-mail de confirmation est parti à')} <b>${h(ui.authEmail)}</b>${_t('. Clique sur le lien qu’il contient : l’app s’ouvre et te connecte.')}</p>
        <p class="small muted">${_t('Rien reçu après quelques minutes ? Regarde dans les spams.')}</p>
        <p class="center">${link('login', _t('J’ai confirmé : me connecter'))}</p>`;
    else body = `<h2>${_t('Nouveau mot de passe')}</h2><form data-form="reset">
        <label>${_t('Nouveau mot de passe')} <span class="small muted">(${_t('8 caractères minimum, lettres et chiffres')})</span><input id="a-pass" type="password" autocomplete="new-password" minlength="8" required></label>
        <label>${_t('Confirme le mot de passe')}<input id="a-pass2" type="password" autocomplete="new-password" minlength="8" required></label>
        <button type="submit" class="btn big">${_t('Enregistrer')}</button></form>
        ${CL.user && state.onboarded ? `<p class="center">${link('cancel', _t('Annuler'))}</p>` : ''}`;
    return `<section class="authpage"><div class="auth-photo"></div>
      <div class="auth-box"><h1 class="logo">${APP_NAME}</h1><p class="tagline">${_t('Ton préparateur physique de poche.')}</p>${msg}<div class="card">${body}</div>
      <p class="hint center">${_t('Tes données sont protégées : chaque compte ne peut lire que ses propres données.')} <a href="privacy.html" target="_blank" rel="noopener">${_t('Confidentialité')}</a></p></div></section>`;
  }

  function accountCard() {
    if (!CL.enabled || !CL.user) return '';
    const at = syncInfo.at ? syncInfo.at.toLocaleTimeString(RC.i18n.locale(), { hour: '2-digit', minute: '2-digit' }) : '';
    const st = { ok: at ? t('Synchronisé à {h}', { h: at }) : t('Synchronisé'), offline: t('Hors ligne : synchronisation au retour du réseau.'), error: t('Synchronisation impossible : {err}', { err: syncInfo.msg }) }[syncInfo.status] || t('Synchronisation automatique.');
    return `<div class="card"><h2>👤 ${t('Compte')}</h2><p>${t('Connecté :')} <b>${h(CL.user.email)}</b></p><p class="small muted">${h(st)}</p>
      ${role() === 'coach' ? '' : `<label class="inline check-line"><input type="checkbox" id="share-toggle" ${chk(state.share)}><span>${t('Partager mes données pseudonymisées pour améliorer les programmes')}</span></label>
      <p class="hint">${t('Sans nom, e-mail ni texte libre.')} <a href="privacy.html#partage" target="_blank" rel="noopener">${t('Ce qui est partagé')}</a>. ${t('Si tu décoches, les données déjà partagées sont supprimées.')}</p>`}
      <div class="row"><button class="btn secondary" data-action="change-pass">${t('Changer le mot de passe')}</button><button class="btn secondary" data-action="logout">${t('Se déconnecter')}</button></div>
      <button class="btn danger" data-action="delete-account">${t('Supprimer mon compte')}</button></div>`;
  }

  async function logout() {
    if (!confirm(_t('Se déconnecter ? Les données de ce téléphone seront effacées. Elles restent dans ton compte.'))) return;
    clearTimeout(syncTimer);
    try { await CL.data.push(state); }
    catch (e) { if (!confirm(_t('Synchronisation impossible (') + CL.message(e) + _t(')\nLes dernières modifications seront perdues. Se déconnecter quand même ?'))) return; }
    await CL.auth.signOut();
    localStorage.removeItem(STORAGE_NAME); state = load();
    clearTeamData();
    Object.assign(ui, { tab: 'today', step: 0, auth: 'login', authMsg: '', authInfo: '', pickRole: false });
    render();
  }

  async function deleteAccount() {
    const ok = prompt(_t('Supprimer le compte efface toutes tes données (compte, téléphone et données partagées). Cette action est définitive.\n\nPour confirmer, écris SUPPRIMER :'));
    if (!['SUPPRIMER', 'DELETE'].includes(String(ok || '').trim().toUpperCase())) return; // mot de confirmation : français ou anglais
    if (role() === 'coach' || (state.coach && state.coach.teamId)) await removeCoachFiles();
    try { await CL.data.deleteAccount(); }
    catch (e) { toast(CL.message(e)); return; }
    clearTimeout(syncTimer);
    localStorage.removeItem(STORAGE_NAME); state = load();
    clearTeamData();
    Object.assign(ui, { tab: 'today', step: 0, auth: 'login', authMsg: '', authInfo: _t('Compte supprimé. Toutes tes données ont été effacées.'), pickRole: false });
    render();
  }

  function clearTeamData() {
    teamCache = { docs: [], notes: [] }; localStorage.removeItem(TEAM_CACHE);
    Object.assign(coach, { loaded: false, teams: [], members: [], progress: {}, docs: [], notes: {}, error: '' });
  }

  window.addEventListener('agon-signed-out', () => { ui.auth = 'login'; ui.authMsg = _t('Session expirée. Reconnecte-toi.'); render(); });
  window.addEventListener('online', () => scheduleSync(500));
  document.addEventListener('visibilitychange', () => {
    if (!CL.enabled || !CL.user) return;
    if (document.hidden) { clearTimeout(syncTimer); syncNow(); }
    else if (Date.now() - lastPull > 5 * 60 * 1000) afterSignIn(); // données modifiées sur un autre appareil
    else if (role() === 'player' && Date.now() - lastTeamPull > 60 * 1000) refreshTeam(); // nouveaux documents ou conseils
    else if (role() === 'coach' && !coach.loading) loadCoach();
  });

  /* ================= INSTALLATION SUR LE TÉLÉPHONE ================= */
  let installEvt = null; // proposé par Chrome / Edge / Samsung Internet sur Android
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; render(); });
  window.addEventListener('appinstalled', () => { installEvt = null; toast(APP_NAME + _t(' est installée')); render(); });
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function installCard(force) {
    if (isStandalone() || (state.hideInstall && !force)) return '';
    let how;
    if (installEvt) how = `<button class="btn" data-action="install">📲 ${t('Installer {app}', { app: APP_NAME })}</button>`;
    else if (isIOS) how = `<ol class="steps"><li>${t('Ouvrez ce site dans <b>Safari</b> (ou Chrome).')}</li><li>${t('Touchez le bouton <b>Partager</b> <span class="kbd">⬆︎</span> (en bas dans Safari, en haut à droite dans Chrome).')}</li><li>${t('Faites défiler et touchez <b>Sur l\'écran d\'accueil</b>, puis <b>Ajouter</b>.')}</li></ol>`;
    else how = `<ol class="steps"><li>${t('Ouvrez ce site dans <b>Chrome</b>.')}</li><li>${t('Touchez le menu <span class="kbd">⋮</span> en haut à droite.')}</li><li>${t('Touchez <b>Installer l\'application</b> (ou <b>Ajouter à l\'écran d\'accueil</b>).')}</li></ol>`;
    return `<div class="card install"><div class="row between"><h2>${t('Installer {app} sur le téléphone', { app: APP_NAME })}</h2>${force ? '' : `<button class="icon" data-action="hide-install" aria-label="${h(t('Masquer'))}">✕</button>`}</div>
      <p class="small">${t('L\'app s\'ouvre alors depuis l\'écran d\'accueil, en plein écran, et fonctionne sans réseau.')}</p>${how}</div>`;
  }

  /* ================= ACCUEIL (QUESTIONNAIRE) ================= */
  const STEPS = [
    { id: 'welcome', title: '' },
    { id: 'identity', title: _t('Qui êtes-vous ?') },
    { id: 'body', title: _t('Vos mensurations') },
    { id: 'sport', title: _t('Votre sport') },
    { id: 'positions', title: _t('Votre poste') },
    { id: 'experience', title: _t('Expérience en musculation') },
    { id: 'equipment', title: _t('Matériel disponible') },
    { id: 'week', title: _t('Votre semaine type') },
    { id: 'season', title: _t('Calendrier de la saison') },
    { id: 'team', title: _t('Ton équipe') },
    { id: 'program', title: _t('Programme existant') },
    { id: 'recovery', title: _t('Sommeil et alimentation') },
    { id: 'injuries', title: _t('Blessures') },
    { id: 'summary', title: _t('Récapitulatif') },
  ];

  function stepBody(id) {
    const p = P();
    switch (id) {
      case 'welcome': return `
        <div class="hero"><div class="logo">${APP_NAME}</div>
          <p class="lead">${_t('Votre préparateur physique de poche. Un programme adapté à votre poste, votre saison, votre récupération et vos blessures.')}</p></div>
        <div class="personas">${PERSONAS.map(x => `<div class="persona" style="--pc:${x.color}">${personaSVG(x.pose, x.color, x.hair)}<b>${h(x.title)}</b><span>${h(x.text)}</span></div>`).join('')}</div>
        <div class="card warn"><b>${_t('Important.')}</b> ${_t('Cette application donne des conseils de préparation physique. Elle ne remplace pas un médecin ni un kinésithérapeute. En cas de blessure récente, de douleur forte ou de symptôme dans un bras ou une jambe (fourmillements, perte de force), consultez avant de vous entraîner.')}</div>`;
      case 'identity': return `
        <div class="card warn small"><b>${_t('Important.')}</b> ${_t('Cette application donne des conseils de préparation physique. Elle ne remplace pas un médecin ni un kinésithérapeute. En cas de blessure récente, de douleur forte ou de symptôme dans un bras ou une jambe (fourmillements, perte de force), consultez avant de vous entraîner.')}</div>
        <label>${_t('Prénom')}<input data-f="name" value="${h(p.name)}" autocomplete="given-name"></label>
        <label>${_t('Sexe')}<select data-f="sex">${opt('', _t('— choisir —'), p.sex)}${opt('homme', _t('Homme'), p.sex)}${opt('femme', _t('Femme'), p.sex)}</select></label>
        <p class="hint">${_t('Le sexe change certaines priorités : prévention du genou (ligament croisé), travail du cou, nutrition (fer) et suivi du cycle si vous le souhaitez.')}</p>
        <label>${_t('Âge')}<input data-f="age" type="number" inputmode="numeric" min="12" max="70" value="${h(p.age)}"></label>`;
      case 'body': return `
        <label>${_t('Taille (cm)')}<input data-f="height" type="number" inputmode="numeric" value="${h(p.height)}"></label>
        <label>${_t('Poids (kg)')}<input data-f="weight" type="number" inputmode="decimal" step="0.1" value="${h(p.weight)}"></label>`;
      case 'sport': return `
        <label>${_t('Sport pratiqué')}<select data-f="sport">${opt('rugby', _t('Rugby'), p.sport)}<option disabled>${_t('Football (bientôt)')}</option><option disabled>${_t('Hockey (bientôt)')}</option></select></label>
        <fieldset><legend>${_t('Formats joués')}</legend>
          <label class="inline"><input type="checkbox" data-arr="formats" value="XV" ${chk(p.formats.includes('XV'))}> ${_t('Rugby à XV')}</label>
          <label class="inline"><input type="checkbox" data-arr="formats" value="7" ${chk(p.formats.includes('7'))}> ${_t('Rugby à 7')}</label>
        </fieldset>
        <label>${_t('Niveau')}<select data-f="level">${RC.LEVELS.map(l => opt(l.id, l.label, p.level)).join('')}</select></label>`;
      case 'positions': return `
        <label>${_t('Poste principal')}<select data-pos="0"><option value="">— ${_t('choisir')} —</option>${RC.POSITIONS.map(x => opt(x.id, x.label, p.positions[0])).join('')}</select></label>
        <label>${_t('Deuxième poste (facultatif)')}<select data-pos="1"><option value="">${_t('Aucun')}</option>${RC.POSITIONS.map(x => opt(x.id, x.label, p.positions[1])).join('')}</select></label>
        ${p.positions[0] ? `<div class="card info"><b>${_t('Priorités pour ce poste :')}</b> ${h(RC.POSITION[p.positions[0]].note)}</div>` : ''}`;
      case 'experience': return `
        <label>${_t('Expérience en musculation')}<select data-f="experience">
          ${opt('debutant', _t('Débutant (moins d\'un an)'), p.experience)}${opt('intermediaire', _t('Intermédiaire (1 à 3 ans)'), p.experience)}${opt('avance', _t('Avancé (plus de 3 ans)'), p.experience)}</select></label>
        <label class="inline"><input type="checkbox" data-f="knowsClean" ${chk(p.knowsClean)}> ${_t('Je maîtrise l\'épaulé (power clean)')}</label>
        <p class="hint">${_t('Charges maximales approximatives (1 répétition). Laissez vide si vous ne savez pas : l\'application utilisera l\'effort ressenti (RPE).')}</p>
        <div class="grid2">
          <label>${_t('Squat (kg)')}<input data-max="squat" type="number" inputmode="decimal" value="${h(p.maxes.squat)}"></label>
          <label>${_t('Développé couché (kg)')}<input data-max="bench" type="number" inputmode="decimal" value="${h(p.maxes.bench)}"></label>
          <label>${_t('Soulevé de terre (kg)')}<input data-max="deadlift" type="number" inputmode="decimal" value="${h(p.maxes.deadlift)}"></label>
          <label>${_t('Tractions max (rép.)')}<input data-max="pullups" type="number" inputmode="numeric" value="${h(p.maxes.pullups)}"></label>
        </div>`;
      case 'equipment': return `
        <label class="inline"><input type="checkbox" data-f="gym" ${chk(p.gym)}> ${_t('J\'ai accès à une salle de musculation complète')}</label>
        <fieldset><legend>${_t('Matériel à la maison')}</legend>
          <label class="inline"><input type="checkbox" data-arr="homeEquip" value="barre" ${chk(p.homeEquip.includes('barre'))}> ${_t('Barre de traction')}</label>
          <label class="inline"><input type="checkbox" data-arr="homeEquip" value="elastique" ${chk(p.homeEquip.includes('elastique'))}> ${_t('Élastique(s) de résistance')}</label>
        </fieldset>
        <label>${_t('Durée habituelle d\'une séance perso')}<select data-f="sessionMinutes">${[30, 45, 60, 75, 90].map(m => opt(m, m + ' min', p.sessionMinutes)).join('')}</select></label>`;
      case 'week': return `
        <p class="hint">${_t('Pour chaque jour : entraînement avec l\'équipe, et possibilité de faire une séance seul (à la salle ou à la maison).')}</p>
        <table class="weektable"><thead><tr><th></th><th>${_t('Équipe')}</th><th>${_t('Séance seul')}</th></tr></thead><tbody>
        ${RC.DAYS.map((d, i) => `<tr><td>${d}</td>
          <td><input type="checkbox" data-day="${i}" data-k="team" ${chk(p.week[i].team)}></td>
          <td><select data-day="${i}" data-k="solo">${opt('none', _t('Indisponible'), p.week[i].solo)}${opt('maison', _t('Maison / dehors'), p.week[i].solo)}${p.gym ? opt('salle', _t('Salle'), p.week[i].solo) : ''}</select></td></tr>`).join('')}
        </tbody></table>
        <label>${_t('Nombre maximum de séances perso par semaine')}<select data-f="maxSessions">${[2, 3, 4, 5, 6].map(m => opt(m, m, p.maxSessions)).join('')}</select></label>`;
      case 'season': return `
        <p class="hint">${_t('Ajoutez vos matchs et tournois. L\'application calcule la phase (préparation, force, puissance, affûtage, maintien) à partir de ces dates.')}</p>
        <div class="row">
          <input type="date" id="m-date">
          <select id="m-type">${opt('XV', 'XV')}${opt('7', _t('À 7'))}</select>
        </div>
        <div class="row"><input id="m-label" placeholder="${h(_t('Adversaire / lieu (facultatif)'))}"><label class="inline small"><input type="checkbox" id="m-tent"> ${_t('si qualifiés')}</label></div>
        <button class="btn secondary" data-action="add-match">+ ${_t('Ajouter')}</button>
        <ul class="list">${RC.D && P().matches.slice().sort((a, b) => a.date.localeCompare(b.date)).map(m => `
          <li><span><b>${h(D.nice(m.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</b> · ${h(matchLabel(m))}</span>
          <button class="icon" data-action="del-match" data-id="${m.id}" aria-label="${h(_t('Supprimer'))}">✕</button></li>`).join('')}</ul>`;
      case 'recovery': return `
        <h3>${_t('Sommeil')}</h3>
        <label>${_t('Heures de sommeil par nuit (moyenne)')}<input data-sleep="hours" type="number" step="0.5" min="3" max="12" value="${h(p.sleep.hours)}"></label>
        <label>${_t('Qualité du sommeil')}<select data-sleep="quality">${[1, 2, 3, 4, 5].map(v => opt(v, ['', _t('Très mauvaise'), _t('Mauvaise'), _t('Moyenne'), _t('Bonne'), _t('Très bonne')][v], p.sleep.quality)).join('')}</select></label>
        <label class="inline"><input type="checkbox" data-sleep="screens" ${chk(p.sleep.screens)}> ${_t('J\'utilise des écrans juste avant de dormir')}</label>
        <label class="inline"><input type="checkbox" data-sleep="irregular" ${chk(p.sleep.irregular)}> ${_t('Mes horaires de coucher sont irréguliers')}</label>
        ${p.sex === 'femme' ? `<h3>${_t('Santé féminine')}</h3>
        <label class="inline"><input type="checkbox" data-fem="track" ${chk(p.female.track)}> ${_t('Suivre mes symptômes liés au cycle dans le bilan du jour')}</label>
        <label class="inline"><input type="checkbox" data-fem="irregular" ${chk(p.female.irregular)}> ${_t('Mes cycles sont irréguliers ou absents depuis plus de 3 mois')}</label>
        <label class="inline"><input type="checkbox" data-fem="pregnant" ${chk(p.female.pregnant)}> ${_t('Je suis enceinte ou j\'ai accouché il y a moins de 12 mois')}</label>` : ''}
        <h3>${_t('Alimentation')}</h3>
        ${RC.NUTRI_Q.map(q => `<div class="yn"><span>${h(q.q)}</span><div>
          <button class="chip ${p.nutrition[q.id] === true ? 'on' : ''}" data-action="nutri" data-id="${q.id}" data-v="1">${_t('Oui')}</button>
          <button class="chip ${p.nutrition[q.id] === false ? 'on' : ''}" data-action="nutri" data-id="${q.id}" data-v="0">${_t('Non')}</button></div></div>`).join('')}`;
      case 'injuries': return injuryEditor();
      case 'team': {
        if (!canCloud()) return '<p class="hint">' + _t('Rejoindre l’équipe de ton préparateur physique demande un compte. Tu peux passer cette étape.') + '</p>';
        if (!state.team) return `<p>${_t('Ton préparateur physique utilise')} ${APP_NAME} ${_t('? Entre le code de l’équipe : ses programmes et documents arrivent dans ton app, adaptés à toi.')}</p>${teamJoinForm()}<p class="hint">${_t('Pas de code ? Passe cette étape : tu pourras rejoindre une équipe plus tard (Profil → Mon équipe).')}</p>`;
        return `<div class="card info"><p>✓ ${_t('Tu fais partie de')} <b>${h(state.team.name)}</b>${state.team.coachName ? _t(' (préparateur : ') + h(state.team.coachName) + ')' : ''}.</p></div>
          ${teamShareBlock()}
          ${myTeamDocs().filter(d => d.kind === 'program').map(d => `<div class="card"><p>📋 <b>${h(d.title)}</b></p>${P().program.source && P().program.source.docId === d.id ? '<p class="small">✓ ' + _t('Programme suivi') + '</p>' : `<button class="btn small" data-action="doc-follow" data-id="${d.id}">${_t('Suivre ce programme')}</button>`}</div>`).join('')}`;
      }
      case 'program': return programEditor();
      case 'summary': {
        const s = summaryLines();
        return `<h3 class="facts-title">${_t('Identité & mensurations')}</h3>${identityFacts()}
          <h3 class="facts-title">${_t('Rugby')}</h3>${sportFacts()}
          <h3 class="facts-title">${_t('Semaine type')}</h3>${weekFacts()}
          <ul class="summary">${s.slice(4).map(x => `<li>${x}</li>`).join('')}</ul>
          <p class="hint">${_t('Vous pourrez tout modifier plus tard dans l\'onglet Profil.')}</p>`;
      }
    }
    return '';
  }

  function injuryEditor() {
    const p = P();
    return `
      <p class="hint">${_t('Déclarez les blessures actuelles et les douleurs. L\'application retire ou remplace les exercices à risque et ajoute un bloc de soins.')}</p>
      <ul class="list">${p.injuries.map(i => `
        <li class="col"><div><b>${h(RC.injLabel(i))}</b> ${i.active === false ? '<span class="badge">' + _t('guérie') + '</span>' : ''}</div>
          <div class="row small">
            <select data-inj="${i.id}" data-k="stage">${RC.STAGES.map(s => opt(s.id, s.label, i.stage)).join('')}</select>
            <label class="inline">${_t('Douleur')} <input type="number" min="0" max="10" data-inj="${i.id}" data-k="pain" value="${h(i.pain)}" style="width:4em">/10</label>
          </div>
          <div class="row small">
            <button class="btn small secondary" data-action="toggle-inj" data-id="${i.id}">${i.active === false ? _t('Réactiver') : _t('Marquer guérie')}</button>
            <button class="btn small danger" data-action="del-inj" data-id="${i.id}">${_t('Supprimer')}</button>
          </div></li>`).join('') || '<li class="muted">' + _t('Aucune blessure déclarée.') + '</li>'}</ul>
      <details class="card" ${p.injuries.length ? '' : 'open'}><summary>+ ${_t('Ajouter une blessure')}</summary>
        <label>${_t('Zone')}<select id="i-zone">${RC.ZONES.map(z => opt(z.id, z.label, ui.injZone || 'epaule')).join('')}</select></label>
        <label>${_t('Côté')}<select id="i-side">${opt('g', _t('Gauche'))}${opt('d', _t('Droit'))}${opt('gd', _t('Les deux'))}${opt('na', _t('Sans objet'))}</select></label>
        <label>${_t('Type')}<select id="i-type">${(RC.INJURY_TYPES[ui.injZone || 'epaule'] || []).map(x => opt(x, _t(x))).join('')}</select></label>
        <label>${_t('Stade')}<select id="i-stage">${RC.STAGES.map(s => opt(s.id, s.label, 'reeducation')).join('')}</select></label>
        <p class="hint" id="i-stage-desc">${h(RC.STAGE.reeducation.desc)}</p>
        <label>${_t('Douleur actuelle (0-10)')}<input id="i-pain" type="number" min="0" max="10" value="3"></label>
        <label>${_t('Note (facultatif)')}<input id="i-note" placeholder="${h(_t('ex. avis médical, consignes du kiné'))}"></label>
        <button class="btn secondary" data-action="add-inj">${_t('Ajouter')}</button>
      </details>`;
  }

  const PG_EXAMPLE = '## Semaine 1\n# Lundi – Force bas\nSquat arrière : 4x5 @ 120 kg\nSoulevé de terre roumain : 3x8 @ 90 kg\nNordic : 3x5\n# Mercredi – Haut du corps\nDéveloppé couché : 4x6 @ 75%\nTractions : 4x8\n# Séance C (jour libre)\nSprints 10 m : 6x1';

  function programEditor() {
    const pr = P().program;
    let body = `<p class="hint">${_t('Vous suivez déjà un programme (préparateur physique, club, application) ? L’app le suit, vérifie qu’il est compatible avec vos blessures et vos matchs, et propose les compléments qui manquent.')}</p>
      <div class="row"><button class="chip ${pr.has ? '' : 'on'}" data-action="pg-has" data-v="0">${_t('Non, créez-le pour moi')}</button><button class="chip ${pr.has ? 'on' : ''}" data-action="pg-has" data-v="1">${_t('Oui, j’ai un programme')}</button></div>`;
    if (!pr.has) return body;
    body += `<label>${_t('Programme (texte collé ou fichier chargé)')}<textarea id="pg-text" rows="10" placeholder="${h(PG_EXAMPLE)}">${h(pr.text)}</textarea></label>
      <details class="hint"><summary>${_t('Format attendu')}</summary><p>${_t('Une ligne')} <b>${_t('# Jour – titre')}</b> ${_t('par séance (ou')} <b>${_t('# Séance A')}</b> : ${_t('l’app choisit le jour), puis une ligne par exercice :')} <b>${_t('Nom : séries x répétitions @ charge')}</b>${_t('. Les charges en % sont converties en kg avec vos maxima. Ajoutez')} <b>${_t('## Semaine 2')}</b> ${_t('pour un programme sur plusieurs semaines.')}</p>
      <p>${_t('Tableau (Excel → CSV) : colonnes')} <b>${_t('semaine ; jour ; séance ; exercice ; séries ; répétitions ; charge ; notes')}</b>.</p></details>
      <label>${_t('Ou charger un fichier texte / tableau (.txt, .csv)')}<input type="file" id="pg-file" accept=".csv,.txt,text/plain,text/csv"></label>
      <label class="inline"><input type="checkbox" id="pg-csv" ${chk(pr.kind === 'csv')}> ${_t('Le contenu est un tableau (CSV)')}</label>
      <label>${_t('Date de début du programme')}<input type="date" id="pg-start" value="${h(pr.startDate || D.today())}"></label>
      <button class="btn secondary" data-action="pg-parse">${_t('Analyser le programme')}</button>
      <label>${_t('PDF ou photos du programme (pour consultation)')}<input type="file" id="pg-att" accept="application/pdf,image/*" multiple></label>
      <p class="hint">${_t('L’application ne lit pas le contenu d’un PDF ou d’une photo : recopiez les séances dans le champ texte pour qu’elles soient analysées.')}</p>
      <ul class="list">${pr.attachments.map(a => `<li><span>📎 ${h(a.name)}</span><span><button class="btn small secondary" data-action="pg-view" data-id="${a.id}">${_t('Ouvrir')}</button> <button class="icon" data-action="pg-del-att" data-id="${a.id}">✕</button></span></li>`).join('')}</ul>`;
    if (pr.sessions.length) body += `<div class="card info">${programSummary()}</div>`;
    return body;
  }

  function programSummary() {
    const pr = P().program;
    if (!pr.has || !pr.sessions.length) return '<p class="muted">' + _t('Aucun programme importé : l’application génère le programme.') + '</p>';
    const items = pr.sessions.reduce((a, s) => a.concat(s.items), []);
    const unknown = [...new Set(items.filter(i => !i.exoId).map(i => i.name))];
    const src = pr.source && pr.source.docId ? `<p>📋 ${_t('Programme de ton préparateur :')} <b>${h(pr.source.title)}</b></p>` : '';
    return `${src}<p><b>${pr.sessions.length} ${_t('séance(s)')}</b> ${_t('sur')} ${pr.weeks} ${_t('semaine(s)')} · ${items.filter(i => i.exoId).length}/${items.length} ${_t('exercices reconnus')} · ${pr.active ? '<span class="badge">' + _t('actif') + '</span>' : '<span class="badge gray">' + _t('en pause') + '</span>'}</p>
      <ul class="tips">${pr.sessions.map(s => `<li>${s.week ? _t('S') + s.week + ' · ' : ''}${s.dow !== null && s.dow !== undefined ? RC.DAYS[s.dow] : _t('Jour libre')} – ${h(s.title)} (${s.items.length} ${_t('exercices')})</li>`).join('')}</ul>
      ${unknown.length ? `<p class="small muted">${_t('Non reconnus (non vérifiés) :')} ${h(unknown.join(', '))}</p>` : ''}
      <button class="btn small secondary" data-action="pg-toggle">${pr.active ? _t('Mettre en pause (revenir au programme généré)') : _t('Réactiver le programme importé')}</button>
      ${pr.source && pr.source.docId ? '<button class="btn small danger" data-action="doc-unfollow">' + _t('Ne plus suivre ce programme') + '</button>' : ''}`;
  }

  // Profils types illustrés (pictogrammes, aucune personne réelle).
  const PERSONAS = [
    { pose: 'sprint', color: '#22c55e', title: _t('Le finisseur'), text: _t('Ailier : vitesse max et appuis.') },
    { pose: 'scrum', color: '#f97316', title: _t('Le pilier'), text: _t('Force, cou et mêlée.') },
    { pose: 'pass', color: '#a78bfa', title: _t('La joueuse de 7'), text: _t('Efforts répétés et agilité.'), hair: true },
    { pose: 'catch', color: '#38bdf8', title: _t('L’arrière'), text: _t('Jeu aérien et relance.') },
  ];
  function personaSVG(pose, color, hair) {
    const F = {
      sprint: { head: [70, 20], lines: ['64,32 54,70', '62,38 78,50 90,42', '62,38 46,50 36,40', '54,70 74,86 70,112', '54,70 40,94 22,98'], ball: [86, 52, -30] },
      scrum: { head: [92, 52], lines: ['84,58 46,56', '82,62 98,72', '46,56 34,84 20,110', '46,56 54,86 44,112'], ball: null },
      pass: { head: [54, 22], lines: ['56,34 62,72', '56,40 76,54 94,50', '56,40 68,58 90,58', '62,72 46,96 40,120', '62,72 78,94 86,118'], ball: [100, 52, 0] },
      catch: { head: [60, 30], lines: ['60,42 60,78', '60,46 48,26 52,12', '60,46 72,26 68,12', '60,78 50,100 56,124', '60,78 74,94 66,108'], ball: [60, 6, 90] },
    }[pose];
    const hairPath = hair ? `<path d="M${F.head[0] - 8},${F.head[1] - 2} q-12,4 -14,14" stroke="${color}" stroke-width="6" fill="none" stroke-linecap="round"/>` : '';
    return `<svg viewBox="0 0 120 130" class="pict" aria-hidden="true">
      <ellipse cx="60" cy="126" rx="40" ry="3" fill="#1e293b"/>
      ${F.lines.map(l => `<polyline points="${l}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
      <circle cx="${F.head[0]}" cy="${F.head[1]}" r="10" fill="${color}"/>${hairPath}
      ${F.ball ? `<ellipse cx="${F.ball[0]}" cy="${F.ball[1]}" rx="10" ry="6.5" transform="rotate(${F.ball[2]} ${F.ball[0]} ${F.ball[1]})" fill="#f8fafc"/>` : ''}</svg>`;
  }

  function summaryLines() {
    const p = P();
    const pos = p.positions.filter(Boolean).map(x => RC.POSITION[x].label).join(' / ') || '—';
    const team = p.week.map((d, i) => d.team ? RC.DAYS_SHORT[i] : null).filter(Boolean).join(', ') || 'aucun';
    const solo = p.week.map((d, i) => d.solo !== 'none' ? RC.DAYS_SHORT[i] + (d.solo === 'salle' ? ' (salle)' : ' (maison)') : null).filter(Boolean).join(', ') || 'aucune';
    const bmi = p.height && p.weight ? (p.weight / Math.pow(p.height / 100, 2)).toFixed(1).replace('.', ',') : '—';
    return [
      `<b>${h(p.name || _t('Joueur'))}</b> (${p.sex === 'femme' ? _t('F') : _t('H')}), ${h(p.age)} ${_t('ans')} · ${h(p.height)} cm · ${h(p.weight)} ${_t('kg (IMC')} ${bmi})`,
      `${_t('Rugby')} ${p.formats.map(f => f === '7' ? _t('à 7') : _t('à XV')).join(' + ')} · ${h((RC.LEVELS.find(l => l.id === p.level) || {}).label)}`,
      `${_t('Poste :')} ${h(pos)}`,
      `${_t('Équipe :')} ${h(team)} · ${_t('Séances seul possibles :')} ${h(solo)} (${_t('max')} ${p.maxSessions}/${_t('semaine')})`,
      `${p.matches.length} ${_t('match(s) / tournoi(s) au calendrier')}`,
      `${_t('Blessures actives :')} ${RC.activeInjuries(p).map(i => h(RC.injLabel(i))).join(' ; ') || 'aucune'}`,
    ];
  }

  /* Fiches lisibles : une information par ligne (libellé à gauche, valeur en gras et en couleur à droite).
   * rows = [[icône, libellé, valeur HTML, couleur (red | sky | green | gold | ''), précision facultative]] */
  function facts(rows) {
    return `<dl class="facts">${rows.map(([icon, label, value, color, note]) => `<div class="fact${String(value).includes('daychip') ? ' stack' : ''}">
      <dt><span class="fi" aria-hidden="true">${icon}</span>${h(label)}</dt>
      <dd class="${color || ''}">${value}${note ? `<small>${h(note)}</small>` : ''}</dd></div>`).join('')}</dl>`;
  }
  const dash = v => (v === '' || v == null ? '—' : h(v));
  const dayChips = list => list.length ? list.map(x => `<span class="daychip">${h(x)}</span>`).join('') : '<span class="muted">' + _t('aucun') + '</span>';
  function identityFacts() {
    const p = P();
    const bmi = p.height && p.weight ? (p.weight / Math.pow(p.height / 100, 2)).toFixed(1).replace('.', ',') : '';
    return facts([
      ['👤', _t('Prénom'), dash(p.name || _t('Joueur')), ''],
      ['⚧', _t('Sexe'), p.sex === 'femme' ? _t('Femme') : p.sex === 'homme' ? _t('Homme') : '—', ''],
      ['🎂', _t('Âge'), p.age ? h(p.age) + ' ans' : '—', ''],
      ['📏', _t('Taille'), p.height ? h(p.height) + ' cm' : '—', 'sky'],
      ['⚖️', _t('Poids'), p.weight ? h(p.weight) + ' kg' : '—', 'sky'],
      ['📊', 'IMC', bmi || '—', 'sky'],
    ]);
  }
  function sportFacts() {
    const p = P();
    const lvl = ((RC.LEVELS.find(l => l.id === p.level) || {}).label || '—').split(' – ');
    const pos = p.positions.filter(Boolean).map(x => RC.POSITION[x].label);
    return facts([
      ['🏉', _t('Sport'), _t('Rugby ') + p.formats.map(f => f === '7' ? _t('à 7') : _t('à XV')).join(' + '), 'red'],
      ['🏆', _t('Niveau'), h(lvl[0]), 'red', lvl.slice(1).join(' – ')],
      ['🎯', _t('Poste'), h(pos[0] || '—'), 'red', pos[1] ? _t('Aussi : ') + pos[1] : ''],
    ]);
  }
  function weekFacts() {
    const p = P();
    const team = p.week.map((d, i) => d.team ? RC.DAYS_SHORT[i] : null).filter(Boolean);
    const solo = p.week.map((d, i) => d.solo !== 'none' ? RC.DAYS_SHORT[i] + (d.solo === 'salle' ? _t(' · salle') : _t(' · maison')) : null).filter(Boolean);
    return facts([
      ['👥', _t('Entraînements d’équipe'), dayChips(team), 'gold'],
      ['🏋️', _t('Séances seul possibles'), dayChips(solo), 'green'],
      ['🔢', _t('Maximum par semaine'), h(p.maxSessions) + _t(' séances'), ''],
    ]);
  }
  function maxesFacts() {
    const m = P().maxes;
    return facts([
      ['🦵', _t('Squat'), m.squat ? h(m.squat) + ' kg' : '—', 'sky'],
      ['💪', _t('Développé couché'), m.bench ? h(m.bench) + ' kg' : '—', 'sky'],
      ['🏋️', _t('Soulevé de terre'), m.deadlift ? h(m.deadlift) + ' kg' : '—', 'sky'],
      ['🧗', _t('Tractions'), m.pullups ? h(m.pullups) + _t(' rép.') : '—', 'sky'],
    ]);
  }

  function validateStep(id) {
    const p = P();
    if (id === 'identity' && !p.name.trim()) return _t('Indiquez votre prénom.');
    if (id === 'identity' && !(p.age > 0)) return _t('Indiquez votre âge.');
    if (id === 'identity' && !p.sex) return _t('Indiquez votre sexe.');
    if (id === 'body' && (!(p.height > 0) || !(p.weight > 0))) return _t('Indiquez votre taille et votre poids.');
    if (id === 'sport' && !p.formats.length) return _t('Choisissez au moins un format.');
    if (id === 'positions' && !p.positions[0]) return _t('Choisissez votre poste principal.');
    if (id === 'week' && !p.week.some(d => d.solo !== 'none')) return _t('Indiquez au moins un jour disponible pour une séance seul.');
    return null;
  }

  function renderIntro() {
    return `<section class="intro">
      <div class="intro-bg"></div>
      <a class="credit" href="https://unsplash.com/photos/b8qifc7x9AY" target="_blank" rel="noopener">${_t('Photo : sporlab / Unsplash')}</a>
      <div class="intro-content">
        <h1 class="logo">${APP_NAME}</h1>
        <p class="tagline">${_t('Ton préparateur physique de poche.')}</p>
        <ul class="intro-points"><li>${_t('Programme adapté à ton poste et à ta saison')}</li><li>${_t('Séances ajustées à tes blessures et à ta forme')}</li><li>${_t('Préparateur physique ? Partage tes programmes et suis ton équipe')}</li></ul>
        <button class="btn big" data-action="pick-role">${_t('Commencer')}</button>
        <label class="link small">${_t('J\'ai une sauvegarde : importer')}<input type="file" accept="application/json" id="import" hidden></label>
      </div></section>`;
  }

  function renderOnboarding() {
    const s = STEPS[ui.step];
    if (s.id === 'welcome' && !ui.editing) return renderIntro();
    const progress = Math.round(100 * ui.step / (STEPS.length - 1));
    return `<div class="wizard">
      <div class="progress"><div style="width:${progress}%"></div></div>
      <p class="muted small">${_t('Étape')} ${ui.step + 1} / ${STEPS.length}</p>
      ${s.title ? `<h1>${h(s.title)}</h1>` : ''}
      <div class="stepbody">${stepBody(s.id)}</div>
      <div class="nav">
        ${ui.editing ? `<button class="btn secondary" data-action="edit-done">${_t('Enregistrer')}</button>` :
          (ui.step > 0 ? `<button class="btn secondary" data-action="prev">${_t('Retour')}</button>` : '<span></span>')}
        ${!ui.editing ? (ui.step < STEPS.length - 1 ? `<button class="btn" data-action="next">${_t('Suivant')}</button>` : `<button class="btn" data-action="finish">${_t('Créer mon programme')}</button>`) : ''}
      </div></div>`;
  }

  /* ================= AUJOURD'HUI ================= */
  function phaseCard(ctx) {
    const ph = RC.PHASES[ctx.phase];
    let next = '';
    if (ctx.next) {
      const d = D.diff(ctx.next.date, D.today());
      next = `<div class="next">${_t('Prochain :')} <b>${h(matchLabel(ctx.next))}</b><br>${h(D.nice(ctx.next.date))} · ${d === 0 ? _t('aujourd’hui') : d === 1 ? _t('demain') : _t('dans {n} jours', { n: d })}</div>`;
    }
    return `<div class="card phase" style="--ph:${ph.color}">
      <div class="phase-top"><span class="badge" style="background:${ph.color}">${h(ph.label)}</span>${ctx.deload ? '<span class="badge gray">' + _t('Semaine allégée') + '</span>' : ''}${ctx.weeksOut ? `<span class="muted small">${ctx.weeksOut} ${_t('sem. avant la compétition')}</span>` : ''}</div>
      <p>${h(ph.goal)}${ctx.deload ? _t(' Cette semaine, le volume baisse d\'environ 40 % pour assimiler le travail.') : ''}</p>${next}</div>`;
  }

  function injuryAlerts() {
    const out = [];
    if (P().sex === 'femme' && P().female.pregnant) out.push('<b>' + _t('Grossesse ou post-partum') + '</b> : ' + _t('ce programme n’est pas conçu pour cette période. Suivez les consignes de votre sage-femme, de votre médecin ou d’un kiné spécialisé (périnée) avant toute reprise.') + '');
    if (P().sex === 'femme' && P().female.irregular) out.push('<b>' + _t('Cycles irréguliers ou absents') + '</b> : ' + _t('cela peut signaler un manque d’énergie (RED-S), avec un risque de fracture de fatigue. Parlez-en à un médecin du sport.') + '');
    RC.activeInjuries(P()).forEach(i => {
      if (i.stage === 'aigu') out.push(`<b>${h(RC.injLabel(i))}</b> : ${_t('stade aigu ou non diagnostiqué. Le programme évite cette zone. Faites-la évaluer par un médecin ou un kiné, puis mettez à jour le stade.')}`);
      if (/stinger/i.test(i.type || '')) out.push(_t('Décharge électrique dans le bras : pas de contact ni de plaquage avant un avis médical. Consultez en urgence si la faiblesse ou les fourmillements persistent.'));
      if (i.temp) {
        out.push(`<b>${h(RC.injLabel(i))} (${i.pain}/10)</b> : ${_t('zone ménagée jusqu’au')} ${h(D.nice(i.until, { day: 'numeric', month: 'long' }))}. ${i.reports >= 3 ? _t('La douleur revient depuis plusieurs séances : fais-la évaluer par un médecin ou un kiné.') : _t('Si elle dure, fais-la évaluer.')} <button class="link" data-action="flag-to-inj" data-id="${i.id}">${_t('La déclarer comme blessure')}</button>`);
        return;
      }
      const pains = state.logs.filter(l => l.pain && l.pain[i.id] != null).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2).map(l => Number(l.pain[i.id]));
      if (pains.length === 2 && pains.every(v => v >= 6)) out.push(`<b>${h(RC.injLabel(i))}</b> : ${_t('douleur ≥ 6/10 sur les deux dernières séances. Revenez au stade précédent et parlez-en à votre kiné.')}`);
    });
    return out.length ? `<div class="card warn">${out.map(x => `<p>⚠️ ${x}</p>`).join('')}</div>` : '';
  }

  // Message affiché une fois après un bilan.
  function flashCard() {
    const m = ui.flash; ui.flash = null;
    return m && m.length ? `<div class="card info">${m.map(x => `<p>${x}</p>`).join('')}</div>` : '';
  }

  // Entraînements d'équipe et matchs des 3 derniers jours sans bilan.
  function missingDebriefs() {
    const today = D.today(), out = [];
    for (let k = 3; k >= 1; k--) {
      const d = D.add(today, -k);
      if (state.createdAt && d < state.createdAt) continue;
      const day = RC.planWeek(state, D.monday(d)).days[D.dow(d)];
      if (day.match && !findLog(d, 'MATCH')) out.push([d, 'MATCH']);
      else if (day.team && !day.match && !findLog(d, 'TEAM')) out.push([d, 'TEAM']);
    }
    if (!out.length) return '';
    return `<div class="card"><h2>${_t('Bilans à faire')}</h2>${out.map(([d, t]) => `<div class="item"><span>${sessLabel(t)}<br><span class="small muted">${h(D.nice(d, { weekday: 'long', day: 'numeric', month: 'short' }))}</span></span><button class="btn small" data-action="open-debrief" data-date="${d}" data-type="${t}">${_t('Bilan')}</button></div>`).join('')}</div>`;
  }

  function dayTypeFor(day) {
    if (day.match) return 'match';
    if (day.toNext === 1) return 'veille';
    if (day.team || day.sessions.some(s => !s.optional && s.type !== 'RECUP')) return 'entrainement';
    return 'repos';
  }

  function renderToday() {
    const today = D.today();
    const wp = RC.planWeek(state, D.monday(today));
    const day = wp.days[D.dow(today)];
    const w = state.wellness[today];
    const r = RC.readiness(w);
    const n = RC.nutritionAdvice(P(), dayTypeFor(day));
    const dtLabel = { match: _t('jour de match'), veille: _t('veille de match'), entrainement: _t('jour d\'entraînement'), repos: _t('jour de repos') }[dayTypeFor(day)];

    let todayHtml = '';
    const dbBtn = type => { const l = findLog(today, type); return `<button class="btn small ${l ? 'secondary' : ''}" data-action="open-debrief" data-date="${today}" data-type="${type}">${l ? _t('Bilan ✓') : _t('Bilan')}</button>`; };
    if (day.match) todayHtml += `<div class="item match"><span>🏉 <b>${h(matchLabel(day.match))}</b><br><span class="small">${_t('Bon match ! Après : hydratation, protéines et glucides dans l\'heure.')}</span></span>${dbBtn('MATCH')}</div>`;
    if (day.team) todayHtml += `<div class="item team"><span>👥 <b>${_t('Entraînement avec l\'équipe')}</b><br><span class="small muted">${_t('Fais le bilan après la séance.')}</span></span>${dbBtn('TEAM')}</div>`;
    day.sessions.forEach(s => {
      const done = findLog(today, skey(s));
      todayHtml += `<div class="item sess ${done ? 'done' : ''}"><span>${s.icon} <b>${h(s.label)}</b>${s.optional ? ' <span class="badge gray">' + _t('facultatif') + '</span>' : ''}<br><span class="small muted">${placeLabel(s.place)}${s.movedFrom ? ' · ' + h(t('reportée du {d}', { d: shortDate(s.movedFrom) })) : ''}</span></span>
        <span class="row nowrap"><button class="btn small" data-action="open-session" data-date="${today}" data-type="${skey(s)}">${done ? _t('Voir ✓') : _t('Ouvrir')}</button>${done ? '' : menuBtn(today, skey(s), s.label)}</span></div>`;
    });
    todayHtml += offItems(day, today);
    if (!todayHtml) todayHtml = '<div class="item">😴 ' + _t('Repos. Marche, mobilité légère et bon sommeil.') + '</div>';
    todayHtml += `<button class="link more" data-action="add-free" data-date="${today}">+ ${t('Noter une séance non prévue')}</button>`;
    let swap = '';
    if (r && r.level === 'bas' && day.sessions.some(s => ['FORCE_BAS', 'FORCE_HAUT', 'TOTAL', 'VITESSE', 'COND'].includes(s.type))) {
      swap = `<button class="btn secondary" data-action="open-session" data-date="${today}" data-type="RECUP">${_t('Faire une séance de récupération à la place')}</button>`;
    }

    const inj = declared(), next = upcomingAppts()[0], todo = kineTodo(today);
    const alerts = injuryAlerts();
    const health = inj.length || next || todo.length || alerts ? `<section class="card"><h2>🩹 ${_t('Santé')}</h2><ul class="list compact">
        ${alerts ? '<li><span>⚠️ <b>' + _t('Points d’attention') + '</b> ' + _t('à lire') + '</span></li>' : ''}
        ${inj.length ? `<li><span>${inj.length} ${_t('blessure')}${inj.length > 1 ? 's' : ''} ${_t('suivie')}${inj.length > 1 ? 's' : ''} : ${h(inj.map(i => RC.injLabel(i)).join(', '))}</span></li>` : ''}
        ${next ? `<li><span>📅 ${_t('Prochain RDV :')} <b>${h(apptLabel(next))}</b></span></li>` : ''}
</ul>
        ${todo.length ? `<p class="lbl">📝 ${_t('Exos du kiné aujourd’hui')}</p>${kineChecklist(today)}` : ''}
        <button class="link more" data-action="tab" data-tab="health">${_t('Voir ma santé')} →</button></section>` : '';

    return `<header class="banner">${bannerPhoto()}<div class="banner-txt"><p class="small">${h(D.nice(today))}</p><h1>${_t('Salut')} ${h(P().name)} 👋</h1></div></header>
      ${installCard()}
      ${flashCard()}
      ${teamTodayCards()}
      ${checkupCard()}
      ${missingDebriefs()}
      ${lateCard()}
      <section class="card"><h2>🏋️ ${_t('Au programme aujourd’hui')}</h2>${todayHtml}${swap}<button class="link more" data-action="tab" data-tab="week">${_t('Voir la semaine')} →</button></section>
      ${health}
      <section class="card"><h2>🍽️ ${_t('Nutrition')} · ${dtLabel}</h2>${foodSummary(today) || facts([['🍗', _t('Protéines visées'), h(n.protG[0] + '-' + n.protG[1]) + ' g', 'sky']])}
        <div class="row"><button class="btn secondary" data-action="open-food" data-date="${today}">${_t('Noter mes repas')}</button></div>
        <button class="link more" data-action="tab" data-tab="nutrition">${_t('Conseils nutrition')} →</button></section>`;
  }

  /* ================= SANTÉ : CHECK-UP, BLESSURES, RDV, EXOS DU KINÉ ================= */
  const WHO = [['medecin', _t('Médecin')], ['kine', _t('Kiné / physio')], ['osteo', _t('Ostéo')], ['specialiste', _t('Spécialiste')], ['autre', _t('Autre')]];
  const whoLabel = w => (WHO.find(x => x[0] === w) || [w, w || ''])[1];
  const appts = () => (P().appts = P().appts || []);
  const upcomingAppts = () => appts().filter(a => a.date >= D.today()).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const injById = id => P().injuries.find(i => i.id === id);
  const declared = () => P().injuries.filter(i => i.active !== false);
  const shortDate = d => D.nice(d, { weekday: 'short', day: 'numeric', month: 'short' });
  const apptLabel = a => `${whoLabel(a.who)} · ${shortDate(a.date)}${a.time ? _t(' à ') + a.time.replace(':', ' h ') : ''}`;
  function injHistory(inj, text) { inj.history = inj.history || []; inj.history.push({ date: D.today(), text }); }
  const doneOn = date => ((state.rehabDone || {})[date] || []);

  // Ajoute à la fiche les exercices trouvés dans les notes (sans doublon de nom). Renvoie le nombre ajouté.
  function addFoundExos(inj, found) {
    inj.exos = inj.exos || [];
    const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
    let n = 0;
    found.forEach(f => {
      if (inj.exos.some(x => norm(x.name) === norm(f.name))) return;
      inj.exos.push({ id: uid(), name: f.name, dose: f.dose, freq: inj.exoMode === 'apart' && f.freq === 'seance' ? 'jour' : f.freq, note: '', fromNotes: true }); n++;
    });
    if (n) injHistory(inj, n + ' exercice' + (n > 1 ? 's' : '') + _t(' repéré') + (n > 1 ? 's' : '') + _t(' dans les notes'));
    return n;
  }

  // Fichier agenda (.ics) : le téléphone propose d'ajouter le RDV à son calendrier (rappel 2 h avant).
  function downloadIcs(a) {
    const inj = a.injId && injById(a.injId);
    const esc = t => String(t || '').replace(/[\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const p2 = n => String(n).padStart(2, '0');
    const d = a.date.replace(/-/g, '');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    let when;
    if (a.time) {
      const end = new Date(`${a.date}T${a.time}:00`); end.setHours(end.getHours() + 1);
      when = `DTSTART:${d}T${a.time.replace(':', '')}00\r\nDTEND:${end.getFullYear()}${p2(end.getMonth() + 1)}${p2(end.getDate())}T${p2(end.getHours())}${p2(end.getMinutes())}00`;
    } else when = `DTSTART;VALUE=DATE:${d}\r\nDTEND;VALUE=DATE:${D.add(a.date, 1).replace(/-/g, '')}`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Agon//FR', 'BEGIN:VEVENT', `UID:${a.id}${_t('@agon')}`, `DTSTAMP:${stamp}`, when,
      `SUMMARY:${esc(_t('RDV ') + whoLabel(a.who) + (inj ? ' – ' + RC.injLabel(inj) : ''))}`, a.note ? `DESCRIPTION:${esc(a.note)}` : '',
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Rendez-vous', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `${_t('rdv')}-${a.who}-${a.date}${_t('.ics')}`;
    document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    a.inCal = true; save();
  }

  // Exos du kiné à faire ce jour-là (hors « à chaque séance », déjà intégrés aux séances).
  function kineTodo(date) {
    const mon = D.monday(date), out = [];
    declared().forEach(inj => (inj.exos || []).forEach(x => {
      if (!x.name || (x.freq === 'seance' && inj.exoMode !== 'apart')) return;
      const key = 'kine_' + x.id, done = doneOn(date).includes(key);
      let week = 0;
      for (let k = 0; k < 7; k++) { const d = D.add(mon, k); if (doneOn(d).includes(key)) week++; }
      if (!['jour', 'seance'].includes(x.freq) && !done && week >= Number(x.freq)) return; // quota de la semaine atteint
      out.push({ inj, x, key, done, week });
    }));
    return out;
  }
  function kineChecklist(date) {
    const list = kineTodo(date);
    if (!list.length) return '';
    return `<ul class="checklist">${list.map(({ inj, x, key, done, week }) => `<li><label class="inline"><input type="checkbox" data-rdone="${key}" ${chk(done)}>
      <span><b>${h(x.name)}</b>${x.dose ? ' · ' + h(x.dose) : ''}<br><span class="small muted">${h(RC.injLabel(inj))}${!['jour', 'seance'].includes(x.freq) ? ` · ${week}/${h(x.freq)} ${_t('cette semaine')}` : ''}</span></span></label></li>`).join('')}</ul>`;
  }

  // Séance perso, entraînement d'équipe ou match prévu aujourd'hui (hors séances facultatives).
  function hasSessionToday() {
    const day = RC.planWeek(state, D.monday(D.today())).days[D.dow(D.today())];
    return !!(day.match || day.team || day.sessions.some(x => !x.optional));
  }

  // Carte d'entrée du check-up (Accueil et Santé).
  function checkupCard() {
    const w = state.wellness[D.today()];
    if (!w && hasSessionToday()) return `<section class="card cta warn" aria-labelledby="cu-title"><h2 id="cu-title">⚠️ ${_t('Séance aujourd’hui : check-up pas encore fait')}</h2>
      <p class="small">${_t('Sans check-up, ta séance n’est pas adaptée à ta forme ni à tes douleurs du jour. Une minute suffit.')}</p>
      <button class="btn big" data-action="open-checkup">${_t('Check-up rapide')}</button></section>`;
    if (!w) return `<section class="card cta" aria-labelledby="cu-title"><h2 id="cu-title">${_t('Comment ça va aujourd’hui ?')}</h2>
      <p class="small">${_t('Sommeil, forme, blessures, rendez-vous : une minute pour que ta séance s’adapte à toi.')}</p>
      <button class="btn big" data-action="open-checkup">${_t('Check-up rapide')}</button></section>`;
    const r = RC.readiness(w);
    return `<section class="card ready ${r.level}"><div class="score" aria-label="Forme ${r.score} sur 100">${r.score}</div><div><b>${_t('Forme du jour')}</b><p>${h(r.msg)}</p>
      <button class="link" data-action="open-checkup">${_t('Refaire le check-up')}</button></div></section>`;
  }

  const scaleHtml = (k, labels, vals) => `<div class="scale" role="group" aria-label="${h(labels[2] || k)}"><span>${labels[0]}</span><div>${(vals || [1, 2, 3, 4, 5]).map(v => `<button class="dot ${Number(ui.ci[k] || 0) === v ? 'on' : ''}" aria-pressed="${Number(ui.ci[k] || 0) === v}" data-action="ci" data-k="${k}" data-v="${v}">${v}</button>`).join('')}</div><span>${labels[1]}</span></div>`;
  const painRange = (attr, id, v) => `<div class="range"><input type="range" min="0" max="10" step="1" ${attr}="${id}" value="${h(v)}" aria-label="${h(_t('Douleur sur 10'))}"><output>${h(v)}/10</output></div>`;

  function openCheckup() {
    const w = state.wellness[D.today()];
    const pain = {}; RC.activeInjuries(P()).forEach(i => { pain[i.id] = Number(i.pain) || 0; });
    ui.ci = w ? JSON.parse(JSON.stringify(Object.assign({ pain: {} }, w))) : { sleepH: P().sleep.hours || 7.5, sleepQ: 3, energy: 3, soreness: 3, stress: 3, mood: 3, pain };
    ui.ci.pain = Object.assign(pain, ui.ci.pain);
    ui.cu = {};
    if (ui.tab !== 'checkup') ui.back = ui.tab;
    ui.tab = 'checkup'; render(); window.scrollTo(0, 0);
  }

  function addInjuryForm(open) {
    return `<details class="card sub-card" ${open ? 'open' : ''}><summary>${_t('＋ Signaler une nouvelle douleur ou blessure')}</summary>
      <label>${_t('Zone')}<select id="i-zone">${RC.ZONES.map(z => opt(z.id, z.label, ui.injZone || 'epaule')).join('')}</select></label>
      <label>${_t('Côté')}<select id="i-side">${opt('g', _t('Gauche'))}${opt('d', _t('Droit'))}${opt('gd', _t('Les deux'))}${opt('na', _t('Sans objet'))}</select></label>
      <label>${_t('Type')}<select id="i-type">${(RC.INJURY_TYPES[ui.injZone || 'epaule'] || []).map(x => opt(x, _t(x))).join('')}</select></label>
      <label>${_t('Stade')}<select id="i-stage">${RC.STAGES.map(s => opt(s.id, s.label, 'aigu')).join('')}</select></label>
      <p class="hint" id="i-stage-desc">${h(RC.STAGE.aigu.desc)}</p>
      <label>${_t('Douleur actuelle (0-10)')}<input id="i-pain" type="number" inputmode="numeric" min="0" max="10" value="3"></label>
      <button class="btn secondary" data-action="add-inj">${_t('Ajouter')}</button></details>`;
  }

  function apptForm(injId) {
    const inj = declared();
    return `<details class="sub-card"><summary>${_t('＋ Ajouter un rendez-vous')}</summary>
      <div class="row two"><label>${_t('Date')}<input type="date" id="ap-date" min="${D.today()}" value="${D.add(D.today(), 7)}"></label><label>${_t('Heure')} <span class="muted small">(${_t('facultatif')})</span><input type="time" id="ap-time"></label></div>
      <label>${_t('Avec')}<select id="ap-who">${WHO.map(([v, l]) => opt(v, l, 'kine')).join('')}</select></label>
      ${injId ? `<input type="hidden" id="ap-inj" value="${h(injId)}">` : inj.length ? `<label>${_t('Pour')}<select id="ap-inj">${opt('', _t('Pas de blessure en particulier'))}${inj.map(i => opt(i.id, RC.injLabel(i), inj.length === 1 ? i.id : '')).join('')}</select></label>` : ''}
      <label>${_t('Note')} <span class="muted small">(${_t('facultatif')})</span><input id="ap-note" placeholder="${h(_t('Ex. : bilan de reprise, apporter l’IRM'))}"></label>
      <button class="btn secondary" data-action="add-appt">${_t('Ajouter le rendez-vous')}</button></details>`;
  }

  function apptList(list) {
    return `<ul class="list">${list.map(a => { const i = a.injId && injById(a.injId); return `<li><span><b>📅 ${h(apptLabel(a))}</b>${i ? `<br><span class="small muted">${h(RC.injLabel(i))}</span>` : ''}${a.note ? `<br><span class="small">${h(a.note)}</span>` : ''}</span>
      <span class="row nowrap"><button class="btn small secondary" data-action="appt-ics" data-id="${a.id}">${a.inCal ? _t('📲 Agenda ✓') : _t('📲 Agenda')}</button><button class="icon" data-action="del-appt" data-id="${a.id}" aria-label="${h(_t('Supprimer ce rendez-vous'))}">✕</button></span></li>`; }).join('') || '<li class="muted">' + _t('Aucun rendez-vous prévu.') + '</li>'}</ul>`;
  }

  function renderCheckup() {
    const ci = ui.ci, inj = declared(), flags = (P().flags || []).filter(f => f.until >= D.today());
    const injBlock = i => {
      const cu = ui.cu[i.id] || {};
      return `<div class="inj-cu"><div class="row between"><b>${h(RC.injLabel(i))}</b><span class="badge stage-${h(i.stage)}">${h(RC.STAGE[i.stage].label.split(' /')[0])}</span></div>
        <p class="lbl">${_t('Douleur aujourd’hui')}</p>${painRange('data-ci-pain', i.id, ci.pain[i.id] != null ? ci.pain[i.id] : i.pain)}
        <details ${Object.keys(cu).length ? 'open' : ''}><summary>${_t('Du nouveau ? Diagnostic, consignes, évolution')}</summary>
          <label>${_t('Où en est la blessure ?')}<select data-cu="${i.id}" data-k="stage">${RC.STAGES.map(s => opt(s.id, s.label, cu.stage || i.stage)).join('')}</select></label>
          <label>${_t('Diagnostic')} <span class="muted small">(${_t('si tu en as eu un')})</span><input data-cu="${i.id}" data-k="diag" value="${h(cu.diag != null ? cu.diag : (i.diag && i.diag.text) || '')}" placeholder="${h(_t('Ex. : entorse du ligament latéral, grade 2'))}"></label>
          <label>${_t('Posé par')}<select data-cu="${i.id}" data-k="by">${WHO.map(([v, l]) => opt(v, l, cu.by || (i.diag && i.diag.by) || 'medecin')).join('')}</select></label>
          <label>${_t('Ce que le médecin ou le kiné t’a dit')} <span class="muted small">(${_t('prends des notes, comme ça vient')})</span><textarea rows="4" data-cu="${i.id}" data-k="advice" placeholder="${h(_t('Ex. :&#10;Pas de course pendant 10 jours&#10;Pont fessier 3x12 tous les jours&#10;Équilibre sur une jambe 3x30s, 4 fois par semaine'))}">${h(cu.advice != null ? cu.advice : i.advice || '')}</textarea></label>
          <p class="hint">${_t('L’app repère les exercices (une ligne avec un dosage comme « 3x12 » ou une fréquence) et les ajoute à la fiche.')}</p>
          <label class="inline"><input type="checkbox" data-cu="${i.id}" data-k="healed" ${chk(cu.healed)}><span>${_t('Elle est guérie')}</span></label>
          <button class="link" data-action="open-inj" data-id="${i.id}">${_t('Ajouter des exos du kiné ou voir la fiche complète')} →</button></details></div>`;
    };
    const sessDay = hasSessionToday();
    return `<header class="top">${ui.cuAuto ? '' : '<button class="link" data-action="close-checkup">← ' + _t('Annuler') + '</button>'}<h1>${_t('Check-up rapide')}</h1><p class="muted small">${h(D.nice(D.today()))} · ${_t('environ 1 minute')}</p></header>
      ${ui.cuAuto ? `<div class="card ${sessDay ? 'warn' : 'info'} small">${sessDay ? '🏋️ <b>' + _t('Séance prévue aujourd’hui.') + '</b> ' + _t('Ton check-up permet d’adapter les charges à ta forme et à tes douleurs.') + '' : _t('Bonjour ! Comment vas-tu aujourd’hui ? Ce check-up est facultatif.')}
        <button class="btn secondary small skip" data-action="close-checkup">${_t('Passer pour aujourd’hui')}</button></div>` : ''}
      <section class="card"><h2>😴 ${_t('Sommeil')}</h2>
        <label>${_t('Heures de sommeil')}<input type="number" inputmode="decimal" step="0.5" min="0" max="14" data-ci-f="sleepH" value="${h(ci.sleepH)}"></label>
        <p class="lbl">${_t('Qualité')}</p>${scaleHtml('sleepQ', [_t('mauvaise'), _t('excellente'), _t('Qualité du sommeil')])}</section>
      <section class="card"><h2>⚡ ${_t('Forme')}</h2>
        <p class="lbl">${_t('Énergie')}</p>${scaleHtml('energy', [_t('épuisé'), _t('au top'), _t('Énergie')])}
        <p class="lbl">${_t('Courbatures')}</p>${scaleHtml('soreness', [_t('très fortes'), _t('aucune'), _t('Courbatures')])}
        <p class="lbl">${_t('Stress')}</p>${scaleHtml('stress', [_t('très stressé'), _t('détendu'), _t('Stress')])}
        <p class="lbl">${_t('Moral')}</p>${scaleHtml('mood', [_t('bas'), _t('excellent'), _t('Moral')])}
        ${P().sex === 'femme' && P().female.track ? `<p class="lbl">${_t('Symptômes liés au cycle')}</p>${scaleHtml('cycleSym', [_t('aucun'), _t('forts'), _t('Symptômes du cycle')], [0, 1, 2, 3])}` : ''}</section>
      <section class="card"><h2>🩹 ${_t('Blessures et douleurs')}</h2>
        ${inj.length || flags.length ? '' : '<p class="small muted">' + _t('Aucune blessure en cours. Tant mieux !') + '</p>'}
        ${inj.map(injBlock).join('')}
        ${flags.map(f => `<div class="inj-cu"><b>${h(RC.injLabel(f))}</b> <span class="small muted">${_t('zone ménagée (signalée dans un bilan)')}</span>
          <p class="lbl">${_t('Douleur aujourd’hui')}</p>${painRange('data-ci-pain', f.id, ci.pain[f.id] != null ? ci.pain[f.id] : f.pain)}
          <button class="link" data-action="flag-to-inj" data-id="${f.id}">${_t('La déclarer comme blessure')}</button></div>`).join('')}
        ${addInjuryForm(false)}</section>
      <section class="card"><h2>📅 ${_t('Rendez-vous')}</h2>${apptList(upcomingAppts())}${apptForm()}</section>
      <section class="card"><h2>📝 ${_t('Exos du kiné')}</h2>${kineChecklist(D.today()) || `<p class="small muted">${inj.length ? _t('Ton kiné t’a donné des exercices ? Ajoute-les dans la fiche de la blessure (« Du nouveau ? » ci-dessus) : ils s’intégreront à tes séances.') : _t('Rien à faire aujourd’hui.')}</p>`}</section>
      <div class="sticky-save"><button class="btn big" data-action="save-checkup">${_t('Enregistrer mon check-up')}</button></div>`;
  }

  function saveCheckup() {
    const p = P(), today = D.today(), news = [];
    const ci = Object.assign({}, ui.ci);
    state.wellness[today] = ci;
    Object.keys(ci.pain || {}).forEach(id => { const i = injById(id); if (i) i.pain = ci.pain[id]; });
    Object.keys(ui.cu || {}).forEach(id => {
      const i = injById(id), cu = ui.cu[id]; if (!i) return;
      if (cu.stage && cu.stage !== i.stage) { i.stage = cu.stage; injHistory(i, _t('Stade : ') + RC.STAGE[i.stage].label); news.push(h(`${RC.injLabel(i)} : ${_t('stade «')} ${RC.STAGE[i.stage].label} ${_t('». Les exercices autorisés sont mis à jour.')}`)); }
      const diag = cu.diag != null ? cu.diag.trim() : null;
      if ((diag && diag !== ((i.diag || {}).text || '')) || (cu.by && i.diag && cu.by !== i.diag.by)) {
        i.diag = { text: diag != null ? diag : (i.diag || {}).text, by: cu.by || (i.diag || {}).by || 'medecin', date: today };
        injHistory(i, `${_t('Diagnostic')} (${whoLabel(i.diag.by)}) : ${i.diag.text}`);
        if (i.stage === 'aigu' && !cu.stage) news.push(h(`${RC.injLabel(i)} : ${_t('diagnostic enregistré. Pense à indiquer le stade (rééducation…) pour débloquer plus d’exercices.')}`));
      }
      if (cu.advice != null && cu.advice.trim() !== (i.advice || '')) {
        i.advice = cu.advice.trim(); injHistory(i, _t('Notes du soignant mises à jour'));
        const added = addFoundExos(i, RC.parseKineNotes(i.advice));
        news.push(h(`${RC.injLabel(i)} : ${_t('notes enregistrées')}${added ? ` et ${added} ${_t('exercice')}${added > 1 ? 's' : ''} ${_t('du kiné ajouté')}${added > 1 ? 's' : ''}` : ''}.`) + (added && !i.exoMode ? ` <button class="link" data-action="open-inj" data-id="${i.id}">${_t('Choisir comment les faire')} →</button>` : ''));
      }
      if (cu.healed) { i.active = false; injHistory(i, _t('Guérie')); news.push(h(`${RC.injLabel(i)} : ${_t('guérie 💪. Le programme redevient complet.')}`)); }
    });
    ui.cu = {}; ui.editCi = false; ui.cuAuto = false;
    save();
    const r = RC.readiness(ci);
    ui.flash = [`<b>${_t('Check-up enregistré ✓')}</b> ${_t('Forme')} ${r.score}/100 : ${h(r.msg)}`].concat(news);
    ui.tab = ui.back && ui.back !== 'checkup' ? ui.back : 'today'; ui.back = null;
    render(); window.scrollTo(0, 0);
  }

  function injuryRow(i) {
    const next = upcomingAppts().find(a => a.injId === i.id);
    const nx = (i.exos || []).filter(x => x.name).length;
    const meta = [RC.STAGE[i.stage].label, _t('douleur {n}/10', { n: i.pain })].concat(i.diag && i.diag.text ? [_t('diagnostic : ') + i.diag.text] : [_t('pas encore de diagnostic')]);
    return `<li><button class="rowbtn" data-action="open-inj" data-id="${i.id}"><span><b>${h(RC.injLabel(i))}</b><br><span class="small muted">${h(meta.join(' · '))}</span>
      ${next || nx ? `<br><span class="small">${next ? '📅 ' + h(apptLabel(next)) : ''}${next && nx ? ' · ' : ''}${nx ? '📝 ' + nx + ' exo' + (nx > 1 ? 's' : '') + _t(' du kiné') : ''}</span>` : ''}</span><span class="chev" aria-hidden="true">›</span></button></li>`;
  }

  function formeBars() {
    const bars = [];
    for (let k = 13; k >= 0; k--) {
      const d = D.add(D.today(), -k); const r = RC.readiness(state.wellness[d]);
      bars.push(`<div class="bar" title="${d}"><div class="${r ? r.level : ''}" style="height:${r ? r.score : 0}%"></div><span>${D.parse(d).getDate()}</span></div>`);
    }
    return `<div class="bars">${bars.join('')}</div>`;
  }

  function renderHealth() {
    const inj = declared(), healed = P().injuries.filter(i => i.active === false);
    const flags = (P().flags || []).filter(f => f.until >= D.today());
    const todo = kineChecklist(D.today());
    const r = RC.readiness(state.wellness[D.today()]), next = upcomingAppts()[0], kx = kineTodo(D.today());
    const kxLeft = kx.filter(x => !x.done).length;
    const summary = facts([
      ['💚', _t('Forme du jour'), r ? h(r.score) + ' / 100' : '—', r ? { bon: 'green', moyen: 'gold', bas: 'red' }[r.level] : '', r ? '' : _t('Fais ton check-up')],
      ['🩹', _t('Blessures en cours'), h(inj.length), inj.length ? 'red' : 'green'],
      ['📅', _t('Prochain rendez-vous'), next ? h(shortDate(next.date)) : 'aucun', next ? 'sky' : '', next ? whoLabel(next.who) + (next.time ? _t(' à ') + next.time.replace(':', ' h ') : '') : ''],
      ...(kx.length ? [['📝', _t('Exos du kiné restants'), h(kxLeft) + ' / ' + kx.length, kxLeft ? 'gold' : 'green']] : []),
    ]);
    return `<header class="top"><h1>${_t('Santé')}</h1><p class="muted small">${_t('Forme, blessures, rendez-vous et exos du kiné')}</p></header>
      ${flashCard()}
      ${checkupCard()}
      ${injuryAlerts()}
      <section class="card"><h2>🩺 ${_t('En bref')}</h2>${summary}</section>
      <section class="card"><h2>🩹 ${_t('Mes blessures')}</h2>
        <ul class="list">${inj.map(injuryRow).join('')}${flags.map(f => `<li><span><b>${h(RC.injLabel(f))}</b><br><span class="small muted">${_t('Zone ménagée jusqu’au')} ${h(D.nice(f.until, { day: 'numeric', month: 'long' }))} (${_t('douleur signalée dans un bilan')})</span></span><button class="btn small secondary" data-action="flag-to-inj" data-id="${f.id}">${_t('Déclarer')}</button></li>`).join('')}
        ${inj.length || flags.length ? '' : '<li class="muted">' + _t('Aucune blessure en cours.') + '</li>'}</ul>
        ${addInjuryForm(false)}
        ${healed.length ? `<details><summary class="small">${_t('Blessures guéries')} (${healed.length})</summary><ul class="list">${healed.map(i => `<li><button class="rowbtn" data-action="open-inj" data-id="${i.id}"><span>${h(RC.injLabel(i))}${i.since ? `<br><span class="small muted">${_t('depuis le')} ${h(D.nice(i.since, { day: 'numeric', month: 'short', year: 'numeric' }))}</span>` : ''}</span><span class="chev" aria-hidden="true">›</span></button></li>`).join('')}</ul></details>` : ''}</section>
      <section class="card"><h2>📅 ${_t('Prochains rendez-vous')}</h2>${apptList(upcomingAppts())}${apptForm()}</section>
      ${todo ? `<section class="card"><h2>📝 ${_t('Exos du kiné aujourd’hui')}</h2>${todo}</section>` : ''}
      <section class="card"><h2>📈 ${_t('Forme sur 14 jours')}</h2>${formeBars()}<p class="hint">${_t('Score calculé à partir de ton check-up : sommeil, énergie, courbatures, stress, moral.')}</p></section>`;
  }

  // Après l'ajout des exos : le joueur choisit comment les faire.
  function modeChoice(i) {
    if (!i.exoMode || ui.modeEdit) return `<div class="ask"><p><b>${_t('Comment veux-tu faire ces exercices ?')}</b></p>
      <button class="choice" data-action="kx-mode" data-id="${i.id}" data-m="integre"><b>🏋️ ${_t('Dans mes séances')}</b><span class="small">${_t('Ils remplacent les soins automatiques de l’app, au début de chaque séance. Ceux à faire tous les jours restent aussi en liste à cocher.')}</span></button>
      <button class="choice" data-action="kx-mode" data-id="${i.id}" data-m="apart"><b>📝 ${_t('En mini-programme à part')}</b><span class="small">${_t('Une liste à cocher chaque jour sur l’accueil, séparée de tes séances.')}</span></button></div>`;
    return `<p class="small">${i.exoMode === 'apart' ? '📝 <b>' + _t('Mini-programme à part') + '</b> : ' + _t('liste à cocher sur l’accueil.') + '' : '🏋️ <b>' + _t('Intégrés à tes séances') + '</b>, ' + _t('au début de chaque séance.') + ''} <button class="link" data-action="kx-mode-edit">${_t('Changer')}</button></p>`;
  }

  function renderInjury() {
    const i = injById(ui.injId);
    if (!i) { ui.tab = 'health'; return renderHealth(); }
    const d = i.diag || {}, mine = appts().filter(a => a.injId === i.id).sort((a, b) => a.date.localeCompare(b.date));
    const painHist = [];
    for (let k = 20; k >= 0; k--) { const w = state.wellness[D.add(D.today(), -k)]; if (w && w.pain && w.pain[i.id] != null) painHist.push(Number(w.pain[i.id])); }
    return `<header class="top">${ui.injFrom === 'checkup' ? '<button class="link" data-action="resume-checkup">← ' + _t('Retour au check-up') + '</button>' : '<button class="link" data-action="tab" data-tab="health">← ' + _t('Santé') + '</button>'}<h1>${h(RC.injLabel(i))}</h1>
        <p class="muted small">${i.since ? _t('Depuis le ') + h(D.nice(i.since, { day: 'numeric', month: 'long', year: 'numeric' })) : ''}${i.active === false ? _t(' · guérie') : ''}</p></header>
      <section class="card"><h2>${_t('Où en est-elle ?')}</h2>
        <label>${_t('Stade')}<select data-inj="${i.id}" data-k="stage">${RC.STAGES.map(s => opt(s.id, s.label, i.stage)).join('')}</select></label>
        <p class="hint">${h(RC.STAGE[i.stage].desc)}</p>
        <p class="lbl">${_t('Douleur actuelle')}</p>${painRange('data-inj-pain', i.id, i.pain)}
        ${painHist.length > 1 ? `<p class="small muted">${_t('Évolution (3 semaines)')} ${sparkline(painHist)}</p>` : ''}</section>
      <section class="card"><h2>🩺 ${_t('Diagnostic')}</h2>
        <label>${_t('Ce qui a été diagnostiqué')}<input data-injd="text" value="${h(d.text || '')}" placeholder="${h(_t('Ex. : élongation de l’ischio, grade 1'))}"></label>
        <div class="row two"><label>${_t('Par')}<select data-injd="by">${WHO.map(([v, l]) => opt(v, l, d.by || 'medecin')).join('')}</select></label>
          <label>${_t('Le')}<input type="date" data-injd="date" value="${h(d.date || '')}" max="${D.today()}"></label></div></section>
      <section class="card"><h2>📋 ${_t('Notes et consignes')}</h2>
        <label>${_t('Ce que le médecin ou le kiné t’a dit')} <span class="muted small">(${_t('prends des notes, comme ça vient')})</span><textarea rows="5" data-inj="${i.id}" data-k="advice" placeholder="${h(_t('Ex. :&#10;Glace 3 fois par jour&#10;Pont fessier 3x12 tous les jours&#10;Équilibre sur une jambe 3x30s, 4 fois par semaine'))}">${h(i.advice || '')}</textarea></label>
        <button class="btn secondary" data-action="kx-scan" data-id="${i.id}">🔎 ${_t('Trouver les exercices dans mes notes')}</button>
        ${ui.kxFound ? (ui.kxFound.length ? `<div class="found"><p><b>${ui.kxFound.length} ${_t('exercice')}${ui.kxFound.length > 1 ? 's' : ''} ${_t('trouvé')}${ui.kxFound.length > 1 ? 's' : ''}</b> : ${_t('vérifie avant d’ajouter.')}</p>
          <ul class="checklist">${ui.kxFound.map((f, k) => `<li><label class="inline"><input type="checkbox" data-kxf="${k}" checked><span><b>${h(f.name)}</b><br><span class="small muted">${h([f.dose, RC.FREQ[f.freq]].filter(Boolean).join(' · '))}</span></span></label></li>`).join('')}</ul>
          <div class="row"><button class="btn" data-action="kx-add-found" data-id="${i.id}">${_t('Ajouter ces exercices')}</button><button class="btn secondary" data-action="kx-found-cancel">${_t('Annuler')}</button></div></div>`
          : '<p class="small muted">' + _t('Aucun nouvel exercice repéré. Écris une ligne par exercice avec un dosage (« 3x12 », « 3x30s ») ou une fréquence (« tous les jours », « 3 fois par semaine »).') + '</p>') : ''}
        <label>${_t('Interdit pour l’instant')} <span class="muted small">(${_t('facultatif')})</span><textarea rows="2" data-inj="${i.id}" data-k="restrictions" placeholder="${h(_t('Ex. : pas de contact, pas de sprint'))}">${h(i.restrictions || '')}</textarea></label>
        <p class="hint">${_t('Tes notes et ce qui est interdit s’affichent en haut de chacune de tes séances.')}</p></section>
      <section class="card" id="exos"><h2>📝 ${_t('Exos du kiné')}</h2>
        ${RC.hasKine(i) ? modeChoice(i) : '<p class="hint">' + _t('Saisis-les ici, ou écris-les dans tes notes ci-dessus : l’app les repère.') + '</p>'}
        <ul class="list">${(i.exos || []).map(x => `<li><span><b>${h(x.name)}</b><br><span class="small muted">${h([x.dose, RC.FREQ[x.freq]].filter(Boolean).join(' · '))}</span>${x.note ? `<br><span class="small">${h(x.note)}</span>` : ''}</span>
          <button class="icon" data-action="del-kx" data-inj="${i.id}" data-id="${x.id}" aria-label="Supprimer ${h(x.name)}">✕</button></li>`).join('') || '<li class="muted">' + _t('Aucun exercice saisi.') + '</li>'}</ul>
        <details class="sub-card" ${(i.exos || []).length && !ui.kxOpen ? '' : 'open'}><summary>${_t('＋ Ajouter un exercice')}</summary>
          <label>${_t('Nom de l’exercice')}<input id="kx-name" placeholder="${h(_t('Ex. : pont fessier sur une jambe'))}"></label>
          <div class="row two"><label>${_t('Dosage')}<input id="kx-dose" placeholder="${h(_t('Ex. : 3 × 12, ou 3 × 30 s'))}"></label>
            <label>${_t('Fréquence')}<select id="kx-freq">${Object.keys(RC.FREQ).filter(k => !(k === 'seance' && i.exoMode === 'apart')).map(k => opt(k, RC.FREQ[k], 'jour')).join('')}</select></label></div>
          <label>${_t('Note')} <span class="muted small">(${_t('facultatif')})</span><input id="kx-note" placeholder="${h(_t('Ex. : lentement, sans douleur'))}"></label>
          <button class="btn secondary" data-action="add-kx" data-id="${i.id}">${_t('Ajouter l’exercice')}</button></details></section>
      <section class="card"><h2>📅 ${_t('Rendez-vous')}</h2>${apptList(mine)}${apptForm(i.id)}</section>
      ${(i.history || []).length ? `<section class="card"><h2>🕓 ${_t('Historique')}</h2><ul class="timeline">${i.history.slice().reverse().map(e => `<li><span class="small muted">${h(D.nice(e.date, { day: 'numeric', month: 'short' }))}</span> ${h(e.text)}</li>`).join('')}</ul></section>` : ''}
      <div class="row"><button class="btn secondary" data-action="toggle-inj" data-id="${i.id}">${i.active === false ? _t('Elle est revenue') : _t('Marquer comme guérie')}</button>
        <button class="btn danger" data-action="del-inj" data-id="${i.id}">${_t('Supprimer')}</button></div>`;
  }

  /* ================= NUTRITION ================= */
  function renderNutrition() {
    const today = D.today(), dt = dayTypeOn(today), n = RC.nutritionAdvice(P(), dt), tg = FD.targets(P(), dt);
    const range = (r, u) => h(r[0] + '-' + r[1]) + ' ' + u;
    return `<header class="top"><h1>${_t('Nutrition')}</h1><p class="muted small">${h(D.nice(today))} · ${h(dtName(dt))}</p></header>
      <section class="card"><h2>🎯 ${_t('Mes besoins du jour')}</h2>${facts([
        ['🔥', _t('Énergie'), range(tg.kcal, 'kcal'), 'gold'],
        ['🍗', _t('Protéines'), range(n.protG, 'g'), 'sky', _t('1,6 à 2,2 g par kg')],
        ['🍚', _t('Glucides'), range(n.carbsG, 'g'), 'sky', String(n.carbsPerKg[0]) + _t(' à ') + n.carbsPerKg[1] + _t(' g par kg')],
        ['💧', _t('Eau'), h(n.waterL) + ' L', 'sky', _t('+ 0,5 L par heure d’effort')],
      ])}</section>
      <section class="card"><h2>🍽️ ${_t('Mes repas')}</h2>${foodSummary(today) || '<p class="muted small">' + _t('Rien de noté aujourd’hui.') + '</p>'}<button class="btn" data-action="open-food" data-date="${today}">${_t('Noter mes repas')}</button></section>
      <section class="card"><div class="row between"><h2>✅ ${_t('Mes habitudes')}</h2><button class="link" data-action="edit-step" data-step="recovery">${_t('Modifier')}</button></div>
        ${facts([['📋', _t('Bonnes habitudes'), h(n.score) + ' / ' + RC.NUTRI_Q.length, n.score >= RC.NUTRI_Q.length - 1 ? 'green' : n.score >= RC.NUTRI_Q.length / 2 ? 'gold' : 'red']])}
        ${n.items.length ? `<h3 class="facts-title">${_t('À améliorer')}</h3>${tipRows(n.items)}` : ''}</section>`;
  }

  /* Conseils en lignes courtes : icône + titre ; le détail s'ouvre d'un appui.
   * items = [{ icon, title, text, tone (ok | warn | bad) }] */
  function tipRows(items) {
    return `<div class="tiprows">${items.map(t => t.text
      ? `<details class="tiprow ${t.tone || ''}"><summary><span class="fi" aria-hidden="true">${t.icon}</span><span>${h(t.title)}</span></summary><p>${h(t.text)}</p></details>`
      : `<div class="tiprow ${t.tone || ''}"><div class="sum"><span class="fi" aria-hidden="true">${t.icon}</span><span>${h(t.title)}</span></div></div>`).join('')}</div>`;
  }
  // Couleur d'une valeur selon la cible : vert dans la cible, or au-dessus, rouge en dessous (journée terminée).
  const macroColor = (v, r, complete) => v > r[1] ? 'gold' : v >= r[0] ? 'green' : complete ? 'red' : '';
  // Petites pastilles « 520 kcal · 35 g prot. · … » pour un repas.
  const macroChips = t => `<div class="mchips"><span class="mchip kcal"><b>${t.kcal}</b> ${_t('kcal')}</span><span class="mchip"><b>${Math.round(t.p)}</b> ${_t('g prot.')}</span><span class="mchip"><b>${Math.round(t.c)}</b> ${_t('g gluc.')}</span><span class="mchip"><b>${Math.round(t.f)}</b> ${_t('g lip.')}</span></div>`;

  // Onglets internes de « Programme » : Semaine, Suivi, Équipe.
  function progTabs() {
    const tabs = [['week', _t('Semaine')], ['track', _t('Suivi')]].concat(state.team || canCloud() ? [['team', _t('Équipe')]] : []);
    const unread = myNotes().some(x => !x.read_at);
    return `<div class="seg" role="tablist" aria-label="${h(_t('Programme'))}">${tabs.map(([t, l]) => `<button role="tab" aria-selected="${ui.tab === t}" class="${ui.tab === t ? 'on' : ''}" data-tab="${t}">${l}${t === 'team' && unread ? ' <i class="ndot inline" aria-label="' + h(_t('non lu')) + '"></i>' : ''}</button>`).join('')}</div>`;
  }

  const placeLabel = p => ({ salle: _t('🏢 Salle'), maison: _t('🏠 Maison'), terrain: _t('🌳 Terrain / dehors') }[p] || p);

  /* ================= SEMAINE ================= */
  function renderWeek() {
    const monday = D.add(D.monday(D.today()), 7 * ui.weekOffset);
    const wp = RC.planWeek(state, monday);
    const today = D.today();
    const days = wp.days.map(d => {
      const chips = [];
      const past = d.date <= today;
      const dChip = (type, cls, txt) => { const l = findLog(d.date, type); return past ? `<button class="chip ${cls} ${l ? 'done' : ''}" data-action="open-debrief" data-date="${d.date}" data-type="${type}">${txt}${l ? ' ✓' : _t(' · bilan')}</button>` : `<div class="chip ${cls}">${txt}</div>`; };
      if (d.match) chips.push(dChip('MATCH', 'match', '🏉 ' + h(matchLabel(d.match))));
      if (d.team) chips.push(dChip('TEAM', 'team', _t('👥 Équipe')));
      d.sessions.forEach(s => {
        const done = findLog(d.date, skey(s));
        const chip = `<button class="chip sess ${done ? 'done' : ''} ${s.optional ? 'opt' : ''}" data-action="open-session" data-date="${d.date}" data-type="${skey(s)}">${s.movedFrom ? '↪ ' : ''}${s.icon} ${h(s.label)}${s.warn ? ' ⚠️' : ''}${done ? ' ✓' : ''}</button>`;
        chips.push(done ? chip : `<span class="chipgrp">${chip}${menuBtn(d.date, skey(s), s.label, true)}</span>`);
      });
      d.cancelled.concat(d.replaced).forEach(s => chips.push(`<button class="chip sess off" data-action="sess-menu" data-date="${d.date}" data-type="${skey(s)}"><s>${s.icon} ${h(s.label)}</s> · ${s.change.act === 'cancel' ? t('annulée') : t('remplacée')}</button>`));
      d.free.forEach(l => chips.push(`<button class="chip sess done libre" data-action="open-session" data-date="${d.date}" data-type="${l.type}">${h(freeLabel(l))} ✓</button>`));
      if (!chips.length) chips.push('<div class="chip rest">' + _t('Repos') + '</div>');
      if (past) chips.push(`<button class="chip add" data-action="add-free" data-date="${d.date}" aria-label="${h(t('Noter une séance non prévue') + ' · ' + D.nice(d.date))}">+</button>`);
      const md = d.match ? 'MD' : d.toNext !== null && d.toNext <= 5 ? _t('MD-') + d.toNext : d.fromPrev !== null && d.fromPrev <= 2 ? _t('MD+') + d.fromPrev : '';
      return `<div class="day ${d.date === today ? 'today' : ''}"><div class="dname">${RC.DAYS_SHORT[d.i]}<br><span class="small">${D.parse(d.date).getDate()}</span>${md ? `<span class="md">${md}</span>` : ''}</div><div class="dchips">${chips.join('')}</div></div>`;
    }).join('');
    return `${progTabs()}<header class="top row between"><button class="icon" data-action="wk" data-d="-1" aria-label="${h(_t('Semaine précédente'))}">◀</button>
        <div class="center"><h1>${_t('Semaine')}</h1><p class="muted small">${h(_t('du {a} au {b}', { a: D.nice(monday, { day: 'numeric', month: 'short' }), b: D.nice(wp.ctx.sunday, { day: 'numeric', month: 'short' }) }))}</p></div>
        <button class="icon" data-action="wk" data-d="1" aria-label="${h(_t('Semaine suivante'))}">▶</button></header>
      ${phaseCard(wp.ctx)}
      <div class="week">${days}</div>
      ${wp.missing.length ? `<div class="card info">${_t('Pas de créneau compatible pour :')} ${h(wp.missing.join(', '))}${_t('. Ajoutez une disponibilité dans le Profil pour les placer.')}</div>` : ''}
      <p class="hint">${t('Touche ⋯ à côté d’une séance pour la reporter, l’annuler ou noter ce que tu as fait à la place.')} ${trainMode() === 'hard' ? '🔥 ' + t('Mode exigeant') : '😎 ' + t('Mode cool')} ${t('(à changer dans le Profil).')}</p>
      <p class="hint">${_t('MD = jour de match. Les séances lourdes sont placées loin du match (MD-4/-5), l\'activation la veille ou l\'avant-veille, la récupération le lendemain.')}</p>`;
  }

  /* ================= SEMAINE MODULABLE : REPORTER, ANNULER, REMPLACER, AJOUTER ================= */
  // Mode cool : l'app ne relance pas. Mode exigeant : séances en retard rappelées, annulation comptée comme manquée
  // (sauf blessure ou maladie) et, en équipe, changements visibles par le préparateur.
  const trainMode = () => (P().trainMode === 'hard' ? 'hard' : 'soft');
  const changes = () => (state.changes = state.changes || {});
  const reasonTxt = r => { const x = RC.CANCEL_REASONS.find(c => c[0] === r); return x ? x[2] + ' ' + t(x[1]).toLowerCase() : ''; };
  const ACTIVITIES = [
    ['muscu_haut', '💪', _t('Muscu – haut du corps')], ['muscu_bas', '🦵', _t('Muscu – bas du corps')], ['muscu_total', '🏋️', _t('Muscu – corps complet')],
    ['course', '🏃', _t('Course / cardio')], ['vitesse', '⚡', _t('Vitesse & appuis')], ['collectif', '🏉', _t('Sport collectif')],
    ['mobilite', '🧘', _t('Mobilité / récupération')], ['autre', '✨', _t('Autre')],
  ];
  const actOf = id => ACTIVITIES.find(a => a[0] === id) || ACTIVITIES[ACTIVITIES.length - 1];
  const freeLabel = l => actOf(l.activity)[1] + ' ' + (l.title || t(actOf(l.activity)[2]));
  const menuBtn = (date, key, label, mini) => `<button class="icon ${mini ? 'mini' : ''}" data-action="sess-menu" data-date="${date}" data-type="${h(key)}" aria-label="${h(t('Modifier : {x}', { x: label }))}">⋯</button>`;

  // Séances annulées ou remplacées, affichées barrées (on peut les rétablir).
  function offItems(day, date) {
    return day.cancelled.concat(day.replaced).map(s => {
      const c = s.change, l = c.act === 'replace' && findLog(date, c.log) ? findLog(date, c.log) : null;
      const why = c.act === 'cancel' ? t('Annulée') + (c.reason ? ' · ' + reasonTxt(c.reason) : '') + (s.excused ? '' : ' · ' + t('comptée manquée')) : l ? t('Remplacée par {x}', { x: freeLabel(l) }) : t('Remplacée');
      return `<div class="item sess off"><span><s>${s.icon} ${h(s.label)}</s><br><span class="small muted">${h(why)}</span></span>${menuBtn(date, skey(s), s.label)}</div>`;
    }).join('') + day.free.map(l => `<div class="item sess done"><span><b>${h(freeLabel(l))}</b><br><span class="small muted">${t('Séance libre')}${l.minutes ? ' · ' + l.minutes + ' min' : ''}${l.rpe ? ' · ' + t('effort') + ' ' + l.rpe + '/10' : ''}</span></span>
      <button class="btn small secondary" data-action="open-session" data-date="${date}" data-type="${l.type}">${t('Voir ✓')}</button></div>`).join('');
  }

  // Mode exigeant : séances de la semaine passées sans bilan.
  function lateSessions() {
    const today = D.today(), out = [];
    const wp = RC.planWeek(state, D.monday(today));
    wp.days.filter(d => d.date < today && !(state.createdAt && d.date < state.createdAt)).forEach(d => d.sessions.forEach(s => { if (!s.optional && !findLog(d.date, skey(s))) out.push({ d, s }); }));
    return out;
  }
  function lateCard() {
    if (trainMode() !== 'hard') return '';
    const late = lateSessions();
    if (!late.length) return '';
    return `<section class="card warn"><h2>🔥 ${t('Séances en retard')}</h2><p class="small">${t('Mode exigeant : une séance non faite compte comme manquée. Fais-la, reporte-la, note ce que tu as fait à la place ou annule-la avec une raison.')}</p>
      ${late.map(({ d, s }) => `<div class="item"><span>${s.icon} <b>${h(s.label)}</b><br><span class="small muted">${h(t('prévue {d}', { d: D.nice(d.date, { weekday: 'long', day: 'numeric', month: 'short' }) }))}</span></span>
        <button class="btn small" data-action="sess-menu" data-date="${d.date}" data-type="${skey(s)}">${t('Gérer')}</button></div>`).join('')}</section>`;
  }

  function modeCard() {
    const m = trainMode();
    const c = (v, tt, d) => `<button class="choice ${m === v ? 'on' : ''}" data-action="train-mode" data-v="${v}" aria-pressed="${m === v}"><b>${tt}</b><span class="small">${d}</span></button>`;
    return `<div class="card"><h2>${t('Mode de suivi')}</h2><div class="choices">
      ${c('soft', '😎 ' + t('Cool'), t('Tu reportes ou annules librement. Pas de rappel, les annulations ne comptent pas comme manquées.'))}
      ${c('hard', '🔥 ' + t('Exigeant'), t('L’app te relance sur les séances en retard. Une annulation compte comme manquée, sauf blessure ou maladie.') + (state.team ? ' ' + t('Ton préparateur voit tes reports et annulations.') : ''))}</div></div>`;
  }

  // Fiche « ⋯ » d'une séance : reporter, annuler, j'ai fait autre chose, rétablir.
  const wsheet = document.createElement('div');
  wsheet.id = 'wsheet'; wsheet.className = 'sheet'; wsheet.hidden = true; wsheet.setAttribute('role', 'dialog'); wsheet.setAttribute('aria-modal', 'true');
  document.body.appendChild(wsheet);
  let ws = null;
  function findPlanned(date, key) {
    const day = RC.planWeek(state, D.monday(date)).days[D.dow(date)];
    const s = day.sessions.find(x => skey(x) === key); if (s) return { day, s, st: 'planned' };
    const c = day.cancelled.find(x => skey(x) === key); if (c) return { day, s: c, st: 'cancel' };
    const r = day.replaced.find(x => skey(x) === key); if (r) return { day, s: r, st: 'replace' };
    return null;
  }
  function openSessMenu(date, key) {
    ws = { date, key, view: 'menu' };
    if (!findPlanned(date, key)) { ws = null; return; }
    wsheet.hidden = false; document.body.classList.add('noscroll'); drawWs();
  }
  function closeWs() { ws = null; wsheet.hidden = true; wsheet.innerHTML = ''; document.body.classList.remove('noscroll'); }
  function moveTargets(date, key) {
    const today = D.today();
    const wp = RC.planWeek(state, D.monday(date));
    return wp.days.filter(d => d.date >= today && d.date !== date).map(d => {
      const busy = [];
      if (d.match) busy.push(t('match'));
      if (d.team) busy.push(t('entraînement d’équipe'));
      d.sessions.forEach(s => busy.push(s.label));
      const warn = [];
      if (d.match) warn.push(t('jour de match'));
      else if (d.toNext === 1) warn.push(t('veille de match'));
      if (d.sessions.length) warn.push(t('déjà une séance'));
      return { d, busy, warn, same: d.sessions.some(s => skey(s) === key), off: d.solo === 'none' };
    });
  }
  function drawWs() {
    const f = findPlanned(ws.date, ws.key);
    if (!f) return closeWs();
    const { s, st } = f, today = D.today();
    const done = st === 'planned' && findLog(ws.date, ws.key);
    const hard = trainMode() === 'hard';
    let body = '';
    if (ws.view === 'menu') {
      if (st === 'cancel') {
        body = `<p>${t('Séance annulée')}${s.change.reason ? ' (' + h(reasonTxt(s.change.reason)) + ')' : ''}. ${s.excused ? t('Elle ne compte pas dans ton assiduité.') : t('Elle compte comme manquée.')}</p>
          <button class="btn" data-ws="restore">${t('Rétablir la séance')}</button>`;
      } else if (st === 'replace') {
        const l = findLog(ws.date, s.change.log);
        body = `<p>${t('Remplacée par {x}', { x: l ? '<b>' + h(freeLabel(l)) + '</b>' : t('une séance libre') })}.</p>
          ${l ? `<button class="btn secondary" data-ws="open-free">${t('Voir la séance faite')}</button>` : ''}
          <button class="btn secondary" data-ws="restore">${t('Rétablir la séance prévue')}</button>
          <p class="small muted">${t('La séance faite reste notée, comme séance en plus.')}</p>`;
      } else if (done) {
        body = `<p>${t('Séance faite ✓')}</p><button class="btn secondary" data-ws="open">${t('Voir la séance')}</button>`;
      } else {
        const tg = moveTargets(ws.date, ws.key).filter(x => !x.same);
        body = `<button class="btn" data-ws="open">${ws.date < today ? t('Je l’ai faite : noter la séance') : t('Ouvrir la séance')}</button>
          <button class="rowbtn" data-ws="view" data-v="move">📅 <span><b>${t('Reporter')}</b><br><span class="small muted">${tg.length ? t('Choisir un autre jour de la semaine') : t('Plus de jour libre cette semaine')}</span></span></button>
          ${ws.date <= today ? `<button class="rowbtn" data-ws="replace">🔁 <span><b>${t('J’ai fait autre chose')}</b><br><span class="small muted">${t('Noter la séance réellement faite, elle remplace celle-ci')}</span></span></button>` : ''}
          <button class="rowbtn" data-ws="view" data-v="cancel">✕ <span><b>${t('Annuler')}</b><br><span class="small muted">${hard ? t('Comptée comme manquée, sauf blessure ou maladie') : t('Ne compte pas comme manquée (mode cool)')}</span></span></button>
          ${s.movedFrom ? `<button class="rowbtn" data-ws="unmove">↩ <span><b>${h(t('Remettre au {d}', { d: D.nice(s.movedFrom, { weekday: 'long', day: 'numeric' }) }))}</b><br><span class="small muted">${t('Annuler le report')}</span></span></button>` : ''}`;
      }
    } else if (ws.view === 'move') {
      const tg = moveTargets(ws.date, ws.key);
      if (!tg.filter(x => !x.same).length) {
        body = `<p>${t('Il ne reste plus de jour cette semaine pour la reporter. Tu peux l’annuler.')}</p><button class="btn" data-ws="view" data-v="cancel">${t('Annuler la séance')}</button>`;
      } else if (ws.pick) {
        const g = tg.find(x => x.d.date === ws.pick);
        body = `<div class="card warn"><p><b>${h(D.nice(ws.pick, { weekday: 'long', day: 'numeric', month: 'short' }))}</b> : ${h(g.warn.join(', '))}${g.busy.length ? ' (' + h(g.busy.join(', ')) + ')' : ''}.</p>
          <p class="small">${g.d.match || g.d.toNext === 1 ? t('Une séance lourde à cette date fatigue les jambes pour le match.') : t('Deux séances le même jour augmentent la fatigue : garde au moins 6 h entre les deux.')}</p></div>
          <button class="btn" data-ws="move" data-to="${ws.pick}" data-force="1">${t('Déplacer quand même')}</button><button class="btn secondary" data-ws="unpick">${t('Choisir un autre jour')}</button>`;
      } else {
        body = `<p class="small muted">${t('Dans la semaine en cours uniquement. Au-delà, annule la séance.')}</p>` + tg.map(g => `<button class="rowbtn" data-ws="move" data-to="${g.d.date}" ${g.same ? 'disabled' : ''}>
          <span class="dname">${t(RC.DAYS_SHORT[g.d.i])}<br><span class="small">${D.parse(g.d.date).getDate()}</span></span>
          <span>${g.busy.length ? h(g.busy.join(' · ')) : t('Libre')}${g.same ? `<br><span class="small muted">${t('Cette séance y est déjà')}</span>` : g.warn.length ? `<br><span class="small warn-txt">⚠️ ${h(g.warn.join(', '))}</span>` : g.off ? `<br><span class="small muted">${t('Pas un jour dispo d’habitude')}</span>` : ''}</span></button>`).join('');
      }
    } else if (ws.view === 'cancel') {
      body = `<p class="small">${hard ? t('Mode exigeant : indique la raison. L’annulation compte comme manquée, sauf blessure ou maladie.') : t('Pourquoi ? (facultatif)')}</p>
        <div class="choices">${RC.CANCEL_REASONS.map(([v, l, e]) => `<button class="choice" data-ws="cancel" data-r="${v}"><b>${e} ${h(t(l))}</b></button>`).join('')}</div>
        ${hard ? '' : `<button class="btn secondary" data-ws="cancel" data-r="">${t('Annuler sans raison')}</button>`}`;
    }
    const back = ws.view !== 'menu' ? `<button class="link" data-ws="view" data-v="menu">← ${t('Retour')}</button>` : '';
    wsheet.innerHTML = `<div class="psheet-box"><header class="row between"><div><h2>${s.icon} ${h(s.label)}</h2><p class="small muted">${h(D.nice(ws.date, { weekday: 'long', day: 'numeric', month: 'long' }))}${s.movedFrom ? ' · ' + h(t('reportée du {d}', { d: shortDate(s.movedFrom) })) : ''}</p></div><button class="icon" data-ws="close" aria-label="${t('Fermer')}">✕</button></header>
      ${back}<div class="wsbody">${body}</div></div>`;
  }
  wsheet.addEventListener('click', ev => {
    if (ev.target === wsheet) return closeWs();
    const b = ev.target.closest('[data-ws]'); if (!b || !ws) return;
    const a = b.dataset.ws, f = findPlanned(ws.date, ws.key); if (!f) return closeWs();
    const { date, key } = ws, ch = changes();
    const done = msg => { save(); closeWs(); render(); if (msg) toast(msg); };
    if (a === 'close') closeWs();
    else if (a === 'view') { ws.view = b.dataset.v; ws.pick = null; drawWs(); }
    else if (a === 'unpick') { ws.pick = null; drawWs(); }
    else if (a === 'open') { closeWs(); openSession(date, key); }
    else if (a === 'open-free') { closeWs(); openFree({ date, key: f.s.change.log }); }
    else if (a === 'replace') { closeWs(); openFree({ date, replaces: date + '|' + key, replLabel: f.s.label }); }
    else if (a === 'restore') {
      const prev = ch[date + '|' + key]; delete ch[date + '|' + key];
      save(); closeWs(); render(); toastUndo(t('Séance rétablie'), () => { changes()[date + '|' + key] = prev; save(); render(); });
    } else if (a === 'unmove') { delete ch[f.s.movedFrom + '|' + key]; done(t('Séance remise à son jour')); }
    else if (a === 'move') {
      const to = b.dataset.to, g = moveTargets(date, key).find(x => x.d.date === to);
      if (!g || g.same) return;
      if (g.warn.length && !b.dataset.force) { ws.pick = to; return drawWs(); }
      const origin = f.s.movedFrom || date;
      if (to === origin) delete ch[origin + '|' + key]; else ch[origin + '|' + key] = { act: 'move', to, at: new Date().toISOString() };
      done(t('Séance reportée au {d}', { d: D.nice(to, { weekday: 'long', day: 'numeric' }) }));
    } else if (a === 'cancel') {
      const reason = b.dataset.r || null;
      ch[date + '|' + key] = { act: 'cancel', reason, at: new Date().toISOString() };
      save(); closeWs(); render();
      if (reason === 'blessure') toastAction(t('Séance annulée. Note ta douleur pour que l’app adapte la suite.'), t('Noter'), () => openCheckup());
      else toastUndo(t('Séance annulée'), () => { delete changes()[date + '|' + key]; save(); render(); });
    }
  });

  // Séance libre : ce que tu as vraiment fait (en plus, ou à la place d'une séance prévue).
  function openFree(o) {
    const l = o.key ? findLog(o.date, o.key) : null;
    ui.free = l ? { date: l.date, key: l.type, replaces: l.replaces || null, activity: l.activity, title: l.title || '', rows: (l.items || []).map(x => Object.assign({}, x)) }
      : { date: o.date, key: 'LIBRE:' + uid(), replaces: o.replaces || null, replLabel: o.replLabel, activity: '', title: '', rows: [{ name: '', sets: '', reps: '', kg: '' }], isNew: true };
    if (!['session', 'debrief', 'free'].includes(ui.tab)) ui.back = ui.tab;
    ui.tab = 'free'; render(); window.scrollTo(0, 0);
  }
  function syncFree() {
    const F = ui.free; if (!F) return;
    const ti = app.querySelector('#fr-title'); if (ti) F.title = ti.value;
    app.querySelectorAll('[data-fr]').forEach(el => { const r = F.rows[Number(el.dataset.fr)]; if (r) r[el.dataset.k] = el.value; });
  }
  function keepDebrief(fn) {
    const sel = '.debrief input, .debrief select', vals = [];
    app.querySelectorAll(sel).forEach(el => vals.push(el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value));
    fn();
    app.querySelectorAll(sel).forEach((el, i) => { if (i < vals.length) { if (el.type === 'checkbox' || el.type === 'radio') el.checked = vals[i]; else el.value = vals[i]; } });
    app.querySelectorAll('[data-pz]').forEach(c => { const d = c.closest('.pz'); d.classList.toggle('on', c.checked); d.querySelector('.pdetail').hidden = !c.checked; });
  }
  function renderFree() {
    const F = ui.free, l = findLog(F.date, F.key);
    const repl = F.replaces ? (F.replLabel || sessLabel(F.replaces.split('|')[1])) : '';
    const muscu = /^muscu/.test(F.activity) || F.rows.some(r => r.name);
    return `<header class="top"><button class="link" data-action="back">← ${t('Retour')}</button>
        <h1>${l ? h(freeLabel(l)) : F.replaces ? t('J’ai fait autre chose') : t('Séance non prévue')}</h1>
        <p class="muted">${h(D.nice(F.date))}${repl ? ' · ' + h(t('remplace {x}', { x: repl.replace(/^\S+\s/, '') })) : ''}</p></header>
      <div class="card"><h2>${t('Qu’as-tu fait ?')}</h2>
        <div class="choices">${ACTIVITIES.map(([v, e, lb]) => `<button class="choice ${F.activity === v ? 'on' : ''}" data-action="free-act" data-v="${v}" aria-pressed="${F.activity === v}"><b>${e} ${h(t(lb))}</b></button>`).join('')}</div>
        <label>${t('Titre')} <span class="muted small">${t('(facultatif)')}</span><input id="fr-title" value="${h(F.title)}" placeholder="${h(t('Ex. : Pecs-dos avec Julien, footing 8 km'))}"></label></div>
      <div class="card"><h2>${t('Exercices')} <span class="muted small">${t('(facultatif)')}</span></h2>
        <p class="small muted">${muscu ? t('Une ligne par exercice. Les charges servent à suivre tes progrès.') : t('Utile surtout pour la muscu.')}</p>
        <datalist id="exo-names">${RC.EXOS.map(e => `<option value="${h(e.name)}">`).join('')}</datalist>
        <div class="frows">${F.rows.map((r, i) => `<div class="frow"><input list="exo-names" data-fr="${i}" data-k="name" value="${h(r.name)}" placeholder="${t('Exercice')}" aria-label="${t('Exercice')} ${i + 1}">
          <div class="row nowrap"><input type="number" inputmode="numeric" data-fr="${i}" data-k="sets" value="${h(r.sets)}" placeholder="${t('séries')}" aria-label="${t('Séries')}"><span>×</span>
          <input type="number" inputmode="numeric" data-fr="${i}" data-k="reps" value="${h(r.reps)}" placeholder="${t('rép.')}" aria-label="${t('Répétitions')}"><span>@</span>
          <input type="number" inputmode="decimal" data-fr="${i}" data-k="kg" value="${h(r.kg)}" placeholder="${h(_t('kg'))}" aria-label="${t('Charge en kg')}">
          <button class="icon" data-action="free-del-row" data-i="${i}" aria-label="${t('Retirer')}">✕</button></div></div>`).join('')}</div>
        <button class="btn secondary" data-action="free-add-row">+ ${t('Ajouter un exercice')}</button></div>
      <div class="card"><h2>${t('Bilan')}</h2>
        ${debriefForm('PERSO', l, 60)}
        <button class="btn" data-action="save-free">${l ? t('Mettre à jour') : t('Enregistrer la séance ✓')}</button>
        ${l ? `<button class="btn danger" data-action="del-free">${t('Supprimer cette séance')}</button>` : ''}</div>`;
  }
  function saveFree() {
    syncFree();
    const F = ui.free;
    if (!F.activity) return toast(t('Choisis ce que tu as fait.'));
    const rows = F.rows.filter(r => r.name.trim()).map(r => ({ name: r.name.trim(), sets: r.sets === '' ? '' : Number(r.sets), reps: r.reps === '' ? '' : Number(r.reps), kg: r.kg === '' ? '' : Number(r.kg) }));
    const exercises = rows.map(r => ({ id: RC.matchExercise(r.name) || null, name: r.name, done: true, sets: Array.from({ length: Math.max(1, Number(r.sets) || 1) }, () => ({ kg: r.kg === '' ? null : r.kg, reps: r.reps === '' ? null : r.reps })) }));
    const log = Object.assign({ key: logKey(F.date, F.key), date: F.date, type: F.key, activity: F.activity, title: F.title.trim(), label: (F.title.trim() || actOf(F.activity)[2]), items: rows, exercises, replaces: F.replaces || null }, readDebrief());
    state.logs = state.logs.filter(l => l.key !== log.key).concat(log);
    if (F.replaces) changes()[F.replaces] = { act: 'replace', log: F.key, at: new Date().toISOString() };
    ui.free = null;
    afterDebrief(log);
    ui.tab = ui.back || 'today'; ui.back = null; render(); window.scrollTo(0, 0);
  }
  function deleteFree() {
    const F = ui.free, ch = changes();
    const old = state.logs.find(l => l.key === logKey(F.date, F.key));
    const oldCh = F.replaces ? ch[F.replaces] : null;
    state.logs = state.logs.filter(l => l !== old);
    if (F.replaces && oldCh && oldCh.log === F.key) delete ch[F.replaces];
    save(); ui.free = null; ui.tab = ui.back || 'today'; ui.back = null; render();
    toastUndo(t('Séance supprimée'), () => { state.logs.push(old); if (oldCh) changes()[F.replaces] = oldCh; save(); render(); });
  }

  /* ================= SÉANCE ================= */
  function openSession(date, type) {
    if (type.startsWith('LIBRE:')) return openFree({ date, key: type });
    const monday = D.monday(date);
    const wp = RC.planWeek(state, monday);
    const day = wp.days[D.dow(date)];
    const w = state.wellness[date];
    const r = RC.readiness(w);
    const ctx = Object.assign({}, wp.ctx, { emph: RC.emphasis(P()) });
    const adapt = loadAdapt(date);
    let sess;
    if (type.startsWith('IMPORT:')) {
      sess = RC.buildImportedSession(state, ctx, day, Number(type.slice(7)));
      sess.type = type;
    } else {
      const planned = day.sessions.find(s => s.type === type);
      const place = planned ? planned.place : RC.TYPES[type].place === 'salle' ? (day.solo === 'salle' ? 'salle' : 'maison') : RC.TYPES[type].place;
      if (day.toNext !== null && day.toNext <= 3 && ctx.phase === 'saison') ctx.light = true;
      if (adapt.light && ['FORCE_BAS', 'FORCE_HAUT', 'TOTAL', 'VITESSE', 'COND'].includes(type)) ctx.light = true;
      sess = RC.buildSession(state, ctx, type, place, { readiness: r && r.level === 'moyen' ? 'moyen' : null });
    }
    const kineNotes = [];
    P().injuries.filter(i => i.active !== false).forEach(i => {
      if (i.restrictions) kineNotes.push(`⛔ ${RC.injLabel(i)} – ${_t('interdit pour l’instant :')} ${i.restrictions}`);
      if (i.advice) { const a = i.advice.replace(/\s*\n\s*/g, ' · '); kineNotes.push(`🩺 ${RC.injLabel(i)} – ${_t('notes du soignant :')} ${a.length > 180 ? a.slice(0, 177) + '…' : a}`); }
    });
    sess.notes = kineNotes.concat(adapt.notes, sess.notes);
    sess.date = date; sess.readiness = r;
    const log = findLog(date, type);
    ui.session = sess; ui.sessionLog = log ? JSON.parse(JSON.stringify(log)) : null;
    if (!['session', 'debrief'].includes(ui.tab)) ui.back = ui.tab;
    ui.tab = 'session'; ui.open = {};
    render(); window.scrollTo(0, 0);
  }

  // Ce que les bilans changent pour une séance perso.
  function loadAdapt(date) {
    const notes = []; let light = false;
    const tl = RC.trainingLoad(state, D.add(date, -1));
    if (tl.level === 'pic') { light = true; notes.push(`${_t('Charge des 7 derniers jours très haute')} (${tl.ratio.toFixed(1).replace('.', ',')} ${_t('× ta charge habituelle) : séance allégée pour limiter le risque de blessure.')}`); }
    const prev = findLog(D.add(date, -1), 'TEAM');
    if (prev && prev.part !== 'absent' && (Number(prev.rpe) >= 8 || prev.contact === 'plein')) { light = true; notes.push(_t('Entraînement d’équipe intense hier : une série en moins et des charges un peu plus basses.')); }
    const last = state.logs.filter(l => l.date < date && l.feel).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (last && last.feel <= 2 && D.diff(date, last.date) <= 2) notes.push(_t('Ta dernière séance était difficile. Écoute tes sensations à l’échauffement et réduis si besoin.'));
    return { light, notes };
  }

  function firstNum(s) { const m = String(s || '').match(/\d+/); return m ? Number(m[0]) : ''; }

  function renderSession() {
    const s = ui.session; const log = ui.sessionLog;
    const ph = RC.PHASES[s.phase];
    let lastBlock = '';
    const items = s.items.map((it, idx) => {
      const e = EXO[it.id] || (it.kine ? { name: it.name, desc: it.note || _t('Exercice donné par ton kiné ou ton médecin. Suis ses consignes : la douleur doit rester supportable (≤ 3/10).'), cues: [], safety: _t('Arrête et parles-en à ton kiné si la douleur augmente nettement.') } : null) || { name: it.name, desc: _t('Exercice du programme importé, non reconnu dans la bibliothèque : l’application ne peut pas vérifier sa compatibilité avec vos blessures.'), cues: [], safety: _t('Suivez les consignes de votre préparateur physique.') };
      const head = it.block !== lastBlock ? `<h3 class="block">${h(it.block)}</h3>` : '';
      lastBlock = it.block;
      const lu = RC.lastUsed(state, it.id);
      const logged = log && log.exercises.find(x => x.id === it.id);
      const nSets = it.rx.sets && ['main', 'main2', 'acc'].includes(it.role) ? it.rx.sets : 0;
      let setsHtml = '';
      if (nSets) {
        setsHtml = `<div class="sets">${Array.from({ length: nSets }, (_, k) => {
          const st = logged && logged.sets[k] || {};
          return `<div class="set"><span>S${k + 1}</span><input type="number" inputmode="decimal" placeholder="${h(_t('kg'))}" data-set="${idx}" data-n="${k}" data-k="kg" value="${h(st.kg != null ? st.kg : (it.rx.kg || ''))}"><input type="number" inputmode="numeric" placeholder="${h(_t('rép.'))}" data-set="${idx}" data-n="${k}" data-k="reps" value="${h(st.reps != null ? st.reps : firstNum(it.rx.reps))}"></div>`;
        }).join('')}
          <label class="inline small">${_t('RPE ressenti')} <select data-rpe="${idx}">${opt('', '—', logged && logged.rpe)}${[6, 7, 8, 9, 10].map(v => opt(v, v, logged && logged.rpe)).join('')}</select></label></div>`;
      }
      const open = ui.open[idx];
      return `${head}<div class="exo ${it.rehab ? 'rehab' : ''}">
        <div class="exo-top"><label class="check"><input type="checkbox" data-done="${idx}" ${chk(logged ? logged.done : false)}></label>
          <div data-action="toggle-exo" data-i="${idx}">${exoThumb(e)}</div>
          <div class="exo-main" data-action="toggle-exo" data-i="${idx}"><b>${h(e.name)}</b><div class="rx">${h(it.rx.text)}</div>
          ${it.sub ? `<div class="sub">↺ ${_t('Remplace')} ${h(it.sub.from)} (${h(it.sub.why)})</div>` : ''}
          ${it.flag ? `<div class="sub">⚠️ ${h(it.flag)}</div>` : ''}
          ${it.why ? `<div class="small muted">💡 ${h(it.why)}</div>` : ''}
          ${it.unknown ? `<div class="small muted">${_t('Exercice non reconnu')}</div>` : ''}
          ${lu ? `<div class="small muted">${_t('Dernière fois :')} ${h(lu.kg)} ${_t('kg ×')} ${h(lu.reps)} (${h(D.nice(lu.date, { day: 'numeric', month: 'short' }))})</div>` : ''}</div>
          <button class="icon" data-action="toggle-exo" data-i="${idx}">${open ? '▲' : 'ℹ︎'}</button></div>
        ${open ? `<div class="exo-detail">${exoPhotos(e)}<p>${h(e.desc)}</p><ul>${e.cues.map(c => `<li>${h(c)}</li>`).join('')}</ul><p class="safety">🛡️ ${h(e.safety)}</p>
          ${e.video ? `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.video)}" target="_blank" rel="noopener">▶ ${_t('Voir des vidéos de démonstration')}</a>` : ''}</div>` : ''}
        ${setsHtml}</div>`;
    }).join('');
    const inj = RC.activeInjuries(P());
    return `<header class="top"><button class="link" data-action="back">← ${_t('Retour')}</button>
        <h1>${s.icon} ${h(s.label)}</h1>
        <p class="muted">${h(D.nice(s.date))} · ${placeLabel(s.place)} · ≈ ${s.minutes} ${_t('min')}</p>
        <span class="badge" style="background:${ph.color}">${h(ph.label)}</span>${s.deload ? ' <span class="badge gray">' + _t('Semaine allégée') + '</span>' : ''}</header>
      ${s.readiness && s.readiness.level !== 'bon' ? `<div class="card warn">${h(s.readiness.msg)}</div>` : ''}
      ${s.notes.length ? `<div class="card info">${s.notes.map(n => `<p>${h(n)}</p>`).join('')}</div>` : ''}
      ${inj.length ? `<div class="card info small">${_t('Règle douleur : pendant les exercices de soins, la douleur doit rester ≤ 3/10 et revenir à son niveau habituel le lendemain matin. Sinon, réduire la charge.')}</div>` : ''}
      <div class="items">${items}</div>
      <div class="card"><h2>${_t('Bilan de la séance')}</h2>
        ${debriefForm('PERSO', log, s.minutes)}
        <button class="btn" data-action="save-session">${log ? _t('Mettre à jour') : _t('Terminer la séance ✓')}</button></div>`;
  }

  function saveSession() {
    const s = ui.session;
    const exercises = s.items.map((it, idx) => {
      const sets = [];
      app.querySelectorAll(`[data-set="${idx}"]`).forEach(inp => {
        const n = Number(inp.dataset.n); sets[n] = sets[n] || {};
        sets[n][inp.dataset.k] = inp.value === '' ? null : Number(inp.value);
      });
      const done = app.querySelector(`[data-done="${idx}"]`);
      const rpe = app.querySelector(`[data-rpe="${idx}"]`);
      return { id: it.id, done: done ? done.checked : false, sets: sets.filter(Boolean), rpe: rpe && rpe.value ? Number(rpe.value) : null };
    });
    const log = Object.assign({ key: logKey(s.date, s.type), date: s.date, type: s.type, exercises }, readDebrief());
    state.logs = state.logs.filter(l => l.key !== log.key).concat(log);
    // Auto-régulation : ajuster les charges selon l'effort ressenti sur les exercices de force.
    state.adjust = state.adjust || {};
    exercises.forEach(ex => {
      const e = EXO[ex.id]; if (!e || !e.rm || !ex.rpe) return;
      let a = state.adjust[e.rm] || 1;
      if (ex.rpe >= 10) a *= 0.95; else if (ex.rpe >= 9) a *= 0.975; else if (ex.rpe <= 6) a *= 1.025;
      state.adjust[e.rm] = Math.min(1.15, Math.max(0.85, a));
    });
    // Exos du kiné cochés pendant la séance : comptés comme faits ce jour-là.
    const kineDone = s.items.filter((it, idx) => it.kine && exercises[idx].done).map(it => it.id);
    if (kineDone.length) { state.rehabDone = state.rehabDone || {}; state.rehabDone[s.date] = [...new Set((state.rehabDone[s.date] || []).concat(kineDone))]; }
    afterDebrief(log);
    ui.tab = ui.back || 'today'; ui.back = null; render(); window.scrollTo(0, 0);
  }

  /* ================= BILAN DE SÉANCE ================= */
  const FEELS = [[1, '😣', _t('Très mal')], [2, '😕', _t('Difficile')], [3, '😐', _t('Correct')], [4, '🙂', _t('Bien')], [5, '😃', _t('Excellent')]];
  const RPE_TXT = ['', _t('très facile'), _t('facile'), _t('modéré'), _t('un peu dur'), _t('dur'), _t('dur +'), _t('très dur'), _t('très dur +'), _t('presque maximal'), _t('maximal')];
  const WHEN = [['pendant', _t('Pendant')], ['apres', _t('Après')], ['choc', _t('Après un choc')]];

  function debriefForm(kind, log, defMinutes) {
    log = log || {};
    const inj = RC.activeInjuries(P());
    const pains = {}; (log.pains || []).forEach(x => { pains[x.zone] = x; });
    let extra = '';
    if (kind === 'TEAM') extra = `<label>${_t('Participation')}<select id="db-part">${opt('complet', _t('Toute la séance'), log.part)}${opt('partiel', _t('Une partie seulement'), log.part)}${opt('absent', _t('Absent'), log.part)}</select></label>
      <label>${_t('Contacts')}<select id="db-contact">${opt('aucun', _t('Sans contact'), log.contact)}${opt('leger', _t('Contact léger (toucher, boucliers)'), log.contact)}${opt('plein', _t('Plein contact, plaquages'), log.contact)}</select></label>`;
    return `<div class="debrief">
      <p class="lbl">${_t('Comment ça s’est passé ?')}</p>
      <div class="feel">${FEELS.map(([v, e, l]) => `<label><input type="radio" name="db-feel" value="${v}" ${Number(log.feel) === v ? 'checked' : ''}><span>${e}<small>${l}</small></span></label>`).join('')}</div>
      ${extra}
      <div class="row two"><label>${kind === 'MATCH' ? _t('Minutes jouées') : _t('Durée (min)')}<input type="number" inputmode="numeric" min="0" max="300" id="db-min" value="${h(log.minutes != null ? log.minutes : defMinutes)}"></label>
        <label>${_t('Effort ressenti')}<select id="db-rpe">${opt('', '—', log.rpe)}${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => opt(v, v + ' – ' + RPE_TXT[v], log.rpe)).join('')}</select></label></div>
      ${inj.map(i => `<label>${_t('Douleur')} ${h(RC.injLabel(i))} (0-10)<input type="number" min="0" max="10" inputmode="numeric" data-spain="${i.id}" value="${h(log.pain && log.pain[i.id] != null ? log.pain[i.id] : '')}"></label>`).join('')}
      <p class="lbl">${inj.length ? _t('Une autre douleur ?') : _t('As-tu eu mal quelque part ?')} <span class="small muted">${_t('Touche la zone.')}</span></p>
      <div class="pzones">${RC.ZONES.map(z => {
        const pz = pains[z.id];
        return `<div class="pz ${pz ? 'on' : ''}"><label class="pz-chip"><input type="checkbox" data-pz="${z.id}" ${chk(pz)}>${h(z.label)}</label>
          <div class="pdetail" ${pz ? '' : 'hidden'}>${z.sided ? `<select data-pside="${z.id}">${opt('g', _t('Gauche'), pz && pz.side)}${opt('d', _t('Droite'), pz && pz.side)}${opt('gd', _t('Les deux'), pz && pz.side)}</select>` : ''}
            <label class="inline">${_t('Intensité')} <input type="number" min="1" max="10" inputmode="numeric" data-plevel="${z.id}" value="${h(pz ? pz.level : 3)}"> /10</label>
            <select data-pwhen="${z.id}">${WHEN.map(([v, l]) => opt(v, l, pz && pz.when)).join('')}</select></div></div>`;
      }).join('')}</div>
      <label>${_t('Commentaire')}<input id="db-note" value="${h(log.note || '')}" placeholder="${h(_t('Ex. : jambes lourdes, bonne séance de passes'))}"></label>
    </div>`;
  }

  function readDebrief() {
    const q = sel => app.querySelector(sel);
    const f = q('input[name="db-feel"]:checked');
    const pain = {};
    app.querySelectorAll('[data-spain]').forEach(i => { if (i.value !== '') pain[i.dataset.spain] = Math.min(10, Math.max(0, Number(i.value))); });
    const pains = [...app.querySelectorAll('[data-pz]:checked')].map(c => {
      const z = c.dataset.pz, sd = q(`[data-pside="${z}"]`);
      return { zone: z, side: sd ? sd.value : 'na', level: Math.min(10, Math.max(1, Number(q(`[data-plevel="${z}"]`).value) || 1)), when: q(`[data-pwhen="${z}"]`).value };
    });
    const min = q('#db-min').value;
    const d = { feel: f ? Number(f.value) : null, rpe: Number(q('#db-rpe').value) || null, minutes: min === '' ? null : Number(min), pain, pains, note: q('#db-note').value.trim() };
    if (q('#db-part')) { d.part = q('#db-part').value; d.contact = q('#db-contact').value; }
    return d;
  }

  // Après un bilan : mettre à jour les blessures et expliquer ce que l'app va changer.
  function afterDebrief(log) {
    Object.keys(log.pain || {}).forEach(id => { const inj = P().injuries.find(i => i.id === id); if (inj) inj.pain = log.pain[id]; });
    save();
    const msgs = [];
    const all = (log.pains || []).map(x => ({ label: RC.ZONE[x.zone].label + (x.side === 'g' ? ' G' : x.side === 'd' ? ' D' : ''), level: x.level, when: x.when }))
      .concat(Object.keys(log.pain || {}).map(id => { const i = RC.activeInjuries(P()).find(x => x.id === id); return i && { label: RC.injLabel(i), level: log.pain[id], known: true }; }).filter(Boolean));
    all.forEach(x => {
      if (x.level >= 7 || (x.when === 'choc' && x.level >= 5)) msgs.push(`<b>${h(x.label)} : ${x.level}/10.</b> ${_t('L’app met cette zone au repos. Consulte un médecin ou un kiné vite si tu vois un gonflement, une déformation, une perte de force ou des fourmillements.')}`);
      else if (x.level >= 4 && !x.known) msgs.push(`<b>${h(x.label)} : ${x.level}/10.</b> ${_t('L’app ménage cette zone pendant 7 jours. Note ta douleur chaque matin dans « Comment vous sentez-vous ? ». À 0-3/10, la restriction s’arrête.')}`);
      else if (x.level >= 6 && x.known) msgs.push(`<b>${h(x.label)} : ${x.level}/10.</b> ${_t('La douleur dépasse la règle des 3/10 : les charges sur cette zone baissent d’un niveau.')}`);
    });
    if (log.feel && log.feel <= 2) msgs.push(_t('Séance difficile notée. Vérifie ton sommeil et ton alimentation. La prochaine séance s’adapte à ta forme du matin.'));
    if (log.type === 'TEAM' && (Number(log.rpe) >= 8 || log.contact === 'plein')) msgs.push(_t('Entraînement d’équipe intense : la séance de force ou de vitesse de demain est allégée.'));
    const tl = RC.trainingLoad(state, log.date);
    if (tl.level === 'pic') msgs.push(`${_t('Ta charge des 7 derniers jours est')} ${tl.ratio.toFixed(1).replace('.', ',')} ${_t('fois ta charge habituelle. Les séances perso sont allégées jusqu’à ce que le rapport repasse sous 1,5.')}`);
    ui.flash = msgs;
    toast(_t('Bilan enregistré ✓'));
  }

  function openDebrief(date, type) {
    ui.debrief = { date, type };
    if (!['session', 'debrief'].includes(ui.tab)) ui.back = ui.tab;
    ui.tab = 'debrief';
    render(); window.scrollTo(0, 0);
  }

  function renderDebrief() {
    const { date, type } = ui.debrief;
    const log = findLog(date, type);
    const wp = RC.planWeek(state, D.monday(date));
    const day = wp.days[D.dow(date)];
    const def = type === 'MATCH' ? (day.match && day.match.type === '7' ? 42 : 80) : (Number((P().week[D.dow(date)] || {}).teamMin) || 90);
    return `<header class="top"><button class="link" data-action="back">← ${_t('Retour')}</button>
        <h1>${sessLabel(type)}</h1><p class="muted">${h(D.nice(date))}${type === 'MATCH' && day.match ? ' · ' + h(matchLabel(day.match)) : ''}</p></header>
      <div class="card"><h2>${_t('Bilan')}</h2>
        <p class="small muted">${_t('Ton bilan règle la suite : charge de la semaine, zones à ménager, séances allégées.')}</p>
        ${debriefForm(type, log, def)}
        <button class="btn" data-action="save-debrief">${log ? _t('Mettre à jour') : _t('Enregistrer le bilan ✓')}</button></div>`;
  }

  function saveDebrief() {
    const { date, type } = ui.debrief;
    const log = Object.assign({ key: logKey(date, type), date, type }, readDebrief());
    state.logs = state.logs.filter(l => l.key !== log.key).concat(log);
    afterDebrief(log);
    ui.tab = ui.back || 'today'; ui.back = null; render(); window.scrollTo(0, 0);
  }

  /* ================= JOURNAL ALIMENTAIRE ================= */
  const FD = RC.food;
  const dayMeals = date => ((state.food || {})[date]) || {};
  function dayTypeOn(date) { const day = RC.planWeek(state, D.monday(date)).days[D.dow(date)]; return dayTypeFor(day); }
  function foodDay(date) {
    const m = dayMeals(date);
    const meals = FD.MEALS.map(([k, label]) => { const items = FD.parseMeal(m[k]); return { k, label, items, t: FD.totals(items), filled: !!(m[k] || '').trim() }; });
    const all = meals.flatMap(x => x.items);
    return { meals, t: FD.totals(all), filled: meals.filter(x => x.filled).length };
  }

  function foodSummary(date) {
    const d = foodDay(date); if (!d.filled) return '';
    const tg = FD.targets(P(), dayTypeOn(date));
    const complete = date < D.today() || d.filled === 4;
    return facts([
      ['📝', _t('Repas notés'), h(d.filled) + ' / 4', d.filled === 4 ? 'green' : ''],
      ['🔥', _t('Énergie'), h(d.t.kcal) + ' kcal', macroColor(d.t.kcal, tg.kcal, complete), _t('Cible ') + tg.kcal[0] + '-' + tg.kcal[1] + ' kcal'],
      ['🍗', _t('Protéines'), h(Math.round(d.t.p)) + ' g', macroColor(d.t.p, tg.p, complete), _t('Cible ') + tg.p[0] + '-' + tg.p[1] + ' g'],
      ['🍚', _t('Glucides'), h(Math.round(d.t.c)) + ' g', macroColor(d.t.c, tg.c, complete), _t('Cible ') + tg.c[0] + '-' + tg.c[1] + ' g'],
    ]);
  }

  function mealResult(items, meal) {
    if (!items.length) return '';
    const t = FD.totals(items);
    return `<ul class="fitems">${items.map(i => i.unknown
      ? `<li class="unk"><span>❓ ${h(i.raw)}</span><span class="small">${_t('non reconnu')}</span></li>`
      : `<li><span>${i.product ? '🏷️ ' : ''}${h(i.name)} <span class="muted">· ${i.grams} g</span></span><span class="small nowrap">${i.kcal} ${_t('kcal')}</span></li>`).join('')}</ul>
      ${macroChips(t)}
      ${items.some(i => i.unknown) ? '<p class="hint">' + _t('Aliment non reconnu : écris-le autrement (voir la liste en bas), ou remplace-le par un aliment proche.') + '</p>' : ''}
      ${meal && items.some(i => !i.unknown) ? `<button class="link small" data-action="dish-save" data-meal="${meal}">⭐ ${_t('Enregistrer ce repas comme plat')}</button>` : ''}`;
  }

  function foodTotalHtml(date) {
    const d = foodDay(date);
    const dt = dayTypeOn(date);
    const tg = FD.targets(P(), dt);
    if (!d.filled) return `<p class="muted small">${_t('Note au moins un repas pour voir le total. Tes besoins pour un')} ${h(dtName(dt))} :</p>${facts([
      ['🔥', _t('Énergie'), h(tg.kcal[0] + '-' + tg.kcal[1]) + ' kcal', 'gold'],
      ['🍗', _t('Protéines'), h(tg.p[0] + '-' + tg.p[1]) + ' g', 'sky'],
      ['🍚', _t('Glucides'), h(tg.c[0] + '-' + tg.c[1]) + ' g', 'sky'],
    ])}`;
    const complete = date < D.today() || d.filled === 4;
    const bar = (label, v, r, unit) => {
      const pct = Math.min(100, Math.round(100 * v / r[1]));
      const cls = v < r[0] ? (complete ? 'low' : 'mid') : v > r[1] ? 'high' : 'ok';
      return `<div class="nbar"><div class="row between"><span>${label}</span><span><b class="${macroColor(v, r, complete)}">${Math.round(v)} ${unit}</b> <span class="muted small">/ ${r[0]}-${r[1]}</span></span></div><div class="track"><div class="fill ${cls}" style="width:${pct}%"></div><div class="mark" style="left:${Math.round(100 * r[0] / r[1])}%"></div></div></div>`;
    };
    const mainMeals = d.meals.filter(m => m.k !== 'snack' && m.filled).map(m => ({ label: m.label, p: m.t.p }));
    const adv = FD.advice(d.t, tg, dt, complete, mainMeals);
    return `${bar(_t('Énergie'), d.t.kcal, tg.kcal, 'kcal')}${bar(_t('Protéines'), d.t.p, tg.p, 'g')}${bar(_t('Glucides'), d.t.c, tg.c, 'g')}${bar(_t('Lipides'), d.t.f, tg.f, 'g')}
      ${adv.length ? `<h3 class="facts-title">${_t('Mes conseils')}</h3>${tipRows(adv)}` : ''}
      <p class="hint">${_t('Besoins estimés pour un')} ${h(dtName(dt))}, ${_t('d’après ton profil.')}${complete ? '' : _t(' Bilan complet quand les 4 repas sont notés.')}</p>`;
  }
  const dtName = dt => ({ match: _t('jour de match'), veille: _t('veille de match'), entrainement: _t('jour d’entraînement'), repos: _t('jour de repos') }[dt] || _t('jour d’entraînement'));

  function renderFood() {
    const date = ui.foodDate || D.today();
    const m = dayMeals(date);
    const isToday = date >= D.today();
    return `<header class="top row between"><button class="icon" data-action="food-day" data-d="-1">◀</button>
        <div class="center"><h1>${_t('Mes repas')}</h1><p class="muted small">${h(D.nice(date))}</p></div>
        <button class="icon" data-action="food-day" data-d="1" ${isToday ? 'disabled' : ''}>▶</button></header>
      <details class="card info small howto"><summary>${_t('Comment ça marche ?')}</summary><ol class="steps">
        <li><b>${_t('Écris ce que tu as mangé')}</b>, ${_t('avec une quantité si tu la connais : « 2 œufs », « 150 g de riz ».')}</li>
        <li><b>📷 ${_t('Scanne')}</b> ${_t('un produit emballé pour avoir les valeurs exactes de l’étiquette.')}</li>
        <li><b>⭐ ${_t('Gagne du temps')}</b> : ${_t('touche un aliment déjà mangé, ou ajoute un de tes plats enregistrés.')}</li>
        <li><b>${_t('Regarde le total')}</b> ${_t('en bas : vert = dans ta cible.')}</li></ol>
        <p class="hint">${_t('Sans quantité, l’app compte une portion moyenne. Valeurs estimées.')}</p></details>
      ${FD.MEALS.map(([k, label, ex]) => `<div class="card meal"><h2>${label}</h2>
        <textarea data-meal="${k}" rows="2" placeholder="Ex. : ${h(ex)}">${h(m[k] || '')}</textarea>
        ${usualHtml(k, date)}
        <div class="row meal-tools"><button class="btn secondary small" data-action="prod-scan" data-meal="${k}">📷 ${_t('Scanner')}</button><button class="btn secondary small" data-action="prod-find" data-meal="${k}">🔍 ${_t('Chercher')}</button><button class="btn secondary small" data-action="dish-list" data-meal="${k}">⭐ ${_t('Plats')}</button></div>
        <div id="meal-res-${k}">${mealResult(FD.parseMeal(m[k]), k)}</div></div>`).join('')}
      <div class="card"><h2>${_t('Total de la journée')}</h2><div id="food-total">${foodTotalHtml(date)}</div></div>
      <details class="card"><summary>${_t('Aliments reconnus')} (${FD.FOODS.length})</summary><p class="small muted">${FD.FOODS.map(f => h(FD.label(f))).join(' · ')}</p>
        <p class="hint">${_t('Unités comprises : g, kg, ml, cl, dl, l, cs (cuillère à soupe), cc (cuillère à café), tranche, bol, verre, tasse, assiette, poignée, portion, pot, part, pièce, carré, boule, dose, canette, bouteille. « petit » et « grand / gros » ajustent la portion.')}</p></details>
      <button class="btn secondary" data-action="back">← ${_t('Retour')}</button>`;
  }

  let foodSaveTimer = null;
  function onMealInput(t) {
    const date = ui.foodDate || D.today();
    state.food = state.food || {};
    const day = state.food[date] = state.food[date] || {};
    day[t.dataset.meal] = t.value;
    if (!t.value.trim()) delete day[t.dataset.meal];
    if (!Object.keys(day).length) delete state.food[date];
    document.getElementById('meal-res-' + t.dataset.meal).innerHTML = mealResult(FD.parseMeal(t.value), t.dataset.meal);
    document.getElementById('food-total').innerHTML = foodTotalHtml(date);
    clearTimeout(foodSaveTimer); foodSaveTimer = setTimeout(save, 400);
  }


  /* ================= ALIMENTS HABITUELS ================= */
  // Les aliments déjà notés sont retrouvés dans l'historique du journal (rien de plus à stocker) :
  // ceux de ce repas d'abord, puis les plus fréquents et les plus récents, avec la dernière quantité écrite.
  function usualFoods(meal, date) {
    const inMeal = new Set(FD.parseMeal(dayMeals(date)[meal]).map(i => i.food).filter(Boolean));
    const seen = {}, week = D.add(date, -7);
    Object.keys(state.food || {}).filter(d => d !== date).sort().reverse().slice(0, 120).forEach(d => {
      FD.MEALS.forEach(([k]) => FD.splitMeal((state.food[d] || {})[k]).forEach(chunk => {
        const items = FD.parseItem(chunk);
        if (!items.length || items.some(i => i.unknown) || items.every(i => inMeal.has(i.food))) return;
        const id = items.map(i => i.food).join('+');
        const o = seen[id] = seen[id] || { raw: chunk, n: 0, here: 0, last: d };
        o.n++; if (k === meal) o.here++;
      }));
    });
    const score = o => o.here * 3 + o.n + (o.last >= week ? 2 : 0);
    const all = Object.values(seen).sort((a, b) => score(b) - score(a) || b.last.localeCompare(a.last));
    // Peu de pastilles pour rester lisible : celles de ce repas, complétées par les plus fréquentes si besoin.
    const here = all.filter(o => o.here).slice(0, 6);
    return here.length >= 3 ? here : here.concat(all.filter(o => !o.here).slice(0, 4 - here.length));
  }
  function usualHtml(meal, date) {
    const list = usualFoods(meal, date);
    if (!list.length) return '';
    return `<div class="usual"><span class="small muted">${_t('Déjà mangés :')}</span>${list.map(o => `<button class="chip" data-action="usual-add" data-meal="${meal}" data-raw="${h(o.raw)}">+ ${h(o.raw)}</button>`).join('')}</div>`;
  }
  // Ajouter du texte à la fin d'un repas du jour affiché.
  function appendToMeal(meal, text) {
    const date = ui.foodDate || D.today();
    state.food = state.food || {};
    const day = state.food[date] = state.food[date] || {};
    const cur = (day[meal] || '').replace(/[\s,]+$/, '');
    day[meal] = cur ? `${cur}, ${text}` : text;
    save();
  }

  /* ================= PRODUITS SCANNÉS (Open Food Facts) ================= */
  // Fenêtre par-dessus « Mes repas » : scanner, chercher par nom, choisir la quantité.
  // Elle vit hors de #app pour que la caméra ne soit pas coupée par un nouvel affichage.
  const PR = RC.products;
  const sheet = document.createElement('div');
  sheet.id = 'psheet'; sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
  document.body.appendChild(sheet);
  let ps = null, stopCam = null;
  const refreshProducts = () => FD.setProducts(Object.values(state.products || {}));
  const mealLabel = k => (FD.MEALS.find(m => m[0] === k) || [k, 'repas'])[1];
  const fmtN = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const myProducts = () => Object.values(state.products || {}).sort((a, b) => (b.uses || 0) - (a.uses || 0) || String(b.last).localeCompare(String(a.last)));

  function openProducts(meal, view, extra) {
    ps = Object.assign({ meal, view, q: '', results: null, msg: '' }, extra || {});
    sheet.hidden = false; document.body.classList.add('noscroll');
    drawSheet();
  }
  function closeProducts(focusMeal) {
    camOff(); const meal = ps && ps.meal; ps = null;
    sheet.hidden = true; sheet.innerHTML = ''; document.body.classList.remove('noscroll');
    if (focusMeal && meal) { const t = document.querySelector(`textarea[data-meal="${meal}"]`); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }
  }
  function camOff() { if (stopCam) { stopCam(); stopCam = null; } }
  function go(view, extra) { camOff(); Object.assign(ps, { view, msg: '' }, extra || {}); drawSheet(); }

  const prodRow = (x, mine) => `<li class="prow"><button class="rowbtn" data-ps="pick" data-code="${h(x.code)}" data-src="${mine ? 'mine' : 'res'}">
      ${x.img ? `<img src="${h(x.img)}" alt="" loading="lazy">` : '<span class="pimg">🏷️</span>'}
      <span><b>${h(x.name)}</b>${x.brand ? ` <span class="muted">· ${h(x.brand)}</span>` : ''}<br><span class="small muted">${x.kcal} ${_t('kcal')} · ${x.p} ${_t('g prot. pour 100')} ${x.unit}</span></span></button>
      ${mine ? `<button class="icon" data-ps="forget" data-code="${h(x.code)}" aria-label="${h(_t('Oublier ce produit'))}">✕</button>` : ''}</li>`;

  function qtyNow() {
    const x = ps.product, n = Number(String(ps.qty).replace(',', '.')) || 0;
    const grams = ps.mode === 'portion' ? n * x.serving : n;
    return { n, grams, kcal: Math.round(x.kcal * grams / 100), p: Math.round(x.p * grams / 10) / 10 };
  }

  function drawSheet() {
    if (!ps) return;
    const cur = ps.dish && dishById(ps.dish);
    const title = { scan: _t('📷 Scanner un produit'), find: _t('🔍 Chercher un produit'), qty: _t('Quantité'), missing: _t('Produit introuvable'), loading: _t('Recherche…'),
      dishes: _t('⭐ Mes plats'), dish: '🍽️ ' + h(cur ? cur.name : ''), 'dish-edit': ps.draft && ps.draft.id ? _t('Modifier le plat') : _t('Nouveau plat') }[ps.view];
    const isDish = /^dish/.test(ps.view);
    let body = '';
    if (ps.view === 'dishes') {
      const list = dishes();
      body = list.length ? `<ul class="plist">${list.map(x => `<li class="prow"><button class="rowbtn" data-ps="dish" data-id="${h(x.id)}"><span class="pimg">🍽️</span>
          <span><b>${h(x.name)}</b><br><span class="small muted">${dishLine(x.text)}</span><br><span class="small muted dtext">${h(x.text)}</span></span></button></li>`).join('')}</ul>`
        : '<p class="small">' + _t('Enregistre les repas que tu manges souvent (ton petit-déj habituel, ton bowl d’après l’entraînement…) pour les ajouter ensuite d’un seul geste.') + '</p><p class="hint">' + _t('Astuce : sous un repas déjà noté, appuie sur « ⭐ Enregistrer ce repas comme plat ».') + '</p>';
      body += `<button class="btn" data-ps="dish-new">${_t('＋ Créer un plat')}</button>`;
    } else if (ps.view === 'dish' && cur) {
      const text = FD.scaleMeal(cur.text, ps.mult);
      body = `<div class="seg">${MULTS.map(v => `<button class="${ps.mult === v ? 'on' : ''}" data-ps="mult" data-v="${v}">×${fmtN(v)}</button>`).join('')}</div>
        <p class="small muted">${ps.mult === 1 ? _t('Portion habituelle.') : ps.mult < 1 ? _t('Portion réduite : les quantités sont divisées.') : _t('Portion plus grande : les quantités sont multipliées.')}</p>
        ${mealResult(FD.parseMeal(text))}
        <button class="btn big" data-ps="dish-add">${_t('Ajouter au')} ${h(mealLabel(ps.meal).toLowerCase())}</button>
        <p class="hint">${_t('Les aliments sont copiés dans ton repas : tu peux encore y changer une quantité ou retirer un aliment.')}</p>
        <div class="row meal-tools"><button class="btn secondary small" data-ps="dish-edit">✏️ ${_t('Modifier')}</button><button class="btn secondary small" data-ps="dish-del">🗑️ ${_t('Supprimer')}</button></div>
        <button class="btn secondary" data-ps="view" data-v="dishes">← ${_t('Mes plats')}</button>`;
    } else if (ps.view === 'dish-edit') {
      const d = ps.draft;
      body = `<label>${_t('Nom du plat')}<input id="ds-name" value="${h(d.name)}" placeholder="${h(_t('Ex. : Bowl poulet riz'))}" maxlength="40" autocomplete="off"></label>
        <label>${_t('Aliments et quantités')}<textarea id="ds-text" rows="3" placeholder="${h(_t('Ex. : 150 g de poulet, 200 g de riz, 1 cs d’huile, légumes'))}">${h(d.text)}</textarea></label>
        <div id="ds-res">${mealResult(FD.parseMeal(d.text))}</div>
        ${ps.msg ? `<p class="small errmsg">${h(ps.msg)}</p>` : ''}
        <button class="btn big" data-ps="dish-save">${_t('Enregistrer le plat ⭐')}</button>
        <button class="btn secondary" data-ps="${d.fromMeal ? 'close' : 'view'}" data-v="${d.id ? 'dish' : 'dishes'}">${_t('Annuler')}</button>`;
    } else if (ps.view === 'scan') {
      body = `<div class="scanbox"><video id="ps-video" playsinline muted></video><div class="scanframe"></div></div>
        <p class="small center" id="ps-status">${h(ps.msg || _t('Ouverture de la caméra…'))}</p>
        <form class="row" data-ps-form="code"><input id="ps-code" inputmode="numeric" pattern="[0-9]*" placeholder="${h(_t('ou tape les chiffres du code-barres'))}" autocomplete="off"><button class="btn small">OK</button></form>
        <button class="btn secondary" data-ps="view" data-v="find">🔍 ${_t('Chercher par nom')}</button>`;
    } else if (ps.view === 'loading') {
      body = `<p class="center">${h(ps.msg || _t('Recherche du produit…'))}</p>`;
    } else if (ps.view === 'missing') {
      body = `<p>${h(ps.msg)}</p><p class="small muted">${_t('Tu peux l’écrire en texte libre dans ton repas, comme d’habitude (par exemple « 1 barre de céréales » ou « 1 yaourt aux fruits »).')}</p>
        <button class="btn" data-ps="free">✏️ ${_t('Écrire en texte libre')}</button>
        <button class="btn secondary" data-ps="view" data-v="scan">📷 ${_t('Scanner un autre produit')}</button>`;
    } else if (ps.view === 'find') {
      const q = FD.norm(ps.q), mine = myProducts().filter(x => !q || FD.norm(x.label).includes(q));
      body = `<form class="row" data-ps-form="search"><input id="ps-q" type="search" placeholder="${h(_t('Ex. : farmer, skyr migros, rivella'))}" value="${h(ps.q)}" autocomplete="off" enterkeyhint="search"><button class="btn small">${_t('Chercher')}</button></form>
        ${mine.length ? `<h3>${_t('Mes produits')}</h3><ul class="plist">${mine.slice(0, 12).map(x => prodRow(x, true)).join('')}</ul>` : (Object.keys(state.products || {}).length ? '' : '<p class="hint">' + _t('Les produits que tu ajoutes sont gardés ici pour la prochaine fois.') + '</p>')}
        ${ps.msg ? `<p class="small">${h(ps.msg)}</p>` : ''}
        ${ps.results ? (ps.results.length ? `<h3>Open Food Facts</h3><ul class="plist">${ps.results.map(x => prodRow(x, false)).join('')}</ul>`
          : '<p class="small">' + _t('Aucun produit trouvé avec des valeurs nutritives. Essaie un autre mot (la marque, le nom en allemand) ou écris l’aliment en texte libre.') + '</p>') : ''}
        <button class="btn secondary" data-ps="view" data-v="scan">📷 ${_t('Scanner plutôt')}</button>`;
    } else if (ps.view === 'qty') {
      const x = ps.product, q = qtyNow(), u = x.unit;
      const steps = ps.mode === 'portion' ? [0.5, 1, 1.5, 2, 3] : [x.serving, 50, 100, 150, 200, x.pack].filter((v, i, a) => v && a.indexOf(v) === i).sort((a, b) => a - b);
      body = `<div class="pcard">${x.img ? `<img src="${h(x.img)}" alt="">` : ''}<div><b>${h(x.name)}</b>${x.brand ? `<br><span class="muted">${h(x.brand)}</span>` : ''}
          <p class="small">${_t('Pour 100')} ${u} : ${x.kcal} ${_t('kcal')} · ${x.p} ${_t('g protéines')} · ${x.c} ${_t('g glucides')} · ${x.f} ${_t('g lipides')}</p></div></div>
        ${x.serving ? `<div class="seg"><button class="${ps.mode === 'portion' ? 'on' : ''}" data-ps="mode" data-v="portion">${_t('Portions')}</button><button class="${ps.mode === 'grams' ? 'on' : ''}" data-ps="mode" data-v="grams">${u === 'ml' ? _t('Millilitres') : _t('Grammes')}</button></div>`
          : `<p class="hint">${_t('Ce produit n’indique pas de portion : donne la quantité en')} ${u === 'ml' ? 'millilitres' : 'grammes'}.</p>`}
        <div class="qtyrow"><button class="icon" data-ps="step" data-d="-1" aria-label="${h(_t('Moins'))}">−</button>
          <input id="ps-qty" inputmode="decimal" value="${h(ps.qty)}" aria-label="${h(_t('Quantité'))}"><span>${ps.mode === 'portion' ? `${_t('portion')}${q.n > 1 ? 's' : ''}${_t(' de ')}${x.serving} ${u}` : u}</span>
          <button class="icon" data-ps="step" data-d="1" aria-label="${h(_t('Plus'))}">+</button></div>
        <div>${steps.map(v => `<button class="chip ${q.n === v ? 'on' : ''}" data-ps="set" data-v="${v}">${ps.mode === 'portion' ? fmtN(v) : (v === x.pack ? `${_t('paquet')} (${v} ${u})` : `${v} ${u}`)}</button>`).join('')}</div>
        <p id="ps-sum" class="center"><b>${Math.round(q.grams)} ${u}</b> · ${q.kcal} ${_t('kcal')} · ${fmtN(q.p)} ${_t('g de protéines')}</p>
        <button class="btn big" data-ps="add" ${q.grams > 0 ? '' : 'disabled'}>${_t('Ajouter au')} ${h(mealLabel(ps.meal).toLowerCase())}</button>
        <button class="btn secondary" data-ps="view" data-v="${ps.from || 'scan'}">← ${_t('Autre produit')}</button>`;
    }
    sheet.innerHTML = `<div class="psheet-box"><header class="row between"><h2>${title}</h2><button class="icon" data-ps="close" aria-label="${h(_t('Fermer'))}">✕</button></header>
      ${body}${isDish ? '' : `<p class="tiny muted">${_t('Données produits :')} <a href="https://ch.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, ${_t('base libre et collaborative. Vérifie les valeurs sur l’emballage en cas de doute.')}</p>`}</div>`;
    if (ps.view === 'scan') startCamera();
    if (ps.view === 'dish-edit' && !ps.draft.name) { const i = document.getElementById('ds-name'); if (i) i.focus(); }
    if (ps.view === 'find' && !ps.results && !ps.q) { const i = document.getElementById('ps-q'); if (i && !myProducts().length) i.focus(); }
  }

  async function startCamera() {
    const video = document.getElementById('ps-video'), status = document.getElementById('ps-status');
    const view = ps;
    try {
      const stop = await PR.startScan(video, code => { stopCam = null; findCode(code); });
      if (ps !== view || ps.view !== 'scan') { stop(); return; }
      stopCam = stop;
      if (status) status.textContent = _t('Vise le code-barres, il est lu automatiquement.');
    } catch (e) {
      if (!status || ps !== view) return;
      status.textContent = e && e.name === 'NotAllowedError' ? _t('La caméra est bloquée. Autorise-la dans les réglages du navigateur, ou tape les chiffres du code-barres.')
        : e && e.name === 'NoCamera' ? _t('Pas de caméra disponible ici. Tape les chiffres du code-barres, ou cherche par nom.')
        : _t('Impossible d’ouvrir le lecteur. Tape les chiffres du code-barres, ou cherche par nom.');
    }
  }

  async function findCode(code) {
    if (!ps) return;
    if (navigator.vibrate) navigator.vibrate(60);
    const known = (state.products || {})[code];
    if (known) { pickProduct(known, 'scan'); return; }
    go('loading', { msg: `${_t('Code')} ${code} : ${_t('recherche du produit…')}` });
    try {
      const r = await PR.lookup(code);
      if (!ps) return;
      if (r.product) pickProduct(r.product, 'scan');
      else go('missing', { msg: `${_t('Ce produit (code')} ${code}) ${_t('n’est pas dans Open Food Facts, ou ses valeurs nutritives n’y sont pas encore.')}` });
    } catch (e) {
      if (ps) go('missing', { msg: _t('Pas de connexion internet : impossible de chercher ce produit pour l’instant.') });
    }
  }

  function pickProduct(x, from) {
    const saved = (state.products || {})[x.code];
    const mode = x.serving ? ((saved && saved.lastMode) || 'portion') : 'grams';
    const qty = saved && saved.lastMode === mode && saved.lastQty ? saved.lastQty : (mode === 'portion' ? 1 : (x.serving || 100));
    go('qty', { product: x, from, mode, qty });
  }

  function addProduct() {
    const x = ps.product, q = qtyNow(); if (!(q.grams > 0)) return;
    state.products = state.products || {};
    const prev = state.products[x.code] || {};
    const taken = l => Object.values(state.products).some(o => o.code !== x.code && FD.key(o.label) === FD.key(l));
    const label = prev.label || PR.labelFor(x, taken);
    state.products[x.code] = Object.assign({}, x, { label, uses: (prev.uses || 0) + 1, last: D.today(), lastMode: ps.mode, lastQty: q.n });
    refreshProducts();
    const line = ps.mode === 'portion' ? `${fmtN(q.n)} ${_t('portion')}${q.n > 1 ? 's' : ''} ${label}` : `${Math.round(q.grams)} ${x.unit} ${label}`;
    appendToMeal(ps.meal, line); closeProducts(false); render();
    toast(`${x.name} ${_t('ajouté')}`);
  }

  /* ---------- Plats enregistrés ---------- */
  // Un plat = un nom + le texte de ses aliments (« 150 g de poulet, 200 g de riz »). On l'ajoute d'un geste,
  // avec un multiplicateur de portion ; le texte copié dans le repas reste modifiable.
  const dishes = () => (state.dishes || []).slice().sort((a, b) => (b.uses || 0) - (a.uses || 0) || String(b.last || '').localeCompare(String(a.last || '')) || a.name.localeCompare(b.name));
  const dishById = id => (state.dishes || []).find(x => x.id === id);
  const dishLine = t => { const x = FD.totals(FD.parseMeal(t)); return `${x.kcal} ${_t('kcal')} · ${x.p} ${_t('g prot.')}`; };
  const MULTS = [0.5, 1, 1.5, 2];

  function saveDish() {
    const d = ps.draft, name = (d.name || '').trim(), text = FD.splitMeal(d.text).join(', ');
    if (!name) { ps.msg = _t('Donne un nom à ton plat.'); drawSheet(); return; }
    if (!FD.parseMeal(text).some(i => !i.unknown)) { ps.msg = _t('Ajoute au moins un aliment reconnu.'); drawSheet(); return; }
    state.dishes = state.dishes || [];
    const twin = state.dishes.find(x => x.id !== d.id && FD.key(x.name) === FD.key(name));
    if (twin) { ps.msg = `${_t('Tu as déjà un plat «')} ${twin.name} ${_t('». Choisis un autre nom.')}`; drawSheet(); return; }
    const old = d.id && dishById(d.id);
    if (old) Object.assign(old, { name, text });
    else state.dishes.push({ id: 'd' + Date.now().toString(36), name, text, uses: 0, last: '' });
    save(); toast(`${_t('Plat «')} ${name} ${_t('» enregistré ⭐')}`);
    if (ps.draft.fromMeal) { closeProducts(false); render(); } else go('dishes', { draft: null });
  }

  function addDish() {
    const x = dishById(ps.dish); if (!x) return;
    appendToMeal(ps.meal, FD.scaleMeal(x.text, ps.mult));
    Object.assign(x, { uses: (x.uses || 0) + 1, last: D.today(), lastMult: ps.mult });
    save(); closeProducts(false); render();
    toast(`${x.name} ${_t('ajouté')}`);
  }

  sheet.addEventListener('click', ev => {
    if (ev.target === sheet) { closeProducts(false); return; }
    const b = ev.target.closest('[data-ps]'); if (!b || !ps) return;
    const a = b.dataset.ps;
    if (a === 'close') closeProducts(false);
    else if (a === 'view') go(b.dataset.v);
    else if (a === 'free') closeProducts(true);
    else if (a === 'pick') {
      const list = b.dataset.src === 'mine' ? Object.values(state.products || {}) : (ps.results || []);
      const x = list.find(o => o.code === b.dataset.code); if (x) pickProduct((state.products || {})[x.code] || x, 'find');
    } else if (a === 'forget') {
      const x = (state.products || {})[b.dataset.code];
      if (x && confirm(`${_t('Oublier «')} ${x.label} ${_t('» ? Les repas où il est noté ne le reconnaîtront plus.')}`)) { delete state.products[x.code]; refreshProducts(); save(); drawSheet(); }
    } else if (a === 'mode') {
      if (ps.mode === b.dataset.v) return;
      const g = qtyNow().grams;
      ps.mode = b.dataset.v; ps.qty = ps.mode === 'portion' ? Math.max(0.5, Math.round(g / ps.product.serving * 2) / 2) : Math.round(g);
      drawSheet();
    } else if (a === 'step') {
      const n = qtyNow().n, d = Number(b.dataset.d), st = ps.mode === 'portion' ? 0.5 : 10;
      ps.qty = Math.max(0, Math.round((n + d * st) / st) * st); drawSheet();
    } else if (a === 'set') { ps.qty = Number(b.dataset.v); drawSheet(); }
    else if (a === 'add') addProduct();
    else if (a === 'dish') { const x = dishById(b.dataset.id); if (x) go('dish', { dish: x.id, mult: x.lastMult || 1 }); }
    else if (a === 'mult') { ps.mult = Number(b.dataset.v); drawSheet(); }
    else if (a === 'dish-add') addDish();
    else if (a === 'dish-new') go('dish-edit', { draft: { name: '', text: '' } });
    else if (a === 'dish-edit') { const x = dishById(ps.dish); if (x) go('dish-edit', { draft: { id: x.id, name: x.name, text: x.text } }); }
    else if (a === 'dish-save') saveDish();
    else if (a === 'dish-del') {
      const x = dishById(ps.dish);
      if (x && confirm(`${_t('Supprimer le plat «')} ${x.name} ${_t('» ? Les repas déjà notés ne changent pas.')}`)) { state.dishes = state.dishes.filter(o => o.id !== x.id); save(); go('dishes', { dish: null }); }
    }
  });
  sheet.addEventListener('input', ev => {
    if (!ps) return;
    if (ev.target.id === 'ds-name') ps.draft.name = ev.target.value;
    else if (ev.target.id === 'ds-text') { ps.draft.text = ev.target.value; document.getElementById('ds-res').innerHTML = mealResult(FD.parseMeal(ev.target.value)); }
    else if (ev.target.id === 'ps-qty') {
      ps.qty = ev.target.value;
      const q = qtyNow(), s = document.getElementById('ps-sum'), add = sheet.querySelector('[data-ps="add"]');
      if (s) s.innerHTML = `<b>${Math.round(q.grams)} ${ps.product.unit}</b> · ${q.kcal} ${_t('kcal')} · ${fmtN(q.p)} ${_t('g de protéines')}`;
      if (add) add.disabled = !(q.grams > 0);
    } else if (ev.target.id === 'ps-q') {
      ps.q = ev.target.value;
      const q = FD.norm(ps.q), lists = sheet.querySelectorAll('.plist');
      if (lists[0] && !ps.results) lists[0].innerHTML = myProducts().filter(x => !q || FD.norm(x.label).includes(q)).slice(0, 12).map(x => prodRow(x, true)).join('');
    }
  });
  sheet.addEventListener('submit', async ev => {
    ev.preventDefault(); if (!ps) return;
    const f = ev.target.dataset.psForm;
    if (f === 'code') {
      const code = (document.getElementById('ps-code').value || '').replace(/\D/g, '');
      if (!PR.validCode(code)) { const s = document.getElementById('ps-status'); if (s) s.textContent = _t('Ce code ne semble pas valide : vérifie les chiffres (8 ou 13 en général).'); return; }
      camOff(); findCode(code);
    } else if (f === 'search') {
      const q = (document.getElementById('ps-q').value || '').trim(); ps.q = q;
      if (q.length < 2) return;
      go('loading', { msg: `${_t('Recherche de «')} ${q} »…` });
      try { const res = await PR.search(q); if (ps) go('find', { results: res, q }); }
      catch (e) { if (ps) go('find', { results: null, q, msg: _t('Pas de connexion internet, ou le service est très sollicité : réessaie dans un moment.') }); }
    }
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && ps) closeProducts(false); });

  /* ================= SUIVI ================= */
  function sparkline(vals, better) {
    if (vals.length < 2) return '';
    const W = 120, H = 32, min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1;
    const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${H - 4 - ((v - min) / span) * (H - 8)}`).join(' ');
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="spark"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
  }

  function renderTrack() {
    const today = D.today();
    // Assiduité sur 4 semaines
    const weeks = [];
    for (let k = 3; k >= 0; k--) {
      const mon = D.add(D.monday(today), -7 * k);
      const wp = RC.planWeek(state, mon);
      const planned = RC.plannedCount(wp.days);
      const done = state.logs.filter(l => !isTeamLog(l.type) && l.date >= mon && l.date <= wp.ctx.sunday).length;
      if (state.createdAt && wp.ctx.sunday < state.createdAt) continue; // semaine avant le début du programme
      weeks.push({ mon, planned, done });
    }
    // Forme sur 14 jours
    const bars = [];
    for (let k = 13; k >= 0; k--) {
      const d = D.add(today, -k); const r = RC.readiness(state.wellness[d]);
      bars.push(`<div class="bar" title="${d}"><div class="${r ? r.level : ''}" style="height:${r ? r.score : 0}%"></div><span>${D.parse(d).getDate()}</span></div>`);
    }
    const tests = RC.TESTS.map(t => {
      const hist = state.tests.filter(x => x.test === t.id).sort((a, b) => a.date.localeCompare(b.date));
      if (!hist.length) return '';
      const last = hist[hist.length - 1];
      const best = t.better === 'low' ? Math.min(...hist.map(x => x.value)) : Math.max(...hist.map(x => x.value));
      return `<li class="testrow"><span><b>${h(t.label)}</b><span class="tvals"><span class="mchip"><b>${h(last.value)}</b> ${h(t.unit)} · ${h(D.nice(last.date, { day: 'numeric', month: 'short' }))}</span><span class="mchip kcal">🏆 <b>${h(best)}</b> ${h(t.unit)}</span></span></span>${sparkline(hist.map(x => x.value))}</li>`;
    }).join('');
    const recent = state.logs.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
    const tl = RC.trainingLoad(state, today);
    const maxW = Math.max(1, ...tl.weeks.map(w => w.load));
    const tlTxt = tl.ratio == null ? _t('Le rapport charge récente / charge habituelle s’affiche après 3 semaines de bilans.')
      : `${_t('Charge des 7 derniers jours :')} ${tl.ratio.toFixed(2).replace('.', ',')} ${_t('× ta charge habituelle.')} ` + { pic: _t('Hausse trop rapide : les séances perso sont allégées.'), hausse: _t('Hausse marquée : surveille ta fatigue et tes douleurs.'), baisse: _t('Charge en baisse : normal en semaine allégée ou de reprise.'), ok: _t('Progression maîtrisée.') }[tl.level];
    const feelIcon = f => (FEELS.find(x => x[0] === Number(f)) || [])[1] || '';
    const painTxt = l => { const n = (l.pains || []).length + Object.values(l.pain || {}).filter(v => v >= 4).length; return n ? _t(' · douleur') + (n > 1 ? 's' : '') : ''; };
    return `${progTabs()}<header class="top"><h1>${_t('Suivi')}</h1></header>
      <div class="card"><h2>📅 ${_t('Assiduité (4 semaines)')}</h2>${weeks.length ? facts(weeks.map(w => ['🗓️', _t('Sem. du ') + D.parse(w.mon).getDate() + '/' + (D.parse(w.mon).getMonth() + 1), h(w.done) + ' / ' + h(w.planned), !w.planned ? '' : w.done >= w.planned ? 'green' : w.done >= w.planned / 2 ? 'gold' : 'red', _t('séances faites')]))  : '<p class="muted small">' + _t('Disponible après ta première semaine.') + '</p>'}</div>
      <div class="card"><h2>📊 ${_t('Charge d’entraînement')}</h2>
        <div class="bars wk">${tl.weeks.map(w => `<div class="bar"><div class="ok" style="height:${Math.round(100 * w.load / maxW)}%"></div><span>${w.load}</span></div>`).join('')}</div>
        ${tl.ratio == null ? `<p class="muted small">${tlTxt}</p>` : facts([['⚖️', _t('7 derniers jours'), h(tl.ratio.toFixed(2).replace('.', ',')) + ' ×', { pic: 'red', hausse: 'gold', baisse: 'sky', ok: 'green' }[tl.level], { pic: _t('Hausse trop rapide : séances perso allégées'), hausse: _t('Hausse marquée : surveille ta fatigue'), baisse: _t('En baisse : normal en semaine allégée'), ok: _t('Progression maîtrisée') }[tl.level]]])}
        <details class="hint"><summary>${_t('Comment c’est calculé ?')}</summary>${_t('Charge = effort ressenti (1-10) × durée en minutes, pour les séances perso, les entraînements d’équipe et les matchs. Le chiffre compare ta semaine à ta charge habituelle. Une hausse de plus de 50 % en une semaine augmente le risque de blessure.')}</details></div>
      <div class="card"><h2>🏋️ ${_t('Charges maximales estimées')}</h2>${facts([['🦵', _t('Squat'), 'squat'], ['💪', _t('Développé couché'), 'bench'], ['🏋️', _t('Soulevé de terre'), 'deadlift']].map(([i, l, k]) => { const v = RC.currentMax(state, k); return [i, l, v ? h(v) + ' kg' : '—', 'sky']; }))}
        <p class="hint">${_t('Estimées à partir de tes séries des 6 dernières semaines (formule d\'Epley) et de l\'effort ressenti.')}</p></div>
      <div class="card"><h2>⏱️ ${_t('Tests physiques')}</h2>
        <div class="row"><select id="t-test">${RC.TESTS.map(t => opt(t.id, t.label + ' (' + t.unit + ')')).join('')}</select></div>
        <div class="row"><input id="t-val" type="number" step="0.01" inputmode="decimal" placeholder="${h(_t('Résultat'))}"><input id="t-date" type="date" value="${today}"></div>
        <p class="hint" id="t-proto">${h(RC.TESTS[0].protocol)}</p>
        <button class="btn secondary" data-action="add-test">${_t('Ajouter le résultat')}</button>
        <ul class="list">${tests || '<li class="muted">' + _t('Aucun test enregistré. Conseil : tests au début de la préparation, à la fin du bloc de force et avant la reprise des matchs.') + '</li>'}</ul></div>
      <div class="card"><h2>🕘 ${_t('Dernières séances')}</h2><ul class="list">${recent.map(l => `<li><span>${h(sessLabel(l.type))} ${feelIcon(l.feel)}<br><span class="small muted">${h(D.nice(l.date, { weekday: 'short', day: 'numeric', month: 'short' }))}${l.rpe ? _t(' · effort ') + l.rpe + '/10' : ''}${l.minutes ? ' · ' + l.minutes + ' min' : ''}${painTxt(l)}</span>${l.note ? `<br><span class="small">« ${h(l.note)} »</span>` : ''}</span><button class="btn small secondary" data-action="${isTeamLog(l.type) ? 'open-debrief' : 'open-session'}" data-date="${l.date}" data-type="${l.type}">${_t('Voir')}</button></li>`).join('') || '<li class="muted">' + _t('Aucune séance enregistrée.') + '</li>'}</ul></div>`;
  }

  // Bandeau : photo du sport du joueur (js/photos.js). Sans réseau ni cache : simple dégradé aux couleurs du club.
  function bannerPhoto() {
    const ph = RC.sportPhoto(P().sport);
    return `<div class="banner-bg"><img src="${h(ph.src)}" alt="${h(ph.alt)}" onerror="this.closest('.banner').querySelector('.credit').remove(); this.remove()"></div>
      <a class="credit" href="${h(ph.page)}" target="_blank" rel="noopener">${_t('Photo :')} ${h(ph.author)} / Unsplash</a>`;
  }

  /* ================= PROFIL ================= */
  function renderProfile() {
    const p = P();
    const sec = (title, step, body) => `<div class="card"><div class="row between"><h2>${title}</h2><button class="link" data-action="edit-step" data-step="${step}">${_t('Modifier')}</button></div>${body}</div>`;
    const sl = RC.sleepAdvice(p);
    const n = RC.nutritionAdvice(p, 'entrainement');
    return `<header class="top">${settingsButton()}<h1>${t('Profil')}</h1></header>
      ${sec(_t('Identité & mensurations'), 1, identityFacts())}
      ${sec(_t('Rugby'), 3, sportFacts())}
      ${sec(_t('Semaine type'), 7, weekFacts())}
      ${modeCard()}
      ${sec(_t('Calendrier'), 8, `<ul class="list">${p.matches.slice().sort((a, b) => a.date.localeCompare(b.date)).map(m => `<li class="${m.date < D.today() ? 'muted' : ''}"><span>${h(D.nice(m.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</span><span>${h(matchLabel(m))}</span></li>`).join('') || '<li class="muted">' + _t('Aucun match') + '</li>'}</ul>`)}
      ${teamCard()}
      ${sec(_t('Programme importé'), 'program', programSummary())}
      ${`<div class="card"><div class="row between"><h2>${_t('Blessures')}</h2><button class="link" data-action="tab" data-tab="health">${_t('Gérer dans Santé')}</button></div>`}${`<ul class="list">${p.injuries.map(i => `<li><span>${h(RC.injLabel(i))}<br><span class="small muted">${h(RC.STAGE[i.stage].label)} · ${_t('douleur')} ${h(i.pain)}/10${i.active === false ? _t(' · guérie') : ''}</span></span></li>`).join('') || '<li class="muted">' + _t('Aucune') + '</li>'}</ul></div>`}
      ${sec(_t('Sommeil'), 'recovery', `<ul class="tips">${sl.map(t => `<li>${h(t)}</li>`).join('')}</ul>`)}
      ${sec(_t('Alimentation'), 'recovery', facts([
        ['📋', _t('Bonnes habitudes'), h(n.score) + ' / ' + RC.NUTRI_Q.length, n.score >= RC.NUTRI_Q.length - 1 ? 'green' : n.score >= RC.NUTRI_Q.length / 2 ? 'gold' : 'red'],
        ['🍗', _t('Protéines'), h(n.protG[0] + '-' + n.protG[1]) + _t(' g / jour'), 'sky'],
      ]) + (n.items.length ? tipRows(n.items) : ''))}
      ${sec(_t('Expérience & charges'), 5, maxesFacts())}
      <div class="card"><h2>${_t('Bibliothèque d\'exercices')}</h2><button class="btn secondary" data-action="library">${_t('Ouvrir la bibliothèque')} (${RC.EXOS.length} ${_t('exercices')})</button></div>
      <div class="card small"><h2>${_t('Références')}</h2><ul class="tips">
        <li><a href="https://passport.world.rugby/conditioning-for-rugby/advanced-conditioning-for-rugby-pre-level-2/programme-management-and-player-monitoring/in-season-maintenance/" target="_blank" rel="noopener">${_t('World Rugby – maintien en saison')}</a></li>
        <li><a href="https://pubmed.ncbi.nlm.nih.gov/34637371/" target="_blank" rel="noopener">${_t('Ischio-jambiers en rugby à XV : revue systématique')}</a></li>
        <li><a href="https://www.orthopt.org/uploads/content_files/files/Rotator_Cuff_CPG.pdf" target="_blank" rel="noopener">${_t('Tendinopathie de la coiffe des rotateurs – recommandations cliniques (JOSPT)')}</a></li>
        <li><a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener">${t('Photos d’exercices : Free Exercise DB (domaine public)')}</a></li>
        </ul><p class="hint">${_t('Conseils de préparation physique uniquement. Ne remplace pas un avis médical.')}</p></div>`;
  }

  /* ================= PARAMÈTRES, AIDE, AVIS (js/settings.js) ================= */
  const settingsButton = () => `<button class="icon-btn" data-action="tab" data-tab="settings" aria-label="${h(t('Paramètres'))}" title="${h(t('Paramètres'))}">⚙️</button>`;
  function dataCard() {
    if (role() === 'coach') return '';
    return `<div class="card"><h2>💾 ${t('Données')}</h2><p class="hint">${CL.enabled && CL.user ? t('Tes données sont enregistrées dans ton compte et sur ce téléphone. Tu peux aussi exporter une copie.') : t('Les données restent sur ce téléphone. Exporte une sauvegarde régulièrement.')}</p>
        <div class="row"><button class="btn secondary" data-action="export">${t('Exporter')}</button><label class="btn secondary">${t('Importer')}<input type="file" accept="application/json" id="import" hidden></label></div>
        <button class="btn danger" data-action="reset">${t('Tout effacer')}</button></div>`;
  }
  function renderSettingsTab() {
    return RC.settings.render(ui.tab, { install: installCard(true), role: roleSwitchCard(), account: accountCard(), data: dataCard() });
  }
  RC.settings.init({
    h, CL, toast, toastAction, render, role: () => role(), ui: () => ui,
    go(tab) { ui.tab = tab; render(); window.scrollTo(0, 0); },
  });

  function renderLibrary() {
    const cats = [['all', _t('Tous')], ['puissance', _t('Puissance')], ['force_bas', _t('Force bas')], ['pousse', _t('Poussée')], ['tire', _t('Tirage')], ['prevention', _t('Prévention')], ['epaule', _t('Épaule')], ['cou', _t('Cou')], ['gainage', _t('Gainage')], ['vitesse', _t('Vitesse')], ['conditionnement', _t('Conditionnement')], ['reeducation', _t('Rééducation')], ['recuperation', _t('Récupération')]];
    const list = RC.EXOS.filter(e => ui.libCat === 'all' || e.cat === ui.libCat);
    const allow = RC.allowedLoads(P());
    return `<header class="top"><button class="link" data-action="tab" data-tab="profile">← ${_t('Profil')}</button><h1>${_t('Bibliothèque')}</h1></header>
      <div class="chips">${cats.map(([k, l]) => `<button class="chip ${ui.libCat === k ? 'on' : ''}" data-action="libcat" data-c="${k}">${l}</button>`).join('')}</div>
      ${list.map(e => {
        const blocked = Object.keys(e.load).some(k => e.load[k] > allow[k]);
        return `<details class="card lib-exo"><summary>${exoThumb(e)}<span><b>${h(e.name)}</b> ${blocked ? '<span class="badge red">' + _t('déconseillé actuellement') + '</span>' : ''}</span></summary>
          ${exoPhotos(e)}<p>${h(e.desc)}</p><ul>${e.cues.map(c => `<li>${h(c)}</li>`).join('')}</ul><p class="safety">🛡️ ${h(e.safety)}</p>
          ${e.video ? `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.video)}" target="_blank" rel="noopener">▶ ${_t('Vidéos de démonstration')}</a>` : ''}</details>`;
      }).join('')}`;
  }

  /* ================= RÔLE : JOUEUR OU PRÉPARATEUR PHYSIQUE ================= */
  const role = () => state.role || (state.onboarded ? 'player' : null);
  const canCloud = () => !!(CL.enabled && CL.user);

  function renderRolePick() {
    const coachOk = canCloud();
    return `<section class="rolepage">
      <h1 class="logo">${APP_NAME}</h1>
      <h2>${_t('Comment vas-tu utiliser l’app ?')}</h2>
      <button class="rolecard" data-action="set-role" data-role="player"><span class="ri">🏉</span><span><b>${_t('Je m’entraîne')}</b>
        <span class="small">${_t('Joueur ou joueuse : programme adapté à ton poste, ta saison et tes blessures. Tu peux rejoindre l’équipe de ton préparateur physique.')}</span></span></button>
      <button class="rolecard" data-action="set-role" data-role="coach" ${coachOk ? '' : 'disabled'}><span class="ri">📋</span><span><b>${_t('Je suis préparateur physique')}</b>
        <span class="small">${_t('Partage tes programmes et documents avec l’équipe, suis la progression des joueurs qui l’acceptent et donne-leur des conseils.')}</span></span></button>
      ${coachOk ? '' : '<p class="hint">' + _t('Le mode préparateur physique demande un compte (connexion).') + '</p>'}
      <p class="hint center">${_t('Tu pourras changer plus tard dans le Profil.')}</p>
      <p class="center"><button class="link" data-action="role-back">← ${_t('Retour')}</button></p></section>`;
  }

  function setRole(r) {
    state.role = r;
    if (r === 'coach') { state.coach = state.coach || { name: P().name || '', teamId: null }; coach.loaded = false; ui.tab = 'c-team'; }
    else { ui.tab = 'today'; if (!state.onboarded) ui.step = 1; }
    ui.pickRole = false;
    save(); render(); window.scrollTo(0, 0);
  }

  function roleSwitchCard() {
    const toCoach = role() !== 'coach';
    return `<div class="card"><h2>🔁 ${t('Rôle')}</h2><p class="small">${toCoach ? t('Tu es en mode <b>joueur</b>.') : t('Tu es en mode <b>préparateur physique</b>.')}</p>
      <button class="btn secondary" data-action="switch-role" data-role="${toCoach ? 'coach' : 'player'}" ${toCoach && !canCloud() ? 'disabled' : ''}>${toCoach ? '📋 ' + t('Passer en mode préparateur physique') : '🏉 ' + t('Passer en mode joueur (m’entraîner)')}</button>
      <p class="hint">${t('Tes données des deux modes sont gardées.')}</p></div>`;
  }

  /* ================= ÉQUIPE (CÔTÉ JOUEUR) ================= */
  const TEAM_CACHE = 'agon.teamCache'; // documents et conseils reçus, gardés pour une consultation hors ligne
  let teamCache = (function () { try { return JSON.parse(localStorage.getItem(TEAM_CACHE)) || { docs: [], notes: [] }; } catch (e) { return { docs: [], notes: [] }; } })();
  let teamLoading = false, lastTeamPull = 0;
  function storeTeamCache() { try { localStorage.setItem(TEAM_CACHE, JSON.stringify(teamCache)); } catch (e) { /* stockage plein */ } }
  const myTeamDocs = () => (state.team ? teamCache.docs.filter(d => d.team_id === state.team.id && RC.team.forPlayer(d, P())) : []);
  const myNotes = () => (state.team ? teamCache.notes.filter(n => n.team_id === state.team.id) : []);

  // Ne pas redessiner l'écran pendant une saisie.
  function softRender() {
    const a = document.activeElement;
    if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && app.contains(a)) return;
    if (['session', 'debrief', 'food', 'checkup', 'injury'].includes(ui.tab) || ui.editing) return;
    render();
  }

  async function refreshTeam() {
    if (!canCloud() || role() !== 'player' || teamLoading) return;
    teamLoading = true;
    try {
      const ms = await CL.team.myMemberships();
      lastTeamPull = Date.now();
      const m = ms.find(x => state.team && x.team_id === state.team.id) || ms[0];
      if (!m) {
        if (state.team) { state.team = null; save(); }
        teamCache = { docs: [], notes: [] }; storeTeamCache(); softRender(); return;
      }
      const t = m.teams || {};
      const was = state.team ? state.team.share : null;
      state.team = { id: m.team_id, name: t.name || _t('Équipe'), club: t.club || '', coachName: t.coach_name || '', share: !!m.share_progress };
      if (was !== state.team.share) state.teamSentSig = null;
      if (P().name && m.display_name !== P().name) CL.team.updateMembership(m.team_id, { display_name: P().name }).catch(() => {});
      const [docs, notes] = await Promise.all([CL.team.docs(m.team_id), CL.team.myNotes()]);
      teamCache = { docs, notes, at: new Date().toISOString() }; storeTeamCache();
      updateFollowedProgram();
      save(); softRender();
    } catch (e) { /* hors ligne : on garde les données en cache */ }
    finally { teamLoading = false; }
  }

  async function pushProgress() {
    if (role() !== 'player' || !state.onboarded || !state.team || !state.team.share) return;
    const s = RC.team.summary(state), sg = RC.team.sig(s);
    if (sg === state.teamSentSig) return;
    try { await CL.team.pushProgress(state.team.id, s); state.teamSentSig = sg; }
    catch (e) { if (!e.offline && e.status >= 400 && e.status < 500) refreshTeam(); } // plus membre, ou accord retiré ailleurs
  }

  async function joinTeam() {
    const inp = document.getElementById('team-code');
    const code = (inp && inp.value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) return toast(_t('Le code d’équipe a 6 caractères.'));
    if (state.team && !confirm(_t('Quitter « ') + state.team.name + _t(' » pour rejoindre la nouvelle équipe ?'))) return;
    try {
      if (state.team) await CL.team.leave(state.team.id);
      const t = await CL.team.join(code, P().name || '');
      state.team = { id: t.id, name: t.name, club: t.club || '', coachName: t.coach_name || '', share: false };
      state.teamSentSig = null; save();
      toast(_t('Bienvenue dans l’équipe ') + t.name + ' ✓');
      await refreshTeam();
    } catch (e) { toast(CL.message(e)); }
    render();
  }

  async function leaveTeam() {
    if (!state.team || !confirm(_t('Quitter l’équipe « ') + state.team.name + _t(' » ? Ton préparateur ne verra plus ton suivi. Le programme d’équipe que tu suis est gardé.'))) return;
    try { await CL.team.leave(state.team.id); } catch (e) { return toast(CL.message(e)); }
    state.team = null; state.teamSentSig = null; teamCache = { docs: [], notes: [] }; storeTeamCache();
    save(); render(); toast(_t('Tu as quitté l’équipe.'));
  }

  async function setTeamShare(on) {
    if (!state.team) return;
    try {
      await CL.team.updateMembership(state.team.id, { share_progress: on, share_at: on ? new Date().toISOString() : null });
      state.team.share = on; state.teamSentSig = null; save();
      if (on) { await pushProgress(); toast(_t('Ton préparateur peut voir ta progression ✓')); }
      else toast(_t('Suivi arrêté : ton préparateur ne voit plus ta progression.'));
    } catch (e) { toast(CL.message(e)); }
    render();
  }

  // Suivre un programme partagé par le préparateur : il remplace le programme importé (gardé de côté).
  function followProgram(doc) {
    const p = P(), pr = p.program;
    const r = RC.parseProgram(doc.body || '', doc.program_kind || 'text');
    if (!r.sessions.length) return toast(_t('Ce programme ne contient pas de séance lisible. Préviens ton préparateur.'));
    if (!(pr.source && pr.source.docId) && pr.has && pr.sessions.length) {
      if (!confirm(_t('Tu suis déjà ton propre programme. Le remplacer par celui de ton préparateur ? (Ton programme est gardé : tu pourras y revenir.)'))) return;
      p.programBackup = JSON.parse(JSON.stringify(pr));
    }
    p.program = Object.assign({}, pr, {
      has: true, active: true, text: doc.body, kind: doc.program_kind || 'text', sessions: r.sessions, weeks: r.weeks,
      startDate: doc.start_date || D.today(), source: { teamId: doc.team_id, docId: doc.id, title: doc.title, updatedAt: doc.updated_at },
    });
    save(); render(); toast(_t('Programme suivi ✓ L’app l’adapte à ton poste, tes blessures et tes matchs.'));
  }

  function unfollowProgram() {
    const p = P();
    if (!confirm(_t('Arrêter de suivre le programme de ton préparateur ?'))) return;
    if (p.programBackup) { p.program = p.programBackup; delete p.programBackup; }
    else p.program = Object.assign({}, p.program, { has: false, active: false, sessions: [], text: '', source: null });
    save(); render(); toast(p.program.active ? _t('Retour à ton programme.') : _t('Retour au programme créé par l’app.'));
  }

  // Le préparateur a modifié le programme suivi : mise à jour automatique.
  function updateFollowedProgram() {
    const pr = P().program, src = pr && pr.source;
    if (!src || !src.docId) return;
    const doc = teamCache.docs.find(d => d.id === src.docId);
    if (!doc || doc.kind !== 'program' || String(doc.updated_at) <= String(src.updatedAt)) return;
    const r = RC.parseProgram(doc.body || '', doc.program_kind || 'text');
    if (!r.sessions.length) return;
    Object.assign(pr, { text: doc.body, kind: doc.program_kind || 'text', sessions: r.sessions, weeks: r.weeks, startDate: doc.start_date || pr.startDate });
    pr.source = Object.assign({}, src, { title: doc.title, updatedAt: doc.updated_at });
    ui.flash = (ui.flash || []).concat([_t('📋 Ton préparateur a mis à jour le programme « ') + h(doc.title) + _t(' ». Tes séances sont recalculées.')]);
  }

  async function openTeamFile(path, name) {
    const w = window.open('', '_blank'); // ouvert tout de suite (sinon bloqué par le téléphone)
    try {
      const blob = await CL.team.fileBlob(path);
      const url = URL.createObjectURL(blob);
      if (w) w.location = url;
      else { const a = document.createElement('a'); a.href = url; a.download = name || 'document'; a.click(); }
    } catch (e) { if (w) w.close(); toast(CL.message(e)); }
  }

  async function markNotesRead() {
    const ids = myNotes().filter(n => !n.read_at).map(n => n.id);
    if (!ids.length) return;
    try { await CL.team.markRead(ids); } catch (e) { return toast(CL.message(e)); }
    const now = new Date().toISOString();
    teamCache.notes.forEach(n => { if (ids.includes(n.id)) n.read_at = now; });
    storeTeamCache(); render();
  }

  const fmtDateTime = iso => new Date(iso).toLocaleDateString(RC.i18n.locale(), { day: 'numeric', month: 'short' }) + _t(' à ') + new Date(iso).toLocaleTimeString(RC.i18n.locale(), { hour: '2-digit', minute: '2-digit' });
  const audienceLabel = a => ({ all: _t('Toute l’équipe'), avants: _t('Avants'), 'trois-quarts': _t('Trois-quarts') }[a] || _t('Toute l’équipe'));

  function teamJoinForm() {
    return `<label>${_t('Code de l’équipe (6 caractères)')}<input id="team-code" autocapitalize="characters" autocomplete="off" maxlength="8" placeholder="${h(_t('ex. K7RM2P'))}" style="text-transform:uppercase;letter-spacing:.15em"></label>
      <button class="btn" data-action="team-join">${_t('Rejoindre l’équipe')}</button>
      <p class="hint">${_t('Ton préparateur physique te donne ce code. En rejoignant, il voit ton prénom dans la liste de l’équipe. Il ne voit ta progression que si tu l’acceptes.')}</p>`;
  }

  function teamShareBlock() {
    return `<label class="inline check-line"><input type="checkbox" id="team-share" ${chk(state.team.share)}><span>${_t('Mon préparateur physique peut voir ma progression et me donner des conseils')}</span></label>
      <details class="hint"><summary>${_t('Ce qu’il voit')}</summary><p><b>${_t('Partagé')}</b> : ${_t('prénom, postes, niveau, âge, poids ; forme du jour (score) ; séances des 6 dernières semaines (type, effort, durée, ressenti, douleur maximale et zone) ; en mode exigeant, séances reportées, annulées (avec la raison) ou remplacées ; charge d’entraînement ; assiduité ; charges maximales estimées ; tests ; blessures et zones ménagées (zone, stade, douleur) ; programme suivi ; prochain match.')}</p>
        <p><b>${_t('Jamais partagé')}</b> : ${_t('e-mail, commentaires, repas, suivi du cycle, grossesse, détail du sommeil, fichiers joints.')}</p>
        <p>${_t('Tu peux décocher à tout moment : le suivi partagé est effacé tout de suite.')}</p></details>`;
  }

  function teamCard() {
    if (!canCloud()) return '';
    if (!state.team) return `<div class="card"><h2>👥 ${_t('Mon équipe')}</h2><p class="small">${_t('Ton club utilise')} ${APP_NAME} ${_t('? Rejoins l’équipe de ton préparateur physique : ses programmes s’intègrent à tes séances.')}</p>${teamJoinForm()}</div>`;
    const t = state.team;
    return `<div class="card"><h2>👥 ${_t('Mon équipe')}</h2><p><b>${h(t.name)}</b>${t.club ? ' · ' + h(t.club) : ''}${t.coachName ? `<br><span class="small muted">${_t('Préparateur physique :')} ${h(t.coachName)}</span>` : ''}</p>
      ${teamShareBlock()}
      <div class="row"><button class="btn secondary" data-action="tab" data-tab="team">${_t('Documents et conseils')}</button><button class="btn danger" data-action="team-leave">${_t('Quitter l’équipe')}</button></div></div>`;
  }

  // Écran « Aujourd'hui » : conseils non lus et programme d'équipe à suivre.
  function teamTodayCards() {
    if (!state.team) return '';
    let out = '';
    const unread = myNotes().filter(n => !n.read_at);
    if (unread.length) out += `<div class="card coachnote"><h2>💬 ${h(state.team.coachName || _t('Ton préparateur'))} ${_t('t’a écrit')}</h2>
      ${unread.slice(0, 3).map(n => `<div class="note"><p>${h(n.body).replace(/\n/g, '<br>')}</p><p class="small muted">${h(fmtDateTime(n.created_at))}</p></div>`).join('')}
      <div class="row"><button class="btn small" data-action="notes-read">${_t('Lu ✓')}</button><button class="btn small secondary" data-action="tab" data-tab="team">${_t('Tout voir')}</button></div></div>`;
    const src = P().program.source;
    const prog = myTeamDocs().find(d => d.kind === 'program' && !(src && src.docId === d.id) && !(state.dismissedDocs || []).includes(d.id));
    if (prog) out += `<div class="card info"><h2>📋 ${_t('Nouveau programme de ton préparateur')}</h2><p><b>${h(prog.title)}</b> · ${h(audienceLabel(prog.audience))}</p>
      <p class="small">${_t('L’app le suit et l’adapte à toi : charges en % converties avec tes maxima, exercices remplacés si une blessure l’impose, alertes avant les matchs.')}</p>
      <div class="row"><button class="btn small" data-action="doc-follow" data-id="${prog.id}">${_t('Suivre ce programme')}</button><button class="btn small secondary" data-action="doc-dismiss" data-id="${prog.id}">${_t('Plus tard')}</button></div></div>`;
    return out;
  }

  function renderTeam() {
    if (!state.team) return `${progTabs()}<header class="top"><h1>${_t('Équipe')}</h1></header>${teamCard()}`;
    const t = state.team, src = P().program.source;
    const docs = myTeamDocs(), notes = myNotes();
    const docItem = d => {
      const following = src && src.docId === d.id;
      const open = ui.open['doc' + d.id];
      let preview = '';
      if (open && d.kind === 'program') {
        const r = RC.parseProgram(d.body || '', d.program_kind || 'text');
        preview = `<ul class="tips">${r.sessions.map(s => `<li>${s.week ? _t('S') + s.week + ' · ' : ''}${s.dow !== null && s.dow !== undefined ? RC.DAYS[s.dow] : _t('Jour libre')} – ${h(s.title)} (${s.items.length} ${_t('exercices')})</li>`).join('')}</ul>`;
      } else if (open && d.body) preview = `<p class="doc-body">${h(d.body).replace(/\n/g, '<br>')}</p>`;
      return `<li class="col"><div class="row between"><span><b>${d.kind === 'program' ? '📋' : '📄'} ${h(d.title)}</b>${following ? ' <span class="badge">' + _t('suivi') + '</span>' : ''}<br>
          <span class="small muted">${d.kind === 'program' ? _t('Programme') : _t('Document')} · ${h(audienceLabel(d.audience))} · ${h(D.nice(String(d.updated_at).slice(0, 10), { day: 'numeric', month: 'short' }))}</span></span></div>
        ${preview}
        <div class="row">${d.body ? `<button class="btn small secondary" data-action="doc-toggle" data-id="${d.id}">${open ? _t('Masquer') : d.kind === 'program' ? _t('Voir les séances') : _t('Lire')}</button>` : ''}
          ${d.file_path ? `<button class="btn small secondary" data-action="doc-file" data-path="${h(d.file_path)}" data-name="${h(d.file_name || '')}">📎 ${h(d.file_name || _t('Fichier'))}</button>` : ''}
          ${d.kind === 'program' ? (following ? '<button class="btn small danger" data-action="doc-unfollow">' + _t('Ne plus suivre') + '</button>' : `<button class="btn small" data-action="doc-follow" data-id="${d.id}">${_t('Suivre')}</button>`) : ''}</div></li>`;
    };
    return `${progTabs()}<header class="top"><h1>${h(t.name)}</h1><p class="muted small">${t.club ? h(t.club) + ' · ' : ''}${t.coachName ? _t('Préparateur : ') + h(t.coachName) : _t('Équipe')}</p></header>
      <div class="card"><h2>💬 ${_t('Conseils de ton préparateur')}</h2>
        ${t.share ? '' : '<p class="small muted">' + _t('Pour recevoir des conseils personnels, autorise ton préparateur à voir ta progression (Profil → Mon équipe).') + '</p>'}
        <ul class="list">${notes.map(n => `<li class="col ${n.read_at ? '' : 'unread'}"><p>${h(n.body).replace(/\n/g, '<br>')}</p><span class="small muted">${h(fmtDateTime(n.created_at))}</span></li>`).join('') || '<li class="muted">' + _t('Aucun conseil pour le moment.') + '</li>'}</ul>
        ${notes.some(n => !n.read_at) ? '<button class="btn small secondary" data-action="notes-read">' + _t('Tout marquer comme lu') + '</button>' : ''}</div>
      <div class="card"><h2>📚 ${_t('Documents de l’équipe')}</h2>
        <ul class="list">${docs.map(docItem).join('') || '<li class="muted">' + _t('Aucun document partagé pour le moment.') + '</li>'}</ul>
        <p class="hint">${_t('Un programme suivi remplace le programme créé par l’app. Il reste adapté à toi : charges en % calculées avec tes maxima, exercices déconseillés remplacés selon tes blessures, alertes la veille et le lendemain des matchs, compléments (ischios, cou) ajoutés s’ils manquent.')}</p>
        <button class="btn small secondary" data-action="team-refresh">↻ ${_t('Actualiser')}</button></div>
      ${teamCard()}`;
  }

  /* ================= PRÉPARATEUR PHYSIQUE ================= */
  const coach = { loaded: false, loading: false, teams: [], members: [], progress: {}, docs: [], notes: {}, error: '' };
  const curTeam = () => coach.teams.find(t => t.id === (state.coach || {}).teamId) || coach.teams[0] || null;

  async function loadCoach() {
    if (!canCloud() || coach.loading) return;
    coach.loading = true; coach.error = '';
    try {
      coach.teams = await CL.team.myTeams();
      const t = curTeam();
      if (t) {
        if (state.coach.teamId !== t.id) { state.coach.teamId = t.id; save(); }
        const [members, progress, docs] = await Promise.all([CL.team.members(t.id), CL.team.progress(t.id), CL.team.docs(t.id)]);
        coach.members = members; coach.docs = docs;
        coach.progress = Object.fromEntries(progress.map(p => [p.user_id, p]));
      } else { coach.members = []; coach.docs = []; coach.progress = {}; }
      coach.loaded = true;
    } catch (e) { coach.error = CL.message(e); coach.loaded = true; }
    finally { coach.loading = false; }
    softRender();
  }

  function renderCoachSetup() {
    const c = state.coach || {};
    return `<div class="wizard"><h1>${_t('Ton équipe')}</h1>
      <p class="small">${_t('Crée l’équipe que tu prépares. Tu recevras un code à donner aux joueurs : ils le saisissent dans l’app pour rejoindre l’équipe.')}</p>
      <label>${_t('Ton prénom et nom')} <span class="small muted">(${_t('vu par les joueurs')})</span><input id="c-name" value="${h(c.name || '')}" autocomplete="name"></label>
      <label>${_t('Club')}<input id="c-club" value="${h(c.club || '')}" placeholder="${h(_t('ex. Rugby Club de Lausanne'))}"></label>
      <label>${_t('Équipe')}<input id="c-team" placeholder="${h(_t('ex. Seniors, U18, Féminines'))}"></label>
      <button class="btn big" data-action="c-create">${_t('Créer l’équipe')}</button>
      ${coach.error ? `<div class="card warn small">${h(coach.error)}</div>` : ''}
      <p class="center"><button class="link" data-action="switch-role" data-role="player">← ${_t('Je préfère m’entraîner (mode joueur)')}</button></p></div>`;
  }

  async function createTeam(fromProfile) {
    const v = id => ((document.getElementById(id) || {}).value || '').trim();
    const name = v('c-team'); if (!name) return toast(_t('Donne un nom à l’équipe.'));
    if (!fromProfile) { state.coach.name = v('c-name'); state.coach.club = v('c-club'); if (!state.coach.name) return toast(_t('Indique ton nom.')); }
    try {
      const t = await CL.team.createTeam(name, fromProfile ? v('c-club') || state.coach.club : state.coach.club, state.coach.name);
      state.coach.teamId = t.id; save();
      coach.loaded = false; ui.tab = 'c-team'; await loadCoach();
      toast(_t('Équipe créée ✓ Partage le code avec les joueurs.'));
    } catch (e) { toast(CL.message(e)); }
  }

  function shareCode(t) {
    const url = location.origin + location.pathname;
    const text = `${_t('Rejoins l’équipe «')} ${t.name} »${t.club ? ' (' + t.club + ')' : ''} ${_t('sur')} ${APP_NAME}, l’app de préparation physique.\n1. Ouvre ${url}\n2. Crée ton compte, choisis « Je m’entraîne »\n3. Code de l’équipe : ${t.code}`;
    if (navigator.share) navigator.share({ title: APP_NAME + ' – ' + t.name, text }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast(_t('Message copié : colle-le dans le groupe de l’équipe')), () => prompt(_t('Copie ce message :'), text));
    else prompt(_t('Copie ce message :'), text);
  }

  // Le préparateur peut aussi jouer dans sa propre équipe.
  const isMe = m => !!(CL.user && m.user_id === CL.user.id);
  function coachPlaysCard(t) {
    if (coach.members.some(isMe)) return `<div class="card info small"><p>🏉 ${_t('Tu fais aussi partie des joueurs de cette équipe. Passe en mode joueur (Profil → Rôle) pour t’entraîner avec elle.')}</p></div>`;
    return `<div class="card"><h2>🏉 ${_t('Tu joues aussi ?')}</h2><p class="small">${_t('Rejoins ton équipe comme joueur : tu reçois tes propres programmes et tu suis tes séances, comme les autres. Tu pourras passer d’un mode à l’autre dans Profil → Rôle.')}</p>
      <button class="btn secondary" data-action="c-join-self" data-id="${t.id}">${_t('Rejoindre «')} ${h(t.name)} ${_t('» comme joueur')}</button></div>`;
  }

  async function joinOwnTeam(id) {
    const t = coach.teams.find(x => x.id === id); if (!t) return;
    if (state.team && state.team.id !== t.id && !confirm(_t('En mode joueur, tu fais partie de « ') + state.team.name + _t(' ». La quitter pour rejoindre « ') + t.name + ' » ?')) return;
    try {
      if (state.team && state.team.id !== t.id) await CL.team.leave(state.team.id);
      const j = await CL.team.join(t.code, P().name || (state.coach || {}).name || '');
      state.team = { id: j.id, name: j.name, club: j.club || '', coachName: j.coach_name || '', share: false };
      state.teamSentSig = null; save();
      toast(_t('Tu fais aussi partie de ') + t.name + _t(' comme joueur ✓'));
      if (confirm(_t('Passer maintenant en mode joueur pour t’entraîner ? (Tu pourras revenir en mode préparateur dans Profil → Rôle.)'))) { setRole('player'); refreshTeam(); return; }
      coach.loaded = false; await loadCoach();
    } catch (e) { toast(CL.message(e)); }
    render();
  }

  const levelRank = { red: 0, warn: 1, gray: 2 };
  function playerRow(m) {
    const pr = coach.progress[m.user_id];
    const s = pr && pr.summary;
    const me = isMe(m) ? ' <span class="tag ok">' + _t('toi') + '</span>' : '';
    if (!m.share_progress || !s) return `<li class="player muted"><span><b>${h(m.display_name || _t('Joueur'))}</b>${me}<br><span class="small">${m.share_progress ? _t('Suivi partagé : en attente de la première synchronisation') : _t('N’a pas partagé son suivi')}</span></span>
      <button class="icon" data-action="c-remove" data-id="${m.user_id}" aria-label="${h(_t('Retirer de l’équipe'))}">✕</button></li>`;
    const al = RC.team.alerts(s).sort((a, b) => levelRank[a.level] - levelRank[b.level]);
    const last = (s.readiness || []).slice(-1)[0];
    const pos = (s.positions || []).map(x => RC.POSITION[x] ? RC.POSITION[x].label.replace(/\s*\(.*\)/, '') : x).join(' / ');
    return `<li class="player" data-action="c-player" data-id="${m.user_id}"><span class="pscore ${last && D.diff(D.today(), last.date) <= 1 ? last.level : ''}">${last && D.diff(D.today(), last.date) <= 1 ? last.score : '–'}</span>
      <span class="pmain"><b>${h(m.display_name || s.name || _t('Joueur'))}</b>${me} <span class="small muted">${h(pos)}</span><br>
        ${al.length ? al.slice(0, 3).map(a => `<span class="tag ${a.level}">${h(a.text)}</span>`).join('') : '<span class="tag ok">RAS</span>'}</span><span class="muted">›</span></li>`;
  }

  function renderCoachTeam() {
    if (!coach.loaded) { loadCoach(); return '<header class="top"><h1>' + _t('Équipe') + '</h1></header><p class="muted">' + _t('Chargement…') + '</p>'; }
    if (coach.error && !coach.teams.length) return `<header class="top"><h1>${_t('Équipe')}</h1></header><div class="card warn">${h(coach.error)}</div><button class="btn secondary" data-action="c-reload">${_t('Réessayer')}</button>`;
    const t = curTeam();
    if (!t) return renderCoachSetup();
    const sharing = coach.members.filter(m => m.share_progress && coach.progress[m.user_id]);
    const sorted = coach.members.slice().sort((a, b) => {
      const sa = coach.progress[a.user_id], sb = coach.progress[b.user_id];
      const ra = sa && a.share_progress ? Math.min(3, ...RC.team.alerts(sa.summary).map(x => levelRank[x.level])) : 9;
      const rb = sb && b.share_progress ? Math.min(3, ...RC.team.alerts(sb.summary).map(x => levelRank[x.level])) : 9;
      return ra - rb || String(a.display_name).localeCompare(String(b.display_name));
    });
    const reds = sharing.filter(m => RC.team.alerts(coach.progress[m.user_id].summary).some(a => a.level === 'red')).length;
    return `<header class="top"><h1>${h(t.name)}</h1><p class="muted small">${t.club ? h(t.club) + ' · ' : ''}${coach.members.length} ${_t('joueur(s)')} · ${sharing.length} ${_t('partagent leur suivi')}</p>
        ${coach.teams.length > 1 ? `<div class="chips">${coach.teams.map(x => `<button class="chip ${x.id === t.id ? 'on' : ''}" data-action="c-team-pick" data-id="${x.id}">${h(x.name)}</button>`).join('')}</div>` : ''}</header>
      ${coach.error ? `<div class="card warn small">${h(coach.error)}</div>` : ''}
      <div class="card code-card"><p class="small muted">${_t('Code de l’équipe')}</p><div class="code">${h(t.code)}</div>
        <button class="btn" data-action="c-share-code">📤 ${_t('Inviter les joueurs')}</button>
        <p class="hint">${_t('Les joueurs créent un compte, choisissent « Je m’entraîne » et saisissent ce code (Profil → Mon équipe).')}</p></div>
      ${coachPlaysCard(t)}
      ${reds ? `<div class="card warn"><b>${reds} ${_t('joueur(s) à surveiller')}</b> : ${_t('forme basse, charge en pic, douleur ou blessure.')}</div>` : ''}
      <div class="card"><div class="row between"><h2>${_t('Joueurs')}</h2><button class="link" data-action="c-reload">↻ ${_t('Actualiser')}</button></div>
        <ul class="list players">${sorted.map(playerRow).join('') || '<li class="muted">' + _t('Aucun joueur pour le moment. Partage le code de l’équipe.') + '</li>'}</ul>
        <p class="hint">${_t('Score = forme du jour (0-100) noté le matin par le joueur. Tu vois le détail seulement pour les joueurs qui l’ont accepté.')}</p></div>`;
  }

  async function openCoachPlayer(userId) {
    ui.cPlayer = userId; ui.tab = 'c-player'; render(); window.scrollTo(0, 0);
    const t = curTeam(); if (!t) return;
    try { coach.notes[userId] = await CL.team.notesFor(t.id, userId); } catch (e) { coach.notes[userId] = coach.notes[userId] || []; }
    if (ui.tab === 'c-player') softRender();
  }

  function renderCoachPlayer() {
    const m = coach.members.find(x => x.user_id === ui.cPlayer);
    const pr = m && coach.progress[m.user_id];
    const back = '<button class="link" data-action="tab" data-tab="c-team">← ' + _t('Équipe') + '</button>';
    if (!m) return `<header class="top">${back}</header><p class="muted">${_t('Joueur introuvable.')}</p>`;
    if (!m.share_progress || !pr) return `<header class="top">${back}<h1>${h(m.display_name)}</h1></header><div class="card info">${_t('Ce joueur n’a pas (encore) partagé son suivi.')}</div>`;
    const s = pr.summary, today = D.today();
    const al = RC.team.alerts(s);
    const pos = (s.positions || []).map(x => RC.POSITION[x] ? RC.POSITION[x].label : x).join(' / ');
    const lvl = (RC.LEVELS.find(l => l.id === s.level) || {}).label || '';
    // Forme sur 28 jours
    const byDate = Object.fromEntries((s.readiness || []).map(r => [r.date, r]));
    const bars = [];
    for (let k = 27; k >= 0; k--) { const d = D.add(today, -k), r = byDate[d]; bars.push(`<div class="bar" title="${d}"><div class="${r ? r.level : ''}" style="height:${r ? r.score : 0}%"></div><span>${k % 7 === 0 ? D.parse(d).getDate() : ''}</span></div>`); }
    const L = s.load || {}, weeks = L.weeks || [];
    const maxW = Math.max(1, ...weeks.map(w => w.load));
    const ltxt = L.ratio == null ? _t('Rapport charge récente / habituelle disponible après 3 semaines de bilans.') : `${_t('Charge des 7 derniers jours :')} ${Number(L.ratio).toFixed(2).replace('.', ',')} ${_t('× la charge habituelle')} (${{ pic: _t('hausse trop rapide'), hausse: _t('hausse marquée'), baisse: _t('en baisse'), ok: _t('progression maîtrisée') }[L.level] || ''}).`;
    const tests = RC.TESTS.map(t => {
      const hist = (s.tests || []).filter(x => x.test === t.id);
      if (!hist.length) return '';
      const last = hist[hist.length - 1];
      const first = hist[0];
      const delta = hist.length > 1 ? last.value - first.value : null;
      const good = delta == null || t.better === 'none' ? '' : (t.better === 'low' ? delta < 0 : delta > 0) ? 'up' : delta === 0 ? '' : 'down';
      return `<li><span><b>${h(t.label)}</b><br><span class="small muted">${h(last.value)} ${h(t.unit)} (${h(D.nice(last.date, { day: 'numeric', month: 'short' }))})${delta != null ? ` · <span class="trend ${good}">${delta > 0 ? '+' : ''}${Math.round(delta * 100) / 100} ${h(t.unit)} ${_t('depuis le')} ${h(D.nice(first.date, { day: 'numeric', month: 'short' }))}</span>` : ''}</span></span>${sparkline(hist.map(x => x.value))}</li>`;
    }).join('');
    const feelIcon = f => (FEELS.find(x => x[0] === Number(f)) || [])[1] || '';
    const notes = coach.notes[m.user_id];
    const mx = s.maxes || {};
    return `<header class="top">${back}<h1>${h(m.display_name || s.name)}</h1>
        <p class="muted small">${h(pos)}${lvl ? ' · ' + h(lvl) : ''}${s.age ? ' · ' + h(s.age) + ' ans' : ''}${s.weight ? ' · ' + h(s.weight) + ' kg' : ''}</p>
        <p class="small muted">${_t('Mis à jour')} ${h(fmtDateTime(pr.updated_at))}${s.phase && RC.PHASES[s.phase] ? _t(' · phase : ') + h(RC.PHASES[s.phase].label) : ''}${s.nextMatch ? _t(' · prochain match : ') + h(D.nice(s.nextMatch.date, { day: 'numeric', month: 'short' })) : ''}</p></header>
      ${al.length ? `<div class="card ${al.some(a => a.level === 'red') ? 'warn' : 'info'}">${al.map(a => `<p><span class="tag ${a.level}">${h(a.text)}</span></p>`).join('')}</div>` : '<div class="card info small">' + _t('Rien à signaler.') + '</div>'}
      <div class="card"><h2>💬 ${_t('Conseils')}</h2>
        <textarea id="c-note" rows="3" placeholder="${h(_t('Ex. : bonne progression au squat. Cette semaine, garde 1 série en moins le jeudi et soigne ton sommeil.'))}"></textarea>
        <button class="btn" data-action="c-send-note">${_t('Envoyer au joueur')}</button>
        <ul class="list">${notes ? notes.map(n => `<li class="col"><p>${h(n.body).replace(/\n/g, '<br>')}</p><div class="row between"><span class="small muted">${h(fmtDateTime(n.created_at))} · ${n.read_at ? _t('lu ✓') : _t('non lu')}</span><button class="link small" data-action="c-del-note" data-id="${n.id}">${_t('Supprimer')}</button></div></li>`).join('') || '<li class="muted">' + _t('Aucun conseil envoyé.') + '</li>' : '<li class="muted">' + _t('Chargement…') + '</li>'}</ul></div>
      <div class="card"><h2>${_t('Forme (28 jours)')}</h2><div class="bars">${bars.join('')}</div></div>
      <div class="card"><h2>${_t('Charge d’entraînement')}</h2><div class="bars wk">${weeks.map(w => `<div class="bar"><div class="${L.level === 'pic' && w === weeks[weeks.length - 1] ? 'bas' : 'ok'}" style="height:${Math.round(100 * w.load / maxW)}%"></div><span>${w.load}</span></div>`).join('')}</div><p class="small">${h(ltxt)}</p></div>
      <div class="card"><h2>${_t('Assiduité (séances perso)')}</h2><div class="adh">${(s.adherence || []).map(w => `<div><b>${w.done}/${w.planned}</b><span class="small muted">${_t('sem. du')} ${D.parse(w.mon).getDate()}/${D.parse(w.mon).getMonth() + 1}</span></div>`).join('') || '<p class="muted small">' + _t('Pas encore de semaine complète.') + '</p>'}</div>
        <p class="small">${s.program ? (s.program.team ? _t('📋 Suit ton programme « ') + h(s.program.title) + ' »' : _t('📋 Suit son propre programme')) : _t('⚙️ Suit le programme créé par l’app')}</p></div>
      ${s.changes && s.changes.length ? `<div class="card"><h2>${_t('Séances modifiées')} <span class="badge">${_t('mode exigeant')}</span></h2><ul class="list">${s.changes.map(c => `<li><span><b>${h(c.label)}</b><br><span class="small muted">${h(D.nice(c.date, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${c.act === 'move' ? _t('reportée au ') + h(D.nice(c.to, { weekday: 'short', day: 'numeric' })) : c.act === 'cancel' ? 'annulée' + (c.reason ? ' (' + h(reasonTxt(c.reason)) + ')' : '') : _t('remplacée par ') + h(c.by || _t('une séance libre'))}</span></span></li>`).join('')}</ul></div>` : ''}
      <div class="card"><h2>${_t('Blessures et douleurs')}</h2><ul class="list">${(s.injuries || []).map(i => `<li><span>${h(i.label)}<br><span class="small muted">${h((RC.STAGE[i.stage] || {}).label || i.stage)} · ${_t('douleur')} ${h(i.pain)}/10${i.temp && i.until ? _t(' · ménagée jusqu’au ') + h(D.nice(i.until, { day: 'numeric', month: 'short' })) : ''}</span></span></li>`).join('') || '<li class="muted">' + _t('Aucune') + '</li>'}</ul></div>
      <div class="card"><h2>${_t('Charges maximales estimées')}</h2><ul class="list"><li><span>${_t('Squat')}</span><b>${h(mx.squat || '—')} kg</b></li><li><span>${_t('Développé couché')}</span><b>${h(mx.bench || '—')} kg</b></li><li><span>${_t('Soulevé de terre')}</span><b>${h(mx.deadlift || '—')} kg</b></li><li><span>${_t('Tractions')}</span><b>${h(mx.pullups || '—')}</b></li></ul></div>
      <div class="card"><h2>⏱️ ${_t('Tests physiques')}</h2><ul class="list">${tests || '<li class="muted">' + _t('Aucun test enregistré.') + '</li>'}</ul></div>
      <div class="card"><h2>${_t('Séances (6 semaines)')}</h2><ul class="list">${(s.sessions || []).slice(0, 30).map(x => `<li><span>${h(x.label)} ${feelIcon(x.feel)}<br><span class="small muted">${h(D.nice(x.date, { weekday: 'short', day: 'numeric', month: 'short' }))}${x.rpe ? _t(' · effort ') + x.rpe + '/10' : ''}${x.minutes ? ' · ' + x.minutes + ' min' : ''}${x.part === 'absent' ? _t(' · absent') : ''}${x.total ? ' · ' + x.done + '/' + x.total + ' exercices' : ''}${x.maxPain >= 4 ? ' · <span class="trend down">' + _t('douleur') + ' ' + x.maxPain + '/10' + (x.painZones && x.painZones.length ? ' (' + h(x.painZones.join(', ')) + ')' : '') + '</span>' : ''}</span></span></li>`).join('') || '<li class="muted">' + _t('Aucune séance.') + '</li>'}</ul></div>
      <button class="btn danger" data-action="c-remove" data-id="${m.user_id}">${_t('Retirer de l’équipe')}</button>`;
  }

  async function sendNote() {
    const ta = document.getElementById('c-note'); const body = (ta && ta.value || '').trim();
    if (!body) return toast(_t('Écris ton conseil.'));
    const t = curTeam();
    try {
      const n = await CL.team.addNote(t.id, ui.cPlayer, body);
      coach.notes[ui.cPlayer] = [n].concat(coach.notes[ui.cPlayer] || []);
      ta.value = ''; toast(_t('Conseil envoyé ✓')); render();
    } catch (e) { toast(CL.message(e)); }
  }

  /* ----- Documents du préparateur ----- */
  function renderCoachDocs() {
    if (!coach.loaded) { loadCoach(); return '<header class="top"><h1>' + _t('Documents') + '</h1></header><p class="muted">' + _t('Chargement…') + '</p>'; }
    const t = curTeam();
    if (!t) return renderCoachSetup();
    const followers = id => coach.members.filter(m => { const p = coach.progress[m.user_id]; return m.share_progress && p && p.summary.program && p.summary.program.docId === id; }).length;
    return `<header class="top"><h1>${_t('Documents')}</h1><p class="muted small">${_t('Partagés avec')} ${h(t.name)}</p></header>
      <button class="btn big" data-action="c-doc-new" data-kind="program">+ ${_t('Programme d’entraînement')}</button>
      <button class="btn secondary" data-action="c-doc-new" data-kind="doc" style="width:100%">+ ${_t('Document à consulter (PDF, photo, consignes)')}</button>
      <div class="card"><ul class="list">${coach.docs.map(d => `<li><span><b>${d.kind === 'program' ? '📋' : '📄'} ${h(d.title)}</b><br>
          <span class="small muted">${d.kind === 'program' ? _t('Programme') : _t('Document')} · ${h(audienceLabel(d.audience))} · ${_t('modifié le')} ${h(D.nice(String(d.updated_at).slice(0, 10), { day: 'numeric', month: 'short' }))}${d.file_name ? ' · 📎' : ''}${d.kind === 'program' ? _t(' · suivi par ') + followers(d.id) + _t(' joueur(s) partageant leur suivi') : ''}</span></span>
          <button class="btn small secondary" data-action="c-doc-edit" data-id="${d.id}">${_t('Modifier')}</button></li>`).join('') || '<li class="muted">' + _t('Aucun document. Commence par un programme : chaque joueur le reçoit, adapté à son poste, ses blessures et son calendrier.') + '</li>'}</ul></div>
      <div class="card info small"><b>${_t('Comment l’app utilise tes programmes')}</b><ul class="tips">
        <li>${_t('Chaque joueur choisit de suivre le programme ; il remplace le programme créé par l’app.')}</li>
        <li>${_t('Les charges en % sont converties en kg avec les maxima de chaque joueur.')}</li>
        <li>${_t('Un exercice incompatible avec une blessure est signalé et remplacé ; un bloc de soins est ajouté.')}</li>
        <li>${_t('Alerte si une séance lourde tombe la veille ou le lendemain d’un match ; compléments proposés s’ils manquent (Nordic, cou, réceptions pour les joueuses).')}</li>
        <li>${_t('Quand tu modifies le programme, il se met à jour chez les joueurs.')}</li></ul></div>`;
  }

  function startDocEdit(id, kind) {
    const d = id ? coach.docs.find(x => x.id === id) : null;
    ui.docEdit = d ? Object.assign({}, d) : { kind: kind || 'program', title: '', audience: 'all', body: '', program_kind: 'text', start_date: D.monday(D.add(D.today(), 7)), file_path: null, file_name: null, file_type: null };
    ui.docFile = null; ui.docCheck = false;
    ui.tab = 'c-doc'; render(); window.scrollTo(0, 0);
  }

  function readDocForm() {
    const e = ui.docEdit, v = id => (document.getElementById(id) || {}).value;
    if (!e || !document.getElementById('d-title')) return e;
    e.title = v('d-title').trim(); e.audience = v('d-aud'); e.body = v('d-body');
    if (e.kind === 'program') { e.program_kind = document.getElementById('d-csv').checked ? 'csv' : 'text'; e.start_date = v('d-start') || null; }
    return e;
  }

  function renderCoachDoc() {
    const e = ui.docEdit; if (!e) { ui.tab = 'c-docs'; return renderCoachDocs(); }
    const prog = e.kind === 'program';
    let check = '';
    if (prog && ui.docCheck && e.body.trim()) {
      const r = RC.parseProgram(e.body, e.program_kind);
      const items = r.sessions.reduce((a, s) => a.concat(s.items), []);
      const unknown = [...new Set(items.filter(i => !i.exoId).map(i => i.name))];
      check = r.sessions.length ? `<div class="card info"><p><b>${r.sessions.length} ${_t('séance(s)')}</b> ${_t('sur')} ${r.weeks} ${_t('semaine(s)')} · ${items.filter(i => i.exoId).length}/${items.length} ${_t('exercices reconnus')}</p>
        <ul class="tips">${r.sessions.map(s => `<li>${s.week ? _t('S') + s.week + ' · ' : ''}${s.dow !== null && s.dow !== undefined ? RC.DAYS[s.dow] : _t('Jour libre (placé par l’app)')} – ${h(s.title)} : ${s.items.map(i => h(i.exoId ? EXO[i.exoId].name : i.name)).join(', ')}</li>`).join('')}</ul>
        ${unknown.length ? `<p class="small">⚠️ ${_t('Non reconnus :')} ${h(unknown.join(', '))}${_t('. Les joueurs les verront, mais l’app ne pourra pas vérifier leur compatibilité avec les blessures. Utilise un nom de la liste ci-dessous si possible.')}</p>` : ''}</div>`
        : '<div class="card warn small">' + _t('Aucune séance trouvée. Vérifie le format (voir l’aide).') + '</div>';
    }
    return `<header class="top"><button class="link" data-action="tab" data-tab="c-docs">← ${_t('Documents')}</button><h1>${e.id ? _t('Modifier') : _t('Nouveau')} ${prog ? 'programme' : 'document'}</h1></header>
      <div class="card">
        <label>${_t('Titre')}<input id="d-title" value="${h(e.title)}" placeholder="${prog ? _t('ex. Bloc force – janvier') : _t('ex. Routine d’échauffement')}"></label>
        <label>${_t('Pour')}<select id="d-aud">${opt('all', _t('Toute l’équipe'), e.audience)}${opt('avants', _t('Avants'), e.audience)}${opt('trois-quarts', _t('Trois-quarts'), e.audience)}</select></label>
        ${prog ? `<label>${_t('Séances')}<textarea id="d-body" rows="12" placeholder="${h(PG_EXAMPLE)}">${h(e.body)}</textarea></label>
          <details class="hint"><summary>${_t('Format attendu')}</summary><p>${_t('Une ligne')} <b>${_t('# Jour – titre')}</b> ${_t('par séance (ou')} <b>${_t('# Séance A')}</b> : ${_t('l’app choisit le jour de chaque joueur, loin des matchs), puis une ligne par exercice :')} <b>${_t('Nom : séries x répétitions @ charge')}</b>${_t('. Charges en')} <b>%</b> : ${_t('converties avec les maxima de chaque joueur.')} <b>${_t('## Semaine 2')}</b> ${_t('pour un programme sur plusieurs semaines (il tourne en boucle).')}</p>
            <p>${_t('Tableau (Excel → CSV) : colonnes')} <b>${_t('semaine ; jour ; séance ; exercice ; séries ; répétitions ; charge ; notes')}</b>.</p></details>
          <label>${_t('Ou charger un fichier texte / tableau (.txt, .csv)')}<input type="file" id="d-txt" accept=".csv,.txt,text/plain,text/csv"></label>
          <label class="inline"><input type="checkbox" id="d-csv" ${chk(e.program_kind === 'csv')}> ${_t('Le contenu est un tableau (CSV)')}</label>
          <label>${_t('Début du programme (semaine 1)')}<input type="date" id="d-start" value="${h(e.start_date || '')}"></label>
          <button class="btn secondary" data-action="c-doc-check">${_t('Vérifier le programme')}</button>`
        : `<label>${_t('Texte (consignes, explications – facultatif)')}<textarea id="d-body" rows="8">${h(e.body)}</textarea></label>`}
        ${check}
        <label>${prog ? _t('PDF ou photo du programme (facultatif)') : _t('Fichier (PDF ou photo)')}<input type="file" id="d-file" accept="application/pdf,image/*"></label>
        ${ui.docFile ? `<p class="small">📎 ${h(ui.docFile.name)} (${Math.round(ui.docFile.size / 1024)} ${_t('Ko) – envoyé à l’enregistrement')}</p>` : e.file_name ? `<p class="small">📎 ${h(e.file_name)} <button class="link small" data-action="c-doc-unfile">${_t('Retirer')}</button></p>` : ''}
        <p class="hint">${_t('10 Mo maximum. Les joueurs ouvrent le fichier depuis l’app ; seul un programme écrit en texte est intégré à leurs séances.')}</p>
        <button class="btn big" data-action="c-doc-save">${e.id ? _t('Enregistrer') : _t('Partager avec l’équipe')}</button>
        ${e.id ? '<button class="btn danger" data-action="c-doc-del">' + _t('Supprimer') + '</button>' : ''}</div>
      ${prog ? `<details class="card"><summary>${_t('Exercices reconnus')} (${RC.EXOS.length})</summary><p class="small muted">${RC.EXOS.map(x => h(x.name)).join(' · ')}</p></details>` : ''}`;
  }

  async function saveDoc() {
    const e = readDocForm(); const t = curTeam();
    if (!e.title) return toast(_t('Donne un titre.'));
    if (e.kind === 'program') {
      if (!e.body.trim()) return toast(_t('Écris ou charge les séances du programme.'));
      if (!RC.parseProgram(e.body, e.program_kind).sessions.length) { ui.docCheck = true; render(); return toast(_t('Aucune séance trouvée : vérifie le format.')); }
    } else if (!e.body.trim() && !ui.docFile && !e.file_path) return toast(_t('Ajoute un texte ou un fichier.'));
    const btn = app.querySelector('[data-action="c-doc-save"]'); if (btn) { btn.disabled = true; btn.textContent = _t('Envoi…'); }
    try {
      const oldPath = e.file_path && (ui.docFile || e.removeFile) ? e.file_path : null;
      if (ui.docFile) {
        if (ui.docFile.size > 10 * 1024 * 1024) throw Object.assign(new Error('payload too large'), {});
        e.file_path = await CL.team.uploadFile(t.id, ui.docFile); e.file_name = ui.docFile.name; e.file_type = ui.docFile.type;
      } else if (e.removeFile) { e.file_path = null; e.file_name = null; e.file_type = null; }
      const row = { id: e.id, team_id: t.id, title: e.title, kind: e.kind, audience: e.audience, body: e.body, program_kind: e.program_kind || 'text', start_date: e.kind === 'program' ? e.start_date || null : null, file_path: e.file_path, file_name: e.file_name, file_type: e.file_type };
      await CL.team.saveDoc(row);
      if (oldPath) CL.team.removeFiles([oldPath]).catch(() => {});
      ui.docEdit = null; ui.docFile = null; ui.tab = 'c-docs';
      coach.docs = await CL.team.docs(t.id);
      toast(e.id ? _t('Document mis à jour ✓') : _t('Partagé avec l’équipe ✓'));
    } catch (err) { toast(CL.message(err)); }
    render();
  }

  async function deleteDoc() {
    const e = ui.docEdit; if (!e || !e.id) return;
    if (!confirm(_t('Supprimer « ') + e.title + _t(' » ? Les joueurs qui suivent ce programme le gardent, mais il ne sera plus mis à jour.'))) return;
    try {
      await CL.team.deleteDoc(e.id);
      if (e.file_path) CL.team.removeFiles([e.file_path]).catch(() => {});
      coach.docs = coach.docs.filter(d => d.id !== e.id);
      ui.docEdit = null; ui.tab = 'c-docs'; toast(_t('Document supprimé')); render();
    } catch (err) { toast(CL.message(err)); }
  }

  function renderCoachProfile() {
    const c = state.coach || {};
    return `<header class="top">${settingsButton()}<h1>${t('Profil')}</h1></header>
      <div class="card"><h2>${_t('Préparateur physique')}</h2>
        <label>${_t('Ton prénom et nom')} <span class="small muted">(${_t('vu par les joueurs')})</span><input id="cp-name" value="${h(c.name || '')}"></label>
        <button class="btn secondary" data-action="c-save-name">${_t('Enregistrer')}</button></div>
      <div class="card"><h2>${_t('Mes équipes')}</h2><ul class="list">${coach.teams.map(t => `<li class="col"><div class="row between"><span><b>${h(t.name)}</b>${t.club ? ' · ' + h(t.club) : ''}<br><span class="small muted">${_t('Code :')} <b>${h(t.code)}</b></span></span></div>
          <div class="row"><button class="btn small secondary" data-action="c-rename" data-id="${t.id}">${_t('Renommer')}</button><button class="btn small secondary" data-action="c-new-code" data-id="${t.id}">${_t('Nouveau code')}</button><button class="btn small danger" data-action="c-del-team" data-id="${t.id}">${_t('Supprimer')}</button></div></li>`).join('') || '<li class="muted">' + _t('Aucune équipe.') + '</li>'}</ul>
        <details><summary>+ ${_t('Créer une autre équipe')}</summary><label>${_t('Équipe')}<input id="c-team" placeholder="${h(_t('ex. U18'))}"></label><label>${_t('Club')}<input id="c-club" value="${h(c.club || '')}"></label><button class="btn secondary" data-action="c-create-more">${_t('Créer')}</button></details>
        <p class="hint">${_t('« Nouveau code » : l’ancien code ne marche plus (utile s’il a circulé en dehors de l’équipe). Les joueurs déjà inscrits restent.')}</p></div>
      <div class="card small"><p class="hint">${_t('Tu vois seulement les données que chaque joueur a choisi de partager. Les conseils médicaux restent l’affaire du médecin et du kiné.')}</p>
        <a href="privacy.html#equipe" target="_blank" rel="noopener">${_t('Confidentialité : ce que voit le préparateur')}</a></div>`;
  }

  async function deleteTeam(id) {
    const t = coach.teams.find(x => x.id === id); if (!t) return;
    if (!['SUPPRIMER', 'DELETE'].includes(String(prompt(_t('Supprimer l’équipe « ') + t.name + _t(' » efface ses documents, la liste des joueurs et les conseils envoyés. Les joueurs gardent leurs données.\n\nPour confirmer, écris SUPPRIMER :')) || '').trim().toUpperCase())) return;
    try {
      const docs = await CL.team.docs(id);
      const paths = docs.map(d => d.file_path).filter(Boolean);
      if (paths.length) await CL.team.removeFiles(paths).catch(() => {});
      await CL.team.deleteTeam(id);
      if (state.coach.teamId === id) state.coach.teamId = null;
      save(); coach.loaded = false; await loadCoach(); toast(_t('Équipe supprimée'));
    } catch (e) { toast(CL.message(e)); }
  }

  // Avant de supprimer un compte de préparateur : effacer les fichiers de ses équipes.
  async function removeCoachFiles() {
    try {
      const teams = await CL.team.myTeams();
      for (const t of teams) {
        const paths = (await CL.team.docs(t.id)).map(d => d.file_path).filter(Boolean);
        if (paths.length) await CL.team.removeFiles(paths);
      }
    } catch (e) { /* au mieux */ }
  }

  async function coachAction(a, b) {
    const t = curTeam();
    switch (a) {
      case 'c-create': await createTeam(false); break;
      case 'c-create-more': await createTeam(true); break;
      case 'c-reload': coach.loaded = false; await loadCoach(); break;
      case 'c-join-self': await joinOwnTeam(b.dataset.id); break;
      case 'c-team-pick': state.coach.teamId = b.dataset.id; save(); coach.loaded = false; await loadCoach(); break;
      case 'c-share-code': if (t) shareCode(t); break;
      case 'c-player': openCoachPlayer(b.dataset.id); break;
      case 'c-send-note': await sendNote(); break;
      case 'c-del-note': {
        if (!confirm(_t('Supprimer ce conseil ? Le joueur ne le verra plus.'))) break;
        try { await CL.team.deleteNote(b.dataset.id); coach.notes[ui.cPlayer] = (coach.notes[ui.cPlayer] || []).filter(n => n.id !== b.dataset.id); render(); }
        catch (e) { toast(CL.message(e)); }
        break;
      }
      case 'c-remove': {
        const m = coach.members.find(x => x.user_id === b.dataset.id);
        if (!m || !confirm(_t('Retirer ') + (m.display_name || _t('ce joueur')) + _t(' de l’équipe ? Il ne verra plus les documents et tu ne verras plus son suivi.'))) break;
        try { await CL.team.removeMember(t.id, m.user_id); coach.members = coach.members.filter(x => x.user_id !== m.user_id); delete coach.progress[m.user_id]; ui.tab = 'c-team'; render(); }
        catch (e) { toast(CL.message(e)); }
        break;
      }
      case 'c-doc-new': startDocEdit(null, b.dataset.kind); break;
      case 'c-doc-edit': startDocEdit(b.dataset.id); break;
      case 'c-doc-check': readDocForm(); ui.docCheck = true; render(); break;
      case 'c-doc-unfile': readDocForm(); ui.docEdit.removeFile = true; ui.docEdit.file_name = null; render(); break;
      case 'c-doc-save': await saveDoc(); break;
      case 'c-doc-del': await deleteDoc(); break;
      case 'c-save-name': {
        const n = (document.getElementById('cp-name').value || '').trim(); if (!n) return toast(_t('Indique ton nom.'));
        state.coach.name = n; save();
        try { await Promise.all(coach.teams.map(x => CL.team.renameTeam(x.id, { coach_name: n }))); toast(_t('Enregistré ✓')); } catch (e) { toast(CL.message(e)); }
        break;
      }
      case 'c-rename': {
        const x = coach.teams.find(y => y.id === b.dataset.id); const n = prompt(_t('Nom de l’équipe :'), x.name);
        if (!n || !n.trim()) break;
        try { await CL.team.renameTeam(x.id, { name: n.trim() }); x.name = n.trim(); render(); } catch (e) { toast(CL.message(e)); }
        break;
      }
      case 'c-new-code': {
        if (!confirm(_t('Créer un nouveau code ? L’ancien ne fonctionnera plus pour rejoindre l’équipe.'))) break;
        try { const c = await CL.team.newCode(b.dataset.id); const x = coach.teams.find(y => y.id === b.dataset.id); x.code = c; render(); toast(_t('Nouveau code : ') + c); } catch (e) { toast(CL.message(e)); }
        break;
      }
      case 'c-del-team': await deleteTeam(b.dataset.id); break;
    }
  }

  /* ================= RENDU ================= */
  function render() {
    refreshProducts();
    if (CL.enabled && (!CL.user || ui.auth === 'reset')) { app.innerHTML = renderAuth(); nav(false); return; }
    if (ui.pickRole) { app.innerHTML = renderRolePick(); nav(false); return; }
    if (RC.settings.TABS.includes(ui.tab) && (role() === 'coach' || (state.onboarded && !ui.editing))) { app.innerHTML = renderSettingsTab(); nav(true); return; }
    if (role() === 'coach') {
      if (!['c-team', 'c-player', 'c-docs', 'c-doc', 'c-profile'].includes(ui.tab)) ui.tab = 'c-team';
      const r = { 'c-team': renderCoachTeam, 'c-player': renderCoachPlayer, 'c-docs': renderCoachDocs, 'c-doc': renderCoachDoc, 'c-profile': renderCoachProfile }[ui.tab];
      app.innerHTML = r();
      nav(coach.loaded && !!curTeam());
      return;
    }
    if (!state.onboarded || ui.editing) { app.innerHTML = renderOnboarding(); nav(false); return; }
    if (ui.tab === 'team' && !state.team && !canCloud()) ui.tab = 'today';
    // Check-up proposé à la première ouverture du jour (une seule fois, on peut le passer).
    const today = D.today();
    if (ui.tab === 'today' && !state.wellness[today] && state.cuPrompted !== today) {
      state.cuPrompted = today; save(); ui.cuAuto = true; openCheckup(); return;
    }
    let html = '';
    if (ui.tab === 'today') html = renderToday();
    else if (ui.tab === 'team') html = renderTeam();
    else if (ui.tab === 'week') html = renderWeek();
    else if (ui.tab === 'track') html = renderTrack();
    else if (ui.tab === 'profile') html = renderProfile();
    else if (ui.tab === 'library') html = renderLibrary();
    else if (ui.tab === 'session') html = renderSession();
    else if (ui.tab === 'debrief') html = renderDebrief();
    else if (ui.tab === 'free' && ui.free) html = renderFree();
    else if (ui.tab === 'food') html = renderFood();
    else if (ui.tab === 'health') html = renderHealth();
    else if (ui.tab === 'injury') html = renderInjury();
    else if (ui.tab === 'nutrition') html = renderNutrition();
    else if (ui.tab === 'checkup') html = renderCheckup();
    app.innerHTML = html;
    nav(ui.tab !== 'checkup');
  }

  function nav(show) {
    const n = document.getElementById('nav');
    n.hidden = !show;
    if (!show) return;
    const tabs = role() === 'coach'
      ? [['c-team', '👥', _t('Équipe')], ['c-docs', '📚', _t('Documents')], ['c-profile', '👤', _t('Profil')]]
      : [['today', '🏠', _t('Accueil')], ['health', '🩹', _t('Santé')], ['nutrition', '🍽️', _t('Nutrition')], ['week', '🏋️', _t('Programme')], ['profile', '👤', _t('Profil')]];
    const me = role() === 'coach' ? 'c-profile' : 'profile';
    const parent = { settings: me, help: me, feedback: me, 'c-player': 'c-team', 'c-doc': 'c-docs', library: 'profile', track: 'week', team: 'week', injury: 'health', food: 'nutrition' }[ui.tab] || ui.tab;
    const unread = role() !== 'coach' && myNotes().some(x => !x.read_at);
    n.innerHTML = tabs.map(([t, i, l]) => `<button data-tab="${t}" class="${t === parent ? 'on' : ''}" ${t === parent ? 'aria-current="page"' : ''}><span aria-hidden="true">${i}</span>${RC.t(l)}${(t === 'team' || (t === 'week' && role() !== 'coach')) && unread ? '<i class="ndot" aria-label="' + h(_t('message non lu')) + '"></i>' : ''}</button>`).join('');
  }

  /* ================= ÉVÉNEMENTS ================= */
  document.addEventListener('input', ev => {
    const t = ev.target, p = P();
    if (t.type === 'range') { const o = t.parentNode.querySelector('output'); if (o) o.textContent = t.value + '/10'; }
    if (t.dataset.f) { p[t.dataset.f] = t.type === 'checkbox' ? t.checked : (t.type === 'number' ? (t.value === '' ? '' : Number(t.value)) : t.value); save(); if (t.tagName === 'SELECT' || t.type === 'checkbox') render(); }
    else if (t.dataset.max) { p.maxes[t.dataset.max] = t.value === '' ? '' : Number(t.value); save(); }
    else if (t.dataset.fem) { p.female[t.dataset.fem] = t.checked; save(); }
    else if (t.dataset.sleep) { p.sleep[t.dataset.sleep] = t.type === 'checkbox' ? t.checked : Number(t.value); save(); }
    else if (t.dataset.arr) { const a = p[t.dataset.arr]; const i = a.indexOf(t.value); if (t.checked && i < 0) a.push(t.value); if (!t.checked && i >= 0) a.splice(i, 1); save(); }
    else if (t.dataset.pos) { p.positions[Number(t.dataset.pos)] = t.value; save(); render(); }
    else if (t.dataset.day) { const d = p.week[Number(t.dataset.day)]; d[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; save(); }
    else if (t.dataset.inj) { const inj = p.injuries.find(i => i.id === t.dataset.inj); inj[t.dataset.k] = t.type === 'number' ? Number(t.value) : t.value; save(); }
    else if (t.dataset.injPain) { const inj = injById(t.dataset.injPain); if (inj) { inj.pain = Number(t.value); save(); } }
    else if (t.dataset.injd) { const inj = injById(ui.injId); if (inj) { inj.diag = inj.diag || {}; inj.diag[t.dataset.injd] = t.value; if (t.dataset.injd === 'text' && !inj.diag.date) inj.diag.date = D.today(); save(); } }
    else if (t.dataset.cu) { const c = ui.cu[t.dataset.cu] = ui.cu[t.dataset.cu] || {}; c[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; }
    else if (t.dataset.rdone) {
      const today = D.today(); state.rehabDone = state.rehabDone || {};
      const l = state.rehabDone[today] = (state.rehabDone[today] || []).filter(k => k !== t.dataset.rdone);
      if (t.checked) l.push(t.dataset.rdone);
      Object.keys(state.rehabDone).forEach(d => { if (d < D.add(today, -60)) delete state.rehabDone[d]; });
      save();
    }
    else if (t.dataset.meal) onMealInput(t);
    else if (t.dataset.pz) { const d = t.closest('.pz'); d.classList.toggle('on', t.checked); d.querySelector('.pdetail').hidden = !t.checked; }
    else if (t.dataset.ciF) { ui.ci[t.dataset.ciF] = Number(t.value); }
    else if (t.dataset.ciPain) { ui.ci.pain[t.dataset.ciPain] = Number(t.value); }
    else if (t.id === 'i-zone') { ui.injZone = t.value; const sel = document.getElementById('i-type'); sel.innerHTML = (RC.INJURY_TYPES[t.value] || []).map(x => opt(x, _t(x))).join(''); }
    else if (t.id === 'i-stage') { document.getElementById('i-stage-desc').textContent = RC.STAGE[t.value].desc; }
    else if (t.id === 't-test') { document.getElementById('t-proto').textContent = RC.TESTS.find(x => x.id === t.value).protocol; }
  });
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('form[data-form]'); if (!f) return;
    ev.preventDefault(); authAction(f.dataset.form);
  });
  document.addEventListener('change', ev => {
    const ct = ev.target;
    if (ct.dataset.inj && ['stage', 'advice', 'restrictions'].includes(ct.dataset.k)) {
      const inj = injById(ct.dataset.inj);
      if (inj && ui.tab === 'injury') {
        injHistory(inj, ct.dataset.k === 'stage' ? _t('Stade : ') + RC.STAGE[inj.stage].label : (ct.dataset.k === 'advice' ? _t('Consignes : ') : _t('Interdit : ')) + (ct.value || _t('(effacé)')));
        save(); if (ct.dataset.k === 'stage') render();
      }
      return;
    }
    if (ct.dataset.injd === 'text' && ct.value.trim()) { const inj = injById(ui.injId); if (inj) { injHistory(inj, `${_t('Diagnostic')} (${whoLabel(inj.diag.by || 'medecin')}) : ${ct.value.trim()}`); save(); } return; }
    if (ev.target.id === 'share-toggle') { setShareChoice(ev.target.checked); return; }
    if (ev.target.id === 'team-share') { setTeamShare(ev.target.checked); return; }
    if (ev.target.id === 'd-txt') {
      const f = ev.target.files[0]; if (!f) return;
      readDocForm();
      f.text().then(txt => { ui.docEdit.body = txt; ui.docEdit.program_kind = /\.csv$/i.test(f.name) || /;|\t/.test(txt.split('\n')[0]) ? 'csv' : 'text'; ui.docCheck = true; render(); });
      return;
    }
    if (ev.target.id === 'd-file') {
      const f = ev.target.files[0]; if (!f) return;
      if (f.size > 10 * 1024 * 1024) { ev.target.value = ''; return toast(_t('Fichier trop lourd (10 Mo maximum).')); }
      readDocForm(); ui.docFile = f; ui.docEdit.removeFile = false; render();
      return;
    }
    const pr = P().program;
    if (ev.target.id === 'pg-file') {
      const f = ev.target.files[0]; if (!f) return;
      f.text().then(txt => { pr.text = txt; pr.kind = /\.csv$/i.test(f.name) || /;|\t/.test(txt.split('\n')[0]) ? 'csv' : 'text'; save(); render(); toast(_t('Fichier chargé : cliquez sur Analyser')); });
    }
    if (ev.target.id === 'pg-att') {
      [...ev.target.files].forEach(f => {
        const id = uid();
        RC.files.put({ id, name: f.name, type: f.type, blob: f }).then(() => {
          pr.attachments.push({ id, name: f.name, type: f.type, size: f.size }); save(); render();
        }).catch(() => toast(_t('Impossible d’enregistrer le fichier.')));
      });
    }
    if (ev.target.id === 'import') {
      const f = ev.target.files[0]; if (!f) return;
      f.text().then(txt => {
        try { const s = JSON.parse(txt); if (!s.profile) throw new Error('format'); state = s; save(); toast(_t('Données importées')); render(); }
        catch (e) { alert(_t('Fichier invalide.')); }
      });
    }
  });

  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-action],[data-tab]'); if (!b) return;
    const a = b.dataset.action || 'tab';
    const p = P();
    if (a.startsWith('c-')) { coachAction(a, b); return; }
    if (a.startsWith('s-')) { RC.settings.action(a, b); return; }
    switch (a) {
      case 'tab': ui.tab = b.dataset.tab; ui.editCi = false; ui.injFrom = null; ui.kxOpen = false; render(); window.scrollTo(0, 0); if (ui.tab === 'team') refreshTeam(); break;
      case 'pick-role': ui.pickRole = true; render(); window.scrollTo(0, 0); break;
      case 'role-back': ui.pickRole = false; render(); break;
      case 'set-role': setRole(b.dataset.role); break;
      case 'switch-role': {
        const r = b.dataset.role;
        if (!confirm(r === 'coach' ? _t('Passer en mode préparateur physique ? Tes données de joueur sont gardées.') : _t('Passer en mode joueur ? Tes équipes et documents restent en place.'))) break;
        setRole(r); if (r === 'player') refreshTeam(); break;
      }
      case 'team-join': joinTeam(); break;
      case 'team-leave': leaveTeam(); break;
      case 'team-refresh': lastTeamPull = 0; refreshTeam().then(() => toast(_t('À jour ✓'))); break;
      case 'notes-read': markNotesRead(); break;
      case 'doc-follow': { const d = teamCache.docs.find(x => x.id === b.dataset.id); if (d) followProgram(d); break; }
      case 'doc-unfollow': unfollowProgram(); break;
      case 'doc-dismiss': state.dismissedDocs = (state.dismissedDocs || []).concat(b.dataset.id).slice(-50); save(); render(); break;
      case 'doc-toggle': ui.open['doc' + b.dataset.id] = !ui.open['doc' + b.dataset.id]; render(); break;
      case 'doc-file': openTeamFile(b.dataset.path, b.dataset.name); break;
      case 'next': { const err = validateStep(STEPS[ui.step].id); if (err) return toast(err); ui.step++; render(); window.scrollTo(0, 0); break; }
      case 'prev': ui.step--; render(); break;
      case 'finish': state.onboarded = true; state.createdAt = D.today(); save(); ui.tab = 'today'; render(); break;
      case 'edit-step': ui.editing = true; ui.step = isNaN(b.dataset.step) ? STEPS.findIndex(x => x.id === b.dataset.step) : Number(b.dataset.step); render(); window.scrollTo(0, 0); break;
      case 'edit-done': { const err = validateStep(STEPS[ui.step].id); if (err) return toast(err); ui.editing = false; save(); render(); break; }
      case 'add-match': {
        const date = document.getElementById('m-date').value; if (!date) return toast(_t('Choisissez une date.'));
        p.matches.push({ id: uid(), date, type: document.getElementById('m-type').value, label: document.getElementById('m-label').value.trim(), tentative: document.getElementById('m-tent').checked });
        save(); render(); break;
      }
      case 'del-match': p.matches = p.matches.filter(m => m.id !== b.dataset.id); save(); render(); break;
      case 'nutri': p.nutrition[b.dataset.id] = b.dataset.v === '1'; save(); render(); break;
      case 'add-inj': {
        const zone = document.getElementById('i-zone').value, note = document.getElementById('i-note');
        const ni = { id: uid(), zone, side: document.getElementById('i-side').value, type: document.getElementById('i-type').value, stage: document.getElementById('i-stage').value, pain: Number(document.getElementById('i-pain').value) || 0, note: note ? note.value : '', since: D.today(), active: true, history: [{ date: D.today(), text: _t('Blessure signalée') }] };
        p.injuries.push(ni);
        if (ui.ci && ui.tab === 'checkup') ui.ci.pain[ni.id] = ni.pain;
        save(); render(); toast(_t('Blessure ajoutée ✓ Ton programme est adapté.')); break;
      }
      case 'open-checkup': openCheckup(); break;
      case 'resume-checkup': ui.injFrom = null; RC.activeInjuries(p).forEach(i => { if (ui.ci.pain[i.id] == null) ui.ci.pain[i.id] = Number(i.pain) || 0; }); ui.tab = 'checkup'; render(); window.scrollTo(0, 0); break;
      case 'close-checkup': ui.cu = {}; ui.cuAuto = false; ui.tab = ui.back && ui.back !== 'checkup' ? ui.back : 'today'; ui.back = null; render(); window.scrollTo(0, 0); break;
      case 'save-checkup': saveCheckup(); break;
      case 'open-inj': {
        ui.injFrom = ui.tab === 'checkup' ? 'checkup' : null;
        ui.injId = b.dataset.id; ui.kxOpen = false; ui.kxFound = null; ui.modeEdit = false; ui.tab = 'injury'; render(); window.scrollTo(0, 0); break;
      }
      case 'add-appt': {
        const date = document.getElementById('ap-date').value; if (!date) return toast(_t('Choisis une date.'));
        if (date < D.today()) return toast(_t('La date est déjà passée.'));
        const ij = document.getElementById('ap-inj');
        appts().push({ id: uid(), date, time: document.getElementById('ap-time').value, who: document.getElementById('ap-who').value, injId: ij ? ij.value : '', note: document.getElementById('ap-note').value.trim() });
        const inj = ij && injById(ij.value); if (inj) injHistory(inj, _t('RDV prévu : ') + apptLabel(appts()[appts().length - 1]));
        save(); render(); toastAction(_t('Rendez-vous ajouté ✓'), _t('Ajouter à l’agenda'), () => { downloadIcs(appts()[appts().length - 1]); render(); }); break;
      }
      case 'appt-ics': { const a = appts().find(x => x.id === b.dataset.id); if (a) { downloadIcs(a); render(); } break;
      }
      case 'del-appt': {
        const a = appts().find(x => x.id === b.dataset.id); if (!a) break;
        P().appts = appts().filter(x => x !== a); save(); render();
        toastUndo(_t('Rendez-vous supprimé'), () => { appts().push(a); save(); render(); }); break;
      }
      case 'kx-scan': {
        const inj = injById(b.dataset.id); const ta = app.querySelector(`textarea[data-inj="${inj.id}"][data-k="advice"]`);
        if (ta) { inj.advice = ta.value; save(); }
        const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
        const names = (inj.exos || []).map(x => norm(x.name));
        ui.kxFound = RC.parseKineNotes(inj.advice).filter(f => !names.includes(norm(f.name)));
        render(); break;
      }
      case 'kx-found-cancel': ui.kxFound = null; render(); break;
      case 'kx-add-found': {
        const inj = injById(b.dataset.id);
        const keep = ui.kxFound.filter((f, k) => { const c = app.querySelector(`[data-kxf="${k}"]`); return !c || c.checked; });
        const n = addFoundExos(inj, keep); ui.kxFound = null;
        save(); render(); document.getElementById('exos').scrollIntoView({ behavior: 'smooth' });
        toast(n ? n + ' exercice' + (n > 1 ? 's' : '') + _t(' ajouté') + (n > 1 ? 's' : '') + ' ✓' : _t('Rien à ajouter')); break;
      }
      case 'kx-mode': {
        const inj = injById(b.dataset.id); inj.exoMode = b.dataset.m; ui.modeEdit = false;
        if (inj.exoMode === 'apart') (inj.exos || []).forEach(x => { if (x.freq === 'seance') x.freq = 'jour'; });
        injHistory(inj, inj.exoMode === 'apart' ? _t('Exos du kiné : mini-programme à part') : _t('Exos du kiné : intégrés aux séances'));
        save(); render(); toast(inj.exoMode === 'apart' ? _t('C’est noté : liste à cocher sur l’accueil ✓') : _t('C’est noté : intégrés à tes séances ✓')); break;
      }
      case 'kx-mode-edit': ui.modeEdit = true; render(); break;
      case 'add-kx': {
        const inj = injById(b.dataset.id), name = document.getElementById('kx-name').value.trim();
        if (!name) return toast(_t('Indique le nom de l’exercice.'));
        inj.exos = inj.exos || [];
        inj.exos.push({ id: uid(), name, dose: document.getElementById('kx-dose').value.trim(), freq: document.getElementById('kx-freq').value, note: document.getElementById('kx-note').value.trim() });
        injHistory(inj, _t('Exercice du kiné ajouté : ') + name);
        ui.kxOpen = true; save(); render();
        if (inj.exoMode) { document.getElementById('kx-name').focus(); toast(_t('Exercice ajouté ✓')); } else document.getElementById('exos').scrollIntoView(); break;
      }
      case 'del-kx': {
        const inj = injById(b.dataset.inj), x = (inj.exos || []).find(e => e.id === b.dataset.id); if (!x) break;
        inj.exos = inj.exos.filter(e => e !== x); save(); render();
        toastUndo(_t('Exercice supprimé'), () => { inj.exos.push(x); save(); render(); }); break;
      }
      case 'toggle-inj': { const i = p.injuries.find(x => x.id === b.dataset.id); i.active = i.active === false; injHistory(i, i.active ? _t('Blessure revenue') : _t('Guérie')); save(); render(); toast(i.active ? _t('Blessure réactivée') : _t('Guérie 💪 Le programme redevient complet.')); break; }
      case 'del-inj': if (confirm(_t('Supprimer cette blessure et tout son suivi ?'))) { p.injuries = p.injuries.filter(x => x.id !== b.dataset.id); if (ui.tab === 'injury') ui.tab = 'health'; save(); render(); } break;
      case 'ci': ui.ci[b.dataset.k] = Number(b.dataset.v); b.parentNode.querySelectorAll('.dot').forEach(d => d.classList.toggle('on', d === b)); break;
      case 'edit-ci': openCheckup(); break;
      case 'open-session': openSession(b.dataset.date, b.dataset.type); break;
      case 'sess-menu': openSessMenu(b.dataset.date, b.dataset.type); break;
      case 'add-free': openFree({ date: b.dataset.date }); break;
      case 'free-act': syncFree(); ui.free.activity = b.dataset.v; keepDebrief(() => render()); break;
      case 'free-add-row': syncFree(); ui.free.rows.push({ name: '', sets: '', reps: '', kg: '' }); keepDebrief(() => render()); break;
      case 'free-del-row': syncFree(); ui.free.rows.splice(Number(b.dataset.i), 1); if (!ui.free.rows.length) ui.free.rows.push({ name: '', sets: '', reps: '', kg: '' }); keepDebrief(() => render()); break;
      case 'save-free': saveFree(); break;
      case 'del-free': deleteFree(); break;
      case 'train-mode': p.trainMode = b.dataset.v; save(); render(); toast(b.dataset.v === 'hard' ? t('Mode exigeant activé 🔥') : t('Mode cool activé 😎')); break;
      case 'back': ui.tab = ui.back || 'today'; ui.back = null; render(); window.scrollTo(0, 0); break;
      case 'toggle-exo': ui.open[b.dataset.i] = !ui.open[b.dataset.i]; keepInputs(() => render()); break;
      case 'save-session': saveSession(); break;
      case 'open-debrief': openDebrief(b.dataset.date, b.dataset.type); break;
      case 'auth-mode': if (b.dataset.m === 'cancel') ui.auth = null; else { const e = document.getElementById('a-email'); if (e) ui.authEmail = e.value.trim(); ui.auth = b.dataset.m; } ui.authMsg = ''; ui.authInfo = ''; render(); window.scrollTo(0, 0); break;
      case 'change-pass': ui.auth = 'reset'; ui.authMsg = ''; render(); window.scrollTo(0, 0); break;
      case 'logout': logout(); break;
      case 'delete-account': deleteAccount(); break;
      case 'prod-scan': openProducts(b.dataset.meal, 'scan'); break;
      case 'prod-find': openProducts(b.dataset.meal, 'find'); break;
      case 'dish-list': openProducts(b.dataset.meal, 'dishes'); break;
      case 'dish-save': openProducts(b.dataset.meal, 'dish-edit', { draft: { name: '', text: dayMeals(ui.foodDate || D.today())[b.dataset.meal] || '', fromMeal: true } }); break;
      case 'usual-add': appendToMeal(b.dataset.meal, b.dataset.raw); render(); toast(`${b.dataset.raw} ${_t('ajouté')}`); break;
      case 'open-food': ui.foodDate = b.dataset.date || D.today(); ui.back = ui.tab; ui.tab = 'food'; render(); window.scrollTo(0, 0); break;
      case 'food-day': { const d = D.add(ui.foodDate || D.today(), Number(b.dataset.d)); if (d > D.today()) break; ui.foodDate = d; render(); break; }
      case 'save-debrief': saveDebrief(); break;
      case 'flag-to-inj': {
        const f = RC.activeInjuries(p).find(x => x.id === b.dataset.id); if (!f) break;
        p.injuries.push({ id: uid(), zone: f.zone, side: f.side, type: _t('Douleur non diagnostiquée'), stage: f.stage, pain: f.pain, note: _t('Signalée dans un bilan le ') + f.since, since: f.since, active: true, history: [{ date: D.today(), text: _t('Déclarée à partir d’une douleur signalée le ') + f.since }] });
        save(); render(); toast(_t('Blessure ajoutée. Mets-la à jour dans Santé après l’avis médical.')); break;
      }
      case 'wk': ui.weekOffset += Number(b.dataset.d); render(); break;
      case 'add-test': {
        const v = Number(document.getElementById('t-val').value); if (!v) return toast(_t('Entrez un résultat.'));
        const test = document.getElementById('t-test').value;
        state.tests.push({ id: uid(), test, value: v, date: document.getElementById('t-date').value || D.today() });
        if (['squat', 'bench', 'deadlift'].includes(test)) p.maxes[test] = v;
        if (test === 'pullups') p.maxes.pullups = v;
        if (test === 'poids') p.weight = v;
        save(); render(); toast(_t('Test enregistré')); break;
      }
      case 'library': ui.tab = 'library'; render(); window.scrollTo(0, 0); break;
      case 'libcat': ui.libCat = b.dataset.c; render(); break;
      case 'export': {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob); const l = document.createElement('a');
        l.href = url; l.download = 'agon-' + D.today() + '.json'; l.click(); URL.revokeObjectURL(url); break;
      }
      case 'install': if (installEvt) { installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; render(); }); } break;
      case 'hide-install': state.hideInstall = true; save(); render(); break;
      case 'pg-has': p.program.has = b.dataset.v === '1'; if (!p.program.has) p.program.active = false; save(); render(); break;
      case 'pg-parse': {
        const ta = document.getElementById('pg-text'); p.program.text = ta.value;
        if (!p.program.text.trim()) return toast(_t('Collez ou chargez un programme.'));
        p.program.kind = document.getElementById('pg-csv').checked ? 'csv' : 'text';
        const r = RC.parseProgram(p.program.text, p.program.kind);
        if (!r.sessions.length) return toast(_t('Aucune séance trouvée. Vérifiez le format.'));
        Object.assign(p.program, { sessions: r.sessions, weeks: r.weeks, active: true, startDate: document.getElementById('pg-start').value || D.today(), source: null });
        delete p.programBackup;
        save(); render(); toast(r.sessions.length + _t(' séance(s) importée(s)')); break;
      }
      case 'pg-toggle': p.program.active = !p.program.active; save(); render(); break;
      case 'pg-view': RC.files.get(b.dataset.id).then(f => { if (f) window.open(URL.createObjectURL(f.blob), '_blank'); }); break;
      case 'pg-del-att': RC.files.del(b.dataset.id); p.program.attachments = p.program.attachments.filter(a => a.id !== b.dataset.id); save(); render(); break;
      case 'reset': if (confirm(_t('Effacer toutes les données ? Cette action est définitive.'))) { localStorage.removeItem(STORAGE_NAME); state = load(); clearTeamData(); ui.step = 0; ui.tab = 'today'; render(); } break;
    }
  });

  // Garder les valeurs saisies d'une séance quand on ouvre la fiche d'un exercice.
  function keepInputs(fn) {
    const vals = {};
    const sel = '.items input, .items select, .debrief input, .debrief select';
    app.querySelectorAll(sel).forEach((el, i) => { vals[i] = el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value; });
    fn();
    app.querySelectorAll(sel).forEach((el, i) => { if (i in vals) { if (el.type === 'checkbox' || el.type === 'radio') el.checked = vals[i]; else el.value = vals[i]; } });
    app.querySelectorAll('[data-pz]').forEach(c => { const d = c.closest('.pz'); d.classList.toggle('on', c.checked); d.querySelector('.pdetail').hidden = !c.checked; });
  }

  async function start() {
    if (CL.enabled) {
      let r = null;
      try { r = await CL.auth.handleRedirect(); } catch (e) { r = { error: CL.message(e) }; }
      if (r && r.error) { ui.auth = 'login'; ui.authMsg = r.error; }
      else if (r && r.type === 'recovery') ui.auth = 'reset';
      else if (r && CL.user) { render(); await afterSignIn(); toast(_t('Adresse e-mail confirmée ✓')); return; }
    }
    render();
    if (CL.enabled && CL.user && ui.auth !== 'reset') afterSignIn();
  }
  start();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.RC.app = { get state() { return state; }, set state(s) { state = s; save(); render(); }, render };
})();
