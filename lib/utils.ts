/**
 * Shared utility functions used across the application.
 */
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Merge Tailwind class names safely */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Convert a string into a URL-safe slug */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Format a price number as a currency string */
export function formatPrice(price: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(price)
}

/** Generate a short random ID (not cryptographically secure) */
export function shortId(): string {
  return Math.random().toString(36).substring(2, 9)
}

/** Check if a URL is a valid Cloudinary URL */
export function isCloudinaryUrl(url: string): boolean {
  return url.includes('res.cloudinary.com')
}

/** Return initials from a name string (e.g., "John Doe" → "JD") */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/** Dietary tag colour mapping */
export const TAG_COLORS: Record<string, string> = {
  veg: 'bg-green-100 text-green-800',
  vegan: 'bg-emerald-100 text-emerald-800',
  spicy: 'bg-red-100 text-red-800',
  popular: 'bg-yellow-100 text-yellow-800',
  'gluten-free': 'bg-blue-100 text-blue-800',
  halal: 'bg-purple-100 text-purple-800',
  new: 'bg-pink-100 text-pink-800',
}

export function getTagColor(tag: string): string {
  return TAG_COLORS[tag.toLowerCase()] ?? 'bg-gray-100 text-gray-800'
}
