/**
 * Auth layout — centered card layout for login/register pages.
 */
import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: branding panel */}
      <div className="hidden lg:flex flex-col bg-indigo-600 p-12 text-white">
        <Link href="/" className="flex items-center gap-2 mb-auto">
          <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center">
            <span className="font-bold text-white text-lg">A</span>
          </div>
          <span className="font-bold text-xl">AirMenu</span>
        </Link>
        <div className="mt-auto">
          <blockquote className="space-y-2">
            <p className="text-lg">
              &ldquo;AirMenu transformed how we share our menu. Our customers love it and we update
              it in seconds.&rdquo;
            </p>
            <footer className="text-sm text-indigo-200">Sofia G. — The Blue Café</footer>
          </blockquote>
        </div>
      </div>

      {/* Right: auth form */}
      <div className="flex flex-col items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm">
          <div className="flex lg:hidden justify-center mb-8">
            <Link href="/" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">A</span>
              </div>
              <span className="font-bold text-xl text-gray-900">AirMenu</span>
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
