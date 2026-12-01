import { useEffect, useRef, useState } from 'react'
import { IconDotsVertical } from './Icons'

const itemCls =
  'flex h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border-0 bg-transparent px-3 text-left text-[15px] font-bold hover:bg-soft focus-visible:bg-soft focus-visible:outline-none'

/**
 * Botón de 3 puntos que despliega un menú.
 * items: [{ label, Icon, onClick, danger }]
 */
export default function OptionsMenu({ label = 'Opciones', items }) {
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
    // El menú se posiciona fijo para que la tarjeta (overflow-clip) no lo corte.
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
            aria-label={label}
            style={{ top: pos.top, right: pos.right }}
            className="fixed z-50 flex w-[200px] flex-col rounded-[22px] bg-white p-1.5 text-ink shadow-[0_16px_40px_-12px_rgba(0,0,0,0.35)]"
          >
            {items.map(({ label: text, Icon, onClick, danger }, i) => (
              <button
                key={text}
                ref={i === 0 ? first : undefined}
                type="button"
                role="menuitem"
                onClick={() => {
                  close(false)
                  onClick()
                }}
                className={`${itemCls} ${danger ? 'text-error' : ''}`}
              >
                <Icon />
                {text}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  )
}
