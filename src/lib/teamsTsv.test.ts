import { expect, it } from 'vitest'
import { parseTeamsTsv } from './teamsTsv'

const pair = (a: string, b: string) => ({ player1: a, player2: b })

it('parses 2-col rows, skips header and blanks, reports missing player', () => {
  const r = parseTeamsTsv('VĐV 1\tVĐV 2\r\nAn\tBinh\n\nCuong\tDung\nOnly\n\tZ\n')
  expect(r.rows).toEqual([pair('An', 'Binh'), pair('Cuong', 'Dung')])
  expect(r.errors).toEqual([{ line: 5, text: 'Only' }, { line: 6, text: '\tZ' }])
})
it('3-col with numeric or empty third cell ignores it', () => {
  expect(parseTeamsTsv('An\tBinh\t1\nC\tD\t').rows).toEqual([pair('An', 'Binh'), pair('C', 'D')])
})
it('3-col old name format uses cols 2 and 3', () => {
  expect(parseTeamsTsv('Alpha\tAn\tBinh').rows).toEqual([pair('An', 'Binh')])
})
it('4-col old format ignores the name and seed', () => {
  expect(parseTeamsTsv('Team\tP1\tP2\tSeed\nAlpha\tAn\tBinh\t2').rows).toEqual([pair('An', 'Binh')])
})
it('skips common header variants but keeps real names', () => {
  for (const h of ['P1\tP2\tSeed', 'Họ tên VĐV 1\tHọ tên VĐV 2', 'STT\tVĐV 1\tVĐV 2'])
    expect(parseTeamsTsv(`${h}\nAn\tBinh`)).toMatchObject({ rows: [pair('An', 'Binh')], header: h })
  expect(parseTeamsTsv('Hồ Lan\tTrần Minh').rows).toEqual([pair('Hồ Lan', 'Trần Minh')])
})
it('ignores trailing tabs', () => {
  const r = parseTeamsTsv('Player 1\tPlayer 2\t\t\nAn\tBinh\t\t')
  expect(r.rows).toEqual([pair('An', 'Binh')])
  expect(r.errors).toEqual([])
})
