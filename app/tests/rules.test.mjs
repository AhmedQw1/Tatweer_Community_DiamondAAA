// Security rule tests. Run with: npm run test:rules (needs Java for the Firestore emulator).
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, getDocs, collection, query, where, writeBatch, serverTimestamp, deleteDoc, addDoc } from 'firebase/firestore'

const env = await initializeTestEnvironment({
  projectId: 'demo-aldhafra',
  firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
})
const day = Math.floor((Date.now() + 4 * 3600e3) / 86400e3)
const CODE = 'abcdefghijklmnopqrst'
// The live QR code: SHA-256 of the secret and the 30-second window, as the vendor's phone makes it.
const live = (secret = CODE, shift = 0) => createHash('sha256').update(`${secret}:${Math.floor(Date.now() / 30000) + shift}`).digest('hex')
await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore()
  await setDoc(doc(db, 'users/alice'), { role: 'visitor', display_name: 'Alice' })
  await setDoc(doc(db, 'users/vend'), { role: 'vendor', display_name: 'V' })
  await setDoc(doc(db, 'users/vend2'), { role: 'vendor', display_name: 'V2' })
  await setDoc(doc(db, 'users/boss'), { role: 'admin', display_name: 'B' })
  await setDoc(doc(db, 'vendors/vend'), { name: 'Date Shop', verification_tier: 'registered', lat: 23.1, lng: 53.7, category: 'dates', village: 'Liwa' })
  await setDoc(doc(db, 'vendors/vend2'), { name: 'Unverified', verification_tier: 'registered', lat: 23.1, lng: 53.7, category: 'dates', village: 'Liwa' })
})
// Everyone here has confirmed their email, except where a test says otherwise.
const confirmed = { email_verified: true }
const alice = env.authenticatedContext('alice', confirmed).firestore()
const vend = env.authenticatedContext('vend', confirmed).firestore()
const boss = env.authenticatedContext('boss', confirmed).firestore()
const anon = env.unauthenticatedContext().firestore()

let pass = 0, fail = 0
async function t(name, p) { try { await p; pass++; console.log('ok  ', name) } catch (e) { fail++; console.log('FAIL', name, e.message?.slice(0, 200)) } }

function checkin(db, { vendorId = 'vend', d = day, code = live(), name = 'Date Shop', withVisit = true, id } = {}) {
  const b = writeBatch(db)
  b.set(doc(db, `users/alice/checkins/${id ?? `${vendorId}_${d}`}`), { vendorId, vendorName: name, day: d, code, createdAt: serverTimestamp() })
  if (withVisit) b.set(doc(db, `vendors/${vendorId}/visits/alice_${d}`), { visitor: 'alice', day: d, createdAt: serverTimestamp() })
  return b.commit()
}

// Vendor secret
await t('vendor creates own secret', assertSucceeds(setDoc(doc(vend, 'vendor_secrets/vend'), { code: CODE, updatedAt: serverTimestamp() })))
await t('visitor cannot read secret', assertFails(getDoc(doc(alice, 'vendor_secrets/vend'))))
await t('visitor cannot write secret', assertFails(setDoc(doc(alice, 'vendor_secrets/alice'), { code: CODE })))
await t('vendor cannot write other secret', assertFails(setDoc(doc(vend, 'vendor_secrets/vend2'), { code: CODE })))

// Unverified vendor
await t('anon cannot read unverified vendor', assertFails(getDoc(doc(anon, 'vendors/vend'))))
await t('checkin refused while vendor unverified', assertFails(checkin(alice)))

