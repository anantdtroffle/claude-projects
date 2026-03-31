/**
 * Dashboard home — overview stats and quick actions.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileText, Layers, ShoppingBag, Plus, ArrowRight, QrCode } from 'lucide-react'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const session = await getSession()
  const userId = session!.user.id

  // Fetch stats in parallel
  const [pageCount, sectionCount, itemCount, recentPages] = await Promise.all([
    prisma.page.count({ where: { userId } }),
    prisma.section.count({ where: { page: { userId } } }),
    prisma.item.count({ where: { section: { page: { userId } } } }),
    prisma.page.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      take: 5,
      select: { id: true, title: true, slug: true, isPublic: true, updatedAt: true },
    }),
  ])

  const stats = [
    { label: 'Total Pages', value: pageCount, icon: FileText, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Sections', value: sectionCount, icon: Layers, color: 'text-violet-600 bg-violet-50' },
    { label: 'Menu Items', value: itemCount, icon: ShoppingBag, color: 'text-emerald-600 bg-emerald-50' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {session!.user.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-500 text-sm mt-1">Here's what's happening with your menus.</p>
        </div>
        <Link href="/pages">
          <Button className="gap-2">
            <Plus className="h-4 w-4" /> New Page
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="border-dashed hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors">
          <Link href="/pages">
            <CardContent className="flex items-center gap-4 p-6 cursor-pointer">
              <div className="h-10 w-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <Plus className="h-5 w-5 text-indigo-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900">Create New Menu</p>
                <p className="text-sm text-gray-500">Add a new page or menu</p>
              </div>
              <ArrowRight className="h-4 w-4 text-gray-400" />
            </CardContent>
          </Link>
        </Card>

        <Card className="border-dashed hover:border-violet-300 hover:bg-violet-50/50 transition-colors">
          <Link href="/templates">
            <CardContent className="flex items-center gap-4 p-6 cursor-pointer">
              <div className="h-10 w-10 rounded-lg bg-violet-100 flex items-center justify-center">
                <QrCode className="h-5 w-5 text-violet-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900">Browse Templates</p>
                <p className="text-sm text-gray-500">Start with a pre-built layout</p>
              </div>
              <ArrowRight className="h-4 w-4 text-gray-400" />
            </CardContent>
          </Link>
        </Card>
      </div>

      {/* Recent Pages */}
      {recentPages.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold">Recent Pages</CardTitle>
            <Link href="/pages" className="text-sm text-indigo-600 hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {recentPages.map((page) => (
                <div key={page.id} className="flex items-center justify-between px-6 py-3">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{page.title}</p>
                      <p className="text-xs text-gray-400">/m/{session!.user.slug}/{page.slug}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        page.isPublic ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {page.isPublic ? 'Public' : 'Private'}
                    </span>
                    <Link href={`/pages/${page.id}`}>
                      <Button variant="ghost" size="sm" className="text-xs h-7">
                        Edit
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {pageCount === 0 && (
        <Card className="text-center py-16">
          <CardContent>
            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="font-semibold text-gray-900 mb-2">No pages yet</h3>
            <p className="text-sm text-gray-500 mb-6">
              Create your first menu or page to get started.
            </p>
            <Link href="/pages">
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Create Your First Page
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
