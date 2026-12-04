import type { Match, Side } from './types'

type P = 1 | 2
type Box = 'right' | 'left'
export interface CourtPositions {
  right: Record<Side, P>
  server: { team: Side; player: P; box: Box }
  receiver: { team: Side; player: P; box: Box }
}

// A team's players swap boxes only when that team scores, so the right-box player follows score parity.
export function courtPositions(m: Match): CourtPositions | null {
  if (!m.a_start_right || !m.b_start_right || !m.serving_team || !m.server_player) return null
  const rightOf = (s: Side): P => {
    const start = s === 'A' ? m.a_start_right! : m.b_start_right!
    return (s === 'A' ? m.score_a : m.score_b) % 2 === 0 ? start : (3 - start) as P
  }
  const right = { A: rightOf('A'), B: rightOf('B') }
  const st = m.serving_team, rt: Side = st === 'A' ? 'B' : 'A'
  const box: Box = m.server_player === right[st] ? 'right' : 'left'
  return {
    right,
    server: { team: st, player: m.server_player, box },
    receiver: { team: rt, player: box === 'right' ? right[rt] : (3 - right[rt]) as P, box },
  }
}
