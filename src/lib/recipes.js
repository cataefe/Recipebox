// Capa de datos: usa Supabase si está configurado; si no, localStorage.
import { supabase, isSupabaseEnabled, PHOTO_BUCKET } from './supabase'
import { SEED_RECIPES, COMMUNITY_SEED } from './seed'

export const CATEGORIES = ['Fondos', 'Entradas', 'Postres', 'Ensaladas']

export const CATEGORY_BG = {
  Fondos: 'bg-lima',
  Entradas: 'bg-durazno',
  Postres: 'bg-lavanda',
  Ensaladas: 'bg-menta',
}

// ---------- Categorías propias ----------
// Las que crea la persona se guardan en este dispositivo. Las que ya usan sus recetas
// también se muestran, así aparecen aunque se hayan creado en otro dispositivo.
const CAT_LS = 'recipebox:categories'
const sameCat = (a, b) => normalize(a) === normalize(b)

function storedCategories() {
  try {
    return JSON.parse(localStorage.getItem(CAT_LS) || '[]')
  } catch {
    return []
  }
}

/** Categorías base + propias + las que aparecen en las recetas dadas, sin repetir. */
export function allCategories(recipes = [], { includeStored = true } = {}) {
  const out = [...CATEGORIES]
  const extra = [...(includeStored ? storedCategories() : []), ...recipes.map((r) => r.category)]
  for (const c of extra) if (c && !out.some((o) => sameCat(o, c))) out.push(c)
  return out
}

/** Solo las categorías que tienen al menos una receta (para los chips de filtro). */
export const usedCategories = (recipes = []) =>
  allCategories(recipes, { includeStored: false }).filter((c) => recipes.some((r) => r.category === c))

/** Guarda una categoría nueva y devuelve el nombre final (o el existente si ya estaba). */
export function addCategory(name) {
  const clean = name.trim().replace(/\s+/g, ' ')
  const existing = allCategories().find((c) => sameCat(c, clean))
  if (existing) return existing
  try {
    localStorage.setItem(CAT_LS, JSON.stringify([...storedCategories(), clean]))
  } catch {
    /* ignorar */
  }
  return clean
}

/** Color de fondo de una categoría (las propias usan crema). */
export const categoryBg = (c) => CATEGORY_BG[c] ?? 'bg-crema'

// ---------- Mapeo fila de BD <-> objeto de la app ----------

const fromRow = (r) => ({
  id: r.id,
  title: r.title,
  category: r.category,
  minutes: r.minutes,
  source: r.source ?? '',
  sourceDetail: r.source_detail ?? '',
  notes: r.notes ?? '',
  imageUrl: r.image_url ?? '',
  heroImageUrl: r.hero_image_url ?? '',
  ingredients: r.ingredients ?? [],
  steps: r.steps ?? [],
  lastCookedAt: r.last_cooked_at,
  createdAt: r.created_at,
  userId: r.user_id,
  isPublic: Boolean(r.is_public),
  authorName: r.author_name ?? '',
  saves: r.saves ?? 0,
  sourceRecipeId: r.source_recipe_id ?? null,
})

const toRow = (r) => {
  const row = {
    title: r.title,
    category: r.category,
    minutes: r.minutes,
    source: r.source,
    source_detail: r.sourceDetail,
    notes: r.notes,
    image_url: r.imageUrl,
    hero_image_url: r.heroImageUrl,
    ingredients: r.ingredients,
    steps: r.steps,
    last_cooked_at: r.lastCookedAt,
    is_public: r.isPublic,
    author_name: r.authorName,
    source_recipe_id: r.sourceRecipeId,
  }
  Object.keys(row).forEach((k) => row[k] === undefined && delete row[k])
  return row
}

// ---------- Backend local (localStorage) ----------

