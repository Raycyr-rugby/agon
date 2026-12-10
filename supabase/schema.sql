-- Agôn : schéma Supabase.
-- À coller dans Supabase → SQL Editor → New query, puis « Run ». Le script peut être relancé sans risque.
--
-- 1. user_state        : les données de chaque utilisateur (profil, séances, bilans, repas), lisibles par lui seul.
-- 2. research_consent  : le choix de partage pour la base d'apprentissage, et le pseudonyme (pid) associé.
-- 3. research_events   : les données pseudonymisées partagées (sans nom, e-mail ni texte libre).
-- 4. Équipes (préparateur physique) : teams, team_members, team_docs, player_progress, coach_notes,
--    et le dossier de fichiers « team-docs » (PDF, photos) – voir la fin du fichier.

-- ---------- 1. Données de l'utilisateur ----------
create table if not exists public.user_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;

drop policy if exists "state_select_own" on public.user_state;
drop policy if exists "state_insert_own" on public.user_state;
drop policy if exists "state_update_own" on public.user_state;
drop policy if exists "state_delete_own" on public.user_state;
create policy "state_select_own" on public.user_state for select to authenticated using (auth.uid() = user_id);
create policy "state_insert_own" on public.user_state for insert to authenticated with check (auth.uid() = user_id);
create policy "state_update_own" on public.user_state for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "state_delete_own" on public.user_state for delete to authenticated using (auth.uid() = user_id);

