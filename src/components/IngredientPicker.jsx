import { useId, useMemo, useState } from 'react'
import { normalize } from '../lib/recipes'
import { IconClose, IconPlus, IconSearch } from './Icons'
import ClearButton from './ClearButton'

/**
 * Buscador de ingredientes con selección múltiple.
 * suggestions: nombres de ingredientes conocidos (se sugieren al escribir).
 * Se puede agregar cualquier palabra aunque no esté en la lista (ej. "cilantro").
 */
export default function IngredientPicker({ id, label, help, value, onChange, suggestions, tone = 'include', placeholder }) {
  const [q, setQ] = useState('')
  const listId = useId()
  const nq = normalize(q.trim())
  const has = (w) => value.some((v) => normalize(v) === normalize(w))

  const matches = useMemo(() => {
    if (!nq) return []
    return suggestions.filter((s) => normalize(s).includes(nq) && !has(s)).slice(0, 6)
  }, [nq, suggestions, value])

  const exact = matches.some((m) => normalize(m) === nq)
  // Ofrecer agregar lo escrito si no hay sugerencias, o si es una palabra completa
  // (ej. "cilantro" cuando solo existe "Cilantro picado").
  const showAdd =
    !!nq && !exact && (matches.length === 0 || suggestions.some((s) => normalize(s).split(/[^a-z0-9ñ]+/).includes(nq)))

  const add = (w) => {
    const t = w.trim().replace(/\s+/g, ' ')
    const clean = t && t[0].toUpperCase() + t.slice(1)
    if (!clean || has(clean)) return setQ('')
    onChange([...value, clean])
    setQ('')
  }
  const remove = (w) => onChange(value.filter((v) => v !== w))

  const chipCls = tone === 'exclude' ? 'bg-error-bg text-error' : 'bg-ink text-white'

  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted">
          <IconSearch size={20} />
        </span>
        <input
          id={id}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              // Enter: agrega la primera sugerencia (o lo escrito, si no hay).
              add(showAdd || exact || !matches[0] ? q : matches[0])
            }
          }}
          autoComplete="off"
          placeholder={placeholder}
          aria-controls={listId}
          className="field-input w-full pr-12 pl-11"
        />
        <ClearButton value={q} onClear={() => setQ('')} />
      </div>

      {nq && (
        <ul id={listId} role="listbox" aria-label={`Sugerencias para ${label}`} className="m-0 flex list-none flex-wrap gap-2 p-0 pt-1">
          {matches.map((m) => (
            <li key={m}>
              <button
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => add(m)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-soft px-3.5 text-[15px] font-semibold text-ink"
              >
                <IconPlus size={14} />
                {m}
              </button>
            </li>
          ))}
          {showAdd && (
            <li>
              <button
                type="button"
                onClick={() => add(q)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-2 border-dashed border-check bg-white px-3.5 text-[15px] font-semibold text-ink"
              >
                <IconPlus size={14} />
                Agregar “{q.trim()}”
              </button>
            </li>
          )}
        </ul>
      )}

      {value.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {value.map((v) => (
            <span key={v} className={`inline-flex h-10 items-center gap-1 rounded-full pr-1 pl-3.5 text-[15px] font-semibold ${chipCls}`}>
              {v}
              <button
                type="button"
                onClick={() => remove(v)}
                aria-label={`Quitar ${v}`}
                className="grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-current"
              >
                <IconClose size={16} />
              </button>
            </span>
          ))}
        </div>
      )}
      {help && <span className="text-sm text-muted-2">{help}</span>}
    </div>
  )
}
