/**
 * /m/[userSlug] — user's public profile listing all their public pages.
 */
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { prisma } from '@/lib/prisma'
import { FileText, ChevronRight } from 'lucide-react'

interface Props { params: { userSlug: string } }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = await prisma.user.findUnique({
    where: { slug: params.userSlug },
    select: { businessName: true, name: true },
  })
  if (!user) return { title: 'Not Found' }
  return { title: user.businessName ?? user.name ?? 'Menu' }
}

export default async function UserPublicProfilePage({ params }: Props) {
  const user = await prisma.user.findUnique({
    where: { slug: params.userSlug },
    select: {
      id: true,
      name: true,
      businessName: true,
      logo: true,
      bio: true,
      themeColor: true,
      pages: {
        where: { isPublic: true },
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          coverImage: true,
          _count: { select: { sections: true } },
        },
      },
    },
  })

  if (!user) notFound()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div
        className="py-12 px-4 text-center"
        style={{ backgroundColor: user.themeColor ?? '#6366f1' }}
      >
        {user.logo && (
          <div className="h-20 w-20 rounded-full overflow-hidden mx-auto mb-4 bg-white">
            <Image src={user.logo} alt={user.businessName ?? ''} width={80} height={80} className="object-cover" />
          </div>
        )}
        <h1 className="text-3xl font-bold text-white">{user.businessName ?? user.name}</h1>
        {user.bio && <p className="text-white/80 mt-2 max-w-md mx-auto text-sm">{user.bio}</p>}
      </div>

      {/* Pages list */}
      <div className="max-w-lg mx-auto px-4 py-8 space-y-3">
        {user.pages.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p>No public menus yet.</p>
          </div>
        ) : (
          user.pages.map((page) => (
            <Link key={page.id} href={`/m/${params.userSlug}/${page.slug}`}>
              <div className="bg-white rounded-xl border p-4 flex items-center gap-4 hover:shadow-md hover:border-indigo-200 transition-all">
                {page.coverImage ? (
                  <div className="h-14 w-14 rounded-lg overflow-hidden shrink-0">
                    <Image src={page.coverImage} alt={page.title} width={56} height={56} className="object-cover h-full w-full" />
                  </div>
                ) : (
                  <div className="h-14 w-14 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
                    <FileText className="h-6 w-6 text-indigo-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900">{page.title}</p>
                  {page.description && (
                    <p className="text-sm text-gray-400 truncate">{page.description}</p>
                  )}
                </div>
                <ChevronRight className="h-5 w-5 text-gray-300 shrink-0" />
              </div>
            </Link>
          ))
        )}
      </div>

      <footer className="text-center pb-8 text-xs text-gray-300">
        Powered by <span className="font-semibold">AirMenu</span>
      </footer>
    </div>
  )
}
