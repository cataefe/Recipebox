import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { plural } from '../lib/recipes'
import { useBackToRecipe, useRecipe } from '../lib/useRecipe'
import { Plate, RoundButton, Screen, Spinner } from '../components/ui'
import { IconCheck, IconClose, IconPencil, IconTimer } from '../components/Icons'
import NotFound from './NotFound'
import { useConfirm } from '../components/ConfirmProvider'

export default function Listo() {
  const { id } = useParams()
  const back = useBackToRecipe(id)
  const { confirm, notify } = useConfirm()
  const { recipe: r, loading, update } = useRecipe(id)
  const [note, setNote] = useState(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const marked = useRef(false)

  // Registra que se cocinó (alimenta "Lo último que cocinaste").
  useEffect(() => {
    if (r && r.isMine !== false && !marked.current) {
      marked.current = true
      update({ lastCookedAt: new Date().toISOString() }).catch(() => {})
    }
  }, [r, update])

  if (loading)
    return (
      <Screen>
        <Spinner />
      </Screen>
    )
  if (!r) return <NotFound />

  const value = note ?? r.notes ?? ''
  const changes = r.ingredients.filter((i) => i.mod).length

  const saveNote = async () => {
    setSaving(true)
    try {
      await update({ notes: value.trim() })
      setSaved(true)
    } catch (e) {
      notify({ title: 'No se pudo guardar', message: e.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Screen>
      <div className="flex flex-none items-center gap-3 px-4 pt-[18px]">
        <RoundButton onClick={back} label="Cerrar">
          <IconClose />
        </RoundButton>
        <span className="flex-1 text-[15px] font-extrabold">{r.title}</span>
      </div>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 pt-3.5 pb-3">
        {/* Resumen compacto: la acción principal de esta pantalla es anotar tus cambios. */}
        <div className="relative box-border flex min-h-[132px] flex-none items-center overflow-hidden rounded-[30px] bg-crema px-[18px] py-4">
          <Plate src={r.imageUrl} alt={`${r.title} terminado`} size={132} className="-top-3 -right-8" />
          <div className="relative flex max-w-[calc(100%-110px)] flex-col gap-1.5">
            <span className="flex items-center gap-2.5">
              <span className="grid size-9 flex-none place-items-center rounded-full bg-ink text-amarillo">
                <IconCheck size={18} w={3} />
              </span>
              <h1 className="m-0 text-[22px] leading-[1.1] font-extrabold tracking-[-0.01em]">¡Listo! Buen provecho</h1>
            </span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-[#5B5420]">
              <span className="inline-flex items-center gap-1">
                <IconTimer size={15} />
                {r.minutes} min
              </span>
              <span className="inline-flex items-center gap-1">
                <IconPencil size={14} />
                {plural(changes, 'cambio', 'cambios')}
              </span>
            </span>
          </div>
        </div>

        {r.isMine !== false && (
        <div className="flex flex-none flex-col gap-3 rounded-[30px] bg-lavanda p-[18px]">
          <label htmlFor="pa-fn" className="flex items-center gap-2.5 text-lg font-extrabold">
            <span className="grid size-10 place-items-center rounded-full bg-white">
              <IconPencil w={2.4} extra />
            </span>
            Mis cambios
          </label>
          <p className="m-0 text-[15px] font-semibold text-[#3B3566]">
            ¿Cambiaste algo? Anótalo al tiro para la próxima vez.
          </p>
          <textarea
            id="pa-fn"
            value={value}
            onChange={(e) => {
              setNote(e.target.value)
              setSaved(false)
            }}
            className="box-border min-h-[92px] resize-y rounded-[20px] border-0 bg-white px-4 py-3.5 text-[15px] leading-[1.45] font-medium text-ink"
          />
          <button
            type="button"
            onClick={saveNote}
            disabled={saving}
            className="h-[54px] cursor-pointer rounded-full border-0 bg-ink text-[15px] font-extrabold text-white disabled:opacity-60"
          >
            {saving ? 'Guardando...' : saved ? 'Guardado en tus cambios' : 'Guardar en mis cambios'}
          </button>
        </div>
        )}
      </div>

      <div className="pb-safe flex flex-none flex-col gap-2.5 px-4 pt-2 pb-4">
        <Link to="/" replace className="btn-primary no-underline">
          Ir al inicio
        </Link>
        <Link to="/recetario" replace className="btn-secondary text-ink no-underline">
          Ir a Mis recetas
        </Link>
      </div>
    </Screen>
  )
}
