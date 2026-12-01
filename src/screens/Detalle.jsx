import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CATEGORY_BG, plural, recipesApi } from '../lib/recipes'
import { shoppingApi } from '../lib/shopping'
import { useHandsFree, useRecipe } from '../lib/useRecipe'
import { Diamond, Plate, RoundButton, Screen, Spinner, Toggle } from '../components/ui'
import {
  ClockBadge,
  IconBack,
  IconBookmark,
  IconCart,
  IconCheck,
  IconDotsVertical,
  IconHand,
  IconPencil,
  IconPlay,
  IconShare,
  IconTrash,
} from '../components/Icons'
import NotFound from './NotFound'

export default function Detalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { recipe: r, loading } = useRecipe(id)
  const [checked, setChecked] = useState({})
  const [hands, setHands] = useHandsFree()
  const [deleting, setDeleting] = useState(false)
  const [toast, setToast] = useState('')
  const [savedIds, setSavedIds] = useState(new Set())
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    recipesApi.savedSourceIds().then(setSavedIds).catch(() => {})
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2500)
    return () => clearTimeout(t)
  }, [toast])

  if (loading)
    return (
      <Screen>
        <Spinner />
      </Screen>
    )
  if (!r) return <NotFound />

  const done = r.ingredients.filter((_, i) => checked[i]).length
  const mine = r.isMine !== false
  const source = mine
    ? [r.source, r.sourceDetail].filter(Boolean).join(' · ')
    : `${r.authorName || 'Anónimo'} · Comunidad`
  const alreadySaved = !mine && savedIds.has(r.id)

  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/'))

  // Guarda una copia de la receta de otra persona en "Mis recetas".
  const saveCopy = async () => {
    setSaving(true)
    try {
      const copy = await recipesApi.saveCopy(r)
      setSavedIds((s) => new Set(s).add(r.id))
      setToast('Guardada en Mis recetas')
      setTimeout(() => navigate(`/receta/${copy.id}`, { replace: true }), 900)
    } catch (e) {
      setToast(e.message || 'No se pudo guardar la receta.')
    } finally {
      setSaving(false)
    }
  }

  // Agrega a Compras los ingredientes no marcados (o todos si no hay ninguno marcado).
  const addToShopping = async () => {
    const pending = r.ingredients.filter((_, i) => !checked[i])
    const items = (pending.length ? pending : r.ingredients).map((i) => ({ name: i.name, qty: i.qty, recipeTitle: r.title }))
    try {
      await shoppingApi.add(items)
      setToast(`${plural(items.length, 'ingrediente agregado', 'ingredientes agregados')} a Compras`)
    } catch {
      setToast('No se pudo agregar a Compras.')
    }
  }

  const remove = async () => {
    if (!window.confirm(`¿Eliminar “${r.title}”? Esta acción no se puede deshacer.`)) return
    setDeleting(true)
    try {
      await recipesApi.remove(r.id)
      navigate('/', { replace: true })
    } catch (e) {
      alert(e.message)
      setDeleting(false)
    }
  }

  // Comparte la receta como texto (las recetas son privadas de cada cuenta,
  // así que un link no serviría a otra persona).
  const share = async () => {
    const text = [
      r.title,
      `${r.minutes} min · ${r.category}`,
      '',
      'Ingredientes:',
      ...r.ingredients.map((i) => `• ${[i.qty, i.name].filter(Boolean).join(' ')}${i.mod ? ` (mi versión: ${i.mod})` : ''}`),
      '',
      'Preparación:',
      ...r.steps.map((s, n) => `${n + 1}. ${s.text}`),
      ...(r.notes ? ['', `Mis cambios: ${r.notes}`] : []),
      '',
      'Compartido desde RecipeBox',
    ].join('\n')
    if (navigator.share) {
      try {
        await navigator.share({ title: r.title, text })
        return
      } catch (e) {
        if (e?.name === 'AbortError') return // la persona cerró el menú de compartir
      }
    }
    // Sin menú nativo (p. ej. en computador): copiar al portapapeles.
    setToast(copyText(text) ? 'Receta copiada. Pégala donde quieras compartirla.' : 'No se pudo copiar la receta.')
  }

  return (
    <Screen>
      {toast && (
        <div
          role="status"
          className="absolute inset-x-4 top-4 z-50 rounded-2xl bg-ink px-4 py-3 text-center text-[15px] font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
      <div className="flex-1 overflow-y-auto">
        <div
          className={`relative mx-3 mt-3 box-border h-[330px] overflow-clip rounded-[34px] p-[18px] ${CATEGORY_BG[r.category] ?? 'bg-soft'}`}
        >
          <Diamond className="top-[60px] left-[150px]" size={110} radius={22} alpha={0.35} />
          <Diamond className="top-10 right-[30px]" size={70} radius={14} alpha={0.35} />
          <Plate
            src={r.heroImageUrl || r.imageUrl}
            alt={r.title}
            size={230}
            className="-right-[76px] -bottom-12 shadow-[0_18px_30px_-16px_rgba(0,0,0,0.55)]"
          />
          <div className="relative flex justify-between">
            <RoundButton onClick={goBack} label="Volver" white>
              <IconBack />
            </RoundButton>
            <RecipeMenu
              canEdit={mine}
              onEdit={() => navigate(`/receta/${r.id}/editar`)}
              onDelete={remove}
              onShare={share}
            />
          </div>
          <div className="relative mt-[26px] flex w-[190px] flex-col gap-3">
            <h1 className="m-0 text-[28px] leading-[1.05] font-extrabold tracking-[-0.02em]">{r.title}</h1>
            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex h-[34px] items-center gap-1.5 rounded-full bg-white px-3 text-base font-semibold">
                <ClockBadge />
                {r.minutes} min
              </span>
              <span className="inline-flex h-[34px] items-center rounded-full bg-white/65 px-3 text-[15px] font-semibold">
                {r.category}
              </span>
            </div>
            {source && <span className="text-[15px] font-semibold text-[#3E4A23]">De: {source}</span>}
            <span className="text-[15px] font-semibold text-[#3E4A23]">
              {plural(r.ingredients.length, 'ingrediente', 'ingredientes')} · {plural(r.steps.length, 'paso', 'pasos')}
            </span>
          </div>
        </div>

        {r.notes && mine && (
          <section className="relative mx-3 mt-3 flex items-start gap-3.5 overflow-hidden rounded-[30px] bg-lavanda px-5 py-[18px]">
            <span className="grid size-12 flex-none place-items-center rounded-full bg-white">
              <IconPencil size={20} extra />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="m-0 text-lg font-extrabold">Mis cambios</h2>
              <p className="m-0 text-[15px] leading-[1.45] font-medium whitespace-pre-line">{r.notes}</p>
            </div>
          </section>
        )}

        {r.ingredients.length > 0 && (
          <section className="mx-3 mt-3 rounded-[30px] bg-soft-2 px-5 py-[18px]">
            <div className="mb-1.5 flex items-baseline justify-between">
              <h2 className="m-0 text-[20px] font-extrabold">Ingredientes</h2>
              <span className="text-[15px] font-semibold text-muted-2">
                {done} de {r.ingredients.length} listos
              </span>
            </div>
            {r.ingredients.map((it, i) => {
              const on = !!checked[i]
              return (
                <button
                  key={i}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => setChecked((c) => ({ ...c, [i]: !c[i] }))}
                  className={`flex min-h-[52px] w-full cursor-pointer items-start gap-3 border-0 bg-transparent py-3 text-left text-ink ${i === 0 ? '' : 'border-t border-solid border-line'}`}
                >
                  <span
                    className={`mt-px grid size-[26px] flex-none place-items-center rounded-full ${on ? 'bg-ink text-white' : 'bg-white shadow-[inset_0_0_0_2px_#C9C9D3]'}`}
                  >
                    {on && <IconCheck w={3.2} />}
                  </span>
                  <span className="flex flex-1 flex-col gap-1.5 text-[15px] leading-[1.35]">
                    <span className={on ? 'text-muted line-through' : 'font-semibold text-ink'}>{it.name}</span>
                    {it.mod && (
                      <span className="inline-flex items-center gap-[5px] self-start rounded-full bg-durazno px-2.5 py-1 text-[13px] font-bold">
                        <IconPencil size={12} w={2.4} />
                        Mi versión: {it.mod}
                      </span>
                    )}
                  </span>
                  {it.qty && (
                    <span className="flex-none pt-0.5 text-[15px] font-semibold whitespace-nowrap text-muted-2">{it.qty}</span>
                  )}
                </button>
              )
            })}
            <div className="mt-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={addToShopping}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-0 bg-ink px-[18px] text-[15px] font-bold text-white"
              >
                <IconCart size={18} />
                {done > 0 && done < r.ingredients.length ? 'Agregar faltantes a compras' : 'Agregar a compras'}
              </button>
              <button
                type="button"
                onClick={() => setChecked({})}
                className="h-11 cursor-pointer rounded-full border-0 bg-white px-[18px] text-[15px] font-bold text-ink"
              >
                Desmarcar todo
              </button>
            </div>
          </section>
        )}

        {r.steps.length > 0 && (
          <section className="mx-3 mt-3 mb-6 rounded-[30px] bg-soft-2 px-5 py-[18px]">
            <h2 className="m-0 mb-1.5 text-[20px] font-extrabold">Preparación</h2>
            {r.steps.map((s, i) => (
              <div key={i} className={`flex gap-3.5 py-3.5 ${i === 0 ? '' : 'border-t border-solid border-line'}`}>
                <span className="grid size-9 flex-none place-items-center rounded-full bg-ink text-base font-extrabold text-white">
                  {i + 1}
                </span>
                <p className="m-0 mt-1.5 text-[15px] leading-normal font-medium">{s.text}</p>
              </div>
            ))}
          </section>
        )}
      </div>

      <div className="pb-safe flex flex-none flex-col gap-1.5 bg-white px-4 pt-3 shadow-[0_-10px_24px_-18px_rgba(0,0,0,0.35)]">
        {!mine && (
          <button type="button" onClick={saveCopy} disabled={saving || alreadySaved} className="btn-secondary">
            <IconBookmark filled={alreadySaved} />
            {alreadySaved ? 'Ya está en Mis recetas' : saving ? 'Guardando...' : 'Guardar en Mis recetas'}
          </button>
        )}
        {r.steps.length > 0 ? (
          <Link
            to={`/receta/${r.id}/cocinar`}
            className="btn-primary"
          >
            <IconPlay />
            Empezar a cocinar
          </Link>
        ) : (
          <p className="m-0 py-3 text-center text-base font-semibold text-muted-2">Agrega pasos para usar el Modo Cocina.</p>
        )}
        <div className="flex min-h-[52px] items-center gap-3 px-1 text-base font-bold">
          <span className="grid size-9 place-items-center rounded-full bg-menta">
            <IconHand />
          </span>
          <span className="flex-1">Control por gestos (Manos libres)</span>
          <Toggle on={hands} onChange={setHands} label="Control por gestos (Manos libres)" />
        </div>
      </div>
      {deleting && <div className="absolute inset-0 bg-white/60" aria-hidden="true" />}
    </Screen>
  )
}

