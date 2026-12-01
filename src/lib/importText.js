// Reparte un texto libre (de una foto o de una descripción) en título, ingredientes y pasos.
// Es una aproximación sin IA: la persona revisa el resultado en el formulario.

const ING_HEAD = /^(ingredientes|ingredients|necesitas|lo que necesitas)\b/i
const STEP_HEAD =
  /^(preparaci[oó]n|pasos|instrucciones|procedimiento|elaboraci[oó]n|modo de preparaci[oó]n|c[oó]mo (se )?hace|method|directions|instructions|steps)\b/i
const BULLET = /^\s*(?:[-•*·–—▪►✓✔︎o]\s+|\d+\s*[.)-]\s+)/
const QTY = /^\s*(?:\d+([.,/]\d+)?|½|¼|¾|⅓|⅔|un[ao]?|media|medio|una pizca|pizca)\b/i
const UNIT =
  /\b(g|gr|grs|gramos?|kg|kilos?|ml|cc|l|litros?|tazas?|cdas?|cucharadas?|cdtas?|cucharaditas?|unidad(es)?|dientes?|latas?|paquetes?|sobres?|pizca|cup|cups|tbsp|tsp|oz|lb)\b/i

const clean = (s) => s.replace(BULLET, '').replace(/\s+/g, ' ').trim()
const isHeading = (l) => ING_HEAD.test(l) || STEP_HEAD.test(l)
const looksLikeIngredient = (l) => l.length <= 70 && (QTY.test(clean(l)) || UNIT.test(l)) && !/[.!]\s*$/.test(l)

/** Une líneas cortadas en pasos: empieza un paso nuevo con numeración/viñeta o si el anterior terminó en punto. */
function joinSteps(lines) {
  const out = []
  for (const raw of lines) {
    const starts = BULLET.test(raw)
    const l = clean(raw)
    if (!l) continue
    if (!out.length || starts || /[.!:]$/.test(out[out.length - 1])) out.push(l)
    else out[out.length - 1] += ` ${l}`
  }
  return out
}

export function parseRecipeText(text) {
  const all = String(text ?? '')
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.replace(/[|_]{2,}/g, ' ').trim())
    .filter((l) => l && /[\p{L}\d]/u.test(l))

  const iIng = all.findIndex((l) => ING_HEAD.test(l))
  const iStep = all.findIndex((l) => STEP_HEAD.test(l))
  const firstHead = [iIng, iStep].filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? all.length

  const title =
    all
      .slice(0, firstHead)
      .find((l) => !isHeading(l) && !BULLET.test(l) && !QTY.test(l) && !/[.!]$/.test(l) && l.length <= 70) ?? ''

  let ingredients = []
  let steps = []

  if (iIng >= 0 || iStep >= 0) {
    if (iIng >= 0) {
      const end = iStep > iIng ? iStep : all.length
      ingredients = all.slice(iIng + 1, end).map(clean).filter(Boolean)
    }
    if (iStep >= 0) {
      const end = iIng > iStep ? iIng : all.length
      steps = joinSteps(all.slice(iStep + 1, end))
    }
    // Si solo había título de pasos, lo anterior que parezca ingrediente también cuenta.
    if (iIng < 0) ingredients = all.slice(0, iStep).filter((l) => l !== title && looksLikeIngredient(l)).map(clean)
    if (iStep < 0) steps = joinSteps(all.slice(iIng + 1).filter((l) => !looksLikeIngredient(l)))
    if (iStep < 0) ingredients = ingredients.filter(looksLikeIngredient)
  } else {
    const rest = all.filter((l) => l !== title)
    ingredients = rest.filter(looksLikeIngredient).map(clean)
    steps = joinSteps(rest.filter((l) => !looksLikeIngredient(l)))
  }

  return { title, ingredients, steps }
}

/** Minutos mencionados en un texto ("45 minutos", "1 hora"), o 0. */
export function guessMinutes(text) {
  const t = String(text ?? '').toLowerCase()
  const h = t.match(/(\d+)\s*(h|hrs?|horas?)\b/)
  const m = t.match(/(\d+)\s*(min|minutos?)\b/)
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0)
}
