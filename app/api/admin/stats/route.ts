/**
 * GET /api/admin/stats — platform-wide analytics (super admin only)
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const session = await getSession()
  if (!session?.user || session.user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const [users, pages, items, templates] = await Promise.all([
    prisma.user.count(),
    prisma.page.count(),
    prisma.item.count(),
    prisma.template.count(),
  ])

  return NextResponse.json({ users, pages, items, templates })
}