/** Botón de 3 puntos con el menú de acciones de la receta. */
function RecipeMenu({ canEdit = true, onEdit, onDelete, onShare }) {
  const [pos, setPos] = useState(null) // null = cerrado
  const btn = useRef(null)
  const first = useRef(null)
  const open = pos !== null

  const close = (refocus = true) => {
    setPos(null)
    if (refocus) btn.current?.focus({ preventScroll: true })
  }

  const toggle = () => {
    if (open) return close()
    // El menú se posiciona fijo para que la tarjeta (overflow-hidden) no lo corte.
    const b = btn.current.getBoundingClientRect()
    setPos({ top: b.bottom + 8, right: window.innerWidth - b.right })
  }

  useEffect(() => {
    if (!open) return
    first.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const pick = (fn) => () => {
    close(false)
    fn()
  }

  const item =
    'flex h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border-0 bg-transparent px-3 text-left text-[15px] font-bold hover:bg-soft focus-visible:bg-soft focus-visible:outline-none'

  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={toggle}
        aria-label="Más opciones"
        aria-haspopup="menu"
        aria-expanded={open}
        className="grid size-12 flex-none cursor-pointer place-items-center rounded-full border-0 bg-white text-ink"
      >
        <IconDotsVertical />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => close()} aria-hidden="true" />
          <div
            role="menu"
            aria-label="Opciones de la receta"
            style={{ top: pos.top, right: pos.right }}
            className="fixed z-50 flex w-[200px] flex-col rounded-[22px] bg-white p-1.5 text-ink shadow-[0_16px_40px_-12px_rgba(0,0,0,0.35)]"
          >
            <button ref={first} type="button" role="menuitem" onClick={pick(onShare)} className={item}>
              <IconShare />
              Compartir
            </button>
            {canEdit && (
              <>
                <button type="button" role="menuitem" onClick={pick(onEdit)} className={item}>
                  <IconPencil size={19} w={2.2} extra />
                  Editar
                </button>
                <button type="button" role="menuitem" onClick={pick(onDelete)} className={`${item} text-error`}>
                  <IconTrash />
                  Eliminar
                </button>
              </>
            )}
          </div>
        </>
      )}
    </>
  )
}

/** Copia texto de forma síncrona (funciona aunque la API de portapapeles no esté disponible). */
function copyText(text) {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  ta.remove()
  if (!ok) navigator.clipboard?.writeText(text).catch(() => {})
  return ok || Boolean(navigator.clipboard)
}
