/**
 * ItemCard — inline display of a single menu item with edit/delete actions.
 */
'use client'

import { useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { Pencil, Trash2 } from 'lucide-react'

import { formatPrice, getTagColor } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ItemForm } from './item-form'
import type { ItemType } from './page-editor'

interface ItemCardProps {
  item: ItemType
  sectionId: string
  onUpdate: (item: ItemType) => void
  onDelete: (id: string) => void
}

export function ItemCard({ item, sectionId, onUpdate, onDelete }: ItemCardProps) {
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [available, setAvailable] = useState(item.isAvailable)

  async function toggleAvailability(value: boolean) {
    setAvailable(value)
    const res = await fetch(`/api/items/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isAvailable: value }),
    })
    if (!res.ok) {
      setAvailable(!value)
      toast.error('Failed to update availability')
    } else {
      onUpdate({ ...item, isAvailable: value })
    }
  }

  async function handleDelete() {
    const res = await fetch(`/api/items/${item.id}`, { method: 'DELETE' })
    if (!res.ok) { toast.error('Failed to delete item'); return }
    onDelete(item.id)
    toast.success(`"${item.name}" deleted`)
  }

  return (
    <>
      <div
        className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
          available ? 'bg-white' : 'bg-gray-50 opacity-60'
        }`}
      >
        {/* Image */}
        {item.image ? (
          <div className="h-14 w-14 rounded-lg overflow-hidden shrink-0 bg-gray-100">
            <Image
              src={item.image}
              alt={item.name}
              width={56}
              height={56}
              className="object-cover h-full w-full"
            />
          </div>
        ) : (
          <div className="h-14 w-14 rounded-lg shrink-0 bg-gray-100 flex items-center justify-center text-gray-300 text-xs">
            No img
          </div>
        )}

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium text-sm text-gray-900 truncate">{item.name}</p>
            {item.price != null && (
              <span className="text-sm font-semibold text-indigo-600 shrink-0">
                {formatPrice(item.price)}
              </span>
            )}
          </div>
          {item.description && (
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{item.description}</p>
          )}
          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${getTagColor(tag)}`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Switch
            checked={available}
            onCheckedChange={toggleAvailability}
            className="scale-75"
          />
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setIsEditOpen(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={handleDelete}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Edit dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Item</DialogTitle>
          </DialogHeader>
          <ItemForm
            sectionId={sectionId}
            initialData={item}
            onSuccess={(updated) => {
              onUpdate(updated)
              setIsEditOpen(false)
            }}
            onCancel={() => setIsEditOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
