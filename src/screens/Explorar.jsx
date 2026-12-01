import { useEffect, useMemo, useState } from 'react'
import { CATEGORIES, normalize, plural, recipesApi } from '../lib/recipes'
import { TabScreen } from '../components/TabBar'
import { Spinner } from '../components/ui'
import { Chips, EmptyNote, MiniRecipeCard } from '../components/Cards'
import { IconSearch } from '../components/Icons'

/** Explorar: recetas que otras personas publicaron en la comunidad. */
export default function Explorar() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(new Set())
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Todas')
  const [sort, setSort] = useState('Populares')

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
      if (cat !== 'Todas' && r.category !== cat) return false
      if (!nq) return true
      return normalize(`${r.title} ${r.authorName} ${r.ingredients.map((i) => i.name).join(' ')}`).includes(nq)
    })
    return sort === 'Recientes'
      ? [...out].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      : [...out].sort((a, b) => (b.saves ?? 0) - (a.saves ?? 0))
  }, [list, q, cat, sort])

  return (
    <TabScreen>
      <div className="px-5 pt-7">
        <h1 className="m-0 text-[24px] leading-[1.15] font-extrabold tracking-[-0.01em]">Explorar</h1>
        <p className="m-0 mt-1 text-[15px] font-medium text-muted-2">Recetas que comparte la comunidad.</p>
      </div>

      <div className="mx-5 mt-4 flex h-12 items-center gap-2.5 rounded-full bg-soft px-4 text-muted">
        <IconSearch />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Busca por plato, ingrediente o autor..."
          aria-label="Buscar recetas de la comunidad"
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-base font-medium text-ink outline-none"
        />
      </div>

      <div className="pt-3">
        <Chips items={['Todas', ...CATEGORIES]} value={cat} onChange={setCat} label="Filtrar por tipo de plato" />
      </div>

      <div className="flex items-center justify-between gap-3 px-5 pt-4">
        <span className="text-[15px] font-semibold text-muted-2">
          {list ? plural(shown.length, 'receta', 'recetas') : ''}
        </span>
        <div className="flex rounded-full bg-soft p-1" role="group" aria-label="Ordenar">
          {['Populares', 'Recientes'].map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={sort === k}
              onClick={() => setSort(k)}
              className={`h-9 cursor-pointer rounded-full border-0 px-3.5 text-sm font-bold ${sort === k ? 'bg-white text-ink shadow-sm' : 'bg-transparent text-muted-2'}`}
            >
              {k}
            </button>
          ))}
        </div>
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
        <EmptyNote title="Sin resultados" text="Prueba con otra palabra o categoría." />
      ) : (
        <div role="list" aria-label="Recetas de la comunidad" className="grid grid-cols-2 gap-3 px-5 pt-3 [&>a]:w-full">
          {shown.map((r) => (
            <MiniRecipeCard key={r.id} recipe={r} showAuthor saved={saved.has(r.id)} />
          ))}
        </div>
      )}
    </TabScreen>
  )
}