// Admin approves
await t('vendor cannot self-verify', assertFails(updateDoc(doc(vend, 'vendors/vend'), { verification_tier: 'verified' })))
await t('admin verifies', assertSucceeds(updateDoc(doc(boss, 'vendors/vend'), { verification_tier: 'verified' })))
await t('anon lists verified vendors (Explore query)', assertSucceeds(getDocs(query(collection(anon, 'vendors'), where('verification_tier', 'in', ['verified', 'producer'])))))
const liveList = await getDocs(query(collection(anon, 'vendors'), where('verification_tier', 'in', ['verified', 'producer'])))
await t('Explore query returns approved vendor only', liveList.docs.map((d) => d.id).join() === 'vend' ? Promise.resolve() : Promise.reject(new Error(liveList.docs.map((d) => d.id).join())))
await t('anon cannot list all vendors', assertFails(getDocs(collection(anon, 'vendors'))))
await t('admin lists all vendors', assertSucceeds(getDocs(collection(boss, 'vendors'))))

// Forgery attempts
await t('wrong code refused', assertFails(checkin(alice, { code: 'zzzzzzzzzzzzzzzzzzzz' })))
await t('the raw secret (an old printed QR) refused', assertFails(checkin(alice, { code: CODE })))
await t('code from a few minutes ago (a shared photo) refused', assertFails(checkin(alice, { code: live(CODE, -6) })))
await t('code from the future refused', assertFails(checkin(alice, { code: live(CODE, 4) })))
await t('code made with a guessed secret refused', assertFails(checkin(alice, { code: live('guessguessguessguess') })))
await t('wrong day refused', assertFails(checkin(alice, { d: day - 1 })))
await t('fake vendor name refused', assertFails(checkin(alice, { name: 'Other' })))
await t('bad doc id refused', assertFails(checkin(alice, { id: 'vend_x' })))
await t('extra field (points) refused', assertFails(setDoc(doc(alice, `users/alice/checkins/vend_${day}`), { vendorId: 'vend', vendorName: 'Date Shop', day, code: CODE, createdAt: serverTimestamp(), points: 9999 })))
await t('visit without checkin refused', assertFails(setDoc(doc(alice, `vendors/vend/visits/alice_${day}`), { visitor: 'alice', day, createdAt: serverTimestamp() })))
await t('vendor cannot check in (not a visitor)', assertFails((() => { const b = writeBatch(vend); b.set(doc(vend, `users/vend/checkins/vend_${day}`), { vendorId: 'vend', vendorName: 'Date Shop', day, code: CODE, createdAt: serverTimestamp() }); return b.commit() })()))
await t('cannot write checkin into another user', assertFails(setDoc(doc(vend, `users/alice/checkins/vend_${day}`), { vendorId: 'vend', vendorName: 'Date Shop', day, code: CODE, createdAt: serverTimestamp() })))

// Real check-in
await t('code from the last minute (slow connection) accepted', assertSucceeds(checkin(alice, { code: live(CODE, -1) })))
await env.withSecurityRulesDisabled(async (ctx) => {
  await deleteDoc(doc(ctx.firestore(), `users/alice/checkins/vend_${day}`))
  await deleteDoc(doc(ctx.firestore(), `vendors/vend/visits/alice_${day}`))
})
await t('valid checkin + visit succeeds', assertSucceeds(checkin(alice)))
await t('second checkin same day refused', assertFails(checkin(alice)))
await t('second checkin same day without visit refused', assertFails(checkin(alice, { withVisit: false })))
await t('checkin cannot be deleted', assertFails(deleteDoc(doc(alice, `users/alice/checkins/vend_${day}`))))
await t('visitor reads own checkins', assertSucceeds(getDocs(collection(alice, 'users/alice/checkins'))))
await t('vendor cannot read visitor checkins', assertFails(getDocs(collection(vend, 'users/alice/checkins'))))
await t('vendor reads own visits', assertSucceeds(getDocs(collection(vend, 'vendors/vend/visits'))))
await t('visitor cannot read vendor visits', assertFails(getDocs(collection(alice, 'vendors/vend/visits'))))

// Etihad Rail bonus: one a day, only for today, only at a shop with a check-in today
const rail = (db, { uid = 'alice', d = day, vendorId = 'vend', id = String(d), extra = {} } = {}) =>
  setDoc(doc(db, `users/${uid}/rail/${id}`), { vendorId, day: d, createdAt: serverTimestamp(), ...extra })
