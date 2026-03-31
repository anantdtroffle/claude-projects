/**
 * GET    /api/pages/[id]  — fetch a single page with sections + items
 * PATCH  /api/pages/[id]  — update page metadata
 * DELETE /api/pages/[id]  — delete page (cascades sections + items)
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { pageSchema } from '@/lib/validations'

async function ownedPage(id: string, userId: string) {
  return prisma.page.findFirst({ where: { id, userId } })
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const page = await prisma.page.findFirst({
    where: { id: params.id, userId: session.user.id },
    include: {
      sections: {
        orderBy: { order: 'asc' },
        include: { items: { orderBy: { order: 'asc' } } },
      },
    },
  })

  if (!page) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ page })
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const existing = await ownedPage(params.id, session.user.id)
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  try {
    const body = await req.json()
    const data = pageSchema.partial().parse(body)

    const page = await prisma.page.update({
      where: { id: params.id },
      data: {
        ...data,
        coverImage: data.coverImage || null,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      },
    })

    return NextResponse.json({ page })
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

  const existing = await ownedPage(params.id, session.user.id)
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await prisma.page.delete({ where: { id: params.id } })
  return NextResponse.json({ success: true })
}
