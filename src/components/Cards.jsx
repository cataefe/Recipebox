import { Link } from 'react-router-dom'
import { categoryBg } from '../lib/recipes'
import { initials } from '../lib/groups'
import { FROM_APP } from '../lib/useRecipe'
import { Diamond, Plate } from './ui'
import { ClockBadge, IconArrowUpRight, IconBookmark, IconPlus } from './Icons'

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

/**
 * Card chica para carruseles. Muestra autor y guardados si es de la comunidad.
 * Con onActions, en lugar del autor aparece un botón "+" que abre las acciones rápidas de la receta.
 */
export function MiniRecipeCard({ recipe: r, showAuthor = false, saved = false, onActions }) {
  const card = (
    <Link
      role={onActions ? undefined : 'listitem'}
      to={`/receta/${r.id}`}
      state={FROM_APP}
      className={`relative box-border block h-[220px] w-[200px] max-w-full flex-none snap-start overflow-clip rounded-[26px] p-4 text-ink no-underline ${categoryBg(r.category)}`}
    >
      <Diamond className="top-5 right-6" size={60} radius={12} />
      <Plate src={r.imageUrl} alt="" size={130} className="-right-6 -bottom-8" />
      <span className="relative flex w-[150px] max-w-full flex-col gap-2">
        <span className="line-clamp-2 min-h-[2.3em] text-[17px] leading-[1.15] font-extrabold">{r.title}</span>
        <span className="inline-flex h-7 items-center gap-1.5 self-start rounded-full bg-white px-2.5 text-[13px] font-semibold">
          <ClockBadge />
          {r.minutes} min
        </span>
      </span>
      {showAuthor && !onActions && (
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
  if (!onActions) return card
  return (
    <div role="listitem" className="relative flex-none snap-start">
      {card}
      <button
        type="button"
        onClick={() => onActions(r)}
        aria-label={`Más acciones para ${r.title}`}
        aria-haspopup="dialog"
        className="absolute bottom-3 left-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full border-0 bg-white text-ink shadow-[0_6px_14px_-8px_rgba(0,0,0,0.45)]"
      >
        <IconPlus size={20} />
      </button>
    </div>
  )
}

/** Card grande para listas (Recetario). */
export function RecipeCard({ recipe: r }) {
  return (
    <Link
      to={`/receta/${r.id}`}
      state={FROM_APP}
      className={`relative box-border block h-[206px] overflow-clip rounded-[30px] p-[18px] text-ink no-underline ${categoryBg(r.category)}`}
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

/** Imagen redonda del grupo (foto o, si no tiene, sus iniciales). */
export function GroupAvatar({ group: g, size = 48, className = 'border-white bg-white' }) {
  return (
    <span
      className={`grid flex-none place-items-center overflow-clip rounded-full border-2 border-solid font-extrabold text-ink ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.34) }}
    >
      {g.photo ? (
        <img src={g.photo} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{initials(g.name)}</span>
      )}
    </span>
  )
}

/** Card de grupo para compartir recetas. */
/** Versión translúcida del color de cada grupo (para la franja sobre la foto). */
const TRANSLUCENT = {
  'bg-lavanda': 'bg-lavanda/60',
  'bg-durazno': 'bg-durazno/60',
  'bg-menta': 'bg-menta/60',
  'bg-lima': 'bg-lima/60',
  'bg-crema': 'bg-crema/60',
}

export function GroupCard({ group: g, wide = false }) {
  // Con foto, la card de Recetario es más alta para que la portada se vea sobre el recuadro.
  const size = wide ? (g.photo ? 'h-[184px] w-full' : 'h-[132px] w-full') : 'h-[150px] w-[220px]'
  const info = (
    <>
      <span className="line-clamp-1 text-[17px] leading-[1.15] font-extrabold">{g.name}</span>
      <span className="flex items-center justify-between gap-2">
        <Avatars names={g.members} />
        <span className="text-[13px] font-bold whitespace-nowrap">{g.recipes === 1 ? '1 receta' : `${g.recipes} recetas`}</span>
      </span>
    </>
  )

  // Con foto: la foto de portada y la información en un recuadro del color del grupo.
  if (g.photo)
    return (
      <Link
        role={wide ? undefined : 'listitem'}
        to={`/grupos/${g.id}`}
        className={`relative box-border flex flex-none snap-start flex-col justify-end overflow-clip rounded-[26px] text-ink no-underline ${size}`}
      >
        <img src={g.photo} alt="" className="absolute inset-0 size-full object-cover" />
        {/* Franja a lo ancho; las esquinas de abajo las redondea la card. */}
        <span className={`relative flex flex-col gap-1.5 px-4 py-3 backdrop-blur-sm ${TRANSLUCENT[g.color] ?? "bg-white/60"}`}>{info}</span>
      </Link>
    )

  return (
    <Link
      role={wide ? undefined : 'listitem'}
      to={`/grupos/${g.id}`}
      className={`box-border flex flex-none snap-start flex-col justify-between rounded-[26px] p-4 text-ink no-underline ${g.color} ${size}`}
    >
      <span className="flex items-center gap-3">
        <GroupAvatar group={g} />
        <span className="line-clamp-2 text-[17px] leading-[1.15] font-extrabold">{g.name}</span>
      </span>
      <span className="flex items-end justify-between gap-2">
        <Avatars names={g.members} />
        <span className="text-[13px] font-bold whitespace-nowrap">{g.recipes === 1 ? '1 receta' : `${g.recipes} recetas`}</span>
      </span>
    </Link>
  )
}

/** Botón para crear un grupo nuevo (outline). */
export function NewGroupCard({ onClick, wide = false }) {
  if (wide)
    return (
      <button type="button" onClick={onClick} className="btn-secondary w-full text-ink">
        <IconPlus size={20} />
        Nuevo grupo
      </button>
    )
  return (
    <button
      type="button"
      onClick={onClick}
      className="box-border flex h-[150px] w-[150px] flex-none cursor-pointer snap-start flex-col items-center justify-center gap-2 rounded-[26px] border-2 border-solid border-ink bg-white text-[15px] font-bold text-ink"
    >
      <IconPlus size={22} />
      Nuevo grupo
    </button>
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
