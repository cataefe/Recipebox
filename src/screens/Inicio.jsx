import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { INGREDIENT_CHIPS, usedCategories, hasIngredient, recipesApi } from '../lib/recipes'
import { groupsApi } from '../lib/groups'
import { isSupabaseEnabled } from '../lib/supabase'
import { TabScreen } from '../components/TabBar'
import { Plate, Spinner } from '../components/ui'
import {
  Carousel,
  Chips,
  EmptyNote,
  GroupCard,
  MiniRecipeCard,
  NewGroupCard,
  SectionHeader,
} from '../components/Cards'
import AccountMenu from '../components/AccountMenu'
import { IconArrowRight, IconSparkle } from '../components/Icons'
import { CreateGroupSheet } from '../components/GroupSheets'
import RecipeActionsSheet from '../components/RecipeActionsSheet'

export default function Inicio() {
  const navigate = useNavigate()
  const [mine, setMine] = useState(null)
  const [popular, setPopular] = useState(null)
  const [popularError, setPopularError] = useState('')
  const [saved, setSaved] = useState(new Set())
  const [groups, setGroups] = useState(null)
  const [cat, setCat] = useState('Todas')
  const [ing, setIng] = useState('Todas')
  const [seeding, setSeeding] = useState(false)
  const [newGroup, setNewGroup] = useState(false)
  const [error, setError] = useState('')
  const [actionsFor, setActionsFor] = useState(null)

  const markSaved = (id) => {
    setSaved((s) => new Set(s).add(id))
    setPopular((l) => l?.map((r) => (r.id === id ? { ...r, saves: (r.saves ?? 0) + 1 } : r)))
    loadMine()
  }

  const loadMine = () => recipesApi.list().then(setMine).catch((e) => setError(e.message))

  useEffect(() => {
    loadMine()
    groupsApi
      .list()
      .then(setGroups)
      .catch(() => setGroups([]))
    recipesApi
      .listPublic()
      .then(setPopular)
      .catch(() => {
        setPopular([])
        setPopularError('No se pudieron cargar las recetas populares.')
      })
    recipesApi.savedSourceIds().then(setSaved).catch(() => {})
  }, [])

  const lastCooked = useMemo(
    () =>
      mine?.filter((r) => r.lastCookedAt).sort((a, b) => b.lastCookedAt.localeCompare(a.lastCookedAt))[0] ?? null,
    [mine],
  )
  const mineFiltered = useMemo(() => (mine ?? []).filter((r) => cat === 'Todas' || r.category === cat), [mine, cat])
  const popularFiltered = useMemo(
    () => (popular ?? []).filter((r) => ing === 'Todas' || hasIngredient(r, ing)).slice(0, 12),
    [popular, ing],
  )

  const seed = async () => {
    setSeeding(true)
    try {
      await recipesApi.seed()
      await loadMine()
    } catch (e) {
      setError(e.message)
    } finally {
      setSeeding(false)
    }
  }

  const createGroup = (g) => {
    setNewGroup(false)
    navigate(`/grupos/${g.id}`)
  }

  return (
    <TabScreen>
      <div className="flex items-center justify-between gap-3 px-5 pt-7">
        <h1 className="m-0 text-[24px] leading-[1.15] font-extrabold tracking-[-0.01em] text-balance">¿Qué cocinamos hoy?</h1>
        {isSupabaseEnabled && <AccountMenu />}
      </div>

      {error && <p className="mx-5 mt-4 rounded-2xl bg-error-bg p-4 text-sm font-semibold text-error">{error}</p>}

      {/* Asistente: ayuda a decidir qué cocinar */}
      <Link
        to="/asistente"
        className="mx-5 mt-4 flex min-h-14 items-center gap-3 rounded-full border-2 border-solid border-ink bg-white py-1.5 pr-2 pl-2 text-ink no-underline"
      >
        <span className="grid size-10 flex-none place-items-center rounded-full bg-lavanda">
          <IconSparkle size={20} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <b className="text-[15px] leading-tight">¿No sabes qué cocinar?</b>
          <span className="truncate text-[13px] font-semibold text-muted-2">Pregúntale al asistente</span>
        </span>
        <span className="grid size-10 flex-none place-items-center rounded-full bg-amarillo">
          <IconArrowRight size={18} />
        </span>
      </Link>

      {lastCooked && (
        <div className="relative mx-5 mt-3 box-border flex min-h-[112px] items-center overflow-clip rounded-[24px] bg-crema px-4 py-3.5">
          <Plate src={lastCooked.imageUrl} alt={lastCooked.title} size={104} className="top-1/2 -right-5 -translate-y-1/2" />
          <div className="relative flex w-[210px] max-w-[calc(100%-96px)] flex-col items-start gap-1">
            <span className="text-[13px] font-semibold text-[#5B5420]">Lo último que cocinaste</span>
            <h2 className="m-0 line-clamp-1 text-[17px] leading-[1.15] font-extrabold">{lastCooked.title}</h2>
            <Link
              to={`/receta/${lastCooked.id}/cocinar`}
              className="mt-1 inline-flex h-10 items-center rounded-full bg-amarillo px-4 text-[15px] font-extrabold text-ink no-underline"
            >
              Cocinar de nuevo
            </Link>
          </div>
        </div>
      )}

      {/* 1. Mis recetas */}
      <SectionHeader title="Mis recetas" to="/recetario" count={mine?.length} />
      <Chips items={['Todas', ...usedCategories(mine ?? [])]} value={cat} onChange={setCat} label="Filtrar mis recetas por tipo de plato" />
      {!mine ? (
        <div className="flex py-10">
          <Spinner />
        </div>
      ) : mine.length === 0 ? (
        <EmptyNote
          title="Aún no tienes recetas"
          text="Crea la primera o carga las de ejemplo."
          action={
            <button type="button" onClick={seed} disabled={seeding} className="btn-secondary">
              {seeding ? 'Cargando...' : 'Cargar recetas de ejemplo'}
            </button>
          }
        />
      ) : mineFiltered.length === 0 ? (
        <EmptyNote title={`No tienes recetas de ${cat.toLowerCase()}`} />
      ) : (
        <Carousel label="Mis recetas">
          {mineFiltered.map((r) => (
            <MiniRecipeCard key={r.id} recipe={r} />
          ))}
        </Carousel>
      )}

      {/* 2. Recetas compartidas */}
      <SectionHeader title="Recetas compartidas" to="/recetario?vista=grupos" />
      {groups && (
        <Carousel label="Grupos">
          {groups.map((g) => (
            <GroupCard key={g.id} group={g} />
          ))}
          <NewGroupCard onClick={() => setNewGroup(true)} />
        </Carousel>
      )}

      {/* 3. Recetas populares */}
      <SectionHeader title="Recetas populares" to="/explorar" />
      <Chips items={['Todas', ...INGREDIENT_CHIPS]} value={ing} onChange={setIng} label="Filtrar recetas populares por ingrediente" />
      {!popular ? (
        <div className="flex py-10">
          <Spinner />
        </div>
      ) : popularError ? (
        <EmptyNote title={popularError} />
      ) : popular.length === 0 ? (
        <EmptyNote
          title="Aún no hay recetas de la comunidad"
          text="Publica una de tus recetas para que otras personas la vean."
        />
      ) : popularFiltered.length === 0 ? (
        <EmptyNote title={`No hay recetas populares con ${ing.toLowerCase()}`} />
      ) : (
        <Carousel label="Recetas populares">
          {popularFiltered.map((r) => (
            <MiniRecipeCard key={r.id} recipe={r} showAuthor saved={saved.has(r.id)} onActions={setActionsFor} />
          ))}
        </Carousel>
      )}

      {actionsFor && (
        <RecipeActionsSheet
          recipe={actionsFor}
          saved={saved.has(actionsFor.id)}
          onSaved={markSaved}
          onClose={() => setActionsFor(null)}
        />
      )}
      {newGroup && <CreateGroupSheet onCreated={createGroup} onClose={() => setNewGroup(false)} />}
    </TabScreen>
  )
}
