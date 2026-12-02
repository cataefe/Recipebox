// Asistente "¿Qué cocino?" sin IA: entiende palabras clave y filtra recetas.
import { CATEGORIES, hasIngredient, normalize } from './recipes'

export const DIETS = {
  ninguna: 'Sin restricciones',
  vegetariana: 'Vegetariana',
  vegana: 'Vegana',
  sinGluten: 'Sin gluten',
  sinLactosa: 'Sin lactosa',
}

// Ingredientes que descartan cada dieta (se revisan nombres de ingredientes y título).
const MEAT = ['carne', 'vacuno', 'pollo', 'pavo', 'cerdo', 'chancho', 'tocino', 'jamon', 'chorizo', 'longaniza', 'salame', 'pino', 'costilla', 'lomo', 'posta', 'pescado', 'atun', 'salmon', 'merluza', 'reineta', 'camaron', 'marisco', 'choritos', 'machas', 'jaiba', 'pulpo']
const ANIMAL = ['huevo', 'leche', 'queso', 'mantequilla', 'crema', 'yogur', 'manjar', 'miel', 'gelatina']
const GLUTEN = ['harina', 'pan ', 'pan rallado', 'pasta', 'fideo', 'tallarin', 'trigo', 'galleta', 'masa', 'semola', 'cuscus', 'cerveza', 'bizcocho']
const LACTOSE = ['leche', 'queso', 'mantequilla', 'crema', 'yogur', 'manjar']

const BLOCKED = {
  vegetariana: MEAT,
  vegana: [...MEAT, ...ANIMAL],
  sinGluten: GLUTEN,
  sinLactosa: LACTOSE,
}

const recipeText = (r) => normalize(` ${r.title} ${r.ingredients.map((i) => i.name).join(' , ')} `)

export function fitsDiet(r, diet) {
  const words = BLOCKED[diet]
  if (!words) return true
  const text = recipeText(r)
  // "harina de maíz" o "maicena" no tienen gluten.
  const cleaned = diet === 'sinGluten' ? text.replace(/harina de maiz|maicena|harina de arroz/g, '') : text
  return !words.some((w) => cleaned.includes(w))
}

export const TIMES = [
  { key: 30, label: 'Menos de 30 min' },
  { key: 60, label: 'Hasta 1 hora' },
  { key: 0, label: 'Sin apuro' },
]

