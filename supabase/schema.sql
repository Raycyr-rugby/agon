-- Agôn : schéma Supabase.
-- À coller dans Supabase → SQL Editor → New query, puis « Run ». Le script peut être relancé sans risque.
--
-- 1. user_state        : les données de chaque utilisateur (profil, séances, bilans, repas), lisibles par lui seul.
-- 2. research_consent  : le choix de partage pour la base d'apprentissage, et le pseudonyme (pid) associé.
-- 3. research_events   : les données pseudonymisées partagées (sans nom, e-mail ni texte libre).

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