-- ---------- 2. Consentement au partage ----------
create table if not exists public.research_consent (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  share      boolean not null default false,
  pid        uuid not null default gen_random_uuid(),   -- pseudonyme : seul lien entre le compte et les données partagées
  consent_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.research_consent enable row level security;

drop policy if exists "consent_select_own" on public.research_consent;
drop policy if exists "consent_insert_own" on public.research_consent;
drop policy if exists "consent_update_own" on public.research_consent;
create policy "consent_select_own" on public.research_consent for select to authenticated using (auth.uid() = user_id);
create policy "consent_insert_own" on public.research_consent for insert to authenticated with check (auth.uid() = user_id);
create policy "consent_update_own" on public.research_consent for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- 3. Données partagées (pseudonymisées) ----------
create table if not exists public.research_events (
  pid        uuid not null,
  ref        text not null,                 -- identifiant de l'élément (ex. « log:2027-01-12|FORCE_BAS »)
  kind       text not null,                 -- profile, session, wellness, test, injury, food
  payload    jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (pid, ref)
);
alter table public.research_events enable row level security;

-- Le pseudonyme de l'utilisateur connecté, seulement s'il a accepté le partage.
create or replace function public.my_share_pid() returns uuid
language sql stable security definer set search_path = public as $$
  select pid from public.research_consent where user_id = auth.uid() and share
$$;

drop policy if exists "research_select_own" on public.research_events;
drop policy if exists "research_insert_own" on public.research_events;
drop policy if exists "research_update_own" on public.research_events;
create policy "research_select_own" on public.research_events for select to authenticated using (pid = public.my_share_pid());
create policy "research_insert_own" on public.research_events for insert to authenticated with check (pid = public.my_share_pid());
create policy "research_update_own" on public.research_events for update to authenticated using (pid = public.my_share_pid()) with check (pid = public.my_share_pid());

-- Retrait du consentement : supprime les données partagées et change le pseudonyme.
create or replace function public.research_withdraw() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.research_events where pid = (select pid from public.research_consent where user_id = auth.uid());
  update public.research_consent set share = false, consent_at = null, pid = gen_random_uuid(), updated_at = now()
    where user_id = auth.uid();
end $$;

-- Suppression du compte : données partagées, données personnelles (cascade) et compte de connexion.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  -- Équipes, documents, suivi et conseils : supprimés en cascade avec le compte (fichiers effacés par l'app avant).
  delete from public.research_events where pid = (select pid from public.research_consent where user_id = auth.uid());
  delete from auth.users where id = auth.uid();
end $$;

-- ---------- Droits ----------
revoke all on public.user_state, public.research_consent, public.research_events from anon;
grant select, insert, update, delete on public.user_state to authenticated;
grant select, insert, update on public.research_consent to authenticated;
grant select, insert, update on public.research_events to authenticated;
revoke execute on function public.my_share_pid(), public.research_withdraw(), public.delete_my_account() from public, anon;
grant execute on function public.my_share_pid(), public.research_withdraw(), public.delete_my_account() to authenticated;

-- ---------- Vue d'analyse (lecture par l'administrateur dans le tableau de bord Supabase) ----------
create or replace view public.research_sessions with (security_invoker = true) as
select pid,
       payload->>'date'                 as date,
       payload->>'type'                 as type,
       payload->>'phase'                as phase,
       (payload->>'rpe')::numeric       as rpe,
       (payload->>'minutes')::numeric   as minutes,
       (payload->>'feel')::numeric      as feel,
       (payload->>'maxPain')::numeric   as max_pain,
       payload->'pains'                 as pains
from public.research_events where kind = 'session';
revoke all on public.research_sessions from anon, authenticated;

-- =====================================================================================================
-- ---------- 4. Équipes : le préparateur physique partage des documents et suit les joueurs ----------
-- Principe :
--  * Le préparateur crée une équipe (create_team) et reçoit un code à 6 caractères à donner aux joueurs.
--  * Le joueur rejoint avec ce code (join_team). Le préparateur voit alors son prénom, rien d'autre.
--    Le préparateur peut lui aussi rejoindre sa propre équipe comme joueur, s'il s'entraîne avec elle.
--  * Documents (team_docs) : programmes (intégrés aux séances de chaque joueur) et documents à consulter.
--  * Suivi (player_progress) : un résumé que l'app du joueur envoie SEULEMENT s'il a coché
--    « mon préparateur peut voir ma progression » (share_progress). Décocher efface le résumé.
--  * Conseils (coach_notes) : messages du préparateur, seulement aux joueurs qui partagent leur suivi.
-- =====================================================================================================

create table if not exists public.teams (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  club       text check (char_length(club) <= 80),
  code       text not null unique,
  coach_id   uuid not null references auth.users (id) on delete cascade,
  coach_name text check (char_length(coach_name) <= 80),
  created_at timestamptz not null default now()
);
alter table public.teams enable row level security;

create table if not exists public.team_members (
  team_id        uuid not null references public.teams (id) on delete cascade,
  user_id        uuid not null references auth.users (id) on delete cascade,
  display_name   text not null default '' check (char_length(display_name) <= 80),
  share_progress boolean not null default false,
  share_at       timestamptz,
  joined_at      timestamptz not null default now(),
  primary key (team_id, user_id)
);
alter table public.team_members enable row level security;

create table if not exists public.team_docs (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid not null references public.teams (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 120),
  kind         text not null default 'doc' check (kind in ('program', 'doc')),
  body         text not null default '' check (char_length(body) <= 50000),  -- programme (texte / CSV) ou consignes
  program_kind text not null default 'text' check (program_kind in ('text', 'csv')),
  start_date   date,
  audience     text not null default 'all' check (audience in ('all', 'avants', 'trois-quarts')),
  file_path    text,                                -- fichier joint dans le dossier « team-docs » : <team_id>/<nom>
  file_name    text,
  file_type    text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.team_docs enable row level security;

create table if not exists public.player_progress (
  team_id    uuid not null,
  user_id    uuid not null,
  summary    jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (team_id, user_id),
  foreign key (team_id, user_id) references public.team_members (team_id, user_id) on delete cascade
);
alter table public.player_progress enable row level security;

create table if not exists public.coach_notes (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references public.teams (id) on delete cascade,
  player_id  uuid not null references auth.users (id) on delete cascade,
  author_id  uuid not null references auth.users (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at    timestamptz
);
alter table public.coach_notes enable row level security;
create index if not exists coach_notes_player on public.coach_notes (player_id, created_at desc);

-- Fonctions d'aide (security definer : évitent les boucles entre règles d'accès).
create or replace function public.is_team_coach(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.teams where id = t and coach_id = auth.uid())
$$;
create or replace function public.is_team_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where team_id = t and user_id = auth.uid())
$$;
create or replace function public.is_sharing(t uuid, u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where team_id = t and user_id = u and share_progress)
$$;

-- Équipes : visibles par le préparateur et les membres ; modifiables par le préparateur.
drop policy if exists "teams_select" on public.teams;
drop policy if exists "teams_update" on public.teams;
drop policy if exists "teams_delete" on public.teams;
create policy "teams_select" on public.teams for select to authenticated using (coach_id = auth.uid() or public.is_team_member(id));
create policy "teams_update" on public.teams for update to authenticated using (coach_id = auth.uid()) with check (coach_id = auth.uid());
create policy "teams_delete" on public.teams for delete to authenticated using (coach_id = auth.uid());

-- Membres : chacun voit sa ligne ; le préparateur voit les membres de ses équipes.
-- Le joueur change seulement son prénom et son accord de suivi ; il peut quitter ; le préparateur peut retirer un membre.
drop policy if exists "members_select" on public.team_members;
drop policy if exists "members_update_own" on public.team_members;
drop policy if exists "members_delete" on public.team_members;
create policy "members_select" on public.team_members for select to authenticated using (user_id = auth.uid() or public.is_team_coach(team_id));
create policy "members_update_own" on public.team_members for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "members_delete" on public.team_members for delete to authenticated using (user_id = auth.uid() or public.is_team_coach(team_id));

-- Documents : lus par les membres, écrits par le préparateur.
drop policy if exists "docs_select" on public.team_docs;
drop policy if exists "docs_insert" on public.team_docs;
drop policy if exists "docs_update" on public.team_docs;
drop policy if exists "docs_delete" on public.team_docs;
create policy "docs_select" on public.team_docs for select to authenticated using (public.is_team_coach(team_id) or public.is_team_member(team_id));
create policy "docs_insert" on public.team_docs for insert to authenticated with check (public.is_team_coach(team_id));
create policy "docs_update" on public.team_docs for update to authenticated using (public.is_team_coach(team_id)) with check (public.is_team_coach(team_id));
create policy "docs_delete" on public.team_docs for delete to authenticated using (public.is_team_coach(team_id));

-- Suivi : écrit par le joueur s'il a donné son accord ; lu par lui et par le préparateur tant que l'accord dure.
drop policy if exists "progress_select" on public.player_progress;
drop policy if exists "progress_insert" on public.player_progress;
drop policy if exists "progress_update" on public.player_progress;
drop policy if exists "progress_delete" on public.player_progress;
create policy "progress_select" on public.player_progress for select to authenticated
  using (user_id = auth.uid() or (public.is_team_coach(team_id) and public.is_sharing(team_id, user_id)));
create policy "progress_insert" on public.player_progress for insert to authenticated with check (user_id = auth.uid() and public.is_sharing(team_id, user_id));
create policy "progress_update" on public.player_progress for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_sharing(team_id, user_id));
create policy "progress_delete" on public.player_progress for delete to authenticated using (user_id = auth.uid());

