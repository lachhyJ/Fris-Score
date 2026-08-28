import { useEffect, useState } from 'react'
import { api } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

const EVENT_TYPE_LABELS = {
  Training: 'Training',
  TournamentGame: 'Game',
}

const EVENT_TYPE_VARIANTS = {
  Training: 'secondary',
  TournamentGame: 'default',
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
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        // TODO: replace with actual events endpoint when built
        const [training, games] = await Promise.all([
          api.get('/api/trainingsessions'),
          api.get('/api/tournamentgames'),
        ])
        const combined = [
          ...(training ?? []).map(t => ({ ...t, _type: 'Training' })),
          ...(games ?? []).map(g => ({ ...g, _type: 'TournamentGame' })),
        ].sort((a, b) => new Date(a.date ?? a.startTime) - new Date(b.date ?? b.startTime))
        setEvents(combined)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <p className="text-muted-foreground">Loading…</p>
  if (error) return <p className="text-destructive">{error}</p>

  if (events.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <p className="text-lg font-medium">No upcoming events</p>
        <p className="text-sm mt-1">Check back later or ask your coach to add sessions.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
      <Separator />
      <div className="flex flex-col gap-3">
        {events.map(event => (
          <Card key={`${event._type}-${event.id}`}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">
                  {event._type === 'Training' ? (event.title ?? 'Training Session') : (event.opponent ?? 'Tournament Game')}
                </CardTitle>
                <Badge variant={EVENT_TYPE_VARIANTS[event._type]}>
                  {EVENT_TYPE_LABELS[event._type]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground flex gap-4">
              <span>{formatDate(event.date ?? event.startTime)}</span>
              <span>{formatTime(event.date ?? event.startTime)}</span>
              {event.location && <span>📍 {event.location}</span>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
