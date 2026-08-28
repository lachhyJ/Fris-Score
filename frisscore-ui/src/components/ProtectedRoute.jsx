import { Navigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

export function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth()

  if (loading) return null

  if (!user) return <Navigate to="/login" replace />

  if (requiredRole && !user.roles?.includes(requiredRole)) {
    return <Navigate to="/" replace />
  }

  return children
}
