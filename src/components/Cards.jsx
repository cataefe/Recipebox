import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORY_BG } from '../lib/recipes'
import { initials } from '../lib/groups'
import { Diamond, Plate } from './ui'
import { ClockBadge, IconArrowUpRight, IconBookmark, IconClose, IconPlus, IconUsers } from './Icons'

/** Fila de chips que se pueden seleccionar (uno a la vez). */
export function Chips({ items, value, onChange, label }) {
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pb-1" role="toolbar" aria-label={label}>
      {items.map((k) => {
        const on = value === k
        return (
          <button
            key={k}
            type="button"
            onClick={() => onChange(k)}
            aria-pressed={on}
            className={`h-10 flex-none cursor-pointer rounded-full border-0 px-4 text-[15px] font-semibold ${on ? 'bg-ink text-white' : 'bg-soft text-ink'}`}
          >
            {k}
          </button>
        )
      })}
    </div>
  )
}

/** Título de sección con enlace "Ver todo". */
export function SectionHeader({ title, to, count }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-7 pb-3">
      <h2 className="m-0 text-[20px] leading-tight font-extrabold">
        {title}
        {count != null && <span className="ml-2 text-[15px] font-semibold text-muted">{count}</span>}
      </h2>
      {to && (
        <Link to={to} className="flex h-10 items-center rounded-full px-1 text-[15px] font-bold text-ink underline-offset-4 hover:underline">
          Ver todo
        </Link>
      )}
    </div>
  )
}

/** Carrusel horizontal. */
export function Carousel({ label, children }) {
  return (
    <div
      role="list"
      aria-label={label}
      className="no-scrollbar flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pt-3 pb-2"
    >
      {children}
    </div>
  )
}

/** Card chica para carruseles. Muestra autor y guardados si es de la comunidad. */
export function MiniRecipeCard({ recipe: r, showAuthor = false, saved = false }) {
  return (
    <Link
      role="listitem"
      to={`/receta/${r.id}`}
      className={`relative box-border block h-[220px] w-[200px] flex-none snap-start overflow-clip rounded-[26px] p-4 text-ink no-underline ${CATEGORY_BG[r.category] ?? 'bg-soft'}`}
    >
      <Diamond className="top-5 right-6" size={60} radius={12} />
      <Plate src={r.imageUrl} alt="" size={130} className="-right-6 -bottom-8" />
      <span className="relative flex w-[150px] max-w-full flex-col gap-2">
        <span className="line-clamp-2 text-[17px] leading-[1.15] font-extrabold">{r.title}</span>
        <span className="inline-flex h-7 items-center gap-1.5 self-start rounded-full bg-white px-2.5 text-[13px] font-semibold">
          <ClockBadge />
          {r.minutes} min
        </span>
      </span>
      {showAuthor && (
        <span className="absolute bottom-3 left-3 z-10 flex flex-col gap-0.5 rounded-2xl bg-white/90 px-2.5 py-1.5">
          <span className="max-w-[90px] truncate text-[13px] font-bold">{r.isMine ? 'Tú' : r.authorName || 'Anónimo'}</span>
          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-muted-2">
            <IconBookmark size={13} filled={saved} />
            {r.saves ?? 0}
          </span>
        </span>
      )}
    </Link>
  )
}

/** Card grande para listas (Recetario). */
export function RecipeCard({ recipe: r }) {
  return (
    <Link
      to={`/receta/${r.id}`}
      className={`relative box-border block h-[206px] overflow-clip rounded-[30px] p-[18px] text-ink no-underline ${CATEGORY_BG[r.category] ?? 'bg-soft'}`}
    >
      <Diamond className="top-[26px] right-[70px]" />
      <Diamond className="right-[-10px] bottom-[70px]" size={70} radius={14} />
      <Plate src={r.imageUrl} alt={r.title} className="-right-9 -bottom-11" />
      <span className="absolute top-[18px] right-[18px] grid size-11 place-items-center rounded-full bg-white">
        <IconArrowUpRight />
      </span>
      <span className="relative mt-[58px] flex w-[190px] flex-col gap-3">
        <span className="text-[21px] leading-[1.1] font-extrabold">{r.title}</span>
        <span className="flex flex-wrap gap-1.5">
          <span className="inline-flex h-[34px] items-center gap-1.5 rounded-full bg-white px-3 text-base font-semibold">
            <ClockBadge />
            {r.minutes} min
          </span>
          <span className="inline-flex h-[34px] items-center rounded-full bg-white/60 px-3 text-[15px] font-semibold">
            {r.category}
          </span>
        </span>
      </span>
    </Link>
  )
}

