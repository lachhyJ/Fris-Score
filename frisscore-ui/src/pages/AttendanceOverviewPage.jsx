import { useCallback, useEffect, useState } from 'react'
import { api } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const STATUS_OPTIONS = ['Available', 'Unavailable', 'Maybe']

const STATUS_VARIANTS = {
  Available: 'default',
  Unavailable: 'destructive',
  Maybe: 'secondary',
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export function AttendanceOverviewPage() {
  const [sessions, setSessions] = useState([])
  const [selectedSession, setSelectedSession] = useState(null)
  const [roster, setRoster] = useState([])          // [{ userId, name, status, markedByCoach }]
  const [loading, setLoading] = useState(true)
  const [rosterLoading, setRosterLoading] = useState(false)
  const [saving, setSaving] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadSessions() {
      try {
        const events = await api.get('/api/events')
        const data = (events ?? []).filter(e => e.type === 'Training')
        setSessions(data)
        if (data.length > 0) setSelectedSession(data[0].id.toString())
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    loadSessions()
  }, [])

  const session = sessions.find(s => s.id.toString() === selectedSession)

  // The roster is every active member of the session's team, not just the players
  // who responded — a coach needs to see and fill in the silent ones.
  const loadRoster = useCallback(async () => {
    const current = sessions.find(s => s.id.toString() === selectedSession)
    if (!selectedSession || current == null) return
    const teamId = current.teamId

    setRosterLoading(true)
    try {
      const [memberships, users, attendances] = await Promise.all([
        api.get('/api/userteams'),
        api.get('/api/users'),
        api.get(`/api/attendances?eventId=${selectedSession}`),
      ])
      const names = new Map((users ?? []).map(u => [u.id, u.name]))
      const byUser = new Map((attendances ?? []).map(a => [a.userId, a]))
      const rows = (memberships ?? [])
        .filter(ut => ut.teamId === teamId && ut.endDate == null)
        .map(ut => ({
          userId: ut.userId,
          name: names.get(ut.userId) ?? `User ${ut.userId}`,
          role: ut.role,
          status: byUser.get(ut.userId)?.status ?? null,
          markedByCoach: byUser.get(ut.userId)?.markedByCoach ?? false,
        }))
        .sort((a, b) => a.name.localeCompare(b.name))
      setRoster(rows)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setRosterLoading(false)
    }
  }, [sessions, selectedSession])

  useEffect(() => { loadRoster() }, [loadRoster])

  async function setStatus(userId, status) {
    setSaving(prev => ({ ...prev, [userId]: true }))
    try {
      await api.post('/api/attendances', {
        eventId: Number(selectedSession),
        userId,
        status,
        markedByUser: false,
        markedByCoach: true,
      })
      await loadRoster()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(prev => ({ ...prev, [userId]: false }))
    }
  }

  if (loading) return <p className="text-muted-foreground">Loading…</p>

  const sessionItems = sessions.map(s => ({
    value: s.id.toString(),
    label: `${s.title || 'Training'} — ${formatDate(s.startTime)}`,
  }))

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Attendance Overview</h1>
      <Separator />

      {error && <p className="text-destructive text-sm">{error}</p>}

      {sessions.length === 0 ? (
        <p className="text-muted-foreground">No training sessions yet.</p>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">Session</span>
            <Select items={sessionItems} value={selectedSession} onValueChange={setSelectedSession}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Select a session" />
              </SelectTrigger>
              <SelectContent>
                {sessionItems.map(item => (
                  <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {session?.title || 'Training Session'}
                {session && (
                  <span className="text-muted-foreground font-normal ml-2">
                    {formatDate(session.startTime)}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {rosterLoading ? (
                <p className="text-muted-foreground text-sm">Loading…</p>
              ) : roster.length === 0 ? (
                <p className="text-muted-foreground text-sm">No players on this team yet.</p>
              ) : (
                <div className="flex flex-col">
                  {roster.map(r => (
                    <div
                      key={r.userId}
                      className="flex flex-col gap-2 border-b border-border py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="font-medium">{r.name}</span>
                        {r.status ? (
                          <>
                            <Badge variant={STATUS_VARIANTS[r.status] ?? 'secondary'}>
                              {r.status}
                            </Badge>
                            {r.markedByCoach && (
                              <span className="text-xs text-muted-foreground">set by coach</span>
                            )}
                          </>
                        ) : (
                          <span className="text-sm text-muted-foreground">No response</span>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                        {STATUS_OPTIONS.map(status => (
                          <Button
                            key={status}
                            size="sm"
                            variant={r.status === status ? 'default' : 'outline'}
                            disabled={saving[r.userId]}
                            onClick={() => setStatus(r.userId, status)}
                          >
                            {status}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
