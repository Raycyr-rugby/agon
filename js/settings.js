/* Paramètres, Aide (FAQ), Contact et Avis sur l'app.
 * Fichier à part pour ne pas alourdir app.js : app.js fournit ses outils via RC.settings.init(ctx)
 * et appelle renderSettings / renderHelp / renderFeedback selon l'onglet.
 * Tous les textes passent par t() : traduction dans js/i18n/en.js. */
(function () {
  const RC = window.RC = window.RC || {};
  const t = RC.t;
  const VERSION = '22'; // garder égal au numéro de CACHE dans sw.js (agon-v22)
  const CONTACT = (window.AGON_CONFIG || {}).contact || '';
  let C = null; // outils fournis par app.js
  const fb = { kind: 'idee', rating: 0, message: '', contactOk: false, sending: false };

  /* ---------- FAQ : questions de navigation ---------- */
  const FAQ = [
    ['Où sont enregistrées mes données ?',
      'Sur ton téléphone. Si tu as un compte, elles sont aussi copiées dans ton compte et synchronisées automatiquement. Tu peux exporter une sauvegarde dans Paramètres → Données.'],
    ['Comment modifier mon poids, mon poste ou ma semaine type ?',
      'Onglet Profil, bouton « Modifier » sur la fiche concernée. Le programme se recalcule tout seul.'],
    ['Comment ajouter un match ou un tournoi ?',
      'Profil → Calendrier → « Modifier ». Les séances autour du match sont placées automatiquement (jamais de séance lourde la veille ni le lendemain).'],
    ['À quoi sert le check-up rapide ?',
      'En 30 secondes, il note ton sommeil, ta forme et tes douleurs. La séance du jour est adaptée : une série en moins si tu es fatigué, une séance de récupération si la forme est basse. Il est proposé à la première ouverture de la journée.'],
    ['Comment déclarer une blessure ou ajouter les exercices du kiné ?',
      'Onglet Santé → « Ajouter une blessure ». Dans la fiche de la blessure, tu peux noter le diagnostic, les consignes, les rendez-vous et coller les notes du kiné : l’app repère les exercices et propose de les ajouter.'],
    ['Comment noter ce que je mange ?',
      'Onglet Nutrition → Repas du jour. Tape un aliment, scanne le code-barres d’un produit ou cherche-le par son nom.'],
    ['Comment voir ma progression ?',
      'Onglet Programme → Suivi : forme, charge d’entraînement, charges maximales estimées et tests.'],
    ['Comment rejoindre l’équipe de mon préparateur physique ?',
      'Il faut un compte. Onglet Programme → Équipe, puis entre le code à 6 caractères donné par ton préparateur. Tu choisis ensuite si tu partages ton suivi avec lui.'],
    ['Comment installer l’app sur l’écran d’accueil ?',
      'Sur iPhone : dans Safari, bouton Partager puis « Sur l’écran d’accueil ». Sur Android : menu ⋮ de Chrome puis « Installer l’application ». L’app marche ensuite hors connexion.'],
    ['Comment changer de langue ?',
      'Paramètres → Langue. Le changement est immédiat.'],
    ['Je change de téléphone, comment garder mes données ?',
      'Avec un compte : connecte-toi sur le nouveau téléphone, tout revient. Sans compte : Paramètres → Données → « Exporter », puis « Importer » le fichier sur le nouveau téléphone.'],
  ];

  /* ---------- Écrans ---------- */
  const BACK = { settings: 'Paramètres', help: 'Questions fréquentes', profile: 'Profil', 'c-profile': 'Profil' };
  const back = to => `<button class="link" data-action="tab" data-tab="${to}">← ${t(BACK[to] || 'Retour')}</button>`;
  const profileTab = () => (C.role() === 'coach' ? 'c-profile' : 'profile');

  function langCard() {
    const cur = RC.i18n.lang;
    return `<div class="card"><h2>🌐 ${t('Langue')}</h2>
      <div class="seg" role="radiogroup" aria-label="${C.h(t('Langue'))}">${Object.keys(RC.i18n.LANGS).map(l =>
        `<button role="radio" aria-checked="${l === cur}" class="${l === cur ? 'on' : ''}" data-action="s-lang" data-lang="${l}" lang="${l}">${RC.i18n.LANGS[l].label}</button>`).join('')}</div>
      <p class="hint">${t('Les fiches d’exercices et certains conseils sont encore en cours de traduction.')}</p></div>`;
  }

  function helpCard() {
    return `<div class="card"><h2>💬 ${t('Aide et contact')}</h2>
      <ul class="list">
        <li><button class="link" data-action="tab" data-tab="help">❓ ${t('Questions fréquentes')}</button></li>
        <li><button class="link" data-action="s-feedback">💡 ${t('Donner mon avis sur l’app')}</button></li>
        ${CONTACT ? `<li class="col"><span>✉️ ${t('Une question ? Écris-nous :')}</span><a href="mailto:${C.h(CONTACT)}">${C.h(CONTACT)}</a></li>` : ''}
      </ul></div>`;
  }

  function aboutCard() {
    return `<div class="card small"><h2>ℹ️ ${t('À propos')}</h2>
      <p>${t('Agôn – version {v}', { v: VERSION })}</p>
      <p><a href="privacy.html" target="_blank" rel="noopener">${t('Confidentialité')}</a></p>
      <p class="hint">${t('Conseils de préparation physique uniquement. Ne remplace pas un avis médical.')}</p></div>`;
  }

  // parts : cartes fournies par app.js (installation, rôle, compte, données), déjà en HTML.
  function renderSettings(parts) {
    return `<header class="top">${back(profileTab())}<h1>⚙️ ${t('Paramètres')}</h1></header>
      ${langCard()}
      ${parts.account || ''}
      ${parts.role || ''}
      ${parts.install || ''}
      ${helpCard()}
      ${parts.data || ''}
      ${aboutCard()}`;
  }

  function renderHelp() {
    return `<header class="top">${back('settings')}<h1>❓ ${t('Questions fréquentes')}</h1></header>
      <div class="card">${FAQ.map(([q, a]) => `<details class="faq"><summary>${t(q)}</summary><p>${t(a)}</p></details>`).join('')}</div>
      <div class="card"><h2>${t('Pas trouvé ta réponse ?')}</h2>
        ${CONTACT ? `<p>${t('Écris-nous :')} <a href="mailto:${C.h(CONTACT)}">${C.h(CONTACT)}</a></p>` : ''}
        <button class="btn secondary" data-action="s-feedback">💡 ${t('Donner mon avis sur l’app')}</button></div>`;
  }

  function renderFeedback() {
    const kinds = [['bug', '🐞', 'Un problème'], ['idee', '💡', 'Une idée'], ['question', '❓', 'Une question'], ['autre', '💬', 'Autre']];
    const online = C.CL.enabled && C.CL.user;
    return `<header class="top">${back(C.ui().fbFrom || 'settings')}<h1>💡 ${t('Donner mon avis')}</h1>
        <p class="muted small">${t('Ton avis nous aide à améliorer l’app. Merci !')}</p></header>
      <div class="card">
        <fieldset class="seg-field"><legend>${t('C’est à propos de…')}</legend><div class="seg">${kinds.map(([k, i, l]) =>
          `<button class="${fb.kind === k ? 'on' : ''}" aria-pressed="${fb.kind === k}" data-action="s-fb-kind" data-kind="${k}">${i} ${t(l)}</button>`).join('')}</div></fieldset>
        <fieldset class="seg-field"><legend>${t('Ta note pour l’app')} <span class="small muted">(${t('facultatif')})</span></legend>
          <div class="stars">${[1, 2, 3, 4, 5].map(n => `<button class="star ${n <= fb.rating ? 'on' : ''}" aria-pressed="${n <= fb.rating}" aria-label="${n}/5" data-action="s-fb-rate" data-n="${n}">★</button>`).join('')}</div></fieldset>
        <label>${t('Ton message')}<textarea id="fb-msg" rows="5" maxlength="4000" placeholder="${C.h(t('Ex. : sur la page Nutrition, je ne trouve pas…'))}">${C.h(fb.message)}</textarea></label>
        ${online ? `<label class="inline check-line"><input type="checkbox" id="fb-contact" ${fb.contactOk ? 'checked' : ''}><span>${t('Vous pouvez me répondre par e-mail')}</span></label>` : ''}
        <button class="btn big" data-action="s-fb-send" ${fb.sending ? 'disabled' : ''}>${t(fb.sending ? 'Envoi…' : 'Envoyer')}</button>
        <p class="hint">${online ? t('Ton message est enregistré avec l’écran d’où tu viens, la version de l’app et le type de téléphone. Rien d’autre.')
          : t('Sans compte, ton application e-mail s’ouvre avec le message prêt à envoyer.')}</p></div>`;
  }

  /* ---------- Envoi de l'avis ---------- */
  function platform() {
    const u = navigator.userAgent;
    return /iphone|ipad|ipod/i.test(u) ? 'iOS' : /android/i.test(u) ? 'Android' : /windows/i.test(u) ? 'Windows' : /mac/i.test(u) ? 'Mac' : 'autre';
  }
  function mailto(f) {
    const subject = 'Agôn – ' + t({ bug: 'Un problème', idee: 'Une idée', question: 'Une question', autre: 'Autre' }[f.kind]);
    const body = f.message + '\n\n---\n' + (f.rating ? t('Note') + ' : ' + f.rating + '/5\n' : '') + 'v' + VERSION + ' · ' + platform() + ' · ' + RC.i18n.lang + (f.screen ? ' · ' + f.screen : '');
    location.href = 'mailto:' + CONTACT + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  async function send() {
    fb.message = (document.getElementById('fb-msg') || {}).value || fb.message;
    const c = document.getElementById('fb-contact'); if (c) fb.contactOk = c.checked;
    if (!fb.message.trim()) return C.toast(t('Écris d’abord ton message.'));
    const f = { kind: fb.kind, rating: fb.rating || null, message: fb.message.trim(), screen: C.ui().fbFrom || '', app_version: VERSION, lang: RC.i18n.lang, platform: platform(), contact_ok: fb.contactOk };
    const done = () => { Object.assign(fb, { kind: 'idee', rating: 0, message: '', contactOk: false, sending: false }); C.go(C.ui().fbFrom || 'settings'); };
    if (!(C.CL.enabled && C.CL.user)) { if (!CONTACT) return C.toast(t('Envoi impossible pour le moment.')); mailto(f); done(); return; }
    fb.sending = true; C.render();
    try { await C.CL.feedback.send(f); C.toast(t('Merci ! Ton avis a bien été envoyé.')); done(); }
    catch (e) {
      fb.sending = false; C.render();
      // Hors ligne ou table absente : on propose l'e-mail plutôt que de perdre le message.
      if (CONTACT) C.toastAction(t('Envoi impossible. L’envoyer par e-mail ?'), t('E-mail'), () => { mailto(f); done(); });
      else C.toast(C.CL.message(e));
    }
  }

  /* ---------- Actions (data-action commençant par « s- ») ---------- */
  function action(a, b) {
    const ta = document.getElementById('fb-msg'); if (ta) fb.message = ta.value;
    // Changement de langue : on recharge l'app pour que tous les textes (y compris ceux calculés au démarrage) suivent.
    if (a === 's-lang') { if (b.dataset.lang === RC.i18n.lang) return; RC.i18n.set(b.dataset.lang); try { sessionStorage.setItem('agon.tab', 'settings'); } catch (e) { /* rien */ } location.reload(); }
    else if (a === 's-feedback') { const u = C.ui(); u.fbFrom = u.tab; C.go('feedback'); }
    else if (a === 's-fb-kind') { fb.kind = b.dataset.kind; C.render(); }
    else if (a === 's-fb-rate') { const n = Number(b.dataset.n); fb.rating = fb.rating === n ? 0 : n; C.render(); }
    else if (a === 's-fb-send') send();
  }

  RC.settings = {
    VERSION, FAQ,
    TABS: ['settings', 'help', 'feedback'],
    // ctx : { h, ui(), role(), CL, render(), go(tab), toast(msg), toastAction(msg, label, fn) }
    init(ctx) { C = ctx; },
    render(tab, parts) { return tab === 'help' ? renderHelp() : tab === 'feedback' ? renderFeedback() : renderSettings(parts || {}); },
    action,
  };
})();
