import { describe, expect, it } from 'vitest'
import { friendlyError } from './errors'

const t = ((k: string) => `T:${k}`) as never
const cases: [string, string][] = [
  ['ref key: wrong PIN', 'errWrongPin'],
  ['Reason required', 'errReasonRequired'],
  ['ref key invalid or expired', 'newQr'],
  ['key bound to another device', 'errOtherDevice'],
  ['key not claimed yet', 'errNotClaimed'],
  ['match not on your court', 'errNotYourCourt'],
  ['organizer only', 'errOrgOnly'],
  ['confirmed; reopen it first', 'errReopenFirst'],
  ['a later match fed by this one has already started', 'errDownstreamStarted'],
  ['match already started', 'errAlreadyStarted'],
  ['only finished matches can be confirmed', 'errNotFinished'],
  ['nothing to undo', 'errNothingToUndo'],
  ['both teams must be set', 'errTeamsNotSet'],
  ['PIN must be 4-6 digits', 'errPinFormat'],
  ['duplicate key value violates unique constraint "tournaments_slug_key"', 'errSlugTaken'],
  ['duplicate key ... slug', 'errSlugTaken'],
  ['match is not live', 'errNotLive'],
]
describe('friendlyError', () => {
  it.each(cases)('%s', (msg, key) => expect(friendlyError(msg, t)).toBe(`T:${key}`))
  it('passes unknown through', () => expect(friendlyError('boom', t)).toBe('boom'))
})
