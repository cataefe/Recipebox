import { NavLink } from 'react-router-dom'
import { Screen } from './ui'
import { IconBook, IconCart, IconCompass, IconHome, IconPlus } from './Icons'

const TABS = [
  { to: '/', label: 'Inicio', Icon: IconHome, end: true },
  { to: '/explorar', label: 'Explorar', Icon: IconCompass },
  { to: '/nueva', label: 'Nueva', Icon: IconPlus, primary: true },
  { to: '/compras', label: 'Compras', Icon: IconCart },
  { to: '/recetario', label: 'Recetario', Icon: IconBook },
]

/** Pantalla con contenido desplazable y la barra de pestañas abajo. */
export function TabScreen({ children }) {
  return (
    <Screen>
      <div className="flex-1 overflow-y-auto pb-6">{children}</div>
      <TabBar />
    </Screen>
  )
}

export default function TabBar() {
  return (
    <nav
      aria-label="Secciones"
      className="relative z-20 flex-none border-t border-solid border-line bg-white px-2 pt-1.5 shadow-[0_-8px_24px_-20px_rgba(0,0,0,0.4)]"
      style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
    >
      <ul className="m-0 grid list-none grid-cols-5 p-0">
        {TABS.map(({ to, label, Icon, end, primary }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `group flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl text-xs font-bold no-underline ${isActive ? 'text-ink' : 'text-muted'}`
              }
            >
              {({ isActive }) => (
                <>
                  {primary ? (
                    // Botón central: sobresale de la barra. Blanco con borde negro; amarillo al tocarlo o si está activo.
                    <span
                      className={`-mt-3 box-border grid size-12 place-items-center rounded-full border-2 border-solid border-ink text-ink ring-4 ring-white transition-colors group-hover:bg-soft group-active:bg-amarillo ${isActive ? 'bg-amarillo' : 'bg-white'}`}
                    >
                      <Icon size={22} w={2.6} />
                    </span>
                  ) : (
                    <span className={`grid h-9 w-12 place-items-center rounded-full ${isActive ? 'bg-amarillo' : ''}`}>
                      <Icon size={22} />
                    </span>
                  )}
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
