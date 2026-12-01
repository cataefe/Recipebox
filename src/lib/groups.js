// Grupos para compartir recetas.
// MAQUETA: por ahora se guardan solo en este dispositivo y no se comparten de verdad.

const LS = 'recipebox:groups'
const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`

export const GROUP_COLORS = ['bg-lavanda', 'bg-durazno', 'bg-menta', 'bg-lima', 'bg-crema']

const SEED = [
  { name: 'Familia', members: ['Mamá', 'Papá', 'Sofi', 'Tú'], recipes: 8, color: 'bg-lavanda' },
  { name: 'Amigas del colegio', members: ['Jose', 'Cami', 'Fran', 'Tú', 'Isi'], recipes: 5, color: 'bg-durazno' },
  { name: 'Asados de domingo', members: ['Tomás', 'Nico', 'Tú'], recipes: 3, color: 'bg-menta' },
]

function load() {
  try {
    const raw = localStorage.getItem(LS)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignorar */
  }
  const seeded = SEED.map((g) => ({ ...g, id: uid() }))
  save(seeded)
  return seeded
}
function save(l) {
  try {
    localStorage.setItem(LS, JSON.stringify(l))
  } catch {
    /* ignorar */
  }
}

export const groupsApi = {
  list: async () => load(),
  get: async (id) => load().find((g) => g.id === id) ?? null,
  create: async (name) => {
    const l = load()
    const g = { id: uid(), name, members: ['Tú'], recipes: 0, color: GROUP_COLORS[l.length % GROUP_COLORS.length] }
    save([...l, g])
    return g
  },
  rename: async (id, name) => {
    const l = load().map((g) => (g.id === id ? { ...g, name } : g))
    save(l)
    return l.find((g) => g.id === id)
  },
}

export const initials = (name) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
