import { readFileSync } from 'node:fs'
import { getFirestore } from 'firebase-admin/firestore'
import type { CallableRequest } from 'firebase-functions/v2/https'
import { beforeEach, describe, expect, it } from 'vitest'

// index.ts calls initializeApp() with no options, so it reads the project id from the env.
// FIRESTORE_EMULATOR_HOST is set by `firebase emulators:exec`
const projectId = 'demo-nex'
process.env.GCLOUD_PROJECT = projectId
const { importCreators, markPaid, reviewSubmission } = await import('../src/index')
const db = getFirestore()

// .run() calls the handler directly with a fake request, the same shape the callable receives
const as = (uid: string | null, claims: object = {}) =>
  ({ auth: uid ? { uid, token: { uid, ...claims } } : undefined }) as Partial<CallableRequest>
const call = <T>(fn: { run(req: CallableRequest): T }, who: Partial<CallableRequest>, data: object) =>
  fn.run({ ...who, data } as CallableRequest)

const ops = as('ops-1', { ops: true })
const creator = as('creator-a')

const status = async (id: string) => (await db.doc(`submissions/${id}`).get()).get('status')
const auditCount = async () => (await db.collection('auditLogs').get()).size

beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
    { method: 'DELETE' },
  )
  await db.doc('submissions/s1').set({ status: 'pending', creatorId: 'creator-a' })
  await db.doc('submissions/s3').set({ status: 'approved', creatorId: 'creator-a' })
})

describe('reviewSubmission', () => {
  it('rejects a signed-out caller', async () => {
    await expect(call(reviewSubmission, as(null), { id: 's1', decision: 'approve' })).rejects.toMatchObject({
      code: 'unauthenticated',
    })
  })

  it('does not let a creator approve their own submission', async () => {
    await expect(call(reviewSubmission, creator, { id: 's1', decision: 'approve' })).rejects.toMatchObject({
      code: 'permission-denied',
    })
    expect(await status('s1')).toBe('pending')
    expect(await auditCount()).toBe(0)
  })

  it('requires a reason to reject', async () => {
    await expect(call(reviewSubmission, ops, { id: 's1', decision: 'reject' })).rejects.toMatchObject({
      code: 'invalid-argument',
    })
    expect(await status('s1')).toBe('pending')
  })

  it('lets ops approve, and a second approve changes nothing', async () => {
    expect(await call(reviewSubmission, ops, { id: 's1', decision: 'approve' })).toEqual({ changed: true })
    expect(await call(reviewSubmission, ops, { id: 's1', decision: 'approve' })).toEqual({ changed: false })
    expect(await status('s1')).toBe('approved')
    expect(await auditCount()).toBe(1)
  })

  it('lets ops reject with a reason', async () => {
    await call(reviewSubmission, ops, { id: 's1', decision: 'reject', reason: '  Hotel not visible ' })
    const doc = (await db.doc('submissions/s1').get()).data()
    expect(doc).toMatchObject({ status: 'rejected', reason: 'Hotel not visible' })
  })
})

describe('markPaid', () => {
  it('pays an approved submission', async () => {
    expect(await call(markPaid, ops, { id: 's3' })).toEqual({ changed: true })
    expect(await status('s3')).toBe('paid')
  })

  it('refuses to pay a pending submission', async () => {
    await expect(call(markPaid, ops, { id: 's1' })).rejects.toMatchObject({ code: 'failed-precondition' })
    expect(await status('s1')).toBe('pending')
  })

  it('is ops only', async () => {
    await expect(call(markPaid, creator, { id: 's3' })).rejects.toMatchObject({ code: 'permission-denied' })
  })
})

describe('importCreators', () => {
  const csv = readFileSync('data/creators-messy.csv', 'utf8')

  it('is ops only', async () => {
    await expect(call(importCreators, creator, { csv })).rejects.toMatchObject({ code: 'permission-denied' })
    expect((await db.collection('creators').get()).size).toBe(0)
  })

  it('imports the good rows once and reports the bad ones', async () => {
    const first = await call(importCreators, ops, { csv })
    expect(first.imported).toBe(3)
    expect(first.errors.map((e) => e.line)).toEqual([5, 6, 7, 8])

    const second = await call(importCreators, ops, { csv })
    expect(second.imported).toBe(0)
    expect(second.errors.filter((e) => e.reason === 'alreadyImported').map((e) => e.line)).toEqual([2, 3, 4])
    expect((await db.collection('creators').get()).size).toBe(3)
  })
})