await t('rail bonus at a shop without a check-in today refused', assertFails(rail(alice, { vendorId: 'vend2' })))
await t('rail bonus for another day refused', assertFails(rail(alice, { d: day - 1 })))
await t('rail bonus with wrong id refused', assertFails(rail(alice, { id: 'x' })))
await t('rail bonus with extra points refused', assertFails(rail(alice, { extra: { points: 999 } })))
await t('rail bonus for someone else refused', assertFails(rail(vend, { uid: 'alice' })))
await t('rail bonus after a check-in succeeds', assertSucceeds(rail(alice)))
await t('second rail bonus the same day refused', assertFails(rail(alice)))
await t('rail bonus cannot be deleted', assertFails(deleteDoc(doc(alice, `users/alice/rail/${day}`))))
await t('visitor reads own rail bonuses', assertSucceeds(getDocs(collection(alice, 'users/alice/rail'))))
await t('vendor cannot read visitor rail bonuses', assertFails(getDocs(collection(vend, 'users/alice/rail'))))

// Code rotation invalidates old QR
await t('vendor rotates code', assertSucceeds(setDoc(doc(vend, 'vendor_secrets/vend'), { code: 'NEWCODE1234567890abc', updatedAt: serverTimestamp() })))

// Admin revokes -> disappears from Explore
await t('admin revokes', assertSucceeds(updateDoc(doc(boss, 'vendors/vend'), { verification_tier: 'registered' })))
const after = await getDocs(query(collection(anon, 'vendors'), where('verification_tier', 'in', ['verified', 'producer'])))
await t('revoked vendor gone from Explore', after.size === 0 ? Promise.resolve() : Promise.reject(new Error(String(after.size))))
await t('unverified vendor edits own details', assertSucceeds(updateDoc(doc(vend, 'vendors/vend'), { story: 'hi', lat: 23.2, name_ar: 'متجر التمر', story_ar: 'مرحبا' })))
await t('name longer than 80 characters refused', assertFails(updateDoc(doc(vend, 'vendors/vend'), { name: 'x'.repeat(81) })))

// Photos
const TINY = 'data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'
await t('unverified vendor sets a cover thumb', assertSucceeds(updateDoc(doc(vend, 'vendors/vend'), { thumb: TINY })))
await t('thumb that is not an image refused', assertFails(updateDoc(doc(vend, 'vendors/vend'), { thumb: 'javascript:alert(1)' })))
await t('unverified vendor saves a full photo', assertSucceeds(setDoc(doc(vend, 'vendor_photos/vend'), { data: TINY, updatedAt: serverTimestamp() })))
await t('photo over the size limit refused', assertFails(setDoc(doc(vend, 'vendor_photos/vend'), { data: TINY + 'A'.repeat(400000), updatedAt: serverTimestamp() })))
await t('anon cannot see photo of unverified shop', assertFails(getDoc(doc(anon, 'vendor_photos/vend'))))
await t('vendor cannot set another shop photo', assertFails(setDoc(doc(vend, 'vendor_photos/vend2'), { data: TINY, updatedAt: serverTimestamp() })))

