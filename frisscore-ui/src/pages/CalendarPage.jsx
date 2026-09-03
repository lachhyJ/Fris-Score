import { useCallback, useEffect, useState } from 'react'
import { api } from '@/api/client'
import { useAuth } from '@/contexts/AuthContext'
import { AddTrainingDialog } from '@/components/AddTrainingDialog'
import { AddGameDialog } from '@/components/AddGameDialog'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

const EVENT_TYPE_LABELS = {
  Training: 'Training',
  Game: 'Game',
}

const EVENT_TYPE_VARIANTS = {
  Training: 'secondary',
  Game: 'default',
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('en-AU', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function CalendarPage() {
  const { hasRole } = useAuth()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const [events, games] = await Promise.all([
        api.get('/api/events'),
        api.get('/api/games'),
      ])
      const gamesByEvent = new Map((games ?? []).map(g => [g.eventId, g]))
      const combined = (events ?? [])
        .map(e => ({
          ...e,
          _type: e.type === 'Game' ? 'Game' : 'Training',
          opponent: gamesByEvent.get(e.id)?.opponent,
        }))
        .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
      setEvents(combined)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const canAddTraining = hasRole('Coach') || hasRole('Admin')
  const canAddGame = hasRole('TeamManager') || hasRole('Admin')

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
        <div className="flex items-center gap-2">
          {canAddGame && <AddGameDialog onCreated={load} />}
          {canAddTraining && <AddTrainingDialog onCreated={load} />}
        </div>
      </div>
      <Separator />

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : error ? (
        <p className="text-destructive">{error}</p>
      ) : events.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg font-medium">No upcoming events</p>
          <p className="text-sm mt-1">
            {canAddTraining || canAddGame
              ? 'Add a session or game to get started.'
              : 'Check back later or ask your coach to add sessions.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {events.map(event => (
            <Card key={`${event._type}-${event.id}`}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    {event._type === 'Game'
                      ? (event.opponent ? `vs ${event.opponent}` : (event.title || 'Game'))
                      : (event.title || 'Training Session')}
                  </CardTitle>
                  <Badge variant={EVENT_TYPE_VARIANTS[event._type]}>
                    {EVENT_TYPE_LABELS[event._type]}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground flex gap-4">
                <span>{formatDate(event.startTime)}</span>
                <span>{formatTime(event.startTime)}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
