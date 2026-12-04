import { describe, expect, it } from 'vitest'
import { matchesQuery } from './display'

describe('matchesQuery', () => {
  it('is accent-sensitive when the query has diacritics', () => {
    expect(matchesQuery('Hổ Vàng', 'Hổ')).toBe(true)
    expect(matchesQuery('Lan Hồ', 'Hổ')).toBe(false)
    expect(matchesQuery('Tâm Hoàng', 'Hổ')).toBe(false)
    expect(matchesQuery('Dũng Phạm', 'Dũng')).toBe(true)
    expect(matchesQuery('Dung', 'Dũng')).toBe(false)
  })
  it('is accent-insensitive for plain queries', () => {
    for (const h of ['Hổ Vàng', 'Lan Hồ', 'Tâm Hoàng']) expect(matchesQuery(h, 'ho')).toBe(true)
    expect(matchesQuery('Dũng', 'dung')).toBe(true)
    expect(matchesQuery('x', '  ')).toBe(true)
  })
})
