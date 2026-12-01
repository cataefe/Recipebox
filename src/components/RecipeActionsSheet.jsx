import { useEffect, useState } from 'react'
import { recipesApi } from '../lib/recipes'
import { groupsApi } from '../lib/groups'
import { shareRecipeLink } from '../lib/share'
import { Sheet } from './GroupSheets'
import { GroupAvatar } from './Cards'
import { Spinner } from './ui'
import { IconBack, IconBookmark, IconCheck, IconShare, IconUsers } from './Icons'

/**
 * Acciones rápidas de una receta (desde las cards de la comunidad):
 * guardar en Mis recetas, añadir a un grupo y compartir el enlace.
 */
export default function RecipeActionsSheet({ recipe: r, saved, onSaved, onClose }) {
  const [view, setView] = useState('menu') // 'menu' | 'groups'
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState(null) // { type: 'ok' | 'error', text }
  const [groups, setGroups] = useState(null)
  const [added, setAdded] = useState(new Set())

  useEffect(() => {
    if (view !== 'groups' || groups) return
    groupsApi
      .list()
      .then(setGroups)
      .catch((e) => {
        setGroups([])
        setMsg({ type: 'error', text: e.message })
      })
  }, [view, groups])

  const run = async (key, fn) => {
    setBusy(key)
    setMsg(null)
    try {
      await fn()
    } catch (e) {
      setMsg({ type: 'error', text: e.message || 'Algo salió mal. Intenta de nuevo.' })
    } finally {
      setBusy('')
    }
  }

  // Para compartir en un grupo se usa una receta propia: la tuya o tu copia guardada.
  const ownId = async () => {
    if (r.isMine) return r.id
    const existing = await recipesApi.myCopyId(r.id)
    if (existing) return existing
    const copy = await recipesApi.saveCopy(r)
    onSaved?.(r.id)
    return copy.id
  }

  const save = () =>
    run('save', async () => {
      await recipesApi.saveCopy(r)
      onSaved?.(r.id)
      setMsg({ type: 'ok', text: 'Guardada en Mis recetas.' })
    })

  const addTo = (g) =>
    run(g.id, async () => {
      const id = await ownId()
      await groupsApi.shareRecipe(g.id, id)
      setAdded((s) => new Set(s).add(g.id))
      setMsg({ type: 'ok', text: `Agregada a “${g.name}”.` })
    })

  const share = () =>
    run('share', async () => {
      const res = await shareRecipeLink(r)
      if (res === 'copied') setMsg({ type: 'ok', text: 'Enlace copiado. Pégalo donde quieras compartirlo.' })
      else if (res === 'failed') setMsg({ type: 'error', text: 'No se pudo copiar el enlace.' })
      else if (res === 'shared') onClose()
    })

  const item =
    'flex min-h-16 w-full cursor-pointer items-center gap-4 rounded-2xl border-0 bg-transparent px-2 py-3 text-left text-ink hover:bg-soft focus-visible:bg-soft focus-visible:outline-none disabled:cursor-default disabled:hover:bg-transparent'

  const saveLabel = r.isMine ? 'Ya es una de tus recetas' : saved ? 'Ya está en Mis recetas' : 'Guardar en Mis recetas'

  return (
    <Sheet title={view === 'groups' ? 'Añadir a un grupo' : r.title} onClose={onClose}>
      {view === 'menu' && (
        <div className="-mx-2 flex flex-col">
          <button type="button" onClick={save} disabled={r.isMine || saved || !!busy} className={item}>
            <span className={r.isMine || saved ? 'text-ok' : ''}>
              {r.isMine || saved ? <IconCheck size={22} w={2.6} /> : <IconBookmark size={22} />}
            </span>
            <span className="flex flex-1 flex-col gap-0.5">
              <b className="text-base">{busy === 'save' ? 'Guardando...' : saveLabel}</b>
              {!r.isMine && !saved && <span className="text-sm text-muted-2">Una copia tuya para cocinarla y hacerle cambios.</span>}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setView('groups')
              setMsg(null)
            }}
            className={item}
          >
            <IconUsers size={22} />
            <span className="flex flex-1 flex-col gap-0.5">
              <b className="text-base">Añadir a un grupo</b>
              <span className="text-sm text-muted-2">Compártela con las personas de uno de tus grupos.</span>
            </span>
          </button>
          <button type="button" onClick={share} disabled={!!busy} className={item}>
            <IconShare size={22} />
            <span className="flex flex-1 flex-col gap-0.5">
              <b className="text-base">Compartir enlace</b>
              <span className="text-sm text-muted-2">Envía el link de la receta.</span>
            </span>
          </button>
        </div>
      )}

      {view === 'groups' && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setView('menu')
              setMsg(null)
            }}
            className="flex h-11 cursor-pointer items-center gap-1 self-start border-0 bg-transparent px-0 text-[15px] font-bold text-ink"
          >
            <IconBack size={18} />
            Otras opciones
          </button>
          {!groups ? (
            <div className="flex py-6">
              <Spinner />
            </div>
          ) : groups.length === 0 ? (
            <p className="m-0 py-3 text-base font-medium text-muted-2">
              Aún no tienes grupos. Crea uno en Recetario › Mis grupos.
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0">
              {groups.map((g) => {
                const done = added.has(g.id)
                return (
                  <li key={g.id} className="border-0 border-t border-solid border-line first:border-t-0">
                    <button
                      type="button"
                      onClick={() => addTo(g)}
                      disabled={done || !!busy}
                      className="flex min-h-16 w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-0 py-2 text-left text-ink disabled:cursor-default"
                    >
                      <GroupAvatar group={g} size={44} className="border-soft bg-soft" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <b className="truncate text-base">{g.name}</b>
                        <span className="text-sm text-muted-2">
                          {g.members.length} {g.members.length === 1 ? 'integrante' : 'integrantes'}
                        </span>
                      </span>
                      <span
                        className={`flex h-10 flex-none items-center gap-1.5 rounded-full px-4 text-[15px] font-bold ${done ? 'bg-menta' : 'bg-amarillo'}`}
                      >
                        {done ? <IconCheck /> : null}
                        {busy === g.id ? '...' : done ? 'Agregada' : 'Añadir'}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {!r.isMine && !saved && groups?.length > 0 && (
            <span className="text-sm text-muted-2">Al añadirla a un grupo, también se guarda una copia en Mis recetas.</span>
          )}
        </div>
      )}

      {msg && (
        <p
          role={msg.type === 'error' ? 'alert' : 'status'}
          className={`m-0 rounded-2xl p-3 text-sm font-semibold ${msg.type === 'error' ? 'bg-error-bg text-error' : 'bg-menta text-ink'}`}
        >
          {msg.text}
        </p>
      )}

      <button type="button" onClick={onClose} className="btn-secondary">
        Listo
      </button>
    </Sheet>
  )
}
