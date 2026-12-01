-- RecipeBox · migración 4: usernames y grupos para compartir recetas
-- Ejecútala una vez en Supabase › SQL Editor (después de 001, 002 y 003).
--
-- · profiles: el username de cada cuenta (único, en minúsculas).
-- · groups: grupos; quien lo crea es el admin (owner_id).
-- · group_members: integrantes. El admin agrega o quita por username; cualquiera puede salir.
-- · group_recipes: recetas compartidas en el grupo. Cualquier integrante comparte las suyas
--   y quita las que compartió; el admin puede quitar cualquiera.

-- ---------- Perfiles (username) ----------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  username   text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Crea el perfil al registrarse, con el username que se envía en el registro.
-- Si ese username ya está tomado, la cuenta se crea igual y la app le pide elegir otro.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  u text := lower(nullif(trim(new.raw_user_meta_data ->> 'username'), ''));
begin
  if u is not null and u ~ '^[a-z0-9_.]{3,20}$' then
    begin
      insert into public.profiles (id, username) values (new.id, u);
    exception when unique_violation then
      null;
    end;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ¿Está libre este username? (se usa en el registro, antes de tener sesión)
create or replace function public.username_available(name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (select 1 from public.profiles where username = lower(trim(name)));
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Busca una cuenta por username exacto (para agregarla a un grupo). No permite listar a todos.
create or replace function public.find_profile(name text)
returns table (id uuid, username text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.username from public.profiles p where p.username = lower(trim(name));
$$;
revoke all on function public.find_profile(text) from public;
grant execute on function public.find_profile(text) to authenticated;

-- ---------- Grupos ----------
create table if not exists public.groups (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  photo_url  text,
  color      text not null default 'bg-lavanda',
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id  uuid not null references public.profiles (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_members_user_idx on public.group_members (user_id);

create table if not exists public.group_recipes (
  group_id  uuid not null references public.groups (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  shared_by uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  shared_at timestamptz not null default now(),
  primary key (group_id, recipe_id)
);
create index if not exists group_recipes_recipe_idx on public.group_recipes (recipe_id);

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_recipes enable row level security;

-- Funciones auxiliares (security definer para no caer en recursión de RLS).
create or replace function public.is_group_member(g uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.group_members where group_id = g and user_id = auth.uid());
$$;
create or replace function public.is_group_admin(g uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.groups where id = g and owner_id = auth.uid());
$$;
create or replace function public.shares_group_with(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.group_members a
    join public.group_members b on a.group_id = b.group_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;
revoke all on function public.is_group_member(uuid) from public;
revoke all on function public.is_group_admin(uuid) from public;
revoke all on function public.shares_group_with(uuid) from public;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.is_group_admin(uuid) to authenticated;
grant execute on function public.shares_group_with(uuid) to authenticated;

-- Al crear un grupo, su creador queda como integrante.
create or replace function public.add_group_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.group_members (group_id, user_id) values (new.id, new.owner_id)
  on conflict do nothing;
  return new;
end;
$$;
drop trigger if exists on_group_created on public.groups;
create trigger on_group_created
  after insert on public.groups
  for each row execute function public.add_group_owner();

-- profiles: ves el tuyo y el de quienes comparten un grupo contigo. Solo editas el tuyo.
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated using (id = auth.uid() or public.shares_group_with(id));
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- groups: los ven sus integrantes; solo el admin los edita o elimina.
drop policy if exists "groups_select" on public.groups;
create policy "groups_select" on public.groups
  for select to authenticated using (owner_id = auth.uid() or public.is_group_member(id));
drop policy if exists "groups_insert" on public.groups;
create policy "groups_insert" on public.groups
  for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "groups_update" on public.groups;
create policy "groups_update" on public.groups
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "groups_delete" on public.groups;
create policy "groups_delete" on public.groups
  for delete to authenticated using (owner_id = auth.uid());

-- group_members: los integrantes ven la lista; el admin agrega y quita (no a sí mismo);
-- cualquier integrante que no sea admin puede salir.
drop policy if exists "members_select" on public.group_members;
create policy "members_select" on public.group_members
  for select to authenticated using (public.is_group_member(group_id));
drop policy if exists "members_insert" on public.group_members;
create policy "members_insert" on public.group_members
  for insert to authenticated with check (public.is_group_admin(group_id));
drop policy if exists "members_delete" on public.group_members;
create policy "members_delete" on public.group_members
  for delete to authenticated using (
    (public.is_group_admin(group_id) and user_id <> auth.uid())
    or (user_id = auth.uid() and not public.is_group_admin(group_id))
  );

-- group_recipes: los integrantes ven y comparten sus propias recetas;
-- quita quien la compartió o el admin.
drop policy if exists "group_recipes_select" on public.group_recipes;
create policy "group_recipes_select" on public.group_recipes
  for select to authenticated using (public.is_group_member(group_id));
drop policy if exists "group_recipes_insert" on public.group_recipes;
create policy "group_recipes_insert" on public.group_recipes
  for insert to authenticated with check (
    shared_by = auth.uid()
    and public.is_group_member(group_id)
    and exists (select 1 from public.recipes r where r.id = recipe_id and r.user_id = auth.uid())
  );
drop policy if exists "group_recipes_delete" on public.group_recipes;
create policy "group_recipes_delete" on public.group_recipes
  for delete to authenticated using (shared_by = auth.uid() or public.is_group_admin(group_id));

-- recipes: además de las tuyas y las públicas, ves las compartidas en tus grupos.
create or replace function public.recipe_shared_with_me(rid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.group_recipes gr
    join public.group_members gm on gm.group_id = gr.group_id
    where gr.recipe_id = rid and gm.user_id = auth.uid()
  );
$$;
revoke all on function public.recipe_shared_with_me(uuid) from public;
grant execute on function public.recipe_shared_with_me(uuid) to authenticated;

drop policy if exists "recipes_select_shared_in_group" on public.recipes;
create policy "recipes_select_shared_in_group" on public.recipes
  for select to authenticated using (public.recipe_shared_with_me(id));