// Re-check after changes: once verified, edits wait for an admin
await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), 'vendors/vend'), { verification_tier: 'verified' }))
await t('anon sees photo of verified shop', assertSucceeds(getDoc(doc(anon, 'vendor_photos/vend'))))
await t('verified vendor cannot rename the live listing directly', assertFails(updateDoc(doc(vend, 'vendors/vend'), { name: 'Totally Different Shop' })))
await t('verified vendor cannot change photo directly', assertFails(setDoc(doc(vend, 'vendor_photos/vend'), { data: TINY, updatedAt: serverTimestamp() })))
await t('verified vendor sends changes for review', assertSucceeds(setDoc(doc(vend, 'vendor_changes/vend'), { changes: { name: 'Liwa Date Shop', name_ar: 'متجر تمر ليوا', photo: TINY }, status: 'pending', createdAt: serverTimestamp() })))
await t('changes cannot include the verification level', assertFails(setDoc(doc(vend, 'vendor_changes/vend'), { changes: { verification_tier: 'producer' }, status: 'pending', createdAt: serverTimestamp() })))
await t('changes cannot arrive already approved', assertFails(setDoc(doc(vend, 'vendor_changes/vend'), { changes: { name: 'X' }, status: 'approved', createdAt: serverTimestamp() })))
await t('visitor cannot read pending changes', assertFails(getDoc(doc(alice, 'vendor_changes/vend'))))
await t('unverified vendor has no review queue (edits directly)', assertFails(setDoc(doc(env.authenticatedContext('vend2', confirmed).firestore(), 'vendor_changes/vend2'), { changes: { name: 'X' }, status: 'pending', createdAt: serverTimestamp() })))
await t('admin lists pending changes', assertSucceeds(getDocs(collection(boss, 'vendor_changes'))))
await t('admin declines with a reason', assertSucceeds(updateDoc(doc(boss, 'vendor_changes/vend'), { status: 'declined', reason: 'Name does not match the licence', reviewerId: 'boss', decidedAt: serverTimestamp() })))
await t('vendor cannot mark own change approved', assertFails(updateDoc(doc(vend, 'vendor_changes/vend'), { status: 'approved' })))
await t('vendor sends changes again', assertSucceeds(setDoc(doc(vend, 'vendor_changes/vend'), { changes: { name: 'Liwa Date Shop' }, status: 'pending', createdAt: serverTimestamp() })))
await t('admin approves: listing updated and change removed together', assertSucceeds((() => { const b = writeBatch(boss); b.update(doc(boss, 'vendors/vend'), { name: 'Liwa Date Shop' }); b.delete(doc(boss, 'vendor_changes/vend')); return b.commit() })()))
await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), 'vendors/vend'), { verification_tier: 'registered', name: 'Date Shop' }))

// Email confirmation
const unconfirmed = env.authenticatedContext('vend2').firestore()
await t('vendor with unconfirmed email cannot ask to be verified', assertFails(addDoc(collection(unconfirmed, 'verification_requests'), { vendorId: 'vend2', vendorName: 'Unverified', route: 'licence', reference_text: 'x', status: 'pending', createdAt: serverTimestamp() })))
await t('vendor with confirmed email asks to be verified', assertSucceeds(addDoc(collection(env.authenticatedContext('vend2', confirmed).firestore(), 'verification_requests'), { vendorId: 'vend2', vendorName: 'Unverified', route: 'licence', reference_text: 'x', status: 'pending', createdAt: serverTimestamp() })))
const unconfirmedAlice = env.authenticatedContext('alice').firestore()
const post = (db) => { const b = writeBatch(db); b.set(doc(collection(db, 'posts')), { authorId: 'alice', authorName: 'Alice', authorRole: 'visitor', type: 'tip', body: 'Go at sunrise', place: null, createdAt: serverTimestamp(), hidden: false, pinned: false, official: false }); b.set(doc(db, 'post_limits/alice'), { last: serverTimestamp() }); return b.commit() }
await t('unconfirmed email cannot post on the board', assertFails(post(unconfirmedAlice)))
await t('confirmed email posts on the board', assertSucceeds(post(alice)))
await t('unconfirmed visitor can still use rewards', assertSucceeds(addDoc(collection(unconfirmedAlice, 'users/alice/redemptions'), { reward: 'coffee', cost: 100, createdAt: serverTimestamp() })))

