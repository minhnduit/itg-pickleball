import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useT } from '../../lib/i18n'
import { useToast } from '../../components/Toast'
import { shuffleRound1, swapTeam, type R1 } from '../../lib/bracket'
import { displayLabel, teamName } from '../../lib/display'
import type { Match, Stage, Team } from '../../lib/types'

// Manual / random re-pairing of round-1 teams while nothing in the stage has started.
export function DrawPanel({ stage, matches, teams, stages, reload }: {
  stage: Stage; matches: Match[]; teams: Team[]; stages: Stage[]; reload: () => void | Promise<unknown>
}) {
  const t = useT()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const mine = matches.filter(m => m.stage_id === stage.id)
  const r1 = mine.filter(m => m.round === 1).sort((a, b) => a.position - b.position)
  if (!r1.length || !r1.every(m => m.team_a_id && m.team_b_id) || !mine.every(m => m.status === 'scheduled' || m.status === 'called')) return null
  const cur: R1[] = r1.map(m => ({ id: m.id, slotA: m.slot_a, slotB: m.slot_b, teamA: m.team_a_id, teamB: m.team_b_id }))
  const ids = cur.flatMap(m => [m.teamA!, m.teamB!])

  const write = async (next: R1[]) => {
    setBusy(true)
    const done: R1[] = []
    const put = async (n: R1) => {
      const { data, error } = await supabase.from('matches')
        .update({ team_a_id: n.teamA, team_b_id: n.teamB, slot_a: n.slotA, slot_b: n.slotB })
        .eq('id', n.id).in('status', ['scheduled', 'called']).select('id')
      return error?.message ?? (data?.length ? null : t('errStarted'))
    }
    try {
      for (const n of next) {
        const o = cur.find(c => c.id === n.id)!
        if (o.teamA === n.teamA && o.teamB === n.teamB) continue
        const err = await put(n)
        if (err) {
          for (const d of done) await put(cur.find(c => c.id === d.id)!) // best-effort rollback
          await reload()
          return toast.error(err)
        }
        done.push(n)
      }
      await reload()
      toast.info(t('msgDrawDone'))
    } finally { setBusy(false) }
  }
  const sel = (m: R1, side: 'A' | 'B') => (
    <select className="input" disabled={busy} value={(side === 'A' ? m.teamA : m.teamB) ?? ''} onChange={e => write(swapTeam(cur, m.id, side, e.target.value))}>
      {ids.map(id => <option key={id} value={id}>{teamName(teams, id)}</option>)}
    </select>
  )
  return (
    <div className="card mt-3 space-y-2 p-3 text-sm">
      <div className="flex items-center justify-between">
        <b>{t('drawTitle')}</b>
        {stage.config.draw && <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => write(shuffleRound1(cur))}>{t('drawRandom')}</button>}
      </div>
      {cur.map((m, i) => (
        <div key={m.id} className="flex flex-wrap items-center gap-2">
          <span className="w-16 font-semibold">{displayLabel(r1[i], stages)}</span>
          {sel(m, 'A')}<span>{t('vs')}</span>{sel(m, 'B')}
        </div>
      ))}
    </div>
  )
}
