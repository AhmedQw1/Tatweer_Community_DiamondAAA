import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { app, useEmulators } from './firebase'

// The local cache makes repeat visits instant and keeps data readable offline.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

if (useEmulators) connectFirestoreEmulator(db, '127.0.0.1', 8080)
