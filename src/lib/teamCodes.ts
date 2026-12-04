import type { Team } from './types'

export const teamLabel = (t: Pick<Team, 'name' | 'player1' | 'player2'>) =>
  t.name ? `${t.name} · ${t.player1} – ${t.player2}` : `${t.player1} – ${t.player2}`

type CodeTeam = { id: string; name: string; group_id: string | null }

// Teams whose name must change so each group is numbered <group>1..n and ungrouped teams have ''.
// Existing codes keep their order; other teams follow in array order (a moved team goes last).
export function codeUpdates(teams: CodeTeam[], groups: { id: string; name: string }[]): { id: string; name: string }[] {
  const want = new Map<string, string>(teams.filter(t => !t.group_id || !groups.some(g => g.id === t.group_id)).map(t => [t.id, '']))
  for (const g of groups) {
    const num = (t: CodeTeam) => {
      const m = t.name.match(/^(.*?)(\d+)$/)
      return m && m[1] === g.name ? Number(m[2]) : null
    }
    const mine = teams.filter(t => t.group_id === g.id)
    const coded = mine.filter(t => num(t) !== null).sort((a, b) => num(a)! - num(b)!)
    ;[...coded, ...mine.filter(t => num(t) === null)].forEach((t, i) => want.set(t.id, `${g.name}${i + 1}`))
  }
  return teams.filter(t => want.get(t.id) !== t.name).map(t => ({ id: t.id, name: want.get(t.id)! }))
}
