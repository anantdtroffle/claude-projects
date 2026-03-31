/**
 * PagesClient — manages the page list UI with create/edit/delete dialogs.
 */
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Plus, FileText, Pencil, Trash2, ExternalLink, Eye, EyeOff, Loader2 } from 'lucide-react'

import { pageSchema, type PageInput } from '@/lib/validations'
import { slugify } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Card, CardContent } from '@/components/ui/card'

interface Page {
  id: string
  title: string
  slug: string
  description: string | null
  isPublic: boolean
  updatedAt: Date
  _count: { sections: number }
}

interface PagesClientProps {
  pages: Page[]
  userSlug: string
}

export function PagesClient({ pages: initialPages, userSlug }: PagesClientProps) {
  const router = useRouter()
  const [pages, setPages] = useState(initialPages)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Page | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PageInput>({
    resolver: zodResolver(pageSchema),
    defaultValues: { isPublic: true },
  })

  const title = watch('title')

  // Auto-generate slug from title
  function handleTitleChange(e: React.ChangeEvent<HTMLInputElement>) {
    register('title').onChange(e)
    setValue('slug', slugify(e.target.value), { shouldValidate: false })
  }

  async function onCreateSubmit(data: PageInput) {
    const res = await fetch('/api/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json.error ?? 'Failed to create page')
      return
    }
    toast.success('Page created!')
    setIsCreateOpen(false)
    reset()
    router.push(`/pages/${json.page.id}`)
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/pages/${deleteTarget.id}`, { method: 'DELETE' })
      if (!res.ok) {
        toast.error('Failed to delete page')
        return
      }
      setPages((prev) => prev.filter((p) => p.id !== deleteTarget.id))
      toast.success(`"${deleteTarget.title}" deleted`)
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Pages</h1>
          <p className="text-sm text-gray-500 mt-1">{pages.length} page{pages.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> New Page
        </Button>
      </div>

      {/* Pages grid */}
      {pages.length === 0 ? (
        <Card className="text-center py-20">
          <CardContent>
            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="font-semibold text-gray-900 mb-2">No pages yet</h3>
            <p className="text-sm text-gray-500 mb-6">Create your first page or menu to get started.</p>
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Create First Page
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((page) => (
            <Card key={page.id} className="group hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {page.isPublic ? (
                      <Eye className="h-4 w-4 text-green-500 shrink-0" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-gray-400 shrink-0" />
                    )}
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        page.isPublic ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {page.isPublic ? 'Public' : 'Private'}
                    </span>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link href={`/m/${userSlug}/${page.slug}`} target="_blank">
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50"
                      onClick={() => setDeleteTarget(page)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-1 truncate">{page.title}</h3>
                <p className="text-xs text-gray-400 mb-4 truncate">/m/{userSlug}/{page.slug}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">
                    {page._count.sections} section{page._count.sections !== 1 ? 's' : ''}
                  </span>
                  <Link href={`/pages/${page.id}`}>
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                      <Pencil className="h-3 w-3" /> Edit
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create page dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Page</DialogTitle>
            <DialogDescription>
              Add a new menu or page. You can add sections and items after creating.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onCreateSubmit)} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                placeholder="e.g., Lunch Menu"
                {...register('title')}
                onChange={handleTitleChange}
              />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>URL Slug</Label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-xs text-muted-foreground">
                  /m/{userSlug}/
                </span>
                <Input className="rounded-l-none" placeholder="lunch-menu" {...register('slug')} />
              </div>
              {errors.slug && <p className="text-xs text-destructive">{errors.slug.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Textarea
                placeholder="A short description of this page..."
                rows={2}
                {...register('description')}
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="isPublic"
                defaultChecked
                onCheckedChange={(v) => setValue('isPublic', v)}
              />
              <Label htmlFor="isPublic" className="cursor-pointer">
                Make this page publicly visible
              </Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Page
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Page</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deleteTarget?.title}&quot;? This will permanently
              remove all sections and items on this page.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Page
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
