/**
 * Augment the NextAuth session / JWT types to include our custom fields.
 */
import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      image?: string | null
      role: string
      slug: string
    }
  }

  interface User {
    role?: string
    slug?: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    userId?: string
    role?: string
    slug?: string
  }
}
