-- RecipeBox · migración 2: recetas de la comunidad y lista de compras
-- Ejecútala una vez en Supabase › SQL Editor (después de schema.sql).

-- ---------- Recetas públicas (comunidad) ----------
alter table public.recipes
  add column if not exists is_public boolean not null default false,
  add column if not exists author_name text not null default '',
  add column if not exists saves integer not null default 0,
  add column if not exists source_recipe_id uuid references public.recipes (id) on delete set null;

create index if not exists recipes_public_popular_idx on public.recipes (saves desc, created_at desc) where is_public;

-- Cualquier persona con sesión puede ver las recetas públicas; las privadas siguen siendo solo de su dueño.
drop policy if exists "recipes_select_own" on public.recipes;
drop policy if exists "recipes_select_own_or_public" on public.recipes;
create policy "recipes_select_own_or_public" on public.recipes
  for select to authenticated using (auth.uid() = user_id or is_public);

-- Suma 1 al contador de guardados de una receta pública (no se puede editar la receta ajena directamente).
create or replace function public.increment_recipe_saves(recipe uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.recipes set saves = saves + 1 where id = recipe and is_public;
$$;
revoke all on function public.increment_recipe_saves(uuid) from public;
grant execute on function public.increment_recipe_saves(uuid) to authenticated;

-- ---------- Lista de compras ----------
create table if not exists public.shopping_items (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name         text not null check (char_length(name) > 0),
  qty          text not null default '',
  recipe_title text not null default '',
  done         boolean not null default false,
  created_at   timestamptz not null default now()
);

create index if not exists shopping_items_user_idx on public.shopping_items (user_id, created_at);

alter table public.shopping_items enable row level security;

drop policy if exists "shopping_own" on public.shopping_items;
create policy "shopping_own" on public.shopping_items
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
