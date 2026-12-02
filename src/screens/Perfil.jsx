import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { deleteMyAccount, setMyAvatar } from '../lib/profile'
import { RoundButton, Screen } from '../components/ui'
import { Sheet, UserBadge } from '../components/GroupSheets'
import { IconBack, IconLogout, IconPhoto, IconTrash } from '../components/Icons'
import { useConfirm } from '../components/ConfirmProvider'

/** Mi perfil: foto, username, correo, cerrar sesión y eliminar cuenta. */
export default function Perfil() {
  const navigate = useNavigate()
  const { confirm, notify } = useConfirm()
  const { session, profile, setProfile, signOut } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [deleting, setDeleting] = useState(false)
  const fileRef = useRef(null)
  const userId = session?.user?.id
  const email = session?.user?.email ?? ''
  const username = profile?.username ?? ''
  const photo = profile?.avatar_url ?? null

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2500)
    return () => clearTimeout(t)
  }, [toast])

  const changePhoto = async (file, okText) => {
    setBusy(true)
    setError('')
    try {
      setProfile(await setMyAvatar(userId, file))
      setToast(okText)
    } catch (e) {
      setError(e.message || 'No se pudo guardar la foto.')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const removePhoto = async () => {
    if (!(await confirm({ title: '¿Eliminar tu foto de perfil?', confirmLabel: 'Eliminar foto', danger: true }))) return
    changePhoto(null, 'Foto eliminada')
  }

  return (
    <Screen>
      <div className="flex-1 overflow-y-auto pb-8">
        <div className="flex items-center gap-3 px-5 pt-5">
          <RoundButton onClick={() => navigate(-1)} label="Volver">
            <IconBack />
          </RoundButton>
          <h1 className="m-0 text-[24px] leading-[1.15] font-extrabold tracking-[-0.01em]">Mi perfil</h1>
        </div>

        {/* Foto */}
        <div className="mx-5 mt-5 flex flex-col items-center gap-4 rounded-[30px] bg-lavanda px-5 py-6">
          <UserBadge username={username || email} src={photo} size={112} ring />
          <b className="text-[21px] leading-tight">{username ? `@${username}` : 'Sin nombre de usuario'}</b>
          <div className="flex flex-wrap justify-center gap-2">
            <label
              className={`relative inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-[15px] font-bold ${busy ? 'pointer-events-none opacity-60' : ''}`}
            >
              <IconPhoto size={20} />
              {photo ? 'Cambiar foto' : 'Agregar foto'}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                aria-label={photo ? 'Cambiar foto de perfil' : 'Agregar foto de perfil'}
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) changePhoto(f, photo ? 'Foto actualizada' : 'Foto agregada')
                }}
                className="absolute size-px opacity-0"
              />
            </label>
            {photo && (
              <button
                type="button"
                onClick={removePhoto}
                disabled={busy}
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border-0 bg-white/60 px-5 text-[15px] font-bold text-error disabled:opacity-60"
              >
                <IconTrash size={18} />
                Eliminar foto
              </button>
            )}
          </div>
        </div>

        {error && <p className="mx-5 mt-4 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>}

        {/* Datos de la cuenta */}
        <div className="mx-5 mt-5 flex flex-col gap-4">
          <div className="field">
            <span id="pf-user-label" className="field-label">
              Nombre de usuario
            </span>
            <div aria-labelledby="pf-user-label" className="field-input flex items-center text-ink">
              {username ? `@${username}` : '—'}
            </div>
            <span className="text-sm text-muted-2">Con este nombre te pueden sumar a grupos. No se puede cambiar.</span>
          </div>
          <div className="field">
            <span id="pf-mail-label" className="field-label">
              Correo
            </span>
            <div aria-labelledby="pf-mail-label" className="field-input flex items-center truncate text-ink">
              {email}
            </div>
          </div>
        </div>

        <div className="mx-5 mt-6 flex flex-col gap-3">
          <button type="button" onClick={signOut} className="btn-secondary w-full gap-2">
            <IconLogout />
            Cerrar sesión
          </button>
        </div>

        {/* Zona de peligro */}
        <div className="mx-5 mt-8 flex flex-col gap-2 rounded-[26px] bg-error-bg p-5">
          <h2 className="m-0 text-[17px] font-extrabold text-error">Eliminar cuenta</h2>
          <p className="m-0 text-sm font-medium text-ink">
            Se borran para siempre tu perfil, tus recetas, tu lista de compras y los grupos que creaste. No se puede deshacer.
          </p>
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className="mt-2 inline-flex h-12 cursor-pointer items-center justify-center gap-2 self-start rounded-full border-2 border-solid border-error bg-transparent px-5 text-base font-extrabold text-error"
          >
            <IconTrash size={18} />
            Eliminar mi cuenta
          </button>
        </div>
      </div>

      {toast && (
        <div role="status" className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center px-5">
          <span className="rounded-full bg-ink px-5 py-3 text-sm font-bold text-white">{toast}</span>
        </div>
      )}

      {deleting && <DeleteAccountSheet userId={userId} username={username} onClose={() => setDeleting(false)} />}
    </Screen>
  )
}

/** Confirmación para eliminar la cuenta: hay que escribir el username (o el correo si no tiene). */
function DeleteAccountSheet({ userId, username, onClose }) {
  const { session } = useAuth()
  const expected = username || session?.user?.email || ''
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ref = useRef(null)
  const ok = value.trim().replace(/^@/, '').toLowerCase() === expected.toLowerCase()

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (!ok) return
    setBusy(true)
    setError('')
    try {
      await deleteMyAccount(userId)
      // Al cerrar la sesión, la app vuelve sola a la bienvenida.
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la cuenta.')
      setBusy(false)
    }
  }

  return (
    <Sheet title="Eliminar cuenta" onClose={busy ? () => {} : onClose} as="form" onSubmit={submit}>
      <p className="m-0 text-base font-medium text-muted-2">
        Esta acción es permanente. Para confirmar, escribe {username ? 'tu nombre de usuario' : 'tu correo'}:{' '}
        <b className="text-ink">{username ? `@${username}` : expected}</b>
      </p>
      <input
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Confirmación"
        className="field-input"
      />
      {error && <p className="m-0 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>}
      <button
        type="submit"
        disabled={!ok || busy}
        className="inline-flex h-12 cursor-pointer items-center justify-center rounded-full border-0 bg-error px-6 text-base font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy ? 'Eliminando...' : 'Eliminar mi cuenta para siempre'}
      </button>
      <button type="button" onClick={onClose} disabled={busy} className="btn-secondary">
        Cancelar
      </button>
    </Sheet>
  )
}
