/**
 * POST /api/sections — create a new section in a page
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { sectionSchema } from '@/lib/validations'

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { pageId, ...sectionData } = body
    const data = sectionSchema.parse(sectionData)

    // Verify ownership of the page
    const page = await prisma.page.findFirst({ where: { id: pageId, userId: session.user.id } })
    if (!page) return NextResponse.json({ error: 'Page not found' }, { status: 404 })

    // Determine next order value
    const lastSection = await prisma.section.findFirst({
      where: { pageId },
      orderBy: { order: 'desc' },
      select: { order: true },
    })

    const section = await prisma.section.create({
      data: {
        pageId,
        type: data.type,
        title: data.title,
        content: data.content,
        order: (lastSection?.order ?? -1) + 1,
      },
      include: { items: true },
    })

    return NextResponse.json({ section }, { status: 201 })
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return NextResponse.json({ error: err.errors[0]?.message }, { status: 422 })
    }
    console.error('[sections POST]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
