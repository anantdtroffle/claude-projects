/**
 * POST /api/items — create a new item in a section
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { itemSchema } from '@/lib/validations'

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { sectionId, ...itemData } = body
    const data = itemSchema.parse(itemData)

    // Verify ownership via section → page → user
    const section = await prisma.section.findFirst({
      where: { id: sectionId, page: { userId: session.user.id } },
    })
    if (!section) return NextResponse.json({ error: 'Section not found' }, { status: 404 })

    const lastItem = await prisma.item.findFirst({
      where: { sectionId },
      orderBy: { order: 'desc' },
      select: { order: true },
    })

    const item = await prisma.item.create({
      data: {
        sectionId,
        name: data.name,
        description: data.description,
        price: data.price ?? null,
        image: data.image || null,
        tags: data.tags,
        isAvailable: data.isAvailable,
        order: (lastItem?.order ?? -1) + 1,
      },
    })

    return NextResponse.json({ item }, { status: 201 })
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return NextResponse.json({ error: err.errors[0]?.message }, { status: 422 })
    }
    console.error('[items POST]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
