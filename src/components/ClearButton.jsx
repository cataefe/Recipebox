import { IconClose } from './Icons'

/**
 * Botón ✕ para borrar todo lo escrito en un campo. Va dentro de un contenedor `relative`
 * junto al input (que necesita espacio a la derecha, ej. `pr-12`). Solo aparece si hay texto.
 * multiline: para textareas, se ubica arriba a la derecha.
 */
export default function ClearButton({ value, onClear, multiline = false, label = 'Borrar todo', className = '' }) {
  if (!value) return null
  return (
    <button
      type="button"
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()} // no le quita el foco al campo
      onClick={(e) => {
        onClear()
        e.currentTarget.parentElement?.querySelector('input, textarea')?.focus({ preventScroll: true })
      }}
      className={`absolute z-10 grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-muted hover:text-ink ${
        multiline ? 'top-2 right-2' : 'top-1/2 right-1.5 -translate-y-1/2'
      } ${className}`}
    >
      <span className="grid size-6 place-items-center rounded-full bg-check/60 text-ink">
        <IconClose size={14} />
      </span>
    </button>
  )
}