/** Lee una frase libre y devuelve lo que entendió. */
export function parseRequest(raw, categories = CATEGORIES) {
  let t = ` ${normalize(raw).replace(/[¿?¡!.;:]/g, ' ')} `
  const out = { include: [], exclude: [] }

  // Dietas (antes que "sin ..." genérico)
  if (/vegan/.test(t)) out.diet = 'vegana'
  else if (/vegetarian|sin carne/.test(t)) out.diet = 'vegetariana'
  if (/sin gluten|celiac|libre de gluten/.test(t)) out.diet = 'sinGluten'
  if (/sin lactosa|intolerante a la lactosa|sin lacteos/.test(t)) out.diet = 'sinLactosa'
  if (/sin restriccion|como de todo|no tengo dieta|ninguna dieta/.test(t)) out.diet = 'ninguna'
  t = t.replace(/sin gluten|libre de gluten|sin lactosa|sin lacteos|sin carne|sin restricciones?/g, ' ')

  // Tiempo
  const h = t.match(/(\d+)\s*(h|hrs?|horas?)\b/)
  const m = t.match(/(\d+)\s*(min|minutos?)\b/)
  if (h || m) out.maxMinutes = (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0)
  else if (/rapid|express|al tiro|poco tiempo|apurad/.test(t)) out.maxMinutes = 30
  else if (/sin apuro|con tiempo|tranquil/.test(t)) out.maxMinutes = 0

  // Categoría
  const cats = categories.filter((c) => t.includes(` ${normalize(c).replace(/s$/, '')}`))
  if (/dulce|postre|once|algo rico de postre/.test(t)) cats.push('Postres')
  if (/liviano|ligero|fresco|ensalada/.test(t)) cats.push('Ensaladas')
  if (/entrada|picoteo|aperitivo|para picar/.test(t)) cats.push('Entradas')
  if (/almuerzo|cena|contundente|plato de fondo|guiso/.test(t)) cats.push('Fondos')
  if (cats.length) out.categories = [...new Set(cats)].filter((c) => categories.includes(c))
  if (/me da igual|cualquier/.test(t)) out.categories = []

  // Quitar frases que ya se entendieron (tiempo, categoría) para que no se lean como ingredientes.
  t = t.replace(/sin apuro|con tiempo|al tiro|poco tiempo|me da igual|como de todo|cualquier (?:plato|cosa|tipo de plato|tipo|categoria)|cualquiera/g, ' , ')

  // Excluir: "sin X", "no me gusta X", "alérgico a X"
  const cut = (s) =>
    s
      .split(/,| y | ni | o /)
      .map((x) =>
        x
          .trim()
          .replace(/^(no me gustan?|no quiero|sin|evitar|odio|tengo|con)\s+/, '')
          .replace(/^(el|la|los|las|un|una|unos|unas)\s+/, ''),
      )
      .map((x) => x.replace(/\s+(y|o|e|ni)$/, '').trim())
      .filter(
        (x) =>
          x.length > 2 &&
          !/^(nada|eso|esto|algo|apuro|tiempo)$/.test(x) &&
          !/\b(plato|receta|minutos?|horas?|dieta|igual|rapid)/.test(x),
      )
  for (const mt of t.matchAll(/(?:sin|no me gustan?|no quiero|alergic[oa] (?:a|al)|evitar|odio)\s+([a-zñ ,]+?)(?=\s+(?:con|que|para|y quiero|tengo|pero)\b|$)/g))
    out.exclude.push(...cut(mt[1]))

  // Incluir: "con X", "tengo X", "quiero usar X"
  for (const mt of t.matchAll(/(?:con|tengo|quiero usar|usar|me sobro|me sobraron|algo de)\s+([a-zñ ,]+?)(?=\s+(?:sin|que|para|no|pero)\b|$)/g))
    out.include.push(...cut(mt[1]).filter((x) => !/^(tiempo|apuro|prisa)$/.test(x)))

  out.include = [...new Set(out.include)].filter((x) => !out.exclude.includes(x))
  out.exclude = [...new Set(out.exclude)]
  return out
}

/** ¿Entendió algo de la frase? */
export const understoodSomething = (p) =>
  p.diet !== undefined || p.maxMinutes !== undefined || p.categories !== undefined || p.include.length > 0 || p.exclude.length > 0

/** Filtra y ordena recetas según lo que pidió la persona. */
export function recommend(recipes, c) {
  const scored = []
  for (const r of recipes) {
    if (c.diet && c.diet !== 'ninguna' && !fitsDiet(r, c.diet)) continue
    if (c.categories?.length && !c.categories.includes(r.category)) continue
    if (c.maxMinutes && r.minutes && r.minutes > c.maxMinutes) continue
    if (c.exclude?.some((x) => hasIngredient(r, x))) continue
    const hits = (c.include ?? []).filter((x) => hasIngredient(r, x)).length
    if (c.include?.length && hits === 0) continue
    scored.push({ r, score: hits * 10 + (r.isMine ? 3 : 0) + Math.min(r.saves ?? 0, 50) / 25 })
  }
  return scored.sort((a, b) => b.score - a.score).map((x) => x.r)
}

/** Resumen corto de los criterios ("Postres · sin lactosa · con plátano"). */
export function describe(c) {
  const parts = []
  if (c.categories?.length) parts.push(c.categories.join(' o '))
  if (c.diet && c.diet !== 'ninguna') parts.push(DIETS[c.diet].toLowerCase())
  if (c.maxMinutes) parts.push(`hasta ${c.maxMinutes} min`)
  if (c.include?.length) parts.push(`con ${c.include.join(', ')}`)
  if (c.exclude?.length) parts.push(`sin ${c.exclude.join(', ')}`)
  return parts.join(' · ')
}
