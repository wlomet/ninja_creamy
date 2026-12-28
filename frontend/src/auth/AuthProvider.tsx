import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getStoredToken, storeToken } from '../api/client'
import { authApi } from '../api/endpoints'
import type { RegisterPayload, User } from '../api/types'
import { AuthContext, type AuthContextValue } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(() => getStoredToken() !== null)

  useEffect(() => {
    if (!getStoredToken()) {
      return
    }
    authApi
      .me()
      .then(setUser)
      .catch(() => storeToken(null))
      .finally(() => setIsLoading(false))
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const token = await authApi.login(email, password)
    storeToken(token.access_token)
    setUser(await authApi.me())
  }, [])

  const register = useCallback(
    async (payload: RegisterPayload) => {
      await authApi.register(payload)
      await login(payload.email, payload.password)
    },
    [login],
  )

  const logout = useCallback(() => {
    storeToken(null)
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
