import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { beforeEach, describe, expect, it } from 'vitest'
import { transition } from '../src/transition'

// FIRESTORE_EMULATOR_HOST is set by `firebase emulators:exec`
const projectId = 'demo-nex'
initializeApp({ projectId })
const db = getFirestore()

async function auditLogs(id: string) {
  const snap = await db.collection('auditLogs').where('submissionId', '==', id).get()
  return snap.docs.map((d) => d.data())
}

async function status(id: string) {
  return (await db.doc(`submissions/${id}`).get()).get('status')
}

beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
    { method: 'DELETE' },
  )
  await db.doc('submissions/s1').set({ status: 'pending' })
  await db.doc('submissions/s3').set({ status: 'approved' })
})

const approve = (id = 's1') => transition(db, { id, from: 'pending', to: 'approved', actorUid: 'ops-1' })

describe('transition', () => {
  it('moves pending to approved and writes one audit log', async () => {
    expect(await approve()).toEqual({ changed: true })
    expect(await status('s1')).toBe('approved')
    const logs = await auditLogs('s1')
    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatchObject({ actorUid: 'ops-1', from: 'pending', to: 'approved' })
  })

  it('treats a repeated approve as a no-op', async () => {
    await approve()
    expect(await approve()).toEqual({ changed: false })
    expect(await auditLogs('s1')).toHaveLength(1)
  })

  it('writes one audit log when two approves run at once', async () => {
    const results = await Promise.all([approve(), approve()])
    expect(results.filter((r) => r.changed)).toHaveLength(1)
    expect(await auditLogs('s1')).toHaveLength(1)
  })

  it('stores the reason on a rejection', async () => {
    await transition(db, { id: 's1', from: 'pending', to: 'rejected', actorUid: 'ops-1', reason: 'Hotel not visible' })
    expect((await db.doc('submissions/s1').get()).data()).toMatchObject({ status: 'rejected', reason: 'Hotel not visible' })
    expect((await auditLogs('s1'))[0]).toMatchObject({ reason: 'Hotel not visible' })
  })

  it('refuses to reject an approved submission', async () => {
    await expect(
      transition(db, { id: 's3', from: 'pending', to: 'rejected', actorUid: 'ops-1', reason: 'late' }),
    ).rejects.toMatchObject({ code: 'failed-precondition' })
    expect(await status('s3')).toBe('approved')
    expect(await auditLogs('s3')).toHaveLength(0)
  })

  it('moves approved to paid but not pending to paid', async () => {
    expect(await transition(db, { id: 's3', from: 'approved', to: 'paid', actorUid: 'ops-1' })).toEqual({ changed: true })
    await expect(
      transition(db, { id: 's1', from: 'approved', to: 'paid', actorUid: 'ops-1' }),
    ).rejects.toMatchObject({ code: 'failed-precondition' })
  })

  it('returns not-found for a missing submission', async () => {
    await expect(approve('nope')).rejects.toMatchObject({ code: 'not-found' })
  })
})
