import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { scorePath } from '../../lib/paths'
import { supabase } from '../../lib/supabase'
import { orgConfirm, orgSetScore } from '../../lib/api'
import { displayLabel, teamName, teamShort } from '../../lib/display'
import { useT } from '../../lib/i18n'
import type { TabProps } from '../../lib/useTournamentData'
import type { Court, Match } from '../../lib/types'
import { queueUpdates, type QueueMove } from '../../lib/queue'
import { useToast } from '../../components/Toast'
import { Avatar } from '../../components/Avatar'
import { StatusPill } from '../../components/StatusPill'

export default function CourtsBoard({ tid, data, reload }: TabProps) {
  const t = useT()
  const toast = useToast()
  const nav = useNavigate()
  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [override, setOverride] = useState<{ courtId: string; matchId: number; a: string; b: string; reason: string } | null>(null)
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])

  const ready = (m: Match) => m.status === 'scheduled' && !!m.team_a_id && !!m.team_b_id
  const unassigned = data.matches.filter(m => ready(m) && m.court_id === null)

  const patch = async (id: number, p: { court_id?: string | null; status?: 'called' | 'scheduled' }, only?: 'called' | 'scheduled') => {
    let q = supabase.from('matches').update(p).eq('id', id)
    if (only) q = q.eq('status', only)
    const { error } = await q
    if (error) toast.error(error.message); else reload()
  }

  const move = async (id: number, mv: QueueMove) => {
    setBusy(true)
    try {
      for (const u of queueUpdates(data.matches, id, mv)) {
        const { error } = await supabase.from('matches').update({ queue_order: u.queue_order }).eq('id', u.id).eq('status', 'scheduled')
        if (error) throw new Error(error.message)
      }
    } catch (e) { toast.error((e as Error).message) }
    await reload(); setBusy(false)
  }
  const act = async (fn: () => Promise<unknown> | void) => { setBusy(true); try { await fn() } finally { setBusy(false) } }

  const callNext = (c: Court, busy: boolean, next?: Match) => {
    if (busy) return
    if (next) return patch(next.id, { status: 'called' })
    const pick = unassigned[0]
    if (pick) patch(pick.id, { court_id: c.id, status: 'called' })
  }

  const confirm = async (id: number) => {
    try { await orgConfirm(id); reload() } catch (e) { toast.error((e as Error).message) }
  }

  const submitOverride = async (ov: NonNullable<typeof override>) => {
    try {
      await orgSetScore(ov.matchId, Number(ov.a), Number(ov.b), ov.reason)
      setOverride(null); reload()
    } catch (e) { toast.error((e as Error).message) }
  }

  const mmss = (iso: string | null) => {
    if (!iso) return ''
    const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000))
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {data.courts.map(c => {
        const onCourt = data.matches.filter(m => m.court_id === c.id)
        const live = onCourt.find(m => m.status === 'live')
        const active = live ?? onCourt.find(m => m.status === 'called')
        // unconfirmed finished match stays visible (court is free meanwhile)
        const cur = active ?? onCourt.filter(m => m.status === 'finished').sort((a, b) => (b.finished_at ?? '').localeCompare(a.finished_at ?? ''))[0]
        const queue = onCourt.filter(m => m.status === 'scheduled')
        const next = queue.find(ready)
        const lastFinish = Math.max(0, ...onCourt.filter(m => m.finished_at).map(m => new Date(m.finished_at!).getTime()))
        const idle = !active && (lastFinish === 0 || now - lastFinish > 120000)
        const idleMin = lastFinish ? Math.floor((now - lastFinish) / 60000) : 0
        const ov = override?.courtId === c.id && override.matchId === cur?.id ? override : null
        const row = (m: Match, side: 'A' | 'B') => {
          const tid = side === 'A' ? m.team_a_id : m.team_b_id
          const name = teamName(data.teams, tid)
          return (
            <div className="flex items-center gap-3">
              <Avatar name={teamShort(data.teams, tid)} size="md" />
              <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
              {live && m.serving_team === side && <span className="h-2.5 w-2.5 rounded-full bg-gold ring-1 ring-gold-600" title={t('serving')} />}
              <span className="font-score text-4xl font-bold leading-none tnum">{side === 'A' ? m.score_a : m.score_b}</span>
            </div>
          )
        }
        return (
          <div key={c.id} className={`card p-4 ${idle ? '!border-2 !border-gold' : ''}`}>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-lg font-bold">{c.name}</span>
              {cur ? <StatusPill status={cur.status} /> : idle && <span className="pill bg-gold text-ink-900">{idleMin < 1 ? t('idle') : t('idleFor', { min: idleMin })}</span>}
            </div>
            {cur ? (
              <div className="mb-3 space-y-2">
                {row(cur, 'A')}{row(cur, 'B')}
                <div className="flex items-center gap-2 text-xs text-ink-500">
                  <span className="chip">{displayLabel(cur, data.stages)}</span>
                  {live && <span>{t('server')} #{cur.server_number}</span>}
                  {live && <span className="ml-auto font-semibold tnum text-ink-900">{mmss(cur.started_at)}</span>}
                </div>
              </div>
            ) : <div className="muted mb-3 text-sm">{t('noCurrent')}</div>}
            {cur?.status === 'called' && (
              <button className="btn btn-secondary btn-sm mb-3" disabled={busy} onClick={() => act(() => patch(cur.id, { status: 'scheduled' }, 'called'))}>{t('uncall')}</button>
            )}
            <div className="mb-3 rounded-md bg-ink-50 p-3 text-sm">
              <div className="label mb-1">{t('courtQueue')}</div>
              {queue.length === 0 ? '—' : (
                <>
                <ul className="space-y-2">
                  {(expanded.has(c.id) ? queue : queue.slice(0, 3)).map(m => (
                    <li key={m.id} className={`rounded-md bg-white p-2 ring-1 ring-ink-100 ${m.id === next?.id ? 'font-semibold' : ''}`}>
                      <div className="flex items-start gap-2">
                        <span className="chip shrink-0">{displayLabel(m, data.stages)}</span>
                        <div className="min-w-0 flex-1 leading-snug">
                          <div className="break-words">{teamName(data.teams, m.team_a_id)}</div>
                          <div className="break-words"><span className="text-xs text-ink-400">{t('vs')}</span> {teamName(data.teams, m.team_b_id)}</div>
                        </div>
                      </div>
                      <div className="mt-1 flex justify-end gap-0.5">
                        <button className="btn btn-ghost btn-sm !px-2" disabled={busy} title={t('moveUp')} aria-label={t('moveUp')} onClick={() => move(m.id, 'up')}>↑</button>
                        <button className="btn btn-ghost btn-sm !px-2" disabled={busy} title={t('moveDown')} aria-label={t('moveDown')} onClick={() => move(m.id, 'down')}>↓</button>
                        <button className="btn btn-ghost btn-sm !px-2" disabled={busy} title={t('playNext')} aria-label={t('playNext')} onClick={() => move(m.id, 'front')}>⤒</button>
                        <button className="btn btn-ghost btn-sm !px-2" disabled={busy} title={t('delay')} aria-label={t('delay')} onClick={() => move(m.id, 'back')}>⤓</button>
                        <button className="btn btn-ghost btn-sm !px-2" disabled={busy} title={t('unassign')} aria-label={t('unassign')} onClick={() => act(() => patch(m.id, { court_id: null }, 'scheduled'))}>✕</button>
                      </div>
                    </li>
                  ))}
                </ul>
                {queue.length > 3 && (
                  <button className="btn btn-ghost btn-sm mt-2 w-full" onClick={() => setExpanded(s => { const n = new Set(s); if (!n.delete(c.id)) n.add(c.id); return n })}>
                    {expanded.has(c.id) ? t('showLess') : t('showMore', { n: queue.length - 3 })}
                  </button>
                )}
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button className="btn btn-primary btn-sm" disabled={!!active || (!next && !unassigned.length)}
                onClick={() => callNext(c, !!active, next)}>{t('callNext')}</button>
              <select className="input !h-8 min-w-0 flex-1 basis-40 text-xs" value="" onChange={e => e.target.value && patch(Number(e.target.value), { court_id: c.id })}>
                <option value="">{t('assignMatch')}</option>
                {unassigned.map(m => (
                  <option key={m.id} value={m.id}>{displayLabel(m, data.stages)} {teamName(data.teams, m.team_a_id)} – {teamName(data.teams, m.team_b_id)}</option>
                ))}
              </select>
              {active && <button className="btn btn-secondary btn-sm" onClick={() => nav(scorePath(data.tournament ?? { id: tid, slug: null }, cur.id))}>{t('takeOver')}</button>}
              {cur?.status === 'finished' && <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => act(() => confirm(cur.id))}>{t('confirm')}</button>}
              {cur && <button className="btn btn-ghost btn-sm" onClick={() => setOverride(ov ? null : { courtId: c.id, matchId: cur.id, a: String(cur.score_a), b: String(cur.score_b), reason: '' })}>{t('override')}</button>}
            </div>
            {ov && cur && (
              <div className="mt-3 flex flex-wrap gap-2">
                <input className="input !h-8 !w-16" type="number" min={0} value={ov.a} onChange={e => setOverride({ ...ov, a: e.target.value })} />
                <input className="input !h-8 !w-16" type="number" min={0} value={ov.b} onChange={e => setOverride({ ...ov, b: e.target.value })} />
                <input className="input !h-8 min-w-0 flex-1" placeholder={t('reason')} value={ov.reason} onChange={e => setOverride({ ...ov, reason: e.target.value })} />
                <button className="btn btn-primary btn-sm" onClick={() => submitOverride(ov)}>{t('save')}</button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