-- Conseils : écrits par le préparateur aux joueurs qui partagent leur suivi ; lus par le joueur concerné.
drop policy if exists "notes_select" on public.coach_notes;
drop policy if exists "notes_insert" on public.coach_notes;
drop policy if exists "notes_update" on public.coach_notes;
drop policy if exists "notes_delete" on public.coach_notes;
create policy "notes_select" on public.coach_notes for select to authenticated using (player_id = auth.uid() or public.is_team_coach(team_id));
create policy "notes_insert" on public.coach_notes for insert to authenticated
  with check (author_id = auth.uid() and public.is_team_coach(team_id) and public.is_sharing(team_id, player_id));
create policy "notes_update" on public.coach_notes for update to authenticated using (player_id = auth.uid()) with check (player_id = auth.uid());
create policy "notes_delete" on public.coach_notes for delete to authenticated using (author_id = auth.uid() or player_id = auth.uid());

-- Accord retiré : le résumé de suivi est effacé tout de suite.
create or replace function public.on_share_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.share_progress then
    delete from public.player_progress where team_id = new.team_id and user_id = new.user_id;
  end if;
  return new;
end $$;
drop trigger if exists team_members_share on public.team_members;
create trigger team_members_share after update of share_progress on public.team_members
  for each row execute function public.on_share_change();

-- Créer une équipe (code unique sans caractères ambigus : pas de 0/O, 1/I).
create or replace function public.create_team(p_name text, p_club text, p_coach_name text) returns public.teams
language plpgsql security definer set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c text; t public.teams;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if (select count(*) from public.teams where coach_id = auth.uid()) >= 10 then raise exception 'too many teams'; end if;
  loop
    c := '';
    for i in 1..6 loop c := c || substr(alphabet, 1 + floor(random() * 32)::int, 1); end loop;
    exit when not exists (select 1 from public.teams where code = c);
  end loop;
  insert into public.teams (name, club, code, coach_id, coach_name)
    values (trim(p_name), nullif(trim(coalesce(p_club, '')), ''), c, auth.uid(), nullif(trim(coalesce(p_coach_name, '')), ''))
    returning * into t;
  return t;
end $$;

