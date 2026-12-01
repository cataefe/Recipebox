import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { IconLogout, IconUser } from './Icons'

/** Botón de usuario: abre un menú con la cuenta y "Cerrar sesión". */
export default function AccountMenu() {
  const { session, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const photo = profile?.avatar_url
  const [pos, setPos] = useState(null) // null = cerrado
  const btn = useRef(null)
  const first = useRef(null)
  const open = pos !== null
  const email = session?.user?.email ?? ''

  const close = (refocus = true) => {
    setPos(null)
    if (refocus) btn.current?.focus({ preventScroll: true })
  }

  const toggle = () => {
    if (open) return close()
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
        aria-label="Mi cuenta"
        aria-haspopup="menu"
        aria-expanded={open}
        className="grid size-12 flex-none cursor-pointer place-items-center overflow-clip rounded-full border-0 bg-soft p-0 text-ink"
      >
        {photo ? <img src={photo} alt="" className="size-full object-cover" /> : <IconUser />}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => close()} aria-hidden="true" />
          <div
            role="menu"
            aria-label="Mi cuenta"
            style={{ top: pos.top, right: pos.right }}
            className="fixed z-50 flex w-[240px] flex-col rounded-[22px] bg-white p-1.5 text-ink shadow-[0_16px_40px_-12px_rgba(0,0,0,0.35)]"
          >
            {email && (
              <div className="flex items-center gap-3 px-3 pt-2 pb-3">
                <span className="grid size-10 flex-none place-items-center overflow-clip rounded-full bg-crema">
                  {photo ? <img src={photo} alt="" className="size-full object-cover" /> : <IconUser size={20} />}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-bold">{profile?.username ? `@${profile.username}` : 'Mi cuenta'}</span>
                  <span className="truncate text-[13px] text-muted-2">{email}</span>
                </span>
              </div>
            )}
            <button
              ref={first}
              type="button"
              role="menuitem"
              onClick={() => {
                close(false)
                navigate('/perfil')
              }}
              className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border-0 bg-transparent px-3 text-left text-base font-bold text-ink hover:bg-soft focus-visible:bg-soft focus-visible:outline-none"
            >
              <IconUser size={20} />
              Mi perfil
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close(false)
                signOut()
              }}
              className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border-0 bg-transparent px-3 text-left text-base font-bold text-error hover:bg-soft focus-visible:bg-soft focus-visible:outline-none"
            >
              <IconLogout />
              Cerrar sesión
            </button>
          </div>
        </>
      )}
    </>
  )
}
