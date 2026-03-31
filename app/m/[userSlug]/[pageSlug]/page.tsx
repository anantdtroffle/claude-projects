/**
 * /m/[userSlug]/[pageSlug] — the public-facing menu/page for a specific page.
 * Mobile-first, beautiful design with QR code generator.
 */
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { prisma } from '@/lib/prisma'
import { formatPrice, getTagColor } from '@/lib/utils'
import { QrCodeSection } from '@/components/public/qr-code-section'

interface Props {
  params: { userSlug: string; pageSlug: string }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getPageData(params)
  if (!data) return { title: 'Not Found' }
  return {
    title: `${data.page.title} — ${data.user.businessName ?? data.user.name}`,
    description: data.page.description ?? undefined,
  }
}

async function getPageData(params: { userSlug: string; pageSlug: string }) {
  const user = await prisma.user.findUnique({
    where: { slug: params.userSlug },
    select: { id: true, name: true, businessName: true, logo: true, themeColor: true, slug: true },
  })
  if (!user) return null

  const page = await prisma.page.findFirst({
    where: { userId: user.id, slug: params.pageSlug, isPublic: true },
    include: {
      sections: {
        orderBy: { order: 'asc' },
        include: { items: { where: { isAvailable: true }, orderBy: { order: 'asc' } } },
      },
    },
  })
  if (!page) return null

  // Honor scheduled visibility
  if (page.scheduledAt && new Date(page.scheduledAt) > new Date()) return null

  return { user, page }
}

export default async function PublicPageView({ params }: Props) {
  const data = await getPageData(params)
  if (!data) notFound()
  const { user, page } = data
  const themeColor = user.themeColor ?? '#6366f1'
  const pageUrl = `${process.env.NEXT_PUBLIC_APP_URL}/m/${user.slug}/${page.slug}`

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Hero header */}
      <div className="relative" style={{ backgroundColor: themeColor }}>
        {page.coverImage && (
          <div className="absolute inset-0 overflow-hidden">
            <Image src={page.coverImage} alt={page.title} fill className="object-cover opacity-20" />
          </div>
        )}
        <div className="relative px-4 py-10 text-center text-white">
          {user.logo && (
            <div className="h-14 w-14 rounded-full overflow-hidden mx-auto mb-3 border-2 border-white/30">
              <Image src={user.logo} alt={user.businessName ?? ''} width={56} height={56} className="object-cover" />
            </div>
          )}
          <p className="text-sm text-white/70 font-medium mb-1">{user.businessName ?? user.name}</p>
          <h1 className="text-2xl font-bold">{page.title}</h1>
          {page.description && <p className="text-white/80 mt-2 text-sm max-w-sm mx-auto">{page.description}</p>}
        </div>
      </div>

      {/* Sections */}
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-6">
        {page.sections.map((section) => (
          <div key={section.id}>
            {/* CATEGORY section */}
            {section.type === 'CATEGORY' && (
              <div>
                {section.title && (
                  <h2 className="text-lg font-bold text-gray-900 mb-3 pb-2 border-b">
                    {section.title}
                  </h2>
                )}
                <div className="space-y-3">
                  {section.items.map((item) => (
                    <div key={item.id} className="bg-white rounded-xl border p-4 flex gap-3">
                      {item.image && (
                        <div className="h-16 w-16 rounded-lg overflow-hidden shrink-0">
                          <Image src={item.image} alt={item.name} width={64} height={64} className="object-cover h-full w-full" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-gray-900">{item.name}</p>
                          {item.price != null && (
                            <span className="font-bold text-indigo-600 shrink-0" style={{ color: themeColor }}>
                              {formatPrice(item.price)}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-sm text-gray-500 mt-0.5">{item.description}</p>
                        )}
                        {item.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {item.tags.map((tag) => (
                              <span key={tag} className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${getTagColor(tag)}`}>
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TEXT_BLOCK section */}
            {section.type === 'TEXT_BLOCK' && section.content && (
              <div className="bg-white rounded-xl border p-5">
                {section.title && <h2 className="font-bold text-gray-900 mb-2">{section.title}</h2>}
                <p className="text-gray-600 text-sm whitespace-pre-wrap">{section.content}</p>
              </div>
            )}

            {/* BANNER section */}
            {section.type === 'BANNER' && (
              <div
                className="rounded-xl p-6 text-white text-center"
                style={{ backgroundColor: themeColor }}
              >
                {section.title && <h2 className="text-xl font-bold mb-1">{section.title}</h2>}
                {section.content && <p className="text-white/80 text-sm">{section.content}</p>}
              </div>
            )}

            {/* CONTACT section */}
            {section.type === 'CONTACT' && (
              <div className="bg-white rounded-xl border p-5 text-center">
                {section.title && <h2 className="font-bold text-gray-900 mb-2">{section.title}</h2>}
                {section.content && (
                  <p className="text-gray-600 text-sm whitespace-pre-wrap">{section.content}</p>
                )}
              </div>
            )}
          </div>
        ))}

        {/* QR Code section */}
        <QrCodeSection url={pageUrl} title={page.title} themeColor={themeColor} />
      </div>

      <footer className="text-center mt-10 text-xs text-gray-300">
        Powered by <span className="font-semibold">AirMenu</span>
      </footer>
    </div>
  )
}
