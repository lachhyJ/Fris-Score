import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 sm:gap-6 min-w-0">
            <Link to="/" className="font-semibold text-lg tracking-tight">
              FrisScore
            </Link>
            <nav className="flex items-center gap-3 sm:gap-4 text-sm">
              <Link to="/calendar" className="text-muted-foreground hover:text-foreground transition-colors">
                Calendar
              </Link>
              <Link to="/attendance" className="text-muted-foreground hover:text-foreground transition-colors">
                Attendance
              </Link>
              {(user?.roles?.includes('Coach') || user?.roles?.includes('Admin')) && (
                <Link to="/attendance/overview" className="text-muted-foreground hover:text-foreground transition-colors">
                  Overview
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {user && (
              <>
                <span className="hidden md:inline text-sm text-muted-foreground truncate max-w-[16ch]">{user.email}</span>
                {user.roles?.map(r => (
                  <Badge key={r} variant="secondary" className="hidden sm:inline-flex text-xs">{r}</Badge>
                ))}
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  Sign out
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}
