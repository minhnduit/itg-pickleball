import { expect, it } from 'vitest'
import { parseTeamsTsv } from './teamsTsv'

it('parses 2/3-col rows, skips header and blanks, reports errors', () => {
  const r = parseTeamsTsv('P1\tP2\tSeed\r\nAn\tBinh\t1\n\nCuong\tDung\nOnly\nX\tY\tz\n')
  expect(r.rows).toEqual([
    { player1: 'An', player2: 'Binh', seed: 1 },
    { player1: 'Cuong', player2: 'Dung', seed: null },
  ])
  expect(r.errors).toEqual([{ line: 5, text: 'Only' }, { line: 6, text: 'X\tY\tz' }])
})
it('accepts legacy 4-column lines and ignores the team name', () => {
  expect(parseTeamsTsv('Team\tP1\tP2\tSeed\nAlpha\tAn\tBinh\t2\nBeta\tC\tD\t3').rows)
    .toEqual([{ player1: 'An', player2: 'Binh', seed: 2 }, { player1: 'C', player2: 'D', seed: 3 }])
})
it('ignores trailing tabs and skips a header that has them', () => {
  const r = parseTeamsTsv('P1\tP2\tSeed\t\nAn\tBinh\t1\t\nC\tD\t\t')
  expect(r.rows).toEqual([{ player1: 'An', player2: 'Binh', seed: 1 }, { player1: 'C', player2: 'D', seed: null }])
  expect(r.errors).toEqual([])
})
it('rejects non-integer seed and missing player', () => {
  const r = parseTeamsTsv('An\tBinh\t1.5\nAn\t\t3')
  expect(r.rows).toEqual([])
  expect(r.errors).toHaveLength(2)
})
