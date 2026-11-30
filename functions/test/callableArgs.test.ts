import { describe, expect, it } from 'vitest'
import { parseReview, requireString } from '../src/callableArgs'

const invalid = expect.objectContaining({ code: 'invalid-argument' })

describe('requireString', () => {
  it('trims a valid string', () => {
    expect(requireString('  s1 ', 'id')).toBe('s1')
  })

  it('rejects missing, blank and non-string values', () => {
    for (const value of [undefined, '', '   ', 42, {}]) {
      expect(() => requireString(value, 'id')).toThrow(invalid)
    }
  })
})

describe('parseReview', () => {
  it('maps approve to approved without a reason', () => {
    expect(parseReview({ decision: 'approve', reason: 'ignored' })).toEqual({ to: 'approved', reason: undefined })
  })

  it('maps reject to rejected with a trimmed reason', () => {
    expect(parseReview({ decision: 'reject', reason: ' Hotel not visible ' })).toEqual({
      to: 'rejected',
      reason: 'Hotel not visible',
    })
  })

  it('requires a reason to reject', () => {
    expect(() => parseReview({ decision: 'reject' })).toThrow(invalid)
    expect(() => parseReview({ decision: 'reject', reason: '  ' })).toThrow(invalid)
  })

  it('rejects any other decision', () => {
    expect(() => parseReview({ decision: 'paid' })).toThrow(invalid)
    expect(() => parseReview({})).toThrow(invalid)
  })
})
