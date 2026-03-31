/**
 * PageEditor — top-level client component for the drag-and-drop builder.
 * Manages the list of sections with @dnd-kit/sortable for reordering.
 */
'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'

import {
  Plus,
  ArrowLeft,
  ExternalLink,
  Eye,
  EyeOff,
  Settings2,
  Loader2,
  LayoutTemplate,
} from 'lucide-react'

import { pageSchema, type PageInput } from '@/lib/validations'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SectionCard } from './section-card'

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface ItemType {
  id: string
  name: string
  description: string | null
  price: number | null
  image: string | null
  tags: string[]
  isAvailable: boolean
  order: number
}

export interface SectionType {
  id: string
  type: 'CATEGORY' | 'TEXT_BLOCK' | 'BANNER' | 'CONTACT' | 'GALLERY'
  title: string | null
  content: string | null
  order: number
  items: ItemType[]
}

interface PageEditorProps {
  page: {
    id: string
    title: string
    slug: string
    description: string | null
    isPublic: boolean
    sections: SectionType[]
  }
  userSlug: string
}

const SECTION_TYPES = [
  { value: 'CATEGORY', label: 'Category / Item List', description: 'Group of menu items' },
  { value: 'TEXT_BLOCK', label: 'Text Block', description: 'Rich text or description' },
  { value: 'BANNER', label: 'Banner / Hero', description: 'Full-width banner section' },
  { value: 'CONTACT', label: 'Contact / CTA', description: 'Contact info or call to action' },
  { value: 'GALLERY', label: 'Gallery', description: 'Image grid' },
] as const

