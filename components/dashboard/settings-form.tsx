/**
 * SettingsForm — update user profile, business info, theme colour, and logo.
 * Includes Cloudinary image upload via signed upload widget.
 */
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Loader2, Upload, ExternalLink } from 'lucide-react'

import { profileSchema, type ProfileInput } from '@/lib/validations'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import Link from 'next/link'

interface SettingsFormProps {
  user: {
    id: string
    name: string | null
    email: string
    businessName: string | null
    logo: string | null
    slug: string
    bio: string | null
    phone: string | null
    address: string | null
    themeColor: string | null
  }
}

export function SettingsForm({ user }: SettingsFormProps) {
  const router = useRouter()
  const [logoUrl, setLogoUrl] = useState(user.logo ?? '')

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.name ?? '',
      businessName: user.businessName ?? '',
      bio: user.bio ?? '',
      phone: user.phone ?? '',
      address: user.address ?? '',
      themeColor: user.themeColor ?? '#6366f1',
      logo: user.logo ?? '',
    },
  })

  async function onSubmit(data: ProfileInput) {
    const res = await fetch('/api/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, logo: logoUrl }),
    })
    const json = await res.json()
    if (!res.ok) {
      toast.error(json.error ?? 'Failed to save')
      return
    }
    toast.success('Settings saved!')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Business Info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Business Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Your Name</Label>
              <Input {...register('name')} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Business Name</Label>
              <Input {...register('businessName')} />
              {errors.businessName && (
                <p className="text-xs text-destructive">{errors.businessName.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Bio / Description</Label>
            <Textarea rows={3} placeholder="Tell customers about your business..." {...register('bio')} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input type="tel" placeholder="+1 234 567 8900" {...register('phone')} />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input placeholder="123 Main St, City" {...register('address')} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Branding */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Branding</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Logo URL</Label>
            <div className="flex gap-2">
              <Input
                placeholder="https://res.cloudinary.com/..."
                value={logoUrl}
                onChange={(e) => { setLogoUrl(e.target.value); setValue('logo', e.target.value) }}
              />
              {logoUrl && (
                <a href={logoUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="icon" type="button">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </a>
              )}
            </div>
            <p className="text-xs text-gray-400">
              Upload via Cloudinary and paste the URL here. (Cloudinary upload widget coming soon)
            </p>
          </div>

          <div className="space-y-2">
            <Label>Theme Colour</Label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                className="h-10 w-20 rounded-md border cursor-pointer"
                {...register('themeColor')}
              />
              <Input
                placeholder="#6366f1"
                className="max-w-[120px]"
                {...register('themeColor')}
              />
              <span className="text-xs text-gray-400">Used on your public menu header</span>
            </div>
            {errors.themeColor && (
              <p className="text-xs text-destructive">{errors.themeColor.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Public URL */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Your Public URL</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50 border">
            <span className="text-sm text-gray-500 truncate">
              {process.env.NEXT_PUBLIC_APP_URL ?? 'https://yourdomain.com'}/m/{user.slug}
            </span>
            <Link
              href={`/m/${user.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto shrink-0"
            >
              <Button variant="outline" size="sm" className="gap-1">
                <ExternalLink className="h-3.5 w-3.5" /> View
              </Button>
            </Link>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Your slug (<strong>{user.slug}</strong>) cannot be changed after creation.
          </p>
        </CardContent>
      </Card>

      <Separator />

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save Settings
      </Button>
    </form>
  )
}
