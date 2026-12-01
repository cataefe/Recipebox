-- RecipeBox · migración 6: ver el perfil de quien publica recetas
-- Ejecútala una vez en Supabase › SQL Editor (después de 005_perfil.sql).
--
-- Permite ver el username y la foto de las personas que tienen al menos una receta pública,
-- para mostrarlos en el detalle de sus recetas. Los demás perfiles siguen privados.

create or replace function public.has_public_recipe(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.recipes where user_id = uid and is_public);
$$;
revoke all on function public.has_public_recipe(uuid) from public;
grant execute on function public.has_public_recipe(uuid) to authenticated;

drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated using (
    id = auth.uid() or public.shares_group_with(id) or public.has_public_recipe(id)
  );
