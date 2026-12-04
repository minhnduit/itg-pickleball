import { expect, it } from 'vitest'
import { codeUpdates, teamLabel } from './teamCodes'

const G = [{ id: 'ga', name: 'A' }, { id: 'gb', name: 'B' }]
const t = (id: string, name: string, group_id: string | null) => ({ id, name, group_id })

it('numbers a fresh distribution in array order', () => {
  expect(codeUpdates([t('1', '', 'ga'), t('2', '', 'ga'), t('3', '', 'gb')], G))
    .toEqual([{ id: '1', name: 'A1' }, { id: '2', name: 'A2' }, { id: '3', name: 'B1' }])
})
it('closes gaps preserving order', () => {
  expect(codeUpdates([t('1', 'A1', 'ga'), t('3', 'A3', 'ga')], G)).toEqual([{ id: '3', name: 'A2' }])
  expect(codeUpdates([t('x', 'A3', 'ga'), t('y', 'A1', 'ga')], G)).toEqual([{ id: 'x', name: 'A2' }])
})
it('appends a moved team at the end and renumbers the old group', () => {
  const r = codeUpdates([t('2', 'A2', 'ga'), t('1', 'A1', 'gb'), t('3', 'B1', 'gb')], G)
  expect(r).toEqual([{ id: '2', name: 'A1' }, { id: '1', name: 'B2' }])
})
it('ungrouped teams get empty code; no-op returns []', () => {
  expect(codeUpdates([t('1', 'A1', null)], G)).toEqual([{ id: '1', name: '' }])
  expect(codeUpdates([t('1', 'A1', 'ga'), t('2', '', null)], G)).toEqual([])
})
it('teamLabel', () => {
  expect(teamLabel({ name: 'A1', player1: 'Thịnh', player2: 'Minh' })).toBe('A1 · Thịnh – Minh')
  expect(teamLabel({ name: '', player1: 'Thịnh', player2: 'Minh' })).toBe('Thịnh – Minh')
})
