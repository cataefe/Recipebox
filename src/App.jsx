import { Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import { isSupabaseEnabled } from './lib/supabase'
import { Screen, Spinner } from './components/ui'
import Inicio from './screens/Inicio'
import Explorar from './screens/Explorar'
import Compras from './screens/Compras'
import Recetario from './screens/Recetario'
import Grupo from './screens/Grupo'
import NuevaReceta from './screens/NuevaReceta'
import Detalle from './screens/Detalle'
import Cocina from './screens/Cocina'
import Listo from './screens/Listo'
import Login from './screens/Login'
import ElegirUsername from './screens/ElegirUsername'
import Perfil from './screens/Perfil'
import Asistente from './screens/Asistente'
import NotFound from './screens/NotFound'

export default function App() {
  const { session, profile, profileError, loading } = useAuth()

  if (loading)
    return (
      <Screen>
        <Spinner />
      </Screen>
    )

  // Con Supabase configurado, la app requiere sesión.
  if (isSupabaseEnabled && !session) return <Login />

  // Cada cuenta necesita un username (para los grupos). Si la tabla aún no existe, se sigue sin él.
  if (isSupabaseEnabled && profile === undefined && !profileError)
    return (
      <Screen>
        <Spinner />
      </Screen>
    )
  if (isSupabaseEnabled && profile === null) return <ElegirUsername />

  return (
    <Routes>
      {/* Pestañas */}
      <Route path="/" element={<Inicio />} />
      <Route path="/explorar" element={<Explorar />} />
      <Route path="/compras" element={<Compras />} />
      <Route path="/recetario" element={<Recetario />} />
      {/* Flujos sin barra de pestañas */}
      <Route path="/grupos/:id" element={<Grupo />} />
      <Route path="/asistente" element={<Asistente />} />
      {isSupabaseEnabled && <Route path="/perfil" element={<Perfil />} />}
      <Route path="/nueva" element={<NuevaReceta />} />
      <Route path="/receta/:id" element={<Detalle />} />
      <Route path="/receta/:id/editar" element={<NuevaReceta />} />
      <Route path="/receta/:id/cocinar" element={<Cocina />} />
      <Route path="/receta/:id/listo" element={<Listo />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
