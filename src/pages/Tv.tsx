import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TidGate } from '../components/TidGate'
import { useT } from '../lib/i18n'
import { useTournamentData } from '../lib/useTournamentData'
import { displayLabel, teamName } from '../lib/display'
import { computeGroupStandings, groupComplete } from '../lib/standings'
import { ScoreCard } from '../components/ScoreCard'
import { GroupTable } from '../components/GroupTable'
import { ChampionCard } from '../components/ChampionCard'
import { stageChampion } from '../lib/bracket'
import { BracketView } from '../components/BracketView'
import { FitBox } from '../components/FitBox'
import { Icon } from '../components/Icon'

const INTERVALS = [10, 15, 20, 30, 45, 60]
const LS_INTERVAL = 'plc_tv_interval'
const validInterval = (s: string | null) => {
  const n = Number(s)
  return s && Number.isInteger(n) && n >= 5 && n <= 300 ? n : null
}
const readStored = () => { try { return validInterval(localStorage.getItem(LS_INTERVAL)) ?? 15 } catch { return 15 } }
const DESIGN_H = 1080
const MIN_W = 1280

function Tv({ tid }: { tid: string }) {
  const t = useT()
  const [params, setSearchParams] = useSearchParams()
  const { data } = useTournamentData(tid)
  const [now, setNow] = useState(new Date())
  const [idx, setIdx] = useState(0)
  const [canvas, setCanvas] = useState({ scale: 1, w: 1920 })
  const [paused, setPaused] = useState(false)
  const [nav, setNav] = useState(0)
  const [stored, setStored] = useState(readStored)
  const interval = validInterval(params.get('interval')) ?? stored
  const setIntervalSec = (n: number) => {
    setStored(n)
    try { localStorage.setItem(LS_INTERVAL, String(n)) } catch { /* storage unavailable */ }
    if (params.has('interval')) setSearchParams(p => { const q = new URLSearchParams(p); q.delete('interval'); return q }, { replace: true })
  }

  const champs = data.stages.filter(s => s.kind === 'knockout').flatMap(s => {
    const team = data.teams.find(x => x.id === stageChampion(s, data.matches))
    return team ? [{ stage: s, team }] : []
  })
  // one slide per knockout stage with matches; 'champions' only exists once a champion does
  const kos = data.stages.filter(s => s.kind === 'knockout' && data.matches.some(m => m.stage_id === s.id)).sort((a, b) => a.sort - b.sort)
  const VIEWS = [
    'courts', 'standings', ...kos.map(s => `bracket:${s.id}`), 'upnext', ...(champs.length ? ['champions'] : []),
  ]
  const raw = params.get('view')
  const rawKey = raw === 'brackets' ? VIEWS.find(v => v.startsWith('bracket:')) : raw
  const pinned = rawKey && VIEWS.includes(rawKey) ? rawKey : null
  const cur = pinned ? VIEWS.indexOf(pinned) : idx % VIEWS.length
  const view = VIEWS[cur]
  const viewLabel = (v: string) => v.startsWith('bracket:') ? kos.find(s => s.id === v.slice(8))?.name ?? '' : t(`tvView_${v}` as 'tvView_courts')

  const go = (i: number) => {
    if (params.has('view')) {
      setSearchParams(p => { const n = new URLSearchParams(p); n.delete('view'); return n }, { replace: true })
      setPaused(false)
    }
    setNav(n => n + 1)
    setIdx(((i % VIEWS.length) + VIEWS.length) % VIEWS.length)
  }
  const togglePause = () => {
    if (pinned) go(cur) // play from a pinned view: drop ?view= and resume from here
    else setPaused(p => !p)
  }

  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 1000)
    const fit = () => {
      const { innerWidth: iw, innerHeight: ih } = window
      let scale = ih / DESIGN_H
      if (iw / scale < MIN_W) scale = iw / MIN_W
      setCanvas({ scale, w: Math.max(MIN_W, Math.round(DESIGN_H * iw / ih)) })
    }
    fit(); window.addEventListener('resize', fit)
    return () => { clearInterval(i); window.removeEventListener('resize', fit) }
  }, [])

  useEffect(() => {
    if (paused || pinned) return
    const r = setInterval(() => setIdx(x => x + 1), interval * 1000)
    return () => clearInterval(r)
  }, [paused, pinned, idx, nav, interval])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      let act: (() => void) | null = null
      if (e.key === 'ArrowRight' || e.key === 'PageDown') act = () => go(cur + 1)
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') act = () => go(cur - 1)
      else if (e.key >= '1' && e.key <= '9' && Number(e.key) <= VIEWS.length) act = () => go(Number(e.key) - 1)
      else if (e.key === ' ' || e.key === 'k') act = togglePause
      if (!act) return
      e.preventDefault()
      if (!e.repeat) act()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const rr = data.stages.find(s => s.kind === 'round_robin')
  const upNext = data.matches.filter(m => m.status === 'scheduled' || m.status === 'called').slice(0, 10)

  const n = data.courts.length
  const cols = n <= 1 ? 'grid-cols-1' : n <= 4 ? 'grid-cols-2' : n <= 6 ? 'grid-cols-3' : 'grid-cols-4'
  const bracketStage = view.startsWith('bracket:') ? kos.find(s => s.id === view.slice(8)) : undefined
  return (
    <div className="h-screen w-screen overflow-hidden bg-brand-950 text-white">
      <div className="overflow-hidden" style={{ width: canvas.w, height: DESIGN_H, transform: `scale(${canvas.scale})`, transformOrigin: 'top left' }}>
        <div className="flex h-24 items-center justify-between border-b-4 border-gold bg-brand-900 px-12">
          <div className="flex items-center gap-5">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="h-16 w-16 rounded-full object-cover ring-2 ring-gold" />
            <span className="display text-5xl text-white">{data.tournament?.name}</span>
          </div>
          <div className="flex items-center gap-1">
            {VIEWS.map((v, i) => (
              <button key={v} type="button" aria-label={viewLabel(v)} title={viewLabel(v)} onClick={() => go(i)}
                className="cursor-pointer rounded-full p-2 focus-visible:ring-2 focus-visible:ring-gold">
                <span className={`block h-3 w-3 rounded-full ${v === view ? 'bg-gold' : 'bg-brand-800'}`} />
              </button>
            ))}
            {(() => {
              const running = !paused && !pinned
              const label = t(running ? 'tvPause' : 'tvPlay')
              return (
                <button type="button" aria-label={label} title={label} onClick={togglePause}
                  className="ml-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-gold text-xl text-gold focus-visible:ring-2 focus-visible:ring-gold">
                  {running ? '❚❚' : '▶'}
                </button>
              )
            })()}
            <select aria-label={t('tvInterval')} title={t('tvInterval')} value={interval} onChange={e => setIntervalSec(Number(e.target.value))}
              className="ml-3 cursor-pointer rounded-md border border-brand-800 bg-brand-800 px-2 py-1 text-lg text-gold focus-visible:ring-2 focus-visible:ring-gold">
              {(INTERVALS.includes(interval) ? INTERVALS : [...INTERVALS, interval].sort((a, b) => a - b)).map(n => <option key={n} value={n}>{n}s</option>)}
            </select>
            {paused && !pinned && <span className="ml-4 font-score text-2xl uppercase text-gold">{t('tvPaused')}</span>}
          </div>
          <span className="font-score text-6xl font-bold tnum text-gold">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</span>
        </div>
        <div className="h-[calc(1080px-96px)] overflow-hidden p-8">
          <FitBox>
          {view === 'courts' && (
            <div className={`grid ${cols} gap-6`}>
              {data.courts.map(c => {
                const on = data.matches.filter(m => m.court_id === c.id)
                const m = on.find(x => x.status === 'live') ?? on.find(x => x.status === 'called')
                  ?? on.filter(x => x.finished_at).sort((a, b) => b.finished_at!.localeCompare(a.finished_at!))[0]
                return m
                  ? <ScoreCard key={c.id} size="tv" match={m} teams={data.teams} stages={data.stages} courtName={c.name} />
                  : <div key={c.id} className="rounded-xl border border-brand-800 bg-brand-900 p-8 text-4xl text-brand-100/70">{c.name}: {t('noCurrent')}</div>
              })}
            </div>
          )}
          {view === 'standings' && (
            <div className="grid grid-cols-2 gap-6 text-2xl">
              {data.groups.filter(g => g.stage_id === rr?.id).map(g => {
                const ms = data.matches.filter(m => m.group_id === g.id)
                const rows = computeGroupStandings(data.teams.filter(x => x.group_id === g.id).map(x => x.id), ms, rr?.config.manual_order?.[g.id])
                return (
                  <div key={g.id} className="rounded-xl border border-brand-800 bg-brand-900 p-6">
                    <h3 className="display mb-3 border-b-4 border-gold pb-2 text-4xl text-white">{t('groupN', { name: g.name })}</h3>
                    <GroupTable dark rows={rows} teams={data.teams} complete={groupComplete(ms)} topN={rr?.config.top_n} />
                  </div>
                )
              })}
            </div>
          )}
          {bracketStage && (() => {
            const c = champs.find(x => x.stage.id === bracketStage.id)
            return (
              <div className="min-w-0">
                <div className="mb-3 flex items-center gap-6">
                  <h3 className="display text-4xl text-gold">{bracketStage.name}</h3>
                  {c && (
                    <div className="flex min-w-0 items-center gap-3 rounded-full border-2 border-gold px-5 py-1 text-2xl text-white">
                      <Icon name="trophy" size={28} className="shrink-0 text-gold" />
                      <span className="shrink-0 font-bold text-gold">{t('champion')}</span>
                      {c.team.name && <span className="shrink-0 rounded-md bg-gold px-2 font-bold text-ink-950">{c.team.name}</span>}
                      <span className="truncate font-semibold">{c.team.player1} – {c.team.player2}</span>
                    </div>
                  )}
                </div>
                <BracketView tv dark stage={bracketStage} matches={data.matches} allMatches={data.matches} teams={data.teams} groups={data.groups} stages={data.stages} />
              </div>
            )
          })()}
          {view === 'champions' && (
            <div className="flex h-[900px] flex-col justify-center gap-10">
              {champs.map(c => <ChampionCard key={c.stage.id} size="tv" dark team={c.team} stageName={c.stage.name} />)}
            </div>
          )}
          {view === 'upnext' && (
            upNext.length === 0 ? <div className="flex h-[900px] items-center justify-center text-6xl font-bold text-brand-100/70">{t('tvNoUpNext')}</div> : <ul className="space-y-3">
              {upNext.map(m => (
                <li key={m.id} className="flex items-center gap-6 rounded-lg border border-brand-800 bg-brand-900 px-6 py-4 text-3xl">
                  <span className="rounded bg-gold px-3 font-bold text-ink-950">{displayLabel(m, data.stages)}</span>
                  <span className="w-48 text-brand-100/70">{data.courts.find(c => c.id === m.court_id)?.name ?? '—'}</span>
                  <span className="flex-1 font-semibold">{teamName(data.teams, m.team_a_id)} <span className="mx-3 text-brand-100/50">{t('vs')}</span> {teamName(data.teams, m.team_b_id)}</span>
                </li>
              ))}
            </ul>
          )}
          </FitBox>
        </div>
      </div>
    </div>
  )
}

export default function TvPage() {
  return <TidGate>{tid => <Tv tid={tid} />}</TidGate>
}