// Account type: fixing a wrong sign-up choice, never self-promotion
await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore()
  await setDoc(doc(db, 'users/newv'), { role: 'vendor', display_name: 'New' })
  await setDoc(doc(db, 'users/oldhost'), { role: 'host', display_name: 'H' })
})
const newv = env.authenticatedContext('newv').firestore()
const oldhost = env.authenticatedContext('oldhost').firestore()
const bob = env.authenticatedContext('bob').firestore()
await t('sign up as visitor', assertSucceeds(setDoc(doc(bob, 'users/bob'), { role: 'visitor', display_name: 'Bob', lang: 'en', createdAt: serverTimestamp() })))
await t('cannot sign up as admin', assertFails(setDoc(doc(env.authenticatedContext('eve').firestore(), 'users/eve'), { role: 'admin', display_name: 'E' })))
await t('cannot sign up as youth host any more', assertFails(setDoc(doc(env.authenticatedContext('hal').firestore(), 'users/hal'), { role: 'host', display_name: 'H' })))
await t('visitor switches to vendor', assertSucceeds(updateDoc(doc(bob, 'users/bob'), { role: 'vendor' })))
await t('vendor without a shop switches to visitor', assertSucceeds(updateDoc(doc(newv, 'users/newv'), { role: 'visitor' })))
await t('old youth host switches to vendor', assertSucceeds(updateDoc(doc(oldhost, 'users/oldhost'), { role: 'vendor' })))
await t('visitor cannot make self admin', assertFails(updateDoc(doc(alice, 'users/alice'), { role: 'admin' })))
await t('cannot switch role and rename in one go', assertFails(updateDoc(doc(alice, 'users/alice'), { role: 'vendor', display_name: 'x' })))
await t('vendor with a shop cannot switch to visitor', assertFails(updateDoc(doc(vend, 'users/vend'), { role: 'visitor' })))
await t('cannot switch another user', assertFails(updateDoc(doc(alice, 'users/bob'), { role: 'visitor' })))
await t('admin changes a role', assertSucceeds(updateDoc(doc(boss, 'users/newv'), { role: 'vendor' })))

// Rewards
await t('visitor uses a reward at its real cost', assertSucceeds(addDoc(collection(alice, 'users/alice/redemptions'), { reward: 'coffee', cost: 100, createdAt: serverTimestamp() })))
await t('reward with a fake cost refused', assertFails(addDoc(collection(alice, 'users/alice/redemptions'), { reward: 'stay', cost: 1, createdAt: serverTimestamp() })))
await t('unknown reward refused', assertFails(addDoc(collection(alice, 'users/alice/redemptions'), { reward: 'car', cost: 100, createdAt: serverTimestamp() })))
await t('vendor cannot use rewards', assertFails(addDoc(collection(vend, 'users/vend/redemptions'), { reward: 'coffee', cost: 100, createdAt: serverTimestamp() })))
await t('cannot use reward for someone else', assertFails(addDoc(collection(vend, 'users/alice/redemptions'), { reward: 'coffee', cost: 100, createdAt: serverTimestamp() })))
await t('new dates reward at its real cost', assertSucceeds(addDoc(collection(alice, 'users/alice/redemptions'), { reward: 'dates', cost: 250, createdAt: serverTimestamp() })))
await t('craft at its old cost refused', assertFails(addDoc(collection(alice, 'users/alice/redemptions'), { reward: 'craft', cost: 200, createdAt: serverTimestamp() })))
const used = await getDocs(collection(alice, 'users/alice/redemptions'))
await t('used reward cannot be deleted', assertFails(deleteDoc(used.docs[0].ref)))

// Admin approves from the Vendors tab and closes the open request in the same batch
await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'verification_requests/r1'), { vendorId: 'vend2', vendorName: 'Unverified', route: 'licence', reference_text: 'x', status: 'pending' }))
const openReqs = await getDocs(query(collection(boss, 'verification_requests'), where('vendorId', '==', 'vend2'), where('status', '==', 'pending')))
await t('admin finds the open request', openReqs.size >= 1 ? Promise.resolve() : Promise.reject(new Error(String(openReqs.size))))
await t('admin approves vendor and closes request together', assertSucceeds((() => { const b = writeBatch(boss); b.update(doc(boss, 'vendors/vend2'), { verification_tier: 'verified' }); openReqs.forEach((r) => b.update(r.ref, { status: 'verified', reason: '', reviewerId: 'boss', decidedAt: serverTimestamp() })); return b.commit() })()))

console.log(`\n${pass} passed, ${fail} failed`)
await env.cleanup()
process.exit(fail ? 1 : 0)
