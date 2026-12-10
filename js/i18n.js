/* Traductions (français / anglais).
 *
 * Principe : le texte français sert de clé. On écrit t('Profil') au lieu de 'Profil'.
 *  - en français, t() rend le texte tel quel ;
 *  - en anglais, t() cherche la traduction dans js/i18n/en.js ; si elle manque, il rend le français
 *    (l'app ne casse jamais, un texte non traduit reste simplement en français).
 * Variables : t('Bonjour {nom}', { nom: 'Léa' }) ; la traduction garde les mêmes {noms}.
 * Langue : choisie dans Paramètres, gardée dans localStorage ('agon.lang'). Au premier lancement :
 * langue du téléphone (anglais si elle commence par « en », sinon français).
 * Ajouter une langue : créer js/i18n/xx.js qui remplit RC.I18N.xx, l'ajouter à LANGS et à index.html / sw.js. */
(function () {
  const RC = window.RC = window.RC || {};
  RC.I18N = RC.I18N || {};
  const KEY = 'agon.lang';
  const LANGS = { fr: { label: 'Français', locale: 'fr-CH' }, en: { label: 'English', locale: 'en-GB' } };
  const missing = new Set();

  function detect() {
    try { const s = localStorage.getItem(KEY); if (LANGS[s]) return s; } catch (e) { /* stockage bloqué */ }
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'fr';
    return /^en\b/i.test(nav) ? 'en' : 'fr';
  }
  let lang = detect();
  document.documentElement.lang = lang;

  const fill = (s, vars) => (vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m)) : s);

  function t(fr, vars) {
    if (lang === 'fr' || fr == null) return fill(fr, vars);
    const dict = RC.I18N[lang] || {};
    const tr = dict[fr];
    if (tr == null) { missing.add(fr); return fill(fr, vars); }
    return fill(tr, vars);
  }

  RC.i18n = {
    LANGS,
    get lang() { return lang; },
    locale: () => LANGS[lang].locale,
    set(l) {
      if (!LANGS[l]) return;
      lang = l; document.documentElement.lang = l;
      try { localStorage.setItem(KEY, l); } catch (e) { /* stockage bloqué */ }
    },
    // Pour la relecture : textes affichés sans traduction depuis l'ouverture de l'app (console : RC.i18n.missing()).
    missing: () => Array.from(missing),
  };
  RC.t = t;
})();
