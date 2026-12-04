import { describe, expect, it } from 'vitest'
import { filterMatches, sectionize } from './schedule'
import type { Court, Group, Match, Stage, Team } from './types'

const mm = (id: number, o: Partial<Match>): Match => ({
  id, tournament_id: 't', stage_id: 'rr', group_id: 'gA', round: 1, position: id, label: null, slot_a: null, slot_b: null,
  team_a_id: null, team_b_id: null, court_id: null, queue_order: id, status: 'scheduled', result_type: 'normal',
  points_to: 11, win_by: 2, cap: 15, score_a: 0, score_b: 0, serving_team: null, server_number: null, sides_switched: false,
  a_start_right: null, b_start_right: null, server_player: null, winner: null, started_at: null, finished_at: null, updated_at: '', ...o,
})
const tm = (id: string, name: string): Team => ({ id, tournament_id: 't', name, player1: 'p', player2: 'q', group_id: null, seed: null })
const courts = [{ id: 'c2', name: 'S2', sort: 2 }, { id: 'c1', name: 'S1', sort: 1 }] as Court[]
const teams = [tm('x', 'Zed'), tm('a', 'Ánh'), tm('b', 'Bình'), tm('idle', 'Idle')]
const groups = [{ id: 'gB', stage_id: 'rr', name: 'B', sort: 2 }, { id: 'gA', stage_id: 'rr', name: 'A', sort: 1 }] as Group[]
const stages = [{ id: 'rr', kind: 'round_robin', sort: 1, name: 'G' }, { id: 'ka', kind: 'knockout', sort: 2, name: 'Seria A' }] as Stage[]
const d = { courts, teams, groups, stages }
const t = ((k: string, v?: Record<string, string | number>) => (v ? `${k}:${v.name}` : k)) as never

const ms = [
  mm(1, { team_a_id: 'a', team_b_id: 'b', court_id: 'c1', status: 'live' }),
  mm(2, { team_a_id: 'x', team_b_id: 'b', court_id: 'c2', status: 'finished', finished_at: '2026-01-01T10:00' }),
  mm(3, { team_a_id: 'a', team_b_id: 'x', status: 'confirmed', finished_at: '2026-01-01T11:00', group_id: 'gB' }),
  mm(4, { stage_id: 'ka', group_id: null }),
]

describe('filterMatches', () => {
  const ids = (f: object) => filterMatches(ms, f).map(m => m.id)
  it('filters', () => {
    expect(ids({})).toEqual([1, 2, 3, 4])
    expect(ids({ court: 'c1' })).toEqual([1])
    expect(ids({ court: 'none' })).toEqual([3, 4])
    expect(ids({ team: 'x' })).toEqual([2, 3])
    expect(ids({ group: 'gA' })).toEqual([1, 2])
    expect(ids({ group: 'ka' })).toEqual([4])
    expect(ids({ team: 'x', court: 'none' })).toEqual([3])
  })
})

describe('sectionize', () => {
  it('order', () => {
    const s = sectionize(ms, 'order', d, t)
    expect(s.map(x => x.title)).toEqual(['sec_now', 'sec_upcoming', 'sec_done'])
    expect(s[2].matches.map(m => m.id)).toEqual([3, 2])
  })
  it('court omits empty, orders by sort', () => {
    expect(sectionize(ms, 'court', d, t).map(x => x.title)).toEqual(['S1', 'S2', 'sec_noCourt'])
    expect(sectionize([ms[0]], 'court', d, t).map(x => x.title)).toEqual(['S1'])
  })
  it('team duplicates, sorted vi, skips idle', () => {
    const s = sectionize(ms, 'team', d, t)
    expect(s.map(x => x.title)).toEqual(['Ánh · p – q', 'Bình · p – q', 'Zed · p – q'])
    expect(s.filter(x => x.matches.some(m => m.id === 2))).toHaveLength(2)
    expect(sectionize(ms, 'team', d, t, 'x').map(x => x.title)).toEqual(['Zed · p – q'])
  })
  it('done: null finished_at sorts last', () => {
    const s = sectionize([mm(5, { status: 'finished' }), ms[1], ms[2]], 'order', d, t)
    expect(s[0].matches.map(m => m.id)).toEqual([3, 2, 5])
  })
  it('group leftovers', () => {
    const s = sectionize([...ms, mm(6, { group_id: 'gone' })], 'group', d, t)
    expect(s[s.length - 1].matches.map(m => m.id)).toEqual([6])
  })
  it('group', () => {
    expect(sectionize(ms, 'group', d, t).map(x => x.title)).toEqual(['groupN:A', 'groupN:B', 'Seria A'])
  })
})
