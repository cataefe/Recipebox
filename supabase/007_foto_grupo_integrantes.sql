-- RecipeBox · migración 7: cualquier integrante puede cambiar la foto del grupo
-- Ejecútala una vez en Supabase › SQL Editor (después de 006).
--
-- Solo la foto: el nombre, eliminar el grupo y gestionar integrantes siguen siendo del admin.

create or replace function public.set_group_photo(g uuid, photo text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_group_member(g) then
    raise exception 'Solo los integrantes del grupo pueden cambiar su foto.';
  end if;
  update public.groups set photo_url = photo where id = g;
end;
$$;
revoke all on function public.set_group_photo(uuid, text) from public;
grant execute on function public.set_group_photo(uuid, text) to authenticated;
