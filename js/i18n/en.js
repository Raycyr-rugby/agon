/* Traductions anglaises. Clé = texte français exact (y compris apostrophes typographiques ’), valeur = anglais.
 * Anglais britannique, unités métriques. Garder les {variables} et les balises HTML identiques. Regrouper par écran. */
(function () {
  const RC = window.RC = window.RC || {};
  RC.I18N = RC.I18N || {};
  RC.I18N.en = Object.assign(RC.I18N.en || {}, {
    /* --- Barre de navigation --- */
    'Accueil': 'Home',
    'Santé': 'Health',
    'Nutrition': 'Nutrition',
    'Programme': 'Programme',
    'Profil': 'Profile',
    'Équipe': 'Team',
    'Documents': 'Documents',

    /* --- Paramètres --- */
    'Paramètres': 'Settings',
    'Retour': 'Back',
    'Langue': 'Language',
    'Langue : {l}': 'Language: {l}',
    'Les fiches d’exercices et certains conseils sont encore en cours de traduction.': 'Exercise sheets and some advice are still being translated.',
    'Aide et contact': 'Help and contact',
    'Questions fréquentes': 'FAQ',
    'Donner mon avis sur l’app': 'Give feedback on the app',
    'Une question ? Écris-nous :': 'A question? Write to us:',
    'À propos': 'About',
    'Agôn – version {v}': 'Agôn – version {v}',
    'Confidentialité': 'Privacy',
    'Conseils de préparation physique uniquement. Ne remplace pas un avis médical.': 'Strength and conditioning advice only. Not a substitute for medical advice.',
    // Données
    'Données': 'Data',
    'Tes données sont enregistrées dans ton compte et sur ce téléphone. Tu peux aussi exporter une copie.': 'Your data is saved in your account and on this phone. You can also export a copy.',
    'Les données restent sur ce téléphone. Exporte une sauvegarde régulièrement.': 'Your data stays on this phone. Export a backup regularly.',
    'Exporter': 'Export',
    'Importer': 'Import',
    'Tout effacer': 'Erase everything',
    // Compte
    'Compte': 'Account',
    'Connecté :': 'Signed in:',
    'Synchronisé': 'Synced',
    'Synchronisé à {h}': 'Synced at {h}',
    'Hors ligne : synchronisation au retour du réseau.': 'Offline: will sync when the connection is back.',
    'Synchronisation impossible : {err}': 'Sync failed: {err}',
    'Synchronisation automatique.': 'Automatic sync.',
    'Partager mes données pseudonymisées pour améliorer les programmes': 'Share my pseudonymised data to improve the programmes',
    'Sans nom, e-mail ni texte libre.': 'No name, email or free text.',
    'Ce qui est partagé': 'What is shared',
    'Si tu décoches, les données déjà partagées sont supprimées.': 'If you untick this, data already shared is deleted.',
    'Changer le mot de passe': 'Change password',
    'Se déconnecter': 'Sign out',
    'Supprimer mon compte': 'Delete my account',
    // Rôle
    'Rôle': 'Role',
    'Tu es en mode <b>joueur</b>.': 'You are in <b>player</b> mode.',
    'Tu es en mode <b>préparateur physique</b>.': 'You are in <b>S&amp;C coach</b> mode.',
    'Passer en mode préparateur physique': 'Switch to S&C coach mode',
    'Passer en mode joueur (m’entraîner)': 'Switch to player mode (train)',
    'Tes données des deux modes sont gardées.': 'Your data in both modes is kept.',
    // Installation
    'Installer {app}': 'Install {app}',
    'Installer {app} sur le téléphone': 'Install {app} on your phone',
    'Masquer': 'Hide',
    'Ouvrez ce site dans <b>Safari</b> (ou Chrome).': 'Open this site in <b>Safari</b> (or Chrome).',
    'Touchez le bouton <b>Partager</b> <span class="kbd">⬆︎</span> (en bas dans Safari, en haut à droite dans Chrome).': 'Tap the <b>Share</b> button <span class="kbd">⬆︎</span> (at the bottom in Safari, top right in Chrome).',
    'Faites défiler et touchez <b>Sur l\'écran d\'accueil</b>, puis <b>Ajouter</b>.': 'Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.',
    'Ouvrez ce site dans <b>Chrome</b>.': 'Open this site in <b>Chrome</b>.',
    'Touchez le menu <span class="kbd">⋮</span> en haut à droite.': 'Tap the <span class="kbd">⋮</span> menu at the top right.',
    'Touchez <b>Installer l\'application</b> (ou <b>Ajouter à l\'écran d\'accueil</b>).': 'Tap <b>Install app</b> (or <b>Add to Home screen</b>).',
    'L\'app s\'ouvre alors depuis l\'écran d\'accueil, en plein écran, et fonctionne sans réseau.': 'The app then opens from your home screen, full screen, and works offline.',

    /* --- Questions fréquentes --- */
    'Pas trouvé ta réponse ?': 'Didn’t find your answer?',
    'Écris-nous :': 'Write to us:',
    'Où sont enregistrées mes données ?': 'Where is my data stored?',
    'Sur ton téléphone. Si tu as un compte, elles sont aussi copiées dans ton compte et synchronisées automatiquement. Tu peux exporter une sauvegarde dans Paramètres → Données.':
      'On your phone. If you have an account, it is also copied to your account and synced automatically. You can export a backup in Settings → Data.',
    'Comment modifier mon poids, mon poste ou ma semaine type ?': 'How do I change my weight, position or typical week?',
    'Onglet Profil, bouton « Modifier » sur la fiche concernée. Le programme se recalcule tout seul.':
      'Profile tab, “Edit” button on the relevant card. Your programme updates automatically.',
    'Comment ajouter un match ou un tournoi ?': 'How do I add a match or a tournament?',
    'Profil → Calendrier → « Modifier ». Les séances autour du match sont placées automatiquement (jamais de séance lourde la veille ni le lendemain).':
      'Profile → Fixtures → “Edit”. Sessions around the match are planned automatically (never a heavy session the day before or after).',
    'À quoi sert le check-up rapide ?': 'What is the quick check-up for?',
    'En 30 secondes, il note ton sommeil, ta forme et tes douleurs. La séance du jour est adaptée : une série en moins si tu es fatigué, une séance de récupération si la forme est basse. Il est proposé à la première ouverture de la journée.':
      'In 30 seconds it records your sleep, how you feel and any pain. Today’s session is adjusted: one set fewer if you are tired, a recovery session if you are run down. It appears the first time you open the app each day.',
    'Comment déclarer une blessure ou ajouter les exercices du kiné ?': 'How do I log an injury or add my physio’s exercises?',
    'Onglet Santé → « Ajouter une blessure ». Dans la fiche de la blessure, tu peux noter le diagnostic, les consignes, les rendez-vous et coller les notes du kiné : l’app repère les exercices et propose de les ajouter.':
      'Health tab → “Add an injury”. On the injury card you can record the diagnosis, advice and appointments, and paste your physio’s notes: the app spots the exercises and offers to add them.',
    'Comment noter ce que je mange ?': 'How do I log what I eat?',
    'Onglet Nutrition → Repas du jour. Tape un aliment, scanne le code-barres d’un produit ou cherche-le par son nom.':
      'Nutrition tab → Today’s meals. Type a food, scan a product’s barcode or search for it by name.',
    'Comment voir ma progression ?': 'How do I see my progress?',
    'Onglet Programme → Suivi : forme, charge d’entraînement, charges maximales estimées et tests.':
      'Programme tab → Tracking: readiness, training load, estimated maxes and tests.',
    'Comment rejoindre l’équipe de mon préparateur physique ?': 'How do I join my S&C coach’s team?',
    'Il faut un compte. Onglet Programme → Équipe, puis entre le code à 6 caractères donné par ton préparateur. Tu choisis ensuite si tu partages ton suivi avec lui.':
      'You need an account. Programme tab → Team, then enter the 6-character code from your coach. You then choose whether to share your tracking with them.',
    'Comment installer l’app sur l’écran d’accueil ?': 'How do I install the app on my home screen?',
    'Sur iPhone : dans Safari, bouton Partager puis « Sur l’écran d’accueil ». Sur Android : menu ⋮ de Chrome puis « Installer l’application ». L’app marche ensuite hors connexion.':
      'On iPhone: in Safari, tap Share then “Add to Home Screen”. On Android: Chrome’s ⋮ menu then “Install app”. The app then works offline.',
    'Comment changer de langue ?': 'How do I change the language?',
    'Paramètres → Langue. Le changement est immédiat.': 'Settings → Language. The change is instant.',
    'Je change de téléphone, comment garder mes données ?': 'I’m changing phones. How do I keep my data?',
    'Avec un compte : connecte-toi sur le nouveau téléphone, tout revient. Sans compte : Paramètres → Données → « Exporter », puis « Importer » le fichier sur le nouveau téléphone.':
      'With an account: sign in on the new phone and everything comes back. Without an account: Settings → Data → “Export”, then “Import” the file on the new phone.',

    /* --- Donner mon avis --- */
    'Donner mon avis': 'Give feedback',
    'Ton avis nous aide à améliorer l’app. Merci !': 'Your feedback helps us improve the app. Thank you!',
    'C’est à propos de…': 'It’s about…',
    'Un problème': 'A problem',
    'Une idée': 'An idea',
    'Une question': 'A question',
    'Autre': 'Other',
    'Ta note pour l’app': 'Your rating for the app',
    'facultatif': 'optional',
    'Ton message': 'Your message',
    'Ex. : sur la page Nutrition, je ne trouve pas…': 'E.g. on the Nutrition page, I can’t find…',
    'Vous pouvez me répondre par e-mail': 'You can reply to me by email',
    'Envoyer': 'Send',
    'Envoi…': 'Sending…',
    'Ton message est enregistré avec l’écran d’où tu viens, la version de l’app et le type de téléphone. Rien d’autre.':
      'Your message is saved with the screen you came from, the app version and your type of phone. Nothing else.',
    'Sans compte, ton application e-mail s’ouvre avec le message prêt à envoyer.': 'Without an account, your email app opens with the message ready to send.',
    'Note': 'Rating',
    'Écris d’abord ton message.': 'Write your message first.',
    'Envoi impossible pour le moment.': 'Can’t send right now.',
    'Merci ! Ton avis a bien été envoyé.': 'Thank you! Your feedback has been sent.',
    'Envoi impossible. L’envoyer par e-mail ?': 'Couldn’t send. Send it by email?',
    'E-mail': 'Email',
    'Départ': 'Start',
    'Arrivée': 'Finish',
    'position de départ': 'start position',
    'position d’arrivée': 'finish position',
    'Photos d’exercices : Free Exercise DB (domaine public)': 'Exercise photos: Free Exercise DB (public domain)',
  });
})();
