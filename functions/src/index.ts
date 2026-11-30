import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { parseReview, requireString } from './callableArgs'
import { parseCreators } from './parseCreators'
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

// ops only: writes good rows to creators/{email}, returns the count and a reason per bad row
export const importCreators = onCall(async (request) => {
  requireOps(request)
  const csv = request.data?.csv
  if (typeof csv !== 'string') throw new HttpsError('invalid-argument', 'csv is required')

  let parsed
  try {
    parsed = parseCreators(csv)
  } catch (err) {
    throw new HttpsError('invalid-argument', (err as Error).message)
  }
  const { valid, errors } = parsed

  // create() fails if the doc exists, so a re-import cannot overwrite and there is no read-then-write race.
  // shortcut: no row cap, the callable request size limit is the only limit
  const results = await Promise.allSettled(
    valid.map(({ line, ...creator }) => db.collection('creators').doc(creator.email).create(creator)),
  )
  let imported = 0
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') return void imported++
    const code = (result.reason as { code?: unknown }).code
    // admin SDK reports ALREADY_EXISTS as gRPC code 6
    errors.push({ line: valid[i].line, reason: code === 6 ? 'alreadyImported' : 'writeFailed' })
  })

  return { imported, errors: errors.sort((a, b) => a.line - b.line) }
})
