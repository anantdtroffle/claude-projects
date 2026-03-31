/**
 * Register page — creates a new user account.
 */
import type { Metadata } from 'next'
import { RegisterForm } from '@/components/auth/register-form'

export const metadata: Metadata = { title: 'Create Account' }

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Create your account</h1>
        <p className="text-sm text-gray-500">Start building your digital menu in minutes</p>
      </div>
      <RegisterForm />
    </div>
  )
}
