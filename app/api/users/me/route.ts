/**
 * GET  /api/users/me  — fetch the current user's profile
 * PATCH /api/users/me  — update profile fields
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { profileSchema } from '@/lib/validations'

export async function GET() {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      businessName: true,
      logo: true,
      slug: true,
      bio: true,
      phone: true,
      address: true,
      themeColor: true,
      plan: true,
      role: true,
      image: true,
    },
  })

  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ user })
}

export async function PATCH(req: Request) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const data = profileSchema.parse(body)

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data,
      select: { id: true, name: true, businessName: true, slug: true, themeColor: true },
    })

    return NextResponse.json({ user })
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return NextResponse.json({ error: err.errors[0]?.message }, { status: 422 })
    }
    console.error('[profile update]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