/** Avatares con iniciales. */
export function Avatars({ names, max = 4 }) {
  const shown = names.slice(0, max)
  const rest = names.length - shown.length
  return (
    <span className="flex" aria-label={`${names.length} integrantes`}>
      {shown.map((n, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="-ml-2 grid size-8 place-items-center rounded-full border-2 border-solid border-white bg-ink text-[11px] font-extrabold text-white first:ml-0"
        >
          {initials(n)}
        </span>
      ))}
      {rest > 0 && (
        <span aria-hidden="true" className="-ml-2 grid size-8 place-items-center rounded-full border-2 border-solid border-white bg-white text-[11px] font-extrabold text-ink">
          +{rest}
        </span>
      )}
    </span>
  )
}

/** Card de grupo para compartir recetas. */
export function GroupCard({ group: g, wide = false }) {
  return (
    <Link
      role={wide ? undefined : 'listitem'}
      to={`/grupos/${g.id}`}
      className={`relative box-border flex flex-none snap-start flex-col justify-between overflow-clip rounded-[26px] p-4 text-ink no-underline ${g.color} ${wide ? 'h-[132px] w-full' : 'h-[150px] w-[220px]'}`}
    >
      <Diamond className="-top-4 -right-4" size={80} radius={16} />
      <span className="relative flex items-start justify-between gap-2">
        <span className="line-clamp-2 text-[17px] leading-[1.15] font-extrabold">{g.name}</span>
        <span className="grid size-9 flex-none place-items-center rounded-full bg-white">
          <IconUsers size={18} />
        </span>
      </span>
      <span className="relative flex items-end justify-between gap-2">
        <Avatars names={g.members} />
        <span className="text-[13px] font-bold">{g.recipes === 1 ? '1 receta' : `${g.recipes} recetas`}</span>
      </span>
    </Link>
  )
}

/** Card para crear un grupo nuevo. */
export function NewGroupCard({ onClick, wide = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`box-border flex flex-none cursor-pointer snap-start flex-col items-center justify-center gap-2 rounded-[26px] border-2 border-dashed border-check bg-white text-[15px] font-bold text-ink ${wide ? 'h-[72px] w-full flex-row' : 'h-[150px] w-[150px]'}`}
    >
      <span className="grid size-10 place-items-center rounded-full bg-soft">
        <IconPlus size={20} />
      </span>
      Nuevo grupo
    </button>
  )
}

/** Hoja inferior para escribir un nombre (crear o renombrar grupo). */
export function NameSheet({ title, label, initial = '', submitLabel, onSubmit, onClose }) {
  const [name, setName] = useState(initial)
  const ref = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="absolute inset-0 z-30 flex items-end bg-black/40" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-sheet-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) onSubmit(name.trim())
        }}
        className="box-border flex w-full flex-col gap-4 rounded-t-[34px] bg-white px-5 pt-6 text-ink"
        style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="name-sheet-title" className="m-0 text-[23px] font-extrabold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-12 flex-none cursor-pointer place-items-center rounded-full border-0 bg-soft text-ink"
          >
            <IconClose />
          </button>
        </div>
        <div className="field">
          <label htmlFor="name-sheet-input" className="field-label">
            {label}
          </label>
          <input
            ref={ref}
            id="name-sheet-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            placeholder="Ej: Familia"
            className="field-input"
          />
        </div>
        <button type="submit" disabled={!name.trim()} className="btn-primary">
          {submitLabel}
        </button>
      </form>
    </div>
  )
}

/** Mensaje vacío dentro de una sección. */
export function EmptyNote({ title, text, action }) {
  return (
    <div className="mx-5 mt-3 rounded-[24px] bg-soft px-4 py-6 text-center">
      <p className="m-0 text-base text-muted-2">
        <strong className="text-base text-ink">{title}</strong>
        {text && (
          <>
            <br />
            {text}
          </>
        )}
      </p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
