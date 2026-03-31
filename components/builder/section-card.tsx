/**
 * SectionCard — sortable section row with inline editing and item management.
 * Uses @dnd-kit/sortable for drag handles.
 */
'use client'

import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { toast } from 'sonner'
import {
  GripVertical,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  Copy,
  Check,
  X,
  Plus,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { ItemCard } from './item-card'
import { ItemForm } from './item-form'
import type { SectionType, ItemType } from './page-editor'

const SECTION_TYPE_LABELS: Record<string, string> = {
  CATEGORY: 'Category',
  TEXT_BLOCK: 'Text Block',
  BANNER: 'Banner',
  CONTACT: 'Contact',
  GALLERY: 'Gallery',
}

interface SectionCardProps {
  section: SectionType
  onUpdate: (section: SectionType) => void
  onDelete: (id: string) => void
  onDuplicate: (section: SectionType) => void
}

export function SectionCard({ section, onUpdate, onDelete, onDuplicate }: SectionCardProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(section.title ?? '')
  const [contentDraft, setContentDraft] = useState(section.content ?? '')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isAddItemOpen, setIsAddItemOpen] = useState(false)
  const [items, setItems] = useState<ItemType[]>(section.items)

  // dnd-kit sortable
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  // ─── Save title / content edit ─────────────────────────────────────────────
  async function saveEdit() {
    const res = await fetch(`/api/sections/${section.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: titleDraft, content: contentDraft }),
    })
    const json = await res.json()
    if (!res.ok) { toast.error('Failed to save'); return }
    onUpdate({ ...section, ...json.section, items })
    setIsEditingTitle(false)
    toast.success('Saved')
  }

  function cancelEdit() {
    setTitleDraft(section.title ?? '')
    setContentDraft(section.content ?? '')
    setIsEditingTitle(false)
  }

  // ─── Delete ────────────────────────────────────────────────────────────────
  async function handleDelete() {
    const res = await fetch(`/api/sections/${section.id}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Failed to delete'); return }
    onDelete(section.id)
    setIsDeleteOpen(false)
    toast.success('Section deleted')
  }

  // ─── Item added callback ────────────────────────────────────────────────────
  function handleItemAdded(item: ItemType) {
    const newItems = [...items, item]
    setItems(newItems)
    onUpdate({ ...section, items: newItems })
    setIsAddItemOpen(false)
  }

  // ─── Item updated callback ──────────────────────────────────────────────────
  function handleItemUpdate(updated: ItemType) {
    const newItems = items.map((i) => (i.id === updated.id ? updated : i))
    setItems(newItems)
    onUpdate({ ...section, items: newItems })
  }

  // ─── Item deleted callback ──────────────────────────────────────────────────
  function handleItemDelete(id: string) {
    const newItems = items.filter((i) => i.id !== id)
    setItems(newItems)
    onUpdate({ ...section, items: newItems })
  }

  const showItems = ['CATEGORY', 'GALLERY'].includes(section.type)
  const showContent = ['TEXT_BLOCK', 'BANNER', 'CONTACT'].includes(section.type)

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className="border rounded-xl bg-white shadow-sm overflow-hidden"
      >
        {/* Section header */}
        <div className="flex items-center gap-2 px-4 py-3 border-b bg-gray-50">
          {/* Drag handle */}
          <button
            className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 touch-none"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-5 w-5" />
          </button>

          {/* Title */}
          <div className="flex-1 min-w-0">
            {isEditingTitle ? (
              <Input
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit() }}
                className="h-7 text-sm"
                autoFocus
              />
            ) : (
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm text-gray-900 truncate">
                  {section.title ?? '(untitled)'}
                </span>
                <Badge variant="outline" className="text-xs shrink-0">
                  {SECTION_TYPE_LABELS[section.type]}
                </Badge>
                <span className="text-xs text-gray-400 shrink-0">{items.length} item{items.length !== 1 ? 's' : ''}</span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            {isEditingTitle ? (
              <>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-green-600" onClick={saveEdit}>
                  <Check className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={cancelEdit}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setIsEditingTitle(true)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => onDuplicate(section)}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50"
                  onClick={() => setIsDeleteOpen(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setIsExpanded((v) => !v)}
            >
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Section body */}
        {isExpanded && (
          <div className="p-4 space-y-3">
            {/* Text content for non-category sections */}
            {showContent && (
              <div>
                <Textarea
                  value={contentDraft}
                  onChange={(e) => setContentDraft(e.target.value)}
                  placeholder={
                    section.type === 'TEXT_BLOCK'
                      ? 'Write some text...'
                      : section.type === 'BANNER'
                      ? 'Banner tagline or headline...'
                      : 'Contact info or call-to-action text...'
                  }
                  rows={3}
                  className="text-sm"
                  onBlur={saveEdit}
                />
              </div>
            )}

            {/* Items list */}
            {showItems && (
              <>
                {items.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4">
                    No items yet. Add your first item below.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {items.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        sectionId={section.id}
                        onUpdate={handleItemUpdate}
                        onDelete={handleItemDelete}
                      />
                    ))}
                  </div>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-dashed gap-1 text-xs"
                  onClick={() => setIsAddItemOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" /> Add Item
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Delete section dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Section</DialogTitle>
            <DialogDescription>
              This will permanently delete the section &quot;{section.title}&quot; and all its items.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add item dialog */}
      <Dialog open={isAddItemOpen} onOpenChange={setIsAddItemOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Item</DialogTitle>
          </DialogHeader>
          <ItemForm sectionId={section.id} onSuccess={handleItemAdded} onCancel={() => setIsAddItemOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  )
}
