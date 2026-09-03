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

// Roles that may enter a team into a tournament and schedule its games. Mirrors the
// server-side checks in TournamentTeamsController/GamesController — this only gates the UI.
const ORGANISER_ROLES = ['TeamManager', 'Admin']

const NEW_TOURNAMENT = '__new__'

const EMPTY = {
  teamId: '', tournamentId: '', opponent: '', date: '', start: '', end: '',
  timeCap: '', scoreCap: '',
  newName: '', newLocation: '', newStart: '', newEnd: '',
}

export function AddGameDialog({ onCreated }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [teams, setTeams] = useState([])
  const [tournaments, setTournaments] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Teams this user actively manages, plus existing tournaments to pick from.
  useEffect(() => {
    if (!open) return
    let cancelled = false
    async function load() {
      try {
        const [userTeams, allTeams, allTournaments] = await Promise.all([
          api.get('/api/userteams'),
          api.get('/api/teams'),
          api.get('/api/tournaments'),
        ])
        if (cancelled) return
        const names = new Map((allTeams ?? []).map(t => [t.id, t.name]))
        const mine = (userTeams ?? [])
          .filter(ut => ut.userId === user.id && ut.endDate == null && ORGANISER_ROLES.includes(ut.role))
          .map(ut => ({ value: ut.teamId.toString(), label: names.get(ut.teamId) ?? `Team ${ut.teamId}` }))
        setTeams(mine)
        if (mine.length === 1) setForm(f => ({ ...f, teamId: mine[0].value }))
        setTournaments((allTournaments ?? []).map(t => ({ value: t.id.toString(), label: t.name })))
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }
    load()
    return () => { cancelled = true }
  }, [open, user.id])

  function set(field, value) {
    setForm(f => ({ ...f, [field]: value }))
  }

  const creatingTournament = form.tournamentId === NEW_TOURNAMENT

  function validate() {
    if (!form.teamId) return 'Pick a team.'
    if (!form.tournamentId) return 'Pick a tournament.'
    if (creatingTournament) {
      if (!form.newName.trim()) return 'Name the new tournament.'
      if (!form.newStart || !form.newEnd) return 'Set the tournament start and end dates.'
      if (form.newEnd < form.newStart) return 'Tournament end date must be on or after the start.'
    }
    if (!form.opponent.trim()) return 'Who are you playing?'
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
      const teamId = Number(form.teamId)

      // 1. Tournament — reuse an existing one or create it.
      let tournamentId
      if (creatingTournament) {
        const t = await api.post('/api/tournaments', {
          name: form.newName.trim(),
          location: form.newLocation.trim(),
          startDate: form.newStart,
          endDate: form.newEnd,
        })
        tournamentId = t.id
      } else {
        tournamentId = Number(form.tournamentId)
      }

      // 2. The team's entry in that tournament — games hang off TournamentTeam,
      //    not Tournament, so make sure the junction row exists.
      const links = await api.get('/api/tournamentteams')
      let link = (links ?? []).find(l => l.tournamentId === tournamentId && l.teamId === teamId)
      if (!link) {
        link = await api.post('/api/tournamentteams', { tournamentId, teamId })
      }

      // 3 + 4. Table-per-type: the Event carries the calendar data, the Game the rest.
      const evt = await api.post('/api/events', {
        teamId,
        startTime: `${form.date}T${form.start}:00`,
        endTime: `${form.date}T${form.end}:00`,
        title: `vs ${form.opponent.trim()}`,
        type: 'Game',
      })
      await api.post('/api/games', {
        eventId: evt.id,
        tournamentTeamId: link.id,
        opponent: form.opponent.trim(),
        timeCap: form.timeCap === '' ? null : Number(form.timeCap),
        scoreCap: form.scoreCap === '' ? null : Number(form.scoreCap),
      })

      setForm(teams.length === 1 ? { ...EMPTY, teamId: teams[0].value } : EMPTY)
      setOpen(false)
      onCreated?.()
    } catch (err) {
      setError(`${err.message} — some records may have been created; check the calendar before retrying.`)
    } finally {
      setSubmitting(false)
    }
  }

  const tournamentItems = [...tournaments, { value: NEW_TOURNAMENT, label: '+ New tournament…' }]

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline">Add game</Button>} />
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add tournament game</DialogTitle>
            <DialogDescription>
              Schedule a game for your team at a tournament.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-4 max-h-[60vh] overflow-y-auto">
            {teams.length > 1 && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="game-team">Team</Label>
                <Select items={teams} value={form.teamId} onValueChange={v => set('teamId', v)}>
                  <SelectTrigger id="game-team">
                    <SelectValue placeholder="Select a team" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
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
              <Label htmlFor="tournament">Tournament</Label>
              <Select items={tournamentItems} value={form.tournamentId} onValueChange={v => set('tournamentId', v)}>
                <SelectTrigger id="tournament">
                  <SelectValue placeholder="Select a tournament" />
                </SelectTrigger>
                <SelectContent>
                  {tournamentItems.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {creatingTournament && (
              <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="t-name">Tournament name</Label>
                  <Input id="t-name" value={form.newName} onChange={e => set('newName', e.target.value)} placeholder="Regionals" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="t-loc">Location</Label>
                  <Input id="t-loc" value={form.newLocation} onChange={e => set('newLocation', e.target.value)} placeholder="Melbourne" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="t-start">Starts</Label>
                    <Input id="t-start" type="date" value={form.newStart} onChange={e => set('newStart', e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="t-end">Ends</Label>
                    <Input id="t-end" type="date" value={form.newEnd} onChange={e => set('newEnd', e.target.value)} />
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="opponent">Opponent</Label>
              <Input id="opponent" value={form.opponent} onChange={e => set('opponent', e.target.value)} placeholder="Canberra Heat" />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="g-date">Date</Label>
                <Input id="g-date" type="date" value={form.date} onChange={e => set('date', e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="g-start">Start</Label>
                <Input id="g-start" type="time" value={form.start} onChange={e => set('start', e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="g-end">End</Label>
                <Input id="g-end" type="time" value={form.end} onChange={e => set('end', e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="timecap">Time cap <span className="text-muted-foreground font-normal">(mins, optional)</span></Label>
                <Input id="timecap" type="number" min="0" value={form.timeCap} onChange={e => set('timeCap', e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="scorecap">Score cap <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <Input id="scorecap" type="number" min="0" value={form.scoreCap} onChange={e => set('scoreCap', e.target.value)} />
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : 'Create game'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
