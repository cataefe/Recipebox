import { useEffect, useMemo, useState } from 'react'
import { shoppingApi } from '../lib/shopping'
import { plural } from '../lib/recipes'
import { TabScreen } from '../components/TabBar'
import { Spinner } from '../components/ui'
import { EmptyNote } from '../components/Cards'
import { IconCheck, IconClose, IconPlus } from '../components/Icons'
import ClearButton from '../components/ClearButton'

/** Lista de compras: ítems manuales y los que vienen de una receta. */
export default function Compras() {
  const [items, setItems] = useState(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    shoppingApi
      .list()
      .then(setItems)
      .catch(() => {
        setItems([])
        setError('No se pudo cargar tu lista de compras.')
      })
  }, [])

  // Agrupa por receta; lo agregado a mano va en "Otros".
  const groups = useMemo(() => {
    const map = new Map()
    for (const i of items ?? []) {
      const k = i.recipeTitle || 'Otros'
      if (!map.has(k)) map.set(k, [])
      map.get(k).push(i)
    }
    return [...map.entries()].sort(([a], [b]) => (a === 'Otros') - (b === 'Otros'))
  }, [items])

  const pending = (items ?? []).filter((i) => !i.done).length
  const doneCount = (items ?? []).length - pending

  const add = async (e) => {
    e.preventDefault()
    const name = text.trim()
    if (!name) return
    setText('')
    try {
      const added = await shoppingApi.add([{ name }])
      setItems((l) => [...l, ...added])
    } catch {
      setError('No se pudo agregar el ítem.')
    }
  }

  const toggle = (item) => {
    setItems((l) => l.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)))
    shoppingApi.setDone(item.id, !item.done).catch(() => setError('No se pudo actualizar el ítem.'))
  }

  const remove = (item) => {
    setItems((l) => l.filter((i) => i.id !== item.id))
    shoppingApi.remove(item.id).catch(() => setError('No se pudo eliminar el ítem.'))
  }

  const clearDone = () => {
    setItems((l) => l.filter((i) => !i.done))
    shoppingApi.clearDone().catch(() => setError('No se pudieron borrar los comprados.'))
  }

  return (
    <TabScreen>
      <div className="px-5 pt-7">
        <h1 className="m-0 text-[24px] leading-[1.15] font-extrabold tracking-[-0.01em]">Compras</h1>
        <p className="m-0 mt-1 text-[15px] font-medium text-muted-2">
          {items ? (pending ? `${plural(pending, 'cosa', 'cosas')} por comprar` : 'Todo listo por ahora') : ' '}
        </p>
      </div>

      <form onSubmit={add} className="mx-5 mt-4 flex gap-2">
        <label htmlFor="shop-add" className="sr-only">
          Agregar a la lista
        </label>
        <div className="relative min-w-0 flex-1">
          <input
            id="shop-add"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ej: 1 kg de tomates"
            className="field-input w-full pr-12"
          />
          <ClearButton value={text} onClear={() => setText('')} />
        </div>
        <button type="submit" disabled={!text.trim()} className="btn-primary flex-none px-4">
          <IconPlus size={20} />
          Agregar
        </button>
      </form>

      {error && <p className="mx-5 mt-3 rounded-2xl bg-error-bg p-3 text-sm font-semibold text-error">{error}</p>}

      {!items ? (
        <div className="flex py-16">
          <Spinner />
        </div>
      ) : items.length === 0 ? (
        <EmptyNote
          title="Tu lista está vacía"
          text="Agrega cosas aquí o usa «Agregar a compras» en el detalle de una receta."
        />
      ) : (
        <>
          {groups.map(([title, list]) => (
            <section key={title} className="mx-5 mt-5 rounded-[24px] bg-soft-2 px-4 py-2">
              <h2 className="m-0 py-2 text-base font-extrabold">{title}</h2>
              <ul className="m-0 list-none p-0">
                {list.map((i, n) => (
                  <li key={i.id} className={`flex items-center gap-2 ${n ? 'border-t border-solid border-line' : ''}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={i.done}
                      onClick={() => toggle(i)}
                      className="flex min-h-12 flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent py-2 text-left text-base text-ink"
                    >
                      <span
                        className={`grid size-[26px] flex-none place-items-center rounded-full ${i.done ? 'bg-ink text-white' : 'bg-white shadow-[inset_0_0_0_2px_#C9C9D3]'}`}
                      >
                        {i.done && <IconCheck w={3.2} />}
                      </span>
                      <span className={`flex-1 ${i.done ? 'text-muted line-through' : 'font-semibold'}`}>{i.name}</span>
                      {i.qty && <span className="text-[15px] font-semibold whitespace-nowrap text-muted-2">{i.qty}</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      aria-label={`Quitar ${i.name}`}
                      className="grid size-10 flex-none cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted hover:bg-white"
                    >
                      <IconClose size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {doneCount > 0 && (
            <div className="px-5 pt-4">
              <button type="button" onClick={clearDone} className="btn-secondary w-full">
                Borrar comprados ({doneCount})
              </button>
            </div>
          )}
        </>
      )}
    </TabScreen>
  )
}
