/**
 * QrCodeSection — client component that renders a QR code for a public page URL.
 * Uses qrcode.react. Shown at the bottom of every public menu page.
 */
'use client'

import { QRCodeSVG } from 'qrcode.react'
import { QrCode, Copy, Check } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

interface QrCodeSectionProps {
  url: string
  title: string
  themeColor: string
}

export function QrCodeSection({ url, title, themeColor }: QrCodeSectionProps) {
  const [copied, setCopied] = useState(false)

  async function copyUrl() {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    toast.success('Link copied to clipboard!')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-white rounded-xl border p-6 text-center">
      <div className="flex items-center justify-center gap-2 mb-4">
        <QrCode className="h-5 w-5 text-gray-400" />
        <h3 className="font-semibold text-gray-700 text-sm">Scan or Share</h3>
      </div>
      <div className="flex justify-center mb-4">
        <QRCodeSVG
          value={url}
          size={160}
          fgColor={themeColor}
          includeMargin
          level="M"
        />
      </div>
      <p className="text-xs text-gray-400 mb-3 break-all">{url}</p>
      <Button variant="outline" size="sm" onClick={copyUrl} className="gap-2">
        {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? 'Copied!' : 'Copy Link'}
      </Button>
    </div>
  )
}
