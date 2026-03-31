/**
 * Page editor — drag-and-drop section builder for a single page.
 */
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { PageEditor } from '@/components/builder/page-editor'

export const metadata: Metadata = { title: 'Edit Page' }

export default async function PageEditorPage({ params }: { params: { id: string } }) {
  const session = await getSession()

  const page = await prisma.page.findFirst({
    where: { id: params.id, userId: session!.user.id },
    include: {
      sections: {
        orderBy: { order: 'asc' },
        include: { items: { orderBy: { order: 'asc' } } },
      },
    },
  })

  if (!page) notFound()

  return <PageEditor page={page} userSlug={session!.user.slug} />
}
