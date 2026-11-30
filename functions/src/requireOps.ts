import { HttpsError } from 'firebase-functions/v2/https'

type Caller = { auth?: { uid: string; token: Record<string, unknown> } }

// returns the caller uid, throws unless the caller has the ops custom claim
export function requireOps(request: Caller): string {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first')
  if (request.auth.token.ops !== true) throw new HttpsError('permission-denied', 'Ops only')
  return request.auth.uid
}