const LS_KEY = 'recipebox:recipes'

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`

function localLoad() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* sin almacenamiento disponible */
  }
  const seeded = SEED_RECIPES.map((r, i) => ({
    ...r,
    id: uid(),
    createdAt: new Date(Date.now() - i * 1000).toISOString(),
  }))
  localSave(seeded)
  return seeded
}

function localSave(list) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list))
  } catch {
    /* lleno o bloqueado */
  }
}

// Recetas de "otras personas" para probar la comunidad en modo local.
const LS_COMMUNITY = 'recipebox:community'
function communityLoad() {
  try {
    const raw = localStorage.getItem(LS_COMMUNITY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignorar */
  }
  const seeded = COMMUNITY_SEED.map((r, i) => ({
    ...r,
    id: uid(),
    isPublic: true,
    community: true,
    createdAt: new Date(Date.now() - i * 86400000).toISOString(),
  }))
  try {
    localStorage.setItem(LS_COMMUNITY, JSON.stringify(seeded))
  } catch {
    /* ignorar */
  }
  return seeded
}

const local = {
  async list() {
    return localLoad()
      .map((r) => ({ ...r, isMine: true }))
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
  },
  async get(id) {
    const mine = localLoad().find((r) => r.id === id)
    if (mine) return { ...mine, isMine: true }
    const other = communityLoad().find((r) => r.id === id)
    return other ? { ...other, isMine: false } : null
  },
  async listPublic() {
    const mine = localLoad()
      .filter((r) => r.isPublic)
      .map((r) => ({ ...r, isMine: true }))
    return [...communityLoad().map((r) => ({ ...r, isMine: false })), ...mine].sort(
      (a, b) => (b.saves ?? 0) - (a.saves ?? 0),
    )
  },
  async savedSourceIds() {
    return new Set(localLoad().map((r) => r.sourceRecipeId).filter(Boolean))
  },
  async myCopyId(sourceId) {
    return localLoad().find((r) => r.sourceRecipeId === sourceId)?.id ?? null
  },
  async saveCopy(recipe) {
    const copy = await local.create({ ...copyFields(recipe), sourceRecipeId: recipe.id })
    const com = communityLoad()
    const c = com.find((r) => r.id === recipe.id)
    if (c) {
      c.saves = (c.saves ?? 0) + 1
      localStorage.setItem(LS_COMMUNITY, JSON.stringify(com))
    }
    return copy
  },
  async create(recipe) {
    const list = localLoad()
    const created = { ...recipe, id: uid(), createdAt: new Date().toISOString(), lastCookedAt: null }
    localSave([created, ...list])
    return created
  },
  async update(id, patch) {
    const list = localLoad()
    const i = list.findIndex((r) => r.id === id)
    if (i < 0) throw new Error('Receta no encontrada')
    list[i] = { ...list[i], ...patch }
    localSave(list)
    return list[i]
  },
  async remove(id) {
    localSave(localLoad().filter((r) => r.id !== id))
  },
  async uploadPhoto(file) {
    // En modo local la foto se guarda reducida como data URL.
    return resizeToDataUrl(file, 900)
  },
  async seed() {
    localStorage.removeItem(LS_KEY)
    localLoad()
  },
}

// ---------- Backend Supabase ----------

/** Convierte una fila de la BD en receta, marcando si es de quien mira. */
export const recipeFromRow = (r, me) => ({ ...fromRow(r), isMine: r.user_id === me })

const myId = async () => (await supabase.auth.getUser()).data.user?.id

const remote = {
  async list() {
    const me = await myId()
    const { data, error } = await supabase
      .from('recipes')
      .select('*')
      .eq('user_id', me)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data.map((r) => ({ ...fromRow(r), isMine: true }))
  },
  async get(id) {
    const me = await myId()
    const { data, error } = await supabase.from('recipes').select('*').eq('id', id).maybeSingle()
    if (error) throw error
    return data ? { ...fromRow(data), isMine: data.user_id === me } : null
  },
  async listPublic() {
    const me = await myId()
    const { data, error } = await supabase
      .from('recipes')
      .select('*')
      .eq('is_public', true)
      .order('saves', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(60)
    if (error) throw error
    return data.map((r) => ({ ...fromRow(r), isMine: r.user_id === me }))
  },
  async savedSourceIds() {
    const me = await myId()
    const { data, error } = await supabase
      .from('recipes')
      .select('source_recipe_id')
      .eq('user_id', me)
      .not('source_recipe_id', 'is', null)
    if (error) throw error
    return new Set(data.map((r) => r.source_recipe_id))
  },
  /** Id de mi copia guardada de una receta de la comunidad, o null. */
  async myCopyId(sourceId) {
    const me = await myId()
    const { data, error } = await supabase
      .from('recipes')
      .select('id')
      .eq('user_id', me)
      .eq('source_recipe_id', sourceId)
      .limit(1)
    if (error) throw error
    return data[0]?.id ?? null
  },
  async saveCopy(recipe) {
    const copy = await remote.create({ ...copyFields(recipe), sourceRecipeId: recipe.id })
    await supabase.rpc('increment_recipe_saves', { recipe: recipe.id })
    return copy
  },
  async create(recipe) {
    const { data: auth } = await supabase.auth.getUser()
    const { data, error } = await supabase
      .from('recipes')
      .insert({ ...toRow(recipe), user_id: auth.user.id })
      .select()
      .single()
    if (error) throw error
    return fromRow(data)
  },
  async update(id, patch) {
    const { data, error } = await supabase
      .from('recipes')
      .update(toRow(patch))
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return fromRow(data)
  },
  async remove(id) {
    const { error } = await supabase.from('recipes').delete().eq('id', id)
    if (error) throw error
  },
  async uploadPhoto(file) {
    const { data: auth } = await supabase.auth.getUser()
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
    const path = `${auth.user.id}/${uid()}.${ext}`
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, {
      cacheControl: '31536000',
      contentType: file.type,
    })
    if (error) throw error
    return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl
  },
  async seed() {
    const { data: auth } = await supabase.auth.getUser()
    const rows = SEED_RECIPES.map((r) => ({ ...toRow(r), user_id: auth.user.id }))
    const { error } = await supabase.from('recipes').insert(rows)
    if (error) throw error
  },
}

export const recipesApi = isSupabaseEnabled ? remote : local

/** Campos que se copian al guardar una receta de otra persona en "Mis recetas". */
function copyFields(r) {
  return {
    title: r.title,
    category: r.category,
    minutes: r.minutes,
    source: 'Internet',
    sourceDetail: r.authorName ? `Comunidad RecipeBox · ${r.authorName}` : 'Comunidad RecipeBox',
    notes: '',
    imageUrl: r.imageUrl,
    heroImageUrl: r.heroImageUrl,
    ingredients: r.ingredients.map((i) => ({ ...i, mod: '' })),
    steps: r.steps.map((s) => ({ ...s, mod: '' })),
    isPublic: false,
    authorName: '',
  }
}

/** Ingredientes para filtrar "Recetas populares". */
export const INGREDIENT_CHIPS = ['Choclo', 'Carne', 'Pollo', 'Huevo', 'Queso', 'Papa', 'Zapallo', 'Tomate', 'Leche']

export const hasIngredient = (recipe, word) => {
  const w = normalize(word)
  return recipe.ingredients.some((i) => normalize(i.name).includes(w)) || normalize(recipe.title).includes(w)
}

// ---------- Utilidades ----------

export const normalize = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

const UNIT =
  '(?:kg|g|gr|ml|cc|l|litros?|tazas?|cdas?\\.?|cdtas?\\.?|cucharadas?|cucharaditas?|u\\.?|unidades?|dientes?|manojos?|latas?|pizcas?|sobres?)'
const QTY_RE = new RegExp(`^((?:\\d+[\\d.,/]*|[½¼¾])(?:\\s*${UNIT})?)\\s+(?:de\\s+)?(.+)$`, 'i')

/** "500 g de carne molida" -> { qty: "500 g", name: "Carne molida" } */
export function parseIngredient(line) {
  const t = line.trim()
  const m = t.match(QTY_RE)
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
  if (m) return { qty: m[1], name: cap(m[2]), mod: '' }
  return { qty: '', name: cap(t), mod: '' }
}

/** Detecta "15 minutos" en el texto de un paso, para el temporizador. */
export function parseStepMinutes(text) {
  const m = text.match(/(\d+)\s*(?:min|minutos?)\b/i)
  if (m) return Number(m[1])
  const h = text.match(/(\d+)\s*(?:h|horas?)\b/i)
  return h ? Number(h[1]) * 60 : 0
}

/** Ingredientes cuyo nombre aparece en el texto del paso. */
export function guessStepUses(text, ingredients) {
  const t = normalize(text)
  return ingredients
    .map((ing, i) => {
      const words = normalize(ing.name)
        .split(/\s+/)
        .filter((w) => w.length > 3)
      const root = (w) => w.replace(/(es|s)$/, '')
      return words.some((w) => t.includes(root(w))) ? i : -1
    })
    .filter((i) => i >= 0)
}

export const lines = (t) =>
  String(t ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

export function resizeToDataUrl(file, max) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = reject
    img.src = url
  })
}
