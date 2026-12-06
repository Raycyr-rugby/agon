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
| `js/app.js` | Interface : questionnaire, Aujourd'hui, Semaine, Séance, Suivi, Profil |
| `sw.js` | Fonctionnement hors ligne. Changer `CACHE` à chaque mise à jour |

## Règles principales du moteur

- **Phases** calculées à partir du calendrier : préparation générale (> 8 semaines avant la compétition), force (5-8), puissance & vitesse (2-4), affûtage (1), saison – maintien (semaine avec match), saison – semaine sans match, transition.
- **Semaine allégée** à 9 et 5 semaines de la compétition (jamais pendant les 3 premières semaines).
- **Placement autour du match** : jamais de séance lourde la veille (MD-1) ni le lendemain (MD+1) ; force bas du corps à MD-4/-5 ; activation à MD-1 ; récupération à MD+1.
- **Blessures** : chaque stade (aigu, rééducation, réathlétisation, retour) autorise une contrainte maximale sur la zone (0, 1, 2, 3). Douleur ≥ 5/10 = un niveau de moins. Un exercice trop contraignant est remplacé ou retiré ; un bloc de soins est ajouté.
- **Forme du jour** : sommeil, énergie, courbatures, stress, moral → score 0-100. Moyen = une série en moins. Bas = séance de récupération proposée.
- **Charges** : % du max (squat, développé couché, soulevé de terre), ajustées par le RPE saisi.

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
