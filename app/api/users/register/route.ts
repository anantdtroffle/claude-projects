/**
 * POST /api/users/register
 * Creates a new user account with a hashed password.
 */
import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { registerSchema } from '@/lib/validations'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const data = registerSchema.parse(body)

    // Check for existing email
    const existingEmail = await prisma.user.findUnique({ where: { email: data.email } })
    if (existingEmail) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 400 })
    }

    // Check for existing slug
    const existingSlug = await prisma.user.findUnique({ where: { slug: data.slug } })
    if (existingSlug) {
      return NextResponse.json({ error: 'That URL is already taken' }, { status: 400 })
    }

    const passwordHash = await bcrypt.hash(data.password, 12)

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        businessName: data.businessName,
        slug: data.slug,
      },
      select: { id: true, email: true, name: true, slug: true },
    })

    return NextResponse.json({ user }, { status: 201 })
  } catch (err: any) {
    if (err.name === 'ZodError') {
      return NextResponse.json({ error: err.errors[0]?.message }, { status: 422 })
    }
    console.error('[register]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
