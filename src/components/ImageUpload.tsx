import React, { useEffect, useRef, useState } from 'react'
import { Input } from "@/components/ui/input"
import { supabase } from '@/lib/supabase'

interface ImageUploadProps {
  onUploadComplete: (url: string) => void;
  buttonLabel?: string; // shows one button instead of the browser's file box
}

// Naming the formats also makes iPhones convert their photos to JPEG.
const FORMATS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export function ImageUpload({ onUploadComplete, buttonLabel }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  // Always call the newest callback: the person may keep typing during an upload.
  const onComplete = useRef(onUploadComplete)
  useEffect(() => {
    onComplete.current = onUploadComplete
  })

  const uploadImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return // closed the picker without choosing
    setMessage(null)

    if (!FORMATS.includes(file.type)) {
      setMessage({ ok: false, text: 'Please choose a JPG, PNG, WebP or GIF photo.' })
      return
    }

    setUploading(true)
    try {
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${file.type.split('/')[1]}`
      const bucket = supabase.storage.from('profile-images')
      const { error } = await bucket.upload(path, file)
      if (error) throw error
      onComplete.current(bucket.getPublicUrl(path).data.publicUrl)
      setMessage({ ok: true, text: 'Photo uploaded.' })
    } catch (error) {
      console.error('Error uploading image:', error)
      const tooBig = /maximum allowed size|too large/i.test((error as Error)?.message ?? '')
      setMessage({
        ok: false,
        text: tooBig
          ? 'That photo is too large. Please choose a smaller one.'
          : "Your photo didn't upload. Check your connection and choose it again.",
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      {uploading ? (
        <div role="status">Uploading...</div>
      ) : buttonLabel ? (
        <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-stone-400 bg-white px-3.5 font-semibold hover:bg-stone-50 focus-within:ring-2 focus-within:ring-rose-700">
          {buttonLabel}
          <input type="file" accept={FORMATS.join(',')} onChange={uploadImage} className="sr-only" />
        </label>
      ) : (
        <Input type="file" accept={FORMATS.join(',')} aria-label="Choose a photo" onChange={uploadImage} />
      )}
      {message && (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={`mt-2 text-sm ${message.ok ? 'text-green-600' : 'text-red-600'}`}
        >
          {message.text}
        </p>
      )}
    </div>
  )
}
