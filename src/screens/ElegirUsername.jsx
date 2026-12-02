import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../lib/auth'
import { cleanUsername, createMyProfile, usernameError } from '../lib/profile'
import { Screen } from '../components/ui'

/** Se muestra a las cuentas que todavía no tienen username (por ejemplo, las creadas antes de los grupos). */
export default function ElegirUsername() {
  const { session, setProfile, signOut } = useAuth()
  const [value, setValue] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ref = useRef(null)
  const u = cleanUsername(value)
  const invalid = usernameError(u)

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setTried(true)
    setError('')
    if (invalid) return
    setBusy(true)
    try {
      setProfile(await createMyProfile(session.user.id, u))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const shownError = error || (tried ? invalid : '')

  return (
    <Screen>
      <form onSubmit={submit} className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 pt-12 pb-8">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 text-[28px] leading-[1.1] font-extrabold tracking-[-0.02em]">Elige tu nombre de usuario</h1>
          <p className="m-0 text-base font-medium text-muted-2">
            Es tu nombre en RecipeBox. Otras personas lo usan para sumarte a sus grupos y compartir recetas contigo.
          </p>
        </div>

        <div className="field">
          <label htmlFor="un-input" className="field-label">
            Nombre de usuario
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base font-semibold text-muted">@</span>
            <input
              ref={ref}
              id="un-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={21}
              placeholder="ej: ana.cocina"
              aria-invalid={!!shownError}
              aria-describedby="un-help"
              className="field-input w-full pl-9"
            />
          </div>
          <span id="un-help" className={`text-sm ${shownError ? 'font-semibold text-error' : 'text-muted-2'}`}>
            {shownError || '3 a 20 caracteres: letras sin tilde, números, punto o guion bajo.'}
          </span>
        </div>

        <div className="mt-auto flex flex-col gap-3">
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? 'Guardando...' : 'Continuar'}
          </button>
          <button
            type="button"
            onClick={signOut}
            className="h-12 cursor-pointer border-0 bg-transparent text-base font-bold text-ink"
          >
            Cerrar sesión
          </button>
        </div>
      </form>
    </Screen>
  )
}
