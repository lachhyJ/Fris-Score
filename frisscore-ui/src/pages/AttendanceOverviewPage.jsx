import { useEffect, useState } from 'react'
import { api } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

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
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [recordsLoading, setRecordsLoading] = useState(false)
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

  useEffect(() => {
    if (!selectedSession) return
    setRecordsLoading(true)
    api.get(`/api/attendances?eventId=${selectedSession}`)
      .then(data => setRecords(data ?? []))
      .catch(err => setError(err.message))
      .finally(() => setRecordsLoading(false))
  }, [selectedSession])

  if (loading) return <p className="text-muted-foreground">Loading…</p>
  if (error) return <p className="text-destructive">{error}</p>

  const currentSession = sessions.find(s => s.id.toString() === selectedSession)
  // Base UI's <Select.Value> renders the raw value unless Select.Root gets `items`.
  const sessionItems = sessions.map(s => ({
    value: s.id.toString(),
    label: `${s.title || 'Training'} — ${formatDate(s.startTime)}`,
  }))

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Attendance Overview</h1>
      <Separator />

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
                {currentSession?.title || 'Training Session'}
                {currentSession && (
                  <span className="text-muted-foreground font-normal ml-2">
                    {formatDate(currentSession.startTime)}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recordsLoading ? (
                <p className="text-muted-foreground text-sm">Loading…</p>
              ) : records.length === 0 ? (
                <p className="text-muted-foreground text-sm">No responses yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Player</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map(r => (
                      <TableRow key={r.userId}>
                        <TableCell>{r.userName ?? r.userEmail ?? `User ${r.userId}`}</TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANTS[r.status] ?? 'secondary'}>
                            {r.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
