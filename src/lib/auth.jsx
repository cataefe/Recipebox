import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase, isSupabaseEnabled } from './supabase'
import { getMyProfile } from './profile'

const AuthContext = createContext({
  session: null,
  profile: null,
  loading: false,
  signOut: async () => {},
  setProfile: () => {},
})

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  // undefined = cargando, null = la cuenta aún no tiene username
  const [profile, setProfile] = useState(undefined)
  const [profileError, setProfileError] = useState('')
  const [loading, setLoading] = useState(isSupabaseEnabled)
  const userId = session?.user?.id

  useEffect(() => {
    if (!isSupabaseEnabled) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const loadProfile = useCallback(() => {
    if (!userId) return
    setProfile(undefined)
    setProfileError('')
    getMyProfile(userId)
      .then(setProfile)
      .catch((e) => setProfileError(e.message))
  }, [userId])

  useEffect(() => {
    if (userId) loadProfile()
    else setProfile(undefined)
  }, [userId, loadProfile])

  const signOut = async () => {
    if (isSupabaseEnabled) await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ session, profile, profileError, loading, signOut, setProfile, retryProfile: loadProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
