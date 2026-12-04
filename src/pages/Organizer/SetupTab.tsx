import { useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '../../components/Avatar'
import { SlugField } from '../../components/SlugField'
import { absUrl, adminPath, isValidSlug, pubPath, slugify, tvPath } from '../../lib/paths'
import { supabase } from '../../lib/supabase'
import { useT } from '../../lib/i18n'
import { useToast } from '../../components/Toast'
import type { TabProps } from '../../lib/useTournamentData'
import type { Stage, StageConfig } from '../../lib/types'
import { groupName, scheduleGroups, shuffle, snakeDistribute } from '../../lib/roundRobin'
import { parseTeamsTsv } from '../../lib/teamsTsv'
import { codeUpdates } from '../../lib/teamCodes'
import { computeGroupStandings } from '../../lib/standings'
import { buildKnockout, buildFromPairs, FINAL_RULES } from '../../lib/bracket'
import { insertBracket } from '../../lib/bracketDb'

const inp = 'input'
const btn = 'btn btn-secondary btn-sm'
const primary = 'btn btn-primary btn-sm'
const danger = 'btn btn-danger btn-sm'
const Section = ({ step, title, desc, children }: { step: number; title: string; desc: string; children: ReactNode }) => (
  <section className="card mb-5">
    <div className="flex items-start gap-3 border-b border-ink-100 px-5 py-4">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-900 text-xs font-bold text-white">{step}</span>
      <div><h2 className="section-title">{title}</h2><p className="muted text-sm">{desc}</p></div>
    </div>
    <div className="p-5">{children}</div>
  </section>
)

// Runs a DB action, throwing on supabase error; toasts verbatim message and reloads.
function useDb({ reload }: TabProps) {
  const toast = useToast()
  const check = <T extends { error: { message: string } | null }>(r: T): T => {
    if (r.error) throw new Error(r.error.message)
    return r
  }
  const run = async (fn: () => PromiseLike<unknown>, ok?: string) => {
    try { await fn(); await reload(); if (ok) toast.info(ok); return true } catch (e) { toast.error((e as Error).message); return false }
  }
  return { run, check, toast }
}

// Renumbers team codes from FRESH DB data; `lastId` (a just-moved team) is placed after the others.
async function applyCodes(tid: string, stageId: string, lastId?: string) {
  const q = await Promise.all([
    supabase.from('teams').select('id,name,group_id').eq('tournament_id', tid).order('name'),
    supabase.from('groups').select('id,name').eq('stage_id', stageId),
  ])
  for (const r of q) if (r.error) throw new Error(r.error.message)
  const teams = (q[0].data ?? []) as { id: string; name: string; group_id: string | null }[]
  const ordered = [...teams.filter(x => x.id !== lastId), ...teams.filter(x => x.id === lastId)]
  for (const u of codeUpdates(ordered, (q[1].data ?? []) as { id: string; name: string }[])) {
    const r = await supabase.from('teams').update({ name: u.name }).eq('id', u.id)
    if (r.error) throw new Error(r.error.message)
  }
}

type MoveFn = (teamId: string, gid: string) => void
type GroupOps = { move: MoveFn; remove: (teamId: string) => void }

function TournamentSection(p: TabProps) {
  const t = useT()
  const nav = useNavigate()
  const { slug: urlKey } = useParams()
  const { run, check, toast } = useDb(p)
  const tour = p.data.tournament
  const [name, setName] = useState(tour?.name ?? '')
  const [date, setDate] = useState(tour?.event_date ?? '')
  const [slug, setSlug] = useState(tour?.slug ?? slugify(tour?.name ?? ''))
  const tk = { id: p.tid, slug: tour?.slug ?? null }
  const publicUrl = absUrl(pubPath(tk))
  const save = async () => {
    if (slug && !isValidSlug(slug)) return toast.error(t('slugInvalid'))
    const ok = await run(async () => check(await supabase.from('tournaments')
      .update({ name, event_date: date || null, slug: slug || null }).eq('id', p.tid)), t('saved'))
    if (ok && (slug || p.tid) !== urlKey) nav(adminPath({ id: p.tid, slug: slug || null }), { replace: true })
  }
  return (
    <Section step={1} title={t('tournament')} desc={t('setupTournamentDesc')}>
      <div className="flex flex-wrap gap-2">
        <input className={`${inp} min-w-0 flex-1`} value={name} onChange={e => setName(e.target.value)} />
        <input className={`${inp} !w-auto`} type="date" value={date} onChange={e => setDate(e.target.value)} />
        <button className={primary} onClick={save}>{t('save')}</button>
      </div>
      <div className="mt-4 space-y-2">
        <SlugField value={slug} onChange={setSlug} />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="muted break-all">{publicUrl}</span>
          <button className={btn} onClick={() => navigator.clipboard.writeText(publicUrl).then(() => toast.info(t('copied')))}>{t('copy')}</button>
        </div>
        <div className="muted text-xs">{t('urlHints', { tv: absUrl(tvPath(tk)), court: absUrl(`${pubPath(tk)}/${t('courtUrlExample')}`) })}</div>
      </div>
    </Section>
  )
}

function CourtsSection(p: TabProps) {
  const t = useT()
  const { run, check } = useDb(p)
  const [name, setName] = useState('')
  const courts = p.data.courts
  const move = (i: number, d: -1 | 1) => run(async () => {
    const order = [...courts]
    ;[order[i], order[i + d]] = [order[i + d], order[i]]
    for (const [idx, c] of order.entries()) {
      if (c.sort !== idx) check(await supabase.from('courts').update({ sort: idx }).eq('id', c.id))
    }
  })
  return (
    <Section step={2} title={t('courts')} desc={t('setupCourtsDesc')}>
      {courts.map((c, i) => (
        <div key={c.id} className="mb-1 flex gap-2">
          <input className={inp} defaultValue={c.name}
            onBlur={e => e.target.value !== c.name && run(async () => check(await supabase.from('courts').update({ name: e.target.value }).eq('id', c.id)))} />
          <button className={btn} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
          <button className={btn} disabled={i === courts.length - 1} onClick={() => move(i, 1)}>↓</button>
          <button className={danger} onClick={() => window.confirm(t('confirmDelete')) && run(async () => check(await supabase.from('courts').delete().eq('id', c.id)))}>{t('delete')}</button>
        </div>
      ))}
      <form className="mt-2 flex gap-2" onSubmit={e => {
        e.preventDefault()
        run(async () => check(await supabase.from('courts').insert({ tournament_id: p.tid, name, sort: courts.length }))).then(ok => ok && setName(''))
      }}>
        <input className={inp} required placeholder={t('courtName')} value={name} onChange={e => setName(e.target.value)} />
        <button className={primary}>{t('add')}</button>
      </form>
    </Section>
  )
}

function TeamsSection(p: TabProps & { moveRef: MutableRefObject<GroupOps | null> }) {
  const t = useT()
  const { run, check, toast } = useDb(p)
  const [f, setF] = useState({ player1: '', player2: '', seed: '' })
  const [edit, setEdit] = useState<{ id: string; player1: string; player2: string; seed: string } | null>(null)
  const [paste, setPaste] = useState('')
  const parsed = paste.trim() ? parseTeamsTsv(paste) : null
  const rr = p.data.stages.find(s => s.kind === 'round_robin')
  const saveEdit = () => {
    if (!edit) return
    const player1 = edit.player1.trim(), player2 = edit.player2.trim(), seed = edit.seed.trim()
    if (!player1 || !player2) return toast.error(t('errPlayersRequired'))
    if (seed && !Number.isInteger(Number(seed))) return toast.error(t('errBadSeed'))
    run(async () => check(await supabase.from('teams').update({ player1, player2, seed: seed ? Number(seed) : null }).eq('id', edit.id)), t('msgTeamUpdated'))
      .then(ok => ok && setEdit(null))
  }
  const stageGroups = p.data.groups.filter(g => g.stage_id === rr?.id)
  const insert = (rows: { player1: string; player2: string; seed: number | null }[]) =>
    run(async () => check(await supabase.from('teams').insert(rows.map(r => ({ ...r, name: '', tournament_id: p.tid })))),
      rows.length === 1 ? t('msgTeamAdded') : t('msgTeamsImported', { n: rows.length }))

  return (
    <Section step={3} title={t('teams')} desc={t('setupTeamsDesc')}>
      <form className="mb-4 flex flex-wrap gap-2" onSubmit={e => {
        e.preventDefault()
        insert([{ player1: f.player1, player2: f.player2, seed: f.seed ? Number(f.seed) : null }])
          .then(ok => ok && setF({ player1: '', player2: '', seed: '' }))
      }}>
        <input className={inp} required placeholder={t('player1')} value={f.player1} onChange={e => setF({ ...f, player1: e.target.value })} />
        <input className={inp} required placeholder={t('player2')} value={f.player2} onChange={e => setF({ ...f, player2: e.target.value })} />
        <input className={`${inp} !w-24`} type="number" placeholder={t('seed')} value={f.seed} onChange={e => setF({ ...f, seed: e.target.value })} />
        <button className={primary}>{t('add')}</button>
      </form>
      <div className="mb-3">
        <div className="label mb-1">{t('pasteHint')}</div>
        <textarea className={`${inp} h-32 font-mono text-xs`} value={paste} onChange={e => setPaste(e.target.value)} />
        {parsed && (
          <div className="text-sm">
            {t('pasteSummary', { ok: parsed.rows.length, bad: parsed.errors.length })}
            {parsed.errors.map(er => <div key={er.line} className="text-live">{er.line}: {er.text}</div>)}
            <button className={primary} disabled={!parsed.rows.length} onClick={() => insert(parsed.rows).then(ok => ok && setPaste(''))}>{t('importTeams')}</button>
          </div>
        )}
      </div>
      <table className="table-std mt-2">
        <thead><tr><th>{t('teamCode')}</th><th>{t('player1')} – {t('player2')}</th><th>{t('seed')}</th><th>{t('groups')}</th><th /></tr></thead>
        <tbody>
          {p.data.teams.map(tm => edit?.id === tm.id ? (
            <tr key={tm.id}>
              <td>{tm.name}</td>
              <td>
                <div className="flex gap-1">
                  <input className={inp} placeholder={t('player1')} value={edit.player1} onChange={e => setEdit({ ...edit, player1: e.target.value })} />
                  <input className={inp} placeholder={t('player2')} value={edit.player2} onChange={e => setEdit({ ...edit, player2: e.target.value })} />
                </div>
              </td>
              <td><input className={`${inp} !w-20`} type="number" value={edit.seed} onChange={e => setEdit({ ...edit, seed: e.target.value })} /></td>
              <td />
              <td className="whitespace-nowrap">
                <button className={primary} onClick={saveEdit}>{t('save')}</button>{' '}
                <button className={btn} onClick={() => setEdit(null)}>{t('cancel')}</button>
              </td>
            </tr>
          ) : (
            <tr key={tm.id}>
              <td className="font-semibold">{tm.name}</td><td>{tm.player1} – {tm.player2}</td><td>{tm.seed ?? ''}</td>
              <td>
                <select className={inp} value={tm.group_id ?? ''} onChange={e => p.moveRef.current?.move(tm.id, e.target.value)}>
                  <option value="">—</option>
                  {stageGroups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </td>
              <td className="whitespace-nowrap">
                <button className={btn} onClick={() => setEdit({ id: tm.id, player1: tm.player1, player2: tm.player2, seed: tm.seed === null ? '' : String(tm.seed) })}>{t('edit')}</button>{' '}
                <button className={danger} onClick={() => window.confirm(t('confirmDelete')) && (p.moveRef.current?.remove(tm.id) ?? run(async () => check(await supabase.from('teams').delete().eq('id', tm.id))))}>{t('delete')}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  )
}

function StageRow({ stage, p }: { stage: Stage; p: TabProps }) {
  const t = useT()
  const { run, check } = useDb(p)
  const [s, setS] = useState({ name: stage.name, points_to: String(stage.points_to), win_by: String(stage.win_by), cap: stage.cap === null ? '' : String(stage.cap) })
  const [topN, setTopN] = useState(String(stage.config.top_n ?? 2))
  const num = (k: 'points_to' | 'win_by' | 'cap') => (
    <input className={`${inp} !w-16`} type="number" value={s[k]} onChange={e => setS({ ...s, [k]: e.target.value })} />
  )
  const save = () => run(async () => check(await supabase.from('stages').update({
    name: s.name, points_to: Number(s.points_to), win_by: Number(s.win_by), cap: s.cap === '' ? null : Number(s.cap),
  }).eq('id', stage.id)))
  const saveTopN = () => run(async () => {
    const n = Number(topN)
    check(await supabase.from('stages').update({ config: { ...stage.config, top_n: n } }).eq('id', stage.id))
    const ks = p.data.stages.filter(x => x.kind === 'knockout' && x.config.source_stage_id === stage.id).sort((a, b) => a.sort - b.sort)
    for (const [i, k] of ks.entries()) {
      const cfg: StageConfig = i === 0 ? { ...k.config, rank_from: 1, rank_to: n } : { ...k.config, rank_from: n + 1, rank_to: null }
      if (i < 2) check(await supabase.from('stages').update({ config: cfg }).eq('id', k.id))
    }
  })
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
      <input className={inp} value={s.name} onChange={e => setS({ ...s, name: e.target.value })} />
      <span className="pill bg-ink-100 text-ink-700">{t(`kind_${stage.kind}` as const)}</span>
      {t('pointsTo')} {num('points_to')} {t('winBy')} {num('win_by')} {t('cap')} {num('cap')}
      <button className={btn} onClick={save}>{t('save')}</button>
      {stage.kind === 'knockout' && !stage.config.plain_rules && <span className="muted text-xs">{t('ruleFinalHint', { to: FINAL_RULES.pointsTo, sw: Math.ceil(FINAL_RULES.pointsTo / 2) })}</span>}
      {stage.kind === 'round_robin' && (
        <>
          <span>{t('topN')}</span>
          <input className={`${inp} !w-16`} type="number" min={1} value={topN} onChange={e => setTopN(e.target.value)} />
          <button className={btn} onClick={saveTopN}>{t('save')}</button>
        </>
      )}
    </div>
  )
}

function StagesSection(p: TabProps) {
  const t = useT()
  const { run, check } = useDb(p)
  const [topN, setTopN] = useState('2')
  const create = () => run(async () => {
    const n = Number(topN)
    const base = { tournament_id: p.tid, points_to: 11, win_by: 1, cap: null }
    const rr = check(await supabase.from('stages').insert({ ...base, name: 'Vòng bảng', kind: 'round_robin', sort: 0, config: { top_n: n } }).select('id').single())
    const id = (rr.data as { id: string }).id
    check(await supabase.from('stages').insert([
      { ...base, name: 'Seria A', kind: 'knockout', sort: 1, config: { source_stage_id: id, rank_from: 1, rank_to: n } },
      { ...base, name: 'Seria B', kind: 'knockout', sort: 2, config: { source_stage_id: id, rank_from: n + 1, rank_to: null } },
    ]))
  }, t('msgStagesCreated'))
  const createItvtg = () => run(async () => {
    const base = { tournament_id: p.tid, points_to: 11, win_by: 1, cap: null }
    const rr = check(await supabase.from('stages').insert({ ...base, name: 'Vòng bảng', kind: 'round_robin', sort: 0, config: {} }).select('id').single())
    const source_stage_id = (rr.data as { id: string }).id
    check(await supabase.from('stages').insert([
      { ...base, name: 'Seria A', kind: 'knockout', sort: 1, config: { source_stage_id, pairs: [['A1', 'E1'], ['B1', '*2.1'], ['C1', '*2.2'], ['D1', '*2.3']] } },
      { ...base, name: 'Seria B', kind: 'knockout', sort: 2, config: { source_stage_id, pairs: [['*2.4', 'A3'], ['*2.5', 'B3'], ['C3', 'D3'], ['E3', '*4.1']] } },
      { ...base, name: 'Play-off', kind: 'knockout', sort: 3, config: { source_stage_id, pairs: [['*4.2', '*4.3'], ['*4.4', '*4.5']], draw: true, plain_rules: true, r1_label: '' } },
    ]))
  }, t('msgStagesCreated'))
  return (
    <Section step={4} title={t('stages')} desc={t('setupStagesDesc')}>
      {p.data.stages.length === 0 ? (
        <div className="flex items-center gap-2">
          <span>{t('topN')}</span>
          <input className={`${inp} !w-16`} type="number" min={1} value={topN} onChange={e => setTopN(e.target.value)} />
          <button className={primary} onClick={create}>{t('createDefaultStages')}</button>
          <button className={primary} onClick={createItvtg}>{t('presetItvtg')}</button>
        </div>
      ) : p.data.stages.map(s => <StageRow key={s.id} stage={s} p={p} />)}
    </Section>
  )
}

function GroupsSection(p: TabProps & { moveRef: MutableRefObject<GroupOps | null> }) {
  const t = useT()
  const { run, check, toast } = useDb(p)
  const { data } = p
  const rr = data.stages.find(s => s.kind === 'round_robin')
  const groups = data.groups.filter(g => g.stage_id === rr?.id).sort((a, b) => a.sort - b.sort)
  const [count, setCount] = useState(String(groups.length || 2))
  const [over, setOver] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (!rr) return null
  const courts = [...data.courts].sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name))
  // saved choice ('' = none) if the court still exists, else default group i -> court i % n
  const courtOf = (gid: string): string | null => {
    const c = rr.config.group_courts?.[gid]
    if (c === '') return null
    if (c && courts.some(x => x.id === c)) return c
    const i = groups.findIndex(g => g.id === gid)
    return courts.length ? courts[i % courts.length].id : null
  }
  const kos = data.stages.filter(s => s.kind === 'knockout' && s.config.source_stage_id === rr.id)
  const involved = [rr.id, ...kos.map(k => k.id)]
  const started = data.matches.some(m => involved.includes(m.stage_id) && m.status !== 'scheduled')

  const distribute = (random: boolean) => {
    if (busy) return
    if (started) return toast.error(t('errStarted'))
    const n = Number(count)
    if (!(n >= 1) || !data.teams.length) return
    if (data.matches.some(m => involved.includes(m.stage_id)) && !window.confirm(t('confirmRegroup'))) return
    const sorted = random ? shuffle(data.teams) : [...data.teams].sort((a, b) =>
      (a.seed ?? 1e9) - (b.seed ?? 1e9) || a.player1.localeCompare(b.player1))
    const split = snakeDistribute(sorted, n)
    guarded(async () => {
      // knockout slots reference group ids, so their placeholder matches must go too
      check(await supabase.from('matches').delete().in('stage_id', involved))
      check(await supabase.from('groups').delete().eq('stage_id', rr.id))
      const ins = check(await supabase.from('groups').insert(split.map((_, i) => ({ stage_id: rr.id, name: groupName(i), sort: i }))).select('id,sort'))
      const ids = (ins.data as { id: string; sort: number }[]).sort((a, b) => a.sort - b.sort)
      for (const [i, grp] of split.entries()) {
        for (const [j, tm] of grp.entries()) check(await supabase.from('teams').update({ group_id: ids[i].id, name: `${groupName(i)}${j + 1}` }).eq('id', tm.id))
      }
    }, t('msgGroupsSplit', { n: split.length }))
  }

  // serialize group actions; props can be stale while a previous action is still reloading
  const guarded = async (fn: () => PromiseLike<unknown>, ok?: string) => {
    if (busy) return
    setBusy(true)
    try { await run(fn, ok) } finally { setBusy(false) }
  }

  const regen = async () => {
    // membership is read fresh from the DB, never from props
    const teams = (check(await supabase.from('teams').select('id,group_id').eq('tournament_id', p.tid)).data ?? []) as { id: string; group_id: string | null }[]
    const sched = scheduleGroups(groups.map(g => ({ groupId: g.id, teamIds: teams.filter(x => x.group_id === g.id).map(x => x.id) })))
    check(await supabase.from('matches').delete().eq('stage_id', rr.id))
    check(await supabase.from('matches').insert(sched.map(s => ({
      tournament_id: p.tid, stage_id: rr.id, group_id: s.groupId, round: s.round, position: s.position, label: s.label,
      queue_order: s.queueOrder, team_a_id: s.teamA, team_b_id: s.teamB, court_id: courtOf(s.groupId),
    }))))
    return sched.length
  }

  const generate = () => {
    if (busy) return
    if (data.matches.some(m => m.stage_id === rr.id && m.status !== 'scheduled')) return toast.error(t('errStarted'))
    const existing = data.matches.some(m => m.stage_id === rr.id)
    if (existing && !window.confirm(t('confirmRegenerate'))) return
    guarded(async () => toast.info(t('msgMatchesCreated', { n: await regen() })))
  }

  const move = (teamId: string, gid: string) => {
    const tm = data.teams.find(x => x.id === teamId)
    if (busy || !tm || (tm.group_id ?? '') === gid) return
    if (started) return toast.error(t('errStarted'))
    const hasMatches = data.matches.some(m => m.stage_id === rr.id)
    if (hasMatches && !window.confirm(t('confirmMoveTeam'))) return
    guarded(async () => {
      check(await supabase.from('teams').update({ group_id: gid || null }).eq('id', teamId))
      await applyCodes(p.tid, rr.id, teamId)
      if (hasMatches) await regen()
    })
  }

  // codes must not change once any group match has left 'scheduled'
  const remove = (teamId: string) => guarded(async () => {
    check(await supabase.from('teams').delete().eq('id', teamId))
    if (!data.matches.some(m => m.stage_id === rr.id && m.status !== 'scheduled')) await applyCodes(p.tid, rr.id)
  })
  p.moveRef.current = { move, remove }

  const setCourt = (gid: string, courtId: string) =>
    guarded(async () => {
      check(await supabase.from('stages').update({ config: { ...rr.config, group_courts: { ...rr.config.group_courts, [gid]: courtId } } }).eq('id', rr.id))
      check(await supabase.from('matches').update({ court_id: courtId || null }).eq('group_id', gid).eq('status', 'scheduled'))
    })

  const dragProps = (gid: string) => ({
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setOver(gid) },
    onDragLeave: () => setOver(o => (o === gid ? null : o)),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setOver(null); move(e.dataTransfer.getData('text/plain'), gid) },
  })
  const ungrouped = data.teams.filter(x => x.group_id === null)

  return (
    <Section step={5} title={t('groupsMatches')} desc={t('setupGroupsDesc')}>
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-ink-50 p-3">
        <label className="text-sm font-semibold text-ink-700">{t('groupCount')}</label>
        <input className={`${inp} !w-16`} aria-label={t('groupCount')} type="number" min={1} value={count} onChange={e => setCount(e.target.value)} />
        <button className={btn} disabled={busy} onClick={() => distribute(false)}>{t('autoDistribute')}</button>
        <button className={btn} disabled={busy} onClick={() => distribute(true)}>{t('shuffle')}</button>
        <button className={`${primary} ml-auto`} disabled={!groups.length || busy} onClick={generate}>{t('generateMatches')}</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy={busy}>
        {groups.map(g => {
          const members = data.teams.filter(x => x.group_id === g.id)
          const n = data.matches.filter(m => m.group_id === g.id).length
          return (
            <GroupCardShell key={g.id} title={t('groupN', { name: g.name })} count={t('teamsCount', { n: members.length })}
              over={over === g.id} drag={dragProps(g.id)}>
              <div className="flex items-center gap-2 border-b border-ink-100 px-3 py-2 text-sm">
                <span className="muted">{t('court')}</span>
                <select className={`${inp} !h-8 !w-auto`} aria-label={t('court')} value={courtOf(g.id) ?? ''} disabled={busy} onChange={e => setCourt(g.id, e.target.value)}>
                  <option value="">{t('noCourt')}</option>
                  {courts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <TeamList teams={members} />
              {n > 0 && <div className="border-t border-ink-100 px-3 py-2 text-xs text-ink-500">{t('sectionCount', { n })}</div>}
            </GroupCardShell>
          )
        })}
        {groups.length > 0 && ungrouped.length > 0 && (
          <GroupCardShell title={t('ungrouped')} count={t('teamsCount', { n: ungrouped.length })} over={over === ''} drag={dragProps('')} dark>
            <TeamList teams={ungrouped} />
          </GroupCardShell>
        )}
      </div>
      <p className="muted mt-2 text-xs">{t('dragHint')}</p>
    </Section>
  )
}

function GroupCardShell(p: { title: string; count: string; over: boolean; dark?: boolean; drag: object; children: ReactNode }) {
  return (
    <div className={`card overflow-hidden ${p.over ? 'ring-2 ring-brand-500' : ''}`} {...p.drag}>
      <h3 className={`display flex items-center justify-between border-b-2 border-gold px-3 py-2 text-lg text-white ${p.dark ? 'bg-ink-700' : 'bg-brand-900'}`}>
        <span>{p.title}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.dark ? 'bg-ink-800 text-ink-100' : 'bg-brand-800 text-brand-100'}`}>{p.count}</span>
      </h3>
      {p.children}
    </div>
  )
}

function TeamList({ teams }: { teams: TabProps['data']['teams'] }) {
  const t = useT()
  if (!teams.length) return <div className="m-3 rounded-md border-2 border-dashed border-ink-200 p-4 text-center text-sm text-ink-400">{t('dropHere')}</div>
  return (
    <ul>{teams.map(x => (
      <li key={x.id} draggable onDragStart={e => e.dataTransfer.setData('text/plain', x.id)}
        className="flex cursor-grab items-center gap-2 border-b border-ink-100 px-3 py-2 text-sm last:border-0 hover:bg-ink-50 active:cursor-grabbing">
        <span className="text-ink-300" aria-hidden>⋮⋮</span>
        {x.name && <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-ink-100 px-1.5 text-xs font-bold text-ink-700">{x.name}</span>}
        <span className="hidden sm:inline-flex"><Avatar name={x.name || x.player1} /></span>
        <span className="min-w-0 flex-1 truncate font-semibold">{x.player1} – {x.player2}</span>
        {x.seed != null && <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs text-ink-500">{t('seed')} {x.seed}</span>}
      </li>
    ))}</ul>
  )
}

function AdvancementSection(p: TabProps) {
  const t = useT()
  const { run, check, toast } = useDb(p)
  const { data } = p
  const rr = data.stages.find(s => s.kind === 'round_robin')
  if (!rr) return null
  const kos = data.stages.filter(s => s.kind === 'knockout' && s.config.source_stage_id === rr.id).sort((a, b) => a.sort - b.sort)
  const groups = data.groups.filter(g => g.stage_id === rr.id)

  const maxQueue = async () => {
    const r = check(await supabase.from('matches').select('queue_order').eq('tournament_id', p.tid)
      .not('queue_order', 'is', null).order('queue_order', { ascending: false }).limit(1))
    return (r.data as { queue_order: number }[])[0]?.queue_order ?? 0
  }
  const build = async (closing: boolean) => {
    const rows = groups.map(g => {
      const ids = data.teams.filter(x => x.group_id === g.id).map(x => x.id)
      const ms = data.matches.filter(m => m.group_id === g.id)
      return { g, ids, ms, standings: computeGroupStandings(ids, ms, rr.config.manual_order?.[g.id]) }
    })
    if (data.matches.some(m => kos.some(k => k.id === m.stage_id) && m.status !== 'scheduled')) throw new Error(t('errStarted'))
    // build every bracket first so a bad template throws before anything is deleted
    const built = kos.map(k => {
      const from = k.config.rank_from ?? 1, to = k.config.rank_to ?? null
      const gs = rows.map(r => ({ groupId: r.g.id, name: r.g.name, ranked: closing ? r.standings.map(x => x.teamId) : r.ids.map(() => null) }))
      const rules = { pointsTo: k.points_to, winBy: k.win_by, cap: k.cap }
      const standRows = closing ? rows.map(r => ({ groupId: r.g.id, rows: r.standings })) : undefined
      try {
        return { k, bracket: k.config.pairs ? buildFromPairs(k.config, gs, rules, standRows) : buildKnockout(gs, from, to, rules, standRows) }
      } catch (e) { throw new Error(t('errBadTemplate', { token: (e as Error).message })) }
    })
    for (const { k, bracket } of built) {
      check(await supabase.from('matches').delete().eq('stage_id', k.id))
      await insertBracket(p.tid, k.id, bracket, await maxQueue())
    }
    if (closing) check(await supabase.from('stages').update({ config: { ...rr.config, closed: true } }).eq('id', rr.id))
  }

  const close = () => {
    for (const g of groups) {
      const ms = data.matches.filter(m => m.group_id === g.id)
      if (!ms.length || !ms.every(m => m.status === 'confirmed')) return toast.error(t('errNotAllConfirmed'))
      const st = computeGroupStandings(data.teams.filter(x => x.group_id === g.id).map(x => x.id), ms, rr.config.manual_order?.[g.id])
      if (st.some(r => r.needsDecision)) return toast.error(t('errNeedsDecision'))
    }
    if (!groups.length) return toast.error(t('errNotAllConfirmed'))
    if (!window.confirm(t('confirmCloseGroup'))) return
    run(() => build(true), t('msgGroupClosed'))
  }

  return (
    <Section step={6} title={t('advancement')} desc={t('setupAdvDesc')}>
      <div className="flex gap-2">
        <button className={btn} disabled={!kos.length || !groups.length || !!rr.config.closed} onClick={() => run(() => build(false), t('msgBracketsCreated'))}>{t('generateBrackets')}</button>
        <button className={primary} disabled={!kos.length} onClick={close}>{t('closeGroupStage')}</button>
        {rr.config.closed && <span className="pill bg-brand-50 text-brand-700">{t('closed')}</span>}
      </div>
    </Section>
  )
}

export default function SetupTab(p: TabProps) {
  const moveRef = useRef<GroupOps | null>(null)
  return (
    <div className="max-w-4xl">
      <TournamentSection {...p} />
      <CourtsSection {...p} />
      <TeamsSection {...p} moveRef={moveRef} />
      <StagesSection {...p} />
      <GroupsSection {...p} moveRef={moveRef} />
      <AdvancementSection {...p} />
    </div>
  )
}
