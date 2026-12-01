import { useEffect, useMemo, useState } from 'react'
import { INGREDIENT_CHIPS, hasIngredient, usedCategories, normalize, plural, recipesApi } from '../lib/recipes'
import { TabScreen } from '../components/TabBar'
import { Spinner } from '../components/ui'
import { EmptyNote, MiniRecipeCard } from '../components/Cards'
import { Sheet } from '../components/GroupSheets'
import IngredientPicker from '../components/IngredientPicker'
import { IconFilter, IconSearch } from '../components/Icons'
import RecipeActionsSheet from '../components/RecipeActionsSheet'
import ClearButton from '../components/ClearButton'

const NO_FILTERS = { categories: [], include: [], exclude: [] }

/** Nombres de ingredientes para sugerir en el buscador (de las recetas + los más comunes). */
function ingredientSuggestions(list) {
  const out = new Map()
  const add = (raw) => {
    const name = String(raw ?? '')
      .replace(/\(.*?\)/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!name || name.length > 32) return
    const nice = name[0].toUpperCase() + name.slice(1)
    const key = normalize(nice)
    if (!out.has(key)) out.set(key, nice)
  }
  INGREDIENT_CHIPS.forEach(add)
  list.forEach((r) => r.ingredients.forEach((i) => add(i.name)))
  return [...out.values()].sort((a, b) => a.localeCompare(b, 'es'))
}

