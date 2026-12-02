import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

// Confirmaciones y avisos propios de la app (reemplazan window.confirm / alert,
// que algunos navegadores y apps instaladas bloquean sin mostrar nada).
const ConfirmContext = createContext({
  confirm: async () => false,
  notify: async () => {},
})

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null) // { title, message, confirmLabel, cancelLabel, danger, resolve }
  const okRef = useRef(null)

  const ask = useCallback(
    (opts) =>
      new Promise((resolve) => {
        setDialog({ cancelLabel: 'Cancelar', confirmLabel: 'Aceptar', ...opts, resolve })
      }),
    [],
  )

  const confirm = useCallback((opts) => ask(typeof opts === 'string' ? { title: opts } : opts), [ask])
  const notify = useCallback(
    (opts) => ask({ ...(typeof opts === 'string' ? { title: opts } : opts), cancelLabel: null, confirmLabel: 'Entendido' }),
    [ask],
  )

  const close = (value) => {
    dialog?.resolve(value)
    setDialog(null)
  }

  useEffect(() => {
    if (!dialog) return
    okRef.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && close(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <ConfirmContext.Provider value={{ confirm, notify }}>
      {children}
      {dialog && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40" onClick={() => close(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby={dialog.message ? 'confirm-message' : undefined}
            onClick={(e) => e.stopPropagation()}
            className="box-border flex w-full max-w-[430px] flex-col gap-4 rounded-t-[34px] bg-white px-5 pt-6 text-ink"
            style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
          >
            <div className="flex flex-col gap-1.5">
              <h2 id="confirm-title" className="m-0 text-[21px] leading-tight font-extrabold">
                {dialog.title}
              </h2>
              {dialog.message && (
                <p id="confirm-message" className="m-0 text-[15px] font-medium text-muted-2">
                  {dialog.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                ref={okRef}
                type="button"
                onClick={() => close(true)}
                className={
                  dialog.danger
                    ? 'inline-flex h-12 cursor-pointer items-center justify-center rounded-full border-0 bg-error px-6 text-base font-extrabold text-white'
                    : 'btn-primary'
                }
              >
                {dialog.confirmLabel}
              </button>
              {dialog.cancelLabel && (
                <button type="button" onClick={() => close(false)} className="btn-secondary text-ink">
                  {dialog.cancelLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

/** const { confirm, notify } = useConfirm(); if (await confirm({ title, message, confirmLabel, danger })) ... */
export const useConfirm = () => useContext(ConfirmContext)
