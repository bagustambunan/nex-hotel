import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { onCall } from 'firebase-functions/v2/https'
import { parseReview, requireString } from './callableArgs'
import { requireOps } from './requireOps'
import { transition } from './transition'

initializeApp()
const db = getFirestore()

// pending -> approved | rejected
export const reviewSubmission = onCall(async (request) => {
  const actorUid = requireOps(request)
  const id = requireString(request.data?.id, 'id')
  const { to, reason } = parseReview(request.data ?? {})
  return transition(db, { id, from: 'pending', to, actorUid, reason })
})

// approved -> paid
export const markPaid = onCall(async (request) => {
  const actorUid = requireOps(request)
  const id = requireString(request.data?.id, 'id')
  return transition(db, { id, from: 'approved', to: 'paid', actorUid })
})