export function PageEditor({ page, userSlug }: PageEditorProps) {
  const router = useRouter()
  const [sections, setSections] = useState<SectionType[]>(page.sections)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false)
  const [newSectionType, setNewSectionType] = useState<string>('CATEGORY')
  const [newSectionTitle, setNewSectionTitle] = useState('')
  const [isAddingSection, setIsAddingSection] = useState(false)
  const [isSavingSettings, setIsSavingSettings] = useState(false)

  // dnd-kit sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // Page settings form
  const settingsForm = useForm<PageInput>({
    resolver: zodResolver(pageSchema),
    defaultValues: {
      title: page.title,
      slug: page.slug,
      description: page.description ?? '',
      isPublic: page.isPublic,
    },
  })

  // ─── Drag end handler ───────────────────────────────────────────────────────
  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = sections.findIndex((s) => s.id === active.id)
    const newIndex = sections.findIndex((s) => s.id === over.id)
    const reordered = arrayMove(sections, oldIndex, newIndex)
    setSections(reordered)

    // Persist new order
    await fetch('/api/sections/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pageId: page.id, sectionIds: reordered.map((s) => s.id) }),
    })
  }

  // ─── Add section ───────────────────────────────────────────────────────────
  async function handleAddSection() {
    setIsAddingSection(true)
    try {
      const res = await fetch('/api/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageId: page.id,
          type: newSectionType,
          title: newSectionTitle || undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error ?? 'Failed to add section')
        return
      }
      setSections((prev) => [...prev, json.section])
      setIsAddSectionOpen(false)
      setNewSectionTitle('')
      setNewSectionType('CATEGORY')
      toast.success('Section added!')
    } finally {
      setIsAddingSection(false)
    }
  }

  // ─── Update section locally (called by SectionCard) ────────────────────────
  const handleSectionUpdate = useCallback((updated: SectionType) => {
    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)))
  }, [])

  // ─── Delete section locally ─────────────────────────────────────────────────
  const handleSectionDelete = useCallback((id: string) => {
    setSections((prev) => prev.filter((s) => s.id !== id))
  }, [])

  // ─── Duplicate section ──────────────────────────────────────────────────────
  const handleSectionDuplicate = useCallback(
    async (section: SectionType) => {
      const res = await fetch('/api/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageId: page.id,
          type: section.type,
          title: section.title ? `${section.title} (copy)` : undefined,
          content: section.content ?? undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error('Failed to duplicate section'); return }
      setSections((prev) => [...prev, json.section])
      toast.success('Section duplicated')
    },
    [page.id]
  )

  // ─── Save page settings ────────────────────────────────────────────────────
  async function onSaveSettings(data: PageInput) {
    setIsSavingSettings(true)
    try {
      const res = await fetch(`/api/pages/${page.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Failed to save'); return }
      toast.success('Page settings saved!')
      setIsSettingsOpen(false)
      router.refresh()
    } finally {
      setIsSavingSettings(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/pages">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-900 truncate">{page.title}</h1>
          <p className="text-xs text-gray-400">/m/{userSlug}/{page.slug}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={page.isPublic ? 'default' : 'secondary'} className="gap-1">
            {page.isPublic ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {page.isPublic ? 'Public' : 'Private'}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => setIsSettingsOpen(true)} className="gap-1">
            <Settings2 className="h-4 w-4" /> Settings
          </Button>
          <Link href={`/m/${userSlug}/${page.slug}`} target="_blank">
            <Button variant="outline" size="sm" className="gap-1">
              <ExternalLink className="h-4 w-4" /> Preview
            </Button>
          </Link>
        </div>
      </div>

      {/* Sections */}
      {sections.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed rounded-xl bg-gray-50">
          <LayoutTemplate className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <h3 className="font-medium text-gray-700 mb-1">No sections yet</h3>
          <p className="text-sm text-gray-400 mb-5">Add sections to start building your menu.</p>
          <Button onClick={() => setIsAddSectionOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> Add First Section
          </Button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {sections.map((section) => (
                <SectionCard
                  key={section.id}
                  section={section}
                  onUpdate={handleSectionUpdate}
                  onDelete={handleSectionDelete}
                  onDuplicate={handleSectionDuplicate}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {sections.length > 0 && (
        <Button
          variant="outline"
          className="w-full border-dashed gap-2"
          onClick={() => setIsAddSectionOpen(true)}
        >
          <Plus className="h-4 w-4" /> Add Section
        </Button>
      )}

      {/* Add Section Dialog */}
      <Dialog open={isAddSectionOpen} onOpenChange={setIsAddSectionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Section</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Section Type</Label>
              <Select value={newSectionType} onValueChange={setNewSectionType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SECTION_TYPES.map(({ value, label, description }) => (
                    <SelectItem key={value} value={value}>
                      <div>
                        <span className="font-medium">{label}</span>
                        <span className="text-muted-foreground text-xs ml-2">{description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Title (optional)</Label>
              <Input
                placeholder="e.g., Starters, Today's Specials..."
                value={newSectionTitle}
                onChange={(e) => setNewSectionTitle(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddSectionOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddSection} disabled={isAddingSection}>
              {isAddingSection && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Section
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Page Settings Dialog */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Page Settings</DialogTitle>
          </DialogHeader>
          <form onSubmit={settingsForm.handleSubmit(onSaveSettings)} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input {...settingsForm.register('title')} />
              {settingsForm.formState.errors.title && (
                <p className="text-xs text-destructive">{settingsForm.formState.errors.title.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Slug</Label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-xs text-muted-foreground">
                  /m/{userSlug}/
                </span>
                <Input className="rounded-l-none" {...settingsForm.register('slug')} />
              </div>
              {settingsForm.formState.errors.slug && (
                <p className="text-xs text-destructive">{settingsForm.formState.errors.slug.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea rows={2} {...settingsForm.register('description')} />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="isPublicSettings"
                checked={settingsForm.watch('isPublic')}
                onCheckedChange={(v) => settingsForm.setValue('isPublic', v)}
              />
              <Label htmlFor="isPublicSettings" className="cursor-pointer">
                Publicly visible
              </Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsSettingsOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSavingSettings}>
                {isSavingSettings && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Settings
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
