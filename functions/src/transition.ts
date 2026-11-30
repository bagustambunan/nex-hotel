import { FieldValue, type Firestore } from 'firebase-admin/firestore'
import { HttpsError } from 'firebase-functions/v2/https'

export type Status = 'pending' | 'approved' | 'rejected' | 'paid'

type Move = {
  id: string
  from: Status
  to: Status
  actorUid: string
  reason?: string
}

// One status change plus its audit log, in a single transaction.
// Already at the target status = no-op, so repeated and concurrent calls are safe.
export async function transition(db: Firestore, { id, from, to, actorUid, reason }: Move) {
  const ref = db.collection('submissions').doc(id)

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists) throw new HttpsError('not-found', 'Submission not found')

    const current = snap.get('status')
    if (current === to) return { changed: false }
    if (current !== from) {
      throw new HttpsError('failed-precondition', `Submission is ${current}, expected ${from}`)
    }

    // firestore rejects undefined values, so add reason only when there is one
    const extra = reason ? { reason } : {}
    tx.update(ref, { status: to, ...extra })
    tx.create(db.collection('auditLogs').doc(), {
      submissionId: id,
      actorUid,
      from,
      to,
      at: FieldValue.serverTimestamp(),
      ...extra,
    })
    return { changed: true }
  })
}
