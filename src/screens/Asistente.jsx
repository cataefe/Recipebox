import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { recipesApi, usedCategories, categoryBg } from '../lib/recipes'
import { DIETS, TIMES, describe, parseRequest, recommend, understoodSomething } from '../lib/assistant'
import { FROM_APP } from '../lib/useRecipe'
import { RoundButton, Screen, Spinner } from '../components/ui'
import { ClockBadge, IconArrowRight, IconBack, IconSparkle } from '../components/Icons'
import ClearButton from '../components/ClearButton'

// Preguntas en orden. Se salta las que ya se respondieron escribiendo.
const STEPS = ['diet', 'category', 'time', 'ingredients']

const QUESTION = {
  diet: '¿Sigues alguna dieta o tienes alguna restricción?',
  category: '¿Qué tipo de plato se te antoja?',
  time: '¿Cuánto tiempo tienes para cocinar?',
  ingredients: '¿Hay algún ingrediente que quieras usar? Escríbelo, o dime lo que no quieres (ej: "sin cilantro").',
}

/** Asistente guiado "¿Qué cocino?": hace preguntas, entiende palabras clave y recomienda recetas. */
export default function Asistente() {
  const navigate = useNavigate()
  const [pool, setPool] = useState(null) // tus recetas + comunidad
  const [criteria, setCriteria] = useState({ include: [], exclude: [] })
  const [answered, setAnswered] = useState(new Set())
  const [messages, setMessages] = useState([
    { from: 'bot', text: '¡Hola! Te ayudo a decidir qué cocinar. Cuéntame qué se te antoja, o responde unas preguntas rápidas.' },
  ])
  const [step, setStep] = useState('start') // 'start' | STEPS | 'results'
  const [text, setText] = useState('')
  const [shown, setShown] = useState(5)
  const endRef = useRef(null)

  useEffect(() => {
    Promise.all([recipesApi.list().catch(() => []), recipesApi.listPublic().catch(() => [])]).then(([mine, pub]) => {
      const ids = new Set(mine.map((r) => r.id))
      const copies = new Set(mine.map((r) => r.sourceRecipeId).filter(Boolean))
      setPool([...mine, ...pub.filter((r) => !ids.has(r.id) && !copies.has(r.id))])
    })
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, step])

  const categories = useMemo(() => usedCategories(pool ?? []), [pool])
  const results = useMemo(() => (pool ? recommend(pool, criteria) : []), [pool, criteria])

  const say = (...msgs) => setMessages((m) => [...m, ...msgs])

  /** Pasa a la siguiente pregunta sin responder, o muestra resultados. */
  const advance = (nextCriteria, nextAnswered) => {
    const next = STEPS.find((s) => !nextAnswered.has(s))
    if (next) {
      setStep(next)
      say({ from: 'bot', text: QUESTION[next] })
    } else showResults(nextCriteria)
  }

  const showResults = (c) => {
    setStep('results')
    setShown(5)
    const n = pool ? recommend(pool, c).length : 0
    const summary = describe(c)
    say({
      from: 'bot',
      text:
        n > 0
          ? `Encontré ${n} ${n === 1 ? 'receta' : 'recetas'}${summary ? ` (${summary})` : ''}. Mira estas:`
          : `No encontré recetas${summary ? ` con: ${summary}` : ''}. Probemos quitando algo:`,
    })
  }

  const apply = (patch, keys, userText) => {
    const c = {
      ...criteria,
      ...patch,
      include: [...new Set([...(criteria.include ?? []), ...(patch.include ?? [])])],
      exclude: [...new Set([...(criteria.exclude ?? []), ...(patch.exclude ?? [])])],
    }
    const a = new Set([...answered, ...keys])
    setCriteria(c)
    setAnswered(a)
    if (userText) say({ from: 'me', text: userText })
    return { c, a }
  }

  // Respuestas con botones
  const pick = (key, patch, label) => {
    const { c, a } = apply(patch, [key], label)
    advance(c, a)
  }

  // Texto libre
  const send = (e) => {
    e?.preventDefault()
    const value = text.trim()
    if (!value) return
    setText('')
    let p = parseRequest(value, categories)
    // En la pregunta de ingredientes, lo que no se entienda se toma como lista de ingredientes.
    if (step === 'ingredients' && !understoodSomething(p))
      p = { ...p, include: value.split(/,| y /).map((x) => x.trim()).filter((x) => x.length > 1) }
    if (!understoodSomething(p)) {
      if (/sorprend|lo que sea|cualquier cosa|no se/.test(value.toLowerCase())) {
        say({ from: 'me', text: value })
        return showResults(criteria)
      }
      say({ from: 'me', text: value }, { from: 'bot', text: 'No te entendí del todo. Prueba con algo como "algo rápido con pollo, sin cilantro", o elige una opción.' })
      return
    }
    const keys = []
    if (p.diet !== undefined) keys.push('diet')
    if (p.categories !== undefined) keys.push('category')
    if (p.maxMinutes !== undefined) keys.push('time')
    if (p.include.length || p.exclude.length || step === 'ingredients') keys.push('ingredients')
    const { c, a } = apply(p, keys, value)
    const understood = describe(c)
    if (understood) say({ from: 'bot', text: `Entendí: ${understood}.` })
    if (step === 'results') showResults(c)
    else advance(c, a)
  }

  const restart = () => {
    setCriteria({ include: [], exclude: [] })
    setAnswered(new Set())
    setStep('start')
    setMessages([{ from: 'bot', text: 'Partamos de nuevo. ¿Qué se te antoja?' }])
  }

  const relax = (patch, label) => {
    const c = { ...criteria, ...patch }
    setCriteria(c)
    say({ from: 'me', text: label })
    showResults(c)
  }

  // Opciones rápidas según la pregunta actual
  const chips = (() => {
    if (step === 'start')
      return [
        { label: 'Hazme preguntas', onClick: () => advance(criteria, answered) },
        { label: 'Algo rápido', onClick: () => pick('time', { maxMinutes: 30 }, 'Algo rápido') },
        { label: 'Algo dulce', onClick: () => pick('category', { categories: ['Postres'] }, 'Algo dulce') },
        { label: 'Sorpréndeme', onClick: () => (say({ from: 'me', text: 'Sorpréndeme' }), showResults(criteria)) },
      ]
    if (step === 'diet')
      return Object.entries(DIETS).map(([k, label]) => ({ label, onClick: () => pick('diet', { diet: k }, label) }))
    if (step === 'category')
      return [
        ...categories.map((c) => ({ label: c, onClick: () => pick('category', { categories: [c] }, c) })),
        { label: 'Me da igual', onClick: () => pick('category', { categories: [] }, 'Me da igual') },
      ]
    if (step === 'time')
      return TIMES.map((t) => ({ label: t.label, onClick: () => pick('time', { maxMinutes: t.key }, t.label) }))
    if (step === 'ingredients') return [{ label: 'No, muéstrame recetas', onClick: () => pick('ingredients', {}, 'No, muéstrame recetas') }]
    if (step === 'results') {
      const out = []
      if (results.length === 0) {
        if (criteria.maxMinutes) out.push({ label: 'Sin límite de tiempo', onClick: () => relax({ maxMinutes: 0 }, 'Sin límite de tiempo') })
        if (criteria.categories?.length) out.push({ label: 'Cualquier categoría', onClick: () => relax({ categories: [] }, 'Cualquier categoría') })
        if (criteria.include?.length) out.push({ label: 'Sin ingredientes obligatorios', onClick: () => relax({ include: [] }, 'Sin ingredientes obligatorios') })
      } else if (results.length > shown) out.push({ label: 'Ver más opciones', onClick: () => setShown((n) => n + 5) })
      out.push({ label: 'Empezar de nuevo', onClick: restart })
      return out
    }
    return []
  })()

  return (
    <Screen>
      <div className="flex flex-none items-center gap-3 px-4 pt-[18px] pb-2">
        <RoundButton onClick={() => navigate(-1)} label="Volver">
          <IconBack />
        </RoundButton>
        <span className="flex flex-col">
          <span className="text-[17px] font-extrabold">Asistente de cocina</span>
          <span className="text-[13px] font-semibold text-muted-2">Te ayudo a elegir qué cocinar</span>
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto px-4 pt-2 pb-3" aria-live="polite">
        {messages.map((m, i) =>
          m.from === 'bot' ? (
            <div key={i} className="flex max-w-[88%] items-end gap-2 self-start">
              <span className="grid size-8 flex-none place-items-center rounded-full bg-lavanda">
                <IconSparkle size={16} />
              </span>
              <p className="m-0 rounded-[20px] rounded-bl-md bg-soft px-3.5 py-2.5 text-[15px] leading-[1.4] font-medium">{m.text}</p>
            </div>
          ) : (
            <p key={i} className="m-0 max-w-[80%] self-end rounded-[20px] rounded-br-md bg-ink px-3.5 py-2.5 text-[15px] leading-[1.4] font-semibold text-white">
              {m.text}
            </p>
          ),
        )}

        {step === 'results' &&
          (!pool ? (
            <div className="flex py-6">
              <Spinner />
            </div>
          ) : (
            results.length > 0 && (
              <ul className="m-0 flex list-none flex-col gap-2 p-0 pl-10">
                {results.slice(0, shown).map((r) => (
                  <li key={r.id}>
                    <Link
                      to={`/receta/${r.id}`}
                      state={FROM_APP}
                      className="flex items-center gap-3 rounded-[20px] border-2 border-solid border-line bg-white p-2 pr-3 text-ink no-underline"
                    >
                      {r.imageUrl ? (
                        <img src={r.imageUrl} alt="" className="size-14 flex-none rounded-2xl object-cover" />
                      ) : (
                        <span aria-hidden="true" className={`size-14 flex-none rounded-2xl ${categoryBg(r.category)}`} />
                      )}
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <b className="truncate text-[15px]">{r.title}</b>
                        <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-muted-2">
                          <ClockBadge />
                          {r.minutes} min · {r.category} · {r.isMine ? 'Tuya' : r.authorName || 'Comunidad'}
                        </span>
                      </span>
                      <IconArrowRight size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            )
          ))}

        {criteria.diet && criteria.diet !== 'ninguna' && step === 'results' && results.length > 0 && (
          <p className="m-0 pl-10 text-[13px] font-medium text-muted-2">
            La dieta se revisa según los ingredientes de cada receta. Si tienes alergias, revisa siempre la receta completa.
          </p>
        )}
        <div ref={endRef} />
      </div>

      <div className="pb-safe flex flex-none flex-col gap-2.5 border-0 border-t border-solid border-line bg-white px-4 pt-3 pb-4">
        {chips.length > 0 && (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Respuestas rápidas">
            {chips.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={c.onClick}
                className="h-10 flex-none cursor-pointer rounded-full border-2 border-solid border-ink bg-white px-4 text-[15px] font-bold text-ink"
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        <form onSubmit={send} className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder='Ej: "algo rápido con pollo, sin cilantro"'
              aria-label="Escríbele al asistente"
              className="field-input w-full pr-12"
            />
            <ClearButton value={text} onClear={() => setText('')} />
          </div>
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Enviar"
            className="grid size-12 flex-none cursor-pointer place-items-center rounded-full border-0 bg-amarillo text-ink disabled:opacity-50"
          >
            <IconArrowRight />
          </button>
        </form>
      </div>
    </Screen>
  )
}
