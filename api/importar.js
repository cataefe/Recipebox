// Función de Vercel: GET /api/importar?url=...
// Descarga la página y extrae la receta de sus datos estructurados (schema.org/Recipe, JSON-LD),
// que traen la mayoría de los sitios de cocina. Si no hay, devuelve al menos título, foto y descripción.
// No usa IA. Bloquea direcciones internas para que no se pueda usar contra la red privada.
import { lookup } from 'node:dns/promises'
import net from 'node:net'

const MAX_BYTES = 3 * 1024 * 1024
const TIMEOUT_MS = 9000
const MAX_REDIRECTS = 4

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const raw = String(req.query?.url ?? '').trim()
  try {
    const yt = await fromYouTube(raw)
    if (yt) return res.status(200).json(yt)
    const html = await fetchPage(raw)
    const recipe = extractRecipe(html.text, html.url)
    res.status(200).json(recipe)
  } catch (e) {
    if (!e.expose) console.error('importar:', e)
    res.status(e.status ?? 502).json({ error: e.expose ? e.message : 'No pudimos abrir esa página. Revisa el link e intenta de nuevo.' })
  }
}

// ---------- YouTube (no trae datos de receta: título y miniatura vía oEmbed) ----------

async function fromYouTube(input) {
  let url
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`)
  } catch {
    return null
  }
  if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$/i.test(url.hostname)) return null
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url.toString())}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch(() => null)
  if (!r?.ok) throw fail('No pudimos abrir ese video. Revisa que sea público.', 502)
  const d = await r.json()
  return {
    found: false,
    title: decode(d.title),
    ingredients: [],
    steps: [],
    minutes: 0,
    imageUrl: d.thumbnail_url ?? '',
    category: '',
    description: d.author_name ? `Video de ${decode(d.author_name)} en YouTube.` : '',
    source: 'YouTube',
    url: url.toString(),
  }
}

// ---------- Descarga segura ----------

function fail(message, status = 400) {
  const e = new Error(message)
  e.status = status
  e.expose = true
  return e
}

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number)
    return (
      a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224
    )
  }
  const v = ip.toLowerCase()
  if (v.startsWith('::ffff:')) return isPrivateIp(v.slice(7))
  return v === '::' || v === '::1' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80') || v.startsWith('ff')
}

async function checkUrl(u) {
  let url
  try {
    url = new URL(u)
  } catch {
    throw fail('Ese link no es válido. Copia la dirección completa (https://...).')
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw fail('El link debe empezar con http:// o https://')
  if (url.username || url.password) throw fail('Ese link no es válido.')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const addrs = net.isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => [])
  if (!addrs.length) throw fail('No encontramos ese sitio. Revisa el link.')
  if (addrs.some((a) => isPrivateIp(a.address))) throw fail('Ese link no está permitido.')
  return url
}

async function fetchPage(input) {
  if (!input) throw fail('Pega el link de la receta.')
  let url = await checkUrl(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`)
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      const r = await fetch(url, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; RecipeBoxImporter/1.0)',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'es,en;q=0.8',
        },
      })
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
        url = await checkUrl(new URL(r.headers.get('location'), url).toString())
        continue
      }
      if (!r.ok) throw fail(r.status === 403 || r.status === 429 ? 'Ese sitio no permite importar recetas automáticamente. Prueba con otro link.' : 'Esa página no respondió bien. Prueba con otro link.', 502)
      const type = r.headers.get('content-type') ?? ''
      if (!/html|xml/i.test(type)) throw fail('Ese link no es una página web con una receta.')
      return { text: await readLimited(r), url: url.toString() }
    }
    throw fail('Esa página redirige demasiadas veces.', 502)
  } catch (e) {
    if (e.name === 'AbortError') throw fail('La página tardó demasiado en responder.', 504)
    throw e
  } finally {
    clearTimeout(timer)
  }
}

async function readLimited(r) {
  const reader = r.body.getReader()
  const chunks = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > MAX_BYTES) {
      reader.cancel()
      break
    }
    chunks.push(value)
  }
  return new TextDecoder('utf-8').decode(Buffer.concat(chunks.map((c) => Buffer.from(c))))
}

// ---------- Extracción ----------

const decode = (s) =>
  String(s ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/\s+/g, ' ')
    .trim()

