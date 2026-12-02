import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { cleanUsername, usernameAvailable, usernameError } from '../lib/profile'
import { IconClose } from '../components/Icons'

/**
 * Bienvenida con video de fondo + formularios de registro / inicio de sesión
 * que se abren como hoja inferior sobre el video.
 */
export default function Login() {
  const [mode, setMode] = useState(null) // null | 'signup' | 'signin'
  const reduceMotion = useReducedMotion()

  return (
    <div className="relative mx-auto h-dvh w-full max-w-[430px] overflow-hidden bg-ink text-white">
      {/* Video de fondo (Pexels). Con "reducir movimiento" se muestra solo la imagen. */}
      {reduceMotion ? (
        <img src="/video/bienvenida.jpg" alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <video
          className="absolute inset-0 size-full object-cover"
          src="/video/bienvenida.mp4"
          poster="/video/bienvenida.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        />
      )}
      {/* Oscurece el video para que el texto se lea bien */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/25 to-black/70" aria-hidden="true" />

      <div className="relative flex h-full flex-col px-6">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <h1 className="m-0 text-[46px] leading-none font-extrabold tracking-[-0.02em] drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">
            RecipeBox
          </h1>
          <p className="m-0 mt-3 text-lg font-semibold text-white/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
            Tus recetas, a tu manera.
          </p>
        </div>

        <div className="pb-safe flex flex-col items-stretch gap-3 pb-8">
          <button
            type="button"
            onClick={() => setMode('signup')}
            className="btn-primary shadow-[0_14px_26px_-12px_rgba(0,0,0,0.6)]"
          >
            Registrarse
          </button>
          <button
            type="button"
            onClick={() => setMode('signin')}
            className="btn-secondary text-white"
          >
            Iniciar sesión
          </button>
        </div>
      </div>

      {mode && <AuthSheet mode={mode} setMode={setMode} onClose={() => setMode(null)} />}
    </div>
  )
}

function AuthSheet({ mode, setMode, onClose }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null) // { type, text }
  const emailRef = useRef(null)
  const signin = mode === 'signin'

  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    emailRef.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && closeRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setMsg(null)
    const u = cleanUsername(username)
    if (!signin) {
      const invalid = usernameError(u)
      if (invalid) return setMsg({ type: 'error', text: `Nombre de usuario: ${invalid}` })
    }
    setBusy(true)
    if (!signin) {
      const free = await usernameAvailable(u).catch(() => true)
      if (!free) {
        setBusy(false)
        return setMsg({ type: 'error', text: 'Ese nombre de usuario ya está en uso. Prueba con otro.' })
      }
    }
    const { data, error } = signin
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { username: u } },
        })
    setBusy(false)
    if (error) return setMsg({ type: 'error', text: traducir(error.message) })
    if (!signin && !data.session)
      setMsg({ type: 'ok', text: 'Te enviamos un correo para confirmar tu cuenta. Revisa tu bandeja.' })
  }

  const switchMode = () => {
    setMode(signin ? 'signup' : 'signin')
    setMsg(null)
  }

  return (
    <div className="absolute inset-0 z-10 flex items-end bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onClick={(e) => e.stopPropagation()}
        className="pb-safe box-border max-h-[92%] w-full overflow-y-auto rounded-t-[34px] bg-white px-5 pt-6 text-ink"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="auth-title" className="m-0 text-[23px] font-extrabold">
            {signin ? 'Inicia sesión' : 'Crea tu cuenta'}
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

        <form onSubmit={submit} className="flex flex-col gap-4 pb-6">
          <div className="field">
            <label htmlFor="lg-email" className="field-label">
              Correo
            </label>
            <input
              ref={emailRef}
              id="lg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field-input"
            />
          </div>
          {!signin && (
            <div className="field">
              <label htmlFor="lg-user" className="field-label">
                Nombre de usuario
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base font-semibold text-muted">@</span>
                <input
                  id="lg-user"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  maxLength={21}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ej: ana.cocina"
                  className="field-input w-full pl-9"
                />
              </div>
              <span className="text-sm text-muted-2">Con él te pueden sumar a grupos para compartir recetas.</span>
            </div>
          )}
          <div className="field">
            <label htmlFor="lg-pass" className="field-label">
              Contraseña
            </label>
            <input
              id="lg-pass"
              type="password"
              autoComplete={signin ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field-input"
            />
            {!signin && <span className="text-sm text-muted-2">Mínimo 6 caracteres.</span>}
          </div>

          {msg && (
            <p
              role="status"
              className={`m-0 rounded-2xl p-4 text-sm font-semibold ${msg.type === 'error' ? 'bg-error-bg text-error' : 'bg-menta text-ink'}`}
            >
              {msg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-primary"
          >
            {busy ? 'Un momento...' : signin ? 'Entrar' : 'Crear cuenta'}
          </button>
          <button
            type="button"
            onClick={switchMode}
            className="h-12 cursor-pointer border-0 bg-transparent text-base font-bold text-ink"
          >
            {signin ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
          </button>
        </form>
      </div>
    </div>
  )
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const on = () => setReduce(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduce
}

function traducir(m) {
  if (/invalid login/i.test(m)) return 'Correo o contraseña incorrectos.'
  if (/already registered/i.test(m)) return 'Ese correo ya tiene una cuenta. Inicia sesión.'
  if (/email not confirmed/i.test(m)) return 'Confirma tu correo antes de entrar.'
  if (/at least 6/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.'
  return m
}
