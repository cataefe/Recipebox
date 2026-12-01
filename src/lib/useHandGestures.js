// Manos libres con la cámara: detecta cuando pasas la mano frente a la cámara frontal.
// Usa MediaPipe Hand Landmarker (corre en el navegador; el video no sale del dispositivo).
import { useEffect, useRef, useState } from 'react'

const VERSION = '0.10.14'
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

const WINDOW_MS = 700 // el movimiento debe hacerse en menos de este tiempo
const MIN_DX = 0.28 // fracción del ancho de la imagen que debe recorrer la mano
const COOLDOWN_MS = 1100 // pausa entre gestos para no saltar dos pasos
const RETURN_MS = 1800 // tras un gesto, se ignora el movimiento contrario (devolver la mano)
const FRAME_MS = 60 // ~16 detecciones por segundo

let landmarkerPromise = null

/** Crea el detector una sola vez (la descarga del modelo queda en caché). */
function getLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
      const files = await FilesetResolver.forVisionTasks(WASM)
      const opts = (delegate) => ({
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      })
      try {
        return await HandLandmarker.createFromOptions(files, opts('GPU'))
      } catch {
        return await HandLandmarker.createFromOptions(files, opts('CPU'))
      }
    })().catch((e) => {
      landmarkerPromise = null
      throw e
    })
  }
  return landmarkerPromise
}

/**
 * status: 'off' | 'loading' | 'ready' | 'denied' | 'unsupported' | 'error'
 * onNext / onPrev se llaman al pasar la mano hacia la izquierda / derecha (vista como en un espejo).
 */
export function useHandGestures({ enabled, onNext, onPrev }) {
  const videoRef = useRef(null)
  const [status, setStatus] = useState('off')
  const [handVisible, setHandVisible] = useState(false)
  const [lastGesture, setLastGesture] = useState(null) // { dir: 'next' | 'prev', at }
  const cb = useRef({ onNext, onPrev })
  cb.current = { onNext, onPrev }

  useEffect(() => {
    if (!enabled) {
      setStatus('off')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported')
      return
    }

    let stream = null
    let raf = 0
    let alive = true
    let lastFrame = 0
    let lastTrigger = 0
    let lastDir = null
    let visible = false
    let history = [] // { t, x }

    setStatus('loading')

    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
          audio: false,
        })
      } catch (e) {
        if (alive) setStatus(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'denied' : 'error')
        return
      }
      if (!alive) return stream.getTracks().forEach((t) => t.stop())

      const video = videoRef.current
      if (!video) return
      video.srcObject = stream
      await video.play().catch(() => {})

      let landmarker
      try {
        landmarker = await getLandmarker()
      } catch {
        if (alive) setStatus('error')
        return
      }
      if (!alive) return
      setStatus('ready')

      const loop = (now) => {
        if (!alive) return
        raf = requestAnimationFrame(loop)
        if (now - lastFrame < FRAME_MS || video.readyState < 2) return
        lastFrame = now

        let res
        try {
          res = landmarker.detectForVideo(video, now)
        } catch {
          return
        }
        const hand = res?.landmarks?.[0]
        if (!hand) {
          history = []
          if (visible) setHandVisible((visible = false))
          return
        }
        if (!visible) setHandVisible((visible = true))

        // Centro de la palma (promedio de muñeca y nudillos).
        const x = (hand[0].x + hand[5].x + hand[9].x + hand[17].x) / 4
        history.push({ t: now, x })
        history = history.filter((p) => now - p.t <= WINDOW_MS)
        if (now - lastTrigger < COOLDOWN_MS || history.length < 3) return

        const dx = x - history[0].x
        if (Math.abs(dx) < MIN_DX) return
        // La cámara frontal no viene en espejo: si la x de la imagen aumenta,
        // la persona movió la mano hacia SU izquierda → siguiente paso (como pasar una página).
        const dir = dx > 0 ? 'next' : 'prev'
        history = []
        // Devolver la mano a su lugar justo después de un gesto no cuenta como gesto contrario.
        if (lastDir && dir !== lastDir && now - lastTrigger < RETURN_MS) {
          lastTrigger = now - COOLDOWN_MS + 400
          return
        }
        lastTrigger = now
        lastDir = dir
        setLastGesture({ dir, at: Date.now() })
        if (dir === 'next') cb.current.onNext?.()
        else cb.current.onPrev?.()
      }
      raf = requestAnimationFrame(loop)
    })()

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
      if (videoRef.current) videoRef.current.srcObject = null
      setHandVisible(false)
    }
  }, [enabled])

  return { videoRef, status, handVisible, lastGesture }
}
