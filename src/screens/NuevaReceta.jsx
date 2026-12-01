import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { FROM_APP, useBackToRecipe } from '../lib/useRecipe'
import { useAuth } from '../lib/auth'
import { groupsApi } from '../lib/groups'
import { Sheet } from '../components/GroupSheets'
import {
  categoryBg,
  guessStepUses,
  lines,
  parseIngredient,
  parseStepMinutes,
  plural,
  recipesApi,
} from '../lib/recipes'
import { RoundButton, Screen, Spinner, Toggle } from '../components/ui'
import CategorySheet from '../components/CategorySheet'
import NotFound from './NotFound'
import { IconAlert, IconBack, IconCheck, IconChevronDown, IconPencil, IconPhoto, IconPlus } from '../components/Icons'
import ClearButton from '../components/ClearButton'

const DRAFT_KEY = 'recipebox:draft'
const EMPTY = {
  title: '',
  category: 'Fondos',
  minutes: '',
  ing: '',
  st: '',
  notes: '',
  source: 'Familia',
  sourceDetail: '',
  isPublic: false,
  authorName: '',
}

function loadDraft() {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}') }
  } catch {
    return EMPTY
  }
}

const ingLine = (i) => [i.qty, i.name].filter(Boolean).join(' ')

/** Pantalla para crear una receta o, con :id en la ruta, editarla. */
export default function NuevaReceta() {
  const navigate = useNavigate()
  const { id } = useParams()
  const editing = Boolean(id)
  const location = useLocation()
  const backToRecipe = useBackToRecipe(id)
  // Nueva receta: vuelve a donde estaba (o a Inicio si se abrió directo).
  const goBack = editing ? backToRecipe : () => (location.key !== 'default' ? navigate(-1) : navigate('/', { replace: true }))
  // Receta importada (desde link o foto) que llega desde la hoja "Nueva".
  const imported = !editing ? location.state?.prefill ?? null : null
  const [f, setF] = useState(() => (editing ? EMPTY : imported ? { ...EMPTY, ...imported } : loadDraft()))
  const [importedImage, setImportedImage] = useState(() => (imported ? location.state.imageUrl || '' : ''))
  const [importNote, setImportNote] = useState(() => (imported ? location.state.note || '' : ''))
  const [original, setOriginal] = useState(null)
  const [loading, setLoading] = useState(editing)
  const [tried, setTried] = useState(false)
  const [photo, setPhoto] = useState(null) // File
  const [preview, setPreview] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [draftSaved, setDraftSaved] = useState(false)
  const [catSheet, setCatSheet] = useState(false)
  const [visSheet, setVisSheet] = useState(false)
  // Receta creada desde un grupo: al guardarla se agrega a ese grupo.
  const forGroup = !editing && location.state?.groupId ? { id: location.state.groupId, name: location.state.groupName } : null
  const { profile } = useAuth()
  // Al publicar, el autor es tu usuario.
  const myAuthor = profile?.username ? `@${profile.username}` : ''

  // Al editar, carga la receta en el formulario.
  useEffect(() => {
    if (!editing) return
    recipesApi
      .get(id)
      .then((r) => {
        setOriginal(r)
        if (!r) return
        setF({
          title: r.title,
          category: r.category,
          minutes: r.minutes ? String(r.minutes) : '',
          ing: r.ingredients.map(ingLine).join('\n'),
          st: r.steps.map((s) => s.text).join('\n'),
          notes: r.notes ?? '',
          source: r.source ?? '',
          sourceDetail: r.sourceDetail ?? '',
          isPublic: Boolean(r.isPublic),
          authorName: r.authorName ?? '',
        })
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [editing, id])

  // Si se importa otra receta estando ya en esta pantalla, se reemplaza el formulario.
  const [lastKey, setLastKey] = useState(location.key)
  if (location.key !== lastKey) {
    setLastKey(location.key)
    if (!editing && location.state?.prefill) {
      setF({ ...EMPTY, ...location.state.prefill })
      setImportedImage(location.state.imageUrl || '')
      setImportNote(location.state.note || '')
      setPhoto(null)
      setTried(false)
    }
  }

  // Borrador guardado automáticamente (solo al crear)
  useEffect(() => {
    if (editing) return
    const t = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(f))
        setDraftSaved(JSON.stringify(f) !== JSON.stringify(EMPTY))
      } catch {
        /* ignorar */
      }
    }, 400)
    return () => clearTimeout(t)
  }, [f, editing])

  useEffect(() => {
    if (!photo) return setPreview('')
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }))
  const ok = f.title.trim() !== ''
  const err = tried && !ok
  const nIng = lines(f.ing).length
  const nSt = lines(f.st).length

  // Al crear, primero se elige si la receta es pública o privada.
  const askVisibility = () => {
    setTried(true)
    if (!ok || saving) return
    if (editing) save(f.isPublic)
    else setVisSheet(true)
  }

  const save = async (isPublic) => {
    setTried(true)
    if (!ok || saving) return
    setVisSheet(false)
    setSaving(true)
    setError('')
    try {
      // Al editar se conservan "Mi versión", temporizadores e ingredientes
      // por paso de las líneas que no cambiaron.
      const oldIngs = original?.ingredients ?? []
      const oldSteps = original?.steps ?? []
      const ingredients = lines(f.ing).map(
        (line) => oldIngs.find((i) => ingLine(i) === line) ?? parseIngredient(line),
      )
      const ingsChanged = JSON.stringify(ingredients) !== JSON.stringify(oldIngs)
      const steps = lines(f.st).map((text) => {
        const old = oldSteps.find((s) => s.text === text)
        if (old) return ingsChanged ? { ...old, uses: guessStepUses(text, ingredients) } : old
        return { text, minutes: parseStepMinutes(text), uses: guessStepUses(text, ingredients), mod: '' }
      })
      const stepMinutes = steps.reduce((a, s) => a + s.minutes, 0)
      const data = {
        title: f.title.trim(),
        category: f.category,
        minutes: Number(f.minutes) || stepMinutes || 0,
        source: f.source,
        sourceDetail: f.sourceDetail.trim(),
        notes: f.notes.trim(),
        isPublic,
        authorName: isPublic ? myAuthor || f.authorName.trim() : '',
        ingredients,
        steps,
      }
      if (photo) {
        data.imageUrl = await recipesApi.uploadPhoto(photo)
        data.heroImageUrl = ''
      }
      if (editing) {
        await recipesApi.update(id, data)
        backToRecipe()
        return
      }
      const created = await recipesApi.create({ imageUrl: importedImage, heroImageUrl: '', ...data })
      localStorage.removeItem(DRAFT_KEY)
      if (forGroup) {
        await groupsApi.shareRecipe(forGroup.id, created.id)
        // Vuelve al grupo, que ya muestra la receta nueva.
        if (location.key !== 'default') navigate(-1)
        else navigate(`/grupos/${forGroup.id}`, { replace: true })
        return
      }
      navigate(`/receta/${created.id}`, { replace: true, state: location.key !== 'default' ? FROM_APP : null })
    } catch (e) {
      setError(e.message || 'No se pudo guardar la receta.')
      setSaving(false)
    }
  }

  const coverUrl = preview || importedImage || original?.imageUrl || ''

  if (loading)
    return (
      <Screen>
        <Spinner />
      </Screen>
    )
  if (editing && !original && !error) return <NotFound />

  return (
    <Screen>
      <div className="flex flex-none items-center gap-3 px-5 pt-[18px] pb-2.5">
        <RoundButton onClick={goBack} label="Volver">
          <IconBack />
        </RoundButton>
        <h1 className="m-0 flex-1 text-[23px] font-extrabold tracking-[-0.01em]">
          {editing ? 'Editar receta' : 'Nueva Receta'}
        </h1>
        <button
          type="button"
          onClick={askVisibility}
          disabled={saving}
          className="btn-primary px-5"
        >
          {saving ? 'Guardando...' : 'Guardar'}
        </button>
      </div>

      {forGroup && (
        <p className="mx-5 mt-0 mb-2 flex-none rounded-2xl bg-crema px-3.5 py-2.5 text-sm font-semibold text-[#5B5420]">
          Al guardarla, se agregará al grupo “{forGroup.name}”.
        </p>
      )}

      {importNote && !editing && (
        <p role="status" className="mx-5 mt-0 mb-2 flex-none rounded-2xl bg-lavanda px-3.5 py-2.5 text-sm font-semibold">
          {importNote}
        </p>
      )}

      {draftSaved && !editing && !importNote && (
        <div className="mx-5 flex flex-none items-center gap-2 rounded-2xl bg-menta px-3.5 py-2.5 text-sm font-semibold">
          <span className="grid size-6 place-items-center rounded-full bg-white">
            <IconCheck />
          </span>
          Borrador guardado automáticamente
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <form
          className="flex flex-col gap-[22px] px-5 pt-5 pb-10"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          {error && <p className="m-0 rounded-2xl bg-error-bg p-4 text-sm font-semibold text-error">{error}</p>}

          <div className="field">
            <label htmlFor="pa-t" className="field-label">
              Título de la preparación *
            </label>
            <div className="relative">
              <input
                id="pa-t"
                value={f.title}
                onChange={set('title')}
                placeholder="Ej: Porotos granados"
                aria-required="true"
                aria-invalid={err}
                className="field-input w-full pr-12"
              />
              <ClearButton value={f.title} onClear={() => setF((p) => ({ ...p, title: '' }))} label="Borrar título" />
            </div>
            {err && (
              <span className="flex items-center gap-1.5 text-sm font-bold text-error">
                <IconAlert />
                Ponle un nombre a la receta para guardarla.
              </span>
            )}
          </div>

          <div className="field">
            <span id="cat-label" className="field-label">
              Categoría
            </span>
            <button
              type="button"
              onClick={() => setCatSheet(true)}
              aria-haspopup="dialog"
              aria-labelledby="cat-label cat-value"
              className="field-input flex cursor-pointer items-center gap-3 text-left text-ink"
            >
              <span aria-hidden="true" className={`size-6 flex-none rounded-lg ${categoryBg(f.category)}`} />
              <span id="cat-value" className="min-w-0 flex-1 truncate">
                {f.category}
              </span>
              <IconChevronDown />
            </button>
          </div>

          <div className="field">
            <label htmlFor="pa-m" className="field-label">
              Tiempo de preparación
            </label>
            <div className="flex items-center gap-3 text-base font-semibold text-muted-2">
              <input
                id="pa-m"
                type="number"
                inputMode="numeric"
                min="1"
                placeholder="45"
                value={f.minutes}
                onChange={set('minutes')}
                className="field-input w-[120px]"
              />
              minutos
            </div>
          </div>

          <div className="field">
            <div className="flex items-center justify-between">
              <label htmlFor="pa-ing" className="field-label">
                Ingredientes
              </label>
              <span className="rounded-full bg-lima px-3 py-1 text-sm font-bold">
                {plural(nIng, 'ingrediente', 'ingredientes')}
              </span>
            </div>
            <div className="relative">
              <textarea
                id="pa-ing"
                value={f.ing}
                onChange={set('ing')}
                placeholder={'8 choclos desgranados\n500 g de carne molida\n1 taza de leche'}
                className="field-input field-textarea w-full pr-12"
              />
              <ClearButton multiline value={f.ing} onClear={() => setF((p) => ({ ...p, ing: '' }))} label="Borrar ingredientes" />
            </div>
            <span className="text-sm text-muted-2">Un ingrediente por línea. Puedes pegar una lista completa.</span>
          </div>

          <div className="field">
            <div className="flex items-center justify-between">
              <label htmlFor="pa-st" className="field-label">
                Pasos de preparación
              </label>
              <span className="rounded-full bg-lima px-3 py-1 text-sm font-bold">{plural(nSt, 'paso', 'pasos')}</span>
            </div>
            <div className="relative">
              <textarea
                id="pa-st"
                value={f.st}
                onChange={set('st')}
                placeholder={'Sofríe la cebolla con el comino\nAgrega la carne y cocina 10 minutos'}
                className="field-input field-textarea w-full pr-12"
              />
              <ClearButton multiline value={f.st} onClear={() => setF((p) => ({ ...p, st: '' }))} label="Borrar pasos" />
            </div>
            <span className="text-sm text-muted-2">
              Cada paso en una línea nueva. Si dices “10 minutos”, el paso tendrá temporizador.
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-sm font-bold text-muted-2">
            <span className="h-0.5 flex-1 rounded-sm bg-line-2" />
            Opcional
            <span className="h-0.5 flex-1 rounded-sm bg-line-2" />
          </div>

          <div className="field rounded-[26px] bg-lavanda p-[18px]">
            <label htmlFor="pa-no" className="field-label flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-full bg-white">
                <IconPencil size={16} w={2.4} />
              </span>
              Mis notas personales
            </label>
            <div className="relative">
              <textarea
                id="pa-no"
                value={f.notes}
                onChange={set('notes')}
                placeholder="Sustituciones, secretos de familia, ajustes de porciones..."
                className="field-input field-textarea min-h-[88px] w-full bg-white pr-12"
              />
              <ClearButton multiline value={f.notes} onClear={() => setF((p) => ({ ...p, notes: '' }))} label="Borrar notas" />
            </div>
          </div>

          <label className="relative flex cursor-pointer items-center gap-3.5 overflow-hidden rounded-[26px] bg-crema p-[18px]">
            {coverUrl ? (
              <img src={coverUrl} alt="" className="size-14 flex-none rounded-full object-cover" />
            ) : (
              <span className="grid size-14 flex-none place-items-center rounded-full bg-white">
                <IconPhoto />
              </span>
            )}
            <span className="flex flex-1 flex-col gap-0.5">
              <b className="text-[15px]">Foto de portada</b>
              <span className="text-sm text-muted-2">
                {photo ? photo.name : coverUrl ? 'Toca para cambiarla' : 'Subir desde tu galería'}
              </span>
            </span>
            <span className="grid size-11 flex-none place-items-center rounded-full bg-white">
              <IconPlus size={20} />
            </span>
            <input
              type="file"
              accept="image/*"
              aria-label="Subir foto de portada"
              onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
              className="absolute size-px opacity-0"
            />
          </label>
          {editing && (
            <div className="field rounded-[26px] bg-menta p-[18px]">
              <div className="flex items-center gap-3">
                <span className="flex flex-1 flex-col gap-0.5">
                  <span id="pub-label" className="field-label">
                    Publicar en la comunidad
                  </span>
                  <span className="text-sm text-muted-2">
                    Otras personas podrán verla en Explorar{myAuthor ? ` con tu usuario ${myAuthor}` : ''}. Tus notas personales no se publican.
                  </span>
                </span>
                <Toggle on={f.isPublic} onChange={(v) => setF((p) => ({ ...p, isPublic: v }))} label="Publicar en la comunidad" />
              </div>
            </div>
          )}
        </form>
      </div>

      {visSheet && (
        <VisibilitySheet
          initial={f.isPublic}
          author={myAuthor}
          onConfirm={(isPublic) => {
            setF((p) => ({ ...p, isPublic }))
            save(isPublic)
          }}
          onClose={() => setVisSheet(false)}
        />
      )}

      {catSheet && (
        <CategorySheet
          value={f.category}
          onSelect={(c) => {
            setF((p) => ({ ...p, category: c }))
            setCatSheet(false)
          }}
          onClose={() => setCatSheet(false)}
        />
      )}
    </Screen>
  )
}

/** Al guardar una receta nueva: elegir si es solo tuya o pública en la comunidad. */
function VisibilitySheet({ initial, author, onConfirm, onClose }) {
  const [pub, setPub] = useState(initial)
  const opt = (value, title, text) => {
    const on = pub === value
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => setPub(value)}
        className={`flex w-full cursor-pointer items-center gap-3 rounded-[22px] border-2 border-solid px-4 py-3.5 text-left text-ink ${on ? 'border-ink bg-soft' : 'border-line bg-white'}`}
      >
        <span className="flex flex-1 flex-col gap-0.5">
          <b className="text-base">{title}</b>
          <span className="text-sm text-muted-2">{text}</span>
        </span>
        <span
          className={`grid size-[26px] flex-none place-items-center rounded-full border-2 border-solid ${on ? 'border-ink bg-ink text-white' : 'border-check bg-white'}`}
        >
          {on && <IconCheck />}
        </span>
      </button>
    )
  }
  return (
    <Sheet title="¿Quién puede verla?" onClose={onClose}>
      <div role="radiogroup" aria-label="Visibilidad de la receta" className="flex flex-col gap-2.5">
        {opt(false, 'Solo yo', 'Se guarda en Mis recetas. Puedes publicarla después desde Editar.')}
        {opt(
          true,
          'Pública en la comunidad',
          `Aparece en Explorar${author ? ` como ${author}` : ''} y otras personas pueden guardarla. Tus notas personales no se publican.`,
        )}
      </div>
      <button type="button" onClick={() => onConfirm(pub)} className="btn-primary">
        Guardar receta
      </button>
    </Sheet>
  )
}
