import { useEffect, useRef, useState } from 'react'
import { groupsApi, initials } from '../lib/groups'
import { recipesApi, categoryBg } from '../lib/recipes'
import { cleanUsername, usernameError } from '../lib/profile'
import { IconCheck, IconClose, IconPlus } from './Icons'
import { Spinner } from './ui'
import ClearButton from './ClearButton'

/** Estructura común de las hojas inferiores. */
export function Sheet({ title, onClose, children, as: Tag = 'div', ...rest }) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="absolute inset-0 z-30 flex items-end bg-black/40" onClick={onClose}>
      <Tag
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="box-border flex max-h-[90%] w-full flex-col gap-4 overflow-y-auto rounded-t-[34px] bg-white px-5 pt-6 text-ink"
        style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
        {...rest}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 text-[23px] font-extrabold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-12 flex-none cursor-pointer place-items-center rounded-full border-0 bg-soft text-ink"
          >
            <IconClose />
          </button>
        </div>
        {children}
      </Tag>
    </div>
  )
}

/** Círculo con la foto de la persona o, si no tiene, las iniciales de su username. */
export function UserBadge({ username, src = null, size = 40, ring = false }) {
  return (
    <span
      aria-hidden="true"
      className={`grid flex-none place-items-center overflow-clip rounded-full bg-ink font-extrabold text-white ${ring ? 'border-4 border-solid border-white' : ''}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.32) }}
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initials(username || '') || '?'}
    </span>
  )
}

/**
 * Campo "@username" + Agregar. Busca la cuenta y llama onAdd({ id, username }).
 * exclude: ids que ya están (para avisar "ya está en el grupo").
 */
export function UsernameAdder({ onAdd, exclude = [], meId, autoFocus = false }) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ref = useRef(null)

  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true })
  }, [autoFocus])

  const add = async () => {
    const u = cleanUsername(value)
    const invalid = usernameError(u)
    if (invalid) return setError(invalid)
    setBusy(true)
    setError('')
    try {
      const found = await groupsApi.findMember(u)
      if (!found) setError(`No hay ninguna cuenta con el nombre de usuario @${u}.`)
      else if (found.id === meId) setError('Ese es tu nombre de usuario: ya eres parte del grupo.')
      else if (exclude.includes(found.id)) setError(`@${found.username} ya está en el grupo.`)
      else {
        await onAdd(found)
        setValue('')
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
      ref.current?.focus({ preventScroll: true })
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base font-semibold text-muted">@</span>
          <input
            ref={ref}
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setError('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
            }}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={21}
            placeholder="nombre de usuario"
            aria-label="Nombre de usuario de la persona"
            aria-invalid={!!error}
            className="field-input w-full pr-12 pl-9"
          />
          <ClearButton
            value={value}
            onClear={() => {
              setValue('')
              setError('')
            }}
          />
        </div>
        <button type="button" onClick={add} disabled={busy || !value.trim()} className="btn-primary px-5">
          {busy ? '...' : 'Agregar'}
        </button>
      </div>
      {error && (
        <span role="alert" className="text-sm font-semibold text-error">
          {error}
        </span>
      )}
    </div>
  )
}

/** Hoja para crear un grupo: nombre + usernames de las personas. */
export function CreateGroupSheet({ onCreated, onClose }) {
  const [name, setName] = useState('')
  const [members, setMembers] = useState([])
  const [me, setMe] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const nameRef = useRef(null)

  useEffect(() => {
    nameRef.current?.focus({ preventScroll: true })
    groupsApi.me().then(setMe).catch(() => {})
  }, [])

  const ready = name.trim() && members.length > 0

  const submit = async (e) => {
    e.preventDefault()
    if (!ready) return
    setBusy(true)
    setError('')
    try {
      const g = await groupsApi.create({ name: name.trim(), members })
      onCreated(g)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Sheet title="Nuevo grupo" onClose={onClose} as="form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="ng-name" className="field-label">
          Nombre del grupo
        </label>
        <div className="relative">
          <input
            ref={nameRef}
            id="ng-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            placeholder="Ej: Familia"
            className="field-input w-full pr-12"
          />
          <ClearButton value={name} onClear={() => setName('')} />
        </div>
      </div>

      <div className="field">
        <span className="field-label">Integrantes</span>
        <UsernameAdder
          meId={me?.id}
          exclude={members.map((m) => m.id)}
          onAdd={(m) => setMembers((l) => [...l, m])}
        />
        <span className="text-sm text-muted-2">Escribe el nombre de usuario de cada persona. Tú quedas como admin del grupo.</span>
        {members.length > 0 && (
          <ul className="m-0 mt-1 flex list-none flex-col p-0">
            {members.map((m) => (
              <li key={m.id} className="flex items-center gap-3 border-0 border-t border-solid border-line py-2 first:border-t-0">
                <UserBadge username={m.username} />
                <span className="min-w-0 flex-1 truncate text-base font-bold">@{m.username}</span>
                <button
                  type="button"
                  onClick={() => setMembers((l) => l.filter((x) => x.id !== m.id))}
                  aria-label={`Quitar a @${m.username}`}
                  className="grid size-11 flex-none cursor-pointer place-items-center rounded-full border-0 bg-soft text-ink"
                >
                  <IconClose size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="m-0 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>}

      <button type="submit" disabled={!ready || busy} className="btn-primary">
        {busy ? 'Creando...' : 'Crear grupo'}
      </button>
    </Sheet>
  )
}

/** Hoja para que el admin sume personas a un grupo existente. */
export function AddMemberSheet({ group, meId, onAdded, onClose }) {
  const [added, setAdded] = useState([])
  return (
    <Sheet title="Agregar personas" onClose={onClose}>
      <UsernameAdder
        autoFocus
        meId={meId}
        exclude={[...group.members.map((m) => m.id), ...added.map((m) => m.id)]}
        onAdd={async (m) => {
          await groupsApi.addMember(group.id, m)
          setAdded((l) => [...l, m])
          onAdded()
        }}
      />
      {added.length > 0 && (
        <p className="m-0 flex items-center gap-2 rounded-2xl bg-menta px-4 py-3 text-sm font-semibold">
          <IconCheck />
          Agregaste a {added.map((m) => `@${m.username}`).join(', ')}
        </p>
      )}
      <button type="button" onClick={onClose} className="btn-primary">
        Listo
      </button>
    </Sheet>
  )
}

/** Hoja para compartir una de mis recetas en el grupo. */
export function ShareRecipeSheet({ group, onShared, onClose }) {
  const [mine, setMine] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const inGroup = new Set(group.recipes.map((r) => r.id))

  useEffect(() => {
    recipesApi
      .list()
      .then(setMine)
      .catch((e) => setError(e.message))
  }, [])

  const available = (mine ?? []).filter((r) => !inGroup.has(r.id))

  const share = async (r) => {
    setBusyId(r.id)
    setError('')
    try {
      await groupsApi.shareRecipe(group.id, r.id)
      await onShared()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Sheet title="Añadir de Mis recetas" onClose={onClose}>
      {error && <p className="m-0 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>}
      {!mine ? (
        <div className="flex py-8">
          <Spinner />
        </div>
      ) : available.length === 0 ? (
        <p className="m-0 py-4 text-center text-base font-medium text-muted-2">
          {mine.length ? 'Ya compartiste todas tus recetas en este grupo.' : 'Aún no tienes recetas para compartir.'}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {available.map((r) => (
            <li key={r.id} className="flex items-center gap-3 border-0 border-t border-solid border-line py-2 first:border-t-0">
              {r.imageUrl ? (
                <img src={r.imageUrl} alt="" className="size-12 flex-none rounded-[14px] object-cover" />
              ) : (
                <span aria-hidden="true" className={`size-12 flex-none rounded-[14px] ${categoryBg(r.category)}`} />
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <b className="truncate text-base">{r.title}</b>
                <span className="text-sm text-muted-2">{r.category}</span>
              </span>
              <button
                type="button"
                onClick={() => share(r)}
                disabled={busyId !== null}
                aria-label={`Añadir ${r.title} al grupo`}
                className="flex h-10 flex-none cursor-pointer items-center gap-1.5 rounded-full border-0 bg-amarillo px-4 text-[15px] font-bold text-ink disabled:opacity-60"
              >
                <IconPlus size={16} />
                {busyId === r.id ? '...' : 'Añadir'}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={onClose} className="btn-secondary">
        Listo
      </button>
    </Sheet>
  )
}
