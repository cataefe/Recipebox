-- RecipeBox · migración 8: cualquier integrante puede agregar personas al grupo
-- Ejecútala una vez en Supabase › SQL Editor (después de 007).
--
-- Quitar integrantes, renombrar y eliminar el grupo siguen siendo solo del admin.

drop policy if exists "members_insert" on public.group_members;
create policy "members_insert" on public.group_members
  for insert to authenticated with check (public.is_group_member(group_id));
