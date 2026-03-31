/**
 * Cloudinary server-side helper for generating signed upload URLs
 * and deleting assets.
 */
import { v2 as cloudinary } from 'cloudinary'

// Configure once at module load
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

/**
 * Upload a base64 or URL image to Cloudinary.
 * Returns the secure URL of the uploaded asset.
 */
export async function uploadImage(
  source: string,
  folder = 'airmenu'
): Promise<{ url: string; publicId: string }> {
  const result = await cloudinary.uploader.upload(source, {
    folder,
    resource_type: 'image',
    transformation: [{ quality: 'auto', fetch_format: 'auto' }],
  })
  return { url: result.secure_url, publicId: result.public_id }
}

/**
 * Delete an image from Cloudinary by its public ID.
 */
export async function deleteImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId)
}

/**
 * Generate a signed upload preset for direct browser uploads.
 * Call this from an API route and return the signature to the client.
 */
export function generateUploadSignature(params: Record<string, string | number>) {
  const timestamp = Math.round(Date.now() / 1000)
  const toSign = { ...params, timestamp }

  const signature = cloudinary.utils.api_sign_request(
    toSign,
    process.env.CLOUDINARY_API_SECRET!
  )

  return { signature, timestamp, cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME }
}

export default cloudinary
