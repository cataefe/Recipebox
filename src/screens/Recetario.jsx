import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { usedCategories, normalize, plural, recipesApi } from '../lib/recipes'
import { groupsApi } from '../lib/groups'
import { TabScreen } from '../components/TabBar'
import { Spinner } from '../components/ui'
import { Chips, EmptyNote, GroupCard, NewGroupCard, RecipeCard } from '../components/Cards'
import { CreateGroupSheet } from '../components/GroupSheets'
import { IconSearch } from '../components/Icons'
import ClearButton from '../components/ClearButton'

/** Recetario: todas mis recetas y mis grupos. */
export default function Recetario() {
  const [params, setParams] = useSearchParams()
  const vista = params.get('vista') === 'grupos' ? 'grupos' : 'recetas'

  return (
    <TabScreen>
      <div className="px-5 pt-7">
        <h1 className="m-0 text-[24px] leading-[1.15] font-extrabold tracking-[-0.01em]">Recetario</h1>
      </div>
      <div className="mx-5 mt-4 grid grid-cols-2 rounded-full bg-soft p-1" role="tablist" aria-label="Recetario">
        {[
          ['recetas', 'Mis recetas'],
          ['grupos', 'Mis grupos'],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={vista === k}
            onClick={() => setParams(k === 'grupos' ? { vista: 'grupos' } : {}, { replace: true })}
            className={`h-10 cursor-pointer rounded-full border-0 text-[15px] font-bold ${vista === k ? 'bg-white text-ink shadow-sm' : 'bg-transparent text-muted-2'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {vista === 'grupos' ? <MisGrupos /> : <MisRecetas />}
    </TabScreen>
  )
}

function MisRecetas() {
  const [recipes, setRecipes] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('Todas')

  useEffect(() => {
    recipesApi.list().then(setRecipes).catch((e) => setError(e.message))
  }, [])

  const list = useMemo(() => {
    const nq = normalize(q.trim())
    return (recipes ?? []).filter((r) => {
      if (cat !== 'Todas' && r.category !== cat) return false
      return !nq || normalize(r.title + ' ' + r.ingredients.map((i) => i.name).join(' ')).includes(nq)
    })
  }, [recipes, q, cat])

  return (
    <>
      <div className="relative mx-5 mt-4 flex h-12 items-center gap-2.5 rounded-full bg-soft pr-11 pl-4 text-muted">
        <IconSearch />
        <input
          type="text"
          inputMode="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por título o ingrediente..."
          aria-label="Buscar en mis recetas"
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-base font-medium text-ink outline-none"
        />
        <ClearButton value={q} onClear={() => setQ('')} label="Borrar búsqueda" />
      </div>
      <div className="pt-3">
        <Chips items={['Todas', ...usedCategories(recipes ?? [])]} value={cat} onChange={setCat} label="Filtrar por tipo de plato" />
      </div>
      {error && <p className="mx-5 mt-3 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>}
      {!recipes ? (
        <div className="flex py-16">
          <Spinner />
        </div>
      ) : list.length === 0 ? (
        <EmptyNote
          title={recipes.length ? 'Sin resultados' : 'Aún no tienes recetas'}
          text={recipes.length ? 'Prueba con otro ingrediente o categoría.' : 'Crea una desde la pestaña Nueva.'}
        />
      ) : (
        <>
          <p className="m-0 px-5 pt-4 text-[15px] font-semibold text-muted-2">{plural(list.length, 'receta', 'recetas')}</p>
          <div className="flex flex-col gap-3.5 px-5 pt-3">
            {list.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        </>
      )}
    </>
  )
}

function MisGrupos() {
  const navigate = useNavigate()
  const [groups, setGroups] = useState(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    groupsApi
      .list()
      .then(setGroups)
      .catch((e) => {
        setGroups([])
        setError(e.message)
      })
  }, [])

  const create = (g) => {
    setCreating(false)
    navigate(`/grupos/${g.id}`)
  }

  return (
    <>
      {error && <p className="mx-5 mt-4 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>}
      {!groups ? (
        <div className="flex py-16">
          <Spinner />
        </div>
      ) : (
        <div className="flex flex-col gap-3 px-5 pt-4">
          {groups.map((g) => (
            <GroupCard key={g.id} group={g} wide />
          ))}
          <NewGroupCard wide onClick={() => setCreating(true)} />
        </div>
      )}
      {creating && (
        <CreateGroupSheet onCreated={create} onClose={() => setCreating(false)} />
      )}
    </>
  )
}
