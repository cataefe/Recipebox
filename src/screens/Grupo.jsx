import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { groupsApi } from '../lib/groups'
import { RoundButton, Screen, Spinner } from '../components/ui'
import { Avatars, EmptyNote, GroupAvatar, RecipeCard } from '../components/Cards'
import { IconBack, IconClose, IconLogout, IconPencil, IconPhoto, IconPlus, IconTrash, IconUsers } from '../components/Icons'
import { AddMemberSheet, ShareRecipeSheet, UserBadge } from '../components/GroupSheets'
import OptionsMenu from '../components/OptionsMenu'
import NewRecipeSheet from '../components/NewRecipeSheet'
import NotFound from './NotFound'
import ClearButton from '../components/ClearButton'
import { useConfirm } from '../components/ConfirmProvider'

const linkCls =
  'flex h-12 cursor-pointer items-center gap-2 border-0 bg-transparent px-0 text-[15px] font-bold text-ink underline-offset-4 hover:underline'

/** Detalle de un grupo: integrantes (el admin los gestiona) y recetas compartidas. */
export default function Grupo() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { confirm, notify } = useConfirm()
  const [group, setGroup] = useState(undefined)
  const [error, setError] = useState('')
  const [sheet, setSheet] = useState(null) // 'edit' | 'members' | 'add' | 'share'

  const load = useCallback(
    () =>
      groupsApi
        .get(id)
        .then(setGroup)
        .catch((e) => {
          setError(e.message)
          setGroup(null)
        }),
    [id],
  )

  useEffect(() => {
    load()
  }, [load])

  if (group === undefined)
    return (
      <Screen>
        <Spinner />
      </Screen>
    )
  if (!group && error)
    return (
      <Screen>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="m-0 text-base font-semibold text-error">{error}</p>
          <RoundButton to="/recetario?vista=grupos" label="Volver a Mis grupos">
            <IconBack />
          </RoundButton>
        </div>
      </Screen>
    )
  if (!group) return <NotFound />

  const me = group.members.find((m) => m.isMe)
  const others = group.members.length

  const run = async (fn) => {
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(e.message)
    }
  }

  const save = (patch) =>
    run(async () => {
      // El admin edita nombre y foto; los demás integrantes solo la foto.
      if (group.isAdmin) await groupsApi.update(group.id, patch)
      else await groupsApi.setPhoto(group.id, patch.photo)
      await load()
      setSheet(null)
    })

  const remove = () =>
    run(async () => {
      const ok = await confirm({
        title: `¿Eliminar el grupo “${group.name}”?`,
        message: 'Se borra para todos los integrantes y no se puede deshacer.',
        confirmLabel: 'Eliminar grupo',
        danger: true,
      })
      if (!ok) return
      await groupsApi.remove(group.id)
      navigate('/recetario?vista=grupos', { replace: true })
    })

  const leave = () =>
    run(async () => {
      const ok = await confirm({
        title: `¿Salir del grupo “${group.name}”?`,
        message: 'Dejarás de ver sus recetas. Para volver, alguien del grupo tendrá que agregarte.',
        confirmLabel: 'Salir del grupo',
        danger: true,
      })
      if (!ok) return
      await groupsApi.leave(group.id)
      navigate('/recetario?vista=grupos', { replace: true })
    })

  const removeMember = (m) =>
    run(async () => {
      const ok = await confirm({ title: `¿Quitar a @${m.username} del grupo?`, confirmLabel: 'Quitar', danger: true })
      if (!ok) return
      await groupsApi.removeMember(group.id, m.id)
      await load()
    })

  const unshare = (r) =>
    run(async () => {
      const ok = await confirm({
        title: `¿Quitar “${r.title}” del grupo?`,
        message: 'La receta no se borra, solo deja de estar compartida.',
        confirmLabel: 'Quitar del grupo',
      })
      if (!ok) return
      await groupsApi.unshareRecipe(group.id, r.id)
      await load()
    })

  const menu = group.isAdmin
    ? [
        { label: 'Editar', Icon: () => <IconPencil size={19} w={2.2} extra />, onClick: () => setSheet('edit') },
        { label: 'Eliminar', Icon: IconTrash, onClick: remove, danger: true },
      ]
    : [
        { label: 'Cambiar foto', Icon: () => <IconPhoto size={20} />, onClick: () => setSheet('edit') },
        { label: 'Salir del grupo', Icon: IconLogout, onClick: leave, danger: true },
      ]

  return (
    <Screen>
      <div className="flex-1 overflow-y-auto pb-8">
        {/* Cabecera tipo portada: la foto del grupo de fondo y la información encima. */}
        <div className={`relative mx-3 mt-3 flex h-[220px] flex-col justify-between overflow-clip rounded-[34px] p-[18px] ${group.color}`}>
          {group.photo && (
            <>
              <img src={group.photo} alt="" className="absolute inset-0 size-full object-cover" />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-black/70" />
            </>
          )}
          <div className="relative flex justify-between">
            <RoundButton to="/recetario?vista=grupos" label="Volver a Mis grupos" white>
              <IconBack />
            </RoundButton>
            <OptionsMenu label="Opciones del grupo" items={menu} />
          </div>
          <div className={`relative flex items-end justify-between gap-3 ${group.photo ? 'text-white' : 'text-ink'}`}>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold">
                <IconUsers size={16} />
                Grupo · {others} {others === 1 ? 'integrante' : 'integrantes'}
              </span>
              <h1 className="m-0 truncate text-[28px] leading-[1.1] font-extrabold tracking-[-0.02em]">{group.name}</h1>
            </div>
            <span className="flex-none pb-1">
              <Avatars names={group.members.map((m) => m.username)} max={4} />
            </span>
          </div>
        </div>

        {error && <p className="mx-5 mt-4 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>}

        {/* Integrantes */}
        <div className="flex items-center justify-between gap-3 px-5 pt-5">
          <h2 className="m-0 text-[20px] font-extrabold">Integrantes</h2>
          {/* Cualquier integrante puede sumar personas; quitarlas es solo del admin. */}
          <button type="button" onClick={() => setSheet('members')} className={linkCls}>
            <span className="grid size-[26px] flex-none place-items-center rounded-full bg-soft">
              <IconPlus size={16} />
            </span>
            Agregar
          </button>
        </div>
        <ul className="m-0 flex list-none flex-col px-5 pt-1">
          {group.members.map((m) => (
            <li key={m.id} className="flex min-h-14 items-center gap-3 border-0 border-t border-solid border-line py-2 first:border-t-0">
              <UserBadge username={m.username} src={m.avatarUrl} />
              <span className="flex min-w-0 flex-1 items-center gap-2">
                <b className="truncate text-base">@{m.username}</b>
                {m.isMe && <span className="text-sm font-semibold text-muted-2">(tú)</span>}
              </span>
              {m.isAdmin && <span className="rounded-full bg-amarillo px-2.5 py-1 text-xs font-extrabold">Admin</span>}
              {group.isAdmin && !m.isAdmin && (
                <button
                  type="button"
                  onClick={() => removeMember(m)}
                  aria-label={`Quitar a @${m.username} del grupo`}
                  className="grid size-11 flex-none cursor-pointer place-items-center rounded-full border-0 bg-soft text-ink"
                >
                  <IconClose size={18} />
                </button>
              )}
            </li>
          ))}
        </ul>

        {/* Recetas */}
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-2">
          <h2 className="m-0 text-[20px] font-extrabold">Recetas del grupo</h2>
          <button type="button" onClick={() => setSheet('add')} className={linkCls}>
            <span className="grid size-[26px] flex-none place-items-center rounded-full bg-soft">
              <IconPlus size={16} />
            </span>
            Agregar
          </button>
        </div>
        {group.recipes.length === 0 ? (
          <EmptyNote title="Este grupo aún no tiene recetas" text="Agrega una de tus recetas o crea una nueva para el grupo." />
        ) : (
          <div className="flex flex-col gap-4 px-5">
            {group.recipes.map((r) => {
              const canRemove = group.isAdmin || r.sharedBy.id === me?.id
              return (
                <div key={r.id} className="flex flex-col gap-1.5">
                  <RecipeCard recipe={r} />
                  <div className="flex min-h-11 items-center justify-between gap-3 px-1">
                    <span className="text-sm font-semibold text-muted-2">
                      Compartida por {r.sharedBy.id === me?.id ? 'ti' : `@${r.sharedBy.username}`}
                    </span>
                    {canRemove && (
                      <button
                        type="button"
                        onClick={() => unshare(r)}
                        className="h-11 cursor-pointer border-0 bg-transparent px-1 text-sm font-bold text-error"
                      >
                        Quitar del grupo
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {sheet === 'edit' && (
        <EditGroupSheet group={group} canRename={group.isAdmin} onSave={save} onClose={() => setSheet(null)} />
      )}
      {sheet === 'members' && (
        <AddMemberSheet group={group} meId={me?.id} onAdded={load} onClose={() => setSheet(null)} />
      )}
      {sheet === 'add' && (
        <NewRecipeSheet group={group} onPickExisting={() => setSheet('share')} onClose={() => setSheet(null)} />
      )}
      {sheet === 'share' && <ShareRecipeSheet group={group} onShared={load} onClose={() => setSheet(null)} />}
    </Screen>
  )
}

/** Hoja inferior para cambiar el nombre y la foto del grupo. */
function EditGroupSheet({ group, canRename = true, onSave, onClose }) {
  const [name, setName] = useState(group.name)
  const [photo, setPhoto] = useState(group.photo)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ref = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const pickPhoto = async (file) => {
    if (!file) return
    setError('')
    try {
      setPhoto(await groupsApi.photoFromFile(file))
    } catch {
      setError('No se pudo leer la imagen. Prueba con otra.')
    }
  }

  return (
    <div className="absolute inset-0 z-30 flex items-end bg-black/40" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-group-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault()
          if (!name.trim()) return
          setBusy(true)
          await onSave({ name: name.trim(), photo })
        }}
        className="box-border flex w-full flex-col gap-4 rounded-t-[34px] bg-white px-5 pt-6 text-ink"
        style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="edit-group-title" className="m-0 text-[23px] font-extrabold">
            {canRename ? 'Editar grupo' : 'Foto del grupo'}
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

        <div className="flex items-center gap-4">
          <GroupAvatar group={{ name: name || group.name, photo }} size={72} className="border-soft bg-soft" />
          <div className="flex flex-col items-start gap-1">
            <label className="relative inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-soft px-4 text-[15px] font-bold">
              <IconPhoto size={20} />
              {photo ? 'Cambiar foto' : 'Subir foto'}
              <input
                type="file"
                accept="image/*"
                aria-label="Subir foto del grupo"
                onChange={(e) => pickPhoto(e.target.files?.[0])}
                className="absolute size-px opacity-0"
              />
            </label>
            {photo && (
              <button
                type="button"
                onClick={() => setPhoto(null)}
                className="cursor-pointer border-0 bg-transparent px-4 py-1 text-sm font-bold text-error"
              >
                Quitar foto
              </button>
            )}
          </div>
        </div>
        {error && <p className="m-0 text-sm font-semibold text-error">{error}</p>}

        {canRename && (
          <div className="field">
            <label htmlFor="edit-group-name" className="field-label">
              Nombre del grupo
            </label>
            <div className="relative">
              <input
                ref={ref}
                id="edit-group-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                placeholder="Ej: Familia"
                className="field-input w-full pr-12"
              />
              <ClearButton value={name} onClear={() => setName('')} />
            </div>
          </div>
        )}
        <button type="submit" disabled={!name.trim() || busy} className="btn-primary">
          Guardar
        </button>
      </form>
    </div>
  )
}