/** Explorar: recetas que otras personas publicaron en la comunidad. */
export default function Explorar() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(new Set())
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const nFilters = filters.categories.length + filters.include.length + filters.exclude.length
  const [sort, setSort] = useState('Populares')
  const [actionsFor, setActionsFor] = useState(null)

  // Al guardar una copia, se marca como guardada y suma 1 al contador.
  const markSaved = (id) => {
    setSaved((s) => new Set(s).add(id))
    setList((l) => l?.map((r) => (r.id === id ? { ...r, saves: (r.saves ?? 0) + 1 } : r)))
  }

  useEffect(() => {
    recipesApi
      .listPublic()
      .then(setList)
      .catch(() => {
        setList([])
        setError('No se pudieron cargar las recetas de la comunidad.')
      })
    recipesApi.savedSourceIds().then(setSaved).catch(() => {})
  }, [])

  const shown = useMemo(() => {
    const nq = normalize(q.trim())
    const out = (list ?? []).filter((r) => {
      if (filters.categories.length && !filters.categories.includes(r.category)) return false
      if (filters.include.some((i) => !hasIngredient(r, i))) return false
      if (filters.exclude.some((i) => hasIngredient(r, i))) return false
      if (!nq) return true
      return normalize(`${r.title} ${r.authorName} ${r.ingredients.map((i) => i.name).join(' ')}`).includes(nq)
    })
    return sort === 'Recientes'
      ? [...out].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      : [...out].sort((a, b) => (b.saves ?? 0) - (a.saves ?? 0))
  }, [list, q, filters, sort])

  return (
    <TabScreen>
      <div className="px-5 pt-7">
        <h1 className="m-0 text-[24px] leading-[1.15] font-extrabold tracking-[-0.01em]">Explorar</h1>
        <p className="m-0 mt-1 text-[15px] font-medium text-muted-2">Recetas que comparte la comunidad.</p>
      </div>

      <div className="relative mx-5 mt-4 flex h-12 items-center gap-2.5 rounded-full bg-soft pr-11 pl-4 text-muted">
        <IconSearch />
        <input
          type="text"
          inputMode="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Busca por plato, ingrediente o autor..."
          aria-label="Buscar recetas de la comunidad"
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-base font-medium text-ink outline-none"
        />
        <ClearButton value={q} onClear={() => setQ('')} label="Borrar búsqueda" />
      </div>

      {/* Orden (a lo ancho) y botón de filtros */}
      <div className="flex items-center gap-2 px-5 pt-3">
        <div className="flex flex-1 rounded-full bg-soft p-1" role="group" aria-label="Ordenar">
          {['Populares', 'Recientes'].map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={sort === k}
              onClick={() => setSort(k)}
              className={`h-10 flex-1 cursor-pointer rounded-full border-0 px-3 text-[15px] font-bold ${sort === k ? 'bg-white text-ink shadow-sm' : 'bg-transparent text-muted-2'}`}
            >
              {k}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          aria-haspopup="dialog"
          aria-label={nFilters ? `Filtros (${nFilters} ${nFilters === 1 ? 'activo' : 'activos'})` : 'Filtros'}
          className={`relative inline-flex h-12 flex-none cursor-pointer items-center gap-2 rounded-full border-0 px-4 text-[15px] font-bold ${nFilters ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
        >
          <IconFilter />
          Filtros
          {nFilters > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-amarillo text-xs font-extrabold text-ink">{nFilters}</span>
          )}
        </button>
      </div>

      <div className="flex min-h-11 items-center justify-between gap-3 px-5 pt-2">
        <span className="text-[15px] font-semibold text-muted-2">{list ? plural(shown.length, 'receta', 'recetas') : ''}</span>
        {nFilters > 0 && (
          <button
            type="button"
            onClick={() => setFilters(NO_FILTERS)}
            className="h-11 cursor-pointer border-0 bg-transparent px-1 text-sm font-bold text-ink underline underline-offset-4"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {!list ? (
        <div className="flex py-16">
          <Spinner />
        </div>
      ) : error ? (
        <EmptyNote title={error} />
      ) : list.length === 0 ? (
        <EmptyNote title="Aún no hay recetas de la comunidad" text="Publica una de tus recetas desde Editar para que otras personas la vean." />
      ) : shown.length === 0 ? (
        <EmptyNote title="Sin resultados" text="Prueba con otra palabra o cambia los filtros." />
      ) : (
        <div role="list" aria-label="Recetas de la comunidad" className="grid grid-cols-2 gap-3 px-5 pt-3 [&>*]:w-full [&>div>a]:w-full">
          {shown.map((r) => (
            <MiniRecipeCard key={r.id} recipe={r} showAuthor saved={saved.has(r.id)} onActions={setActionsFor} />
          ))}
        </div>
      )}

      {filtersOpen && (
        <FiltersSheet
          value={filters}
          categories={usedCategories(list ?? [])}
          suggestions={ingredientSuggestions(list ?? [])}
          onApply={(f) => {
            setFilters(f)
            setFiltersOpen(false)
          }}
          onClose={() => setFiltersOpen(false)}
        />
      )}

      {actionsFor && (
        <RecipeActionsSheet
          recipe={actionsFor}
          saved={saved.has(actionsFor.id)}
          onSaved={markSaved}
          onClose={() => setActionsFor(null)}
        />
      )}
    </TabScreen>
  )
}

/** Hoja de filtros: categoría, ingredientes que debe tener y que no debe tener. */
function FiltersSheet({ value, categories, suggestions, onApply, onClose }) {
  const [f, setF] = useState(value)
  const toggle = (key, item) =>
    setF((p) => ({ ...p, [key]: p[key].includes(item) ? p[key].filter((x) => x !== item) : [...p[key], item] }))

  const chip = (key, item) => {
    const on = f[key].includes(item)
    return (
      <button
        key={item}
        type="button"
        aria-pressed={on}
        onClick={() => toggle(key, item)}
        className={`h-10 cursor-pointer rounded-full border-0 px-4 text-[15px] font-semibold ${on ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
      >
        {item}
      </button>
    )
  }

  return (
    <Sheet title="Filtros" onClose={onClose}>
      <div className="field">
        <span className="field-label">Categoría</span>
        {categories.length ? (
          <div className="flex flex-wrap gap-2">{categories.map((c) => chip('categories', c))}</div>
        ) : (
          <span className="text-sm text-muted-2">Aún no hay categorías.</span>
        )}
      </div>

      <IngredientPicker
        id="flt-include"
        label="Ingredientes que contiene"
        placeholder="Busca un ingrediente que tengas"
        help={f.include.length > 1 ? 'Se muestran recetas que tengan todos estos ingredientes.' : ''}
        value={f.include}
        onChange={(include) => setF((p) => ({ ...p, include }))}
        suggestions={suggestions}
      />

      <IngredientPicker
        id="flt-exclude"
        tone="exclude"
        label="Excluir ingredientes"
        placeholder="Ej: cilantro, maní, gluten..."
        help="Se ocultan las recetas que tengan alguno de estos ingredientes."
        value={f.exclude}
        onChange={(exclude) => setF((p) => ({ ...p, exclude }))}
        suggestions={suggestions}
      />

      <div className="flex gap-2">
        <button type="button" onClick={() => setF(NO_FILTERS)} className="btn-secondary flex-1">
          Limpiar
        </button>
        <button type="button" onClick={() => onApply(f)} className="btn-primary flex-[2]">
          Ver resultados
        </button>
      </div>
    </Sheet>
  )
}
