-- Find AI Bird : tables, règles de sécurité et droits.
-- À coller dans Supabase : SQL Editor > New query > Run.
-- Le fichier peut être relancé sans danger : rien n'est effacé.

-- ---------------------------------------------------------------------------
-- 1. Le catalogue : le même pour tout le monde, l'appli ne fait que le lire.
-- ---------------------------------------------------------------------------

create table if not exists public.oiseau (
  id_oiseau       text primary key,       -- nom scientifique
  label_oiseau    text not null unique,   -- nom de la classe dans le modèle (anglais)
  nom_oiseau      text not null,          -- nom français
  couleurs_oiseau jsonb                   -- couleurs du gabarit, ou null
);

create table if not exists public.badge (
  id_badge    text primary key,
  nom_badge   text not null,
  icone_badge text not null,              -- nom d'une icône Ionicons
  type_badge  text not null,              -- la règle à appliquer
  seuil_badge integer not null,           -- le nombre à atteindre
  param_badge text,                       -- précision pour la règle
  ordre_badge integer not null
);

create table if not exists public.defi (
  id_defi       text primary key,
  texte_defi    text not null,
  famille_defi  text not null,
  objectif_defi integer not null,
  ordre_defi    integer not null
);

-- ---------------------------------------------------------------------------
-- 2. Les données de chaque utilisateur.
--    id_user est l'identifiant du compte Supabase (table auth.users).
--    « on delete cascade » : si le compte est supprimé, ses lignes le sont aussi.
-- ---------------------------------------------------------------------------

create table if not exists public.profil (
  id_user               uuid primary key references auth.users (id) on delete cascade,
  nom_user              text not null,
  titre_user            text not null default 'Observateur',
  date_inscription_user date not null default current_date
);

create table if not exists public.reglage (
  id_user                  uuid primary key references auth.users (id) on delete cascade,
  region_reglage           text not null,
  saison_reglage           boolean not null,
  notif_rare_reglage       boolean not null,
  notif_migrateurs_reglage boolean not null,
  notif_sortie_reglage     boolean not null,
  partage_reglage          boolean not null,
  floutage_reglage         boolean not null,
  format_export_reglage    text not null
);

create table if not exists public.observation (
  id_observation        uuid primary key,   -- créé par le téléphone
  id_user               uuid not null references auth.users (id) on delete cascade,
  id_oiseau             text not null references public.oiseau (id_oiseau),
  date_observation      timestamptz not null,
  latitude_observation  double precision,
  longitude_observation double precision,
  score_observation     real                -- confiance du modèle, entre 0 et 1
);

create index if not exists observation_id_user_idx on public.observation (id_user);

-- ---------------------------------------------------------------------------
-- 3. La sécurité ligne par ligne (RLS).
--    Une table protégée ne laisse rien passer tant qu'aucune règle ne l'autorise.
-- ---------------------------------------------------------------------------

alter table public.oiseau      enable row level security;
alter table public.badge       enable row level security;
alter table public.defi        enable row level security;
alter table public.profil      enable row level security;
alter table public.reglage     enable row level security;
alter table public.observation enable row level security;

-- Catalogue : tout le monde peut lire. Aucune règle d'écriture, donc personne n'écrit.
drop policy if exists "lecture pour tous" on public.oiseau;
create policy "lecture pour tous" on public.oiseau for select using (true);

drop policy if exists "lecture pour tous" on public.badge;
create policy "lecture pour tous" on public.badge for select using (true);

drop policy if exists "lecture pour tous" on public.defi;
create policy "lecture pour tous" on public.defi for select using (true);

-- Données utilisateur : chacun ne voit et ne modifie que ses propres lignes.
-- auth.uid() est l'identifiant de l'utilisateur qui fait la demande.
drop policy if exists "chacun ses lignes" on public.profil;
create policy "chacun ses lignes" on public.profil for all to authenticated
  using ((select auth.uid()) = id_user)
  with check ((select auth.uid()) = id_user);

drop policy if exists "chacun ses lignes" on public.reglage;
create policy "chacun ses lignes" on public.reglage for all to authenticated
  using ((select auth.uid()) = id_user)
  with check ((select auth.uid()) = id_user);

drop policy if exists "chacun ses lignes" on public.observation;
create policy "chacun ses lignes" on public.observation for all to authenticated
  using ((select auth.uid()) = id_user)
  with check ((select auth.uid()) = id_user);

-- ---------------------------------------------------------------------------
-- 4. Les droits. « anon » = appli sans compte, « authenticated » = appli connectée.
-- ---------------------------------------------------------------------------

grant select on public.oiseau, public.badge, public.defi to anon, authenticated;
grant select, insert, update, delete
  on public.profil, public.reglage, public.observation to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('observations', 'observations', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 5. Enregistrement des photos dans le bucket « observations » : chacun ne voit que ses propres photos.
-- ---------------------------------------------------------------------------

drop policy if exists "photos : chacun les siennes" on storage.objects;
create policy "photos : chacun les siennes" on storage.objects for all to authenticated
  using (bucket_id = 'observations' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'observations' and (storage.foldername(name))[1] = (select auth.uid())::text);