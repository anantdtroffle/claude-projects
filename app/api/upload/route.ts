/**
 * POST /api/upload
 * Accepts a base64 encoded image, uploads to Cloudinary, returns the URL.
 * Requires authentication.
 */
import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { uploadImage } from '@/lib/cloudinary'

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { data, folder } = await req.json()
    if (!data) return NextResponse.json({ error: 'No image data provided' }, { status: 400 })

    const result = await uploadImage(data, folder ?? 'airmenu/uploads')
    return NextResponse.json({ url: result.url, publicId: result.publicId })
  } catch (err) {
    console.error('[upload]', err)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
