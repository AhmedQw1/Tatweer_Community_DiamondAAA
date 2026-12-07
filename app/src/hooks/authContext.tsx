import { createContext } from 'react'
import type { User } from 'firebase/auth'

export type Role = 'visitor' | 'vendor' | 'host' | 'admin'
export type Profile = { id: string; role: Role; display_name: string | null }
export type AuthState = { user: User | null; profile: Profile | null; loading: boolean }

export const AuthCtx = createContext<AuthState>({ user: null, profile: null, loading: true })