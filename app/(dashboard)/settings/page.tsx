/**
 * Settings page — update business profile, logo, theme colour.
 */
import type { Metadata } from 'next'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { SettingsForm } from '@/components/dashboard/settings-form'

export const metadata: Metadata = { title: 'Settings' }

export default async function SettingsPage() {
  const session = await getSession()

  const user = await prisma.user.findUnique({
    where: { id: session!.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      businessName: true,
      logo: true,
      slug: true,
      bio: true,
      phone: true,
      address: true,
      themeColor: true,
    },
  })

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your business profile and preferences.</p>
      </div>
      <SettingsForm user={user!} />
    </div>
  )
}
