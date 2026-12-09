# Mise en place des comptes (Supabase)

Tant que `js/config.js` est vide, l'app fonctionne sans compte (données sur le téléphone seulement).
Ces étapes se font une seule fois, dans le tableau de bord Supabase (https://supabase.com/dashboard).

## 1. Créer le projet
1. Crée un compte Supabase (gratuit), puis **New project**.
2. Nom : `agon`. Mot de passe de la base : génère-le et garde-le dans ton gestionnaire de mots de passe (l'app n'en a pas besoin).
3. Région : **Central EU (Frankfurt)** – les données restent dans l'UE.

## 2. Créer les tables et les règles d'accès
1. Menu **SQL Editor** → **New query**.
2. Colle tout le contenu de `supabase/schema.sql`, puis **Run**. Résultat attendu : « Success. No rows returned ».
3. Contrôle : **Table Editor** montre `user_state`, `research_consent`, `research_events`, `teams`, `team_members`, `team_docs`,
   `player_progress`, `coach_notes`, chacune avec le badge « RLS enabled ». **Storage** montre le dossier privé `team-docs` (fichiers des préparateurs, 10 Mo max).
4. **Mise à jour de l'app** (équipes et préparateur physique) : relancer simplement tout le fichier `supabase/schema.sql`. Le script ne touche pas aux données existantes.
5. **Mise à jour « le préparateur peut aussi jouer dans son équipe »** : même chose, relancer tout `supabase/schema.sql`. Tant que ce n'est pas fait, l'app affiche « Ta base Supabase n'est pas à jour » quand un préparateur essaie de rejoindre sa propre équipe.

## 3. Réglages de connexion (menu Authentication)
1. **Sign In / Providers → Email** :
   - Email : activé. **Confirm email** : activé (l'adresse est vérifiée avant la première connexion).
   - Minimum password length : **8**. Password requirements : **Letters and digits**.
2. **URL Configuration** :
   - Site URL : `https://raycyr-rugby.github.io/agon/`
   - Redirect URLs : ajoute `https://raycyr-rugby.github.io/agon/` et `http://localhost:8765/` (tests sur l'ordinateur).
3. **Sessions** : laisse les valeurs par défaut (session gardée, jeton renouvelé automatiquement).

## 4. E-mails en français (Authentication → Emails → Templates)
**Confirm signup** – sujet : `Confirme ton adresse – Agôn`
```html
<h2>Bienvenue sur Agôn</h2>
<p>Clique sur le lien pour confirmer ton adresse et ouvrir l'app :</p>
<p><a href="{{ .ConfirmationURL }}">Confirmer mon adresse</a></p>
<p>Si tu n'as pas créé de compte, ignore cet e-mail.</p>
```
**Reset password** – sujet : `Nouveau mot de passe – Agôn`
```html
<h2>Mot de passe oublié</h2>
<p>Clique sur le lien pour choisir un nouveau mot de passe. Le lien est valable 1 heure.</p>
<p><a href="{{ .ConfirmationURL }}">Choisir un nouveau mot de passe</a></p>
<p>Si tu n'as rien demandé, ignore cet e-mail : ton mot de passe ne change pas.</p>
```

## 5. Envoi des e-mails à l'équipe (important)
Le service d'e-mails intégré de Supabase sert aux tests : il envoie peu d'e-mails par heure et, sur les nouveaux projets,
seulement aux membres de l'équipe du projet Supabase (à vérifier dans Authentication → Emails → SMTP Settings).
Pour inviter l'équipe, branche un service d'e-mails (SMTP) :
- **Brevo** (gratuit, 300 e-mails par jour) ou **Resend** (gratuit, 3 000 par mois, demande un nom de domaine).
- Authentication → Emails → **SMTP Settings** → Enable custom SMTP : hôte, port, utilisateur et mot de passe donnés par le service.
- Le mot de passe SMTP reste dans Supabase : il ne va jamais dans le code de l'app.

## 6. Relier l'app
1. **Project Settings → API Keys** : copie la clé **publishable** (`sb_publishable_…`) – ou, sur un ancien projet, la clé **anon**.
2. **Project Settings → Data API** (ou bouton **Connect**) : copie la **Project URL** (`https://xxxx.supabase.co`).
3. Mets-les dans `js/config.js` (avec l'adresse de contact pour la page de confidentialité).

La clé publishable est publique par conception : elle est visible dans toute app web. La protection vient des règles
d'accès (RLS) du point 2. **Ne jamais** mettre la clé `secret` / `service_role` dans l'app.

## 7. Lire la base d'apprentissage
Table Editor → `research_events` (ou la vue `research_sessions`), ou SQL Editor. Exemple : douleur moyenne selon l'effort.
```sql
select round(rpe) as rpe, count(*) as seances, round(avg(max_pain), 1) as douleur_moyenne
from public.research_sessions where rpe is not null group by 1 order by 1;
```
