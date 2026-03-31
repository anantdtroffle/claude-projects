/**
 * ItemForm — create or edit a menu item.
 * Handles name, description, price, image URL, dietary tags, and availability.
 */
'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2, X } from 'lucide-react'

import { itemSchema, type ItemInput } from '@/lib/validations'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { DialogFooter } from '@/components/ui/dialog'
import type { ItemType } from './page-editor'

const AVAILABLE_TAGS = ['veg', 'vegan', 'spicy', 'popular', 'gluten-free', 'halal', 'new']

interface ItemFormProps {
  sectionId: string
  initialData?: ItemType
  onSuccess: (item: ItemType) => void
  onCancel: () => void
}

export function ItemForm({ sectionId, initialData, onSuccess, onCancel }: ItemFormProps) {
  const isEditing = !!initialData
  const [selectedTags, setSelectedTags] = useState<string[]>(initialData?.tags ?? [])
  const [customTag, setCustomTag] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ItemInput>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: initialData?.name ?? '',
      description: initialData?.description ?? '',
      price: initialData?.price ?? undefined,
      image: initialData?.image ?? '',
      tags: initialData?.tags ?? [],
      isAvailable: initialData?.isAvailable ?? true,
    },
  })

  function toggleTag(tag: string) {
    const next = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag]
    setSelectedTags(next)
    setValue('tags', next)
  }

  function addCustomTag() {
    const t = customTag.trim().toLowerCase()
    if (t && !selectedTags.includes(t)) {
      const next = [...selectedTags, t]
      setSelectedTags(next)
      setValue('tags', next)
    }
    setCustomTag('')
  }

  async function onSubmit(data: ItemInput) {
    const url = isEditing ? `/api/items/${initialData!.id}` : '/api/items'
    const method = isEditing ? 'PATCH' : 'POST'
    const body = isEditing ? { ...data, tags: selectedTags } : { sectionId, ...data, tags: selectedTags }

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json.error ?? 'Failed to save item')
      return
    }
    onSuccess(json.item)
    toast.success(isEditing ? 'Item updated' : 'Item added')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Name */}
      <div className="space-y-1">
        <Label>Name *</Label>
        <Input placeholder="e.g., Chicken Tikka Masala" {...register('name')} />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>

      {/* Description */}
      <div className="space-y-1">
        <Label>Description</Label>
        <Textarea placeholder="Brief description..." rows={2} {...register('description')} />
      </div>

      {/* Price */}
      <div className="space-y-1">
        <Label>Price</Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
          <Input
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            className="pl-6"
            {...register('price', { valueAsNumber: true })}
          />
        </div>
        {errors.price && <p className="text-xs text-destructive">{errors.price.message}</p>}
      </div>

      {/* Image URL */}
      <div className="space-y-1">
        <Label>Image URL</Label>
        <Input placeholder="https://..." {...register('image')} />
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <Label>Dietary Tags</Label>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`text-xs px-2.5 py-1 rounded-full border font-medium transition-colors ${
                selectedTags.includes(tag)
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'border-gray-200 text-gray-600 hover:border-indigo-300'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
        {/* Custom tag input */}
        <div className="flex gap-2">
          <Input
            placeholder="Custom tag..."
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomTag() } }}
            className="h-8 text-xs"
          />
          <Button type="button" variant="outline" size="sm" onClick={addCustomTag} className="h-8">
            Add
          </Button>
        </div>
        {/* Show selected custom tags */}
        {selectedTags.filter((t) => !AVAILABLE_TAGS.includes(t)).map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700"
          >
            {tag}
            <button type="button" onClick={() => toggleTag(tag)}>
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      {/* Availability */}
      <div className="flex items-center gap-2">
        <Switch
          id="itemAvailable"
          checked={watch('isAvailable')}
          onCheckedChange={(v) => setValue('isAvailable', v)}
        />
        <Label htmlFor="itemAvailable" className="cursor-pointer">Available</Label>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isEditing ? 'Update Item' : 'Add Item'}
        </Button>
      </DialogFooter>
    </form>
  )
}
