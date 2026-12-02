// Grupos para compartir recetas.
// Con Supabase: grupos reales entre cuentas (ver supabase/004_grupos.sql).
// Sin Supabase (modo local): una simulación guardada en este dispositivo.
import { supabase, isSupabaseEnabled } from './supabase'
import { recipeFromRow, recipesApi, resizeToDataUrl } from './recipes'

export const GROUP_COLORS = ['bg-lavanda', 'bg-durazno', 'bg-menta', 'bg-lima', 'bg-crema']

export const initials = (name) =>
  name
    .replace(/^@/, '')
    .split(/[\s._-]+/)
    .filter((w) => /^\p{L}/u.test(w))
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/** Achica la foto y la devuelve como data URL (se guarda junto al grupo; se usa como portada). */
const photoFromFile = (file) => resizeToDataUrl(file, 900)

// ---------- Modo local (simulación) ----------

const LS = 'recipebox:groups:v2'
const ME = { id: 'yo', username: 'tu' }
const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`

const SEED = [
  { name: 'Familia', members: ['mama', 'papa', 'sofi'], color: 'bg-lavanda', photo: '/img/pastel-de-choclo-greda.jpg', take: 3 },
  { name: 'Amigas del colegio', members: ['jose', 'cami', 'fran', 'isi'], color: 'bg-durazno', photo: '/img/leche-asada.jpg', take: 2 },
  { name: 'Asados de domingo', members: ['tomas', 'nico'], color: 'bg-menta', photo: '/img/empanadas-de-queso.jpg', take: 1 },
]

async function localLoad() {
  try {
    const raw = localStorage.getItem(LS)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignorar */
  }
  const mine = await recipesApi.list().catch(() => [])
  const seeded = SEED.map(({ take, members, ...g }, i) => ({
    ...g,
    id: uid(),
    ownerId: ME.id,
    members: [ME, ...members.map((u) => ({ id: u, username: u }))],
    recipes: mine.slice(i, i + take).map((r) => ({ recipeId: r.id, sharedBy: ME.id })),
  }))
  localSave(seeded)
  return seeded
}
function localSave(l) {
  try {
    localStorage.setItem(LS, JSON.stringify(l))
  } catch {
    /* ignorar */
  }
}
async function localEdit(id, fn) {
  const l = await localLoad()
  const g = l.find((x) => x.id === id)
  if (!g) throw new Error('Grupo no encontrado')
  fn(g)
  localSave(l)
  return g
}

const summary = (g, meId) => ({
  id: g.id,
  name: g.name,
  photo: g.photo ?? null,
  color: g.color,
  isAdmin: g.ownerId === meId,
  members: g.members.map((m) => m.username),
  recipes: g.recipes.length,
})

const local = {
  async me() {
    return ME
  },
  async list() {
    return (await localLoad()).map((g) => summary(g, ME.id))
  },
  async get(id) {
    const g = (await localLoad()).find((x) => x.id === id)
    if (!g) return null
    const all = await recipesApi.list().catch(() => [])
    const byId = new Map(g.members.map((m) => [m.id, m]))
    return {
      ...summary(g, ME.id),
      ownerId: g.ownerId,
      members: g.members.map((m) => ({ ...m, isAdmin: m.id === g.ownerId, isMe: m.id === ME.id })),
      recipes: g.recipes
        .map(({ recipeId, sharedBy }) => {
          const r = all.find((x) => x.id === recipeId)
          return r && { ...r, sharedBy: byId.get(sharedBy) ?? { id: sharedBy, username: sharedBy } }
        })
        .filter(Boolean),
    }
  },
  async findMember(username) {
    // Sin cuentas reales, cualquier username válido "existe".
    return { id: username, username }
  },
  async create({ name, members }) {
    const l = await localLoad()
    const g = {
      id: uid(),
      name,
      photo: null,
      color: GROUP_COLORS[l.length % GROUP_COLORS.length],
      ownerId: ME.id,
      members: [ME, ...members.filter((m) => m.id !== ME.id)],
      recipes: [],
    }
    localSave([...l, g])
    return g
  },
  async update(id, patch) {
    await localEdit(id, (g) => Object.assign(g, patch))
  },
  async remove(id) {
    localSave((await localLoad()).filter((g) => g.id !== id))
  },
  async setPhoto(id, photo) {
    await localEdit(id, (g) => Object.assign(g, { photo }))
  },
  async addMember(id, member) {
    await localEdit(id, (g) => {
      if (!g.members.some((m) => m.id === member.id)) g.members.push(member)
    })
  },
  async removeMember(id, userId) {
    await localEdit(id, (g) => {
      g.members = g.members.filter((m) => m.id !== userId)
    })
  },
  async leave(id) {
    await local.removeMember(id, ME.id)
  },
  async shareRecipe(id, recipeId) {
    await localEdit(id, (g) => {
      if (!g.recipes.some((r) => r.recipeId === recipeId)) g.recipes.unshift({ recipeId, sharedBy: ME.id })
    })
  },
  async unshareRecipe(id, recipeId) {
    await localEdit(id, (g) => {
      g.recipes = g.recipes.filter((r) => r.recipeId !== recipeId)
    })
  },
  photoFromFile,
}

// ---------- Supabase ----------

const myId = async () => (await supabase.auth.getUser()).data.user?.id

function check({ data, error }) {
  if (error) {
    if (/relation .* does not exist|schema cache/i.test(error.message))
      throw new Error('Falta ejecutar supabase/004_grupos.sql en Supabase.')
    throw error
  }
  return data
}

const remote = {
  async me() {
    const id = await myId()
    const p = check(await supabase.from('profiles').select('id, username').eq('id', id).maybeSingle())
    return p ?? { id, username: '' }
  },
  async list() {
    const me = await myId()
    const rows = check(
      await supabase
        .from('groups')
        .select('id, name, photo_url, color, owner_id, created_at, group_members(profiles(username)), group_recipes(count)')
        .order('created_at', { ascending: true }),
    )
    return rows.map((g) => ({
      id: g.id,
      name: g.name,
      photo: g.photo_url,
      color: g.color,
      isAdmin: g.owner_id === me,
      members: g.group_members.map((m) => m.profiles?.username ?? '?'),
      recipes: g.group_recipes?.[0]?.count ?? 0,
    }))
  },
  async get(id) {
    const me = await myId()
    const g = check(
      await supabase
        .from('groups')
        .select(
          'id, name, photo_url, color, owner_id, group_members(user_id, added_at, profiles(*)), group_recipes(shared_at, shared_by, recipes(*), profiles(id, username))',
        )
        .eq('id', id)
        .maybeSingle(),
    )
    if (!g) return null
    const members = [...g.group_members]
      .sort((a, b) => (a.user_id === g.owner_id ? -1 : b.user_id === g.owner_id ? 1 : a.added_at.localeCompare(b.added_at)))
      .map((m) => ({
        id: m.user_id,
        username: m.profiles?.username ?? '?',
        avatarUrl: m.profiles?.avatar_url ?? null,
        isAdmin: m.user_id === g.owner_id,
        isMe: m.user_id === me,
      }))
    const recipes = [...g.group_recipes]
      .filter((gr) => gr.recipes)
      .sort((a, b) => b.shared_at.localeCompare(a.shared_at))
      .map((gr) => ({
        ...recipeFromRow(gr.recipes, me),
        sharedBy: { id: gr.shared_by, username: gr.profiles?.username ?? '?' },
      }))
    return {
      id: g.id,
      name: g.name,
      photo: g.photo_url,
      color: g.color,
      ownerId: g.owner_id,
      isAdmin: g.owner_id === me,
      members,
      recipes,
    }
  },
  async findMember(username) {
    const data = check(await supabase.rpc('find_profile', { name: username }))
    return data?.[0] ?? null
  },
  async create({ name, members }) {
    const me = await myId()
    const g = check(
      await supabase
        .from('groups')
        .insert({ name, owner_id: me, color: GROUP_COLORS[Math.floor(Math.random() * GROUP_COLORS.length)] })
        .select('id')
        .single(),
    )
    const others = members.filter((m) => m.id !== me)
    if (others.length) check(await supabase.from('group_members').insert(others.map((m) => ({ group_id: g.id, user_id: m.id }))))
    return g
  },
  async update(id, { name, photo }) {
    const patch = {}
    if (name !== undefined) patch.name = name
    if (photo !== undefined) patch.photo_url = photo
    check(await supabase.from('groups').update(patch).eq('id', id))
  },
  async remove(id) {
    check(await supabase.from('groups').delete().eq('id', id))
  },
  /** Cualquier integrante puede cambiar la foto (ver supabase/007_foto_grupo_integrantes.sql). */
  async setPhoto(id, photo) {
    const res = await supabase.rpc('set_group_photo', { g: id, photo })
    if (res.error && /set_group_photo/.test(res.error.message))
      throw new Error('Falta ejecutar supabase/007_foto_grupo_integrantes.sql en Supabase.')
    check(res)
  },
  async addMember(id, member) {
    const res = await supabase.from('group_members').insert({ group_id: id, user_id: member.id })
    if (res.error?.code === '23505') return // ya estaba
    if (res.error?.code === '42501')
      throw new Error('Falta ejecutar supabase/008_integrantes_agregan.sql en Supabase para que los integrantes puedan agregar personas.')
    check(res)
  },
  async removeMember(id, userId) {
    check(await supabase.from('group_members').delete().eq('group_id', id).eq('user_id', userId))
  },
  async leave(id) {
    await remote.removeMember(id, await myId())
  },
  async shareRecipe(id, recipeId) {
    const res = await supabase.from('group_recipes').insert({ group_id: id, recipe_id: recipeId, shared_by: await myId() })
    if (res.error?.code === '23505') return
    check(res)
  },
  async unshareRecipe(id, recipeId) {
    check(await supabase.from('group_recipes').delete().eq('group_id', id).eq('recipe_id', recipeId))
  },
  photoFromFile,
}

export const groupsApi = isSupabaseEnabled ? remote : local
