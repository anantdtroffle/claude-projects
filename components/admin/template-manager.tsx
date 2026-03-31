/**
 * AdminTemplateManager — create and manage global templates (admin only).
 */
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Plus, LayoutTemplate, Loader2, Trash2 } from 'lucide-react'

import { templateSchema, type TemplateInput } from '@/lib/validations'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'

interface Template {
  id: string
  name: string
  category: string
  description: string | null
  isPublic: boolean
}

interface AdminTemplateManagerProps {
  templates: Template[]
}

const DEFAULT_SECTION_DATA = JSON.stringify(
  [
    {
      type: 'CATEGORY',
      title: 'Starters',
      items: [
        { name: 'Sample Item 1', description: 'A delicious starter', price: 8.99, tags: ['popular'] },
        { name: 'Sample Item 2', description: 'Another great choice', price: 7.50, tags: ['veg'] },
      ],
    },
  ],
  null,
  2
)

export function AdminTemplateManager({ templates: initialTemplates }: AdminTemplateManagerProps) {
  const router = useRouter()
  const [templates, setTemplates] = useState(initialTemplates)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [sectionDataText, setSectionDataText] = useState(DEFAULT_SECTION_DATA)
  const [jsonError, setJsonError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TemplateInput>({
    resolver: zodResolver(templateSchema),
    defaultValues: { isPublic: true, sectionData: [] },
  })

  async function onSubmit(data: TemplateInput) {
    // Validate JSON
    try {
      const parsed = JSON.parse(sectionDataText)
      data.sectionData = parsed
      setJsonError('')
    } catch {
      setJsonError('Invalid JSON in section data')
      return
    }

    const res = await fetch('/api/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json.error ?? 'Failed to create template')
      return
    }
    setTemplates((prev) => [json.template, ...prev])
    toast.success('Template created!')
    setIsCreateOpen(false)
    reset()
    setSectionDataText(DEFAULT_SECTION_DATA)
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/templates/${id}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Failed to delete'); return }
    setTemplates((prev) => prev.filter((t) => t.id !== id))
    toast.success('Template deleted')
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-base">Templates</CardTitle>
        <Button size="sm" onClick={() => setIsCreateOpen(true)} className="gap-1">
          <Plus className="h-4 w-4" /> New Template
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        {templates.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <LayoutTemplate className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No templates yet</p>
          </div>
        ) : (
          <div className="divide-y">
            {templates.map((t) => (
              <div key={t.id} className="flex items-center justify-between px-6 py-3">
                <div>
                  <p className="font-medium text-sm text-gray-900">{t.name}</p>
                  <p className="text-xs text-gray-400">{t.category} · {t.isPublic ? 'Public' : 'Private'}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-red-500 hover:bg-red-50"
                  onClick={() => handleDelete(t.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Template</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Name *</Label>
                <Input placeholder="Indian Starter Pack" {...register('name')} />
                {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div className="space-y-1">
                <Label>Category *</Label>
                <Input placeholder="restaurant" {...register('category')} />
                {errors.category && <p className="text-xs text-destructive">{errors.category.message}</p>}
              </div>
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Input placeholder="Brief description of this template" {...register('description')} />
            </div>
            <div className="space-y-1">
              <Label>Section Data (JSON) *</Label>
              <Textarea
                rows={10}
                value={sectionDataText}
                onChange={(e) => setSectionDataText(e.target.value)}
                className="font-mono text-xs"
                placeholder="JSON array of sections..."
              />
              {jsonError && <p className="text-xs text-destructive">{jsonError}</p>}
              <p className="text-xs text-gray-400">
                Array of sections: {'{'} type, title, content, items: [{'{'}name, description, price, tags{'}'}] {'}'}
              </p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Template
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
