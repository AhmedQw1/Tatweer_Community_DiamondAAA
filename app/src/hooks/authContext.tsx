import { createContext } from 'react'
import type { User } from 'firebase/auth'

export type Role = 'visitor' | 'vendor' | 'host' | 'admin'
export type Profile = { id: string; role: Role; display_name: string | null }
export type AuthState = {
  user: User | null; profile: Profile | null; loading: boolean
  /** True once the person clicked the link in the confirmation email. */
  emailVerified: boolean
  /** Checks with Firebase whether the email has been confirmed since, and refreshes the sign-in token. */
  refreshUser: () => Promise<void>
}

export const AuthCtx = createContext<AuthState>({ user: null, profile: null, loading: true, emailVerified: false, refreshUser: async () => {} })