import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { recipesApi } from './recipes'

export function useRecipe(id) {
  const [recipe, setRecipe] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    recipesApi
      .get(id)
      .then((r) => alive && setRecipe(r))
      .catch((e) => alive && setError(e))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [id])

  const update = useCallback(
    async (patch) => {
      const next = await recipesApi.update(id, patch)
      setRecipe(next)
      return next
    },
    [id],
  )

  return { recipe, loading, error, update }
}

/** Preferencia "Manos libres", guardada en el dispositivo. */
const HANDS_KEY = 'recipebox:handsfree'
export function useHandsFree() {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(HANDS_KEY) !== '0'
    } catch {
      return true
    }
  })
  const set = (v) => {
    setOn(v)
    try {
      localStorage.setItem(HANDS_KEY, v ? '1' : '0')
    } catch {
      /* ignorar */
    }
  }
  return [on, set]
}

/** Marca que se llegó a una pantalla desde el detalle de la receta. */
export const FROM_DETAIL = { fromDetail: true }

/**
 * Marca que se abrió el detalle desde otra pantalla de la app, así "Volver" puede retroceder.
 * Sin esta marca (link directo, recarga o historial antiguo), "Volver" lleva a Inicio.
 */
export const FROM_APP = { fromApp: true }

/**
 * Vuelve al detalle de la receta sin dejar pantallas repetidas en el historial:
 * si se llegó desde el detalle, retrocede; si no (ej. "Cocinar de nuevo" en Inicio),
 * reemplaza la pantalla actual por el detalle.
 */
export function useBackToRecipe(id) {
  const navigate = useNavigate()
  const { state, key } = useLocation()
  return useCallback(() => {
    if (state?.fromDetail) navigate(-1)
    // Ej. "Cocinar de nuevo" en Inicio: el detalle reemplaza esta pantalla y "Volver" regresa a Inicio.
    else navigate(`/receta/${id}`, { replace: true, state: key !== 'default' ? FROM_APP : null })
  }, [navigate, state, key, id])
}
