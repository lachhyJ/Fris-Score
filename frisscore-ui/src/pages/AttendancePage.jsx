import { useEffect, useState } from 'react'
import { api } from '@/api/client'
import { useAuth } from '@/contexts/AuthContext'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

const STATUS_OPTIONS = ['Available', 'Unavailable', 'Maybe']

const STATUS_VARIANTS = {
  Available: 'default',
  Unavailable: 'destructive',
  Maybe: 'secondary',
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export function AttendancePage() {
  const { user } = useAuth()
  const [sessions, setSessions] = useState([])
  const [attendance, setAttendance] = useState({}) // { sessionId: status }
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const [events, a] = await Promise.all([
          api.get('/api/events'),
          api.get(`/api/attendances?userId=${user.id}`),
        ])
        setSessions((events ?? []).filter(e => e.type === 'Training'))
        const map = {}
        for (const entry of a ?? []) {
          map[entry.eventId] = entry.status
        }
        setAttendance(map)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user.id])

  async function markAttendance(eventId, status) {
    setSaving(prev => ({ ...prev, [eventId]: true }))
    try {
      await api.post('/api/attendances', {
        eventId, userId: user.id, status, markedByUser: true, markedByCoach: false,
      })
      setAttendance(prev => ({ ...prev, [eventId]: status }))
    } catch (err) {
      // TODO: surface error inline per row
      console.error(err)
    } finally {
      setSaving(prev => ({ ...prev, [eventId]: false }))
    }
  }

  if (loading) return <p className="text-muted-foreground">Loading…</p>
  if (error) return <p className="text-destructive">{error}</p>

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">My Attendance</h1>
      <Separator />
      {sessions.length === 0 && (
        <p className="text-muted-foreground">No upcoming training sessions.</p>
      )}
      <div className="flex flex-col gap-3">
        {sessions.map(session => {
          const current = attendance[session.id]
          return (
            <Card key={session.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{session.title || 'Training Session'}</CardTitle>
                <p className="text-sm text-muted-foreground">{formatDate(session.startTime)}</p>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 flex-wrap">
                  {STATUS_OPTIONS.map(status => (
                    <Button
                      key={status}
                      size="sm"
                      variant={current === status ? 'default' : 'outline'}
                      disabled={saving[session.id]}
                      onClick={() => markAttendance(session.id, status)}
                    >
                      {status}
                    </Button>
                  ))}
                  {current && (
                    <Badge variant={STATUS_VARIANTS[current]} className="ml-auto">
                      {current}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
