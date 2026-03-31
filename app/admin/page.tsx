/**
 * Super Admin panel — platform analytics, user management, template management.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, FileText, ShoppingBag, LayoutTemplate, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminTemplateManager } from '@/components/admin/template-manager'

export const metadata: Metadata = { title: 'Admin Panel' }

export default async function AdminPage() {
  const [userCount, pageCount, itemCount, templateCount, recentUsers, templates] =
    await Promise.all([
      prisma.user.count(),
      prisma.page.count(),
      prisma.item.count(),
      prisma.template.count(),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          name: true,
          email: true,
          businessName: true,
          slug: true,
          plan: true,
          role: true,
          createdAt: true,
          _count: { select: { pages: true } },
        },
      }),
      prisma.template.findMany({ orderBy: { createdAt: 'desc' } }),
    ])

  const stats = [
    { label: 'Total Users', value: userCount, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Total Pages', value: pageCount, icon: FileText, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Total Items', value: itemCount, icon: ShoppingBag, color: 'text-green-600 bg-green-50' },
    { label: 'Templates', value: templateCount, icon: LayoutTemplate, color: 'text-violet-600 bg-violet-50' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="container mx-auto px-6 py-4 flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Super Admin</h1>
            <p className="text-sm text-gray-400">Platform management</p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8 space-y-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <Card key={label}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="text-xl font-bold text-gray-900">{value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Users table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Users</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">User</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Business</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Slug</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Pages</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Plan</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {recentUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-3">
                        <p className="font-medium text-gray-900">{user.name}</p>
                        <p className="text-xs text-gray-400">{user.email}</p>
                      </td>
                      <td className="px-6 py-3 text-gray-600">{user.businessName ?? '—'}</td>
                      <td className="px-6 py-3">
                        <Link href={`/m/${user.slug}`} target="_blank" className="text-indigo-600 hover:underline">
                          /m/{user.slug}
                        </Link>
                      </td>
                      <td className="px-6 py-3 text-center">{user._count.pages}</td>
                      <td className="px-6 py-3">
                        <Badge variant={user.plan === 'PRO' ? 'default' : 'secondary'} className="text-xs">
                          {user.plan}
                        </Badge>
                      </td>
                      <td className="px-6 py-3 text-gray-400 text-xs">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Template manager */}
        <AdminTemplateManager templates={templates} />
      </div>
    </div>
  )
}
