/**
 * PATCH  /api/sections/[id]  — update section metadata
 * DELETE /api/sections/[id]  — delete section (cascades items)
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { sectionSchema } from '@/lib/validations'

async function ownedSection(id: string, userId: string) {
  return prisma.section.findFirst({
    where: { id, page: { userId } },
  })
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const section = await ownedSection(params.id, session.user.id)
  if (!section) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  try {
    const body = await req.json()
    const data = sectionSchema.partial().parse(body)

    const updated = await prisma.section.update({
      where: { id: params.id },
      data,
      include: { items: { orderBy: { order: 'asc' } } },
    })

    return NextResponse.json({ section: updated })
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return NextResponse.json({ error: err.errors[0]?.message }, { status: 422 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const section = await ownedSection(params.id, session.user.id)
  if (!section) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await prisma.section.delete({ where: { id: params.id } })
  return NextResponse.json({ success: true })
}
