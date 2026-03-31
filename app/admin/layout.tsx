/**
 * Admin layout — restricts to SUPER_ADMIN role.
 */
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session?.user || session.user.role !== 'SUPER_ADMIN') {
    redirect('/dashboard')
  }
  return <>{children}</>
}
