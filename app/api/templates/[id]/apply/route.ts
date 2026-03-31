/**
 * POST /api/templates/[id]/apply
 * Applies a template to a given page: creates sections + items from the template's sectionData.
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

interface TemplateSectionData {
  type: string
  title?: string
  content?: string
  items?: Array<{
    name: string
    description?: string
    price?: number
    tags?: string[]
  }>
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { pageId } = await req.json()
  if (!pageId) return NextResponse.json({ error: 'pageId is required' }, { status: 400 })

  // Verify page ownership
  const page = await prisma.page.findFirst({ where: { id: pageId, userId: session.user.id } })
  if (!page) return NextResponse.json({ error: 'Page not found' }, { status: 404 })

  const template = await prisma.template.findUnique({ where: { id: params.id } })
  if (!template) return NextResponse.json({ error: 'Template not found' }, { status: 404 })

  const sectionData = template.sectionData as unknown as TemplateSectionData[]

  // Get current max order for sections
  const lastSection = await prisma.section.findFirst({
    where: { pageId },
    orderBy: { order: 'desc' },
    select: { order: true },
  })
  let orderOffset = (lastSection?.order ?? -1) + 1

  // Create sections and items from template data
  const created = await prisma.$transaction(async (tx) => {
    const sections = []
    for (const secData of sectionData) {
      const section = await tx.section.create({
        data: {
          pageId,
          type: secData.type as any,
          title: secData.title ?? null,
          content: secData.content ?? null,
          order: orderOffset++,
          templateId: template.id,
        },
      })

      if (secData.items && secData.items.length > 0) {
        await tx.item.createMany({
          data: secData.items.map((item, idx) => ({
            sectionId: section.id,
            name: item.name,
            description: item.description ?? null,
            price: item.price ?? null,
            tags: item.tags ?? [],
            isAvailable: true,
            order: idx,
          })),
        })
      }

      sections.push(section)
    }
    return sections
  })

  return NextResponse.json({ sections: created, count: created.length })
}
