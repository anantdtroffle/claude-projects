/**
 * Templates library page — browse and apply pre-built templates.
 */
import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { TemplatesClient } from '@/components/dashboard/templates-client'

export const metadata: Metadata = { title: 'Templates' }

export default async function TemplatesPage() {
  const session = await getSession()

  const [templates, userPages] = await Promise.all([
    prisma.template.findMany({
      where: { isPublic: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.page.findMany({
      where: { userId: session!.user.id },
      select: { id: true, title: true },
      orderBy: { updatedAt: 'desc' },
    }),
  ])

  return <TemplatesClient templates={templates} pages={userPages} />
}
