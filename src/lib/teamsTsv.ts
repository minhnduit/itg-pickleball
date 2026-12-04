export interface TsvTeam { player1: string; player2: string }

// Format: Player 1 | Player 2. Legacy lines are tolerated: `P1 | P2 | seed` (seed ignored) and `Name | P1 | P2 [| seed]`.
export function parseTeamsTsv(text: string): { rows: TsvTeam[]; errors: { line: number; text: string }[]; header?: string } {
  const rows: TsvTeam[] = []
  const errors: { line: number; text: string }[] = []
  let header: string | undefined
  text.split(/\r?\n/).forEach((raw, idx) => {
    if (!raw.trim()) return
    const c = raw.split('\t').map(s => s.trim())
    while (c.length > 2 && !c[c.length - 1]) c.pop() // trailing empty cells
    if (idx === 0 && c.some(x => /^(vđv|player|p\s*\d|tên|họ|team|seed|hạt giống|stt)/i.test(x))) { header = raw; return } // header
    const legacy = c.length >= 4 || (c.length === 3 && c[2] !== '' && Number.isNaN(Number(c[2])))
    const [p1, p2] = legacy ? [c[1], c[2]] : c
    if (!p1 || !p2) {
      errors.push({ line: idx + 1, text: raw })
      return
    }
    rows.push({ player1: p1, player2: p2 })
  })
  return { rows, errors, header }
}
