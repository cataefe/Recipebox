import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CATEGORIES,
  CATEGORY_BG,
  SOURCES,
  guessStepUses,
  lines,
  parseIngredient,
  parseStepMinutes,
  plural,
  recipesApi,
} from '../lib/recipes'
import { RoundButton, Screen, Spinner, Toggle } from '../components/ui'
import NotFound from './NotFound'
import { IconAlert, IconBack, IconCheck, IconPencil, IconPhoto, IconPlus } from '../components/Icons'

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
  const [f, setF] = useState(() => (editing ? EMPTY : loadDraft()))
  const [original, setOriginal] = useState(null)
  const [loading, setLoading] = useState(editing)
  const [tried, setTried] = useState(false)
  const [photo, setPhoto] = useState(null) // File
  const [preview, setPreview] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [draftSaved, setDraftSaved] = useState(false)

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

  const save = async () => {
    setTried(true)
    if (!ok || saving) return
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
        isPublic: f.isPublic,
        authorName: f.isPublic ? f.authorName.trim() : '',
        ingredients,
        steps,
      }
      if (photo) {
        data.imageUrl = await recipesApi.uploadPhoto(photo)
        data.heroImageUrl = ''
      }
      if (editing) {
        await recipesApi.update(id, data)
        navigate(`/receta/${id}`, { replace: true })
        return
      }
      const created = await recipesApi.create({ imageUrl: '', heroImageUrl: '', ...data })
      localStorage.removeItem(DRAFT_KEY)
      navigate(`/receta/${created.id}`, { replace: true })
    } catch (e) {
      setError(e.message || 'No se pudo guardar la receta.')
      setSaving(false)
    }
  }

  const coverUrl = preview || original?.imageUrl || ''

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
        <RoundButton to={editing ? `/receta/${id}` : '/'} label="Volver">
          <IconBack />
        </RoundButton>
        <h1 className="m-0 flex-1 text-[23px] font-extrabold tracking-[-0.01em]">
          {editing ? 'Editar receta' : 'Nueva Receta'}
        </h1>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="btn-primary px-5"
        >
          {saving ? 'Guardando...' : 'Guardar'}
        </button>
      </div>

      {draftSaved && !editing && (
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
            <input
              id="pa-t"
              value={f.title}
              onChange={set('title')}
              placeholder="Ej: Porotos granados"
              aria-required="true"
              aria-invalid={err}
              className="field-input"
            />
            {err && (
              <span className="flex items-center gap-1.5 text-sm font-bold text-error">
                <IconAlert />
                Ponle un nombre a la receta para guardarla.
              </span>
            )}
          </div>

          <div className="field">
            <span className="field-label">Categoría</span>
            <div className="grid grid-cols-2 gap-2.5">
              {CATEGORIES.map((k) => {
                const on = f.category === k
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setF((p) => ({ ...p, category: k }))}
                    className={`flex h-16 cursor-pointer items-center justify-between rounded-[22px] border-2 border-solid pr-3.5 pl-[18px] text-[15px] font-bold text-ink ${CATEGORY_BG[k]} ${on ? 'border-ink' : 'border-transparent'}`}
                  >
                    <span>{k}</span>
                    <span className={`grid size-[26px] place-items-center rounded-full ${on ? 'bg-ink text-white' : 'bg-white'}`}>
                      {on && <IconCheck />}
                    </span>
                  </button>
                )
              })}
            </div>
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
            <textarea
              id="pa-ing"
              value={f.ing}
              onChange={set('ing')}
              placeholder={'8 choclos desgranados\n500 g de carne molida\n1 taza de leche'}
              className="field-input field-textarea"
            />
            <span className="text-sm text-muted-2">Un ingrediente por línea. Puedes pegar una lista completa.</span>
          </div>

          <div className="field">
            <div className="flex items-center justify-between">
              <label htmlFor="pa-st" className="field-label">
                Pasos de preparación
              </label>
              <span className="rounded-full bg-lima px-3 py-1 text-sm font-bold">{plural(nSt, 'paso', 'pasos')}</span>
            </div>
            <textarea
              id="pa-st"
              value={f.st}
              onChange={set('st')}
              placeholder={'Sofríe la cebolla con el comino\nAgrega la carne y cocina 10 minutos'}
              className="field-input field-textarea"
            />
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
            <textarea
              id="pa-no"
              value={f.notes}
              onChange={set('notes')}
              placeholder="Sustituciones, secretos de familia, ajustes de porciones..."
              className="field-input field-textarea min-h-[88px] bg-white"
            />
          </div>

          <div className="field">
            <span className="field-label">¿De dónde viene?</span>
            <div className="flex flex-wrap gap-2">
              {SOURCES.map((k) => {
                const on = f.source === k
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setF((p) => ({ ...p, source: on ? '' : k }))}
                    className={`h-12 cursor-pointer rounded-full border-0 px-5 text-base font-semibold ${on ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
                  >
                    {k}
                  </button>
                )
              })}
            </div>
            <input
              aria-label="Detalle del origen"
              value={f.sourceDetail}
              onChange={set('sourceDetail')}
              placeholder="Ej: WhatsApp de mamá o link de Instagram"
              className="field-input"
            />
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
          <div className="field rounded-[26px] bg-menta p-[18px]">
            <div className="flex items-center gap-3">
              <span className="flex flex-1 flex-col gap-0.5">
                <span id="pub-label" className="field-label">
                  Publicar en la comunidad
                </span>
                <span className="text-sm text-muted-2">Otras personas podrán verla en Explorar y guardarla. Tus notas personales no se publican.</span>
              </span>
              <Toggle on={f.isPublic} onChange={(v) => setF((p) => ({ ...p, isPublic: v }))} label="Publicar en la comunidad" />
            </div>
            {f.isPublic && (
              <div className="field pt-2">
                <label htmlFor="pa-author" className="field-label">
                  Nombre que se mostrará
                </label>
                <input
                  id="pa-author"
                  value={f.authorName}
                  onChange={set('authorName')}
                  maxLength={30}
                  placeholder="Ej: Ana (si lo dejas vacío: Anónimo)"
                  className="field-input bg-white"
                />
              </div>
            )}
          </div>
        </form>
      </div>
    </Screen>
  )
}
