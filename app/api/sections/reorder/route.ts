/**
 * POST /api/sections/reorder
 * Accepts an ordered array of section IDs and updates their `order` field.
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { sectionIds, pageId } = await req.json()
  if (!Array.isArray(sectionIds) || !pageId) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  // Verify page ownership
  const page = await prisma.page.findFirst({ where: { id: pageId, userId: session.user.id } })
  if (!page) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Batch-update orders
  await prisma.$transaction(
    sectionIds.map((id: string, index: number) =>
      prisma.section.update({ where: { id }, data: { order: index } })
    )
  )

  return NextResponse.json({ success: true })
}
