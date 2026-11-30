import { describe, expect, it } from 'vitest'
import { requireOps } from '../src/requireOps'

describe('requireOps', () => {
  it('rejects a call without auth', () => {
    expect(() => requireOps({})).toThrow(expect.objectContaining({ code: 'unauthenticated' }))
  })

  it('rejects a signed-in user without the ops claim', () => {
    expect(() => requireOps({ auth: { uid: 'creator-a', token: {} } })).toThrow(
      expect.objectContaining({ code: 'permission-denied' }),
    )
  })

  it('returns the uid for ops', () => {
    expect(requireOps({ auth: { uid: 'ops-1', token: { ops: true } } })).toBe('ops-1')
  })
})
