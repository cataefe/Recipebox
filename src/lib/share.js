// Utilidades para compartir.

/** Copia texto de forma síncrona (funciona aunque la API de portapapeles no esté disponible). */
export function copyText(text) {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  ta.remove()
  if (!ok) navigator.clipboard?.writeText(text).catch(() => {})
  return ok || Boolean(navigator.clipboard)
}

/** Comparte el link de una receta con el menú del sistema o, si no hay, lo copia. Devuelve 'shared' | 'copied' | 'failed' | 'cancelled'. */
export async function shareRecipeLink(recipe) {
  const url = `${window.location.origin}/receta/${recipe.id}`
  if (navigator.share) {
    try {
      await navigator.share({ title: recipe.title, text: `Mira esta receta en RecipeBox: ${recipe.title}`, url })
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
    }
  }
  return copyText(url) ? 'copied' : 'failed'
}
