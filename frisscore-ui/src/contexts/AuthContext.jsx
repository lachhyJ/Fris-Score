import { createContext, useContext, useState, useEffect } from 'react'
import { api } from '@/api/client'

const AuthContext = createContext(null)

// Decode JWT payload without verifying signature (client-side only)
function decodeToken(token) {
  try {
    const payload = token.split('.')[1]
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}

// The backend "roles" claim serialises as a bare string when the user holds a single
// role and as an array when they hold several — normalise to an array either way.
function normalizeRoles(claim) {
  return Array.isArray(claim) ? claim : claim ? [claim] : []
}

export function AuthProvider({ children }) {
  // user shape: { id, name, email, roles[] }
  // roles come from the JWT "roles" claim — the distinct roles the user holds on any
  // active team (see JwtService.GenerateTokenAsync). UI gating only, not authoritative.
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      const payload = decodeToken(token)
      if (payload && payload.exp * 1000 > Date.now()) {
        setUser({
          id: parseInt(payload.sub),
          email: payload.email,
          name: payload.name,
          roles: normalizeRoles(payload.roles),
        })
      } else {
        localStorage.removeItem('token')
      }
    }
    setLoading(false)
  }, [])

  async function login(email, password) {
    const data = await api.post('/api/auth/login', { email, password })
    localStorage.setItem('token', data.token)
    const payload = decodeToken(data.token)
    const u = {
      id: data.userId,
      email: data.email,
      name: data.name,
      roles: normalizeRoles(payload?.roles),
    }
    setUser(u)
    return u
  }

  function logout() {
    localStorage.removeItem('token')
    setUser(null)
  }

  function hasRole(role) {
    return user?.roles?.includes(role) ?? false
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
