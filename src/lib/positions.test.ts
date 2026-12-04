import { describe, expect, it } from 'vitest'
import { courtPositions } from './positions'
import type { Match } from './types'

const base = { score_a: 0, score_b: 0, serving_team: 'A', server_number: 2, a_start_right: 1, b_start_right: 1, server_player: 1 } as Match
const m = (o: Partial<Match>): Match => ({ ...base, ...o })

// A = An(1)/Bình(2), B = Chi(1)/Dũng(2); start: An serves, Chi receives
describe('courtPositions worked example', () => {
  const rows: [string, Partial<Match>, number, 'right' | 'left', number][] = [
    ['0-0-2', {}, 1, 'right', 1],
    ['1-0-2', { score_a: 1 }, 1, 'left', 2],
    ['0-1-1', { score_a: 1, score_b: 0, serving_team: 'B', server_number: 1, server_player: 1 }, 1, 'right', 2],
    ['1-1-1', { score_a: 1, score_b: 1, serving_team: 'B', server_number: 1, server_player: 1 }, 1, 'left', 1],
    ['1-1-2', { score_a: 1, score_b: 1, serving_team: 'B', server_number: 2, server_player: 2 }, 2, 'right', 2],
    ['1-1-1 side out', { score_a: 1, score_b: 1, serving_team: 'A', server_number: 1, server_player: 2 }, 2, 'right', 2],
  ]
  it.each(rows)('%s', (_n, o, server, box, receiver) => {
    const p = courtPositions(m(o))!
    expect(p.server.player).toBe(server)
    expect(p.server.box).toBe(box)
    expect(p.receiver.player).toBe(receiver)
  })
  it('returns null for legacy matches', () => {
    expect(courtPositions(m({ server_player: null }))).toBeNull()
    expect(courtPositions(m({ a_start_right: null }))).toBeNull()
    expect(courtPositions(m({ b_start_right: null }))).toBeNull()
    expect(courtPositions(m({ serving_team: null }))).toBeNull()
  })
})
