// Username de cada cuenta (tabla profiles en Supabase).
import { supabase, PHOTO_BUCKET } from './supabase'
import { resizeToDataUrl } from './recipes'

/** Pasa a minúsculas y quita espacios y "@" inicial. */
export const cleanUsername = (s) => s.trim().replace(/^@+/, '').toLowerCase()

/** Devuelve el mensaje de error o '' si el username es válido. */
export function usernameError(u) {
  if (!u) return 'Escribe un nombre de usuario.'
  if (u.length < 3) return 'Debe tener al menos 3 caracteres.'
  if (u.length > 20) return 'Debe tener máximo 20 caracteres.'
  if (!/^[a-z0-9_.]+$/.test(u)) return 'Usa solo letras sin tilde, números, punto o guion bajo.'
  return ''
}

export async function usernameAvailable(u) {
  const { data, error } = await supabase.rpc('username_available', { name: u })
  if (error) throw error
  return data
}

export async function getMyProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}

export async function createMyProfile(userId, username) {
  const { data, error } = await supabase.from('profiles').insert({ id: userId, username }).select('*').single()
  if (error) {
    if (error.code === '23505') throw new Error('Ese nombre de usuario ya está en uso. Prueba con otro.')
    throw error
  }
  return data
}

/** Busca una cuenta por username exacto. Devuelve { id, username } o null. */
export async function findProfile(username) {
  const { data, error } = await supabase.rpc('find_profile', { name: username })
  if (error) throw error
  return data?.[0] ?? null
}

/** Guarda (o quita, con null) la foto de perfil. Devuelve el perfil actualizado. */
export async function setMyAvatar(userId, file) {
  const avatar_url = file ? await resizeToDataUrl(file, 320) : null
  const { data, error } = await supabase.from('profiles').update({ avatar_url }).eq('id', userId).select('*').single()
  if (error) {
    if (/avatar_url/.test(error.message)) throw new Error('Falta ejecutar supabase/005_perfil.sql en Supabase.')
    throw error
  }
  return data
}

/**
 * Elimina la cuenta: primero las fotos de recetas subidas a Storage,
 * después la cuenta (y en cascada recetas, compras, grupos creados y perfil).
 */
export async function deleteMyAccount(userId) {
  const { data: recipes } = await supabase.from('recipes').select('image_url, hero_image_url').eq('user_id', userId)
  const marker = `/${PHOTO_BUCKET}/`
  const paths = [
    ...new Set(
      (recipes ?? [])
        .flatMap((r) => [r.image_url, r.hero_image_url])
        .filter((u) => u && u.includes(marker))
        .map((u) => decodeURIComponent(u.split(marker)[1].split('?')[0]))
        .filter((p) => p.startsWith(`${userId}/`)),
    ),
  ]
  if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths)

  const { error } = await supabase.rpc('delete_my_account')
  if (error) {
    if (/delete_my_account/.test(error.message)) throw new Error('Falta ejecutar supabase/005_perfil.sql en Supabase.')
    throw error
  }
  await supabase.auth.signOut({ scope: 'local' })
}

/** Username y foto de quien publicó una receta (o null si no se puede ver). */
export async function getAuthor(userId) {
  const { data, error } = await supabase.from('profiles').select('username, avatar_url').eq('id', userId).maybeSingle()
  return error ? null : data
}
