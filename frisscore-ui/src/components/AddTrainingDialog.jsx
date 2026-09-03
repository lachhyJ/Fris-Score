import { useEffect, useState } from 'react'
import { api } from '@/api/client'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader,
  DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

// Roles that may put a training session on a team's calendar. Mirrors the server-side
// check in EventsController/TrainingsController — this only gates the UI.
const ORGANISER_ROLES = ['Coach', 'Admin']

const EMPTY = { teamId: '', title: '', date: '', start: '', end: '', plan: '' }

export function AddTrainingDialog({ onCreated }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [teams, setTeams] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Teams this user actively coaches — loaded lazily when the dialog first opens.
  useEffect(() => {
    if (!open || teams.length > 0) return
    let cancelled = false
    async function loadTeams() {
      try {
        const [userTeams, allTeams] = await Promise.all([
          api.get(`/api/userteams`),
          api.get('/api/teams'),
        ])
        const names = new Map((allTeams ?? []).map(t => [t.id, t.name]))
        const mine = (userTeams ?? [])
          .filter(ut => ut.userId === user.id && ut.endDate == null && ORGANISER_ROLES.includes(ut.role))
          .map(ut => ({ value: ut.teamId.toString(), label: names.get(ut.teamId) ?? `Team ${ut.teamId}` }))
        if (cancelled) return
        setTeams(mine)
        if (mine.length === 1) setForm(f => ({ ...f, teamId: mine[0].value }))
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }
    loadTeams()
    return () => { cancelled = true }
  }, [open, teams.length, user.id])

  function set(field, value) {
    setForm(f => ({ ...f, [field]: value }))
  }

  function validate() {
    if (!form.teamId) return 'Pick a team.'
    if (!form.title.trim()) return 'Give the session a title.'
    if (!form.date || !form.start || !form.end) return 'Set a date, start and end time.'
    if (form.end <= form.start) return 'End time must be after the start time.'
    return ''
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const problem = validate()
    if (problem) { setError(problem); return }

    setSubmitting(true)
    setError('')
    try {
      // Table-per-type: the Event row carries the calendar data, the Training row the plan.
      const evt = await api.post('/api/events', {
        teamId: Number(form.teamId),
        startTime: `${form.date}T${form.start}:00`,
        endTime: `${form.date}T${form.end}:00`,
        title: form.title.trim(),
        type: 'Training',
      })
      await api.post('/api/trainings', {
        eventId: evt.id,
        plan: form.plan.trim() || null,
      })
      setForm(teams.length === 1 ? { ...EMPTY, teamId: teams[0].value } : EMPTY)
      setOpen(false)
      onCreated?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm">Add training</Button>} />
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add training session</DialogTitle>
            <DialogDescription>
              Schedule a session for your team. Players can mark attendance once it&apos;s created.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-4">
            {teams.length > 1 && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="team">Team</Label>
                <Select items={teams} value={form.teamId} onValueChange={v => set('teamId', v)}>
                  <SelectTrigger id="team">
                    <SelectValue placeholder="Select a team" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {teams.length === 1 && (
              <p className="text-sm text-muted-foreground">Team: {teams[0].label}</p>
            )}
            {teams.length === 0 && !error && (
              <p className="text-sm text-muted-foreground">Loading your teams…</p>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={form.title}
                onChange={e => set('title', e.target.value)}
                placeholder="Tuesday Training"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="date">Date</Label>
                <Input id="date" type="date" value={form.date} onChange={e => set('date', e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="start">Start</Label>
                <Input id="start" type="time" value={form.start} onChange={e => set('start', e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="end">End</Label>
                <Input id="end" type="time" value={form.end} onChange={e => set('end', e.target.value)} />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="plan">Training plan <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <textarea
                id="plan"
                rows={3}
                value={form.plan}
                onChange={e => set('plan', e.target.value)}
                placeholder="Cutting drills, then scrimmage"
                className="w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : 'Create session'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
