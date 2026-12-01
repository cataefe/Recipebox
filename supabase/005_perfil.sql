-- RecipeBox · migración 5: foto de perfil y eliminar cuenta
-- Ejecútala una vez en Supabase › SQL Editor (después de 004_grupos.sql).

-- Foto de perfil (se guarda reducida, como data URL).
alter table public.profiles add column if not exists avatar_url text;

-- Elimina la cuenta de quien la llama. Por las claves foráneas con "on delete cascade"
-- también se borran su perfil, sus recetas, su lista de compras, los grupos que creó
-- y su participación en otros grupos. (Las fotos de recetas las borra la app antes.)
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = public, auth
as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