function meta(html, name) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*>`, 'i')
  const tag = html.match(re)?.[0]
  return tag ? decode(tag.match(/content=["']([^"']*)["']/i)?.[1]) : ''
}

const isRecipe = (n) => n && typeof n === 'object' && [].concat(n['@type'] ?? []).some((t) => /recipe/i.test(String(t)))

function findRecipe(node, depth = 0) {
  if (!node || depth > 6) return null
  if (Array.isArray(node)) {
    for (const x of node) {
      const r = findRecipe(x, depth + 1)
      if (r) return r
    }
    return null
  }
  if (typeof node !== 'object') return null
  if (isRecipe(node)) return node
  for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement', 'item']) {
    const r = findRecipe(node[k], depth + 1)
    if (r) return r
  }
  return null
}

/** PT1H30M → 90 */
function isoMinutes(s) {
  const m = String(s ?? '').match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i)
  if (!m) return 0
  return (Number(m[1] ?? 0) * 24 + Number(m[2] ?? 0)) * 60 + Number(m[3] ?? 0)
}

/** Ancho aproximado de una imagen (por sus datos o por el nombre, ej. "foto-225x225.jpg"). */
function widthOf(img) {
  if (img && typeof img === 'object') return Number(img.width) || widthOf(img.url ?? img.contentUrl)
  const m = String(img ?? '').match(/-(\d{2,4})x\d{2,4}\.\w+(?:\?|$)/)
  return m ? Number(m[1]) : 10000 // sin tamaño en el nombre = imagen original
}

/** Elige la foto más grande (muchos sitios ponen primero una miniatura). */
function imageOf(img) {
  if (!img) return ''
  if (typeof img === 'string') return img
  if (Array.isArray(img)) {
    const best = [...img].sort((a, b) => widthOf(b) - widthOf(a))[0]
    return imageOf(best)
  }
  return img.url ?? img.contentUrl ?? ''
}

function stepsOf(ins) {
  const out = []
  const walk = (x) => {
    if (!x) return
    if (typeof x === 'string') {
      decode(x)
        .split(/\s*(?:\r?\n|(?<=\.)\s+(?=\d+[.)]\s))\s*/)
        .forEach((t) => t && out.push(t))
    } else if (Array.isArray(x)) x.forEach(walk)
    else if (x.itemListElement) walk(x.itemListElement)
    else if (x.text || x.name) out.push(decode(x.text || x.name))
  }
  walk(ins)
  return out.map((s) => s.replace(/^\d+[.)]\s*/, '')).filter(Boolean)
}

const firstText = (v) => decode(Array.isArray(v) ? v[0] : v)

export function extractRecipe(html, pageUrl) {
  const host = new URL(pageUrl).hostname.replace(/^www\./, '')
  let recipe = null
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      recipe = findRecipe(JSON.parse(m[1].trim()))
    } catch {
      /* JSON inválido: se ignora */
    }
    if (recipe) break
  }

  const absolute = (u) => {
    try {
      return u ? new URL(u, pageUrl).toString() : ''
    } catch {
      return ''
    }
  }

  if (recipe) {
    return {
      found: true,
      title: decode(recipe.name) || meta(html, 'og:title'),
      ingredients: [].concat(recipe.recipeIngredient ?? recipe.ingredients ?? []).map(decode).filter(Boolean),
      steps: stepsOf(recipe.recipeInstructions),
      minutes: isoMinutes(recipe.totalTime) || isoMinutes(recipe.cookTime) + isoMinutes(recipe.prepTime),
      // Si la foto de la receta es una miniatura, se usa la de portada de la página (og:image).
      imageUrl: absolute(
        widthOf(imageOf(recipe.image)) < 500 && meta(html, 'og:image') ? meta(html, 'og:image') : imageOf(recipe.image) || meta(html, 'og:image'),
      ),
      category: firstText(recipe.recipeCategory),
      description: decode(recipe.description),
      source: host,
      url: pageUrl,
    }
  }

  // Sin datos de receta (ej. YouTube, Instagram): lo básico para empezar.
  return {
    found: false,
    title: meta(html, 'og:title') || decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]),
    ingredients: [],
    steps: [],
    minutes: 0,
    imageUrl: absolute(meta(html, 'og:image')),
    category: '',
    description: meta(html, 'og:description') || meta(html, 'description'),
    source: host,
    url: pageUrl,
  }
}
