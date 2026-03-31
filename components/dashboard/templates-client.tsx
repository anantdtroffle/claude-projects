/**
 * TemplatesClient — shows available templates with apply-to-page functionality.
 */
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { LayoutTemplate, Loader2, Check } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface Template {
  id: string
  name: string
  description: string | null
  category: string
  thumbnail: string | null
  sectionData: any
}

interface Page { id: string; title: string }

interface TemplatesClientProps {
  templates: Template[]
  pages: Page[]
}

const CATEGORY_COLORS: Record<string, string> = {
  restaurant: 'bg-orange-100 text-orange-700',
  cafe: 'bg-amber-100 text-amber-700',
  services: 'bg-blue-100 text-blue-700',
  retail: 'bg-purple-100 text-purple-700',
}

export function TemplatesClient({ templates, pages }: TemplatesClientProps) {
  const router = useRouter()
  const [selected, setSelected] = useState<Template | null>(null)
  const [targetPageId, setTargetPageId] = useState('')
  const [isApplying, setIsApplying] = useState(false)
  const [appliedTemplates, setAppliedTemplates] = useState<string[]>([])

  async function handleApply() {
    if (!selected || !targetPageId) return
    setIsApplying(true)
    try {
      const res = await fetch(`/api/templates/${selected.id}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageId: targetPageId }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error ?? 'Failed to apply template')
        return
      }
      setAppliedTemplates((prev) => [...prev, selected.id])
      toast.success(`Applied "${selected.name}" — ${json.count} section(s) added!`)
      setSelected(null)
      router.push(`/pages/${targetPageId}`)
    } finally {
      setIsApplying(false)
    }
  }

  // Group by category
  const grouped = templates.reduce<Record<string, Template[]>>((acc, t) => {
    ;(acc[t.category] = acc[t.category] ?? []).push(t)
    return acc
  }, {})

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Template Library</h1>
        <p className="text-sm text-gray-500 mt-1">
          Pick a template to quickly add sections to any of your pages.
        </p>
      </div>

      {templates.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <LayoutTemplate className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="font-medium">No templates available yet</p>
          <p className="text-sm mt-1">Check back later or contact your admin.</p>
        </div>
      ) : (
        Object.entries(grouped).map(([category, items]) => (
          <div key={category}>
            <div className="flex items-center gap-2 mb-4">
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                  CATEGORY_COLORS[category] ?? 'bg-gray-100 text-gray-700'
                }`}
              >
                {category}
              </span>
              <span className="text-xs text-gray-400">{items.length} template{items.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((template) => {
                const sections = (template.sectionData as any[]) ?? []
                const applied = appliedTemplates.includes(template.id)
                return (
                  <Card key={template.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center mb-3">
                        <LayoutTemplate className="h-5 w-5 text-indigo-500" />
                      </div>
                      <h3 className="font-semibold text-gray-900 mb-1">{template.name}</h3>
                      {template.description && (
                        <p className="text-xs text-gray-500 mb-3">{template.description}</p>
                      )}
                      <p className="text-xs text-gray-400 mb-4">
                        {sections.length} section{sections.length !== 1 ? 's' : ''}
                      </p>
                      <Button
                        size="sm"
                        className="w-full gap-1"
                        variant={applied ? 'outline' : 'default'}
                        onClick={() => {
                          setSelected(template)
                          setTargetPageId(pages[0]?.id ?? '')
                        }}
                        disabled={pages.length === 0}
                      >
                        {applied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-green-500" /> Applied
                          </>
                        ) : (
                          'Use Template'
                        )}
                      </Button>
                      {pages.length === 0 && (
                        <p className="text-xs text-gray-400 text-center mt-2">
                          Create a page first
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        ))
      )}

      {/* Apply dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply Template</DialogTitle>
            <DialogDescription>
              Choose which page to add &quot;{selected?.name}&quot; sections to.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Select value={targetPageId} onValueChange={setTargetPageId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a page..." />
              </SelectTrigger>
              <SelectContent>
                {pages.map((page) => (
                  <SelectItem key={page.id} value={page.id}>
                    {page.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button onClick={handleApply} disabled={isApplying || !targetPageId}>
              {isApplying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Apply Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
