import { HttpsError } from 'firebase-functions/v2/https'

// non-empty trimmed string, otherwise invalid-argument
export function requireString(value: unknown, name: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpsError('invalid-argument', `${name} is required`)
  }
  return value.trim()
}

// approve, or reject with a non-empty reason
export function parseReview(data: { decision?: unknown; reason?: unknown }) {
  if (data.decision === 'approve') return { to: 'approved' as const, reason: undefined }
  if (data.decision === 'reject') return { to: 'rejected' as const, reason: requireString(data.reason, 'reason') }
  throw new HttpsError('invalid-argument', 'decision must be approve or reject')
}
