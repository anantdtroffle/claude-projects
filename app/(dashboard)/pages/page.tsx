/**
 * Pages list — shows all the user's pages with create/edit/delete actions.
 */
import type { Metadata } from 'next'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { PagesClient } from '@/components/dashboard/pages-client'

export const metadata: Metadata = { title: 'My Pages' }

export default async function PagesPage() {
  const session = await getSession()

  const pages = await prisma.page.findMany({
    where: { userId: session!.user.id },
    orderBy: { updatedAt: 'desc' },
    include: { _count: { select: { sections: true } } },
  })

  return <PagesClient pages={pages} userSlug={session!.user.slug} />
}
