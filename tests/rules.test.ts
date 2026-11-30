import { readFileSync } from 'node:fs'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { addDoc, collection, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-nex',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: 'localhost', port: 8080 },
  })
})

afterAll(() => env.cleanup())

// fresh data per test: one open and one closed campaign, one submission owned by creator-b
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'campaigns/camp-bkk'), { title: 'Bangkok Riverside Hotel', status: 'open', ratePerVideoTHB: 500 })
    await setDoc(doc(db, 'campaigns/camp-old'), { title: 'Old Campaign', status: 'closed', ratePerVideoTHB: 500 })
    await setDoc(doc(db, 'submissions/s2'), {
      campaignId: 'camp-bkk',
      creatorId: 'creator-b',
      tiktokUrl: 'https://www.tiktok.com/@b/video/7300000000000000002',
      status: 'pending',
    })
  })
})

const creatorA = () => env.authenticatedContext('creator-a').firestore()
const ops = () => env.authenticatedContext('ops-1', { ops: true }).firestore()

const newSubmission = (status: string, overrides: object = {}) => ({
  campaignId: 'camp-bkk',
  creatorId: 'creator-a',
  tiktokUrl: 'https://www.tiktok.com/@a/video/7300000000000000009',
  status,
  createdAt: serverTimestamp(),
  ...overrides,
})

describe('submissions rules', () => {
  it('allows a creator to create their own pending submission', async () => {
    await assertSucceeds(addDoc(collection(creatorA(), 'submissions'), newSubmission('pending')))
  })

  it('denies a creator creating a submission as approved', async () => {
    await assertFails(addDoc(collection(creatorA(), 'submissions'), newSubmission('approved')))
  })

  it('denies a creator submitting on behalf of another creator', async () => {
    await assertFails(addDoc(collection(creatorA(), 'submissions'), newSubmission('pending', { creatorId: 'creator-b' })))
  })

  it('denies a link that is not a tiktok video', async () => {
    const tiktokUrl = 'https://www.youtube.com/watch?v=123'
    await assertFails(addDoc(collection(creatorA(), 'submissions'), newSubmission('pending', { tiktokUrl })))
  })

  it('denies a submission to a closed campaign', async () => {
    await assertFails(addDoc(collection(creatorA(), 'submissions'), newSubmission('pending', { campaignId: 'camp-old' })))
  })

  it('denies a createdAt chosen by the client', async () => {
    const createdAt = new Date('2026-01-01')
    await assertFails(addDoc(collection(creatorA(), 'submissions'), newSubmission('pending', { createdAt })))
  })

  it('denies ops creating a submission', async () => {
    await assertFails(addDoc(collection(ops(), 'submissions'), newSubmission('pending', { creatorId: 'ops-1' })))
  })

  it("denies a creator reading another creator's submission", async () => {
    await assertFails(getDoc(doc(creatorA(), 'submissions/s2')))
  })

  it('denies a creator changing status on an existing submission', async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), 'submissions/mine'), { ...newSubmission('pending'), createdAt: new Date() }),
    )
    await assertFails(updateDoc(doc(creatorA(), 'submissions/mine'), { status: 'approved' }))
  })

  it('allows ops to read any submission', async () => {
    await assertSucceeds(getDoc(doc(ops(), 'submissions/s2')))
  })
})
