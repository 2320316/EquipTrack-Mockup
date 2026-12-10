import { createContext, useContext, useEffect, useState } from 'react'
import { store } from './store/index.js'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    store.auth.current().then((u) => { setUser(u); setLoading(false) }).catch(() => setLoading(false))
    return store.auth.onChange(setUser)
  }, [])

  const value = {
    user, loading, isDemo: store.auth.isDemo,
    login: store.auth.login, signUp: store.auth.signUp, logout: store.auth.logout,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
