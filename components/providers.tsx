/**
 * Client-side providers wrapper.
 * Wraps app with SessionProvider (NextAuth) for client session access.
 */
'use client'

import { SessionProvider } from 'next-auth/react'

export function Providers({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>
}
