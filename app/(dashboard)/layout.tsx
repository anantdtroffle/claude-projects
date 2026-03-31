/**
 * Dashboard layout — requires authentication. Renders the sidebar + top bar.
 */
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { Sidebar } from '@/components/dashboard/sidebar'
import { TopBar } from '@/components/dashboard/top-bar'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session?.user) redirect('/login')

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar user={session.user} />
      <div className="flex-1 flex flex-col lg:ml-64">
        <TopBar user={session.user} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  )
}
