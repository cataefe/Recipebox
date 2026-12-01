-- RecipeBox · categorías propias
-- Permite que cada receta tenga cualquier categoría (no solo Fondos, Entradas, Postres y Ensaladas).
-- Ejecútalo una vez en Supabase › SQL Editor.

alter table public.recipes drop constraint if exists recipes_category_check;

alter table public.recipes
  add constraint recipes_category_check
  check (char_length(btrim(category)) between 1 and 30);
