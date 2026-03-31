/**
 * Zod validation schemas for all forms and API inputs.
 */
import { z } from 'zod'

// ─── Auth ──────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  businessName: z.string().min(2, 'Business name must be at least 2 characters'),
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .max(40, 'Slug must be 40 characters or less')
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
})

// ─── Pages ─────────────────────────────────────────────────────────────────────

export const pageSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  description: z.string().max(500).optional(),
  coverImage: z.string().url().optional().or(z.literal('')),
  isPublic: z.boolean().default(true),
  scheduledAt: z.string().optional().nullable(),
})

// ─── Sections ──────────────────────────────────────────────────────────────────

export const sectionSchema = z.object({
  type: z.enum(['CATEGORY', 'TEXT_BLOCK', 'BANNER', 'CONTACT', 'GALLERY']),
  title: z.string().max(100).optional(),
  content: z.string().max(5000).optional(),
  order: z.number().int().min(0).optional(),
})

// ─── Items ─────────────────────────────────────────────────────────────────────

export const itemSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().max(500).optional(),
  price: z.number().min(0).optional().nullable(),
  image: z.string().url().optional().or(z.literal('')).nullable(),
  tags: z.array(z.string()).default([]),
  isAvailable: z.boolean().default(true),
})

// ─── User Profile / Settings ───────────────────────────────────────────────────

export const profileSchema = z.object({
  name: z.string().min(2).max(80),
  businessName: z.string().min(2).max(100),
  bio: z.string().max(500).optional(),
  phone: z.string().max(30).optional(),
  address: z.string().max(200).optional(),
  themeColor: z.string().regex(/^#[0-9a-f]{6}$/i, 'Invalid colour').optional(),
  logo: z.string().url().optional().or(z.literal('')),
})

// ─── Templates ─────────────────────────────────────────────────────────────────

export const templateSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  category: z.string().min(1).max(50),
  thumbnail: z.string().url().optional().or(z.literal('')),
  sectionData: z.array(z.any()),
  isPublic: z.boolean().default(true),
})

// ─── Inferred Types ────────────────────────────────────────────────────────────

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type PageInput = z.infer<typeof pageSchema>
export type SectionInput = z.infer<typeof sectionSchema>
export type ItemInput = z.infer<typeof itemSchema>
export type ProfileInput = z.infer<typeof profileSchema>
export type TemplateInput = z.infer<typeof templateSchema>
