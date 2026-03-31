# AirMenu — Multi-Tenant Page Builder Platform

A full-stack, production-ready **digital menu and page builder** platform built with Next.js 14 App Router, Prisma, NextAuth, and Tailwind CSS.

---

## Features

- **Multi-tenant auth** — email/password + Google OAuth (NextAuth.js)
- **Dashboard** — stats overview, quick actions, recent pages
- **Page Builder** — create, edit, and delete pages with custom slugs
- **Drag-and-drop Section Builder** — powered by `@dnd-kit`; supports:
  - Category sections (items with name, price, description, tags, image)
  - Text Block
  - Banner / Hero
  - Contact / CTA
- **Item Management** — per-item availability toggle, dietary tags, image support
- **Template Library** — one-click apply pre-built layouts to any page
- **Public Menu Pages** — beautiful, mobile-first `/m/[slug]/[pageSlug]` route
- **QR Code Generator** — auto-generated for every public page
- **Super Admin Panel** — user management, platform analytics, template CRUD
- **Cloudinary** — image upload integration

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS + shadcn/ui |
| Database | PostgreSQL via Prisma ORM |
| Auth | NextAuth.js (credentials + Google) |
| Drag & Drop | @dnd-kit |
| Image Upload | Cloudinary |
| Forms | React Hook Form + Zod |
| Toasts | Sonner |
| QR Code | qrcode.react |

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/airmenu_dev"
NEXTAUTH_SECRET="your-secret"    # openssl rand -base64 32
NEXTAUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Optional
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""
```

### 3. Set up the database

```bash
npm run db:generate    # generate Prisma client
npm run db:push        # push schema to database
npm run db:seed        # seed demo data
```

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Demo Credentials

After running the seed script:

| Role | Email | Password |
|---|---|---|
| Business Owner | demo@airmenu.com | demo1234 |
| Super Admin | admin@airmenu.com | admin1234 |

Demo public page: `/m/blue-cafe/full-menu`

---

## Deployment

### Vercel + Supabase (recommended)

1. Create a PostgreSQL database on [Supabase](https://supabase.com) and copy the connection string.
2. Push the repo to GitHub.
3. Import to [Vercel](https://vercel.com), add environment variables.
4. Run `npm run db:push` against the production DB once.

---

## Project Structure

```
├── app/
│   ├── (auth)/              # login, register pages
│   ├── (dashboard)/         # protected dashboard routes
│   │   ├── dashboard/       # overview stats
│   │   ├── pages/           # page CRUD + editor
│   │   ├── templates/       # template library
│   │   └── settings/        # user profile settings
│   ├── admin/               # super admin panel
│   ├── m/[userSlug]/        # public profile pages
│   │   └── [pageSlug]/      # individual public menu
│   └── api/                 # API routes
├── components/
│   ├── auth/                # login/register forms
│   ├── builder/             # drag-drop editor components
│   ├── dashboard/           # dashboard UI components
│   ├── public/              # public page components (QR code)
│   ├── admin/               # admin-only components
│   └── ui/                  # shadcn base components
├── lib/
│   ├── auth.ts              # NextAuth config
│   ├── prisma.ts            # Prisma client singleton
│   ├── cloudinary.ts        # Cloudinary helpers
│   ├── utils.ts             # cn(), slugify(), formatPrice()…
│   └── validations.ts       # Zod schemas
├── prisma/
│   ├── schema.prisma        # database schema
│   └── seed.ts              # seed script
└── types/
    └── next-auth.d.ts       # session type augmentations
```

---

## Database Schema

- **User** — id, name, email, passwordHash, businessName, logo, slug, themeColor, plan, role
- **Page** — id, userId, title, slug, description, coverImage, isPublic, scheduledAt
- **Section** — id, pageId, type (CATEGORY | TEXT_BLOCK | BANNER | CONTACT | GALLERY), title, content, order
- **Item** — id, sectionId, name, description, price, image, tags[], isAvailable, order
- **Template** — id, name, category, description, sectionData (JSON)

---

## API Routes

| Method | Path | Description |
|---|---|---|
| POST | `/api/users/register` | Register new user |
| GET/PATCH | `/api/users/me` | Get/update current user profile |
| GET/POST | `/api/pages` | List or create pages |
| GET/PATCH/DELETE | `/api/pages/[id]` | Get, update or delete a page |
| POST | `/api/sections` | Create a section |
| PATCH/DELETE | `/api/sections/[id]` | Update or delete a section |
| POST | `/api/sections/reorder` | Reorder sections via drag-drop |
| POST | `/api/items` | Create an item |
| PATCH/DELETE | `/api/items/[id]` | Update or delete an item |
| GET/POST | `/api/templates` | List or create templates |
| DELETE | `/api/templates/[id]` | Delete a template (admin) |
| POST | `/api/templates/[id]/apply` | Apply template to a page |
| POST | `/api/upload` | Upload image to Cloudinary |
| GET | `/api/admin/stats` | Platform analytics (admin) |
