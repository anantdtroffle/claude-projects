/**
 * Marketing landing page — the public home of the platform.
 */
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowRight, QrCode, LayoutDashboard, Smartphone } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">A</span>
            </div>
            <span className="font-bold text-xl text-gray-900">AirMenu</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900 transition-colors">
              Sign In
            </Link>
            <Link href="/register">
              <Button size="sm">Get Started Free</Button>
            </Link>
          </nav>
          <div className="md:hidden flex gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Sign Up</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-100 px-4 py-1.5 text-sm text-indigo-700 mb-6">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600" />
          </span>
          Free to start — no credit card required
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold text-gray-900 leading-tight mb-6">
          Build Digital Menus &<br />
          <span className="text-indigo-600">Pages in Minutes</span>
        </h1>
        <p className="text-lg md:text-xl text-gray-500 max-w-2xl mx-auto mb-10">
          The easiest way for restaurants, cafés, and businesses to create beautiful digital menu
          experiences. Share with a QR code. Update anytime.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/register">
            <Button size="lg" className="gap-2 px-8">
              Start Building Free <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/m/demo">
            <Button size="lg" variant="outline" className="gap-2 px-8">
              View Demo Menu
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: LayoutDashboard,
              title: 'Drag & Drop Builder',
              description: 'Build menus with sections, items, banners, and more using an intuitive drag-and-drop interface.',
            },
            {
              icon: QrCode,
              title: 'Instant QR Codes',
              description: 'Every menu gets a unique QR code and shareable link. Print and place on tables in seconds.',
            },
            {
              icon: Smartphone,
              title: 'Mobile-First Design',
              description: 'Beautiful on every device. Your customers enjoy a perfect experience on phones and tablets.',
            },
          ].map(({ icon: Icon, title, description }) => (
            <div key={title} className="bg-white rounded-2xl border p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-12 w-12 rounded-xl bg-indigo-50 flex items-center justify-center mb-4">
                <Icon className="h-6 w-6 text-indigo-600" />
              </div>
              <h3 className="font-semibold text-lg text-gray-900 mb-2">{title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t mt-20 py-8 text-center text-sm text-gray-400">
        <p>© {new Date().getFullYear()} AirMenu. Built with Next.js, Prisma, and ❤️</p>
      </footer>
    </div>
  )
}
