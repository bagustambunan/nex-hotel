// Wipes the emulators and loads data/seed.json. Emulators must be running.
import { readFileSync } from 'node:fs'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

const projectId = 'demo-nex'
process.env.FIRESTORE_EMULATOR_HOST ??= 'localhost:8080'
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= 'localhost:9099'

const seed = JSON.parse(readFileSync('data/seed.json', 'utf8'))

initializeApp({ projectId })
const auth = getAuth()
const db = getFirestore()

async function wipe(url: string) {
  const res = await fetch(url, { method: 'DELETE' })
  if (!res.ok) throw new Error(`Wipe failed (${res.status}): ${url}`)
}

await wipe(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${projectId}/databases/(default)/documents`)
await wipe(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${projectId}/accounts`)

for (const u of seed.users) {
  await auth.createUser({ uid: u.uid, email: u.email, password: 'password123' })
  if (u.role === 'ops') await auth.setCustomUserClaims(u.uid, { ops: true })
}

for (const { id, ...campaign } of seed.campaigns) {
  await db.collection('campaigns').doc(id).set(campaign)
}

for (const { id, createdAt, ...submission } of seed.submissions) {
  await db
    .collection('submissions')
    .doc(id)
    .set({ ...submission, createdAt: Timestamp.fromDate(new Date(createdAt)) })
}

console.log(
  `Seeded ${seed.users.length} users, ${seed.campaigns.length} campaigns, ${seed.submissions.length} submissions`,
)