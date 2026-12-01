import { useEffect, useRef, useState } from 'react'
import { addCategory, allCategories, categoryBg } from '../lib/recipes'
import { IconCheck, IconClose, IconPlus } from './Icons'
import ClearButton from './ClearButton'

/** Hoja inferior para elegir la categoría de una receta, o crear una nueva. */
export default function CategorySheet({ value, onSelect, onClose }) {
  const [selected, setSelected] = useState(value)
  const [cats, setCats] = useState(() => allCategories([{ category: value }]))
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const closeBtn = useRef(null)
  const input = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    closeBtn.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (adding) input.current?.focus({ preventScroll: true })
  }, [adding])

  const add = () => {
    if (!name.trim()) return
    const c = addCategory(name)
    setCats((l) => (l.includes(c) ? l : [...l, c]))
    setSelected(c)
    setName('')
    setAdding(false)
  }

  return (
    <div className="absolute inset-0 z-30 flex items-end bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cat-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="box-border flex max-h-[85%] w-full flex-col rounded-t-[34px] bg-white pt-6 text-ink"
        style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center justify-between gap-3 px-5">
          <h2 id="cat-sheet-title" className="m-0 text-[23px] font-extrabold">
            Seleccionar categoría
          </h2>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-12 flex-none cursor-pointer place-items-center rounded-full border-0 bg-soft text-ink"
          >
            <IconClose />
          </button>
        </div>

        <div className="px-5 pt-2">
          {adding ? (
            <form
              className="flex items-center gap-2 py-2"
              onSubmit={(e) => {
                e.preventDefault()
                add()
              }}
            >
              <div className="relative min-w-0 flex-1">
                <input
                  ref={input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={30}
                  placeholder="Ej: Sopas"
                  aria-label="Nombre de la nueva categoría"
                  className="field-input w-full pr-12"
                />
                <ClearButton value={name} onClear={() => setName('')} />
              </div>
              <button type="submit" disabled={!name.trim()} className="btn-primary px-5">
                Agregar
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex h-12 cursor-pointer items-center gap-2 border-0 bg-transparent px-0 text-[15px] font-bold text-ink underline-offset-4 hover:underline"
            >
              <span className="grid size-[26px] flex-none place-items-center rounded-full bg-soft">
                <IconPlus size={16} />
              </span>
              Nueva categoría
            </button>
          )}
        </div>

        <ul role="radiogroup" aria-label="Categorías" className="m-0 min-h-0 flex-1 list-none overflow-y-auto px-5 py-2">
          {cats.map((c) => {
            const on = c === selected
            return (
              <li key={c} className="border-0 border-t border-solid border-line first:border-t-0">
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setSelected(c)}
                  className="flex min-h-16 w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-2 text-left text-base font-bold text-ink"
                >
                  <span aria-hidden="true" className={`size-11 flex-none rounded-[14px] ${categoryBg(c)}`} />
                  <span className="min-w-0 flex-1 truncate">{c}</span>
                  <span
                    className={`grid size-[26px] flex-none place-items-center rounded-full border-2 border-solid ${on ? 'border-ink bg-ink text-white' : 'border-check bg-white'}`}
                  >
                    {on && <IconCheck />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="px-5 pt-3">
          <button type="button" onClick={() => onSelect(selected)} className="btn-primary w-full">
            Listo
          </button>
        </div>
      </div>
    </div>
  )
}
