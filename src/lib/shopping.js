// Lista de compras: Supabase si está configurado; si no, localStorage.
import { supabase, isSupabaseEnabled } from './supabase'

const LS = 'recipebox:shopping'
const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(LS) || '[]')
  } catch {
    return []
  }
}
const save = (l) => {
  try {
    localStorage.setItem(LS, JSON.stringify(l))
  } catch {
    /* ignorar */
  }
}

const fromRow = (r) => ({ id: r.id, name: r.name, qty: r.qty ?? '', recipeTitle: r.recipe_title ?? '', done: r.done, createdAt: r.created_at })

const local = {
  async list() {
    return load()
  },
  async add(items) {
    const now = Date.now()
    const added = items.map((i, n) => ({ id: uid(), qty: '', recipeTitle: '', done: false, ...i, createdAt: new Date(now + n).toISOString() }))
    save([...load(), ...added])
    return added
  },
  async setDone(id, done) {
    save(load().map((i) => (i.id === id ? { ...i, done } : i)))
  },
  async remove(id) {
    save(load().filter((i) => i.id !== id))
  },
  async clearDone() {
    save(load().filter((i) => !i.done))
  },
}

const remote = {
  async list() {
    const { data, error } = await supabase.from('shopping_items').select('*').order('created_at')
    if (error) throw error
    return data.map(fromRow)
  },
  async add(items) {
    const rows = items.map((i) => ({ name: i.name, qty: i.qty ?? '', recipe_title: i.recipeTitle ?? '' }))
    const { data, error } = await supabase.from('shopping_items').insert(rows).select()
    if (error) throw error
    return data.map(fromRow)
  },
  async setDone(id, done) {
    const { error } = await supabase.from('shopping_items').update({ done }).eq('id', id)
    if (error) throw error
  },
  async remove(id) {
    const { error } = await supabase.from('shopping_items').delete().eq('id', id)
    if (error) throw error
  },
  async clearDone() {
    const { error } = await supabase.from('shopping_items').delete().eq('done', true)
    if (error) throw error
  },
}

export const shoppingApi = isSupabaseEnabled ? remote : local