-- Rejoindre une équipe avec son code. Le préparateur peut aussi rejoindre sa propre équipe comme joueur
-- (il s'entraîne avec elle et apparaît dans la liste des joueurs, comme les autres).
create or replace function public.join_team(p_code text, p_name text) returns json
language plpgsql security definer set search_path = public as $$
declare t public.teams;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into t from public.teams where code = upper(trim(p_code));
  if t.id is null then raise exception 'team_not_found'; end if;
  insert into public.team_members (team_id, user_id, display_name)
    values (t.id, auth.uid(), left(trim(coalesce(p_name, '')), 80))
    on conflict (team_id, user_id) do update set display_name = excluded.display_name;
  return json_build_object('id', t.id, 'name', t.name, 'club', t.club, 'coach_name', t.coach_name);
end $$;

-- Nouveau code (si le code a circulé en dehors de l'équipe). Les membres actuels restent.
create or replace function public.new_team_code(p_team uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c text;
begin
  if not public.is_team_coach(p_team) then raise exception 'not allowed'; end if;
  loop
    c := '';
    for i in 1..6 loop c := c || substr(alphabet, 1 + floor(random() * 32)::int, 1); end loop;
    exit when not exists (select 1 from public.teams where code = c);
  end loop;
  update public.teams set code = c where id = p_team;
  return c;
end $$;

-- Droits : le joueur ne modifie que son prénom et son accord ; le préparateur ne change que les textes de l'équipe.
revoke all on public.teams, public.team_members, public.team_docs, public.player_progress, public.coach_notes from anon;
revoke insert, update on public.teams, public.team_members from authenticated;
grant select, delete on public.teams to authenticated;
grant update (name, club, coach_name) on public.teams to authenticated;
grant select, delete on public.team_members to authenticated;
grant update (display_name, share_progress, share_at) on public.team_members to authenticated;
grant select, insert, update, delete on public.team_docs to authenticated;
grant select, insert, update, delete on public.player_progress to authenticated;
grant select, insert, delete on public.coach_notes to authenticated;
revoke update on public.coach_notes from authenticated;
grant update (read_at) on public.coach_notes to authenticated;
revoke execute on function public.is_team_coach(uuid), public.is_team_member(uuid), public.is_sharing(uuid, uuid),
  public.create_team(text, text, text), public.join_team(text, text), public.new_team_code(uuid) from public, anon;
grant execute on function public.is_team_coach(uuid), public.is_team_member(uuid), public.is_sharing(uuid, uuid),
  public.create_team(text, text, text), public.join_team(text, text), public.new_team_code(uuid) to authenticated;
revoke execute on function public.on_share_change() from public, anon, authenticated;

-- ---------- Fichiers des documents d'équipe (PDF, photos), 10 Mo maximum ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-docs', 'team-docs', false, 10485760,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'text/plain', 'text/csv'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Chemin d'un fichier : <id de l'équipe>/<nom>. Lu par les membres, écrit et supprimé par le préparateur.
create or replace function public.team_of_path(p text) returns uuid
language sql immutable as $$
  select case when split_part(p, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(p, '/', 1)::uuid end
$$;
drop policy if exists "team_files_select" on storage.objects;
drop policy if exists "team_files_insert" on storage.objects;
drop policy if exists "team_files_update" on storage.objects;
drop policy if exists "team_files_delete" on storage.objects;
create policy "team_files_select" on storage.objects for select to authenticated
  using (bucket_id = 'team-docs' and (public.is_team_coach(public.team_of_path(name)) or public.is_team_member(public.team_of_path(name))));
create policy "team_files_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'team-docs' and public.is_team_coach(public.team_of_path(name)));
create policy "team_files_update" on storage.objects for update to authenticated
  using (bucket_id = 'team-docs' and public.is_team_coach(public.team_of_path(name)));
create policy "team_files_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'team-docs' and public.is_team_coach(public.team_of_path(name)));

-- ---------- Avis sur l'app (Paramètres → Donner mon avis) ----------
-- Chaque utilisateur connecté peut envoyer un avis ; personne ne peut les relire depuis l'app.
-- Lecture : tableau de bord Supabase → Table Editor → feedback.
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  kind text not null default 'autre' check (kind in ('bug', 'idee', 'question', 'autre')),
  rating smallint check (rating between 1 and 5),
  message text not null check (char_length(message) between 1 and 4000),
  screen text check (char_length(screen) <= 40),
  app_version text check (char_length(app_version) <= 20),
  lang text check (char_length(lang) <= 5),
  platform text check (char_length(platform) <= 20),
  contact_ok boolean not null default false
);
alter table public.feedback enable row level security;
drop policy if exists "feedback_insert" on public.feedback;
create policy "feedback_insert" on public.feedback for insert to authenticated
  with check (user_id = auth.uid());
revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to authenticated;
