/**
 * PATCH  /api/items/[id]  — update an item
 * DELETE /api/items/[id]  — delete an item
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { itemSchema } from '@/lib/validations'

async function ownedItem(id: string, userId: string) {
  return prisma.item.findFirst({
    where: { id, section: { page: { userId } } },
  })
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const item = await ownedItem(params.id, session.user.id)
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  try {
    const body = await req.json()
    const data = itemSchema.partial().parse(body)

    const updated = await prisma.item.update({
      where: { id: params.id },
      data: {
        ...data,
        image: data.image === '' ? null : data.image,
        price: data.price ?? null,
      },
    })

    return NextResponse.json({ item: updated })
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

  const item = await ownedItem(params.id, session.user.id)
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await prisma.item.delete({ where: { id: params.id } })
  return NextResponse.json({ success: true })
}
