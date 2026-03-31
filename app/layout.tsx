/**
 * Root layout — wraps all pages with providers and global styles.
 */
import type { Metadata } from 'next'
import './globals.css'
import { Providers } from '@/components/providers'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: {
    default: 'AirMenu — Digital Menu Builder',
    template: '%s | AirMenu',
  },
  description:
    'Create beautiful digital menus and pages for your restaurant, café, or business. Share via QR code instantly.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>
          {children}
          <Toaster richColors position="top-right" />
        </Providers>
      </body>
    </html>
  )
}
