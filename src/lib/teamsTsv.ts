export interface TsvTeam { player1: string; player2: string; seed: number | null }

// Format: Player 1 | Player 2 | Seed. Legacy 4-column lines (Team name first) are accepted; the name is ignored.
export function parseTeamsTsv(text: string): { rows: TsvTeam[]; errors: { line: number; text: string }[] } {
  const rows: TsvTeam[] = []
  const errors: { line: number; text: string }[] = []
  text.split(/\r?\n/).forEach((raw, idx) => {
    if (!raw.trim()) return
    let c = raw.split('\t').map(s => s.trim())
    while (c.length > 3 && !c[c.length - 1]) c.pop() // trailing empty cells
    if (c.length >= 4) c = c.slice(1)
    if (idx === 0 && c[2] && Number.isNaN(Number(c[2]))) return // header
    const seed = c[2] ? Number(c[2]) : null
    if (!c[0] || !c[1] || (seed !== null && !Number.isInteger(seed))) {
      errors.push({ line: idx + 1, text: raw })
      return
    }
    rows.push({ player1: c[0], player2: c[1], seed })
  })
  return { rows, errors }
}
