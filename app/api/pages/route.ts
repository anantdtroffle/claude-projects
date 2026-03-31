/**
 * GET  /api/pages  — list all pages for the current user
 * POST /api/pages  — create a new page
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { pageSchema } from '@/lib/validations'

export async function GET() {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const pages = await prisma.page.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: 'desc' },
    include: {
      _count: { select: { sections: true } },
    },
  })

  return NextResponse.json({ pages })
}

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const data = pageSchema.parse(body)

    // Ensure slug is unique per user
    const existing = await prisma.page.findUnique({
      where: { userId_slug: { userId: session.user.id, slug: data.slug } },
    })
    if (existing) {
      return NextResponse.json({ error: 'You already have a page with this slug' }, { status: 400 })
    }

    const page = await prisma.page.create({
      data: {
        userId: session.user.id,
        title: data.title,
        slug: data.slug,
        description: data.description,
        coverImage: data.coverImage || null,
        isPublic: data.isPublic,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      },
    })

    return NextResponse.json({ page }, { status: 201 })
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return NextResponse.json({ error: err.errors[0]?.message }, { status: 422 })
    }
    console.error('[pages POST]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
