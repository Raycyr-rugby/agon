# Agôn – préparation physique

Application web installable (PWA), en français, sans compte et sans serveur. Les données restent dans le navigateur du téléphone.

## Lancer en local (ordinateur)

```powershell
python -m http.server 8765 --directory C:\Users\RaymonddeRibains\Downloads\coach-rugby
```

Ouvrir ensuite http://localhost:8765.

## Structure

| Fichier | Rôle |
|---|---|
| `js/exercises.js` | Bibliothèque d'exercices : description, consignes, sécurité, contrainte par zone du corps (0-3) |
| `js/engine.js` | Moteur : phases de saison, semaine type, construction des séances, blessures, récupération, nutrition |
| `js/app.js` | Interface : choix du rôle, questionnaire, Accueil, Check-up rapide, Santé (blessures, RDV, exos du kiné), Nutrition, Programme (Semaine, Suivi, Équipe), Séance, Profil ; écrans du préparateur physique |
| `js/products.js` | Produits du commerce : lecture des codes-barres (caméra) et valeurs nutritives d'Open Food Facts |
| `js/vendor/` | Lecteur de code-barres pour les téléphones sans lecteur intégré (iPhone, Firefox) : barcode-detector + zxing-wasm, licence MIT |
| `js/team.js` | Résumé de progression partagé avec le préparateur (si le joueur l'accepte) et alertes |
| `js/cloud.js` | Compte, synchronisation, équipes, documents et fichiers (Supabase) |
| `js/photos.js` | Photo du bandeau « Aujourd'hui » pour chaque sport (Unsplash, Licence Unsplash) |
| `js/i18n.js`, `js/i18n/en.js` | Traductions : `t('texte français')` rend le texte dans la langue choisie ; la clé est le texte français, la traduction anglaise est dans `en.js` (si elle manque, le français s'affiche). `RC.i18n.missing()` dans la console liste les textes affichés sans traduction |
| `js/i18n/en-app.js` | Traductions anglaises de tous les écrans et des messages du moteur (`_t()` dans le code = même fonction que `t()`) |
| `js/i18n/en-exercises.js` | Bibliothèque d'exercices en anglais, par identifiant ; appliquée au chargement si la langue est l'anglais (`js/exercises.js` reste en français) |
| `js/settings.js` | Paramètres (langue, compte, rôle, installation, données, à propos), questions fréquentes, contact et « Donner mon avis » |
| `tools/icone/` | Icône de l'appli, écran de lancement et bandeau d'accueil (couronne de laurier + Alpha) : sources et export PNG |
| `sw.js` | Fonctionnement hors ligne. Changer `CACHE` à chaque mise à jour |

## Règles principales du moteur

- **Phases** calculées à partir du calendrier : préparation générale (> 8 semaines avant la compétition), force (5-8), puissance & vitesse (2-4), affûtage (1), saison – maintien (semaine avec match), saison – semaine sans match, transition.
- **Semaine allégée** à 9 et 5 semaines de la compétition (jamais pendant les 3 premières semaines).
- **Placement autour du match** : jamais de séance lourde la veille (MD-1) ni le lendemain (MD+1) ; force bas du corps à MD-4/-5 ; activation à MD-1 ; récupération à MD+1.
- **Blessures** : chaque stade (aigu, rééducation, réathlétisation, retour) autorise une contrainte maximale sur la zone (0, 1, 2, 3). Douleur ≥ 5/10 = un niveau de moins. Un exercice trop contraignant est remplacé ou retiré ; un bloc de soins est ajouté.
- **Forme du jour** : sommeil, énergie, courbatures, stress, moral → score 0-100. Moyen = une série en moins. Bas = séance de récupération proposée.
- **Charges** : % du max (squat, développé couché, soulevé de terre), ajustées par le RPE saisi.

## Navigation et check-up rapide
- Barre du bas (joueur) : **Accueil**, **Santé**, **Nutrition**, **Programme** (Semaine / Suivi / Équipe), **Profil**. L'accueil résume et renvoie vers chaque page.
- **Check-up rapide** : proposé automatiquement à la première ouverture du jour (une fois par jour, bouton « Passer pour aujourd'hui »). Les jours de séance, s'il n'est pas fait, une carte d'avertissement reste sur l'accueil. Contenu : sommeil, forme, douleur de chaque blessure, « Du nouveau ? » (stade, diagnostic, consignes, guérie), nouvelle douleur, rendez-vous, exos du kiné du jour.
- **Fiche blessure** (Santé) : stade, douleur, diagnostic (quoi, par qui, quand), consignes, interdits, exos du kiné, rendez-vous, historique.
- **Notes du soignant** : prise de notes libre ; l'app repère les exercices (une ligne avec un dosage « 3x12 », « 3x30s » ou une fréquence « tous les jours », « 3 fois par semaine », « à chaque séance ») et propose de les ajouter (`RC.parseKineNotes`).
- **Exos du kiné** : nom, dosage, fréquence. Après l'ajout, le joueur choisit : **dans mes séances** (ils remplacent le protocole automatique dans le bloc « Soins » des séances ; ceux à faire tous les jours ou x fois par semaine sont aussi en liste à cocher sur l'accueil) ou **mini-programme à part** (liste à cocher chaque jour, hors séances). Les notes et interdits s'affichent en haut de chaque séance.
- **RDV** : bouton « 📲 Agenda » qui crée un fichier .ics (rappel 2 h avant) que le téléphone ajoute à son calendrier.
- Données rangées dans le profil (`injuries[].diag/advice/restrictions/exos/exoMode/history`, `appts`), `state.rehabDone` et `state.cuPrompted` : pas de changement de la base Supabase.
- Ergonomie : heuristiques de Nielsen, zones à toucher ≥ 44 px, 5 onglets maximum, focus clavier visible, suppression annulable.

## Bilans de séance
- Après chaque séance perso, entraînement d'équipe ou match : ressenti (1-5), durée, effort (RPE 1-10), douleurs par zone (côté, intensité, moment), commentaire. Pour l'équipe : participation et niveau de contact.
- Douleur ≥ 4/10 hors blessure déclarée : la zone est ménagée 7 jours (stade rééducation ; ≥ 7/10, ou ≥ 5/10 après un choc : stade aigu). Une note de 0 à 3 au check-in du matin lève la restriction. La douleur peut être transformée en blessure.
- Charge = RPE × minutes (sRPE). Charge des 7 jours > 1,5 × la moyenne des 4 semaines (après 3 semaines de données) : séances perso allégées.
- Entraînement d'équipe d'effort ≥ 8 ou à plein contact : la séance de force ou de vitesse du lendemain est allégée.

## Joueur ou préparateur physique
Au démarrage (« Commencer »), l'utilisateur choisit son rôle ; il peut changer plus tard dans le Profil.

**Préparateur physique** (compte obligatoire) – onglets Équipe, Documents, Profil :
- Crée une ou plusieurs équipes ; chaque équipe a un code à 6 caractères (bouton « Inviter les joueurs » : message prêt à envoyer dans le groupe de l'équipe). « Nouveau code » rend l'ancien inutilisable.
- **Documents** : programmes (même format que le programme importé : texte ou CSV, vérification des exercices reconnus) et documents à consulter (texte, PDF ou photo, 10 Mo max). Destinataires : toute l'équipe, avants ou trois-quarts.
- **Suivi** des joueurs qui l'acceptent : forme du jour, charge (sRPE, rapport aigu/chronique), assiduité, charges max estimées, tests, blessures, séances des 6 dernières semaines. Alertes triées : forme basse, charge en pic, douleur ≥ 6/10, blessure, inactivité > 7 jours.
- **Conseils** : messages au joueur (lu / non lu), seulement aux joueurs qui partagent leur suivi.

**Joueur** – étape « Ton équipe » du questionnaire, ou Profil → Mon équipe :
- Rejoint avec le code. Le préparateur voit seulement son prénom, sauf s'il coche « mon préparateur peut voir ma progression » (`js/team.js` : liste exacte des champs). Décocher efface le suivi partagé.
- « Suivre ce programme » : le programme du préparateur remplace le programme importé (l'ancien est gardé et revient si le joueur arrête). Il est adapté à chaque joueur par le moteur du programme importé : % convertis avec ses maxima, exercices incompatibles avec ses blessures signalés et remplacés, bloc de soins, alertes veille/lendemain de match, compléments manquants. Modifié par le préparateur : mis à jour automatiquement.
- Conseils reçus : carte sur « Aujourd'hui » et onglet Équipe (pastille si non lu).

## Comptes et base d'apprentissage (Supabase)
- Mise en place : voir `SUPABASE.md`. Sans configuration (`js/config.js` vide), l'app fonctionne sans compte.
- Connexion e-mail + mot de passe, confirmation de l'adresse, mot de passe oublié, session gardée sur le téléphone.
- Données synchronisées dans le compte (table `user_state`), lisibles uniquement par leur propriétaire (Row Level Security).
- Partage facultatif de données pseudonymisées (`js/research.js` : liste exacte des champs), retrait et suppression du compte depuis le Profil.
- Politique de confidentialité : `privacy.html`.

## Journal alimentaire (facultatif)
- Aujourd'hui → « Noter mes repas » : petit-déjeuner, déjeuner, collation, dîner, en texte libre avec quantités approximatives (« 2 œufs », « 150 g de riz », « 1 cs d'huile »). Sans quantité : une portion moyenne.
- Produits emballés : chaque repas a un bouton **📷 Scanner** (code-barres lu par la caméra, ou chiffres tapés à la main) et **🔍 Chercher** (par nom). Les valeurs viennent d'[Open Food Facts](https://ch.openfoodfacts.org), base libre (ODbL) qui contient beaucoup de produits Migros, Coop, Denner… Migros et Coop n'ouvrent pas leurs propres données aux applis. La quantité se donne en portions ou en grammes ; le produit est ajouté au texte du repas (« 2 portions Farmer Crunchy Honig Migros ») et gardé dans « Mes produits » (`state.products`) pour la prochaine fois. Produit inconnu : on l'écrit en texte libre.
- Lecture du code-barres : lecteur intégré du navigateur sur Android (Chrome) ; sinon le lecteur inclus dans `js/vendor/` est chargé à la demande (environ 1 Mo, une seule fois).
- Base d'environ 170 aliments courants (`js/foods.js`, valeurs moyennes pour 100 g, d'après les tables Ciqual). Estimations seulement.
- Besoins du jour : métabolisme de base (Mifflin-St Jeor) × activité selon le type de journée (repos 1,55 ; entraînement 1,8 ; veille 1,65 ; match 1,9). Protéines 1,6-2,2 g/kg ; glucides selon le jour ; lipides 20-35 % de l'énergie.

## Programme importé

Étape « Programme existant » du questionnaire (ou Profil → Programme importé). Format texte :

```
## Semaine 1            (facultatif : programme sur plusieurs semaines)
# Lundi – Force bas      (ou « # Séance A » : l'app choisit un jour libre, loin du match)
Squat arrière : 4x5 @ 120 kg
Développé couché : 4x6 @ 75%   (converti en kg avec les maxima)
```

Tableau CSV (export Excel) : `semaine ; jour ; séance ; exercice ; séries ; répétitions ; charge ; notes`.
Un PDF ou une photo est gardé dans le navigateur (IndexedDB) pour consultation, sans analyse.

L'app suit le programme importé et ajoute : alertes blessures (avec un exercice de remplacement), alertes de placement (veille ou lendemain de match), compléments manquants (Nordic, cou, réceptions pour les joueuses) et bloc de soins.

## Sexe

Femmes : bloc « prévention genou » (réceptions, risque de LCA plus élevé), travail du cou renforcé, conseils fer / RED-S, suivi facultatif des symptômes du cycle dans le bilan du jour, alerte grossesse / post-partum.

## Paramètres, aide et langue
- Roue ⚙️ en haut du Profil (joueur et préparateur) : **Paramètres** = langue (français / anglais), compte, rôle, installation, données (export, import, effacement), aide et contact, à propos (version).
- Changer de langue recharge l'app (les listes calculées au démarrage suivent la langue). Les données enregistrées (types de blessure, plats…) restent en français et sont traduites à l'affichage.
- Langue : au premier lancement, celle du téléphone ; ensuite le choix fait dans Paramètres (gardé dans `localStorage`, clé `agon.lang`). Dates et heures suivent la langue.
- **Questions fréquentes** : liste dans `js/settings.js` (`FAQ`), traduction dans `js/i18n/en.js`.
- **Donner mon avis** : avec un compte, l'avis est enregistré dans la table Supabase `feedback` (insertion seule, lecture dans le tableau de bord Supabase → Table Editor). Sans compte ou en cas d'échec : e-mail prérempli vers l'adresse `contact` de `js/config.js`.
- Traduire un écran : entourer chaque texte de `t('…')` et ajouter la ligne dans `js/i18n/en.js`. Variables : `t('Synchronisé à {h}', { h })`.
