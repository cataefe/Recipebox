import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CATEGORIES } from '../lib/recipes'
import { guessMinutes, parseRecipeText } from '../lib/importText'
import { Sheet } from './GroupSheets'
import { IconBack, IconBook, IconCamera, IconLink, IconPlusCircle } from './Icons'
import ClearButton from './ClearButton'

/** Convierte lo importado en los campos del formulario de Nueva receta. */
function toPrefill({ title, ingredients, steps, minutes, imageUrl, category, description, source, url }, note) {
  // "Postre", "postres", "Plato de fondo"... se asocian a las categorías de la app.
  const key = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/s$/, '')
  const raw = key(category)
  const cat =
    CATEGORIES.find((c) => key(c) === raw) ??
    (/fondo|principal/.test(raw) ? 'Fondos' : /entrada|aperitivo/.test(raw) ? 'Entradas' : /postre|dulce/.test(raw) ? 'Postres' : /ensalada/.test(raw) ? 'Ensaladas' : null)
  return {
    prefill: {
      title: title ?? '',
      ...(cat ? { category: cat } : {}),
      minutes: minutes ? String(minutes) : '',
      ing: (ingredients ?? []).join('\n'),
      st: (steps ?? []).join('\n'),
      notes: '',
      source: 'Internet',
      // Se muestra el sitio (ej. gourmet.cl), no el link completo, que es muy largo.
      sourceDetail: source || '',
    },
    imageUrl: imageUrl || '',
    description: description || '',
    note,
  }
}

/**
 * Hoja que se abre con el botón "Nueva" de la barra: importar desde link, desde foto o crear desde cero.
 * Con group (desde la pantalla de un grupo) suma "Añadir de Mis recetas" (onPickExisting) y la receta
 * nueva queda agregada a ese grupo al guardarla.
 */
export default function NewRecipeSheet({ onClose, group = null, onPickExisting }) {
  const navigate = useNavigate()
  const [view, setView] = useState('menu') // 'menu' | 'url' | 'photo'
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  const urlRef = useRef(null)

  useEffect(() => {
    if (view === 'url') urlRef.current?.focus({ preventScroll: true })
  }, [view])

  const go = (state) => {
    onClose()
    navigate('/nueva', { state: group ? { ...state, groupId: group.id, groupName: group.name } : state })
  }

  const importUrl = async (e) => {
    e.preventDefault()
    if (!url.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const r = await fetch(`/api/importar?url=${encodeURIComponent(url.trim())}`)
      const data = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(data.error || 'No pudimos importar esa receta.')
      let result = data
      // Sin datos de receta (YouTube, Instagram...): se intenta repartir la descripción.
      if (!data.found && data.description) {
        const p = parseRecipeText(data.description)
        result = {
          ...data,
          ingredients: p.ingredients,
          steps: p.steps,
          minutes: guessMinutes(data.description),
        }
      }
      const complete = result.ingredients?.length && result.steps?.length
      go(
        toPrefill(
          result,
          complete
            ? `Importamos la receta desde ${data.source}. Revisa que todo esté bien antes de guardar.`
            : `De ${data.source} solo pudimos traer ${result.title ? 'el título' : 'algunos datos'}${data.imageUrl ? ' y la foto' : ''}. Completa los ingredientes y pasos.`,
        ),
      )
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'No hay conexión. Intenta de nuevo.' : err.message)
      setBusy(false)
    }
  }

  const importPhoto = async (file) => {
    if (!file) return
    setView('photo')
    setBusy(true)
    setError('')
    setProgress(0)
    let worker
    try {
      const { createWorker } = await import('tesseract.js')
      worker = await createWorker('spa', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') setProgress(Math.round(m.progress * 100))
        },
      })
      const {
        data: { text },
      } = await worker.recognize(file)
      const p = parseRecipeText(text)
      if (!p.title && !p.ingredients.length && !p.steps.length)
        throw new Error('No encontramos texto en la foto. Prueba con una foto más nítida y con buena luz.')
      go(
        toPrefill(
          { ...p, minutes: guessMinutes(text), source: 'Foto', url: '' },
          'Leímos el texto de tu foto. El reconocimiento puede tener errores: revisa cada campo antes de guardar.',
        ),
      )
    } catch (err) {
      setError(err.message || 'No pudimos leer la foto.')
      setBusy(false)
    } finally {
      worker?.terminate()
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const item =
    'flex min-h-16 w-full cursor-pointer items-center gap-4 rounded-2xl border-0 bg-transparent px-2 py-3 text-left text-ink hover:bg-soft focus-visible:bg-soft focus-visible:outline-none'

  const back = (
    <button
      type="button"
      onClick={() => {
        setView('menu')
        setError('')
        setBusy(false)
      }}
      className="flex h-11 cursor-pointer items-center gap-1 self-start border-0 bg-transparent px-0 text-[15px] font-bold text-ink"
    >
      <IconBack size={18} />
      Otras opciones
    </button>
  )

  return (
    <Sheet
      title={view === 'url' ? 'Agregar desde link' : view === 'photo' ? 'Agregar desde foto' : group ? 'Agregar receta' : 'Nueva receta'}
      onClose={busy ? () => {} : onClose}
    >
      {view === 'menu' && (
        <div className="-mx-2 flex flex-col">
          {group && (
            <button type="button" onClick={onPickExisting} className={item}>
              <IconBook />
              <span className="flex flex-1 flex-col gap-0.5">
                <b className="text-base">Añadir de Mis recetas</b>
                <span className="text-sm text-muted-2">Elige una receta que ya tienes guardada.</span>
              </span>
            </button>
          )}
          <button type="button" onClick={() => setView('url')} className={item}>
            <IconLink />
            <span className="flex flex-1 flex-col gap-0.5">
              <b className="text-base">Agregar receta desde link</b>
              <span className="text-sm text-muted-2">Pega la dirección de un sitio de recetas, YouTube o Instagram.</span>
            </span>
          </button>
          <label className={`${item} relative`}>
            <IconCamera />
            <span className="flex flex-1 flex-col gap-0.5">
              <b className="text-base">Agregar receta desde foto</b>
              <span className="text-sm text-muted-2">Toma o elige una foto de una receta escrita.</span>
            </span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              aria-label="Elegir foto de una receta"
              onChange={(e) => importPhoto(e.target.files?.[0])}
              className="absolute size-px opacity-0"
            />
          </label>
          <button type="button" onClick={() => go(null)} className={item}>
            <IconPlusCircle />
            <span className="flex flex-1 flex-col gap-0.5">
              <b className="text-base">Crear nueva receta</b>
              <span className="text-sm text-muted-2">Escríbela desde cero.</span>
            </span>
          </button>
        </div>
      )}

      {view === 'url' && (
        <form onSubmit={importUrl} className="flex flex-col gap-4">
          {back}
          <div className="field">
            <label htmlFor="imp-url" className="field-label">
              Link de la receta
            </label>
            <div className="relative">
              <input
                ref={urlRef}
                id="imp-url"
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value)
                  setError('')
                }}
                placeholder="https://..."
                aria-invalid={!!error}
                className="field-input w-full pr-12"
              />
              <ClearButton
                value={url}
                onClear={() => {
                  setUrl('')
                  setError('')
                }}
                label="Borrar link"
              />
            </div>
            <span className="text-sm text-muted-2">
              Funciona mejor con sitios de recetas. De YouTube e Instagram traemos el título, la foto y lo que diga la descripción.
            </span>
          </div>
          {error && <p role="alert" className="m-0 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>}
          <button type="submit" disabled={!url.trim() || busy} className="btn-primary">
            {busy ? 'Importando...' : 'Importar receta'}
          </button>
        </form>
      )}

      {view === 'photo' && (
        <div className="flex flex-col gap-4">
          {!busy && back}
          {busy ? (
            <div className="flex flex-col gap-3 py-2" role="status">
              <b className="text-base">Leyendo tu foto... {progress > 0 ? `${progress}%` : ''}</b>
              <div className="h-2.5 overflow-hidden rounded-full bg-soft">
                <div className="h-full rounded-full bg-amarillo transition-[width]" style={{ width: `${Math.max(progress, 4)}%` }} />
              </div>
              <span className="text-sm text-muted-2">La primera vez puede tardar un poco más.</span>
            </div>
          ) : (
            error && <p role="alert" className="m-0 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>
          )}
        </div>
      )}
    </Sheet>
  )
}
